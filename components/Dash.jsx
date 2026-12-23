'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Answer, Ic, Mark, P, api } from './bits';
import { Scene } from './Scene';

const CSS = `
button,input,textarea,select{font-family:inherit}p,h1,h2,h3{margin:0}p{text-wrap:pretty}a{color:inherit}
:focus-visible{outline:2px solid #F0B48C;outline-offset:2px}
.sc{position:absolute;top:0;left:50%;transform:translateX(-50%)}
.rot{position:absolute;height:auto;will-change:transform;animation:spin 8s linear infinite}
@keyframes spin{from{transform:translate(-50%,-50%) rotate(0)}to{transform:translate(-50%,-50%) rotate(360deg)}}
.trn{animation:trn 2.8s cubic-bezier(.6,0,.2,1) infinite;transform-origin:48px 48px}@keyframes trn{0%,18%{transform:rotate(0)}82%,100%{transform:rotate(360deg)}}
.shell{display:grid;grid-template-columns:248px minmax(0,1fr);min-height:100vh;min-height:100dvh}
.ph,.mob{display:none!important}
.b{transition:background .18s,opacity .18s,border-color .18s}.b:hover{opacity:.86}.b:disabled{cursor:default;opacity:1}.nv:hover{background:#1A202A}
.side{background:#11151C;border-right:1px solid #222833;padding:18px 14px;box-sizing:border-box;display:flex;flex-direction:column;position:sticky;top:0;height:100vh;height:100dvh;overflow:auto}
.pg{max-width:1060px;margin:0 auto;padding:34px 36px 60px;box-sizing:border-box}
.pg h1,.hi{font-family:Newsreader,Georgia,serif;font-weight:400;letter-spacing:-.024em;font-size:42px;line-height:1.1;text-wrap:balance}
.pg h2{font-size:17px;font-weight:500;margin-bottom:11px}
.cols{display:grid;grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);gap:22px;align-items:start}
.card{background:#12161D;border:1px solid #222833;border-radius:18px}
.mu{color:#A2ABBA}.sm{font-size:15px}.num{font-variant-numeric:tabular-nums}
.ln+.ln{box-shadow:inset 0 1px 0 #222833}
.cut{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nav{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;height:42px;border:0;border-radius:10px;background:transparent;color:#B4BCC9;font-size:16px;padding:0 11px;cursor:pointer;text-decoration:none}
.nav[aria-current=page]{background:#212834;color:#fff}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;padding:0 18px;border:0;border-radius:10px;font-size:16px;font-weight:500;cursor:pointer;background:#F6F3F0;color:#11151C;text-decoration:none;white-space:nowrap;box-sizing:border-box}
.btn:disabled{background:#39424F;color:#C3CAD5}
.gh{background:transparent;border:1px solid #38414F;color:#fff}
.sq{display:grid;place-items:center;width:40px;height:40px;border:0;border-radius:10px;background:transparent;color:#fff;cursor:pointer;padding:0;flex:none}.sq:hover{background:#1A202A}
.sw{position:relative;width:42px;height:26px;border-radius:99px;border:0;padding:0;cursor:pointer;flex:none;transition:background .2s;background:#39424F}.sw[aria-checked=true]{background:#4C7FBF}.sw::before{content:'';position:absolute;inset:-9px}.sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}.sw[aria-checked=true]::after{transform:translateX(16px)}
.sel{height:38px;border-radius:9px;border:1px solid #38414F;background:#171C25;color:#fff;font-size:15px;padding:0 9px}
.tv{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);height:calc(100vh - 55px);height:calc(100dvh - 55px)}
.chat{display:flex;flex-direction:column;min-width:0;min-height:0}.talk{flex:1;overflow:auto;padding:24px 22px;display:flex;flex-direction:column;gap:18px;box-sizing:border-box}
.me{align-self:flex-end;max-width:84%;background:#27415F;border-radius:15px 15px 4px 15px;padding:11px 15px;white-space:pre-wrap;overflow-wrap:anywhere}
.pane{border-left:1px solid #222833;background:#11151C;display:flex;flex-direction:column;min-width:0;min-height:0;padding:0 12px 12px}
.ans{line-height:1.6;overflow-wrap:anywhere}.ans>*+*{margin-top:12px}.ans ul,.ans ol{margin-bottom:0;padding-left:22px}.ans li+li{margin-top:6px}.ans h3{font-size:17px;font-weight:600}.ans a{color:#A9C8EC;text-underline-offset:3px;text-decoration-color:#4C6E93}
.tbl{overflow-x:auto}.tbl table{border-collapse:collapse;font-size:15px}.tbl th,.tbl td{text-align:left;padding:8px 14px 8px 0;border-bottom:1px solid #2B323E;vertical-align:top}.tbl th{font-weight:500;color:#C3CAD5}
.err{color:#F0B48C;font-size:15px}
textarea::placeholder,input::placeholder{color:#97A1B0;opacity:1}
@media (max-width:900px){
.shell{grid-template-columns:minmax(0,1fr);min-height:0}.side,.dk{display:none!important}.ph{display:block!important}.mob{display:flex!important}
.pg{padding:22px 20px 48px}.cols{grid-template-columns:minmax(0,1fr)}
.tv{grid-template-columns:minmax(0,1fr);height:calc(100vh - 188px);height:calc(100dvh - 188px)}.off{display:none!important}.pane{border-left:0}.hide{display:none!important}
}
@media (prefers-reduced-motion:reduce){.rot,.trn{animation:none}}
`;
const W = { researcher: { n: 'Researcher', q: '$0.08, computer and AI included', ph: 'Describe a task' }, monitor: { n: 'Web Monitor', q: '$0.02 a day, computer and AI included', ph: 'Tell me when ... on shop.com/item' } };
const EVERY = { 120: 'every 2 hours', 360: 'every 6 hours', 1440: 'every day' };
const EXAMPLES = {
  researcher: ['Compare three e-readers under $150', 'Which US airports have the longest security lines?'],
  monitor: ['Tell me when the price drops below $150 on ', 'Tell me when the headline changes on '],
};
const usd = (m) => (m < 0 ? '-' : '') + '$' + (Math.abs(m) / 1e6).toFixed(2);
const clock = (d) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
const day = (d) => {
  const x = new Date(d), n = new Date(), k = (y) => y.toDateString();
  if (k(x) === k(n)) return 'Today';
  if (k(x) === k(new Date(n.getTime() - 864e5))) return 'Yesterday';
  if (k(x) === k(new Date(n.getTime() + 864e5))) return 'Tomorrow';
  return x.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
const when = (d) => `${day(d)}, ${clock(d)}`;
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

export function Dash({ first }) {
  const go = useRouter();
  const path = usePathname();
  const [, , view = 'home', id] = path.split('/');
  const [d, setD] = useState(first);
  const [menu, setMenu] = useState(false);
  // Dates depend on the reader's time zone, so they are drawn in the browser only.
  const [ready, setReady] = useState(false);
  const load = useCallback(() => api('me').then(setD, () => {}), []);
  const busy = d.tasks.some((t) => t.status === 'working');
  useEffect(() => setReady(true), []);
  useEffect(() => {
    setMenu(false);
    load();
  }, [path, load]);
  useEffect(() => {
    const t = setInterval(() => document.hidden || load(), busy ? 3000 : 30_000);
    return () => clearInterval(t);
  }, [busy, load]);
  const out = async () => {
    await api('auth/out', 'POST').catch(() => {});
    location.href = '/';
  };
  const NAV = [['home', '/app', 'Tasks', P.tasks], ['schedule', '/app/schedule', 'Schedule', P.sched], ['files', '/app/files', 'Files', P.file], ['memory', '/app/memory', 'Memory', P.mem], ['balance', '/app/balance', 'Balance', P.pay]];
  const nav = NAV.map(([k, to, n, i]) => <Link key={k} className="nav nv" href={to} aria-current={view === k || (view === 't' && k === 'home') ? 'page' : undefined}><Ic d={i} />{n}</Link>);
  const props = { d, setD, load, go, ready };

  return (
    <div style={{ background: '#0B0E13', fontSize: 16, lineHeight: 1.5, position: 'relative' }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="mob" style={{ alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px 12px 20px', borderBottom: '1px solid #222833', background: '#11151C' }}>
        <Link href="/app" style={{ display: 'flex', alignItems: 'center', gap: 9, color: '#FFFFFF', fontSize: 18, fontWeight: 600, padding: '8px 0', textDecoration: 'none' }}><Mark />Worvane</Link>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link className="btn gh num" href="/app/balance" style={{ height: 44, padding: '0 15px', borderRadius: 11, background: '#171C25', borderColor: '#2B323E' }}>{usd(d.balance)}</Link>
          <button className="btn gh" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu" style={{ height: 44, width: 44, padding: 0, borderRadius: 11, background: '#171C25', borderColor: '#2B323E' }}><Ic d={menu ? P.x : P.menu} size={20} w={1.8} /></button>
        </div>
      </div>
      {menu && <>
        <button onClick={() => setMenu(false)} aria-label="Close menu" style={{ position: 'fixed', inset: 0, zIndex: 20, border: 0, background: 'rgba(5,8,12,0.66)' }} />
        <nav aria-label="Main" style={{ position: 'absolute', zIndex: 21, top: 76, left: 16, right: 16, background: '#151A22', border: '1px solid #2B323E', borderRadius: 16, padding: 8 }} className="big">
          {nav}<button className="nav nv" onClick={out}><Ic d={P.out} />Sign out</button>
        </nav>
      </>}
      <div className="shell">
        <aside className="side">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '4px 10px 18px', fontSize: 18, fontWeight: 600, textDecoration: 'none', color: '#FFFFFF' }}><Mark />Worvane</Link>
          <Link className="b btn" href="/app" style={{ height: 44, borderRadius: 11, flex: 'none' }}><Ic d={P.plus} size={17} />New task</Link>
          <nav aria-label="Main" style={{ marginTop: 16 }}>{nav}</nav>
          <div style={{ flex: 1, minHeight: 40 }} />
          <div style={{ border: '1px solid #2B323E', borderRadius: 14, padding: '15px 16px', background: '#151A22' }}>
            <div className="mu sm">Balance</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}><span className="num" style={{ fontSize: 25, fontWeight: 500, letterSpacing: '-0.02em' }}>{usd(d.balance)}</span><Link className="b btn gh" href="/app/balance" style={{ height: 36, padding: '0 14px', borderRadius: 9, fontSize: 15 }}>Add</Link></div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 4px 0 12px' }}><span className="cut" style={{ flex: 1 }}>{d.user.name}</span><button className="sq" onClick={out} aria-label="Sign out" title="Sign out"><Ic d={P.out} /></button></div>
        </aside>
        <main style={{ minWidth: 0 }}>
          {view === 't' && id ? <Task key={id} id={id} {...props} /> : view === 'schedule' ? <Schedule {...props} /> : view === 'files' ? <Files {...props} /> : view === 'memory' ? <Memory {...props} /> : view === 'balance' ? <Balance {...props} /> : <Home {...props} />}
        </main>
      </div>
    </div>
  );
}

const LABEL = { working: 'working', done: 'finished', failed: 'not finished, money returned', watching: 'watching', paused: 'switched off' };
function Home({ d, load, go, ready }) {
  const [w, setW] = useState(d.user.first === 'monitor' ? 'monitor' : 'researcher');
  const [ask, setAsk] = useState('');
  const [err, setErr] = useState(null);
  const [sending, setSending] = useState(false);
  const box = useRef(null);
  const ok = ask.trim().length > 3 && !sending;
  const start = async (e) => {
    e?.preventDefault();
    if (!ok) return box.current?.focus();
    setSending(true);
    setErr(null);
    try {
      const r = await api('tasks', 'POST', { worker: w, ask });
      await load();
      go.push('/app/t/' + r.id);
    } catch (x) {
      setErr(x);
      setSending(false);
    }
  };
  const news = d.tasks.filter((t) => t.alert);
  const next = d.watches.filter((x) => x.on);
  const nextOf = Object.fromEntries(d.watches.map((x) => [x.id, x]));
  return <>
    <div style={{ position: 'relative', height: 330, overflow: 'hidden' }}><div style={{ position: 'absolute', left: 0, right: 0, top: -255, height: 1000 }}><Scene /></div><div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(11,14,19,0.42), rgba(11,14,19,0.06) 45%, #0B0E13 99%)' }} /></div>
    <div className="pg" style={{ position: 'relative', marginTop: -292, paddingTop: 0 }}>
      <h1 style={{ fontSize: 'clamp(36px, 3.7vw, 50px)', lineHeight: 1.08, color: '#FFFFFF', textAlign: 'center', textShadow: '0 2px 24px rgba(16,22,36,0.5)' }}>What should we do, {d.user.name.split(' ')[0]}?</h1>
      <form onSubmit={start} style={{ maxWidth: 760, margin: '24px auto 0', background: '#151A22', border: '1px solid #323A47', borderRadius: 17, padding: 15, boxShadow: '0 30px 70px -24px rgba(0,0,0,0.75)' }}>
        <textarea ref={box} aria-label="Describe a task" placeholder={W[w].ph} value={ask} maxLength={1500} rows={2} onChange={(e) => { setAsk(e.target.value); setErr(null); }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer: fine)').matches) start(e); }} style={{ display: 'block', width: '100%', boxSizing: 'border-box', border: 0, background: 'transparent', color: '#FFFFFF', fontSize: 17, lineHeight: 1.5, padding: '3px 5px', resize: 'none', outline: 'none', borderRadius: 6, fieldSizing: 'content', maxHeight: 220 }} />
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 10 }}>
          {Object.entries(W).map(([k, x]) => <button key={k} type="button" className="b" aria-pressed={k === w} onClick={() => { setW(k); setErr(null); }} style={{ height: 38, padding: '0 13px', borderRadius: 9, border: `1px solid ${k === w ? '#F0B48C' : '#38414F'}`, background: k === w ? '#2A2622' : 'transparent', color: '#FFFFFF', fontSize: 15, cursor: 'pointer' }}>{x.n}</button>)}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 14, paddingTop: 14, borderTop: '1px solid #2B323E' }}><span className="mu sm">{W[w].q}</span><button className="b btn" type="submit" disabled={!ok}>{sending ? 'Starting' : 'Start task'}</button></div>
        {err && <p className="err" role="alert" style={{ marginTop: 12 }}>{err.message}{err.code === 'balance' && <> <Link href="/app/balance">See your balance</Link></>}</p>}
      </form>
      <div className="cols" style={{ marginTop: 44 }}>
        <div>
          {news.length > 0 && <><h2>New from your workers</h2>
            {news.map((t) => <Link key={t.id} href={'/app/t/' + t.id} className="b" style={{ display: 'flex', alignItems: 'center', gap: 14, border: '1px solid #6B5140', background: '#1B1816', borderRadius: 15, padding: '16px 18px', marginBottom: 10, textDecoration: 'none' }}><span style={{ color: '#F0B48C', display: 'flex' }}><Ic d={P.bell} size={22} /></span><span style={{ minWidth: 0, lineHeight: 1.4 }}><span className="cut" style={{ display: 'block', fontWeight: 500 }}>{t.title}</span><span style={{ display: 'block', color: '#DCCFC5', overflowWrap: 'anywhere' }}>{t.alert}</span></span></Link>)}<div style={{ height: 20 }} /></>}
          <h2>Tasks</h2>
          {d.tasks.length ? <div className="card" style={{ overflow: 'hidden' }}>{d.tasks.map((t) => <Link key={t.id} href={'/app/t/' + t.id} className="nv ln" style={{ display: 'flex', alignItems: 'center', gap: 15, padding: '14px 18px', textDecoration: 'none' }}>
            <Mark size={27} turn={t.status === 'working'} done={['done', 'failed', 'paused'].includes(t.status)} color={t.unread ? '#F0B48C' : t.status === 'working' || t.status === 'watching' ? '#FFFFFF' : '#97A1B0'} />
            <span style={{ flex: 1, minWidth: 0, lineHeight: 1.38 }}><span className="cut" style={{ display: 'block', fontWeight: 500 }}>{t.title}</span><span className="mu sm" style={{ display: 'block' }}>{W[t.worker]?.n}, {t.status === 'watching' && ready && nextOf[t.id] ? `next check at ${clock(nextOf[t.id].next)}` : LABEL[t.status]}</span></span>
            <span className="num" style={{ color: '#C3CAD5' }}>{usd(t.spent)}</span>
          </Link>)}</div>
            : <div className="card" style={{ padding: '20px 20px 12px' }}><p className="mu">Nothing here yet. Try one of these.</p><div style={{ marginTop: 8 }}>{EXAMPLES[w].map((x) => <button key={x} className="nv ln" onClick={() => { setAsk(x); box.current?.focus(); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, width: 'calc(100% + 20px)', margin: '0 -10px', minHeight: 50, padding: '10px', border: 0, background: 'transparent', color: '#ECEEF2', fontSize: 16, textAlign: 'left', cursor: 'pointer' }}>{x.trim()}{w === 'monitor' && ' ...'}</button>)}</div></div>}
        </div>
        <div>
          <h2>Next up</h2>
          <div className="card" style={{ padding: '4px 18px' }}>{next.length ? next.slice(0, 5).map((s) => <Link key={s.id} href={'/app/t/' + s.id} className="ln" style={{ display: 'block', padding: '13px 0', lineHeight: 1.38, textDecoration: 'none' }}><span style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span className="cut">{s.title}</span><span className="num" style={{ color: '#C3CAD5' }}>{ready && clock(s.next)}</span></span><span className="mu sm cut" style={{ display: 'block' }}>{host(s.url)}</span></Link>) : <p className="mu" style={{ padding: '14px 0' }}>Pages you watch show here with the time of the next check.</p>}</div>
          <h2 style={{ marginTop: 30 }}>Spent this week</h2>
          <Week rows={d.week} ready={ready} />
        </div>
      </div>
    </div>
  </>;
}
function Week({ rows, ready }) {
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 864e5));
  const sums = days.map((x) => (ready ? -rows.filter((r) => new Date(r.at).toDateString() === x.toDateString()).reduce((n, r) => n + r.micros, 0) : 0));
  const top = Math.max(...sums, 1);
  return <div className="card" style={{ padding: 18 }}><div className="num" style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.025em' }}>{usd(Math.max(0, sums.reduce((a, b) => a + b, 0)))}</div>
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 84, marginTop: 14 }}>{days.map((x, i) => <div key={i} title={usd(Math.max(0, sums[i]))} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', gap: 6, textAlign: 'center', fontSize: 13, color: '#A2ABBA' }}><div style={{ height: Math.max(3, (Math.max(0, sums[i]) / top) * 60), background: i === 6 ? '#F0B48C' : '#3A5F8C', borderRadius: 4 }} />{ready ? x.toLocaleDateString('en-US', { weekday: 'short' }) : '\u00a0'}</div>)}</div></div>;
}

const STEP = { search: ['Searching for', 'Searched for'], open: ['Opening', 'Read'], find: ['Looking for', 'Looked for'], links: ['Looking through links for', 'Looked through links for'] };
function Task({ id, d, load, go, ready }) {
  const [t, setT] = useState(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('chat');
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [pick, setPick] = useState(null);
  const [sure, setSure] = useState(false);
  const end = useRef(null);
  const pull = useCallback(() => api('tasks/' + id).then((x) => { setT(x); setErr(''); return x; }, (e) => setErr(e.message)), [id]);
  const busy = t?.status === 'working';
  useEffect(() => { pull(); }, [pull]);
  useEffect(() => {
    const k = setInterval(() => document.hidden || pull(), busy ? 1500 : 30_000);
    return () => clearInterval(k);
  }, [busy, pull]);
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !busy) load();
    was.current = busy;
  }, [busy, load]);
  const count = t ? t.runs.length : 0;
  useEffect(() => { if (count > 1) end.current?.scrollIntoView({ block: 'end' }); }, [count]);

  if (!t) return <div className="pg"><p className="mu" role="status">{err || 'Opening the task'}</p>{err && <Link className="btn" href="/app" style={{ marginTop: 16 }}>Back to tasks</Link>}</div>;
  const name = W[t.worker].n;
  const act = async (fn) => {
    setErr('');
    try { await fn(); await pull(); load(); } catch (e) { setErr(e.message); }
  };
  const send = async (e) => {
    e.preventDefault();
    if (!msg.trim() || sending) return;
    setSending(true);
    await act(async () => { await api('tasks/' + id, 'POST', { ask: msg }); setMsg(''); setPick(null); });
    setSending(false);
  };
  const remove = async () => {
    try { await api('tasks/' + id, 'DELETE'); await load(); go.push('/app'); } catch (e) { setErr(e.message); setSure(false); }
  };
  const last = t.runs.at(-1);
  const shown = pick !== null && t.frames[pick] ? pick : t.frames.length - 1;
  const frame = t.frames[shown];
  const doing = busy && last.steps.filter(Boolean).at(-1);
  const spent = d.tasks.find((x) => x.id === id)?.spent;
  return <>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 54, padding: '0 20px', borderBottom: '1px solid #222833' }}>
      <Link className="sq" href="/app" aria-label="Back to tasks" style={{ marginLeft: -8 }}><Ic d={P.back} size={20} w={1.8} /></Link>
      <h1 className="cut" style={{ flex: 1, minWidth: 0, fontWeight: 500, fontSize: 16 }}>{t.title}</h1>
      {spent !== undefined && <span className="mu num">{usd(spent)}</span>}
      {!busy && (sure ? <span style={{ display: 'flex', gap: 6 }}><button className="btn" onClick={remove} style={{ height: 38, padding: '0 13px', fontSize: 15 }}>Delete</button><button className="btn gh" onClick={() => setSure(false)} style={{ height: 38, padding: '0 13px', fontSize: 15 }}>Keep</button></span> : <button className="sq" aria-label="Delete this task" onClick={() => setSure(true)}><Ic d={P.bin} /></button>)}
    </div>
    <div className="mob" style={{ gap: 6, padding: '10px 20px', borderBottom: '1px solid #222833' }}>{[['chat', 'Chat'], ['pc', t.watch ? 'Checks' : 'Computer']].map(([k, n]) => <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} style={{ flex: 1, height: 42, border: 0, borderRadius: 10, background: tab === k ? '#212834' : 'transparent', color: '#FFFFFF', fontSize: 16, cursor: 'pointer' }}>{n}</button>)}</div>
    <div className="tv">
      <div className={'chat ' + (tab === 'chat' ? '' : 'off')}>
        <div className="talk">
          {t.runs.map((r) => <div key={r.id} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="me">{r.ask}</div>
            <div aria-live="polite">
              {r.steps.filter(Boolean).map((s) => <div key={s.n} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '4px 0', color: s.state === 'start' && r.status === 'working' ? '#ECEEF2' : '#B4BCC9' }}><span style={{ marginTop: 4, display: 'flex', color: s.state === 'done' ? '#8CC9A1' : s.state === 'failed' ? '#F0B48C' : '#97A1B0' }}><Ic d={s.state === 'done' ? P.ok : s.state === 'failed' ? P.x : P.clock} size={17} w={2} /></span><span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{s.state === 'failed' ? (s.do === 'open' ? 'Could not open' : 'Got nothing for') : STEP[s.do][s.state === 'start' && r.status === 'working' ? 0 : 1]} {s.do === 'open' ? host(s.text) : s.do === 'find' && /[\\|()^*+?[\]]/.test(s.text) ? 'details on the page' : s.text}</span></div>)}
              {r.status === 'working' && !r.steps.filter(Boolean).some((s) => s.state === 'start') && <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '5px 0' }}><Mark size={17} turn />{t.worker === 'monitor' ? 'Reading the page for the first time' : r.steps.length ? 'Thinking' : 'Opening its computer'}</div>}
            </div>
            {r.answer && !r.error && <Answer text={r.answer} />}
            {r.error && <p style={{ border: '1px solid #6B5140', background: '#1B1816', borderRadius: 14, padding: '14px 17px' }}>{r.error}</p>}
            {r.status === 'done' && t.worker === 'researcher' && <a className="b btn gh" href={`/api/tasks/${id}/file/${r.id}`} style={{ alignSelf: 'flex-start', height: 38, padding: '0 14px', fontSize: 15 }}><Ic d={P.down} size={16} />Save as file</a>}
          </div>)}
          {t.watch && t.checks.filter((c) => c.alert).slice(0, 8).reverse().map((c) => <div key={c.id} style={{ border: '1px solid #6B5140', background: '#1B1816', borderRadius: 14, padding: '14px 17px', overflowWrap: 'anywhere' }}>{c.message}<div className="sm" style={{ color: '#C3B3A6', marginTop: 3 }}>{ready && when(c.at)}</div></div>)}
          {err && <p className="err" role="alert">{err}</p>}
          <div ref={end} />
        </div>
        {t.worker === 'researcher' && <form onSubmit={send} style={{ margin: '0 18px 18px', border: '1px solid #323A47', borderRadius: 14, background: '#151A22', padding: '9px 9px 9px 16px', display: 'flex', alignItems: 'center', gap: 10 }}><input aria-label="Reply" placeholder={busy ? 'Researcher is working' : 'Reply to Researcher, $0.08'} disabled={busy} maxLength={1500} value={msg} onChange={(e) => setMsg(e.target.value)} style={{ flex: 1, minWidth: 0, height: 38, border: 0, background: 'transparent', color: '#FFFFFF', fontSize: 16, borderRadius: 6 }} /><button className="b btn" type="submit" aria-label="Send" disabled={busy || sending || !msg.trim()} style={{ width: 40, height: 40, padding: 0 }}><Ic d={P.up} w={2} /></button></form>}
        {t.watch && <div style={{ margin: '0 18px 18px', border: '1px solid #323A47', borderRadius: 14, background: '#151A22', padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 14 }}><span style={{ flex: 1, minWidth: 0, lineHeight: 1.4 }}><span style={{ display: 'block' }}>{t.watch.on ? 'Watching' : 'Switched off'}</span><span className="mu sm" style={{ display: 'block' }}>{t.watch.on ? ready && `Next check ${when(t.watch.next).toLowerCase()}` : 'It costs nothing while it is off.'}</span></span><Every w={t.watch} set={(every) => act(() => api('tasks/' + id, 'PATCH', { every }))} /><button className="sw" role="switch" aria-checked={t.watch.on} aria-label="Watch this page" onClick={() => act(() => api('tasks/' + id, 'PATCH', { on: !t.watch.on }))} /></div>}
      </div>
      <div className={'pane ' + (tab === 'pc' ? '' : 'off')}>
        {t.watch ? <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 58, padding: '0 8px' }}><span style={{ color: '#C3CAD5' }}>Checks</span><a className="cut sm" href={t.watch.url} target="_blank" rel="noopener noreferrer nofollow">{host(t.watch.url)}</a></div>
          <div style={{ flex: 1, overflow: 'auto', borderRadius: 12, background: '#0B0E13', border: '1px solid #222833', padding: '20px 20px 8px' }}><div className="mu sm">{t.watch.what}</div><div style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.02em', overflowWrap: 'anywhere', lineHeight: 1.25, margin: '2px 0 14px' }}>{t.watch.value}</div>{t.checks.map((c) => <div key={c.id} className="ln" style={{ display: 'flex', gap: 14, justifyContent: 'space-between', padding: '11px 0' }}><span style={{ minWidth: 0, overflowWrap: 'anywhere', color: c.alert ? '#F0B48C' : '#C3CAD5' }}>{c.message}</span><span className="mu sm num" style={{ whiteSpace: 'nowrap' }}>{ready && when(c.at)}</span></div>)}</div>
        </> : <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 58, padding: '0 0 0 8px' }}><span style={{ color: '#C3CAD5' }}>{name}'s computer</span>{t.frames.length > 1 && <span style={{ display: 'flex', alignItems: 'center' }}><button className="sq" aria-label="Page before" disabled={shown <= 0} onClick={() => setPick(shown - 1)} style={{ opacity: shown <= 0 ? 0.35 : 1 }}><Ic d="M14.500 6l-6 6 6 6" /></button><span className="mu sm num">{shown + 1} of {t.frames.length}</span><button className="sq" aria-label="Page after" disabled={shown >= t.frames.length - 1} onClick={() => setPick(shown + 1)} style={{ opacity: shown >= t.frames.length - 1 ? 0.35 : 1 }}><Ic d="M9.500 6l6 6-6 6" /></button></span>}</div>
          <div style={{ borderRadius: 12, overflow: 'hidden', background: frame ? '#FFFFFF' : '#0B0E13', border: frame ? 0 : '1px solid #222833', color: '#1A212C', display: 'flex', flexDirection: 'column', minHeight: 0, ...(frame ? {} : { flex: 1 }) }}>
            {frame ? <><div style={{ background: '#E7EAEF', padding: '9px 11px', fontSize: 14, color: '#4A5565' }}><span style={{ display: 'flex', alignItems: 'center', gap: 7, background: '#FFFFFF', borderRadius: 8, padding: '7px 12px' }}><Ic d={P.lock} size={13} /><span className="cut">{frame.url.replace(/^https?:\/\//, '')}</span></span></div><img src={`/api/tasks/${id}/frame/${frame.run}/${frame.n}`} alt={'The page the worker read at ' + host(frame.url)} width="1280" height="800" style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '1280 / 800' }} /></>
              : <div style={{ margin: 'auto', padding: 24, textAlign: 'center', color: '#A2ABBA' }}><div style={{ display: 'grid', placeItems: 'center', marginBottom: 14 }}><Mark size={34} turn={busy} color="#5B6675" /></div>{busy ? (doing?.do === 'search' ? 'Searching the web. Pages show here when it opens one.' : 'Its screen shows here when it opens a page.') : 'No page pictures for this task.'}</div>}
          </div>
          {frame && <p className="mu sm" style={{ padding: '10px 8px 0' }}>{busy ? 'Pages the worker has opened so far.' : 'Pages the worker opened. Pictures are kept for 30 days.'}</p>}
        </>}
      </div>
    </div>
  </>;
}
const Every = ({ w, set }) => <select className="sel" aria-label="How often" value={w.every} onChange={(e) => set(Number(e.target.value))}>{Object.entries(EVERY).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>;

function Schedule({ d, load, ready }) {
  const [err, setErr] = useState('');
  const change = async (id, o) => { setErr(''); try { await api('tasks/' + id, 'PATCH', o); await load(); } catch (e) { setErr(e.message); } };
  return <div className="pg"><h1>Schedule</h1><p className="mu" style={{ marginTop: 6 }}>Pages your workers look at by themselves. Each one costs $0.02 a day while it is on.</p>
    {err && <p className="err" role="alert" style={{ marginTop: 14 }}>{err}</p>}
    <div className="card" style={{ padding: '4px 20px', marginTop: 26 }}>{d.watches.length ? d.watches.map((s) => <div key={s.id} className="ln" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '15px 0' }}><Link href={'/app/t/' + s.id} style={{ flex: 1, minWidth: 0, lineHeight: 1.4, textDecoration: 'none' }}><span className="cut" style={{ display: 'block', fontWeight: 500 }}>{s.title}</span><span className="mu sm cut" style={{ display: 'block' }}>{host(s.url)}{s.value ? `, ${s.value} now` : ''}</span></Link><span className="hide num" style={{ color: '#C3CAD5' }}>{s.on ? ready && when(s.next) : 'Off'}</span><span className="hide"><Every w={s} set={(every) => change(s.id, { every })} /></span><button className="sw" role="switch" aria-checked={s.on} aria-label={s.title} onClick={() => change(s.id, { on: !s.on })} /></div>)
      : <div style={{ padding: '18px 0' }}><p>Nothing is scheduled.</p><p className="mu">Give Web Monitor a page and it will look there every two hours.</p><Link className="btn" href="/app" style={{ marginTop: 14 }}>New task</Link></div>}</div></div>;
}
function Files({ d, ready }) {
  const f = d.tasks.filter((t) => t.worker === 'researcher' && t.status === 'done');
  return <div className="pg"><h1>Files</h1><p className="mu" style={{ marginTop: 6 }}>Everything your workers made, kept until you delete it.</p>
    <div className="card" style={{ padding: '4px 20px', marginTop: 26 }}>{f.length ? f.map((t) => <Link key={t.id} href={'/app/t/' + t.id} className="ln" style={{ display: 'flex', alignItems: 'center', gap: 15, padding: '15px 0', textDecoration: 'none' }}><span style={{ display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: 10, background: '#212834', color: '#C3CAD5', flex: 'none' }}><Ic d={P.file} /></span><span style={{ flex: 1, minWidth: 0, lineHeight: 1.4 }}><span className="cut" style={{ display: 'block', fontWeight: 500 }}>{t.title}</span><span className="mu sm" style={{ display: 'block' }}>{W[t.worker].n}</span></span><span style={{ color: '#C3CAD5', whiteSpace: 'nowrap' }}>{ready && day(t.updated_at)}</span></Link>) : <p className="mu" style={{ padding: '18px 0' }}>Finished answers show here. You can save each one as a file.</p>}</div></div>;
}
function Memory({ d, setD, load }) {
  const [line, setLine] = useState('');
  const [err, setErr] = useState('');
  const act = async (method, data) => { setErr(''); try { await api('memory', method, data); await load(); return true; } catch (e) { setErr(e.message); return false; } };
  const edit = (id, v) => setD({ ...d, memory: d.memory.map((m) => (m.id === id ? { ...m, line: v } : m)) });
  return <div className="pg"><h1>Memory</h1><p className="mu" style={{ marginTop: 6 }}>What your workers know about you. They read these lines before each task.</p>
    <form onSubmit={async (e) => { e.preventDefault(); if (line.trim() && (await act('POST', { line }))) setLine(''); }} style={{ display: 'flex', gap: 10, marginTop: 26 }}><input aria-label="New memory line" placeholder="Prefers window seats" maxLength={200} value={line} onChange={(e) => setLine(e.target.value)} style={{ flex: 1, minWidth: 0, height: 48, boxSizing: 'border-box', border: '1px solid #38414F', borderRadius: 12, background: '#11151C', color: '#FFFFFF', fontSize: 16, padding: '0 15px' }} /><button className="b btn" type="submit" disabled={!line.trim()} style={{ height: 48, borderRadius: 12 }}>Add</button></form>
    {err && <p className="err" role="alert" style={{ marginTop: 10 }}>{err}</p>}
    {d.memory.length > 0 && <div className="card" style={{ padding: '4px 20px', marginTop: 16 }}>{d.memory.map((m) => <div key={m.id} className="ln" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0' }}><input aria-label="Memory line" maxLength={200} value={m.line} onChange={(e) => edit(m.id, e.target.value)} onBlur={(e) => e.target.value.trim() ? act('PATCH', { id: m.id, line: e.target.value }) : load()} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} style={{ flex: 1, minWidth: 0, height: 44, border: 0, background: 'transparent', color: '#ECEEF2', fontSize: 16, borderRadius: 6, padding: '0 4px' }} /><button className="b btn gh" onClick={() => act('DELETE', { id: m.id })} style={{ height: 40, padding: '0 14px', fontSize: 15 }}>Remove</button></div>)}</div>}</div>;
}
const COINS = [['ETH', 'eth'], ['SOL', 'sol'], ['USDC', 'usdc'], ['USDT', 'usdt']];
function Balance({ d, ready }) {
  return <div className="pg"><h1>Balance</h1><div className="cols" style={{ marginTop: 26 }}>
    <div className="card" style={{ padding: 24 }}><div className="num" style={{ fontSize: 52, fontWeight: 500, letterSpacing: '-0.04em', lineHeight: 1.1 }}>{usd(d.balance)}</div><div className="mu">It does not expire.</div>
      <div style={{ borderTop: '1px solid #222833', marginTop: 22, paddingTop: 20 }}><div style={{ fontWeight: 500 }}>Adding money opens soon</div><p className="mu" style={{ marginTop: 4 }}>You will be able to add $5, $20 or $50 with any of these.</p><div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 20px', marginTop: 16 }}>{COINS.map(([n, i]) => <span key={n} style={{ display: 'flex', alignItems: 'center', gap: 8 }}><img src={`/a/${i}.svg`} alt="" width="24" height="24" />{n}</span>)}</div></div></div>
    <div><h2>Recent</h2><div className="card" style={{ padding: '4px 18px' }}>{d.ledger.length ? d.ledger.map((h) => <div key={h.id} className="ln" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 0', lineHeight: 1.4 }}><span style={{ minWidth: 0 }}><span className="cut" style={{ display: 'block' }}>{h.label}</span><span className="mu sm">{ready ? when(h.at) : '\u00a0'}</span></span><span className="num" style={{ color: h.micros > 0 ? '#8CC9A1' : '#C3CAD5', whiteSpace: 'nowrap' }}>{h.micros > 0 ? '+' : ''}{usd(h.micros)}</span></div>) : <p className="mu" style={{ padding: '14px 0' }}>Nothing yet.</p>}</div></div>
  </div></div>;
}
