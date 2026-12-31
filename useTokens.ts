import { useMemo } from 'react';
import { readToken } from '@/shared/lib/a11y';

/** Read CSS custom properties from :root (tokens.css is loaded before the app renders). */
export function useTokens(names: readonly string[]): Record<string, string> {
  const key = names.join('|');
  return useMemo(() => {
    const values: Record<string, string> = {};
    for (const n of key.split('|')) values[n] = readToken(n);
    return values;
  }, [key]);
}

/** "1.75rem" → "28px" using the root font size. */
export function remToPx(value: string): string {
  const m = value.match(/^([\d.]+)rem$/);
  if (!m?.[1]) return value;
  const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return `${Math.round(Number.parseFloat(m[1]) * root * 100) / 100}px`;
}
