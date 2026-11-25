import { redirectByRole, isAdminOrHigher } from './roleUtils';

/**
 * Where to go after logging in: admins go to their dashboard; customers return to the
 * page that asked them to log in (e.g. the order form), otherwise home.
 */
export const afterLoginPath = (role, from) => {
  if (isAdminOrHigher(role)) return redirectByRole(role);
  const path = from ? `${from.pathname || ''}${from.search || ''}${from.hash || ''}` : '';
  if (!path || path.startsWith('/login') || path.startsWith('/register') || path.startsWith('/admin')) return '/';
  return path;
};
