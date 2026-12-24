import { mustUser } from '@/lib/accounts/auth';
import { q } from '@/lib/core/db';
import { Say, route } from '@/lib/core/http';

/** An answer as a file to keep. */
export const GET = route(async (_req, { params }: { params: Promise<{ id: string; run: string }> }) => {
  const u = await mustUser();
  const { id, run } = await params;
  const [r] = await q(`select r.ask, r.answer, r.done_at, t.title from runs r join tasks t on t.id = r.task_id where t.id = $1 and t.user_id = $2 and r.id = $3 and r.status = 'done'`, [id, u.id, run]);
  if (!r) throw new Say('That file is gone.', 404);
  const name = r.title.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().slice(0, 60) || 'answer';
  return new Response(`# ${r.title}\n\n> ${r.ask.replace(/\n/g, '\n> ')}\n\n${r.answer}\n\nMade by Worvane on ${new Date(r.done_at).toISOString().slice(0, 10)}\n`, {
    headers: { 'content-type': 'text/markdown; charset=utf-8', 'content-disposition': `attachment; filename="answer.md"; filename*=UTF-8''${encodeURIComponent(name)}.md` },
  });
});
