import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, ImageOff, X } from 'lucide-react';
import { imageSrc, imageSrcSet } from '../../utils/imageUrl';

const KIND_LABEL = { Product: 'Product', InRoom: 'In room', Material: 'Material', Detail: 'Detail' };
const SWIPE_PX = 40;

const photoLabel = (photo, product) => photo.alt || KIND_LABEL[photo.kind] || product.name;

/** Keep the active thumbnail visible inside its own scroll strip (either axis) without scrolling the page. */
const useKeepInView = (stripRef, active) => {
  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.children[active];
    if (!thumb) return;
    const vertical = strip.scrollHeight > strip.clientHeight + 1;
    const [pos, size, scroll, view] = vertical
      ? [thumb.offsetTop, thumb.offsetHeight, strip.scrollTop, strip.clientHeight]
      : [thumb.offsetLeft, thumb.offsetWidth, strip.scrollLeft, strip.clientWidth];
    let next = null;
    if (pos < scroll) next = pos - 4;
    else if (pos + size > scroll + view) next = pos + size - view + 4;
    if (next !== null) strip.scrollTo(vertical ? { top: next } : { left: next });
  }, [stripRef, active]);
};

const FADE = '450ms cubic-bezier(0.4, 0, 0.2, 1) both';

/**
 * Cross-fades between photos: the current photo stays fully visible until the next one has loaded,
 * then the old one fades out while the new one fades in (both together, so photos of different shapes
 * never flash the background or show a hard edge). Reduced-motion users get an instant swap via the
 * storefront's global reduced-motion rule.
 */
const CrossfadeImage = ({ photo, imgProps, className }) => {
  const [layers, setLayers] = useState({ cur: photo, prev: null, ready: true });
  if (layers.cur.id !== photo.id) {
    // If the previous switch hasn't shown yet, keep fading from the photo that is actually visible.
    setLayers({ cur: photo, prev: layers.ready ? layers.cur : layers.prev, ready: false });
  }
  const { cur, prev, ready } = layers;
  const markReady = (id) => setLayers((s) => (s.cur.id === id && !s.ready ? { ...s, ready: true } : s));
  const finish = () => setLayers((s) => (s.prev ? { ...s, prev: null } : s));
  const anim = (name) => (prev ? { animation: `${name} ${FADE}`, animationPlayState: ready ? 'running' : 'paused' } : undefined);

  return (
    <>
      {prev && <img key={`prev-${prev.id}`} {...imgProps(prev)} alt="" aria-hidden="true" className={className} style={anim('fadeOut')} draggable={false} />}
      <img
        key={cur.id}
        ref={(el) => { if (el?.complete && el.naturalWidth) markReady(cur.id); }}
        {...imgProps(cur)}
        className={className}
        style={anim('fadeIn')}
        draggable={false}
        onLoad={() => markReady(cur.id)}
        onError={() => markReady(cur.id)}
        onAnimationEnd={(e) => { if (e.animationName === 'fadeIn') finish(); }}
      />
    </>
  );
};

const Thumb = ({ photo, index, total, active, product, onSelect, size, tone = 'light' }) => (
  <button
    type="button"
    aria-pressed={active}
    aria-label={`Show photo ${index + 1} of ${total}: ${photoLabel(photo, product)}`}
    onClick={() => onSelect(index)}
    className={`relative shrink-0 overflow-hidden rounded-md border transition ${size} ${
      tone === 'dark'
        ? active ? 'border-white ring-2 ring-white' : 'border-white/20 opacity-60 hover:opacity-100'
        : active ? 'border-walnut ring-2 ring-walnut' : 'border-line opacity-80 hover:border-walnut/50 hover:opacity-100'
    }`}
  >
    <img src={imageSrc(photo.url, 200)} alt="" loading="lazy" className="h-full w-full object-cover" />
  </button>
);

/*
 * Product gallery.
 * Page: the main photo keeps a 4:3 frame but is capped to the visible screen height, so the whole
 * photo is always visible; on desktop the thumbnails run in a column beside it (no scrolling to find
 * other views) and the gallery stays in view while the details column scrolls.
 * Full screen: separate top and bottom bars, the photo is framed inside the remaining space (never
 * under the controls), arrows sit in the side gutters, thumbnails along the bottom, swipe on touch.
 */
const ProductGallery = ({ product }) => {
  const photos = product.photos || [];
  const [active, setActive] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const viewerRef = useRef(null);
  const pageStripRef = useRef(null);
  const viewerStripRef = useRef(null);
  const touchX = useRef(null);
  const current = photos[active];
  const many = photos.length > 1;

  useKeepInView(pageStripRef, active);
  useKeepInView(viewerStripRef, viewerOpen ? active : -1);

  useEffect(() => {
    if (!viewerOpen) return;
    const dialog = viewerRef.current;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [viewerOpen]);

  const move = (step) => setActive((index) => (index + step + photos.length) % photos.length);

  const closeOnBackdrop = (e) => { if (e.target === e.currentTarget) setViewerOpen(false); };
  const onTouchStart = (e) => { touchX.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    if (touchX.current === null || !many) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > SWIPE_PX) move(dx < 0 ? 1 : -1);
  };

  return (
    <div className="min-w-0 min-[900px]:sticky min-[900px]:top-24">
      <div className="flex flex-col gap-3 min-[900px]:flex-row-reverse">
        {/* Main photo: 4:3, never taller than the screen below the header */}
        <div
          className="relative aspect-[4/3] max-h-[max(280px,calc(100dvh-200px))] w-full min-w-0 overflow-hidden rounded-lg bg-card min-[900px]:max-h-[min(620px,calc(100dvh-190px))]"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {current ? (
            <button
              type="button"
              onClick={() => setViewerOpen(true)}
              aria-label={`View ${product.name} photo full screen`}
              aria-haspopup="dialog"
              className="group absolute inset-0 flex cursor-zoom-in items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-walnut"
            >
              <CrossfadeImage
                photo={current}
                className="absolute inset-0 h-full w-full object-contain"
                imgProps={(ph) => ({
                  src: imageSrc(ph.url, 1400),
                  srcSet: imageSrcSet(ph.url, [800, 1400, 1800]),
                  sizes: '(min-width: 1380px) 700px, (min-width: 900px) 52vw, 100vw',
                  alt: ph.alt || product.name,
                })}
              />
              {many && (
                <span className="absolute left-3 top-3 rounded-full bg-ivory/95 px-2.5 py-1 text-[13px] font-semibold text-ink" aria-live="polite" aria-atomic="true">
                  {active + 1} / {photos.length}
                </span>
              )}
              <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-ivory/95 px-3 py-1.5 text-[13px] font-semibold text-ink opacity-90 transition-opacity group-hover:opacity-100">
                <Expand className="h-3.5 w-3.5" aria-hidden="true" /> Full screen
              </span>
            </button>
          ) : (
            <div className="flex h-full items-center justify-center">
              <ImageOff className="h-12 w-12 stroke-1 text-muted" aria-label="No photo yet" />
            </div>
          )}
          {many && (
            <>
              <button type="button" onClick={() => move(-1)} aria-label="Previous photo" className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/90 text-ink shadow-sm hover:bg-ivory">
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => move(1)} aria-label="Next photo" className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/90 text-ink shadow-sm hover:bg-ivory">
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails: row under the photo on mobile, column beside it on desktop (scrolls within the photo's height) */}
        {many && (
          <div className="relative shrink-0 min-[900px]:w-[76px]">
            <div
              ref={pageStripRef}
              role="group"
              aria-label="Product photos"
              className="no-scrollbar flex gap-2 overflow-x-auto p-1 min-[900px]:absolute min-[900px]:inset-0 min-[900px]:flex-col min-[900px]:overflow-x-hidden min-[900px]:overflow-y-auto"
            >
              {photos.map((p, i) => (
                <Thumb key={p.id} photo={p} index={i} total={photos.length} active={i === active} product={product} onSelect={setActive} size="h-16 w-20 min-[900px]:h-[68px] min-[900px]:w-[68px]" />
              ))}
            </div>
          </div>
        )}
      </div>

      <dialog
        ref={viewerRef}
        aria-label={`${product.name} full-screen photos`}
        onClose={() => setViewerOpen(false)}
        onCancel={() => setViewerOpen(false)}
        onKeyDown={(event) => {
          if (many && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
            event.preventDefault();
            move(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}
        className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none border-0 bg-[#171513] p-0 text-white backdrop:bg-black"
      >
        {viewerOpen && current && (
          <div className="flex h-full flex-col">
            <div className="flex h-14 shrink-0 items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
              <p className="min-w-0 truncate font-semibold">
                {product.name}
                {many && <span className="ml-3 font-normal text-white/70" aria-live="polite" aria-atomic="true">{active + 1} / {photos.length}</span>}
              </p>
              <button type="button" autoFocus onClick={() => setViewerOpen(false)} aria-label="Close full-screen photos" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
                <X className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>

            {/* Photo area: the image is fitted inside this box, side gutters keep the arrows off the photo */}
            <div
              className="relative flex min-h-0 flex-1 items-center justify-center px-3 sm:px-20"
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
              onClick={closeOnBackdrop}
            >
              <div className="relative h-full w-full" onClick={closeOnBackdrop}>
                <CrossfadeImage
                  photo={current}
                  className="absolute inset-0 m-auto max-h-full max-w-full select-none rounded object-contain"
                  imgProps={(ph) => ({ src: imageSrc(ph.url), alt: ph.alt || product.name })}
                />
              </div>
              {many && (
                <>
                  <button type="button" onClick={() => move(-1)} aria-label="Previous photo" className="absolute left-2 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:left-4 sm:flex">
                    <ChevronLeft aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => move(1)} aria-label="Next photo" className="absolute right-2 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:right-4 sm:flex">
                    <ChevronRight aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            <div className="shrink-0 px-4 pb-4 pt-3 sm:px-6">
              <p className="truncate text-center text-sm text-white/80">{photoLabel(current, product)}</p>
              {many && (
                <div className="mt-3 flex items-center justify-center gap-2">
                  <button type="button" onClick={() => move(-1)} aria-label="Previous photo" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 sm:hidden">
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <div ref={viewerStripRef} role="group" aria-label="Photos" className="no-scrollbar flex min-w-0 gap-2 overflow-x-auto p-1">
                    {photos.map((p, i) => (
                      <Thumb key={p.id} photo={p} index={i} total={photos.length} active={i === active} product={product} onSelect={setActive} size="h-12 w-16 sm:h-14 sm:w-[72px]" tone="dark" />
                    ))}
                  </div>
                  <button type="button" onClick={() => move(1)} aria-label="Next photo" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 sm:hidden">
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
};

export default ProductGallery;
