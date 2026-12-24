import { APPS } from '@/lib/channels/apps';
import { mustUser } from '@/lib/accounts/auth';
import { q } from '@/lib/core/db';
import { Say, body, newId, route, str } from '@/lib/core/http';

/** Makes a worker, or changes one when an id is given. */
export const POST = route(async (req) => {
  const u = await mustUser();
  const b = await body(req);
  const name = str(b.name, 30);
  const about = str(b.about, 1500);
  if (!name) throw new Say('Give the worker a name.');
  if (about.length < 10) throw new Say('Say in a sentence or two what the worker does.');
  const uses = (Array.isArray(b.uses) ? b.uses : []).filter((x): x is string => typeof x === 'string' && (x === 'web' || x === 'files' || Object.hasOwn(APPS, x)));
  if (b.id) {
    const [w] = await q('update workers set name = $3, about = $4, uses = $5::jsonb where id = $1 and user_id = $2 returning id', [str(b.id, 40), u.id, name, about, JSON.stringify(uses)]);
    if (!w) throw new Say('That worker is gone.', 404);
    return { id: w.id };
  }
  const [c] = await q('select count(*)::int as n from workers where user_id = $1', [u.id]);
  if (c.n >= 12) throw new Say('Twelve workers of your own is the most for now.');
  const id = newId();
  await q('insert into workers (id, user_id, name, about, uses) values ($1, $2, $3, $4, $5::jsonb)', [id, u.id, name, about, JSON.stringify(uses)]);
  return { id };
});
export const DELETE = route(async (req) => {
  const u = await mustUser();
  const id = str((await body(req)).id, 40);
  await q(`update plans set is_on = false, note = 'Off, because its worker was deleted.' where task_id in (select id from tasks where user_id = $1 and worker = $2)`, [u.id, 'my:' + id]);
  await q(`update offers set status = 'closed' where worker_id = $1 and user_id = $2 and status = 'open'`, [id, u.id]);
  await q('delete from workers where id = $1 and user_id = $2', [id, u.id]);
  return { ok: true };
});
