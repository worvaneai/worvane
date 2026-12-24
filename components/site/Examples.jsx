'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EXAMPLES, WALL } from '@/lib/agents/examples';
import { WORKERS } from '@/lib/agents/workers';
import { Answer } from '../shared/bits';
import { Post } from '../shared/Post';
import { Seal } from '../shared/Seal';
import { Say, useSay } from './Session';
import { WEEKS, Weeks } from './Shows';
import { End, PATH, Page } from './Site';

const CSS = `
.xh{padding:clamp(84px,9.5vw,150px) 32px clamp(40px,4.6vw,72px);display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:24px 48px;align-items:end}
.ln9{position:relative;border-top:1px solid var(--ln);padding:clamp(56px,6vw,92px) 0 clamp(64px,7vw,104px)}.ln9>.rl1{border:0}.fr .ln9 h2{font-size:clamp(32px,3.7vw,58px);padding:0 32px}
.rope{position:relative;margin-top:clamp(22px,2.6vw,40px)}.rope>svg{position:absolute;left:0;top:0;width:100%;height:92px;overflow:visible}.rope>svg path{fill:none;stroke:#1A1F28;stroke-width:1.6;vector-effect:non-scaling-stroke}
.pegs{display:flex;justify-content:space-between;align-items:flex-start;padding:0 clamp(24px,3vw,46px)}.peg{position:relative;border:0;background:none;padding:26px 0 0;cursor:pointer;text-align:left;flex:none;margin-top:var(--y);transform:rotate(var(--r));transform-origin:50% 6px;transition:transform .7s cubic-bezier(.3,1.9,.5,1)}.peg .cl9{position:absolute;left:50%;top:-9px;width:34px;margin-left:-17px;z-index:1}
.peg .it9{display:block;background:#fff;box-shadow:0 1px 0 rgba(20,26,36,.18),0 18px 34px -14px rgba(20,26,36,.42);overflow:hidden;position:relative;transition:box-shadow .35s}.peg img,.peg video{display:block;width:100%;height:100%;object-fit:cover;object-position:top}.peg .nm9{display:flex;justify-content:space-between;gap:12px;margin-top:15px;font-size:16px;line-height:1.3}.peg .nm9 b{font-weight:500;text-wrap:balance}.peg .nm9 span{color:var(--mu);white-space:nowrap}
@media (hover:hover){.peg:hover{transform:rotate(calc(var(--r) * -1.3))}.peg:hover .it9{box-shadow:0 1px 0 rgba(20,26,36,.18),0 30px 48px -16px rgba(20,26,36,.55)}}
.sht{padding:26px 24px 28px;min-height:300px;color:#1A1F28}.sht .wt9{display:flex;align-items:center;gap:9px;font-size:15px;color:#59616F}.sht strong{display:block;font-weight:500;font-size:clamp(25px,2.4vw,35px);letter-spacing:-.045em;line-height:1.02;margin-top:26px}.sht em{display:block;font-size:20px;line-height:1.24;color:#A4552A;margin-top:9px;font-family:News,Georgia,serif}.sht i{display:block;height:7px;border-radius:2px;background:#E4E8EB;margin-top:11px}.sht p{font-size:15px;line-height:1.5;margin-top:12px!important}.sht h4{margin:20px 0 0;font-size:18px;font-weight:600;letter-spacing:-.02em;line-height:1.22}.sht.pp{max-height:430px}.sht.pp::after{content:'';position:absolute;left:0;right:0;bottom:0;height:90px;background:linear-gradient(rgba(255,255,255,0),#fff)}.sht.dk{background:#10141B;color:#F1F1EF}.sht.dk .wt9{color:#A9AFBA}
.xd{border:0;padding:0;background:var(--bg)!important;color:var(--tx);width:min(1180px,calc(100vw - 32px));max-width:none;height:min(780px,calc(100dvh - 32px));max-height:none;border-radius:4px;overflow:hidden;font-family:inherit}.xd:focus{outline:none}.xd::backdrop{background:rgba(9,11,16,.74)}.xd[open]{display:grid;grid-template-columns:minmax(0,372px) minmax(0,1fr);animation:up9 .34s cubic-bezier(.2,.7,.2,1)}@keyframes up9{from{transform:translateY(26px);opacity:0}}
.xa{display:flex;flex-direction:column;padding:30px 30px 30px;overflow-y:auto;min-height:0}.xa .nw{font-size:25px;line-height:1.24;margin-top:26px}.xa .nw[data-l=true]{font-size:20px;line-height:1.34}.xa dl{display:grid;grid-template-columns:auto 1fr;gap:3px 22px;margin:28px 0!important;font-size:16px}.xa dt{color:var(--mu)}.xa dd{text-align:right}.xa .pl{width:100%;height:56px;flex:none}.xa .sp9{flex:1;min-height:22px}.xa small{display:block;font-size:16px;line-height:1.4;color:var(--mu);margin-top:14px}.xa .u1{align-self:flex-start;margin-top:16px;min-height:30px}
.xb{position:relative;background:#fff;min-height:0;min-width:0;overflow:auto;border-left:1px solid var(--ln)}.xb.dk{background:#0C0E12}.xb iframe{display:block;width:100%;height:100%;border:0}.xb .fit9{position:absolute;inset:0;display:grid;place-items:center;padding:26px}.xb .fit9>img,.xb .fit9>video{position:absolute;inset:26px;width:calc(100% - 52px);height:calc(100% - 52px);object-fit:contain;display:block}.xb .txt{max-width:660px;padding:clamp(34px,4.6vw,64px) clamp(22px,4.4vw,60px) 60px;font-size:17px;line-height:1.55}.xb .txt>*+*,.xb .txt .ans>*+*{margin-top:14px!important}.xb .txt h3{margin-bottom:22px}.xb .txt ul{list-style:disc;padding-left:20px}.xb .txt ol{list-style:decimal;padding-left:20px}.xb .txt li+li{margin-top:6px}.xb .txt table{border-collapse:collapse;font-size:16px;width:100%}.xb .txt th,.xb .txt td{text-align:left;padding:9px 14px 9px 0;border-bottom:1px solid var(--ln);vertical-align:top}.xb .txt th{font-weight:500}.xb .wt8{font-size:clamp(78px,10vw,140px);font-weight:500;letter-spacing:-.07em;line-height:.9;margin-bottom:26px!important}.xb .txt a{text-decoration:underline}.xb .txt code{overflow-wrap:anywhere;font-size:.9em}
.xx{position:absolute;right:12px;top:12px;width:46px;height:46px;border:0;border-radius:4px;background:#1A1F28;color:#fff!important;display:grid;place-items:center;cursor:pointer;z-index:3}
@media (max-width:900px){.xh{grid-template-columns:minmax(0,1fr);padding:72px 20px 34px}.fr .ln9 h2{padding:0 20px}.ln9{padding:52px 0 58px}.rope{overflow-x:auto;overflow-y:hidden;scrollbar-width:none;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}.rope::-webkit-scrollbar{display:none}.rope>div{position:relative;width:var(--w)}.rope>svg{width:var(--w)}.pegs{padding:10px 20px 40px}.peg{scroll-snap-align:center}
.xd{width:100vw;height:100dvh;border-radius:0;margin:0}.xd[open]{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}.xb{order:-1;border-left:0;border-bottom:1px solid var(--ln)}.xa{padding:18px 20px 20px;max-height:46dvh}.xa .nw,.xa .nw[data-l=true]{font-size:18px;line-height:1.3;margin-top:10px}.xa dl{margin:12px 0 14px!important}.xa .sp9{display:none}.xa small{margin-top:10px;font-size:15px}.xb .txt{padding:66px 20px 34px}}
@media (prefers-reduced-motion:reduce){.xd[open]{animation:none}}
`;
const usd = (n) => '$' + n.toFixed(2), took = (s) => (s === 1 ? "1 second" : s < 100 ? `${s} seconds` : `${Math.round(s / 60)} minutes`), who = (x) => (x.w === 'team' ? 'The team' : WORKERS[x.w].name);
const Clip = () => <svg className="cl9" viewBox="0 0 34 40" aria-hidden="true"><path d="M12 14V7.500a5 5 0 0 1 10 0V14" fill="none" stroke="#1A1F28" strokeWidth="2" /><path d="M9 14h16l5 20H4z" fill="#1A1F28" /><path d="M10.500 17h13" stroke="#59616F" strokeWidth="1.200" /></svg>;
/** The result, small, in the form it came in. */
function Thumb({ id, x }) {
  const v = useRef(null), top = <span className="wt9"><Seal id={x.w} size={17} color="#59616F" />{who(x)}</span>;
  if (x.film) return <span className="it9" style={{ aspectRatio: '16/10' }} onPointerEnter={(e) => e.pointerType === 'mouse' && v.current.play().catch(() => {})} onPointerLeave={() => v.current.pause()}><video ref={v} src={x.film} poster={x.img} muted loop playsInline preload="none" /></span>;
  if (x.voice) return <span className="it9 sht dk" style={{ minHeight: 0, aspectRatio: '1/1', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}><span className="nw" style={{ fontSize: 22, lineHeight: 1.2 }}>Good evening, and welcome to the lighthouse.</span><svg viewBox="0 0 160 40" aria-hidden="true">{[54, 100, 62, 26, 9, 92, 61, 42, 26, 81, 23, 6, 18, 66, 37, 56, 6, 33, 55, 26].map((h, i) => <rect key={i} x={i * 8} y={20 - h * .19} width="4" height={h * .38} rx="1" fill={i < 8 ? '#F0B48C' : '#4A5463'} />)}</svg></span>;
  if (x.img) return <span className="it9" style={{ aspectRatio: { ferry: '64/75', poster: '9/16', split: '1/1', room: '16/11', bakery: '16/10.500', planets: '16/10.500' }[id] ?? '4/3' }}><img src={x.img} alt="" loading="lazy" style={id === 'split' ? { objectPosition: '50% 0', transform: 'scale(1.45)', transformOrigin: '50% 0' } : undefined} /></span>;
  if (x.chart) return <span className="it9 sht" style={{ minHeight: 0 }}>{top}<strong style={{ marginBottom: 14 }}>Best week: November 16</strong><svg viewBox="0 0 280 120" aria-hidden="true">{WEEKS.map(([d, n], i) => <rect key={d} x={i * 40} y={120 - n / 9518 * 118} width="34" height={n / 9518 * 118} fill={i === 5 ? '#D07F45' : '#A9B8CC'} />)}</svg></span>;
  if (x.watch) return <span className="it9 sht dk" style={{ minHeight: 0 }}>{top}<strong style={{ fontSize: 'clamp(50px,5.4vw,82px)' }}>$1,521</strong><em style={{ color: '#F0B48C' }}>It writes to you below $1,400.</em></span>;
  if (x.paper) return <span className="it9 sht pp">{top}<h4>{x.head}</h4>{x.text.replace(/\*\*[^*]+\*\*\n?/g, '').split('\n').filter((l) => l.trim()).slice(0, 4).map((l) => <p key={l}>{l.replace(/^- /, '')}</p>)}</span>;
  return <span className="it9 sht">{top}<strong>{x.lead[0]}</strong><em>{x.lead[1]}</em>{[96, 88, 93, 61].map((w, i) => <i key={i} style={{ width: w + '%', marginTop: i ? undefined : 26 }} />)}</span>;
}
/** One line across the wall. What hangs on it pulls it down, most in the middle. */
function Rope({ items, open }) {
  const all = items.reduce((n, [, w]) => n + w, 0), gap = (100 - all) / Math.max(1, items.length - 1); let x = 0;
  return <div className="rope" style={{ '--w': all * (items.length > 3 ? 13.5 : 9.6) + 'px' }}><svg viewBox="0 0 100 92" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8Q50 104 100 8" /></svg><div><div className="pegs">{items.map(([id, w], i) => { const t = (x + w / 2) / 100, y = 8 + 96 * 2 * t * (1 - t); x += w + gap; return <button key={id} type="button" className="peg" onClick={() => open(id)} aria-label={`Open: ${EXAMPLES[id].title}`} style={{ width: w * .955 + '%', '--y': y - 1 + 'px', '--r': [-1.3, .9, -.6, 1.2, -.9][i] + 'deg' }}><Clip /><Thumb id={id} x={EXAMPLES[id]} /><span className="nm9"><b>{EXAMPLES[id].title}</b><span>{usd(EXAMPLES[id].usd)}</span></span></button>; })}</div></div></div>;
}
function View({ id, close, use }) {
  const x = EXAMPLES[id], box = useRef(null), s = useSay();
  useEffect(() => { const d = box.current; d.showModal(); d.focus(); document.documentElement.style.overflow = 'hidden'; return () => { document.documentElement.style.overflow = ''; }; }, []);
  const body = x.site ? <iframe title={x.title} src={`/made/${x.site}/index.html`} sandbox="allow-scripts" /> : x.film ? <div className="fit9"><video src={x.film} poster={x.img} controls autoPlay loop playsInline /></div> : x.voice ? <div className="fit9"><div style={{ width: 'min(100%,640px)' }}><Say s={s} /><button type="button" className="pl" style={{ margin: '26px auto 0', display: 'flex', width: 150 }} onClick={s.play}>{s.on ? 'Pause' : 'Listen'}</button></div></div>
    : id === 'ferry' ? <img src={x.big} alt="The first page of Night Ferry" style={{ display: 'block', width: '100%' }} /> : x.big ? <div className="fit9"><img src={x.big} alt={x.ask} /></div>
    : <div className="txt">{x.head && <h3>{x.head}</h3>}{x.watch && <p className="wt8">$1,521</p>}{x.chart && <div style={{ marginBottom: 30 }}><Weeks /></div>}<Answer text={x.text} /></div>;
  return <dialog ref={box} className="xd day" tabIndex={-1} aria-label={x.title} onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => e.target === box.current && close()}>
    <div className="xa"><span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Seal id={x.w} size={21} color="#1A1F28" />{x.w === 'team' ? 'The team' : <Link href={'/workers/' + PATH[x.w]}>{who(x)}</Link>}</span><p className="nw" data-l={x.ask.length > 170}>“{x.ask}”</p>
      <dl><dt>Took</dt><dd>{took(x.s)}</dd><dt>Cost</dt><dd>{usd(x.usd)}{x.per && ' ' + x.per}</dd></dl><span className="sp9" /><button type="button" className="pl dk" onClick={() => use(x)}>Use this</button>{(x.say || x.cut || x.file) && <small>{[x.file, x.say, x.cut].filter(Boolean).join(' ')}</small>}{x.more && <Link className="u1" href={x.more[0]}>{x.more[1]}</Link>}<div style={{ marginTop: 18 }}><Post look="u1" path={'/examples/' + id} text={`${x.title}. An AI worker did this for $${x.usd.toFixed(2)}${x.per ? ' ' + x.per : ''}.`} /></div></div>
    <div className={'xb' + (x.film || x.voice || (x.big && id !== 'ferry') ? ' dk' : '')}>{body}</div>
    <button type="button" className="xx" aria-label="Close" onClick={close}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.700" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button>
  </dialog>;
}

export function Examples({ signedIn, free, first = null }) {
  const [id, setId] = useState(first), go = useRouter();
  useEffect(() => { const f = () => { const k = location.hash.slice(1); if (Object.hasOwn(EXAMPLES, k)) open(k); }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  // The address names what is open, so that it can be sent to somebody.
  const open = (k) => { history.replaceState(null, '', k ? '/examples/' + k : '/examples'); setId(k); };
  const use = (x) => { try { sessionStorage.setItem('ask', JSON.stringify({ w: x.w, text: x.ask, shot: x.shot, big: x.big1 })); } catch {} go.push('/app'); };
  return <Page signedIn={signedIn} free={free} at="/examples" css={CSS}>
    <section className="rl1 xh"><h1>Look what<br /><span className="it">came out</span></h1><p className="lead">Sixteen real tasks from December 2026, with the exact words that were asked. Open one, then make it yours.</p></section>
    <div className="day">{WALL.map(([a, b, items]) => <section key={a} className="ln9"><div className="rl1"><h2>{a} <span className="it">{b}</span></h2></div><div className="rl1"><Rope items={items} open={open} /></div></section>)}<div className="bt"><End free={free} more="hang here">Yours could</End></div></div>
    {id && <View key={id} id={id} close={() => open(null)} use={use} />}
  </Page>;
}
