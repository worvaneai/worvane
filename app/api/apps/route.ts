import { APPS, appList } from '@/lib/apps';
import { mustUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { Say, body, limit, newId, route, str } from '@/lib/http';
import { telegramReady } from '@/lib/notify';

export const GET = route(async () => {
  const u = await mustUser();
  const [t] = await q(`select 1 from chats where kind = 'telegram' and user_id = $1`, [u.id]);
  return { apps: await appList(u.id), telegram: { ready: telegramReady(), linked: !!t } };
});
/** Switches an app on or off. */
export const PATCH = route(async (req) => {
  const u = await mustUser();
  const b = await body(req);
  await q('update apps set is_on = $3 where user_id = $1 and app = $2', [u.id, str(b.app, 20), b.on === true]);
  return { ok: true };
});
/** { telegram: true } gives the link that ties a Telegram chat to this account. */
export const POST = route(async (req) => {
  const u = await mustUser();
  if (!(await body(req)).telegram) throw new Say('Choose an app.');
  if (!telegramReady()) throw new Say('Telegram is not open yet.', 503);
  await limit(`tg:${u.id}`, 10, 600);
  const code = newId(18);
  await q(`insert into proofs (id, kind, value, secret, expires_at) values ($1, 'telegram', $2, '', now() + interval '15 minutes')`, ['tg:' + code, u.id]);
  return { url: `https://t.me/${process.env.TELEGRAM_BOT_NAME}?start=${code}` };
});
/** Forgets an app and its access. */
export const DELETE = route(async (req) => {
  const u = await mustUser();
  const app = str((await body(req)).app, 20);
  if (app === 'telegram') await q(`delete from chats where kind = 'telegram' and user_id = $1`, [u.id]);
  else if (Object.hasOwn(APPS, app)) await q('delete from apps where user_id = $1 and app = $2', [u.id, app]);
  return { ok: true };
});
