'use client';
import { useState } from 'react';
import Link from 'next/link';
import { WORKERS } from '@/lib/workers';
import { Seal, TINT } from './Seal';
import { Film, Grow, SHOWS_CSS, Ranges, Weeks } from './Shows';
import { End, Page, Top, useStart } from './Site';

const usd = (m) => '$' + (m / 1e6).toFixed(2);
export const ORDER = ['researcher', 'builder', 'studio', 'analyst', 'monitor', 'assistant', 'writer'];
/** The addresses of the pages. */
export const PATH = { researcher: 'researcher', builder: 'builder', studio: 'studio', analyst: 'data-analyst', monitor: 'web-monitor', assistant: 'assistant', writer: 'writer' };
export const PRICE = { researcher: 'a task', builder: 'a site', studio: 'and up', analyst: 'a task', monitor: 'a day', assistant: 'a task', writer: 'a task' };

const Real = ({ q, stats, children }) => <section className="w pf"><div className="hdx"><h2 className="q1">“{q}”</h2><div className="st1">{stats.map(([a, b]) => <div key={b}><b>{a}</b><span>{b}</span></div>)}</div></div>{children}</section>;
const Fine = ({ children }) => <p className="mu" style={{ marginTop: 22, fontSize: 16, maxWidth: 620 }}>{children}</p>;

function Move() {
  return <Real q="I am moving a two-bedroom apartment from Austin to Denver in March. What does each way cost, and what do people regret?" stats={[['46 s', 'to finish'], ['$0.08', 'paid']]}>
    <Ranges /><div className="two" style={{ marginTop: 'clamp(40px,5vw,72px)' }}><div><h3 className="sm">What people regret</h3><ul className="ls">{['Quotes for a truck often leave out fuel, insurance, tolls and helpers. Plan 10 to 20% more.', 'A non-binding estimate can grow by about 10% at the door. A binding one caps the total.', 'The lowest quote is not always the best deal, and paying everything up front is a warning sign.', 'A truck that is too small means driving twice.'].map((x) => <li key={x}>{x}</li>)}</ul></div>
      <div><h3 className="sm">What it could not confirm</h3><ul className="ls">{['Two pages turned it away, so the rules on estimates come from search summaries only.', 'It found no official prices from the large rental and container companies.', 'The sources disagree widely, and nobody has announced prices for 2027 yet.'].map((x) => <li key={x}>{x}</li>)}</ul></div></div>
    <Fine>A real task from December 23, 2026, shortened. The full answer links 14 sources.</Fine></Real>;
}
const RAW = [['2026-10-08', 'South', 'Sourdough', '53', '7.50'], ['10/09/2026', 'North', 'Sourdough', '63', '7.50'], ['2026-10-09', 'South', 'Rye', '53', '$8.00'], ['2026-10-15', 'north ', 'Sourdough', '86', '7.50'], ['10/28/2026', 'north ', 'Rye', '76', '8.00'], ['2026-10-31', 'South', 'Croissant', '189', '$3.25']];
const odd = (v, j) => (j === 0 && v.includes('/')) || (j === 1 && v !== v.trim()) || (j === 4 && v[0] === '$');
function Sheet() {
  return <Real q="Clean this sheet and chart sales by week. Which week was best?" stats={[['24 s', 'to finish'], ['$0.06', 'paid']]}>
    <div className="two" style={{ alignItems: 'end' }}><div><table className="raw"><thead><tr>{['date', 'store', 'item', 'units', 'price'].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{RAW.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{odd(c, j) ? <mark>{c}</mark> : c}</td>)}</tr>)}</tbody></table><p className="mu" style={{ marginTop: 14, fontSize: 16 }}>Six of the 85 rows that went in</p></div><div><Weeks /></div></div>
    <div className="two" style={{ marginTop: 'clamp(40px,5vw,72px)' }}><div><h3 className="sm">What it fixed</h3><ul className="ls">{['Two ways of writing a date became one.', 'Dollar signs came off, so that prices are numbers.', 'Store names lost their stray spaces and small letters.', 'One row that was in the sheet twice was removed, and named.'].map((x) => <li key={x}>{x}</li>)}</ul></div>
      <div><h3 className="sm">What it left alone</h3><ul className="ls">{['No sales are recorded from October 19 to 26. It did not fill the gap, and told us to check whether the shop was closed.', 'The sheet we added is unchanged. The clean one is a new file with a second tab for the weeks.'].map((x) => <li key={x}>{x}</li>)}</ul></div></div>
    <Fine>A real task from December 23, 2026, with a sheet we made for it.</Fine></Real>;
}
function Letter() {
  return <Real q="Rewrite this so my landlord will actually answer. Polite, but firm." stats={[['4 s', 'to finish'], ['$0.06', 'paid']]}>
    <div className="two"><div><h3 className="sm">The notes</h3><p style={{ marginTop: 22, fontSize: 'clamp(19px,1.6vw,23px)', lineHeight: 1.5, color: 'var(--mu)' }}>heating off 4 days, 14 degrees celsius in kids room, called twice, email monday no reply, lease says 24h, want date for repair by tomorrow, will ask the city housing office otherwise</p></div>
      <div className="paper"><p style={{ fontWeight: 560 }}>Heating repair needed, reply requested by December 24</p>{['Hello [landlord name],', 'The heating in my apartment at [address] has been off for 4 days. The temperature in my children’s room is 14°C (about 57°F). I called you twice and emailed on Monday, December 21, and I have not had a reply.', 'My lease says heating problems must be fixed within 24 hours.', 'Please reply by tomorrow, December 24, with the date the heating will be repaired. If I do not hear from you by then, I will contact the city housing office.', 'Thank you,'].map((x) => <p key={x} style={{ marginTop: 16 }}>{x}</p>)}</div></div>
    <Fine>A real task from December 23, 2026. It also listed what was still missing: the names, the address, the dates of the two calls.</Fine></Real>;
}
function Watch() {
  return <Real q="Tell me when ETH drops below $1,400" stats={[['1 s', 'to set up'], ['$0.02', 'a day']]}>
    <div style={{ borderTop: '1px solid var(--ln)', borderBottom: '1px solid var(--ln)', padding: 'clamp(30px,4vw,60px) 0', display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '24px 48px' }}><div><span className="mu">When it started looking</span><div style={{ fontSize: 'clamp(84px,17vw,250px)', lineHeight: .84, letterSpacing: '-.065em', fontWeight: 440, marginTop: 14 }}>$1,521</div></div><p style={{ maxWidth: 300, fontSize: 'clamp(19px,1.6vw,23px)', lineHeight: 1.35 }}>“Watching ETH. You hear from me when it is below $1,400.”</p></div>
    <Fine>A real watch from December 23, 2026. A coin or a wallet can be looked at every 5 minutes, a page every 2 hours.</Fine></Real>;
}
const PICS = [['room', 1536, 864, 'A quiet reading corner with a green armchair, afternoon sun through blinds, film photo'], ['poster', 864, 1536, 'A travel poster for a night train through snowy mountains, flat shapes, three colors, no words'], ['mug', 1200, 675, 'A ceramic mug on wet stone, soft morning light']];
function Pictures() {
  return <section className="w pf"><h2 className="h2x" style={{ marginBottom: 'clamp(28px,3.4vw,52px)' }}>And three pictures, for $0.12 each</h2><div className="pics">{PICS.map(([k, w, h, t]) => <figure key={k} className={k}><img src={`/a/real/${k}.webp`} alt={t} width={w} height={h} loading="lazy" /><figcaption className="mu">“{t}”</figcaption></figure>)}</div><Fine>The film and the pictures came out of Studio on December 23, 2026, from exactly these words.</Fine></section>;
}
const CSS = `.pics{display:grid;grid-template-columns:minmax(0,1.72fr) minmax(0,1fr);gap:28px 24px}.pics figure{margin:0}.pics img{display:block;width:100%;height:auto;border-radius:10px}.pics figcaption{margin-top:12px;font-size:16px;max-width:460px}.pics .poster{grid-column:2;grid-row:1/3}@media (max-width:700px){.pics{grid-template-columns:minmax(0,1fr)}.pics .poster{grid-column:1;grid-row:auto}}`;
function Ask() {
  const [yes, setYes] = useState('');
  return <Real q="Find an hour with Dana this week and invite her." stats={[['$0.05', 'a task']]}>
    <div className="two" style={{ alignItems: 'center' }}><div className="apv"><div style={{ display: 'flex', gap: 14, alignItems: 'center' }}><span style={{ display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: 11, background: '#fff', flex: 'none' }}><img src="/a/googlecalendar.svg" alt="" width="25" height="25" /></span><b style={{ fontWeight: 520, fontSize: 21, letterSpacing: '-.012em' }}>{yes === 'y' ? 'Sent' : yes === 'n' ? 'Not sent' : 'Invite Dana for Friday at noon?'}</b></div><dl><dt>Title</dt><dd>The contract</dd><dt>When</dt><dd>Friday, 12:00 to 13:00</dd><dt>Guests</dt><dd>dana@example.com</dd></dl>
        <div style={{ display: 'flex', gap: 9 }}>{yes ? <button className="pl o" style={{ height: 46 }} onClick={() => setYes('')}><span style={{ color: '#F1F1EF' }}>Undo</span></button> : <><button className="pl" style={{ height: 46 }} onClick={() => setYes('y')}>Approve</button><button className="pl o" style={{ height: 46 }} onClick={() => setYes('n')}><span style={{ color: '#F1F1EF' }}>Reject</span></button></>}</div></div>
      <div><h3 className="sm">You see the exact words first</h3><p className="mu" style={{ marginTop: 14, maxWidth: 420 }}>Nothing leaves your account before you press Approve. That goes for an invite, a row in a sheet, a page in Notion and a pull request alike.</p></div></div>
    <Fine>An example. Try the buttons, nobody is invited.</Fine></Real>;
}
const Change = () => <section className="w pf"><div className="two"><div><h2 className="h2x">Then ask for a change</h2><p className="mu" style={{ marginTop: 18, maxWidth: 420 }}>“Add a small section with a short story about the oven, and make the bread names larger.” That took 16 seconds. A change is $0.40, and every earlier version stays.</p></div><ul className="ls" style={{ marginTop: 0 }}>{['It opens the site on a computer and on a phone, and repairs what is broken, before you see it.', 'Download all files at any time, or put the site online with one switch.', 'What it does not know, it leaves for you to fill in, and says so.'].map((x) => <li key={x}>{x}</li>)}</ul></div></section>;

/** What each page says. Every line is something the worker does, or does not do, today. */
export const SAY = {
  researcher: { h: 'Ask once. Get one answer, with its sources.', p: 'Reads the sources, checks them against each other, and tells you what it could not confirm.', show: Move,
    can: ['Opens real pages in a real browser, not only search results', 'Reads your own files next to the web', 'Runs again every day, week or month if you like', 'Splits a large question into parts, for $0.50 and up to half an hour'], not: ['Some sites turn automated visitors away. Then it says so and uses other sources', 'It does not sign in anywhere. You can take the mouse and do that yourself', 'It can be wrong. Check a price or a rule at the source before you act on it'],
    ask: ['Compare three e-readers under $150 that read library books', 'What does a checked bag cost on Delta, United and American?', 'Lisbon, Valencia or Athens for remote work with a dog?'] },
  builder: { h: 'Say what you want. Get a site that works.', p: 'Makes websites and small web apps, tries them on a computer and a phone, and gives you a link.', show: () => <><Grow /><Change /></>,
    can: ['One page or several, calculators, quizzes, small tools and games', 'Uses pictures and texts you add', 'Puts the site online at an address you choose', 'Hands you all files, to keep or to host elsewhere'], not: ['No logins, payments or database', 'It refuses pages that pose as someone else or ask for passwords', 'A public site shows a small “Made with Worvane” mark'],
    ask: ['A one-page site for my bakery, with a menu and opening hours', 'A tip calculator that splits the bill', 'A page for our wedding, with the schedule and how to get there'] },
  studio: { h: 'Pictures and short films, priced before they start.', p: 'A picture is $0.12. A film is $0.10 a second, with sound.', show: () => <><Film /><Pictures /></>,
    can: ['Pictures in wide, square or tall', 'Films of 4, 6 or 8 seconds, or 8 seconds in full HD for $1.90', 'Starts from a picture of yours', 'Writes into each file that AI made it'], not: ['No pictures of real people doing what they did not do', 'No characters or logos that belong to someone else', 'When it declines, you get your money back'],
    ask: ['A ceramic mug on wet stone, soft morning light', 'Paper boats drifting down a rainy street, seen from above', 'A travel poster for a night train, flat shapes, no words'] },
  analyst: { h: 'Give it the messy sheet.', p: 'Fixes what is broken, tells you what it changed, and draws the chart.', show: Sheet,
    can: ['Reads Excel, CSV and text files up to 4 MB', 'Gives you a clean workbook and a chart as files', 'Points out numbers that look wrong, and leaves them for you to decide', 'Works on a computer without internet, so your sheet goes nowhere'], not: ['It never changes the file you added', 'It does not fill gaps with guesses', 'It is not a live connection to your shop or bank'],
    ask: ['Clean this sheet and chart sales by week', 'Which three products grew the most?', 'Find the double entries in this list'] },
  monitor: { h: 'It keeps looking, so you can stop.', p: 'Watches a page, a coin or a wallet, and writes to you when something happens.', show: Watch,
    can: ['A price, a date, a word or any change on a public page', 'The price of a coin, or anything that moves in a wallet', 'Tells you in Telegram, Discord or on your dashboard', 'Switches on and off whenever you want'], not: ['An alert can be late or missing, so do not trade on it alone', 'Pages behind a sign-in cannot be watched', 'It tells you. It never buys or sells'],
    ask: ['Tell me when ETH drops below $2,500', ['Tell me when the price on a shop’s page drops below $150', 'Tell me when the price drops below $150 on '], ['Tell me when a wallet moves', 'Tell me when this wallet moves: ']] },
  assistant: { h: 'It does the errand, and asks before it sends.', p: 'Works in your calendar, sheets, notes and code, with your yes for every change.', show: Ask,
    can: ['Finds a free hour and prepares the invite', 'Reads and fills Google Sheets', 'Makes pages in Notion', 'Answers questions about a GitHub project, opens issues and pull requests'], not: ['Email comes later', 'It sees only the apps you switch on, and you can switch them off at once', 'What you reject is never sent'],
    ask: ['Find a free hour on Thursday and draft an invite', 'What is on my calendar this week?', 'Which open issues have no answer yet?'] },
  writer: { h: 'Your notes in. A finished page out.', p: 'Turns rough notes into something you can send, and adds nothing you did not say.', show: Letter,
    can: ['Letters, updates, summaries, plain-English rewrites', 'Reads Word, PDF and text files', 'Saves the result as a Word document', 'Lists what your notes leave open'], not: ['It does not make up names, dates or numbers. It leaves a blank and tells you', 'It does not send anything itself', 'It is not a lawyer. Have contracts read by one'],
    ask: ['Turn my notes into a one-page update', 'Rewrite this page in plain English', 'Make this complaint polite, but firm'] },
};

const dot = (x) => <li key={x}>{x}.</li>;
export function Worker({ id, signedIn, free }) {
  const s = SAY[id], w = WORKERS[id], start = useStart(signedIn), [text, setText] = useState(''), Show = s.show;
  return <Page signedIn={signedIn} at="/workers" css={SHOWS_CSS + CSS} style={{ '--wc': TINT[id] }}>
    <section className="wh" style={{ '--sb': TINT[id] }}><div className="sg1" aria-hidden="true"><Seal id={id} size={470} color="#14171D" /></div><Top signedIn={signedIn} at="/workers" light />
      <div className="tx1"><p style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 'clamp(19px,1.7vw,24px)', fontWeight: 520, marginBottom: 'clamp(16px,2vw,28px)' }}><Seal id={id} size={26} color="#14171D" />{w.name}, {usd(w.micros)} {PRICE[id]}</p><h1>{s.h}</h1><p style={{ marginTop: 'clamp(18px,2vw,28px)', maxWidth: 520, fontSize: 'clamp(18px,1.6vw,23px)', lineHeight: 1.35 }}>{s.p}</p>
        <form className="ask1" onSubmit={(e) => { e.preventDefault(); start(text, id); }}><input aria-label={`A task for ${w.name}`} placeholder={w.hint} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} /><button className="pl" type="submit">{free && id !== 'builder' && id !== 'studio' ? 'Try it free' : 'Start'}</button></form></div></section>
    <div className={id === 'builder' || id === 'studio' ? 'first' : 'day'} style={{ paddingBottom: 1 }}><div className={id === 'builder' || id === 'studio' ? 'dk1' : ''}><Show /></div>
      <section className="w pf"><div className="two"><div><h2 className="h2x">What it does</h2><ul className="ls">{s.can.map(dot)}</ul></div><div><h2 className="h2x">What to know first</h2><ul className="ls">{s.not.map(dot)}</ul></div></div></section>
      <section className="w pf"><h2 className="h2x">Ask it something like this</h2><div className="tr1">{s.ask.map((x) => [x].flat()).map(([x, y = x]) => <a key={x} href="/sign-in" onClick={(e) => { e.preventDefault(); start(y, id); }}>{x}<span>Use this</span></a>)}</div></section>
      <nav className="nx" aria-label="Other workers">{ORDER.filter((k) => k !== id).map((k) => <Link key={k} href={'/workers/' + PATH[k]} style={{ '--wc': TINT[k] }}><Seal id={k} size={34} color="#14171D" />{WORKERS[k].name}</Link>)}</nav></div>
  </Page>;
}

/** All workers, each on the color it has everywhere else. */
export function Workers({ signedIn, free }) {
  return <Page signedIn={signedIn} at="/workers"><section className="w" style={{ padding: 'clamp(64px,8vw,130px) 24px clamp(48px,6vw,92px)', textAlign: 'center' }}><h1 style={{ fontSize: 'clamp(50px,8.4vw,132px)' }}>Pick a worker</h1><p className="mu" style={{ marginTop: 24, fontSize: 'clamp(18px,1.6vw,23px)' }}>Each does one kind of work and has one price.</p></section>
    {ORDER.map((id) => <Link key={id} className="bnd" href={'/workers/' + PATH[id]} style={{ '--wc': TINT[id], color: '#14171D' }}><Seal id={id} size="100%" color="#14171D" /><span><h2>{WORKERS[id].name}</h2><p>{SAY[id].p}</p></span><span className="pr">{usd(WORKERS[id].micros)}<small>{PRICE[id]}</small></span></Link>)}
    <div className="day" style={{ paddingTop: 1 }}><section className="w sth" style={{ paddingBottom: 'clamp(20px,4vw,60px)' }}><h2>Or make your own</h2><div><p style={{ fontSize: 'clamp(20px,1.8vw,26px)', lineHeight: 1.35, letterSpacing: '-.012em' }}>“Find three quick dinners for four people, no pork, with a shopping list sorted by aisle. Every Sunday at 16:00.”</p><p className="mu" style={{ marginTop: 20 }}>Describe a job in plain words and choose what the worker may use. It is ready at once, for $0.08 a task.</p></div></section>
      <End signedIn={signedIn} free={free}>Give one<br />a task</End></div></Page>;
}
