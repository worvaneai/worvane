'use client';
import { useEffect, useState } from 'react';
import { api } from '../shared/bits';
import { many, tokensFor } from '../shared/us';
import { Connect } from '../wallet/Connect';
import { sendWith, watchWallets } from '../wallet/wallets';

/** A number somebody would choose: 8,342 becomes 8,400. */
const round = (n) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.ceil(n / p) * p; };
/** The user's WORVANE: how many, sending more in, and getting the unused ones back. */
export function TokenBox({ coin, load, ready, when }) {
  const [s, setS] = useState(null), [open, setOpen] = useState(false), [n, setN] = useState(''), [sent, setSent] = useState(''), [busy, setBusy] = useState(''), [err, setErr] = useState(''), [say, setSay] = useState(''), [wallets, setWallets] = useState([]), [sheet, setSheet] = useState(false), [sure, setSure] = useState(false);
  const pull = () => api('token').then(setS, () => {});
  useEffect(() => { pull(); return watchWallets(setWallets); }, [coin.balance]); // eslint-disable-line
  const act = async (k, f) => { setErr(''); setSay(''); setBusy(k); try { await f(); } catch (e) { setErr(e.message); } setBusy(''); };
  const look = async (tx) => { const r = await api('token', 'POST', { tx }); if (r.state !== 'done') return setSent(tx); setSent(''); setOpen(false); setN(''); setSay('They are here.'); await pull(); load(); };
  useEffect(() => { if (!sent) return; const t = setInterval(() => look(sent).catch((e) => { setSent(''); setErr(e.message); }), 4000); return () => clearInterval(t); }, [sent]); // eslint-disable-line
  const many1 = Math.floor(Number(String(n).replace(/[,\s]/g, ''))), ok = many1 >= 1 && many1 <= 1e9, mine = wallets.filter((w) => w.kind === 'eth');
  const pay = async (w) => look(await sendWith(w, { ...s.pay, units: (BigInt(many1) * 10n ** 18n).toString() }));
  const out = s?.out && s.out.status !== 'done' && s.out.status !== 'failed' ? s.out : null;
  return <div style={{ borderTop: '1px solid var(--ln)', marginTop: 44, paddingTop: 32 }}><h2>WORVANE</h2>
    <div className="num" style={{ fontSize: 44, fontWeight: 440, letterSpacing: '-.04em', lineHeight: 1.1 }}>{many(coin.balance)}</div>
    <p className="mu" style={{ marginTop: 8, maxWidth: 520 }}>{coin.shut ? coin.shut : <>{coin.balance > 0 ? `Worth $${(coin.balance * coin.usd).toFixed(2)} of work here.` : 'Pay for tasks with them, here and at the open desk.'} When a task is done, {coin.share} percent of what it cost is burned. When it fails, nothing is.</>}</p>
    {sent ? <p className="ask" role="status" style={{ marginTop: 18 }}>On their way. They show here as soon as Robinhood Chain has confirmed them, and you can leave this page.</p>
      : !open ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 18 }}><button className="b btn" disabled={!s} onClick={() => { setSay(''); setOpen(true); }}>Send some in</button>{s?.back && coin.balance > 0 && !out && !sure && <button className="b btn gh" onClick={() => setSure(true)}>Send them back</button>}</div>
      : <div style={{ marginTop: 20, maxWidth: 520 }}>{coin.usd && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 10, marginBottom: 10 }}>{[1, 5, 20].map((d) => { const t = round(tokensFor(d * 1e6, coin.usd)); return <button key={d} type="button" className="b" aria-pressed={many1 === t} onClick={() => setN(String(t))} style={{ border: 0, boxShadow: many1 === t ? 'inset 0 0 0 2px var(--hot)' : 'none', background: many1 === t ? 'var(--up)' : 'var(--pan)', color: 'var(--tx)', borderRadius: 4, cursor: 'pointer', height: 68, fontSize: 18, lineHeight: 1.25, padding: '0 4px' }}>{many(t)}<span className="mu sm" style={{ display: 'block' }}>about ${d}</span></button>; })}</div>}
        <label htmlFor="tkn" className="mu sm">Or another number</label><input id="tkn" className="in" inputMode="numeric" autoComplete="off" value={n} onChange={(e) => setN(e.target.value.replace(/[^\d,]/g, '').slice(0, 14))} style={{ marginTop: 6 }} />
        <div style={{ display: 'grid', gap: 9, marginTop: 14 }}>{mine.map((w) => <button key={w.key} className="b btn" disabled={!!busy || !ok} style={{ height: 50, fontSize: 17 }} onClick={() => act('send', () => pay(w))}><img src={w.icon} alt="" width="24" height="24" style={{ borderRadius: 6 }} />{busy === 'send' ? 'Check your wallet' : `Send from ${w.name}`}</button>)}<button className={'b btn' + (mine.length ? ' gh' : '')} disabled={!!busy || !ok} style={{ height: 50, fontSize: 17 }} onClick={() => { setErr(''); setSheet(true); }}>{mine.length ? 'Another wallet' : 'Connect a wallet'}</button></div>
        <p className="mu sm" style={{ marginTop: 12 }}>Send what you want to use. Unused ones go back to your wallet whenever you like.</p><button className="b btn gh" style={{ marginTop: 14 }} onClick={() => { setOpen(false); setErr(''); }}>Never mind</button>
        {s && <Connect open={sheet} close={() => setSheet(false)} evm next={`Send ${ok ? many(many1) : ''} WORVANE`} text="Then you see it in your wallet and confirm it there." use={async (w) => { await pay(w); setSheet(false); }} />}</div>}
    {sure && s?.back && <div className="ask" style={{ marginTop: 16 }}><p>All {many(coin.balance)} go back to {s.back.slice(0, 6)}...{s.back.slice(-4)}, the wallet they came from.</p><div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 14 }}><button className="b btn" disabled={!!busy} onClick={() => act('back', async () => { await api('token', 'POST', { back: true }); setSure(false); await pull(); load(); })}>{busy === 'back' ? 'One moment' : 'Send them back'}</button><button className="b btn gh" onClick={() => setSure(false)}>Keep them here</button></div></div>}
    {out && <p className="ask" role="status" style={{ marginTop: 16 }}>{many(out.units)} WORVANE are on their way back to your wallet. It takes a minute or two.</p>}
    {say && <p role="status" style={{ marginTop: 14, color: '#93CDA7' }}>{say}</p>}{err && <p className="err" role="alert" style={{ marginTop: 14 }}>{err}</p>}
    {s?.list.length > 0 && <div className="rows" style={{ marginTop: 26 }}>{s.list.slice(0, 6).map((x) => <div key={x.id} className="ln" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 0', lineHeight: 1.4 }}><span style={{ minWidth: 0 }}><span className="cut" style={{ display: 'block' }}>{x.label}</span><span className="mu sm">{ready ? when(x.at) : '\u00a0'}</span></span><span className="num" style={{ color: x.units > 0 ? '#93CDA7' : 'var(--sf)', whiteSpace: 'nowrap' }}>{x.units > 0 ? '+' : ''}{many(x.units)}</span></div>)}</div>}
  </div>;
}
/** For the owner: how much of a payment is burned, and how much work a day may be paid with tokens. */
export function CoinSet({ c, done }) {
  const [share, setShare] = useState(String(c.share)), [cap, setCap] = useState(String(c.cap)), [note, setNote] = useState('');
  const same = Number(share) === c.share && Number(cap) === c.cap;
  return <form className="card" onSubmit={(e) => { e.preventDefault(); api('owner', 'POST', { coin: { share: Number(share), cap: Number(cap) } }).then(() => { setNote('Saved. It counts from the next task on.'); done(); }, (x) => setNote(x.message)); }} style={{ padding: '16px 20px' }}>
    <p>{typeof c.rate === 'string' ? c.rate : `One token counts for $${Number(c.rate.usd.toPrecision(3)).toLocaleString('en-US', { maximumFractionDigits: 12 })}, and $${(c.rate.left / 1e6).toFixed(2)} of work can still be paid with tokens today.`} The limit is never more than 1 percent of the pool.</p>
    <p className="mu sm" style={{ marginTop: 8 }}>{c.tasks} {c.tasks === 1 ? 'task' : 'tasks'} paid with tokens. {many(c.burned)} burned, {many(c.kept)} sent to the treasury, {many(c.owed)} belong to users.{c.lost.n > 0 && ` ${many(c.lost.units)} came from wallets that no account has.`} The AI for these tasks is paid from your own credit.</p>
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 9px', marginTop: 14 }}><input aria-label="Percent burned" className="in" inputMode="numeric" value={share} onChange={(e) => { setShare(e.target.value); setNote(''); }} style={{ width: 84 }} /><span className="mu">percent burned, up to $</span><input aria-label="Dollars a day" className="in" inputMode="decimal" value={cap} onChange={(e) => { setCap(e.target.value); setNote(''); }} style={{ width: 96 }} /><span className="mu">of work a day</span><button className="b btn" type="submit" disabled={same} style={{ marginLeft: 'auto', height: 46 }}>Save</button></div>{note && <p role="status" className="mu sm" style={{ marginTop: 8 }}>{note}</p>}</form>;
}
