'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AGENTS, CPU_HOUR, SIZES } from '@/lib/machines';
import { PAGE, Room } from './House';
import { End, Page, usd, useNarrow } from './Site';

const CSS = `
.cph{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);align-items:end}.fr .cph>*{padding:clamp(72px,8vw,120px) 32px clamp(36px,4vw,60px)}.fr .cph>*+*{padding-top:0}
.cap{display:flex;justify-content:space-between;gap:10px 30px;flex-wrap:wrap;padding:18px 32px;color:var(--mu);font-size:16px}
.rck{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) minmax(0,1.12fr)}.rck>label{position:relative;display:flex;flex-direction:column;cursor:pointer;padding:0 28px 34px;border-right:1px solid var(--ln);transition:background .3s;min-width:0}.rck input[type=radio]{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:pointer}.rck>label:has(:checked){background:#fff}.rck>label:has(:focus-visible){outline:2px solid #A4552A;outline-offset:-4px}.rck>label .mch{height:372px;display:flex;align-items:flex-end;justify-content:center;margin-bottom:28px}.rck>label .mch svg{width:min(100%,196px);overflow:visible}
.rck h3{display:flex;justify-content:space-between;align-items:baseline;gap:12px}.rck h3 span{font-size:17px;letter-spacing:-.01em;font-weight:500;white-space:nowrap}.rck label p{margin-top:8px}.rck label p+p{color:var(--mu);margin-top:2px;font-size:16px}
.mch .ink{fill:#F2F4F4;stroke:#1A1F28;stroke-width:1.8;stroke-linejoin:round;transition:fill .3s}.mch .th{stroke:#1A1F28;stroke-width:1.1;fill:none;stroke-linecap:round}.mch .lp{fill:#fff;stroke:#1A1F28;stroke-width:1.5;transition:fill .45s,filter .45s}label:has(:checked) .mch .ink{fill:#fff}label:has(:checked) .mch .lp{fill:#E98A4B}
.bil{background:#12151B;color:#F1F1EF;padding:34px 30px 34px;display:flex;flex-direction:column;--ln:rgba(255,255,255,.18);--mu:#A9AFBA}.bil>b{font-weight:460;font-size:clamp(58px,6vw,92px);letter-spacing:-.065em;line-height:.9;margin-top:10px}.bil label{display:flex;justify-content:space-between;margin-top:34px}.bil input[type=range]{appearance:none;width:100%;height:36px;background:none;margin:4px 0 0;cursor:pointer}.bil input::-webkit-slider-runnable-track{height:2px;background:linear-gradient(90deg,#F0B48C var(--v),rgba(255,255,255,.3) var(--v))}.bil input::-moz-range-track{height:2px;background:linear-gradient(90deg,#F0B48C var(--v),rgba(255,255,255,.3) var(--v))}.bil input::-webkit-slider-thumb{appearance:none;width:24px;height:24px;margin-top:-11px;border-radius:4px;background:#F0B48C;border:0}.bil input::-moz-range-thumb{width:24px;height:24px;border-radius:4px;background:#F0B48C;border:0}.bil small{font-size:16px;color:var(--mu);line-height:1.4;margin-top:14px}.bil .pl{margin-top:auto;height:58px;width:100%}.bil .sp{min-height:30px}
.agt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--ln)}.agt>a{display:grid;grid-template-rows:auto auto 1fr auto;padding:32px 32px 28px;min-height:300px;border-bottom:1px solid var(--ln);border-right:1px solid var(--ln);transition:background .3s;min-width:0}.agt>a:nth-child(3n){border-right:0}.agt>a:nth-last-child(-n+3){border-bottom:0}.agt img{width:44px;height:44px;margin-bottom:30px}.agt p{color:var(--mu);margin-top:10px}.agt .bt9{display:flex;justify-content:space-between;gap:16px;margin-top:24px;font-size:16px}.agt .bt9 span:last-child{color:var(--mu);text-align:right}@media (hover:hover){.agt>a:hover{background:#1B1F27}}
.agt small{font-size:16px;font-weight:400;letter-spacing:0;color:var(--mu);margin-left:9px;white-space:nowrap}
@media (max-width:1100px) and (min-width:901px){.rck{grid-template-columns:repeat(3,minmax(0,1fr))}.bil{grid-column:1/-1}.bil .pl{margin-top:30px}}
@media (max-width:900px){.cph{grid-template-columns:minmax(0,1fr)}.fr .cph>*{padding:72px 20px 16px}.fr .cph>*+*{padding:0 20px 34px}.cap{padding:16px 20px}.rck{grid-template-columns:minmax(0,1fr)}.rck>label{display:grid;grid-template-columns:78px minmax(0,1fr);gap:0 20px;align-items:center;padding:18px 20px;border-right:0;border-bottom:1px solid var(--ln)}.rck>label .mch{height:104px;margin:0;grid-row:1/4}.rck>label .mch svg{max-height:104px;width:auto;max-width:78px}.rck>label>h3{align-self:end}.rck label p{margin-top:4px;align-self:start}.bil{padding:30px 20px 34px}.bil .pl{margin-top:28px}
.agt{grid-template-columns:minmax(0,1fr)}.fr .agt>a{grid-template-columns:40px minmax(0,1fr);grid-template-rows:none;gap:0 18px;min-height:0;padding:22px 20px 22px;border-right:0;border-bottom:1px solid var(--ln)}.fr .agt>a:last-child{border-bottom:0}.agt img{width:34px;height:34px;margin:2px 0 0;grid-row:1/4}.agt p{margin-top:6px}.agt .bt9{margin-top:14px}}`;

/** A cabinet with one drawer for every two processors, and a lamp for each. */
function Cabinet({ cpus }) {
  const n = cpus / 2, h = 62, H = n * h + 34;
  return <svg viewBox={`-2 -14 200 ${H + 16}`} aria-hidden="true"><path className="ink" d={`M0 0L16-12H196V${H - 26}L180 ${H - 12}z`} /><path className="ink" d={`M180 0L196-12V${H - 26}L180 ${H - 12}z`} /><path className="ink" d={`M0 0H180V${H - 12}H0z`} />{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(10 ${10 + i * h})`}><path className="ink" d="M0 0H160V52H0z" /><circle className="lp" cx="18" cy="26" r="6.500" /><circle className="lp" cx="38" cy="26" r="6.500" />{[0, 1, 2, 3, 4].map((k) => <path key={k} className="th" d={`M62 ${12 + k * 7}H146`} />)}</g>)}<path className="ink" d={`M14 ${H - 12}h22v10H14zM144 ${H - 12}h22v10h-22z`} /></svg>;
}
/** What was really typed, and what came back. */
const SAID = [['nproc', '2'], ['echo keep > note.txt'], null, ['nproc', '8'], ['cat note.txt', 'keep']];
const LONG = 86;
function Session() {
  const [t, setT] = useState(LONG);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setT(0);
    const i = setInterval(() => document.hidden || setT((x) => (x > LONG + 60 ? 0 : x + 1)), 90);
    return () => clearInterval(i);
  }, []);
  // Each line is typed, its answer comes at once, and then there is a short wait.
  let at = 6, y = 0, big = false, off = false; const rows = [];
  for (const s of SAID) {
    if (!s) { if (t >= at && t < at + 16) off = true; if (t >= at + 16) { big = true; rows.length = 0; y = 0; } at += 22; continue; }
    const [say, back] = s;
    if (t >= at) { rows.push([say.slice(0, t - at), y, '#F1F1EF']); y += 24; }
    at += say.length + 3;
    if (back && t >= at) { rows.push([back, y, '#F0B48C']); y += 24; }
    if (back) at += 5;
  }
  return <svg {...PAGE}><path fill="#0E1116" d="M0-20h320v220H0z" />{off ? <text x="160" y="94" fontSize="15" textAnchor="middle" fill="#77808E">Off</text> : <><text x="18" y="31" fontSize="13" fill="#8C94A1">{big ? 'Large, 16 GB' : 'Small, 4 GB'}</text><path d="M0 44h320" stroke="#2A303B" />{rows.map(([s, b, c], i) => <text key={i} x="18" y={70 + b} fontSize="15.500" fill={c} style={{ fontFamily: 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace' }}>{c === '#F1F1EF' ? '$ ' : ''}{s}</text>)}</>}</svg>;
}
const List = ({ t, x }) => <div><h3>{t}</h3><ul className="ls">{x.map((y) => <li key={y}>{y}</li>)}</ul></div>;

export function Computers({ signedIn }) {
  const m = useNarrow(), [size, setSize] = useState('small'), [h, setH] = useState(4), z = SIZES[size], month = Math.round((z.hour * h * 30) / 1e4) / 100;
  const to = (o) => '/app/computer?' + new URLSearchParams({ size, ...o });
  return <Page signedIn={signedIn} at="/computers" css={CSS}>
    <section className="rl1 cph"><h1>Close the laptop,<br /><span className="it">it keeps going</span></h1><p className="lead">A cloud computer of your own, with the agent you like to work with. Tell it to stay on, and it works through the night. You pay only while it is on.</p></section>
    <section className="bt"><Room id="builder" eager ratio={m ? 1.06 : 2.35} fill={m ? .72 : .33} up={m ? .5 : .54} label="Your computer"><Session /></Room><div className="rl1 cap"><span>A real one, on December 24, 2026: made as Small, switched off, back on as Large. The note is still there.</span></div></section>
    <div className="day"><section className="bt"><div className="rl1"><div className="ttl"><h2>Two lamps or eight,<br /><span className="it">you choose</span></h2><p className="lead" style={{ marginTop: 22 }}>Each lamp is a processor. Choose again every time you switch it on.</p></div>
      <div className="rck bt" role="radiogroup" aria-label="Size">{Object.entries(SIZES).map(([k, s]) => <label key={k}><input type="radio" name="size" value={k} checked={size === k} onChange={() => setSize(k)} /><div className="mch"><Cabinet cpus={s.cpus} /></div><h3>{s.name}<span>{usd(s.hour)} an hour</span></h3><p>{s.cpus} processors, {s.gb} GB of memory</p><p>{s.for}</p></label>)}
        <div className="bil"><span>A month of {z.name}</span><b aria-live="polite">${month < 100 ? month.toFixed(2) : Math.round(month)}</b><label htmlFor="hrs"><span>Hours a day it is on</span><span>{h === 24 ? 'All day' : h}</span></label><input id="hrs" type="range" min="1" max="24" value={h} onChange={(e) => setH(+e.target.value)} style={{ '--v': ((h - 1) / 23) * 100 + '%' }} /><small>Work comes on top: {usd(CPU_HOUR)} for each hour a processor is busy. While an agent waits for its model, they mostly are not.</small><span className="sp" /><Link className="pl" href={to({})}>Make this computer</Link></div></div></div></section></div>
    <section className="bt"><div className="rl1"><div className="ttl g2" style={{ gap: 0, alignItems: 'end' }}><h2 style={{ padding: 0 }}>Six agents,<br /><span className="it">one press each</span></h2><p className="lead" style={{ border: 0, padding: 0 }}>Sign in with your own account. What an agent uses is billed there, and we add nothing to it.</p></div>
      <div className="agt">{AGENTS.map((a) => <Link key={a.id} href={to({ open: a.id })}><img src={`/a/agents/${a.id}.svg`} alt="" /><h3>{a.name}<small>{a.by}</small></h3><p>{a.does}</p><div className="bt9"><span className="u1">Open it</span><span>{a.first ? `Ready in ${a.first}` : 'Already installed'}</span></div></Link>)}</div></div></section>
    <div className="day"><section className="bt"><div className="rl1 g2"><List t="What stays" x={['Your files, the programs you installed and what you are signed in to.', 'The browser on it, with your sign-ins. Your workers may use it when you say so.', 'Agents that still run. Close the page, come back on your phone, and read on.', 'All of it when you change the size, up or down.']} /><List t="Good to know" x={['It switches off 30 minutes after you leave. Choose Keep it on for an agent that should always answer.', 'One that is always on starts again once a day, and running programs end then.', 'It has no graphics card, so it is not for running large models on it.', 'After 30 days without being switched on, it is deleted.', 'The free $1 does not cover it. Add $5 first, and take out what you do not use.']} /></div></section>
      <div className="bt"><End to="/app/computer" label="Make my computer" more="overnight">Leave it working</End></div></div>
  </Page>;
}
