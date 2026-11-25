import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTheme } from './ThemeContext';

/**
 * Admin-only document classes: `admin-ui` (denser sizing) and `dark` (dark mode).
 * Dark mode is an admin-only preference. Customer-facing pages always render in the
 * light AddHomes palette, so the `dark` class is only applied under /admin.
 */
const ThemeScope = () => {
  const { isDark } = useTheme();
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith('/admin');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark && isAdminRoute);
    // Admin UI is denser than the storefront: a 15px root scales all rem-based text/spacing/icons (~94%).
    document.documentElement.classList.toggle('admin-ui', isAdminRoute);
  }, [isDark, isAdminRoute]);

  return null;
};

export default ThemeScope;
