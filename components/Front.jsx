'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { WORKERS } from '@/lib/workers';
import { Mark } from './bits';

/* The page is one night: it starts before dawn and ends in the morning, while the work gets done. */
const CSS = `
html{scroll-behavior:smooth}body{margin:0}
.fr{--bg:#12151B;--tx:#F1F1EF;--mu:#A9AFBA;--ln:rgba(255,255,255,.17);--pan:#1B1F27;font-family:Hanken,system-ui,sans-serif;font-size:18px;line-height:1.4;letter-spacing:.002em;color:var(--tx);background:var(--bg);transition:background-color .8s,color .8s;overflow:clip;-webkit-font-smoothing:antialiased}
.fr.day{--bg:#F2F4F4;--tx:#1A1F28;--mu:#59616F;--ln:rgba(20,26,36,.17);--pan:#fff}
.fr *{box-sizing:border-box}.fr p,.fr h1,.fr h2,.fr h3,.fr ul,.fr dl,.fr dd{margin:0;padding:0}.fr ul{list-style:none}.fr a{color:inherit;text-decoration:none}.fr button,.fr input{font:inherit;color:inherit;letter-spacing:inherit}.fr p{text-wrap:pretty}
.fr :focus-visible{outline:2px solid #F0B48C;outline-offset:3px}
.fr h1,.fr h2,.fr h3{font-weight:480;text-wrap:balance}
.fr h1{font-size:clamp(50px,8.6vw,136px);line-height:.98;letter-spacing:-.042em}
.fr .big{font-size:clamp(34px,4vw,60px);line-height:1.08;letter-spacing:-.028em;text-align:center}
.fr .mid{font-size:clamp(28px,2.65vw,40px);line-height:1.14;letter-spacing:-.02em}
.fr .sm{font-size:clamp(23px,1.75vw,27px);line-height:1.2;letter-spacing:-.012em}
.mu{color:var(--mu)}
.w{max-width:1072px;margin-inline:auto;padding-inline:24px}
.nv{position:sticky;top:0;z-index:20;height:72px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding-inline:32px;font-size:16px;background:color-mix(in srgb,var(--bg) 90%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);transition:background-color .8s;margin-bottom:-72px}
.nv.up{background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none}
.nv ul{display:flex;gap:40px}.nv li a:hover,.lk a:hover{color:var(--mu)}
.pl{display:inline-flex;align-items:center;justify-content:center;height:52px;padding:0 24px;border:0;border-radius:99px;background:#F0B48C;color:#1D130C!important;font-weight:560!important;cursor:pointer;white-space:nowrap;transition:background .2s}.pl:hover{background:#F7C8A8}
.pl.o{background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.26);color:var(--tx)!important;font-weight:480!important;backdrop-filter:blur(8px)}.pl.o:hover{background:rgba(255,255,255,.18)}
.hero{--tx:#F1F1EF;--mu:#A9AFBA;color:#F1F1EF;position:relative;height:max(760px,100svh);max-height:1120px;text-align:center;background:#12151B}
.hero .im{position:absolute;inset:0;overflow:hidden}.hero .im::after{content:'';position:absolute;inset:auto 0 0;height:32%;background:linear-gradient(rgba(18,21,27,0),#12151B 92%)}.hero .im>div{position:absolute;left:50%;bottom:-25%;width:max(100%,calc(max(760px,100svh)*1.6364),1300px);max-width:none;aspect-ratio:2880/1760;transform:translateX(-50%);background:url(/a/night.webp) center/100% 100%}
.rt{position:absolute;transform:translate(-50%,-50%)}.hero .rt{filter:brightness(.56) sepia(.16)}.end .rt{filter:brightness(1.02);opacity:.94}.rt img{display:block;width:100%;animation:sp 14s linear infinite}@keyframes sp{to{transform:rotate(360deg)}}.trn{animation:tn 1.8s cubic-bezier(.6,0,.2,1) infinite;transform-origin:48px 48px}@keyframes tn{0%,10%{transform:rotate(0)}90%,100%{transform:rotate(360deg)}}
.hero .tx{position:relative;padding:clamp(128px,17.5svh,205px) 20px 0}
.hero .sb{text-wrap:balance;font-size:clamp(18px,1.6vw,23px);line-height:1.32;margin-top:clamp(20px,2.6svh,30px)!important}
.go{display:flex;justify-content:center;gap:10px;margin-top:clamp(26px,3.8svh,42px)}
.go .in{display:flex;align-items:center;width:470px;height:60px;border-radius:99px;padding:0 4px 0 26px;background:rgba(22,26,34,.62);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}.go input{flex:1;min-width:0;border:0;background:transparent;height:100%;outline:none}.go input::placeholder{color:#C6CAD2;opacity:1}.go .in:focus-within{box-shadow:inset 0 0 0 2px #F0B48C}.go .pl.o{height:60px}
.team{display:grid;grid-template-columns:minmax(0,470px) minmax(0,1fr);gap:clamp(56px,10vw,150px);padding:clamp(120px,14vw,210px) 0 0 max(24px,calc((100vw - 1140px)/2));align-items:center}
.ac{margin-top:clamp(40px,5vw,76px)!important}.ac li{border-top:1px solid var(--ln);position:relative}.ac li[data-on=true]{border-top-color:var(--tx)}.ac li[data-on=true]::before{content:'';position:absolute;left:-19px;top:21px;width:8px;height:8px;border-radius:50%;background:#F0B48C}
.ac button{display:flex;justify-content:space-between;width:100%;min-height:50px;align-items:center;padding:0;border:0;background:transparent;text-align:left;cursor:pointer;color:var(--mu);font-weight:480}.ac button:hover,.ac [data-on=true] button{color:var(--tx)}
.ac .bd{display:grid;grid-template-rows:0fr;transition:grid-template-rows .35s}.ac .bd>p{overflow:hidden;color:var(--mu);padding-right:12%}.ac [data-on=true] .bd{grid-template-rows:1fr}.ac [data-on=true] .bd>p{padding-bottom:26px}
.pan{height:680px;border-radius:14px 0 0 14px;background:var(--pan);padding:44px 0 0 44px;overflow:hidden;position:relative;-webkit-mask-image:linear-gradient(90deg,#000 74%,transparent),linear-gradient(#000 78%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,#000 74%,transparent),linear-gradient(#000 78%,transparent);mask-composite:intersect}
.pan .ct{width:640px;animation:fd .5s}@keyframes fd{from{opacity:0}}
.pan .ti{font-size:32px;letter-spacing:-.02em;font-weight:440;line-height:1.15}
.rw{display:grid;border-top:1px solid var(--ln);align-items:center;min-height:62px;column-gap:16px}
.st{padding-top:clamp(150px,17vw,260px);text-align:center}
.pr{display:flex;justify-content:space-between;gap:20px;margin-top:clamp(46px,5vw,78px)!important;text-align:left}.pr li{font-size:19px}.pr b{display:block;font-weight:440;font-size:clamp(30px,3vw,44px);letter-spacing:-.03em;line-height:1.1}
.wat{margin-top:clamp(130px,14vw,220px)}
.scr{position:relative;height:610px;border-radius:14px;overflow:hidden;background:#333A45 url(/a/night.webp) 58% 44%/190%}
.scr .win{position:absolute;left:50%;top:86px;width:min(780px,86%);transform:translateX(-50%);background:#fff;color:#1A1F28;border-radius:12px 12px 0 0;box-shadow:0 40px 90px rgba(0,0,0,.55);height:620px;outline:3px solid transparent;transition:outline-color .25s}.scr .win[data-m=true]{outline-color:#F0B48C}
.scr .br{display:flex;align-items:center;justify-content:space-between;height:60px;padding:0 10px 0 24px;border-bottom:1px solid #E2E5E9;color:#59616F;font-size:16px}
.fl{display:block;color:#59616F;font-size:16px;margin-top:22px}.fl span{display:flex;align-items:center;margin-top:7px;height:56px;border-radius:9px;box-shadow:inset 0 0 0 1px #CFD4DB;padding:0 18px;color:#1A1F28;font-size:19px;white-space:nowrap;overflow:hidden}.fl[data-n=true] span{box-shadow:inset 0 0 0 2px #3E5F8E}
.cap{margin-top:16px!important}.cap b,.fr dt{display:block;font-weight:580;font-size:18px;color:var(--tx)}
.sec{padding-top:clamp(130px,14vw,220px)}
.gr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:50px 32px;margin-top:44px}
.tl{position:relative;height:328px;border-radius:12px;overflow:hidden;color:#1A1F28}.tl::after,.tall::after{content:'';position:absolute;inset:0;background:url(/a/grain.png);pointer-events:none}
.fog{background:#DDE1E1}.blu{background:#C9D6DC}.slt{background:#2C333E;color:#F1F1EF}.snd{background:#E6D9CE}
.crd{position:absolute;z-index:1;background:#fff;border-radius:14px;box-shadow:0 22px 60px -8px rgba(38,48,66,.42)}
.spl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px;align-items:stretch}.tall{position:relative;height:620px;border-radius:12px;overflow:hidden;background:#2C333E}.spl>div:last-child{display:flex;flex-direction:column;justify-content:space-between;padding-left:18px}
.nm{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px;margin-top:clamp(50px,6vw,90px)}.nm b{display:block;font-weight:440;font-size:clamp(38px,4.4vw,64px);letter-spacing:-.035em;line-height:1.05}.nm p{color:var(--mu);margin-top:8px}
.end{position:relative;margin-top:clamp(130px,14vw,220px);height:max(720px,92svh);max-height:1000px;color:#1A1F28;text-align:center;overflow:hidden;padding-top:clamp(90px,15svh,160px)}.end::before{content:'';position:absolute;inset:0 0 auto;height:240px;background:linear-gradient(#F2F4F4,rgba(242,244,244,0))}.end>*{position:relative}.end .im{position:absolute;inset:0}.end .im>div{position:absolute;left:50%;bottom:0;width:max(100%,calc(max(720px,92svh)*2.5043));aspect-ratio:2880/1150;transform:translateX(-50%);background:url(/a/morning.webp) center/100% 100%}.end::before{z-index:1}.end h2,.end h2+div{z-index:2}.ph{display:none}.end h2{font-size:clamp(44px,7vw,108px);line-height:1;letter-spacing:-.04em}
.ft{display:grid;grid-template-columns:1.6fr repeat(3,1fr);gap:32px;padding-block:64px 72px;font-size:16px}.lk{display:grid;gap:10px;align-content:start}.lk span{color:var(--mu)}
@media (max-width:900px){.fr{font-size:17px}.nv{padding-inline:20px;grid-template-columns:1fr auto;height:66px;margin-bottom:-66px}.nv nav,.nv .li{display:none}.w{padding-inline:20px}
.hero{height:max(700px,100svh);max-height:900px}.hero .im>div{width:max(100%,calc(max(700px,100svh)*.78));aspect-ratio:1460/1640;bottom:-9%;background-image:url(/a/night-p.webp)}.lg{display:none}.ph{display:block}.hero .tx{padding-top:clamp(112px,15.5svh,150px)}.fr h1{font-size:clamp(42px,13.4vw,92px)}.hero br.d{display:none}
.go{flex-direction:column;align-items:center}.go .in{width:100%;max-width:440px}.go .pl.o{display:none}
.team{grid-template-columns:minmax(0,1fr);gap:44px;padding:120px 0 0 20px}.team>div:first-child{padding-right:20px}.ac li[data-on=true]::before{left:-14px}.pan{height:540px;padding:28px 0 0 24px;-webkit-mask-image:linear-gradient(90deg,#000 86%,transparent),linear-gradient(#000 80%,transparent);mask-image:linear-gradient(90deg,#000 86%,transparent),linear-gradient(#000 80%,transparent)}.pan .ct{width:520px}.pan .ti{font-size:27px}
.pr{display:grid;grid-template-columns:1fr 1fr;gap:30px 20px}.scr{height:560px;margin-inline:-8px;background-size:auto 150%}.scr .win{top:44px;width:calc(100% - 32px)}.scr .br .u{display:none}
.gr{grid-template-columns:minmax(0,1fr);gap:42px}.tl{height:300px}.spl{grid-template-columns:minmax(0,1fr)}.tall{height:440px}.spl>div:last-child{padding-left:0}.nm{grid-template-columns:1fr 1fr;row-gap:40px}.end{height:680px}.end .im>div{width:max(100%,652px);aspect-ratio:1200/1150;background-image:url(/a/morning-p.webp)}.end .im>div{width:max(100%,710px)}.ft{grid-template-columns:1fr 1fr}.ft>div:first-child{grid-column:1/-1}}
@media (prefers-reduced-motion:reduce){.rt img,.pan .ct,.trn{animation:none}.fr,.nv,.ac .bd{transition:none}html{scroll-behavior:auto}}
`;
const usd = (m) => '$' + (m / 1e6).toFixed(2);
const ORDER = ['researcher', 'analyst', 'monitor', 'assistant', 'writer'];
const WHAT = {
  researcher: 'Reads the sources, checks them against each other, and gives you one answer with the links.', analyst: 'Takes a messy sheet, fixes what is broken, tells you what it changed, and draws the chart.',
  monitor: 'Keeps an eye on a page, a coin or a wallet, and writes to you when something happens.', assistant: 'Works in your calendar, sheets, notes and code. Email comes later.', writer: 'Turns rough notes into a page that sounds like you, saved as a document.',
};
/** Which worker fits what was typed. It can still be changed before the task starts. */
const guess = (t) => (/\b(tell me|let me know|watch|alert|notify)\b/i.test(t) ? 'monitor' : /\b(sheet|chart|csv|excel|spreadsheet)\b/i.test(t) ? 'analyst' : /\b(calendar|meeting|invite|schedule|notion|github)\b/i.test(t) ? 'assistant' : /\b(write|rewrite|draft|notes|letter)\b/i.test(t) ? 'writer' : 'researcher');

function Panel({ w }) {
  const muted = { color: 'var(--mu)' }, col = (c) => ({ gridTemplateColumns: c });
  if (w === 'researcher') return <><p className="ti">Chicago to Tokyo in March</p><p style={{ ...muted, marginTop: 8 }}>March 12 fits best. Nonstop, one bag included.</p>
    <div style={{ marginTop: 34 }}><div className="rw" style={{ ...col('110px 230px 90px 1fr'), border: 0, minHeight: 34, fontSize: 15, ...muted }}><span>Leaves</span><span>Flight</span><span>Fare</span><span>Bag</span></div>{[['March 12', 'Nonstop, 13h 05m', '$812', 'One'], ['March 14', 'Nonstop, 13h 20m', '$867', 'None'], ['March 9', 'Nonstop, 13h 10m', '$894', 'None'], ['March 10', 'One stop, 24h', '$738', 'One'], ['March 17', 'One stop, 19h', '$779', 'None']].map((r, i) => <div key={r[0]} className="rw" style={{ ...col('110px 230px 90px 1fr'), fontWeight: i ? 420 : 600 }}>{r.map((c, j) => <span key={j} style={i ? { color: j === 2 ? 'var(--tx)' : 'var(--mu)' } : undefined}>{c}</span>)}</div>)}</div></>;
  if (w === 'analyst') { const v = [5.1, 6.9, 5.95, 8, 7.6, 8.4, 9.6, 8.1]; return <><p className="ti">Sales by week</p><p style={{ ...muted, marginTop: 8 }}>Week 7 was the best so far, at $9,600.</p>
    <svg viewBox="0 0 620 400" style={{ display: 'block', width: 620, marginTop: 34 }} aria-hidden="true">{[0, 5, 10].map((y) => <g key={y}><line x1="48" x2="620" y1={350 - y * 32} y2={350 - y * 32} stroke="var(--ln)" /><text x="0" y={355 - y * 32} fontSize="15" fill="var(--mu)">{y ? `$${y}k` : '$0'}</text></g>)}{v.map((n, i) => <g key={i}><rect x={62 + i * 70} y={350 - n * 32} width="44" height={n * 32} rx="3" fill={i === 6 ? '#F0B48C' : '#6F86A6'} opacity={i === 2 ? .45 : 1} /><text x={84 + i * 70} y="378" fontSize="15" fill="var(--mu)" textAnchor="middle">{i + 1}</text></g>)}</svg><p style={{ ...muted, marginTop: 14 }}>Week 3 was empty. I filled it with the median.</p></>; }
  if (w === 'monitor') return <><p className="ti">It is $588 now, down from $742</p><p style={{ ...muted, marginTop: 8 }}>You asked to hear about anything below $600.</p>
    <svg viewBox="0 0 620 330" style={{ display: 'block', width: 620, marginTop: 44 }} aria-hidden="true"><defs><linearGradient id="fall" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#6F86A6" stopOpacity=".42" /><stop offset="1" stopColor="#6F86A6" stopOpacity="0" /></linearGradient></defs><path d="M0 74H66V58H140V88H204V70H270V98H330V84H372V132H420V226H620V330H0Z" fill="url(#fall)" /><path d="M0 74H66V58H140V88H204V70H270V98H330V84H372V132H420V226H620" fill="none" stroke="#A9BCD4" strokeWidth="2.5" /><line x1="0" x2="620" y1="206" y2="206" stroke="#F0B48C" strokeDasharray="3 7" /><circle cx="432" cy="226" r="6" fill="#F0B48C" /><text x="0" y="196" fontSize="16" fill="#F0B48C">$600</text></svg><p style={{ ...muted, marginTop: 8 }}>Seen at 02:10. One message sent to Telegram.</p></>;
  if (w === 'assistant') return <><p className="ti">Thursday has the most room</p><p style={{ ...muted, marginTop: 8 }}>Found four openings of two hours or more.</p>
    <div style={{ marginTop: 34 }}>{[['Thursday', '2 pm to 5 pm', 'All clear'], ['Tuesday', '9 am to 11 am', 'Before a call'], ['Wednesday', '3 pm to 5 pm', 'End of the day'], ['Friday', '10 am to noon', 'Before lunch']].map((r, i) => <div key={r[0]} className="rw" style={{ ...col('150px 190px 1fr'), minHeight: 70, fontWeight: i ? 420 : 600 }}>{r.map((c) => <span key={c} style={i ? muted : undefined}>{c}</span>)}</div>)}</div><div style={{ marginTop: 22, width: 440, borderRadius: 12, background: 'rgba(255,255,255,.07)', padding: 20 }}>Invite Dana for Thursday at 2 pm?<div style={{ display: 'flex', gap: 8, marginTop: 14, fontSize: 16 }}><span style={{ background: '#F0B48C', color: '#1D130C', borderRadius: 99, padding: '7px 17px', fontWeight: 560 }}>Approve</span><span style={{ boxShadow: 'inset 0 0 0 1px var(--ln)', borderRadius: 99, padding: '7px 17px' }}>Reject</span></div></div></>;
  return <><p className="ti">Week 51</p><p style={{ marginTop: 14, fontSize: 20, lineHeight: 1.45, width: 500 }}>Sales had their best week yet, and two things were finished that we had carried since October.</p><div style={{ marginTop: 28 }}>{[['Done', 'The contract with Halden is ready to sign.'], ['Next', 'The photo shoot is on Tuesday, nine to one.'], ['Open', 'Who picks the final pictures.']].map(([a, b]) => <div key={a} className="rw" style={{ ...col('90px 1fr'), minHeight: 72 }}><b style={{ fontWeight: 600 }}>{a}</b><span style={muted}>{b}</span></div>)}</div><p style={{ ...muted, marginTop: 26 }}>Saved as a Word file. Nothing added that is not in your notes.</p></>;
}

const HUBS = [[19.605, 50.922, 7.308], [11.141, 57.031, 12.074], [54.163, 46.902, 3.857], [56.612, 46.612, 5.049], [63.301, 45.136, 6.773], [74.974, 44.076, 9.135], [90.13, 41.849, 12.287]];
/** The turbines' blades, placed on a crop of the scene. The whole scene is 2880 by 2000. */
const Blades = ({ at: [x, y, w, h], on }) => HUBS.map(([a, b, c], i) => { const l = (a * 28.8 - x) / w; return l < -.05 || l > 1.05 ? null : <span key={i} className={'rt ' + on} style={{ left: l * 100 + '%', top: ((b * 20 - y) / h) * 100 + '%', width: ((c * 28.8) / w) * 100 + '%' }}><img src="/a/rotor.svg" alt="" style={{ animationDelay: `-${i * 2.3}s`, animationDuration: 12 + (i % 3) * 2 + 's' }} /></span>; });

const FORM = ['Large room, 4th floor', 'Thursday, 2 pm to 4 pm', 'Dana, Marcus and Priya'];
const FROM = FORM.map((_, i) => FORM.slice(0, i).join('').length);
function Screen() {
  const [k, setK] = useState(34);
  const [mine, setMine] = useState(false);
  const box = useRef(null), held = useRef(false);
  held.current = mine;
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let on = false;
    const o = new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { threshold: 0.3 });
    o.observe(box.current);
    const t = setInterval(() => on && !held.current && setK((x) => (x > 108 ? 0 : x + 1)), 100);
    return () => { clearInterval(t); o.disconnect(); };
  }, []);
  const v = FORM.map((x, i) => x.slice(0, Math.max(0, k - FROM[i]))), now = v.findIndex((x, i) => x.length < FORM[i].length);
  return <div className="scr" ref={box}><div className="win" data-m={mine}><div className="br"><span className="u">rooms.example/book</span><span>{mine ? 'You have the mouse' : 'Assistant is typing'}</span><button className="pl" style={{ height: 42, fontSize: 16, padding: '0 18px' }} onClick={() => setMine(!mine)}>{mine ? 'Hand back' : 'Take over'}</button></div>
    <div style={{ padding: 'clamp(24px,4vw,48px) clamp(20px,6vw,72px)' }}><p style={{ fontSize: 30, letterSpacing: '-.02em', fontWeight: 480 }}>Book a meeting room</p>{['Room', 'When', 'Who is coming'].map((l, i) => <div key={l} className="fl" data-n={i === now && !mine}>{l}<span>{v[i]}</span></div>)}</div></div></div>;
}

const Q = ['M46 46H6A40 40 0 0 1 46 6Z', 'M50 6H90V46A40 40 0 0 1 50 6Z', 'M50 50H90A40 40 0 0 1 50 90Z', 'M46 50V90A40 40 0 0 1 6 50Z'];
/** The four pieces of the logo, lit from one side. */
const Turned = ({ id, box, done }) => <svg viewBox={box} preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}><defs>
  {[[0, 0, 1, 1], [1, 0, 0, 1], [1, 1, 0, 0], [0, 1, 1, 0]].map(([a, b, c, d], i) => <linearGradient key={i} id={id + i} x1={a} y1={b} x2={c} y2={d}><stop stopColor={i === 1 ? '#F6CDB0' : '#D3DFE6'} stopOpacity=".95" /><stop offset=".55" stopColor={i === 1 ? '#C98F6C' : '#7F93A6'} stopOpacity=".45" /><stop offset="1" stopColor="#2C333E" stopOpacity=".05" /></linearGradient>)}<filter id={id + 'b'} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7" /></filter></defs>
  {Q.map((d, i) => { const p = i === 1 && done ? 'M50 6A40 40 0 0 1 90 46H50Z' : d; return <g key={i}><path d={p} fill={`url(#${id + i})`} filter={`url(#${id}b)`} opacity=".9" /><path d={p} fill={`url(#${id + i})`} /></g>; })}</svg>;

const MORE = [['Your files and sign-ins stay', 'Switch on a cloud computer of your own. What you save there is still there tomorrow. It costs $0.12 an hour while it is on, plus $0.17 per processor hour at work.'], ['Claude Code and Codex are installed', 'Open one and sign in with your own account. Leave it working and come back later.'], ['Your apps, when you allow it', 'Calendar, Sheets, Notion and GitHub. Connect one, choose who may use it, and switch it off any time.'], ['A worker of your own', 'Describe a job in plain words and choose what it may use. It is ready at once, for $0.08 a task.']];
function Accordion({ items, at, set }) {
  return <ul className="ac">{items.map(([t, d, r], i) => <li key={t} data-on={i === at}><button onClick={() => set(i)} aria-expanded={i === at}><span>{t}</span>{r && <span>{r}</span>}</button><div className="bd"><p>{d}</p></div></li>)}</ul>;
}

export function Front({ signedIn, free }) {
  const go = useRouter();
  const [at, setAt] = useState(0);
  const [more, setMore] = useState(0);
  const [text, setText] = useState('');
  const [day, setDay] = useState(false);
  const [up, setUp] = useState(true);
  const [yes, setYes] = useState('');
  const turn = useRef(null);
  useEffect(() => {
    const f = () => { setUp(scrollY < 40); setDay(turn.current.getBoundingClientRect().top < innerHeight * 0.62); };
    f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f);
    return () => { removeEventListener('scroll', f); removeEventListener('resize', f); };
  }, []);
  const door = signedIn ? '/app' : '/sign-in';
  const start = (e) => { e.preventDefault(); const t = text.trim(); if (t) try { sessionStorage.setItem('ask', JSON.stringify({ w: guess(t), text: t })); } catch {} go.push(door); };
  return <div className={day ? 'fr day' : 'fr'}><style dangerouslySetInnerHTML={{ __html: CSS }} />
    <header className={up ? 'nv up' : 'nv'}><Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 11, fontSize: 20, fontWeight: 560, letterSpacing: '-.01em', justifySelf: 'start', minHeight: 44 }}><Mark size={24} color="currentColor" />Worvane</Link>
      <nav aria-label="Main"><ul><li><a href="#workers">Workers</a></li><li><a href="#watch">How it works</a></li><li><a href="#price">Pricing</a></li><li><Link href="/help">Help</Link></li></ul></nav>
      <div style={{ justifySelf: 'end', display: 'flex', alignItems: 'center', gap: 26 }}>{!signedIn && <Link className="li" href="/sign-in">Sign in</Link>}<Link className="pl" href={door} style={{ height: 42, padding: '0 19px' }}>{signedIn ? 'Open Worvane' : 'Get started'}</Link></div></header>
    <main>
      <section className="hero"><div className="im" aria-hidden="true"><div><Blades at={[0, 0, 2880, 1760]} on="lg" /><Blades at={[1180, 120, 1460, 1640]} on="ph" /></div></div>
        <div className="tx"><h1>Hire AI workers<br />by the task</h1><p className="sb">You see the price before anything starts.<br /> They work on their own computers, day and night.</p>
          <form className="go" onSubmit={start}><div className="in"><input aria-label="Your task" placeholder="Describe a task" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} /><button className="pl" type="submit">{free ? 'Try one free' : 'Get started'}</button></div><a className="pl o" href="#watch">Watch one work</a></form></div></section>

      <section className="team" id="workers"><div><h2 className="sm">Five workers are ready now.<br />Each has a price, not a plan.</h2><Accordion items={ORDER.map((id) => [WORKERS[id].name, WHAT[id], usd(WORKERS[id].micros) + (id === 'monitor' ? ' a day' : '')])} at={at} set={setAt} /></div>
        <div className="pan"><div className="ct" key={at}><Panel w={ORDER[at]} /></div></div></section>

      <section className="w wat" id="watch"><h2 className="big">Watch every step,<br />or take the mouse</h2><p className="mu" style={{ textAlign: 'center', maxWidth: 560, margin: '22px auto 54px' }}>You see the worker’s screen live. Step in for a sign-in or a choice, then hand it back.</p><Screen /></section>

      <div ref={turn} />
      <section className="w sec"><div style={{ borderTop: '1px solid var(--ln)', paddingTop: 26 }}><h2 className="mid" style={{ maxWidth: 620 }}>Ask in the evening. Read the answer over coffee.</h2></div>
        <div className="gr">
          <div><div className="tl fog"><div className="crd" style={{ left: '50%', top: 48, transform: 'translateX(-50%)', width: 'min(380px,88%)', padding: 26, zIndex: 1 }}><div style={{ display: 'flex', gap: 12, alignItems: 'center', fontWeight: 580, fontSize: 19 }}><img src="/a/googlecalendar.svg" alt="" width="26" height="26" />{yes === 'y' ? 'Approved' : yes === 'n' ? 'Rejected' : 'Add this event?'}</div><p style={{ margin: '12px 0 18px', color: '#59616F', minHeight: 75 }}>{yes === 'y' ? 'It is in your calendar, and Dana has the invite.' : yes === 'n' ? 'Nothing was added, and nobody was told.' : 'Contract review, Thursday from 2 pm to 4 pm. Dana Reyes gets an invite.'}</p>
            {yes ? <button className="pl" style={{ height: 44, background: '#E8EBEC' }} onClick={() => setYes('')}>Undo</button> : <div style={{ display: 'flex', gap: 8 }}><button className="pl" style={{ height: 44 }} onClick={() => setYes('y')}>Approve</button><button className="pl" style={{ height: 44, background: '#E8EBEC' }} onClick={() => setYes('n')}>Reject</button></div>}</div></div>
            <p className="cap mu"><b>It asks before it acts</b>Reading and drafting it does alone. Sending, adding and changing wait until you have seen the exact words.</p></div>
          <div><div className="tl blu"><div className="crd" style={{ left: 44, top: 60, width: '110%', padding: '24px 26px', borderRadius: '22px 0 0 6px' }}><div style={{ display: 'flex', alignItems: 'center', gap: 11 }}><img src="/a/telegram.svg" alt="" width="26" height="26" /><span style={{ fontWeight: 580 }}>Worvane</span><span style={{ color: '#59616F', fontSize: 16 }}>02:10</span></div><p style={{ fontSize: 'clamp(21px,2vw,25px)', letterSpacing: '-.012em', lineHeight: 1.3, marginTop: 14, maxWidth: 'min(330px,64vw)' }}>Tokyo is $588 now, down from $742. You asked for anything below $600.</p></div></div>
            <p className="cap mu"><b>It writes to you first</b>Alerts, answers and approvals reach you in Telegram or Discord, only when something needs you.</p></div>
          <div><div className="tl slt"><div style={{ position: 'absolute', left: 44, top: 46, right: 0 }}><p style={{ fontSize: 24, letterSpacing: '-.015em', marginBottom: 18 }}>Five shops compared</p>{[['Prices and plans', 2], ['What buyers complain about', 2], ['Shipping and returns', 1], ['The report', 0]].map(([t, st]) => <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 16, minHeight: 56, borderTop: '1px solid rgba(255,255,255,.16)', color: st ? '#F1F1EF' : '#A9AFBA' }}><Mark size={22} done={st === 2} turn={st === 1} color={st === 1 ? '#F0B48C' : st ? '#F1F1EF' : '#7D8794'} />{t}</div>)}</div></div><p className="cap mu"><b>Big jobs are split and finished</b>For $0.50 a large task is cut into parts and worked through for up to half an hour, even with the page closed.</p></div>
          <div><div className="tl snd"><div className="crd" style={{ left: 40, top: 44, width: '105%', padding: '10px 0 60px 28px', borderRadius: '14px 0 0 0' }}>{[['Morning summary', 'Every day at 07:00', 1], ['Price watch', 'Every two hours', 1], ['Weekly report', 'Fridays at 16:00', 1], ['Rent search', 'Switched off', 0]].map(([a, b, on]) => <div key={a} style={{ display: 'grid', gridTemplateColumns: '1fr 150px', alignItems: 'center', minHeight: 70, borderTop: a === 'Morning summary' ? 0 : '1px solid #E2E5E9' }}><span style={{ lineHeight: 1.3 }}><span style={{ display: 'block', fontWeight: 560 }}>{a}</span><span style={{ color: '#59616F', fontSize: 16 }}>{b}</span></span><span style={{ width: 46, height: 28, borderRadius: 99, background: on ? '#3E5F8E' : '#C4CAD2', position: 'relative' }}><i style={{ position: 'absolute', top: 3, left: on ? 21 : 3, width: 22, height: 22, borderRadius: '50%', background: '#fff' }} /></span></div>)}</div></div>
            <p className="cap mu"><b>It keeps a schedule</b>Every morning, every Friday, or whenever something changes. Each run is paid from your balance.</p></div></div></section>

      <section className="w sec spl"><div className="tall"><Turned id="b" box="6 -12 84 120" done /></div><div><h2 className="sm" style={{ maxWidth: 380 }}>Room for longer work, and for your own tools.</h2><Accordion items={MORE} at={more} set={setMore} /></div></section>

      <section className="w sec" id="price"><h2 className="big">No subscription.<br />Your balance does not expire.</h2>
        <div className="nm">{[['$5', 'is enough to start, in ETH, SOL, USDC or USDT'], [usd(WORKERS.researcher.micros), 'for a research task, computer and AI included'], ['$0.02', 'a day to watch a page, a coin or a wallet'], ['$0', 'in a month you do not use it']].map(([a, b]) => <div key={b}><b>{a}</b><p>{b}</p></div>)}</div>
        <p className="mu" style={{ textAlign: 'center', marginTop: 64 }}>A task that fails is paid back in full. Money you did not use can be withdrawn, from $5.</p></section>

      <section className="end"><div className="im" aria-hidden="true"><div><Blades at={[0, 120, 2880, 1150]} on="lg" /><Blades at={[1500, 120, 1200, 1150]} on="ph" /></div></div><h2>Good morning.<br />It’s done.</h2><div style={{ marginTop: 38 }}><Link className="pl" href={door} style={{ background: '#1A1F28', color: '#fff', height: 58, padding: '0 30px' }}><span style={{ color: '#fff' }}>{free ? 'Start with a free task' : 'Get started'}</span></Link></div></section>
    </main>
    <footer className="w ft"><div style={{ display: 'flex', gap: 11, alignItems: 'flex-start', fontSize: 20, fontWeight: 560 }}><Mark size={24} color="currentColor" />Worvane</div>
      <div className="lk"><span>Product</span><a href="#workers">Workers</a><a href="#watch">How it works</a><a href="#price">Pricing</a></div><div className="lk"><span>Account</span><Link href="/sign-in">Sign in</Link><Link href="/help">Help</Link></div><div className="lk"><span>Legal</span><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><span>© 2026 Worvane</span></div></footer></div>;
}
