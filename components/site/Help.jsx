'use client';
import { OPEN } from '../shared/us';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BIG_MICROS, CHANGE_MICROS, WORKERS } from '@/lib/agents/workers';
import { Ic, P, api } from '../shared/bits';
import { Bar } from '../shared/Bar';
import { KeepLink, keepSent, sentHere } from './Reply';

const CSS = `
.hp{max-width:1120px;margin:0 auto;padding:clamp(48px,7vw,104px) 24px 110px;box-sizing:border-box;font-size:18px;line-height:1.5}
.hp p{margin:0;text-wrap:pretty}.hp a{color:inherit;text-underline-offset:3px}
.hp h1,.hp h2{font-weight:480;letter-spacing:-.036em;margin:0;color:var(--tx);text-wrap:balance}
.hg{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:clamp(36px,6vw,84px);align-items:start}
.hf{position:sticky;top:24px;background:var(--pan);border-radius:4px;padding:30px}
.hq{border-top:1px solid var(--ln)}.hq:last-child{border-bottom:1px solid var(--ln)}
.hq summary{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:17px 0;cursor:pointer;list-style:none;font-size:19px;font-weight:520;color:var(--tx)}.hq summary::-webkit-details-marker{display:none}
.hq summary svg{color:var(--mu);transition:transform .2s}.hq[open] summary svg{transform:rotate(45deg)}
.hq>div{padding:0 40px 20px 0;color:var(--sf);display:grid;gap:10px}
.hi2{width:100%;box-sizing:border-box;border:1px solid var(--bd);border-radius:4px;background:var(--pan);color:var(--tx);font:inherit;font-size:16px;padding:12px 15px}.hi2::placeholder{color:var(--mu);opacity:1}
.hp :focus-visible{outline:2px solid #B4622F;outline-offset:3px;border-radius:4px}
@media (max-width:900px){.hg{grid-template-columns:minmax(0,1fr)}.hf{position:static}.hp{padding:44px 20px 72px}}
`;
const usd = (m) => '$' + (m / 1e6).toFixed(2);
const Q = ({ q, children }) => <details className="hq"><summary>{q}<Ic d={P.plus} size={20} /></summary><div>{children}</div></details>;

export function Help({ signedIn, free, email, x }) {
  const [text, setText] = useState('');
  const [key, setKey] = useState(''), [here, setHere] = useState([]);
  const [state, setState] = useState('');
  const [err, setErr] = useState('');
  const [mine, setMine] = useState([]);
  const load = useCallback(() => { if (signedIn) api('help').then((r) => setMine(r.letters), () => {}); }, [signedIn]);
  useEffect(load, [load]);
  useEffect(() => { if (!signedIn) setHere(sentHere()); }, [signedIn, key]);
  const send = async (e) => {
    e.preventDefault();
    setErr(''); setState('sending');
    try { const a = await api('help', 'POST', { text }); if (a.key) { keepSent(a.key, text.trim()); setKey(a.key); } setState('sent'); setText(''); load(); } catch (z) { setErr(z.message); setState(''); }
  };
  return <div className="day"><style dangerouslySetInnerHTML={{ __html: CSS }} /><Bar to="/app" label="Dashboard" /><main className="hp">
    <div className="hg">
      <div>
        <h1 style={{ fontSize: 'clamp(50px, 7vw, 100px)', lineHeight: .98, letterSpacing: '-.042em' }}>Help</h1>
        <p style={{ color: 'var(--mu)', margin: '20px 0 52px', fontSize: 20 }}>The questions people ask first. Yours is not here? Write to us.</p>
        <Q q="What does a task cost?"><p>One price per task. It covers the AI and the computer, and you see it before you start.</p><div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '6px 20px', maxWidth: 330, color: 'var(--tx)' }}>{Object.values(WORKERS).map((w) => [<span key={w.name}>{w.name}</span>, <span key={w.name + 'p'} style={{ fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{w.name === 'Studio' && 'from '}{usd(w.micros)}{w.name === 'Web Monitor' && ' a day'}</span>])}<span>Big task</span><span style={{ textAlign: 'right' }}>{usd(BIG_MICROS)}</span></div><p>With Builder, each change to a finished site is {usd(CHANGE_MICROS)}. With Studio, a picture is $0.12, a video with sound $0.10 a second, and eight seconds in Full HD $1.90.</p><p>There is no subscription, and your balance does not expire.</p></Q>
        {free && <Q q="What do I get for free?"><p>A new account gets $1.50 for three tasks, by any worker. That is enough for most ready-made packages. Replies in a task do not count as a new one, and a task that fails does not count either. After the third, what is left goes away.</p><p>It is given once per person, for a limited number of people each day. It cannot be paid out, and does not cover a cloud computer of your own.</p></Q>}
        <Q q="What happens when a worker cannot finish?"><p>The price goes back to your balance by itself, and the task says what went wrong.</p></Q>
        <Q q="How do I add money?"><p>Open Balance, choose $5, $20 or $50, then a coin and a network: Robinhood Chain, Base, Arbitrum, Ethereum or Solana. In some countries crypto cannot be used to pay, and there it is closed.</p><p>Send exactly the amount shown, on the network shown. Crypto payments cannot be reversed.</p></Q>
        <Q q="Can I get my money back?"><p>Yes. Money you added and did not use can be withdrawn at any time, from $5. Within 14 days after you added money, you can also take out less, if it is all that is left. Open Balance and choose Withdraw. We send USDC to your wallet on Base or Solana within 7 days, and pay the network fee.</p><p>Free credit cannot be withdrawn.</p></Q>
        <Q q="I paid, but my balance did not change"><p>Most payments show within a few minutes, once the network has confirmed them. The page finds them by the exact amount, so a different amount is not found by itself.</p><p>If it has been over 30 minutes, send us the transaction link from your wallet with the form on this page.</p></Q>
        <Q q="Can a worker send or buy something without me?"><p>No. Before it sends, adds or changes anything in your apps, it shows you the exact words and waits for your approval. It has no access to your wallet or your balance.</p></Q>
        <Q q="How big can a task be?"><p>A normal task takes up to about four minutes, which is enough for a comparison, a chart or a page of text.</p><p>For more, switch on Big task before you start. Researcher, Data Analyst, Writer or a worker of your own then splits the job into up to six parts and works through them, up to about half an hour, and writes one answer at the end. You can close the page meanwhile, or press Finish now to get what is there.</p></Q>
        <Q q="Which AI model does the work?"><p>Text tasks use Claude Haiku 5.5, which is quick and keeps the price low. Builder uses Claude Sonnet 5.6.</p><p>For a hard question, switch on Best model before you start. Claude Opus 5.6 then does the same job for $0.50. It thinks better, but it can still be wrong, so check what matters.</p></Q>
        <Q q="Can several workers do one job together?"><p>Yes. Choose The team and describe the whole thing, such as a launch or an event. You get a plan first: who does what, and what each part costs. Take out what you do not need, then start.</p><p>Researcher, Writer, Studio and Builder work one after the other, and each gets what the others made. In a report on a token, Chain Analyst goes first. The price is the sum of their normal prices. If one part cannot be finished, you get the money for that part back.</p></Q>
        <Q q="Can I show a result to someone?"><p>Yes. Open a finished task and make a link. The page shows your request, the result and what each worker did. Your name, your account and the files you added are not on it. You can stop sharing at any time.</p></Q>
        <Q q="What can Builder make?"><p>Websites and small apps that run in the browser: a page for a shop or an event, a portfolio, a calculator, a quiz, a simple game. It tries the site on a computer and a phone before you get it.</p><p>It cannot make anything that needs a server of its own, such as logins, payments, a shared database or an app for an app store. A contact button opens an email.</p><p>You see a private preview first. You can put the site online with a link, take it offline again, go back to an older version, or download all files and use them anywhere.</p></Q>
        <Q q="Why was my site not put online?"><p>Every site is checked first. It is refused when it looks like it belongs to someone else, asks visitors for passwords, card numbers or wallet keys, or breaks our terms. The message says what the problem is, and you can ask Builder to change it. If we got it wrong, write to us.</p></Q>
        {OPEN && <Q q="What can I do with WORVANE?"><p>Pay for a task with it, pay for the request of somebody else at <Link href="/desk">the open desk</Link>, or put a worker you made up for everybody. Send some in from your wallet on the Balance page, and choose Pay with WORVANE when you start a task. A part of every payment is burned. You never need it: everything else is paid in dollars.</p><p>A token counts for its lowest price of the last hour. Work that repeats, such as a watch, is paid in dollars only. What you do not use goes back to your wallet whenever you like.</p></Q>}
        <Q q="How do I report a site made with Worvane?"><p>Press Report next to “Made with Worvane” on the site, or open the <Link href="/report">report page</Link>. The site is checked again at once, and a person looks at it. You get a link where our answer comes.</p></Q>
        <Q q="What can Studio make?"><p>Pictures, and videos of four, six or eight seconds with sound. Add a picture of your own to start from it. A video takes a few minutes, and you can close the page meanwhile.</p><p>It can also read a text aloud in one of five voices, for up to one or three minutes. Paste the words, or say what it should be about. It does not copy the voice of a real person, and it does not record messages made to deceive.</p><p>It does not picture real people, known characters or logos of others, sexual content, or fake documents. When it declines, you get your money back.</p><p>Each file carries a note that AI made it, which photo apps and platforms can read.</p></Q>
        <Q q="What is the free token check?"><p><Link href="/check">Paste an address</Link>, or a name, and you see within seconds what could cost you money: copies with the same name, traps and taxes in the contract, large holders and thin pools. It needs no wallet and no account.</p><p>It is worked out from public sources without an AI model. It is not advice, and a token without a warning can still lose all its value.</p><p>Every result has a card for your own site or README. It reads the token again by itself, shows warnings too, and does not mean that Worvane stands behind the token.</p></Q>
        <Q q="What are the ready-made packages?"><p><Link href="/start">Forms</Link> for things many people need: opening a business, applying for a job, inviting people, selling a house or a car, launching a project. Each has a plan and one price. You can leave parts out, and nothing starts before you press Start.</p></Q>
        <Q q="What can Chain Analyst look into?"><p>A token, a wallet or a transaction on Robinhood Chain, Base, Ethereum, Arbitrum, BNB Chain or Solana. Paste the address. With only a name it lists the tokens of that name, because anyone can copy one.</p><p>For a token it reads the price, the pools, who holds it, who made it and what its contract allows. The data comes from the networks themselves, DEX Screener and GoPlus.</p><p>It gives you facts and risks. It does not say what to buy, it cannot promise that a token is safe, and it never touches your wallet.</p></Q>
        <Q q="What can Web Monitor watch?"><p>A public web page, checked every two hours. A coin such as BTC, ETH or SOL, checked every five minutes: say a price to cross, or how many percent it should move. A wallet address, checked every ten minutes: you hear when it sends something, or when its ETH, USDC, USDT or USDG change on Base, Ethereum, Arbitrum or Robinhood Chain. For a Solana wallet it is SOL and new transactions.</p><p>A token, checked every five minutes: you hear when 30% of its liquidity is gone, when one of its largest wallets sells or moves a tenth of its tokens, when new ones are made, or when the contract gets new code or a new owner. <Link href="/tell-me-when">Fill in a sentence</Link> to start one.</p><p>Prices come from Coinbase and Kraken, and from DEX Screener for a token you name by its address. An alert can be late, so do not trade on it alone.</p></Q>
        <Q q="Can I trust the answers?"><p>Workers read real pages and link to them, but they can be wrong or out of date. Check prices, dates and rules at the source before you act on them.</p></Q>
        <Q q="Can my own agent hire a worker?"><p>Yes. A program can ask Researcher, Chain Analyst, Writer or Studio directly and pay with a signature in USDG on Robinhood Chain, without an account. It is charged only when the work is done. <Link href="/agents">How it works</Link></p></Q>
        <Q q="What are the receipts?"><p>Each task that costs something leaves one: the worker, the price, the time and a fingerprint of the work. Once an hour they are sealed on Robinhood Chain, so nobody can change them later. Your name and your words are not on them.</p><p>Open <Link href="/receipts">Receipts</Link> to look through them. Your browser can check each one against the network by itself.</p></Q>
        <Q q="Who can see my tasks and files?"><p>They are tied to your account. Task text goes to an AI model so it can do the work. The <Link href="/privacy">privacy policy</Link> says what is kept, where, and for how long.</p></Q>
        <Q q="How do I use Claude Code, Codex or OpenClaw here?"><p>Make a computer on the Computer page and open the agent there: Claude Code, Codex, OpenCode, OpenClaw, Hermes Agent or Gemini CLI. The last three are installed when you open them for the first time, which takes up to two minutes. You sign in with your own account, so what it uses is billed by its maker. The computer is billed by the hour while it is on.</p><p>An agent that should always answer, such as OpenClaw in a chat app, needs the computer to stay on. Switch on Keep it on in its settings.</p></Q>
        <Q q="Can I make my computer bigger or smaller?"><p>Yes. Switch it off, choose Small, Medium or Large, and switch it on again. Everything on it stays. The price for an hour changes with the size, and you see it before you start. <Link href="/computers">All sizes</Link></p></Q>
        <Q q="How do I delete everything?"><p>Open Account and choose Delete my account. Withdraw your money first: your tasks, files, memory, connected apps and whatever is left on your balance are removed at once.</p></Q>
      </div>
      <div className="hf" id="write">
        <h2 style={{ fontSize: 30, lineHeight: 1.12 }}>Write to us</h2>
        {state === 'sent' ? <div role="status" style={{ marginTop: 14, color: 'var(--sf)', display: 'grid', gap: 16, justifyItems: 'start' }}><p>Thank you, we have your message.{signedIn && ' The answer will show here, and in Telegram or Discord if you connected one.'}</p>{!signedIn && <KeepLink path={'/answer/' + key} />}<button className="pill q" type="button" onClick={() => setState('')}>Write another</button></div>
          : <form onSubmit={send} style={{ display: 'grid', gap: 14, marginTop: 16 }}>
            <div><label htmlFor="ht" style={{ display: 'block', marginBottom: 6, fontSize: 16 }}>What happened?</label><textarea id="ht" className="hi2" rows={6} maxLength={3000} required value={text} onChange={(e) => setText(e.target.value)} placeholder="For a payment, add the transaction link." style={{ display: 'block', resize: 'vertical', lineHeight: 1.5 }} /></div>
            <p style={{ fontSize: 15, color: 'var(--mu)' }}>Never send a recovery phrase, private key or password. We do not ask for them.</p>
            {err && <p role="alert" style={{ color: '#A3431B', fontSize: 16 }}>{err}</p>}
            <button className="pill" type="submit" disabled={state === 'sending' || text.trim().length < 5}>{state === 'sending' ? 'Sending' : 'Send'}</button></form>}
        {(email || x) && <p style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--ln)', fontSize: 16, color: 'var(--sf)' }}>{email && <a href={'mailto:' + email}>{email}</a>}{email && x && <br />}{x && <a href={'https://x.com/' + x} target="_blank" rel="noopener noreferrer">@{x} on X</a>}</p>}
        {here.length > 0 && state !== 'sent' && <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--ln)', display: 'grid', gap: 10, fontSize: 16 }}><p style={{ color: 'var(--mu)' }}>Sent from this browser</p>{here.map((m) => <Link key={m.key} href={'/answer/' + m.key} style={{ color: 'inherit', textUnderlineOffset: 3, overflowWrap: 'anywhere' }}>{m.text}</Link>)}</div>}
        {mine.length > 0 && <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--ln)', display: 'grid', gap: 18 }}>{mine.map((l) => <div key={l.id} style={{ fontSize: 16, overflowWrap: 'anywhere' }}><p style={{ color: 'var(--mu)', whiteSpace: 'pre-wrap' }}>{l.text}</p><p style={{ marginTop: 6, whiteSpace: 'pre-wrap', color: l.answer ? 'var(--tx)' : 'var(--mu)' }}>{l.answer ?? 'Not answered yet.'}</p></div>)}</div>}
      </div>
    </div>
  </main></div>;
}
