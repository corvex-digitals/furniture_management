import { Button } from '../../components/storefront/ui';
import usePageTitle from '../../hooks/usePageTitle';
import PaymentResult from './PaymentResult';

const PaymentPending = () => {
  usePageTitle('Payment pending');
  return (
    <PaymentResult
      tone="pending"
      title="Your payment is being confirmed"
      actions={
        <>
          <Button to="/order-tracking">View my orders</Button>
          <Button to="/" variant="secondary">Back to home</Button>
        </>
      }
    >
      <p>This usually takes a few minutes. Your order will update automatically once Chapa confirms it.</p>
    </PaymentResult>
  );
};

export default PaymentPending;
