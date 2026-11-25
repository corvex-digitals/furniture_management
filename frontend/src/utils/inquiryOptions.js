/**
 * Options for the guided custom-request form. The `value` codes are validated by the backend
 * (storefrontRoutes.js → inquiryDetailsSchema); labels can be reworded freely here.
 * Budget ranges are placeholders — adjust them to AddHomes' real price levels.
 */
export const CHANGE_OPTIONS = [
  { value: 'size', label: 'Size' },
  { value: 'fabric', label: 'Fabric / colour' },
  { value: 'finish', label: 'Wood / finish' },
  { value: 'other', label: 'Something else' },
];

export const PIECE_TYPES = [
  { value: 'sofa', label: 'Sofa' },
  { value: 'bed', label: 'Bed' },
  { value: 'wardrobe', label: 'Wardrobe' },
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'doors', label: 'Doors' },
  { value: 'tv_wall', label: 'TV wall' },
  { value: 'other', label: 'Other' },
];

export const TIMING_OPTIONS = [
  { value: 'month', label: 'Within a month' },
  { value: 'quarter', label: '1–3 months' },
  { value: 'flexible', label: 'Flexible' },
];

export const BUDGET_OPTIONS = [
  { value: 'under50', label: 'Under ETB 50,000' },
  { value: '50to150', label: 'ETB 50,000–150,000' },
  { value: 'over150', label: 'Over ETB 150,000' },
  { value: 'unsure', label: 'Not sure yet' },
];

const labelOf = (list, value) => list.find((o) => o.value === value)?.label;

/** Short labels for an inquiry's guided answers (for the admin list), e.g. ["Change: Hollis sofa", "Size", …]. */
export const describeDetails = (details, productName) => {
  if (!details) return [];
  const tags = [];
  if (details.mode === 'change') {
    tags.push(`Change: ${productName || 'existing piece'}`);
    (details.changes || []).forEach((c) => tags.push(labelOf(CHANGE_OPTIONS, c) || c));
  } else if (details.mode === 'new') {
    tags.push(`New: ${labelOf(PIECE_TYPES, details.pieceType) || 'piece'}`);
  }
  if (details.timing) tags.push(labelOf(TIMING_OPTIONS, details.timing));
  if (details.budget) tags.push(labelOf(BUDGET_OPTIONS, details.budget));
  return tags.filter(Boolean);
};
