import { EXAMPLES } from '@/lib/agents/examples';
import { WORKERS } from '@/lib/agents/workers';
import { Page, Print, card, contentType, cut, plain, size, words } from '@/lib/publish/card';

export const alt = 'A real task on Worvane: what was asked, what came back and what it cost';
export { contentType, size };
const PICTURES = { ferry: [640, 360], bakery: [640, 400], split: [640, 400], planets: [640, 400], room: [640, 360], poster: [360, 640], boats: [640, 360], mug: [640, 360] };
const took = (s) => (s === 1 ? '1 second' : s < 100 ? `${s} seconds` : `${Math.round(s / 60)} minutes`);
export default async function Image({ params }) {
  const { id } = await params, x = Object.hasOwn(EXAMPLES, id) ? EXAMPLES[id] : EXAMPLES.ferry, key = x === EXAMPLES[id] ? id : 'ferry', p = PICTURES[key], who = x.w === 'team' ? 'The team' : WORKERS[x.w].name;
  return card({ room: x.w, head: plain(x.title), tail: `$${x.usd.toFixed(2)}${x.per ? ' ' + x.per : `, ${took(x.s)}`}`, note: `${who}, a real task`, foot: `worvane.xyz/examples/${key}`, cache: 86_400,
    children: p ? await Print({ file: `ex-${key}.jpg`, w: p[0], h: p[1] }) : <Page who={who} right={took(x.s)} ask={cut(plain(x.ask), 170)} text={cut(words(x.text), 330)} /> });
}
