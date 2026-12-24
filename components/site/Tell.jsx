'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SENTENCES, clean, wrong } from '@/lib/agents/watches';
import { PAGE, Room } from '../shared/House';
import { List } from './Launch';
import { End, Page, useNarrow } from './Site';

const CSS = `
.tmw{padding:clamp(56px,6.4vw,96px) 32px clamp(40px,4.6vw,68px)}.tmw .cho1{display:flex;flex-wrap:wrap;gap:7px}.tmw .cho1 button{min-height:46px;padding:0 16px;border:0;border-radius:4px;background:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.28);cursor:pointer;transition:background .2s}.tmw .cho1 button[aria-pressed=true]{background:#F0B48C;color:#1D130C;box-shadow:none;font-weight:600}@media (hover:hover){.tmw .cho1 button[aria-pressed=false]:hover{background:rgba(255,255,255,.1)}}
.fr .tmw .sen{font-size:clamp(34px,5vw,78px);line-height:1.22;letter-spacing:-.046em;font-weight:500;margin-top:clamp(30px,4vw,56px);max-width:15.5em;min-height:3.66em}.fr .sen input{display:inline-block;border:0;background:none;padding:0 .06em;font:inherit;font-family:News,Georgia,serif;font-style:italic;font-weight:340;letter-spacing:-.03em;font-size:1.05em;line-height:1.1;height:1.2em;color:#F0B48C;border-bottom:2px solid rgba(240,180,140,.55);border-radius:0;max-width:100%;vertical-align:baseline;transition:border-color .2s}.fr .sen input:focus{outline:none;border-color:#F0B48C;border-bottom-width:3px}.fr .sen input{width:var(--w)}@supports (field-sizing:content){.fr .sen input{width:auto;field-sizing:content;min-width:1.2em}}.sen input::placeholder{color:#F0B48C;opacity:.5}.sen input[aria-invalid=true]{border-color:#F0713C}
.gow{display:flex;flex-wrap:wrap;align-items:center;gap:16px 26px;margin-top:clamp(26px,3vw,44px)}.gow .pl{height:58px;padding:0 30px}.gow p{color:var(--mu)}.gow .er{color:#F3B392;flex-basis:100%}
@media (max-width:900px){.tmw{padding:44px 20px 40px}.fr .tmw .sen{font-size:clamp(32px,9.2vw,58px);min-height:0}.gow .pl{width:100%}}
`;
const parts = (id) => SENTENCES[id].say.filter((x) => typeof x !== 'string');

export function Tell({ first, signedIn, free }) {
  const [id, setId] = useState(first), [f, setF] = useState({}), [err, setErr] = useState(null), go = useRouter(), box = useRef(null), m = useNarrow(), s = SENTENCES[id];
  useEffect(() => { try { const x = JSON.parse(sessionStorage.getItem('tell') ?? 'null'); if (x) setF(x); } catch {} }, []);
  const put = (k, v) => { setErr(null); const n = { ...f, [k]: v }; setF(n); try { sessionStorage.setItem('tell', JSON.stringify(n)); } catch {} };
  const pick = (x) => { setId(x); setErr(null); history.replaceState(null, '', '?for=' + x); if (matchMedia('(pointer: fine)').matches) setTimeout(() => box.current?.querySelector('input')?.focus({ preventScroll: true })); };
  const send = (e) => {
    e.preventDefault();
    const bad = parts(id).find((b) => wrong(b, f[b.k]));
    if (bad) { setErr({ k: bad.k, say: wrong(bad, f[bad.k]) }); return box.current?.querySelector(`[name="${bad.k}"]`)?.focus(); }
    try { sessionStorage.setItem('ask', JSON.stringify({ w: 'monitor', text: s.ask(Object.fromEntries(parts(id).map((b) => [b.k, clean(b, f[b.k])]))) })); } catch {}
    go.push('/app');
  };
  // A blank is as wide as what stands in it.
  const wide = (b) => { const t = f[b.k] || b.ph; return `${Math.min(m ? 17 : 26, Math.max(2, t.length * .43 + .4))}em`; };
  return <Page signedIn={signedIn} free={free} at="/tell-me-when" css={CSS}>
    <section className="rl1 tmw"><div className="cho1" role="group" aria-label="What to watch">{Object.entries(SENTENCES).map(([k, x]) => <button key={k} type="button" aria-pressed={k === id} onClick={() => pick(k)}>{x.name}</button>)}</div>
      <form ref={box} onSubmit={send} noValidate><h1 className="sen">Tell me when {s.say.map((x) => typeof x === 'string' ? x : <input key={id + x.k} name={x.k} value={f[x.k] ?? ''} onChange={(e) => put(x.k, e.target.value)} placeholder={x.ph} aria-label={x.label} aria-invalid={err?.k === x.k} inputMode={x.is === 'number' ? 'decimal' : x.is === 'page' ? 'url' : 'text'} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={x.is === 'page' ? 600 : 90} style={{ '--w': wide(x) }} />)}.</h1>
        <div className="gow"><button className="pl">Start watching</button><p>$0.02 a day. {s.often} Switch it off any time.</p>{err && <p className="er" role="alert">{err.say}</p>}</div></form></section>
    <div className="bt"><Room id="monitor" eager ratio={m ? 1.06 : 2.6} fill={m ? .62 : .26} up={m ? .5 : .54} label="Web Monitor’s room"><svg {...PAGE}><path fill="#10141B" d="M0-20h320v220H0z" /><rect x="18" y="30" width="284" height="122" rx="4" fill="#2B2622" /><circle cx="37" cy="52" r="5" fill="#F0B48C" /><text x="50" y="57" fontSize="14" fill="#DCCFC5">Web Monitor, 02:10</text><foreignObject x="32" y="70" width="258" height="76"><p style={{ margin: 0, font: '500 18px/1.28 Schib,sans-serif', letterSpacing: '-.02em', color: '#F1F1EF' }}>{s.hears}</p></foreignObject></svg></Room></div>
    <div className="day"><section><div className="rl1 g2"><List t="How you hear" x={['In Telegram or Discord, once you connected one. It takes a minute, and works on every phone.', 'In your dashboard, always.', 'Only when it happens. No daily mail, no reminder that nothing changed.']} /><List t="What to know" x={['It looks once before it starts. If the page cannot be read, it says so at once and you pay nothing.', 'Some shops and ticket sites keep programs out. There is no way around that, and we do not try one.', 'It tells you. It does not buy, book or apply for you.']} /></div></section>
      <section className="bt"><div className="rl1 pd" style={{ paddingBlock: 34 }}><p className="lead" style={{ maxWidth: 720 }}>Not sure about a token yet? <Link className="u1" href="/check" style={{ color: 'var(--tx)' }}>Check it first</Link>, free and without a wallet.</p></div></section>
      <div className="bt"><End free={free} more="you sleep">We watch while</End></div></div>
  </Page>;
}
