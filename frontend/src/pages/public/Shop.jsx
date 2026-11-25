import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { Button, Chip, Container, EmptyState, Eyebrow, Notice, Select } from '../../components/storefront/ui';
import ProductCard, { ProductCardSkeleton } from '../../components/storefront/ProductCard';
import { useCollections } from '../../hooks/useStorefront';
import usePageTitle from '../../hooks/usePageTitle';
import ShopSearch from '../../components/storefront/ShopSearch';
import storefrontApi from '../../services/storefrontApi';
import { collectionImage } from '../../utils/placeholderImages';

const PAGE_SIZE = 9; // 3 full rows on the 3-column desktop grid
const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];

const Shop = () => {
  const { collection: collectionSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  // The header search icon navigates here with { openSearch: true }; each click is a new location key.
  // Remember the latest request (typing later replaces the URL and drops that state, which must not reset the box).
  const incomingRequest = location.state?.openSearch ? location.key : null;
  const [searchRequestKey, setSearchRequestKey] = useState(incomingRequest);
  if (incomingRequest && incomingRequest !== searchRequestKey) setSearchRequestKey(incomingRequest);
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'featured';

  const { data: collections } = useCollections();
  const activeCollection = collections?.find((c) => c.slug === collectionSlug);
  // One fixed Shop photo for every category, so picking a category never swaps the image.
  const heroImage = collectionImage(collections?.find((c) => c.slug === 'living') || collections?.[0], 1400);
  usePageTitle(activeCollection ? `${activeCollection.name} collection` : 'Shop');

  const filterKey = `${collectionSlug || ''}|${search}|${sort}`;
  const [result, setResult] = useState({ key: null, items: [], total: 0, page: 1, totalPages: 1, error: null });
  const [moreLoading, setMoreLoading] = useState(false);

  // Fetch page 1 whenever the filters change
  useEffect(() => {
    const controller = new AbortController();
    storefrontApi
      .getProducts({ collection: collectionSlug, search, sort, page: 1, limit: PAGE_SIZE }, { signal: controller.signal })
      .then((res) => setResult({ ...res, key: filterKey, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setResult({ key: filterKey, items: [], total: 0, page: 1, totalPages: 1, error });
      });
    return () => controller.abort();
  }, [collectionSlug, search, sort, filterKey]);

  const state = { ...result, loading: result.key !== filterKey };

  // After "See more", move keyboard focus to the first newly added piece (not left on the button).
  const gridRef = useRef(null);
  const focusIndex = useRef(null);
  useEffect(() => {
    if (focusIndex.current === null) return;
    const link = gridRef.current?.children[focusIndex.current]?.querySelector('a');
    focusIndex.current = null;
    link?.focus({ preventScroll: true });
  }, [result.items.length]);

  const loadMore = async () => {
    focusIndex.current = result.items.length;
    setMoreLoading(true);
    try {
      const res = await storefrontApi.getProducts({ collection: collectionSlug, search, sort, page: result.page + 1, limit: PAGE_SIZE });
      setResult((r) => ({ ...res, key: r.key, items: [...r.items, ...res.items], error: null }));
    } catch (error) {
      focusIndex.current = null;
      setResult((r) => ({ ...r, error }));
    } finally {
      setMoreLoading(false);
    }
  };

  const keepQuery = () => (searchParams.toString() ? `?${searchParams}` : '');
  const selectCollection = (slug) => navigate(`/shop${slug ? `/${slug}` : ''}${keepQuery()}`);
  const setParam = (key, value, fallback) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === fallback) next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };
  // Functional update so the debounced search always edits the latest URL (keeps sort, etc.).
  const setSearch = useCallback(
    (q) => setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (q) next.set('search', q);
      else next.delete('search');
      return next;
    }, { replace: true }),
    [setSearchParams],
  );

  const hasFilters = Boolean(collectionSlug || search);
  const countLabel = state.loading ? 'Loading pieces…' : `${state.total} ${state.total === 1 ? 'piece' : 'pieces'}`;

  return (
    <>
      <section aria-labelledby="shop-title" className="grid overflow-hidden bg-sand min-[760px]:min-h-[400px] min-[760px]:grid-cols-[44%_56%]">
        <div className="self-center px-[6%] py-8 min-[760px]:px-10 min-[760px]:py-10">
          {/* The hero is the same on every category (text and photo); the chips and products below show the selection. */}
          <Eyebrow>Home / Collection</Eyebrow>
          <h1 id="shop-title" className="mb-4 mt-3.5 max-w-[540px] text-balance text-[36px] leading-[1.12] tracking-[-1.6px] sm:text-[44px]">
            Pieces to feel at home with.
          </h1>
          <p className="max-w-[340px] leading-[1.7] text-muted-strong">
            Natural materials. Thoughtful details. Made for your everyday.
          </p>
        </div>
        <div className="relative h-[220px] min-[640px]:h-[280px] min-[760px]:h-auto">
          {heroImage && <img
            src={heroImage}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[48%_center]"
          />}
        </div>
      </section>

      <section aria-label="Products" className="py-8 sm:py-12">
        <Container>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by room">
              <Chip active={!collectionSlug} onClick={() => selectCollection(null)}>All pieces</Chip>
              {(collections || []).map((c) => (
                <Chip key={c.id} active={c.slug === collectionSlug} onClick={() => selectCollection(c.slug)}>{c.name}</Chip>
              ))}
            </div>
            <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-3 min-[640px]:w-auto min-[640px]:flex-nowrap">
              {/* No visible count in the toolbar; screen readers still hear the result count when the list changes. */}
              <p className="sr-only" aria-live="polite">{countLabel}</p>
              <ShopSearch key={searchRequestKey || 'shop-search'} value={search} onSearch={setSearch} autoFocus={Boolean(searchRequestKey)} />
              <label className="flex items-center gap-2 text-sm text-muted">
                <span className="whitespace-nowrap">Sort by</span>
                <Select value={sort} onChange={(e) => setParam('sort', e.target.value, 'featured')} className="w-auto py-2 text-sm">
                  {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </Select>
              </label>
            </div>
          </div>

          {state.error && !state.items.length ? (
            <Notice tone="error" title="We couldn't load the collection" action={<Button size="sm" variant="secondary" onClick={() => navigate(0)}>Try again</Button>}>
              {state.error.message}
            </Notice>
          ) : state.loading && !result.items.length ? (
            // First load only: placeholders. Later filter changes keep the current pieces on screen (dimmed) instead.
            <ul className="grid grid-cols-1 gap-5 gap-y-8 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3" aria-hidden="true">
              {Array.from({ length: 6 }, (_, i) => <li key={i}><ProductCardSkeleton /></li>)}
            </ul>
          ) : state.items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={hasFilters ? 'No pieces match' : 'New pieces are on the way'}
              action={hasFilters && <Button variant="secondary" to="/shop">Clear filters</Button>}
            >
              {hasFilters
                ? 'Try another room or search term — or ask us to make exactly what you need.'
                : 'Our team is photographing the latest work. In the meantime, tell us what you need and we will make it for you.'}
            </EmptyState>
          ) : (
            <>
              {/* Keyed by the result set, so a new category/search/sort re-plays the entrance; while the next set
                  loads, the current pieces stay put and fade back. Pieces fade up one after another (45 ms apart,
                  counted per page so "See more" pieces animate the same way). */}
              <ul
                key={result.key}
                ref={gridRef}
                aria-busy={state.loading}
                className={`grid grid-cols-1 gap-5 gap-y-8 transition-opacity duration-300 ease-out min-[600px]:grid-cols-2 min-[900px]:grid-cols-3 ${state.loading ? 'pointer-events-none opacity-40' : 'opacity-100'}`}
              >
                {state.items.map((p, i) => (
                  <li key={p.id} className="animate-fade-in-up [animation-fill-mode:both]" style={{ animationDelay: `${(i % PAGE_SIZE) * 45}ms` }}>
                    <ProductCard product={p} headingLevel="h2" />
                  </li>
                ))}
              </ul>
              {state.page < state.totalPages && (
                <div className="mt-10 flex flex-col items-center gap-2">
                  <p className="text-sm text-muted">Showing {state.items.length} of {state.total}</p>
                  <Button variant="secondary" onClick={loadMore} loading={moreLoading}>See more pieces</Button>
                </div>
              )}
              {state.error && <Notice tone="error" className="mt-6">{state.error.message}</Notice>}
            </>
          )}
        </Container>
      </section>
    </>
  );
};

export default Shop;
