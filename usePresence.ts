import { useEffect, useState } from 'react';

/**
 * Keep an element mounted long enough to animate out.
 * `mounted` controls rendering; `shown` toggles the open styles one frame
 * after mount so CSS transitions run (opacity/transform only, SDD §4.5).
 */
export function usePresence(open: boolean, durationMs = 250) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(open);

  // Adjust state during render (no effect needed) when `open` flips.
  if (open && !mounted) setMounted(true);
  if (!open && shown) setShown(false);

  useEffect(() => {
    if (open) {
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setShown(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }
    const t = window.setTimeout(() => setMounted(false), durationMs);
    return () => window.clearTimeout(t);
  }, [open, durationMs]);

  return { mounted, shown };
}
