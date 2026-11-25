/** ETB 48,500 — or "Price on request" when a piece has no list price. */
export const formatPrice = (value, { onRequest = 'Price on request' } = {}) => {
  if (value === null || value === undefined || value === '' || Number.isNaN(Number(value))) return onRequest;
  return `ETB ${Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
};

export const formatDate = (value, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  value ? new Date(value).toLocaleDateString('en-GB', opts) : '';

/** "Made to order · about 4 weeks" style lead-time copy. */
export const leadTimeLabel = (product) => {
  if (!product) return '';
  if (!product.isMadeToOrder) return 'Ready to deliver';
  return product.leadTimeWeeks
    ? `Made to order · about ${product.leadTimeWeeks} week${product.leadTimeWeeks === 1 ? '' : 's'}`
    : 'Made to order';
};

/** tel: link from a local Ethiopian number, e.g. 0905488848 → +251905488848. */
export const telHref = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('251')) return `tel:+${digits}`;
  if (digits.startsWith('0')) return `tel:+251${digits.slice(1)}`;
  return `tel:${digits}`;
};
