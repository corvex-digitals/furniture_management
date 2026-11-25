import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play } from 'lucide-react';
import { collectionImage } from '../../utils/placeholderImages';
import { Container } from './ui';

/*
 * Collections strip that drifts slowly to the left while it is on screen. It runs the full
 * window width with crisp edges, so cards slide in from the real screen edge (no fade mask).
 *
 * Speed: ~2.2% of the strip width per second, clamped to 18–32 px/s
 * (≈ 18 px/s on a phone, ≈ 28 px/s on a laptop). A card takes ~10 s to cross,
 * slow enough to read the name and click it, fast enough to read as "alive".
 * Speed changes ease in/out over ~0.4 s, so pausing never jerks.
 *
 * It stops while hovered, while a card has keyboard focus, for a moment after a touch,
 * when off screen, and when the visitor presses Pause (WCAG 2.2.2). Visitors who prefer
 * reduced motion, or sites with fewer than 3 collections, get the static grid instead.
 */

const COPIES = 3; // set 0 is the real list; the rest are visual repeats for a seamless loop
const EASE_RATE = 3; // 1/s — how quickly velocity follows its target
const TOUCH_RELEASE_MS = 2500;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const label = (c) => (c.name === 'Storage' ? 'Storage & cabinetry' : c.name);

const Card = ({ collection, className = '', repeat = false }) => (
  <li className={className}>
    <Link
      to={`/shop/${collection.slug}`}
      tabIndex={repeat ? -1 : undefined}
      draggable={false}
      className="group block"
    >
      <div className="h-[170px] overflow-hidden rounded-[7px] bg-surface min-[640px]:h-[210px] min-[1100px]:h-[230px]">
        {collectionImage(collection, 600) && <img
          src={collectionImage(collection, 600)}
          alt=""
          loading="lazy"
          draggable={false}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.035]"
        />}
      </div>
      {/* Arrow sits right after the name (not at the card's far edge, where it read as part of the next card) */}
      <span className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-semibold sm:text-base">
        {label(collection)}
        <span aria-hidden="true" className="text-walnut transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
      </span>
    </Link>
  </li>
);

export const CollectionGrid = ({ collections }) => (
  <Container>
    <ul className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-4">
      {collections.map((c) => <Card key={c.id} collection={c} />)}
    </ul>
  </Container>
);

const CollectionMarquee = ({ collections }) => {
  const [reducedMotion] = useState(prefersReducedMotion);
  const [paused, setPaused] = useState(false);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const setRef = useRef(null);
  const offsetRef = useRef(0);
  const holdRef = useRef({ hover: false, focus: false, touch: false, button: false });
  const touchTimer = useRef(null);
  const pointerPress = useRef(false);
  const animated = !reducedMotion && collections.length >= 3;

  useEffect(() => {
    holdRef.current.button = paused;
  }, [paused]);

  useEffect(() => {
    if (!animated) return undefined;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const set = setRef.current;
    let frame = null;
    let last;
    let velocity = 0;
    let inView = false;

    const step = (now) => {
      const dt = last === undefined ? 0 : Math.min((now - last) / 1000, 0.05); // cap after tab switches
      last = now;
      const speed = Math.min(32, Math.max(18, viewport.clientWidth * 0.022));
      const h = holdRef.current;
      const target = inView && !(h.hover || h.focus || h.touch || h.button) ? speed : 0;
      velocity += (target - velocity) * Math.min(1, dt * EASE_RATE);

      const setWidth = set.offsetWidth; // includes trailing gap, so copies line up exactly
      if (setWidth > 0) {
        offsetRef.current = (offsetRef.current + velocity * dt) % setWidth;
        track.style.transform = `translate3d(${-offsetRef.current}px,0,0)`;
      }
      if (!inView && velocity < 0.2) {
        frame = null; // fully settled off screen: stop the loop until it is visible again
        velocity = 0;
        return;
      }
      frame = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && frame === null) {
          last = undefined;
          frame = requestAnimationFrame(step);
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(viewport);
    return () => {
      observer.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
      clearTimeout(touchTimer.current);
    };
  }, [animated]);

  if (!animated) return <CollectionGrid collections={collections} />;

  const hold = (key, value) => { holdRef.current[key] = value; };

  const onFocus = (e) => {
    hold('focus', true);
    // Keyboard focus only: bring the focused card fully into view (only set 0 is focusable).
    // A mouse/touch press also focuses the link; moving the strip then would shift the card away
    // from under the pointer before the button is released, and the click would never fire.
    if (pointerPress.current || !e.target.matches?.(':focus-visible')) return;
    const li = e.target.closest('li');
    if (li && trackRef.current) {
      offsetRef.current = Math.max(0, li.offsetLeft - 4);
      trackRef.current.style.transform = `translate3d(${-offsetRef.current}px,0,0)`;
    }
  };
  const onPointerDown = () => {
    pointerPress.current = true;
    setTimeout(() => { pointerPress.current = false; }, 0);
  };
  const onBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) hold('focus', false);
  };
  const onTouchStart = () => {
    clearTimeout(touchTimer.current);
    hold('touch', true);
  };
  const onTouchEnd = () => {
    clearTimeout(touchTimer.current);
    touchTimer.current = setTimeout(() => hold('touch', false), TOUCH_RELEASE_MS);
  };

  return (
    <div>
      <div
        ref={viewportRef}
        // Start the first card on the page margin (same as the heading); cards still pass to the screen edge.
        className="overflow-hidden [--g:16px] sm:[--g:24px] lg:[--g:40px]"
        style={{ paddingLeft: 'max(var(--g), calc((100% - 1240px) / 2 + var(--g)))' }}
        onPointerDownCapture={onPointerDown}
        onPointerEnter={(e) => e.pointerType === 'mouse' && hold('hover', true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && hold('hover', false)}
        onFocus={onFocus}
        onBlur={onBlur}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
      >
        <div ref={trackRef} className="relative flex w-max will-change-transform">
          {Array.from({ length: COPIES }, (_, copy) => (
            <ul
              key={copy}
              ref={copy === 0 ? setRef : undefined}
              aria-hidden={copy > 0 || undefined}
              className="flex gap-4 pr-4"
            >
              {collections.map((c) => (
                <Card
                  key={c.id}
                  collection={c}
                  repeat={copy > 0}
                  className="w-[200px] shrink-0 min-[640px]:w-[270px] min-[1100px]:w-[340px]"
                />
              ))}
            </ul>
          ))}
        </div>
      </div>
      <Container className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? 'Play collections slideshow' : 'Pause collections slideshow'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted-strong transition-colors hover:border-walnut hover:text-walnut"
        >
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
      </Container>
    </div>
  );
};

export default CollectionMarquee;
