import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { shapesOf } from '../onchain/shapes';

/**
 * The pictures that other sites show with a link: a lit room of the house, a headline, and the thing itself on paper.
 * A page only says what is on it. Everything here is drawn on our server from what the page shows anyway.
 */
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
const type = (f) => readFile(join(process.cwd(), 'lib/publish/type', f)), kept = new Map();
const load = (f) => { if (!kept.has(f)) kept.set(f, type(f).catch((e) => { kept.delete(f); throw e; })); return kept.get(f); };
const jpg = async (f) => `data:image/jpeg;base64,${(await load(f)).toString('base64')}`, svg = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`;
const INK = '#1D130C', MUTED = '#5B626D', RUST = '#A3431B', DARK = '#12151B';
const MARK = 'M46 46H6A40 40 0 0 1 46 6ZM50 6H90V46A40 40 0 0 1 50 6ZM50 50H90A40 40 0 0 1 50 90ZM46 50V90A40 40 0 0 1 6 50Z';
const Mark = ({ s, c = INK }) => <img alt="" width={s} height={s} src={svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 4 88 88" fill="${c}"><path d="${MARK}"/></svg>`)} />;
/** Where the screen of each room stands in its background. */
const SCREEN = { researcher: [557, 315, 420, 229], builder: [597, 369, 344, 184], studio: [556, 413, 424, 214], analyst: [534, 389, 420, 211], monitor: [625, 377, 438, 213], assistant: [555, 359, 359, 203], writer: [562, 403, 353, 175], chain: [1536 - 530 - 476, 368, 476, 230], own: [622, 359, 359, 203] };
export const roomOf = (w) => (w in SCREEN ? w : w === 'team' ? 'builder' : 'own');
/** Only letters that our typefaces have. */
export const plain = (s) => String(s ?? '').replace(/\s+/g, ' ').replace(/[^\u0020-\u017f‘’“”…€–—]/g, '').replace(/ {2,}/g, ' ').trim();
/** An answer as plain words: no tables, marks or long addresses. */
export const words = (s) => plain(String(s ?? '').replace(/\]\([^)]*\)/g, ']').replace(/^\s*\|.*$/gm, ' ').replace(/^\s*[-*]\s+/gm, '').replace(/[*_#`[\]>]/g, '').replace(/\b(0x[0-9a-fA-F]{4})[0-9a-fA-F]{12,}([0-9a-fA-F]{4})\b/g, '$1…$2').replace(/\S{34,}/g, (x) => x.slice(0, 26) + '…'));
export const cut = (s, n) => (s.length > n ? s.slice(0, n).replace(/[\s,.;:]+\S*$/, '') + '…' : s);

/** @param {{ room: string, head: string, tail: string, note?: string, chain?: boolean, foot: string, children?: any, cache?: number }} p */
export async function card({ room, head, tail, note, chain, foot, children, cache = 300 }) {
  const [sans, serif, back, rh] = await Promise.all([load('schib.ttf'), load('news-i.ttf'), jpg(`lit-${roomOf(room)}.jpg`), chain ? readFile(join(process.cwd(), 'public/a/net-robinhood.svg')) : null]);
  const fs = head.length > 54 ? 52 : head.length > 34 ? 62 : head.length > 22 ? 76 : 88;
  return new ImageResponse(<div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative', overflow: 'hidden', background: '#FFD4B0', color: INK, fontFamily: 'Schib' }}>
    <img src={back} width={1200} height={630} alt="" style={{ position: 'absolute', left: 0, top: 0 }} />
    {children}
    <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 64, top: 0, width: 580, height: 630, padding: '50px 0 46px' }}>
      <div style={{ display: 'flex', alignItems: 'center', fontSize: 31, letterSpacing: '-0.035em' }}><Mark s={31} /><span style={{ marginLeft: 12 }}>Worvane</span></div>
      <div style={{ display: 'flex', marginTop: 'auto', fontSize: fs, letterSpacing: '-0.05em', lineHeight: 1.0 }}>{head}</div>
      <div style={{ display: 'flex', fontFamily: 'News', fontSize: tail.length > 32 ? fs * 1.05 : Math.min(fs * 1.05, Math.max(58, 590 / (tail.length * .45))), letterSpacing: '-0.045em', lineHeight: 1.02, color: RUST, marginTop: 6 }}>{tail}</div>
      {note && <div style={{ display: 'flex', alignItems: 'center', fontSize: 27, letterSpacing: '-0.02em', marginTop: 28 }}>{rh && <img src={`data:image/svg+xml;base64,${rh.toString('base64')}`} width={34} height={34} alt="" style={{ borderRadius: 6, marginRight: 14 }} />}{note}</div>}
      <div style={{ display: 'flex', marginTop: 'auto', fontSize: 25, letterSpacing: '-0.015em', color: '#6B3A20' }}>{foot}</div>
    </div></div>, { ...size, fonts: [{ name: 'Schib', data: sans, weight: 500, style: 'normal' }, { name: 'News', data: serif, weight: 400, style: 'normal' }], headers: { 'cache-control': `public, max-age=${cache}, s-maxage=${cache}` } });
}

/** A sheet of paper with a torn edge, a little askew. */
export function Paper({ w = 372, h = 556, x = 700, y = 30, turn = 3, children }) {
  const n = 22, teeth = Array.from({ length: n }, (_, i) => `L${w - (i + .5) * (w / n)} ${h - 1}L${w - (i + 1) * (w / n)} ${h - 11}`).join('');
  const d = `M0 0H${w}V${h - 11}${teeth}Z`;
  return <div style={{ display: 'flex', position: 'absolute', left: x, top: y, width: w, height: h, transform: `rotate(${turn}deg)` }}>
    <img alt="" width={w + 120} height={h + 120} style={{ position: 'absolute', left: -60, top: -60 }} src={svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -60 ${w + 120} ${h + 120}"><defs><filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="15"/></filter></defs><path d="${d}" transform="translate(4 20)" fill="#5A2A10" fill-opacity=".5" filter="url(#b)"/><path d="${d}" fill="#FBFAF6"/></svg>`)} />
    <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 0, top: 0, width: w, height: h, padding: '26px 30px 0', color: INK }}>{children}</div></div>;
}
export const PaperHead = ({ left, right }) => <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 23, letterSpacing: '-0.03em' }}><div style={{ display: 'flex', alignItems: 'center' }}><Mark s={22} /><span style={{ marginLeft: 9 }}>{left}</span></div><span style={{ color: MUTED, fontSize: 20 }}>{right}</span></div>;
/** The receipt itself, with its fingerprint as shapes. */
export const Slip = ({ no, rows, hash }) => <Paper><PaperHead left="Worvane" right={`No. ${no}`} />
  <div style={{ display: 'flex', flexDirection: 'column', marginTop: 14 }}>{rows.map(([a, b]) => <div key={a} style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #D9DCE0', padding: '7px 0 8px', fontSize: 19, letterSpacing: '-0.015em' }}><span style={{ color: MUTED }}>{a}</span><span>{b}</span></div>)}</div>
  <img alt="" width={272} height={272} style={{ margin: '12px auto 0' }} src={svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><path fill="#B65A33" fill-rule="evenodd" d="${shapesOf(hash)}"/></svg>`)} /></Paper>;
/** Words on paper: what was asked, and how the answer begins. */
export const Page = ({ who, right, ask, text }) => <Paper h={680} y={44}><PaperHead left={who} right={right} />
  <div style={{ display: 'flex', borderTop: '1px solid #D9DCE0', marginTop: 16, paddingTop: 16, fontFamily: 'News', fontSize: text ? 27 : 36, letterSpacing: '-0.025em', lineHeight: 1.12 }}>{ask}</div>
  {text && <div style={{ display: 'flex', borderTop: '1px solid #D9DCE0', marginTop: 18, paddingTop: 16, fontSize: 18.500, letterSpacing: '-0.01em', lineHeight: 1.42, color: '#3C4451' }}>{text}</div>}</Paper>;
/** A picture with a white edge. */
export async function Print({ file, w, h }) {
  const k = Math.min(520 / w, 400 / h), W = Math.round(w * k), H = Math.round(h * k);
  return <div style={{ display: 'flex', position: 'absolute', left: 900 - W / 2 - 14, top: 300 - H / 2, padding: 12, background: '#FBFAF6', transform: 'rotate(2.500deg)', boxShadow: '0 22px 44px rgba(90,42,16,.45)' }}><img src={await jpg(file)} width={W} height={H} alt="" /></div>;
}
/** The dark screen of a room, with the sign of its worker on it. */
export function Screen({ room, paths }) {
  const [x, y, w, h] = SCREEN[roomOf(room)].map((v, i) => v * .86 + [195, -70, 0, 0][i]), s = h * .56;
  return <div style={{ display: 'flex', position: 'absolute', left: x + 3, top: y + 3, width: w - 5, height: h - 5, alignItems: 'center', justifyContent: 'center', background: DARK, borderRadius: 3 }}><img alt="" width={s} height={s} src={svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="6 6 84 84" fill="#F0B48C">${paths.map((d) => `<path d="${d}"/>`).join('')}</svg>`)} /></div>;
}
