import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { keptCheck, tidy } from '@/lib/onchain/facts';
import { big, findings, headline, short } from '@/lib/onchain/verdict';

export const alt = 'What a free token check on Worvane found';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
const file = (p) => readFile(join(process.cwd(), p));
let kept;
const things = () => (kept ??= Promise.all([file('lib/publish/type/schib.ttf'), file('lib/publish/type/news-i.ttf'), file('lib/publish/type/room.jpg')]).catch((e) => { kept = undefined; throw e; }));
const TONE = { bad: '#F0713C', mind: '#F1F1EF', good: '#8FC7A8' };
/** Only letters that our typeface has. */
const plain = (s) => s.replace(/[^\u0020-\u017f]/g, '').trim();

/** The picture that X shows with the link: the name, what stood out and the room it was read in. It shows the last reading, and never asks the sources itself. */
export default async function Image({ params }) {
  const { address } = await params, at = tidy(decodeURIComponent(address)), [f, [sans, serif, room]] = await Promise.all([at ? keptCheck(at) : undefined, things()]);
  const finds = f ? findings(f, new Date(f.read).getTime()) : [], net = f && (await file(`public/a/net-${f.at}.svg`).catch(() => null)), name = f ? plain(f.symbol) || short(f.address) : 'Look before', line = f ? headline(finds) : 'you buy';
  return new ImageResponse(<div style={{ display: 'flex', width: '100%', height: '100%', background: '#12151B', color: '#F1F1EF', fontFamily: 'Schib' }}>
    <img src={`data:image/jpeg;base64,${room.toString('base64')}`} width={470} height={630} alt="" style={{ position: 'absolute', right: 0, top: 0 }} />
    <div style={{ display: 'flex', flexDirection: 'column', width: 760, padding: '52px 0 46px 60px' }}>
      <div style={{ display: 'flex', alignItems: 'center', fontSize: 27, color: '#C3C8D1' }}>{net && <img src={`data:image/svg+xml;base64,${net.toString('base64')}`} width={36} height={36} alt="" style={{ borderRadius: 6, marginRight: 14 }} />}{f ? `${f.net}, ${short(f.address)}` : 'Free token check, no wallet needed'}</div>
      <div style={{ display: 'flex', fontSize: name.length > 12 ? 68 : 104, letterSpacing: '-0.05em', lineHeight: 1, marginTop: 26 }}>{name.slice(0, 22)}</div>
      <div style={{ display: 'flex', fontFamily: 'News', fontSize: line.length > 34 ? 48 : 58, letterSpacing: '-0.03em', lineHeight: 1.05, color: '#F0B48C', marginTop: 10, maxWidth: 660 }}>{line}</div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto' }}>{(f ? finds.slice(0, 3).map((x) => [x.tone, x.title]) : [['mind', 'Copies with the same name'], ['mind', 'Traps and taxes in the contract'], ['mind', 'Large holders and thin pools']]).map(([t, x]) => <div key={x} style={{ display: 'flex', alignItems: 'center', fontSize: 28, letterSpacing: '-0.02em', borderTop: '1px solid rgba(255,255,255,.18)', padding: '13px 0', width: 640 }}><div style={{ width: 12, height: 12, borderRadius: 6, background: TONE[t], marginRight: 18, flexShrink: 0 }} />{x.length > 44 ? x.slice(0, 43).trimEnd() + '...' : x}</div>)}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: 640, fontSize: 24, color: '#A9AFBA', borderTop: '1px solid rgba(255,255,255,.18)', paddingTop: 16 }}><span>{f ? `${big(f.pool)} in pools, ${f.count ? f.count.toLocaleString('en-US') : 'unknown'} holders` : 'Six networks, Robinhood Chain first'}</span><span style={{ color: '#F1F1EF' }}>worvane.xyz/check</span></div>
    </div></div>, { ...size, fonts: [{ name: 'Schib', data: sans, weight: 500, style: 'normal' }, { name: 'News', data: serif, weight: 400, style: 'normal' }], headers: { 'cache-control': 'public, max-age=300, s-maxage=300' } });
}
