/** Addresses that hold a key, or belong to one person. Only the part before it is counted. */
const PRIVATE = /^\/(answer|r|app)(\/.*)?$/, KEEP = /^utm_(source|medium|campaign)$/;
/** An address as it may be counted: without what is private, and without anything after it except where a visit came from. */
export function countable(url: string): string {
  const u = new URL(url), hit = u.pathname.match(PRIVATE);
  if (hit) u.pathname = '/' + hit[1];
  for (const k of [...u.searchParams.keys()]) if (!KEEP.test(k)) u.searchParams.delete(k);
  u.hash = '';
  return u.toString();
}
