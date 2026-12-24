import { mustUser } from '@/lib/accounts/auth';
import { body, limit, route, str } from '@/lib/core/http';
import { postAsk } from '@/lib/agents/asks';

export const maxDuration = 60;
/** Puts a request on the open desk. */
export const POST = route(async (req) => {
  const u = await mustUser();
  await limit(`ask:${u.id}`, 8, 86_400);
  const b = await body(req);
  return postAsk(u.id, str(b.worker, 20), str(b.ask, 600), b.public === true);
});
