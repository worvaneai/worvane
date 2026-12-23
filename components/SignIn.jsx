'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Ic, Mark, P, api } from './bits';
import { Scene } from './Scene';
import { WORKERS } from '@/lib/workers';
import { walletApps, walletSignIn, watchWallets } from './wallets';

const CSS = `
button,input{font-family:inherit}p,h1{margin:0}p{text-wrap:pretty}a{color:inherit}
:focus-visible{outline:2px solid #F0B48C;outline-offset:2px}
.sc{position:absolute;top:0;left:50%;transform:translateX(-50%)}.ph{display:none!important}
.rot{position:absolute;height:auto;will-change:transform;animation:spin 8s linear infinite}
@keyframes spin{from{transform:translate(-50%,-50%) rotate(0)}to{transform:translate(-50%,-50%) rotate(360deg)}}
.trn{animation:trn 1.5s cubic-bezier(.6,0,.2,1) infinite;transform-origin:48px 48px}@keyframes trn{0%,10%{transform:rotate(0)}90%,100%{transform:rotate(360deg)}}
.b{transition:opacity .18s,background .18s,border-color .18s}.b:hover{opacity:.87}
.two{display:grid;grid-template-columns:minmax(520px,.72fr) minmax(0,1fr);min-height:100vh;min-height:100dvh}
.pic{position:relative;overflow:hidden}.pic .sc{left:42%;width:max(100%,1440px,144vh)!important}
.frm{display:flex;flex-direction:column;padding:30px 40px 34px;box-sizing:border-box}
.in{width:100%;max-width:400px;margin:auto;padding:36px 0}
.in h1{font-family:Newsreader,Georgia,serif;font-weight:400;letter-spacing:-.024em;text-wrap:balance;font-size:clamp(38px,3.4vw,48px);line-height:1.08;color:#fff}
.sub{color:#A2ABBA;font-size:17px;margin-top:12px}
.opt{display:flex;align-items:center;gap:14px;width:100%;box-sizing:border-box;height:64px;padding:0 18px;border:1px solid #323A47;border-radius:13px;background:#151A22;color:#fff;font-size:17px;font-weight:500;cursor:pointer;text-decoration:none}
.main{width:100%;height:52px;border:0;border-radius:13px;font-size:17px;font-weight:500;cursor:pointer;background:#F6F3F0;color:#11151C}
.lbl{display:block;font-size:16px;font-weight:500;margin-bottom:8px}
.fld{display:block;width:100%;box-sizing:border-box;height:52px;border:1px solid #38414F;border-radius:13px;background:#11151C;color:#fff;font-size:17px;padding:0 16px}
.lnk{border:0;background:transparent;padding:10px 0;color:#fff;font-size:16px;text-decoration:underline;text-underline-offset:3px;text-decoration-color:#6B7585;cursor:pointer}
.alert{color:#F0B48C;font-size:15px;min-height:23px;margin-top:8px}
input::placeholder{color:#97A1B0;opacity:1}
@media (max-width:900px){.two{grid-template-columns:minmax(0,1fr);min-height:0}.pic{height:204px;order:-1}.pic .sc{left:calc(50% - 250px);top:-345px;width:1440px!important}.pic::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(22,28,44,.72),rgba(22,28,44,.18) 48%,rgba(11,14,19,0) 70%,#0B0E13 100%)}.frm{padding:0 20px 30px}.in{margin:0 auto;padding:30px 0 34px}.top{position:absolute;top:20px;left:20px;z-index:3}}
@media (prefers-reduced-motion:reduce){.rot,.trn{animation:none}}
`;
const KINDS = Object.entries(WORKERS).map(([id, w]) => [id, w.name, w.does]);

export function SignIn({ email: mail, google, setup }) {
  const go = useRouter();
  const [step, setStep] = useState(setup ? 'setup' : 'start');
  const [wallets, setWallets] = useState(null);
  const [phone, setPhone] = useState([]);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [first, setFirst] = useState('researcher');
  const [wait, setWait] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    const note = new URLSearchParams(location.search).get('note');
    if (note) {
      setErr(note.slice(0, 200));
      history.replaceState(null, '', '/sign-in');
    }
    if (/Android|iPhone|iPad/i.test(navigator.userAgent)) setPhone(walletApps());
    return watchWallets(setWallets);
  }, []);

  const run = (label, fn) => async (e) => {
    e?.preventDefault?.();
    setErr('');
    setWait(label);
    try {
      await fn();
    } catch (x) {
      setErr(x.message);
    }
    setWait('');
  };
  const entered = (r) => (r.isNew ? setStep('setup') : (go.push('/app'), go.refresh()));
  const list = wallets ?? [];
  const chooseW = KINDS.find((w) => w[0] === first)[1];

  return (
    <main style={{ background: '#0B0E13', fontSize: 16, lineHeight: 1.5, position: 'relative' }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="two">
        <div className="frm">
          <Link className="top" href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, alignSelf: 'flex-start', fontSize: 19, fontWeight: 600, color: '#FFFFFF', textDecoration: 'none' }}><Mark size={22} />Worvane</Link>
          <div className="in">
            <div style={{ marginBottom: 22 }}><Mark size={46} turn={!!wait} /></div>
            {wait && <><h1 role="status">{wait}</h1><p className="sub">This takes a moment.</p></>}

            {!wait && step === 'start' && <>
              <h1>Sign in to Worvane</h1>
              <p className="sub">No subscription and no password. New here? The same button makes your account.</p>
              <div style={{ display: 'grid', gap: 10, marginTop: 28 }}>
                {google && <a className="b opt" href="/api/connect?app=login"><svg width="30" height="30" viewBox="-10 -10 68 68" aria-hidden="true"><circle cx="24" cy="24" r="34" fill="#FFFFFF" /><path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.080 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.650-.389-3.917z" /><path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" /><path fill="#4CAF50" d="M24 44c5.166 0 9.860-1.977 13.409-5.192l-6.190-5.238A11.910 11.910 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" /><path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.040 12.040 0 0 1-4.087 5.571l6.193 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.650-.389-3.917z" /></svg>Continue with Google</a>}
                {list.map((w) => <button key={w.key} className="b opt" onClick={run('Waiting for your wallet', async () => entered(await walletSignIn(w, api)))}><img src={w.icon} alt="" width="30" height="30" style={{ borderRadius: 7 }} />{w.name}</button>)}
                {!list.length && phone.map((a) => <a key={a.name} className="b opt" href={a.href}><img src={a.icon} alt="" width="30" height="30" />{a.name}</a>)}
                {!list.length && !phone.length && wallets && <div style={{ border: '1px solid #2B323E', borderRadius: 13, padding: '16px 18px', color: '#C3CAD5' }}>No wallet found in this browser. Add <a href="https://metamask.io/download" target="_blank" rel="noopener noreferrer">MetaMask</a> or <a href="https://phantom.com/download" target="_blank" rel="noopener noreferrer">Phantom</a>, then reload this page.</div>}
              </div>
              <p className="sub" style={{ fontSize: 15 }}>You sign a short message to prove the wallet is yours. It costs nothing and moves no funds.</p>
              {mail && <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: '#A2ABBA', fontSize: 15, margin: '20px 0' }}><span style={{ flex: 1, height: 1, background: '#2B323E' }} />or<span style={{ flex: 1, height: 1, background: '#2B323E' }} /></div>
                <form noValidate onSubmit={run('Sending your code', async () => { await api('auth/email', 'POST', { email }); setCode(''); setStep('code'); })}>
                  <label className="lbl" htmlFor="em">Email</label>
                  <input id="em" className="fld" type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                  <button className="b main" type="submit" style={{ marginTop: 14 }}>Email me a code</button>
                </form>
              </>}
              <p className="alert" role="alert">{err}</p>
            </>}

            {!wait && step === 'code' && <>
              <h1>Check your email</h1><p className="sub">We sent a code to {email.trim()}.</p>
              <form style={{ marginTop: 26 }} onSubmit={run('Checking your code', async () => entered(await api('auth/email', 'POST', { email, code })))}>
                <label className="lbl" htmlFor="cd">Six-digit code</label>
                <input id="cd" className="fld" inputMode="numeric" autoComplete="one-time-code" placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} style={{ height: 64, fontSize: 28, letterSpacing: '0.3em', fontVariantNumeric: 'tabular-nums' }} />
                <button className="b main" type="submit" disabled={code.length < 6} style={{ marginTop: 14, ...(code.length < 6 && { background: '#39424F', color: '#C3CAD5' }) }}>Continue</button>
              </form>
              <p className="alert" role="alert">{err}</p>
              <button className="lnk" onClick={() => { setErr(''); setStep('start'); }}>Use another email</button>
            </>}

            {!wait && step === 'setup' && <form onSubmit={run('Setting things up', async () => { await api('me', 'PATCH', { name, first, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); go.push('/app'); go.refresh(); await new Promise((r) => setTimeout(r, 4000)); })}>
              <h1>Pick your first worker</h1><p className="sub">You can use all five later.</p>
              <label className="lbl" htmlFor="nm" style={{ marginTop: 24 }}>Your name</label>
              <input id="nm" className="fld" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
              <div style={{ border: '1px solid #2B323E', borderRadius: 14, overflow: 'hidden', marginTop: 16 }}>
                {KINDS.map(([id, n, t], i) => <button key={id} type="button" className="b" aria-pressed={first === id} onClick={() => setFirst(id)} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 64, padding: '8px 16px', border: 0, boxShadow: i ? 'inset 0 1px 0 #222833' : 'none', background: first === id ? '#1E232C' : '#11151C', color: '#FFFFFF', fontSize: 16, textAlign: 'left', cursor: 'pointer' }}>
                  <span style={{ flex: 1, lineHeight: 1.35 }}><span style={{ display: 'block', fontWeight: 500 }}>{n}</span><span style={{ display: 'block', color: '#A2ABBA', fontSize: 15 }}>{t}</span></span>
                  <span style={{ color: '#F0B48C', opacity: first === id ? 1 : 0 }}><Ic d={P.ok} size={20} w={2.2} /></span>
                </button>)}
              </div>
              <p className="alert" role="alert">{err}</p>
              <button className="b main" type="submit">Continue with {chooseW}</button>
            </form>}
          </div>
          <p style={{ color: '#97A1B0', fontSize: 15 }}>By continuing you accept the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy policy</Link>.</p>
        </div>
        <div className="pic" aria-hidden="true"><Scene /></div>
      </div>
    </main>
  );
}
