import { isOwner, mustUser, signOut } from '@/lib/auth';
import { q } from '@/lib/db';
import { dropDesk } from '@/lib/desk';
import { Say, body, route, str, zone } from '@/lib/http';
import { overview } from '@/lib/tasks';
import { WORKERS } from '@/lib/workers';

export const maxDuration = 120;

export const GET = route(async () => {
  const u = await mustUser();
  return { user: { name: u.name, first: u.first_worker, tz: u.tz, owner: await isOwner(u.id) }, ...(await overview(u.id)) };
});
export const PATCH = route(async (req) => {
  const u = await mustUser();
  const b = await body(req);
  if (b.tz !== undefined && b.name === undefined) {
    await q('update users set tz = $2 where id = $1', [u.id, zone(b.tz)]);
    return { ok: true };
  }
  const name = str(b.name, 40);
  if (!name) throw new Say('Enter your name.');
  const first = str(b.first, 20);
  await q('update users set name = $2, first_worker = coalesce($3, first_worker), tz = $4 where id = $1', [u.id, name, Object.hasOwn(WORKERS, first) ? first : null, b.tz === undefined ? u.tz : zone(b.tz)]);
  return { ok: true };
});
/** Deletes the account and everything in it. The user types their name to confirm. */
export const DELETE = route(async (req) => {
  const u = await mustUser();
  if (str((await body(req)).name, 40) !== u.name) throw new Say('Type your name exactly as it is shown.');
  const [busy] = await q(`select 1 from tasks where user_id = $1 and status = 'working'`, [u.id]);
  if (busy) throw new Say('Wait until your running task is finished.');
  const [out] = await q(`select 1 from payouts where user_id = $1 and status = 'waiting'`, [u.id]);
  if (out) throw new Say('A withdrawal is still on its way. Wait for it, or cancel it on the Balance page.');
  await dropDesk(u.id);
  await signOut();
  await q('delete from users where id = $1', [u.id]);
  return { ok: true };
});
