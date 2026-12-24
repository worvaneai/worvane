'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Seal } from '../shared/Seal';
import { Post } from '../shared/Post';
import { List } from './Launch';
import { End, Page, useStart } from './Site';

const many = (n) => Number(n).toLocaleString('en-US');
const uses = (u) => (u.includes('web') && u.includes('files') ? 'Web and files' : u.includes('web') ? 'The web' : u.includes('files') ? 'Your files' : 'Words only');
const CSS = `
.mdh{padding:clamp(76px,8.6vw,136px) 32px clamp(42px,5vw,76px);display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:24px 48px;align-items:end}.mdh>div{display:grid;gap:24px;justify-items:start}
.mdl a{display:grid;grid-template-columns:clamp(56px,7vw,104px) minmax(0,1fr) auto;gap:clamp(18px,3vw,44px);align-items:center;padding:clamp(22px,2.6vw,38px) 32px;border-top:1px solid var(--ln);transition:background .2s}.mdl a:first-child{border-top:0}@media (hover:hover){.mdl a:hover{background:rgba(255,255,255,.045)}}.mdl svg{width:100%;height:auto}.fr .mdl h2{font-size:clamp(25px,2.8vw,44px);overflow-wrap:anywhere}.mdl p{color:var(--mu);margin-top:9px;max-width:640px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.mdl .n9{text-align:right;color:var(--mu);white-space:nowrap}.mdl .n9 b{display:block;color:var(--tx);font-weight:500;font-size:clamp(21px,2vw,30px);letter-spacing:-.04em}
.mdn{padding:clamp(40px,5vw,76px) 32px}.fr .mdn h2{font-size:clamp(28px,3vw,46px)}.mdn p{color:var(--mu);margin-top:16px;max-width:560px}
.mo1{display:grid;grid-template-columns:minmax(0,1.24fr) minmax(0,1fr)}.mo1>div{padding:clamp(48px,6vw,100px) 32px clamp(34px,4vw,60px);min-width:0}.mo1>div+div{border-left:1px solid var(--ln);display:flex;flex-direction:column;justify-content:flex-end}.fr .mo1 h1{font-size:clamp(42px,5.4vw,86px);overflow-wrap:anywhere;margin-top:34px}.mo1 .sg9{width:clamp(84px,9vw,132px)}.mo1 .sg9 svg{width:100%;height:auto}.mo1 form{display:grid;gap:12px;margin-top:26px}.mo1 textarea{width:100%;min-height:112px;border:0;border-radius:4px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2);color:var(--tx);font:inherit;font-size:18px;line-height:1.45;padding:15px 17px;resize:vertical}.mo1 textarea:focus{outline:none;box-shadow:inset 0 0 0 2px #F0B48C}.mo1 textarea::placeholder{color:var(--mu);opacity:1}
.tol{display:grid;grid-template-columns:minmax(0,.7fr) minmax(0,1.3fr)}.tol>*{padding:clamp(36px,4.4vw,68px) 32px}.tol>blockquote{margin:0;border-left:1px solid var(--ln);font-size:clamp(20px,1.7vw,26px);line-height:1.46;letter-spacing:-.014em;white-space:pre-wrap;overflow-wrap:anywhere}.tol .mu{margin-top:14px;max-width:340px}
.mdf{display:flex;flex-wrap:wrap;gap:12px 28px;align-items:center;padding:26px 32px}
@media (max-width:900px){.mdh{grid-template-columns:minmax(0,1fr);padding:72px 20px 36px}.mdl a{grid-template-columns:52px minmax(0,1fr);padding:22px 20px;align-items:start}.mdl .n9{grid-column:2;text-align:left;display:flex;gap:10px;align-items:baseline}.mdn{padding:36px 20px}.mo1{grid-template-columns:minmax(0,1fr)}.mo1>div{padding:44px 20px 24px}.mo1>div+div{border-left:0;padding:0 20px 40px}.tol{grid-template-columns:minmax(0,1fr)}.tol>*{padding:34px 20px 0}.tol>blockquote{border-left:0;padding:18px 20px 38px}.mdf{padding:22px 20px}}`;

/** All workers that somebody put up. */
export const MadeList = ({ signedIn, free, list, sum, cost, open }) => <Page signedIn={signedIn} free={free} at="/workers" css={CSS}>
  <section className="rl1 mdh"><h1>A worker<br /><span className="it">for everybody</span></h1><div><p className="lead">People made these for a job of their own, and put them up for you. Each costs $0.08 a task, and you can read every word it is told.</p><Link className="pl" href="/app/workers">Make one yourself</Link></div></section>
  <div className="bt">{list.length ? <div className="rl1 mdl">{list.map((o) => <Link key={o.slug} href={'/workers/made/' + o.slug}><Seal id={'pub:' + o.slug} size="100%" /><div style={{ minWidth: 0 }}><h2>{o.name}</h2><p>{o.about}</p></div><span className="n9"><b>{o.hired ? many(o.hired) : 'New'}</b>{o.hired ? (o.hired === 1 ? 'time hired' : 'times hired') : 'nobody hired it yet'}</span></Link>)}</div>
    : <div className="rl1 mdn"><h2>Nobody has put one up yet.<br /><span className="it">Be the first</span></h2><p>Describe a job in your own words, try the worker yourself, and put it up when it does what you want.</p></div>}</div>
  <div className="day"><section><div className="rl1 g2"><List t="How it goes up" x={['Make a worker in your dashboard, and try it on a task.', 'Press Put it up for everybody. We read its description first.', open ? `Burn ${many(cost)} WORVANE from your own wallet on Robinhood Chain. Nobody gets them, and a burn cannot be undone.` : 'Burn some WORVANE from your own wallet. This opens soon.', 'It opens within seconds, with a page and a link of its own.']} /><List t="What to know" x={['A worker of somebody else does not learn your name, your apps or what you told other workers.', 'It never asks for a password, a key or money. If one does, report it.', 'We check every description, and again after each report. A check can miss something, so read what it is told.', 'Whoever made it is not paid when you hire it.']} /></div></section>
    {sum.n > 0 && <p className="rl1 bt mdf">So far, {sum.n} {sum.n === 1 ? 'worker' : 'workers'} went up, and {many(sum.burned)} WORVANE were burned for {sum.n === 1 ? 'it' : 'them'}.</p>}
    <div className="bt"><End free={free} more="for the job" to="/app/workers" label="Make a worker">Describe one</End></div></div>
</Page>;

/** One of them: who it is, a task for it, and what it is told. */
export function MadeOne({ signedIn, free, o }) {
  const [text, setText] = useState(''), start = useStart(), id = 'pub:' + o.slug;
  return <Page signedIn={signedIn} free={free} at="/workers" css={CSS}>
    <section className="rl1 mo1"><div><div className="sg9"><Seal id={id} size="100%" /></div><h1>{o.name}</h1></div>
      <div><p className="lead">$0.08 a task. {uses(o.uses)}. {o.hired ? `Hired ${o.hired === 1 ? 'once' : many(o.hired) + ' times'} by others.` : 'New here.'}</p><form onSubmit={(e) => { e.preventDefault(); start(text, id); }}><textarea aria-label="Your task" placeholder={`What should ${o.name} do for you?`} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} /><button className="pl" type="submit">{free ? 'Try it free' : 'Give it the task'}</button></form></div></section>
    <div className="day"><section><div className="rl1 tol"><div><h2>What it<br /><span className="it">is told</span></h2><p className="mu">Word for word, by the person who made it. Our own rules stand above it.</p></div><blockquote>{o.about}</blockquote></div></section>
      <div className="rl1 bt mdf"><span>{many(o.burned)} WORVANE were burned to put it up on {new Date(o.since).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}.</span><a className="u1" href={o.scan} target="_blank" rel="noopener">See the burn</a></div>
      <div className="rl1 bt mdf"><Post text={`${o.name}, a worker anybody can hire on Worvane for $0.08 a task.`} path={'/workers/made/' + o.slug} /><Link className="u1" href="/workers/made">Others like it</Link><Link className="u1" href={'/report?worker=' + o.slug}>Report it</Link></div>
      <div className="bt"><End free={free} more="of your own" to="/app/workers" label="Make a worker">Describe one</End></div></div>
  </Page>;
}
