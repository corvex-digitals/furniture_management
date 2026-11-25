import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Minus, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button, Container, Eyebrow, Field, Input, Notice, Select, Spinner, Textarea } from '../../components/storefront/ui';
import { useFetch } from '../../hooks/useStorefront';
import usePageTitle from '../../hooks/usePageTitle';
import storefrontApi from '../../services/storefrontApi';
import { orderApi } from '../../services/orderApi';
import { addressApi } from '../../services/addressApi';
import { formatPrice, leadTimeLabel } from '../../utils/format';
import { imageSrc } from '../../utils/imageUrl';
import { nextPayment, startPayment } from '../../utils/payments';

const MAX_QTY = 20;

/** Saved delivery addresses as radio cards, with an inline form to add one. */
const AddressPicker = ({ value, onChange }) => {
  const [addresses, setAddresses] = useState(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ street: '', city: 'Addis Ababa' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    addressApi
      .getAddresses()
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : res?.data || [];
        setAddresses(list);
        const preferred = list.find((a) => a.isDefault) || list[0];
        if (preferred) onChange(String(preferred.id));
        else setAdding(true);
      })
      .catch(() => active && setAddresses([]));
    return () => { active = false; };
    // Load once; onChange is a stable state setter from the parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    if (draft.street.trim().length < 3 || draft.city.trim().length < 2) {
      setError('Please add the street / area and city.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await addressApi.createAddress({ street: draft.street.trim(), city: draft.city.trim(), isDefault: !addresses?.length });
      const created = res.data || res;
      setAddresses((list) => [...(list || []), created]);
      onChange(String(created.id));
      setAdding(false);
      setDraft({ street: '', city: 'Addis Ababa' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (addresses === null) return <p className="text-sm text-muted">Loading your addresses…</p>;

  const option = (checked) =>
    `flex cursor-pointer items-start gap-3 rounded-lg border p-4 text-[15px] transition-colors ${checked ? 'border-walnut bg-white ring-1 ring-walnut' : 'border-line hover:border-walnut/50'}`;

  return (
    <fieldset className="space-y-2.5">
      <legend className="mb-2 text-sm font-semibold">Delivery address</legend>
      {addresses.map((a) => (
        <label key={a.id} className={option(value === String(a.id))}>
          <input type="radio" name="address" className="mt-1 accent-walnut" checked={value === String(a.id)} onChange={() => onChange(String(a.id))} />
          <span>
            {a.street}<span className="block text-sm text-muted">{[a.city, a.state, a.country].filter(Boolean).join(', ')}</span>
          </span>
        </label>
      ))}
      <label className={option(value === '')}>
        <input type="radio" name="address" className="mt-1 accent-walnut" checked={value === ''} onChange={() => onChange('')} />
        <span>
          Arrange delivery by phone
          <span className="block text-sm text-muted">We'll call you to confirm where and when.</span>
        </span>
      </label>

      {adding ? (
        <div className="space-y-3 rounded-lg border border-dashed border-line p-4">
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <Field label="Street / area" required>
              {(p) => <Input {...p} value={draft.street} onChange={(e) => setDraft((d) => ({ ...d, street: e.target.value }))} placeholder="e.g. Bole, near Edna Mall" autoComplete="street-address" />}
            </Field>
            <Field label="City" required>
              {(p) => <Input {...p} value={draft.city} onChange={(e) => setDraft((d) => ({ ...d, city: e.target.value }))} autoComplete="address-level2" />}
            </Field>
          </div>
          {error && <p className="text-sm text-brick">{error}</p>}
          <div className="flex gap-2">
            <Button size="sm" onClick={save} loading={saving}>Save address</Button>
            {addresses.length > 0 && <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>}
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="text-[15px] font-medium text-walnut underline underline-offset-4">
          + Add a new address
        </button>
      )}
    </fieldset>
  );
};

const SignInPrompt = ({ product }) => {
  const location = useLocation();
  return (
    <Container className="max-w-xl py-16 text-center">
      <Eyebrow>Almost there</Eyebrow>
      <h1 className="mt-3 text-[32px] leading-tight tracking-[-1px]">Log in to order {product ? `the ${product.name}` : 'this piece'}</h1>
      <p className="mt-3 text-muted">We use your account to keep you updated on production and delivery. It takes a minute to create one.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button to="/login" state={{ from: location }}>Log in</Button>
        <Button to="/register" state={{ from: location }} variant="secondary">Create an account</Button>
      </div>
    </Container>
  );
};

const OrderConfirmation = ({ order }) => {
  const payment = nextPayment(order);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');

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
    <Container className="max-w-2xl py-14">
      <div className="rounded-xl border border-line bg-white p-6 sm:p-10">
        <CheckCircle2 className="h-10 w-10 text-olive" aria-hidden="true" />
        <h1 className="mt-4 text-[30px] leading-tight tracking-[-1px]">Thank you — your order is in.</h1>
        <p className="mt-2 text-muted">
          Order <strong className="text-ink">{order.orderNumber}</strong> for {order.quantity} × {order.productName}
          {order.selectedFinish && ` · ${order.selectedFinish}`}{order.selectedSize && ` · ${order.selectedSize}`}.
        </p>

        <div className="my-6 rounded-lg bg-surface p-5 text-[15px]">
          {payment ? (
            <>
              <p className="font-semibold">Next step: {payment.type === 'deposit' ? 'pay your 50% deposit' : 'complete payment'}</p>
              <p className="mt-1 text-muted">
                {payment.type === 'deposit'
                  ? `${formatPrice(payment.amount)} now starts production. The balance of ${formatPrice(Number(order.totalPrice) - payment.amount)} is due when your piece is finished.`
                  : `${formatPrice(payment.amount)} via Chapa confirms your order.`}
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold">Next step: we'll confirm the price</p>
              <p className="mt-1 text-muted">Our team will call you to confirm details and send a quote before you pay anything.</p>
            </>
          )}
        </div>

        {error && <Notice tone="error" className="mb-4">{error}</Notice>}
        <div className="flex flex-wrap gap-3">
          {payment && <Button onClick={pay} loading={paying}>{payment.label} · {formatPrice(payment.amount)}</Button>}
          <Button to={`/order-tracking?order=${encodeURIComponent(order.orderNumber)}`} variant="secondary">Track this order</Button>
        </div>
        {payment && <p className="mt-4 text-sm text-muted">You can also pay later from “My orders”.</p>}
      </div>
    </Container>
  );
};

const OrderPlacement = () => {
  const { productId: slug } = useParams();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const { data: product, loading, error } = useFetch(`product:${slug}`, (o) => storefrontApi.getProduct(slug, o));
  usePageTitle(product ? `Order ${product.name}` : 'Order');

  const [form, setForm] = useState({
    quantity: 1,
    finish: searchParams.get('finish') || '',
    size: searchParams.get('size') || '',
    addressId: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [order, setOrder] = useState(null);

  if (loading && !product) return <Spinner label="Loading your order…" className="py-32" />;
  if (error || !product) {
    return (
      <Container className="py-20">
        <Notice tone="error" title="We couldn't find this piece" action={<Button size="sm" to="/shop">Browse the collection</Button>}>
          {error?.message}
        </Notice>
      </Container>
    );
  }
  if (!isAuthenticated) return <SignInPrompt product={product} />;
  if (order) return <OrderConfirmation order={order} />;

  // Fall back to the first option if the URL had none or an outdated one
  const finish = product.finishes.some((f) => f.name === form.finish) ? form.finish : product.finishes[0]?.name || '';
  const size = product.sizeOptions.includes(form.size) ? form.size : product.sizeOptions[0] || '';
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const madeToOrder = product.isMadeToOrder;
  const total = product.price !== null ? product.price * form.quantity : null;

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await orderApi.createOrder({
        productId: product.id,
        productName: product.name,
        quantity: form.quantity,
        selectedFinish: finish || undefined,
        selectedSize: size || undefined,
        customNotes: form.notes.trim(),
        ...(form.addressId ? { deliveryAddressId: Number(form.addressId) } : {}),
      });
      setOrder(res.data || res);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const photo = product.photos[0];

  return (
    <Container className="py-8 sm:py-12">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
        <Link to={`/products/${product.slug}`} className="hover:text-walnut">← Back to {product.name}</Link>
      </nav>
      <h1 className="text-[32px] leading-tight tracking-[-1px] sm:text-[38px]">Your order</h1>

      <form onSubmit={submit} className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          {/* Piece & options */}
          <section className="rounded-xl border border-line bg-white p-5 sm:p-6" aria-labelledby="piece-title">
            <div className="flex gap-4">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-md bg-card">
                {photo && <img src={imageSrc(photo.url, 200)} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0">
                <h2 id="piece-title" className="text-xl">{product.name}</h2>
                <p className="text-[15px] text-muted">{leadTimeLabel(product)}</p>
                <p className="mt-1 font-semibold text-walnut">{formatPrice(product.price)}</p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {product.finishes.length > 0 && (
                <Field label="Finish">
                  {(p) => (
                    <Select {...p} value={finish} onChange={(e) => set('finish')(e.target.value)}>
                      {product.finishes.map((f) => <option key={f.name}>{f.name}</option>)}
                    </Select>
                  )}
                </Field>
              )}
              {product.sizeOptions.length > 0 && (
                <Field label="Size">
                  {(p) => (
                    <Select {...p} value={size} onChange={(e) => set('size')(e.target.value)}>
                      {product.sizeOptions.map((s) => <option key={s}>{s}</option>)}
                    </Select>
                  )}
                </Field>
              )}
              <div>
                <span className="mb-1.5 block text-sm font-semibold" id="qty-label">Quantity</span>
                <div className="inline-flex items-center rounded-md border border-line bg-white" role="group" aria-labelledby="qty-label">
                  <button type="button" className="grid h-11 w-11 place-items-center text-ink disabled:text-muted/40" onClick={() => set('quantity')(Math.max(1, form.quantity - 1))} disabled={form.quantity <= 1} aria-label="Decrease quantity">
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <output className="w-10 text-center font-semibold" aria-live="polite">{form.quantity}</output>
                  <button type="button" className="grid h-11 w-11 place-items-center text-ink disabled:text-muted/40" onClick={() => set('quantity')(Math.min(MAX_QTY, form.quantity + 1))} disabled={form.quantity >= MAX_QTY} aria-label="Increase quantity">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-white p-5 sm:p-6">
            <AddressPicker value={form.addressId} onChange={set('addressId')} />
          </section>

          <section className="rounded-xl border border-line bg-white p-5 sm:p-6">
            <Field label="Notes for our team" hint="Optional — access details, delivery timing, small adjustments…">
              {(p) => <Textarea {...p} rows={3} value={form.notes} onChange={(e) => set('notes')(e.target.value)} maxLength={1000} />}
            </Field>
          </section>
        </div>

        {/* Summary */}
        <aside className="rounded-xl bg-surface p-6 lg:sticky lg:top-28" aria-labelledby="summary-title">
          <h2 id="summary-title" className="text-xl">Summary</h2>
          <dl className="mt-4 space-y-2.5 text-[15px]">
            <div className="flex justify-between gap-4"><dt className="text-muted">{product.name} × {form.quantity}</dt><dd>{formatPrice(total)}</dd></div>
            {finish && <div className="flex justify-between gap-4"><dt className="text-muted">Finish</dt><dd>{finish}</dd></div>}
            {size && <div className="flex justify-between gap-4"><dt className="text-muted">Size</dt><dd>{size}</dd></div>}
            <div className="flex justify-between gap-4"><dt className="text-muted">Delivery</dt><dd>Confirmed by phone</dd></div>
          </dl>
          <div className="my-5 border-t border-line pt-4">
            {total === null ? (
              <p className="text-[15px] text-muted">We'll confirm the price with you before you pay anything.</p>
            ) : madeToOrder ? (
              <>
                <div className="flex justify-between font-heading text-lg font-semibold"><span>Due now (50%)</span><span className="text-walnut">{formatPrice(total / 2)}</span></div>
                <p className="mt-1 text-sm text-muted">Balance of {formatPrice(total / 2)} when your piece is finished. Total {formatPrice(total)}.</p>
              </>
            ) : (
              <div className="flex justify-between font-heading text-lg font-semibold"><span>Total</span><span className="text-walnut">{formatPrice(total)}</span></div>
            )}
          </div>
          {submitError && <Notice tone="error" className="mb-4">{submitError}</Notice>}
          <Button type="submit" size="lg" className="w-full" loading={submitting}>Place order</Button>
          <p className="mt-3 text-center text-sm text-muted">You'll pay securely with Chapa on the next step.</p>
        </aside>
      </form>
    </Container>
  );
};

export default OrderPlacement;
