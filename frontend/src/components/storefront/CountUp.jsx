import { useEffect, useRef, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Gentle ease-in-out: starts calmly, steady through the middle, settles softly at the end.
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

/**
 * Counts from 0 up to `value` every time it scrolls into view, and resets to 0 once it has
 * scrolled fully out of view (so coming back counts again).
 * Non-numeric values (e.g. "24/7") are shown as-is. Screen readers always get the final value,
 * and users who prefer reduced motion see the final number straight away.
 */
const CountUp = ({ value, duration = 3000, className }) => {
  const target = Number(String(value).replace(/,/g, ''));
  const numeric = String(value).trim() !== '' && Number.isFinite(target);
  const [current, setCurrent] = useState(() => (!numeric || prefersReducedMotion() ? target : 0));
  const ref = useRef(null);

  useEffect(() => {
    if (!numeric || prefersReducedMotion() || !ref.current) return undefined;
    let frame;
    let running = false; // counting or finished while in view
    const animate = () => {
      running = true;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        setCurrent(Math.round(easeInOutSine(progress) * target));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    if (!('IntersectionObserver' in window)) {
      frame = requestAnimationFrame(() => setCurrent(target));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.4 && !running) {
          animate();
        } else if (!entry.isIntersecting && running) {
          // Fully out of view: reset quietly so the next visit counts up again.
          cancelAnimationFrame(frame);
          running = false;
          setCurrent(0);
        }
      },
      { threshold: [0, 0.4] },
    );
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [numeric, target, duration]);

  if (!numeric) return <span className={className}>{value}</span>;
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{target.toLocaleString()}</span>
      <span aria-hidden="true" className="tabular-nums">{current.toLocaleString()}</span>
    </span>
  );
};

export default CountUp;
