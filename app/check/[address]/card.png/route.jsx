import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { after } from 'next/server';
import { cardCheck, tidy } from '@/lib/onchain/facts';
import { findings, headline, short } from '@/lib/onchain/verdict';

export const maxDuration = 30;
const font = (p) => readFile(join(process.cwd(), 'lib/publish/type', p)), logo = (at) => readFile(join(process.cwd(), 'public/a', `net-${at}.svg`));
let kept;
const type = () => (kept ??= Promise.all([font('schib.ttf'), font('news-i.ttf')]).catch((e) => { kept = undefined; throw e; }));
const LOOK = {
  light: { paper: '#FBFAF7', edge: '#D5D8DA', ink: '#1A1F28', soft: '#5C6470', copper: '#A3431B', tone: { bad: '#C4481A', mind: '#1A1F28', good: '#3F6B57' } },
  dark: { paper: '#12151B', edge: '#323845', ink: '#F1F1EF', soft: '#A9AFBA', copper: '#F0B48C', tone: { bad: '#F0713C', mind: '#F1F1EF', good: '#8FC7A8' } },
};
/** Only letters that our typeface has. */
const plain = (s) => s.replace(/[^\u0020-\u017f]/g, '').trim();
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '...' : s);
const when = (iso) => { const d = new Date(iso); return { day: d.toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }), time: d.toLocaleTimeString('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' }) + ' UTC' }; };
const Mark = ({ c, s }) => <svg width={s} height={s} viewBox="4 4 88 88" fill={c}><path d="M46 46H6A40 40 0 0 1 46 6ZM50 6H90V46A40 40 0 0 1 50 6ZM50 50H90A40 40 0 0 1 50 90ZM46 50V90A40 40 0 0 1 6 50Z" /></svg>;

/** The card that a project puts on its own site or in its README: what stands out about its token, warnings included, and when that was read. Drawn at twice its size, with its own typeface, because a picture on another site cannot load one. */
export async function GET(req, { params }) {
  const at = tidy(decodeURIComponent((await params).address)), ask = new URL(req.url).searchParams, c = LOOK[ask.get('theme') === 'dark' ? 'dark' : 'light'], line = ask.get('style') === 'line';
  const [f, [sans, serif]] = await Promise.all([at ? cardCheck(at, after).catch(() => undefined) : undefined, type()]);
  const net = f && (await logo(f.at).catch(() => null)), finds = f ? findings(f, new Date(f.read).getTime()) : [], says = f ? headline(finds) : 'Not read yet', name = f ? plain(f.symbol) || short(f.address) : at ? short(at) : 'No token', t = f && when(f.read);
  const icon = (s) => net && <img src={`data:image/svg+xml;base64,${net.toString('base64')}`} width={s} height={s} alt="" style={{ borderRadius: s / 5, marginRight: s * .4 }} />;
  const base = { display: 'flex', width: '100%', height: '100%', background: c.paper, color: c.ink, border: `2px solid ${c.edge}`, fontFamily: 'Schib' };
  const art = line
    ? <div style={{ ...base, alignItems: 'center', justifyContent: 'space-between', borderRadius: 36, padding: '0 30px 0 26px', fontSize: 26, letterSpacing: '-0.02em' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}><Mark c={c.ink} s={28} /><div style={{ display: 'flex', width: 2, height: 28, background: c.edge, margin: '0 18px' }} />{icon(28)}<span>{cut(name, 12)}</span><span style={{ color: c.copper, marginLeft: 14 }}>{cut(says, 34)}</span></div><span style={{ color: c.soft, fontSize: 22 }}>{t ? t.day.replace(/ \d+$/, '') : 'Worvane'}</span></div>
    : <div style={{ ...base, flexDirection: 'column', borderRadius: 24, padding: '32px 40px 28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div style={{ display: 'flex', alignItems: 'center', fontSize: 44, letterSpacing: '-0.045em' }}>{icon(40)}{cut(name, 18)}</div><div style={{ display: 'flex', alignItems: 'center', fontSize: 25, letterSpacing: '-0.02em', color: c.soft }}><Mark c={c.ink} s={26} /><span style={{ marginLeft: 12 }}>Worvane check</span></div></div>
        <div style={{ display: 'flex', fontFamily: 'News', fontSize: 50, letterSpacing: '-0.03em', lineHeight: 1.1, color: c.copper, marginTop: 8 }}>{says}</div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 20 }}>{(f ? finds.slice(0, 2).map((x) => [x.tone, x.title]) : [['mind', 'Press to have it read now']]).map(([k, x]) => <div key={x} style={{ display: 'flex', alignItems: 'center', fontSize: 27, letterSpacing: '-0.02em', borderTop: `2px solid ${c.edge}`, padding: '11px 0' }}><div style={{ width: 12, height: 12, borderRadius: 6, background: c.tone[k], marginRight: 16, flexShrink: 0 }} />{cut(x, 58)}</div>)}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto', fontSize: 22, color: c.soft, borderTop: `2px solid ${c.edge}`, paddingTop: 16 }}><span>{t ? `Read ${t.day}, ${t.time}` : 'worvane.xyz/check'}</span><span>A reading, not a rating</span></div></div>;
  const res = new ImageResponse(art, { width: 880, height: line ? 72 : 376, fonts: [{ name: 'Schib', data: sans, weight: 500, style: 'normal' }, { name: 'News', data: serif, weight: 400, style: 'normal' }] });
  // Kept near the reader for a quarter of an hour, and shown for a day more while a new one is drawn.
  const keep = f ? 'public, max-age=900, s-maxage=900, stale-while-revalidate=86400' : 'public, max-age=60, s-maxage=60';
  return new Response(res.body, { headers: { 'content-type': 'image/png', 'cache-control': keep, 'cross-origin-resource-policy': 'cross-origin' } });
}
