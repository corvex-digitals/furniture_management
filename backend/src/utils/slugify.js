/** Turn a product or collection name into a URL slug: "Oak Dining Table" → "oak-dining-table". */
function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * Return a slug that is unique within FinishedProduct, suffixing -2, -3 … if needed.
 * `excludeId` lets an existing product keep its own slug.
 */
async function uniqueProductSlug(prisma, base, excludeId = null) {
  const root = slugify(base) || 'piece';
  let candidate = root;
  for (let n = 2; n < 1000; n += 1) {
    const clash = await prisma.finishedProduct.findFirst({
      where: { slug: candidate, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
      select: { id: true },
    });
    if (!clash) return candidate;
    candidate = `${root}-${n}`;
  }
  return `${root}-${Date.now()}`;
}

module.exports = { slugify, uniqueProductSlug };
