import { q } from '../core/db';

/**
 * What happened with a question or a report. Whoever sent it gets a link of its own instead of leaving an address,
 * so the key is the only thing that opens it.
 */
export interface Reply { kind: 'question' | 'report'; about: string; text: string; answer: string | null; state: 'waiting' | 'answered' | 'down' | 'fine'; at: string }
export async function replyOf(key: string): Promise<Reply | undefined> {
  if (!/^[\w-]{24}$/.test(key)) return undefined;
  const [l] = await q('select text, answer, at, done_at from letters where key = $1', [key]);
  if (l) return { kind: 'question', about: '', text: l.text, answer: l.answer, state: l.done_at ? 'answered' : 'waiting', at: new Date(l.at).toISOString() };
  const [r] = await q(`select r.text, r.answer, r.outcome, r.at, coalesce(s.title, t.title, o.name, k.ask, '') as about, coalesce(s.blocked, p.blocked, o.blocked, k.blocked) is not null as gone from reports r left join sites s on s.id = r.site_id left join shares p on p.task_id = r.page_id left join offers o on o.id = r.offer_id left join asks k on k.id = r.ask_id left join tasks t on t.id = p.task_id where r.key = $1`, [key]);
  return r && { kind: 'report', about: r.about, text: r.text, answer: r.answer, state: r.outcome ?? (r.gone ? 'down' : 'waiting'), at: new Date(r.at).toISOString() };
}
