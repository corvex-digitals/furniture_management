/**
 * Move every locally stored image (/uploads/...) to Cloudinary and point the database at it.
 *
 *   node scripts/migrate-images-to-cloudinary.js            # dry run: show what would change
 *   node scripts/migrate-images-to-cloudinary.js --apply    # upload + update the database
 *
 * - Scans Photo.url, Collection.imageUrl, Testimonial.photoUrl, User.profilePicture and the JSON
 *   columns FinishedProduct.finishes / SiteSetting.value for "/uploads/..." links.
 * - Each file gets a fixed Cloudinary public id derived from its path (addhomes/legacy/...), so
 *   re-running never uploads a file twice; existing uploads are reused.
 * - Writes prisma/cloudinary-image-map.json ({ "/uploads/...": "https://res.cloudinary.com/..." }).
 *   With that file the same update can be applied to another database (e.g. Neon) even where the
 *   image files are not present: set DATABASE_URL to that database and run with --apply.
 * Links that are already absolute (Cloudinary, Unsplash, …) are left untouched.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const { cloudinary, isCloudinaryConfigured, ROOT_FOLDER } = require('../src/config/cloudinary');

const APPLY = process.argv.includes('--apply');
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const MAP_FILE = path.join(__dirname, '..', 'prisma', 'cloudinary-image-map.json');
const prisma = new PrismaClient();

const isLocal = (u) => typeof u === 'string' && u.startsWith('/uploads/');
const loadMap = () => (fs.existsSync(MAP_FILE) ? JSON.parse(fs.readFileSync(MAP_FILE, 'utf8')) : {});

/** Deterministic public id: /uploads/products/real/sofa-1.jpg → addhomes/legacy/products/real/sofa-1 */
const publicIdFor = (url) => `${ROOT_FOLDER}/legacy/${url.replace(/^\/uploads\//, '').replace(/\.[a-z0-9]+$/i, '')}`;

async function existingUrl(publicId) {
  try {
    const r = await cloudinary.api.resource(publicId);
    return r.secure_url;
  } catch (e) {
    if (e.error?.http_code === 404 || e.http_code === 404) return null;
    throw e;
  }
}

/** Replace every local link inside a JSON value. */
const mapJson = (value, map) =>
  JSON.parse(JSON.stringify(value), (k, v) => (isLocal(v) && map[v] ? map[v] : v));
const jsonLinks = (value) => {
  const found = [];
  JSON.stringify(value ?? null, (k, v) => { if (isLocal(v)) found.push(v); return v; });
  return found;
};

async function main() {
  if (!isCloudinaryConfigured()) throw new Error('Cloudinary is not configured (CLOUDINARY_* env vars).');
  const db = new URL(process.env.DATABASE_URL);
  console.log(`${APPLY ? 'APPLY' : 'DRY RUN'} · database ${db.hostname}${db.pathname} · cloud ${process.env.CLOUDINARY_CLOUD_NAME}\n`);

  // 1) Collect every local link in use
  const photos = await prisma.photo.findMany({ select: { id: true, url: true } });
  const collections = await prisma.collection.findMany({ select: { id: true, imageUrl: true } });
  const testimonials = await prisma.testimonial.findMany({ select: { id: true, photoUrl: true } });
  const users = await prisma.user.findMany({ select: { id: true, profilePicture: true } });
  const products = await prisma.finishedProduct.findMany({ select: { id: true, finishes: true } });
  const settings = await prisma.siteSetting.findMany();

  const links = new Set([
    ...photos.map((r) => r.url),
    ...collections.map((r) => r.imageUrl),
    ...testimonials.map((r) => r.photoUrl),
    ...users.map((r) => r.profilePicture),
    ...products.flatMap((r) => jsonLinks(r.finishes)),
    ...settings.flatMap((r) => jsonLinks(r.value)),
  ].filter(isLocal));
  console.log(`Local image links in use: ${links.size}`);

  // 2) Upload (or reuse) each file
  const map = loadMap();
  const missing = [];
  let uploaded = 0, reused = 0, fromMap = 0;
  for (const url of links) {
    if (map[url]) { fromMap++; continue; }
    const file = path.join(UPLOADS_DIR, url.replace(/^\/uploads\//, ''));
    const publicId = publicIdFor(url);
    if (!APPLY) {
      if (!fs.existsSync(file)) missing.push(url);
      continue;
    }
    const already = await existingUrl(publicId);
    if (already) { map[url] = already; reused++; continue; }
    if (!fs.existsSync(file)) { missing.push(url); continue; }
    const res = await cloudinary.uploader.upload(file, { public_id: publicId, overwrite: false, unique_filename: false, resource_type: 'image' });
    map[url] = res.secure_url;
    uploaded++;
    process.stdout.write(`  ↑ ${url}\n`);
  }
  if (APPLY) fs.writeFileSync(MAP_FILE, `${JSON.stringify(map, null, 2)}\n`);
  console.log(`Files: ${uploaded} uploaded, ${reused} already on Cloudinary, ${fromMap} from map file, ${missing.length} missing`);
  missing.forEach((m) => console.log(`  ! missing file (left unchanged): ${m}`));

  // 3) Update the database
  const plan = {
    'Photo.url': photos.filter((r) => isLocal(r.url) && map[r.url]),
    'Collection.imageUrl': collections.filter((r) => isLocal(r.imageUrl) && map[r.imageUrl]),
    'Testimonial.photoUrl': testimonials.filter((r) => isLocal(r.photoUrl) && map[r.photoUrl]),
    'User.profilePicture': users.filter((r) => isLocal(r.profilePicture) && map[r.profilePicture]),
    'FinishedProduct.finishes': products.filter((r) => jsonLinks(r.finishes).some((u) => map[u])),
    'SiteSetting.value': settings.filter((r) => jsonLinks(r.value).some((u) => map[u])),
  };
  if (!APPLY) {
    console.log('\nWould update (needs upload first, so counts assume every file uploads):');
    console.log(`  Photo.url ${photos.filter((r) => isLocal(r.url)).length}, Collection.imageUrl ${collections.filter((r) => isLocal(r.imageUrl)).length}, Testimonial.photoUrl ${testimonials.filter((r) => isLocal(r.photoUrl)).length}, User.profilePicture ${users.filter((r) => isLocal(r.profilePicture)).length}`);
    console.log('\nRun again with --apply to upload and update.');
    return;
  }
  await prisma.$transaction([
    ...plan['Photo.url'].map((r) => prisma.photo.update({ where: { id: r.id }, data: { url: map[r.url] } })),
    ...plan['Collection.imageUrl'].map((r) => prisma.collection.update({ where: { id: r.id }, data: { imageUrl: map[r.imageUrl] } })),
    ...plan['Testimonial.photoUrl'].map((r) => prisma.testimonial.update({ where: { id: r.id }, data: { photoUrl: map[r.photoUrl] } })),
    ...plan['User.profilePicture'].map((r) => prisma.user.update({ where: { id: r.id }, data: { profilePicture: map[r.profilePicture] } })),
    ...plan['FinishedProduct.finishes'].map((r) => prisma.finishedProduct.update({ where: { id: r.id }, data: { finishes: mapJson(r.finishes, map) } })),
    ...plan['SiteSetting.value'].map((r) => prisma.siteSetting.update({ where: { key: r.key }, data: { value: mapJson(r.value, map) } })),
  ]);
  console.log('\nDatabase updated:');
  Object.entries(plan).forEach(([k, rows]) => console.log(`  ${k}: ${rows.length}`));
  console.log(`\nMap saved to ${path.relative(process.cwd(), MAP_FILE)}`);
}

main()
  .catch((e) => { console.error('Failed:', e.message || e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
