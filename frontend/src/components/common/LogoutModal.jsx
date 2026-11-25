import { useEffect } from 'react';
import { CheckCircle } from '../icons';

/** Short confirmation after signing out (auto-closes after 2 seconds). */
const LogoutModal = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setTimeout(onClose, 2000);
    return () => clearTimeout(timer);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" role="status" aria-live="polite">
      <div className="absolute inset-0 bg-slate-900/40 animate-fadeIn" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-xs rounded-xl border border-line bg-ivory p-7 text-center shadow-[0_20px_60px_rgba(36,26,20,0.18)] animate-scaleIn">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-olive-tint text-olive">
          <CheckCircle className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-heading text-xl font-medium text-ink">You're signed out</h2>
        <p className="mt-1 text-sm text-muted">See you again soon.</p>
        <div className="mt-5 h-1 overflow-hidden rounded-full bg-surface">
          <div className="h-full rounded-full bg-walnut animate-progress" />
        </div>
      </div>
    </div>
  );
};

export default LogoutModal;
