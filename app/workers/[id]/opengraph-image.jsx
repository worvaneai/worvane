import { pathsOf } from '@/components/shared/Seal';
import { BY_PATH } from '@/lib/agents/pages';
import { Screen, card, contentType, size } from '@/lib/publish/card';

export const alt = 'A worker of Worvane in its room, with what it does and what it costs';
export { contentType, size };
export default async function Image({ params }) {
  const { id } = await params, w = BY_PATH[id], [name, does] = (w?.title ?? 'Hire AI workers: by the task').split(': ');
  // The price is the last sentence of what search engines show.
  const price = w?.text.match(/\$[\d.]+ (?:a|for)[^.]*\.$/)?.[0].slice(0, -1) ?? 'You see the price first';
  return card({ room: w?.id ?? 'own', head: name, tail: does, note: `${price}, no subscription`, foot: `worvane.xyz/workers/${w ? id : ''}`.replace(/\/$/, ''), cache: 3600, children: <Screen room={w?.id ?? 'own'} paths={pathsOf(w?.id ?? 'team')} /> });
}
