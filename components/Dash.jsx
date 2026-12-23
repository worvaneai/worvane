'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BIG_MICROS, CHANGE_MICROS, OWN_MICROS, REPEAT, SHOT, WORKERS, canBeBig, canRepeat, readShot } from '@/lib/workers';
import { Answer, Ic, Mark, P, api, upload } from './bits';
import { BOARD_CSS, Fresh, Gallery, MonthBill, TaskRow, WorkerRows, canFresh } from './Board';
import { LiveScreen } from './Computer';
import { MAKE_CSS, Made, ShotPick, SiteView, shotPrice, shrink } from './Make';
import { Desk } from './Desk';
import { AddMoney, TakeMoney, WalletMaker } from './Pay';
import { Scene } from './Scene';
import { Seal, tint } from './Seal';
import { Ways } from './Ways';

const CSS = `
button,input,textarea,select{font-family:inherit}p,h1,h2,h3{margin:0}p{text-wrap:pretty}a{color:inherit}
:focus-visible{outline:2px solid var(--hot);outline-offset:2px}
.hill{position:relative;height:420px;overflow:hidden;--t:-150px}.hill::after{content:'';position:absolute;inset:auto 0 0;height:55%;background:linear-gradient(rgba(18,21,27,0),#12151B 96%)}
.shell{display:grid;grid-template-columns:248px minmax(0,1fr);min-height:100vh;min-height:100dvh}
.mob{display:none!important}
.b{transition:background .18s,opacity .18s,border-color .18s}.b:hover{opacity:.86}.b:disabled{cursor:default;opacity:1}.nv:hover{background:var(--up)}
.side{background:var(--deep);padding:20px 16px;box-sizing:border-box;display:flex;flex-direction:column;position:sticky;top:0;height:100vh;height:100dvh;overflow:auto}
.pg{max-width:1080px;margin:0 auto;padding:56px 40px 88px;box-sizing:border-box}
.pg h1,.hi{font-weight:480;letter-spacing:-.03em;font-size:44px;line-height:1.08;text-wrap:balance}
.pg h2{font-size:22px;font-weight:480;letter-spacing:-.014em;line-height:1.25;margin-bottom:14px}
.cols{display:grid;grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);gap:clamp(36px,5vw,72px);align-items:start}
.card{background:var(--pan);border-radius:14px}.rows{background:none;border-radius:0;border-top:1px solid var(--ln)}.rows>.ln:last-child{border-bottom:1px solid var(--ln)}.rows .nv{border-radius:0}.wk{background:none;border-radius:0;border-top:1px solid var(--ln);display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px 28px;align-items:center;padding:18px 0}.wk .num{min-width:92px;text-align:right}.sect{background:none;border-radius:0;border-top:1px solid var(--ln);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:20px clamp(32px,6vw,88px);padding:30px 0 44px}.sect:first-of-type{margin-top:40px}
.mu{color:var(--mu)}.sm{font-size:15px}.num{font-variant-numeric:tabular-nums}
.ln+.ln{box-shadow:inset 0 1px 0 var(--ln)}
.cut{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nav{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;height:44px;border:0;border-radius:10px;background:transparent;color:var(--sf);font-size:16px;padding:0 11px;cursor:pointer;text-decoration:none}
.nav[aria-current=page]{background:var(--up);color:var(--tx)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 20px;border:0;border-radius:99px;font-size:16px;font-weight:560;cursor:pointer;background:var(--hot);color:var(--ink);text-decoration:none;white-space:nowrap;box-sizing:border-box}
.btn:disabled{background:var(--off);color:var(--sf)}
.gh{background:rgba(255,255,255,.1);color:var(--tx);font-weight:480}
.sq{display:grid;place-items:center;width:40px;height:40px;border:0;border-radius:10px;background:transparent;color:var(--tx);cursor:pointer;padding:0;flex:none}.sq:hover{background:var(--up)}
.sw{position:relative;width:42px;height:26px;border-radius:99px;border:0;padding:0;cursor:pointer;flex:none;transition:background .2s;background:var(--off)}.sw[aria-checked=true]{background:#6489BC}.sw::before{content:'';position:absolute;inset:-9px}.sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}.sw[aria-checked=true]::after{transform:translateX(16px)}
.sel{height:40px;border-radius:99px;border:0;background:rgba(255,255,255,.1);color:var(--tx);font-size:15px;padding:0 13px}select.sel{appearance:none;padding-right:34px;background:rgba(255,255,255,.1) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%23A9AFBA' stroke-width='1.8' stroke-linecap='round'%3E%3Cpath d='M1.500 1.500L6 6l4.500-4.500'/%3E%3C/svg%3E") no-repeat right 14px center}.sel option{background:#272D38}
.desk{display:flex;flex-direction:column;height:100vh;height:100dvh;min-width:0}
.tv{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);height:calc(100vh - 61px);height:calc(100dvh - 61px)}
.tv.alone{grid-template-columns:minmax(0,1fr)}.tv.alone>.chat{width:100%;max-width:800px;margin:0 auto}
.chat{display:flex;flex-direction:column;min-width:0;min-height:0}.talk{flex:1;overflow:auto;padding:24px 22px;display:flex;flex-direction:column;gap:18px;box-sizing:border-box}
.me{align-self:flex-end;max-width:84%;background:#2E3A4C;border-radius:18px 18px 5px 18px;padding:11px 15px;white-space:pre-wrap;overflow-wrap:anywhere}
.pane{background:var(--deep);display:flex;flex-direction:column;min-width:0;min-height:0;padding:0 12px 12px}
.ans{line-height:1.6;overflow-wrap:anywhere}.ans>*+*{margin-top:12px}.ans ul,.ans ol{margin-bottom:0;padding-left:22px}.ans li+li{margin-top:6px}.ans h3{font-size:17px;font-weight:600}.ans a{color:#A9C8EC;text-underline-offset:3px;text-decoration-color:#4C6E93}
.tbl{overflow-x:auto}.tbl table{border-collapse:collapse;font-size:15px}.tbl th,.tbl td{text-align:left;padding:8px 14px 8px 0;border-bottom:1px solid var(--ln);vertical-align:top}.tbl th{font-weight:500;color:var(--sf)}
summary{cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}
.in{width:100%;box-sizing:border-box;border:1px solid var(--bd);border-radius:12px;background:var(--bg);color:var(--tx);font-size:16px;padding:0 15px;height:48px}
.chip{height:40px;padding:0 15px;border-radius:99px;border:0;background:rgba(255,255,255,.08);color:var(--tx);font-size:15px;cursor:pointer;display:inline-flex;align-items:center;gap:7px;box-sizing:border-box;max-width:100%}.chip[aria-pressed=true]{background:var(--tx);color:#1A1F28;font-weight:560}
.ask{border:0;background:#2E2925;border-radius:14px;padding:18px 20px}
.quo{white-space:pre-wrap;overflow-wrap:anywhere;color:#EADFD6;margin-top:12px;max-height:260px;overflow:auto}
.err{color:var(--hot);font-size:15px}
textarea::placeholder,input::placeholder{color:var(--mu);opacity:1}
${MAKE_CSS}${BOARD_CSS}
@media (max-width:900px){
.shell{grid-template-columns:minmax(0,1fr);min-height:0}.side{display:none!important}.mob{display:flex!important}
.pg{padding:34px 20px 64px}.pg h1{font-size:38px}.wk{grid-template-columns:minmax(0,1fr) auto;column-gap:14px}.wk .num{min-width:0;align-self:start;margin-top:2px}.wk .act{grid-column:1/-1}.sect{grid-template-columns:minmax(0,1fr);padding:26px 0 36px}.cols{grid-template-columns:minmax(0,1fr)}.hill{height:470px;--wp:max(100%,470px);--tp:-108px}.pg.top{margin-top:-436px!important}.pg.top form{margin-top:112px!important}
.tv{grid-template-columns:minmax(0,1fr);height:calc(100vh - 189px);height:calc(100dvh - 189px)}.desk{height:calc(100vh - 66px);height:calc(100dvh - 66px)}.tv.alone{height:calc(100vh - 127px);height:calc(100dvh - 127px)}.off{display:none!important}.pane{border-left:0}.hide{display:none!important}
}
`;
const EVERY = { 120: 'every 2 hours', 360: 'every 6 hours', 1440: 'every day' };
const QUICK = { 5: 'every 5 minutes', 10: 'every 10 minutes', 60: 'every hour', 1440: 'every day' };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const APP = { gmail: ['Gmail', 'gmail'], calendar: ['Calendar', 'googlecalendar'], sheets: ['Sheets', 'googlesheets'], notion: ['Notion', 'notion'], github: ['GitHub', 'github'] };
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
/** The same inside a sentence. */
const soon = (d) => when(d).replace(/^(Today|Tomorrow)/, (w) => w.toLowerCase());
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const nth = (n) => n + (n > 10 && n < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
const spoken = (s) => ({ day: 'every day', weekday: 'every weekday', week: `every ${DAYS[s.day]}`, month: `on the ${nth(s.day)} of every month` })[s.every] + ' at ' + s.at;
/** Any worker by its id, also one the user made, or made and deleted. */
const workerOf = (d, id) => WORKERS[id] ?? { name: d.workers.find((w) => 'my:' + w.id === id)?.name ?? 'Your worker', micros: OWN_MICROS, files: d.workers.find((w) => 'my:' + w.id === id)?.uses.includes('files'), hint: 'Describe a task', examples: [], apps: [] };

export function Dash({ first }) {
  const go = useRouter();
  const path = usePathname();
  const [, , view = 'home', id] = path.split('/');
  const [d, setD] = useState(first);
  const [menu, setMenu] = useState(false);
  const [hush, setHush] = useState('');
  // Dates depend on the reader's time zone, so they are drawn in the browser only.
  const [ready, setReady] = useState(false);
  const load = useCallback(() => api('me').then(setD, () => {}), []);
  const busy = d.tasks.some((t) => t.status === 'working');
  useEffect(() => {
    setReady(true);
    try { setHush(localStorage.getItem('hush') ?? ''); } catch {}
    if (zone() !== first.user.tz) api('me', 'PATCH', { tz: zone() }).catch(() => {});
  }, []); // eslint-disable-line
  useEffect(() => {
    setMenu(false);
    load();
  }, [path, load]);
  useEffect(() => {
    const t = setInterval(() => document.hidden || load(), busy ? 3000 : 30_000);
    return () => clearInterval(t);
  }, [busy, load]);
  const out = async (all) => {
    await api('auth/out', 'POST', { all }).catch(() => {});
    location.href = '/';
  };
  const NAV = [['home', '/app', 'Tasks', P.tasks], ['schedule', '/app/schedule', 'Schedule', P.sched], ['workers', '/app/workers', 'Workers', P.workers], ['computer', '/app/computer', 'Computer', P.pc], ['files', '/app/files', 'Files', P.file], ['apps', '/app/apps', 'Apps', P.apps], ['memory', '/app/memory', 'Memory', P.mem], ['balance', '/app/balance', 'Balance', P.pay]];
  const nav = NAV.map(([k, to, n, i]) => <Link key={k} className="nav nv" href={to} aria-current={view === k || (view === 't' && k === 'home') ? 'page' : undefined}><Ic d={i} />{n}{k === 'home' && d.approvals.length > 0 && <span className="num" aria-label={`${d.approvals.length} waiting for you`} style={{ marginLeft: 'auto', background: 'var(--hot)', color: 'var(--ink)', borderRadius: 99, fontSize: 13, fontWeight: 600, minWidth: 20, height: 20, lineHeight: '20px', textAlign: 'center' }}>{d.approvals.length}</span>}</Link>);
  const props = { d, setD, load, go, ready, out };
  const View = { schedule: Schedule, workers: Workers, computer: Desk, files: Files, apps: Apps, memory: Memory, balance: Balance, account: Account, owner: Owner }[view] ?? Home;

  return (
    <div style={{ background: 'var(--bg)', fontSize: 16, lineHeight: 1.5, position: 'relative', letterSpacing: '.002em' }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <header className="mob" style={{ alignItems: 'center', justifyContent: 'space-between', height: 66, boxSizing: 'border-box', padding: '0 12px 0 20px', background: 'var(--deep)', position: 'relative', zIndex: 22 }}>
        <Link href="/app" style={{ display: 'flex', alignItems: 'center', gap: 9, color: 'var(--tx)', fontSize: 19, fontWeight: 560, padding: '8px 0', textDecoration: 'none' }}><Mark />Worvane</Link>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link className="btn gh num" href="/app/balance" style={{ padding: '0 16px' }}>{usd(d.balance)}</Link>
          <button className="sq" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu" style={{ height: 44, width: 44 }}><Ic d={menu ? P.x : P.menu} size={23} w={1.8} /></button>
        </div>
      </header>
      {menu && <>
        <button onClick={() => setMenu(false)} aria-label="Close menu" style={{ position: 'fixed', inset: 0, zIndex: 20, border: 0, background: 'rgba(5,8,12,0.66)' }} />
        <nav aria-label="Main" style={{ position: 'absolute', zIndex: 21, top: 66, left: 0, right: 0, background: 'var(--deep)', padding: '6px 10px 16px', boxShadow: '0 30px 50px -20px rgba(0,0,0,.6)' }}>
          {nav}<Link className="nav nv" href="/app/account" aria-current={view === 'account' ? 'page' : undefined}><Ic d={P.me} />Account</Link><Link className="nav nv" href="/help"><Ic d={P.help} />Help</Link>
        </nav>
      </>}
      <div className="shell">
        <aside className="side">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '4px 10px 18px', fontSize: 19, fontWeight: 560, textDecoration: 'none', color: 'var(--tx)' }}><Mark />Worvane</Link>
          <Link className="b btn" href="/app" style={{ height: 46, flex: 'none' }}><Ic d={P.plus} size={17} />New task</Link>
          <nav aria-label="Main" style={{ marginTop: 16 }}>{nav}</nav>
          <div style={{ flex: 1, minHeight: 30 }} />
          <div style={{ padding: '0 11px 14px' }}>
            <div className="mu sm">Balance</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}><span className="num" style={{ fontSize: 25, fontWeight: 500, letterSpacing: '-0.02em' }}>{usd(d.balance)}</span><Link className="b btn gh" href="/app/balance" style={{ height: 38, padding: '0 16px', fontSize: 15 }}>Add</Link></div>
          </div>
          <Link className="nav nv" href="/app/account" aria-current={view === 'account' ? 'page' : undefined} style={{ marginTop: 8, flex: 'none' }}><Ic d={P.me} /><span className="cut">{d.user.name}</span></Link>
          <Link className="nav nv" href="/help" style={{ flex: 'none' }}><Ic d={P.help} />Help</Link>
        </aside>
        <main style={{ minWidth: 0 }}>{d.notice && view !== 't' && d.notice !== hush && <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '11px 20px', background: 'var(--up)', borderBottom: '1px solid var(--ln)', position: 'relative', zIndex: 2 }}><span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{d.notice}</span><button className="sq" aria-label="Close this message" onClick={() => { setHush(d.notice); try { localStorage.setItem('hush', d.notice); } catch {} }}><Ic d={P.x} /></button></div>}{view === 't' && id ? <Task key={id} id={id} {...props} /> : <View {...props} />}</main>
      </div>
    </div>
  );
}

/** Something a worker wants to do outside Worvane, with the exact words or values. */
function Approval({ a, done, name }) {
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState('');
  const answer = async (yes) => {
    setBusy(yes ? 'y' : 'n');
    try { setNote((await api('approvals/' + a.id, 'POST', { yes })).result); } catch (e) { setNote(e.message); }
    setBusy('');
    done();
  };
  const x = a.args;
  const facts = [x.subject && ['Subject', x.subject], x.from && ['From', x.from.replace('T', ' ').slice(0, 16)], x.to && x.from && ['Until', x.to.replace('T', ' ').slice(0, 16)], x.guests?.length && ['Guests', x.guests.join(', ')], x.place && ['Place', x.place], x.files && ['Files', x.files.map((f) => f.path).join(', ')], x.link && ['Sheet', x.link]].filter(Boolean);
  const waiting = !note && (!a.status || a.status === 'waiting');
  return <div className="ask"><div style={{ display: 'flex', alignItems: 'center', gap: 13 }}><span style={{ display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: 10, background: '#FFFFFF', flex: 'none' }}><img src={`/a/${APP[a.app]?.[1]}.svg`} alt="" width="22" height="22" /></span><div style={{ lineHeight: 1.38, minWidth: 0 }}><div style={{ fontWeight: 500, overflowWrap: 'anywhere' }}>{a.summary}</div>{name && <div className="sm" style={{ color: '#C3B3A6' }}>{name}</div>}</div></div>
    {facts.length > 0 && <div className="sm" style={{ marginTop: 12, color: '#DCCFC5', display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr)', gap: '3px 14px' }}>{facts.map(([k, v]) => [<span key={k} style={{ color: '#B09F92' }}>{k}</span>, <span key={k + 'v'} style={{ overflowWrap: 'anywhere' }}>{v}</span>])}</div>}
    {x.text && <p className="quo">{x.text}</p>}
    {x.rows && <div className="tbl" style={{ marginTop: 12, maxHeight: 220, overflow: 'auto' }}><table><tbody>{x.rows.slice(0, 30).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table>{x.rows.length > 30 && <p className="sm" style={{ color: '#B09F92' }}>And {x.rows.length - 30} more rows.</p>}</div>}
    {x.files && x.files.map((f) => <details key={f.path} style={{ marginTop: 10 }}><summary style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>{f.path}</summary><pre className="quo sm" style={{ fontFamily: 'ui-monospace, monospace', margin: '8px 0 0' }}>{f.content}</pre></details>)}
    {waiting ? <div style={{ display: 'flex', gap: 9, marginTop: 15 }}><button className="b btn" disabled={!!busy} onClick={() => answer(true)}>{busy === 'y' ? 'One moment' : 'Approve'}</button><button className="b btn" disabled={!!busy} onClick={() => answer(false)} style={{ background: 'rgba(255,255,255,.12)', color: 'var(--tx)', fontWeight: 480 }}>Reject</button></div> : <p role="status" style={{ marginTop: 12, color: '#DCCFC5' }}>{note || a.result || 'Working on it'}</p>}
  </div>;
}

/** Files that wait to go in with a message. */
function useFiles() {
  const [files, setFiles] = useState([]);
  const [err, setErr] = useState('');
  const add = async (list) => {
    setErr('');
    for (const f of [...list].slice(0, 6 - files.length)) {
      const key = Math.random();
      setFiles((l) => [...l, { key, name: f.name }]);
      try {
        const r = await upload(await shrink(f));
        setFiles((l) => l.map((x) => (x.key === key ? { ...x, id: r.id, name: r.name } : x)));
      } catch (e) {
        setErr(e.message);
        setFiles((l) => l.filter((x) => x.key !== key));
      }
    }
  };
  return { files, err, add, clear: () => setFiles([]), drop: (key) => setFiles((l) => l.filter((x) => x.key !== key)), ids: files.map((f) => f.id).filter(Boolean), wait: files.some((f) => !f.id) };
}
const FileChips = ({ f }) => f.files.map((x) => <span key={x.key} className="chip" style={{ paddingRight: 4, cursor: 'default' }}><Ic d={P.file} size={16} /><span className="cut">{x.id ? x.name : 'Adding ' + x.name}</span><button type="button" aria-label={'Remove ' + x.name} onClick={() => f.drop(x.key)} className="sq" style={{ width: 28, height: 28 }}><Ic d={P.x} size={15} /></button></span>);
const DOCS = '.csv,.tsv,.xlsx,.xlsm,.docx,.pdf,.txt,.md,.json,.html,.xml,.yaml,.yml', PICS = 'image/png,image/jpeg,image/webp';
/** Only Builder and Studio can work with pictures, and Studio with nothing else. */
const takes = (w) => (w === 'studio' ? PICS : w === 'builder' ? PICS + ',' + DOCS : DOCS);
const FileButton = ({ f, bare, w }) => <label className={bare ? 'sq' : 'chip'} style={{ position: 'relative', cursor: 'pointer' }}><Ic d={P.clip} size={bare ? 19 : 16} />{!bare && (w === 'studio' ? 'Start from a picture' : w === 'builder' ? 'Add pictures or files' : 'Add a file')}<input type="file" multiple aria-label="Add a file" accept={takes(w)} onChange={(e) => { f.add(e.target.files); e.target.value = ''; }} style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', cursor: 'pointer', fontSize: 0 }} /></label>;

function When({ v, set }) {
  return <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 8 }}>
    <select className="sel" aria-label="How often" value={v.every} onChange={(e) => set({ ...v, every: e.target.value, day: e.target.value === 'week' ? 1 : e.target.value === 'month' ? 1 : undefined })}>{Object.entries(REPEAT).filter(([k]) => v.once || k !== 'once').map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
    {v.every === 'week' && <select className="sel" aria-label="Day" value={v.day} onChange={(e) => set({ ...v, day: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 0].map((i) => <option key={i} value={i}>{DAYS[i]}</option>)}</select>}
    {v.every === 'month' && <select className="sel" aria-label="Day" value={v.day} onChange={(e) => set({ ...v, day: Number(e.target.value) })}>{Array.from({ length: 28 }, (_, i) => <option key={i} value={i + 1}>{nth(i + 1)}</option>)}</select>}
    {v.every !== 'once' && <input className="sel" type="time" aria-label="Time" required value={v.at} onChange={(e) => set({ ...v, at: e.target.value })} />}
  </span>;
}

const LABEL = { working: 'working', done: 'finished', failed: 'not finished, money returned', watching: 'watching', paused: 'switched off', waiting: 'needs your approval' };
/** What a new account can start with, one per worker. */
const FIRST = [['researcher', 0], ['monitor', 1], ['builder', 1], ['studio', 0]];
function Home({ d, load, go, ready }) {
  const [w, setW] = useState(WORKERS[d.user.first] ? d.user.first : 'researcher');
  const [ask, setAsk] = useState('');
  const [err, setErr] = useState(null);
  const [sending, setSending] = useState(false);
  const [rep, setRep] = useState({ every: 'once', at: '08:00', once: true });
  const [size, setSize] = useState(false);
  const [shot, setShot] = useState(SHOT);
  const big = size && canBeBig(w);
  const box = useRef(null);
  const f = useFiles();
  // What was typed on the front page is still there after signing in.
  useEffect(() => { try { const a = JSON.parse(sessionStorage.getItem('ask') ?? 'null'); sessionStorage.removeItem('ask'); if (a && WORKERS[a.w]) { setW(a.w); setAsk(String(a.text ?? '').slice(0, 6000)); } } catch {} }, []);
  useEffect(() => { const k = new URLSearchParams(location.search).get('worker'); if (k && (WORKERS[k] || k.startsWith('my:'))) { setW(k); box.current?.focus(); } }, []);
  const k = workerOf(d, w);
  const ok = ask.trim().length > 3 && !sending && !f.wait;
  const start = async (e) => {
    e?.preventDefault();
    if (!ok) return box.current?.focus();
    setSending(true);
    setErr(null);
    try {
      const r = await api('tasks', 'POST', { worker: w, ask, files: k.files ? f.ids : [], repeat: !canRepeat(w) || big ? undefined : rep, big, shot: w === 'studio' ? shot : undefined, tz: zone() });
      await load();
      go.push('/app/t/' + r.id);
    } catch (x) {
      setErr(x);
      setSending(false);
    }
  };
  const news = d.tasks.filter((t) => t.alert);
  const next = [...d.watches.map((x) => ({ ...x, sub: x.kind === 'page' ? host(x.url) : x.value })), ...d.plans.map((x) => ({ ...x, sub: workerOf(d, x.worker).name }))].filter((x) => x.on).sort((a, b) => new Date(a.next) - new Date(b.next));
  const top = d.tasks.find(canFresh);
  const nextOf = Object.fromEntries(d.watches.map((x) => [x.id, x]));
  return <>
    <div className="hill"><Scene /></div>
    <div className="pg top" style={{ position: 'relative', marginTop: -352, paddingTop: 0 }}>
      <h1 style={{ fontSize: 'clamp(36px, 4.4vw, 62px)', lineHeight: 1.04, letterSpacing: '-.036em', textAlign: 'center' }}>What should we do, {d.user.name.split(' ')[0]}?</h1>
      {!d.tasks.length && d.ledger.some((l) => l.label === 'First task, on us') && d.balance > 0 && <p style={{ textAlign: 'center', marginTop: 10, color: 'var(--tx)', textShadow: '0 1px 12px rgba(16,22,36,0.6)' }}>Your first task is on us. It covers every worker except Builder and Studio.</p>}
      <form onSubmit={start} onDragOver={(e) => k.files && e.preventDefault()} onDrop={(e) => { if (k.files && e.dataTransfer.files.length) { e.preventDefault(); f.add(e.dataTransfer.files); } }} style={{ maxWidth: 896, margin: '30px auto 0', background: 'var(--pan)', borderRadius: 22, padding: 18, boxShadow: '0 40px 80px -30px rgba(0,0,0,.8)' }}>
        <textarea ref={box} aria-label="Describe a task" placeholder={k.hint} value={ask} maxLength={6000} rows={2} onChange={(e) => { setAsk(e.target.value); setErr(null); }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer: fine)').matches) start(e); }} style={{ display: 'block', width: '100%', boxSizing: 'border-box', border: 0, background: 'transparent', color: 'var(--tx)', fontSize: 17, lineHeight: 1.5, padding: '3px 5px', resize: 'none', outline: 'none', borderRadius: 6, fieldSizing: 'content', maxHeight: 260 }} />
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 10 }}>
          {[...Object.entries(WORKERS), ...d.workers.map((x) => ['my:' + x.id, x])].map(([id, x]) => <button key={id} type="button" className="b chip pk" aria-pressed={id === w} style={{ '--wc': tint(id) }} onClick={() => { setW(id); setErr(null); }}><Seal id={id} size={17} color={id === w ? '#14171D' : undefined} /><span className="cut">{x.name}</span></button>)}
        </div>
        {w !== 'monitor' && <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 12 }}>{k.files && <>{w === 'studio' && <ShotPick v={shot} set={setShot} />}<FileButton f={f} w={w} /><FileChips f={f} /></>}{canBeBig(w) && <button type="button" className="b chip" aria-pressed={big} onClick={() => { setSize(!big); setErr(null); }}>Big task</button>}{!big && canRepeat(w) && <When v={rep} set={setRep} />}</div>}
        {w === 'assistant' && !d.apps.length && <p className="mu sm" style={{ marginTop: 12 }}>Assistant works in your own apps. <Link href="/app/apps" style={{ color: 'var(--tx)' }}>Connect one first</Link>, so it has something to work with.</p>}
        {w === 'builder' && <p className="mu sm" style={{ marginTop: 12 }}>You get a site that opens in any browser, with a private preview first. Changes cost {usd(CHANGE_MICROS)} each. It has no logins, payments or database behind it.</p>}
        {big && <p className="mu sm" style={{ marginTop: 12 }}>For work that is too much for one go. It is split into parts and can take half an hour. You can close this page: the answer waits here, and in Telegram or Discord if you connected one.</p>}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--ln)' }}><span className="mu sm">{w === 'studio' ? shotPrice(shot) : usd(big ? BIG_MICROS : k.micros)}{w === 'monitor' ? ' a day' : canRepeat(w) && !big && rep.every !== 'once' ? ' each time' : ''}, {w === 'studio' ? (shot.kind === 'video' ? 'one video with sound' : 'one picture') : 'computer and AI included'}</span><button className="b btn" type="submit" disabled={!ok}>{sending ? 'Starting' : 'Start task'}</button></div>
        {(err || f.err) && <p className="err" role="alert" style={{ marginTop: 12 }}>{err?.message ?? f.err}{err?.code === 'balance' && <> <Link href="/app/balance">Add money</Link></>}</p>}
      </form>
      <div style={{ marginTop: 72 }}>
        {d.approvals.length > 0 && <><h2>Waiting for you</h2><div style={{ display: 'grid', gridTemplateColumns: d.approvals.length > 1 ? 'repeat(auto-fit, minmax(min(100%, 430px), 1fr))' : 'minmax(0, 720px)', gap: 12, alignItems: 'start', marginBottom: 56 }}>{d.approvals.map((a) => <Approval key={a.id} a={a} name={workerOf(d, a.worker).name} done={() => setTimeout(load, 2500)} />)}</div></>}
        {news.length > 0 && <><h2>New from your workers</h2><div style={{ marginBottom: 56 }}>{news.map((t) => <Link key={t.id} href={'/app/t/' + t.id} className="b ask" style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 10, textDecoration: 'none' }}><Seal id={t.worker} size={30} /><span style={{ minWidth: 0, lineHeight: 1.4 }}><span className="cut" style={{ display: 'block', fontWeight: 500 }}>{t.title}</span><span style={{ display: 'block', color: '#DCCFC5', overflowWrap: 'anywhere' }}>{t.alert}</span></span></Link>)}</div></>}
        {top && <><h2>Your latest</h2><Fresh t={top} name={workerOf(d, top.worker).name} when={ready && when(top.updated_at)} /></>}
      </div>
      <div className="cols">
        <div>
          <h2>{top ? 'Earlier' : d.tasks.length ? 'Tasks' : 'Try one of these'}</h2>
          {d.tasks.length ? <div className="card rows">{d.tasks.filter((t) => t !== top).map((t) => <TaskRow key={t.id} t={t} name={workerOf(d, t.worker).name} note={t.status === 'watching' && ready && nextOf[t.id] ? `next check at ${clock(nextOf[t.id].next)}` : LABEL[t.status]} />)}{d.tasks.length === 1 && top && <p className="mu" style={{ padding: '16px 0' }}>Your next tasks show here.</p>}</div>
            : <div className="card rows">{FIRST.map(([id, n]) => { const x = WORKERS[id].examples[n]; return <button key={id} className="nv ln" onClick={() => { setW(id); setAsk(x); setErr(null); box.current?.focus(); }} style={{ display: 'flex', alignItems: 'center', gap: 18, width: '100%', minHeight: 72, padding: '12px 0', border: 0, background: 'transparent', color: 'var(--tx)', fontSize: 16, lineHeight: 1.38, textAlign: 'left', cursor: 'pointer' }}><Seal id={id} size={27} /><span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 500 }}>{x}</span><span className="mu sm">{WORKERS[id].name}</span></span><span className="num" style={{ color: 'var(--sf)', whiteSpace: 'nowrap' }}>{usd(WORKERS[id].micros)}{id === 'monitor' && ' a day'}</span></button>; })}</div>}
        </div>
        <div>
          <h2>Next up</h2>
          <div className="card rows" style={{ padding: 0 }}>{next.length ? next.slice(0, 5).map((s) => <Link key={s.id} href={'/app/t/' + s.id} className="ln" style={{ display: 'block', padding: '13px 0', lineHeight: 1.38, textDecoration: 'none' }}><span style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span className="cut">{s.title}</span><span className="num" style={{ color: 'var(--sf)', whiteSpace: 'nowrap' }}>{ready && (day(s.next) === 'Today' ? clock(s.next) : day(s.next))}</span></span><span className="mu sm cut" style={{ display: 'block' }}>{s.sub}</span></Link>) : <p className="mu" style={{ padding: '14px 0' }}>Watches and repeating tasks show here with their next time.</p>}</div>
          <h2 style={{ marginTop: 52 }}>Spent this week</h2>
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
  return <div style={{ borderTop: '1px solid var(--ln)', paddingTop: 16 }}><div className="num" style={{ fontSize: 44, fontWeight: 440, letterSpacing: '-.035em', lineHeight: 1.1 }}>{usd(Math.max(0, sums.reduce((a, b) => a + b, 0)))}</div>
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 100, marginTop: 20 }}>{days.map((x, i) => <div key={i} title={usd(Math.max(0, sums[i]))} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', gap: 6, textAlign: 'center', fontSize: 13, color: 'var(--mu)' }}><div style={{ height: Math.max(3, (Math.max(0, sums[i]) / top) * 74), background: i === 6 ? 'var(--hot)' : '#6F86A6', borderRadius: 4 }} />{ready ? x.toLocaleDateString('en-US', { weekday: 'short' }) : '\u00a0'}</div>)}</div></div>;
}


const STEP = { part: ['', ''], write_file: ['Writing', 'Wrote'], edit_file: ['Changing', 'Changed'], read_site: ['Reading', 'Read'], remove_file: ['Removing', 'Removed'], look: ['Trying it on a computer and a phone', 'Tried it on a computer and a phone'], order: ['Planning the shot', 'Planned the shot'], draw: ['Making', 'Made'], film: ['Filming, which can take a few minutes:', 'Filmed'], search: ['Searching for', 'Searched for'], open: ['Opening', 'Read'], find: ['Looking for', 'Looked for'], links: ['Looking through links for', 'Looked through links for'], read_file: ['Reading', 'Read'], save_document: ['Writing', 'Wrote'], mail_search: ['Searching your mail for', 'Searched your mail for'], mail_read: ['Reading an email', 'Read an email'], mail_file: ['Filing emails:', 'Filed emails:'], mail_draft: ['Drafting', 'Drafted'], mail_send: ['Preparing', 'Prepared'], calendar_list: ['Reading your calendar', 'Read your calendar'], calendar_add: ['Preparing', 'Prepared'], sheet_read: ['Reading your sheet', 'Read your sheet'], sheet_write: ['Preparing rows', 'Prepared rows'], notion_search: ['Searching Notion for', 'Searched Notion for'], notion_read: ['Reading a Notion page', 'Read a Notion page'], notion_page: ['Preparing', 'Prepared'], github_list: ['Reading GitHub', 'Read GitHub'], github_read: ['Reading a file on GitHub', 'Read a file on GitHub'], github_issue: ['Preparing', 'Prepared'], github_pr: ['Preparing', 'Prepared'], hand_over: ['Needs you:', 'You helped:'] };
const FAILED = { part: 'Not done:', write_file: 'Could not write', edit_file: 'Tried to change', order: 'Could not plan', draw: 'Could not make', film: 'Could not film', open: 'Could not open', python: 'Tried', read_file: 'Could not read', save_document: 'Could not save', hand_over: 'Went on without you:' };
function stepText(s, now) {
  const text = s.do === 'open' ? host(s.text) : s.do === 'find' && /[\\|()^*+?[\]]/.test(s.text) ? 'details on the page' : s.text;
  if (s.state === 'failed' && s.do === 'look') return 'Could not try it out';
  if (s.state === 'failed') return `${FAILED[s.do] ?? 'Got nothing from'} ${text || 'this step'}`;
  return s.do === 'part' ? text : s.do === 'python' ? text || 'Working in Python' : `${(STEP[s.do] ?? ['Using ' + s.do, 'Used ' + s.do])[now ? 0 : 1]} ${text}`;
}
const PICTURE = /\.(png|jpe?g|webp)$/i;
const size = (n) => (n > 999_999 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1000)) + ' KB');
const FileRow = ({ f }) => <a className="b" href={'/api/files/' + f.id} download style={{ display: 'flex', alignItems: 'center', gap: 13, background: 'var(--pan)', borderRadius: 13, padding: '12px 16px', textDecoration: 'none' }}><span style={{ color: 'var(--sf)', display: 'flex' }}><Ic d={P.file} size={20} /></span><span style={{ flex: 1, minWidth: 0, lineHeight: 1.35 }}><span className="cut" style={{ display: 'block' }}>{f.name}</span><span className="mu sm">{size(f.size)}</span></span><Ic d={P.down} /></a>;

/** A big task has many steps, so finished parts show as one line and only the part at work shows what it does. */
const shownSteps = (r) => { const all = r.steps.filter(Boolean); if (r.parts === null) return all; const at = r.status === 'working' ? all.findLast((s) => s.do === 'part' && s.state === 'start')?.part : undefined; return all.filter((s) => s.do === 'part' || s.part === undefined || s.part === at); };

function Task({ id, d, load, go, ready }) {
  const [t, setT] = useState(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('chat');
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [pick, setPick] = useState(null);
  const [sure, setSure] = useState(false);
  const [shot, setShot] = useState(null);
  const end = useRef(null);
  const f = useFiles();
  const pull = useCallback(() => api('tasks/' + id).then((x) => { setT(x); return x; }, (e) => setErr(e.message)), [id]);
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
  const k = workerOf(d, t.worker);
  const act = async (fn) => {
    setErr('');
    try { await fn(); await pull(); load(); } catch (e) { setErr(e.message); }
  };
  const want = shot ?? readShot(t.runs.findLast((r) => r.shot)?.shot);
  const price = t.worker === 'studio' ? shotPrice(want) : usd(t.site ? CHANGE_MICROS : k.micros);
  const send = async (e) => {
    e.preventDefault();
    if (!msg.trim() || sending || f.wait) return;
    setSending(true);
    await act(async () => { await api('tasks/' + id, 'POST', { ask: msg, files: f.ids, shot: t.worker === 'studio' ? want : undefined }); setMsg(''); f.clear(); setPick(null); });
    setSending(false);
  };
  const remove = async () => {
    try { await api('tasks/' + id, 'DELETE'); await load(); go.push('/app'); } catch (e) { setErr(e.message); setSure(false); }
  };
  const last = t.runs.at(-1);
  const steps = last.steps.filter(Boolean);
  const live = busy && last.live;
  const help = steps.find((s) => s.do === 'hand_over' && s.state === 'start');
  const pages = t.frames.map((x) => ({ key: x.run + x.n, src: `/api/tasks/${id}/frame/${x.run}/${x.n}`, url: x.url }));
  const shown = pick !== null && pages[pick] ? pick : pages.length - 1;
  const frame = pages[shown];
  const studio = t.worker === 'studio';
  const pictures = studio ? [] : t.files.filter((x) => x.made && PICTURE.test(x.name));
  const doing = busy && steps.at(-1);
  const spent = d.tasks.find((x) => x.id === id)?.spent;
  // Nothing to show beside the chat: it gets the whole width.
  const alone = !t.watch && !t.site && !live && !pages.length && !pictures.length && !(busy && ['researcher'].includes(t.worker));
  const pane = t.site ? 'Site' : t.watch ? 'Checks' : pages.length || live || !pictures.length ? 'Computer' : 'Charts';
  return <>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, height: 61, boxSizing: 'border-box', padding: '0 20px', borderBottom: '1px solid var(--ln)' }}>
      <Link className="sq" href="/app" aria-label="Back to tasks" style={{ marginLeft: -8 }}><Ic d={P.back} size={20} w={1.8} /></Link>
      <Seal id={t.worker} size={20} /><h1 className="cut" style={{ flex: 1, minWidth: 0, fontWeight: 500, fontSize: 16 }}>{t.title}</h1>
      {spent !== undefined && <span className="mu num">{usd(spent)}</span>}
      {!busy && (sure ? <span style={{ display: 'flex', gap: 6 }}><button className="btn" onClick={remove} style={{ height: 38, padding: '0 13px', fontSize: 15 }}>Delete</button><button className="btn gh" onClick={() => setSure(false)} style={{ height: 38, padding: '0 13px', fontSize: 15 }}>Keep</button></span> : <button className="sq" aria-label="Delete this task" onClick={() => setSure(true)}><Ic d={P.bin} /></button>)}
    </div>
    {!alone && <div className="mob" style={{ gap: 6, height: 62, boxSizing: 'border-box', padding: '10px 20px', borderBottom: '1px solid var(--ln)' }}>{[['chat', 'Chat'], ['pc', pane]].map(([v, n]) => <button key={v} onClick={() => setTab(v)} aria-pressed={tab === v} style={{ flex: 1, height: 42, border: 0, borderRadius: 99, background: tab === v ? 'var(--up)' : 'transparent', color: v === 'pc' && help ? 'var(--hot)' : '#FFFFFF', fontSize: 16, cursor: 'pointer' }}>{n}</button>)}</div>}
    <div className={'tv' + (alone ? ' alone' : '')}>
      <div className={'chat ' + (tab === 'chat' || alone ? '' : 'off')}>
        <div className="talk">
          {t.runs.map((r) => <div key={r.id} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="me">{r.ask}{t.files.filter((x) => x.run === r.id && !x.made).map((x) => <a key={x.id} href={'/api/files/' + x.id} download className="sm" style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 7 }}><Ic d={P.file} size={15} /><span className="cut">{x.name}</span></a>)}</div>
            <div aria-live="polite">
              {r.parts !== null && r.status === 'working' && r.parts > 0 && <p className="mu sm" style={{ marginBottom: 6 }}>{r.wrap ? 'Finishing early with what is there.' : `${r.steps.filter((s) => s?.do === 'part' && s.state !== 'start').length} of ${r.parts} parts done`}</p>}
              {shownSteps(r).map((s) => { const now = s.state === 'start' && r.status === 'working'; const sub = s.do !== 'part' && s.part !== undefined; return <div key={s.n} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '4px 0', marginLeft: sub ? 27 : 0, color: now ? 'var(--tx)' : 'var(--sf)', fontWeight: s.do === 'part' && now ? 500 : undefined }}><span style={{ marginTop: 4, display: 'flex', color: s.state === 'done' ? '#93CDA7' : s.state === 'failed' ? 'var(--hot)' : 'var(--mu)' }}><Ic d={s.state === 'done' ? P.ok : s.state === 'failed' ? P.x : P.clock} size={17} w={2} /></span><span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{stepText(s, now)}</span></div>; })}
              {r.status === 'working' && !shownSteps(r).some((s) => s.state === 'start' && s.do !== 'part') && <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '5px 0' }}><Mark size={17} turn />{t.worker === 'monitor' ? 'Taking the first look' : r.parts === 0 ? 'Planning the parts' : r.parts && r.steps.filter((s) => s?.do === 'part' && s.state !== 'start').length === r.parts ? 'Writing the answer' : r.steps.length ? 'Thinking' : 'Getting started'}</div>}
              {r.status === 'working' && r.parts > 1 && !r.wrap && r.steps.some((s) => s?.do === 'part' && s.state === 'done') && <button className="b btn gh" onClick={() => act(() => api('tasks/' + id, 'PATCH', { wrap: true }))} style={{ height: 38, padding: '0 14px', fontSize: 15, marginTop: 10 }}>Finish now</button>}
            </div>
            {r.answer && !r.error && <Answer text={r.answer} />}
            {studio && t.files.filter((x) => x.run === r.id && x.made).map((x) => <Made key={x.id} f={x} ready={r === last && t.runs.length > 1 ? () => end.current?.scrollIntoView({ block: 'end' }) : undefined} />)}
            {!studio && t.files.filter((x) => x.run === r.id && x.made && PICTURE.test(x.name)).map((x) => <a key={x.id} href={'/api/files/' + x.id} download aria-label={'Save ' + x.name}><img src={`/api/files/${x.id}?show`} alt={x.name.replace(PICTURE, '')} style={{ display: 'block', width: '100%', borderRadius: 13, background: '#FFFFFF' }} /></a>)}
            {t.files.some((x) => x.run === r.id && x.made) && <div style={{ display: 'grid', gap: 8 }}>{t.files.filter((x) => x.run === r.id && x.made).map((x) => <FileRow key={x.id} f={x} />)}</div>}
            {t.approvals.filter((a) => a.run === r.id).map((a) => <Approval key={a.id} a={a} done={() => { pull(); load(); }} />)}
            {t.site && r === last && r.status === 'done' && <button className="b btn mob" onClick={() => setTab('pc')} style={{ alignSelf: 'flex-start' }}>See the site</button>}
            {r.error && <p className="ask">{r.error}</p>}
            {r.status === 'done' && t.worker === 'researcher' && <a className="b btn gh" href={`/api/tasks/${id}/file/${r.id}`} style={{ alignSelf: 'flex-start', height: 38, padding: '0 14px', fontSize: 15 }}><Ic d={P.down} size={16} />Save as file</a>}
          </div>)}
          {help && <button className="b ask mob" onClick={() => setTab('pc')} style={{ color: 'var(--tx)', fontSize: 16, textAlign: 'left', cursor: 'pointer' }}>{help.text} Open the computer to do it.</button>}
          {t.watch && t.checks.filter((c) => c.alert).slice(0, 8).reverse().map((c) => <div key={c.id} className="ask" style={{ overflowWrap: 'anywhere' }}>{c.message}<div className="sm" style={{ color: '#C3B3A6', marginTop: 3 }}>{ready && when(c.at)}</div></div>)}
          {(err || f.err) && <p className="err" role="alert">{err || f.err}</p>}
          <div ref={end} />
        </div>
        {t.plan && <div style={{ margin: '0 18px 10px', display: 'flex', alignItems: 'center', gap: 12 }}><span className="mu sm" style={{ flex: 1, minWidth: 0 }}>{t.plan.on ? <>Runs {spoken(t.plan.spec)}. {ready && `Next: ${soon(t.plan.next)}.`}</> : t.plan.note ?? 'Does not repeat while this is off.'}</span><button className="sw" role="switch" aria-checked={t.plan.on} aria-label="Repeat this task" onClick={() => act(() => api('tasks/' + id, 'PATCH', { plan: true, on: !t.plan.on }))} /></div>}
        {studio && !busy && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '0 18px 10px' }}><ShotPick v={want} set={setShot} /></div>}
        {t.worker !== 'monitor' && <form onSubmit={send} style={{ margin: '0 18px 18px', borderRadius: 24, background: 'var(--pan)', padding: 8 }}>{f.files.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingBottom: 9 }}><FileChips f={f} /></div>}<div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{k.files && <FileButton f={f} bare w={t.worker} />}<input aria-label="Reply" placeholder={busy ? `${k.name} is working` : t.site ? `Ask for a change, ${price}` : studio ? `Change it, ${price}` : `Reply to ${k.name}, ${price}`} disabled={busy} maxLength={6000} value={msg} onChange={(e) => setMsg(e.target.value)} style={{ flex: 1, minWidth: 0, height: 38, border: 0, background: 'transparent', color: 'var(--tx)', fontSize: 16, borderRadius: 6, padding: k.files ? 0 : '0 12px' }} /><button className="b btn" type="submit" aria-label="Send" disabled={busy || sending || f.wait || !msg.trim()} style={{ width: 40, height: 40, padding: 0 }}><Ic d={P.up} w={2} /></button></div></form>}
        {t.watch && <div style={{ margin: '0 18px 18px', borderRadius: 14, background: 'var(--pan)', padding: '14px 18px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}><span style={{ flex: '1 1 170px', minWidth: 0, lineHeight: 1.4 }}><span style={{ display: 'block' }}>{t.watch.on ? 'Watching' : 'Switched off'}</span><span className="mu sm" style={{ display: 'block' }}>{t.watch.on ? ready && `Next check ${soon(t.watch.next)}` : 'It costs nothing while it is off.'}</span></span><Every w={t.watch} set={(every) => act(() => api('tasks/' + id, 'PATCH', { every }))} /><button className="sw" role="switch" aria-checked={t.watch.on} aria-label="Keep watching" onClick={() => act(() => api('tasks/' + id, 'PATCH', { on: !t.watch.on }))} /></div>}
      </div>
      {!alone && <div className={'pane ' + (tab === 'pc' ? '' : 'off')} style={{ overflow: 'auto' }}>
        {t.site ? <SiteView task={id} site={t.site} busy={busy} reload={pull} /> : t.watch ? <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 58, padding: '0 8px' }}><span style={{ color: 'var(--sf)' }}>{t.watch.kind ? 'What happened' : 'Checks'}</span>{t.watch.url && <a className="cut sm" href={t.watch.url} target="_blank" rel="noopener noreferrer nofollow">{host(t.watch.url)}</a>}</div>
          <div style={{ flex: 1, overflow: 'auto', borderRadius: 12, background: 'var(--bg)', padding: '20px 20px 8px' }}><div className="mu sm">{t.watch.what}</div><div style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.02em', overflowWrap: 'anywhere', lineHeight: 1.25, margin: '2px 0 14px' }}>{t.watch.value}</div>{t.checks.map((c) => <div key={c.id} className="ln" style={{ display: 'flex', gap: 14, justifyContent: 'space-between', padding: '11px 0' }}><span style={{ minWidth: 0, overflowWrap: 'anywhere', color: c.alert ? 'var(--hot)' : 'var(--sf)' }}>{c.message}</span><span className="mu sm num" style={{ whiteSpace: 'nowrap' }}>{ready && when(c.at)}</span></div>)}</div>
        </> : live ? <LiveScreen key={live.token} live={live} name={k.name} ask={help?.text} /> : pane === 'Charts' ? <>
          <div style={{ display: 'flex', alignItems: 'center', minHeight: 58, padding: '0 8px', color: 'var(--sf)' }}>Charts</div>
          <div style={{ display: 'grid', gap: 12 }}>{pictures.map((x) => <img key={x.id} src={`/api/files/${x.id}?show`} alt={x.name.replace(PICTURE, '')} style={{ display: 'block', width: '100%', borderRadius: 12, background: '#FFFFFF' }} />)}</div>
        </> : <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 58, padding: '0 0 0 8px' }}><span style={{ color: 'var(--sf)' }}>{k.name}'s computer</span>{pages.length > 1 && <span style={{ display: 'flex', alignItems: 'center' }}><button className="sq" aria-label="Page before" disabled={shown <= 0} onClick={() => setPick(shown - 1)} style={{ opacity: shown <= 0 ? 0.35 : 1 }}><Ic d="M14.500 6l-6 6 6 6" /></button><span className="mu sm num">{shown + 1} of {pages.length}</span><button className="sq" aria-label="Page after" disabled={shown >= pages.length - 1} onClick={() => setPick(shown + 1)} style={{ opacity: shown >= pages.length - 1 ? 0.35 : 1 }}><Ic d="M9.500 6l6 6-6 6" /></button></span>}</div>
          <div style={{ borderRadius: 12, overflow: 'hidden', background: frame ? '#FFFFFF' : 'var(--bg)', color: '#1A212C', display: 'flex', flexDirection: 'column', ...(frame ? { flex: 'none' } : { flex: 1, minHeight: 260 }) }}>
            {frame ? <><div style={{ background: '#E7EAEF', padding: '9px 11px', fontSize: 14, color: '#4A5565' }}><span style={{ display: 'flex', alignItems: 'center', gap: 7, background: '#FFFFFF', borderRadius: 8, padding: '7px 12px' }}><Ic d={P.lock} size={13} /><span className="cut">{frame.url.replace(/^https?:\/\//, '')}</span></span></div><img src={frame.src} alt={'The page the worker read at ' + host(frame.url)} width="1280" height="800" style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '1280 / 800' }} /></>
              : <div style={{ margin: 'auto', padding: 24, textAlign: 'center', color: 'var(--mu)' }}><div style={{ display: 'grid', placeItems: 'center', marginBottom: 14 }}><Mark size={34} turn={busy} color="#5B6675" /></div>{busy ? (doing?.do === 'search' ? 'Searching the web. Its screen shows here when it opens a page.' : 'Its screen shows here when it opens a page.') : 'It opened no pages for this task.'}</div>}
          </div>
          {frame && <p className="mu sm" style={{ padding: '10px 8px 0' }}>Pages the worker opened. Pictures are kept for 30 days.</p>}
        </>}
      </div>}
    </div>
  </>;
}
const Every = ({ w, set }) => <select className="sel" aria-label="How often" value={w.every} onChange={(e) => set(Number(e.target.value))}>{Object.entries(!w.kind || w.kind === 'page' ? EVERY : QUICK).filter(([k]) => w.kind !== 'wallet' || k > 5).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>;

function Schedule({ d, load, ready }) {
  const [err, setErr] = useState('');
  const [open, setOpen] = useState('');
  const change = async (id, o) => { setErr(''); try { await api('tasks/' + id, 'PATCH', o); await load(); } catch (e) { setErr(e.message); } };
  const row = (s, sub, more, flip) => <div key={s.id} className="ln" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 16px', padding: '15px 0' }}><Link href={'/app/t/' + s.id} style={{ flex: 1, minWidth: 0, lineHeight: 1.4, textDecoration: 'none' }}><span className="cut" style={{ display: 'block', fontWeight: 500 }}>{s.title}</span><span className="mu sm" style={{ display: 'block', overflowWrap: 'anywhere' }}>{sub}</span></Link><span className="hide num" style={{ color: 'var(--sf)' }}>{s.on ? ready && when(s.next) : 'Off'}</span>{more}<button className="sw" role="switch" aria-checked={s.on} aria-label={s.title} onClick={flip} /></div>;
  return <div className="pg"><h1>Schedule</h1><p className="mu" style={{ marginTop: 10, maxWidth: 620, fontSize: 18 }}>Tasks that start by themselves. Each run is paid from your balance.</p>
    {err && <p className="err" role="alert" style={{ marginTop: 14 }}>{err}</p>}
    {d.plans.length > 0 && <><h2 style={{ marginTop: 52 }}>Repeating tasks</h2><div className="card rows" style={{ padding: 0 }}>{d.plans.map((s) => <div key={s.id} className="ln">{row(s, s.note ?? `${workerOf(d, s.worker).name}, ${spoken(s.spec)}`, <button className="b btn gh" onClick={() => setOpen(open === s.id ? '' : s.id)} aria-expanded={open === s.id} style={{ height: 38, padding: '0 13px', fontSize: 15 }}>Change</button>, () => change(s.id, { plan: true, on: !s.on }))}{open === s.id && <div style={{ paddingBottom: 15 }}><Retime spec={s.spec} save={async (spec) => { await change(s.id, { plan: true, repeat: spec, tz: zone() }); setOpen(''); }} /></div>}</div>)}</div></>}
    {d.watches.length > 0 && <><h2 style={{ marginTop: 52 }}>Watching, $0.02 a day each</h2><div className="card rows" style={{ padding: 0 }}>{d.watches.map((s) => row(s, [s.kind === 'page' ? host(s.url) : s.what, s.value && `${s.value} now`].filter(Boolean).join(', '), <span className="hide"><Every w={s} set={(every) => change(s.id, { every })} /></span>, () => change(s.id, { on: !s.on })))}</div></>}
    {!d.plans.length && !d.watches.length && <div className="card" style={{ padding: '22px 20px', marginTop: 40 }}><p>Nothing is scheduled.</p><p className="mu">Start a task with "Every day" or "Every week", or give Web Monitor a page, a coin or a wallet to watch.</p><Link className="btn" href="/app" style={{ marginTop: 14 }}>New task</Link></div>}</div>;
}
function Retime({ spec, save }) {
  const [v, set] = useState(spec);
  return <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 8 }}><When v={v} set={set} /><button className="b btn" onClick={() => save(v)} style={{ height: 38, fontSize: 15 }}>Save</button></span>;
}
function Workers({ d, load, go }) {
  const [edit, setEdit] = useState(null);
  const form = useRef(null), which = edit && (edit.id ?? 'new');
  useEffect(() => { if (which) form.current?.scrollIntoView({ block: 'center' }); }, [which]);
  const [err, setErr] = useState('');
  const save = async (e) => {
    e.preventDefault();
    setErr('');
    try { await api('workers', 'POST', edit); await load(); setEdit(null); } catch (x) { setErr(x.message); }
  };
  const flip = (u) => setEdit({ ...edit, uses: edit.uses.includes(u) ? edit.uses.filter((x) => x !== u) : [...edit.uses, u] });
  return <div className="pg"><h1>Workers</h1><p className="mu" style={{ marginTop: 10, maxWidth: 620, fontSize: 18 }}>Seven are ready. Describe a job of your own and you get an eighth.</p>
    <WorkerRows mine={d.workers} change={(w) => { setErr(''); setEdit(w); }} />
    <div>
      {!edit && <button className="b" onClick={() => { setErr(''); setEdit({ name: '', about: '', uses: ['web'] }); }} style={{ width: '100%', minHeight: 76, padding: 0, border: 0, background: 'transparent', color: 'var(--hot)', fontSize: 18, fontWeight: 520, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 11 }}><Ic d={P.plus} />Make a worker</button>}
    </div>
    {edit && <form ref={form} onSubmit={save} className="card" style={{ padding: 'clamp(20px,3vw,32px)', marginTop: 24 }}><h2 style={{ marginBottom: 18 }}>{edit.id ? 'Change ' + (d.workers.find((w) => w.id === edit.id)?.name ?? 'worker') : 'Your own worker'}</h2>
      <label htmlFor="wn" style={{ display: 'block', marginBottom: 7 }}>Name</label><input id="wn" className="in" maxLength={30} placeholder="Recipe Scout" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
      <label htmlFor="wa" style={{ display: 'block', margin: '16px 0 7px' }}>What does it do, and how?</label><textarea id="wa" className="in" rows={4} maxLength={1500} placeholder="Finds three quick dinners for four people, no pork, with a shopping list sorted by aisle." value={edit.about} onChange={(e) => setEdit({ ...edit, about: e.target.value })} style={{ height: 'auto', padding: '12px 15px', lineHeight: 1.5, resize: 'vertical' }} />
      <div style={{ margin: '16px 0 8px' }}>What may it use?</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{[['web', 'Web and browser'], ['files', 'Files and Python'], ...Object.entries(APP).filter(([k]) => k !== 'gmail' || d.mail || edit.uses.includes(k)).map(([k, v]) => [k, v[0], v[1]])].map(([k, n, i]) => <button key={k} type="button" className="b chip" aria-pressed={edit.uses.includes(k)} onClick={() => flip(k)}>{i && <img src={`/a/${i}.svg`} alt="" width="17" height="17" style={k === 'github' || k === 'notion' ? { background: '#fff', borderRadius: 4, padding: 1 } : undefined} />}{n}</button>)}</div>
      {err && <p className="err" role="alert" style={{ marginTop: 14 }}>{err}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 20 }}><button className="b btn" type="submit">Save</button><button className="b btn gh" type="button" onClick={() => setEdit(null)}>Cancel</button>{edit.id && <button className="b btn gh" type="button" onClick={async () => { await api('workers', 'DELETE', { id: edit.id }).catch(() => {}); setEdit(null); load(); }} style={{ marginLeft: 'auto' }}>Delete</button>}</div></form>}
  </div>;
}
function Files({ d, ready }) {
  const seen = d.files.filter((f) => f.made && /\.(png|jpe?g|webp|mp4)$/i.test(f.name)), made = d.files.filter((f) => f.made && !seen.includes(f)), mine = d.files.filter((f) => !f.made);
  const list = (l) => <div className="card rows" style={{ padding: 0 }}>{l.map((f) => <div key={f.id} className="ln" style={{ display: 'flex', alignItems: 'center', gap: 15, padding: '13px 0' }}><span style={{ display: 'grid', placeItems: 'center', width: 42, height: 42, borderRadius: 10, background: 'var(--up)', color: 'var(--sf)', flex: 'none', overflow: 'hidden' }}>{PICTURE.test(f.name) ? <img src={`/api/files/${f.id}?show`} alt="" loading="lazy" width="42" height="42" style={{ objectFit: 'cover', background: '#fff' }} /> : <Ic d={P.file} />}</span><Link href={'/app/t/' + f.task} style={{ flex: 1, minWidth: 0, lineHeight: 1.4, textDecoration: 'none' }}><span className="cut" style={{ display: 'block', fontWeight: 500 }}>{f.name}</span><span className="mu sm" style={{ display: 'block' }}>{workerOf(d, f.worker).name}, {size(f.size)}</span></Link><span className="hide" style={{ color: 'var(--sf)' }}>{ready && day(f.at)}</span><a className="sq" href={'/api/files/' + f.id} download aria-label={'Save ' + f.name}><Ic d={P.down} /></a></div>)}</div>;
  return <div className="pg"><h1>Files</h1><p className="mu" style={{ marginTop: 10, maxWidth: 620, fontSize: 18 }}>Everything your workers made, kept until you delete the task.</p>
    {seen.length > 0 && <div style={{ marginTop: 40 }}><Gallery files={seen} nameOf={(id) => workerOf(d, id).name} day={(x) => (ready ? day(x) : '\u00a0')} /></div>}
    {seen.length > 0 && made.length > 0 && <h2 style={{ marginTop: 56 }}>Documents and sheets</h2>}<div style={{ marginTop: seen.length ? 0 : 40 }}>{made.length ? list(made) : seen.length ? null : <div className="card" style={{ padding: '22px 20px' }}><p>Nothing made yet.</p><p className="mu">Give Data Analyst a sheet, or Writer your notes, and the chart or document shows here.</p><Link className="btn" href="/app?worker=analyst" style={{ marginTop: 14 }}>Make a chart</Link></div>}</div>
    {mine.length > 0 && <><h2 style={{ marginTop: 52 }}>Added by you</h2>{list(mine)}</>}</div>;
}
/** Two steps, because only the person themselves can add an app to their Discord account. */
function LinkDiscord({ dc, load, close }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => { const t = setInterval(() => document.hidden || load(), 4000); return () => clearInterval(t); }, [load]);
  const step = (n, title, right) => <li style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 13px' }}><span className="num" style={{ display: 'grid', placeItems: 'center', width: 26, height: 26, borderRadius: 13, background: 'var(--up)', fontSize: 14, flex: 'none' }}>{n}</span><span style={{ flex: '1 1 190px' }}>{title}</span>{right}</li>;
  return <div style={{ background: 'var(--pan)', borderRadius: 14, padding: '20px 20px 18px', margin: '2px 0 18px' }}><ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 16 }}>
    {step(1, 'Add Worvane to your Discord account', <a className="b btn" style={{ height: 40, fontSize: 15 }} href={dc.url} target="_blank" rel="noreferrer">Open Discord</a>)}
    {step(2, <>Type <b style={{ fontWeight: 500 }}>/connect</b> in any chat there, with this code</>, <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><code aria-label="Code" style={{ fontFamily: 'ui-monospace, monospace', fontSize: 18, letterSpacing: '0.06em' }}>{dc.code}</code><button className="b btn gh" style={{ height: 40, fontSize: 15 }} onClick={() => navigator.clipboard?.writeText(dc.code).then(() => { setCopied(true); setTimeout(setCopied, 1600, false); }, () => {})}>{copied ? 'Copied' : 'Copy'}</button></span>)}
  </ol><p className="mu sm" style={{ marginTop: 14 }}>The code works once, for 15 minutes. This page changes by itself. <button className="b" onClick={close} style={{ background: 'none', border: 0, padding: 0, color: 'var(--tx)', font: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>Cancel</button></p></div>;
}
function Apps() {
  const [a, setA] = useState(null);
  const [note, setNote] = useState('');
  const load = useCallback(() => api('apps').then(setA, (e) => setNote(e.message)), []);
  useEffect(() => {
    const n = new URLSearchParams(location.search).get('note');
    if (n) { setNote(n.slice(0, 200)); history.replaceState(null, '', '/app/apps'); }
    load();
    const f = () => document.hidden || load();
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [load]);
  const act = async (m, b) => { setNote(''); try { return await api('apps', m, b); } catch (e) { setNote(e.message); } finally { load(); } };
  const [dc, setDc] = useState(null);
  const tg = async () => { const r = await act('POST', { telegram: true }); if (r) location.href = r.url; };
  const row = (key, icon, n, sub, right) => <div key={key} className="ln" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 15px', padding: '16px 0' }}><span style={{ display: 'grid', placeItems: 'center', width: 42, height: 42, borderRadius: 10, background: '#FFFFFF', flex: 'none' }}><img src={`/a/${icon}.svg`} alt="" width="23" height="23" /></span><div style={{ flex: '1 1 140px', minWidth: 0, lineHeight: 1.4 }}><div style={{ fontWeight: 500 }}>{n}</div><div className="mu sm" style={{ overflowWrap: 'anywhere' }}>{sub}</div></div>{right}</div>;
  const small = { height: 38, padding: '0 13px', fontSize: 15 };
  return <div className="pg"><h1>Apps</h1><p className="mu" style={{ marginTop: 10, maxWidth: 620, fontSize: 18 }}>Switch an app off and every worker loses access at once. Sending and changing always wait for your approval.</p>
    {note && <p role="status" className="ask" style={{ marginTop: 18 }}>{note}</p>}
    {a && <><div className="card rows" style={{ padding: 0, marginTop: 40 }}>{a.apps.map((x) => row(x.id, x.icon, x.name, x.connected ? (x.on ? x.can + (x.label ? `. ${x.label}` : '') : 'No access') : x.ready ? x.can : x.id === 'gmail' ? 'Coming later' : 'Opens soon', x.connected ? <span style={{ display: 'flex', alignItems: 'center', gap: 14, marginLeft: 57 }}><button className="b btn gh" style={small} onClick={() => act('DELETE', { app: x.id })}>Disconnect</button><button className="sw" role="switch" aria-checked={x.on} aria-label={x.name} onClick={() => act('PATCH', { app: x.id, on: !x.on })} /></span> : x.ready && <a className="b btn" style={small} href={'/api/connect?app=' + x.id}>Connect</a>))}</div>
      <h2 style={{ marginTop: 52 }}>Talk to your workers</h2><div className="card rows" style={{ padding: 0 }}>{row('tg', 'telegram', 'Telegram', a.telegram.linked ? 'Connected. Alerts and approvals reach you there.' : a.telegram.ready ? 'Send a task from your phone, get alerts and approve there.' : 'Opens soon', a.telegram.linked ? <button className="b btn gh" style={small} onClick={() => act('DELETE', { app: 'telegram' })}>Disconnect</button> : a.telegram.ready && <button className="b btn" style={small} onClick={tg}>Connect</button>)}{row('dc', 'discord', 'Discord', a.discord.linked ? (a.discord.reach ? 'Connected. Alerts and approvals reach you there.' : 'Connected. Discord does not let us write to you first, so type /waiting there to see approvals.') : a.discord.ready ? 'Type /ask in any chat, with a file if you like, and approve there.' : 'Opens soon', a.discord.linked ? <button className="b btn gh" style={small} onClick={() => act('DELETE', { app: 'discord' })}>Disconnect</button> : a.discord.ready && !dc && <button className="b btn" style={small} onClick={async () => setDc((await act('POST', { discord: true })) ?? null)}>Connect</button>)}
        {dc && !a.discord.linked && <LinkDiscord dc={dc} load={load} close={() => setDc(null)} />}</div></>}
  </div>;
}
function Memory({ d, setD, load }) {
  const [line, setLine] = useState('');
  const [err, setErr] = useState('');
  const act = async (method, data) => { setErr(''); try { await api('memory', method, data); await load(); return true; } catch (e) { setErr(e.message); return false; } };
  const edit = (id, v) => setD({ ...d, memory: d.memory.map((m) => (m.id === id ? { ...m, line: v } : m)) });
  return <div className="pg"><h1>Memory</h1><p className="mu" style={{ marginTop: 10, maxWidth: 620, fontSize: 18 }}>What your workers know about you. They read these lines before each task, and add one when you tell them something that lasts.</p>
    <form onSubmit={async (e) => { e.preventDefault(); if (line.trim() && (await act('POST', { line }))) setLine(''); }} style={{ display: 'flex', gap: 10, marginTop: 40 }}><input aria-label="New memory line" placeholder="Prefers window seats" maxLength={200} value={line} onChange={(e) => setLine(e.target.value)} style={{ flex: 1, minWidth: 0, height: 48, boxSizing: 'border-box', border: '1px solid var(--bd)', borderRadius: 12, background: 'var(--bg)', color: 'var(--tx)', fontSize: 16, padding: '0 15px' }} /><button className="b btn" type="submit" disabled={!line.trim()} style={{ height: 48 }}>Add</button></form>
    {err && <p className="err" role="alert" style={{ marginTop: 10 }}>{err}</p>}
    {!d.memory.length && <div style={{ marginTop: 18 }}><p className="mu sm" style={{ marginBottom: 10 }}>Nothing yet. Start with one of these, then make it yours.</p><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{['Keep answers short', 'Prices in US dollars', 'I live in Chicago', 'No meetings before 10 am'].map((t) => <button key={t} className="b chip" onClick={() => setLine(t)}>{t}</button>)}</div></div>}
    {d.memory.length > 0 && <div className="card rows" style={{ padding: 0, marginTop: 16 }}>{d.memory.map((m) => <div key={m.id} className="ln" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0' }}><input aria-label="Memory line" maxLength={200} value={m.line} onChange={(e) => edit(m.id, e.target.value)} onBlur={(e) => e.target.value.trim() ? act('PATCH', { id: m.id, line: e.target.value }) : load()} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} style={{ flex: 1, minWidth: 0, height: 44, border: 0, background: 'transparent', color: 'var(--tx)', fontSize: 16, borderRadius: 6, padding: '0 4px' }} /><button className="b btn gh" onClick={() => act('DELETE', { id: m.id })} style={{ height: 40, padding: '0 14px', fontSize: 15 }}>Remove</button></div>)}</div>}</div>;
}

function Balance({ d, load, ready }) {
  return <div className="pg"><h1>Balance</h1><div className="num" style={{ fontSize: 'clamp(64px,8vw,104px)', fontWeight: 420, letterSpacing: '-.05em', lineHeight: 1, marginTop: 30 }}>{usd(d.balance)}</div><div className="mu" style={{ marginTop: 8 }}>It does not expire.</div><div className="cols" style={{ marginTop: 44 }}>
    <div>{d.ways === 1 && d.balance > 0 && <p className="ask" style={{ marginBottom: 26 }}>You have one way to sign in. <Link href="/app/account">Add a second one</Link>, so that losing it does not cost you this balance.</p>}<h2>Add money</h2><AddMoney load={load} /><TakeMoney load={load} balance={d.balance} /></div>
    <MonthBill rows={d.bill} nameOf={(id) => workerOf(d, id).name} ready={ready} />
  </div>
    <div style={{ marginTop: 72 }}><h2>Every movement</h2><div className="card rows" style={{ padding: 0 }}>{d.ledger.length ? d.ledger.map((h) => <div key={h.id} className="ln" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 0', lineHeight: 1.4 }}><span style={{ minWidth: 0 }}><span className="cut" style={{ display: 'block' }}>{h.label}</span><span className="mu sm">{ready ? when(h.at) : '\u00a0'}</span></span><span className="num" style={{ color: h.micros > 0 ? '#93CDA7' : 'var(--sf)', whiteSpace: 'nowrap' }}>{h.micros > 0 ? '+' : ''}{usd(h.micros)}</span></div>) : <p className="mu" style={{ padding: '14px 0' }}>Nothing yet.</p>}</div></div></div>;
}
function Account({ d, load, out }) {
  const [name, setName] = useState(d.user.name);
  const [note, setNote] = useState('');
  const [sure, setSure] = useState(null);
  return <div className="pg"><h1>Account</h1>
    <form className="card sect" onSubmit={async (e) => { e.preventDefault(); try { await api('me', 'PATCH', { name }); await load(); setNote('Saved.'); } catch (x) { setNote(x.message); } }} ><div><h2 style={{ marginBottom: 4 }}><label htmlFor="an">Your name</label></h2><p className="mu">What your workers call you.</p></div><div><div style={{ display: 'flex', gap: 9 }}><input id="an" className="in" maxLength={40} value={name} onChange={(e) => { setName(e.target.value); setNote(''); }} /><button className="b btn" type="submit" disabled={!name.trim() || name === d.user.name} style={{ height: 48, }}>Save</button></div><p role="status" className="mu sm" style={{ minHeight: 22, marginTop: 6 }}>{note}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 12 }}><button className="b btn gh" type="button" onClick={() => out(false)}><Ic d={P.out} />Sign out</button><button className="b btn gh" type="button" onClick={() => out(true)}>Sign out on every device</button></div></div></form>
    <Ways load={load} />
    <section className="card sect"><div><h2 style={{ marginBottom: 4 }}>Delete account</h2><p className="mu">Your tasks, files, memory, connected apps and the {usd(d.balance)} on your balance are gone at once. This cannot be undone.</p></div>
      <div>{sure === null ? <button className="b btn gh" onClick={() => setSure('')}>Delete my account</button>
        : <form onSubmit={async (e) => { e.preventDefault(); try { await api('me', 'DELETE', { name: sure }); location.href = '/'; } catch (x) { setNote(x.message); } }}><label htmlFor="dn" style={{ display: 'block', marginBottom: 7 }}>Type "{d.user.name}" to delete everything</label><div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}><input id="dn" className="in" autoComplete="off" value={sure} onChange={(e) => setSure(e.target.value)} style={{ flex: '1 1 200px', width: 'auto' }} /><button className="b btn" type="submit" disabled={sure !== d.user.name} style={{ height: 48 }}>Delete</button><button className="b btn gh" type="button" onClick={() => setSure(null)} style={{ height: 48 }}>Keep it</button></div></form>}</div></section>
  </div>;
}
/** Money in and out, for the owner only. */
function Payout({ p, ready, done }) {
  const [tx, setTx] = useState('');
  const [note, setNote] = useState('');
  const [no, setNo] = useState(false);
  const [err, setErr] = useState('');
  const send = (b) => { setErr(''); api('owner', 'POST', { payout: p.id, ...b }).then(done, (e) => setErr(e.message)); };
  const amount = (p.micros / 1e6).toFixed(2);
  return <div className="card" style={{ padding: '16px 20px' }}><div style={{ fontSize: 20, fontWeight: 500 }}>{amount} USDC on {p.chain === 'solana' ? 'Solana' : 'Base'}</div>
    <div className="mu sm">{p.name}, {ready && when(p.at)}. Paid in ${(p.paid / 1e6).toFixed(2)} since {ready && day(p.since)}.</div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '10px 0' }}><code style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', fontSize: 15 }}>{p.address}</code><button className="b btn gh" style={{ height: 38, padding: '0 13px', fontSize: 15 }} onClick={() => navigator.clipboard?.writeText(p.address).catch(() => {})}>Copy</button></div>
    <p className={p.known ? 'mu sm' : 'err'}>{p.known ? 'This is the wallet they sign in with.' : 'This is not the wallet they sign in with. If anything looks odd, ask them first.'}</p>
    {no ? <form onSubmit={(e) => { e.preventDefault(); send({ back: true, note }); }} style={{ marginTop: 12 }}><input className="in" aria-label="Reason" placeholder="Reason, which they will read" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /><div style={{ display: 'flex', gap: 9, marginTop: 10 }}><button className="b btn" type="submit" disabled={!note.trim()}>Put it back</button><button className="b btn gh" type="button" onClick={() => setNo(false)}>Never mind</button></div></form>
      : <form onSubmit={(e) => { e.preventDefault(); send({ tx }); }} style={{ marginTop: 12 }}><input className="in" aria-label="Transaction" autoComplete="off" placeholder="After sending it, paste the transaction" value={tx} onChange={(e) => setTx(e.target.value)} /><div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 10 }}><button className="b btn" type="submit" disabled={!tx.trim()}>I sent it</button><button className="b btn gh" type="button" onClick={() => setNo(true)}>Do not send</button></div></form>}
    {err && <p className="err" role="alert" style={{ marginTop: 10 }}>{err}</p>}</div>;
}
function Notice({ o, done }) {
  const [v, setV] = useState(o.notice);
  const [note, setNote] = useState('');
  return <form className="card" onSubmit={(e) => { e.preventDefault(); api('owner', 'POST', { notice: v }).then(() => { setNote(v.trim() ? 'Everyone sees it at the top of their dashboard.' : 'Taken down.'); done(); }, (x) => setNote(x.message)); }} style={{ padding: '16px 20px' }}><textarea className="in" aria-label="Message to everyone" rows={2} maxLength={500} placeholder="For example: our terms change on January 20. Read them on worvane.app/terms." value={v} onChange={(e) => { setV(e.target.value); setNote(''); }} style={{ height: 'auto', padding: '11px 15px', lineHeight: 1.5, resize: 'vertical' }} /><button className="b btn" type="submit" disabled={v === o.notice} style={{ marginTop: 10 }}>{v.trim() || !o.notice ? 'Show it' : 'Take it down'}</button>{note && <p role="status" className="mu sm" style={{ marginTop: 8 }}>{note}</p>}</form>;
}
function Cap({ o, done }) {
  const [v, setV] = useState(String(o.cap));
  const [note, setNote] = useState('');
  return <form className="card" onSubmit={(e) => { e.preventDefault(); api('owner', 'POST', { cap: Number(v) }).then(() => { setNote('Saved. It counts from now on.'); done(); }, (x) => setNote(x.message)); }} style={{ padding: '16px 20px' }}>
    <p>AI and computers cost ${o.today.toFixed(2)} in the last 24 hours. Above the limit, new tasks are refused.</p>
    <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 12 }}><label htmlFor="cap">$</label><input id="cap" className="in" inputMode="decimal" value={v} onChange={(e) => { setV(e.target.value); setNote(''); }} style={{ width: 120 }} /><span className="mu">a day</span><button className="b btn" type="submit" disabled={!Number(v) || Number(v) === o.cap} style={{ marginLeft: 'auto', height: 46 }}>Save</button></div>{note && <p role="status" className="mu sm" style={{ marginTop: 8 }}>{note}</p>}</form>;
}
function Letter({ l, ready, done }) {
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const send = (method, b) => api('owner', method, { letter: l.id, ...b }).then(done, (e) => setErr(e.message));
  return <div className="card" style={{ padding: '16px 20px' }}><div className="mu sm">{l.name || l.contact}, {ready && when(l.at)}</div><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginTop: 4 }}>{l.text}</p>
    {l.answer ? <p className="mu" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginTop: 10 }}>{l.answer}</p>
      : <form onSubmit={(e) => { e.preventDefault(); setErr(''); send('POST', { answer: text }); }} style={{ marginTop: 12 }}><textarea aria-label="Your answer" className="in" rows={3} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} style={{ height: 'auto', padding: '11px 15px', lineHeight: 1.5, resize: 'vertical' }} />{err && <p className="err" role="alert" style={{ marginTop: 8 }}>{err}</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 10 }}><button className="b btn" type="submit" disabled={!text.trim()}>Answer</button>{!l.member && <><a className="b btn gh" href={`mailto:${encodeURIComponent(l.contact)}?subject=${encodeURIComponent('Your question to Worvane')}&body=${encodeURIComponent(text)}`}>Open in email</a><button className="b btn gh" type="button" onClick={() => send('PATCH')}>Mark as answered</button></>}</div></form>}</div>;
}
/** A site somebody put online. The owner answers for what is on it, so taking one down is one press. */
function PublicSite({ x, ready, done }) {
  const [why, setWhy] = useState(null);
  const small = { height: 38, padding: '0 13px', fontSize: 15 };
  const send = (v) => api('owner', 'POST', { site: x.id, why: v }).then(() => { setWhy(null); done(); }, () => {});
  return <div className="ln" style={{ padding: '12px 0', lineHeight: 1.4 }}><div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px' }}><span style={{ flex: '1 1 200px', minWidth: 0 }}><span className="cut" style={{ display: 'block' }}>{x.blocked || !x.url ? x.title : <a href={x.url} target="_blank" rel="noopener noreferrer">{x.title}</a>}</span><span className="mu sm" style={{ overflowWrap: 'anywhere' }}>{x.name}, {ready && when(x.at)}{x.blocked && `. Taken down: ${x.blocked}`}</span></span>{x.blocked ? <button className="b btn gh" style={small} onClick={() => send(null)}>Allow again</button> : why === null && <button className="b btn gh" style={small} onClick={() => setWhy('')}>Take down</button>}</div>
    {x.reports?.length > 0 && <div className="ask" style={{ marginTop: 10 }}>{x.reports.map((r) => <p key={r.id} style={{ overflowWrap: 'anywhere', marginBottom: 8 }}>{r.reason}{r.text && `. ${r.text}`}<span className="sm" style={{ display: 'block', color: '#C3B3A6' }}>{ready && when(r.at)}{r.contact && `, ${r.contact}`}</span></p>)}<button className="b btn gh" style={small} onClick={() => api('owner', 'POST', { site: x.id, fine: true }).then(done, () => {})}>Nothing is wrong</button></div>}
    {why !== null && <form onSubmit={(e) => { e.preventDefault(); send(why); }} style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 10 }}><input className="in" aria-label="Reason" placeholder="Reason, which the maker will read" maxLength={200} value={why} onChange={(e) => setWhy(e.target.value)} style={{ flex: '1 1 200px', width: 'auto' }} /><button className="b btn" type="submit" style={{ height: 48 }}>Take down</button><button className="b btn gh" type="button" onClick={() => setWhy(null)} style={{ height: 48 }}>Keep it</button></form>}</div>;
}
function Owner({ ready }) {
  const [o, setO] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => api('owner').then(setO, (e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  if (!o) return <div className="pg"><p className="mu" role="status">{err || 'Loading'}</p></div>;
  const $ = (n) => '$' + Number(n).toFixed(2);
  const box = (n, v, s) => <div className="card rows" style={{ padding: '14px 0 10px' }}><div className="mu sm">{n}</div><div className="num" style={{ fontSize: 38, fontWeight: 440, letterSpacing: '-.035em', lineHeight: 1.15 }}>{v}</div>{s && <div className="mu sm">{s}</div>}</div>;
  return <div className="pg"><h1>Owner</h1><p className="mu" style={{ marginTop: 10, maxWidth: 620, fontSize: 18 }}>{!ready ? '' : !o.tick ? 'The schedule has not run yet.' : Date.now() - new Date(o.tick) > 5 * 60_000 ? <span className="err">The schedule stopped. It last ran {when(o.tick)}.</span> : `The schedule runs. Last time ${clock(o.tick)}.`}</p>
    {o.payouts.length > 0 && <><h2 style={{ marginTop: 52 }}>Withdrawals to send</h2><div style={{ display: 'grid', gap: 10 }}>{o.payouts.map((p) => <Payout key={p.id} p={p} ready={ready} done={load} />)}</div></>}
    {o.faults.length > 0 && <><h2 style={{ marginTop: 52 }}>Problems</h2><div className="card rows" style={{ padding: 0 }}>{o.faults.map((f) => <div key={f.id} className="ln" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', lineHeight: 1.4 }}><span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', overflowWrap: 'anywhere' }}>{f.text}</span><span className="mu sm">{f.tag}, {f.n === 1 ? 'once' : f.n + ' times'}, {ready && when(f.last_at)}</span></span><button className="b btn gh" style={{ height: 38, padding: '0 13px', fontSize: 15 }} onClick={() => api('owner', 'POST', { fault: f.id }).then(load, () => {})}>Solved</button></div>)}</div></>}
    <h2 style={{ marginTop: 52 }}>Questions</h2>{o.letters.length ? <div style={{ display: 'grid', gap: 10 }}>{o.letters.map((l) => <Letter key={l.id} l={l} ready={ready} done={load} />)}</div> : <div className="card" style={{ padding: '14px 20px' }}><p className="mu">Nobody has written yet.</p></div>}
    <h2 style={{ marginTop: 52 }}>Money</h2><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 210px), 1fr))', gap: 14 }}>
    {box('Paid in', $(o.paid / 1e6), `${o.users} ${o.users === 1 ? 'account' : 'accounts'}`)}{box('Earned, 7 days', $(o.week.earned / 1e6), `${o.week.tasks} ${o.week.tasks === 1 ? 'task' : 'tasks'}, ${o.week.failed} failed`)}{box('Cost, 7 days', $(o.week.cost), 'AI and computers')}{box('Owed to users', $(o.owed / 1e6), 'Their balances')}{box('AI credit left', o.credit === null ? '?' : $(o.credit), 'OpenRouter')}{box('Server wallet', o.wallet ? $(o.wallet.reduce((n, p) => n + p.usd, 0)) : '?', o.wallet?.map((p) => `${$(p.usd)} ${p.coin} ${p.chain}`).join(', ') || (o.wallet ? 'Empty' : 'Not set up'))}</div>
    <h2 style={{ marginTop: 52 }}>Daily limit</h2><Cap o={o} done={load} />
    {o.sites.length > 0 && <><h2 style={{ marginTop: 52 }}>Public sites</h2><div className="card rows" style={{ padding: 0 }}>{o.sites.map((x) => <PublicSite key={x.id} x={x} ready={ready} done={load} />)}</div></>}
    <h2 style={{ marginTop: 52 }}>Message to everyone</h2><Notice o={o} done={load} />
    <h2 style={{ marginTop: 52 }}>Set-up, {o.setup.filter((x) => x.state === 'ok').length} of {o.setup.length} done</h2><div className="card rows" style={{ padding: 0 }}>{o.setup.map((x) => <div key={x.name} className="ln" style={{ display: 'flex', gap: 13, padding: '12px 0', lineHeight: 1.45 }}><span style={{ marginTop: 3, display: 'flex', color: x.state === 'ok' ? '#93CDA7' : x.state === 'bad' ? 'var(--hot)' : 'var(--mu)' }}><Ic d={x.state === 'ok' ? P.ok : x.state === 'bad' ? P.x : P.clock} size={17} w={2} /></span><span style={{ minWidth: 0, overflowWrap: 'anywhere' }}><span style={{ display: 'block' }}>{x.name}</span><span className="mu sm">{x.note}</span></span></div>)}</div>
    <p className="mu sm" style={{ marginTop: 10 }}>Settings live in Vercel, under Settings, Environment Variables. Nobody can add money with crypto from: {o.closed.join(', ') || 'no country is closed'}.</p>
    <WalletMaker />
    <h2 style={{ marginTop: 52 }}>Movements</h2><div className="card rows" style={{ padding: 0 }}>{o.moves.length ? o.moves.map((m) => <div key={m.id} className="ln" style={{ display: 'flex', justifyContent: 'space-between', gap: 14, padding: '12px 0', lineHeight: 1.4 }}><span style={{ minWidth: 0 }}><span style={{ display: 'block' }}>{m.what}</span><span className="mu sm" style={{ overflowWrap: 'anywhere' }}>{ready && when(m.at)}, {{ sent: 'on its way', done: 'done', failed: 'failed' }[m.status]}{m.note ? `. ${m.note}` : ''}</span></span><span className="num">{$(m.usd)}</span></div>) : <p className="mu" style={{ padding: '14px 0' }}>Nothing has moved yet.</p>}</div></div>;
}
