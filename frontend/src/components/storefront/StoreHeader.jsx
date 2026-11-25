import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, Phone, Search, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSiteSettings } from '../../hooks/useStorefront';
import { telHref } from '../../utils/format';
import { isAdminOrHigher } from '../../utils/roleUtils';
import Logo from './Logo';
import { Container } from './ui';

const NAV = [
  { label: 'Home', to: '/', end: true },
  { label: 'Shop', to: '/shop' },
  { label: 'Custom work', to: '/#custom' },
  { label: 'Our story', to: '/about' },
  { label: 'Contact', to: '#contact' },
];

const navClass = ({ isActive }) =>
  `relative py-1 text-[15px] font-medium transition-colors hover:text-walnut ${
    isActive ? 'text-walnut after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-walnut' : 'text-ink'
  }`;

const NavItem = ({ item, onNavigate }) => {
  // Hash links (#contact, /#custom) are plain anchors/links without active styling.
  if (item.to.startsWith('#')) {
    return <a href={item.to} onClick={onNavigate} className={navClass({ isActive: false })}>{item.label}</a>;
  }
  if (item.to.includes('#')) {
    return <Link to={item.to} onClick={onNavigate} className={navClass({ isActive: false })}>{item.label}</Link>;
  }
  return <NavLink to={item.to} end={item.end} onClick={onNavigate} className={navClass}>{item.label}</NavLink>;
};

/** Closes a popover when clicking outside it or pressing Escape. */
function useDismiss(open, setOpen, ref) {
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen, ref]);
}

const AccountMenu = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useDismiss(open, setOpen, ref);

  const firstName = (user?.fullName || user?.name || '').split(' ')[0];
  const item = 'block rounded-md px-3 py-2.5 text-[15px] text-ink hover:bg-surface';

  // Guests: one link to the login page, which offers both "Log in" and "Create an account".
  if (!isAuthenticated) {
    return (
      <Link to="/login" className="inline-flex min-h-11 min-w-11 max-[419px]:min-w-10 items-center justify-center gap-1.5 rounded-full px-2 text-sm text-ink hover:text-walnut">
        <User className="h-[18px] w-[18px] sm:hidden" aria-hidden="true" />
        <span className="hidden sm:inline">Log in / Sign up</span>
        <span className="sr-only sm:hidden">Log in or create an account</span>
      </Link>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm text-ink hover:text-walnut"
      >
        <User className="h-[18px] w-[18px] sm:hidden" aria-hidden="true" />
        <span className="hidden sm:inline">{`Hi, ${firstName || 'there'}`}</span>
        <span className="sr-only sm:hidden">Account</span>
        <ChevronDown className={`hidden h-4 w-4 transition-transform sm:block ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-60 rounded-lg border border-line bg-ivory p-1.5 shadow-[0_12px_32px_rgba(36,26,20,0.12)]">
          <Link role="menuitem" to="/order-tracking" className={item} onClick={() => setOpen(false)}>My orders</Link>
          <Link role="menuitem" to="/profile" className={item} onClick={() => setOpen(false)}>Profile & addresses</Link>
          {isAdminOrHigher(user?.role) && (
            <Link role="menuitem" to="/admin/dashboard" className={item} onClick={() => setOpen(false)}>Admin dashboard</Link>
          )}
          <div className="my-1 border-t border-line" />
          <button role="menuitem" type="button" className={`${item} w-full text-left`} onClick={() => { setOpen(false); logout(); }}>
            Log out
          </button>
        </div>
      )}
    </div>
  );
};

const StoreHeader = () => {
  const location = useLocation();
  // Each panel remembers the location it was opened on, so it closes automatically on navigation.
  const [menuOpenAt, setMenuOpenAt] = useState(null);
  const menuOpen = menuOpenAt === location.key;
  const setMenuOpen = (open) => setMenuOpenAt(open ? location.key : null);
  const navigate = useNavigate();
  const { data: settings } = useSiteSettings();
  const phone = settings?.contact?.phone;

  // Search lives in the Shop toolbar; the header icon is a shortcut that opens it (staying on the
  // current collection if you are already in the shop).
  const openShopSearch = () => {
    const inShop = location.pathname === '/shop' || location.pathname.startsWith('/shop/');
    navigate(inShop ? `${location.pathname}${location.search}` : '/shop', { state: { openSearch: true } });
  };

  const iconBtn = 'inline-flex h-11 w-11 max-[419px]:w-10 items-center justify-center rounded-full text-ink hover:bg-surface hover:text-walnut';

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory/95 backdrop-blur supports-[backdrop-filter]:bg-ivory/85">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-walnut focus:px-3 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <Container className="flex min-h-[76px] items-center justify-between gap-4">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-7 min-[900px]:flex">
          {NAV.map((item) => <NavItem key={item.label} item={item} />)}
        </nav>

        <div className="flex items-center gap-1">
          <button type="button" className={iconBtn} onClick={openShopSearch} aria-label="Search pieces">
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          {phone && (
            <a href={telHref(phone)} className={`${iconBtn} max-[374px]:hidden min-[900px]:hidden`} aria-label={`Call us on ${phone}`}>
              <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
            </a>
          )}
          <AccountMenu />
          <button
            type="button"
            className={`${iconBtn} min-[900px]:hidden`}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </Container>

      {menuOpen && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-line bg-ivory min-[900px]:hidden">
          <Container className="flex flex-col py-2">
            {NAV.map((item) => (
              <div key={item.label} className="border-b border-line/70 py-2.5 last:border-0">
                <NavItem item={item} onNavigate={() => setMenuOpen(false)} />
              </div>
            ))}
          </Container>
        </nav>
      )}
    </header>
  );
};

export default StoreHeader;
