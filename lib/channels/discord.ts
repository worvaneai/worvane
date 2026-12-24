import { createHash, createPublicKey, verify } from 'node:crypto';
import { q } from '../core/db';
import { WORKERS } from '../agents/workers';

const API = 'https://discord.com/api/v10';
export class DiscordError extends Error {
  constructor(message: string, readonly status: number, readonly code: number) {
    super(message);
  }
}
/** One call to Discord. Answers to a command carry their own key in the path, everything else uses the bot's. */
async function call(method: string, path: string, data?: object, again = true): Promise<any> {
  const own = path.startsWith('/webhooks/');
  const r = await fetch(API + path, { method, headers: { ...(data && { 'content-type': 'application/json' }), ...(!own && { authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` }) }, body: data && JSON.stringify(data), signal: AbortSignal.timeout(10_000) });
  const b: any = await r.json().catch(() => ({}));
  if (r.status === 429 && again) {
    await new Promise((ok) => setTimeout(ok, Math.min(5, Number(b.retry_after) || 1) * 1000));
    return call(method, path, data, false);
  }
  // The path of an answer holds its key, so it stays out of the message.
  if (!r.ok) throw new DiscordError(`Discord ${method} ${own ? '/webhooks' : path} ${r.status} ${b.message ?? ''}`, r.status, Number(b.code) || 0);
  return b;
}

/** Works in servers, in the chat with the bot and in other chats, for people who added Worvane to their account or server. */
const where = { type: 1, integration_types: [0, 1], contexts: [0, 1, 2] };
export const COMMANDS = [
  { ...where, name: 'ask', description: 'Give a worker a task', options: [
    { type: 3, name: 'task', description: 'What do you need?', required: true, max_length: 1500 },
    { type: 3, name: 'worker', description: 'Leave it empty and we pick the one that fits', choices: Object.entries(WORKERS).map(([value, w]) => ({ name: w.name, value })) },
    { type: 11, name: 'file', description: 'A sheet, a document, a PDF or a text file, up to 4 MB' },
  ] },
  { ...where, name: 'waiting', description: 'What needs your approval' },
  { ...where, name: 'balance', description: 'How much is on your balance' },
  { ...where, name: 'connect', description: 'Connect this Discord account to Worvane', options: [{ type: 3, name: 'code', description: 'The code from the Apps page', required: true, min_length: 8, max_length: 12 }] },
  { ...where, name: 'disconnect', description: 'Disconnect this Discord account' },
];

interface App { id: string; key: string; done: string }
let known: { app: App; at: number } | undefined;
/** Our app at Discord. It is known once the bot has been set up. */
export async function discordApp(fresh = false): Promise<App | undefined> {
  if (!process.env.DISCORD_BOT_TOKEN) return;
  if (!fresh && known?.app.done && Date.now() - known.at < 60_000) return known.app;
  const [r] = await q(`select value from settings where key = 'discord'`);
  known = r && { app: JSON.parse(r.value), at: Date.now() };
  return known?.app;
}
const save = async (app: App) => {
  await q(`insert into settings (key, value) values ('discord', $1) on conflict (key) do update set value = excluded.value`, [JSON.stringify(app)]);
  known = { app, at: Date.now() };
};

/** Sets the bot up at Discord by itself: its address, who may add it, and its commands. Again when one of them changes. */
export async function tendDiscord() {
  const token = process.env.DISCORD_BOT_TOKEN;
  const site = process.env.SITE_URL?.replace(/\/+$/, '');
  if (!token || !site?.startsWith('https://')) return;
  const want = createHash('sha256').update(JSON.stringify([token, site, COMMANDS])).digest('hex');
  if ((await discordApp(true))?.done === want) return;
  const [mine] = await q(`insert into settings (key, value) values ('discord-setup', now()::text) on conflict (key) do update set value = excluded.value where settings.value::timestamptz < now() - interval '5 minutes' returning key`);
  if (!mine) return;
  const me = await call('GET', '/applications/@me');
  // Discord tries the address while we give it, so its key has to be known before.
  await save({ id: me.id, key: me.verify_key, done: '' });
  await call('PATCH', '/applications/@me', {
    interactions_endpoint_url: `${site}/api/discord`,
    integration_types_config: { 0: { oauth2_install_params: { scopes: ['applications.commands', 'bot'], permissions: '0' } }, 1: { oauth2_install_params: { scopes: ['applications.commands'], permissions: '0' } } },
  });
  await call('PUT', `/applications/${me.id}/commands`, COMMANDS);
  await save({ id: me.id, key: me.verify_key, done: want });
}

/** Whether Discord signed this. Old messages do not count, so that a copy is of no use later. */
export async function fromDiscord(sign: string, at: string, body: string): Promise<App | undefined> {
  if (!/^[0-9a-f]{128}$/i.test(sign) || !/^\d{1,12}$/.test(at) || Math.abs(Date.now() / 1000 - Number(at)) > 300) return;
  const app = await discordApp();
  if (!app || !/^[0-9a-f]{64}$/i.test(app.key)) return;
  const key = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: Buffer.from(app.key, 'hex').toString('base64url') }, format: 'jwk' });
  return verify(null, Buffer.from(at + body), key, Buffer.from(sign, 'hex')) ? app : undefined;
}

type Button = { label: string; url: string } | { label: string; id: string; no?: boolean };
/** A message of ours. Nothing in it can call out to other people. */
export const card = (text: string, buttons: Button[] = []) => ({
  embeds: [{ description: text || ' ', color: 0xf0b48c }],
  components: buttons.length ? [{ type: 1, components: buttons.map((b) => ('url' in b ? { type: 2, style: 5, label: b.label, url: b.url } : { type: 2, style: b.no ? 2 : 3, label: b.label, custom_id: b.id })) }] : [],
  allowed_mentions: { parse: [] },
});
export type Card = ReturnType<typeof card>;
/** Words exactly as they are, with nothing hidden behind a link or a style. */
export const plain = (s: string) => s.replace(/([\\*_~`|[\]()<>#:-])/g, '\\$1');

/** Changes the answer to a command, or adds one. Works for 15 minutes after the command. */
export const answer = (app: string, token: string, c: object) => call('PATCH', `/webhooks/${app}/${token}/messages/@original`, c);
export const addAnswer = (app: string, token: string, c: object, hidden: boolean) => call('POST', `/webhooks/${app}/${token}`, { ...c, ...(hidden && { flags: 64 }) });

/** Writes to someone first. Discord allows it only when they share a server with the bot, or had a chat with it, and accept messages. */
export async function direct(chat: string, c: object): Promise<boolean> {
  let ok = true;
  try {
    const to = await call('POST', '/users/@me/channels', { recipient_id: chat });
    await call('POST', `/channels/${to.id}/messages`, c);
  } catch (e) {
    ok = false;
    if (!(e instanceof DiscordError && e.status === 403)) {
      console.error('DISCORD', String(e).slice(0, 200));
      return false;
    }
  }
  await q(`update chats set reach = $2 where kind = 'discord' and chat = $1 and reach <> $2`, [chat, ok]);
  return ok;
}
