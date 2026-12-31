import type { KeyboardEvent } from 'react';

/**
 * Arrow-key navigation between buttons marked `data-roving` inside the
 * nearest `data-roving-group` container. Attach to each button's onKeyDown
 * (SDD §5.4: arrow keys in the time-slot grid). Works on any layout by
 * geometry: ←/→ move to the previous/next item, ↑/↓ to the nearest item on
 * the row above/below, Home/End to the first/last. Only one item should have
 * tabIndex 0; the others -1.
 */
export function handleRovingKeyDown(
  event: KeyboardEvent<HTMLElement>,
  orientation: 'horizontal' | 'grid' = 'grid',
) {
  const group = event.currentTarget.closest('[data-roving-group]');
  if (!group) return;
  const items = Array.from(group.querySelectorAll<HTMLElement>('[data-roving]'));
  const current = items.indexOf(document.activeElement as HTMLElement);
  if (current < 0) return;

  let next: HTMLElement | undefined;
  switch (event.key) {
    case 'ArrowRight':
      next = items[Math.min(current + 1, items.length - 1)];
      break;
    case 'ArrowLeft':
      next = items[Math.max(current - 1, 0)];
      break;
    case 'Home':
      next = items[0];
      break;
    case 'End':
      next = items[items.length - 1];
      break;
    case 'ArrowDown':
    case 'ArrowUp': {
      if (orientation === 'horizontal') return;
      const from = items[current]!.getBoundingClientRect();
      const down = event.key === 'ArrowDown';
      const rows = items
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => (down ? r.top > from.top + 1 : r.top < from.top - 1));
      if (!rows.length) break;
      // Nearest row in that direction, then the closest item horizontally.
      const rowTop = down
        ? Math.min(...rows.map(({ r }) => r.top))
        : Math.max(...rows.map(({ r }) => r.top));
      const centre = from.left + from.width / 2;
      next = rows
        .filter(({ r }) => Math.abs(r.top - rowTop) < 1)
        .sort(
          (a, b) =>
            Math.abs(a.r.left + a.r.width / 2 - centre) -
            Math.abs(b.r.left + b.r.width / 2 - centre),
        )[0]?.el;
      break;
    }
    default:
      return;
  }
  event.preventDefault();
  next?.focus();
}
