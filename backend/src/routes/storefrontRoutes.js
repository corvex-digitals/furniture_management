/**
 * Customer-facing storefront API (/api/storefront).
 * Public reads are unauthenticated; public writes are validated and rate-limited.
 * /admin/* endpoints manage storefront content and require an Admin or Super Admin.
 */
const router = require('express').Router();
const Joi = require('joi');
const { Parser } = require('json2csv');
const prisma = require('../config/db');
const storefront = require('../services/storefrontService');
const authMiddleware = require('../middleware/authMiddleware');
const optionalAuth = require('../middleware/optionalAuth');
const rateLimit = require('../middleware/rateLimit');
const { requireRoles } = require('../middleware/roleMiddleware');
const { ADMIN_ROLES, SUPER_ADMIN_ROLES } = require('../constans/roles');
const { logAction } = require('../middleware/auditLogger');
const { slugify } = require('../utils/slugify');

// ── helpers ──
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const body = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    return next({ statusCode: 400, message: 'Validation failed', details: error.details.map((d) => d.message) });
  }
  req.body = value;
  return next();
};

const idParam = (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  if (!id || id <= 0 || String(id) !== req.params.id) {
    return next({ statusCode: 400, message: 'Invalid ID parameter', details: [] });
  }
  req.params.id = id;
  return next();
};

const phone = Joi.string().trim().pattern(/^[0-9+\-\s()]{9,20}$/).messages({
  'string.pattern.base': 'Please enter a valid phone number',
});

// Guided custom-request answers (codes; labels live in the frontend's utils/inquiryOptions.js)
const inquiryDetailsSchema = Joi.object({
  mode: Joi.string().valid('change', 'new').required(),
  changes: Joi.array().items(Joi.string().valid('size', 'fabric', 'finish', 'other')).unique().max(4).default([]),
  pieceType: Joi.string().valid('sofa', 'bed', 'wardrobe', 'kitchen', 'doors', 'tv_wall', 'other').allow(null),
  measurements: Joi.string().trim().max(1000).allow('', null),
  timing: Joi.string().valid('month', 'quarter', 'flexible').allow(null),
  budget: Joi.string().valid('under50', '50to150', 'over150', 'unsure').allow(null),
});

const inquirySchema = Joi.object({
  type: Joi.string().valid('Bespoke', 'CustomSize', 'General').default('General'),
  name: Joi.string().trim().min(2).max(120).required(),
  phone: phone.required(),
  email: Joi.string().trim().email().max(160).allow('', null),
  details: inquiryDetailsSchema.allow(null),
  // A message is required for plain inquiries; guided requests may leave it empty (a summary is generated).
  message: Joi.when('details', {
    is: Joi.object().required(),
    then: Joi.string().trim().max(3000).allow(''),
    otherwise: Joi.string().trim().min(5).max(3000).required(),
  }),
  productId: Joi.number().integer().positive().allow(null),
});

const newsletterSchema = Joi.object({ email: Joi.string().trim().email().max(160).required() });

const trackSchema = Joi.object({
  orderNumber: Joi.string().trim().max(40).required(),
  phone: phone.required(),
});

const testimonialSchema = Joi.object({
  quote: Joi.string().trim().min(5).max(1000).required(),
  author: Joi.string().trim().max(120).required(),
  location: Joi.string().trim().max(120).allow('', null),
  photoUrl: Joi.string().trim().max(500).allow('', null),
  isActive: Joi.boolean(),
  sortOrder: Joi.number().integer(),
});

const collectionSchema = Joi.object({
  name: Joi.string().trim().max(60).required(),
  slug: Joi.string().trim().max(60).pattern(/^[a-z0-9-]+$/).allow('', null),
  description: Joi.string().trim().max(500).allow('', null),
  imageUrl: Joi.string().trim().max(500).allow('', null),
  sortOrder: Joi.number().integer(),
  isActive: Joi.boolean(),
});

const writeLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 8 });
const trackLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });

// ════════════════ PUBLIC ════════════════

router.get('/products', wrap(async (req, res) => {
  res.json(await storefront.listProducts(req.query));
}));

router.get('/products/:slug', wrap(async (req, res) => {
  res.json(await storefront.getProduct(req.params.slug));
}));

router.get('/products/:slug/related', wrap(async (req, res) => {
  res.json(await storefront.getRelatedProducts(req.params.slug));
}));

router.get('/collections', wrap(async (req, res) => {
  res.json(await storefront.listCollections());
}));

router.get('/testimonials', wrap(async (req, res) => {
  res.json(await storefront.listTestimonials());
}));

router.get('/settings', wrap(async (req, res) => {
  res.json(await storefront.getSiteSettings());
}));

router.post('/inquiries', writeLimiter, optionalAuth, body(inquirySchema), wrap(async (req, res) => {
  const inquiry = await storefront.createInquiry(req.body, req.user?.id || null);
  await logAction(req, 'INQUIRY_CREATED', 'Inquiry', inquiry.id, `New ${inquiry.type} inquiry from ${inquiry.name}`);
  res.status(201).json({ message: 'Thank you — our team will contact you shortly.', id: inquiry.id });
}));

router.post('/newsletter', writeLimiter, body(newsletterSchema), wrap(async (req, res) => {
  await storefront.subscribe(req.body.email);
  res.status(201).json({ message: 'You are subscribed. Thank you!' });
}));

router.post('/track', trackLimiter, body(trackSchema), wrap(async (req, res) => {
  res.json(await storefront.trackOrder(req.body.orderNumber, req.body.phone));
}));

// ════════════════ ADMIN ════════════════

const admin = require('express').Router();
admin.use(authMiddleware, requireRoles(ADMIN_ROLES));

// Inquiries
admin.get('/inquiries', wrap(async (req, res) => {
  res.json(await storefront.listInquiries(req.query));
}));
admin.patch('/inquiries/:id', idParam,
  body(Joi.object({ status: Joi.string().valid('New', 'Contacted', 'Converted', 'Closed').required() })),
  wrap(async (req, res) => {
    const inquiry = await storefront.updateInquiryStatus(req.params.id, req.body.status);
    await logAction(req, 'INQUIRY_UPDATED', 'Inquiry', inquiry.id, `Inquiry marked ${inquiry.status}`);
    res.json(inquiry);
  }));

// Newsletter
admin.get('/newsletter', wrap(async (req, res) => {
  const subscribers = await storefront.listSubscribers();
  if (req.query.format === 'csv') {
    const csv = new Parser({ fields: ['email', 'createdAt', 'unsubscribedAt'] }).parse(subscribers);
    res.header('Content-Type', 'text/csv');
    res.attachment('newsletter-subscribers.csv');
    return res.send(csv);
  }
  return res.json(subscribers);
}));

// Testimonials
admin.get('/testimonials', wrap(async (req, res) => {
  res.json(await storefront.listTestimonials({ includeInactive: true }));
}));
admin.post('/testimonials', body(testimonialSchema), wrap(async (req, res) => {
  res.status(201).json(await storefront.createTestimonial(req.body));
}));
admin.put('/testimonials/:id', idParam, body(testimonialSchema.fork(['quote', 'author'], (s) => s.optional())),
  wrap(async (req, res) => {
    res.json(await storefront.updateTestimonial(req.params.id, req.body));
  }));
admin.delete('/testimonials/:id', idParam, wrap(async (req, res) => {
  await storefront.deleteTestimonial(req.params.id);
  res.json({ message: 'Testimonial deleted' });
}));

// Collections
admin.get('/collections', wrap(async (req, res) => {
  res.json(await prisma.collection.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }));
}));
admin.post('/collections', body(collectionSchema), wrap(async (req, res) => {
  const data = { ...req.body, slug: req.body.slug || slugify(req.body.name) };
  res.status(201).json(await prisma.collection.create({ data }));
}));
admin.put('/collections/:id', idParam, body(collectionSchema.fork(['name'], (s) => s.optional())),
  wrap(async (req, res) => {
    const data = { ...req.body };
    if (data.slug === '' || data.slug === null) delete data.slug;
    res.json(await prisma.collection.update({ where: { id: req.params.id }, data }));
  }));
admin.delete('/collections/:id', idParam, wrap(async (req, res) => {
  await prisma.collection.delete({ where: { id: req.params.id } });
  res.json({ message: 'Collection deleted' });
}));

// Site settings (Super Admin)
admin.put('/settings/:key', requireRoles(SUPER_ADMIN_ROLES),
  body(Joi.object({ value: Joi.alternatives().try(Joi.object(), Joi.array()).required() })),
  wrap(async (req, res) => {
    const setting = await storefront.updateSiteSetting(req.params.key, req.body.value);
    await logAction(req, 'CONTENT_UPDATED', 'SiteSetting', null, `Updated storefront setting "${req.params.key}"`);
    res.json(setting);
  }));

router.use('/admin', admin);

module.exports = router;
