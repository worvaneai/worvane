'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createPublicClient, fallback, http } from 'viem';
import { ABI, NODES, leafOf, markOf, rootFrom } from '@/lib/onchain/leaf';
import { shapesOf } from '@/lib/onchain/shapes';
import { Ic, P } from '../shared/bits';
import { PAGE, Room } from '../shared/House';
import { Post } from '../shared/Post';
import { many } from '../shared/us';
import { End, Page, usd, useNarrow } from './Site';

const SCAN = 'https://robinhoodchain.blockscout.com';
const cut = (s, a = 8, b = 6) => (s ? `${s.slice(0, a)}...${s.slice(-b)}` : '');
/** The same clock for everyone, because the network has only one. */
export const utc = (s, long) => new Date(s * 1000).toLocaleString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', ...(long && { year: 'numeric' }), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) + ' UTC';
const took = (s) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`);
const CSS = `
.rch{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:end}.fr .rch>*{padding:clamp(72px,8vw,120px) 32px clamp(36px,4vw,60px)}.fr .rch>*+*{padding-top:0}
.st4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid var(--ln)}.st4>div{padding:26px 32px 30px}.st4>div+div{border-left:1px solid var(--ln)}.st4 b{display:block;font-weight:500;font-size:clamp(34px,4vw,62px);letter-spacing:-.055em;line-height:1}.st4 span{color:var(--mu);font-size:16px;display:block;margin-top:10px}
.rl2 a,.rl2 .hd2{display:grid;grid-template-columns:110px minmax(0,1.3fr) minmax(0,.7fr) minmax(0,1fr) minmax(0,.9fr) 90px;gap:16px;align-items:center;min-height:62px;padding:0 32px;border-top:1px solid var(--ln);transition:background .25s,padding .3s cubic-bezier(.2,.7,.2,1)}.rl2 .hd2{min-height:46px;color:var(--mu);font-size:16px}.rl2 .w1{font-weight:500;font-size:19px;letter-spacing:-.024em}.rl2 a>:last-child,.rl2 .hd2>:last-child{text-align:right}@media (hover:hover){.rl2 a:hover{background:#fff;padding-left:42px}}
.pg4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.pg4 a{padding:22px 24px 26px;border-top:1px solid var(--ln);border-right:1px solid var(--ln);min-width:0;transition:background .25s}.pg4 a:nth-child(4n){border-right:0}.pg4 b{display:block;font-weight:500;font-size:22px;letter-spacing:-.034em}.pg4 span{display:block;color:var(--mu);font-size:16px}@media (hover:hover){.pg4 a:hover{background:#fff}}
.sl{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)}.sl>*{padding:clamp(48px,6vw,92px) 32px;min-width:0}.sl>*+*{border-left:1px solid var(--ln)}.sl .pw{background:#E7EBEB;display:grid;place-items:center}
.slp{width:min(380px,100%);background:#fff;padding:34px 30px 44px;filter:drop-shadow(0 18px 26px rgba(20,26,36,.16));-webkit-mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/14px 100%;mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/14px 100%}.slp dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:9px 10px;font-size:16px;margin-top:20px!important;padding-top:20px!important;border-top:1px dashed #9AA3AE}.slp dt{color:var(--mu)}.slp dd{text-align:right;overflow-wrap:anywhere}.slp .tt{display:flex;justify-content:space-between;align-items:baseline;border-top:1px dashed #9AA3AE;margin-top:18px;padding-top:16px}.slp .tt b{font-size:52px;letter-spacing:-.06em;line-height:1;font-weight:500}
.ck1 li{display:grid;grid-template-columns:30px minmax(0,1fr);gap:4px 12px;padding:17px 0;border-top:1px solid var(--ln)}.ck1 li>span:first-child{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;box-shadow:inset 0 0 0 1.500px var(--ln);transition:background .3s}.ck1 li[data-s=ok]>span:first-child{background:#1A1F28;color:#fff;box-shadow:none}.ck1 li[data-s=no]>span:first-child{background:#A3431B;color:#fff;box-shadow:none}.ck1 small{display:block;color:var(--mu);font-size:16px;overflow-wrap:anywhere}
.nog{display:flex;gap:8px;max-width:340px;margin-top:26px}.fr .nog input{flex:1;min-width:0;height:52px;border:0;border-radius:4px;background:#fff;box-shadow:inset 0 0 0 1px #CFD4DB;padding:0 16px}
@media (max-width:900px){.rch{grid-template-columns:minmax(0,1fr)}.fr .rch>*{padding:72px 20px 16px}.fr .rch>*+*{padding:0 20px 34px}.st4{grid-template-columns:1fr 1fr}.st4>div{padding:20px 20px 22px}.st4>div:nth-child(3){border-left:0}.st4>div:nth-child(n+3){border-top:1px solid var(--ln)}
.rl2 .hd2{display:none}.rl2 a{grid-template-columns:minmax(0,1fr) auto;gap:2px 16px;padding:13px 20px}.rl2 a>:nth-child(1){order:3;color:var(--mu);font-size:16px}.rl2 a>:nth-child(3){display:none}.rl2 a>:nth-child(4){order:2;text-align:right}.rl2 a>:nth-child(5){order:4;color:var(--mu);font-size:16px;text-align:right}.rl2 a>:nth-child(6){display:none}
.pg4{grid-template-columns:1fr 1fr}.pg4 a{padding:16px 20px 20px}.pg4 a:nth-child(2n){border-right:0}.sl{grid-template-columns:minmax(0,1fr)}.sl>*{padding:44px 20px}.sl>*+*{border-left:0}}`;
const Out = ({ href, children }) => <a className="u1" href={href} target="_blank" rel="noopener">{children}</a>;
const List = ({ t, x }) => <div><h3>{t}</h3><ul className="ls">{x.map((y) => <li key={y}>{y}</li>)}</ul></div>;

/** All receipts, newest first. */
export function Receipts({ signedIn, free, r, before }) {
  const m = useNarrow(), go = useRouter(), [no, setNo] = useState(''), top = r.pages[0], last = r.list.at(-1)?.no;
  return <Page signedIn={signedIn} free={free} css={CSS}>
    <section><div className="rl1 rch"><h1>Every job leaves<br /><span className="it">a receipt</span></h1><p className="lead">The worker, the price and the time. Once an hour they are sealed on Robinhood Chain, and from then on nobody can change them. Not even we can.</p></div>
      <div className="bt"><Room id="chain" eager ratio={m ? 1.06 : 2.6} fill={m ? .62 : .26} up={m ? .5 : .54} label="Receipts"><svg {...PAGE}><path fill="#10141B" d="M0-20h320v220H0z" /><text x="20" y="38" fontSize="15" fill="#A9AFBA">{top ? `Page ${top.id + 1}` : 'Page 1'}</text><text x="17" y="104" fontSize="62" fontWeight="500" letterSpacing="-3" fill="#F1F1EF">{top ? top.n : 'Soon'}</text><text x="20" y="130" fontSize="15" fill="#A9AFBA">{top ? (top.n === 1 ? 'receipt' : 'receipts') : 'The first page is still empty'}</text><text x="20" y="160" fontSize="12.500" fill="#CCFF00">{top ? cut(top.root, 18, 14) : 'Robinhood Chain'}</text></svg></Room></div>
      {r.sum.tasks > 0 && <div className="bt"><div className="rl1 st4" style={{ borderTop: 0 }}>{[[r.sum.tasks.toLocaleString('en-US'), r.sum.tasks === 1 ? 'job' : 'jobs'], [usd(r.sum.paid), 'paid for them'], [took(Math.round(r.sum.took)), 'on average'], [r.sum.returned.toLocaleString('en-US'), 'with money back']].map(([a, b]) => <div key={b}><b>{a}</b><span>{b}</span></div>)}</div></div>}</section>
    <div className="day">
      {r.list.length > 0 ? <section className="bt"><div className="rl1"><div className="ttl"><h2>{before ? 'Earlier' : 'The latest'}<br /><span className="it">receipts</span></h2></div><div className="rl2"><div className="hd2"><span>Number</span><span>Worker</span><span>Took</span><span>Price</span><span>Finished</span><span>Page</span></div>
          {r.list.map((x) => <Link key={x.no} href={'/receipts/' + x.no}><span>No. {x.no}</span><span className="w1">{x.worker}</span><span>{took(x.to - x.from)}</span><span>{x.back >= x.paid ? 'Money back' : usd(x.paid - x.back)}</span><span>{utc(x.to)}</span><span>{x.sealed ? x.page + 1 : 'Next'}</span></Link>)}</div>
          <div className="bt pd" style={{ display: 'flex', gap: 24, paddingBlock: 22 }}>{before > 0 && <Link className="u1" href="/receipts">Newest</Link>}{r.list.length === 40 && last > 1 && <Link className="u1" href={'/receipts?before=' + last}>Earlier ones</Link>}</div></div></section>
        : <section className="bt"><div className="rl1"><div className="ttl"><h2>The book is open,<br /><span className="it">and still empty</span></h2><p className="lead" style={{ marginTop: 20 }}>{r.book ? 'The first job that is done writes the first line.' : 'The first page is sealed when Worvane opens.'}</p></div></div></section>}
      {r.pages.length > 0 && <section className="bt"><div className="rl1"><div className="ttl"><h2>One page<br /><span className="it">for each hour</span></h2></div><div className="pg4">{r.pages.map((p) => <a key={p.id} href={`${SCAN}/tx/${p.tx}`} target="_blank" rel="noopener"><b>Page {p.id + 1}</b><span>{p.n} {p.n === 1 ? 'receipt' : 'receipts'}, {utc(p.to)}</span><span style={{ marginTop: 10 }}>{cut(p.root)}</span></a>)}</div></div></section>}
      <section className="bt"><div className="rl1 g2"><List t="What is on a receipt" x={['Which worker did the job, and how long it took.', 'What was paid, and what came back if it did not work out.', 'A fingerprint of the request, the answer and the files.']} /><List t="What is not on it" x={['Your name, your account or your wallet.', 'A single word of what you asked or got.', 'Anything that leads back to you. Delete a task, and its receipt can no longer be matched to it.']} /></div></section>
      <section className="bt"><div className="rl1 g2"><div><h2>Check one<br /><span className="it">yourself</span></h2><form className="nog" onSubmit={(e) => { e.preventDefault(); if (+no > 0) go.push('/receipts/' + Math.floor(+no)); }}><input inputMode="numeric" aria-label="Number of a receipt" placeholder="Number" value={no} onChange={(e) => setNo(e.target.value.replace(/\D/g, '').slice(0, 12))} /><button className="pl dk" type="submit">Open</button></form></div>
        <div style={{ alignSelf: 'end' }}><p className="mu" style={{ maxWidth: 460 }}>The check runs in your own browser and asks the network, not us. The contract takes no money, and it has no way to change or remove a page.</p><div className="lk" style={{ marginTop: 18 }}>{r.book && <Out href={`${SCAN}/address/${r.book.address}`}>The contract on Robinhood Chain</Out>}{r.book?.source && <Out href={`https://repo.sourcify.dev/4663/${r.book.address}`}>Its source, checked by Sourcify</Out>}<Out href="/WorvaneReceipts.sol">Read the source</Out><Out href="https://huggingface.co/datasets/worvane/receipts">All of them as open data</Out><Out href="https://huggingface.co/spaces/worvane/check-the-receipts">Check every page at once</Out></div></div></div></section>
      <div className="bt"><End free={free} more="in the book">Put your first job</End></div></div>
  </Page>;
}

/** One receipt on paper, and the check beside it. */
export function Receipt({ signedIn, free, r }) {
  const [s, setS] = useState({}), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const put = (k, v) => setS((o) => ({ ...o, [k]: v })), nap = () => new Promise((f) => setTimeout(f, 420));
  const check = async () => {
    setS({}); setErr(''); setBusy(true);
    try {
      const mine = leafOf(r); await nap(); put('leaf', { ok: true, t: mine });
      const root = rootFrom(mine, r.proof); await nap(); put('root', { ok: root === r.root, t: root });
      const c = createPublicClient({ transport: fallback(NODES.map((n) => http(n, { timeout: 12_000, retryCount: 0 })), { retryCount: 1 }) });
      const p = await c.readContract({ address: r.contract, abi: ABI, functionName: 'page', args: [BigInt(r.page)] });
      put('chain', { ok: p.root === root, t: p.root === root ? `Page ${r.page + 1} holds the same number since ${utc(Number(p.sealedAt), true)}` : `The network holds ${p.root}` });
      if (r.work) { await nap(); const ok = markOf(r.work.salt, r.work) === r.mark; put('work', { ok, t: ok ? 'Not a letter of the request or the answer has changed' : 'The work is not the same as when the receipt was written' }); }
    } catch { setErr('Robinhood Chain did not answer. Try again in a moment.'); }
    setBusy(false);
  };
  useEffect(() => { if (r.sealed) check(); }, []); // eslint-disable-line
  const leaf = leafOf(r), sum = usd(r.paid - r.back), time = took(r.to - r.from).replace(/ s$/, ' seconds').replace(/^1 seconds$/, '1 second').replace(' min', ' minutes');
  const say = r.back >= r.paid ? 'An AI worker could not finish this job, so the money went back. The receipt:' : r.work?.task ? `I gave a job to an AI worker. ${r.worker}, ${time}, ${sum}. The receipt:` : `A job done by an AI worker. ${r.worker}, ${time}, ${sum}. The receipt:`;
  const back = r.back > 0, steps = [['leaf', 'The numbers on this receipt become one fingerprint', 'Worker, price, times and number'], ['root', 'With the other receipts of that hour, it leads to one number', `${r.proof?.length ?? 0} steps up`], ['chain', 'Robinhood Chain holds that same number', 'Read from the network by your browser'], ...(r.work ? [['work', r.work.slug && !r.work.task ? 'The shared page is what was made then' : 'Your task is what was made then', 'Request, answer and files']] : [])];
  return <Page signedIn={signedIn} free={free} css={CSS} day><section className="bd1"><div className="rl1 sl"><div className="pw"><div className="slp"><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><b style={{ fontWeight: 600, letterSpacing: '-.02em' }}>Worvane</b><span className="mu">No. {r.no}</span></div><h1 style={{ fontSize: 34, letterSpacing: '-.046em', lineHeight: 1.05, marginTop: 16 }}>{r.worker}</h1>
      <dl><dt>Started</dt><dd>{utc(r.from, true)}</dd><dt>Finished</dt><dd>{utc(r.to, true)}</dd><dt>Took</dt><dd>{took(r.to - r.from)}</dd>{back && <><dt>Price</dt><dd>{usd(r.paid)}</dd><dt>Money back</dt><dd>{usd(r.back)}</dd></>}{r.token && <><dt>In tokens</dt><dd>{many(r.token.paid)} WORVANE</dd><dt>Burned</dt><dd>{r.token.burn > 0 ? <>{many(r.token.burn)}{r.token.tx ? <>, <Out href={`${SCAN}/tx/${r.token.tx}`}>see it</Out></> : ', within the hour'}</> : 'Nothing'}</dd></>}<dt>Page</dt><dd>{r.sealed ? <Out href={`${SCAN}/tx/${r.tx}`}>{r.page + 1}</Out> : 'Within the hour'}</dd><dt>Fingerprint</dt><dd>{cut(r.mark)}</dd></dl>
      <div className="tt"><span>Paid</span><b>{usd(r.paid - r.back)}</b></div>
      <svg viewBox="0 0 80 80" role="img" aria-label="The fingerprint of this receipt as shapes" style={{ display: 'block', width: '100%', marginTop: 26 }}><path fill="#B65A33" fillRule="evenodd" d={shapesOf(leaf)} /></svg><p className="mu" style={{ fontSize: 15, lineHeight: 1.4, marginTop: 14 }}>This whole receipt as one fingerprint. Change a single cent, and nearly every shape changes.</p></div></div>
    <div><h2 style={{ fontSize: 'clamp(34px,4vw,62px)' }}>{!r.sealed ? <>Not sealed<br /><span className="it">yet</span></> : err || busy || !s.chain ? <>Checking it<br /><span className="it">right here</span></> : Object.values(s).every((x) => x.ok) ? <>It is real,<br /><span className="it">and unchanged</span></> : <>This one<br /><span className="it">does not match</span></>}</h2>
      <p className="mu" style={{ marginTop: 18, maxWidth: 460 }}>{r.sealed ? 'Your browser does this by itself. You do not have to believe us.' : 'Receipts go on Robinhood Chain once an hour. Come back then and check it.'}</p>
      {r.sealed && <ol className="ck1" style={{ marginTop: 28 }} aria-live="polite">{steps.map(([k, a, b]) => <li key={k} data-s={s[k] ? (s[k].ok ? 'ok' : 'no') : ''}><span>{s[k] && <Ic d={s[k].ok ? P.ok : P.x} size={15} w={2.4} />}</span><span>{a}<small>{s[k]?.t ?? b}</small></span></li>)}</ol>}
      {err && <p role="alert" style={{ color: '#A3431B', marginTop: 14 }}>{err}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 24px', marginTop: 28 }}>{r.sealed && <button className="pl dk" disabled={busy} onClick={check}>Check again</button>}{r.work?.task ? <Link className="u1" href={'/app/t/' + r.work.task}>Open the task</Link> : r.work?.slug && <Link className="u1" href={'/r/' + r.work.slug}>See the work</Link>}<a className="u1" href={'/api/receipts/' + r.no}>As data</a><Link className="u1" href="/receipts">All receipts</Link></div><div style={{ marginTop: 26 }}><Post path={'/receipts/' + r.no} text={say} /></div></div></div></section></Page>;
}
