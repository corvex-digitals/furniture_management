import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';

const DEBOUNCE_MS = 350;

/**
 * Expanding search for the Shop toolbar.
 * - Collapsed: a search icon. Click → expands in place with the cursor in the box.
 * - Results update as you type (after a short pause); ✕ clears; Esc clears, then collapses.
 * - Stays open while a search is active, so the visitor always sees what is narrowing the list.
 * - `autoFocus` opens and focuses it on mount (used when the header search icon brings you here).
 * On phones the open box takes its own full-width row (the parent toolbar wraps).
 */
const ShopSearch = ({ value, onSearch, autoFocus = false }) => {
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  const [expanded, setExpanded] = useState(autoFocus);
  const inputRef = useRef(null);
  const iconRef = useRef(null);
  const wrapRef = useRef(null);
  const focusOnOpen = useRef(autoFocus);

  // The URL changed from elsewhere (e.g. "Clear filters"): show that value in the box.
  if (value !== synced) {
    setSynced(value);
    setDraft(value);
  }

  const open = expanded || Boolean(value) || Boolean(draft);

  // Push the typed text to the URL after a short pause.
  useEffect(() => {
    const q = draft.trim();
    if (q === value) return undefined;
    const t = setTimeout(() => onSearch(q), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [draft, value, onSearch]);

  useEffect(() => {
    if (open && focusOnOpen.current && inputRef.current) {
      focusOnOpen.current = false;
      wrapRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      inputRef.current.focus({ preventScroll: true });
    }
  }, [open]);

  const expand = () => {
    focusOnOpen.current = true;
    setExpanded(true);
  };

  const clear = () => {
    setDraft('');
    onSearch('');
    inputRef.current?.focus();
  };

  const collapse = () => {
    setExpanded(false);
    setDraft('');
    if (value) onSearch('');
    requestAnimationFrame(() => iconRef.current?.focus());
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (draft) clear();
      else collapse();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      onSearch(draft.trim()); // search immediately, no need to wait for the pause
    }
  };

  const onBlur = (e) => {
    if (!wrapRef.current?.contains(e.relatedTarget) && !draft.trim()) setExpanded(false);
  };

  if (!open) {
    return (
      <button
        ref={iconRef}
        type="button"
        onClick={expand}
        aria-label="Search pieces"
        aria-expanded="false"
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-walnut hover:text-walnut"
      >
        <Search className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
    );
  }

  return (
    <div
      ref={wrapRef}
      role="search"
      onBlur={onBlur}
      className="order-last flex h-10 w-full basis-full items-center gap-2 rounded-full border border-walnut bg-white pl-3.5 pr-1 min-[640px]:order-none min-[640px]:w-[260px] min-[640px]:basis-auto"
    >
      <Search className="h-[18px] w-[18px] shrink-0 text-muted" aria-hidden="true" />
      <label htmlFor="shop-search" className="sr-only">Search pieces</label>
      <input
        id="shop-search"
        ref={inputRef}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Search sofas, beds, doors…"
        className="min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-muted/80 focus:outline-none"
      />
      <button
        type="button"
        onClick={draft ? clear : collapse}
        aria-label={draft ? 'Clear search' : 'Close search'}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};

export default ShopSearch;
