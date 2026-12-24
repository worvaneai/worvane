'use client';
import { useEffect, useRef, useState } from 'react';
import { WORKERS } from '@/lib/agents/workers';
import { Mark } from '../shared/bits';

export const SHOWS_CSS = `
.grw{border-top:1px solid var(--ln);padding:clamp(72px,8vw,120px) 0 clamp(64px,7vw,104px);transition:background-color 1s,color 1s}
.grw .bx1{width:min(1240px,calc(100% - 64px));margin:0 auto}
.fr .grw h2{font-size:clamp(34px,5.6vw,86px);line-height:1.02;letter-spacing:-.05em;min-height:3.06em;max-width:13.4em;text-wrap:wrap}
.grw .cur{display:inline-block;width:.06em;height:.82em;background:#F0B48C;margin-left:.06em;vertical-align:-.08em;animation:bk 1s steps(2) infinite}@keyframes bk{50%{opacity:0}}
.grw .wn{position:relative;margin-top:clamp(24px,3vw,44px);height:clamp(520px,50vw,680px);border-radius:4px;overflow:hidden;background:#1B1F27;box-shadow:0 50px 100px -30px rgba(0,0,0,.5)}.grw iframe{display:block;width:100%;height:100%;border:0;background:#fff;opacity:0;transition:opacity .5s}.grw iframe[data-on=true]{opacity:1}
.grw .wt{position:absolute;inset:0;display:grid;place-items:center;color:#A9AFBA}
.grw .un{display:flex;justify-content:space-between;align-items:center;gap:20px 32px;margin-top:22px;flex-wrap:wrap}.grw .pk{display:flex;flex-wrap:wrap;gap:4px 26px}.grw .pk button{min-height:44px;padding:0;border:0;background:none;cursor:pointer;opacity:.72;font-weight:480;border-bottom:2px solid transparent}.grw .pk button:hover{opacity:1}.grw .pk button[aria-pressed=true]{opacity:1;border-bottom-color:currentColor}
.film{position:relative;height:min(56.25vw,100svh);min-height:600px;overflow:hidden;background:#12151B;color:#F1F1EF}.film video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.film::after{content:'';position:absolute;inset:38% 0 0;background:linear-gradient(transparent,rgba(9,11,16,.86));pointer-events:none}
.film .ov{position:absolute;z-index:1;left:0;right:0;bottom:0;padding:0 clamp(20px,4vw,60px) clamp(26px,3vw,44px);display:grid;grid-template-columns:minmax(0,1fr) auto;gap:20px 40px;align-items:end}.fr .film h2{font-size:clamp(34px,4.6vw,70px);line-height:1.03;letter-spacing:-.036em;max-width:11em}.film .pz{text-align:right}.film .pz b{display:block;font-size:clamp(54px,8.4vw,128px);font-weight:440;letter-spacing:-.055em;line-height:.9}
.film .ln1{grid-column:1/-1;display:flex;align-items:center;gap:16px}.film .ln1 button{width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.16);display:grid;place-items:center;cursor:pointer;flex:none}.film .ln1 button:hover{background:rgba(255,255,255,.28)}.film .ln1 i{position:relative;flex:1;height:2px;background:rgba(255,255,255,.28)}.film .ln1 i::after{content:'';position:absolute;inset:0;background:#F0B48C;transform-origin:0 0;transform:scaleX(var(--at,0))}
.sw{width:46px;height:44px;border:0;padding:0;background:none;cursor:pointer;display:flex;align-items:center;flex:none}.sw i{display:block;width:46px;height:28px;border-radius:4px;background:#A9B1BB;position:relative;transition:background .2s}.sw i::after{content:'';position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s}.sw[aria-checked=true] i{background:#3E5F8E}.sw[aria-checked=true] i::after{transform:translateX(18px)}
@media (max-width:900px){.grw .bx1{width:calc(100% - 24px)}.fr .grw h2{min-height:4.08em;padding:0 8px}.grw .wn{height:600px}.grw .un{padding:0 8px}
.film{height:88svh;min-height:560px;max-height:820px}.film video{object-position:56% 50%}.film .ov{grid-template-columns:minmax(0,1fr)}.film .pz{text-align:left;display:flex;align-items:baseline;gap:14px}.film .pz b{font-size:72px}}
@media (prefers-reduced-motion:reduce){.grw,.grw iframe{transition:none}.grw .cur{animation:none}}
`;
const usd = (m) => '$' + (m / 1e6).toFixed(2);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Tells whether something is on the screen, once it is or each time it changes. */
function useSeen(ref, part) {
  const [on, set] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => set(e.isIntersecting), { threshold: part });
    o.observe(ref.current);
    return () => o.disconnect();
  }, [ref, part]);
  return on;
}

const SITES = [
  { id: 'bakery', name: 'A bakery', s: 33, bg: '#D9321A', ink: '#FFF4DC', ask: 'A page for my bakery. Loud, warm, and people can put a bag together.' },
  { id: 'split', name: 'A bill splitter', s: 28, bg: '#2F4A3F', ink: '#F4EFE2', ask: 'Something that splits a dinner bill, and looks like the bill.' },
  { id: 'planets', name: 'A quiz', s: 36, bg: '#0B1437', ink: '#FFFFFF', ask: 'A space quiz for my class of ten-year-olds. Big buttons, big planets.' },
];
/** Builder: a sentence is typed, and the page it asks for grows below it, until its color fills the whole section. Builder made these pages from exactly these sentences on December 23, 2026. */
export function Grow() {
  const [i, setI] = useState(0);
  const [k, setK] = useState(0);
  const [s, setS] = useState(-1);
  const box = useRef(null), win = useRef(null), frame = useRef(null);
  const seen = useSeen(win, 0.3);
  const [go, setGo] = useState(false);
  useEffect(() => { if (seen) setGo(true); }, [seen]);
  const x = SITES[i], typed = k >= x.ask.length;
  useEffect(() => {
    if (!go || typed) return;
    if (still()) { setK(x.ask.length); setS(3); return; }
    const t = setTimeout(() => setK(k + 1), /[.,]/.test(x.ask[k - 1] ?? '') ? 190 : 26);
    return () => clearTimeout(t);
  }, [go, k, typed, x]);
  useEffect(() => {
    if (!typed || s >= 3) return;
    const t = setTimeout(() => setS(s + 1), s < 0 ? 450 : 1150);
    return () => clearTimeout(t);
  }, [typed, s]);
  const tell = () => frame.current?.contentWindow?.postMessage(Math.max(0, s), '*');
  useEffect(tell, [s]);
  const pick = (n) => { setGo(true); setI(n); setK(0); setS(-1); if (box.current.getBoundingClientRect().top < -60) box.current.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }); };
  const full = s >= 2;
  return <section className="grw" id="builder" ref={box} style={{ backgroundColor: full ? x.bg : '#12151B', color: full ? x.ink : '#F1F1EF' }}><div className="bx1">
    <h2 aria-label={x.ask}><span aria-hidden="true">{x.ask.slice(0, k)}{!typed && <i className="cur" />}</span></h2>
    <div className="wn" ref={win}>{s < 0 && <div className="wt"><Mark size={40} turn color="#5B6675" /></div>}{go && <iframe key={x.id} ref={frame} data-on={s >= 0} title={`${x.name}, made from one sentence`} src={`/made/${x.id}/index.html#grow`} sandbox="allow-scripts allow-top-navigation-to-custom-protocols" onLoad={tell} />}</div>
    <div className="un"><div className="pk" role="group" aria-label="Other examples">{SITES.map((y, n) => <button key={y.id} aria-pressed={n === i} onClick={() => pick(n)}>{y.name}</button>)}</div><p role="status">{s >= 3 ? `Builder made this in ${x.s} seconds, for ${usd(WORKERS.builder.micros)}. Try it.` : typed ? 'Builder is making it' : 'One sentence is enough'}</p></div>
  </div></section>;
}

const LONG = 6, RATE = 100_000;
/** Studio: a film as wide as the page. The price runs with the picture. */
export function Film() {
  const v = useRef(null), cost = useRef(null), line = useRef(null), box = useRef(null);
  const seen = useSeen(box, 0.25);
  const [stop, setStop] = useState(false);
  const [load, setLoad] = useState(false);
  useEffect(() => { if (still()) setStop(true); const o = new IntersectionObserver(([e]) => e.isIntersecting && setLoad(true), { rootMargin: '900px' }); o.observe(box.current); return () => o.disconnect(); }, []);
  useEffect(() => {
    if (!seen || stop) { v.current.pause(); return; }
    v.current.play().catch(() => {});
    let f;
    const tick = () => {
      const at = Math.min(1, v.current.currentTime / (v.current.duration || LONG));
      cost.current.textContent = usd(Math.round(at * LONG * 10) / 10 * RATE);
      line.current.style.setProperty('--at', at);
      f = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(f);
  }, [seen, stop, load]);
  return <section className="film" id="studio" ref={box}><video ref={v} muted loop playsInline preload="none" poster="/a/real/boats.webp" src={load ? '/a/real/boats.mp4' : undefined} aria-label="Paper boats drift on dark water at dusk, with warm windows behind them" />
    <div className="ov"><h2>“Paper boats at dusk on dark water, warm windows behind them.”</h2><p className="pz"><b ref={cost} aria-hidden="true">$0.60</b><span>for six seconds, made by Studio</span></p>
      <div className="ln1"><button aria-label={stop ? 'Play the film' : 'Pause the film'} onClick={() => setStop(!stop)}><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d={stop ? 'M3 1.500l11 6.500-11 6.500z' : 'M3 2h3.500v12H3zM9.500 2H13v12H9.500z'} /></svg></button><i ref={line} /></div></div></section>;
}

/** Sales by week, as Data Analyst drew them. */
export const WEEKS = [['Oct 5', 5126], ['Oct 12', 6749], ['Oct 26', 7771], ['Nov 2', 8106], ['Nov 9', 8094], ['Nov 16', 9518], ['Nov 23', 8394]];
export const Weeks = ({ h = 210, ink = '#59616F', on = true }) => <svg viewBox={`0 0 560 ${h + 48}`} role="img" aria-label="Sales by week. The week of November 16 is the highest, at $9,518." style={{ display: 'block', width: '100%' }}>{WEEKS.map(([d, n], i) => { const x = (n / 9518) * h; return <g key={d}><rect x={i * 81} y={h + 20 - x} width="70" height={x} fill={i === 5 ? '#D07F45' : '#8FA2BC'} style={{ transform: on ? 'none' : 'scaleY(0)', transformOrigin: `0 ${h + 20}px`, transition: `transform .8s ${i * .07}s cubic-bezier(.2,.7,.2,1)` }} /><text x={i * 81 + 35} y={h + 12 - x} textAnchor="middle" fontSize="15" fill={ink}>{on && `$${n.toLocaleString('en-US')}`}</text><text x={i * 81 + 35} y={h + 43} textAnchor="middle" fontSize="15" fill={ink}>{d}</text></g>; })}</svg>;
/** What moving a two-bedroom flat from Austin to Denver costs, as Researcher found it. */
export const MOVE = [['Truck you drive', 2200, 3400], ['Moving container', 1250, 4700], ['Full-service movers', 2400, 8600]];
export const Ranges = ({ tint = '#A9C3E0' }) => <div className="rgw"><div className="rg" style={{ '--wc': tint }}>{MOVE.map(([n, a, b]) => <div key={n} style={{ display: 'contents' }}><span>{n}<em>${a.toLocaleString('en-US')} to ${b.toLocaleString('en-US')}</em></span><span className="tk1"><i style={{ left: (a / 9000) * 100 + '%', right: 100 - (b / 9000) * 100 + '%' }} /><b style={b > 6000 ? { left: `calc(${(a / 9000) * 100}% + 14px)` } : { left: `calc(${(b / 9000) * 100}% + 12px)` }}>${a.toLocaleString('en-US')} to ${b.toLocaleString('en-US')}</b></span></div>)}</div></div>;

