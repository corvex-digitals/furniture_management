import { useEffect, useRef, useState } from 'react';
import { Check, ImageOff, PencilRuler, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useStorefront';
import storefrontApi from '../../services/storefrontApi';
import { imageSrc } from '../../utils/imageUrl';
import { BUDGET_OPTIONS, CHANGE_OPTIONS, PIECE_TYPES, TIMING_OPTIONS } from '../../utils/inquiryOptions';
import { Button, Chip, Field, Input, Notice, Textarea } from './ui';

const PROCESS = ['Consultation', 'Design', 'Quote', 'Craft', 'Install'];

/** Group of single- or multi-select chips with a visible label (fieldset/legend for screen readers). */
const ChipGroup = ({ legend, hint, options, value, onChange, multiple = false, error }) => {
  const selected = multiple ? value : [value];
  const toggle = (v) => {
    if (multiple) onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
    else onChange(value === v ? null : v);
  };
  return (
    <fieldset>
      <legend className="text-[15px] font-semibold text-ink">
        {legend} {hint && <span className="font-normal text-muted">· {hint}</span>}
      </legend>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {options.map((o) => (
          <Chip key={o.value} active={selected.includes(o.value)} onClick={() => toggle(o.value)}>
            {o.label}
          </Chip>
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-brick" role="alert">{error}</p>}
    </fieldset>
  );
};

/** Big choice card for step 1. */
const ModeCard = ({ active, icon, title, text, onClick }) => {
  const Icon = icon;
  return (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`flex items-start gap-3 rounded-lg border p-4 text-left transition-colors duration-300 ${
      active ? 'border-walnut bg-surface ring-1 ring-walnut' : 'border-line hover:border-walnut/60'
    }`}
  >
    <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${active ? 'text-walnut' : 'text-muted'}`} aria-hidden="true" />
    <span>
      <span className="block font-semibold text-ink">{title}</span>
      <span className="mt-0.5 block text-sm text-muted">{text}</span>
    </span>
  </button>
  );
};

/** Pick one of our existing pieces (thumbnails). */
const PiecePicker = ({ value, onChange, error }) => {
  const { data, loading } = useFetch('request-pieces', (o) => storefrontApi.getProducts({ sort: 'featured', limit: 48 }, o));
  const items = data?.items || [];
  return (
    <fieldset>
      <legend className="text-[15px] font-semibold text-ink">Which piece?</legend>
      {loading && !items.length ? (
        <p className="mt-2 text-sm text-muted">Loading pieces…</p>
      ) : (
        <div className="mt-2.5 grid max-h-[248px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3" role="group">
          {items.map((p) => {
            const active = p.id === value?.id;
            const photo = p.photos?.[0];
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange(p)}
                className={`relative flex flex-col overflow-hidden rounded-md border text-left transition-colors ${active ? 'border-walnut ring-2 ring-walnut' : 'border-line hover:border-walnut/60'}`}
              >
                <span className="block h-[72px] bg-card">
                  {photo ? <img src={imageSrc(photo.url, 200)} alt="" loading="lazy" className="h-full w-full object-cover" /> : <ImageOff className="m-auto mt-6 h-5 w-5 text-muted" aria-hidden="true" />}
                </span>
                <span className="line-clamp-2 px-2 py-1.5 text-[13px] leading-snug text-ink">{p.name}</span>
                {active && (
                  <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-walnut text-white" aria-hidden="true">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {error && <p className="mt-2 text-sm text-brick" role="alert">{error}</p>}
    </fieldset>
  );
};

/**
 * Guided custom request — one form for every custom path:
 *  Step 1  "Change one of our pieces" (pick piece + what to change) or "Something new" (pick a type)
 *  Step 2  optional measurements/notes, timing and budget + contact details (pre-filled when logged in)
 * Opened from a product page it starts on "Change one of our pieces" with that piece selected.
 */
const CustomRequestForm = ({ product = null, onDone }) => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState(product ? 'change' : null);
  const [piece, setPiece] = useState(product);
  const [changes, setChanges] = useState([]);
  const [pieceType, setPieceType] = useState(null);
  const [notes, setNotes] = useState('');
  const [timing, setTiming] = useState(null);
  const [budget, setBudget] = useState(null);
  const [contact, setContact] = useState({ name: user?.fullName || '', phone: user?.phone || '', email: user?.email || '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle', message: '' });
  const headingRef = useRef(null);

  // Move focus to the step heading when the step changes (keyboard and screen-reader users).
  useEffect(() => {
    if (step === 2) headingRef.current?.focus();
  }, [step]);

  const clearError = (key) => setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));

  const next = () => {
    const e = {};
    if (!mode) e.mode = 'Please choose one of the two options.';
    if (mode === 'change' && !piece) e.piece = 'Please pick the piece you have in mind.';
    if (mode === 'change' && !changes.length) e.changes = 'Please choose at least one thing to change.';
    if (mode === 'new' && !pieceType) e.pieceType = 'Please choose what you would like made.';
    setErrors(e);
    if (!Object.keys(e).length) setStep(2);
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (contact.name.trim().length < 2) e.name = 'Please tell us your name.';
    if (!/^[0-9+\-\s()]{9,20}$/.test(contact.phone.trim())) e.phone = 'Please enter a phone number we can call.';
    if (contact.email && !/^\S+@\S+\.\S+$/.test(contact.email)) e.email = 'Please check the email address.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setStatus({ state: 'sending', message: '' });
    try {
      const res = await storefrontApi.sendInquiry({
        type: mode === 'change' ? 'CustomSize' : 'Bespoke',
        productId: mode === 'change' ? piece?.id ?? null : null,
        name: contact.name,
        phone: contact.phone,
        email: contact.email,
        message: '',
        details: {
          mode,
          changes: mode === 'change' ? changes : [],
          pieceType: mode === 'new' ? pieceType : null,
          measurements: notes.trim(),
          timing,
          budget,
        },
      });
      setStatus({ state: 'sent', message: res.message });
    } catch (err) {
      setStatus({ state: 'error', message: err.message });
    }
  };

  if (status.state === 'sent') {
    return (
      <div className="space-y-5">
        <Notice tone="success" title="Request received">
          {status.message} We usually call within one working day.
        </Notice>
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted" aria-label="What happens next">
          {PROCESS.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className={i === 0 ? 'font-semibold text-walnut' : ''}>{s}</span>
              {i < PROCESS.length - 1 && <span aria-hidden="true">→</span>}
            </li>
          ))}
        </ol>
        {onDone && <Button variant="secondary" onClick={onDone}>Close</Button>}
      </div>
    );
  }

  const set = (key) => (ev) => {
    setContact((c) => ({ ...c, [key]: ev.target.value }));
    clearError(key);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <p className="text-sm font-semibold text-muted" aria-live="polite">Step {step} of 2</p>

      {step === 1 ? (
        <>
          <fieldset>
            <legend className="text-[15px] font-semibold text-ink">What would you like?</legend>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
              <ModeCard
                active={mode === 'change'}
                icon={PencilRuler}
                title="Change one of our pieces"
                text="A different size, fabric or finish."
                onClick={() => { setMode('change'); clearError('mode'); }}
              />
              <ModeCard
                active={mode === 'new'}
                icon={Sparkles}
                title="Something new for my space"
                text="Designed and made to fit your room."
                onClick={() => { setMode('new'); clearError('mode'); }}
              />
            </div>
            {errors.mode && <p className="mt-2 text-sm text-brick" role="alert">{errors.mode}</p>}
          </fieldset>

          {mode === 'change' && (
            <>
              {product ? (
                <div className="flex items-center gap-3 rounded-lg border border-line bg-white p-2.5">
                  {product.photos?.[0] && <img src={imageSrc(product.photos[0].url, 200)} alt="" className="h-14 w-16 shrink-0 rounded object-cover" />}
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold uppercase tracking-[1.2px] text-walnut">Your piece</span>
                    <span className="block truncate font-medium text-ink">{product.name}</span>
                  </span>
                </div>
              ) : (
                <PiecePicker value={piece} onChange={(p) => { setPiece(p); clearError('piece'); }} error={errors.piece} />
              )}
              <ChipGroup
                legend="What would you like to change?"
                hint="choose any"
                multiple
                options={CHANGE_OPTIONS}
                value={changes}
                onChange={(v) => { setChanges(v); clearError('changes'); }}
                error={errors.changes}
              />
            </>
          )}

          {mode === 'new' && (
            <ChipGroup
              legend="What should we make?"
              options={PIECE_TYPES}
              value={pieceType}
              onChange={(v) => { setPieceType(v); clearError('pieceType'); }}
              error={errors.pieceType}
            />
          )}

          <Button onClick={next} className="w-full sm:w-auto">Continue</Button>
        </>
      ) : (
        <>
          <h3 ref={headingRef} tabIndex={-1} className="text-lg outline-none">
            A few details <span className="text-[15px] font-normal text-muted">— all optional except your phone</span>
          </h3>
          <Field label="Measurements or notes" hint="Optional">
            {(p) => (
              <Textarea
                {...p}
                rows={3}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={mode === 'change' ? 'e.g. 20 cm shorter, in dark green velvet…' : 'e.g. the wall is 3.2 m wide, white with oak handles…'}
              />
            )}
          </Field>
          <ChipGroup legend="When do you need it?" hint="optional" options={TIMING_OPTIONS} value={timing} onChange={setTiming} />
          <ChipGroup legend="Budget" hint="optional" options={BUDGET_OPTIONS} value={budget} onChange={setBudget} />

          <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
            <Field label="Your name" required error={errors.name}>
              {(p) => <Input {...p} value={contact.name} onChange={set('name')} autoComplete="name" />}
            </Field>
            <Field label="Phone" required error={errors.phone}>
              {(p) => <Input {...p} type="tel" value={contact.phone} onChange={set('phone')} autoComplete="tel" placeholder="09…" />}
            </Field>
            <Field label="Email" hint="Optional" error={errors.email} className="sm:col-span-2">
              {(p) => <Input {...p} type="email" value={contact.email} onChange={set('email')} autoComplete="email" />}
            </Field>
          </div>

          {status.state === 'error' && <Notice tone="error">{status.message}</Notice>}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
            <Button variant="ghost" onClick={() => setStep(1)}>Back</Button>
            <Button type="submit" loading={status.state === 'sending'} className="sm:ml-auto">
              Send request <span aria-hidden="true">↗</span>
            </Button>
          </div>
        </>
      )}
    </form>
  );
};

export default CustomRequestForm;
