import { useEffect, useRef, type RefObject } from 'react';
import { getFocusable } from '@/shared/lib/a11y';

interface Options {
  /** Element to focus first; defaults to the first tabbable element, then the container. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Called on Escape. */
  onEscape?: () => void;
}

/**
 * Focus management for Modal, BottomSheet and Drawer (SDD §5.4):
 * - moves focus inside when activated,
 * - traps Tab / Shift+Tab inside the container,
 * - pulls focus back if it escapes (e.g. a click outside),
 * - Escape calls onEscape,
 * - returns focus to the element that opened it when deactivated.
 */
export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
  { initialFocus, onEscape }: Options = {},
) {
  const onEscapeRef = useRef(onEscape);
  useEffect(() => {
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    const returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusFirst = () => {
      // Content may already have placed focus (e.g. the drawer's "Share a document" title).
      // Frames can be throttled in background tabs, so don't take it back.
      if (container.contains(document.activeElement)) return;
      const target = initialFocus?.current ?? getFocusable(container)[0] ?? container;
      target.focus({ preventScroll: true });
    };
    // Wait a frame so the content is laid out (getClientRects needs it).
    const raf = requestAnimationFrame(focusFirst);

    // Esc is handled on document (bubble), after React's handlers, which run on the
    // portal container (<body>): an open combobox or tooltip closes first and marks the
    // event handled. Only the overlay holding focus reacts (its panel or its floating layers).
    const layer = container.closest<HTMLElement>('[data-overlay]') ?? container;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (!layer.contains(event.target as Node)) return;
      event.stopPropagation();
      onEscapeRef.current?.();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = getFocusable(container);
      if (items.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const current = document.activeElement;
      if (event.shiftKey && (current === first || current === container)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (target && !container.contains(target)) {
        // Ignore focus moving into a newer overlay stacked above this one.
        if ((target as HTMLElement).closest?.('[data-overlay]')) return;
        focusFirst();
      }
    };

    container.addEventListener('keydown', onKeyDown);
    document.addEventListener('keydown', onEscape);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      cancelAnimationFrame(raf);
      container.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keydown', onEscape);
      document.removeEventListener('focusin', onFocusIn);
      if (returnTo && document.contains(returnTo)) {
        returnTo.focus({ preventScroll: true });
      }
    };
    // initialFocus is a ref; reading .current inside is intentional.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, containerRef]);
}
