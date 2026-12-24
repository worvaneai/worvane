'use client';
import Link from 'next/link';
import { PAGE, Room } from '../shared/House';
import { OPEN, X } from '../shared/us';
import { List } from './Launch';
import { End, Page } from './Site';

const CSS = `
.rmh{padding:clamp(76px,8.6vw,136px) 32px clamp(42px,5vw,76px);display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:24px 48px;align-items:end}
.rmi{display:grid;grid-template-columns:minmax(0,1.24fr) minmax(0,1fr)}.rmi>div:last-child{border-left:1px solid var(--ln);padding:clamp(34px,4vw,64px) 32px;display:flex;flex-direction:column}.rmi:nth-child(even)>div:first-child{order:2;border-left:1px solid var(--ln)}.rmi:nth-child(even)>div:last-child{border-left:0}
.fr .rmi h2{font-size:clamp(30px,3.2vw,50px)}.rmi p{color:var(--mu);margin-top:18px;max-width:470px;text-wrap:pretty}.rmi p.st9{margin-top:auto;padding-top:34px;color:#F0B48C;display:flex;align-items:center;gap:11px}.st9 i{width:11px;height:11px;border-radius:50%;box-shadow:inset 0 0 0 1.500px #F0B48C}
.fr .wk9{padding:30px 32px}
@media (max-width:900px){.fr .wk9{padding:26px 20px}.rmh{grid-template-columns:minmax(0,1fr);padding:72px 20px 36px}.rmi{grid-template-columns:minmax(0,1fr)}.fr .rmi>div:first-child{order:0;border-left:0}.rmi>div:last-child{border-left:0;padding:28px 20px 44px}.rmi p.st9{padding-top:24px}}`;
const PLAN = [
  ['chain', 'Pay with $WORVANE', ['Pay for a task with the token. One part of it pays for the AI and the computer the worker needs, and another part is burned.', 'The receipt shows both: what was made, and what was burned for it. If the task fails, the tokens go back to you and nothing is burned.'], '/app/balance'],
  ['own', 'A worker for everybody', ['A worker you make works only for you. Burn some of the token, and anybody can hire it.', 'We read it before you burn anything. Its page shows every word it is told, and the burn that put it there.'], '/workers/made'],
  ['assistant', 'The open desk', ['Somebody who cannot pay writes down what they need. Anybody can pick a request and pay for it with the token.', 'The result is public if the person who asked agrees, so that others can use it too.'], '/desk']];

/** The uses of the token. Their lamps stay off until the token's address is known to this site, and then all rooms open. */
export const Roadmap = ({ signedIn, free, token }) => <Page signedIn={signedIn} free={free} at="/roadmap" css={CSS}>
  <section className="rl1 rmh"><h1>{OPEN ? 'Three rooms' : 'What comes'}<br /><span className="it">{OPEN ? 'are open' : 'next'}</span></h1><p className="lead">{OPEN ? 'What $WORVANE is for. The token is spent here, and a part of every use is burned.' : 'The lamps on this page are off, because nothing on it works yet. Each one goes on when its room opens.'}</p></section>
  <div className="bt"><div className="rl1">{PLAN.map(([id, name, text, to], i) => <article key={id} className={'rmi' + (i ? ' bt' : '')}><div><Room id={id} dark={!OPEN} ratio={1.32} fill={.46} up={.52} label={name}><svg {...PAGE}><path fill="#10141B" d="M0-20h320v220H0z" /><text x="160" y="95" fontSize="21" textAnchor="middle" fill={OPEN ? '#F0B48C' : '#A9AFBA'}>{OPEN ? 'Open' : 'Not open yet'}</text></svg></Room></div><div><h2>{name}</h2>{text.map((t) => <p key={t} className="p9">{t}</p>)}<p className="st9"><i style={OPEN ? { background: '#F0B48C' } : undefined} />{OPEN ? <Link className="u1" href={to}>{['Pay for a task', 'See the workers', 'Go to the desk'][i]}</Link> : 'Planned'}</p></div></article>)}</div></div>
  <div className="day"><section><div className="rl1 g2">{OPEN ? <List t="How it stays fair" x={['A token counts for its lowest price of the last hour, so nobody can push it up for a minute and pay with it.', 'Tokens you sent in and did not use go back to your wallet when you say so.', 'What is burned is gone for good. Each burn is on Robinhood Chain, for everybody to check.']} /> : <List t="About this plan" x={['This is the order we want to build in. It can change, and we do not give dates.', 'How much of a payment is burned is decided when it is built, from what the work really costs.', 'What is finished moves to the changelog, on the day you can use it.']} />}<List t="About the token" x={['You do not need it. Everything else is paid from a balance in dollars, and that stays.', OPEN ? 'Holding the token gives no income and no share in Worvane.' : 'None of the uses above work yet. Holding the token gives no income and no share in Worvane.', OPEN && token ? <span key="x">Its address on Robinhood Chain is <a className="u1" href={'https://robinhoodchain.blockscout.com/token/' + token} target="_blank" rel="noopener" style={{ overflowWrap: 'anywhere' }}>{token}</a>. Any other one is not ours.</span> : <span key="x">Its address is not on this site yet. Until it is, trust only the one posted by <a className="u1" href={'https://x.com/' + X} target="_blank" rel="noopener">@{X}</a>.</span>]} /></div></section>
    <div className="rl1 bt wk9"><Link className="u1" href="/changelog">What works already</Link></div>
    <div className="bt"><End free={free} more="works today">See what</End></div></div>
</Page>;
