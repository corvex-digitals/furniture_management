/**
 * AddHomes storefront UI kit — the building blocks every customer-facing page uses.
 * Colours and fonts come from the tokens in index.css (walnut, sand, ivory, ink …).
 */
import { forwardRef, useId } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { ORDER_STATUS } from '../../utils/orderStatus';

const cx = (...classes) => classes.filter(Boolean).join(' ');

export const Container = ({ className, children, as = 'div', ...rest }) => {
  const Tag = as;
  return (
    <Tag className={cx('mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-10', className)} {...rest}>
      {children}
    </Tag>
  );
};

const BUTTON_VARIANTS = {
  primary: 'bg-walnut text-white hover:bg-walnut-dark disabled:bg-walnut/50',
  secondary: 'border border-[#856C56] text-ink hover:bg-sand/60 disabled:opacity-50',
  light: 'bg-ivory text-ink hover:bg-sand disabled:opacity-50',
  ghost: 'text-walnut hover:bg-surface disabled:opacity-50',
};
const BUTTON_SIZES = {
  sm: 'min-h-9 px-4 text-sm',
  md: 'min-h-11 px-5 text-[15px]',
  lg: 'min-h-12 px-7 text-base',
};

/** Pill button. Renders a <Link> with `to`, an <a> with `href`, otherwise a <button>. */
export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', to, href, loading = false, className, children, type = 'button', disabled, ...rest },
  ref
) {
  const classes = cx(
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[0.1px] transition-colors duration-200 disabled:cursor-not-allowed',
    BUTTON_VARIANTS[variant],
    BUTTON_SIZES[size],
    className
  );
  const content = (
    <>
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </>
  );
  if (to) return <Link ref={ref} to={to} className={classes} {...rest}>{content}</Link>;
  if (href) return <a ref={ref} href={href} className={classes} {...rest}>{content}</a>;
  return (
    <button ref={ref} type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
});

/** Underlined walnut text link with the wireframe's ↗ arrow. */
export const TextLink = ({ to, href, onClick, children, className, arrow = true, ...rest }) => {
  const classes = cx(
    'inline-flex items-center gap-1 text-[15px] font-medium text-walnut underline underline-offset-[5px] decoration-1 hover:decoration-2',
    className
  );
  const content = <>{children}{arrow && <span aria-hidden="true">↗</span>}</>;
  if (to) return <Link to={to} className={classes} {...rest}>{content}</Link>;
  if (href) return <a href={href} className={classes} {...rest}>{content}</a>;
  return <button type="button" onClick={onClick} className={classes} {...rest}>{content}</button>;
};

export const Eyebrow = ({ children, className, as = 'p' }) => {
  const Tag = as;
  return <Tag className={cx('text-sm font-semibold uppercase tracking-[1.6px] text-walnut', className)}>{children}</Tag>;
};

/** Eyebrow + h2 with an optional link on the right, as in every wireframe section. */
export const SectionHeading = ({ eyebrow, title, action, className, id }) => (
  <div className={cx('mb-6 flex flex-wrap items-end justify-between gap-4', className)}>
    <div>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 id={id} className="mt-2 text-[30px] leading-[1.2] tracking-[-1px] sm:text-[36px]">{title}</h2>
    </div>
    {action}
  </div>
);

/** Filter pill (aria-pressed). */
export const Chip = ({ active, children, className, ...rest }) => (
  <button
    type="button"
    aria-pressed={active}
    className={cx(
      'min-h-10 whitespace-nowrap rounded-full border px-4 text-sm transition-[background-color,border-color,color,transform] duration-300 ease-out active:scale-[0.97] active:duration-100',
      active ? 'border-walnut bg-walnut text-white' : 'border-line text-ink hover:border-walnut/60',
      className
    )}
    {...rest}
  >
    {children}
  </button>
);

// ── Forms ──────────────────────────────────────────

const fieldBase =
  'w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-muted/70 transition-colors focus:border-walnut focus:outline-none focus:ring-2 focus:ring-walnut/20 disabled:bg-surface aria-[invalid=true]:border-brick';

/** Label + control + hint/error. `children` receives { id, describedBy, invalid } props via render prop or clone. */
export const Field = ({ label, hint, error, required, children, className }) => {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cx('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-semibold text-ink">
          {label}
          {required && <span className="text-brick" aria-hidden="true"> *</span>}
        </label>
      )}
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined, required })}
      {hint && !error && <p id={hintId} className="text-sm text-muted">{hint}</p>}
      {error && <p id={errorId} className="text-sm text-brick">{error}</p>}
    </div>
  );
};

export const Input = forwardRef(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cx(fieldBase, className)} {...rest} />;
});

export const Textarea = forwardRef(function Textarea({ className, rows = 4, ...rest }, ref) {
  return <textarea ref={ref} rows={rows} className={cx(fieldBase, 'resize-y', className)} {...rest} />;
});

export const Select = forwardRef(function Select({ className, children, ...rest }, ref) {
  return (
    <select ref={ref} className={cx(fieldBase, 'appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-10', className)}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236C5D51' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}
      {...rest}
    >
      {children}
    </select>
  );
});

// ── Feedback ───────────────────────────────────────

const NOTICE_TONES = {
  success: { cls: 'bg-olive-tint text-olive border-olive/25', Icon: CheckCircle2 },
  error: { cls: 'bg-brick-tint text-brick border-brick/25', Icon: AlertCircle },
  info: { cls: 'bg-surface text-ink border-line', Icon: Info },
};

export const Notice = ({ tone = 'info', title, children, className, action }) => {
  const { cls, Icon } = NOTICE_TONES[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('flex gap-3 rounded-lg border p-4 text-[15px]', cls, className)}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
};

export const Spinner = ({ label = 'Loading…', className }) => (
  <div role="status" className={cx('flex items-center justify-center gap-3 py-16 text-muted', className)}>
    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
    <span className="text-sm">{label}</span>
  </div>
);

export const EmptyState = ({ title, children, action, icon, className }) => {
  const Icon = icon;
  return (
  <div className={cx('rounded-xl border border-dashed border-line bg-white/60 px-6 py-14 text-center', className)}>
    {Icon && <Icon className="mx-auto mb-4 h-9 w-9 stroke-[1.25] text-muted" aria-hidden="true" />}
    <h3 className="text-xl">{title}</h3>
    {children && <p className="mx-auto mt-2 max-w-md text-muted">{children}</p>}
    {action && <div className="mt-6 flex justify-center">{action}</div>}
  </div>
  );
};

// ── Order status ───────────────────────────────────

const TONES = {
  ochre: 'bg-ochre-tint text-ochre',
  olive: 'bg-olive-tint text-olive',
  brick: 'bg-brick-tint text-brick',
};

export const StatusBadge = ({ status, className }) => {
  const { label, tone } = ORDER_STATUS[status] || { label: status, tone: 'ochre' };
  return (
    <span className={cx('inline-flex items-center rounded-full px-3 py-1 text-[13px] font-semibold', TONES[tone], className)}>
      {label}
    </span>
  );
};
