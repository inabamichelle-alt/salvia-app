/** Case- and accent-insensitive form of a string ("Léa" → "lea"). */
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** True when every word of the query appears somewhere in the haystack (accent-insensitive). */
export function matchesAllWords(query: string, haystack: string): boolean {
  const hay = normalize(haystack);
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}
