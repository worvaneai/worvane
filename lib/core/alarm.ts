import { createHash } from 'node:crypto';
import { waitUntil } from '@vercel/functions';
import { q } from './db';
import { emailReady, sendMail } from '../channels/mail';
import { notify } from '../channels/notify';

/** The wallets or emails in OWNER, separated by commas. */
export const ownerNames = () => (process.env.OWNER ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

export async function ownsWorvane(userId: string) {
  const mine = ownerNames();
  return !!mine.length && (await q('select value from identities where user_id = $1', [userId])).some((r) => mine.includes(r.value.toLowerCase()));
}
/** Writes to the owner's chat apps, or by email when none is connected. */
export async function tellOwner(text: string) {
  const mine = ownerNames();
  if (!mine.length) return;
  const ids = await q('select distinct user_id from identities where lower(value) = any($1::text[])', [mine]);
  const [chat] = await q('select 1 from chats where user_id = any($1::text[]) and reach limit 1', [ids.map((r) => r.user_id)]);
  for (const r of chat ? ids : []) await notify(r.user_id, text);
  if (!chat && emailReady()) for (const to of mine.filter((m) => m.includes('@'))) await sendMail(to, 'Worvane: ' + text.split('\n')[0].slice(0, 80), text);
}

/** What went wrong, without keys, addresses or anything else that is long and secret. */
const clean = (e: unknown) => String((e as Error)?.message ?? e).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '(email)').replace(/[A-Za-z0-9_-]{24,}/g, '(...)').replace(/\s+/g, ' ').slice(0, 300);

/**
 * Something broke that the owner should know about. It goes to the log and to the owner's page.
 * The owner hears of the same thing at most every six hours, and of ten things a day.
 */
export function alarm(tag: string, ...rest: unknown[]) {
  console.error(tag, ...rest);
  const work = (async () => {
    const text = clean(rest.at(-1));
    const id = createHash('sha256').update(tag + text.replace(/\d+/g, '#')).digest('hex').slice(0, 24);
    await q('insert into faults (id, tag, text) values ($1, $2, $3) on conflict (id) do update set n = faults.n + 1, text = excluded.text, last_at = now()', [id, tag, text]);
    const [tell] = await q(`update faults set told_at = now() where id = $1 and (told_at is null or told_at < now() - interval '6 hours') and (select count(*) from faults where told_at > now() - interval '1 day') < 10 returning n`, [id]);
    if (tell) await tellOwner(`Something broke in Worvane: ${tag}\n\n${text}\n\nSeen ${tell.n === 1 ? 'once' : tell.n + ' times'}. All of it is on your owner page.`);
  })().catch((e) => console.error('ALARM', String(e).slice(0, 200)));
  waitUntil(work);
  return work;
}
