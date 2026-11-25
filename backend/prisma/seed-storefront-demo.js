/**
 * Demo content for the redesigned storefront and admin (DEVELOPMENT ONLY).
 *
 * Fills every customer-facing section with sample data so the full UI can be reviewed:
 *   - 6 catalogue pieces with finishes, sizes, specs and a 4-photo gallery (Product / In room / Material / Detail)
 *   - room photos for the 4 collections
 *   - home page: company stats band (wireframe figures) + 2 sample testimonials
 *   - opening hours in the contact details
 *   - 3 news posts with photos
 *   - orders for customer@example.com at different stages (with payments + production) for "My orders"
 *   - sample inquiries and newsletter sign-ups for Admin → Website
 *
 * All images are AI concept art from the wireframe (uploads/demo). All demo records are
 * recognisable (slugs below, "[Demo]" order notes, @demo.addhomes.test emails, "Sample customer"
 * testimonials) and are deleted by `--remove`. Your own data is never touched.
 *
 *   npm run seed:demo              # add / refresh demo content (safe to re-run)
 *   npm run seed:demo -- --remove  # remove all demo content
 */
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const DEMO_TAG = '[Demo]';
const DEMO_EMAIL_DOMAIN = '@demo.addhomes.test';
const IMG = (name) => `/uploads/demo/${name}.webp`;

const OAK = { name: 'Natural oak', hex: '#C5A37A' };
const WALNUT = { name: 'Walnut', hex: '#795638' };
const ASH = { name: 'Light ash', hex: '#DED5C5' };

// ── Catalogue ───────────────────────────────────────────────────────────────
const PIECES = [
  {
    slug: 'hollis-sofa', name: 'Hollis sofa', collection: 'living', category: 'Other',
    price: 48500, material: 'Textured fabric', featured: true, isMadeToOrder: true, leadTimeWeeks: 4,
    shortDescription: 'Soft neutral upholstery, warm oak legs and a relaxed silhouette. A welcoming place to slow down.',
    description: 'Soft neutral upholstery, warm oak legs and a relaxed silhouette. A welcoming place to slow down.\n\nConsidered proportions and warm materials bring a natural feel to your space. Choose a finish and discuss any custom requirements with our team.',
    dimensions: 'W 180 × D 85 × H 80 cm', finishes: [OAK, WALNUT, ASH], sizeOptions: ['2-seat · W 180 cm', '3-seat · W 220 cm'],
    specs: [{ label: 'Frame', value: 'Solid timber construction' }, { label: 'Upholstery', value: 'Soft textured fabric' }, { label: 'Cushioning', value: 'Supportive foam filling' }, { label: 'Legs', value: 'Tapered solid oak' }],
    materialsCare: 'Vacuum upholstery gently and blot spills promptly with a clean, damp cloth. Follow the care instructions supplied for your selected fabric.',
    photos: [['sofa', 'Product'], ['living', 'InRoom'], ['sofa-material', 'Material'], ['sofa-detail', 'Detail']],
  },
  {
    slug: 'serenity-lounge-chair', name: 'Serenity lounge chair', collection: 'living', category: 'Other',
    price: 24000, material: 'Wood & fabric', featured: true, stock: 3,
    shortDescription: 'A sculptural timber frame and a soft cushion make a comfortable corner for a quiet moment.',
    description: 'A sculptural timber frame and a soft cushion make a comfortable corner for a quiet moment. Curved walnut runners give a gentle rocking motion.',
    dimensions: 'W 75 × D 90 × H 95 cm', finishes: [WALNUT, OAK],
    specs: [{ label: 'Frame', value: 'Solid walnut' }, { label: 'Cushion', value: 'Woven fabric, removable cover' }],
    materialsCare: 'Wipe the frame with a soft, dry cloth. Cushion covers can be removed for dry cleaning.',
    photos: [['chair', 'Product'], ['living', 'InRoom'], ['chair-material', 'Material'], ['chair-detail', 'Detail']],
  },
  {
    slug: 'round-coffee-table', name: 'Round coffee table', collection: 'living', category: 'Table',
    price: 18500, material: 'Walnut', featured: true, stock: 5,
    shortDescription: 'Warm wood tones and a sculptural base. A thoughtful focal point for your living space.',
    dimensions: 'Ø 90 × H 45 cm', finishes: [WALNUT, OAK],
    specs: [{ label: 'Top', value: 'Solid walnut, 25 mm' }, { label: 'Base', value: 'Steam-bent walnut' }],
    materialsCare: 'Dust with a soft, dry cloth. Use coasters, avoid standing water, harsh cleaners and prolonged direct sunlight.',
    photos: [['table', 'Product'], ['living', 'InRoom'], ['table-detail', 'Detail']],
  },
  {
    slug: 'soft-upholstered-bed', name: 'Soft upholstered bed', collection: 'bedroom', category: 'Bed',
    price: 65000, material: 'Fabric', isMadeToOrder: true, leadTimeWeeks: 5,
    shortDescription: 'A soft upholstered frame with an understated silhouette for restful spaces.',
    sizeOptions: ['160 × 200 cm', '180 × 200 cm'], finishes: [ASH, OAK],
    specs: [{ label: 'Headboard', value: 'Padded, low profile' }, { label: 'Legs', value: 'Solid timber' }, { label: 'Slats', value: 'Sprung beech slats included' }],
    materialsCare: 'Vacuum the headboard regularly. Mattress not included.',
    photos: [['bed', 'Product'], ['bedroom', 'InRoom'], ['bed-material', 'Material']],
  },
  {
    slug: 'fitted-oak-cabinet', name: 'Fitted oak cabinet', collection: 'storage', category: 'Cabinet',
    price: 32000, material: 'Oak finish', isMadeToOrder: true, leadTimeWeeks: 3,
    shortDescription: 'Warm timber storage that balances open display with everyday organization.',
    dimensions: 'W 120 × D 45 × H 80 cm', finishes: [OAK, WALNUT],
    specs: [{ label: 'Body', value: 'Veneered board on solid frame' }, { label: 'Doors', value: 'Soft-close hinges' }],
    photos: [['cabinet', 'Product'], ['cabinet-detail', 'Detail']],
  },
  {
    slug: 'natural-dining-chair', name: 'Natural dining chair', collection: 'dining', category: 'Other',
    price: 9500, material: 'Natural oak', stock: 12,
    shortDescription: 'A timeless wooden chair with clean lines and a naturally warm finish.',
    dimensions: 'W 46 × D 50 × H 88 cm', finishes: [OAK, WALNUT, ASH],
    specs: [{ label: 'Seat', value: 'Shaped solid oak' }, { label: 'Back', value: 'Turned spindles' }],
    photos: [['diningchair', 'Product'], ['hero', 'InRoom'], ['diningchair-detail', 'Detail']],
  },
];

const COLLECTION_IMAGES = { living: 'living', dining: 'hero', bedroom: 'bedroom', storage: 'cabinet' };

// ── Home page content ───────────────────────────────────────────────────────
const STATS = {
  show: true,
  items: [
    { value: '500', suffix: '+', label: 'Projects completed' },
    { value: '350', suffix: '+', label: 'Customers served' },
    { value: '8', suffix: '+', label: 'Years of experience' },
    { value: '6', suffix: '', label: 'Specialist services' },
  ],
};

const TESTIMONIALS = [
  {
    author: 'Sample customer 01', location: 'Living room, Bole',
    quote: 'The whole room feels warmer and more like us. Every detail, from the natural finish to the fit, makes the space feel considered.',
  },
  {
    author: 'Sample customer 02', location: 'Fitted kitchen, CMC',
    quote: 'From the first design conversation to the final details, the team helped us create a space that feels like home.',
  },
];

const NEWS = [
  {
    title: 'Introducing the natural collection',
    content: 'Our new natural collection brings warm oak, walnut and soft textured fabrics together in pieces made for everyday living.\n\nEvery piece can be made in three finishes — natural oak, walnut and light ash — and most can be made to your measurements. Visit the shop to see the full collection, or talk to us about a custom size.',
    photos: ['living', 'sofa'], daysAgo: 3,
  },
  {
    title: 'Behind the scenes: from sketch to finish',
    content: 'Every AddHomes piece starts as a conversation. We listen, measure your space and sketch ideas together. Once you approve the design and finish, our workshop in Addis Ababa combines traditional joinery with CNC precision.\n\nWe will keep you updated at every step — you can follow your order from the workshop to your door in “My orders”.',
    photos: ['cabinet-detail', 'table-detail'], daysAgo: 12,
  },
  {
    title: 'Caring for solid wood furniture',
    content: 'Solid wood is a natural material that lives with your home. Dust with a soft, dry cloth, wipe spills promptly and avoid placing pieces in strong direct sunlight or next to heaters.\n\nOnce or twice a year, a little furniture wax keeps oak and walnut looking their best. Ask our team for the right care product for your finish.',
    photos: ['chair-material'], daysAgo: 30,
  },
];

const INQUIRIES = [
  { type: 'Bespoke', name: 'Sample — Hana T.', phone: '0911 000 101', email: `hana${DEMO_EMAIL_DOMAIN}`, message: 'We are renovating our apartment and would like a fitted kitchen and a TV wall in walnut. Could someone visit to measure next week?' },
  { type: 'CustomSize', name: 'Sample — Yonas M.', phone: '0911 000 102', email: '', message: "I'm interested in the Soft upholstered bed in a custom size: 200 × 200 cm.", product: 'soft-upholstered-bed' },
  { type: 'General', name: 'Sample — Selam A.', phone: '0911 000 103', email: `selam${DEMO_EMAIL_DOMAIN}`, message: 'Do you deliver outside Addis Ababa, for example to Adama?', status: 'Contacted' },
];

const SUBSCRIBERS = ['abebe', 'marta', 'dawit', 'liya'].map((n) => `${n}${DEMO_EMAIL_DOMAIN}`);

// Orders for customer@example.com so "My orders" shows every stage of the timeline
const ORDERS = [
  { piece: 'hollis-sofa', finish: 'Walnut', size: '3-seat · W 220 cm', status: 'UnderProcess', daysAgo: 9, payments: ['deposit'], production: 60 },
  { piece: 'soft-upholstered-bed', finish: 'Light ash', size: '160 × 200 cm', status: 'Completed', daysAgo: 35, payments: ['deposit'], production: 100 },
  { piece: 'round-coffee-table', finish: 'Walnut', status: 'Delivered', daysAgo: 60, payments: ['full'] },
  { piece: 'natural-dining-chair', finish: 'Natural oak', quantity: 4, status: 'OrderSubmitted', daysAgo: 1, payments: [] },
];

const daysAgo = (n) => new Date(Date.now() - n * 86400000);

// ── Helpers ─────────────────────────────────────────────────────────────────
async function upsertSetting(key, patch) {
  const current = await prisma.siteSetting.findUnique({ where: { key } });
  const value = { ...(current?.value || {}), ...patch };
  await prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
}

async function seedCatalogue() {
  for (const piece of PIECES) {
    const category = await prisma.category.upsert({ where: { name: piece.category }, update: {}, create: { name: piece.category } });
    const collection = await prisma.collection.findUnique({ where: { slug: piece.collection } });
    const data = {
      name: piece.name,
      categoryId: category.id,
      collectionId: collection?.id ?? null,
      color: piece.finishes?.[0]?.name || 'Natural',
      price: piece.price,
      stockQuantity: piece.stock ?? 0,
      featured: Boolean(piece.featured),
      isMadeToOrder: Boolean(piece.isMadeToOrder),
      leadTimeWeeks: piece.leadTimeWeeks ?? null,
      shortDescription: piece.shortDescription,
      description: piece.description || piece.shortDescription,
      material: piece.material,
      dimensions: piece.dimensions || null,
      finishes: piece.finishes || undefined,
      sizeOptions: piece.sizeOptions || undefined,
      specs: piece.specs || undefined,
      materialsCare: piece.materialsCare || null,
      isPublished: true,
    };
    const existing = await prisma.finishedProduct.findUnique({ where: { slug: piece.slug } });
    const product = existing
      ? await prisma.finishedProduct.update({ where: { id: existing.id }, data })
      : await prisma.finishedProduct.create({ data: { ...data, slug: piece.slug } });

    await prisma.photo.deleteMany({ where: { finishedProductId: product.id } });
    await prisma.photo.createMany({
      data: piece.photos.map(([img, kind], i) => ({
        url: IMG(img), kind, sortOrder: i, finishedProductId: product.id,
        description: `${piece.name} — ${{ Product: 'product', InRoom: 'in a room', Material: 'material close-up', Detail: 'detail' }[kind]}`,
      })),
    });
  }
  for (const [slug, img] of Object.entries(COLLECTION_IMAGES)) {
    await prisma.collection.updateMany({ where: { slug }, data: { imageUrl: IMG(img) } });
  }
  console.log(`✓ ${PIECES.length} pieces with galleries, collection photos`);
}

async function seedHomeContent() {
  await upsertSetting('stats', STATS);
  await upsertSetting('contact', { hours: 'Mon – Sat · 8:30 – 18:00 (sample)' });
  await prisma.testimonial.deleteMany({ where: { author: { in: TESTIMONIALS.map((t) => t.author) } } });
  await prisma.testimonial.createMany({ data: TESTIMONIALS.map((t, i) => ({ ...t, sortOrder: i, isActive: true })) });
  console.log('✓ stats band, sample opening hours, 2 sample testimonials');
}

async function seedNews() {
  const author = await prisma.user.findFirst({ where: { role: 'SuperAdmin' } });
  for (const post of NEWS) {
    await prisma.newsPost.deleteMany({ where: { title: post.title } });
    await prisma.newsPost.create({
      data: {
        title: post.title,
        content: post.content,
        status: 'Published',
        publishDate: daysAgo(post.daysAgo),
        authorId: author?.id ?? null,
        photos: { create: post.photos.map((img) => ({ url: IMG(img), description: post.title })) },
      },
    });
  }
  console.log(`✓ ${NEWS.length} news posts`);
}

async function seedInquiriesAndNewsletter() {
  await removeInquiriesAndNewsletter();
  for (const q of INQUIRIES) {
    const product = q.product ? await prisma.finishedProduct.findUnique({ where: { slug: q.product } }) : null;
    await prisma.inquiry.create({
      data: { type: q.type, name: q.name, phone: q.phone, email: q.email || null, message: q.message, productId: product?.id ?? null, status: q.status || 'New' },
    });
  }
  await prisma.newsletterSubscriber.createMany({ data: SUBSCRIBERS.map((email) => ({ email })), skipDuplicates: true });
  console.log(`✓ ${INQUIRIES.length} sample inquiries, ${SUBSCRIBERS.length} newsletter sign-ups`);
}

async function seedOrders() {
  const customer = await prisma.user.findUnique({ where: { email: 'customer@example.com' } });
  if (!customer) {
    console.log('• skipped demo orders (customer@example.com not found — run the main seed first)');
    return;
  }
  await removeOrders();
  const address = (await prisma.address.findFirst({ where: { userId: customer.id } }))
    || (await prisma.address.create({ data: { userId: customer.id, street: 'Bole Road, near Edna Mall', city: 'Addis Ababa', isDefault: true } }));

  for (const o of ORDERS) {
    const product = await prisma.finishedProduct.findUnique({ where: { slug: o.piece } });
    if (!product) continue;
    const quantity = o.quantity || 1;
    const total = Number(product.price) * quantity;
    const isCustom = product.isMadeToOrder;
    const created = daysAgo(o.daysAgo);

    const order = await prisma.order.create({
      data: {
        userId: customer.id,
        deliveryAddressId: address.id,
        productId: product.id,
        productName: product.name,
        quantity,
        isCustom,
        customNotes: `${DEMO_TAG} sample order for reviewing the order timeline`,
        status: o.status,
        totalPrice: total,
        depositAmount: isCustom ? total / 2 : null,
        selectedFinish: o.finish || null,
        selectedSize: o.size || null,
        createdAt: created,
      },
    });
    await prisma.order.update({ where: { id: order.id }, data: { orderNumber: `AH-${created.getFullYear()}-${String(order.id).padStart(5, '0')}` } });

    for (const type of o.payments) {
      await prisma.payment.create({
        data: {
          orderId: order.id,
          amount: type === 'deposit' ? total / 2 : total,
          method: 'Chapa',
          status: 'Completed',
          paymentType: type,
          transactionRef: `demo-${order.id}-${type}`,
          createdAt: new Date(created.getTime() + 3600000),
        },
      });
    }

    if (o.production !== undefined) {
      await prisma.productionRecord.create({
        data: {
          orderId: order.id,
          categoryId: product.categoryId,
          title: `${product.name} — ${o.finish || ''}`.trim(),
          status: o.production >= 100 ? 'Completed' : 'UnderProcess',
          progressPercentage: o.production,
          startedDate: new Date(created.getTime() + 86400000),
          submittingDate: o.production >= 100 ? daysAgo(Math.max(o.daysAgo - 25, 1)) : null,
          workInstructions: `${DEMO_TAG} ${o.finish || ''} finish${o.size ? `, ${o.size}` : ''}`,
        },
      });
    }
  }
  console.log(`✓ ${ORDERS.length} orders for customer@example.com (submitted, in the workshop, crafted, delivered)`);
}

// ── Removal ─────────────────────────────────────────────────────────────────
async function removeOrders() {
  const orders = await prisma.order.findMany({ where: { customNotes: { startsWith: DEMO_TAG } }, select: { id: true } });
  const ids = orders.map((o) => o.id);
  if (!ids.length) return 0;
  await prisma.productionRecord.deleteMany({ where: { orderId: { in: ids } } });
  await prisma.payment.deleteMany({ where: { orderId: { in: ids } } });
  await prisma.order.deleteMany({ where: { id: { in: ids } } });
  return ids.length;
}

async function removeInquiriesAndNewsletter() {
  await prisma.inquiry.deleteMany({ where: { OR: [{ name: { startsWith: 'Sample — ' } }, { email: { endsWith: DEMO_EMAIL_DOMAIN } }] } });
  await prisma.newsletterSubscriber.deleteMany({ where: { email: { endsWith: DEMO_EMAIL_DOMAIN } } });
}

async function removeAll() {
  const orders = await removeOrders();
  await removeInquiriesAndNewsletter();
  await prisma.newsPost.deleteMany({ where: { title: { in: NEWS.map((n) => n.title) } } });
  await prisma.testimonial.deleteMany({ where: { author: { in: TESTIMONIALS.map((t) => t.author) } } });
  await upsertSetting('stats', { show: false });
  const contact = await prisma.siteSetting.findUnique({ where: { key: 'contact' } });
  if (contact?.value?.hours?.includes('(sample)')) await upsertSetting('contact', { hours: '' });
  for (const [slug, img] of Object.entries(COLLECTION_IMAGES)) {
    await prisma.collection.updateMany({ where: { slug, imageUrl: IMG(img) }, data: { imageUrl: null } });
  }
  const { count } = await prisma.finishedProduct.deleteMany({ where: { slug: { in: PIECES.map((p) => p.slug) } } });
  console.log(`Removed ${count} demo pieces, ${orders} demo orders, demo news, testimonials, inquiries and sign-ups; stats band hidden.`);
}

async function main() {
  if (process.argv.includes('--remove')) return removeAll();
  await seedCatalogue();
  await seedHomeContent();
  await seedNews();
  await seedInquiriesAndNewsletter();
  await seedOrders();
  console.log('\nDemo content ready. Customer login: customer@example.com / password123 → "My orders".');
  return undefined;
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
