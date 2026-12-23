'use client';
import { Component, Fragment as F } from 'react';
import Link from 'next/link';

const CSS = "html{scroll-behavior:smooth}body{margin:0;background:#0B0E13}button,input{font-family:inherit}p,h3{margin:0}p{text-wrap:pretty}a{color:inherit}\n:focus-visible{outline:2px solid #F0B48C;outline-offset:3px}\n.wrap{max-width:1180px;margin:0 auto;padding-left:24px;padding-right:24px;box-sizing:border-box}\n.sc{position:absolute;top:0;left:50%;transform:translateX(-50%);background:linear-gradient(180deg,#1D3355,#54709A 28%,#EBC3AC 46%,#3A3331 78%)}\n.rot{position:absolute;height:auto;will-change:transform;animation:spin 8s linear infinite}\n@keyframes spin{from{transform:translate(-50%,-50%) rotate(0)}to{transform:translate(-50%,-50%) rotate(360deg)}}\n.ph,.burger{display:none!important}\n.b{transition:background .18s,opacity .18s}.b:hover{opacity:.88}\n.gl{background:rgba(24,32,50,.34);border:1px solid rgba(255,255,255,.34);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}\n.app{display:grid;grid-template-columns:232px minmax(0,1fr) minmax(0,1.18fr);height:600px}\n.row{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,7fr);gap:clamp(28px,5vw,72px);padding:clamp(36px,4.4vw,60px) 0;border-top:1px solid #222833;align-items:center}\n.three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}\n.wk{display:grid;grid-template-columns:200px minmax(0,1fr) 110px;gap:20px;align-items:baseline;padding:19px 0;border-top:1px solid #222833}\n.pr{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:clamp(28px,5vw,72px);align-items:start}\n.sw{position:relative;width:42px;height:26px;border-radius:99px;border:0;padding:0;cursor:pointer;flex:none;transition:background .2s}.sw::before{content:'';position:absolute;inset:-9px}.sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}.sw[aria-checked=true]::after{transform:translateX(16px)}\n.cur{position:absolute;z-index:4;transition:left .9s cubic-bezier(.5,0,.2,1),top .9s cubic-bezier(.5,0,.2,1);filter:drop-shadow(0 2px 4px rgba(0,0,0,.35))}\n.caret{display:inline-block;width:1.5px;height:1.05em;background:currentColor;vertical-align:-.16em;margin-left:1px;animation:bl 1s steps(2) infinite}@keyframes bl{50%{opacity:0}}\n.foot{display:grid;grid-template-columns:2fr 1fr 1fr;gap:32px}\n@media (max-width:900px){\n.dk,.nav,.sidebar,.hidm{display:none!important}.ph{display:block!important}.burger{display:inline-flex!important}\n.wrap{padding-left:20px;padding-right:20px}\n.top{height:640px!important}.app{grid-template-columns:minmax(0,1fr);height:auto}.pane{border-left:0!important;border-top:1px solid #222833}\n.row,.three,.pr{grid-template-columns:minmax(0,1fr)}.row{padding:40px 0}\n.wk{grid-template-columns:minmax(0,1fr) auto;gap:4px 14px}.wk p{grid-column:1/-1;grid-row:2}\n.endsc{top:-250px!important;clip-path:inset(260px 0 0 0)!important}.end{height:540px!important}.endt{padding-top:60px!important}.foot{grid-template-columns:1fr 1fr}.foot>div:first-child{grid-column:1/-1}\n}\n@media (prefers-reduced-motion:reduce){.rot{animation-play-state:paused!important}.caret{animation:none}.cur{transition:none}}";

export class Home extends Component {
constructor(p) {
super(p);
this.state = { menu: false, j: 0, k: 6, hold: false, fk: 60, fh: false, fv: null, ap: '', tl: [1, 1, 1, 0, 1], ag: 0, by: 0, sc: [1, 1, 0], top: 0, coin: 0 };
}
componentDidMount() {
if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
this.setState({ k: 0, fk: 0 });
this.t1 = setInterval(() => { if (this.state.hold) return; const k = this.state.k + 1; if (k > 9) this.setState({ k: 0, j: (this.state.j + 1) % 3 }); else this.setState({ k }); }, 1300);
this.t2 = setInterval(() => { if (!this.state.fh) this.setState({ fk: this.state.fk > 90 ? 0 : this.state.fk + 1 }); }, 110);
}
componentWillUnmount() { clearInterval(this.t1); clearInterval(this.t2); }
renderVals() {
const s = this.state, k = s.k, set = (o) => () => this.setState(o);
const J = [
{ name: 'Find a flight', who: 'Researcher', dot: '#F0B48C', title: 'Find a flight to Tokyo', ask: 'Find me a nonstop from Chicago to Tokyo in March, under $900.', steps: ['Opened three fare sites', 'Read 24 fares', 'Checked bag and change rules'], ans: 'March 12 is the best fit: nonstop, $812, one bag included. The cheaper ones have long stops.', url: 'fares.example/ord-tokyo', t: 'Chicago to Tokyo', sub: '24 fares', best: 2, rows: [['March 9', 'Nonstop, 13h 10m', 'No bag', '$894'], ['March 10', 'One stop, 24h', 'One bag', '$738'], ['March 12', 'Nonstop, 13h 05m', 'One bag', '$812'], ['March 14', 'Nonstop, 13h 20m', 'One bag', '$967'], ['March 17', 'One stop, 19h', 'No bag', '$779']], cur: [['60%', '30%'], ['34%', '42%'], ['70%', '58%'], ['40%', '80%'], ['78%', '55%']] },
{ name: 'Sort the inbox', who: 'Assistant', dot: '#7FB0E8', title: 'Sort the inbox', ask: 'Sort my inbox. Leave only what needs an answer from me.', steps: ['Read 46 emails', 'Filed 42 of them', 'Drafted four replies'], ans: 'Four emails need you. The drafts are ready to read, and nothing has been sent.', url: 'mail.example/needs-you', t: 'Needs you', sub: '4 of 46', best: 0, rows: [['Dana Reyes', 'Contract dates', 'Draft ready', 'Today'], ['Marcus Lee', 'Invoice 214', 'Draft ready', 'Today'], ['Priya Nair', 'Photo shoot', 'Draft ready', 'Thu'], ['Tom Becker', 'Delivery slot', 'Draft ready', 'Fri']], cur: [['30%', '30%'], ['62%', '44%'], ['44%', '58%'], ['66%', '72%'], ['36%', '32%']] },
{ name: 'Chart the sales', who: 'Data Analyst', dot: '#8CC9A1', title: 'Chart the weekly sales', ask: 'Turn the sales sheet into one chart I can show on Monday.', steps: ['Opened 214 rows', 'Fixed 14 empty cells', 'Drew the chart'], ans: 'Week 7 is the best so far. I noted the two weeks that had missing days.', url: 'sheets.example/weekly-sales', t: 'Sales by week', sub: 'Thousand USD', best: 6, bar: [38, 52, 45, 61, 58, 74, 96, 80], rows: [], cur: [['24%', '70%'], ['44%', '60%'], ['60%', '50%'], ['76%', '34%'], ['80%', '30%']] }
];
const c = J[s.j], cu = c.cur[Math.min(4, Math.floor(k / 1.4))], fin = k >= 6;
const F = ['Large room, 4th floor', 'Thursday, 2 pm to 3 pm', 'Dana, Marcus and Priya'], L = F.map((x, i) => F.slice(0, i).join('').length);
const fv = s.fv || F.map((x, i) => x.slice(0, Math.max(0, s.fk - L[i])));
const T = [['Gmail', '/a/gmail.svg', 'Can read and draft'], ['Calendar', '/a/googlecalendar.svg', 'Can read and suggest times'], ['Sheets', '/a/googlesheets.svg', 'Can read, edits when you approve'], ['Notion', '/a/notion.svg', 'Can read'], ['GitHub', '/a/github.svg', 'Can read, asks before it writes']];
const on = (b) => b ? '#4C7FBF' : '#39424F';
return {
menu: s.menu, toggleMenu: set({ menu: !s.menu }),
jobs: J.map((x, i) => ({ name: x.name, who: x.who, dot: x.dot, on: i === s.j, bg: i === s.j ? '#212834' : 'transparent', pick: set({ j: i, k: 0, hold: false }) })),
title: c.title, ask: c.ask, who: c.who, answer: c.ans, ansO: fin ? 1 : 0,
steps: c.steps.map((t, i) => ({ t, o: k > i * 1.6 ? 1 : 0.7, c: k > i * 1.6 + 1 ? '#C3CAD5' : '#9BA5B4', k: k > i * 1.6 + 1 ? '#8CC9A1' : '#8E98A8', d: k > i * 1.6 + 1 ? 'M5 12.5l4.5 4.5L19 7.5' : 'M12 7v5l3 2M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17' })),
pc: s.hold ? 'You have the mouse' : c.who + "'s computer", take: set({ hold: !s.hold }), tLb: s.hold ? 'Hand back' : 'Take over', tBg: s.hold ? '#F0B48C' : 'transparent', tFg: s.hold ? '#22130A' : '#ECEEF2', ring: s.hold ? '3px' : '0px',
url: c.url, pgT: c.t, pgS: c.sub, isTab: !c.bar, isBar: !!c.bar, cx: cu[0], cy: cu[1], cO: s.hold ? 0 : 1,
rows: c.rows.map((r, i) => ({ a: r[0], b: r[1], c: r[2], d: r[3], bg: fin && i === c.best ? '#FBE9DC' : 'transparent' })),
bars: (c.bar || []).map((v, i) => ({ n: i + 1, h: (k > 1 ? v : 3) + '%', c: fin && i === c.best ? '#D98653' : '#7C9CC4' })),
fWho: s.fh ? 'You have the mouse' : 'Assistant is typing', fLb: s.fh ? 'Hand back' : 'Take over', fRing: s.fh ? '3px' : '0px', fTake: set(s.fh ? { fh: false, fv: null, fk: 0 } : { fh: true, fv: F.slice() }),
form: ['Room', 'When', 'Who is coming'].map((l, i) => ({ l, v: fv[i], ro: !s.fh, bc: !s.fh && s.fk >= L[i] && s.fk < L[i] + F[i].length ? '#4C7FBF' : '#CBD2DC', set: (e) => { const n = fv.slice(); n[i] = e.target.value; if (s.fh) this.setState({ fv: n }); } })),
apT: s.ap === 'y' ? 'Approved. It is on its way.' : s.ap === 'n' ? 'Rejected. The draft is saved.' : 'Send this email?', apA: !s.ap, apB: !!s.ap, apY: set({ ap: 'y' }), apN: set({ ap: 'n' }), apR: set({ ap: '' }),
tools: T.map((t, i) => ({ n: t[0], i: t[1], s: s.tl[i] ? t[2] : 'No access', on: !!s.tl[i], bg: on(s.tl[i]), ln: i === 4 ? 'transparent' : '#222833', flip: () => { const n = s.tl.slice(); n[i] = n[i] ? 0 : 1; this.setState({ tl: n }); } })),
agents: ['Recipe Scout', 'Bug Triage', 'Rent Finder'].map((n, i) => ({ n, on: i === s.ag, bc: i === s.ag ? '#F6F3F0' : '#38414F', bg: i === s.ag ? '#F6F3F0' : 'transparent', fg: i === s.ag ? '#11151C' : '#ECEEF2', pick: set({ ag: i }) })),
agJob: ['Three quick dinners for four, no pork, with a shopping list by aisle.', 'Read new issues every morning and say which three matter most.', 'Two bedrooms near a train stop, under $2,400, sorted by commute.'][s.ag],
bring: ['Claude Code', 'Codex'].map((n, i) => ({ n, on: i === s.by, bc: i === s.by ? '#F6F3F0' : '#38414F', bg: i === s.by ? '#F6F3F0' : 'transparent', fg: i === s.by ? '#11151C' : '#ECEEF2', pick: set({ by: i }) })),
byJob: ['Fix the failing test in the checkout service.', 'Add a dark theme to the settings page.'][s.by],
byNote: ['Uses your own Claude account or API key', 'Uses your own ChatGPT account or API key'][s.by],
agNote: ['May use the web and files', 'May use GitHub', 'May use the web'][s.ag],
sched: [['Morning summary', 'Every day at 07:00'], ['Price watch', 'Every two hours'], ['Weekly report', 'Fridays at 16:00']].map((x, i) => ({ n: x[0], t: x[1], on: !!s.sc[i], bg: on(s.sc[i]), flip: () => { const n = s.sc.slice(); n[i] = n[i] ? 0 : 1; this.setState({ sc: n }); } })),
mem: ['Keeps mornings free for deep work', 'Prefers window seats', 'Reports in US dollars', 'Dana handles contracts'].map((t) => ({ t })),
team: [['Researcher', 'Reads the sources, checks them against each other, and gives one answer with links.', '$0.08'], ['Assistant', 'Sorts the inbox, drafts replies and keeps the calendar straight.', '$0.05'], ['Web Monitor', 'Watches a page day and night and writes when it changes.', '$0.02 a day'], ['Data Analyst', 'Cleans a messy spreadsheet and turns it into a chart you can show.', '$0.06'], ['Writer', 'Turns rough notes into a page that sounds like you.', '$0.06']].map((x) => ({ n: x[0], t: x[1], p: x[2] })),
tops: [5, 20, 50].map((v, i) => ({ n: '$' + v, on: i === s.top, bc: i === s.top ? '#F0B48C' : '#2B323E', bg: i === s.top ? '#1E232C' : 'transparent', pick: set({ top: i }) })),
coins: [['ETH', '/a/eth.svg'], ['SOL', '/a/sol.svg'], ['USDC', '/a/usdc.svg'], ['USDT', '/a/usdt.svg']].map((x, i) => ({ n: x[0], i: x[1], on: i === s.coin, bc: i === s.coin ? '#F0B48C' : '#2B323E', bg: i === s.coin ? '#1E232C' : 'transparent', pick: set({ coin: i }) })),
enough: ['60', '250', '620'][s.top] + ' research tasks', payLb: 'Add $' + [5, 20, 50][s.top] + ' with ' + ['ETH', 'SOL', 'USDC', 'USDT'][s.coin]
};
}
render() {
const v = this.renderVals();
return (
<>
<style dangerouslySetInnerHTML={{ __html: CSS }} />
<main id="top" style={{ background: "#0B0E13", color: "#ECEEF2", fontFamily: "'Geist', system-ui, sans-serif", fontSize: "17px", lineHeight: "1.5", overflow: "hidden", position: "relative", WebkitFontSmoothing: "antialiased" }}>
<section style={{ position: "relative" }}>
<div className="sc dk" aria-hidden="true" style={{ width: "max(100%, 1440px)", aspectRatio: "1440 / 1000" }}><img src="/a/hero-d.webp" alt="" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "19.605%", top: "50.922%", width: "7.308%", opacity: "0.96", transform: "translate(-50%, -50%) rotate(17deg)", animationDuration: "7.5s", animationDelay: "-0.0s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "11.141%", top: "57.031%", width: "12.074%", opacity: "0.97", transform: "translate(-50%, -50%) rotate(58deg)", animationDuration: "8.2s", animationDelay: "-1.7s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "54.163%", top: "46.902%", width: "3.857%", opacity: "0.94", transform: "translate(-50%, -50%) rotate(99deg)", animationDuration: "7.9s", animationDelay: "-3.4s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "56.612%", top: "46.612%", width: "5.049%", opacity: "0.95", transform: "translate(-50%, -50%) rotate(20deg)", animationDuration: "8.6s", animationDelay: "-5.1s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "63.301%", top: "45.136%", width: "6.773%", opacity: "0.96", transform: "translate(-50%, -50%) rotate(61deg)", animationDuration: "7.2s", animationDelay: "-6.8s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "74.974%", top: "44.076%", width: "9.135%", opacity: "0.97", transform: "translate(-50%, -50%) rotate(102deg)", animationDuration: "8.0s", animationDelay: "-8.5s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "90.130%", top: "41.849%", width: "12.287%", opacity: "0.98", transform: "translate(-50%, -50%) rotate(23deg)", animationDuration: "7.7s", animationDelay: "-10.2s" }} /></div>
<div className="sc ph" aria-hidden="true" style={{ width: "max(100%, 390px)", aspectRatio: "390 / 860" }}><img src="/a/hero-p.webp" alt="" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "13.319%", top: "54.594%", width: "7.192%", opacity: "0.94", transform: "translate(-50%, -50%) rotate(99deg)", animationDuration: "7.9s", animationDelay: "-3.4s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "17.886%", top: "54.423%", width: "9.415%", opacity: "0.95", transform: "translate(-50%, -50%) rotate(20deg)", animationDuration: "8.6s", animationDelay: "-5.1s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "30.359%", top: "53.556%", width: "12.631%", opacity: "0.96", transform: "translate(-50%, -50%) rotate(61deg)", animationDuration: "7.2s", animationDelay: "-6.8s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "52.128%", top: "52.934%", width: "17.034%", opacity: "0.97", transform: "translate(-50%, -50%) rotate(102deg)", animationDuration: "8.0s", animationDelay: "-8.5s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "80.391%", top: "51.626%", width: "22.913%", opacity: "0.98", transform: "translate(-50%, -50%) rotate(23deg)", animationDuration: "7.7s", animationDelay: "-10.2s" }} /></div>
<div className="dk" aria-hidden="true" style={{ position: "absolute", inset: "0 0 auto", height: "1001px", background: "linear-gradient(180deg, rgba(11,14,19,0.12), rgba(11,14,19,0) 30%, rgba(11,14,19,0) 60%, #0B0E13 98%)" }} />
<div className="ph" aria-hidden="true" style={{ position: "absolute", inset: "0 0 auto", height: "861px", background: "linear-gradient(180deg, rgba(11,14,19,0) 66%, #0B0E13 98%)" }} />
<div className="top" style={{ position: "relative", zIndex: "3", height: "660px" }}>
<header className="wrap" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "18px", position: "relative" }}><a href="#top" style={{ display: "flex", alignItems: "center", gap: "9px", textDecoration: "none", fontSize: "20px", fontWeight: "600", letterSpacing: "-0.02em", color: "#FFFFFF" }}><svg width="22" height="22" viewBox="0 0 96 96" fill="currentColor" aria-hidden="true"><path d="M46 46H6A40 40 0 0 1 46 6Z" /><path d="M50 6H90V46A40 40 0 0 1 50 6Z" /><path d="M50 50H90A40 40 0 0 1 50 90Z" /><path d="M46 50V90A40 40 0 0 1 6 50Z" /></svg>Worvane</a>
<nav className="nav" aria-label="Main" style={{ display: "flex", gap: "32px", fontSize: "16px", position: "absolute", left: "50%", transform: "translateX(-50%)" }}><a href="#computer" style={{ textDecoration: "none" }}>Features</a><a href="#workers" style={{ textDecoration: "none" }}>Workers</a><a href="#pricing" style={{ textDecoration: "none" }}>Pricing</a><Link href="/help" style={{ textDecoration: "none" }}>Help</Link></nav>
<div style={{ display: "flex", gap: "8px" }}><Link className="b" href={this.props.signedIn ? '/app' : '/sign-in'} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px", height: "50px", padding: "0 24px", borderRadius: "99px", border: "0", background: "#F6F3F0", color: "#11151C", fontSize: "17px", fontWeight: "500", textDecoration: "none", whiteSpace: "nowrap", cursor: "pointer", height: "42px", padding: "0 17px", fontSize: "16px" }}>{this.props.signedIn ? 'Dashboard' : 'Get started'}</Link>
<button className="burger gl" onClick={v.toggleMenu} aria-expanded={v.menu} aria-label="Menu" style={{ width: "42px", height: "42px", borderRadius: "99px", alignItems: "center", justifyContent: "center", color: "#FFFFFF", padding: "0", cursor: "pointer" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8.500h16M4 15.500h16" /></svg></button></div>
{v.menu && <>
<button onClick={v.toggleMenu} aria-label="Close menu" style={{ position: "fixed", inset: "0", zIndex: "8", border: "0", background: "rgba(6,9,14,0.6)" }} />
<div style={{ position: "absolute", zIndex: "9", top: "72px", left: "20px", right: "20px", background: "#151A22", border: "1px solid #222833", borderRadius: "18px", padding: "8px 20px", display: "flex", flexDirection: "column", fontSize: "19px" }}><a href="#computer" onClick={v.toggleMenu} style={{ textDecoration: "none", padding: "14px 0" }}>Features</a><a href="#workers" onClick={v.toggleMenu} style={{ textDecoration: "none", padding: "14px 0", borderTop: "1px solid #222833" }}>Workers</a><a href="#pricing" onClick={v.toggleMenu} style={{ textDecoration: "none", padding: "14px 0", borderTop: "1px solid #222833" }}>Pricing</a><Link href="/help" style={{ textDecoration: "none", padding: "14px 0", borderTop: "1px solid #222833" }}>Help</Link></div></>}</header>
<div style={{ textAlign: "center", padding: "clamp(38px, 5.4vw, 78px) 20px 0" }}>
<h1 style={{ fontFamily: "'Newsreader', Georgia, serif", fontWeight: "400", letterSpacing: "-0.024em", textWrap: "balance", margin: "0", fontSize: "clamp(44px, 5.2vw, 74px)", lineHeight: "1.05", color: "#FFFFFF", maxWidth: "900px", margin: "0 auto" }}>Hire AI workers by the task</h1>
<p style={{ fontSize: "clamp(17px, 1.35vw, 19px)", maxWidth: "540px", margin: "18px auto 0", color: "#F1F3F8", textWrap: "balance" }}>No subscription. You see the price before a worker starts, from $0.02 to $0.08, and each one brings its own cloud computer.{this.props.free && ' Your first task is on us.'}</p>
<div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "10px", marginTop: "26px" }}><Link className="b" href={this.props.signedIn ? '/app' : '/sign-in'} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px", height: "50px", padding: "0 24px", borderRadius: "99px", border: "0", background: "#F6F3F0", color: "#11151C", fontSize: "17px", fontWeight: "500", textDecoration: "none", whiteSpace: "nowrap", cursor: "pointer" }}>{this.props.signedIn ? 'Open dashboard' : 'Get started'}{' '}<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></Link><a className="b gl hidm" href="#app" style={{ display: "inline-flex", alignItems: "center", height: "48px", padding: "0 22px", borderRadius: "99px", color: "#FFFFFF", fontSize: "17px", fontWeight: "500", textDecoration: "none" }}>Watch it work</a></div></div></div>
<div id="app" className="wrap" style={{ position: "relative", zIndex: "2" }}>
<div style={{ borderRadius: "16px", overflow: "hidden", background: "#0E1218", border: "1px solid #2B323E", boxShadow: "0 40px 100px -30px rgba(0,0,0,0.85)", fontSize: "15px" }}>
<div className="app">
<div className="sidebar" style={{ background: "#11151C", borderRight: "1px solid #222833", padding: "14px 12px", boxSizing: "border-box" }}>
<div style={{ display: "flex", alignItems: "center", gap: "9px", padding: "4px 8px 14px", fontWeight: "600" }}><svg width="18" height="18" viewBox="0 0 96 96" fill="currentColor" aria-hidden="true"><path d="M46 46H6A40 40 0 0 1 46 6Z" /><path d="M50 6H90V46A40 40 0 0 1 50 6Z" /><path d="M50 50H90A40 40 0 0 1 50 90Z" /><path d="M46 50V90A40 40 0 0 1 6 50Z" /></svg>Maya's team</div>
<div style={{ display: "flex", gap: "4px", color: "#A2ABBA", paddingBottom: "14px" }}><span style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "#212834", color: "#FFFFFF", borderRadius: "9px", padding: "7px 12px" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5.500h16v11H9.500L5 20v-3.500H4z" /></svg>Tasks</span><span style={{ padding: "8px 9px" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3.500h8l4 4v13H6zM14 3.500v4h4" /></svg></span><span style={{ padding: "8px 9px" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.500 6h15v14h-15zM4.500 10h15M8.500 3.500V7M15.500 3.500V7" /></svg></span><span style={{ padding: "8px 9px" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.500 4.500h6v6h-6zM13.500 4.500h6v6h-6zM4.500 13.500h6v6h-6zM13.500 13.500h6v6h-6z" /></svg></span></div>
<div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px" }}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>New task</div>
<div style={{ fontSize: "13px", color: "#8E98A8", padding: "16px 10px 6px" }}>Running</div>
{(v.jobs || []).map((j, i_) => <F key={j.key ?? i_}>
<button onClick={j.pick} aria-pressed={j.on} style={{ display: "flex", gap: "10px", width: "100%", border: "0", borderRadius: "9px", background: j.bg, color: "#ECEEF2", fontSize: "15px", lineHeight: "1.35", padding: "9px 10px", textAlign: "left", cursor: "pointer" }}><span aria-hidden="true" style={{ flex: "none", width: "7px", height: "7px", marginTop: "7px", borderRadius: "50%", background: j.dot }} /><span>{j.name}<span style={{ display: "block", fontSize: "13px", color: "#8E98A8" }}>{j.who}</span></span></button></F>)}
<div style={{ fontSize: "13px", color: "#8E98A8", padding: "16px 10px 6px" }}>Finished</div>
<div style={{ padding: "8px 10px 8px 27px", color: "#C3CAD5" }}>Weekly report
<div style={{ fontSize: "13px", color: "#8E98A8" }}>$0.06, yesterday</div></div></div>
<div style={{ display: "flex", flexDirection: "column", minWidth: "0", minHeight: "0" }}>
<div className="ph" style={{ borderBottom: "1px solid #222833" }}>
<div style={{ display: "flex", gap: "6px", overflowX: "auto", padding: "10px" }}>
{(v.jobs || []).map((j, i_) => <F key={j.key ?? i_}>
<button onClick={j.pick} aria-pressed={j.on} style={{ flex: "none", height: "40px", border: "0", borderRadius: "9px", background: j.bg, color: "#ECEEF2", fontSize: "15px", padding: "0 13px", cursor: "pointer" }}>{j.name}</button></F>)}</div></div>
<div className="hidm" style={{ display: "flex", alignItems: "center", height: "46px", padding: "0 18px", borderBottom: "1px solid #222833", color: "#C3CAD5" }}>{v.title}</div>
<div style={{ flex: "1", padding: "20px 20px 8px", display: "flex", flexDirection: "column", gap: "14px", minHeight: "330px", boxSizing: "border-box" }}>
<div style={{ alignSelf: "flex-end", maxWidth: "86%", background: "#27415F", borderRadius: "14px 14px 4px 14px", padding: "10px 14px", lineHeight: "1.45" }}>{v.ask}</div>
<div>
{(v.steps || []).map((s, i_) => <F key={s.key ?? i_}>
<div style={{ display: "flex", alignItems: "center", gap: "9px", padding: "4px 0", color: s.c, opacity: s.o, transition: "opacity 0.4s" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={s.k} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={s.d} /></svg>{s.t}</div></F>)}</div>
<div style={{ lineHeight: "1.55", opacity: v.ansO, transition: "opacity 0.5s" }}>{v.answer}</div></div>
<div style={{ margin: "0 14px 14px", border: "1px solid #2B323E", borderRadius: "13px", background: "#151A22", padding: "11px 11px 11px 15px", display: "flex", alignItems: "center", justifyContent: "space-between", color: "#97A1B0" }}><span>{"Reply to "}{v.who}</span><span style={{ display: "grid", placeItems: "center", width: "32px", height: "32px", borderRadius: "9px", background: "#F6F3F0", color: "#11151C" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg></span></div></div>
<div className="pane" style={{ borderLeft: "1px solid #222833", display: "flex", flexDirection: "column", minWidth: "0", background: "#11151C" }}>
<div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: "46px", padding: "0 8px 0 16px", color: "#C3CAD5", flex: "none" }}><span>{v.pc}</span>
<button className="b" onClick={v.take} style={{ height: "32px", padding: "0 13px", borderRadius: "8px", border: "1px solid #38414F", background: v.tBg, color: v.tFg, fontSize: "14px", fontWeight: "500", cursor: "pointer" }}>{v.tLb}</button></div>
<div style={{ flex: "1", margin: "0 10px 10px", borderRadius: "10px", overflow: "hidden", background: "#FFFFFF", color: "#1A212C", position: "relative", minHeight: "400px", boxShadow: `0 0 0 ${v.ring} #F0B48C`, transition: "box-shadow 0.2s" }}>
<div style={{ display: "flex", alignItems: "center", gap: "10px", background: "#E7EAEF", padding: "8px 10px", fontSize: "13.5px", color: "#4A5565" }}><span style={{ flex: "1", display: "flex", alignItems: "center", gap: "7px", background: "#FFFFFF", borderRadius: "7px", padding: "6px 11px", minWidth: "0", overflow: "hidden", whiteSpace: "nowrap" }}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5.500 11h13v9h-13z" /></svg>{v.url}</span></div>
<div style={{ padding: "18px 20px" }}>
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px" }}>
<div style={{ fontSize: "20px", fontWeight: "600", letterSpacing: "-0.015em" }}>{v.pgT}</div>
<div style={{ fontSize: "14px", color: "#5B6675", whiteSpace: "nowrap" }}>{v.pgS}</div></div>
{v.isTab && <>
<div style={{ marginTop: "10px" }}>
{(v.rows || []).map((r, i_) => <F key={r.key ?? i_}>
<div style={{ display: "grid", gridTemplateColumns: "1.5fr 0.9fr auto", gap: "10px", alignItems: "center", padding: "11px 10px", margin: "0 -10px", borderBottom: "1px solid #E7EAEF", borderRadius: "8px", background: r.bg, transition: "background 0.4s" }}><span><span style={{ fontWeight: "500" }}>{r.a}</span><span style={{ display: "block", fontSize: "13.5px", color: "#5B6675" }}>{r.b}</span></span><span style={{ fontSize: "14px", color: "#4A5565" }}>{r.c}</span><span style={{ fontWeight: "600", fontVariantNumeric: "tabular-nums" }}>{r.d}</span></div></F>)}</div></>}
{v.isBar && <>
<div>
<div style={{ display: "flex", alignItems: "flex-end", gap: "9px", height: "248px", marginTop: "22px", borderBottom: "1px solid #C9D0DA" }}>
{(v.bars || []).map((b, i_) => <F key={b.key ?? i_}>
<div style={{ flex: "1", height: b.h, background: b.c, borderRadius: "3px 3px 0 0", transition: "height 0.7s ease" }} /></F>)}</div>
<div style={{ display: "flex", gap: "9px", fontSize: "13px", color: "#5B6675", marginTop: "7px", textAlign: "center" }}>
{(v.bars || []).map((b, i_) => <F key={b.key ?? i_}><span style={{ flex: "1" }}>{b.n}</span></F>)}</div></div></>}</div><svg className="cur" width="22" height="24" viewBox="0 0 24 26" aria-hidden="true" style={{ left: v.cx, top: v.cy, opacity: v.cO }}><path d="M4 2l15 12.500-7.200.8L8.200 22z" fill="#11151C" stroke="#FFFFFF" strokeWidth="1.800" strokeLinejoin="round" /></svg></div></div></div></div></div></section>
<section id="computer" className="wrap" style={{ paddingTop: "clamp(88px, 10vw, 150px)" }}>
<div style={{ maxWidth: "640px", marginBottom: "clamp(36px, 4vw, 56px)" }}>
<h2 style={{ fontFamily: "'Newsreader', Georgia, serif", fontWeight: "400", letterSpacing: "-0.024em", textWrap: "balance", margin: "0", fontSize: "clamp(36px, 4.1vw, 56px)", lineHeight: "1.08" }}>A computer of its own</h2>
<p style={{ color: "#A2ABBA", fontSize: "18px", marginTop: "14px" }}>Each worker gets a cloud computer with its own browser, files and network. You can have one too.</p></div>
<div className="row">
<div>
<h3 style={{ fontSize: "23px", fontWeight: "500", letterSpacing: "-0.015em" }}>Let it work. Step in any time.</h3>
<p style={{ color: "#A2ABBA", marginTop: "10px" }}>Watch the screen live. Take the mouse to finish a step yourself, then hand it back.</p></div>
<div style={{ background: "url('/a/fog.webp') center / cover", border: "1px solid #2B323E", borderRadius: "18px", padding: "clamp(16px, 3.4vw, 46px)" }}>
<div style={{ background: "#FFFFFF", color: "#1A212C", borderRadius: "12px", overflow: "hidden", boxShadow: `0 0 0 ${v.fRing} #F0B48C`, transition: "box-shadow 0.2s" }}>
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#E7EAEF", padding: "8px 8px 8px 15px", fontSize: "14.5px", color: "#4A5565" }}><span>{v.fWho}</span>
<button className="b" onClick={v.fTake} style={{ height: "36px", padding: "0 14px", border: "0", borderRadius: "8px", background: "#11151C", color: "#FFFFFF", fontSize: "14.5px", fontWeight: "500", cursor: "pointer" }}>{v.fLb}</button></div>
<div style={{ padding: "20px clamp(16px, 2.4vw, 28px) 24px" }}>
<div style={{ fontSize: "19px", fontWeight: "600" }}>Book a meeting room</div>
<div style={{ display: "grid", gap: "12px", marginTop: "14px", fontSize: "15px" }}>
{(v.form || []).map((f, i_) => <F key={f.key ?? i_}><label style={{ display: "block", color: "#4A5565" }}>{f.l}<input value={f.v} onChange={f.set} readOnly={f.ro} style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: "4px", height: "44px", border: `1.5px solid ${f.bc}`, borderRadius: "9px", padding: "0 13px", fontSize: "16px", color: "#1A212C", background: "#FFFFFF" }} /></label></F>)}</div></div></div></div></div>
<div className="row">
<div>
<h3 style={{ fontSize: "23px", fontWeight: "500", letterSpacing: "-0.015em" }}>It asks before it acts</h3>
<p style={{ color: "#A2ABBA", marginTop: "10px" }}>Reading and drafting it does alone. Sending, adding and changing wait for your approval.</p></div>
<div style={{ background: "url('/a/sky.webp') center / cover", border: "1px solid #2B323E", borderRadius: "18px", padding: "clamp(16px, 3.4vw, 46px)" }}>
<div style={{ boxShadow: "0 24px 50px -20px rgba(0,0,0,0.6)", background: "#171C25", border: "1px solid #2B323E", borderRadius: "12px", padding: "20px clamp(16px, 2.4vw, 26px)" }}>
<div style={{ display: "flex", alignItems: "center", gap: "12px" }}><span style={{ display: "grid", placeItems: "center", width: "40px", height: "40px", borderRadius: "10px", background: "#FFFFFF" }}><img src="/a/gmail.svg" alt="" width="22" height="22" /></span>
<div style={{ lineHeight: "1.35" }}>
<div style={{ fontWeight: "500" }}>{v.apT}</div>
<div style={{ color: "#A2ABBA", fontSize: "15px" }}>To Dana Reyes, from Assistant</div></div></div>
<p style={{ marginTop: "16px", padding: "15px 17px", background: "#0F131A", borderRadius: "10px", lineHeight: "1.55" }}>Hi Dana, the contract dates work on our side. Could we sign on Thursday at 2 pm?</p>
<div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
{v.apA && <>
<button className="b" onClick={v.apY} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px", height: "50px", padding: "0 24px", borderRadius: "99px", border: "0", background: "#F6F3F0", color: "#11151C", fontSize: "17px", fontWeight: "500", textDecoration: "none", whiteSpace: "nowrap", cursor: "pointer", height: "44px", fontSize: "16px", borderRadius: "10px", padding: "0 20px" }}>Approve</button>
<button className="b" onClick={v.apN} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px", height: "50px", padding: "0 24px", borderRadius: "99px", border: "0", background: "#F6F3F0", color: "#11151C", fontSize: "17px", fontWeight: "500", textDecoration: "none", whiteSpace: "nowrap", cursor: "pointer", height: "44px", fontSize: "16px", borderRadius: "10px", padding: "0 20px", background: "#2A3240", color: "#FFFFFF" }}>Reject</button></>}
{v.apB && <>
<button className="b" onClick={v.apR} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px", height: "50px", padding: "0 24px", borderRadius: "99px", border: "0", background: "#F6F3F0", color: "#11151C", fontSize: "17px", fontWeight: "500", textDecoration: "none", whiteSpace: "nowrap", cursor: "pointer", height: "44px", fontSize: "16px", borderRadius: "10px", padding: "0 20px", background: "#2A3240", color: "#FFFFFF" }}>Undo</button></>}</div></div></div></div>
<div className="row">
<div>
<h3 style={{ fontSize: "23px", fontWeight: "500", letterSpacing: "-0.015em" }}>Works in the tools you use</h3>
<p style={{ color: "#A2ABBA", marginTop: "10px" }}>Connect an app once and choose who may use it. Switch it off and access ends at once.</p></div>
<div style={{ background: "url('/a/fog.webp') center / cover", border: "1px solid #2B323E", borderRadius: "18px", padding: "clamp(16px, 3.4vw, 46px)" }}>
<div style={{ background: "#12161D", borderRadius: "13px", boxShadow: "0 24px 50px -20px rgba(0,0,0,0.6)", padding: "4px clamp(16px, 2.2vw, 24px)" }}>
{(v.tools || []).map((t, i_) => <F key={t.key ?? i_}>
<div style={{ display: "flex", alignItems: "center", gap: "14px", padding: "13px 0", borderBottom: `1px solid ${t.ln}` }}><span style={{ display: "grid", placeItems: "center", width: "38px", height: "38px", borderRadius: "9px", background: "#FFFFFF", flex: "none" }}><img src={t.i} alt="" width="21" height="21" /></span>
<div style={{ flex: "1", minWidth: "0", lineHeight: "1.35" }}>
<div style={{ fontWeight: "500" }}>{t.n}</div>
<div style={{ color: "#A2ABBA", fontSize: "15px" }}>{t.s}</div></div>
<button className="sw" role="switch" aria-checked={t.on} aria-label={t.n} onClick={t.flip} style={{ background: t.bg }} /></div></F>)}</div></div></div>
<div className="row">
<div>
<h3 style={{ fontSize: "23px", fontWeight: "500", letterSpacing: "-0.015em" }}>Make a worker of your own</h3>
<p style={{ color: "#A2ABBA", marginTop: "10px" }}>Describe the job in plain words and choose what it may use. It is ready at once.</p></div>
<div style={{ background: "url('/a/sky.webp') center / cover", border: "1px solid #2B323E", borderRadius: "18px", padding: "clamp(16px, 3.4vw, 46px)" }}>
<div style={{ borderRadius: "14px", background: "#171C25", boxShadow: "0 24px 50px -20px rgba(0,0,0,0.6)", padding: "18px" }}>
<div style={{ minHeight: "66px", paddingBottom: "12px", boxSizing: "border-box" }}>{v.agJob}<span className="caret" /></div>
<div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
{(v.agents || []).map((a, i_) => <F key={a.key ?? i_}>
<button className="b" onClick={a.pick} aria-pressed={a.on} style={{ height: "40px", padding: "0 15px", borderRadius: "9px", border: `1px solid ${a.bc}`, background: a.bg, color: a.fg, fontSize: "15px", fontWeight: "500", cursor: "pointer" }}>{a.n}</button></F>)}</div>
<p style={{ color: "#A2ABBA", marginTop: "14px", paddingTop: "13px", borderTop: "1px solid #2B323E", fontSize: "15px" }}>{v.agNote}</p></div></div></div>
<div className="row" style={{ borderBottom: "1px solid #222833" }}>
<div>
<h3 style={{ fontSize: "23px", fontWeight: "500", letterSpacing: "-0.015em" }}>Bring your own agent</h3>
<p style={{ color: "#A2ABBA", marginTop: "10px" }}>Run Claude Code or Codex on a cloud computer that keeps your files and sign-ins. Sign in there with your own account.</p></div>
<div style={{ background: "url('/a/fog.webp') center / cover", border: "1px solid #2B323E", borderRadius: "18px", padding: "clamp(16px, 3.4vw, 46px)" }}>
<div style={{ borderRadius: "14px", background: "#171C25", boxShadow: "0 24px 50px -20px rgba(0,0,0,0.6)", padding: "18px" }}>
<div style={{ minHeight: "66px", paddingBottom: "12px", boxSizing: "border-box" }}>{v.byJob}<span className="caret" /></div>
<div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
{(v.bring || []).map((a, i_) => <F key={a.key ?? i_}>
<button className="b" onClick={a.pick} aria-pressed={a.on} style={{ height: "40px", padding: "0 15px", borderRadius: "9px", border: `1px solid ${a.bc}`, background: a.bg, color: a.fg, fontSize: "15px", fontWeight: "500", cursor: "pointer" }}>{a.n}</button></F>)}</div>
<p style={{ color: "#A2ABBA", marginTop: "14px", paddingTop: "13px", borderTop: "1px solid #2B323E", fontSize: "15px" }}>{v.byNote}</p></div></div></div></section>
<section className="wrap" style={{ paddingTop: "clamp(88px, 10vw, 150px)" }}>
<div style={{ maxWidth: "620px" }}>
<h2 style={{ fontFamily: "'Newsreader', Georgia, serif", fontWeight: "400", letterSpacing: "-0.024em", textWrap: "balance", margin: "0", fontSize: "clamp(36px, 4.1vw, 56px)", lineHeight: "1.08" }}>On all night, quiet until it matters</h2></div>
<div className="three" style={{ marginTop: "clamp(30px, 3.6vw, 48px)" }}>
<div style={{ background: "#12161D", border: "1px solid #222833", borderRadius: "18px", padding: "24px" }}>
<h3 style={{ fontSize: "19px", fontWeight: "500" }}>It keeps a schedule</h3>
<p style={{ color: "#A2ABBA", marginTop: "4px", minHeight: "52px" }}>Every morning, every Friday, or when a page changes.</p>
<div style={{ marginTop: "18px" }}>
{(v.sched || []).map((s, i_) => <F key={s.key ?? i_}>
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "13px 0", borderTop: "1px solid #222833" }}>
<div style={{ lineHeight: "1.35" }}>
<div>{s.n}</div>
<div style={{ color: "#A2ABBA", fontSize: "14.5px" }}>{s.t}</div></div>
<button className="sw" role="switch" aria-checked={s.on} aria-label={s.n} onClick={s.flip} style={{ background: s.bg }} /></div></F>)}</div></div>
<div style={{ background: "#12161D", border: "1px solid #222833", borderRadius: "18px", padding: "24px" }}>
<h3 style={{ fontSize: "19px", fontWeight: "500" }}>It writes to you first</h3>
<p style={{ color: "#A2ABBA", marginTop: "4px", minHeight: "52px" }}>Only when something needs you.</p>
<div style={{ marginTop: "18px", display: "grid", gap: "9px", fontSize: "15.5px", lineHeight: "1.42" }}>
<div style={{ justifySelf: "end", maxWidth: "84%", background: "#27415F", borderRadius: "13px 13px 4px 13px", padding: "9px 13px" }}>Tell me if Tokyo drops below $600</div>
<div style={{ justifySelf: "start", maxWidth: "84%", background: "#212834", borderRadius: "13px 13px 13px 4px", padding: "9px 13px" }}>Watching. I check every two hours.</div>
<div style={{ fontSize: "13.5px", color: "#8E98A8", textAlign: "center", padding: "3px 0" }}>02:10</div>
<div style={{ justifySelf: "start", maxWidth: "84%", background: "#212834", borderRadius: "13px 13px 13px 4px", padding: "9px 13px" }}>It is $588 now, down from $742.</div></div></div>
<div style={{ background: "#12161D", border: "1px solid #222833", borderRadius: "18px", padding: "24px" }}>
<h3 style={{ fontSize: "19px", fontWeight: "500" }}>It remembers</h3>
<p style={{ color: "#A2ABBA", marginTop: "4px", minHeight: "52px" }}>Read what it knows about you, and edit any line.</p>
<div style={{ marginTop: "18px", background: "#0F131A", border: "1px solid #222833", borderRadius: "11px", overflow: "hidden" }}>
<div style={{ padding: "10px 15px", borderBottom: "1px solid #222833", color: "#A2ABBA", fontSize: "14.5px" }}>Memory</div>
{(v.mem || []).map((m, i_) => <F key={m.key ?? i_}>
<div style={{ padding: "11px 15px", borderBottom: "1px solid #1A202A", fontSize: "15.5px" }}>{m.t}</div></F>)}</div></div></div>
<div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "14px 30px", marginTop: "34px", color: "#C3CAD5" }}><span style={{ color: "#A2ABBA" }}>Alerts and approvals also reach you on</span><span style={{ display: "inline-flex", alignItems: "center", gap: "9px" }}><img src="/a/telegram.svg" alt="" width="22" height="22" />Telegram</span><span style={{ display: "inline-flex", alignItems: "center", gap: "9px" }}><img src="/a/discord.svg" alt="" width="22" height="22" />Discord</span></div></section>
<section id="workers" className="wrap" style={{ paddingTop: "clamp(88px, 10vw, 150px)" }}>
<h2 style={{ fontFamily: "'Newsreader', Georgia, serif", fontWeight: "400", letterSpacing: "-0.024em", textWrap: "balance", margin: "0", fontSize: "clamp(36px, 4.1vw, 56px)", lineHeight: "1.08" }}>Five are ready to start</h2>
<div style={{ marginTop: "clamp(26px, 3vw, 42px)", borderBottom: "1px solid #222833" }}>
{(v.team || []).map((w, i_) => <F key={w.key ?? i_}>
<div className="wk">
<h3 style={{ fontSize: "21px", fontWeight: "500", letterSpacing: "-0.012em" }}>{w.n}</h3>
<p style={{ color: "#A2ABBA" }}>{w.t}</p><span style={{ textAlign: "right", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{w.p}</span></div></F>)}</div>
<p style={{ color: "#A2ABBA", marginTop: "16px" }}>The price of one task, computer and AI included. Web Monitor is per page and day.</p></section>
<section id="pricing" className="wrap pr" style={{ paddingTop: "clamp(88px, 10vw, 150px)", paddingBottom: "clamp(88px, 10vw, 150px)" }}>
<div>
<h2 style={{ fontFamily: "'Newsreader', Georgia, serif", fontWeight: "400", letterSpacing: "-0.024em", textWrap: "balance", margin: "0", fontSize: "clamp(36px, 4.1vw, 56px)", lineHeight: "1.08" }}>Pay by the task</h2>
<p style={{ color: "#A2ABBA", fontSize: "18px", marginTop: "16px", maxWidth: "440px" }}>No subscription. The price is shown before a task starts, and the computer and the AI are included.</p>
<div style={{ marginTop: "30px", maxWidth: "440px", borderBottom: "1px solid #222833" }}>{[['Ten research tasks', '$0.80'], ['One page watched for 30 days', '$0.60'], ['A month you do not use it', '$0.00']].map(([n, p]) => <div key={n} style={{ display: "flex", justifyContent: "space-between", gap: "20px", padding: "14px 0", borderTop: "1px solid #222833" }}><span>{n}</span><span style={{ fontWeight: "500", fontVariantNumeric: "tabular-nums" }}>{p}</span></div>)}</div>
<p style={{ color: "#A2ABBA", marginTop: "16px", maxWidth: "440px" }}>Your balance does not expire.</p></div>
<div style={{ background: "#12161D", border: "1px solid #222833", borderRadius: "18px", padding: "clamp(22px, 2.8vw, 34px)" }}>
<div style={{ color: "#A2ABBA" }}>Add to your balance</div>
<div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "10px", marginTop: "12px" }}>
{(v.tops || []).map((t, i_) => <F key={t.key ?? i_}>
<button className="b" onClick={t.pick} aria-pressed={t.on} style={{ height: "64px", borderRadius: "12px", border: `1.5px solid ${t.bc}`, background: t.bg, color: "#FFFFFF", fontSize: "24px", fontWeight: "500", cursor: "pointer" }}>{t.n}</button></F>)}</div>
<div style={{ color: "#A2ABBA", marginTop: "22px" }}>Pay with</div>
<div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "10px", marginTop: "12px" }}>
{(v.coins || []).map((c, i_) => <F key={c.key ?? i_}>
<button className="b" onClick={c.pick} aria-pressed={c.on} style={{ height: "74px", borderRadius: "12px", border: `1.5px solid ${c.bc}`, background: c.bg, color: "#FFFFFF", fontSize: "15px", fontWeight: "500", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "5px" }}><img src={c.i} alt="" width="26" height="26" />{c.n}</button></F>)}</div>
<div style={{ display: "flex", justifyContent: "space-between", marginTop: "22px", paddingTop: "18px", borderTop: "1px solid #222833" }}><span style={{ color: "#A2ABBA" }}>Covers about</span><span style={{ fontWeight: "500" }}>{v.enough}</span></div>
<Link className="b" href={this.props.signedIn ? '/app/balance' : '/sign-in'} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px", height: "50px", padding: "0 24px", borderRadius: "99px", border: "0", background: "#F6F3F0", color: "#11151C", fontSize: "17px", fontWeight: "500", textDecoration: "none", whiteSpace: "nowrap", cursor: "pointer", width: "100%", marginTop: "18px", boxSizing: "border-box" }}>{v.payLb}</Link></div></section>
<section className="end" style={{ position: "relative", height: "560px", overflow: "hidden" }}>
<div className="endsc" style={{ position: "absolute", left: "0", right: "0", top: "-270px", height: "1000px", clipPath: "inset(280px 0 0 0)" }}>
<div className="sc dk" aria-hidden="true" style={{ width: "max(100%, 1440px)", aspectRatio: "1440 / 1000" }}><img src="/a/hero-d.webp" alt="" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "19.605%", top: "50.922%", width: "7.308%", opacity: "0.96", transform: "translate(-50%, -50%) rotate(17deg)", animationDuration: "7.5s", animationDelay: "-0.0s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "11.141%", top: "57.031%", width: "12.074%", opacity: "0.97", transform: "translate(-50%, -50%) rotate(58deg)", animationDuration: "8.2s", animationDelay: "-1.7s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "54.163%", top: "46.902%", width: "3.857%", opacity: "0.94", transform: "translate(-50%, -50%) rotate(99deg)", animationDuration: "7.9s", animationDelay: "-3.4s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "56.612%", top: "46.612%", width: "5.049%", opacity: "0.95", transform: "translate(-50%, -50%) rotate(20deg)", animationDuration: "8.6s", animationDelay: "-5.1s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "63.301%", top: "45.136%", width: "6.773%", opacity: "0.96", transform: "translate(-50%, -50%) rotate(61deg)", animationDuration: "7.2s", animationDelay: "-6.8s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "74.974%", top: "44.076%", width: "9.135%", opacity: "0.97", transform: "translate(-50%, -50%) rotate(102deg)", animationDuration: "8.0s", animationDelay: "-8.5s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "90.130%", top: "41.849%", width: "12.287%", opacity: "0.98", transform: "translate(-50%, -50%) rotate(23deg)", animationDuration: "7.7s", animationDelay: "-10.2s" }} /></div>
<div className="sc ph" aria-hidden="true" style={{ width: "max(100%, 390px)", aspectRatio: "390 / 860" }}><img src="/a/hero-p.webp" alt="" style={{ position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "13.319%", top: "54.594%", width: "7.192%", opacity: "0.94", transform: "translate(-50%, -50%) rotate(99deg)", animationDuration: "7.9s", animationDelay: "-3.4s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "17.886%", top: "54.423%", width: "9.415%", opacity: "0.95", transform: "translate(-50%, -50%) rotate(20deg)", animationDuration: "8.6s", animationDelay: "-5.1s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "30.359%", top: "53.556%", width: "12.631%", opacity: "0.96", transform: "translate(-50%, -50%) rotate(61deg)", animationDuration: "7.2s", animationDelay: "-6.8s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "52.128%", top: "52.934%", width: "17.034%", opacity: "0.97", transform: "translate(-50%, -50%) rotate(102deg)", animationDuration: "8.0s", animationDelay: "-8.5s" }} /><img className="rot" src="/a/rotor.svg" alt="" style={{ left: "80.391%", top: "51.626%", width: "22.913%", opacity: "0.98", transform: "translate(-50%, -50%) rotate(23deg)", animationDuration: "7.7s", animationDelay: "-10.2s" }} /></div></div>
<div aria-hidden="true" style={{ position: "absolute", inset: "-2px", background: "linear-gradient(180deg, #0B0E13 0%, #0B0E13 2%, rgba(11,14,19,0.25) 34%, rgba(11,14,19,0) 60%, #0B0E13 100%)" }} />
<div className="wrap endt" style={{ position: "relative", zIndex: "2", textAlign: "center", paddingTop: "84px" }}>
<h2 style={{ fontFamily: "'Newsreader', Georgia, serif", fontWeight: "400", letterSpacing: "-0.024em", textWrap: "balance", margin: "0", fontSize: "clamp(40px, 5vw, 70px)", lineHeight: "1.06", color: "#FFFFFF", textShadow: "0 2px 30px rgba(20,24,40,0.45)" }}>Start with one task</h2>{this.props.free && <p style={{ marginTop: "12px", fontSize: "19px", fontWeight: "500", color: "#FFFFFF", textShadow: "0 1px 14px rgba(20,24,40,0.75), 0 0 3px rgba(20,24,40,0.45)" }}>The first one is on us.</p>}<Link className="b" href={this.props.signedIn ? '/app' : '/sign-in'} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "8px", height: "50px", padding: "0 24px", borderRadius: "99px", border: "0", background: "#F6F3F0", color: "#11151C", fontSize: "17px", fontWeight: "500", textDecoration: "none", whiteSpace: "nowrap", cursor: "pointer", marginTop: "24px" }}>{this.props.signedIn ? 'Open dashboard' : 'Get started'}{' '}<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></Link></div></section>
<footer>
<div className="wrap foot" style={{ paddingTop: "48px", paddingBottom: "44px", color: "#A2ABBA" }}>
<div><span style={{ display: "inline-flex", alignItems: "center", gap: "9px", fontSize: "19px", fontWeight: "600", color: "#FFFFFF" }}><svg width="18" height="18" viewBox="0 0 96 96" fill="currentColor" aria-hidden="true"><path d="M46 46H6A40 40 0 0 1 46 6Z" /><path d="M50 6H90V46A40 40 0 0 1 50 6Z" /><path d="M50 50H90A40 40 0 0 1 50 90Z" /><path d="M46 50V90A40 40 0 0 1 6 50Z" /></svg>Worvane</span>
<p style={{ marginTop: "12px", maxWidth: "280px" }}>AI workers, paid by the task.</p>
<p style={{ marginTop: "22px", fontSize: "15px" }}>© 2026 Worvane</p></div>
<div style={{ display: "grid", gap: "9px", alignContent: "start" }}><span style={{ color: "#FFFFFF" }}>Product</span><a href="#computer" style={{ textDecoration: "none" }}>Features</a><a href="#workers" style={{ textDecoration: "none" }}>Workers</a><a href="#pricing" style={{ textDecoration: "none" }}>Pricing</a></div>
<div style={{ display: "grid", gap: "9px", alignContent: "start" }}><span style={{ color: "#FFFFFF" }}>More</span><Link href="/help" style={{ textDecoration: "none" }}>Help</Link><Link href="/terms" style={{ textDecoration: "none" }}>Terms</Link><Link href="/privacy" style={{ textDecoration: "none" }}>Privacy</Link></div></div></footer></main>
</>
);
}
}
