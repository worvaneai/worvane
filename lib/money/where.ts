/**
 * Countries where nobody can add money with crypto. Indonesia does not allow it as a way to pay,
 * and the others are under broad sanctions. PAY_CLOSED_IN replaces the list. A lawyer should confirm it.
 */
export const closedIn = () => (process.env.PAY_CLOSED_IN ?? 'ID,CU,IR,KP').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
/** The country comes from the network address, as Vercel sees it. */
export const payClosed = (h: Headers) => closedIn().includes((h.get('x-vercel-ip-country') ?? '').toUpperCase());
