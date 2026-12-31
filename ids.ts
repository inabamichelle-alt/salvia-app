let counter = 0;
/** Short unique id for client-side records. The random part keeps two tabs from colliding. */
export function uid(prefix = 'id'): string {
  counter += 1;
  const rand = Math.floor(Math.random() * 36 ** 3)
    .toString(36)
    .padStart(3, '0');
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${rand}`;
}
