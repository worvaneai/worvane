import { createHash } from 'node:crypto';
import { q, type Row } from '../core/db';
import { card, direct, plain } from './discord';

/** Messages to the user's own chat app. Without one, the dashboard is where things show. */
interface Bot { name: string; done: string }
let bot: { app: Bot; at: number } | undefined;
/** Our Telegram bot. It is known once it has been set up. */
export async function telegramApp(fresh = false): Promise<Bot | undefined> {
  if (!process.env.TELEGRAM_BOT_TOKEN) return;
  if (!fresh && bot && Date.now() - bot.at < 60_000) return bot.app;
  const [r] = await q(`select value from settings where key = 'telegram'`);
  bot = r && { app: JSON.parse(r.value), at: Date.now() };
  return bot?.app;
}
/** Telegram sends this back with every message, so we know who is calling. Only the token can make it. */
export const telegramSecret = () => createHash('sha256').update('worvane telegram ' + process.env.TELEGRAM_BOT_TOKEN).digest('hex');
const ABOUT = 'Give an AI worker a task in your own words. The answer comes back here, and so do alerts and questions that need your yes.\n\nPress Start, and connect your Worvane account. Your first three tasks are free.', SHORT = 'AI workers, hired by the task. worvane.xyz';
/** What stands in the menu beside the text field. */
export const MENU = [['examples', 'Start one of four tasks'], ['latest', 'Your last five tasks'], ['waiting', 'What needs your yes'], ['balance', 'How much is on your balance'], ['help', 'How it works'], ['disconnect', 'Take this chat off your account']].map(([command, description]) => ({ command, description }));
/** Tells Telegram where to send messages. Again when the token, the address or the description changes. */
export async function tendTelegram() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const site = process.env.SITE_URL?.replace(/\/+$/, '');
  if (!token || !site?.startsWith('https://')) return;
  const want = createHash('sha256').update(JSON.stringify([token, site, ABOUT, SHORT, MENU])).digest('hex');
  if ((await telegramApp(true))?.done === want) return;
  const [mine] = await q(`insert into settings (key, value) values ('telegram-setup', now()::text) on conflict (key) do update set value = excluded.value where settings.value::timestamptz < now() - interval '5 minutes' returning key`);
  if (!mine) return;
  const me = await telegram('getMe', {});
  await telegram('setWebhook', { url: `${site}/api/telegram`, secret_token: telegramSecret(), allowed_updates: ['message', 'callback_query'], drop_pending_updates: true });
  await telegram('setMyDescription', { description: ABOUT });
  await telegram('setMyShortDescription', { short_description: SHORT });
  await telegram('setMyCommands', { commands: MENU, scope: { type: 'all_private_chats' } });
  const app = { name: String(me.result.username), done: want };
  await q(`insert into settings (key, value) values ('telegram', $1) on conflict (key) do update set value = excluded.value`, [JSON.stringify(app)]);
  bot = { app, at: Date.now() };
}
export async function telegram(method: string, data: object) {
  const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`Telegram ${method} ${r.status}`);
  return r.json() as any;
}
/** Plain text, because the words come from a model. Long answers are cut and stay whole in the dashboard. */
export const tidy = (s: string) => {
  const t = s.replace(/^[ \t]*\|[ \t|:-]+\|[ \t]*$\n?/gm, '').replace(/^[ \t]*\|(.+)\|[ \t]*$/gm, (_, r) => r.split('|').map((c: string) => c.trim()).join(' · ')).replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#{1,6}\s+/gm, '').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '$1 ($2)');
  return t.length > 3600 ? t.slice(0, 3600).replace(/\s\S*$/, '') + ' ...' : t;
};
type Kind = 'telegram' | 'discord';
const page = (path: string) => (process.env.SITE_URL ? process.env.SITE_URL.replace(/\/+$/, '') + path : undefined);
/** Links to our own pages, as buttons. */
export const links = (...l: [string, string][]) => l.flatMap(([label, path]) => (page(path) ? [{ label, url: page(path)! }] : []));

/** What the user reads before a yes: everything that will be sent or changed. */
export function approvalText(a: Row) {
  const x = a.args;
  const time = (s: string) => s.replace('T', ' ').slice(0, 16);
  const facts = [x.subject && `Subject: ${x.subject}`, x.from && `From: ${time(x.from)}`, x.from && x.to && `Until: ${time(x.to)}`, x.guests?.length && `Guests: ${x.guests.join(', ')}`, x.place && `Place: ${x.place}`, x.link && `Sheet: ${x.link}`, x.range && `Range: ${x.range}`];
  return [a.summary, facts.filter(Boolean).join('\n'), x.text, x.rows?.map((r: unknown[]) => r.join(' | ')).join('\n'), ...(x.files ?? []).map((f: any) => `${f.path}\n${f.content}`)].filter(Boolean).join('\n\n');
}
/** A long one is decided in the dashboard, so that nobody approves words they did not see. */
const TOO_LONG = 'This one is long. Read all of it in Worvane before you decide.';
const start = (text: string) => text.slice(0, 600).replace(/\s\S*$/, '') + ' ...';
export function approvalCard(a: Row) {
  const text = approvalText(a);
  const safe = plain(text);
  return safe.length <= 3800 ? card(safe, [{ label: 'Approve', id: 'y:' + a.id }, { label: 'Reject', id: 'n:' + a.id, no: true }]) : card(`${plain(start(text))}\n\n${TOO_LONG}`, links(['Open in Worvane', '/app/t/' + a.task_id]));
}

/** The same question for Telegram. */
export function approvalMessage(a: Row) {
  const full = approvalText(a), open = page('/app/t/' + a.task_id);
  return full.length <= 3800 ? { text: full, keys: [[{ text: 'Approve', callback_data: 'y:' + a.id }, { text: 'Reject', callback_data: 'n:' + a.id }]] } : { text: `${start(full)}\n\n${TOO_LONG}`, keys: open ? [[{ text: 'Open in Worvane', url: open }]] : undefined };
}

/** Writes to every chat app of the user, or only to one, or to all but one. */
export async function notify(userId: string, text: string, o: { task?: string; approval?: Row; only?: Kind; skip?: Kind } = {}) {
  const a = o.approval;
  const open = o.task ? page(`/app/t/${o.task}`) : undefined;
  for (const c of await q('select kind, chat from chats where user_id = $1', [userId])) {
    if (c.kind === o.skip || (o.only && c.kind !== o.only)) continue;
    if (c.kind === 'discord' && process.env.DISCORD_BOT_TOKEN) await direct(c.chat, a ? approvalCard(a) : card(tidy(text), open ? [{ label: 'Open in Worvane', url: open }] : []));
    else if (c.kind === 'telegram' && process.env.TELEGRAM_BOT_TOKEN) {
      const { text: words, keys } = a ? approvalMessage(a) : { text: tidy(text), keys: open ? [[{ text: 'Open in Worvane', url: open }]] : undefined };
      await telegram('sendMessage', { chat_id: c.chat, text: words, link_preview_options: { is_disabled: true }, ...(keys && { reply_markup: { inline_keyboard: keys } }) }).catch((e) => console.error('TELEGRAM', String(e).slice(0, 200)));
    }
  }
}
