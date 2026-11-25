import { Outlet } from 'react-router-dom';
import StoreHeader from '../storefront/StoreHeader';
import StoreFooter from '../storefront/StoreFooter';

/** Shell for every customer-facing page: AddHomes header, content, footer. Always light. */
const PublicLayout = () => (
  <div className="storefront flex min-h-screen flex-col">
    <StoreHeader />
    <main id="main" className="flex-1">
      <Outlet />
    </main>
    <StoreFooter />
  </div>
);

export default PublicLayout;
