import { mustUser } from '@/lib/accounts/auth';
import { body, limit, route, str } from '@/lib/core/http';
import { askPayout, canTake, leastOut, myPayouts, returnPayout } from '@/lib/money/payout';

export const GET = route(async () => {
  const u = await mustUser();
  const most = await canTake(u.id);
  return { most, ...(await leastOut(u.id, most)), list: await myPayouts(u.id) };
});
export const POST = route(async (req) => {
  const u = await mustUser();
  await limit(`out:${u.id}`, 5, 86_400);
  const b = await body(req);
  return askPayout(u.id, Number(b.usd), str(b.chain, 10), str(b.address, 60));
});
/** Cancels one that has not been sent. */
export const DELETE = route(async (req) => {
  const u = await mustUser();
  await returnPayout(str((await body(req)).id, 40), u.id, 'Cancelled by you.');
  return { ok: true };
});
