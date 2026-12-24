'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Google, Ic, Mark, P, api } from './bits';
import { HOUSE_CSS, Night } from './House';
import { Seal } from './Seal';
import { WORKERS } from '@/lib/workers';
import { Connect, Logos } from './Connect';
import { walletSignIn, watchWallets } from './wallets';

const CSS = `
button,input{font-family:inherit}p,h1{margin:0}p{text-wrap:pretty}a{color:inherit}
:focus-visible{outline:2px solid var(--hot);outline-offset:2px}
.b{transition:opacity .18s,background .18s,border-color .18s}.b:hover{opacity:.87}
.two{position:relative;min-height:100vh;min-height:100dvh;background:var(--bg);overflow:hidden}
.pic{position:absolute;inset:0 0 0 46%;border-left:1px solid var(--ln);overflow:hidden}.ds{position:absolute;inset:0}.ds>div{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%)}.mbl{display:none}
.frm{position:relative;z-index:1;display:flex;flex-direction:column;min-height:100vh;min-height:100dvh;padding:10px 32px 24px;box-sizing:border-box;width:min(100%,46%)}
.in{width:100%;max-width:420px;margin:auto;padding:36px 0}
.in h1{font-weight:500;letter-spacing:-.05em;text-wrap:balance;font-size:clamp(38px,3.7vw,56px);line-height:1.04;color:var(--tx)}
.sub{color:var(--mu);font-size:17px;margin-top:12px}
.opt{display:flex;align-items:center;gap:14px;width:100%;box-sizing:border-box;height:60px;padding:0 22px 0 16px;border:1px solid rgba(255,255,255,.24);border-radius:4px;background:none;color:var(--tx);font-size:17px;font-weight:520;cursor:pointer;text-decoration:none}
.opt.mn2{border:0;background:var(--hot);color:var(--ink);padding-left:22px;font-weight:600}
.main{width:100%;height:56px;border:0;border-radius:4px;font-size:17px;font-weight:560;cursor:pointer;background:var(--hot);color:var(--ink)}
.lbl{display:block;font-size:16px;font-weight:500;margin-bottom:8px}
.fld{display:block;width:100%;box-sizing:border-box;height:56px;border:1px solid var(--bd);border-radius:4px;background:var(--bg);color:var(--tx);font-size:17px;padding:0 16px}
.lnk{border:0;background:transparent;padding:10px 0;color:var(--tx);font-size:16px;text-decoration:underline;text-underline-offset:3px;text-decoration-color:#6B7585;cursor:pointer}
.alert{color:var(--hot);font-size:15px;min-height:23px;margin-top:8px}
input::placeholder{color:var(--mu);opacity:1}
@media (max-width:900px){.pic{inset:0 0 auto;height:300px;border:0;-webkit-mask-image:linear-gradient(transparent 14%,#000 40%,#000 52%,transparent);mask-image:linear-gradient(transparent 14%,#000 40%,#000 52%,transparent)}.ds{display:none}.mbl{display:block;width:178%;margin:0 0 0 -8%}.frm{padding:8px 20px 28px;width:100%}.in{margin:0 auto;padding:236px 0 34px;max-width:none}}
`;
// Builder and Studio cost more than the free first task, so they are not offered as the first one.
const KINDS = Object.entries(WORKERS).filter(([id]) => !['builder', 'studio'].includes(id)).map(([id, w]) => [id, w.name, w.does]);

export function SignIn({ email: mail, google, setup }) {
  const go = useRouter();
  const [step, setStep] = useState(setup ? 'setup' : 'start');
  const [wallets, setWallets] = useState(null);
  const [pick, setPick] = useState(false);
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
  const list = (wallets ?? []).filter((w) => !w.far);
  const chooseW = KINDS.find((w) => w[0] === first)[1];

  return (
    <main style={{ fontSize: 16, lineHeight: 1.5, position: 'relative' }}>
      <style dangerouslySetInnerHTML={{ __html: HOUSE_CSS + CSS }} />
      <div className="two">
        <div className="frm">
          <Link className="top" href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 11, alignSelf: 'flex-start', minHeight: 44, fontSize: 20, fontWeight: 560, letterSpacing: '-.01em', color: 'var(--tx)', textDecoration: 'none' }}><Mark size={24} />Worvane</Link>
          <div className="in">
            {wait && <div style={{ marginBottom: 24 }}><Mark size={46} turn /></div>}
            {wait && <><h1 role="status">{wait}</h1><p className="sub">This takes a moment.</p></>}

            {!wait && step === 'start' && <>
              <h1>Come in, <span className="it">the lights are on</span></h1>
              <p className="sub">No subscription and no password. New here? The same button makes your account.</p>
              <div style={{ display: 'grid', gap: 10, marginTop: 28 }}>
                {google && <a className="b opt" href="/api/connect?app=login"><Google />Continue with Google</a>}
                {list.slice(0, 2).map((w) => <button key={w.key} className="b opt" onClick={run('Waiting for your wallet', async () => entered(await walletSignIn(w, api)))}><img src={w.icon} alt="" width="30" height="30" style={{ borderRadius: 4 }} />Continue with {w.name}</button>)}
                <button className={'b opt' + (list.length ? '' : ' mn2')} onClick={() => { setErr(''); setPick(true); }}>{list.length ? <><span style={{ width: 30, display: 'grid', placeItems: 'center' }}><Ic d={P.plus} size={22} /></span>Another wallet</> : 'Connect a wallet'}<span style={{ marginLeft: 'auto', '--rim': list.length ? undefined : '#F0B48C' }}><Logos /></span></button>
              </div>
              <p className="sub" style={{ fontSize: 15 }}>You sign a short message to prove the wallet is yours. It costs nothing and moves no funds.</p>
              {mail && <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: 'var(--mu)', fontSize: 15, margin: '20px 0' }}><span style={{ flex: 1, height: 1, background: 'var(--ln)' }} />or<span style={{ flex: 1, height: 1, background: 'var(--ln)' }} /></div>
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
                <input id="cd" className="fld" inputMode="numeric" autoComplete="one-time-code" placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} style={{ height: 64, fontSize: 28, letterSpacing: '0.3em' }} />
                <button className="b main" type="submit" disabled={code.length < 6} style={{ marginTop: 14, ...(code.length < 6 && { background: 'var(--off)', color: 'var(--sf)' }) }}>Continue</button>
              </form>
              <p className="alert" role="alert">{err}</p>
              <button className="lnk" onClick={() => { setErr(''); setStep('start'); }}>Use another email</button>
            </>}

            {!wait && step === 'setup' && <form onSubmit={run('Setting things up', async () => { await api('me', 'PATCH', { name, first, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); go.push('/app'); go.refresh(); await new Promise((r) => setTimeout(r, 4000)); })}>
              <h1>Pick your first worker</h1><p className="sub">There are eight, and you can use any of them later.</p>
              <label className="lbl" htmlFor="nm" style={{ marginTop: 24 }}>Your name</label>
              <input id="nm" className="fld" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
              <div style={{ marginTop: 22, borderBottom: '1px solid var(--ln)' }}>
                {KINDS.map(([id, n, t], i) => <button key={id} type="button" className="b" aria-pressed={first === id} onClick={() => setFirst(id)} style={{ display: 'flex', alignItems: 'center', gap: 16, width: '100%', minHeight: 66, padding: '9px 0', border: 0, borderTop: '1px solid var(--ln)', background: 'transparent', color: 'var(--tx)', fontSize: 16, textAlign: 'left', cursor: 'pointer' }}>
                  <Seal id={id} size={30} color={first === id ? undefined : '#7D8794'} />
                  <span style={{ flex: 1, lineHeight: 1.35 }}><span style={{ display: 'block', fontWeight: 500 }}>{n}</span><span style={{ display: 'block', color: 'var(--mu)', fontSize: 15 }}>{t}</span></span>
                  <span style={{ color: 'var(--hot)', opacity: first === id ? 1 : 0 }}><Ic d={P.ok} size={20} w={2.2} /></span>
                </button>)}
              </div>
              <p className="alert" role="alert">{err}</p>
              <button className="b main" type="submit">Continue with {chooseW}</button>
            </form>}
          </div>
          <p style={{ color: 'var(--mu)', fontSize: 15 }}>By continuing you accept the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy policy</Link>.</p>
        </div>
        <Connect open={pick} close={() => setPick(false)} use={async (w) => entered(await walletSignIn(w, api))} />
        <div className="pic" aria-hidden="true"><div className="ds"><Night tall /></div><div className="mbl"><Night /></div></div>
      </div>
    </main>
  );
}
