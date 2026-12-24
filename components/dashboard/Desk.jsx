'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Ic, Mark, P, api } from '../shared/bits';
import { AGENTS, CPU_HOUR, SIZES, isAgent, isSize } from '@/lib/computers/machines';
import { LiveScreen } from './Computer';
import { Pic } from '../shared/House';

const Terminal = dynamic(() => import('./Terminal').then((m) => m.Terminal), { ssr: false });
const CSS = `
.szs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:1px solid var(--ln);border-radius:4px;overflow:hidden;margin-top:22px}.szs label{display:grid;gap:3px;align-content:start;padding:18px 20px 20px;cursor:pointer;position:relative;transition:background .2s}.szs label+label{border-left:1px solid var(--ln)}.szs input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}.szs label:has(:checked){background:var(--hot);color:var(--ink)}.szs label:has(:focus-visible){outline:2px solid #fff;outline-offset:-3px}.szs b{display:flex;justify-content:space-between;gap:10px;align-items:baseline;font-size:20px;font-weight:560;letter-spacing:-.025em}.szs b span{font-weight:450;font-size:17px;letter-spacing:0;white-space:nowrap}.szs i{font-style:normal;color:var(--sf);font-size:15px;line-height:1.4}.szs label:has(:checked) i{color:#4B3422}
.ags{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--ln)}.ags>*{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:2px 18px;align-items:start;text-align:left;padding:20px 20px 22px 0;border:0;border-bottom:1px solid var(--ln);background:none;color:var(--tx);font:inherit;min-width:0}.ags>*:nth-child(even){padding-left:22px;border-left:1px solid var(--ln)}.ags img{width:34px;height:34px;display:block;margin-top:2px}.ags b{font-weight:530;font-size:18px;letter-spacing:-.02em;display:flex;gap:9px;align-items:baseline}.ags b small{font-weight:400;font-size:15px;letter-spacing:0;color:var(--mu)}.ags p{margin:0;color:var(--sf);font-size:15px;line-height:1.42}.ags .nt{color:var(--mu);margin-top:5px}.ags .go{display:flex;gap:6px;align-self:center}.ags .go button{height:40px;padding:0 16px;font-size:15px}
.tbs button{display:flex;align-items:center;gap:8px;height:40px;padding:0 15px;border:0;border-radius:4px;flex:none;background:transparent;color:var(--sf);font-size:15px;cursor:pointer}.tbs button[aria-selected=true]{background:var(--up);color:#fff}.tbs img{width:17px;height:17px}
.lkb{border:0;background:none;padding:0;font:inherit;color:var(--tx);text-decoration:underline;text-underline-offset:4px;cursor:pointer}.ags b small{white-space:nowrap}.agh{margin:0 0 8px!important;font-size:clamp(32px,3.4vw,46px);font-weight:480;letter-spacing:-.042em;line-height:1.05}
@media (max-width:900px){.ags .go{grid-column:2/-1;margin-top:12px;justify-self:start}.szs{grid-template-columns:minmax(0,1fr)}.szs label+label{border-left:0;border-top:1px solid var(--ln)}.szs label{padding:14px 18px 16px}.ags{grid-template-columns:minmax(0,1fr)}.ags>*,.ags>*:nth-child(even){padding:18px 0 20px;border-left:0;grid-template-columns:34px minmax(0,1fr) auto;gap:2px 14px}.ags img{width:28px;height:28px}}`;
const logo = (id) => <img src={`/a/agents/${id}.svg`} alt="" />;
const what = (a) => <div style={{ minWidth: 0 }}><b>{a.name}<small>{a.by}</small></b><p>{a.does}</p><p className="nt">{a.first ? `The first start takes ${a.first}. ` : ''}Sign in with {a.account}.</p></div>;
const usd = (m) => '$' + (m / 1e6).toFixed(2);
const size = (n) => (n > 999_999 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1000)) + ' KB');

/** The user's own computer. */
export function Desk({ load: reload }) {
  const [c, setC] = useState(null);
  const [tab, setTab] = useState('');
  const [open, setOpen] = useState([]);
  const [size, setSize] = useState(null);
  const ask = useRef(null);
  const [err, setErr] = useState(null);
  const [sure, setSure] = useState(false);
  const pull = useCallback(() => api('computer').then(setC, (e) => setErr(e)), []);
  const moving = c && ['starting', 'stopping'].includes(c.status);
  useEffect(() => { pull(); }, [pull]);
  useEffect(() => {
    // From the page about computers: the size and the agent that were chosen there.
    const u = new URLSearchParams(location.search);
    if (isSize(u.get('size'))) setSize(u.get('size'));
    if (isAgent(u.get('open'))) ask.current = u.get('open');
    if (location.search) history.replaceState(null, '', location.pathname);
  }, []);
  const tabs = useRef(null);
  useEffect(() => { const t = tabs.current?.querySelector('[aria-selected=true]'); if (t) tabs.current.scrollTo({ left: t.offsetLeft - tabs.current.offsetLeft - 24, behavior: 'smooth' }); }, [tab]);
  const desk = c?.way?.desk, token = c?.way?.token;
  useEffect(() => {
    if (!desk) { setTab(''); setOpen([]); return; }
    // What still runs from last time comes back as a tab.
    let gone = false;
    const first = ask.current; ask.current = null;
    fetch(desk + '/stat', { headers: { 'x-token': token } }).then((r) => r.json(), () => ({})).then((s) => {
      if (gone) return;
      const on = (s.terms ?? []).filter(isAgent);
      if (first && !on.includes(first)) on.push(first);
      setOpen(on); setTab((t) => t || first || on[0] || 'agents');
    });
    return () => { gone = true; };
  }, [desk, token]);
  useEffect(() => {
    // Asking also tells the server that somebody is here.
    const t = setInterval(() => document.hidden || pull(), moving ? 2000 : 60_000);
    return () => clearInterval(t);
  }, [moving, pull]);
  const act = async (m, b) => { setErr(null); try { await api('computer', m, b); await pull(); reload(); } catch (e) { setErr(e); } };
  if (!c) return <div className="pg"><p className="mu" role="status">{err?.message ?? 'Loading'}</p></div>;
  const on = c.status === 'on';
  const pick = c.status === 'starting' ? c.size : size ?? c.size, box = SIZES[pick];
  const start = (id) => { setOpen((l) => (l.includes(id) ? l : [...l, id])); setTab(id); };
  const end = (id) => { setOpen((l) => l.filter((x) => x !== id)); fetch(desk + '/close?id=' + id, { method: 'POST', headers: { 'x-token': token } }).catch(() => {}); };
  const rate = `${usd(c.rate.hour)} an hour while it is on, plus ${usd(c.rate.cpuHour)} for each hour a processor works.`;
  const flip = (k, n, sub) => <div className="ln" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 0' }}><div style={{ flex: 1, minWidth: 0, lineHeight: 1.4 }}><div style={{ fontWeight: 500 }}>{n}</div><div className="mu sm">{sub}</div></div><button className="sw" role="switch" aria-checked={!!c[k]} aria-label={n} onClick={() => act('PATCH', { [k]: !c[k] })} /></div>;
  const problem = err && <p className="err" role="alert" style={{ marginTop: 14 }}>{err.message}{err.code === 'balance' && <> <Link href="/app/balance">Add money</Link></>}</p>;

  if (!on) return <div className="pg"><style dangerouslySetInnerHTML={{ __html: CSS }} /><h1>Your computer</h1><p className="ld">A cloud computer of your own. It keeps your files, programs and sign-ins, also when it is off.</p>
    <div className={'scr' + (c.status === 'starting' ? ' up' : '')}><Pic f="workshop" style={{ mixBlendMode: 'screen', objectPosition: '50% 30%' }} /><div className="on"><div role="status"><div className="st">{{ none: 'Not made yet', off: 'Off', starting: 'Switching on', stopping: 'Switching off' }[c.status]}</div><p style={{ marginTop: 14, color: '#D5D9E0', fontSize: 18 }}>{c.status === 'starting' ? 'The first time takes about a minute.' : c.status === 'stopping' ? 'Saving everything first. This takes a few seconds.' : c.note ?? (c.status === 'none' ? 'Choose a size. It is ready in about a minute.' : 'Everything on it is saved.')}</p></div>
      <button className="b btn" disabled={moving} onClick={() => act('POST', { on: true, size: pick })} style={{ height: 54, padding: '0 28px', fontSize: 18 }}>{moving && <Mark size={19} turn color="currentColor" />}{moving ? 'One moment' : c.status === 'none' ? 'Make my computer' : 'Switch on'}</button></div></div>{problem}
    <div className="szs" role="radiogroup" aria-label="Size">{Object.entries(SIZES).map(([k, z]) => <label key={k}><input type="radio" name="size" checked={pick === k} disabled={moving} onChange={() => setSize(k)} /><b>{z.name}<span className="num">{usd(z.hour)} an hour</span></b><i>{z.cpus} processors, {z.gb} GB memory</i><i>{z.for}</i></label>)}</div>
    <p className="mu" style={{ marginTop: 22, maxWidth: 560 }}>{usd(box.hour)} for each hour it is on, plus {usd(CPU_HOUR)} for each hour a processor works. Nothing while it is off. It switches itself off 30 minutes after you leave, unless you keep it on.{c.status === 'off' ? ' You can change the size every time you switch it on, and everything on it stays.' : ''}</p>
    <h2 className="bg">Agents for it</h2><p className="mu" style={{ margin: '-6px 0 18px', maxWidth: 560 }}>Open one and sign in with your own account. What the agent uses is billed there, not by Worvane.</p><div className="ags">{AGENTS.map((a) => <div key={a.id}>{logo(a.id)}{what(a)}</div>)}</div>
    <h2 className="bg">Also on it</h2><div>{[['Browser', 'Stays signed in to your sites. You decide if your workers may use it.'], ['Terminal', 'Install what you need. It is still there next time.'], ['Files', 'Put files on it and take them off, from any device.']].map(([n, s]) => <div key={n} className="has"><span>{n}</span><span className="mu">{s}</span></div>)}</div>
    {c.status === 'off' && <div style={{ marginTop: 44 }}>{sure ? <div className="ask" style={{ maxWidth: 680 }}><p>Delete this computer with all its files, programs and sign-ins? This cannot be undone.</p><div style={{ display: 'flex', gap: 9, marginTop: 13 }}><button className="b btn" onClick={() => { setSure(false); act('DELETE'); }}>Delete</button><button className="b btn gh" onClick={() => setSure(false)}>Keep it</button></div></div> : <button className="b btn gh" onClick={() => setSure(true)}>Delete this computer</button>}<p className="mu sm" style={{ marginTop: 10 }}>A computer that is not switched on for 30 days is deleted.</p></div>}
  </div>;

  const TABS = [['agents', 'Agents'], ...open.map((id) => [id, AGENTS.find((a) => a.id === id).name, id]), ['terminal', 'Terminal'], ['browser', 'Browser'], ['files', 'Files']];
  return <div className="desk"><style dangerouslySetInnerHTML={{ __html: CSS }} />
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', minHeight: 60, borderBottom: '1px solid var(--ln)' }}>
      <div ref={tabs} className="tbs" style={{ flex: 1, minWidth: 0, display: 'flex', gap: 4, overflowX: 'auto', scrollbarWidth: 'none' }} role="tablist">{TABS.map(([k, n, id]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{id && logo(id)}{n}</button>)}</div>
      <button className="b btn gh" onClick={() => setTab(tab === 'set' ? 'agents' : 'set')} aria-label="Settings" aria-pressed={tab === 'set'} style={{ width: 38, height: 38, padding: 0 }}><Ic d={P.tune} size={17} /></button>
      <button className="b btn gh" onClick={() => act('POST', { on: false })} style={{ height: 38, padding: '0 13px', fontSize: 15 }}>Off</button>
    </div>
    {(tab === 'terminal' || isAgent(tab)) && <Terminal key={tab} way={c.way} id={tab} run={tab === 'terminal' ? '' : tab} />}
    {tab === 'agents' && <div style={{ flex: 1, overflow: 'auto', padding: '26px 20px 40px' }}><div style={{ maxWidth: 1060, margin: '0 auto' }}><h1 className="agh">Who should work on it?</h1><p className="mu" style={{ marginBottom: 22, maxWidth: 620 }}>Each opens in its own tab and goes on when you close this page. {c.keep ? 'Your computer stays on until you switch it off.' : <>Your computer switches off 30 minutes after you leave. For an agent that should always answer, <button className="lkb" onClick={() => act('PATCH', { keep: true })}>keep it on</button>.</>}</p>
      <div className="ags">{AGENTS.map((a) => { const on = open.includes(a.id); return <div key={a.id}>{logo(a.id)}{what(a)}<div className="go"><button className={'b btn' + (on ? ' gh' : '')} onClick={() => start(a.id)} aria-label={(on ? 'Go to ' : 'Open ') + a.name}>{on ? 'Go to' : 'Open'}</button>{on && <button className="b btn gh" onClick={() => end(a.id)} aria-label={'End ' + a.name}>End</button>}</div></div>; })}</div></div></div>}
    {tab === 'browser' && <div style={{ flex: 1, overflow: 'auto', padding: 14 }}><div style={{ maxWidth: 'min(100%, calc((100dvh - 200px) * 1.6))', margin: '0 auto' }}><LiveScreen mine live={{ url: c.way.browser, token: c.way.token }} name="Your computer" /></div></div>}
    {tab === 'files' && <FilesOf way={c.way} />}
    {tab === 'set' && <div style={{ flex: 1, overflow: 'auto', padding: '22px 20px' }}><div style={{ maxWidth: 680, margin: '0 auto' }}><div className="card rows">{flip('keep', 'Keep it on', 'It stays on when you leave, until you switch it off or your balance runs out. Once a day it starts again, which ends running programs. Files and sign-ins stay.')}{flip('workers', 'Workers may use its browser', 'They see what you are signed in to there. One worker at a time.')}</div><p style={{ marginTop: 22 }}>{SIZES[c.size].name}: {SIZES[c.size].cpus} processors and {SIZES[c.size].gb} GB of memory. To change the size, switch it off and choose another one.</p><p className="mu" style={{ marginTop: 8 }}>{rate} So far: {usd(c.spent)}.</p>{problem}</div></div>}
    {tab !== 'set' && problem}
  </div>;
}

function FilesOf({ way }) {
  const [path, setPath] = useState('');
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const pick = useRef(null);
  const turn = useRef(0);
  const call = (p, o = {}) => fetch(way.desk + p, { ...o, headers: { 'x-token': way.token } }).then(async (r) => { if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'That did not work.'); return r; }, () => { throw new Error('No connection to your computer.'); });
  const load = useCallback((p) => { const mine = ++turn.current; return call('/files?path=' + encodeURIComponent(p)).then((r) => r.json()).then((d) => { if (mine === turn.current) { setRows(d.rows); setErr(''); } }, (e) => mine === turn.current && setErr(e.message)); }, [way.desk]); // eslint-disable-line
  useEffect(() => { setRows(null); load(path); }, [path, load]);
  const get = async (n) => {
    setErr('');
    try {
      const u = URL.createObjectURL(await (await call('/file?path=' + encodeURIComponent(path + n))).blob());
      Object.assign(document.createElement('a'), { href: u, download: n }).click();
      setTimeout(URL.revokeObjectURL, 10_000, u);
    } catch (e) { setErr(e.message); }
  };
  const put = async (list) => {
    setErr('');
    try { for (const f of list) await call('/file?path=' + encodeURIComponent(path + f.name), { method: 'POST', body: f }); } catch (e) { setErr(e.message); }
    load(path);
  };
  return <div style={{ flex: 1, overflow: 'auto', padding: '20px' }}><div style={{ maxWidth: 820, margin: '0 auto' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>{path && <button className="sq" aria-label="Folder above" onClick={() => setPath(path.split('/').slice(0, -2).map((x) => x + '/').join(''))}><Ic d={P.back} /></button>}<span className="cut" style={{ flex: 1 }}>{path ? path.slice(0, -1) : 'Your folder'}</span><button className="b btn" onClick={() => pick.current.click()} style={{ height: 38, fontSize: 15 }}><Ic d={P.plus} size={16} />Add files</button><input ref={pick} type="file" multiple hidden onChange={(e) => { put([...e.target.files]); e.target.value = ''; }} /></div>
    {err && <p className="err" role="alert" style={{ marginBottom: 12 }}>{err}</p>}
    <div className="card rows">{!rows ? <p className="mu" style={{ padding: '14px 0' }}>Loading</p> : rows.length ? rows.map((f) => <button key={f.name} className="ln" onClick={() => (f.dir ? setPath(path + f.name + '/') : get(f.name))} style={{ display: 'flex', alignItems: 'center', gap: 13, width: '100%', minHeight: 50, border: 0, background: 'transparent', color: 'var(--tx)', fontSize: 16, textAlign: 'left', padding: 0, cursor: 'pointer' }}><span style={{ color: f.dir ? 'var(--hot)' : 'var(--mu)', display: 'flex' }}><Ic d={f.dir ? P.folder : P.file} /></span><span className="cut" style={{ flex: 1 }}>{f.name}</span>{!f.dir && <><span className="mu sm num">{size(f.size)}</span><Ic d={P.down} size={16} /></>}</button>) : <p className="mu" style={{ padding: '14px 0' }}>This folder is empty.</p>}</div>
  </div></div>;
}
