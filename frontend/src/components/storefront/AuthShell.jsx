import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from './ui';
import bedroomImg from '../../assets/placeholder/bedroom.webp';

/** Split layout for login / register / password pages: calm photo on large screens, form on the right. */
export const AuthShell = ({ eyebrow, title, intro, children, footer }) => (
  <div className="grid min-h-[calc(100vh-77px)] lg:grid-cols-2">
    <div className="relative hidden overflow-hidden bg-sand lg:block">
      <img src={bedroomImg} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/60 to-transparent p-12 pt-32 text-white">
        <p className="max-w-sm font-heading text-[28px] leading-snug tracking-[-0.6px] text-white">
          Thoughtful furniture, made for the spaces you call home.
        </p>
      </div>
    </div>
    <div className="flex items-center justify-center px-4 py-12 sm:px-8">
      <div className="w-full max-w-[420px]">
        {eyebrow && <p className="text-sm font-semibold uppercase tracking-[1.6px] text-walnut">{eyebrow}</p>}
        <h1 className="mt-2 text-[32px] leading-tight tracking-[-1px]">{title}</h1>
        {intro && <p className="mt-2 text-muted">{intro}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-8 border-t border-line pt-6 text-[15px] text-muted">{footer}</div>}
      </div>
    </div>
  </div>
);

/** Password input with a show/hide toggle. Accepts Field's render props. */
export const PasswordInput = (props) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className="pr-12" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-md text-muted hover:text-ink"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" /> : <Eye className="h-[18px] w-[18px]" aria-hidden="true" />}
      </button>
    </div>
  );
};
