'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { WORKERS } from '@/lib/workers';
import { Seal, TINT } from './Seal';
import { Blades } from './Scene';
import { DEMO_CSS, Demo } from './Demo';
import { Grow, SHOWS_CSS } from './Shows';
import { End, Foot, SITE_CSS, Top, useStart } from './Site';
import { ORDER, PATH, PRICE } from './Worker';

/* The page is one night: it starts before dawn and ends in the morning, while the work gets done. */
const usd = (m) => '$' + (m / 1e6).toFixed(2);
const NIGHT = [['23:41', 'You ask for a venue, then close the laptop.'], ['23:52', 'Researcher has read the pages and has three that fit.'], ['02:10', 'Web Monitor sees the fare you wait for, and writes to you.'], ['05:30', 'Assistant finds an hour with Dana. It waits for your yes.'], ['07:00', 'You wake up. Everything is there.']];

export function Front({ signedIn, free }) {
  const [text, setText] = useState('');
  const [day, setDay] = useState(false);
  const [up, setUp] = useState(true);
  const [hid, setHid] = useState(false);
  const turn = useRef(null), start = useStart(signedIn);
  useEffect(() => {
    const f = () => { const { top, bottom, height } = turn.current.getBoundingClientRect(); setUp(scrollY < 40); const over = [...document.querySelectorAll('.grw,.wx')].some((e) => { const r = e.getBoundingClientRect(); return r.top < 60 && r.bottom > 160; }); setHid(over || (top < 60 && bottom > 160)); setDay(bottom < height * 0.42); };
    f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f);
    return () => { removeEventListener('scroll', f); removeEventListener('resize', f); };
  }, []);
  return <div className="fr"><style dangerouslySetInnerHTML={{ __html: SITE_CSS + DEMO_CSS + SHOWS_CSS }} />
    <Top signedIn={signedIn} cls={(up ? ' up' : '') + (hid ? ' hid' : '') + (day ? ' day' : '')} />
    <main>
      <section className="hero"><div className="im" aria-hidden="true"><div><Blades at={[0, 0, 2880, 1760]} on="rl" /><Blades at={[1180, 120, 1460, 1640]} on="rp" /></div></div>
        <div className="tx"><h1>Hire AI workers<br />by the task</h1><p className="sb">You see the price before anything starts.<br /> They work on their own computers, day and night.</p>
          <form className="go" onSubmit={(e) => { e.preventDefault(); start(text); }}><div className="in"><input aria-label="Your task" placeholder="Describe a task" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} /><button className="pl" type="submit">{free ? 'Try one free' : 'Get started'}</button></div><a className="pl o" href="#app">See it work</a></form></div></section>

      <Demo />
      <p className="mu" style={{ textAlign: 'center', marginTop: 22, padding: '0 24px', fontSize: 16 }}>The first two are real tasks from December 23, 2026. The third shows how it asks you first.</p>
      <div className="lgs">{[['googlecalendar', 'Calendar'], ['googlesheets', 'Sheets'], ['notion', 'Notion'], ['github', 'GitHub'], ['telegram', 'Telegram'], ['discord', 'Discord']].map(([i, n]) => <span key={n}><i><img src={`/a/${i}.svg`} alt="" width="23" height="23" /></i>{n}</span>)}</div>

      <section style={{ paddingTop: 'clamp(120px,14vw,210px)' }}><div className="w"><h2 className="big">Seven workers.<br />Each has a price, not a plan.</h2></div>
        <div className="wx">{ORDER.map((id) => <Link key={id} href={'/workers/' + PATH[id]} style={{ '--wc': TINT[id], color: '#14171D' }}><Seal id={id} size="100%" color="#14171D" /><span><b>{WORKERS[id].name}</b><span>{usd(WORKERS[id].micros)} {PRICE[id]}</span></span></Link>)}</div></section>

      <Grow />

      <section className="dawn" ref={turn} aria-label="One night"><ol>{NIGHT.map(([t, p]) => <li key={t}><time>{t}</time><p>{p}</p></li>)}</ol></section>
      <div className="day">
      <section className="w" style={{ paddingTop: 'clamp(40px,6vw,90px)' }}><h2 className="big">No subscription.<br />Your balance does not expire.</h2>
        <div className="nm">{[['$5', 'is enough to start, in ETH, SOL, USDC or USDT'], [usd(WORKERS.researcher.micros), 'for a research task, computer and AI included'], ['$0.02', 'a day to watch a page, a coin or a wallet'], ['$0', 'in a month you do not use it']].map(([a, b]) => <div key={b}><b>{a}</b><p>{b}</p></div>)}</div>
        <p style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 'clamp(44px,5vw,72px)' }}><Link className="pl gy" href="/pricing" style={{ color: '#1A1F28' }}><span style={{ color: '#1A1F28' }}>All prices</span></Link><Link className="pl gy" href="/how-it-works"><span style={{ color: '#1A1F28' }}>How it works</span></Link></p></section>

      <End signedIn={signedIn} free={free}>Good morning.<br />It’s done.</End></div>
    </main><Foot /></div>;
}
