'use client';
import { useEffect, useRef, useState } from 'react';
import { AMOUNTS, CHAINS, COINS } from '@/lib/coins';
import { api } from './bits';
import { payWith, watchWallets } from './wallets';

const NOTE = { fontSize: 15, color: '#A2ABBA' };
const pick = (on) => ({ border: `1.5px solid ${on ? '#F0B48C' : '#2B323E'}`, background: on ? '#1E232C' : 'transparent', color: '#FFFFFF', borderRadius: 12, fontWeight: 500, cursor: 'pointer' });
export function AddMoney({ load }) {
  const [chains, setChains] = useState(null);
  const [usd, setUsd] = useState(5);
  const [coin, setCoin] = useState('ETH');
  const [chain, setChain] = useState('base');
  const [o, setO] = useState(null);
  const [state, setState] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [tx, setTx] = useState('');
  const [copied, setCopied] = useState('');
  const [wallets, setWallets] = useState([]);
  const top = useRef(null);
  useEffect(() => { api('pay').then((r) => setChains(r.chains), () => setChains([])); return watchWallets(setWallets); }, []);
  const coins = Object.keys(COINS).filter((c) => (chains ?? []).some((n) => COINS[c].at[n] !== undefined));
  const nets = Object.keys(COINS[coin].at).filter((n) => chains?.includes(n));
  useEffect(() => { if (chains?.length && !nets.includes(chain)) { if (nets.length) setChain(nets[0]); else if (coins.length) setCoin(coins[0]); } }, [chains, coin]); // eslint-disable-line
  useEffect(() => {
    if (state !== 'seen' || !o) return;
    const t = setInterval(() => api('pay/' + o.id).then(settle, () => {}), 4000);
    return () => clearInterval(t);
  }, [state, o]); // eslint-disable-line
  const settle = (r) => {
    setState(r.status);
    if (r.note) setErr(r.note);
    if (r.status === 'paid') load();
  };
  const act = async (label, fn) => {
    setErr('');
    setBusy(label);
    try { await fn(); } catch (e) { setErr(e.message); }
    setBusy('');
  };
  const copy = (k, v) => navigator.clipboard?.writeText(v).then(() => { setCopied(k); setTimeout(setCopied, 1600, ''); }, () => {});
  if (!chains) return <p style={NOTE}>Loading</p>;
  if (!chains.length) return <><div style={{ fontWeight: 500 }}>Adding money opens soon</div><p style={{ ...NOTE, fontSize: 16, marginTop: 4 }}>You will be able to add $5, $20 or $50 with any of these.</p><div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 20px', marginTop: 16 }}>{Object.keys(COINS).map((c) => <span key={c} style={{ display: 'flex', alignItems: 'center', gap: 8 }}><img src={`/a/${c.toLowerCase()}.svg`} alt="" width="24" height="24" />{c}</span>)}</div></>;
  if (state === 'paid') return <div role="status"><div style={{ fontSize: 20, fontWeight: 500 }}>${o.usd} is on your balance</div><button className="b btn gh" onClick={() => { setO(null); setState(''); setTx(''); }} style={{ marginTop: 14 }}>Add more</button></div>;
  if (o) {
    const mine = wallets.filter((w) => w.kind === (o.chain === 'solana' ? 'sol' : 'eth'));
    const line = (k, label, v, big) => <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: '1px solid #222833' }}><span style={{ flex: 1, minWidth: 0 }}><span style={{ ...NOTE, display: 'block' }}>{label}</span><span style={{ display: 'block', overflowWrap: 'anywhere', fontSize: big ? 21 : 16, fontWeight: big ? 500 : 400, fontVariantNumeric: 'tabular-nums' }}>{v}</span></span><button className="b btn gh" onClick={() => copy(k, k === 'amount' ? o.amount : v)} style={{ height: 38, padding: '0 13px', fontSize: 15 }}>{copied === k ? 'Copied' : 'Copy'}</button></div>;
    return <div ref={top}>
      {state === 'seen' ? <div role="status" style={{ marginBottom: 14 }}><div style={{ fontSize: 20, fontWeight: 500 }}>Payment found</div><p style={{ ...NOTE, fontSize: 16 }}>Waiting for {CHAINS[o.chain].name} to confirm it. You can leave this page.</p></div>
        : <div style={{ marginBottom: 14 }}><div style={{ fontSize: 20, fontWeight: 500 }}>Send ${o.usd} in {o.coin} on {CHAINS[o.chain].name}</div><p style={{ ...NOTE, fontSize: 16 }}>Send this exact amount, down to the last digit. The price holds for 30 minutes.</p></div>}
      {state !== 'seen' && <>
        <div style={{ display: 'grid', gap: 9, marginBottom: 14 }}>{mine.map((w) => <button key={w.key} className="b btn" disabled={!!busy} onClick={() => act('wallet', async () => settle(await payWith(w, o, api)))} style={{ height: 50, fontSize: 17, borderRadius: 12 }}><img src={w.icon} alt="" width="24" height="24" style={{ borderRadius: 6 }} />{busy === 'wallet' ? 'Check your wallet' : `Pay with ${w.name}`}</button>)}</div>
        {line('amount', 'Amount', `${o.amount} ${o.coin}`, true)}{line('to', `Address on ${CHAINS[o.chain].name}`, o.address)}
        <form onSubmit={(e) => { e.preventDefault(); act('tx', async () => settle(await api('pay/' + o.id, 'POST', { tx }))); }} style={{ borderTop: '1px solid #222833', paddingTop: 14 }}><label htmlFor="tx" style={{ display: 'block' }}>Sent it by hand? Paste the transaction</label><div style={{ display: 'flex', gap: 9, marginTop: 8 }}><input id="tx" value={tx} onChange={(e) => setTx(e.target.value)} autoComplete="off" placeholder={o.chain === 'solana' ? 'Signature or link' : '0x... or link'} style={{ flex: 1, minWidth: 0, height: 44, boxSizing: 'border-box', border: '1px solid #38414F', borderRadius: 10, background: '#0B0E13', color: '#FFFFFF', fontSize: 16, padding: '0 13px' }} /><button className="b btn gh" type="submit" disabled={!tx.trim() || !!busy} style={{ height: 44 }}>Check</button></div></form>
        <button className="b" onClick={() => { setO(null); setErr(''); }} style={{ border: 0, background: 'transparent', color: '#FFFFFF', fontSize: 16, padding: '14px 0 0', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>Choose another amount or coin</button>
      </>}
      {err && <p className="err" role="alert" style={{ marginTop: 12 }}>{err}</p>}
    </div>;
  }
  return <>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>{AMOUNTS.map((v) => <button key={v} className="b" aria-pressed={v === usd} onClick={() => setUsd(v)} style={{ ...pick(v === usd), height: 60, fontSize: 22 }}>${v}</button>)}</div>
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${coins.length}, minmax(0, 1fr))`, gap: 10, marginTop: 10 }}>{coins.map((c) => <button key={c} className="b" aria-pressed={c === coin} onClick={() => setCoin(c)} style={{ ...pick(c === coin), height: 74, fontSize: 15, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5 }}><img src={`/a/${c.toLowerCase()}.svg`} alt="" width="26" height="26" />{c}</button>)}</div>
    {nets.length > 1 && <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 14 }}><span style={NOTE}>Network</span>{nets.map((n) => <button key={n} className="b" aria-pressed={n === chain} onClick={() => setChain(n)} style={{ ...pick(n === chain), height: 38, padding: '0 13px', borderRadius: 9, fontSize: 15 }}>{CHAINS[n].name}</button>)}</div>}
    <button className="b btn" disabled={!!busy} onClick={() => act('order', async () => { setO(await api('pay', 'POST', { usd, coin, chain })); setState('open'); })} style={{ width: '100%', height: 50, marginTop: 18, borderRadius: 12, fontSize: 17 }}>{busy ? 'Getting the price' : `Add $${usd} with ${coin}`}</button>
    {err && <p className="err" role="alert" style={{ marginTop: 10 }}>{err}</p>}
  </>;
}
