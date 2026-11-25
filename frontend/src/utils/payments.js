import { paymentApi } from '../services/paymentApi';

/**
 * Which payment an order needs next:
 *  - workshop orders (isCustom) pay a 50% deposit first, then the balance once crafted;
 *  - ready-made orders pay in full.
 * Returns null when nothing can be paid online yet (e.g. price still to be quoted).
 */
export const nextPayment = (order) => {
  if (!order || order.totalPrice === null || order.totalPrice === undefined) return null;
  const total = Number(order.totalPrice);
  const paid = (order.payments || [])
    .filter((p) => p.status === 'Completed')
    .reduce((sum, p) => sum + Number(p.amount), 0);

  if (order.status === 'OrderSubmitted') {
    if (order.isCustom) {
      const deposit = order.depositAmount ? Number(order.depositAmount) : total * 0.5;
      return { type: 'deposit', amount: deposit, label: 'Pay 50% deposit' };
    }
    return { type: 'full', amount: total, label: 'Pay now' };
  }
  if (order.isCustom && order.status === 'Completed' && total - paid > 0) {
    return { type: 'final', amount: total - paid, label: 'Pay remaining balance' };
  }
  return null;
};

/** Start a Chapa checkout and redirect the browser to it. */
export const startPayment = async (orderId, paymentType) => {
  const response = await paymentApi.initiatePayment({ orderId, paymentType });
  const checkoutUrl = response.data?.checkoutUrl || response.checkoutUrl;
  if (!checkoutUrl) throw new Error('We could not open the payment page. Please try again.');
  window.location.href = checkoutUrl;
};
