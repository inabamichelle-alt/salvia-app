import { useCallback } from 'react';

type Politeness = 'polite' | 'assertive';

const regions: Partial<Record<Politeness, HTMLElement>> = {};

function getRegion(politeness: Politeness): HTMLElement {
  const existing = regions[politeness];
  if (existing && document.body.contains(existing)) return existing;
  const el = document.createElement('div');
  el.setAttribute('aria-live', politeness);
  el.setAttribute('aria-atomic', 'true');
  el.setAttribute('role', politeness === 'assertive' ? 'alert' : 'status');
  el.className = 'sr-only';
  el.dataset.liveRegion = politeness;
  document.body.appendChild(el);
  regions[politeness] = el;
  return el;
}

/**
 * Announce a message to screen readers (SDD §5.8).
 * The regions are created once on <body> and reused, so announcements work
 * from anywhere without a provider.
 */
export function announce(message: string, politeness: Politeness = 'polite') {
  const region = getRegion(politeness);
  // Clear first so repeating the same message is still announced.
  region.textContent = '';
  window.setTimeout(() => {
    region.textContent = message;
  }, 50);
}

export function useLiveRegion() {
  return useCallback((message: string, politeness: Politeness = 'polite') => {
    announce(message, politeness);
  }, []);
}
