import { mustUser } from '@/lib/accounts/auth';
import { body, limit, route, str } from '@/lib/core/http';
import { orderState, sentOrder, solPayment } from '@/lib/money/pay';

type P = { params: Promise<{ id: string }> };
export const GET = route(async (_req, { params }: P) => orderState((await mustUser()).id, (await params).id));
/** { tx } says what was sent. { from } asks for the unsigned Solana payment. */
export const POST = route(async (req, { params }: P) => {
  const u = await mustUser();
  await limit(`paid:${u.id}`, 60, 3600);
  const b = await body(req);
  return b.from ? solPayment(u.id, (await params).id, str(b.from, 60)) : sentOrder(u.id, (await params).id, str(b.tx, 200));
});
