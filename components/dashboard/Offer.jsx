'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Ic, P, api } from '../shared/bits';
import { Connect } from '../wallet/Connect';
import { burnWith, watchWallets } from '../wallet/wallets';

const many = (n) => Number(n).toLocaleString('en-US');
/** Puts a worker of the user's own up for everybody: we check it, the user burns some $WORVANE, and it opens. */
export function OfferPanel({ w, old, close, load }) {
  const [s, setS] = useState(null), [busy, setBusy] = useState(''), [err, setErr] = useState(''), [wallets, setWallets] = useState([]), [sheet, setSheet] = useState(false), [tx, setTx] = useState(''), [tried, setTried] = useState(false), [ok, setOk] = useState(false);
  const pull = () => api('offers?worker=' + w.id).then(setS, (e) => setErr(e.message));
  useEffect(() => { pull(); return watchWallets(setWallets); }, []); // eslint-disable-line
  const act = async (name, f) => { setErr(''); setBusy(name); try { await f(); } catch (e) { setErr(e.message); } setBusy(''); };
  const look = async (hash) => { const r = await api('offers/' + s.id, 'POST', { tx: hash }); if (r.state === 'open') { await pull(); load(); } else setS((x) => ({ ...x, sent: hash ?? x.sent })); };
  const burn = async (x) => { setTried(true); await look(await burnWith(x, s.pay)); };
  // The network needs a few seconds, and a wallet on a phone may come back later.
  useEffect(() => { if (s?.status !== 'checked' || (!s.sent && !tried)) return; const t = setInterval(() => look().catch(() => {}), s.sent ? 4000 : 9000); return () => clearInterval(t); }, [s?.status, s?.sent, tried]); // eslint-disable-line
  const own = w.uses.filter((u) => u !== 'web' && u !== 'files'), mine = wallets.filter((x) => x.kind === 'eth'), url = s?.slug ? `/workers/made/${s.slug}` : '';
  const check = (label) => <button className="b btn" disabled={!!busy} onClick={() => act('check', async () => { setS(await api('offers', 'POST', { worker: w.id })); load(); })}>{busy === 'check' ? 'Reading it' : label}</button>;
  const copy = () => navigator.clipboard?.writeText(location.origin + url).then(() => { setOk(true); setTimeout(setOk, 1700, false); }, () => {});
  return <div className="card" style={{ padding: 'clamp(20px,3vw,32px)', margin: '4px 0 26px' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14 }}><h2 style={{ marginBottom: 12 }}>{s?.status === 'open' ? `${w.name} is up` : `${w.name} for everybody`}</h2><button className="sq" onClick={close} aria-label="Close"><Ic d={P.x} /></button></div>
    {!s ? <p className="mu" role="status">{err ? '' : 'Loading'}</p> : s.blocked ? <p>It was taken down. {s.blocked}</p>
      : s.status === 'open' || s.status === 'closed' ? <><p className="mu" style={{ maxWidth: 620 }}>{s.status === 'open' ? <>Anybody can hire it at <Link href={url} style={{ overflowWrap: 'anywhere' }}>worvane.xyz{url}</Link>. {s.hired ? `Others hired it ${s.hired === 1 ? 'once' : `${many(s.hired)} times`} so far.` : 'Nobody else has hired it yet.'}</> : 'It is off, and nobody can hire it. The burn counts for good, so you can switch it on again at any time.'}</p>
        {old && <p className="ask" style={{ marginTop: 16 }}>You changed this worker since. The public one still works the way it did when it was checked.</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 20 }}>{old && check('Check and update it')}{s.status === 'open' && <button className={'b btn' + (old ? ' gh' : '')} onClick={copy}>{ok ? 'Copied' : 'Copy link'}</button>}<button className="b btn gh" disabled={!!busy} onClick={() => act('flip', async () => { await api('offers/' + s.id, 'PATCH', { on: s.status !== 'open' }); await pull(); load(); })}>{s.status === 'open' ? 'Take it down' : 'Put it up again'}</button><a className="b btn gh" href={'https://robinhoodchain.blockscout.com/tx/' + s.tx} target="_blank" rel="noopener">See the burn</a></div></>
      : own.length ? <p style={{ maxWidth: 620 }}>It uses your own apps, and others cannot use those. Switch the apps off under Change it, or make a second worker without them.</p>
      : s.status === 'none' ? <><ul className="rows" style={{ margin: '4px 0 0', padding: 0, listStyle: 'none', maxWidth: 660 }}>{['Anybody can hire it, for $0.08 a task.', 'Everybody can read its description, word for word.', 'It works with the web and with files. It never sees your account, your apps or what you told your other workers.', `It costs ${many(s.price)} WORVANE, burned from your own wallet. Nobody gets them, and a burn cannot be undone.`, 'You are not paid when others hire it.'].map((x) => <li key={x} className="ln" style={{ padding: '11px 0' }}>{x}</li>)}</ul><div style={{ marginTop: 20 }}>{check('Check it first')}<p className="mu sm" style={{ marginTop: 10 }}>We read it before anything is burned.</p></div></>
      : <><p style={{ maxWidth: 620 }}>It can go up. Burn {many(s.price)} WORVANE from a wallet of your account, on Robinhood Chain.</p>
        {s.sent ? <p className="ask" role="status" style={{ marginTop: 16 }}>Waiting for the network to show the burn. You can leave this page, and it opens by itself.</p> : <>
          <div style={{ display: 'grid', gap: 9, marginTop: 18, maxWidth: 420 }}>{mine.map((x) => <button key={x.key} className="b btn" disabled={!!busy} style={{ height: 50, fontSize: 17 }} onClick={() => act('burn', () => burn(x))}><img src={x.icon} alt="" width="24" height="24" style={{ borderRadius: 6 }} />{busy === 'burn' ? 'Check your wallet' : `Burn with ${x.name}`}</button>)}<button className={'b btn' + (mine.length ? ' gh' : '')} disabled={!!busy} style={{ height: 50, fontSize: 17 }} onClick={() => { setErr(''); setSheet(true); }}>{mine.length ? 'Another wallet' : 'Connect a wallet'}</button></div>
          <Connect open={sheet} close={() => setSheet(false)} evm next={`Burn ${many(s.price)} WORVANE`} text="Then you see the burn in your wallet and confirm it there." use={async (x) => { await burn(x); setSheet(false); }} />
          <form style={{ marginTop: 20, maxWidth: 520 }} onSubmit={(e) => { e.preventDefault(); act('tx', () => look(tx)); }}><label htmlFor="btx" className="mu sm">Burned it already? Paste the transaction</label><div style={{ display: 'flex', gap: 9, marginTop: 8 }}><input id="btx" className="in" autoComplete="off" placeholder="0x... or link" value={tx} onChange={(e) => setTx(e.target.value)} /><button className="b btn gh" type="submit" disabled={!tx.trim() || !!busy}>Check</button></div></form></>}</>}
    {err && <p className="err" role="alert" style={{ marginTop: 14 }}>{err}</p>}
  </div>;
}
