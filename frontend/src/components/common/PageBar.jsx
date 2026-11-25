import { RefreshCw } from '../icons';
import Button from './Button';

/**
 * Slim row at the top of an admin page. The page title lives in the layout's top bar (one title per
 * page, shared by Admin and SuperAdmin), so pages only add context on the left and actions on the right.
 */
const PageBar = ({ children, actions, className = '' }) => (
  <div className={`flex flex-wrap items-center gap-3 ${className}`}>
    {children && <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">{children}</div>}
    {actions && <div className="ml-auto flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

/** Labelled icon button used for "reload this page's data". */
export const RefreshButton = ({ onClick, refreshing = false, label = 'Refresh' }) => (
  <Button variant="secondary" onClick={onClick} aria-label={label} title={label}>
    <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
  </Button>
);

export default PageBar;
