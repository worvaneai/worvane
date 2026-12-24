import { randomInt } from 'node:crypto';
import { APPS, appList } from '@/lib/channels/apps';
import { mustUser, user } from '@/lib/accounts/auth';
import { q } from '@/lib/core/db';
import { Say, body, limit, newId, route, str } from '@/lib/core/http';
import { discordApp } from '@/lib/channels/discord';
import { telegramApp } from '@/lib/channels/notify';

export const GET = route(async () => {
  const id = (await user())?.id ?? '';
  const chats = await q('select kind, reach from chats where user_id = $1', [id]);
  const of = (kind: string) => chats.filter((c) => c.kind === kind);
  return { apps: await appList(id), telegram: { ready: !!(await telegramApp()), linked: !!of('telegram').length }, discord: { ready: !!(await discordApp())?.done, linked: !!of('discord').length, reach: of('discord').some((c) => c.reach), server: process.env.DISCORD_SERVER || null } };
});
/** Switches an app on or off. */
export const PATCH = route(async (req) => {
  const u = await mustUser();
  const b = await body(req);
  await q('update apps set is_on = $3 where user_id = $1 and app = $2', [u.id, str(b.app, 20), b.on === true]);
  return { ok: true };
});
/** Easy to read out and type: no letters that look like numbers. */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** { telegram: true } gives the link that ties a Telegram chat to this account, { discord: true } the code for Discord. */
export const POST = route(async (req) => {
  const u = await mustUser();
  const b = await body(req);
  if (b.discord) {
    const app = await discordApp();
    if (!app?.done) throw new Say('Discord is not open yet.', 503);
    await limit(`dc:${u.id}`, 10, 600);
    const code = Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
    await q(`delete from proofs where kind = 'discord' and value = $1`, [u.id]);
    await q(`insert into proofs (id, kind, value, secret, expires_at) values ($1, 'discord', $2, '', now() + interval '15 minutes')`, ['dc:' + code, u.id]);
    return { code, url: `https://discord.com/oauth2/authorize?client_id=${app.id}&integration_type=1&scope=applications.commands` };
  }
  if (!b.telegram) throw new Say('Choose an app.');
  const tg = await telegramApp();
  if (!tg) throw new Say('Telegram is not open yet.', 503);
  await limit(`tg:${u.id}`, 10, 600);
  const code = newId(18);
  await q(`insert into proofs (id, kind, value, secret, expires_at) values ($1, 'telegram', $2, '', now() + interval '15 minutes')`, ['tg:' + code, u.id]);
  return { url: `https://t.me/${tg.name}?start=${code}` };
});
/** Forgets an app and its access. */
export const DELETE = route(async (req) => {
  const u = await mustUser();
  const app = str((await body(req)).app, 20);
  if (app === 'telegram' || app === 'discord') await q('delete from chats where kind = $2 and user_id = $1', [u.id, app]);
  else if (Object.hasOwn(APPS, app)) await q('delete from apps where user_id = $1 and app = $2', [u.id, app]);
  return { ok: true };
});
