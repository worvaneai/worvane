'use client';
import Link from 'next/link';
import { BIG_MICROS, CHANGE_MICROS, OWN_MICROS, WORKERS } from '@/lib/workers';
import { Ic, P } from './bits';
import { Seal } from './Seal';
import { Bill, SHOWS_CSS } from './Shows';
import { End, Page } from './Site';
import { ORDER, PATH, PRICE } from './Worker';

const usd = (m) => '$' + (m / 1e6).toFixed(2);
const MONEY = [['Start with $5', 'Pay in ETH, SOL, USDC or USDT. There is no card and no plan to cancel.'], ['It does not expire', 'What you do not use this month is there next year.'], ['Failed means free', 'If a worker cannot finish, the price is back on your balance at once.'], ['Take it out again', 'Money you added and did not use can be withdrawn at any time, from $5. We pay the network fee.']];
export function Pricing({ signedIn, free }) {
  const more = [['A change to a site', usd(CHANGE_MICROS), 'a change', 'Builder keeps every earlier version'], ['A big task', usd(BIG_MICROS), 'a task', 'Split into parts, up to half an hour of work'], ['A worker of your own', usd(OWN_MICROS), 'a task', 'You describe the job in plain words'], ['A computer of your own', '$0.12', 'an hour', 'While it is on, plus $0.17 for each hour a processor works']];
  return <Page day signedIn={signedIn} at="/pricing" css={SHOWS_CSS}>
    <section className="w" style={{ padding: 'clamp(64px,8vw,130px) 24px 0' }}><h1 style={{ fontSize: 'clamp(50px,8.4vw,132px)' }}>Pay for the work, not for the month</h1><p className="mu" style={{ marginTop: 26, maxWidth: 520, fontSize: 'clamp(18px,1.6vw,23px)', lineHeight: 1.35 }}>One price per task. It covers the AI and the computer, and you see it before you start.</p>
      <div className="ptt" style={{ marginTop: 'clamp(48px,6vw,90px)' }}>{ORDER.map((id) => <Link key={id} href={'/workers/' + PATH[id]}><Seal id={id} size="100%" color="#1A1F28" /><b>{WORKERS[id].name}{id === 'studio' && <small>and $0.10 a second for film, with sound</small>}</b><span className="p">{usd(WORKERS[id].micros)}<small>{id === 'studio' ? 'a picture' : PRICE[id]}</small></span></Link>)}
        {more.map(([a, b, c, d]) => <div key={a}><span style={{ display: 'grid', placeItems: 'center', color: 'var(--mu)' }}><Ic d={a.includes('computer') ? P.pc : P.plus} size={24} /></span><b style={{ fontSize: 'clamp(20px,1.9vw,28px)' }}>{a}<small>{d}</small></b><span className="p" style={{ fontSize: 'clamp(20px,1.9vw,28px)' }}>{b}<small>{c}</small></span></div>)}</div></section>
    <div style={{ height: 'clamp(100px,12vw,180px)' }} /><Bill />
    <section className="w" style={{ paddingTop: 'clamp(110px,12vw,180px)' }}><h2 className="big" style={{ textAlign: 'left', marginBottom: 'clamp(36px,4vw,60px)' }}>Your money stays yours</h2>{MONEY.map(([a, b]) => <div className="fc" key={a}><b>{a}</b><span className="mu">{b}</span></div>)}
      <div style={{ display: 'flex', gap: 12, marginTop: 34 }}>{['eth', 'sol', 'usdc', 'usdt'].map((c) => <img key={c} src={`/a/${c}.svg`} alt={c.toUpperCase()} width="34" height="34" />)}</div></section>
    <End signedIn={signedIn} free={free}>Five dollars<br />go a long way</End></Page>;
}
