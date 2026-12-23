'use client';
import { useState } from 'react';
import Link from 'next/link';
import { WORKERS } from '@/lib/workers';
import { JOB, Room } from './House';
import { Film, Grow, SHOWS_CSS, Ranges, Weeks } from './Shows';
import { End, ORDER, PATH, PRICE, Page, usd, useNarrow, useStart } from './Site';

/** One real task: what was asked, what it took, what came back. */
const Real = ({ q, stats, children, note }) => <section className="bt"><div className="rl1"><div className="hdx"><h2 className="q1 nw">“{q}”</h2><div className="st1">{stats.map(([a, b]) => <div key={b}><b>{a}</b><span>{b}</span></div>)}</div></div>{children}{note && <p className="mu pd bt" style={{ paddingBlock: 20, fontSize: 16 }}>{note}</p>}</div></section>;
const List = ({ t, x }) => <div><h3>{t}</h3><ul className="ls">{x.map((y) => <li key={y}>{y}</li>)}</ul></div>;

function Move() {
  return <Real q="I am moving a two-bedroom apartment from Austin to Denver in March. What does each way cost, and what do people regret?" stats={[['46 s', 'to finish'], ['$0.08', 'paid']]} note="A real task from December 23, 2026, shortened. The full answer links 14 sources.">
    <div className="pd" style={{ paddingBottom: 'clamp(34px,4vw,60px)' }}><Ranges tint="#F0B48C" /></div><div className="two"><List t="What people regret" x={['Quotes for a truck often leave out fuel, insurance, tolls and helpers. Plan 10 to 20% more.', 'A non-binding estimate can grow by about 10% at the door. A binding one caps the total.', 'The lowest quote is not always the best deal, and paying everything up front is a warning sign.', 'A truck that is too small means driving twice.']} />
      <List t="What it could not confirm" x={['Two pages turned it away, so the rules on estimates come from search summaries only.', 'It found no official prices from the large rental and container companies.', 'The sources disagree widely, and nobody has announced prices for 2027 yet.']} /></div></Real>;
}
const RAW = [['2026-10-08', 'South', 'Sourdough', '53', '7.50'], ['10/09/2026', 'North', 'Sourdough', '63', '7.50'], ['2026-10-09', 'South', 'Rye', '53', '$8.00'], ['2026-10-15', 'north ', 'Sourdough', '86', '7.50'], ['10/28/2026', 'north ', 'Rye', '76', '8.00'], ['2026-10-31', 'South', 'Croissant', '189', '$3.25']];
const odd = (v, j) => (j === 0 && v.includes('/')) || (j === 1 && v !== v.trim()) || (j === 4 && v[0] === '$');
function Sheet() {
  return <Real q="Clean this sheet and chart sales by week. Which week was best?" stats={[['24 s', 'to finish'], ['$0.06', 'paid']]} note="A real task from December 23, 2026, with a sheet we made for it.">
    <div className="two"><div><table className="raw"><thead><tr>{['date', 'store', 'item', 'units', 'price'].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{RAW.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{odd(c, j) ? <mark>{c}</mark> : c}</td>)}</tr>)}</tbody></table><p className="mu" style={{ marginTop: 14, fontSize: 16 }}>Six of the 85 rows that went in</p></div><div style={{ alignSelf: 'end' }}><Weeks /></div></div>
    <div className="two"><List t="What it fixed" x={['Two ways of writing a date became one.', 'Dollar signs came off, so that prices are numbers.', 'Store names lost their stray spaces and small letters.', 'One row that was in the sheet twice was removed, and named.']} />
      <List t="What it left alone" x={['No sales are recorded from October 19 to 26. It did not fill the gap, and told us to check whether the shop was closed.', 'The sheet we added is unchanged. The clean one is a new file with a second tab for the weeks.']} /></div></Real>;
}
function Letter() {
  return <Real q="Rewrite this so my landlord will actually answer. Polite, but firm." stats={[['4 s', 'to finish'], ['$0.06', 'paid']]} note="A real task from December 23, 2026. It also listed what was still missing: the names, the address, the dates of the two calls.">
    <div className="two"><div><h3>The notes</h3><p className="nw" style={{ marginTop: 22, fontSize: 'clamp(21px,1.8vw,27px)', lineHeight: 1.42, color: 'var(--mu)' }}>heating off 4 days, 14 degrees celsius in kids room, called twice, email monday no reply, lease says 24h, want date for repair by tomorrow, will ask the city housing office otherwise</p></div>
      <div className="paper"><p style={{ fontWeight: 600 }}>Heating repair needed, reply requested by December 24</p>{['Hello [landlord name],', 'The heating in my apartment at [address] has been off for 4 days. The temperature in my children’s room is 14°C (about 57°F). I called you twice and emailed on Monday, December 21, and I have not had a reply.', 'My lease says heating problems must be fixed within 24 hours.', 'Please reply by tomorrow, December 24, with the date the heating will be repaired. If I do not hear from you by then, I will contact the city housing office.', 'Thank you,'].map((x) => <p key={x} style={{ marginTop: 16 }}>{x}</p>)}</div></div></Real>;
}
function Watch() {
  return <Real q="Tell me when ETH drops below $1,400" stats={[['1 s', 'to set up'], ['$0.02', 'a day']]} note="A real watch from December 23, 2026. A coin or a wallet can be looked at every 5 minutes, a page every 2 hours.">
    <div className="two"><div><span className="mu">When it started looking</span><div style={{ fontSize: 'clamp(76px,11.5vw,180px)', lineHeight: .9, letterSpacing: '-.075em', fontWeight: 500, marginTop: 18 }}>$1,521</div></div><div style={{ alignSelf: 'end' }}><p className="nw" style={{ maxWidth: 380, fontSize: 'clamp(23px,2vw,30px)', lineHeight: 1.28 }}>“Watching ETH. You hear from me when it is below $1,400.”</p></div></div></Real>;
}
const PICS = [['room', 1536, 864, 'A quiet reading corner with a green armchair, afternoon sun through blinds, film photo'], ['poster', 864, 1536, 'A travel poster for a night train through snowy mountains, flat shapes, three colors, no words'], ['mug', 1200, 675, 'A ceramic mug on wet stone, soft morning light']];
function Pictures() {
  return <section className="bt"><div className="rl1"><div className="ttl"><h2>And three pictures,<br /><span className="it">for $0.12 each</span></h2></div><div className="pics bt">{PICS.map(([k, w, h, t]) => <figure key={k} className={k}><img src={`/a/real/${k}.webp`} alt={t} width={w} height={h} loading="lazy" /><figcaption className="nw">{t}</figcaption></figure>)}</div><p className="mu pd bt" style={{ paddingBlock: 20, fontSize: 16 }}>The film and the pictures came out of Studio on December 23, 2026, from exactly these words.</p></div></section>;
}
const CSS = `.pics{display:grid;grid-template-columns:minmax(0,1.72fr) minmax(0,1fr)}.pics figure{margin:0;display:flex;flex-direction:column}.pics img{display:block;width:100%;height:auto;flex:1;object-fit:cover}.pics figcaption{padding:16px 32px 20px;font-size:20px;line-height:1.3;text-wrap:balance}.pics .poster{grid-column:2;grid-row:1/3;border-left:1px solid var(--ln)}.pics .mug{border-top:1px solid var(--ln)}
.wh{border-bottom:1px solid var(--ln)}.wh .tx1{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:stretch}.wh .tx1>*{padding:clamp(44px,5.4vw,84px) 32px clamp(36px,4vw,60px);display:flex;flex-direction:column;justify-content:flex-end}.wh .tx1>*+*{border-left:1px solid var(--ln)}.fr .wh h1{font-size:clamp(42px,5.7vw,90px)}.wh .ask1{margin-top:26px;width:100%}.wh .big1{border-top:1px solid var(--ln)}
.cap{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 32px;align-items:baseline;padding:20px 32px}.cap .nw{font-size:23px}
.wks a{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);border-top:1px solid var(--ln)}.wks a>span{display:flex;flex-direction:column;justify-content:space-between;padding:28px 32px;border-left:1px solid var(--ln);gap:24px;transition:background .3s}.fr .wks h2{font-size:clamp(38px,4.8vw,74px)}.wks p{color:var(--mu);margin-top:14px;max-width:420px}.pr1{display:flex;justify-content:space-between;align-items:baseline;gap:20px}.pr1 b{font-weight:500;font-size:clamp(22px,2vw,30px);letter-spacing:-.04em}.pr1 small{font-size:16px;letter-spacing:0;color:var(--mu);margin-left:8px;font-weight:400}@media (hover:hover){.wks a:hover>span{background:rgba(255,255,255,.05)}}
@media (max-width:900px){.pics{grid-template-columns:minmax(0,1fr)}.pics .poster{grid-column:1;grid-row:auto;border:0}.pics figure+figure{border-top:1px solid var(--ln)!important}.pics figcaption{padding:14px 20px 18px}.wh .tx1{grid-template-columns:minmax(0,1fr)}.wh .tx1>*{padding:40px 20px 24px}.wh .tx1>*+*{border:0;padding:0 20px 32px}.cap{padding:16px 20px 18px}.cap .nw{line-height:1.22}.wks a{grid-template-columns:minmax(0,1fr)}.wks a>span{padding:20px 20px 28px;border:0;gap:18px}.fr .wks h2{font-size:40px}}`;
function Ask() {
  const [yes, setYes] = useState('');
  return <Real q="Find an hour with Dana this week and invite her." stats={[['$0.05', 'a task']]} note="An example. Try the buttons, nobody is invited.">
    <div className="two"><div><div className="apv"><div style={{ display: 'flex', gap: 14, alignItems: 'center' }}><span style={{ display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: 4, background: '#fff', flex: 'none' }}><img src="/a/googlecalendar.svg" alt="" width="25" height="25" /></span><b style={{ fontWeight: 600, fontSize: 21, letterSpacing: '-.03em' }}>{yes === 'y' ? 'Sent' : yes === 'n' ? 'Not sent' : 'Invite Dana for Friday at noon?'}</b></div><dl><dt>Title</dt><dd>The contract</dd><dt>When</dt><dd>Friday, 12:00 to 13:00</dd><dt>Guests</dt><dd>dana@example.com</dd></dl>
        <div style={{ display: 'flex', gap: 9 }}>{yes ? <button className="pl o" style={{ height: 46 }} onClick={() => setYes('')}><span style={{ color: '#F1F1EF' }}>Undo</span></button> : <><button className="pl" style={{ height: 46 }} onClick={() => setYes('y')}>Approve</button><button className="pl o" style={{ height: 46 }} onClick={() => setYes('n')}><span style={{ color: '#F1F1EF' }}>Reject</span></button></>}</div></div></div>
      <div><h3>You see the exact words first</h3><p className="mu" style={{ marginTop: 14, maxWidth: 420 }}>Nothing leaves your account before you press Approve. That goes for an invite, a row in a sheet, a page in Notion and a pull request alike.</p></div></div></Real>;
}
const Change = () => <section className="bt"><div className="rl1"><div className="g2"><div><h2>Then ask<br /><span className="it">for a change</span></h2><p className="lead" style={{ marginTop: 20, maxWidth: 440 }}>“Add a small section with a short story about the oven, and make the bread names larger.” That took 16 seconds. A change is $0.40, and every earlier version stays.</p></div><div style={{ alignSelf: 'end' }}><ul className="ls" style={{ marginTop: 0 }}>{['It opens the site on a computer and on a phone, and repairs what is broken, before you see it.', 'Download all files at any time, or put the site online with one switch.', 'What it does not know, it leaves for you to fill in, and says so.'].map((x) => <li key={x}>{x}</li>)}</ul></div></div></div></section>;

/** What each page says. Every line is something the worker does, or does not do, today. */
export const SAY = {
  researcher: { h: ['Ask once. Get one answer,', 'with its sources.'], p: 'Reads the sources, checks them against each other, and tells you what it could not confirm.', show: Move,
    can: ['Opens real pages in a real browser, not only search results', 'Reads your own files next to the web', 'Runs again every day, week or month if you like', 'Splits a large question into parts, for $0.50 and up to half an hour'], not: ['Some sites turn automated visitors away. Then it says so and uses other sources', 'It does not sign in anywhere. You can take the mouse and do that yourself', 'It can be wrong. Check a price or a rule at the source before you act on it'],
    ask: ['Compare three e-readers under $150 that read library books', 'What does a checked bag cost on Delta, United and American?', 'Lisbon, Valencia or Athens for remote work with a dog?'] },
  builder: { h: ['Say what you want.', 'Get a site that works.'], p: 'Makes websites and small web apps, tries them on a computer and a phone, and gives you a link.', show: () => <><Grow /><Change /></>,
    can: ['One page or several, calculators, quizzes, small tools and games', 'Uses pictures and texts you add', 'Puts the site online at an address you choose', 'Hands you all files, to keep or to host elsewhere'], not: ['No logins, payments or database', 'It refuses pages that pose as someone else or ask for passwords', 'A public site shows a small “Made with Worvane” mark'],
    ask: ['A one-page site for my bakery, with a menu and opening hours', 'A tip calculator that splits the bill', 'A page for our wedding, with the schedule and how to get there'] },
  studio: { h: ['Pictures and short films,', 'priced before they start.'], p: 'A picture is $0.12. A film is $0.10 a second, with sound.', show: () => <><Film /><Pictures /></>,
    can: ['Pictures in wide, square or tall', 'Films of 4, 6 or 8 seconds, or 8 seconds in full HD for $1.90', 'Starts from a picture of yours', 'Writes into each file that AI made it'], not: ['No pictures of real people doing what they did not do', 'No characters or logos that belong to someone else', 'When it declines, you get your money back'],
    ask: ['A ceramic mug on wet stone, soft morning light', 'Paper boats drifting down a rainy street, seen from above', 'A travel poster for a night train, flat shapes, no words'] },
  analyst: { h: ['Give it', 'the messy sheet.'], p: 'Fixes what is broken, tells you what it changed, and draws the chart.', show: Sheet,
    can: ['Reads Excel, CSV and text files up to 4 MB', 'Gives you a clean workbook and a chart as files', 'Points out numbers that look wrong, and leaves them for you to decide', 'Works on a computer without internet, so your sheet goes nowhere'], not: ['It never changes the file you added', 'It does not fill gaps with guesses', 'It is not a live connection to your shop or bank'],
    ask: ['Clean this sheet and chart sales by week', 'Which three products grew the most?', 'Find the double entries in this list'] },
  monitor: { h: ['It keeps looking,', 'so you can stop.'], p: 'Watches a page, a coin or a wallet, and writes to you when something happens.', show: Watch,
    can: ['A price, a date, a word or any change on a public page', 'The price of a coin, or anything that moves in a wallet', 'Tells you in Telegram, Discord or on your dashboard', 'Switches on and off whenever you want'], not: ['An alert can be late or missing, so do not trade on it alone', 'Pages behind a sign-in cannot be watched', 'It tells you. It never buys or sells'],
    ask: ['Tell me when ETH drops below $2,500', ['Tell me when the price on a shop’s page drops below $150', 'Tell me when the price drops below $150 on '], ['Tell me when a wallet moves', 'Tell me when this wallet moves: ']] },
  assistant: { h: ['It does the errand,', 'and asks before it sends.'], p: 'Works in your calendar, sheets, notes and code, with your yes for every change.', show: Ask,
    can: ['Finds a free hour and prepares the invite', 'Reads and fills Google Sheets', 'Makes pages in Notion', 'Answers questions about a GitHub project, opens issues and pull requests'], not: ['Email comes later', 'It sees only the apps you switch on, and you can switch them off at once', 'What you reject is never sent'],
    ask: ['Find a free hour on Thursday and draft an invite', 'What is on my calendar this week?', 'Which open issues have no answer yet?'] },
  writer: { h: ['Your notes in.', 'A finished page out.'], p: 'Turns rough notes into something you can send, and adds nothing you did not say.', show: Letter,
    can: ['Letters, updates, summaries, plain-English rewrites', 'Reads Word, PDF and text files', 'Saves the result as a Word document', 'Lists what your notes leave open'], not: ['It does not make up names, dates or numbers. It leaves a blank and tells you', 'It does not send anything itself', 'It is not a lawyer. Have contracts read by one'],
    ask: ['Turn my notes into a one-page update', 'Rewrite this page in plain English', 'Make this complaint polite, but firm'] },
};

const dot = (x) => x + '.';
export function Worker({ id, signedIn, free }) {
  const s = SAY[id], w = WORKERS[id], start = useStart(signedIn), [text, setText] = useState(''), Show = s.show, m = useNarrow(), dark = id === 'builder' || id === 'studio', [a, b] = s.h;
  return <Page signedIn={signedIn} at="/workers" css={SHOWS_CSS + CSS}>
    <section className="wh"><div className="rl1 tx1"><div><p style={{ marginBottom: 'auto', paddingBottom: 40 }}>{w.name}, {usd(w.micros)} {PRICE[id]}</p><h1>{a}<br /><span className="it">{b}</span></h1></div><div><p className="lead">{s.p}</p>
        <form className="ask1" onSubmit={(e) => { e.preventDefault(); start(text, id); }}><input aria-label={`A task for ${w.name}`} placeholder={w.hint} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} /><button className="pl" type="submit">{free && !dark ? 'Try it free' : 'Start'}</button></form></div></div>
      <Room id={id} eager ratio={m ? 1.06 : 2.35} fill={m ? .62 : .27} up={m ? .5 : .54} label={w.name} /></section>
    <div className="rl1"><div className="cap"><span className="nw">{JOB[id]}</span><span className="mu">{id === 'assistant' ? 'An example' : 'On the screen: a real task'}</span></div></div>
    <div className={dark ? '' : 'day'}><Show />
      <section className="bt"><div className="rl1 g2"><List t="What it does" x={s.can.map(dot)} /><List t="What to know first" x={s.not.map(dot)} /></div></section>
      <section className="bt"><div className="rl1"><div className="ttl"><h2>Ask it something<br /><span className="it">like this</span></h2></div><div className="tr1">{s.ask.map((x) => [x].flat()).map(([x, y = x]) => <a key={x} href="/sign-in" onClick={(e) => { e.preventDefault(); start(y, id); }}>{x}<span>Use this</span></a>)}</div></div></section>
      <nav className="nx" aria-label="Other workers">{ORDER.filter((k) => k !== id).map((k) => <Link key={k} href={'/workers/' + PATH[k]}><Room id={k} bare ratio={1.25} fill={.52} play={false} /><span>{WORKERS[k].name}</span></Link>)}</nav></div>
  </Page>;
}

/** All workers in their rooms. */
export function Workers({ signedIn, free }) {
  const m = useNarrow();
  return <Page signedIn={signedIn} at="/workers" css={CSS}><section className="rl1"><div className="ttl"><h1>Pick <span className="it">a room</span></h1><p className="lead" style={{ marginTop: 22 }}>One worker in each, for one kind of work, at one price.</p></div>
    <ul className="wks">{ORDER.map((id) => <li key={id}><Link href={'/workers/' + PATH[id]}><Room id={id} bare ratio={m ? 1.3 : 1.75} fill={m ? .52 : .4} up={.54} play={false} /><span><span><h2>{WORKERS[id].name}</h2><p>{SAY[id].p}</p></span><span className="pr1"><b>{usd(WORKERS[id].micros)}<small>{PRICE[id]}</small></b><span className="u1">See the room</span></span></span></Link></li>)}</ul></section>
    <div className="day"><section className="bd1"><div className="rl1 g2"><div><h2>Or make<br /><span className="it">your own</span></h2></div><div><p className="nw" style={{ fontSize: 'clamp(23px,2vw,30px)', lineHeight: 1.28 }}>“Find three quick dinners for four people, no pork, with a shopping list sorted by aisle. Every Sunday at 16:00.”</p><p className="mu" style={{ marginTop: 20 }}>Describe a job in plain words and choose what the worker may use. It is ready at once, for $0.08 a task.</p></div></div></section>
      <End signedIn={signedIn} free={free} more="a task">Give one</End></div></Page>;
}
