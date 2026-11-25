import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUp, Facebook, Instagram, Loader2, Mail, MapPin, Music2, Phone, Send } from 'lucide-react';
import { useSiteSettings } from '../../hooks/useStorefront';
import storefrontApi from '../../services/storefrontApi';
import { telHref } from '../../utils/format';
import Logo from './Logo';

const LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'Custom work', to: '/#custom' },
  { label: 'Our story', to: '/about' },
  { label: 'News', to: '/news' },
  { label: 'My orders', to: '/order-tracking' },
];

const SOCIALS = [
  { key: 'instagram', label: 'Instagram', Icon: Instagram },
  { key: 'tiktok', label: 'TikTok', Icon: Music2 },
  { key: 'facebook', label: 'Facebook', Icon: Facebook },
  { key: 'telegram', label: 'Telegram', Icon: Send },
];

const Newsletter = () => {
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ status: 'idle', message: '' });

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setState({ status: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    setState({ status: 'sending', message: '' });
    try {
      const res = await storefrontApi.subscribe(email.trim());
      setState({ status: 'done', message: res.message });
      setEmail('');
    } catch (err) {
      setState({ status: 'error', message: err.message });
    }
  };

  return (
    <section aria-labelledby="newsletter-title" className="px-6 py-10 sm:px-8 lg:py-12">
      <h2 id="newsletter-title" className="text-[28px] leading-[1.3] tracking-[-0.9px] text-ivory">
        Subscribe to our <em className="font-[Georgia,serif] text-[30px] font-normal">newsletter</em>
      </h2>
      <p className="mt-4 text-[15px] leading-[1.8] text-footer-muted">
        New pieces, thoughtful spaces and a little inspiration. Delivered to your inbox.
      </p>
      <form onSubmit={submit} noValidate className="mt-6 flex items-center gap-1.5 border border-[#655D54] p-1 focus-within:border-sand">
        <label htmlFor="newsletter-email" className="sr-only">Your email address</label>
        <input
          id="newsletter-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          aria-describedby="newsletter-status"
          className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-base text-ivory placeholder:text-footer-dim focus:outline-none"
        />
        <button
          type="submit"
          disabled={state.status === 'sending'}
          aria-label="Subscribe to newsletter"
          className="grid h-10 w-10 shrink-0 place-items-center bg-ivory text-ink transition-colors hover:bg-sand disabled:opacity-60"
        >
          {state.status === 'sending'
            ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            : <ArrowRight className="h-5 w-5" aria-hidden="true" />}
        </button>
      </form>
      <p id="newsletter-status" role="status" className={`mt-2.5 min-h-6 text-sm ${state.status === 'error' ? 'text-[#F0B4A8]' : 'text-footer-muted'}`}>
        {state.message}
      </p>
    </section>
  );
};

const StoreFooter = () => {
  const { data: settings } = useSiteSettings();
  const contact = settings?.contact || {};
  const socials = SOCIALS.filter((s) => settings?.socials?.[s.key]);
  const year = new Date().getFullYear();

  const backToTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' });
  };

  return (
    <footer id="contact" className="scroll-mt-20 bg-footer text-ivory">
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 md:grid-cols-[1.05fr_0.68fr_1.15fr]">
        {/* Brand & contact */}
        <section aria-label="About AddHomes" className="border-b border-footer-line px-6 py-10 sm:px-8 md:border-b-0 md:border-r lg:py-12">
          <Logo tone="light" />
          <p className="mt-5 text-[15px] leading-[1.8] text-footer-muted">
            Thoughtful furniture. Natural materials.<br />Made for the spaces you call home.
          </p>

          <ul className="mt-6 space-y-2.5 text-[15px] text-footer-muted">
            {contact.phone && (
              <li>
                <a href={telHref(contact.phone)} className="inline-flex items-center gap-2.5 hover:text-sand">
                  <Phone className="h-4 w-4" aria-hidden="true" />{contact.phone}
                </a>
              </li>
            )}
            {contact.email && (
              <li>
                <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-2.5 break-all hover:text-sand">
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />{contact.email}
                </a>
              </li>
            )}
            {contact.address && (
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />{contact.address}
              </li>
            )}
            {contact.hours && <li className="pl-[26px] text-footer-dim">{contact.hours}</li>}
          </ul>

          {socials.length > 0 && (
            <div className="mt-7 flex flex-wrap items-center gap-2">
              <span className="mr-2 text-sm tracking-[0.5px] text-footer-muted">FOLLOW US</span>
              {socials.map((social) => (
                <a
                  key={social.key}
                  href={settings.socials[social.key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${social.label} (opens in a new tab)`}
                  className="grid h-10 w-10 place-items-center border border-[#655D54] text-ivory transition-colors hover:border-sand hover:text-sand"
                >
                  <social.Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </section>

        {/* Links */}
        <nav aria-label="Footer" className="grid grid-cols-2 content-center gap-x-6 gap-y-4 border-b border-footer-line px-6 py-10 sm:px-8 md:grid-cols-1 md:border-b-0 md:border-r">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="text-[15px] text-[#E1DAD1] hover:text-sand">
              <span className="mr-2.5 text-footer-muted" aria-hidden="true">·</span>{l.label}
            </Link>
          ))}
        </nav>

        <Newsletter />
      </div>

      <div className="border-y border-footer-line">
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 text-sm text-footer-muted md:grid-cols-[1.05fr_0.68fr_1.15fr]">
          <p className="px-6 py-4 text-center sm:px-8 md:border-r md:border-footer-line md:py-5 md:text-left">
            © {year} AddHomes. All rights reserved.
          </p>
          <button
            type="button"
            onClick={backToTop}
            className="inline-flex items-center justify-center gap-1.5 border-y border-footer-line px-6 py-4 text-ivory hover:text-sand md:border-y-0 md:border-r md:py-5"
          >
            Back to top <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
          <p className="px-6 py-4 text-center sm:px-8 md:py-5 md:text-right">Crafted in Addis Ababa, Ethiopia</p>
        </div>
      </div>
    </footer>
  );
};

export default StoreFooter;
