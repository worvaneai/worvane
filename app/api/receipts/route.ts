import { ip, limit, route } from '@/lib/core/http';
import { sealed } from '@/lib/onchain/receipts';

/** The receipts that are on Robinhood Chain, oldest first, a thousand at a time. For the open data and for anyone who wants all of them. */
export const GET = route(async (req) => {
  await limit(`receipts:${ip(req.headers)}`, 60, 60);
  const after = Number(new URL(req.url).searchParams.get('after') ?? 0);
  return Response.json(await sealed(Number.isSafeInteger(after) && after > 0 ? after : 0), { headers: { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=60, s-maxage=300' } });
});
