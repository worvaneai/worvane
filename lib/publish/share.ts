import { receiptsOf } from '../onchain/receipts';
import { alarm } from '../core/alarm';
import { q, type Row } from '../core/db';
import { Say } from '../core/http';
import { LOOK, fresh, publicUrl, review, setSite, siteOf } from './sites';

/** What the dashboard shows of a shared page. "newer" is work that came after it and is not on it. */
export async function shareOf(taskId: string) {
  const [s] = await q(`select s.slug, s.blocked, exists (select 1 from runs r where r.task_id = s.task_id and r.status = 'done' and r.created_at > s.upto) as newer from shares s where s.task_id = $1`, [taskId]);
  return s ? { slug: s.slug as string, blocked: s.blocked as string | null, newer: s.newer as boolean } : null;
}

/** All the words that stand on the page of a task. */
export async function wordsOf(taskId: string, upto: Date | string = 'infinity') {
  const runs = await q(`select t.title, r.ask, r.answer, r.job from runs r join tasks t on t.id = r.task_id where r.task_id = $1 and r.status = 'done' and r.created_at <= $2 order by r.created_at`, [taskId, upto]);
  return runs.length ? [runs[0].title, ...runs.flatMap((r) => [r.ask, r.answer, ...((r.job?.team && r.job.parts) || []).filter((p: Row) => p.state === 'done' && p.who !== 'studio').map((p: Row) => p.note)])].join('\n\n') : '';
}
export const checkPage = (text: string, slug: string, more = '') => review(new Map([['page.txt', Buffer.from(text)]]), slug, `This is a page with the result of a task: research, texts and pictures. It is not a site of its own. Naming and comparing real companies is fine.${more && ` ${more}`}`);

/** Makes a finished task a page that anyone with the link can open, or closes it again. Later work is added only when the user shares again. */
export async function setShare(userId: string, taskId: string, on: boolean) {
  const [t] = await q('select id, title, status, worker from tasks where id = $1 and user_id = $2', [taskId, userId]);
  if (!t) throw new Say('That task is gone.', 404);
  if (!on) return void (await q('delete from shares where task_id = $1 and blocked is null', [taskId]));
  if (t.status === 'working') throw new Say('Wait until the work is finished.');
  const [had] = await q('select slug, blocked from shares where task_id = $1', [taskId]);
  if (had?.blocked) throw new Say(`This page cannot be shared. ${had.blocked}`, 403);
  const text = await wordsOf(taskId);
  if (!text) throw new Say('There is nothing to share yet.');
  const slug = (had?.slug as string) ?? fresh(t.title);
  const r = await checkPage(text, slug).catch((e) => { void alarm('REVIEW', e); return undefined; });
  if (!r) throw new Say('The page could not be checked just now. Try again in a minute.', 503);
  if (!r.ok) throw new Say(`This page was not shared. ${r.why || 'It is against our terms.'}`, 403);
  // A page about a site that nobody can open would be half a page.
  const s = await siteOf(taskId);
  if (s && s.live !== s.version && !s.blocked) await setSite(userId, taskId, { public: true });
  await q('insert into shares (task_id, user_id, slug, upto) values ($1, $2, $3, now()) on conflict (task_id) do update set upto = now()', [taskId, userId, slug]);
}
/** The owner takes a shared page off the web, or gives it back. */
export const blockShare = (taskId: string, why: string | null) => q('update shares set blocked = $2 where task_id = $1', [taskId, why]);
export const shareBySlug = async (slug: string) => (await q('select s.task_id as id, s.slug, s.upto, t.title from shares s join tasks t on t.id = s.task_id where s.slug = $1 and s.blocked is null', [slug.toLowerCase().slice(0, 60)]))[0];

const page = async (slug: string) => (await q('select s.task_id, s.slug, s.upto, t.title, t.worker, t.user_id from shares s join tasks t on t.id = s.task_id where s.slug = $1 and s.blocked is null', [slug.slice(0, 60)]))[0];
/** Everything a visitor sees. No name, no account, and none of the files that the user added. */
export async function shared(slug: string) {
  const s = await page(slug);
  if (!s) return;
  const [runs, files, site] = await Promise.all([
    q(`select id, ask, answer, job, opts->>'who' as who, price::float8 as price, extract(epoch from done_at - created_at)::int as s from runs where task_id = $1 and status = 'done' and created_at <= $2 order by created_at`, [s.task_id, s.upto]),
    q('select f.id, f.run_id as run, f.name, f.size from files f join runs r on r.id = f.run_id where f.task_id = $1 and f.made and r.created_at <= $2 order by f.at', [s.task_id, s.upto]),
    siteOf(s.task_id),
  ]);
  const look = site && site.live !== null && !site.blocked && (await q('select 1 from site_files where site_id = $1 and version = $2 and path = $3', [site.id, site.live, LOOK])).length > 0;
  const slips = await receiptsOf(runs.map((r) => r.id));
  return {
    slug: s.slug as string, title: s.title as string, worker: s.worker as string, files: files as { id: string; run: string; name: string; size: number }[],
    runs: runs.map((r) => ({ id: r.id as string, ask: r.ask as string, answer: r.answer as string, who: r.who as string | null, price: r.price as number, s: r.s as number, receipt: slips[r.id] ?? null, team: r.job?.team ? (r.job.parts as Row[]).filter((p) => p.state === 'done').map((p) => ({ who: p.who, title: p.title, shot: p.shot, note: p.who === 'studio' ? '' : p.note, files: p.files ?? [] })) : null })),
    site: site && site.live !== null && !site.blocked ? { url: publicUrl(site.slug), look: !!look, version: site.live as number } : null,
  };
}
/** One file of a shared page, or the picture of its site. */
export async function sharedFile(slug: string, id: string) {
  const s = await page(slug);
  if (!s) return;
  if (id === 'site') return (await q('select f.data from sites x join site_files f on f.site_id = x.id and f.version = x.live and f.path = $2 where x.task_id = $1 and x.blocked is null', [s.task_id, LOOK]))[0] as { data: Buffer } | undefined;
  return (await q('select f.id, f.name, f.size from files f join runs r on r.id = f.run_id where f.id = $1 and f.task_id = $2 and f.made and r.created_at <= $3', [id, s.task_id, s.upto]))[0] as { id: string; name: string; size: number } | undefined;
}
