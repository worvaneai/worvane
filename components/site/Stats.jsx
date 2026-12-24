'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '../shared/bits';
import { House } from '../shared/House';
import { Seal } from '../shared/Seal';
import { End, PATH, Page, usd } from './Site';

const SCAN = 'https://robinhoodchain.blockscout.com';
const num = (n) => n.toLocaleString('en-US');
const took = (s) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`);
const dayOf = (d, o = { month: 'long', day: 'numeric' }) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
const tasks = (n) => `${num(n)} ${n === 1 ? 'task' : 'tasks'}`;
const CSS = `
.sth{position:relative;overflow:hidden;background:#12151B}.sth .tx1{position:relative;z-index:3;text-align:center;padding:clamp(56px,8svh,96px) 20px 0;pointer-events:none}.fr .sth .big{font-size:clamp(108px,20vw,320px);line-height:.84;letter-spacing:-.075em;font-weight:500}.fr .sth h1{font-size:clamp(30px,3.6vw,56px);letter-spacing:-.044em;line-height:1.06;margin-top:clamp(18px,2vw,30px)}.sth .hw{margin-top:clamp(-150px,-8vw,-84px)}
.lmp{display:flex;flex-wrap:wrap;gap:6px 28px;justify-content:space-between;padding:20px 32px;align-items:center}.lmp span{display:flex;align-items:center;gap:12px}.lmp i{flex:none;width:9px;height:9px;border-radius:50%;background:#F0B48C;box-shadow:0 0 14px 3px rgba(240,180,140,.55)}
.tri{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.tri>div{padding:32px 32px 38px}.tri>div+div{border-left:1px solid var(--ln)}.tri b{display:block;white-space:nowrap;font-weight:500;font-size:clamp(40px,3.9vw,58px);letter-spacing:-.058em;line-height:1}.tri p{color:var(--mu);margin-top:14px;max-width:320px}
.dys{position:relative;padding:0 32px 40px}.dys ol{display:flex;align-items:flex-end;gap:2px;height:clamp(200px,22vw,300px);border-bottom:1px solid #8D95A0}.dys li{flex:1;height:100%;display:flex;align-items:flex-end;position:relative;outline-offset:-2px;border-radius:2px}.dys li>i{display:block;width:min(100%,24px);margin-inline:auto;background:#A4552A;border-radius:4px 4px 0 0;transition:height .6s cubic-bezier(.2,.7,.2,1),background .2s}.dys li:hover,.dys li:focus-visible{background:rgba(20,26,36,.05)}.dys li:hover>i,.dys li:focus-visible>i{background:#7E3D1B}
.dys .ax{display:flex;justify-content:space-between;padding-top:12px;color:var(--mu);font-size:16px}.dys .tip{position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);background:#1A1F28;color:#F1F1EF;border-radius:4px;padding:9px 13px;font-size:15px;line-height:1.35;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .12s;z-index:3}.dys .tip b{display:block;font-size:19px;font-weight:500;letter-spacing:-.024em}.dys li:hover .tip,.dys li:focus-visible .tip{opacity:1}.dys li:nth-child(-n+4) .tip{left:0;transform:none}.dys li:nth-last-child(-n+4) .tip{left:auto;right:0;transform:none}.dys .val{position:absolute;left:50%;transform:translateX(-50%);font-size:16px;font-weight:500}
.wks{width:100%;border-collapse:collapse}.wks th{font-weight:400;color:var(--mu);font-size:16px;text-align:left;height:46px}.wks td,.wks th{padding:0 16px;border-top:1px solid var(--ln)}.wks td:first-child,.wks th:first-child{padding-left:32px}.wks td:last-child,.wks th:last-child{padding-right:32px;text-align:right}.wks tbody tr{height:68px;transition:background .25s}.wks .nm1{display:flex;align-items:center;gap:16px;font-weight:500;font-size:20px;letter-spacing:-.028em}.wks .br1{display:grid;grid-template-columns:minmax(0,1fr) 4.5ch;gap:16px;align-items:center}.wks .br1 i{display:block;height:14px;min-width:3px;background:#A4552A;border-radius:0 4px 4px 0}.wks td{font-variant-numeric:tabular-nums}@media (hover:hover){.wks tbody tr:hover{background:#fff}}
@media (max-width:900px){.sth .hw{margin-top:0}.sth .ht{margin-top:14px}.lmp{padding:18px 20px}.tri{grid-template-columns:minmax(0,1fr)}.tri>div{padding:24px 20px 26px}.tri>div+div{border-left:0;border-top:1px solid var(--ln)}.dys{padding:0 20px 34px}.dys ol{gap:1px}.wks td,.wks th{padding:0 8px}.wks td:first-child,.wks th:first-child{padding-left:20px}.wks td:last-child,.wks th:last-child{padding-right:20px}.wks .nm1{font-size:18px;gap:12px}.wks .hi1{display:none}.wks .br1{grid-template-columns:minmax(0,1fr) 3.5ch;gap:10px}}
@media (min-width:761px) and (max-width:900px){.sth .hw{margin-top:-30px}}
`;

/** What the workers did, in public. The house shows which rooms were at work in the last 24 hours. */
export function Stats({ signedIn, free, first }) {
  const [s, setS] = useState(first);
  useEffect(() => { const t = setInterval(() => document.hidden || api('stats').then(setS, () => {}), 20_000); return () => clearInterval(t); }, []);
  const total = s.done + s.failed, top = Math.max(1, ...s.days.map((d) => d.n)), most = Math.max(1, ...s.workers.map((w) => w.done)), peak = s.days.findLastIndex((d) => d.n === top), since = s.since?.slice(0, 10);
  return <Page signedIn={signedIn} free={free} at="/stats" css={CSS}>
    <section className="sth"><div className="tx1"><div className="big" aria-hidden="true">{num(s.done)}</div><h1><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{num(s.done)} </span>{s.done === 1 ? 'task' : 'tasks'} finished <span className="it">in this house</span></h1></div>
      <House lit={s.lit} />
      <div className="bd1" style={{ position: 'relative', zIndex: 3, background: '#12151B' }}><div className="rl1 lmp"><span><i />{s.lit.length ? 'A lamp is on where somebody worked in the last 24 hours' : 'All lamps are off. Nobody worked in the last 24 hours'}</span><span className="mu">{s.working ? `${num(s.working)} at work right now` : 'Nobody is at work this minute'}{s.watching > 0 && `, ${num(s.watching)} on watch`}</span></div></div></section>
    <div className="day">
      <section><div className="rl1 tri">
        <div><b>{total ? `${num(s.done)} of ${num(total)}` : 'None yet'}</b><p>{s.failed ? 'came to an end with an answer. The others could not be finished.' : total ? 'came to an end with an answer. None has failed so far.' : 'The first task starts the count.'}</p></div>
        <div><b>{usd(s.returned.usd * 1e6)}</b><p>{s.returned.tasks ? `went back to ${s.returned.tasks === 1 ? 'the person' : 'the people'} who paid, for ${tasks(s.returned.tasks)} that did not work out.` : 'had to go back. When a task fails, its price returns by itself.'}</p></div>
        <div><b>{s.done ? took(s.median) : 'Soon'}</b><p>is what a task takes, from start to answer. Half are faster, half are slower.</p></div></div></section>
      <section className="bt"><div className="rl1"><div className="ttl"><h2>Thirty days,<br /><span className="it">day by day</span></h2></div>
        <div className="dys"><ol aria-label="Tasks finished each day">{s.days.map((d, i) => <li key={d.day} tabIndex={0} aria-label={`${dayOf(d.day)}: ${tasks(d.n)}`}><i style={{ height: `${(d.n / top) * 88}%` }} />{i === peak && d.n > 0 && <span className="val" style={{ bottom: 'calc(88% + 6px)' }} aria-hidden="true">{num(d.n)}</span>}<span className="tip" aria-hidden="true"><b>{tasks(d.n)}</b>{dayOf(d.day)}</span></li>)}</ol>
          <div className="ax" aria-hidden="true"><span>{dayOf(s.days[0].day, { month: 'short', day: 'numeric' })}</span><span>{dayOf(s.days[15].day, { month: 'short', day: 'numeric' })}</span><span>Today</span></div></div></div></section>
      {s.workers.length > 0 && <section className="bt"><div className="rl1"><div className="ttl"><h2>Who did<br /><span className="it">the work</span></h2></div>
        <table className="wks"><thead><tr><th scope="col">Worker</th><th scope="col" style={{ width: '42%' }}>Finished</th><th scope="col" className="hi1">Not finished</th><th scope="col">Usual time</th></tr></thead><tbody>{s.workers.map((w) => <tr key={w.id}><td><span className="nm1"><Seal id={w.id === 'own' ? 'my:own' : w.id} size={26} color="#1A1F28" />{PATH[w.id] ? <Link href={'/workers/' + PATH[w.id]}>{w.name}</Link> : w.name}</span></td><td><span className="br1"><i style={{ width: `${(w.done / most) * 100}%` }} /><span>{num(w.done)}</span></span></td><td className="hi1">{num(w.failed)}</td><td style={{ whiteSpace: 'nowrap' }}>{w.done ? took(w.median) : 'None yet'}</td></tr>)}</tbody></table></div></section>}
      <section className="bt"><div className="rl1 g2"><div><h2>Do not take<br /><span className="it">our word for it</span></h2></div>
        <div><p className="lead">{s.chain.receipts ? `${num(s.chain.receipts)} ${s.chain.receipts === 1 ? 'job has' : 'jobs have'} a numbered receipt, and ${num(s.chain.pages)} ${s.chain.pages === 1 ? 'page of them is' : 'pages of them are'} sealed on Robinhood Chain. Once a page is sealed nobody can change it, not even we can.${s.chain.since && since && s.chain.since > s.since && s.chain.receipts < s.done ? ` Receipts began on ${dayOf(s.chain.since.slice(0, 10))}, so earlier tasks have none.` : ''}` : 'Every finished job gets a numbered receipt, and its page is sealed on Robinhood Chain.'}</p>
          <div className="lk" style={{ marginTop: 22 }}><Link className="u1" href="/receipts">Open the receipts</Link>{s.chain.contract && <a className="u1" href={`${SCAN}/address/${s.chain.contract}`} target="_blank" rel="noopener">The contract on Robinhood Chain</a>}<a className="u1" href="/api/stats">These numbers as data</a></div></div></div></section>
      <section className="bt"><div className="rl1 pd" style={{ paddingBlock: 28 }}><p className="mu" style={{ maxWidth: 720 }}>The server counts a task when it ends{since && `, since ${dayOf(since)}`}. Our own test runs from before the opening are in here too. Days are in UTC. No names, wallets or requests are kept for this page.</p></div></section>
      <div className="bt"><End free={free} more="to the count">Add your first</End></div></div>
  </Page>;
}
