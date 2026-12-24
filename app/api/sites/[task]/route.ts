import { mustUser } from '@/lib/accounts/auth';
import { q } from '@/lib/core/db';
import { fileName } from '@/lib/agents/engine';
import { Say, body, limit, route } from '@/lib/core/http';
import { filesOf, setSite, siteView } from '@/lib/publish/sites';
import { zip } from '@/lib/core/zip';

export const maxDuration = 60;
type P = { params: Promise<{ task: string }> };

/** All files of the version on show, to put anywhere else. */
export const GET = route(async (_req, { params }: P) => {
  const u = await mustUser();
  const [s] = await q('select id, version, title from sites where task_id = $1 and user_id = $2', [(await params).task, u.id]);
  if (!s) throw new Say('There is no site here.', 404);
  return new Response(new Uint8Array(zip(await filesOf(s.id, s.version))), { headers: { 'content-type': 'application/zip', 'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(fileName(s.title) + '.zip')}`, 'cache-control': 'no-store' } });
});
export const PATCH = route(async (req, { params }: P) => {
  const u = await mustUser();
  const { task } = await params;
  const b = await body(req);
  if (b.public === true || typeof b.slug === 'string') await limit(`site:${u.id}`, 20, 3600);
  await setSite(u.id, task, { public: typeof b.public === 'boolean' ? b.public : undefined, slug: typeof b.slug === 'string' ? b.slug.slice(0, 60) : undefined, version: Number.isInteger(b.version) ? (b.version as number) : undefined });
  return { site: await siteView(task) };
});
