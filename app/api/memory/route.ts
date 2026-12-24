import { mustUser } from '@/lib/accounts/auth';
import { q } from '@/lib/core/db';
import { Say, body, newId, route, str } from '@/lib/core/http';

export const POST = route(async (req) => {
  const u = await mustUser();
  const line = str((await body(req)).line, 200);
  if (!line) throw new Say('Write something first.');
  const [c] = await q('select count(*)::int as n from memory where user_id = $1', [u.id]);
  if (c.n >= 30) throw new Say('Thirty lines is the most for now. Remove one first.');
  const id = newId();
  await q('insert into memory (id, user_id, line) values ($1, $2, $3)', [id, u.id, line]);
  return { id };
});
export const PATCH = route(async (req) => {
  const u = await mustUser();
  const b = await body(req);
  const line = str(b.line, 200);
  if (!line) throw new Say('A line cannot be empty. Remove it instead.');
  await q('update memory set line = $3 where id = $1 and user_id = $2', [str(b.id, 40), u.id, line]);
  return { ok: true };
});
export const DELETE = route(async (req) => {
  const u = await mustUser();
  await q('delete from memory where id = $1 and user_id = $2', [str((await body(req)).id, 40), u.id]);
  return { ok: true };
});
