'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { isLater } from '@/lib/agents/workers';
import { Own } from './Demo';
import { Fit, PAGE } from '../shared/House';
import { Accordion, End, MORE, Page, Screen, useNarrow } from './Site';

const FACTS = [['A new computer for each task', 'It starts empty, runs one task, and is thrown away. Nothing from someone else’s work is on it, and nothing of yours stays.'], ['No keys on it', 'Your sign-ins to connected apps are stored encrypted and never leave our server. The worker’s computer does not see them.'], ['Files stay offline', 'Sheets and documents are opened on a second computer that has no internet at all.'], ['Pages cannot give orders', 'A worker that can see your files or apps only opens addresses that you, a search or a page it read gave it. A hidden line on a page cannot send your data anywhere.'], ['Nothing goes out without you', 'Before a worker sends, adds or changes something in your apps, you see the exact words and decide.'], ['You can delete it all', 'Pictures of its screen are kept for 30 days. Tasks, files and your account go when you delete them.']];
const Write = () => <svg {...PAGE}><path fill="#1B1F27" d="M0-20h320v220H0z" /><text x="20" y="40" fontSize="15.500" fill="#F1F1EF">What does it cost to move a two-bedroom</text><text x="20" y="61" fontSize="15.500" fill="#F1F1EF">apartment from Austin to Denver?</text><path d="M20 106h280" stroke="#4A5361" /><text x="20" y="142" fontSize="19" fontWeight="600" fill="#F0B48C">$0.08</text><rect x="200" y="119" width="100" height="36" rx="2" fill="#F0B48C" /><text x="250" y="142" fontSize="14" fontWeight="600" textAnchor="middle" fill="#1D130C">Start task</text></svg>;
const STEPS = ['Searching for moving costs', 'Reading a guide to truck rental', 'Two pages turned it away', 'Comparing 14 sources'];
const Work = () => <svg {...PAGE}><path fill="#0E1116" d="M0-20h320v220H0z" />{STEPS.map((t, i) => <g key={t} transform={`translate(20 ${40 + i * 33})`}><circle cx="6" cy="-5" r="5" fill={i === 3 ? '#F0B48C' : '#5B6675'} /><text x="24" fontSize="15.500" fill={i === 3 ? '#F1F1EF' : '#A9AFBA'}>{t}</text></g>)}</svg>;
const WALK = [
  { id: 'writer', on: <Write />, a: 'You ask,', b: 'and see the price', p: 'Write what you need, the way you would tell a colleague. The price stands next to the button before anything starts. It covers the AI and the computer.' },
  { id: 'monitor', on: <Work />, a: 'It works,', b: 'and you can watch', p: 'A new computer switches on for this one task. You see each step and the worker’s own screen. You can also close the page and sleep.' },
  { id: 'assistant', a: 'It asks', b: 'before it sends', p: (isLater('assistant') ? 'Once you can connect your apps, which opens later: it' : 'It') + ' may read on its own. Sending, adding and changing are up to you: here, in Telegram or in Discord.' },
  { id: 'researcher', a: 'It hands over the work,', b: 'gaps included', p: 'An answer comes with its sources and with what could not be confirmed. If a worker cannot finish, the price goes back to your balance by itself.' },
];
const CSS = `.wlk{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);border-top:1px solid var(--ln)}.wlk .see{position:sticky;top:64px;height:calc(100svh - 64px);border-left:1px solid var(--ln);overflow:hidden}.wlk .see>div{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity .5s,visibility 0s .5s}.wlk .see>div[data-on=true]{opacity:1;visibility:visible;transition:opacity .5s}
.wlk li{min-height:calc(86svh - 64px);display:flex;flex-direction:column;justify-content:center;padding:48px 32px;color:var(--mu)}.wlk li h2,.wlk li .it{transition:color .5s}.wlk li[data-on=true] h2{color:var(--tx)}.wlk li[data-on=false] .it{color:inherit}.wlk li+li{border-top:1px solid var(--ln)}.fr .wlk h2{font-size:clamp(34px,4vw,62px)}
@media (max-width:900px){.wlk{grid-template-columns:minmax(0,1fr)}.wlk .see{order:-1;top:0;height:46svh;border-left:0;border-bottom:1px solid var(--ln);z-index:3;background:var(--bg)}.wlk li{min-height:46svh;padding:34px 20px}.fr .wlk h2{font-size:34px}}`;
/** One task from start to end. The drawing beside the text changes with the step that is read. */
function Walk() {
  const [at, setAt] = useState(0), list = useRef(null), m = useNarrow();
  useEffect(() => {
    const o = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setAt(+e.target.dataset.i)), { rootMargin: innerWidth <= 900 ? '-62% 0px -30%' : '-50% 0px -49%' });
    [...list.current.children].forEach((x) => o.observe(x));
    return () => { o.disconnect(); };
  }, [m]);
  return <section className="rl1 wlk"><ol ref={list}>{WALK.map((x, i) => <li key={x.id} data-i={i} data-on={i === at}><h2>{x.a}<br /><span className="it">{x.b}</span></h2><p className="lead" style={{ marginTop: 20, maxWidth: 440 }}>{x.p}</p></li>)}</ol>
    <div className="see" aria-hidden="true">{WALK.map((x, i) => <div key={x.id} data-on={i === at}><Fit id={x.id} bare eager fill={.52} up={.52}>{x.on}</Fit></div>)}</div></section>;
}
export function How({ signedIn, free }) {
  const [more, setMore] = useState(0);
  return <Page signedIn={signedIn} free={free} at="/how-it-works" css={CSS}>
    <section className="rl1"><div className="ttl"><h1>You ask. It works.<br /><span className="it">You check.</span></h1></div></section>
    <Walk />
    <section className="bt"><div className="rl1"><div className="ttl"><h2>Watch every step,<br /><span className="it">or take the mouse</span></h2><p className="lead" style={{ marginTop: 20 }}>You see the worker’s screen live. Step in for a sign-in or a choice, then hand it back. Try it here.</p></div></div><Screen /></section>
    <section className="bt"><div className="rl1 g2"><div><h2>And it leaves<br /><span className="it">a receipt</span></h2></div><div style={{ alignSelf: 'end' }}><p className="lead">Worker, price and time of every job are sealed on Robinhood Chain once an hour. Without your name, and without a word of your work. Your browser can check any of them.</p><Link className="pl o" href="/receipts" style={{ marginTop: 26 }}>Open the book</Link></div></div></section>
    <div className="day">
      <section className="bt"><div className="rl1"><div className="ttl"><h2>Where the work<br /><span className="it">happens</span></h2></div><div className="g3 bt">{FACTS.map(([a, b]) => <div key={a}><h3>{a}</h3><p>{b}</p></div>)}</div></div></section>
      <section className="bd1"><div className="rl1 g2"><div style={{ padding: 0 }}><div className="tall" style={{ height: '100%' }} aria-hidden="true"><Own key={more} at={more} /></div></div><div style={{ padding: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}><div className="pd" style={{ paddingBlock: 'clamp(32px,4vw,60px)' }}><h2>Room for<br /><span className="it">longer work</span></h2></div><Accordion items={MORE} at={more} set={setMore} /></div></div></section>
      <End free={free} more="something small">Try it on</End></div>
  </Page>;
}
