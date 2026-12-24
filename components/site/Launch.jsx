'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { EMPTY, KINDS, NETS, launchPlan } from '@/lib/agents/launch';
import { WORKERS, partMicros, readShot, teamMicros } from '@/lib/agents/workers';
import { Seal } from '../shared/Seal';
import { End, Page, PATH, usd } from './Site';

/** The form on the left, what comes out of it on the right. Used by all ready-made packages. */
export const FORM_CSS = `
.lh{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:end}.fr .lh>*{padding:clamp(72px,8vw,120px) 32px clamp(36px,4vw,60px)}.fr .lh>*+*{padding-top:0}
.lf{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}.lf>form{display:grid;gap:22px;padding:clamp(36px,4vw,60px) 32px clamp(44px,5vw,72px);align-content:start}
.lf label,.lf fieldset{display:block;border:0;margin:0;padding:0;min-width:0}.lf label>span,.lf legend{display:block;padding:0;font-weight:500;margin-bottom:9px}.lf small{font-weight:400;color:var(--mu);font-size:16px;margin-left:8px}
.fr .lf input,.fr .lf textarea{display:block;width:100%;border:0;border-radius:4px;background:#fff;box-shadow:inset 0 0 0 1px #CFD4DB;padding:14px 16px;font:inherit;font-size:18px;color:#1A1F28;transition:box-shadow .2s}.lf textarea{resize:none;min-height:104px;line-height:1.45}.fr .lf input:focus,.fr .lf textarea:focus{outline:none;box-shadow:inset 0 0 0 2px #A4552A}.lf ::placeholder{color:#77808E;opacity:1}
.cho{display:flex;flex-wrap:wrap;gap:7px}.cho button{display:inline-flex;align-items:center;gap:9px;min-height:46px;padding:0 15px;border:0;border-radius:4px;background:#fff;box-shadow:inset 0 0 0 1px #CFD4DB;cursor:pointer;transition:background .2s,box-shadow .2s}.cho button[aria-pressed=true]{background:#1A1F28;color:#fff;box-shadow:none}.cho img{border-radius:4px;margin-left:-5px}
.lp2{border-left:1px solid var(--ln);background:#E7EBEB}.lp2>div{position:sticky;top:64px;padding:clamp(36px,4vw,60px) 32px}.lp2 li{display:grid;grid-template-columns:24px minmax(0,1fr) auto 46px;gap:0 14px;align-items:center;min-height:68px;border-top:1px solid var(--ln);line-height:1.3;transition:opacity .2s}.lp2 li[data-off=true]>:not(button){opacity:.4}.lp2 li>span:nth-child(2){padding:9px 0}.lp2 li b{display:block;font-weight:500;letter-spacing:-.02em}.lp2 li span span{color:var(--mu);font-size:16px}
.swt{width:46px;height:28px;border:0;border-radius:99px;background:#A6AEB8;position:relative;cursor:pointer;padding:0;transition:background .2s}.swt::before{content:'';position:absolute;inset:-9px 0}.swt::after{content:'';position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s cubic-bezier(.2,.7,.2,1)}.swt[aria-checked=true]{background:#1A1F28}.swt[aria-checked=true]::after{transform:translateX(18px)}
.ltt{display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid var(--ln);padding-top:20px}.ltt b{font-weight:500;font-size:clamp(46px,4.6vw,68px);letter-spacing:-.06em;line-height:1}
.exs{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);border-top:1px solid var(--ln)}.exs figure{margin:0;position:relative;overflow:hidden;min-width:0}.exs img,.exs video{display:block;width:100%;height:100%;object-fit:cover}.exs figcaption{position:absolute;left:0;bottom:0;padding:10px 18px;background:#12151B;color:#F1F1EF}.exs .a1{aspect-ratio:16/9}.exs .a2{grid-row:1/3;grid-column:2;border-left:1px solid var(--ln);max-height:none}.exs .a2 img{position:absolute;inset:0;height:auto;object-fit:initial}.exs .a3{aspect-ratio:16/9;border-top:1px solid var(--ln)}
@media (max-width:900px){.lh{grid-template-columns:minmax(0,1fr)}.fr .lh>*{padding:72px 20px 16px}.fr .lh>*+*{padding:0 20px 34px}.lf{grid-template-columns:minmax(0,1fr)}.lf>form{padding:34px 20px 40px}.lp2{border-left:0;border-top:1px solid var(--ln)}.lp2>div{position:static;padding:34px 20px 40px}.exs{grid-template-columns:minmax(0,1fr)}.exs .a2{grid-column:1;grid-row:auto;border-left:0;border-top:1px solid var(--ln);aspect-ratio:1/1.1}}`;
export const List = ({ t, x }) => <div><h3>{t}</h3><ul className="ls">{x.map((y, i) => <li key={i}>{y}</li>)}</ul></div>;
const what = (p) => (p.who === 'studio' ? `Studio, ${readShot(p.shot).kind === 'video' ? 'four seconds with sound' : p.shot.shape}` : WORKERS[p.who].name);
const AFTER = [['chain', 'See it the way a buyer does', 'Who holds the most, how deep the pool is, and what your contract allows.', 'Who holds this token, and what are the risks? '], ['monitor', 'Hear when something moves', 'The price of the token, or a wallet. It writes to you in Telegram or Discord.', 'Tell me when this wallet moves: '], ['writer', 'Write the weekly update', 'Your notes in, a post out. What you did not say stays out.', 'Turn these notes into an update for my community: ']];

/** Who does what and what it costs. Every part can be left out. */
export function Side({ plan, off, setOff, send, miss, head, note = 'Nothing starts before you press Start in your dashboard. It takes about two minutes.' }) {
  const on = plan.parts.filter((_, i) => !off.includes(i));
  return <aside className="lp2" aria-label="What you get"><div><h2 style={{ fontSize: 'clamp(28px,2.6vw,40px)', letterSpacing: '-.044em', overflowWrap: 'anywhere' }}>{head}</h2>
    <ul style={{ marginTop: 24 }}>{plan.parts.map((p, i) => <li key={i} data-off={off.includes(i)}><Seal id={p.who} size={24} color="#1A1F28" /><span><b>{p.title}</b><span>{what(p)}</span></span><span>{usd(partMicros(p))}</span><button type="button" className="swt" role="switch" aria-checked={!off.includes(i)} aria-label={p.title} onClick={() => setOff(off.includes(i) ? off.filter((x) => x !== i) : [...off, i])} /></li>)}</ul>
    <div className="ltt"><span>All of it</span><b>{usd(teamMicros(on))}</b></div>
    <button className="pl dk" style={{ width: '100%', height: 58, marginTop: 24 }} onClick={send} disabled={!on.length}>Open the plan</button>
    <p role={miss ? 'alert' : undefined} className="mu" style={{ marginTop: 14, fontSize: 16, color: miss ? '#A3431B' : undefined }}>{miss || note}</p></div></aside>;
}

export function Launch({ signedIn, free }) {
  const [f, setF] = useState(EMPTY), [off, setOff] = useState([]), [miss, setMiss] = useState(false), go = useRouter(), film = useRef(null), first = useRef(null);
  const put = (k) => (e) => setF({ ...f, [k]: e.target.value }), plan = launchPlan(f), coin = f.kind === 'token' || f.kind === 'nft';
  // What was typed is still there after a reload.
  useEffect(() => { try { const x = JSON.parse(sessionStorage.getItem('launch') ?? 'null'); if (x) setF({ ...EMPTY, ...x }); } catch {} }, []);
  useEffect(() => { try { if (f !== EMPTY) sessionStorage.setItem('launch', JSON.stringify(f)); } catch {} }, [f]);
  useEffect(() => { const v = film.current, o = new IntersectionObserver(([e]) => { if (e.isIntersecting && !matchMedia('(prefers-reduced-motion:reduce)').matches) v.play().catch(() => {}); else v.pause(); }); o.observe(v); return () => o.disconnect(); }, []);
  const send = (e) => {
    e?.preventDefault();
    if (f.name.trim().length < 2 || f.what.trim().length < 12) { setMiss(true); first.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return (f.name.trim().length < 2 ? first.current : first.current?.form.elements.what)?.focus({ preventScroll: true }); }
    try { sessionStorage.setItem('ask', JSON.stringify({ w: 'team', text: plan.text, plan: { title: plan.title, parts: plan.parts.map((p, i) => ({ ...p, off: off.includes(i) })) } })); } catch {}
    go.push('/app');
  };
  const task = (w, text) => { try { sessionStorage.setItem('ask', JSON.stringify({ w, text })); } catch {} go.push('/app'); };
  return <Page signedIn={signedIn} free={free} at="/launch" css={FORM_CSS}>
    <section className="rl1 lh"><h1>Launch it<br /><span className="it">tonight</span></h1><p className="lead">Tell us about your project once. Four workers make the words, the pictures, the film, the posts and the site. You see the price first.</p></section>
    <div className="day"><section className="bt"><div className="rl1 lf">
      <form onSubmit={send} noValidate>
        <label><span>Name</span><input ref={first} name="name" value={f.name} onChange={put('name')} maxLength={40} autoComplete="off" placeholder="Night Ferry" aria-invalid={miss && f.name.trim().length < 2} /></label>
        <label><span>What is it, and for whom?</span><textarea name="what" value={f.what} onChange={put('what')} maxLength={500} placeholder="Two or three sentences, the way you would tell a friend." aria-invalid={miss && f.what.trim().length < 12} /></label>
        <fieldset><legend>Kind</legend><div className="cho">{Object.entries(KINDS).map(([k, n]) => <button key={k} type="button" aria-pressed={f.kind === k} onClick={() => setF({ ...f, kind: k })}>{n}</button>)}</div></fieldset>
        <fieldset><legend>Network</legend><div className="cho">{Object.entries(NETS).map(([k, n]) => <button key={k} type="button" aria-pressed={f.net === k} onClick={() => setF({ ...f, net: k })}>{k !== 'none' && <img src={`/a/net-${k}.svg`} alt="" width="24" height="24" />}{n}</button>)}</div></fieldset>
        {coin && <label><span>Contract address<small>if there is one</small></span><input value={f.address} onChange={put('address')} maxLength={60} autoComplete="off" spellCheck={false} placeholder="0x..." /></label>}
        <label><span>Links<small>optional</small></span><input value={f.links} onChange={put('links')} maxLength={300} autoComplete="off" placeholder="x.com/yourname, t.me/yourgroup" /></label>
        <label><span>The look<small>optional</small></span><input value={f.look} onChange={put('look')} maxLength={200} autoComplete="off" placeholder="Foggy harbor at night, deep blue and one warm lamp" /></label>
      </form>
      <Side plan={plan} off={off} setOff={setOff} send={send} miss={miss && (f.name.trim().length < 2 || f.what.trim().length < 12) && 'Add a name and a sentence or two about it first.'} head={f.name.trim() ? <>The launch of <span className="it">{f.name.trim()}</span></> : <>What you <span className="it">get</span></>} /></div></section></div>
    <section className="bt"><div className="rl1"><div className="ttl g2" style={{ gap: 0, alignItems: 'end' }}><h2 style={{ padding: 0 }}>What it made<br /><span className="it">for a coffee brand</span></h2><p className="lead" style={{ border: 0, padding: 0 }}>Night Ferry, for people who work nights. A real run from December 23, 2026: 82 seconds, $1.78.</p></div>
      <div className="exs"><figure className="a1"><img src="/a/crew/wide.webp" alt="A bag of coffee and a steaming mug on a wooden table at night" loading="lazy" /><figcaption>The picture</figcaption></figure><figure className="a2"><img src="/a/crew/site.webp" alt="The site for Night Ferry" loading="lazy" /><figcaption>The site</figcaption></figure><figure className="a3"><video ref={film} src="/a/crew/film.mp4" poster="/a/crew/film.webp" muted loop playsInline preload="none" /><figcaption>The film</figcaption></figure></div>
      <div className="bt pd" style={{ paddingBlock: 24 }}><Link className="u1" href="/r/launch-of-night-ferry-coffee-fca811">See everything they made</Link></div></div></section>
    <div className="day"><section className="bt"><div className="rl1 g2"><List t="What you have at the end" x={['A site at an address you choose, or as files to host yourself.', 'A picture for the banner, one for the profile and a film for the first post, yours to use.', 'Six posts for the first week, ready to copy.', 'A look at who else does this, with links.']} /><List t="What it leaves to you" x={['It does not create a token or a contract, and never touches your wallet.', 'It does not post for you. You copy, and you press send.', 'It makes no promises about a price, and invents no partners or numbers.', 'What is legal where you and your buyers live. A token can be a matter for a lawyer.']} /></div></section>
      <section className="bt"><div className="rl1"><div className="ttl"><h2>And the days<br /><span className="it">after</span></h2></div><div className="g3 bt">{AFTER.map(([id, h, p, t]) => <div key={id}><h3>{h}</h3><p>{p}</p><div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginTop: 22 }}><Link className="u1" href={'/workers/' + PATH[id]} onClick={(e) => { e.preventDefault(); task(id, t); }}>Ask {WORKERS[id].name}</Link><span>{usd(WORKERS[id].micros)}{id === 'monitor' && ' a day'}</span></div></div>)}</div></div></section>
      <div className="bt"><End free={free} more="tomorrow">Be out there</End></div></div>
  </Page>;
}
