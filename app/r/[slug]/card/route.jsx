import { WORKERS } from '@/lib/agents/workers';
import { Page, card, cut, plain, words } from '@/lib/publish/card';
import { shared } from '@/lib/publish/share';

const took = (s) => (s < 90 ? `${Math.max(2, s)} seconds` : `${Math.round(s / 60)} minutes`);
/** The picture of a shared page that made no picture of its own: its title, and the first words of the answer. */
export async function GET(_, { params }) {
  const p = await shared((await params).slug);
  if (!p) return new Response('Not here', { status: 404 });
  const sum = p.runs.reduce((n, r) => n + r.price, 0) / 1e6, time = p.runs.reduce((n, r) => n + r.s, 0), team = !!p.runs[0].team;
  return card({ room: team ? 'team' : p.worker, head: cut(plain(p.title), 64) || 'A finished job', tail: `$${sum.toFixed(2)}, ${took(time)}`, note: team ? 'Made by a team of AI workers' : 'Made by an AI worker', foot: 'worvane.xyz', cache: 600,
    children: <Page who={team ? 'The team' : (WORKERS[p.worker]?.name ?? 'Own worker')} right="Worvane" ask={cut(words(p.runs[0].ask), 150)} text={cut(words(p.runs[0].answer), 330)} /> });
}
