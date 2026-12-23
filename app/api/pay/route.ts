import { mustUser } from '@/lib/auth';
import type { ChainId, Coin } from '@/lib/coins';
import { body, limit, route, str } from '@/lib/http';
import { openChains, order } from '@/lib/pay';

export const GET = route(async () => (await mustUser(), { chains: openChains() }));
export const POST = route(async (req) => {
  const u = await mustUser();
  await limit(`pay:${u.id}`, 20, 3600);
  const b = await body(req);
  return order(u.id, Number(b.usd), str(b.coin, 8) as Coin, str(b.chain, 12) as ChainId);
});
