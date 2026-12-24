import { mustUser } from '@/lib/accounts/auth';
import { body, limit, route, str } from '@/lib/core/http';
import { sentTokens, takeTokens, tokenPage } from '@/lib/money/token';

export const maxDuration = 60;
/** The tokens somebody has with us, and where to send more. */
export const GET = route(async () => tokenPage((await mustUser()).id));
/** { tx } says that some were sent. { back: true } sends the unused ones back. */
export const POST = route(async (req) => {
  const u = await mustUser(), b = await body(req);
  if (b.back === true) {
    await limit(`tokenback:${u.id}`, 4, 86_400);
    await takeTokens(u.id);
    return { ok: true };
  }
  await limit(`token:${u.id}`, 120, 3600);
  return { state: await sentTokens(u.id, str(b.tx, 200)) };
});
