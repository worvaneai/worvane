'use client';
import { useEffect, useRef, useState } from 'react';
import { WORKERS } from '@/lib/workers';
import { Ic, Mark, P } from './bits';
import { Seal } from './Seal';

export const SHOWS_CSS = `
.grw{margin-top:clamp(120px,14vw,210px);padding:clamp(72px,8vw,120px) 0 clamp(64px,7vw,104px);transition:background-color 1s,color 1s}
.grw .bx1{width:min(1240px,calc(100% - 64px));margin:0 auto}
.fr .grw h2{font-size:clamp(34px,5.6vw,86px);line-height:1.02;letter-spacing:-.04em;min-height:3.06em;max-width:13.4em;text-wrap:wrap}
.grw .cur{display:inline-block;width:.06em;height:.82em;background:#F0B48C;margin-left:.06em;vertical-align:-.08em;animation:bk 1s steps(2) infinite}@keyframes bk{50%{opacity:0}}
.grw .wn{position:relative;margin-top:clamp(24px,3vw,44px);height:clamp(520px,50vw,680px);border-radius:14px;overflow:hidden;background:#1B1F27;box-shadow:0 50px 100px -30px rgba(0,0,0,.5)}.grw iframe{display:block;width:100%;height:100%;border:0;background:#fff;opacity:0;transition:opacity .5s}.grw iframe[data-on=true]{opacity:1}
.grw .wt{position:absolute;inset:0;display:grid;place-items:center;color:#A9AFBA}
.grw .un{display:flex;justify-content:space-between;align-items:center;gap:20px 32px;margin-top:22px;flex-wrap:wrap}.grw .pk{display:flex;flex-wrap:wrap;gap:4px 26px}.grw .pk button{min-height:44px;padding:0;border:0;background:none;cursor:pointer;opacity:.72;font-weight:480;border-bottom:2px solid transparent}.grw .pk button:hover{opacity:1}.grw .pk button[aria-pressed=true]{opacity:1;border-bottom-color:currentColor}
.film{position:relative;height:min(56.25vw,100svh);min-height:600px;overflow:hidden;background:#12151B;color:#F1F1EF}.film video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}.film::after{content:'';position:absolute;inset:38% 0 0;background:linear-gradient(transparent,rgba(9,11,16,.86));pointer-events:none}
.film .ov{position:absolute;z-index:1;left:0;right:0;bottom:0;padding:0 clamp(20px,4vw,60px) clamp(26px,3vw,44px);display:grid;grid-template-columns:minmax(0,1fr) auto;gap:20px 40px;align-items:end}.fr .film h2{font-size:clamp(34px,4.6vw,70px);line-height:1.03;letter-spacing:-.036em;max-width:11em}.film .pz{text-align:right}.film .pz b{display:block;font-size:clamp(54px,8.4vw,128px);font-weight:440;letter-spacing:-.055em;line-height:.9;font-variant-numeric:tabular-nums}
.film .ln1{grid-column:1/-1;display:flex;align-items:center;gap:16px}.film .ln1 button{width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.16);display:grid;place-items:center;cursor:pointer;flex:none}.film .ln1 button:hover{background:rgba(255,255,255,.28)}.film .ln1 i{position:relative;flex:1;height:2px;background:rgba(255,255,255,.28)}.film .ln1 i::after{content:'';position:absolute;inset:0;background:#F0B48C;transform-origin:0 0;transform:scaleX(var(--at,0))}
.bill{padding-top:clamp(24px,4vw,60px)}.fr .bill h2{font-size:clamp(34px,4.6vw,70px);line-height:1.03;letter-spacing:-.036em;max-width:12em}
.bill .r{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.32fr) 86px;gap:20px 40px;padding:34px 0 38px;border-top:1px solid var(--ln)}.bill .r:first-of-type{margin-top:clamp(44px,6vw,84px)}.bill .r h3{font-size:clamp(23px,2.1vw,31px);line-height:1.14;letter-spacing:-.02em}.bill .r .c{text-align:right;font-size:clamp(20px,1.7vw,25px);font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.bill .q{display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-top:1px solid var(--ln)}.bill .q:first-child{border-top:0;padding-top:4px;font-weight:580}
.bill .tot{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:24px 40px;align-items:end;border-top:2px solid var(--tx);padding-top:clamp(40px,4.4vw,64px)}.bill .tot b{display:block;font-size:clamp(88px,17.5vw,258px);line-height:.78;letter-spacing:-.07em;font-weight:440;font-variant-numeric:tabular-nums}
.sw{width:46px;height:44px;border:0;padding:0;background:none;cursor:pointer;display:flex;align-items:center;flex:none}.sw i{display:block;width:46px;height:28px;border-radius:99px;background:#A9B1BB;position:relative;transition:background .2s}.sw i::after{content:'';position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s}.sw[aria-checked=true] i{background:#3E5F8E}.sw[aria-checked=true] i::after{transform:translateX(18px)}
@media (max-width:900px){.grw .bx1{width:calc(100% - 24px)}.fr .grw h2{min-height:4.08em;padding:0 8px}.grw .wn{height:600px}.grw .un{padding:0 8px}
.film{height:88svh;min-height:560px;max-height:820px}.film video{top:-40%;height:140%;object-position:33% 50%}.film .ov{grid-template-columns:minmax(0,1fr)}.film .pz{text-align:left;display:flex;align-items:baseline;gap:14px}.film .pz b{font-size:72px}
.bill .r{grid-template-columns:minmax(0,1fr) auto;padding:26px 0 30px}.bill .r .d{grid-column:1/-1;order:3}.bill .tot{grid-template-columns:minmax(0,1fr)}.bill .tot b{order:-1;font-size:30vw;line-height:.86}}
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
  { id: 'bakery', name: 'A bakery', bg: '#F7D35E', ink: '#3A2012', ask: 'A page for my bakery. Loud, warm, and people can put a bag together.' },
  { id: 'split', name: 'A bill splitter', bg: '#1D5B45', ink: '#F4EFE2', ask: 'Something that splits a dinner bill, and looks like the bill.' },
  { id: 'planets', name: 'A quiz', bg: '#2B2A8F', ink: '#FFFFFF', ask: 'A space quiz for my class of ten-year-olds. Big buttons, big planets.' },
];
/** Builder: a sentence is typed, and the page it asks for grows below it, until its color fills the whole section. The pages are real and can be used. */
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
    <div className="un"><div className="pk" role="group" aria-label="Other examples">{SITES.map((y, n) => <button key={y.id} aria-pressed={n === i} onClick={() => pick(n)}>{y.name}</button>)}</div><p role="status">{s >= 3 ? `Done, for ${usd(WORKERS.builder.micros)}. It works, so try it.` : typed ? 'Builder is making it' : 'One sentence is enough'}</p></div>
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
  return <section className="film" id="studio" ref={box}><video ref={v} muted loop playsInline preload="none" poster="/a/boats.webp" src={load ? '/a/boats.mp4' : undefined} aria-label="Paper boats drift on dark water at dusk, with warm windows behind them" />
    <div className="ov"><h2>“Paper boats at dusk, warm windows behind them.”</h2><p className="pz"><b ref={cost} aria-hidden="true">$0.60</b><span>for six seconds from Studio</span></p>
      <div className="ln1"><button aria-label={stop ? 'Play the film' : 'Pause the film'} onClick={() => setStop(!stop)}><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d={stop ? 'M3 1.500l11 6.500-11 6.500z' : 'M3 2h3.500v12H3zM9.500 2H13v12H9.500z'} /></svg></button><i ref={line} /></div></div></section>;
}

const BARS = [5.1, 6.9, 5.95, 8, 7.6, 8.4, 9.6, 8.1];
/** What the night brought and what it cost: every result with its price, and the sum. */
export function Bill() {
  const [yes, setYes] = useState('');
  const [again, setAgain] = useState(false);
  const rows = [
    ['researcher', 'Three venues that fit', <div key="a">{[['Lake Hall', '$2,580'], ['The Foundry', '$2,900'], ['Room 12', '$1,950']].map(([a, b]) => <div className="q" key={a}><span>{a}</span><span>{b}</span></div>)}</div>],
    ['monitor', 'Tokyo fell below $600', <div key="b" style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}><img src="/a/telegram.svg" alt="Telegram" width="30" height="30" style={{ flex: 'none', marginTop: 2 }} /><p style={{ background: '#fff', borderRadius: '5px 18px 18px 18px', padding: '13px 18px', maxWidth: 400 }}>Tokyo is $588 now, down from $742. You asked for anything below $600.</p></div>],
    ['assistant', 'An hour with Dana', <div key="c"><div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}><img src="/a/googlecalendar.svg" alt="Calendar" width="30" height="30" style={{ flex: 'none', marginTop: 2 }} /><p style={{ minHeight: 50 }}>{yes === 'y' ? 'It is in your calendar, and Dana has the invite.' : yes === 'n' ? 'Nothing was added, and nobody was told.' : 'Thursday from 2 pm to 3 pm, about the contract. Nothing goes out before you say yes.'}</p></div><div style={{ display: 'flex', gap: 8, margin: '16px 0 0 44px' }}>{yes ? <button className="pl gy" style={{ height: 44 }} onClick={() => setYes('')}>Undo</button> : <><button className="pl" style={{ height: 44 }} onClick={() => setYes('y')}>Approve</button><button className="pl gy" style={{ height: 44 }} onClick={() => setYes('n')}>Reject</button></>}</div></div>],
    ['analyst', 'Week 7 was the best', <svg key="d" viewBox="0 0 480 132" role="img" aria-label="Sales by week. Week 7 is the highest, at $9,600." style={{ display: 'block', width: '100%' }}>{BARS.map((n, i) => <g key={i}><rect x={i * 60} y={106 - n * 10.4} width="52" height={n * 10.4} fill={i === 6 ? '#D07F45' : '#8FA2BC'} /><text x={i * 60 + 26} y="127" textAnchor="middle" fontSize="15" fill="#59616F">{i + 1}</text></g>)}</svg>],
    ['writer', 'The update for week 51', <p key="e" style={{ fontSize: '1.16em', lineHeight: 1.42 }}>Sales had their best week yet, and two things were finished that we had carried since October.<span className="mu" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, marginTop: 12 }}><Ic d={P.file} size={18} />Week 51 update.docx</span></p>],
  ];
  const sum = rows.reduce((n, [w]) => n + WORKERS[w].micros, 0);
  return <section className="w bill"><h2>Read it over coffee. Then look at the bill.</h2>
    {rows.map(([w, t, body]) => <div className="r" key={w}><div><h3>{t}</h3><p className="mu" style={{ marginTop: 9, display: 'flex', alignItems: 'center', gap: 9 }}><Seal id={w} size={18} color="#1A1F28" />{WORKERS[w].name}</p></div><div className="d">{body}</div><span className="c">{usd(WORKERS[w].micros)}</span></div>)}
    <div className="tot"><div><p style={{ fontSize: 'clamp(20px,1.8vw,26px)', letterSpacing: '-.014em', lineHeight: 1.3, maxWidth: 330 }}>{again ? 'for a whole month, if it runs every night.' : 'for the whole night, computers and AI included.'}</p><div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 18 }}><button className="sw" role="switch" aria-checked={again} aria-label="Run it every night" onClick={() => setAgain(!again)}><i /></button><span>Run it every night</span></div></div><b aria-live="polite">{usd(again ? sum * 30 : sum)}</b></div>
  </section>;
}
