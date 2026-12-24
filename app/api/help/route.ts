import { tellOwner } from '@/lib/core/alarm';
import { mustUser, user } from '@/lib/accounts/auth';
import { q } from '@/lib/core/db';
import { Say, body, ip, limit, newId, route, str } from '@/lib/core/http';
import { waitUntil } from '@vercel/functions';

/** The user's own questions with their answers. */
export const GET = route(async () => ({ letters: await q('select id, text, answer, at, done_at from letters where user_id = $1 order by at desc limit 20', [(await mustUser()).id]) }));
/** A question. Without an account it needs a way to answer. */
export const POST = route(async (req) => {
  const u = await user();
  await limit(`help:${u?.id ?? ip(req.headers)}`, 5, 3600);
  if (!u) await limit('help:all', 60, 3600);
  const b = await body(req);
  const text = str(b.text, 3000);
  const contact = str(b.contact, 120);
  if (text.length < 5) throw new Say('Write what you need help with.');
  if (!u && !/^\S+@\S+\.\S+$/.test(contact)) throw new Say('Add your email, so we can answer.');
  await q('insert into letters (id, user_id, contact, text) values ($1, $2, $3, $4)', [newId(), u?.id ?? null, contact, text]);
  waitUntil(tellOwner(`New question from ${u?.name || contact}\n\n${text.slice(0, 1200)}`).catch((e) => console.error('HELP', String(e).slice(0, 200))));
  return { ok: true };
});
