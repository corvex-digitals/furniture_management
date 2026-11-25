import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { Check, ChevronDown, ImageOff, PackageSearch } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button, Container, EmptyState, Eyebrow, Notice, Spinner, StatusBadge } from '../../components/storefront/ui';
import usePageTitle from '../../hooks/usePageTitle';
import { orderApi } from '../../services/orderApi';
import { formatDate, formatPrice } from '../../utils/format';
import { imageSrc } from '../../utils/imageUrl';
import { ACTIVE_STATUSES, orderSteps } from '../../utils/orderStatus';
import { nextPayment, startPayment } from '../../utils/payments';

/** One shape for orders from /api/orders. */
const normalize = (o) => ({
  id: o.id,
  orderNumber: o.orderNumber || (o.id ? `#${o.id}` : ''),
  productName: o.productName,
  productSlug: o.product?.slug || o.productSlug || null,
  image: o.image || o.product?.photos?.[0]?.url || null,
  quantity: o.quantity,
  selectedFinish: o.selectedFinish,
  selectedSize: o.selectedSize,
  isCustom: o.isCustom,
  status: o.status,
  totalPrice: o.totalPrice !== null && o.totalPrice !== undefined ? Number(o.totalPrice) : null,
  depositAmount: o.depositAmount !== null && o.depositAmount !== undefined ? Number(o.depositAmount) : null,
  payments: (o.payments || []).map((p) => ({ ...p, amount: Number(p.amount) })),
  createdAt: o.createdAt,
  updatedAt: o.updatedAt,
});

const Timeline = ({ order }) => {
  const { steps, currentIndex, cancelled } = orderSteps(order);
  if (cancelled) {
    return (
      <Notice tone="error" title="This order was cancelled">
        If you didn't expect this, please call us and we'll help.
      </Notice>
    );
  }
  return (
    <ol className="relative space-y-0" aria-label="Order progress">
      {steps.map((step, i) => {
        const done = i < currentIndex || order.status === 'Delivered';
        const current = i === currentIndex && order.status !== 'Delivered';
        return (
          <li key={step.status} className="relative flex gap-4 pb-6 last:pb-0" aria-current={current ? 'step' : undefined}>
            {i < steps.length - 1 && (
              <span className={`absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-px ${done ? 'bg-olive' : 'bg-line'}`} aria-hidden="true" />
            )}
            <span
              className={`relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-semibold ${
                done ? 'border-olive bg-olive text-white' : current ? 'border-walnut bg-ivory text-walnut ring-4 ring-sand' : 'border-line bg-ivory text-muted'
              }`}
            >
              {done ? <Check className="h-4 w-4" aria-hidden="true" /> : i + 1}
            </span>
            <div className="pt-0.5">
              <p className={`text-[15px] ${current ? 'font-semibold text-ink' : done ? 'text-ink' : 'text-muted'}`}>
                {step.label}
                <span className="sr-only">{done ? ' — done' : current ? ' — current step' : ' — upcoming'}</span>
              </p>
              {current && <p className="mt-0.5 text-sm text-muted">{step.help}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

const PayButton = ({ order }) => {
  const payment = nextPayment(order);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  if (!payment) return null;

  const pay = async () => {
    setPaying(true);
    setError('');
    try {
      await startPayment(order.id, payment.type);
    } catch (err) {
      setError(err.message);
      setPaying(false);
    }
  };
  return (
    <div className="space-y-3">
      <Button onClick={pay} loading={paying}>{payment.label} · {formatPrice(payment.amount)}</Button>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
};

const OrderPanel = ({ order, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  const paid = order.payments.filter((p) => p.status === 'Completed').reduce((s, p) => s + p.amount, 0);
  const panelId = `order-${order.orderNumber}`;

  return (
    <article className="overflow-hidden rounded-xl border border-line bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-4 p-4 text-left hover:bg-ivory sm:p-5"
      >
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-md bg-card">
          {order.image ? <img src={imageSrc(order.image, 160)} alt="" className="h-full w-full object-cover" /> : <ImageOff className="h-6 w-6 stroke-1 text-muted" aria-hidden="true" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-lg font-medium">{order.productName}</p>
          <p className="text-sm text-muted">{order.orderNumber} · {formatDate(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.status} className="hidden sm:inline-flex" />
        <ChevronDown className={`h-5 w-5 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div id={panelId} className="grid gap-8 border-t border-line p-5 sm:p-6 md:grid-cols-[1fr_280px]">
          <div>
            <StatusBadge status={order.status} className="mb-5 sm:hidden" />
            <Timeline order={order} />
          </div>
          <div className="space-y-5">
            <dl className="space-y-2 text-[15px]">
              <div className="flex justify-between gap-3"><dt className="text-muted">Quantity</dt><dd>{order.quantity}</dd></div>
              {order.selectedFinish && <div className="flex justify-between gap-3"><dt className="text-muted">Finish</dt><dd>{order.selectedFinish}</dd></div>}
              {order.selectedSize && <div className="flex justify-between gap-3"><dt className="text-muted">Size</dt><dd>{order.selectedSize}</dd></div>}
              <div className="flex justify-between gap-3"><dt className="text-muted">Total</dt><dd className="font-semibold">{formatPrice(order.totalPrice, { onRequest: 'To be confirmed' })}</dd></div>
              {paid > 0 && <div className="flex justify-between gap-3"><dt className="text-muted">Paid</dt><dd className="text-olive">{formatPrice(paid)}</dd></div>}
            </dl>
            <PayButton order={order} />
            {order.productSlug && (
              <Link to={`/products/${order.productSlug}`} className="inline-block text-[15px] font-medium text-walnut underline underline-offset-4">
                View the piece
              </Link>
            )}
          </div>
        </div>
      )}
    </article>
  );
};

/** Logged-in customers: their orders load straight away — no typing needed. */
const MyOrders = ({ highlight }) => {
  const [state, setState] = useState({ orders: null, error: null });

  useEffect(() => {
    let active = true;
    orderApi
      .getOrders()
      .then((res) => {
        const list = res?.data?.orders || res?.orders || (Array.isArray(res) ? res : []);
        if (active) setState({ orders: list.map(normalize), error: null });
      })
      .catch((error) => active && setState({ orders: [], error }));
    return () => { active = false; };
  }, []);

  const { active, past } = useMemo(() => {
    const list = state.orders || [];
    return {
      active: list.filter((o) => ACTIVE_STATUSES.includes(o.status)),
      past: list.filter((o) => !ACTIVE_STATUSES.includes(o.status)),
    };
  }, [state.orders]);

  if (state.orders === null) return <Spinner label="Loading your orders…" />;
  if (state.error) return <Notice tone="error" title="We couldn't load your orders">{state.error.message}</Notice>;
  if (!state.orders.length) {
    return (
      <EmptyState icon={PackageSearch} title="No orders yet" action={<Button to="/shop">Browse the collection</Button>}>
        When you order a piece, you'll follow every step here — from the workshop to your door.
      </EmptyState>
    );
  }

  const openFirst = (o, i) => (highlight ? o.orderNumber === highlight : i === 0);

  return (
    <div className="space-y-10">
      {active.length > 0 && (
        <section aria-labelledby="active-title">
          <h2 id="active-title" className="mb-4 text-xl">In progress</h2>
          <div className="space-y-4">
            {active.map((o, i) => <OrderPanel key={o.id} order={o} defaultOpen={openFirst(o, i)} />)}
          </div>
        </section>
      )}
      {past.length > 0 && (
        <section aria-labelledby="past-title">
          <h2 id="past-title" className="mb-4 text-xl">Past orders</h2>
          <div className="space-y-4">
            {past.map((o) => <OrderPanel key={o.id} order={o} defaultOpen={highlight === o.orderNumber || (!active.length && o === past[0])} />)}
          </div>
        </section>
      )}
    </div>
  );
};

const OrderTracking = () => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const highlight = searchParams.get('order') || '';
  usePageTitle('My orders');

  // Every order belongs to a customer account, so orders are only shown after logging in.
  // The login page sends the customer straight back here (keeping ?order=… so it opens that order).
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;

  return (
    <Container className="max-w-4xl py-10 sm:py-14">
      <Eyebrow>{`Hi, ${(user?.fullName || '').split(' ')[0] || 'there'}`}</Eyebrow>
      <h1 className="mb-2 mt-3 text-[34px] leading-tight tracking-[-1.2px] sm:text-[40px]">My orders</h1>
      <p className="mb-8 max-w-xl text-muted">
        Follow each piece from the workshop to your door. We will also call you before delivery.
      </p>
      <MyOrders highlight={highlight} />
      <p className="mt-10 text-sm text-muted">
        Questions about an order? <a href="#contact" className="font-medium text-walnut underline underline-offset-4">Contact us</a> — we're happy to help.
      </p>
    </Container>
  );
};

export default OrderTracking;
