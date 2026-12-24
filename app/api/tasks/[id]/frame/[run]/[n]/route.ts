import { mustUser } from '@/lib/accounts/auth';
import { q } from '@/lib/core/db';
import { Say, route } from '@/lib/core/http';

/** One picture of the worker's screen, for the owner of the task only. */
export const GET = route(async (_req, { params }: { params: Promise<{ id: string; run: string; n: string }> }) => {
  const u = await mustUser();
  const { id, run, n } = await params;
  const [f] = await q('select f.jpg from frames f join runs r on r.id = f.run_id join tasks t on t.id = r.task_id where t.id = $1 and t.user_id = $2 and f.run_id = $3 and f.n = $4', [id, u.id, run, Number(n) || 0]);
  if (!f) throw new Say('That picture is gone.', 404);
  return new Response(new Uint8Array(f.jpg), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400, immutable' } });
});
