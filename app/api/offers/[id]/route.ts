import { mustUser } from '@/lib/accounts/auth';
import { body, limit, route, str } from '@/lib/core/http';
import { settleOffer, switchOffer } from '@/lib/agents/offers';

type P = { params: Promise<{ id: string }> };
export const maxDuration = 60;
/** { tx } says what was burned. Without it we look for the burn ourselves. */
export const POST = route(async (req, { params }: P) => {
  const u = await mustUser();
  await limit(`burn:${u.id}`, 120, 3600);
  return { state: await settleOffer(u.id, (await params).id, str((await body(req)).tx, 200) || undefined) };
});
export const PATCH = route(async (req, { params }: P) => {
  const u = await mustUser();
  await switchOffer(u.id, (await params).id, (await body(req)).on === true);
  return { ok: true };
});
