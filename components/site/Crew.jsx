'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Seal } from '../shared/Seal';
import { usd } from './Site';

/** One real request to the whole team, made on worvane.vercel.app on December 23, 2026: who worked on it, when in those 82 seconds, for how much, and what came of it. */
const ASK = 'I want to sell coffee for people who work nights. It is called Night Ferry, roasted in Portland, Oregon. Find out what others charge for a bag, write the words, make two pictures and a short film, and put up a site.';
const ALL = 82, PAGE = '/r/launch-of-night-ferry-coffee-fca811';
const PARTS = [['researcher', 'What others charge', 'Researcher', 0, 24], ['writer', 'The words', 'Writer', 24, 29], ['studio', 'A picture for the top', 'Studio', 29, 51], ['studio', 'A picture for the story', 'Studio', 29, 52], ['studio', 'A film of four seconds', 'Studio', 29, 57], ['builder', 'The site', 'Builder', 57, 80]];
const COST = [80_000, 60_000, 120_000, 120_000, 400_000, 1_000_000];

export const CREW_CSS = `
.crt{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px 48px;align-items:end}.crt .nw{font-size:clamp(21px,1.75vw,27px);line-height:1.3;color:#D9DCE1;max-width:23em;padding-bottom:4px}
.crw{display:grid;grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);border-top:1px solid var(--ln)}.crs{position:relative;overflow:hidden;background:#0C0E12;min-height:560px}.crl{border-left:1px solid var(--ln);display:flex;flex-direction:column}
.crs>div{position:absolute;inset:0;opacity:0;transition:opacity .55s;overflow:hidden}.crs>div[data-on=true]{opacity:1}.crs img,.crs video{display:block;width:100%;height:100%;object-fit:cover}.crs .sit{height:auto;object-fit:initial}.crs [data-on=true] .sit[data-go=true]{animation:crp 17s 1.6s cubic-bezier(.45,0,.4,1) infinite alternate}@keyframes crp{0%,6%{transform:none}94%,100%{transform:translateY(calc(-100% + var(--h)))}}
.crc{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;padding:26px 28px 22px}.crc b{font-weight:500;font-size:clamp(66px,6.4vw,98px);letter-spacing:-.065em;line-height:.8;font-variant-numeric:tabular-nums}.crc span{color:var(--mu)}
.crl ol{flex:1;display:grid;grid-auto-rows:1fr}.crl li{border-top:1px solid var(--ln);display:grid}.crl button{border:0;background:none;padding:11px 28px 15px;cursor:pointer;text-align:left;display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:0 16px;align-items:center;position:relative;transition:background .25s}.crl button b{display:block;font-weight:500;font-size:19px;letter-spacing:-.024em;line-height:1.25}.crl button small{font-size:16px;color:var(--mu)}.crl button[aria-pressed=true]{background:rgba(240,180,140,.13)}@media (hover:hover){.crl button:hover{background:rgba(255,255,255,.07)}.crl button[aria-pressed=true]:hover{background:rgba(240,180,140,.17)}}
.crl i{position:absolute;bottom:0;height:3px;background:#F0B48C}.crl li[data-s=wait] button>:not(i){opacity:.45}.crl button>*{transition:opacity .5s}
.crs .cr0{display:grid;place-content:center;justify-items:center;gap:20px;text-align:center;font-size:19px;line-height:1.4;color:#C3C8D1}.cr0 svg{animation:cr0 1.6s ease-in-out infinite}@keyframes cr0{50%{opacity:.35}}.crp{background:#fff;color:#1A1F28;display:flex;flex-direction:column;justify-content:center;padding:clamp(28px,5.4vw,84px)}.crp h3{font-size:clamp(26px,3vw,44px)!important;letter-spacing:-.046em!important;line-height:1.04!important}.crp .rgx{margin-top:clamp(22px,3vw,44px);display:grid;gap:clamp(16px,2vw,26px)}.crp .rgx span{display:flex;justify-content:space-between;gap:16px;margin-bottom:8px}.crp .rgx u{display:block;height:clamp(18px,2.2vw,30px);background:#E8EBEE;position:relative;text-decoration:none}.crp .rgx u::after{content:'';position:absolute;top:0;bottom:0;left:var(--a);right:var(--b);background:#6F93C4}.crp p{color:#59616F;margin-top:clamp(18px,2vw,30px)}.crp .ww p{margin-top:10px;max-width:34em}.crp .ww h4{margin:clamp(20px,2.4vw,34px) 0 0;font-size:20px;font-weight:600;letter-spacing:-.02em}
.crf{display:flex;justify-content:space-between;align-items:center;gap:20px 32px;padding:26px 32px;border-top:1px solid var(--ln)}.crf p{color:var(--mu)}.crf>div{display:flex;flex-wrap:wrap;align-items:center;gap:14px 28px}
@media (max-width:900px){.crt{grid-template-columns:minmax(0,1fr)}.crw{grid-template-columns:minmax(0,1fr)}.crs{min-height:0;aspect-ratio:1/.9;position:sticky;top:0;z-index:2}.crl{border-left:0;border-top:1px solid var(--ln)}.crc{padding:22px 20px 20px}.crl button{padding:11px 20px 14px;min-height:70px}.crf{flex-direction:column;align-items:flex-start;padding:24px 20px 30px}.crp{padding:24px}.crp .ww h4+p{font-size:16px}}
@media (prefers-reduced-motion:reduce){.crs .sit,.cr0 svg{animation:none!important}.crs>div{transition:none}}
`;
const Range = ({ name, a, b }) => <div><span>{name}<b style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>${a} to ${b}</b></span><u style={{ '--a': ((a - 12) / 16) * 100 + '%', '--b': (1 - (b - 12) / 16) * 100 + '%' }} /></div>;

const Pic = ({ n, ...p }) => <picture><source type="image/avif" srcSet={`/a/crew/${n}.avif`} /><img src={`/a/crew/${n}.webp`} alt="" loading="lazy" fetchPriority="low" {...p} /></picture>;

export function Crew({ start }) {
  const box = useRef(null), see = useRef(null), film = useRef(null), [go, setGo] = useState(false), [t, setT] = useState(ALL), [pick, setPick] = useState(null), [h, setH] = useState(0), [now, setNow] = useState(false);
  // The house above comes first. These pictures wait until the page has what it opens with.
  useEffect(() => { const f = () => setNow(true); if (document.readyState === 'complete') { f(); return; } const k = setTimeout(f, 6000); addEventListener('load', f); return () => { clearTimeout(k); removeEventListener('load', f); }; }, []);
  // The clock runs once, when the section is on the screen. Without scripts, or with less motion, all is there from the start.
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); setGo(true); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) setT(0); } }, { threshold: .35 });
    o.observe(box.current);
    const r = new ResizeObserver(([e]) => setH(Math.round(e.contentRect.height))); r.observe(see.current);
    return () => { o.disconnect(); r.disconnect(); };
  }, []);
  useEffect(() => { if (!go || t >= ALL) return; const k = setTimeout(() => setT(t + 1), 125); return () => clearTimeout(k); }, [go, t]);
  const ready = PARTS.map((p) => t >= p[4]), at = pick ?? (ready[5] ? 5 : ready.lastIndexOf(true));
  useEffect(() => { const v = film.current; if (v) { if (at === 4 && go) v.play().catch(() => {}); else v.pause(); } }, [at, go]);
  const show = [
    <div className="crp" key="0"><h3>A 12 oz bag in Portland</h3><div className="rgx"><Range name="On subscription" a={16} b={22} /><Range name="One time" a={22} b={24} /></div><p>Only one of these prices stood on the roaster’s own page. The rest come from search results.</p></div>,
    <div className="crp" key="1"><div className="ww"><h3>Night Ferry</h3><p style={{ fontSize: 'clamp(18px,1.6vw,23px)', color: '#1A1F28' }}>Coffee for the people who work nights.</p><h4>Made for the late shift</h4><p>Your shift does not end when the sun comes up. Night Ferry is for the people who keep things going after dark, and for the ones who come home as the city goes quiet.</p></div></div>,
    <div key="2">{now && <Pic n="wide" style={{ objectPosition: '80% 50%' }} />}</div>,
    <div key="3">{now && <Pic n="tall" style={{ objectPosition: '50% 24%' }} />}</div>,
    <div key="4"><video ref={film} src={go ? '/a/crew/film.mp4' : undefined} poster={now ? '/a/crew/film.webp' : undefined} muted loop playsInline preload="none" /></div>,
    <div key="5">{now && <Pic n="site" className="sit" data-go={go && at === 5 && h > 0} width="1280" height="2573" alt="The Night Ferry site that the team made" style={{ '--h': h + 'px' }} />}</div>,
  ];
  return <section id="team" ref={box} aria-label="The team"><div className="rl1"><div className="ttl crt"><h2>One sentence,<br /><span className="it">the whole house</span></h2><p className="nw">“{ASK}”</p></div>
    <div className="crw"><div className="crs" ref={see}><div className="cr0" data-on={at < 0} aria-hidden="true"><Seal id="researcher" size={44} /><p>Researcher is reading<br />what others charge</p></div>{show.map((x, i) => <div key={i} className={x.props.className} data-on={i === at} aria-hidden={i !== at}>{x.props.children}</div>)}</div>
      <div className="crl"><div className="crc"><b>{t}</b><span>seconds</span><span style={{ marginLeft: 'auto', color: 'var(--tx)' }}>{usd(COST.reduce((n, c, i) => n + (t >= PARTS[i][3] ? c : 0), 0))}</span></div>
        <ol>{PARTS.map(([id, name, who, a, b], i) => <li key={i} data-s={ready[i] ? 'done' : t >= a ? 'on' : 'wait'}><button type="button" aria-pressed={i === at} onClick={() => { setPick(i); setGo(true); setT(ALL); }}><Seal id={id} size={24} /><span><b>{name}</b><small>{who}, {b - a} seconds</small></span><span>{usd(COST[i])}</span><i aria-hidden="true" style={{ left: (a / ALL) * 100 + '%', width: (Math.max(0, Math.min(t, b) - a) / ALL) * 100 + '%' }} /></button></li>)}</ol></div></div>
    <div className="crf"><p>Each worker gets what the others made. You see the plan and one price before they start.</p><div><Link className="u1" href="/launch">Launch a project</Link><Link className="u1" href={PAGE}>See all they made</Link><button className="pl" onClick={() => start('', 'team')}>Give them a job</button></div></div></div></section>;
}
