'use client';
import { useState } from 'react';
import { Own } from './Demo';
import { Ranges } from './Shows';
import { Accordion, End, MORE, Page, Screen } from './Site';

const FACTS = [['A new computer for each task', 'It starts empty, runs one task, and is thrown away. Nothing from someone else’s work is on it, and nothing of yours stays.'], ['No keys on it', 'Your sign-ins to connected apps are stored encrypted and never leave our server. The worker’s computer does not see them.'], ['Files stay offline', 'Sheets and documents are opened on a second computer that has no internet at all.'], ['Pages cannot give orders', 'A worker that can see your files or apps only opens addresses that you, a search or a page it read gave it. A hidden line on a page cannot send your data anywhere.'], ['Nothing goes out without you', 'Before a worker sends, adds or changes something in your apps, you see the exact words and decide.'], ['You can delete it all', 'Pictures of its screen are kept for 30 days. Tasks, files and your account go when you delete them.']];
export function How({ signedIn, free }) {
  const [more, setMore] = useState(0);
  const [yes, setYes] = useState('');
  return <Page signedIn={signedIn} at="/how-it-works">
    <section className="w" style={{ padding: 'clamp(64px,8vw,130px) 24px 0' }}><h1 style={{ fontSize: 'clamp(50px,8.4vw,132px)' }}>You ask. It works. You check.</h1></section>
    <section className="w sth"><div><h2>You see the price first</h2><p className="tt">Write what you need, the way you would tell a colleague. The price stands next to the button before anything starts. It covers the AI and the computer.</p></div>
      <div style={{ background: 'var(--pan)', borderRadius: 16, padding: '24px 26px 18px' }}><p style={{ minHeight: 96 }}>What does it cost to move a two-bedroom apartment from Austin to Denver in March?</p><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, borderTop: '1px solid var(--ln)', paddingTop: 16 }}><span className="mu" style={{ fontSize: 16 }}>$0.08, computer and AI included</span><span className="pl" style={{ height: 44, fontSize: 16, padding: '0 20px' }}>Start task</span></div></div></section>
    <section className="w" style={{ paddingTop: 'clamp(110px,12vw,180px)' }}><h2 className="big">Watch every step,<br />or take the mouse</h2><p className="mu" style={{ textAlign: 'center', maxWidth: 560, margin: '22px auto 54px' }}>You see the worker’s screen live. Step in for a sign-in or a choice, then hand it back.</p><Screen /></section>
    <section className="w sth"><div className="apv" style={{ order: 2 }}><b style={{ fontWeight: 520, fontSize: 21, letterSpacing: '-.012em' }}>{yes === 'y' ? 'Sent' : yes === 'n' ? 'Not sent' : 'Invite Dana for Friday at noon?'}</b><dl><dt>Title</dt><dd>The contract</dd><dt>When</dt><dd>Friday, 12:00 to 13:00</dd></dl><div style={{ display: 'flex', gap: 9 }}>{yes ? <button className="pl o" style={{ height: 46 }} onClick={() => setYes('')}>Undo</button> : <><button className="pl" style={{ height: 46 }} onClick={() => setYes('y')}>Approve</button><button className="pl o" style={{ height: 46 }} onClick={() => setYes('n')}>Reject</button></>}</div></div>
      <div><h2>It asks before it sends</h2><p className="tt">It may read on its own. Sending, adding and changing are up to you: here, in Telegram or in Discord.</p></div></section>
    <section className="w sth" style={{ paddingBottom: 'clamp(110px,12vw,180px)' }}><div><h2>It tells you what it does not know</h2><p className="tt">An answer comes with its sources and with the gaps. If a worker cannot finish, the price goes back to your balance by itself.</p></div>
      <div className="day" style={{ borderRadius: 16, padding: 'clamp(22px,2.6vw,34px)' }}><Ranges /><p className="mu" style={{ marginTop: 20, fontSize: 16 }}>“The sources disagree widely, so get written quotes. Two pages turned me away.”</p></div></section>
    <div className="day" style={{ paddingTop: 1 }}>
      <section className="w" style={{ paddingTop: 'clamp(90px,10vw,150px)' }}><h2 className="big" style={{ textAlign: 'left', marginBottom: 'clamp(36px,4vw,60px)' }}>Where the work happens</h2>{FACTS.map(([a, b]) => <div className="fc" key={a}><b>{a}</b><span className="mu">{b}</span></div>)}</section>
      <section className="w sec spl"><div className="tall" aria-hidden="true"><Own key={more} at={more} /></div><div><h2 className="sm" style={{ maxWidth: 380 }}>Room for longer work, <span className="mu">and for your own tools.</span></h2><Accordion items={MORE} at={more} set={setMore} /></div></section>
      <End signedIn={signedIn} free={free}>Try it on<br />something small</End></div>
  </Page>;
}
