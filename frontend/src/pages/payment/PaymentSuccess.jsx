import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Spinner } from '../../components/storefront/ui';
import usePageTitle from '../../hooks/usePageTitle';
import { paymentApi } from '../../services/paymentApi';
import { formatPrice } from '../../utils/format';
import PaymentResult from './PaymentResult';

/** Chapa returns here; we verify the transaction before saying it worked. */
const PaymentSuccess = () => {
  usePageTitle('Payment');
  const [searchParams] = useSearchParams();
  const txRef = searchParams.get('tx_ref') || searchParams.get('trx_ref');
  const [state, setState] = useState({ status: txRef ? 'verifying' : 'unknown', payment: null, order: null, error: '' });

  useEffect(() => {
    if (!txRef) return undefined;
    let active = true;
    paymentApi
      .verifyPayment(txRef)
      .then((res) => {
        const data = res.data || res;
        if (active) setState({ status: data.payment?.status || 'Completed', payment: data.payment, order: data.order, error: '' });
      })
      .catch((err) => active && setState({ status: 'error', payment: null, order: null, error: err.message }));
    return () => { active = false; };
  }, [txRef]);

  const trackLink = state.order?.orderNumber ? `/order-tracking?order=${encodeURIComponent(state.order.orderNumber)}` : '/order-tracking';
  const actions = (
    <>
      <Button to={trackLink}>Track my order</Button>
      <Button to="/shop" variant="secondary">Continue browsing</Button>
    </>
  );

  if (state.status === 'verifying') return <Spinner label="Confirming your payment with Chapa…" className="min-h-[60vh]" />;

  if (state.status === 'Completed') {
    return (
      <PaymentResult tone="success" title="Payment received — thank you!" actions={actions}>
        {state.payment?.amount && <p>We received {formatPrice(state.payment.amount)}{state.order?.orderNumber && ` for order ${state.order.orderNumber}`}.</p>}
        <p className="mt-1">We'll keep you updated as your piece moves through the workshop.</p>
        {txRef && <p className="mt-4 text-sm">Reference: {txRef}</p>}
      </PaymentResult>
    );
  }

  if (state.status === 'Failed') {
    return (
      <PaymentResult tone="error" title="The payment didn't go through" actions={actions}>
        <p>No money was taken. You can try again from “My orders”.</p>
        {txRef && <p className="mt-4 text-sm">Reference: {txRef}</p>}
      </PaymentResult>
    );
  }

  return (
    <PaymentResult tone="pending" title="We're still confirming your payment" actions={actions}>
      <p>{state.error || 'This can take a few minutes. Your order page will update once Chapa confirms it.'}</p>
      {txRef && <p className="mt-4 text-sm">Reference: {txRef} — keep this in case you need to contact us.</p>}
    </PaymentResult>
  );
};

export default PaymentSuccess;
