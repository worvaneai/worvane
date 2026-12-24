import { dropWay, emailReady, googleReady, mustUser, waysOf } from '@/lib/accounts/auth';
import { body, limit, route, str } from '@/lib/core/http';

/** How this account signs in, and what could be added. */
export const GET = route(async () => ({ ways: await waysOf((await mustUser()).id), email: emailReady(), google: googleReady() }));
/** Removes one way to sign in. */
export const DELETE = route(async (req) => {
  const u = await mustUser();
  await limit(`way:${u.id}`, 20, 3600);
  const b = await body(req);
  await dropWay(u.id, str(b.kind, 10), str(b.value, 200));
  return { ok: true };
});
