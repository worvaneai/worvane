'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { WORKERS } from '@/lib/agents/workers';
import { api, setGate } from '../shared/bits';
import { PAGE, Room } from '../shared/House';
import { Seal } from '../shared/Seal';
import { many, tokensFor } from '../shared/us';
import { Connect } from '../wallet/Connect';
import { walletSignIn } from '../wallet/wallets';
import { List } from './Launch';
import { End, Page, useNarrow } from './Site';

const CSS = `
.akh{padding:clamp(76px,8.6vw,136px) 32px clamp(42px,5vw,76px);display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:24px 48px;align-items:end}.akh>div{display:grid;gap:24px;justify-items:start}
.akl>article{display:grid;grid-template-columns:clamp(48px,5vw,76px) minmax(0,1fr) minmax(190px,auto);gap:clamp(18px,3vw,44px);align-items:start;padding:clamp(24px,2.7vw,40px) 32px;border-top:1px solid var(--ln)}.akl>article:first-child{border-top:0}.akl svg{width:100%;height:auto}.fr .akl h3{font-size:clamp(21px,1.9vw,30px);line-height:1.24;letter-spacing:-.026em;font-weight:500;overflow-wrap:anywhere;white-space:pre-wrap}.akl .m9{color:var(--mu);margin-top:11px;display:flex;flex-wrap:wrap;gap:4px 20px}.akl .p9{text-align:right;display:grid;gap:14px;justify-items:end}.akl .p9 b{display:block;font-weight:500;font-size:clamp(24px,2.1vw,34px);letter-spacing:-.045em;line-height:1.05}.akl .p9 small{color:var(--mu);font-size:16px;display:block;margin-top:5px}
.aky{grid-column:2/-1;border-top:1px solid var(--ln);padding-top:20px;display:flex;flex-wrap:wrap;gap:14px 24px;align-items:center;justify-content:space-between}.aky p{max-width:560px}.aky>span{display:flex;gap:9px}
.akn{padding:clamp(40px,5vw,76px) 32px}.fr .akn h2{font-size:clamp(28px,3vw,46px)}.akn p{color:var(--mu);margin-top:16px;max-width:560px}
.akf{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.24fr)}.akf>*{padding:clamp(48px,6vw,92px) 32px;min-width:0}.akf>*+*{border-left:1px solid var(--ln)}.akf textarea{width:100%;box-sizing:border-box;min-height:132px;border:0;border-radius:4px;background:#fff;box-shadow:inset 0 0 0 1px #CFD4DB;color:var(--tx);font:inherit;font-size:18px;line-height:1.45;padding:15px 17px;resize:vertical}.akf textarea:focus{outline:none;box-shadow:inset 0 0 0 2px #1A1F28}
.akw{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}.akw button{display:inline-flex;align-items:center;gap:9px;height:44px;padding:0 16px 0 13px;border:0;border-radius:4px;background:none;box-shadow:inset 0 0 0 1px var(--ln);color:var(--tx);font:inherit;font-size:16px;cursor:pointer}.akw button[aria-pressed=true]{background:#1A1F28;color:#fff}
.akc{display:flex;gap:14px;align-items:flex-start;margin:18px 0 24px;cursor:pointer}.akc input{appearance:none;width:24px;height:24px;border-radius:4px;box-shadow:inset 0 0 0 1.5px #8A93A1;margin:1px 0 0;flex:none;display:grid;place-items:center;cursor:pointer}.akc input:checked{background:#1A1F28;box-shadow:none}.akc input:checked::after{content:'';width:6px;height:11px;border:solid #fff;border-width:0 2px 2px 0;transform:translateY(-1px) rotate(45deg)}.akc small{display:block;color:var(--mu);font-size:16px;margin-top:3px}
.akq{color:#A3431B}.lbt{background:none;border:0;padding:0;font:inherit;color:inherit;cursor:pointer}
@media (max-width:900px){.akh{grid-template-columns:minmax(0,1fr);padding:72px 20px 36px}.akl>article{grid-template-columns:38px minmax(0,1fr);padding:24px 20px;gap:16px}.akl .p9{grid-column:2;text-align:left;justify-items:start;display:flex;justify-content:space-between;align-items:center}.aky{grid-column:1/-1}.akn{padding:36px 20px}.akf{grid-template-columns:minmax(0,1fr)}.akf>*{padding:44px 20px 10px}.akf>*+*{border-left:0;padding:14px 20px 46px}}`;
const HINT = { researcher: 'Which public libraries near Lyon lend e-readers, and what do they ask for?', writer: 'A letter that asks my landlord to repair the heating. Friendly, but firm.', chain: 'Who holds most of this token, and can its contract stop me from selling? 0x...', builder: 'A page for our school concert on March 14, with the programme and how to get there.', studio: 'A picture of a lighthouse at dusk for the cover of our village paper.' };
const WHO = Object.keys(HINT);

/** One request, and paying for it. */
function Ask({ a, rate, pay, drop }) {
  const [sure, setSure] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(null), w = WORKERS[a.worker], n = rate && tokensFor(a.micros, rate.usd);
  const act = async (f) => { setErr(null); setBusy(true); try { await f(); } catch (e) { if (e.code !== 'stopped') setErr(e); } setBusy(false); };
  return <article><Seal id={a.worker} size="100%" /><div style={{ minWidth: 0 }}><h3>{a.ask}</h3><p className="m9"><span>For {w.name}</span><span>{a.public ? 'Everybody may read the result' : 'The result stays with whoever asked'}</span>{!a.mine && <Link className="u1" href={'/report?request=' + a.id}>Report</Link>}</p></div>
    <div className="p9"><span>{n ? <><b>{many(n)}</b><small>WORVANE</small></> : <small>No price just now</small>}</span>{a.busy ? <span className="mu">Being done</span> : a.mine ? <button className="pl gy o" disabled={busy} onClick={() => act(() => drop(a.id))}>Take it down</button> : !sure && <button className="pl" disabled={!n} onClick={() => setSure(true)}>Pay for this</button>}</div>
    {sure && !a.mine && !a.busy && <div className="aky"><p>{many(n)} of your WORVANE pay for it, and {many(n * rate.share / 100)} of those are burned. {w.name} starts at once. If it does not work out, all of them are yours again.</p><span><button className="pl" disabled={busy} onClick={() => act(() => pay(a.id))}>{busy ? 'One moment' : 'Pay'}</button><button className="pl o" disabled={busy} onClick={() => setSure(false)}>Not now</button></span></div>}
    {err && <p className="aky" role="alert" style={{ color: '#F0B48C' }}><span style={{ display: 'block' }}>{err.message} {err.code === 'token' && <Link className="u1" href="/app/balance">Send some in</Link>}</span></p>}</article>;
}

export function Asks({ signedIn, free, d, rate }) {
  const go = useRouter(), m = useNarrow(), [gate, setG] = useState(null), [w, setW] = useState('researcher'), [text, setText] = useState(''), [open, setOpen] = useState(true), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [ok, setOk] = useState('');
  // Reading needs no account. Paying and asking do, and go on by themselves once a wallet is connected.
  useEffect(() => setGate(() => new Promise((yes, no) => setG({ yes, no }))), []);
  const leave = () => { gate?.no(Object.assign(new Error('Connect a wallet first.'), { code: 'stopped' })); setG(null); };
  const pay = async (id) => { await api('desk/' + id, 'POST', {}); setOk('It is paid for, and the work has started. The desk shows when it is done.'); go.refresh(); };
  const drop = async (id) => { await api('desk/' + id, 'DELETE'); go.refresh(); };
  const send = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { await api('desk', 'POST', { worker: w, ask: text, public: open }); setText(''); setOk('Your request is on the desk. When somebody pays for it, the work shows in your dashboard.'); go.refresh(); scrollTo({ top: 0, behavior: 'smooth' }); } catch (x) { setErr(x.message); } setBusy(false); };
  const n = d.open.filter((a) => !a.busy).length;
  return <Page signedIn={signedIn} free={free} at="/desk" css={CSS}>
    <section className="rl1 akh"><h1>The open<br /><span className="it">desk</span></h1><div><p className="lead">Some people need a job done and cannot pay for it. Pick one, pay for it with $WORVANE, and a worker starts at once.</p><a className="pl o" href="#ask">Ask for something</a></div></section>
    <div className="bt"><Room id="assistant" eager ratio={m ? 1.06 : 2.6} fill={m ? .62 : .26} up={m ? .5 : .54} label="The desk"><svg {...PAGE}><path fill="#10141B" d="M0-20h320v220H0z" /><text x="20" y="38" fontSize="15" fill="#A9AFBA">On the desk</text><text x="17" y="104" fontSize="62" fontWeight="500" letterSpacing="-3" fill="#F1F1EF">{n}</text><text x="20" y="130" fontSize="15" fill="#A9AFBA">{n === 1 ? 'request' : 'requests'}</text>{d.sum.n > 0 && <text x="20" y="160" fontSize="13" fill="#F0B48C">{d.sum.n} paid for so far</text>}</svg></Room></div>
    {ok && <div className="bt"><div className="rl1 akn" style={{ paddingBlock: 26 }}><p role="status" style={{ margin: 0, color: '#F0B48C' }}>{ok}</p></div></div>}
    <div className="bt">{d.open.length ? <div className="rl1 akl">{d.open.map((a) => <Ask key={a.id} a={a} rate={rate} pay={pay} drop={drop} />)}</div>
      : <div className="rl1 akn"><h2>The desk is empty<br /><span className="it">right now</span></h2><p>Need something and cannot pay for it? Write it down below. It costs nothing, and it stays here for two weeks.</p></div>}</div>
    <div className="day"><section id="ask"><div className="rl1 akf"><div><h2>Ask for<br /><span className="it">something</span></h2><p className="mu" style={{ marginTop: 20, maxWidth: 400 }}>Everybody can read what you write, without your name. So leave out names, addresses and anything private.</p></div>
      <form onSubmit={send}><div className="akw" role="group" aria-label="Who should do it">{WHO.map((k) => <button key={k} type="button" aria-pressed={k === w} onClick={() => setW(k)}><Seal id={k} size={18} color={k === w ? '#fff' : '#1A1F28'} />{WORKERS[k].name}</button>)}</div>
        <textarea aria-label="What you need" maxLength={600} required minLength={12} placeholder={HINT[w]} value={text} onChange={(e) => { setText(e.target.value); setErr(''); }} />
        <label className="akc"><input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} /><span>Everybody may read the result<small>Then it helps others too. Otherwise only you can open it.</small></span></label>
        <button className="pl dk" type="submit" disabled={busy || text.trim().length < 12}>{busy ? 'Reading it' : 'Put it on the desk'}</button>{err && <p className="akq" role="alert" style={{ marginTop: 16 }}>{err}</p>}</form></div></section>
      {d.done.length > 0 && <section className="bt"><div className="rl1"><div className="ttl"><h2>Paid for<br /><span className="it">by somebody</span></h2></div><div className="bt akl">{d.done.map((a) => <article key={a.id}><Seal id={a.worker} size="100%" color="#1A1F28" /><div style={{ minWidth: 0 }}><h3>{a.ask}</h3><p className="m9"><span>{WORKERS[a.worker].name}</span>{a.slug ? <Link className="u1" href={'/r/' + a.slug}>Read the result</Link> : <span>The result stays with whoever asked</span>}{a.mine && <button className="lbt u1" onClick={() => drop(a.id).catch(() => {})}>Take it off this page</button>}</p></div><div className="p9"><span><b>{many(a.burn)}</b><small>WORVANE burned</small></span></div></article>)}</div></div></section>}
      <section className="bt"><div className="rl1 g2"><List t="If you pay" x={['You need WORVANE on your balance here. Send some in from your wallet first.', `The price is what the same job costs everybody, in tokens.${rate ? ` ${rate.share} percent of it is burned.` : ''}`, 'The work belongs to whoever asked. If it fails, your tokens are yours again, and nothing is burned.']} /><List t="If you ask" x={['It costs nothing, now or later, and you owe nobody anything.', 'You need an account, so that the result has a place. Two requests at a time.', 'We check every request before it goes up. After two weeks it leaves the desk by itself.']} /></div></section>
      <div className="bt"><End free={free} more="of your own">Start a task</End></div></div>
    <Connect open={!!gate} close={leave} terms use={async (x) => { await walletSignIn(x, api); gate.yes(); setG(null); go.refresh(); }} />
  </Page>;
}
