'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BEST_MICROS, nextRun, isLater } from '@/lib/agents/workers';
import { Ic, P, api, enterFirst } from '../shared/bits';
import { Seal } from '../shared/Seal';
import { Ways } from './Ways';
import { Every, When, clock, host, spoken, usd, when, workerOf, zone } from './words';

/** The five quieter pages of the dashboard: Schedule, Apps, Memory, Account, and the styles Computer shares with them. */
export const ROOMS_CSS = `
.pg .ld{color:var(--mu);margin-top:12px;max-width:600px;font-size:18px}.pg h2.bg{font-size:clamp(26px,2.5vw,34px);letter-spacing:-.026em;line-height:1.12;margin:76px 0 18px}
.wkk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));margin-top:44px;border-top:1px solid var(--ln);border-bottom:1px solid var(--ln)}.wkk>div{padding:16px 10px 18px 14px;min-height:204px;box-sizing:border-box;border-left:1px solid var(--ln);min-width:0}.wkk>div:first-child{border-left:0;padding-left:0}.wkk b{display:block;font-weight:440;font-size:38px;line-height:1;letter-spacing:-.045em;margin:3px 0 16px}.wkk .now b,.wkk .now .mu{color:var(--hot)}
.wkk a{display:block;text-decoration:none;font-size:15px;line-height:1.3;margin-top:12px;border-radius:4px}.wkk a .t{display:flex;align-items:center;gap:7px;color:var(--sf);margin-bottom:4px}.wkk a .n{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;overflow-wrap:break-word}
.jb{display:grid;grid-template-columns:44px minmax(0,1fr) auto auto auto;gap:0 20px;align-items:center;padding:20px 0;border-top:1px solid var(--ln)}.jb:last-child{border-bottom:1px solid var(--ln)}.jb .ti{display:block;font-size:20px;letter-spacing:-.012em;line-height:1.28;text-decoration:none;overflow-wrap:anywhere}.jb .va{font-size:clamp(26px,2.7vw,38px);letter-spacing:-.035em;line-height:1;white-space:nowrap;text-align:right}.jb.of .ti,.jb.of .va{color:var(--mu)}.jb .re{grid-column:2/-1;padding-top:14px}
.sg{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:0 20px;align-items:center;padding:24px 0;border-top:1px solid var(--ln);text-decoration:none;width:100%;background:none;border-width:1px 0 0;border-style:solid;border-color:var(--ln);color:var(--tx);text-align:left;font-size:16px;cursor:pointer;box-sizing:border-box}.sg:last-child{border-bottom-width:1px}.sg .q{display:block;font-size:clamp(20px,2vw,26px);line-height:1.22;letter-spacing:-.02em;text-wrap:balance}
.ap{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:0 24px;align-items:center;padding:24px 0;border-top:1px solid var(--ln)}.ap:last-child{border-bottom:1px solid var(--ln)}.ap .ic{display:grid;place-items:center;width:64px;height:64px;border-radius:4px;background:#fff}.ap h3{font-size:24px;font-weight:480;letter-spacing:-.022em;line-height:1.15}.ap .ac{display:flex;align-items:center;gap:16px}
.pock{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:clamp(32px,5vw,72px);align-items:center}.cht{background:#0E1116;border-radius:4px;padding:22px 18px 20px;display:grid;gap:9px;font-size:15px;line-height:1.4}.cht p{border-radius:15px 15px 15px 4px;background:#222833;padding:10px 13px;max-width:88%;justify-self:start}.cht p.i{background:#3D5C86;color:#fff;border-radius:15px 15px 4px 15px;justify-self:end}.cht .k{display:grid;grid-template-columns:1fr 1fr;gap:6px;width:88%}.cht .k span{background:#2C3441;border-radius:4px;text-align:center;padding:8px 0}
.mem{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 14px;align-items:start;border-top:1px solid var(--ln);padding:18px 0}.mem:last-child{border-bottom:1px solid var(--ln)}.mem textarea,.addm textarea{display:block;width:100%;box-sizing:border-box;resize:none;overflow:hidden;border:0;background:none;color:var(--tx);font-size:clamp(21px,2vw,27px);line-height:1.28;letter-spacing:-.02em;padding:4px 0;border-radius:4px;min-height:42px}.addm{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;align-items:end;margin-top:44px;padding-bottom:14px;border-bottom:2px solid var(--tx)}.addm textarea:focus{outline:none}.addm:focus-within{border-color:var(--hot)}
.nm{display:flex;align-items:flex-end;gap:16px;border-bottom:2px solid var(--ln);max-width:640px;margin-top:6px;padding-bottom:10px}.nm:focus-within{border-color:var(--hot)}.nm input{flex:1;min-width:0;border:0;background:none;color:var(--tx);font-size:clamp(46px,6.4vw,84px);line-height:1.08;letter-spacing:-.05em;font-weight:440;padding:0;outline:none}
.pg .sect h2{font-size:clamp(24px,2.1vw,29px);letter-spacing:-.024em;line-height:1.15}.sect:first-of-type{margin-top:64px}
.scr{position:relative;border-radius:4px;overflow:hidden;margin-top:40px;height:clamp(400px,42vw,520px);background:#0B0E13;display:flex;flex-direction:column;justify-content:flex-end}.scr>picture>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 38%;filter:brightness(.78);transition:filter 1.6s}.scr.up>picture>img{filter:brightness(1.25)}.scr::after{content:'';position:absolute;inset:18% 0 0;background:linear-gradient(rgba(18,21,27,0),rgba(18,21,27,.93) 58%)}.scr .on{position:relative;z-index:1;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:20px 32px;padding:clamp(22px,3.4vw,42px)}.scr .st{font-size:clamp(46px,7vw,92px);line-height:.94;letter-spacing:-.05em;font-weight:440;color:#fff}
.fx{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:30px}.fx>div{padding-right:22px}.fx b{display:block;font-weight:440;font-size:clamp(28px,3vw,42px);letter-spacing:-.04em;line-height:1.1}.has{display:grid;grid-template-columns:minmax(120px,.5fr) minmax(0,1fr);gap:4px 32px;padding:17px 0;border-top:1px solid var(--ln)}.has:last-child{border-bottom:1px solid var(--ln)}.has span:first-child{font-size:20px;letter-spacing:-.012em}
@media (max-width:900px){.pg h2.bg{margin:56px 0 14px}.pg .ld{font-size:17px}
.wkk{grid-template-columns:minmax(0,1fr);margin-top:32px}.wkk>div,.wkk>div:first-child{display:grid;grid-template-columns:76px minmax(0,1fr);gap:0 14px;min-height:0;border-left:0;border-top:1px solid var(--ln);padding:12px 0}.wkk>div:first-child{border-top:0}.wkk .dt{display:flex;align-items:baseline;gap:8px}.wkk .dt .mu{order:2}.wkk b{font-size:25px;margin:0}.wkk .ev{min-width:0}.wkk a{margin:3px 0 0;padding-bottom:5px;font-size:16px}
.jb{grid-template-columns:30px minmax(0,1fr) auto;gap:0 14px}.jb .va{grid-column:2;grid-row:2;text-align:left;margin-top:12px;font-size:32px}.jb .op{grid-column:2/-1;margin-top:12px;justify-self:start}.jb .sw{grid-column:3;grid-row:1;align-self:start;margin-top:3px}.jb>svg,.sg>svg{height:auto;align-self:start;margin-top:3px}.has{grid-template-columns:minmax(0,1fr)}
.sg{grid-template-columns:30px minmax(0,1fr);gap:0 14px;align-items:start}.sg .go{display:none}
.ap{grid-template-columns:52px minmax(0,1fr) auto;gap:0 15px}.ap .ic{width:52px;height:52px;border-radius:4px}.ap h3{font-size:21px}.ap.li{align-items:start}.ap.li .ac{grid-column:2/-1;margin-top:14px;width:100%;justify-content:space-between}
.nm{flex-wrap:wrap}.nm input{flex:1 1 100%;font-size:42px}.pock{grid-template-columns:minmax(0,1fr)}.cht{max-width:330px}.sect:first-of-type{margin-top:48px}
.fx{grid-template-columns:minmax(0,1fr);gap:18px}.fx>div{display:grid;grid-template-columns:96px minmax(0,1fr);align-items:baseline;gap:14px}.fx b{font-size:30px}.scr{height:430px;border-radius:4px}.scr .btn{width:100%}}
`;
const small = { height: 40, padding: '0 16px', fontSize: 15 };

const START = [
  ['researcher', 'week', 'What happened in electric cars this week? Give me the five things that matter, with sources.', 'Every Monday, the week in your field'],
  ['monitor', '', 'Tell me when ETH moves more than 5%.', 'A message the moment a price moves'],
  isLater('assistant') || isLater('google') ? ['chain', 'week', 'What changed for USDG on Robinhood Chain: who holds the most, and how deep is its market?', 'Every Monday, a token you follow']
    : ['assistant', 'weekday', 'Look at my calendar for today and tell me what to prepare for each meeting.', 'Every weekday at 8, ready for your meetings'],
];
export function Schedule({ d, load, ready }) {
  const [err, setErr] = useState('');
  const [open, setOpen] = useState('');
  const change = async (id, o) => { setErr(''); try { await api('tasks/' + id, 'PATCH', o); await load(); } catch (e) { setErr(e.message); } };
  const none = !d.plans.length && !d.watches.length;
  // The coming week as the reader sees it, so it is drawn in the browser only.
  const days = Array.from({ length: 7 }, (_, i) => { if (!ready) return { runs: [] }; const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + i); return { x, runs: [] }; });
  if (ready) for (const p of d.plans) {
    if (!p.on) continue;
    const end = new Date(days[6].x); end.setDate(end.getDate() + 1);
    for (let t = Date.now(), n = 0; n < 7; n++) {
      t = nextRun(p.spec, p.tz ?? zone(), t);
      if (t >= end.getTime()) break;
      days.find((y) => y.x.toDateString() === new Date(t).toDateString())?.runs.push({ p, t });
    }
  }
  const runs = days.flatMap((y) => y.runs), watching = d.watches.filter((w) => w.on).length;
  const cost = runs.reduce((n, r) => n + (r.p.best ? BEST_MICROS : workerOf(d, r.p.worker).micros), 0) + watching * 7 * 20_000;
  return <div className="pg"><h1>Schedule</h1>
    <p className="ld">{none ? 'Work that starts by itself, while you do something else.' : !ready ? '\u00a0' : `${[runs.length && `${runs.length} ${runs.length === 1 ? 'task starts' : 'tasks start'} by ${runs.length === 1 ? 'itself' : 'themselves'}`, watching && `${watching} ${watching === 1 ? 'watch runs' : 'watches run'}`].filter(Boolean).join(' and ') || 'Nothing runs'} in the next seven days.${cost ? ` That costs about ${usd(cost)}.` : ''}`}</p>
    {err && <p className="err" role="alert" style={{ marginTop: 14 }}>{err}</p>}
    {none && <div style={{ marginTop: 40 }}>{START.map(([w, every, ask, sub]) => <Link key={w} className="sg nv" href={`/app?worker=${w}${every && '&every=' + every}&ask=${encodeURIComponent(ask)}`}><Seal id={w} size="100%" /><span><span className="q">{ask}</span><span className="mu" style={{ display: 'block', marginTop: 7 }}>{sub}</span></span><span className="go btn gh">Use this</span></Link>)}</div>}
    {d.plans.length > 0 && <><div className="wkk">{days.map((y, i) => <div key={i} className={i ? '' : 'now'}><div className="dt"><span className="mu">{y.x ? (i ? y.x.toLocaleDateString('en-US', { weekday: 'short' }) : 'Today') : '\u00a0'}</span><b className="num">{y.x?.getDate() ?? '\u00a0'}</b></div><div className="ev">{y.runs.sort((a, b) => a.t - b.t).map((r) => <Link key={r.p.id + r.t} href={'/app/t/' + r.p.id}><span className="t num"><Seal id={r.p.worker} size={15} />{clock(r.t)}</span><span className="n">{r.p.title}</span></Link>)}</div></div>)}</div>
      <h2 className="bg">Repeating tasks</h2><div>{d.plans.map((s) => <div key={s.id} className={'jb' + (s.on ? '' : ' of')}><Seal id={s.worker} size="100%" color={s.on ? undefined : '#667081'} /><span style={{ minWidth: 0 }}><Link className="ti" href={'/app/t/' + s.id}>{s.title}</Link><span className="mu" style={{ display: 'block', marginTop: 3 }}>{s.note ?? (s.on ? `${spoken(s.spec)[0].toUpperCase()}${spoken(s.spec).slice(1)}` : 'Off')}</span></span><span className="hide num" style={{ color: 'var(--sf)' }}>{usd(s.best ? BEST_MICROS : workerOf(d, s.worker).micros)} a time</span><span className="op"><button className="b btn gh" onClick={() => setOpen(open === s.id ? '' : s.id)} aria-expanded={open === s.id} style={small}>Change</button></span><button className="sw" role="switch" aria-checked={s.on} aria-label={s.title} onClick={() => change(s.id, { plan: true, on: !s.on })} />{open === s.id && <div className="re"><Retime spec={s.spec} save={async (spec) => { await change(s.id, { plan: true, repeat: spec, tz: zone() }); setOpen(''); }} /></div>}</div>)}</div></>}
    {d.watches.length > 0 && <><h2 className="bg">Watching</h2><p className="mu" style={{ marginTop: -8, marginBottom: 20 }}>Each costs $0.02 a day.</p><div>{d.watches.map((s) => <div key={s.id} className={'jb' + (s.on ? '' : ' of')}><Seal id="monitor" size="100%" color={s.on ? undefined : '#667081'} /><span style={{ minWidth: 0 }}><Link className="ti" href={'/app/t/' + s.id}>{s.title}</Link><span className="mu" style={{ display: 'block', marginTop: 3, overflowWrap: 'anywhere' }}>{s.kind === 'page' ? host(s.url) : s.what}{ready && s.on && `. Next look ${when(s.next).replace(/^Today, /, 'at ').replace(/^Tomorrow, /, 'tomorrow at ')}`}</span></span>{s.value ? <span className="va num">{s.value}</span> : <span className="hide" />}<span className="op"><Every w={s} set={(every) => change(s.id, { every })} /></span><button className="sw" role="switch" aria-checked={s.on} aria-label={s.title} onClick={() => change(s.id, { on: !s.on })} /></div>)}</div></>}
    {!none && <Link className="btn gh" href="/app" style={{ marginTop: 34 }}><Ic d={P.plus} size={17} />Schedule something else</Link>}</div>;
}
function Retime({ spec, save }) {
  const [v, set] = useState(spec);
  return <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 8 }}><When v={v} set={set} /><button className="b btn" onClick={() => save(v)} style={{ height: 40, fontSize: 15 }}>Save</button></span>;
}

/** What to say once an app is connected. */
const SAY = { gmail: 'Sort my inbox and draft the replies that cannot wait.', calendar: 'Find an hour with Sam on Thursday.', sheets: 'Add last week\u2019s sales to my sheet.', notion: 'Turn these notes into a page in Notion.', github: 'Which open issues have no answer yet?' };
export function Apps({ d }) {
  const [a, setA] = useState(null);
  const [note, setNote] = useState('');
  const [dc, setDc] = useState(null);
  const load = useCallback(() => api('apps').then(setA, (e) => setNote(e.message)), []);
  useEffect(() => {
    const n = new URLSearchParams(location.search).get('note');
    if (n) { setNote(n.slice(0, 200)); history.replaceState(null, '', '/app/apps'); }
    load();
    const f = () => document.hidden || load();
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [load]);
  // Somebody who comes for a chat app sees those first.
  const [there, setThere] = useState(false);
  useEffect(() => setThere(location.hash === '#pocket'), []);
  const act = async (m, b) => { setNote(''); try { return await api('apps', m, b); } catch (e) { setNote(e.message); } finally { load(); } };
  const tg = async () => { const r = await act('POST', { telegram: true }); if (r) location.href = r.url; };
  const row = (key, icon, n, sub, right, say) => <div key={key} className={'ap' + (say === null ? ' li' : '')}><span className="ic"><img src={`/a/${icon}.svg`} alt="" width="34" height="34" /></span><div style={{ minWidth: 0 }}><h3>{n}</h3><p className="mu" style={{ marginTop: 5, overflowWrap: 'anywhere' }}>{sub}</p>{say && <p style={{ marginTop: 5, color: 'var(--sf)' }}>“{say}”</p>}</div><div className="ac">{right}</div></div>;
  const open = a?.apps.filter((x) => x.ready || x.connected) ?? [], later = a?.apps.filter((x) => !x.ready && !x.connected) ?? [];
  const users = (id) => ['assistant', ...d.workers.filter((w) => w.uses.includes(id)).map((w) => 'my:' + w.id)];
  const cut = (k) => <button className="b btn gh" style={small} onClick={() => act('DELETE', { app: k })}>Disconnect</button>;
  const list = a && <>{open.length > 0 && <div style={{ marginTop: 44 }}>{open.map((x) => x.connected
        ? row(x.id, x.icon, x.name, x.on ? <>{x.can}{x.label && `. ${x.label}`}<span style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 9 }}>{users(x.id).slice(0, 5).map((u) => <Seal key={u} id={u} size={19} />)}<span className="cut">Used by {users(x.id).slice(0, 2).map((u) => workerOf(d, u).name).join(' and ')}{users(x.id).length > 2 && ` and ${users(x.id).length - 2} more`}</span></span></> : 'Off. No worker can open it.', <>{cut(x.id)}<button className="sw" role="switch" aria-checked={x.on} aria-label={x.name} onClick={() => act('PATCH', { app: x.id, on: !x.on })} /></>, null)
        : row(x.id, x.icon, x.name, x.can, <a className="b btn" style={small} href={'/api/connect?app=' + x.id} onClick={(e) => { if (!d.user.guest) return; e.preventDefault(); enterFirst('apps').then(() => { location.href = '/api/connect?app=' + x.id; }, () => {}); }}>Connect</a>, SAY[x.id]))}</div>}
      {later.length > 0 && <p className="mu" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 22px', marginTop: open.length ? 26 : 44, fontSize: 17 }}>Opening later{later.map((x) => <span key={x.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 9, color: 'var(--sf)' }}><span style={{ display: 'grid', placeItems: 'center', width: 30, height: 30, borderRadius: 4, background: '#fff' }}><img src={`/a/${x.icon}.svg`} alt="" width="17" height="17" /></span>{x.name}</span>)}</p>}</>;
  // While no app is open yet, Telegram and Discord come first: they are what a person can connect.
  const pocket = a && <><h2 className="bg" id="pocket" style={{ scrollMarginTop: 80 }}>Your workers in your pocket</h2>
      <div className="pock"><div>{row('tg', 'telegram', 'Telegram', a.telegram.linked ? 'Connected. Alerts and approvals reach you there.' : a.telegram.ready ? 'Send a task from your phone, get alerts and approve there.' : 'Opens later', a.telegram.linked ? cut('telegram') : a.telegram.ready && <button className="b btn" style={small} onClick={tg}>Connect</button>, a.telegram.linked ? null : undefined)}
        {row('dc', 'discord', 'Discord', a.discord.linked ? (a.discord.reach ? 'Connected. Alerts and approvals reach you there.' : 'Connected. Discord does not let us write to you first, so type /waiting there to see approvals.') : a.discord.ready ? 'Type /ask in any chat, with a file if you like, and approve there.' : 'Opens later', a.discord.linked ? cut('discord') : a.discord.ready && !dc && <button className="b btn" style={small} onClick={async () => setDc((await act('POST', { discord: true })) ?? null)}>Connect</button>, a.discord.linked ? null : undefined)}
        {dc && !a.discord.linked && <LinkDiscord dc={dc} load={load} close={() => setDc(null)} />}</div>
        <div className="cht" role="img" aria-label="Example of a chat: you ask for an hour with Sam, Assistant proposes a time, and you approve it with a button."><p className="i">Find an hour with Sam on Thursday</p><p>You are both free at 14:00. Should I invite Sam?</p><span className="k"><span>Approve</span><span>Reject</span></span><p>Done. The invitation is sent.</p></div></div></>;
  return <div className="pg"><h1>Apps</h1><p className="ld">Your workers read what you connect. Before they send or change anything, they ask you.</p>
    {note && <p role="status" className="ask" style={{ marginTop: 18 }}>{note}</p>}
    {a && (open.length > 0 && !there ? <>{list}{pocket}</> : <>{pocket}{list}</>)}
  </div>;
}
/** Two steps, because only the person themselves can add an app to their Discord account. */
function LinkDiscord({ dc, load, close }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => { const t = setInterval(() => document.hidden || load(), 4000); return () => clearInterval(t); }, [load]);
  const step = (n, title, right) => <li style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 13px' }}><span className="num" style={{ display: 'grid', placeItems: 'center', width: 26, height: 26, borderRadius: 4, background: 'var(--up)', fontSize: 14, flex: 'none' }}>{n}</span><span style={{ flex: '1 1 190px' }}>{title}</span>{right}</li>;
  return <div style={{ background: 'var(--pan)', borderRadius: 4, padding: '20px 20px 18px', margin: '2px 0 18px' }}><ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 16 }}>
    {step(1, 'Add Worvane to your Discord account', <a className="b btn" style={{ height: 40, fontSize: 15 }} href={dc.url} target="_blank" rel="noreferrer">Open Discord</a>)}
    {step(2, <>Type <b style={{ fontWeight: 500 }}>/connect</b> in any chat there, with this code</>, <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><code aria-label="Code" style={{ fontFamily: 'ui-monospace, monospace', fontSize: 18, letterSpacing: '0.06em' }}>{dc.code}</code><button className="b btn gh" style={{ height: 40, fontSize: 15 }} onClick={() => navigator.clipboard?.writeText(dc.code).then(() => { setCopied(true); setTimeout(setCopied, 1600, false); }, () => {})}>{copied ? 'Copied' : 'Copy'}</button></span>)}
  </ol><p className="mu sm" style={{ marginTop: 14 }}>The code works once, for 15 minutes. This page changes by itself. <button className="b" onClick={close} style={{ background: 'none', border: 0, padding: 0, color: 'var(--tx)', font: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>Cancel</button></p></div>;
}

const HINTS = ['Keep answers short, and start with the conclusion', 'Prices in US dollars', 'I live in Chicago', 'No meetings before 10 in the morning'];
/** A field that is as tall as its text. */
function Tall({ value, ...p }) {
  const r = useRef(null);
  useEffect(() => {
    const fit = () => { const e = r.current; if (e) { e.style.height = 'auto'; e.style.height = e.scrollHeight + 'px'; } };
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [value]);
  return <textarea ref={r} rows={1} maxLength={200} value={value} {...p} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); if (e.target.form) e.target.form.requestSubmit(); else e.target.blur(); } }} />;
}
export function Memory({ d, setD, load }) {
  const [line, setLine] = useState('');
  const [err, setErr] = useState('');
  const act = async (method, data) => { setErr(''); try { await api('memory', method, data); await load(); return true; } catch (e) { setErr(e.message); return false; } };
  const edit = (id, v) => setD({ ...d, memory: d.memory.map((m) => (m.id === id ? { ...m, line: v } : m)) });
  return <div className="pg"><h1>Memory</h1><p className="ld">Your workers read this before each task. When you tell one of them something that lasts, it adds a line here.</p>
    <form className="addm" onSubmit={async (e) => { e.preventDefault(); if (line.trim() && (await act('POST', { line: line.trim() }))) setLine(''); }}><Tall aria-label="New memory line" placeholder="What should they know about you?" value={line} onChange={(e) => setLine(e.target.value.replace(/\n/g, ' '))} /><button className="b btn" type="submit" disabled={!line.trim()}>Add</button></form>
    {err && <p className="err" role="alert" style={{ marginTop: 12 }}>{err}</p>}
    {d.memory.length > 0 ? <div style={{ marginTop: 34 }}>{d.memory.map((m) => <div key={m.id} className="mem"><Tall aria-label="Memory line" value={m.line} onChange={(e) => edit(m.id, e.target.value.replace(/\n/g, ' '))} onBlur={(e) => (e.target.value.trim() ? act('PATCH', { id: m.id, line: e.target.value }) : load())} /><button className="sq" aria-label={'Remove: ' + m.line} onClick={() => act('DELETE', { id: m.id })}><Ic d={P.x} size={19} /></button></div>)}</div>
      : <div style={{ marginTop: 34 }}><p className="mu" style={{ marginBottom: 14 }}>Nothing here yet. Some lines to start with:</p>{HINTS.map((t) => <button key={t} className="sg nv" style={{ gridTemplateColumns: 'minmax(0,1fr) auto', padding: '17px 0' }} onClick={() => act('POST', { line: t })}><span className="q" style={{ color: 'var(--sf)' }}>{t}</span><span style={{ color: 'var(--mu)', display: 'flex' }}><Ic d={P.plus} size={21} /></span></button>)}</div>}
    <p className="mu" style={{ marginTop: 26, maxWidth: 560 }}>Change a line by typing in it. Never put passwords or card numbers here, no worker needs them.</p></div>;
}

export function Account({ d, load, out }) {
  const [name, setName] = useState(d.user.name);
  const [note, setNote] = useState('');
  const [bad, setBad] = useState('');
  const [sure, setSure] = useState(null);
  const word = d.user.name || 'delete';
  return <div className="pg"><h1>Account</h1>
    <form style={{ marginTop: 44 }} onSubmit={async (e) => { e.preventDefault(); try { await api('me', 'PATCH', { name }); await load(); setNote('Saved.'); } catch (x) { setNote(x.message); } }}><label htmlFor="an" className="mu" style={{ fontSize: 18 }}>Your workers call you</label><div className="nm"><input id="an" maxLength={40} autoComplete="off" placeholder="Your name" value={name} onChange={(e) => { setName(e.target.value); setNote(''); }} />{name !== d.user.name && <button className="b btn" type="submit" disabled={!name.trim()} style={{ marginBottom: 8 }}>Save</button>}</div><p role="status" className="mu" style={{ minHeight: 24, marginTop: 8, marginBottom: -24 }}>{note}</p></form>
    <Ways load={load} />
    <section className="card sect"><div><h2 style={{ marginBottom: 6 }}>Sign out</h2><p className="mu">Lost a phone, or used someone else’s computer? Sign out everywhere at once.</p></div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, alignContent: 'start' }}><button className="b btn gh" type="button" onClick={() => out(false)}><Ic d={P.out} />Sign out here</button><button className="b btn gh" type="button" onClick={() => out(true)}>On every device</button></div></section>
    <section className="card sect" style={{ borderBottom: '1px solid var(--ln)' }}><div><h2 style={{ marginBottom: 6 }}>Delete account</h2><p className="mu">Your tasks, files, memory, connected apps and the {usd(d.balance)} on your balance are gone at once. This cannot be undone.{d.balance > 0 && <> You can <Link href="/app/balance">take your money out</Link> first.</>}</p></div>
      <div>{sure === null ? <button className="b btn gh" onClick={() => setSure('')}>Delete my account</button>
        : <form onSubmit={async (e) => { e.preventDefault(); setBad(''); try { await api('me', 'DELETE', { name: sure }); location.href = '/'; } catch (x) { setBad(x.message); } }}><label htmlFor="dn" style={{ display: 'block', marginBottom: 7 }}>Type "{word}" to delete everything</label><div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}><input id="dn" className="in" autoComplete="off" value={sure} onChange={(e) => setSure(e.target.value)} style={{ flex: '1 1 200px', width: 'auto' }} /><button className="b btn" type="submit" disabled={sure !== word} style={{ height: 48 }}>Delete</button><button className="b btn gh" type="button" onClick={() => setSure(null)} style={{ height: 48 }}>Keep it</button></div>{bad && <p className="err" role="alert" style={{ marginTop: 10 }}>{bad}</p>}</form>}</div></section>
    <p className="mu" style={{ marginTop: 26, display: 'flex', flexWrap: 'wrap', gap: '0 22px' }}>{['Terms', 'Privacy', 'Help'].map((n) => <Link key={n} href={'/' + n.toLowerCase()} style={{ padding: '10px 0' }}>{n}</Link>)}</p>
  </div>;
}
