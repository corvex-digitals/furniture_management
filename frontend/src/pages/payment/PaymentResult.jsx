import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { Container } from '../../components/storefront/ui';

const ICONS = {
  success: { Icon: CheckCircle2, cls: 'bg-olive-tint text-olive' },
  error: { Icon: XCircle, cls: 'bg-brick-tint text-brick' },
  pending: { Icon: Clock, cls: 'bg-ochre-tint text-ochre' },
};

/** Shared centred layout for the payment result pages. */
const PaymentResult = ({ tone = 'success', title, children, actions }) => {
  const { Icon, cls } = ICONS[tone];
  return (
    <Container className="flex min-h-[60vh] max-w-xl flex-col items-center justify-center py-16 text-center">
      <span className={`grid h-16 w-16 place-items-center rounded-full ${cls}`}>
        <Icon className="h-8 w-8" aria-hidden="true" />
      </span>
      <h1 className="mt-6 text-[32px] leading-tight tracking-[-1px]">{title}</h1>
      <div className="mt-3 text-muted">{children}</div>
      {actions && <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>}
    </Container>
  );
};

export default PaymentResult;
