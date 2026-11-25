/**
 * Copy the real showroom/installed products (photos on Cloudinary under legacy/products/real) and the
 * room collections from one database to another, and mirror which demo/sample products are hidden.
 *
 *   SOURCE_DATABASE_URL=<local> DATABASE_URL=<target> node scripts/copy-real-products.js          # dry run
 *   SOURCE_DATABASE_URL=<local> DATABASE_URL=<target> node scripts/copy-real-products.js --apply
 *
 * Matches by slug (products, collections) and name (categories), so it is safe to re-run:
 * existing target products are updated and their photo galleries replaced. Orders are untouched.
 * Refuses to copy any product whose photos still point to /uploads (run the Cloudinary migration first).
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const APPLY = process.argv.includes('--apply');
const SRC = process.env.SOURCE_DATABASE_URL;
if (!SRC) throw new Error('Set SOURCE_DATABASE_URL to the database to copy from.');
const src = new PrismaClient({ datasources: { db: { url: SRC } } });
const dst = new PrismaClient();
const host = (u) => new URL(u).hostname;

const PRODUCT_FIELDS = ['name', 'color', 'stockQuantity', 'price', 'description', 'featured', 'shortDescription', 'material',
  'dimensions', 'finishes', 'sizeOptions', 'materialsCare', 'specs', 'isMadeToOrder', 'leadTimeWeeks', 'isPublished', 'sortOrder'];
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k] ?? null]).filter(([, v]) => v !== null));

async function main() {
  console.log(`${APPLY ? 'APPLY' : 'DRY RUN'} · from ${host(SRC)} → to ${host(process.env.DATABASE_URL)}\n`);

  const all = await src.finishedProduct.findMany({ include: { photos: { orderBy: { sortOrder: 'asc' } }, collection: true, category: true } });
  const real = all.filter((p) => p.photos.length && p.photos.every((ph) => ph.url.includes('/legacy/products/real/')));
  const hiddenSlugs = all.filter((p) => !p.isPublished && p.slug).map((p) => p.slug);
  const local = real.filter((p) => p.photos.some((ph) => ph.url.startsWith('/uploads/')));
  if (local.length) throw new Error(`Some photos are not on Cloudinary yet: ${local.map((p) => p.slug).join(', ')}`);
  const collections = await src.collection.findMany();
  console.log(`Real products: ${real.length} (${real.reduce((n, p) => n + p.photos.length, 0)} photos) · collections: ${collections.length} · to hide: ${hiddenSlugs.length}`);
  if (!APPLY) { real.forEach((p) => console.log(`  ${p.slug} → ${p.collection?.slug || '-'} · ${p.photos.length} photos`)); console.log('\nRun with --apply to copy.'); return; }

  // Collections (by slug)
  const colId = {};
  for (const c of collections) {
    const data = { name: c.name, description: c.description, imageUrl: c.imageUrl, sortOrder: c.sortOrder, isActive: c.isActive };
    const row = await dst.collection.upsert({ where: { slug: c.slug }, update: data, create: { slug: c.slug, ...data } });
    colId[c.slug] = row.id;
  }
  // Products (by slug), categories by name, photo galleries replaced
  for (const p of real) {
    const cat = await dst.category.upsert({ where: { name: p.category.name }, update: {}, create: { name: p.category.name, description: p.category.description } });
    const data = { ...pick(p, PRODUCT_FIELDS), categoryId: cat.id, collectionId: p.collection ? colId[p.collection.slug] : null };
    const row = await dst.finishedProduct.upsert({ where: { slug: p.slug }, update: data, create: { slug: p.slug, ...data } });
    await dst.photo.deleteMany({ where: { finishedProductId: row.id } });
    await dst.photo.createMany({ data: p.photos.map((ph) => ({ url: ph.url, description: ph.description, kind: ph.kind, sortOrder: ph.sortOrder, finishedProductId: row.id })) });
    console.log(`  ✓ ${p.slug} (${p.photos.length} photos)`);
  }
  // Mirror hidden demo/sample products
  const hidden = await dst.finishedProduct.updateMany({ where: { slug: { in: hiddenSlugs } }, data: { isPublished: false } });
  console.log(`\nCollections synced: ${collections.length} · products hidden to match source: ${hidden.count}`);
}

main().catch((e) => { console.error('Failed:', e.message); process.exitCode = 1; }).finally(() => Promise.all([src.$disconnect(), dst.$disconnect()]));
