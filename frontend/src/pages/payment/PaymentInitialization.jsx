import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Button, Container, Notice, Spinner } from '../../components/storefront/ui';
import usePageTitle from '../../hooks/usePageTitle';
import { startPayment } from '../../utils/payments';

/** Hands the customer over to Chapa for an order (orderId + type from state or query). */
const PaymentInitialization = () => {
  usePageTitle('Secure payment');
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const state = location.state || {};
  const orderId = state.orderId || params.get('orderId');
  const paymentType = state.type || params.get('type') || 'full';
  const [status, setStatus] = useState({ processing: false, error: '' });
  const started = useRef(false);

  const pay = async () => {
    if (!orderId) {
      setStatus({ processing: false, error: 'We could not find the order to pay for. Please start again from “My orders”.' });
      return;
    }
    setStatus({ processing: true, error: '' });
    try {
      await startPayment(Number(orderId), paymentType);
    } catch (err) {
      setStatus({ processing: false, error: err.message });
    }
  };

  // Continue straight to Chapa when the previous page asked for it
  useEffect(() => {
    if (state.autoInitiate && orderId && !started.current) {
      started.current = true;
      pay();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (status.processing) return <Spinner label="Taking you to Chapa's secure checkout…" className="min-h-[60vh]" />;

  return (
    <Container className="flex min-h-[60vh] max-w-lg flex-col items-center justify-center py-16 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-surface text-walnut">
        <Lock className="h-7 w-7" aria-hidden="true" />
      </span>
      <h1 className="mt-6 text-[32px] leading-tight tracking-[-1px]">Secure payment</h1>
      <p className="mt-3 text-muted">
        You'll complete your {paymentType === 'deposit' ? '50% deposit' : paymentType === 'final' ? 'remaining balance' : 'payment'} on
        Chapa's secure checkout, then return here.
      </p>
      {status.error && <Notice tone="error" className="mt-6 w-full text-left">{status.error}</Notice>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button onClick={pay}>Continue to Chapa</Button>
        <Button to="/order-tracking" variant="secondary">Back to my orders</Button>
      </div>
    </Container>
  );
};

export default PaymentInitialization;
