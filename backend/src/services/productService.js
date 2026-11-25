const prisma = require('../config/db');
const { uniqueProductSlug } = require('../utils/slugify');

const PRODUCT_INCLUDE = {
    category: true,
    collection: true,
    photos: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] },
};

const PHOTO_KINDS = ['Product', 'InRoom', 'Material', 'Detail'];

/** Accept plain URL strings or { url, description, kind, sortOrder } objects. */
function normalizePhotos(photos = []) {
    return photos
        .map((p, index) => (typeof p === 'string' ? { url: p } : p))
        .filter((p) => p && p.url)
        .map((p, index) => ({
            url: p.url,
            description: p.description || null,
            // undefined = not specified (plain URL string): keep an existing photo's role
            kind: PHOTO_KINDS.includes(p.kind) ? p.kind : undefined,
            sortOrder: Number.isInteger(p.sortOrder) ? p.sortOrder : index,
        }));
}

/** Map storefront fields from the request body to Prisma data (only keys that were sent). */
function storefrontFields(body) {
    const data = {};
    const text = ['shortDescription', 'material', 'dimensions', 'materialsCare'];
    text.forEach((k) => {
        if (body[k] !== undefined) data[k] = body[k] === '' ? null : body[k];
    });
    ['finishes', 'sizeOptions', 'specs'].forEach((k) => {
        if (body[k] !== undefined) data[k] = Array.isArray(body[k]) && body[k].length ? body[k] : null;
    });
    if (body.isMadeToOrder !== undefined) data.isMadeToOrder = Boolean(body.isMadeToOrder);
    if (body.isPublished !== undefined) data.isPublished = Boolean(body.isPublished);
    if (body.leadTimeWeeks !== undefined) {
        data.leadTimeWeeks = body.leadTimeWeeks === null || body.leadTimeWeeks === '' ? null : parseInt(body.leadTimeWeeks, 10);
    }
    if (body.sortOrder !== undefined) data.sortOrder = parseInt(body.sortOrder, 10) || 0;
    if (body.collectionId !== undefined) {
        data.collectionId = body.collectionId === null || body.collectionId === '' ? null : parseInt(body.collectionId, 10);
    }
    return data;
}

async function getAllProducts(query = {}) {
    const where = {};

    if (query.categoryId) where.categoryId = parseInt(query.categoryId);
    if (query.collectionId) where.collectionId = parseInt(query.collectionId);
    if (query.featured !== undefined) where.featured = query.featured === 'true' || query.featured === true;
    if (query.color) where.color = { contains: query.color, mode: 'insensitive' };

    // Search across name and description
    if (query.search) {
        where.OR = [
            { name: { contains: query.search, mode: 'insensitive' } },
            { description: { contains: query.search, mode: 'insensitive' } },
        ];
    }

    // Price range filters
    if (query.minPrice || query.maxPrice) {
        where.price = {};
        if (query.minPrice) where.price.gte = parseFloat(query.minPrice);
        if (query.maxPrice) where.price.lte = parseFloat(query.maxPrice);
    }

    return prisma.finishedProduct.findMany({
        where,
        include: PRODUCT_INCLUDE,
        orderBy: { id: 'asc' },
    });
}

/**
 * Get a single finished product by ID.
 */
async function getProductById(id) {
    const product = await prisma.finishedProduct.findUnique({
        where: { id },
        include: PRODUCT_INCLUDE,
    });
    if (!product) {
        const err = new Error('Product not found');
        err.statusCode = 404;
        throw err;
    }
    return product;
}

/**
 * Create a new finished product.
 */
async function createProduct(data) {
    const {
        name,
        categoryId,
        photos = [],
        color,
        stockQuantity,
        price,
        description = null,
        featured = false,
        slug,
    } = data;

    return prisma.finishedProduct.create({
        data: {
            name,
            categoryId: parseInt(categoryId),
            color,
            stockQuantity: parseInt(stockQuantity),
            price: price ? parseFloat(price) : null,
            description,
            featured,
            slug: await uniqueProductSlug(prisma, slug || name),
            ...storefrontFields(data),
            photos: { create: normalizePhotos(photos).map((p) => ({ ...p, kind: p.kind || 'Product' })) },
        },
        include: PRODUCT_INCLUDE,
    });
}

/**
 * Update an existing finished product.
 * Photos are reconciled by URL so unchanged photos keep their ids.
 */
async function updateProduct(id, updateData) {
    const existing = await prisma.finishedProduct.findUnique({
        where: { id },
        include: { photos: true },
    });
    if (!existing) {
        const err = new Error('Product not found');
        err.statusCode = 404;
        throw err;
    }

    const { photos, slug, ...body } = updateData;

    const fields = {};
    ['name', 'color', 'description', 'featured'].forEach((k) => {
        if (body[k] !== undefined) fields[k] = body[k];
    });
    if (body.categoryId) fields.categoryId = parseInt(body.categoryId);
    if (body.stockQuantity !== undefined) fields.stockQuantity = parseInt(body.stockQuantity);
    if (body.price !== undefined) fields.price = body.price === null ? null : parseFloat(body.price);
    Object.assign(fields, storefrontFields(body));

    // Slugs stay stable when a product is renamed; they change only when explicitly edited.
    if (slug) fields.slug = await uniqueProductSlug(prisma, slug, id);
    else if (!existing.slug) fields.slug = await uniqueProductSlug(prisma, fields.name || existing.name, id);

    return prisma.$transaction(async (tx) => {
        if (photos !== undefined) {
            const wanted = normalizePhotos(Array.isArray(photos) ? photos : []);
            const wantedUrls = new Set(wanted.map((p) => p.url));
            const byUrl = new Map(existing.photos.map((p) => [p.url, p]));

            const removed = existing.photos.filter((p) => !wantedUrls.has(p.url)).map((p) => p.id);
            if (removed.length) await tx.photo.deleteMany({ where: { id: { in: removed } } });

            for (const photo of wanted) {
                const current = byUrl.get(photo.url);
                if (current) {
                    await tx.photo.update({
                        where: { id: current.id },
                        data: {
                            kind: photo.kind || current.kind,
                            sortOrder: photo.sortOrder,
                            description: photo.description ?? current.description,
                        },
                    });
                } else {
                    await tx.photo.create({ data: { ...photo, kind: photo.kind || 'Product', finishedProductId: id } });
                }
            }
        }

        return tx.finishedProduct.update({
            where: { id },
            data: fields,
            include: PRODUCT_INCLUDE,
        });
    });
}

/**
 * Delete a finished product by ID.
 */
async function deleteProduct(id) {
    const existing = await prisma.finishedProduct.findUnique({ where: { id } });
    if (!existing) {
        const err = new Error('Product not found');
        err.statusCode = 404;
        throw err;
    }

    await prisma.finishedProduct.delete({ where: { id } });
    return { message: 'Deleted' };
}

/**
 * Delete a specific photo by ID.
 */
async function deletePhoto(photoId) {
    const photo = await prisma.photo.findUnique({ where: { id: photoId } });
    if (!photo) {
        const err = new Error('Photo not found');
        err.statusCode = 404;
        throw err;
    }

    // Verify the photo belongs to a finished product (not production or news)
    if (!photo.finishedProductId) {
        const err = new Error('Photo does not belong to a product');
        err.statusCode = 400;
        throw err;
    }

    await prisma.photo.delete({ where: { id: photoId } });
    return { message: 'Photo deleted successfully' };
}

module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    deletePhoto,
};
