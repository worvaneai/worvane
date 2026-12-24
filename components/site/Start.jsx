'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FORMS, PACKAGES, priceOf } from '@/lib/agents/packages';
import { FORM_CSS, List, Side } from './Launch';
import { End, Page } from './Site';

const CSS = `
.fr .opt{color:var(--mu);font-size:16px;margin-top:4px}
.oth a{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr) auto;gap:6px 32px;align-items:baseline;border-top:1px solid var(--ln);padding:22px 32px;transition:padding .3s cubic-bezier(.2,.7,.2,1),background .3s}.oth b{font-weight:500;font-size:clamp(22px,2vw,30px);letter-spacing:-.036em;line-height:1.15}.oth span{color:var(--mu)}.oth .p9{color:var(--tx);font-size:19px}@media (hover:hover){.oth a:hover{padding-left:46px;background:color-mix(in srgb,var(--tx) 5%,transparent)}}
@media (max-width:900px){.oth a{grid-template-columns:minmax(0,1fr) auto;padding:19px 20px}.oth a>:nth-child(2){grid-column:1/-1;grid-row:2}}`;
/** All packages as one list, with what each comes to. */
const Forms = ({ not }) => <div className="oth">{FORMS.filter(([h]) => h !== not).map(([h, n, s]) => <Link key={h} href={h}><b>{n}</b><span>{s}</span><span className="p9">{priceOf(h)}</span></Link>)}</div>;

export function Start({ id, signedIn, free }) {
  const p = PACKAGES[id], first = Object.fromEntries([...p.fields.map((x) => [x.k, '']), ...(p.choose ? [[p.choose.k, Object.keys(p.choose.of)[0]]] : [])]);
  const [f, setF] = useState(first), [off, setOff] = useState([]), [miss, setMiss] = useState(false), go = useRouter(), form = useRef(null), typed = useRef(false);
  const plan = p.plan(f), short = p.fields.find((x) => x.need && (f[x.k] ?? '').trim().length < x.need), name = (f[p.key] ?? '').trim();
  const put = (k, v) => { typed.current = true; setF((o) => ({ ...o, [k]: v })); };
  // What was typed is still there after a reload, in this tab only.
  useEffect(() => { try { const x = JSON.parse(sessionStorage.getItem('start-' + id) ?? 'null'); if (x) setF((o) => ({ ...o, ...x })); } catch {} }, [id]);
  useEffect(() => { try { if (typed.current) sessionStorage.setItem('start-' + id, JSON.stringify(f)); } catch {} }, [f, id]);
  const send = (e) => {
    e?.preventDefault();
    if (short) { setMiss(true); const el = form.current?.elements[short.k]; el?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return el?.focus({ preventScroll: true }); }
    try { sessionStorage.setItem('ask', JSON.stringify({ w: 'team', text: plan.text, plan: { title: plan.title, parts: plan.parts.map((x, i) => ({ ...x, off: off.includes(i) })) } })); } catch {}
    go.push('/app');
  };
  return <Page signedIn={signedIn} free={free} at={'/start/' + id} css={FORM_CSS + CSS}>
    <section className="rl1 lh"><h1>{p.head[0]}<br /><span className="it">{p.head[1]}</span></h1><p className="lead">{p.lead}</p></section>
    <div className="day"><section className="bt"><div className="rl1 lf">
      <form ref={form} onSubmit={send} noValidate>
        {p.choose && <fieldset><legend>{p.choose.label}</legend><div className="cho">{Object.entries(p.choose.of).map(([k, n]) => <button key={k} type="button" aria-pressed={f[p.choose.k] === k} onClick={() => put(p.choose.k, k)}>{n}</button>)}</div></fieldset>}
        {p.fields.map((x) => { const T = x.area ? 'textarea' : 'input'; return <label key={x.k}><span>{x.label}{x.small && <small>{x.small}</small>}</span><T name={x.k} value={f[x.k]} onChange={(e) => put(x.k, e.target.value)} maxLength={x.max} autoComplete="off" placeholder={x.ph} aria-invalid={miss && !!x.need && f[x.k].trim().length < x.need} /></label>; })}
        {p.after && <p className="opt">{p.after}</p>}
      </form>
      <Side plan={plan} off={off} setOff={setOff} send={send} miss={miss && short && `${short.label.replace(/\?$/, '')}: this is needed first.`} head={name && name.length <= 60 ? <span className="it">{name}</span> : <>What you <span className="it">get</span></>} note={p.after ? 'You add your photos on the next page. Nothing starts before you press Start there.' : undefined} />
    </div></section></div>
    <div className="day"><section className="bt"><div className="rl1 g2"><List t="What you have at the end" x={p.get} /><List t="What it leaves to you" x={p.not} /></div></section>
      <section className="bt"><div className="rl1"><div className="ttl"><h2>Or start<br /><span className="it">something else</span></h2></div><Forms not={'/start/' + id} /></div></section>
      <div className="bt"><End free={free} more="tonight">Have it ready</End></div></div>
  </Page>;
}
export function Starts({ signedIn, free }) {
  return <Page signedIn={signedIn} free={free} at="/start" css={CSS}>
    <section className="rl1 lh hdx" style={{ display: 'block' }}><h1>One form,<br /><span className="it">one price</span></h1><p className="lead" style={{ marginTop: 26 }}>Things many people need, already planned. Fill in what you know, see the price, and leave out what you do not want.</p></section>
    <section className="bt"><div className="rl1"><Forms /></div></section>
    <div className="day"><section><div className="rl1 g3">{[['It is a team', 'Several workers do it, each with what the others made. The words on the site are the words you read.'], ['The price is the price', 'What is on the button is all you pay. A part that does not work out is paid back at once.'], ['It is yours', 'Files to keep, a site to put online or to host yourself. Change a word or a picture later, from $0.06.']].map(([h, x]) => <div key={h}><h3>{h}</h3><p>{x}</p></div>)}</div></section>
      <div className="bt"><End free={free} more="tonight">Have it ready</End></div></div>
  </Page>;
}
