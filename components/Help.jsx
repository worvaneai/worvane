'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BIG_MICROS, WORKERS } from '@/lib/workers';
import { Ic, Mark, P, api } from './bits';

const CSS = `
.hp{max-width:1080px;margin:0 auto;padding:22px 24px 80px;box-sizing:border-box;font-size:17px;line-height:1.6}
.hp p{margin:0;text-wrap:pretty}.hp a{color:inherit;text-underline-offset:3px}
.hp h1,.hp h2{font-family:Newsreader,Georgia,serif;font-weight:400;letter-spacing:-.024em;margin:0;color:#fff;text-wrap:balance}
.hg{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:clamp(36px,6vw,84px);align-items:start;margin-top:52px}
.hf{position:sticky;top:24px;background:#12161D;border:1px solid #222833;border-radius:18px;padding:24px}
.hq{border-top:1px solid #222833}.hq:last-child{border-bottom:1px solid #222833}
.hq summary{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:17px 0;cursor:pointer;list-style:none;font-size:18px;font-weight:500;color:#fff}.hq summary::-webkit-details-marker{display:none}
.hq summary svg{color:#A2ABBA;transition:transform .2s}.hq[open] summary svg{transform:rotate(45deg)}
.hq>div{padding:0 40px 20px 0;color:#C3CAD5;display:grid;gap:10px}
.hi2{width:100%;box-sizing:border-box;border:1px solid #38414F;border-radius:12px;background:#11151C;color:#fff;font:inherit;font-size:16px;padding:12px 15px}.hi2::placeholder{color:#97A1B0;opacity:1}
.hb{display:inline-flex;align-items:center;justify-content:center;height:46px;padding:0 20px;border:0;border-radius:11px;font:inherit;font-size:16px;font-weight:500;cursor:pointer;background:#F6F3F0;color:#11151C!important;text-decoration:none;transition:opacity .18s}.hb:hover{opacity:.86}.hb:disabled{background:#39424F;color:#C3CAD5!important;cursor:default;opacity:1}
.hp :focus-visible{outline:2px solid #F0B48C;outline-offset:3px;border-radius:4px}
@media (max-width:900px){.hg{grid-template-columns:minmax(0,1fr);margin-top:36px}.hf{position:static}.hp{padding:18px 20px 60px}}
`;
const usd = (m) => '$' + (m / 1e6).toFixed(2);
const Q = ({ q, children }) => <details className="hq"><summary>{q}<Ic d={P.plus} size={20} /></summary><div>{children}</div></details>;

export function Help({ signedIn, free, email, x }) {
  const [text, setText] = useState('');
  const [contact, setContact] = useState('');
  const [state, setState] = useState('');
  const [err, setErr] = useState('');
  const [mine, setMine] = useState([]);
  const load = useCallback(() => { if (signedIn) api('help').then((r) => setMine(r.letters), () => {}); }, [signedIn]);
  useEffect(load, [load]);
  const send = async (e) => {
    e.preventDefault();
    setErr(''); setState('sending');
    try { await api('help', 'POST', { text, contact }); setState('sent'); setText(''); load(); } catch (z) { setErr(z.message); setState(''); }
  };
  return <><style dangerouslySetInnerHTML={{ __html: CSS }} /><main className="hp">
    <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: 19, fontWeight: 600, color: '#FFFFFF', textDecoration: 'none' }}><Mark size={22} />Worvane</Link>
      <Link className="hb" href={signedIn ? '/app' : '/sign-in'} style={{ height: 42, borderRadius: 99 }}>{signedIn ? 'Dashboard' : 'Get started'}</Link>
    </header>
    <div className="hg">
      <div>
        <h1 style={{ fontSize: 'clamp(40px, 5.4vw, 62px)', lineHeight: 1.06 }}>Help</h1>
        <p style={{ color: '#A2ABBA', margin: '12px 0 34px', fontSize: 18 }}>The questions people ask first. Yours is not here? Write to us.</p>
        <Q q="What does a task cost?"><p>One price per task. It covers the AI and the computer, and you see it before you start.</p><div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '6px 20px', maxWidth: 330, color: '#ECEEF2' }}>{Object.values(WORKERS).map((w) => [<span key={w.name}>{w.name}</span>, <span key={w.name + 'p'} style={{ fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{usd(w.micros)}{w.name === 'Web Monitor' && ' a day'}</span>])}<span>Big task</span><span style={{ textAlign: 'right' }}>{usd(BIG_MICROS)}</span></div><p>There is no subscription, and your balance does not expire.</p></Q>
        {free && <Q q="Is the first task really free?"><p>Yes. A new account gets enough for one task by any worker. It is given once per person, and there is a limited number each day.</p><p>It does not cover a cloud computer of your own.</p></Q>}
        <Q q="What happens when a worker cannot finish?"><p>The price goes back to your balance by itself, and the task says what went wrong.</p></Q>
        <Q q="How do I add money?"><p>Open Balance, choose $5, $20 or $50, then a coin and a network. The page shows which ones are open. In some countries crypto cannot be used to pay, and there it is closed.</p><p>Send exactly the amount shown, on the network shown. Crypto payments cannot be reversed.</p></Q>
        <Q q="Can I get my money back?"><p>Yes. Money you added and did not use can be withdrawn at any time, from $5. Open Balance and choose Withdraw. We send USDC to your wallet on Base or Solana within 7 days, and pay the network fee.</p><p>Free credit cannot be withdrawn.</p></Q>
        <Q q="I paid, but my balance did not change"><p>Most payments show within a few minutes, once the network has confirmed them. The page finds them by the exact amount, so a different amount is not found by itself.</p><p>If it has been over 30 minutes, send us the transaction link from your wallet with the form on this page.</p></Q>
        <Q q="Can a worker send or buy something without me?"><p>No. Before it sends, adds or changes anything in your apps, it shows you the exact words and waits for your approval. It has no access to your wallet or your balance.</p></Q>
        <Q q="How big can a task be?"><p>A normal task takes up to about four minutes, which is enough for a comparison, a chart or a page of text.</p><p>For more, switch on Big task before you start. Researcher, Data Analyst, Writer or a worker of your own then splits the job into up to six parts and works through them, up to about half an hour, and writes one answer at the end. You can close the page meanwhile, or press Finish now to get what is there.</p></Q>
        <Q q="What can Web Monitor watch?"><p>A public web page, checked every two hours. A coin such as BTC, ETH or SOL, checked every five minutes: say a price to cross, or how many percent it should move. A wallet address, checked every ten minutes: you hear when it sends something, or when its ETH, USDC or USDT change on Base, Ethereum or Arbitrum. For a Solana wallet it is SOL and new transactions.</p><p>Prices come from Coinbase and Kraken. An alert can be late, so do not trade on it alone.</p></Q>
        <Q q="Can I trust the answers?"><p>Workers read real pages and link to them, but they can be wrong or out of date. Check prices, dates and rules at the source before you act on them.</p></Q>
        <Q q="Who can see my tasks and files?"><p>They are tied to your account. Task text goes to an AI model so it can do the work. The <Link href="/privacy">privacy policy</Link> says what is kept, where, and for how long.</p></Q>
        <Q q="How do I use Claude Code or Codex here?"><p>Make a computer on the Computer page and open either one there. You sign in with your own account, so what it uses is billed by its maker. The computer is billed by the hour while it is on.</p></Q>
        <Q q="How do I delete everything?"><p>Open Account and choose Delete my account. Withdraw your money first: your tasks, files, memory, connected apps and whatever is left on your balance are removed at once.</p></Q>
      </div>
      <div className="hf" id="write">
        <h2 style={{ fontSize: 30, lineHeight: 1.12 }}>Write to us</h2>
        {state === 'sent' ? <div role="status" style={{ marginTop: 14, color: '#C3CAD5', display: 'grid', gap: 16, justifyItems: 'start' }}><p>Thank you, we have your message. {signedIn ? 'The answer will show here, and in Telegram or Discord if you connected one.' : 'We answer by email.'}</p><button className="hb" type="button" onClick={() => setState('')} style={{ background: 'transparent', color: '#FFFFFF', border: '1px solid #38414F', boxSizing: 'border-box' }}><span style={{ color: '#FFFFFF' }}>Write another</span></button></div>
          : <form onSubmit={send} style={{ display: 'grid', gap: 14, marginTop: 16 }}>
            {!signedIn && <div><label htmlFor="hc" style={{ display: 'block', marginBottom: 6, fontSize: 16 }}>Your email</label><input id="hc" className="hi2" type="email" autoComplete="email" maxLength={120} required value={contact} onChange={(e) => setContact(e.target.value)} /></div>}
            <div><label htmlFor="ht" style={{ display: 'block', marginBottom: 6, fontSize: 16 }}>What happened?</label><textarea id="ht" className="hi2" rows={6} maxLength={3000} required value={text} onChange={(e) => setText(e.target.value)} placeholder="For a payment, add the transaction link." style={{ display: 'block', resize: 'vertical', lineHeight: 1.5 }} /></div>
            <p style={{ fontSize: 15, color: '#A2ABBA' }}>Never send a recovery phrase, private key or password. We do not ask for them.</p>
            {err && <p role="alert" style={{ color: '#F0B48C', fontSize: 15 }}>{err}</p>}
            <button className="hb" type="submit" disabled={state === 'sending' || text.trim().length < 5}>{state === 'sending' ? 'Sending' : 'Send'}</button></form>}
        {(email || x) && <p style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #222833', fontSize: 16, color: '#C3CAD5' }}>{email && <a href={'mailto:' + email}>{email}</a>}{email && x && <br />}{x && <a href={'https://x.com/' + x} target="_blank" rel="noopener noreferrer">@{x} on X</a>}</p>}
        {mine.length > 0 && <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #222833', display: 'grid', gap: 18 }}>{mine.map((l) => <div key={l.id} style={{ fontSize: 16, overflowWrap: 'anywhere' }}><p style={{ color: '#A2ABBA', whiteSpace: 'pre-wrap' }}>{l.text}</p><p style={{ marginTop: 6, whiteSpace: 'pre-wrap', color: l.answer ? '#ECEEF2' : '#97A1B0' }}>{l.answer ?? 'Not answered yet.'}</p></div>)}</div>}
      </div>
    </div>
  </main></>;
}
