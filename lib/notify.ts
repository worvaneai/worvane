import { q } from './db';

/** Messages to the user's own chat app. Without one, the dashboard is where things show. */
export const telegramReady = () => !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_NAME && process.env.TELEGRAM_SECRET);
export async function telegram(method: string, data: object) {
  const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`Telegram ${method} ${r.status}`);
}
/** Plain text, because the words come from a model. Long answers are cut and stay whole in the dashboard. */
const tidy = (s: string) => {
  const t = s.replace(/^\s*\|[\s|:-]+\|\s*$\n?/gm, '').replace(/^\s*\|(.+)\|\s*$/gm, (_, r) => r.split('|').map((c: string) => c.trim()).join(' · ')).replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#{1,6}\s+/gm, '').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '$1 ($2)');
  return t.length > 3600 ? t.slice(0, 3600).replace(/\s\S*$/, '') + ' ...' : t;
};
export async function notify(userId: string, text: string, o: { task?: string; approve?: string } = {}) {
  if (!telegramReady()) return;
  const site = process.env.SITE_URL;
  const keys = o.approve ? [[{ text: 'Approve', callback_data: 'y:' + o.approve }, { text: 'Reject', callback_data: 'n:' + o.approve }]] : o.task && site ? [[{ text: 'Open in Worvane', url: `${site}/app/t/${o.task}` }]] : undefined;
  for (const c of await q(`select chat from chats where kind = 'telegram' and user_id = $1`, [userId])) {
    await telegram('sendMessage', { chat_id: c.chat, text: tidy(text), link_preview_options: { is_disabled: true }, ...(keys && { reply_markup: { inline_keyboard: keys } }) }).catch((e) => console.error('TELEGRAM', String(e).slice(0, 200)));
  }
}
