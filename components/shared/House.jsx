'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { WORKERS, isLater } from '@/lib/agents/workers';

/** Without Google, the example of the Assistant is a GitHub issue. */
const G = isLater('google');
import { MOVE, WEEKS } from '../site/Shows';

/** The house: eight rooms, one for each worker, each with its own computer. Studio drew it on December 23, 2026.
    The files hold light lines on black. A dark room shows them so. A lit room turns them into ink on warm paper. */
const WIDE = { w: 1536, h: 1030, f: 'wide', rooms: { researcher: [131, 283, 499, 484, 319, 376, 72, 41], builder: [606, 283, 985, 484, 768, 383, 65, 37], studio: [992, 283, 1440, 484, 1191, 392, 62, 35], analyst: [80, 503, 421, 731, 241, 613, 71, 40], monitor: [430, 503, 757, 731, 608, 613, 68, 38], assistant: [766, 503, 1045, 731, 860, 613, 70, 40], writer: [1152, 503, 1440, 731, 1248, 609, 74, 42], chain: [544, 802, 991, 991, 736, 864, 70, 38] }, hubs: [[1155, 97, 100, 26], [1336, 143, 70, 41]], moon: [1457.500, 49.500, 34] };
const TALL = { w: 864, h: 1536, f: 'tall', rooms: { researcher: [48, 351, 427, 612, 198, 492, 79, 47], studio: [440, 351, 817, 612, 592, 500, 67, 40], analyst: [48, 628, 427, 889, 208, 759, 80, 46], monitor: [440, 628, 817, 889, 624, 759, 80, 46], assistant: [48, 905, 427, 1164, 203, 1036, 82, 47], writer: [440, 905, 817, 1164, 571, 1037, 82, 46], builder: [48, 1183, 428, 1431, 189, 1289, 99, 53], chain: [440, 1183, 817, 1431, 560, 1289, 137, 66] }, hubs: [[685, 140, 112, 31]], moon: [432, 98, 57] };
export const ROOMS = { researcher: ['library', 557, 315, 420, 229], builder: ['workshop', 597, 369, 344, 184], studio: ['film', 556, 413, 424, 214], analyst: ['charts', 534, 389, 420, 211], monitor: ['watch', 625, 377, 438, 213], assistant: ['office', 555, 359, 359, 203], writer: ['study', 562, 403, 353, 175], chain: ['vault', 530, 368, 476, 230], own: ['own', 622, 359, 359, 203] };
/** The order in which the lights come on. */
export const NIGHT = ['chain', 'monitor', 'builder', 'studio', 'researcher', 'analyst', 'writer', 'assistant'];
/** What is on each computer. Except for the Assistant, these are real tasks of that day. */
export const JOB = { researcher: 'What does moving from Austin to Denver cost?', builder: 'A page for my bakery. Loud and warm.', studio: 'Paper boats at dusk on dark water', analyst: 'Which week sold best?', monitor: 'Tell me when ETH drops below $1,400', assistant: G ? 'Turn this bug into a GitHub issue' : 'Find an hour with Dana and invite her', writer: 'Make my landlord answer. Polite, but firm.', chain: 'There are two TSLA. Which one is Robinhood’s?' };

export const HOUSE_CSS = `
.nw{font-family:News,Georgia,serif;font-style:italic;font-weight:400;letter-spacing:-.012em}
@keyframes lamp{0%{opacity:0}9%{opacity:.75}18%{opacity:.12}38%{opacity:.85}48%{opacity:.45}100%{opacity:1}}
.hs{position:relative;background:#12151B}.hs.day1{background:none}.ht{display:none}.hs>picture{display:contents}.hw>picture>img,.wd>picture>img{-webkit-mask-image:linear-gradient(transparent,#000 15%);mask-image:linear-gradient(transparent,#000 15%)}.hs>picture>img{display:block;width:100%;height:auto;mix-blend-mode:screen;user-select:none}
.hs.day1>picture>img{filter:invert(1);mix-blend-mode:multiply}
.rm{position:absolute;display:block;padding:0!important;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.lit{position:absolute;inset:0;overflow:hidden;opacity:0;transition:opacity 1.1s cubic-bezier(.3,0,.2,1);isolation:isolate;background:radial-gradient(ellipse 80% 105% at 50% 10%,#FFF6EA 0,#F9DCBD 40%,#DDA06F 82%,#C98757 100%)}.lit::after{content:'';position:absolute;inset:0;background:var(--im) var(--px) var(--py)/var(--sz) auto no-repeat;filter:invert(1) contrast(1.35);mix-blend-mode:multiply}
.rm[data-on=true] .lit{opacity:1;animation:lamp 1s linear}.rm[data-on=true]{box-shadow:0 0 90px 6px rgba(240,180,140,.2);z-index:1}.rm{transition:box-shadow 1.1s}
.rm:focus-visible{z-index:2}
.mo{position:absolute;overflow:hidden;background:#0C0E12;opacity:0;transition:opacity .5s}.rm[data-on=true] .mo{opacity:1;transition-delay:.55s}.mo svg,.mo img,.mo video{display:block;width:100%;height:100%;object-fit:cover}
.day1 .rm .lit{display:none}
.rot{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}.rot g{animation:tw var(--d) linear infinite;transform-box:view-box}@keyframes tw{to{rotate:360deg}}
.tor{position:absolute;inset:0;opacity:0;transition:opacity .4s;pointer-events:none;isolation:isolate;background:radial-gradient(circle 250px at var(--mx) var(--my),#FFF1DE,#F1BF92 70%,#C98757);-webkit-mask-image:radial-gradient(circle 210px at var(--mx) var(--my),#000 30%,rgba(0,0,0,.55) 62%,transparent);mask-image:radial-gradient(circle 210px at var(--mx) var(--my),#000 30%,rgba(0,0,0,.55) 62%,transparent)}.tor::after{content:'';position:absolute;inset:0;background:var(--im) 0 0/100% 100%;filter:invert(1) contrast(1.35);mix-blend-mode:multiply}.hs[data-t=true] .tor{opacity:1}
.cmt{position:absolute;left:52%;top:7%;width:150px;height:1px;background:linear-gradient(90deg,transparent,#F1F1EF);transform:rotate(18deg) translateX(-260px);opacity:0;animation:cm 13s 4s linear infinite}@keyframes cm{0%{opacity:0;transform:rotate(18deg) translateX(-260px)}1%{opacity:.9}6%,100%{opacity:0;transform:rotate(18deg) translateX(420px)}}
.big1{position:relative;overflow:hidden;isolation:isolate;background:#12151B}.big1 .dr{position:absolute}.big1 .dr>picture>img{display:block;width:100%;height:100%;mix-blend-mode:screen;opacity:.8}
.lay{position:absolute;inset:0;isolation:isolate;opacity:0;transition:opacity .3s;background:radial-gradient(ellipse 66% 96% at 50% 6%,#FFF8EF 0,#FBE6CF 38%,#EFC49C 78%,#DDA577 100%)}.big1 .lay .dr>picture>img{filter:invert(1) contrast(1.3);mix-blend-mode:multiply;opacity:1}.big1[data-on=true] .lay{opacity:1;animation:lamp 1s linear}
.dr>.scx{position:absolute;overflow:hidden;background:#0C0E12;opacity:0;transition:opacity .35s}.big1[data-on=true] .scx{opacity:1;transition:opacity .6s .7s}.scx>*{display:block;width:100%;height:100%;object-fit:cover;border:0}
.fit{position:absolute;inset:0;overflow:hidden}.fit>.big1{height:100%;aspect-ratio:auto!important}
.lsw{position:absolute;z-index:3;right:12px;top:12px;width:44px;height:44px;padding:0!important;border:0;border-radius:4px;display:grid;place-items:center;cursor:pointer;background:#12151B;color:#F0B48C!important;transition:background .2s}.big1[data-on=false] .lsw{background:rgba(255,255,255,.14);color:#F1F1EF!important}.lsw:active{transform:translateY(1px)}
.obj{height:190px;overflow:hidden;position:relative}.obj i{position:absolute;inset:0;background-repeat:no-repeat;mix-blend-mode:screen;-webkit-mask-image:radial-gradient(closest-side,#000 70%,transparent);mask-image:radial-gradient(closest-side,#000 70%,transparent)}.obj i[data-day=true]{filter:invert(1);mix-blend-mode:multiply}
/* Light files for browsers that can read them, and smaller ones for phones. */
.im{--im:var(--w)}@supports (background-image:image-set(url(a) type("image/avif"))){.im{--im:var(--a)}@media (max-width:760px){.im{--im:var(--m)}}}
@media (max-width:760px){.hw{display:none}.ht{display:block}}
@media (prefers-reduced-motion:reduce){.rot g,.cmt,.lit,.lay{animation:none!important}.lit,.mo,.rm{transition:none}}
`;
const ONE = ['tall'], url = (f, t) => `/h/${t === 'm' && !ONE.includes(f) ? 'm/' : ''}${f}.${t === 'w' ? 'webp' : 'avif'}`;
/** The files of a drawing for CSS. It needs the class `im`. */
const set = (f, t) => `image-set(url(${url(f, t)}) type("image/avif"), url(${url(f, 'w')}) type("image/webp"))`;
const vars = (f) => ({ '--w': `url(${url(f, 'w')})`, '--a': set(f, 'a'), '--m': set(f, 'm') });
export const Pic = ({ f, ...p }) => <picture><source media="(max-width:760px)" type="image/avif" srcSet={url(f, 'm')} /><source type="image/avif" srcSet={url(f, 'a')} /><img src={url(f, 'w')} alt="" loading="lazy" {...p} /></picture>;
const F = { fontFamily: 'Schib,system-ui,sans-serif' };
const short = (n) => '$' + n.toLocaleString('en-US');
export const PAGE = { viewBox: '0 0 320 176', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': true, style: F };
/** Things cut out of the drawings: the middle of each, the size of its file, and how large it is shown. */
const THING = { till: [224, 122, 447, 243, 1.05], keys: [145, 135, 392, 269, 0.95], bell: [139, 76, 277, 151, 1.7], bin: [188, 103, 376, 205, 1.25], lamp: [224, 122, 447, 243, 1.05], globe: [248, 135, 406, 269, 0.95], scope: [262, 207, 641, 413, 0.62], phone: [205, 112, 409, 223, 1.15], door: [205, 112, 350, 223, 1.15] };
export function Obj({ f, day, className = 'obj' }) {
  const [x, y, w, h, s] = THING[f], el = useRef(null), [near, setNear] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); o.disconnect(); } }, { rootMargin: '900px' }); o.observe(el.current); return () => o.disconnect(); }, []);
  return <div ref={el} className={className} aria-hidden="true"><i data-day={day} style={{ backgroundImage: near ? `image-set(url(/h/o/${f}.avif) type("image/avif"), url(/h/o/${f}.webp) type("image/webp"))` : undefined, backgroundSize: `${w * s}px`, backgroundPosition: `calc(50% + ${(w / 2 - x) * s}px) calc(50% + ${(h / 2 - y) * s}px)` }} /></div>;
}
/** What a worker has on its screen. */
export function Show({ id, play }) {
  if (id === 'builder') return <img src={play === undefined ? '/a/real/bakery-s.webp' : '/a/real/bakery.webp'} alt="" loading="lazy" style={{ objectPosition: 'top' }} />;
  if (id === 'studio') return play ? <video src="/a/real/boats-s.mp4" poster="/a/real/boats.webp" autoPlay muted loop playsInline aria-hidden="true" /> : <img src="/a/real/boats-s.webp" alt="" loading="lazy" />;
  const box = PAGE;
  if (id === 'researcher') return <svg {...box}><path fill="#fff" d="M0-20h320v220H0z" /><text x="18" y="33" fontSize="18" fontWeight="560" fill="#1A1F28">Austin to Denver</text>{MOVE.map(([n, a, b], i) => <g key={n} transform={`translate(18 ${50 + i * 40})`}><text y="11" fontSize="12.500" fill="#3C4451">{n}</text><text x="284" y="11" fontSize="12.500" textAnchor="end" fill="#1A1F28">{short(a)} to {short(b)}</text><path fill="#E8EBEE" d="M0 17h284v11H0z" /><path fill="#6F93C4" d={`M${a / 9000 * 284} 17H${b / 9000 * 284}v11H${a / 9000 * 284}z`} /></g>)}</svg>;
  if (id === 'analyst') return <svg {...box}><path fill="#fff" d="M0-20h320v220H0z" /><text x="18" y="33" fontSize="18" fontWeight="560" fill="#1A1F28">Best week: November 16</text>{WEEKS.map(([d, n], i) => <path key={d} fill={i === 5 ? '#C8642B' : '#93A8C4'} d={`M${18 + i * 41} ${162 - n / 9518 * 108}h36V162h-36z`} />)}<text x="241" y="69" fontSize="12.500" textAnchor="middle" fill="#fff" fontWeight="560">$9.5k</text></svg>;
  if (id === 'monitor') return <svg {...box}><path fill="#10141B" d="M0-20h320v220H0z" /><text x="18" y="40" fontSize="27" fontWeight="500" fill="#F1F1EF">$1,521</text><text x="302" y="37" fontSize="13" textAnchor="end" fill="#A9AFBA">ETH</text><path d="M0 92l22-9 20 7 24-19 21 11 25-6 22 13 26-17 21 8 24-3 22 14 25-9 21 6 23-11 24 7" fill="none" stroke="#F1F1EF" strokeWidth="2.400" strokeLinejoin="round" /><path d="M0 142h320" stroke="#F0B48C" strokeWidth="1.800" strokeDasharray="6 5" /><text x="18" y="162" fontSize="13" fill="#F0B48C">Below $1,400 it writes to you</text></svg>;
  if (id === 'chain') return <svg {...box}><path fill="#10141B" d="M0-20h320v220H0z" /><text x="18" y="33" fontSize="18" fontWeight="540" fill="#F1F1EF">Two tokens called TSLA</text>{[['0x322F...3b2d', 'On Robinhood’s list', '$355K', 1], ['0x3062...1337', 'Not on it', '$4K', 0]].map(([a, h, p, ok], i) => <g key={a} transform={`translate(18 ${46 + i * 54})`}><path d="M0 0h284" stroke="#39414E" /><circle cx="7" cy="31" r="7" fill={ok ? '#CCFF00' : 'none'} stroke={ok ? '#CCFF00' : '#77808E'} strokeWidth="1.600" /><text x="26" y="27" fontSize="15" fill={ok ? '#F1F1EF' : '#A9AFBA'}>{h}</text><text x="26" y="46" fontSize="12.500" fill="#8C94A1">{a}</text><text x="284" y="36" fontSize="16" textAnchor="end" fill={ok ? '#F1F1EF' : '#A9AFBA'}>{p}</text></g>)}</svg>;
  if (id === 'assistant') return <svg {...box}><path fill="#221F1D" d="M0-20h320v220H0z" /><text x="20" y="44" fontSize="19" fontWeight="540" fill="#F1F1EF">{G ? 'Open this issue?' : 'Invite Dana for Friday?'}</text><text x="20" y="72" fontSize="14" fill="#CFC4BB">{G ? 'Export stops at row 1,000' : 'The contract'}</text><text x="20" y="92" fontSize="14" fill="#CFC4BB">{G ? 'in acme/shop' : '12:00 to 13:00'}</text><rect x="20" y="112" width="104" height="38" rx="19" fill="#F0B48C" /><text x="72" y="136" fontSize="15" textAnchor="middle" fontWeight="560" fill="#1D130C">Approve</text><rect x="133" y="112.500" width="86" height="37" rx="18.500" fill="none" stroke="#77706A" /><text x="176" y="136" fontSize="15" textAnchor="middle" fill="#F1F1EF">Reject</text></svg>;
  return <svg {...box}><path fill="#D9DEE4" d="M0-20h320v220H0z" /><path fill="#fff" d="M42 14h236v190H42z" /><text x="62" y="44" fontSize="16" fontWeight="600" fill="#1A1F28">Heating repair needed</text>{['The heating in my apartment has', 'been off for 4 days. My lease says', 'it must be fixed within 24 hours.', 'Please reply by tomorrow with the', 'date it will be repaired.'].map((t, i) => <text key={t} x="62" y={70 + i * 20} fontSize="12.800" fill="#3C4451">{t}</text>)}</svg>;
}
const BLADE = 'M0 0C-.052-.1-.05-.2-.03-.34L-.008-.98Q0-1.02.01-.98C.03-.66.055-.4.05-.2.047-.1.03-.05 0 0z';
const Rot = ({ v, ink }) => <svg className="rot" viewBox={`0 0 ${v.w} ${v.h}`} aria-hidden="true">{v.hubs.map(([x, y, r, d]) => <g key={x} style={{ '--d': d / 2 + 's', transformOrigin: `${x}px ${y}px` }}>{[20, 140, 260].map((a) => <path key={a} d={BLADE} transform={`translate(${x} ${y}) rotate(${a}) scale(${r})`} fill={ink === 'l' ? '#171B22' : '#F4EFE9'} stroke={ink === 'l' ? '#DCE4EB' : '#1A1F28'} strokeWidth={1.3 / r} />)}<circle cx={x} cy={y} r={r * .055} fill={ink === 'l' ? '#DCE4EB' : '#1A1F28'} /></g>)}</svg>;
const pc = (a, b) => (a / b) * 100 + '%';

/** One drawing of the house. `lit` holds the workers whose lamp is on. */
export function Draw({ v = WIDE, cls, lit = [], onRoom, day, screens }) {
  const el = useRef(null);
  const torch = (e) => { if (e.pointerType !== 'mouse') return; const b = el.current.getBoundingClientRect(); el.current.style.setProperty('--mx', e.clientX - b.left + 'px'); el.current.style.setProperty('--my', e.clientY - b.top + 'px'); el.current.dataset.t = 'true'; };
  return <div ref={el} className={`hs im ${cls}${day ? ' day1' : ''}`} style={vars(v.f)} onPointerMove={day ? undefined : torch} onPointerLeave={() => { el.current.dataset.t = 'false'; }}><Pic f={v.f} width={v.w * 2} height={v.h * 2} draggable="false" />
    <Rot v={v} ink={day ? 'd' : 'l'} />{!day && <><i className="tor" /><i className="cmt" /></>}
    {!day && Object.entries(v.rooms).map(([id, [x, y, x1, y1, mx, my, mw, mh]]) => { const w = x1 - x, h = y1 - y, on = lit.includes(id); return <button key={id} className="rm" data-on={on} tabIndex={-1} aria-hidden="true" onClick={() => onRoom?.(id)} onPointerEnter={(e) => e.pointerType === 'mouse' && onRoom?.(id, true)} style={{ cursor: onRoom ? undefined : 'default', left: pc(x, v.w), top: pc(y, v.h), width: pc(w, v.w), height: pc(h, v.h), '--sz': pc(v.w, w), '--px': pc(x, v.w - w), '--py': pc(y, v.h - h) }}><span className="lit" /><span className="mo" style={{ left: pc(mx - x, w), top: pc(my - y, h), width: pc(mw, w), height: pc(mh, h) }}>{screens ? screens[id] ?? <svg {...PAGE}><path fill="#10141B" d="M0-20h320v220H0z" /></svg> : <Show id={id} />}</span></button>; })}</div>;
}
export const House = (p) => <><Draw v={WIDE} cls="hw" {...p} /><Draw v={TALL} cls="ht" {...p} /></>;
/** Which lamps are on: one after the other, then all, then again. */
export function useNight(box, ms = 2600) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(NIGHT.length - 1); return; }
    let on = true;
    const o = new IntersectionObserver(([e]) => { on = e.isIntersecting; }); o.observe(box.current);
    const t = setInterval(() => on && !document.hidden && setN((x) => (x + 1) % (NIGHT.length + 2)), ms);
    return () => { clearInterval(t); o.disconnect(); };
  }, []); // eslint-disable-line
  return Math.min(n, NIGHT.length - 1);
}
/** The house as a picture beside or behind something else. With `one`, a single lamp burns. */
export function Night({ tall, one }) {
  const box = useRef(null), k = useNight(box);
  return <div ref={box} aria-hidden="true"><Draw v={tall ? TALL : WIDE} cls={tall ? 'only' : 'only wd'} lit={one ? [one] : NIGHT.slice(0, k + 1)} /></div>;
}
/** A room that fills whatever holds it. */
export function Fit({ fill = .5, ...p }) {
  const box = useRef(null), [r, setR] = useState(1);
  useEffect(() => { const o = new ResizeObserver(([e]) => e.contentRect.height && setR(e.contentRect.width / e.contentRect.height)); o.observe(box.current); return () => o.disconnect(); }, []);
  return <div ref={box} className="fit"><Room {...p} ratio={r} fill={Math.min(.7, Math.max(.3, fill / Math.max(.75, r)))} /></div>;
}

/** One room from close by. Its lamp goes on when it comes into view, and has a switch.
    `dark` leaves the lamp to the visitor. The picture is placed so that the computer keeps the size asked for: `fill` is its share of the width. */
export function Room({ id, children, ratio = 1.6, fill = .4, up = .5, play = true, label, bare, eager, dark }) {
  const [src, x, y, w, h] = ROOMS[id] ?? ROOMS.writer, box = useRef(null), [see, setSee] = useState(false), [s, setS] = useState(0), [on, setOn] = useState(false), mine = useRef(false);
  useEffect(() => {
    const el = box.current, r = new ResizeObserver(() => setS(el.clientWidth)); r.observe(el);
    const o = new IntersectionObserver(([e]) => setSee(e.isIntersecting), { rootMargin: '200px' }), l = new IntersectionObserver(([e]) => e.isIntersecting && !mine.current && !dark && setOn(true), { threshold: eager ? 0 : .4 }); o.observe(el); l.observe(el);
    return () => { r.disconnect(); o.disconnect(); l.disconnect(); };
  }, [eager, dark]);
  // In parts of the box's width, so that it can be laid out before the size is known.
  const H = 1 / ratio, k = Math.max(fill / w, 1 / 1536, H / 864), W = 1536 * k, T = 864 * k;
  const L = Math.min(0, Math.max(1 - W, .5 - (x + w / 2) * k)), Y = Math.min(0, Math.max(H - T, H * up - (y + h / 2) * k));
  const at = { width: W * 100 + '%', height: (T / H) * 100 + '%', left: L * 100 + '%', top: (Y / H) * 100 + '%' }, img = <Pic f={src} />;
  return <div className="big1" ref={box} data-on={on} role={label && bare ? 'img' : undefined} aria-label={bare ? label : undefined} style={{ aspectRatio: ratio }}><div className="dr" style={at}>{img}</div><div className="lay"><div className="dr" style={at}>{img}</div></div>
    <div className="dr" style={at}><div className="scx" style={{ left: pc(x, 1536), top: pc(y, 864), width: pc(w, 1536), height: pc(h, 864) }}>{typeof children === 'function' ? children(s * w * k, see) : children ?? <Show id={id} play={play && see && on} />}</div></div>
    {!bare && <button className="lsw" aria-pressed={on} aria-label={`Lamp${label ? ', ' + label : ''}`} onClick={() => { mine.current = true; setOn(!on); }}><svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 1.500v5M2.500 14.500a8.500 8 0 0 1 17 0z" />{on && <path d="M5.500 18l-1 2M11 18v2.500M16.500 18l1 2" />}</svg></button>}</div>;
}
