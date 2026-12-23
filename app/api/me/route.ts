import { mustUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { Say, body, route, str } from '@/lib/http';
import { overview } from '@/lib/tasks';

export const GET = route(async () => {
  const u = await mustUser();
  return { user: { name: u.name, first: u.first_worker }, ...(await overview(u.id)) };
});
export const PATCH = route(async (req) => {
  const u = await mustUser();
  const b = await body(req);
  const name = str(b.name, 40);
  if (!name) throw new Say('Enter your name.');
  await q('update users set name = $2, first_worker = $3 where id = $1', [u.id, name, b.first === 'monitor' ? 'monitor' : 'researcher']);
  return { ok: true };
});
