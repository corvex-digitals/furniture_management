import { Link } from 'react-router-dom';
import logoMark from '../../assets/brand/logo-mark.png';

/** Logo mark + "AddHomes / CREATIVES" wordmark. `tone="light"` for the dark footer. */
const Logo = ({ tone = 'dark', showMark = true, className = '' }) => (
  <Link to="/" className={`inline-flex shrink-0 items-center gap-3 max-[419px]:gap-2 ${className}`} aria-label="AddHomes — home">
    {showMark && <img src={logoMark} alt="" className="h-10 w-auto max-[419px]:h-9" width="45" height="40" />}
    <span className="leading-none">
      <span className={`block font-heading text-[26px] font-semibold tracking-[-1.1px] max-[419px]:text-[22px] ${tone === 'light' ? 'text-ivory' : 'text-ink'}`}>
        AddHomes
      </span>
      <span className={`mt-1 block text-[11px] font-medium tracking-[4px] max-[419px]:text-[9.5px] max-[419px]:tracking-[3.4px] ${tone === 'light' ? 'text-footer-muted' : 'text-muted'}`}>
        CREATIVES
      </span>
    </span>
  </Link>
);

export default Logo;
