import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../common/ThemeToggle';
import {
  Globe,
  Menu,
  X,
  BarChart3,
  Activity,
  Package,
  Settings,
  DollarSign,
  LogOut,
  Bell,
  Shield,
  User,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ShoppingCart,
  ListTodo,
  FileText,
  PieChart,
  Factory,
  ExternalLink,
} from '../icons/index';
import { api } from '../../services/api';
import { ROLES, getRoleDisplayName } from '../../utils/roleUtils';
import logoMark from '../../assets/brand/logo-mark.png';

/** Sidebar sections. `superAdmin: true` items are only shown to Super Admins. */
const NAV_SECTIONS = [
  {
    title: 'Overview',
    items: [
      { name: 'Dashboard', href: '/admin/dashboard', Icon: BarChart3, description: 'Today at a glance' },
      { name: 'Analytics', href: '/admin/analytics', Icon: Activity, description: 'Performance insights' },
      { name: 'Reports', href: '/admin/reports', Icon: PieChart, description: 'Business reports and exports' },
    ],
  },
  {
    title: 'Sales',
    items: [
      { name: 'Orders', href: '/admin/orders', Icon: ShoppingCart, description: 'Customer orders and delivery' },
      { name: 'Payments', href: '/admin/payments', Icon: DollarSign, description: 'Deposits, balances and receipts' },
    ],
  },
  {
    title: 'Workshop',
    items: [
      { name: 'Production', href: '/admin/production', Icon: Factory, description: 'Pieces being made' },
      { name: 'Inventory', href: '/admin/stock', Icon: Package, description: 'Raw materials and stock levels' },
      { name: 'Daily tasks', href: '/admin/todo', Icon: ListTodo, description: 'Team checklist for the week' },
    ],
  },
  {
    title: 'Website',
    items: [
      { name: 'Products', href: '/admin/showcase', Icon: Sparkles, description: 'Pieces shown in the shop' },
      { name: 'Website', href: '/admin/storefront', Icon: Globe, description: 'Inquiries and website content' },
      { name: 'News', href: '/admin/news', Icon: FileText, description: 'Posts on the website' },
    ],
  },
  {
    title: 'System',
    superAdmin: true,
    items: [
      { name: 'Users', href: '/admin/users', Icon: User, description: 'Accounts, roles and permissions' },
      { name: 'Audit logs', href: '/admin/audit-logs', Icon: Shield, description: 'Who did what, and when' },
      { name: 'Settings', href: '/admin/settings', Icon: Settings, description: 'System configuration' },
    ],
  },
];

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  // The mobile drawer remembers the page it was opened on, so it closes on navigation.
  const [mobileMenuAt, setMobileMenuAt] = useState(null);
  const mobileMenuOpen = mobileMenuAt === location.key;
  const [newInquiries, setNewInquiries] = useState(0);

  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN;
  const sections = NAV_SECTIONS.filter((s) => !s.superAdmin || isSuperAdmin);
  const allItems = sections.flatMap((s) => s.items);
  const isActive = (href) => location.pathname === href || location.pathname.startsWith(`${href}/`);
  const current = allItems.find((i) => isActive(i.href)) || allItems[0];

  // Real count of new customer inquiries for the bell (refreshed on navigation)
  useEffect(() => {
    let active = true;
    api
      .get('/api/storefront/admin/inquiries', { status: 'New' })
      .then((list) => active && setNewInquiries(Array.isArray(list) ? list.length : 0))
      .catch(() => {});
    return () => { active = false; };
  }, [location.pathname]);

  // Close the drawer when resizing up to desktop
  useEffect(() => {
    const onResize = () => { if (window.innerWidth >= 768) setMobileMenuAt(null); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const CurrentIcon = current.Icon;

  return (
    <div className="admin-shell min-h-screen bg-slate-100 dark:bg-slate-900 flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-brand-700 text-white px-4 py-2 rounded-lg z-50"
      >
        Skip to main content
      </a>

      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-40 md:hidden" onClick={() => setMobileMenuAt(null)} aria-hidden="true" />
      )}

      {/* Sidebar — charcoal, like the website footer */}
      <aside
        className={`${sidebarCollapsed ? 'md:w-[76px]' : 'md:w-64'} w-64 bg-footer text-slate-300 flex flex-col fixed inset-y-0 left-0 z-50 transition-[width,transform] duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0 md:sticky md:top-0 md:h-screen border-r border-footer-line`}
        aria-label="Admin"
      >
        <div className={`flex items-center h-16 px-4 border-b border-footer-line ${sidebarCollapsed ? 'md:justify-center' : 'justify-between'}`}>
          <Link to="/admin/dashboard" className="flex items-center gap-2.5 min-w-0" aria-label="AddHomes admin home">
            <img src={logoMark} alt="" className="h-8 w-auto shrink-0" />
            <span className={`leading-none ${sidebarCollapsed ? 'md:hidden' : ''}`}>
              <span className="block font-heading text-lg font-semibold tracking-tight text-white">AddHomes</span>
              <span className="block text-[11px] tracking-[2px] text-slate-400 mt-0.5">ADMIN</span>
            </span>
          </Link>
          <button
            onClick={() => setMobileMenuAt(null)}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 md:hidden"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
          {!sidebarCollapsed && (
            <button
              onClick={() => setSidebarCollapsed(true)}
              className="hidden md:grid p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>
        {sidebarCollapsed && (
          <button
            onClick={() => setSidebarCollapsed(false)}
            className="hidden md:flex mx-auto mt-2 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        <nav className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5" aria-label="Main navigation">
          {sections.map((section) => (
            <div key={section.title}>
              <p className={`px-3 mb-1 text-[10px] font-semibold uppercase tracking-[1.4px] text-slate-400 ${sidebarCollapsed ? 'md:sr-only' : ''}`}>
                {section.title}
              </p>
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const active = isActive(item.href);
                  const Icon = item.Icon;
                  return (
                    <li key={item.href}>
                      <Link
                        to={item.href}
                        title={sidebarCollapsed ? item.name : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`relative flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] transition-colors ${
                          sidebarCollapsed ? 'md:justify-center' : ''
                        } ${active ? 'bg-white/10 text-white font-medium' : 'text-slate-300 hover:text-white hover:bg-white/5'}`}
                      >
                        {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-brand-400" aria-hidden="true" />}
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-brand-300' : ''}`} />
                        <span className={sidebarCollapsed ? 'md:sr-only' : ''}>{item.name}</span>
                        {item.href === '/admin/storefront' && newInquiries > 0 && (
                          <span className={`ml-auto min-w-[18px] h-[18px] px-1 rounded-full bg-brand-400 text-slate-900 dark:text-slate-900 text-[10px] font-bold grid place-items-center ${sidebarCollapsed ? 'md:hidden' : ''}`}>
                            {newInquiries}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-footer-line p-2">
          <div className={`flex items-center gap-3 rounded-lg px-2 py-1.5 ${sidebarCollapsed ? 'md:flex-col md:gap-1' : ''}`}>
            <span className="w-8 h-8 shrink-0 rounded-full bg-white/10 text-white grid place-items-center text-sm font-semibold" aria-hidden="true">
              {(user?.name || user?.fullName || '?').charAt(0).toUpperCase()}
            </span>
            <span className={`min-w-0 flex-1 ${sidebarCollapsed ? 'md:hidden' : ''}`}>
              <span className="block truncate text-sm font-medium text-white">{user?.name || user?.fullName}</span>
              <span className="block text-xs text-slate-400">{getRoleDisplayName(user?.role)}</span>
            </span>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuAt(location.key)}
              className="p-2 -ml-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-700 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden sm:grid w-8 h-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300" aria-hidden="true">
              <CurrentIcon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate font-heading text-base font-semibold leading-tight text-slate-900 dark:text-slate-100">{current.name}</h1>
              <p className="hidden sm:block truncate text-xs text-slate-500 dark:text-slate-400">{current.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-700"
              title="Open the website in a new tab"
            >
              <ExternalLink className="w-4 h-4" /> View website
            </a>
            <ThemeToggle />
            <Link
              to="/admin/storefront"
              className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-700"
              aria-label={newInquiries ? `${newInquiries} new customer ${newInquiries === 1 ? 'inquiry' : 'inquiries'}` : 'Customer inquiries'}
              title="Customer inquiries"
            >
              <Bell className="w-5 h-5" />
              {newInquiries > 0 && (
                <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold grid place-items-center">
                  {newInquiries}
                </span>
              )}
            </Link>
            <span className="hidden md:inline-flex items-center gap-1.5 ml-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200">
              <Shield className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
              {getRoleDisplayName(user?.role)}
            </span>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-3 sm:p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
