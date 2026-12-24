'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { WORKERS, isLater } from '@/lib/agents/workers';
import { CREW_CSS, Crew } from './Crew';
import { AGENTS, SIZES } from '@/lib/computers/machines';
import { House, JOB, NIGHT, Obj, Room, useNight } from '../shared/House';
import { priceOf, reportPlan } from '@/lib/agents/packages';
import { teamMicros } from '@/lib/agents/workers';
import { Field } from './Check';
import { Say, Session, useSay } from './Session';
import { End, ORDER, PATH, PRICE, Page, usd, useNarrow, useStart } from './Site';

const CSS = `
.hn{position:relative;overflow:hidden;background:#12151B}.hn .htx{position:relative;z-index:4;display:flex;flex-direction:column;align-items:center;text-align:center;padding:clamp(56px,9svh,104px) 20px 0;pointer-events:none}.hn .htx>*{pointer-events:auto}
.fr .hn h1{font-size:clamp(47px,7.5vw,120px)}.hn h1 .it{display:inline-block;animation:lamp 1.1s .5s linear backwards;text-shadow:0 0 60px rgba(240,180,140,.45)}
.hn .lead{margin-top:20px!important;max-width:470px;color:#C3C8D1;text-wrap:balance}.hn .hw{margin-top:clamp(-150px,-7.8vw,-64px)}
.stt{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:stretch;min-height:72px;position:relative}.stt>*{display:flex;align-items:center;padding:0 28px}.stt>*+*{border-left:1px solid var(--ln)}.stt b{font-weight:600;gap:13px;min-width:212px;padding-left:32px}.stt b::before{content:'';width:9px;height:9px;border-radius:50%;background:#F0B48C;box-shadow:0 0 14px 3px rgba(240,180,140,.55)}.stt .nw{font-size:23px;white-space:nowrap;overflow:hidden}.stt i{position:absolute;left:0;top:-1px;height:2px;padding:0;border:0!important;background:#F0B48C;width:100%;transform-origin:0 0;animation:run 2.6s linear both}@keyframes run{from{transform:scaleX(0)}}.stt a{transition:background .25s}@media (hover:hover){.stt a:hover{background:rgba(255,255,255,.07)}}
.drs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.drs>div{display:flex;flex-direction:column;min-width:0}.drs>div+div{border-left:1px solid var(--ln)}.drs .dh{padding:clamp(56px,6.4vw,96px) 32px clamp(28px,3vw,42px);min-height:clamp(270px,25vw,372px)}.fr .drs h2{font-size:clamp(36px,4.2vw,66px)}.drs .dh p{color:var(--mu);margin-top:16px;max-width:430px}.drs .ask1{margin:0 32px 30px}
.drs li a{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:20px;min-height:64px;align-items:center;padding:0 32px;border-top:1px solid var(--ln);font-size:clamp(20px,1.6vw,24px);letter-spacing:-.03em;transition:padding .3s cubic-bezier(.2,.7,.2,1),background .3s}.drs li small{font-size:16px;color:var(--mu);letter-spacing:0}@media (hover:hover){.drs li a:hover{padding-left:46px;background:rgba(255,255,255,.06)}}.drs .pay9{display:flex;align-items:center;gap:14px;border-top:1px solid var(--ln);padding:18px 32px;color:var(--mu);font-size:16px;margin-top:auto}.drs .pay9 img{border-radius:4px}
.pln{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));border-top:1px solid var(--ln)}.cel{display:flex;flex-direction:column;border-bottom:1px solid var(--ln);min-width:0}.cel+.cel{border-left:1px solid var(--ln)}.c12{grid-column:span 12}.c6{grid-column:span 6}.c4{grid-column:span 4}.cel.nl{border-left:0}.pln .cel:nth-last-child(-n+3){border-bottom:0}
.cel .ct1{display:flex;flex-direction:column;flex:1;padding:26px 32px 30px}.c12 .ct1{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) auto;gap:12px 48px;align-items:start;padding-block:32px 40px}.c4 .ct1{padding:20px 22px 24px}
.fr .c4 h3{font-size:clamp(20px,1.55vw,23px)}.fr .c12 h3{font-size:clamp(28px,3vw,46px);letter-spacing:-.046em;line-height:1.04}.cel .p{color:var(--mu);margin-top:11px;max-width:470px}.c12 .p{margin-top:4px}
.six{display:flex;gap:8px;margin-top:16px}.six img{border-radius:4px}.ft1{display:flex;justify-content:space-between;gap:16px;align-items:baseline;margin-top:auto;padding-top:22px}.c12 .ft1{padding:5px 0 0;gap:28px}.ft1 a{min-height:30px;display:inline-flex;align-items:center}
.sw1{display:flex;margin:-26px -32px 24px;border-bottom:1px solid var(--ln)}.sw1 button{flex:1;border:0;background:none;padding:0;min-height:50px;cursor:pointer;color:var(--mu);transition:background .25s}.sw1 button+button{border-left:1px solid var(--ln)}.sw1 button[aria-pressed=true]{color:#1D130C;background:#F0B48C;font-weight:600}
.ply{display:flex;width:128px;align-items:center;gap:12px;height:46px;padding:0 20px 0 18px;border:0;border-radius:4px;background:#F0B48C;color:#1D130C!important;font-weight:600;cursor:pointer;margin-top:20px;transition:background .25s}@media (hover:hover){.ply:hover{background:#FFD9BC}}
.nin{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);align-items:end}.fr .nin>*{padding:clamp(84px,9.5vw,144px) 32px clamp(38px,4.2vw,64px)}.nin .lead b{font-weight:500;color:var(--tx)}
.six6{display:grid;grid-template-columns:repeat(6,minmax(0,1fr)) auto;border-top:1px solid var(--ln)}.six6>a{display:flex;align-items:center;gap:12px;min-height:78px;padding:0 16px 0 20px;border-right:1px solid var(--ln);font-size:16px;line-height:1.2;transition:background .25s;min-width:0}.six6>a:first-child{padding-left:32px}.six6 img{width:26px;height:26px;flex:none}.six6>a.go{border:0;background:#F0B48C;color:#1D130C;font-weight:600;padding:0 28px;white-space:nowrap}@media (hover:hover){.six6>a:hover{background:rgba(255,255,255,.07)}.six6>a.go:hover{background:#FFD9BC}}
.hnd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.hnd>div{padding:32px 28px 38px;border-right:1px solid var(--ln)}.hnd>div:last-child{border:0}.hnd .obj{margin-bottom:24px}.fr .hnd h3{font-size:clamp(20px,1.7vw,25px)}.hnd p{color:var(--mu);margin-top:10px}
.ngt{position:relative;background:linear-gradient(#12151B,#1A2030 14%,#2A3449 32%,#3E4660 48%,#4E536C 57%,#B59B9E 64%,#D8BDB1 72%,#EADACF 82%,#F1ECE8 92%,#F2F4F4)}.ngt li{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) minmax(0,.9fr);align-items:center;min-height:clamp(210px,17vw,250px);padding:0 32px;gap:32px;border-top:1px solid rgba(255,255,255,.14);color:#F1F1EF}.ngt li:nth-child(n+4){color:#1A1F28;border-top-color:rgba(20,26,36,.16)}.ngt time{font-size:clamp(52px,7.4vw,112px);font-weight:500;letter-spacing:-.062em;line-height:1}.ngt li p{font-size:clamp(20px,1.9vw,28px);line-height:1.26;letter-spacing:-.03em;max-width:400px}.ngt .obj{height:clamp(180px,16vw,236px)}
.led{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1fr)}.led>*{padding:clamp(56px,7vw,104px) 32px}.led>ul{border-left:1px solid var(--ln);padding:0!important}.led ul a{display:grid;grid-template-columns:minmax(0,1fr) auto;min-height:68px;padding:0 32px;align-items:center;font-size:clamp(20px,1.6vw,24px);letter-spacing:-.03em;transition:padding .3s cubic-bezier(.2,.7,.2,1),background .3s}.led ul li+li a{border-top:1px solid var(--ln)}.led ul span{}.led ul small{font-size:16px;color:var(--mu);letter-spacing:0;margin-left:8px}@media (hover:hover){.led ul a:hover{padding-left:46px;background:rgba(20,26,36,.05)}}
@media (max-width:1180px) and (min-width:901px){.six6{grid-template-columns:repeat(6,minmax(0,1fr))}.six6>a{flex-direction:column;justify-content:center;gap:8px;padding:14px 6px!important;text-align:center;font-size:15px}.six6>a.go{grid-column:1/-1;flex-direction:row;min-height:58px;font-size:17px}}
@media (max-width:900px){.nin{grid-template-columns:minmax(0,1fr)}.fr .nin>*{padding:84px 20px 16px}.fr .nin>*+*{padding:0 20px 34px}.six6{grid-template-columns:repeat(2,minmax(0,1fr))}.six6>a,.six6>a:first-child{padding:0 12px 0 20px;min-height:66px;border-bottom:1px solid var(--ln)}.six6>a:nth-child(2n){border-right:0}.six6>a.go{grid-column:1/-1;justify-content:center;border:0}.pln{grid-template-columns:minmax(0,1fr)}.c12,.c6,.c4{grid-column:auto}.cel+.cel{border-left:0}.pln .cel:nth-last-child(-n+3){border-bottom:1px solid var(--ln)}.pln .cel:last-child{border:0}.cel .ct1,.c4 .ct1,.c12 .ct1{display:flex;padding:22px 20px 28px;gap:0}.c12 .p,.cel .p{margin-top:10px}.c12 .ft1,.ft1{padding-top:20px}.fr .cel h3,.fr .c4 h3,.fr .c12 h3{font-size:28px;letter-spacing:-.046em;line-height:1.06}.sw1{margin:-22px -20px 22px}
.drs{grid-template-columns:minmax(0,1fr)}.drs .dh{padding:64px 20px 26px;min-height:0}.drs>div+div{border-left:0;border-top:1px solid var(--ln)}.drs .ask1{margin:0 20px 26px}.drs li a{padding:0 20px;min-height:60px}.drs .pay9{padding:16px 20px}
.hn .htx{padding-top:52px}.fr .hn h1{font-size:clamp(45px,13.2vw,84px)}.hn .ht{margin-top:10px}
.stt{grid-template-columns:minmax(0,1fr) auto;min-height:0}.stt>*{padding:14px 20px}.stt b{min-width:0;padding-left:20px}.stt .nw{grid-column:1/-1;order:3;font-size:22px;white-space:normal;line-height:1.22;min-height:84px;border-left:0!important;border-top:1px solid var(--ln)}.stt a{display:none}.stt i{padding:0}
.hnd{grid-template-columns:repeat(2,minmax(0,1fr))}.hnd>div{padding:18px 18px 26px;border-bottom:1px solid var(--ln)}.hnd>div:nth-child(2n){border-right:0}.hnd>div:nth-child(n+3){border-bottom:0}.hnd .obj{height:140px;margin-bottom:14px}.fr .hnd h3{font-size:19px}.hnd p{font-size:16px;line-height:1.38}
.ngt li{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:8px 14px;padding:18px 0 18px 20px;min-height:196px;align-content:center}.ngt time{font-size:58px}.ngt li p{font-size:19px}.ngt .obj{grid-column:2;grid-row:1/3;height:158px}
.led{grid-template-columns:minmax(0,1fr)}.led>*{padding:76px 20px 34px}.led>ul{border-left:0;border-top:1px solid var(--ln)}.led ul a{padding:0 20px;min-height:62px}}
.pkt{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr)}.pkt>div{padding:clamp(48px,5.6vw,88px) 32px}.pkt .lead{margin-top:20px;max-width:440px}.pkt a{display:flex;flex-direction:column;padding:clamp(48px,5.6vw,88px) 32px 34px;border-left:1px solid var(--ln);transition:background .3s}.pkt a b{font-weight:500;font-size:clamp(24px,2vw,30px);letter-spacing:-.04em;margin-top:26px}.pkt a span{color:var(--mu);margin-top:8px;text-wrap:pretty}.pkt a i{font-style:normal;margin-top:auto;padding-top:26px;text-decoration:underline;text-underline-offset:4px;text-decoration-color:#6B7585}@media (hover:hover){.pkt a:hover{background:rgba(255,255,255,.035)}}@media (max-width:900px){.pkt{grid-template-columns:1fr 1fr}.pkt>div{grid-column:1/-1;padding:52px 20px 34px}.pkt a{padding:26px 20px;border-top:1px solid var(--ln)}.pkt a:nth-child(2){border-left:0}.pkt a img{width:40px;height:40px}.pkt a b{margin-top:18px}}
@media (min-width:761px) and (max-width:900px){.hn .hw{margin-top:-40px}}
@media (prefers-reduced-motion:reduce){.hn h1 .it,.stt i{animation:none}}
`;

/** The house at night. One lamp after the other goes on. A tap on a room lights only that one. */
function Hero() {
  const [pick, setPick] = useState(null), box = useRef(null), k = useNight(box);
  const at = pick ?? NIGHT[k], lit = pick ? [pick] : NIGHT.slice(0, k + 1), w = WORKERS[at];
  return <section className="hn" ref={box} onPointerLeave={(e) => e.pointerType === 'mouse' && setPick(null)}>
    <div className="htx"><h1>Hire AI workers<br /><span className="it">by the task</span></h1><p className="lead">Each has its own room and its own computer. You see the price first.</p></div>
    {/* The house is the first thing to see, so it comes before every other picture. */}
    <link rel="preload" as="image" type="image/avif" href="/h/tall.avif" media="(max-width:760px)" fetchPriority="high" /><link rel="preload" as="image" type="image/avif" href="/h/wide.avif" media="(min-width:761px)" fetchPriority="high" />
    <House lit={lit} onRoom={(id, over) => setPick(over || pick !== id ? id : null)} />
    <div className="bd1" style={{ position: 'relative', background: '#12151B' }}><div className="rl1 stt">{!pick && <i key={at} aria-hidden="true" />}<b>{w.name}</b><span className="nw">{JOB[at]}</span><span>{isLater(at) ? 'Opens later' : `${usd(w.micros)} ${PRICE[at]}`}</span><Link href={'/workers/' + PATH[at]}>See the room</Link></div></div>
  </section>;
}

const SITES = [['bakery', 'A bakery'], ['split', 'A bill splitter'], ['planets', 'A quiz']];
/** Builder's own pages, running inside the drawn computer. */
function Site({ id, w, see }) {
  const [on, setOn] = useState(false);
  useEffect(() => { if (see) setOn(true); }, [see]);
  const W = 1180;
  return on && w > 0 ? <iframe key={id} title="A page made by Builder" src={`/made/${id}/index.html`} sandbox="allow-scripts" tabIndex={-1} style={{ width: W, height: W * 184 / 344, transform: `scale(${w / W})`, transformOrigin: '0 0', background: '#fff' }} /> : null;
}
const Link1 = ({ id }) => <Link className="u1" href={'/workers/' + PATH[id]}>{WORKERS[id].name}</Link>;
const Cell = ({ id, c, ratio, fill, up, title, children, cost, top, inside }) => <article className={'cel ' + c}><Room id={id} ratio={ratio} fill={fill} up={up} label={WORKERS[id].name}>{inside}</Room><div className="ct1">{top}<h3>{title}</h3><div className="p">{children}</div><div className="ft1"><Link1 id={id} /><span>{cost}</span></div></div></article>;

const FORALL = [['/start/business', 'Open a business'], ['/start/job', 'Apply for a job'], ['/start/event', 'Invite people'], ['/start/sell', 'Sell a house or a car'], ['/launch', 'Launch a project']];
const REPORT = usd(teamMicros(reportPlan({ address: '', net: '', symbol: '' }).parts));
/** The two ways in: for everybody, and for people who trade. */
const Doors = () => <section className="bt"><div className="rl1 drs">
  <div><div className="dh"><h2>Get something<br /><span className="it">done</span></h2><p>Fill in one form. Several workers do it together, and the price stands on the button.</p></div>
    <ul style={{ marginTop: 'auto' }}>{FORALL.map(([h, n]) => <li key={h}><Link href={h}>{n}<small>{priceOf(h)}</small></Link></li>)}<li><Link href="/tell-me-when">Tell me when a price drops<small>$0.02 a day</small></Link></li></ul></div>
  <div><div className="dh"><h2>Look before<br /><span className="it">you buy</span></h2><p>Paste a token. You see copies, traps and large holders in seconds. Free, and without a wallet.</p></div><Field />
    <ul style={{ marginTop: 'auto' }}><li><Link href="/tell-me-when?for=token">Watch a token day and night<small>$0.02 a day</small></Link></li><li><Link href="/check">Read a full report on it<small>{REPORT}</small></Link></li><li><Link href="/tell-me-when?for=wallet">Hear when a wallet moves<small>$0.02 a day</small></Link></li><li><Link href="/workers/chain-analyst">Ask what a wallet did<small>{usd(WORKERS.chain.micros)}</small></Link></li></ul>
    <div className="pay9"><img src="/a/net-robinhood.svg" alt="" width="24" height="24" />Robinhood Chain first, and five more networks</div></div>
</div></section>;

/** The eight rooms from close by, as on a floor plan. */
function Plan() {
  const [site, setSite] = useState('bakery'), [say, setSay] = useState(false), s = useSay(), m = useNarrow();
  const r = (a, b) => (m ? b : a), one = { ratio: r(2.3, 1.06), fill: r(.29, .66), up: r(.56, .5) }, half = { ratio: r(1.5, 1.12), fill: r(.5, .66), up: .54 }, small = { ratio: r(1.36, 1.12), fill: r(.6, .66), up: .55 };
  return <div className="pln">
    <Cell id="chain" c="c12" {...one} title="Two tokens, one name. It tells you which is real" cost="$0.08" top={null}>Who holds it, what its contract can do, how deep the market is. On six networks, with Robinhood Chain first.<span className="six">{SIX.map((n) => <img key={n} src={`/a/net-${n}.svg`} alt={NAMES[n]} title={NAMES[n]} width="26" height="26" />)}</span></Cell>
    <Cell id="monitor" c="c6 nl" {...half} title="It keeps looking" cost="$0.02 a day" top={null}>A token every 5 minutes: its pools, its large holders, its contract. A page every 2 hours. Then it writes to you, in Telegram or Discord.</Cell>
    <Cell id="builder" c="c6" {...half} title="One sentence, and there is a page" cost={`${{ bakery: 33, split: 28, planets: 36 }[site]} seconds, $1.00`} inside={(w, see) => <Site id={site} w={w} see={see} />} top={<div className="sw1" role="group" aria-label="Pages made by Builder">{SITES.map(([k, n]) => <button key={k} aria-pressed={site === k} onClick={() => setSite(k)}>{n}</button>)}</div>}>It opens the page on a computer and a phone, repairs what is broken, and only then shows it to you.</Cell>
    <Cell id="studio" c="c6 nl" {...half} title={say ? 'A text goes in, a voice comes out' : 'Six seconds of paper boats'} cost={say ? '3 seconds, $0.15' : '$0.60'} inside={say ? <Say s={s} /> : undefined} top={<div className="sw1" role="group" aria-label="What Studio made"><button aria-pressed={!say} onClick={() => { setSay(false); s.stop(); }}>A film</button><button aria-pressed={say} onClick={() => setSay(true)}>A voice</button></div>}>{say ? <>Paste the words, or say what it is about. Five voices, for up to three minutes.<button type="button" className="ply" onClick={s.play}><svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor" aria-hidden="true"><path d={s.on ? 'M1 1h4v14H1zM9 1h4v14H9z' : 'M1 .500l12.500 7.500L1 15.500z'} /></svg>{s.on ? 'Pause' : 'Listen'}</button></> : 'A film is $0.10 a second, with sound. A picture is $0.12. The drawings on this page came out of this room.'}</Cell>
    <Cell id="researcher" c="c6" {...half} title="It read 14 sources and wrote one answer" cost="46 seconds, $0.08">And it said what it could not confirm: two pages turned it away, and nobody has announced prices for 2027 yet.</Cell>
    <Cell id="analyst" c="c4 nl" {...small} title="85 messy rows, one clear week" cost="$0.06">It lists every fix, and leaves the gaps for you.</Cell>
    <Cell id="writer" c="c4" {...small} title="Rough notes in, a letter out" cost="$0.06">What your notes leave open stays a blank.</Cell>
    <Cell id="assistant" c="c4" {...small} title="It asks before it sends" cost={isLater('assistant') ? 'Opens later' : '$0.05'}>{isLater('google') ? (isLater('notion') ? 'An issue or a pull request on GitHub, with your yes.' : 'A page in Notion, an issue on GitHub, with your yes.') : 'Calendar, Sheets, Notion and GitHub, with your yes.'}</Cell>
  </div>;
}
const SIX = ['robinhood', 'base', 'ethereum', 'arbitrum', 'bnb', 'solana'], NAMES = { robinhood: 'Robinhood Chain', base: 'Base', ethereum: 'Ethereum', arbitrum: 'Arbitrum', bnb: 'BNB Chain', solana: 'Solana' };
const HAND = [['till', 'The price comes first', 'It stands on the button before anything starts, and it covers the AI and the computer.'], ['keys', 'You hold the keys', 'A worker sees only the apps you switch on. Your sign-ins never reach its computer.'], ['bell', 'It rings before it sends', `You read the exact words of ${isLater('google') ? 'an issue' : 'an invite'} or a change, then say yes or no.`], ['bin', 'Failed work is free', 'If a worker cannot finish, the price is back on your balance at once.']];
const LINES = [['23:41', 'You ask for a venue, then close the laptop.', { f: 'lamp' }], ['23:52', 'Researcher has read the pages and has three that fit.', { f: 'globe' }], ['02:10', 'Web Monitor sees the fare you wait for, and writes to you.', { f: 'scope' }], ['05:30', isLater('assistant') || isLater('google') ? 'Writer has the invitation ready. It waits for you to send it.' : 'Assistant finds an hour with Dana. It waits for your yes.', { f: 'phone', day: true }], ['07:00', 'You wake up. Everything is there.', { f: 'door', day: true }]];

/** The same workers, in the chat apps people have open anyway. */
const Pocket = () => <section className="bt"><div className="rl1 pkt"><div><h2>They are also<br /><span className="it">in your chat</span></h2><p className="lead">Write what you need in Telegram or Discord. The answer comes back there, and so do alerts.</p></div>
  {[['telegram', 'Telegram', 'Just write. Worvane picks the worker.'], ['discord', 'Discord', 'Type /ask in any chat, with a file if you like.']].map(([k, n, s]) => <Link key={k} href={'/bots#' + k}><img src={`/a/${k}.svg`} alt="" width="52" height="52" /><b>{n}</b><span>{s}</span><i>See how it works</i></Link>)}</div></section>;

/** The room that belongs to the visitor: a computer of their own. */
function Ninth() {
  const m = useNarrow();
  return <section className="bt"><div className="rl1 nin"><h2>The ninth room<br /><span className="it">is yours</span></h2><p className="lead">A cloud computer that keeps your files, programs and logins. Open an agent on it, tell it to stay on, and close the laptop. From {usd(SIZES.small.hour)} an hour, and nothing while it is off.</p></div>
    <div className="bt"><Room id="own" ratio={m ? 1.06 : 2.35} fill={m ? .62 : .27} up={m ? .5 : .54} label="Your computer"><Session /></Room></div>
    <nav className="rl1 six6" aria-label="Agents for your computer">{AGENTS.map((a) => <Link key={a.id} href={'/app/computer?open=' + a.id}><img src={`/a/agents/${a.id}.svg`} alt="" />{a.name}</Link>)}<Link className="go" href="/computers">See the sizes</Link></nav></section>;
}

export function Front({ signedIn, free }) {
  const start = useStart();
  return <Page signedIn={signedIn} free={free} css={CSS + CREW_CSS}><Hero /><Doors /><Crew start={start} />
    <div className="bt"><div className="rl1"><div className="ttl"><h2>Eight rooms,<br /><span className="it">and the lights are on</span></h2><p className="lead" style={{ marginTop: 20 }}>What you see on the screens are real tasks from December 2026. {isLater('google') ? 'Only the issue is an example.' : 'Only the invite is an example.'} <Link className="u1" href="/examples" style={{ color: 'var(--tx)' }}>See more of them</Link></p></div><Plan /></div></div>
    <Pocket /><Ninth />
    <div className="bt"><div className="rl1"><div className="ttl"><h2>Nothing happens<br /><span className="it">behind your back</span></h2></div></div></div><div className="bt"><div className="rl1 hnd">{HAND.map(([f, h, p]) => <div key={h}><Obj f={f} /><h3>{h}</h3><p>{p}</p></div>)}</div></div>
    <section className="ngt" aria-label="One night"><ol className="rl1">{LINES.map(([t, p, o]) => <li key={t}><time>{t}</time><p>{p}</p><Obj {...o} /></li>)}</ol></section>
    <div className="day"><section className="bd1"><div className="rl1 led"><div><h2>No plan.<br /><span className="it">Only what you use.</span></h2><p className="lead" style={{ marginTop: 20, maxWidth: 420 }}>Start with $5 in USDG on Robinhood Chain, or in ETH, SOL, USDC or USDT. It does not expire, and what you do not use you can take out again.</p><Link className="pl gy" href="/pricing" style={{ marginTop: 28 }}>Work out your bill</Link></div>
      <ul>{ORDER.map((id) => <li key={id}><Link href={'/workers/' + PATH[id]}>{WORKERS[id].name}<span>{isLater(id) ? <small>opens later</small> : <>{usd(WORKERS[id].micros)}<small>{PRICE[id]}</small></>}</span></Link></li>)}<li><Link href="/computers">Your own computer<span>{usd(SIZES.small.hour)}<small>an hour</small></span></Link></li></ul></div></section>
      <End free={free} more="It’s done.">Good morning.</End></div></Page>;
}
