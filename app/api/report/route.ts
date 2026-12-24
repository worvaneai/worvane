import { waitUntil } from '@vercel/functions';
import { body, ip, limit, route, str } from '@/lib/core/http';
import { report } from '@/lib/publish/reports';

export const maxDuration = 60;
export const POST = route(async (req) => {
  await limit(`report:${ip(req.headers)}`, 6, 3600);
  await limit('report:all', 200, 3600);
  const b = await body(req);
  const r = await report(str(b.site, 60), { reason: str(b.reason, 20), text: str(b.text, 2000) }, b.request === true ? 'request' : b.worker === true ? 'worker' : b.page === true ? 'page' : 'site');
  waitUntil(r.later());
  return { key: r.key };
});
