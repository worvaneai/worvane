import { isOwner, mustUser } from '@/lib/auth';
import type { ChainId, Coin } from '@/lib/coins';
import { Say, body, limit, route, str } from '@/lib/http';
import { openChains, order } from '@/lib/pay';
import { payClosed } from '@/lib/where';

/** Whether money can be added from here. The owner has to be able to try it from anywhere. */
const shut = async (req: Request, id: string) => payClosed(req.headers) && !(await isOwner(id));
export const GET = route(async (req) => {
  const u = await mustUser();
  const closed = await shut(req, u.id);
  return { chains: closed ? [] : openChains(), closed };
});
export const POST = route(async (req) => {
  const u = await mustUser();
  if (await shut(req, u.id)) throw new Say('Adding money with crypto is not open in your country.', 451);
  await limit(`pay:${u.id}`, 20, 3600);
  const b = await body(req);
  return order(u.id, Number(b.usd), str(b.coin, 8) as Coin, str(b.chain, 12) as ChainId);
});
