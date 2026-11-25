import { Button } from '../../components/storefront/ui';
import usePageTitle from '../../hooks/usePageTitle';
import PaymentResult from './PaymentResult';

const PaymentFailed = () => {
  usePageTitle('Payment not completed');
  return (
    <PaymentResult
      tone="error"
      title="The payment didn't go through"
      actions={
        <>
          <Button to="/order-tracking">Try again from my orders</Button>
          <Button to="/shop" variant="secondary">Continue browsing</Button>
        </>
      }
    >
      <p>No money was taken. You can try again, or contact us if the problem continues.</p>
    </PaymentResult>
  );
};

export default PaymentFailed;
