import { alarm } from '@/lib/core/alarm';
import { body, ip, limit, route, str } from '@/lib/core/http';

const PAGES = ['/', '/help', '/terms', '/privacy', '/sign-in', '/app', ...['schedule', 'workers', 'computer', 'files', 'apps', 'memory', 'balance', 'account', 'owner'].map((p) => '/app/' + p)];
/** A page stopped working in someone's browser. Anyone can call this, so their words go to the log only, never to the owner. */
export const POST = route(async (req) => {
  await limit(`broke:${ip(req.headers)}`, 5, 3600);
  await limit('broke:all', 60, 3600);
  const b = await body(req);
  const page = str(b.page, 60);
  console.error('PAGE', JSON.stringify(str(b.text, 300)));
  alarm('PAGE', `A page stopped working in the browser: ${PAGES.includes(page) ? page : 'another page'}`);
  return { ok: true };
});
