'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Ic, Mark, P, api } from './bits';
import { LiveScreen } from './Computer';

const Terminal = dynamic(() => import('./Terminal').then((m) => m.Terminal), { ssr: false });
const TABS = [['claude', 'Claude Code'], ['codex', 'Codex'], ['terminal', 'Terminal'], ['browser', 'Browser'], ['files', 'Files']];
const usd = (m) => '$' + (m / 1e6).toFixed(2);
const size = (n) => (n > 999_999 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1000)) + ' KB');

/** The user's own computer. */
export function Desk({ load: reload }) {
  const [c, setC] = useState(null);
  const [tab, setTab] = useState('claude');
  const [err, setErr] = useState(null);
  const [sure, setSure] = useState(false);
  const pull = useCallback(() => api('computer').then(setC, (e) => setErr(e)), []);
  const moving = c && ['starting', 'stopping'].includes(c.status);
  useEffect(() => { pull(); }, [pull]);
  useEffect(() => {
    // Asking also tells the server that somebody is here.
    const t = setInterval(() => document.hidden || pull(), moving ? 2000 : 60_000);
    return () => clearInterval(t);
  }, [moving, pull]);
  const act = async (m, b) => { setErr(null); try { await api('computer', m, b); await pull(); reload(); } catch (e) { setErr(e); } };
  if (!c) return <div className="pg"><p className="mu" role="status">{err?.message ?? 'Loading'}</p></div>;
  const on = c.status === 'on';
  const rate = `${usd(c.rate.hour)} an hour while it is on, plus ${usd(c.rate.cpuHour)} for each hour a processor works.`;
  const flip = (k, n, sub) => <div className="ln" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 0' }}><div style={{ flex: 1, minWidth: 0, lineHeight: 1.4 }}><div style={{ fontWeight: 500 }}>{n}</div><div className="mu sm">{sub}</div></div><button className="sw" role="switch" aria-checked={!!c[k]} aria-label={n} onClick={() => act('PATCH', { [k]: !c[k] })} /></div>;
  const problem = err && <p className="err" role="alert" style={{ marginTop: 14 }}>{err.message}{err.code === 'balance' && <> <Link href="/app/balance">Add money</Link></>}</p>;

  if (!on) return <div className="pg"><h1>Your computer</h1><p className="ld">A cloud computer of your own. It keeps your files, programs and sign-ins, also when it is off.</p>
    <div className={'scr' + (c.status === 'starting' ? ' up' : '')}><img src="/h/workshop.webp" alt="" style={{ mixBlendMode: 'screen', objectPosition: '50% 30%' }} /><div className="on"><div role="status"><div className="st">{{ none: 'Not made yet', off: 'Off', starting: 'Switching on', stopping: 'Switching off' }[c.status]}</div><p style={{ marginTop: 14, color: '#D5D9E0', fontSize: 18 }}>{c.status === 'starting' ? 'The first time takes about a minute.' : c.status === 'stopping' ? 'Saving everything first. This takes a few seconds.' : c.note ?? (c.status === 'none' ? 'Two processors and 4 GB of memory, ready in about a minute.' : 'Everything on it is saved.')}</p></div>
      <button className="b btn" disabled={moving} onClick={() => act('POST', { on: true })} style={{ height: 54, padding: '0 28px', fontSize: 18 }}>{moving && <Mark size={19} turn color="currentColor" />}{moving ? 'One moment' : c.status === 'none' ? 'Make my computer' : 'Switch on'}</button></div></div>{problem}
    <div className="fx"><div><b className="num">{usd(c.rate.hour)}</b><span className="mu">an hour while it is on</span></div><div><b className="num">+{usd(c.rate.cpuHour)}</b><span className="mu">for each hour a processor works</span></div><div><b className="num">$0</b><span className="mu">when it is off</span></div></div>
    <p className="mu" style={{ marginTop: 22, maxWidth: 560 }}>It switches itself off 30 minutes after you leave, unless you keep it on.</p>
    <h2 className="bg">What is on it</h2><div>{[['Claude Code', 'Installed. Sign in with your own account, and Anthropic bills you, not Worvane.'], ['Codex', 'Installed. Sign in with your own account, and OpenAI bills you, not Worvane.'], ['Browser', 'Stays signed in to your sites. You decide if your workers may use it.'], ['Terminal', 'Install what you need. It is still there next time.'], ['Files', 'Put files on it and take them off, from any device.']].map(([n, s]) => <div key={n} className="has"><span>{n}</span><span className="mu">{s}</span></div>)}</div>
    {c.status === 'off' && <div style={{ marginTop: 44 }}>{sure ? <div className="ask" style={{ maxWidth: 680 }}><p>Delete this computer with all its files, programs and sign-ins? This cannot be undone.</p><div style={{ display: 'flex', gap: 9, marginTop: 13 }}><button className="b btn" onClick={() => { setSure(false); act('DELETE'); }}>Delete</button><button className="b btn gh" onClick={() => setSure(false)}>Keep it</button></div></div> : <button className="b btn gh" onClick={() => setSure(true)}>Delete this computer</button>}<p className="mu sm" style={{ marginTop: 10 }}>A computer that is not switched on for 30 days is deleted.</p></div>}
  </div>;

  return <div className="desk">
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', minHeight: 60, borderBottom: '1px solid var(--ln)' }}>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', gap: 4, overflowX: 'auto', scrollbarWidth: 'none' }} role="tablist">{TABS.map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} style={{ height: 40, padding: '0 16px', border: 0, borderRadius: 99, flex: 'none', background: tab === k ? 'var(--up)' : 'transparent', color: tab === k ? '#FFFFFF' : 'var(--sf)', fontSize: 15, cursor: 'pointer' }}>{n}</button>)}</div>
      <button className="b btn gh" onClick={() => setTab(tab === 'set' ? 'claude' : 'set')} aria-label="Settings" aria-pressed={tab === 'set'} style={{ width: 38, height: 38, padding: 0 }}><Ic d={P.tune} size={17} /></button>
      <button className="b btn gh" onClick={() => act('POST', { on: false })} style={{ height: 38, padding: '0 13px', fontSize: 15 }}>Off</button>
    </div>
    {['claude', 'codex', 'terminal'].includes(tab) && <Terminal key={tab} way={c.way} id={tab} run={tab === 'terminal' ? '' : tab} />}
    {tab === 'browser' && <div style={{ flex: 1, overflow: 'auto', padding: 14 }}><div style={{ maxWidth: 'min(100%, calc((100dvh - 200px) * 1.6))', margin: '0 auto' }}><LiveScreen mine live={{ url: c.way.browser, token: c.way.token }} name="Your computer" /></div></div>}
    {tab === 'files' && <FilesOf way={c.way} />}
    {tab === 'set' && <div style={{ flex: 1, overflow: 'auto', padding: '22px 20px' }}><div style={{ maxWidth: 680, margin: '0 auto' }}><div className="card rows">{flip('keep', 'Keep it on', 'It stays on when you leave, until you switch it off or your balance runs out. Once a day it starts again, which ends running programs. Files and sign-ins stay.')}{flip('workers', 'Workers may use its browser', 'They see what you are signed in to there. One worker at a time.')}</div><p className="mu" style={{ marginTop: 16 }}>{rate} So far: {usd(c.spent)}.</p>{problem}</div></div>}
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
