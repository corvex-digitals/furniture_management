const prisma = require('../config/db');

// ────────────────────────────────────────────────
// Serialisers: never expose stock counts or internal fields to customers
// ────────────────────────────────────────────────

const PHOTO_KIND_ORDER = { Product: 0, InRoom: 1, Material: 2, Detail: 3 };

function sortPhotos(photos = []) {
  return [...photos].sort(
    (a, b) =>
      (PHOTO_KIND_ORDER[a.kind] ?? 9) - (PHOTO_KIND_ORDER[b.kind] ?? 9) ||
      a.sortOrder - b.sortOrder ||
      a.id - b.id
  );
}

function toPublicProduct(p) {
  const inStock = p.stockQuantity > 0;
  return {
    id: p.id,
    slug: p.slug || String(p.id),
    name: p.name,
    shortDescription: p.shortDescription,
    description: p.description,
    price: p.price !== null && p.price !== undefined ? Number(p.price) : null,
    color: p.color,
    material: p.material,
    dimensions: p.dimensions,
    finishes: Array.isArray(p.finishes) ? p.finishes : [],
    sizeOptions: Array.isArray(p.sizeOptions) ? p.sizeOptions : [],
    materialsCare: p.materialsCare,
    specs: Array.isArray(p.specs) ? p.specs : [],
    isMadeToOrder: p.isMadeToOrder || !inStock,
    leadTimeWeeks: p.leadTimeWeeks,
    inStock,
    featured: p.featured,
    collection: p.collection
      ? { id: p.collection.id, name: p.collection.name, slug: p.collection.slug }
      : null,
    photos: sortPhotos(p.photos).map((ph) => ({
      id: ph.id,
      url: ph.url,
      kind: ph.kind,
      alt: ph.description || p.name,
    })),
  };
}

const productInclude = { collection: true, photos: true };

// ────────────────────────────────────────────────
// Catalogue
// ────────────────────────────────────────────────

const SORTS = {
  featured: [{ featured: 'desc' }, { sortOrder: 'asc' }, { id: 'desc' }],
  newest: [{ createdAt: 'desc' }],
  price_asc: [{ price: { sort: 'asc', nulls: 'last' } }],
  price_desc: [{ price: { sort: 'desc', nulls: 'last' } }],
};

async function listProducts(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(query.limit, 10) || 12));

  const where = { isPublished: true };
  if (query.collection) where.collection = { slug: String(query.collection) };
  if (query.featured === 'true') where.featured = true;
  if (query.search) {
    const term = String(query.search).trim().slice(0, 100);
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { shortDescription: { contains: term, mode: 'insensitive' } },
      { description: { contains: term, mode: 'insensitive' } },
      { material: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [total, rows] = await prisma.$transaction([
    prisma.finishedProduct.count({ where }),
    prisma.finishedProduct.findMany({
      where,
      include: productInclude,
      orderBy: SORTS[query.sort] || SORTS.featured,
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return {
    items: rows.map(toPublicProduct),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/** Look up by slug; numeric values also match the id so old /products/:id links keep working. */
async function getProduct(slugOrId) {
  const value = String(slugOrId);
  const or = [{ slug: value }];
  if (/^\d+$/.test(value)) or.push({ id: parseInt(value, 10) });

  const product = await prisma.finishedProduct.findFirst({
    where: { isPublished: true, OR: or },
    include: productInclude,
  });
  if (!product) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }
  return toPublicProduct(product);
}

async function getRelatedProducts(slugOrId, limit = 3) {
  const product = await getProduct(slugOrId);
  const related = product.collection
    ? await prisma.finishedProduct.findMany({
        where: { isPublished: true, collectionId: product.collection.id, NOT: { id: product.id } },
        include: productInclude,
        orderBy: SORTS.featured,
        take: limit,
      })
    : [];

  if (related.length < limit) {
    const fill = await prisma.finishedProduct.findMany({
      where: { isPublished: true, NOT: { id: { in: [product.id, ...related.map((r) => r.id)] } } },
      include: productInclude,
      orderBy: SORTS.featured,
      take: limit - related.length,
    });
    related.push(...fill);
  }
  return related.map(toPublicProduct);
}

async function listCollections() {
  const collections = await prisma.collection.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      _count: { select: { products: { where: { isPublished: true } } } },
      // Fallback cover image: the first photo of the first product in the collection
      products: {
        where: { isPublished: true },
        orderBy: SORTS.featured,
        take: 1,
        include: { photos: true },
      },
    },
  });

  return collections.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    imageUrl: c.imageUrl || null, // a photo chosen for the collection itself
    coverUrl: sortPhotos(c.products[0]?.photos)[0]?.url || null, // fallback: first product photo
    productCount: c._count.products,
  }));
}

// ────────────────────────────────────────────────
// Site content (contact, socials, stats) with code defaults
// ────────────────────────────────────────────────

const DEFAULT_SETTINGS = {
  contact: {
    phone: '0905488848',
    whatsapp: '',
    telegram: '',
    email: 'info@addhomescreative.com',
    address: 'Shegole Mender-7, Addis Ababa, Ethiopia',
    hours: '',
  },
  socials: {
    instagram: 'https://www.instagram.com/Addhomescreative',
    tiktok: 'https://www.tiktok.com/@addhomes',
    facebook: '',
    telegram: '',
  },
  // Shown on the home page only when `show` is true — keep real figures only.
  stats: {
    show: false,
    items: [
      { value: '500', suffix: '+', label: 'Projects completed' },
      { value: '350', suffix: '+', label: 'Customers served' },
      { value: '8', suffix: '+', label: 'Years of experience' },
      { value: '6', suffix: '', label: 'Specialist services' },
    ],
  },
  delivery: {
    note:
      'We confirm delivery availability and an estimated lead time for your location before production starts. Installation for fitted pieces is arranged with our team.',
  },
};

const PUBLIC_SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);

async function getSiteSettings() {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: PUBLIC_SETTING_KEYS } } });
  const merged = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  for (const row of rows) {
    merged[row.key] =
      row.value && typeof row.value === 'object' && !Array.isArray(row.value)
        ? { ...merged[row.key], ...row.value }
        : row.value;
  }
  return merged;
}

async function updateSiteSetting(key, value) {
  if (!PUBLIC_SETTING_KEYS.includes(key)) {
    const err = new Error(`Unknown setting "${key}"`);
    err.statusCode = 400;
    throw err;
  }
  return prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
}

// ────────────────────────────────────────────────
// Testimonials
// ────────────────────────────────────────────────

function listTestimonials({ includeInactive = false } = {}) {
  return prisma.testimonial.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  });
}

const createTestimonial = (data) => prisma.testimonial.create({ data });
const updateTestimonial = (id, data) => prisma.testimonial.update({ where: { id }, data });
const deleteTestimonial = (id) => prisma.testimonial.delete({ where: { id } });

// ────────────────────────────────────────────────
// Inquiries (bespoke projects, custom sizes, contact)
// ────────────────────────────────────────────────

// Plain-text labels for the guided request codes (used for the stored summary line).
const INQUIRY_LABELS = {
  changes: { size: 'size', fabric: 'fabric / colour', finish: 'wood / finish', other: 'something else' },
  pieceType: { sofa: 'Sofa', bed: 'Bed', wardrobe: 'Wardrobe', kitchen: 'Kitchen', doors: 'Doors', tv_wall: 'TV wall', other: 'Other' },
  timing: { month: 'within a month', quarter: 'in 1–3 months', flexible: 'flexible timing' },
  budget: { under50: 'budget under ETB 50,000', '50to150': 'budget ETB 50,000–150,000', over150: 'budget over ETB 150,000', unsure: 'budget not sure yet' },
};

/** One readable line for guided requests, e.g. "Change Hollis sofa: size, fabric / colour · in 1–3 months". */
function summarizeDetails(details, productName) {
  const parts = [];
  if (details.mode === 'change') {
    const what = (details.changes || []).map((c) => INQUIRY_LABELS.changes[c]).join(', ');
    parts.push(`Change ${productName || 'an existing piece'}${what ? `: ${what}` : ''}`);
  } else {
    parts.push(`New piece: ${INQUIRY_LABELS.pieceType[details.pieceType] || 'not specified'}`);
  }
  if (details.timing) parts.push(INQUIRY_LABELS.timing[details.timing]);
  if (details.budget) parts.push(INQUIRY_LABELS.budget[details.budget]);
  return parts.join(' · ');
}

async function createInquiry(data, userId = null) {
  let productId = data.productId ? parseInt(data.productId, 10) : null;
  let product = null;
  if (productId) {
    product = await prisma.finishedProduct.findUnique({ where: { id: productId }, select: { id: true, name: true } });
    if (!product) productId = null;
  }
  const details = data.details || null;
  const note = (data.message || '').trim();
  const message = details
    ? [summarizeDetails(details, product?.name), details.measurements?.trim(), note].filter(Boolean).join('\n\n')
    : note;
  return prisma.inquiry.create({
    data: {
      // Guided requests: changing an existing piece is a "CustomSize" inquiry, a new piece is "Bespoke".
      type: details ? (details.mode === 'change' ? 'CustomSize' : 'Bespoke') : data.type || 'General',
      name: data.name.trim(),
      phone: data.phone.trim(),
      email: data.email ? data.email.trim() : null,
      message,
      details: details ?? undefined,
      productId,
      userId,
    },
  });
}

function listInquiries(query = {}) {
  const where = {};
  if (query.status) where.status = query.status;
  if (query.type) where.type = query.type;
  return prisma.inquiry.findMany({
    where,
    include: { product: { select: { id: true, name: true, slug: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

const updateInquiryStatus = (id, status) => prisma.inquiry.update({ where: { id }, data: { status } });

// ────────────────────────────────────────────────
// Newsletter
// ────────────────────────────────────────────────

async function subscribe(email) {
  const normalized = email.trim().toLowerCase();
  // Idempotent: re-subscribing clears a previous unsubscribe and never reveals whether the email existed.
  await prisma.newsletterSubscriber.upsert({
    where: { email: normalized },
    update: { unsubscribedAt: null },
    create: { email: normalized },
  });
}

function listSubscribers() {
  return prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: 'desc' } });
}

// ────────────────────────────────────────────────
// Guest order tracking (order number + phone on the account)
// ────────────────────────────────────────────────

const digits = (s = '') => String(s).replace(/\D/g, '');

async function trackOrder(orderNumber, phone) {
  const notFound = () => {
    const err = new Error('We could not find an order with those details.');
    err.statusCode = 404;
    return err;
  };

  const order = await prisma.order.findUnique({
    where: { orderNumber: String(orderNumber).trim().toUpperCase() },
    include: {
      user: { select: { phone: true } },
      product: { include: { photos: true } },
      payments: { select: { status: true, paymentType: true, amount: true, createdAt: true } },
      productionRecord: { select: { status: true, progressPercentage: true, submittingDate: true } },
    },
  });
  if (!order) throw notFound();

  // Compare the last 9 digits so "0911…" and "+251911…" match.
  const given = digits(phone).slice(-9);
  const onFile = digits(order.user?.phone).slice(-9);
  if (!given || given.length < 9 || given !== onFile) throw notFound();

  const photo = order.product ? sortPhotos(order.product.photos)[0]?.url : null;
  return {
    orderNumber: order.orderNumber,
    productName: order.productName,
    productSlug: order.product?.slug || null,
    image: photo || null,
    quantity: order.quantity,
    selectedFinish: order.selectedFinish,
    selectedSize: order.selectedSize,
    isCustom: order.isCustom,
    status: order.status,
    totalPrice: order.totalPrice !== null ? Number(order.totalPrice) : null,
    depositAmount: order.depositAmount !== null ? Number(order.depositAmount) : null,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    production: order.productionRecord,
    payments: order.payments.map((p) => ({ ...p, amount: Number(p.amount) })),
  };
}

module.exports = {
  toPublicProduct,
  sortPhotos,
  listProducts,
  getProduct,
  getRelatedProducts,
  listCollections,
  getSiteSettings,
  updateSiteSetting,
  listTestimonials,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
  createInquiry,
  listInquiries,
  updateInquiryStatus,
  subscribe,
  listSubscribers,
  trackOrder,
  DEFAULT_SETTINGS,
};
