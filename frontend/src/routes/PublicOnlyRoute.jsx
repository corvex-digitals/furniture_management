import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { afterLoginPath } from '../utils/authRedirect';
import { Spinner } from '../components/storefront/ui';

/**
 * Keeps logged-in users away from login/register pages.
 * Customers go back to where they came from (e.g. the order form); admins to their dashboard.
 */
const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner label="Loading…" className="min-h-[50vh]" />;
  }

  if (isAuthenticated && user) {
    return <Navigate to={afterLoginPath(user.role, location.state?.from)} replace />;
  }

  return children;
};

export default PublicOnlyRoute;
