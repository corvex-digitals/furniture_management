/** Customer-facing wording and colour tone for each backend order status. */
export const ORDER_STATUS = {
  OrderSubmitted: { label: 'Order received', tone: 'ochre' },
  PaymentConfirmed: { label: 'Payment confirmed', tone: 'olive' },
  UnderProcess: { label: 'In the workshop', tone: 'ochre' },
  Completed: { label: 'Crafted', tone: 'olive' },
  ReadyForDelivery: { label: 'Ready for delivery', tone: 'olive' },
  Delivered: { label: 'Delivered', tone: 'olive' },
  Cancelled: { label: 'Cancelled', tone: 'brick' },
};

export const orderStatusLabel = (status) => ORDER_STATUS[status]?.label || status;

export const ACTIVE_STATUSES = ['OrderSubmitted', 'PaymentConfirmed', 'UnderProcess', 'Completed', 'ReadyForDelivery'];

/**
 * Timeline steps for an order. Ready-made pieces skip the workshop;
 * custom and made-to-order pieces pay a deposit and go through production.
 */
export const orderSteps = (order) => {
  const madeInWorkshop = Boolean(order?.isCustom);
  const steps = madeInWorkshop
    ? [
        { status: 'OrderSubmitted', label: 'Order received', help: 'We review your order and confirm the details with you.' },
        { status: 'PaymentConfirmed', label: 'Deposit confirmed', help: 'Your 50% deposit is received and production is scheduled.' },
        { status: 'UnderProcess', label: 'In the workshop', help: 'Our craftspeople are building your piece.' },
        { status: 'Completed', label: 'Crafted', help: 'Your piece is finished. The remaining balance is due before delivery.' },
        { status: 'ReadyForDelivery', label: 'Ready for delivery', help: 'We will call you to arrange delivery and installation.' },
        { status: 'Delivered', label: 'Delivered', help: 'Enjoy your new piece.' },
      ]
    : [
        { status: 'OrderSubmitted', label: 'Order received', help: 'Complete payment to confirm your order.' },
        { status: 'PaymentConfirmed', label: 'Payment confirmed', help: 'Thank you — your payment is confirmed.' },
        { status: 'ReadyForDelivery', label: 'Ready for delivery', help: 'We will call you to arrange delivery.' },
        { status: 'Delivered', label: 'Delivered', help: 'Enjoy your new piece.' },
      ];

  if (order?.status === 'Cancelled') return { steps, currentIndex: -1, cancelled: true };
  let currentIndex = steps.findIndex((s) => s.status === order?.status);
  // Ready-made orders jump from OrderSubmitted straight to ReadyForDelivery once paid.
  if (currentIndex === -1) currentIndex = 0;
  return { steps, currentIndex, cancelled: false };
};

/** Staff-facing label for any enum-style status: "ReadyForDelivery" → "Ready for delivery". */
export const humanizeStatus = (status = '') => {
  const words = String(status).replace(/([a-z])([A-Z])/g, '$1 $2').split(' ');
  return words.map((w, i) => (i === 0 ? w : w.toLowerCase())).join(' ');
};
