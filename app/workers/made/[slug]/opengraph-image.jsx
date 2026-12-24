import { Page, card, contentType, cut, plain, size } from '@/lib/publish/card';
import { offerBySlug } from '@/lib/agents/offers';

export const alt = 'A worker that somebody made on Worvane';
export { contentType, size };
export default async function Image({ params }) {
  const o = await offerBySlug((await params).slug);
  return card({ room: 'own', head: o ? plain(o.name) : 'A worker', tail: 'for everybody', note: '$0.08 a task', foot: 'worvane.xyz/workers/made', children: <Page who={o ? plain(o.name) : 'Worvane'} right="What it is told" ask={o ? cut(plain(o.about), 150) : 'This worker is not up any more.'} /> });
}
