import { useEffect, useState, useRef } from 'react';
import { formatCurrency } from '../../utils/helpers';

export default function AnimatedNumber({
  value,
  currency,
  duration = 600,
  className = '',
  style,
  format,
}) {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);
  const rafRef = useRef(null);

  useEffect(() => {
    const from = fromRef.current;
    const to = value;
    if (from === to) return;

    const start = performance.now();

    const step = (now) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
      const current = from + (to - from) * eased;
      setDisplay(current);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        fromRef.current = to;
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration]);

  const formatted = format
    ? format(display)
    : currency
      ? formatCurrency(display, currency)
      : display.toFixed(0);

  return <span className={className} style={style}>{formatted}</span>;
}
