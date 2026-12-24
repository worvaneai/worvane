'use client';
import { useEffect, useRef, useState } from 'react';
import { AMOUNTS, CHAINS, COINS } from '@/lib/money/coins';
import { api } from '../shared/bits';
import { Connect, Logos } from '../wallet/Connect';
import { payWith, watchWallets } from '../wallet/wallets';

const NOTE = { fontSize: 15, color: 'var(--mu)' };
const pick = (on) => ({ border: 0, boxShadow: on ? 'inset 0 0 0 2px var(--hot)' : 'none', background: on ? 'var(--up)' : 'var(--pan)', color: 'var(--tx)', borderRadius: 4, fontWeight: 520, cursor: 'pointer' });
export function AddMoney({ load }) {
  const [chains, setChains] = useState(null);
  const [closed, setClosed] = useState(false);
  const [usd, setUsd] = useState(5);
  const [coin, setCoin] = useState('USDG');
  const [chain, setChain] = useState('robinhood');
  const [o, setO] = useState(null);
  const [state, setState] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [tx, setTx] = useState('');
  const [copied, setCopied] = useState('');
  const [wallets, setWallets] = useState([]);
  const [sheet, setSheet] = useState(false);
  const top = useRef(null);
  useEffect(() => { api('pay').then((r) => { setChains(r.chains); setClosed(r.closed); }, () => setChains([])); return watchWallets(setWallets); }, []);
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
  if (closed) return <><div style={{ fontWeight: 500 }}>Adding money is not open in your country</div><p style={{ ...NOTE, fontSize: 16, marginTop: 4 }}>Crypto cannot be used to pay there. What is on your balance still works.</p></>;
  if (!chains.length) return <><div style={{ fontWeight: 500 }}>Adding money opens soon</div><p style={{ ...NOTE, fontSize: 16, marginTop: 4 }}>You will be able to add $5, $20 or $50 with any of these.</p><div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 20px', marginTop: 16 }}>{Object.keys(COINS).map((c) => <span key={c} style={{ display: 'flex', alignItems: 'center', gap: 8 }}><img src={`/a/${c.toLowerCase()}.svg`} alt="" width="24" height="24" />{c}</span>)}</div></>;
  if (state === 'paid') return <div role="status"><div style={{ fontSize: 20, fontWeight: 500 }}>${o.usd} is on your balance</div><button className="b btn gh" onClick={() => { setO(null); setState(''); setTx(''); }} style={{ marginTop: 14 }}>Add more</button></div>;
  if (o) {
    const mine = wallets.filter((w) => w.kind === (o.chain === 'solana' ? 'sol' : 'eth'));
    const line = (k, label, v, big) => <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: '1px solid var(--ln)' }}><span style={{ flex: 1, minWidth: 0 }}><span style={{ ...NOTE, display: 'block' }}>{label}</span><span style={{ display: 'block', overflowWrap: 'anywhere', fontSize: big ? 21 : 16, fontWeight: big ? 500 : 400 }}>{v}</span></span><button className="b btn gh" onClick={() => copy(k, k === 'amount' ? o.amount : v)} style={{ height: 38, padding: '0 13px', fontSize: 15 }}>{copied === k ? 'Copied' : 'Copy'}</button></div>;
    return <div ref={top}>
      {state === 'seen' ? <div role="status" style={{ marginBottom: 14 }}><div style={{ fontSize: 20, fontWeight: 500 }}>Payment found</div><p style={{ ...NOTE, fontSize: 16 }}>Waiting for {CHAINS[o.chain].name} to confirm it. You can leave this page.</p></div>
        : <div style={{ marginBottom: 14 }}><div style={{ fontSize: 20, fontWeight: 500 }}>Send ${o.usd} in {o.coin} on {CHAINS[o.chain].name}</div><p style={{ ...NOTE, fontSize: 16 }}>Send this exact amount, down to the last digit. The price holds for 30 minutes.</p></div>}
      {state !== 'seen' && <>
        <div style={{ display: 'grid', gap: 9, marginBottom: 14 }}>{mine.map((w) => <button key={w.key} className="b btn" disabled={!!busy} onClick={() => act('wallet', async () => settle(await payWith(w, o, api)))} style={{ height: 50, fontSize: 17 }}><img src={w.icon} alt="" width="24" height="24" style={{ borderRadius: 6 }} />{busy === 'wallet' ? 'Check your wallet' : `Pay with ${w.name}`}</button>)}{o.chain !== 'solana' && <button className={'b btn' + (mine.length ? ' gh' : '')} disabled={!!busy} onClick={() => { setErr(''); setSheet(true); }} style={{ height: 50, fontSize: 17, gap: 14 }}>{mine.length ? 'Another wallet' : 'Connect a wallet'}{!mine.length && <span style={{ '--rim': 'var(--hot)' }}><Logos size={22} /></span>}</button>}</div><Connect open={sheet} close={() => setSheet(false)} evm next={`Pay ${o.amount} ${o.coin}`} text="Then you see the payment in your wallet and confirm it there." use={async (w) => settle(await payWith(w, o, api))} />
        {line('amount', 'Amount', `${o.amount} ${o.coin}`, true)}{line('to', `Address on ${CHAINS[o.chain].name}`, o.address)}
        <form onSubmit={(e) => { e.preventDefault(); act('tx', async () => settle(await api('pay/' + o.id, 'POST', { tx }))); }} style={{ borderTop: '1px solid var(--ln)', paddingTop: 14 }}><label htmlFor="tx" style={{ display: 'block' }}>Sent it by hand? Paste the transaction</label><div style={{ display: 'flex', gap: 9, marginTop: 8 }}><input id="tx" value={tx} onChange={(e) => setTx(e.target.value)} autoComplete="off" placeholder={o.chain === 'solana' ? 'Signature or link' : '0x... or link'} style={{ flex: 1, minWidth: 0, height: 44, boxSizing: 'border-box', border: '1px solid var(--bd)', borderRadius: 4, background: 'var(--bg)', color: 'var(--tx)', fontSize: 16, padding: '0 13px' }} /><button className="b btn gh" type="submit" disabled={!tx.trim() || !!busy} style={{ height: 44 }}>Check</button></div></form>
        <button className="b" onClick={() => { setO(null); setErr(''); }} style={{ border: 0, background: 'transparent', color: 'var(--tx)', fontSize: 16, padding: '14px 0 0', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>Choose another amount or coin</button>
      </>}
      {err && <p className="err" role="alert" style={{ marginTop: 12 }}>{err}</p>}
    </div>;
  }
  return <>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>{AMOUNTS.map((v) => <button key={v} className="b" aria-pressed={v === usd} onClick={() => setUsd(v)} style={{ ...pick(v === usd), height: 60, fontSize: 22 }}>${v}</button>)}</div>
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${coins.length}, minmax(0, 1fr))`, gap: 10, marginTop: 10 }}>{coins.map((c) => <button key={c} className="b" aria-pressed={c === coin} onClick={() => setCoin(c)} style={{ ...pick(c === coin), height: 74, fontSize: 15, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5 }}><img src={`/a/${c.toLowerCase()}.svg`} alt="" width="26" height="26" />{c}</button>)}</div>
    {nets.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 14 }}><span style={{ ...NOTE, flexBasis: '100%' }}>Network</span>{nets.map((n) => <button key={n} className="b" aria-pressed={n === chain} onClick={() => setChain(n)} style={{ ...pick(n === chain), height: 44, padding: '0 15px 0 9px', fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 9 }}><img src={`/a/net-${n}.svg`} alt="" width="24" height="24" style={{ borderRadius: 4 }} />{CHAINS[n].name}</button>)}</div>}
    <button className="b btn" disabled={!!busy} onClick={() => act('order', async () => { setO(await api('pay', 'POST', { usd, coin, chain })); setState('open'); })} style={{ width: '100%', height: 50, marginTop: 18, fontSize: 17 }}>{busy ? 'Getting the price' : `Add $${usd} with ${coin}`}</button>
    {err && <p className="err" role="alert" style={{ marginTop: 10 }}>{err}</p>}
  </>;
}

/** Money back to the user's own wallet. */
export function TakeMoney({ load, balance }) {
  const [r, setR] = useState(null);
  const [open, setOpen] = useState(false);
  const [usd, setUsd] = useState('');
  const [chain, setChain] = useState('base');
  const [address, setAddress] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pull = () => api('payout').then(setR, () => {});
  useEffect(() => { pull(); }, [balance]);
  if (!r || (r.most < r.least && !r.list.length)) return null;
  const act = async (m, b) => { setErr(''); setBusy(true); try { await api('payout', m, b); setOpen(false); setUsd(''); setAddress(''); await pull(); load(); } catch (e) { setErr(e.message); } setBusy(false); };
  const most = (Math.floor(r.most / 10_000) / 100).toFixed(2);
  const waits = r.list.some((p) => p.status === 'waiting');
  const field = { width: '100%', height: 46, boxSizing: 'border-box', border: '1px solid var(--bd)', borderRadius: 4, background: 'var(--bg)', color: 'var(--tx)', fontSize: 16, padding: '0 13px' };
  return <div style={{ borderTop: '1px solid var(--ln)', marginTop: 24, paddingTop: 20 }}>
    {!open ? !waits && r.most >= r.least && <><button className="b btn gh" onClick={() => setOpen(true)}>Withdraw</button>{r.recent && <p style={{ ...NOTE, marginTop: 12 }}>Changed your mind? For 14 days after you add money you can cancel that payment here and get back what you did not use.</p>}</>
      : <form onSubmit={(e) => { e.preventDefault(); act('POST', { usd: Number(usd), chain, address }); }} style={{ display: 'grid', gap: 12 }}>
        <div style={{ fontSize: 20, fontWeight: 500 }}>Withdraw</div>
        <p style={{ ...NOTE, fontSize: 16 }}>Up to ${most}, sent in USDC within 7 days. Money sent to a wrong address cannot be brought back.</p>
        <div><label htmlFor="ou" style={{ display: 'block', marginBottom: 6 }}>Amount in dollars</label><input id="ou" inputMode="decimal" autoComplete="off" placeholder={most} value={usd} onChange={(e) => setUsd(e.target.value)} style={field} /></div>
        <div style={{ display: 'flex', gap: 8 }}>{[['base', 'Base'], ['solana', 'Solana']].map(([k, n]) => <button key={k} type="button" className="b" aria-pressed={k === chain} onClick={() => setChain(k)} style={{ ...pick(k === chain), height: 40, padding: '0 15px', borderRadius: 99, fontSize: 15 }}>{n}</button>)}</div>
        <div><label htmlFor="oa" style={{ display: 'block', marginBottom: 6 }}>Your wallet on {chain === 'base' ? 'Base' : 'Solana'}</label><input id="oa" autoComplete="off" spellCheck={false} value={address} onChange={(e) => setAddress(e.target.value)} style={field} /></div>
        <div style={{ display: 'flex', gap: 9 }}><button className="b btn" type="submit" disabled={busy || !Number(usd) || !address.trim()}>{busy ? 'One moment' : 'Ask for it'}</button><button className="b btn gh" type="button" onClick={() => { setOpen(false); setErr(''); }}>Never mind</button></div></form>}
    {err && <p className="err" role="alert" style={{ marginTop: 10 }}>{err}</p>}
    {r.list.slice(0, 3).map((p) => <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14 }}><span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block' }}>${(p.micros / 1e6).toFixed(2)} to {p.address.slice(0, 6)}...{p.address.slice(-4)}</span><span style={{ ...NOTE, overflowWrap: 'anywhere' }}>{p.status === 'waiting' ? 'Waiting to be sent' : p.status === 'sent' ? <a href={(p.chain === 'solana' ? 'https://solscan.io/tx/' : 'https://basescan.org/tx/') + p.tx} target="_blank" rel="noopener noreferrer">Sent</a> : `Back on your balance. ${p.note ?? ''}`}</span></span>{p.status === 'waiting' && <button className="b btn gh" disabled={busy} onClick={() => act('DELETE', { id: p.id })} style={{ height: 38, padding: '0 13px', fontSize: 15 }}>Cancel</button>}</div>)}
  </div>;
}

/** Makes the server's small wallet inside this browser. Nothing of it is sent anywhere or kept. */
export function WalletMaker() {
  const [w, setW] = useState(null);
  const [copied, setCopied] = useState('');
  const make = async () => {
    const [{ generatePrivateKey, privateKeyToAccount }, { ed25519 }, { base58 }] = await Promise.all([import('viem/accounts'), import('@noble/curves/ed25519.js'), import('@scure/base')]);
    const k = generatePrivateKey();
    const seed = crypto.getRandomValues(new Uint8Array(32)), pub = ed25519.getPublicKey(seed);
    setW({ PAY_KEY_EVM: [k, privateKeyToAccount(k).address], PAY_KEY_SOL: [base58.encode(new Uint8Array([...seed, ...pub])), base58.encode(pub)] });
  };
  const copy = (k, v) => navigator.clipboard?.writeText(v).then(() => { setCopied(k); setTimeout(setCopied, 1600, ''); }, () => {});
  return <><h2 style={{ marginTop: 52 }}>Server wallet</h2><div className="card" style={{ padding: '16px 20px' }}>
    <p>A small wallet of its own that takes payments in. It is made in this browser and is not saved here or sent to Worvane. Keep little in it: everything above $15 goes on to your treasury.</p>
    {!w ? <button className="b btn" onClick={make} style={{ marginTop: 14 }}>Make one</button> : <>
      {Object.entries(w).map(([k, [secret, address]]) => <div key={k} style={{ borderTop: '1px solid var(--ln)', marginTop: 14, paddingTop: 14 }}><div style={{ fontWeight: 500 }}>{k}</div><p style={{ ...NOTE, overflowWrap: 'anywhere' }}>Address {address}</p><button className="b btn gh" onClick={() => copy(k, secret)} style={{ height: 40, fontSize: 15, marginTop: 8 }}>{copied === k ? 'Copied' : 'Copy the key'}</button></div>)}
      <p className="err" style={{ marginTop: 16 }}>Paste each key into Vercel under its name, marked Sensitive, before you leave this page. After that nobody can show them again. Never send them to anyone, also not in a chat.</p><button className="b btn gh" onClick={() => setW(null)} style={{ marginTop: 12 }}>Done, forget them</button></>}
  </div></>;
}
