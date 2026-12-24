'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CHANGE_MICROS, SHOT, TEAM, WORKERS, partMicros, readShot, shotMicros, teamMicros } from '@/lib/agents/workers';
import { Answer, Ic, Mark, P, api } from '../shared/bits';
import { Draw, PAGE } from '../shared/House';
import { Made, ShotPick, SiteView } from './Make';
import { XLogo, postUrl } from '../shared/Post';
import { Seal } from '../shared/Seal';
import { FileRow, stepText } from './steps';
import { usd } from './words';

export const TEAM_CSS = `
.thw{position:relative;overflow:hidden;background:#12151B;aspect-ratio:1536/606}.thw>.hs{margin-top:-10.6%}.thw .lit{transition-duration:1.4s}
.tmr{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;background:radial-gradient(circle at 18% 42%,#fff 0 .8px,transparent 1.3px),radial-gradient(circle at 71% 31%,#fff 0 1px,transparent 1.5px),radial-gradient(circle at 44% 55%,#C3C8D1 0 .8px,transparent 1.3px),radial-gradient(circle at 88% 49%,#C3C8D1 0 .9px,transparent 1.4px),radial-gradient(circle at 8% 26%,#C3C8D1 0 .8px,transparent 1.3px),radial-gradient(circle at 57% 21%,#fff 0 .8px,transparent 1.3px),radial-gradient(circle at 31% 33%,#C3C8D1 0 .9px,transparent 1.4px)}.tmr .thw{aspect-ratio:auto;background:none;margin-inline:-1px}.tmr .thw>.hs{margin-top:0}.tmr .thw>.hs>img{-webkit-mask-image:linear-gradient(transparent,#000 22%);mask-image:linear-gradient(transparent,#000 22%)}.tmr p{padding:clamp(28px,3vw,44px) 40px 0;font-size:clamp(25px,2.3vw,36px);line-height:1.14;max-width:15em;color:#F4EFE9}
.pn{border-top:1px solid var(--ln);margin-top:16px}.pn>div{display:grid;grid-template-columns:22px minmax(0,1fr) auto 42px;gap:0 14px;align-items:center;min-height:62px;border-bottom:1px solid var(--ln);line-height:1.36;transition:opacity .2s}.pn>div[data-off=true]>:not(.sw){opacity:.42}
.tmv{max-width:1080px;margin:0 auto;padding:clamp(30px,4vw,56px) 40px 88px;box-sizing:border-box}.tmv .hd2{display:flex;justify-content:space-between;align-items:flex-end;gap:20px 40px;flex-wrap:wrap}.tmv .hd2 h2{font-size:clamp(38px,4.6vw,66px)!important;letter-spacing:-.05em!important;line-height:1!important;margin:0!important}
.tmv section{margin-top:clamp(44px,5vw,68px)}.tmv h2{font-weight:500;letter-spacing:-.036em;font-size:26px;line-height:1.2;margin-bottom:18px}.tmv .rd{font-size:clamp(19px,1.6vw,22px);line-height:1.5;max-width:760px;margin-top:22px}.tmv .rd .ans{line-height:inherit}
.who{border-top:1px solid var(--ln)}.who details,.who>div{border-bottom:1px solid var(--ln)}.who summary,.who>div{display:grid;grid-template-columns:30px minmax(0,1fr) auto 64px;gap:0 18px;align-items:center;min-height:72px;line-height:1.38}.who summary:hover{background:var(--up)}.who .st{color:var(--mu);font-size:15px;text-align:right}.who .in2{padding:4px 0 30px 48px;max-width:760px}
.pcs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px 20px;align-items:start}.pcs>div:first-child:nth-last-child(odd){grid-column:1/-1}.pcs .made{max-height:none;border-radius:4px}.pcs .made.vt{width:auto;max-width:100%;max-height:640px}
.shr{background:var(--pan);border-radius:4px;padding:20px 22px;display:flex;flex-wrap:wrap;align-items:center;gap:14px 22px}.shr .tx{flex:1 1 260px;min-width:0;line-height:1.45}
.nxt{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:0 40px}.nxt a{display:flex;gap:16px;align-items:flex-start;border-top:1px solid var(--ln);padding:18px 0;text-decoration:none;line-height:1.38}
.whp{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
@media (max-width:900px){.tmr{position:static;display:block}.tmr .thw{aspect-ratio:1536/700}.tmr .thw>.hs{margin-top:-7%}.tmr p{display:none}.thw{aspect-ratio:1536/700}.thw>.hs{margin-top:-7%}.hm .rmv.tm{height:auto}.tmv{padding:28px 20px 64px}.who summary,.who>div{grid-template-columns:24px minmax(0,1fr) auto;gap:0 14px}.who .no2{display:none}.who .in2{padding-left:0}.pcs{grid-template-columns:minmax(0,1fr)}.pn>div{gap:0 12px}}
@keyframes ld{0%{transform:translateX(-100%)}100%{transform:translateX(320%)}}.ldg{animation:ld 1.6s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.ldg{animation:none}}
`;
const VIDEO = /\.mp4$/i;
const name = (id) => WORKERS[id].name;
const what = (p) => { if (p.who !== 'studio') return name(p.who); const s = readShot(p.shot); return `Studio, ${s.kind === 'video' ? `a video of ${s.seconds} seconds` : 'a picture'}${s.shape === 'tall' ? ' for phones' : ''}`; };
const took = (s) => (s < 1.5 ? 'a second' : s < 90 ? `${Math.round(s)} seconds` : `${Math.round(s / 60)} minutes`);

/** The house from the front, with the lamps of the team. */
export const TeamHouse = ({ lit, screens = {} }) => <div className="thw"><Draw cls="only" lit={lit} screens={screens} /></div>;
/** What is on a screen while its worker is busy. */
const Busy = () => <svg {...PAGE}><path fill="#10141B" d="M0-20h320v220H0z" /><path fill="#2A313D" d="M40 82h240v12H40z" /><svg x="40" y="82" width="240" height="12"><path className="ldg" fill="#F0B48C" d="M0 0h76v12H0z" /></svg></svg>;
const Words = () => <svg {...PAGE}><path fill="#fff" d="M0-20h320v220H0z" /><path fill="#1A1F28" d="M40 26h150v16H40z" /><path fill="#B9C0CA" d="M40 60h240v9H40zM40 80h226v9H40zM40 100h236v9H40zM40 120h180v9H40zM40 146h210v9H40z" /></svg>;
const Pic = ({ src }) => <img src={src} alt="" />;

/** The plan before anything starts: who does what, and the price of it. Every line can be taken out. */
export function TeamPlan({ plan, set, busy }) {
  const flip = (i) => set({ ...plan, parts: plan.parts.map((p, k) => (k === i ? { ...p, off: !p.off } : p)) });
  return <div className="pn" role="group" aria-label="The plan">{plan.parts.map((p, i) => <div key={i} data-off={!!p.off}><Seal id={p.who} size={21} /><span style={{ minWidth: 0, padding: '9px 0' }}><span style={{ display: 'block', fontWeight: 500 }}>{p.title}</span><span className="mu sm">{what(p)}</span></span><span className="num">{usd(partMicros(p))}</span><button type="button" className="sw" role="switch" aria-checked={!p.off} aria-label={p.title} disabled={busy} onClick={() => flip(i)} /></div>)}</div>;
}
export const planOn = (plan) => plan.parts.filter((p) => !p.off).map(({ off, ...p }) => p); // eslint-disable-line no-unused-vars
export const planPrice = (plan) => teamMicros(planOn(plan));

/** A link that shows a finished task to anyone. */
export function ShareBox({ task, share, site, title, reload }) {
  const [wait, setWait] = useState(''), [err, setErr] = useState(''), [ok, setOk] = useState(false);
  const act = async (what1, on) => { setErr(''); setWait(what1); try { await api('shares/' + task, 'PATCH', { on }); await reload(); } catch (e) { setErr(e.message); } setWait(''); };
  const link = share && `${location.origin}/r/${share.slug}`;
  return <div className="shr">
    {share?.blocked ? <span className="tx">This page was taken offline.<span className="mu" style={{ display: 'block' }}>{share.blocked}</span></span>
      : share ? <><span className="tx"><a href={link} target="_blank" rel="noopener" style={{ overflowWrap: 'anywhere' }}>{link.replace(/^https?:\/\//, '')}</a><span className="mu sm" style={{ display: 'block' }}>{share.newer ? 'Your latest work is not on it yet.' : 'Anyone with the link can open it.'}</span></span>
        {share.newer && <button className="b btn sm2" disabled={!!wait} onClick={() => act('more', true)}>{wait === 'more' ? 'Checking' : 'Add the latest'}</button>}
        {!share.newer && <a className="b btn gh sm2" style={{ gap: 8 }} href={postUrl(`${title ? title + '\n\n' : ''}I gave this to an AI worker on Worvane:`, link)} target="_blank" rel="noopener"><XLogo size={13} />Post on X</a>}
        <button className="b btn gh sm2" onClick={() => navigator.clipboard?.writeText(link).then(() => { setOk(true); setTimeout(setOk, 1800, false); }, () => {})}>{ok ? 'Copied' : 'Copy link'}</button><button className="b btn gh sm2" disabled={!!wait} onClick={() => act('off', false)}>Stop sharing</button></>
      : <><span className="tx">Show it to someone<span className="mu sm" style={{ display: 'block' }}>One link with your request and the result{site ? ', and your site goes online with it' : ''}. Your name and the files you added are not on it.</span></span><button className="b btn sm2" disabled={!!wait} onClick={() => act('on', true)}>{wait ? 'Checking the page' : 'Make a link'}</button></>}
    {err && <p className="err" role="alert" style={{ width: '100%' }}>{err}</p>}
  </div>;
}

const Steps = ({ list, on }) => list.map((s, i) => { const now = s.state === 'start' && on; return <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '4px 0', color: now ? 'var(--tx)' : 'var(--sf)' }}><span style={{ marginTop: 4, display: 'flex', color: s.state === 'done' ? '#93CDA7' : s.state === 'failed' ? 'var(--hot)' : 'var(--mu)' }}><Ic d={s.state === 'done' ? P.ok : s.state === 'failed' ? P.x : P.clock} size={17} w={2} /></span><span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{stepText(s, now)}</span></div>; });
/** Pictures and videos large, with their names and a way to save them. */
const Pictures = ({ files }) => <div className="pcs">{files.map((f) => <div key={f.id}><Made f={f} /><div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}><span className="cut" style={{ flex: 1 }}>{f.name.replace(/\.\w+$/, '')}</span><a className="sq" href={'/api/files/' + f.id} download aria-label={'Save ' + f.name}><Ic d={P.down} /></a></div></div>)}</div>;

/** One request, several workers: the house shows who is at work, and below it is what they made. */
export function TeamView({ t, id, act, pull, ready }) {
  const [first, ...later] = t.runs, busy = first.status === 'working', parts = first.team ?? [], last = t.runs.at(-1);
  const files = (p) => (p.files ?? []).map((x) => t.files.find((f) => f.id === x)).filter(Boolean);
  const at = (i) => first.steps.filter((s) => s?.part === i);
  const doing = parts.flatMap((p, i) => (p.state === 'doing' ? [{ p, i }] : [])), open = parts.find((p) => !p.state);
  const made = parts.flatMap(files), pictures = made.filter((f) => /\.(png|jpe?g|webp|mp4)$/i.test(f.name)), docs = made.filter((f) => !pictures.includes(f));
  const frame = t.frames.findLast((f) => f.run === first.id), still = pictures.findLast((f) => !VIDEO.test(f.name));
  const has = (who) => parts.some((p) => p.who === who && p.state === 'done'), works = (who) => doing.some(({ p }) => p.who === who);
  const screens = {
    researcher: frame ? <Pic src={`/api/tasks/${id}/frame/${frame.run}/${frame.n}`} /> : works('researcher') ? <Busy /> : undefined,
    chain: has('chain') ? <Words /> : works('chain') ? <Busy /> : undefined,
    writer: has('writer') ? <Words /> : works('writer') ? <Busy /> : undefined,
    studio: still ? <Pic src={`/api/files/${still.id}?show`} /> : works('studio') ? <Busy /> : undefined,
    builder: t.site ? <Pic src={`/s/~${t.site.token}/.look.jpg`} /> : works('builder') ? <Busy /> : undefined,
  };
  const lit = TEAM.filter((w) => has(w) || works(w));
  const names = [...new Set(doing.map(({ p }) => name(p.who)))];
  const step = doing.map(({ i }) => at(i).at(-1)).filter(Boolean).at(-1);
  const seconds = first.done_at && (new Date(first.done_at) - new Date(first.created_at)) / 1000;
  const head = busy ? (names.length ? `${names[0]} is at work` : parts.every((p) => p.state) ? 'Putting it together' : open ? `Next is ${name(open.who)}` : 'Getting started') : first.error ? 'Not finished' : 'It is ready';
  const list = <div className="who">{parts.map((p, i) => {
    const got = files(p), on = p.state === 'doing', steps = at(i), now = on && steps.at(-1);
    const row = <>{on ? <Mark size={25} turn color="#fff" /> : <Seal id={p.who} size={25} color={p.state === 'done' ? undefined : '#667081'} />}<span style={{ minWidth: 0, padding: '10px 0' }}><span style={{ display: 'block', fontWeight: 500 }}>{p.title}</span><span className="mu sm cut" style={{ display: 'block' }}>{now ? stepText(now, now.state === 'start') : what(p)}</span></span><span className="st">{p.state === 'done' ? (p.ms ? took(p.ms / 1000) : 'Done') : p.state === 'failed' ? 'Paid back' : on ? 'At work' : ''}</span><span className="num no2" style={{ textAlign: 'right' }}>{usd(partMicros(p))}</span></>;
    if (!p.state) return <div key={i}>{row}</div>;
    return <details key={i}><summary>{row}</summary><div className="in2">{p.who === 'studio' ? <>{p.state === 'failed' && <p>{p.note || 'It could not be made.'}</p>}{got.length > 0 && <div style={{ maxWidth: 460, marginBottom: 14 }}><Made f={got[0]} /></div>}{p.state === 'done' && p.note && <p className="mu">{p.note}</p>}</> : p.note ? <Answer text={p.note} /> : null}{steps.length > 0 && <div style={{ marginTop: p.note ? 20 : 0 }}><Steps list={steps} on={busy} /></div>}</div></details>;
  })}</div>;
  return <>
    <TeamHouse lit={lit} screens={screens} />
    <div className="tmv">
      <div className="hd2"><h2 role="status">{head}</h2><span className="mu">{busy ? 'You can close this page. The work goes on.' : seconds ? `${took(seconds)}, ${usd(first.price - parts.filter((p) => p.state === 'failed').reduce((n, p) => n + partMicros(p), 0))}` : ''}</span></div>
      {busy && <p className="mu" style={{ marginTop: 14, minHeight: 24 }}>{step ? stepText(step, step.state === 'start') : open ? 'It starts within a minute.' : 'One moment'}</p>}
      {first.error && <p className="ask" style={{ marginTop: 22 }}>{first.error}</p>}
      {!busy && !first.error && <div className="rd"><Answer text={first.answer} /></div>}
      {!busy && !first.error && <section style={{ marginTop: 30 }}><ShareBox task={id} title={t.title} share={t.share} site={!!t.site && t.site.live === null} reload={pull} /></section>}
      {busy && <section style={{ marginTop: 34 }}>{list}<details style={{ marginTop: 26 }}><summary className="mu" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Your request</summary><p style={{ marginTop: 12, whiteSpace: 'pre-wrap', maxWidth: 760, overflowWrap: 'anywhere' }}>{first.ask}</p></details></section>}
      {t.site && <section><div className="pane" style={{ height: 'min(760px, 86vh)', borderRadius: 4 }}><SiteView task={id} site={t.site} busy={t.status === 'working'} reload={pull} /></div></section>}
      {pictures.length > 0 && !busy && <section><h2>{pictures.every((f) => VIDEO.test(f.name)) ? 'Video' : pictures.some((f) => VIDEO.test(f.name)) ? 'Pictures and video' : pictures.length > 1 ? 'Pictures' : 'Picture'}</h2><Pictures files={pictures} /></section>}
      {docs.length > 0 && !busy && <section><h2>Documents</h2><div style={{ display: 'grid', gap: 8 }}>{docs.map((f) => <FileRow key={f.id} f={f} />)}</div></section>}
      {!busy && <section><h2>Who did what</h2>{list}<details style={{ marginTop: 22 }}><summary className="mu" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Your request</summary><p style={{ marginTop: 12, whiteSpace: 'pre-wrap', maxWidth: 760, overflowWrap: 'anywhere' }}>{first.ask}</p></details></section>}
      {later.length > 0 && <section style={{ display: 'grid', gap: 30 }}><h2 style={{ margin: 0 }}>After that</h2>{later.map((r) => <div key={r.id} style={{ borderTop: '1px solid var(--ln)', paddingTop: 20, maxWidth: 760, display: 'grid', gap: 12 }}><p style={{ fontWeight: 500, display: 'flex', gap: 14, overflowWrap: 'anywhere' }}><Seal id={r.who} size={22} /><span style={{ minWidth: 0 }}>{r.ask}</span></p>{r.status === 'working' && <div aria-live="polite"><Steps list={r.steps.filter(Boolean)} on />{!r.steps.some((s) => s?.state === 'start') && <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '5px 0' }}><Mark size={17} turn />{r.steps.length ? 'Thinking' : 'Getting started'}</div>}</div>}{r.answer && !r.error && <Answer text={r.answer} />}{r.error && <p className="ask">{r.error}</p>}{t.files.filter((x) => x.run === r.id && x.made).map((x) => (/\.(png|jpe?g|webp|mp4)$/i.test(x.name) ? <Pictures key={x.id} files={[x]} /> : <FileRow key={x.id} f={x} />))}</div>)}</section>}
      {!busy && !first.error && last === first && first.next?.length > 0 && <section><h2>What could come next</h2><div className="nxt">{first.next.map((x) => <Link key={x.ask} className="nv" href={`/app?worker=${x.worker}&ask=${encodeURIComponent(x.ask)}`}><Seal id={x.worker} size={25} /><span style={{ minWidth: 0 }}><span style={{ display: 'block', fontWeight: 500 }}>{x.title}</span><span className="mu sm">{name(x.worker)}, {usd(WORKERS[x.worker].micros)}{x.worker === 'monitor' ? ' a day' : ''}</span></span></Link>)}</div></section>}
      {!busy && !first.error && <Reply t={t} id={id} act={act} />}
    </div>
  </>;
}
/** The next message, to the one who should do it. */
function Reply({ t, id, act }) {
  const [who, setWho] = useState(t.site ? 'builder' : t.runs[0].team?.some((p) => p.who === 'chain') ? 'chain' : 'writer'), [msg, setMsg] = useState(''), [shot, setShot] = useState(SHOT), [wait, setWait] = useState(false), box = useRef(null);
  const busy = t.status === 'working' || wait, price = who === 'studio' ? shotMicros(shot) : who === 'builder' && t.site ? CHANGE_MICROS : WORKERS[who].micros;
  const send = async (e) => { e.preventDefault(); if (!msg.trim() || busy) return; setWait(true); if (await act(() => api('tasks/' + id, 'POST', { ask: msg, who, shot: who === 'studio' ? shot : undefined }))) setMsg(''); setWait(false); };
  useEffect(() => { if (t.site) setWho('builder'); }, [!!t.site]); // eslint-disable-line
  return <section><h2>Change something</h2><form onSubmit={send}><div className="whp">{TEAM.filter((w) => w !== 'chain' || who === 'chain' || t.runs[0].team?.some((p) => p.who === 'chain')).map((w) => <button key={w} type="button" className="b chip pk" aria-pressed={who === w} style={{ '--wc': '#F0B48C' }} onClick={() => { setWho(w); box.current?.focus(); }}><Seal id={w} size={17} color={who === w ? '#14171D' : undefined} />{name(w)}</button>)}</div>
    {who === 'studio' && <div className="whp"><ShotPick v={shot} set={setShot} /></div>}
    <div style={{ borderRadius: 4, background: 'var(--pan)', padding: 8, display: 'flex', alignItems: 'center', gap: 8 }}><input ref={box} aria-label={'Message to ' + name(who)} placeholder={busy ? 'At work' : who === 'builder' ? `Change the site, ${usd(price)}` : `Ask ${name(who)}, ${usd(price)}`} disabled={busy} maxLength={6000} value={msg} onChange={(e) => setMsg(e.target.value)} style={{ flex: 1, minWidth: 0, height: 40, border: 0, background: 'transparent', color: 'var(--tx)', fontSize: 16, padding: '0 12px' }} /><button className="b btn" type="submit" aria-label="Send" disabled={busy || !msg.trim()} style={{ width: 42, height: 42, padding: 0 }}><Ic d={P.up} w={2} /></button></div></form></section>;
}
