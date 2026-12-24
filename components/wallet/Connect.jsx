'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Ic, Mark, P } from '../shared/bits';
import { REOWN, appLink, isPhone, offer, otherWallets, remember, watchWallets } from './wallets';

const CSS = `
.cw{border:0;padding:0;margin:auto;width:min(460px,calc(100vw - 32px));max-width:none;max-height:min(760px,calc(100dvh - 48px));background:#1B1F27;color:#F1F1EF;border-radius:4px;box-shadow:0 0 0 1px rgba(255,255,255,.14),0 40px 120px rgba(0,0,0,.7);overflow:hidden;font-size:16px;line-height:1.45;animation:cwi .28s cubic-bezier(.2,.7,.2,1)}@keyframes cwi{from{opacity:0;transform:translateY(14px)}}
.cw[open]{display:flex;flex-direction:column}.cw::backdrop{background:rgba(8,10,14,.72);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);animation:cwb .28s}@keyframes cwb{from{opacity:0}}
.cw p,.cw h2,.cw h3{margin:0}.cwh{display:grid;grid-template-columns:minmax(0,1fr) 48px;align-items:start;padding:24px 14px 18px 24px}.cwh h2{font-size:27px;font-weight:500;letter-spacing:-.042em;line-height:1.1}.cwh p{color:#A9AFBA;margin-top:9px;text-wrap:pretty}
.cwx{width:48px;height:48px;margin-top:-10px;border:0;border-radius:4px;background:none;color:#A9AFBA;cursor:pointer;display:grid;place-items:center;transition:background .2s,color .2s}
.cwl{overflow-y:auto;overscroll-behavior:contain;padding:0 24px calc(20px + env(safe-area-inset-bottom))}.cwl h3{font-size:15px;font-weight:400;color:#A9AFBA;padding:18px 0 8px}
.cwr{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:0 16px;align-items:center;width:100%;min-height:68px;padding:0;border:0;border-top:1px solid rgba(255,255,255,.13);background:none;color:inherit;font:inherit;text-align:left;text-decoration:none;cursor:pointer;position:relative;transition:padding .25s cubic-bezier(.2,.7,.2,1)}.cwr:last-child{border-bottom:1px solid rgba(255,255,255,.13)}.cwr img{display:block;width:44px;height:44px;border-radius:4px;object-fit:cover;background:#12151B}.cwr b{display:block;font-weight:500;font-size:18px;letter-spacing:-.02em;line-height:1.25}.cwr small{display:block;font-size:15px;color:#A9AFBA}.cwr em{font-style:normal;color:#A9AFBA;font-size:15px;display:flex;align-items:center;gap:7px}.cwr.on em{color:#F0B48C}
.cwr.wc{border:0;background:#F0B48C;color:#1D130C;border-radius:4px;padding:0 16px 0 12px;min-height:76px}.cwr.wc img{background:#3B99FC}.cwr.wc small,.cwr.wc em{color:#4B3526}
.cwn{margin-top:16px;border-radius:4px;background:rgba(255,255,255,.055)}.cwn summary{display:flex;align-items:center;justify-content:space-between;min-height:54px;padding:0 16px;cursor:pointer;list-style:none;font-weight:500}.cwn summary::-webkit-details-marker{display:none}.cwn summary::after{content:'+';font-size:22px;font-weight:400;color:#A9AFBA}.cwn[open] summary::after{content:'\\2212'}.cwn p{padding:0 16px 18px;color:#CDD1D8}.cwn a{color:#F0B48C;text-underline-offset:3px}
.cwo{display:flex;flex-direction:column;align-items:center;text-align:center;padding:14px 24px calc(34px + env(safe-area-inset-bottom))}.cwo>img{width:84px;height:84px;border-radius:4px;background:#12151B}.cwo .ln3{display:flex;align-items:center;gap:16px;margin-bottom:26px}.cwo .ln3 img{width:76px;height:76px;border-radius:4px;background:#12151B}.cwo .ln3 span{width:76px;height:76px;border-radius:4px;background:#12151B;display:grid;place-items:center}.cwo .ln3 i{display:flex;gap:7px}.cwo .ln3 i::before,.cwo .ln3 i::after,.cwo .ln3 i b{content:'';width:6px;height:6px;border-radius:50%;background:#F0B48C;animation:cwd 1.2s infinite}.cwo .ln3 i b{animation-delay:.2s}.cwo .ln3 i::after{animation-delay:.4s}@keyframes cwd{0%,60%,100%{opacity:.25}30%{opacity:1}}
.cwo svg{overflow:visible}.cwo h2{font-size:27px;font-weight:500;letter-spacing:-.042em;line-height:1.12;text-wrap:balance}.cwo p{color:#A9AFBA;margin-top:10px;max-width:310px;text-wrap:pretty}
.cwm{display:flex;align-items:center;justify-content:center;width:100%;height:56px;margin-top:26px;border:0;border-radius:4px;background:#F0B48C;color:#1D130C;font:inherit;font-size:17px;font-weight:600;cursor:pointer;text-decoration:none;transition:background .25s}.cwb{border:0;background:none;color:#F1F1EF;font:inherit;padding:14px 10px 0;cursor:pointer;text-decoration:underline;text-underline-offset:4px;text-decoration-color:#6B7585}
.cwe{color:#F0B48C;padding:0 24px 14px;text-wrap:pretty}.cw :focus-visible{outline:2px solid #F0B48C;outline-offset:2px}.cwr.wc:focus-visible{outline-color:#fff}
@media (hover:hover){.cwx:hover{background:rgba(255,255,255,.08);color:#fff}.cwr:not(.wc):hover{padding-left:8px}.cwm:hover,.cwr.wc:hover{background:#FFD9BC}}
@media (max-width:600px){.cw{margin:auto 0 0;width:100vw;max-height:min(86dvh,780px);border-radius:4px 4px 0 0;animation-name:cwu}@keyframes cwu{from{transform:translateY(100%)}}.cwh{padding:22px 10px 16px 20px}.cwl{padding-inline:20px}.cwe{padding-inline:20px}}
@media (prefers-reduced-motion:reduce){.cw,.cw::backdrop,.cwo .ln3 i *{animation:none}}
`;
/** Four signs in a row, for the button that opens the list. */
export const Logos = ({ size = 26 }) => <span aria-hidden="true" style={{ display: 'flex' }}>{['/a/w/metamask.svg', '/a/net-robinhood.svg', '/a/w/phantom.svg', '/a/w/walletconnect.svg'].map((s, i) => <img key={s} src={s} alt="" width={size} height={size} style={{ borderRadius: 4, marginLeft: i ? -6 : 0, boxShadow: '0 0 0 2px var(--rim,#12151B)' }} />)}</span>;

/**
 * The wallets someone can use, in a sheet over the page. `use` gets the wallet once it is connected and does the rest,
 * such as asking for the signature. Wallets in this browser come first, then WalletConnect, then the others.
 */
export function Connect({ open, close, use, lead, other, terms, text = 'Then you sign a short message. It costs nothing and moves no funds.', next = 'Sign in', evm }) {
  const box = useRef(null), deal = useRef(null), alive = useRef(false), [found, setFound] = useState([]), [uri, setUri] = useState(''), [phone, setPhone] = useState(false), [at, setAt] = useState({ on: 'list' }), [err, setErr] = useState('');
  useEffect(() => { setPhone(isPhone()); return watchWallets(setFound); }, []);
  const drop = () => { deal.current?.then((d) => d.stop(), () => {}); deal.current = null; setUri(''); };
  /** Connected. On a phone the app has to be opened once more, and browsers allow that only after a tap. */
  const got = (w) => { if (!alive.current) return; setFound((l) => [...l.filter((x) => !x.far), w]); box.current.open || box.current.showModal(); if (phone) setAt({ on: 'sign', w }); else run(w); };
  const wait = (d) => d.then((x) => x.done).then(got, (e) => { if (alive.current && deal.current === d) { deal.current = null; setUri(''); console.warn('Wallet', e?.message); } });
  useEffect(() => {
    alive.current = open;
    if (!open) { if (box.current.open) box.current.close(); return; }
    setAt({ on: 'list' }); setErr('');
    box.current.showModal();
    // The link into the app is made before it is needed, so that a tap can open the app at once.
    if (phone && REOWN) { const d = offer(); deal.current = d; d.then((x) => x.uri).then((u) => deal.current === d && setUri(u), () => {}); wait(d); }
    return drop;
  }, [open]); // eslint-disable-line
  const run = async (w) => {
    setErr(''); setAt({ on: 'busy', w });
    try { await use(w); if (alive.current) close(); } catch (e) { if (e.gone) setFound((l) => l.filter((x) => !x.far)); if (alive.current) { setErr(e.message); setAt(w.far && phone && !e.gone ? { on: 'sign', w } : { on: 'list' }); } }
  };
  const reown = () => {
    drop(); setErr(''); remember(null);
    const d = offer(true); deal.current = d; setAt({ on: 'load' });
    // Reown's own window lies below an open dialog, so ours steps aside for it.
    d.then((x) => x.uri).then(() => box.current?.close(), () => {});
    d.then((x) => x.done).then(got, (e) => { if (!alive.current) return; deal.current = null; box.current.open || box.current.showModal(); setAt({ on: 'list' }); if (!/reset|reject|closed/i.test(e?.message ?? '')) setErr('WalletConnect did not answer. Try again, or use another wallet.'); });
  };
  const shut = () => close(), list = found.filter((w) => !evm || w.kind === 'eth'), more = open ? otherWallets(list, uri, phone).filter((a) => !evm || a.how !== 'web') : [], w = at.w ?? at.app, link = at.on === 'busy' && phone ? appLink() : '';
  return <dialog ref={box} className="cw" aria-label="Connect a wallet" onCancel={(e) => { e.preventDefault(); shut(); }} onClick={(e) => e.target === box.current && shut()}><style dangerouslySetInnerHTML={{ __html: CSS }} />
    {at.on === 'list' ? <><div className="cwh"><div><h2>Connect a wallet</h2><p>{lead && lead + ' '}{text}</p></div><button className="cwx" aria-label="Close" onClick={shut}><Ic d={P.x} size={22} /></button></div>
      {err && <p className="cwe" role="alert">{err}</p>}
      <div className="cwl">
        {list.length > 0 && <><h3 style={{ paddingTop: 4 }}>Ready to use</h3><div>{list.map((x) => <button key={x.key} className="cwr on" onClick={() => run(x)}><img src={x.icon} alt="" /><b>{x.name}</b><em>{x.far ? next : 'Found'}</em></button>)}</div></>}
        {REOWN && <div style={{ paddingTop: list.length ? 22 : 4 }}><button className="cwr wc" onClick={reown}><img src="/a/w/walletconnect.svg" alt="" /><span><b>WalletConnect</b><small>{phone ? 'Any other wallet on this phone' : 'Scan a code with your phone'}</small></span><em><Ic d="M9 5.500l6.500 6.500L9 18.500" size={20} /></em></button></div>}
        {terms && <details className="cwn"><summary>I have no wallet yet</summary><p>A wallet is an app that signs you in here, in place of a password. <a href="https://phantom.com/download" target="_blank" rel="noopener noreferrer">Phantom</a> and <a href="https://www.coinbase.com/wallet/downloads" target="_blank" rel="noopener noreferrer">Coinbase Wallet</a> are free and take about a minute. You need no money in it to sign in. Come back here when you have it.</p></details>}
        {more.length > 0 && <><h3>{phone ? 'Open an app' : list.length ? 'Other wallets' : 'Get a wallet'}</h3><div>{more.map((a) => <a key={a.id} className="cwr" href={a.link} {...(a.how === 'Install' && { target: '_blank', rel: 'noopener noreferrer' })} onClick={() => { if (a.how === 'wc') { remember(a); setAt({ on: 'open', app: a }); } }}><img src={a.icon} alt="" /><b>{a.name}</b><em>{a.how === 'Install' ? 'Install' : 'Open'}<Ic d="M8 16.500L16.500 8M9 7.500h8V15.500" size={17} /></em></a>)}</div></>}
        {!list.length && !more.length && !REOWN && <p style={{ paddingBottom: 8 }}>There is no wallet in this browser. Open Worvane in the browser of your wallet app, or send the amount by hand.</p>}
        {terms && <p style={{ color: '#A9AFBA', fontSize: 15, paddingTop: 18 }}>By connecting you accept the <Link href="/terms" style={{ color: '#F1F1EF' }}>Terms</Link> and <Link href="/privacy" style={{ color: '#F1F1EF' }}>Privacy policy</Link>.</p>}
        {other && <Link className="cwb" href="/sign-in" style={{ display: 'inline-block', padding: '18px 0 4px' }}>Use email or Google instead</Link>}
      </div></>
      : <><div className="cwh" style={{ paddingBottom: 0 }}><span /><button className="cwx" aria-label="Close" onClick={shut}><Ic d={P.x} size={22} /></button></div><div className="cwo" aria-live="polite">
        <div className="ln3"><span><Mark size={38} turn={at.on !== 'sign'} /></span><i><b /></i><img src={w?.icon ?? '/a/w/walletconnect.svg'} alt="" /></div>
        {at.on === 'load' && <h2>Opening WalletConnect</h2>}
        {at.on === 'open' && <><h2>Say yes in {w.name}</h2><p>Approve the connection there, then come back to this page.</p><a className="cwm" href={w.link}>Open {w.name}</a><button className="cwb" onClick={() => setAt({ on: 'list' })}>Use another wallet</button></>}
        {at.on === 'sign' && <><h2>{w.name} is connected</h2><p>{text.replace(/^Then you sign/, 'One step left: sign')}</p>{err && <p role="alert" style={{ color: '#F0B48C' }}>{err}</p>}<button className="cwm" onClick={() => run(w)}>{next}</button><button className="cwb" onClick={() => { setErr(''); setAt({ on: 'list' }); }}>Use another wallet</button></>}
        {at.on === 'busy' && <><h2>Check {w.name}</h2><p>{w.far && phone ? 'Say yes to the request there, then come back to this page.' : 'A request is waiting in your wallet.'}</p>{w.far && phone && link && <a className="cwm" href={link}>Open {w.name}</a>}{w.far && <button className="cwb" onClick={() => run(w)}>Nothing there? Ask again</button>}<button className="cwb" onClick={() => setAt({ on: 'list' })}>Use another wallet</button></>}
      </div></>}
  </dialog>;
}
