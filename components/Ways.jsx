'use client';
import { useCallback, useEffect, useState } from 'react';
import { Google, api } from './bits';
import { walletSignIn, watchWallets } from './wallets';

const NAME = { eth: 'Ethereum wallet', sol: 'Solana wallet', email: 'Email' };
/** How this account signs in. A second way keeps the account when a wallet is lost. */
export function Ways({ load }) {
  const [a, setA] = useState(null);
  const [wallets, setWallets] = useState(null);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [sure, setSure] = useState('');
  const [wait, setWait] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const get = useCallback(() => api('account').then(setA, (e) => setErr(e.message)), []);
  useEffect(() => {
    const n = new URLSearchParams(location.search).get('note');
    if (n) { setNote(n.slice(0, 200)); history.replaceState(null, '', '/app/account'); }
    get();
    return watchWallets(setWallets);
  }, [get]);
  const run = (label, fn, done) => async (e) => {
    e?.preventDefault?.();
    setErr(''); setNote(''); setWait(label);
    try { await fn(); if (done) { setNote(done); setOpen(false); setSent(false); setEmail(''); setCode(''); } } catch (x) { setErr(x.message); }
    setWait(''); setSure('');
    get(); load();
  };
  if (!a) return err ? <p className="err" role="alert" style={{ marginTop: 14 }}>{err}</p> : null;
  const one = a.ways.length === 1;
  const free = (wallets ?? []).length > 0 || a.google || a.email;
  return <section className="card" style={{ padding: 22, marginTop: 14, maxWidth: 620 }}><h2 style={{ marginBottom: 4 }}>Ways to sign in</h2>
    <p className="mu">{one ? 'You have one. If you lose it, nobody can let you back in, so add a second.' : 'Each of these opens this account.'}</p>
    <div style={{ marginTop: 8 }}>{a.ways.map((w) => { const id = w.kind + w.value; return <div key={id} className="ln" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0' }}><div style={{ flex: 1, minWidth: 0 }}><div className="mu sm">{NAME[w.kind]}</div><div style={{ overflowWrap: 'anywhere' }}>{w.value}</div></div>
      {!one && (sure === id ? <span style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}><button className="b btn" style={{ height: 38, padding: '0 13px', fontSize: 15 }} onClick={run('Removing', () => api('account', 'DELETE', { kind: w.kind, value: w.value }), 'Removed.')}>Remove it</button><button className="b btn gh" style={{ height: 38, padding: '0 13px', fontSize: 15 }} onClick={() => setSure('')}>Keep it</button></span>
        : <button className="b btn gh" aria-label={`Remove ${NAME[w.kind]} ${w.value}`} style={{ height: 38, padding: '0 13px', fontSize: 15 }} onClick={() => setSure(id)}>Remove</button>)}</div>; })}</div>
    {wait && <p role="status" className="mu" style={{ marginTop: 14 }}>{wait}...</p>}
    {!wait && !open && <button className="b btn gh" onClick={() => { setOpen(true); setErr(''); setNote(''); }} style={{ marginTop: 14 }}>Add another way</button>}
    {!wait && open && <div style={{ marginTop: 16, display: 'grid', gap: 10 }}>
      {!sent && (wallets ?? []).map((w) => <button key={w.key} className="b btn gh" style={{ justifyContent: 'flex-start', gap: 12, height: 52 }} onClick={run('Waiting for your wallet', () => walletSignIn(w, api, true), 'Added. You can sign in with that wallet now.')}><img src={w.icon} alt="" width="24" height="24" style={{ borderRadius: 6 }} />{w.name}</button>)}
      {!sent && a.google && <a className="b btn gh" style={{ justifyContent: 'flex-start', gap: 12, height: 52 }} href="/api/connect?app=login&add=1"><Google size={24} />Google</a>}
      {a.email && !sent && <form noValidate onSubmit={run('Sending your code', async () => { await api('auth/email', 'POST', { email, add: true }); setSent(true); })} style={{ display: 'flex', gap: 9 }}><input className="in" type="email" aria-label="Email" autoComplete="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} /><button className="b btn" type="submit" disabled={!email.trim()} style={{ height: 48, borderRadius: 12 }}>Send code</button></form>}
      {sent && <form onSubmit={run('Checking your code', () => api('auth/email', 'POST', { email, code, add: true }), 'Added. You can sign in with that email now.')}><label htmlFor="wc" style={{ display: 'block', marginBottom: 7 }}>Code sent to {email.trim()}</label><div style={{ display: 'flex', gap: 9 }}><input id="wc" className="in" inputMode="numeric" autoComplete="one-time-code" placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} /><button className="b btn" type="submit" disabled={code.length < 6} style={{ height: 48, borderRadius: 12 }}>Add</button></div></form>}
      {!free && wallets && <p className="mu">There is no wallet in this browser to add. Open this page in a browser that has one.</p>}
      <button className="b btn gh" style={{ justifySelf: 'start' }} onClick={() => { setOpen(false); setSent(false); setErr(''); }}>Never mind</button></div>}
    {note && <p role="status" style={{ marginTop: 12, color: '#8CC9A1' }}>{note}</p>}
    {err && <p className="err" role="alert" style={{ marginTop: 12 }}>{err}</p>}</section>;
}
