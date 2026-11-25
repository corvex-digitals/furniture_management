/**
 * Import the visually reviewed showroom groups, retaining original JPEG bytes.
 * Preview: npm run import:photos -- --source /path/to/Images
 * Apply:   npm run import:photos -- --source /path/to/Images --apply
 *
 * Existing real-product metadata is preserved on subsequent imports. Only this
 * import's photo URLs are refreshed. AI demo products are unpublished, never
 * deleted, and only when all their photos still point to /uploads/demo/.
 * A pre-import catalogue snapshot is saved outside the public uploads directory.
 */
require('../src/config/env');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const groups = require('./real-product-images.json');

const prisma = new PrismaClient();
const args = process.argv.slice(2);
const sourceIndex = args.indexOf('--source');
const source = sourceIndex >= 0 && args[sourceIndex + 1];
const apply = args.includes('--apply');
const backend = path.resolve(__dirname, '..');
const urlPrefix = '/uploads/products/real/';
const demoSlugs = ['hollis-sofa', 'serenity-lounge-chair', 'round-coffee-table',
  'soft-upholstered-bed', 'fitted-oak-cabinet', 'natural-dining-chair'];
const addedCollections = [{ slug: 'doors', name: 'Doors', sortOrder: 5,
  description: 'Interior door designs and installed examples.' }];

async function main() {
  if (!source) throw new Error('Pass --source /path/to/Images (add --apply to import).');
  const sourceNames = groups.flatMap((group) => group.photos.map(([file]) => file));
  if (new Set(sourceNames).size !== sourceNames.length) throw new Error('A source photo is assigned to more than one product.');
  const files = groups.flatMap((group) => group.photos.map(([file, caption], index) => {
    const bytes = fs.readFileSync(path.resolve(source, file));
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error(`Not a JPEG: ${file}`);
    const hash = crypto.createHash('sha256').update(bytes).digest('hex');
    return { group: group.slug, file, caption, index, bytes, hash,
      name: `${group.slug}-${index + 1}-${hash.slice(0, 12)}.jpg` };
  }));
  for (const group of groups) console.log(`${group.name}: ${group.photos.length} photos`);
  console.log(`${files.length} original JPEGs checked. ${apply ? 'Importing.' : 'Preview only; add --apply to import.'}`);
  if (!apply) return;

  // Read and back up before any mutation. Do not include user/account information.
  const [products, collections] = await prisma.$transaction([
    prisma.finishedProduct.findMany({ include: { photos: true } }),
    prisma.collection.findMany(),
  ]);
  const backups = path.join(backend, '.local-backups');
  fs.mkdirSync(backups, { recursive: true, mode: 0o700 });
  const backup = path.join(backups, `catalogue-before-real-photos-${Date.now()}.json`);
  fs.writeFileSync(backup, JSON.stringify({ products, collections }, null, 2), { mode: 0o600, flag: 'wx' });

  const target = path.join(backend, 'uploads/products/real');
  fs.mkdirSync(target, { recursive: true });
  for (const file of files) fs.writeFileSync(path.join(target, file.name), file.bytes);

  const imported = await prisma.$transaction(async (tx) => {
    const result = [];
    for (const collection of addedCollections) {
      await tx.collection.upsert({ where: { slug: collection.slug }, update: {}, create: collection });
    }
    for (const group of groups) {
      const collection = await tx.collection.findUniqueOrThrow({ where: { slug: group.collection } });
      const category = await tx.category.findUniqueOrThrow({ where: { name: group.category } });
      const product = await tx.finishedProduct.upsert({
        where: { slug: group.slug },
        update: {},
        create: {
          slug: group.slug, name: group.name, color: group.color,
          categoryId: category.id, collectionId: collection.id,
          shortDescription: group.shortDescription,
          description: `${group.shortDescription}\n\nContact AddHomes to confirm pricing, availability, dimensions, materials and the pieces included in your order. Accessories pictured are for display.`,
          price: null, stockQuantity: 0, featured: true, isPublished: true,
          sortOrder: groups.indexOf(group),
        },
      });
      await tx.photo.deleteMany({ where: { finishedProductId: product.id, url: { startsWith: urlPrefix } } });
      const photos = files.filter((file) => file.group === group.slug);
      await tx.photo.createMany({ data: photos.map((file) => ({
        finishedProductId: product.id, url: `${urlPrefix}${file.name}`,
        description: file.caption, kind: file.index === 0 ? 'Product' : 'InRoom', sortOrder: file.index,
      })) });
      // Only replace placeholder collection covers; retain manually uploaded ones.
      if (!collection.imageUrl || collection.imageUrl.startsWith('/uploads/demo/')) {
        await tx.collection.update({ where: { id: collection.id }, data: { imageUrl: `${urlPrefix}${photos[0].name}` } });
      }
      result.push({ id: product.id, slug: product.slug, photos: photos.length });
    }
    const archived = await tx.finishedProduct.updateMany({
      where: { slug: { in: demoSlugs }, photos: {
        some: { url: { startsWith: '/uploads/demo/' } },
        every: { url: { startsWith: '/uploads/demo/' } },
      } }, data: { isPublished: false },
    });
    // Retire the two original stock-photo sample listings too, so the public
    // catalogue uses the owner's photography exclusively. Retain order links.
    const stockSamples = await tx.finishedProduct.updateMany({
      where: { slug: { in: ['queen-wooden-bed', 'office-desk'] }, photos: {
        some: { url: { startsWith: 'https://images.unsplash.com/' } },
        every: { url: { startsWith: 'https://images.unsplash.com/' } },
      } }, data: { isPublished: false },
    });
    return { products: result, unpublishedDemoProducts: archived.count, unpublishedStockSamples: stockSamples.count };
  }, { timeout: 30000 });
  console.log(JSON.stringify(imported, null, 2));
  console.log(`Catalogue backup: ${backup}`);
}

main().catch((error) => {
  // Prisma errors can contain connection details; keep credentials out of logs.
  const message = String(error.message).replaceAll(process.env.DATABASE_URL || '__unset__', '[DATABASE_URL]');
  console.error(message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
