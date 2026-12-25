'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { priceOf } from '@/lib/agents/packages';
import { BEST_MICROS, BIG_MICROS, CHANGE_MICROS, SHOT, WORKERS, canBeBest, canBeBig, canRepeat, isLater, readShot, readTeam, shotMicros } from '@/lib/agents/workers';
import { Answer, Ic, Mark, P, api, enterFirst, setGate, upload } from '../shared/bits';
import { Connect, Logos } from '../wallet/Connect';
import { walletSignIn } from '../wallet/wallets';
import { BOARD_CSS, Fresh, Gallery, MonthBill, TaskRow, WorkerRows, canFresh, cost } from './Board';
import { OfferPanel } from './Offer';
import { CoinSet, TokenBox } from './Tokens';
import { OPEN, many, tokensFor } from '../shared/us';
import { LiveScreen } from './Computer';
import { MAKE_CSS, Made, ShotPick, SiteView, kindFor, shotPrice, shrink } from './Make';
import { Desk } from './Desk';
import { AddMoney, TakeMoney, WalletMaker } from './Pay';
import { fit } from '@/lib/agents/fit';
import { Fit, HOUSE_CSS } from '../shared/House';
import { Account, Apps, Memory, ROOMS_CSS, Schedule } from './Rooms';
import { Seal, tint } from '../shared/Seal';
import { ShareBox, TEAM_CSS, TeamHouse, TeamPlan, TeamView, planOn, planPrice } from './Team';
import { FileRow, PICTURE, size, stepText } from './steps';
import { APP, TEAM_KIND, usd, clock, day, when, host, soon, zone, spoken, workerOf, When, Every } from './words';

const CSS = `
button,input,textarea,select{font-family:inherit}p,h1,h2,h3{margin:0}p{text-wrap:pretty}a{color:inherit}
:focus-visible{outline:2px solid var(--hot);outline-offset:2px}
.hm{display:grid;grid-template-columns:minmax(0,1.32fr) minmax(0,1fr);border-bottom:1px solid var(--ln)}.hm>div:first-child{padding:clamp(40px,5vw,76px) 40px 44px;min-width:0}.hm .rmv{position:relative;border-left:1px solid var(--ln);min-height:520px}.hm h1{font-weight:500;letter-spacing:-.052em;font-size:clamp(38px,4vw,62px);line-height:1;text-wrap:balance}
.shell{display:grid;grid-template-columns:248px minmax(0,1fr);min-height:100vh;min-height:100dvh}
.mob{display:none!important}
.b{transition:background .18s,opacity .18s,border-color .18s}.b:hover{opacity:.86}.b:disabled{cursor:default;opacity:1}.nv:hover{background:var(--up)}
.side{background:var(--bg);border-right:1px solid var(--ln);padding:0 0 12px;box-sizing:border-box;display:flex;flex-direction:column;position:sticky;top:0;height:100vh;height:100dvh;overflow:auto}
.pg{max-width:1080px;margin:0 auto;padding:56px 40px 88px;box-sizing:border-box}
.pg h1,.hi{font-weight:500;letter-spacing:-.05em;font-size:50px;line-height:1.08;text-wrap:balance}
.pg h2{font-size:24px;font-weight:500;letter-spacing:-.036em;line-height:1.25;margin-bottom:14px}
.rdm{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:var(--ln);border:1px solid var(--ln);border-radius:4px;overflow:hidden;margin-bottom:56px}.rdm a{display:flex;flex-direction:column;gap:3px;padding:17px 18px 18px;background:var(--bg);text-decoration:none;font-weight:500;line-height:1.3}.rdm .mu{font-weight:400}@media (hover:hover){.rdm a:hover{background:var(--pan)}}.rdm[data-two=true]{grid-template-columns:1fr 1fr}@media (max-width:900px){.rdm{grid-template-columns:1fr 1fr}.rdm a{padding:14px}}
.cols{display:grid;grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);gap:clamp(36px,5vw,72px);align-items:start}
.card{background:var(--pan);border-radius:4px}.rows{background:none;border-radius:0;border-top:1px solid var(--ln)}.rows>.ln:last-child{border-bottom:1px solid var(--ln)}.rows .nv{border-radius:0}.wk{background:none;border-radius:0;border-top:1px solid var(--ln);display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px 28px;align-items:center;padding:18px 0}.wk .num{min-width:92px;text-align:right}.sect{background:none;border-radius:0;border-top:1px solid var(--ln);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:20px clamp(32px,6vw,88px);padding:30px 0 44px}.sect:first-of-type{margin-top:40px}
.mu{color:var(--mu)}.sm{font-size:15px}.num{}
.ln+.ln{box-shadow:inset 0 1px 0 var(--ln)}
.cut{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nav{position:relative;display:flex;align-items:center;gap:13px;width:100%;box-sizing:border-box;height:46px;border:0;background:transparent;color:var(--sf);font-size:16px;padding:0 20px;cursor:pointer;text-decoration:none}
.nav[aria-current=page]{color:var(--tx);background:linear-gradient(90deg,rgba(240,180,140,.17),transparent 80%)}.nav[aria-current=page]::before{content:'';position:absolute;left:0;top:0;bottom:0;width:2px;background:var(--hot)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 20px;border:0;border-radius:4px;font-size:16px;font-weight:560;cursor:pointer;background:var(--hot);color:var(--ink);text-decoration:none;white-space:nowrap;box-sizing:border-box}
.btn:disabled{background:var(--off);color:var(--sf)}
.gh{background:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.26);color:var(--tx);font-weight:500}@media (hover:hover){.btn:not(.gh):not(:disabled):hover{opacity:1;background:#FFD9BC;box-shadow:0 0 36px rgba(240,180,140,.4)}}
.sq{display:grid;place-items:center;width:40px;height:40px;border:0;border-radius:4px;background:transparent;color:var(--tx);cursor:pointer;padding:0;flex:none}.sq:hover{background:var(--up)}
.sw{position:relative;width:42px;height:26px;border-radius:99px;border:0;padding:0;cursor:pointer;flex:none;transition:background .2s;background:var(--off)}.sw[aria-checked=true]{background:#6489BC}.sw::before{content:'';position:absolute;inset:-9px}.sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}.sw[aria-checked=true]::after{transform:translateX(16px)}
.sel{height:40px;border-radius:4px;border:0;background:rgba(255,255,255,.1);color:var(--tx);font-size:15px;padding:0 13px}select.sel{appearance:none;padding-right:34px;background:rgba(255,255,255,.1) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%23A9AFBA' stroke-width='1.8' stroke-linecap='round'%3E%3Cpath d='M1.500 1.500L6 6l4.500-4.500'/%3E%3C/svg%3E") no-repeat right 14px center}.sel option{background:#272D38}
.desk{display:flex;flex-direction:column;height:100vh;height:100dvh;min-width:0}
.tv{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);height:calc(100vh - 61px);height:calc(100dvh - 61px)}
.tv.alone{grid-template-columns:minmax(0,1fr)}.tv.alone>.chat{width:100%;max-width:800px;margin:0 auto}
.chat{display:flex;flex-direction:column;min-width:0;min-height:0}.talk{flex:1;overflow:auto;padding:24px 22px;display:flex;flex-direction:column;gap:18px;box-sizing:border-box}
.me{align-self:flex-end;max-width:84%;background:#2E3A4C;border-radius:4px;padding:11px 15px;white-space:pre-wrap;overflow-wrap:anywhere}
.pane{background:var(--deep);display:flex;flex-direction:column;min-width:0;min-height:0;padding:0 12px 12px}
.ans{line-height:1.6;overflow-wrap:anywhere}.ans>*+*{margin-top:12px}.ans ul,.ans ol{margin-bottom:0;padding-left:22px}.ans li+li{margin-top:6px}.ans h3{font-size:17px;font-weight:600}.ans a{color:#A9C8EC;text-underline-offset:3px;text-decoration-color:#4C6E93}
.tbl{overflow-x:auto}.tbl table{border-collapse:collapse;font-size:15px}.tbl th,.tbl td{text-align:left;padding:8px 14px 8px 0;border-bottom:1px solid var(--ln);vertical-align:top}.tbl th{font-weight:500;color:var(--sf)}
summary{cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}
.in{width:100%;box-sizing:border-box;border:1px solid var(--bd);border-radius:4px;background:var(--bg);color:var(--tx);font-size:16px;padding:0 15px;height:48px}
.chip{height:40px;padding:0 14px;border-radius:4px;border:0;background:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2);color:var(--tx);font-size:15px;cursor:pointer;display:inline-flex;align-items:center;gap:7px;box-sizing:border-box;max-width:100%}.chip[aria-pressed=true]{background:var(--tx);color:#1A1F28;font-weight:560}
.ask{border:0;background:#2E2925;border-radius:4px;padding:18px 20px}
.quo{white-space:pre-wrap;overflow-wrap:anywhere;color:#EADFD6;margin-top:12px;max-height:260px;overflow:auto}
.err{color:var(--hot);font-size:15px}
textarea::placeholder,input::placeholder{color:var(--mu);opacity:1}
${HOUSE_CSS}${MAKE_CSS}${BOARD_CSS}${ROOMS_CSS}${TEAM_CSS}
@media (max-width:900px){
.shell{grid-template-columns:minmax(0,1fr);min-height:0}.side{display:none!important}.mob{display:flex!important}
.pg{padding:34px 20px 64px}.pg h1{font-size:38px}.wk{grid-template-columns:minmax(0,1fr) auto;column-gap:14px}.wk .num{min-width:0;align-self:start;margin-top:2px}.wk .act{grid-column:1/-1}.sect{grid-template-columns:minmax(0,1fr);padding:26px 0 36px}.cols{grid-template-columns:minmax(0,1fr)}.hm{grid-template-columns:minmax(0,1fr)}.hm>div:first-child{padding:28px 20px 30px}.pks{flex-wrap:nowrap!important;overflow-x:auto;scrollbar-width:none;margin-inline:-18px;padding:1px 18px}.pks::-webkit-scrollbar{display:none}.pks>*{flex:none}.hm .rmv{order:-1;min-height:0;height:150px;border:0;border-bottom:1px solid var(--ln)}
.tv{grid-template-columns:minmax(0,1fr);height:calc(100vh - 189px);height:calc(100dvh - 189px)}.desk{height:calc(100vh - 64px);height:calc(100dvh - 64px)}.tv.alone{height:calc(100vh - 127px);height:calc(100dvh - 127px)}.off{display:none!important}.pane{border-left:0}.hide{display:none!important}
}
`;

/** Said above the wallets, so that nobody wonders where their work went. */
const LEAD = [[/^(tasks$|team|files)/, 'Your task stays as you wrote it.'], [/^pay$/, 'Money goes on a balance that belongs to your wallet.'], [/^computer/, 'Your computer belongs to your wallet.']];
/** What a page says to somebody without an account when all of it is about the account. */
const Shut = ({ title, children }) => <div className="pg"><h1>{title}</h1><p className="ld">{children}</p><button className="b btn" onClick={() => enterFirst().catch(() => {})} style={{ height: 56, padding: '0 14px 0 24px', gap: 20, fontSize: 18, marginTop: 34 }}>Connect a wallet<span style={{ '--rim': 'var(--hot)' }}><Logos /></span></button></div>;
const GuestAccount = () => <Shut title="Account">Your wallet is your account. There is no password and nothing to fill in. Connect it once, and your tasks, files and balance are there on any device.</Shut>;
const GuestTask = () => <Shut title="This task is private">Only the account that started it can open it. Connect the wallet you used.</Shut>;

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
  const guest = d.user.guest;
  const [ask, setAsk] = useState(null);
  useEffect(() => setGate((path) => new Promise((yes, no) => setAsk({ path, yes, no }))), []);
  const enter = async (w) => { await walletSignIn(w, api); await api('me', 'PATCH', { tz: zone() }).catch(() => {}); await load(); ask.yes(); };
  const leave = () => { ask?.no(Object.assign(new Error('Nothing has started. Connect a wallet when you are ready.'), { code: 'stopped' })); setAsk(null); };
  const busy = d.tasks.some((t) => t.status === 'working');
  useEffect(() => {
    setReady(true);
    try { setHush(localStorage.getItem('hush') ?? ''); } catch {}
    if (!first.user.guest && zone() !== first.user.tz) api('me', 'PATCH', { tz: zone() }).catch(() => {});
  }, []); // eslint-disable-line
  useEffect(() => {
    setMenu(false);
    if (!guest) load();
  }, [path, load]); // eslint-disable-line
  useEffect(() => {
    if (guest) return;
    const t = setInterval(() => document.hidden || load(), busy ? 3000 : 30_000);
    return () => clearInterval(t);
  }, [busy, load, guest]);
  const out = async (all) => {
    await api('auth/out', 'POST', { all }).catch(() => {});
    location.href = '/';
  };
  const NAV = [['home', '/app', 'Tasks', P.tasks], ['schedule', '/app/schedule', 'Schedule', P.sched], ['workers', '/app/workers', 'Workers', P.workers], ['computer', '/app/computer', 'Computer', P.pc], ['files', '/app/files', 'Files', P.file], ['apps', '/app/apps', 'Apps', P.apps], ['memory', '/app/memory', 'Memory', P.mem], ['balance', '/app/balance', 'Balance', P.pay], ...(d.user.owner ? [['owner', '/app/owner', 'Owner', P.lock]] : [])];
  const nav = NAV.map(([k, to, n, i]) => <Link key={k} className="nav nv" href={to} aria-current={view === k || (view === 't' && k === 'home') ? 'page' : undefined}><Ic d={i} />{n}{k === 'home' && d.approvals.length > 0 && <span className="num" aria-label={`${d.approvals.length} waiting for you`} style={{ marginLeft: 'auto', background: 'var(--hot)', color: 'var(--ink)', borderRadius: 99, fontSize: 13, fontWeight: 600, minWidth: 20, height: 20, lineHeight: '20px', textAlign: 'center' }}>{d.approvals.length}</span>}</Link>);
  const props = { d, setD, load, go, ready, out };
  const View = { schedule: Schedule, workers: Workers, computer: Desk, files: Files, apps: Apps, memory: Memory, balance: Balance, account: guest ? GuestAccount : Account, owner: d.user.owner ? Owner : Home, t: guest ? GuestTask : undefined }[view] ?? Home;

  return (
    <div style={{ background: 'var(--bg)', fontSize: 16, lineHeight: 1.5, position: 'relative', letterSpacing: '.002em' }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <header className="mob" style={{ alignItems: 'stretch', justifyContent: 'space-between', height: 64, boxSizing: 'border-box', padding: '0 0 0 20px', background: 'var(--bg)', borderBottom: '1px solid var(--ln)', position: 'relative', zIndex: 22 }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 9, color: 'var(--tx)', fontSize: 19, fontWeight: 560, padding: '8px 0', textDecoration: 'none' }}><Mark />Worvane</Link>
        <div style={{ display: 'flex' }}>
          {guest ? <button className="b" onClick={() => enterFirst().catch(() => {})} style={{ border: 0, padding: '0 18px', background: 'var(--hot)', color: 'var(--ink)', fontSize: 16, fontWeight: 600, cursor: 'pointer' }}>Connect wallet</button> : <Link className="num" href="/app/balance" style={{ display: 'flex', alignItems: 'center', padding: '0 20px', borderLeft: '1px solid var(--ln)', textDecoration: 'none', fontWeight: 500 }}>{usd(d.balance)}</Link>}
          <button className="sq" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu" style={{ height: 'auto', width: 64, borderLeft: '1px solid var(--ln)', borderRadius: 0 }}><Ic d={menu ? P.x : P.menu} size={23} w={1.8} /></button>
        </div>
      </header>
      {menu && <>
        <button onClick={() => setMenu(false)} aria-label="Close menu" style={{ position: 'fixed', inset: 0, zIndex: 20, border: 0, background: 'rgba(5,8,12,0.66)' }} />
        <nav aria-label="Main" style={{ position: 'absolute', zIndex: 21, top: 64, left: 0, right: 0, background: 'var(--bg)', padding: '8px 0 16px', boxShadow: '0 30px 50px -20px rgba(0,0,0,.6)' }}>
          {nav}<Link className="nav nv" href="/app/account" aria-current={view === 'account' ? 'page' : undefined}><Ic d={P.me} />Account</Link><Link className="nav nv" href="/help"><Ic d={P.help} />Help</Link>
        </nav>
      </>}
      <div className="shell">
        <aside className="side">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, height: 63, flex: 'none', borderBottom: '1px solid var(--ln)', padding: '0 20px', fontSize: 19, fontWeight: 600, letterSpacing: '-.03em', textDecoration: 'none', color: 'var(--tx)' }}><Mark />Worvane</Link>
          <Link className="b btn" href="/app" style={{ height: 56, flex: 'none', borderRadius: 0 }}><Ic d={P.plus} size={17} />New task</Link>
          <nav aria-label="Main" style={{ marginTop: 12 }}>{nav}</nav>
          <div style={{ flex: 1, minHeight: 30 }} />
          {guest ? <button className="nv" onClick={() => enterFirst().catch(() => {})} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, height: 76, padding: '0 20px', border: 0, borderTop: '1px solid var(--ln)', borderBottom: '1px solid var(--ln)', background: 'transparent', color: 'var(--tx)', fontSize: 17, fontWeight: 500, cursor: 'pointer', flex: 'none', whiteSpace: 'nowrap' }}>Connect wallet<Logos size={20} /></button> : <div style={{ padding: '16px 20px', borderTop: '1px solid var(--ln)', borderBottom: '1px solid var(--ln)' }}>
            <div className="mu sm">Balance</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}><span className="num" style={{ fontSize: 25, fontWeight: 500, letterSpacing: '-0.02em' }}>{usd(d.balance)}</span><Link className="b btn gh" href="/app/balance" style={{ height: 38, padding: '0 16px', fontSize: 15 }}>Add</Link></div>
          </div>}
          <Link className="nav nv" href="/app/account" aria-current={view === 'account' ? 'page' : undefined} style={{ marginTop: 8, flex: 'none' }}><Ic d={P.me} /><span className="cut">{d.user.name || d.who || 'Account'}</span></Link>
          <Link className="nav nv" href="/help" style={{ flex: 'none' }}><Ic d={P.help} />Help</Link>
        </aside>
        <main style={{ minWidth: 0 }}>{d.notice && view !== 't' && d.notice !== hush && <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '11px 20px', background: 'var(--up)', borderBottom: '1px solid var(--ln)', position: 'relative', zIndex: 2 }}><span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{d.notice}</span><button className="sq" aria-label="Close this message" onClick={() => { setHush(d.notice); try { localStorage.setItem('hush', d.notice); } catch {} }}><Ic d={P.x} /></button></div>}{view === 't' && id && !guest ? <Task key={id} id={id} {...props} /> : <View {...props} />}</main>
      </div>
      <Connect open={!!ask} close={leave} use={enter} terms other={d.other} lead={LEAD.find(([r]) => r.test(ask?.path ?? ''))?.[1]} />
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
  return <div className="ask"><div style={{ display: 'flex', alignItems: 'center', gap: 13 }}><span style={{ display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: 4, background: '#FFFFFF', flex: 'none' }}><img src={`/a/${APP[a.app]?.[1]}.svg`} alt="" width="22" height="22" /></span><div style={{ lineHeight: 1.38, minWidth: 0 }}><div style={{ fontWeight: 500, overflowWrap: 'anywhere' }}>{a.summary}</div>{name && <div className="sm" style={{ color: '#C3B3A6' }}>{name}</div>}</div></div>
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
/** Only Builder, Studio and the team can work with pictures, and Studio with nothing else. */
const takes = (w) => (w === 'studio' ? PICS : w === 'builder' || w === 'team' ? PICS + ',' + DOCS : DOCS);
const FileButton = ({ f, bare, w }) => <label className={bare ? 'sq' : 'chip'} style={{ position: 'relative', cursor: 'pointer' }}><Ic d={P.clip} size={bare ? 19 : 16} />{!bare && (w === 'studio' ? 'Start from a picture' : w === 'builder' || w === 'team' ? 'Add pictures or files' : 'Add a file')}<input type="file" multiple aria-label="Add a file" accept={takes(w)} onChange={(e) => { f.add(e.target.files); e.target.value = ''; }} style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', cursor: 'pointer', fontSize: 0 }} /></label>;


const LABEL = { working: 'working', done: 'finished', failed: 'not finished, money returned', watching: 'watching', paused: 'switched off', waiting: 'needs your approval' };
/** What a new account can start with, one per worker. */
const FIRST = [['team', 0], ['monitor', 1], ['builder', 1], ['researcher', 0]];
/** Forms that start a task, for people who do not know what to type. */
const READY = [['/check', 'Check a token', 'Free'], ['/tell-me-when?for=token', 'Watch a token', '$0.02 a day'], ['/tell-me-when', 'Tell me when a price drops', '$0.02 a day'], ['/start/business', 'Open a business', priceOf('/start/business')], ['/start/job', 'Apply for a job', priceOf('/start/job')], ['/start/event', 'Invite people', priceOf('/start/event')], ['/start/sell', 'Sell a house or a car', priceOf('/start/sell')], ['/launch', 'Launch a project', priceOf('/launch')]];
const kindOf = (id) => WORKERS[id] ?? TEAM_KIND;
function Home({ d, load, go, ready }) {
  const [w, setW] = useState(WORKERS[d.user.first] ? d.user.first : 'researcher');
  const [ask, setAsk] = useState('');
  const [err, setErr] = useState(null);
  const [sending, setSending] = useState(false);
  const [rep, setRep] = useState({ every: 'once', at: '08:00', once: true });
  const [size, setSize] = useState(false);
  const [top1, setTop1] = useState(false);
  const [shot, setShot] = useState(SHOT);
  const [plan, setPlan] = useState(null);
  const [tok, setTok] = useState(false);
  const team = w === 'team';
  const shut = (id) => isLater(id) && !d.apps.length;
  const big = size && canBeBig(w), best = top1 && !big && canBeBest(w), voice = w === 'studio' && shot.kind === 'voice';
  // Tokens pay for one piece of work at a time. What repeats is paid in dollars.
  const canTok = d.coin?.usd && d.coin.balance > 0 && w !== 'monitor' && (team || big || !canRepeat(w) || rep.every === 'once'), coin = tok && !!canTok;
  const box = useRef(null), row = useRef(null), mine = useRef(false);
  const f = useFiles();
  // On a phone the workers stand in one row. The chosen one is always in sight.
  const seen = useRef(false);
  useEffect(() => { const go1 = (behavior) => { const r = row.current, c = r?.querySelector('[aria-pressed=true]'); if (c && r.scrollWidth > r.clientWidth) r.scrollTo({ left: c.offsetLeft - (r.clientWidth - c.offsetWidth) / 2, behavior }); }; if (seen.current) return go1('smooth'); seen.current = true; go1('auto'); if (!row.current) return; const o = new ResizeObserver(() => go1('auto')); [...row.current.children].forEach((x) => o.observe(x)); const t = setTimeout(() => o.disconnect(), 3000); return () => { clearTimeout(t); o.disconnect(); }; }, [w]); // The letters load a moment later, and make every button a little wider.
  const [hire, setHire] = useState(null);
  const bring = (id) => { if (String(id).startsWith('pub:')) api('offers?slug=' + encodeURIComponent(id.slice(4))).then(setHire, (x) => { setErr(x); setW('researcher'); }); };
  // What was typed on the front page is still there after signing in.
  useEffect(() => { try { const a = JSON.parse(sessionStorage.getItem('ask') ?? 'null'); sessionStorage.removeItem('ask'); if (a && (WORKERS[a.w] || a.w === 'team' || String(a.w).startsWith('pub:'))) { bring(a.w); mine.current = true; setW(a.w); setAsk(String(a.text ?? '').slice(0, 6000)); if (a.big) setSize(true); if (a.w === 'studio') setShot(readShot(a.shot ?? { kind: kindFor(String(a.text ?? '')) })); if (a.w === 'team' && a.plan) setPlan({ title: String(a.plan.title ?? '').slice(0, 70), parts: a.plan.parts.flatMap((p) => readTeam([p]).map((x) => ({ ...x, off: !!p.off }))) }); } } catch {} }, []);
  useEffect(() => { const u = new URLSearchParams(location.search), k = u.get('worker'), e = u.get('every'); if (k && (WORKERS[k] || k === 'team' || /^(my|pub):/.test(k))) { bring(k); mine.current = true; setW(k); setAsk((u.get('ask') ?? '').slice(0, 600)); if (['day', 'weekday', 'week'].includes(e) && canRepeat(k)) setRep((r) => ({ ...r, every: e, day: e === 'week' ? 1 : undefined })); box.current?.focus(); } }, []);
  // The answer of the server has only those that worked for the user before.
  const k = workerOf(hire ? { ...d, offers: [hire, ...d.offers] } : d, w), later = shut(w);
  const ok = !later && ask.trim().length > (team ? 7 : 3) && !sending && !f.wait && (!plan || planOn(plan).length > 0);
  // Somebody without an account may have to sign in first, and what was typed has to survive that.
  useEffect(() => { if (d.user.guest && ask) try { sessionStorage.setItem('ask', JSON.stringify({ w, text: ask, plan, ...(w === 'studio' && { shot }) })); } catch {} }, [d.user.guest, w, ask, plan, shot]);
  /** A film that starts from the user's photo cannot be made without one. */
  const photo = plan && planOn(plan).some((p) => p.photo) && !f.files.some((x) => PICTURE.test(x.name));
  const alone = plan?.parts.length === 1 && plan.parts[0];
  const start = async (e) => {
    e?.preventDefault();
    if (later) return;
    if (!ok || photo) return box.current?.focus();
    setSending(true);
    setErr(null);
    if (team && !plan) {
      try { setPlan(await api('team', 'POST', { ask, pictures: f.files.filter((x) => PICTURE.test(x.name)).length })); } catch (x) { setErr(x); }
      return setSending(false);
    }
    try {
      const r = await api('tasks', 'POST', team ? { worker: 'team', ask, files: f.ids, title: plan.title, parts: planOn(plan), coin } : { worker: w, ask, files: k.files ? f.ids : [], repeat: !canRepeat(w) || big ? undefined : rep, big, best, shot: w === 'studio' ? shot : undefined, coin, tz: zone() });
      try { sessionStorage.removeItem('ask'); } catch {}
      await load();
      go.push('/app/t/' + r.id);
    } catch (x) {
      setErr(x);
      setSending(false);
    }
  };
  const costs = team ? (plan ? planPrice(plan) : 0) : w === 'studio' ? shotMicros(shot) : big ? BIG_MICROS : best ? BEST_MICROS : k.micros;
  const readyMade = <><h2>Ready made</h2><div className="rdm" data-two={!d.tasks.length}>{READY.map(([h, n, c]) => <Link key={h} className="nv" href={h}><span>{n}</span><span className="mu sm">{c}</span></Link>)}</div></>;
  const news = d.tasks.filter((t) => t.alert);
  const next = [...d.watches.map((x) => ({ ...x, sub: x.kind === 'page' ? host(x.url) : x.value })), ...d.plans.map((x) => ({ ...x, sub: workerOf(d, x.worker).name }))].filter((x) => x.on).sort((a, b) => new Date(a.next) - new Date(b.next));
  const top = d.tasks.find(canFresh);
  const nextOf = Object.fromEntries(d.watches.map((x) => [x.id, x]));
  return <>
    <div className="hm"><div>
      <h1>What should we do{d.user.name && ','} <span className="it">{d.user.name.split(' ')[0] || 'today'}?</span></h1>
      {d.free ? <p className="mu" style={{ marginTop: 14 }}>Your first three tasks are on us, for up to $1.50 in all. Any worker.</p> : d.trial && !d.trial.over && d.trial.left > 0 ? <p className="mu" style={{ marginTop: 14 }}>{d.trial.used ? `${d.trial.used} of 3 free tasks used, ${usd(d.trial.left)} left.` : `Three tasks on us, for up to ${usd(d.trial.left)} in all.`} After the third, what is left goes back to us.</p> : d.trial?.over && d.balance < 50_000 ? <p style={{ marginTop: 14 }}>Your three free tasks are done. <Link href="/app/balance">Add from $5</Link> to go on.</p> : null}
      <form onSubmit={start} onDragOver={(e) => k.files && e.preventDefault()} onDrop={(e) => { if (k.files && e.dataTransfer.files.length) { e.preventDefault(); f.add(e.dataTransfer.files); } }} style={{ marginTop: 28, background: 'var(--pan)', borderRadius: 4, padding: 18, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.16)' }}>
        <textarea ref={box} aria-label="Describe a task" placeholder={voice ? 'Give the words, or say what it is about' : k.hint} value={ask} maxLength={6000} rows={2} onChange={(e) => { const v = e.target.value; setAsk(v); setPlan(null); setErr(null); if (!mine.current) { const n = fit(v, d.user.first && WORKERS[d.user.first] ? d.user.first : 'researcher'); if (n !== w && !shut(n)) { setW(n); if (n === 'studio') setShot(readShot({ kind: kindFor(v) })); } } }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer: fine)').matches) start(e); }} style={{ display: 'block', width: '100%', boxSizing: 'border-box', border: 0, background: 'transparent', color: 'var(--tx)', fontSize: 17, lineHeight: 1.5, padding: '3px 5px', resize: 'none', outline: 'none', borderRadius: 6, fieldSizing: 'content', maxHeight: 260 }} />
        <div ref={row} className="pks" role="group" aria-label="Who does it" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 10, position: 'relative' }}>
          {[['team', TEAM_KIND], ...Object.entries(WORKERS).sort((a, b) => shut(a[0]) - shut(b[0])), ...d.workers.map((x) => ['my:' + x.id, x]), ...[hire, ...d.offers.filter((o) => !o.mine && o.status === 'open' && o.slug !== hire?.slug)].filter(Boolean).map((x) => ['pub:' + x.slug, x])].map(([id, x]) => <button key={id} type="button" className="b chip pk" aria-pressed={id === w} style={{ '--wc': tint(id) }} onClick={() => { mine.current = true; setW(id); setPlan(null); setErr(null); }}><Seal id={id} size={17} color={id === w ? '#14171D' : undefined} /><span className="cut">{x.name}</span>{shut(id) && <span style={{ opacity: .7 }}>later</span>}</button>)}
        </div>
        {w !== 'monitor' && !later && <div className="pks" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 12 }}>{k.files && <>{w === 'studio' && <ShotPick v={shot} set={setShot} />}{!voice && <><FileButton f={f} w={w} /><FileChips f={f} /></>}</>}{!team && canBeBig(w) && <button type="button" className="b chip" aria-pressed={big} onClick={() => { setSize(!big); setTop1(false); setErr(null); }}>Big task</button>}{!team && canBeBest(w) && <button type="button" className="b chip" aria-pressed={best} onClick={() => { setTop1(!best); setSize(false); setErr(null); }}>Best model</button>}{!team && !big && canRepeat(w) && <When v={rep} set={setRep} />}</div>}
        {team && !plan && <p className="mu sm" style={{ marginTop: 12 }}>Researcher, Writer, Studio and Builder work on one request, each with what the others made. You see the plan and its price first.</p>}
        {team && plan && !alone && <TeamPlan plan={plan} set={setPlan} busy={sending} />}
        {photo && <p style={{ marginTop: 14 }}>Add your photos first, the best one on top. The film starts from it. Without a photo, switch the film off.</p>}
        {team && alone && <p style={{ marginTop: 14 }}>{WORKERS[alone.who].name} can do this alone, for {alone.who === 'studio' ? shotPrice(readShot(alone.shot)) : usd(WORKERS[alone.who].micros)}. <button type="button" className="b" onClick={() => { setW(alone.who); if (alone.shot) setShot(readShot(alone.shot)); setPlan(null); }} style={{ background: 'none', border: 0, padding: 0, color: 'var(--hot)', font: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>Ask {WORKERS[alone.who].name}</button></p>}
        {later && <p style={{ marginTop: 14 }}>{k.name} opens later. It works in your own apps, and those cannot be connected yet. For a text or an answer, Writer and Researcher are ready now.</p>}
        {w === 'assistant' && !later && !d.apps.length && <p className="mu sm" style={{ marginTop: 12 }}>Assistant works in your own apps. <Link href="/app/apps" style={{ color: 'var(--tx)' }}>Connect one first</Link>, so it has something to work with.</p>}
        {w === 'builder' && <p className="mu sm" style={{ marginTop: 12 }}>You get a site that opens in any browser, with a private preview first. Changes cost {usd(CHANGE_MICROS)} each. It has no logins, payments or database behind it.</p>}
        {w.startsWith('pub:') && <p className="mu sm" style={{ marginTop: 12 }}>Somebody else made this worker. It does not learn your name, your apps or your memory. <Link href={'/workers/made/' + w.slice(4)} style={{ color: 'var(--tx)' }}>Read what it is told</Link></p>}
        {best && <p className="mu sm" style={{ marginTop: 12 }}>Claude Opus 5.6 does it instead of the quick model. Worth it when the question is hard, the sources disagree, or the words matter.</p>}
        {voice && <p className="mu sm" style={{ marginTop: 12 }}>Paste a text to have it read as it stands, or describe it and Studio writes it. It speaks the language you write in. Tell your listeners that it is an AI voice.</p>}
        {big && <p className="mu sm" style={{ marginTop: 12 }}>For work that is too much for one go. It is split into parts and can take half an hour. You can close this page: the answer waits here, and in Telegram or Discord if you connected one.</p>}
        {canTok && costs > 0 && !later && <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px', marginTop: 12 }}><button type="button" className="b chip" aria-pressed={coin} onClick={() => { setTok(!coin); setErr(null); }}>Pay with WORVANE</button>{coin && <span className="mu sm">You have {many(d.coin.balance)}. {many(tokensFor(costs, d.coin.usd) * d.coin.share / 100)} are burned when it is done</span>}</div>}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--ln)' }}><span className={team && plan ? undefined : 'mu sm'}>{team ? (plan && !alone ? <><b style={{ fontWeight: 560, fontSize: 20 }}>{coin ? `${many(tokensFor(costs, d.coin.usd))} WORVANE` : usd(planPrice(plan))}</b> <span className="mu sm">for all of it</span></> : 'The plan is free') : <>{coin ? `${many(tokensFor(costs, d.coin.usd))} WORVANE` : w === 'studio' ? shotPrice(shot) : usd(big ? BIG_MICROS : best ? BEST_MICROS : k.micros)}{w === 'monitor' ? ' a day' : canRepeat(w) && !big && rep.every !== 'once' ? ' each time' : ''}, {w === 'studio' ? (voice ? 'one recording' : shot.kind === 'video' ? 'one video with sound' : 'one picture') : 'computer and AI included'}</>}</span>{!alone && <button className="b btn" type="submit" disabled={!ok || !!photo}>{later ? 'Opens later' : team && !plan ? (sending ? 'Planning' : 'See the plan') : sending ? 'Starting' : team ? 'Start the team' : 'Start task'}</button>}</div>
        {(err || f.err) && <p className="err" role="alert" style={{ marginTop: 12 }}>{err?.message ?? f.err}{err?.code === 'balance' && <> <Link href="/app/balance">Add money</Link></>}{err?.code === 'token' && <> <Link href="/app/balance">Send some in</Link></>}</p>}
      </form></div>
      {team ? <div className="rmv tm"><div className="tmr"><p className="nw">{plan?.title ?? 'One request. Four rooms light up, one after the other.'}</p><TeamHouse lit={plan ? [...new Set(planOn(plan).map((p) => p.who))] : ['researcher', 'writer', 'studio', 'builder']} /></div></div> : <div className="rmv"><Fit key={w} id={w} eager fill={.5} up={.5} label={k.name} /></div>}</div>
    <div className="pg">
      <div>
        {d.approvals.length > 0 && <><h2>Waiting for you</h2><div style={{ display: 'grid', gridTemplateColumns: d.approvals.length > 1 ? 'repeat(auto-fit, minmax(min(100%, 430px), 1fr))' : 'minmax(0, 720px)', gap: 12, alignItems: 'start', marginBottom: 56 }}>{d.approvals.map((a) => <Approval key={a.id} a={a} name={workerOf(d, a.worker).name} done={() => setTimeout(load, 2500)} />)}</div></>}
        {news.length > 0 && <><h2>New from your workers</h2><div style={{ marginBottom: 56 }}>{news.map((t) => <Link key={t.id} href={'/app/t/' + t.id} className="b ask" style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 10, textDecoration: 'none' }}><Seal id={t.worker} size={30} /><span style={{ minWidth: 0, lineHeight: 1.4 }}><span className="cut" style={{ display: 'block', fontWeight: 500 }}>{t.title}</span><span style={{ display: 'block', color: '#DCCFC5', overflowWrap: 'anywhere' }}>{t.alert}</span></span></Link>)}</div></>}
        {top && <><h2>Your latest</h2><Fresh t={top} name={workerOf(d, top.worker).name} when={ready && when(top.updated_at)} /></>}
      </div>
      {d.tasks.length > 0 && readyMade}
      <div className="cols">
        <div>
          <h2>{top ? 'Earlier' : d.tasks.length ? 'Tasks' : 'Try one of these'}</h2>
          {d.tasks.length ? <div className="card rows">{d.tasks.filter((t) => t !== top).map((t) => <TaskRow key={t.id} t={t} name={workerOf(d, t.worker).name} note={t.status === 'watching' && ready && nextOf[t.id] ? `next check at ${clock(nextOf[t.id].next)}` : LABEL[t.status]} />)}{d.tasks.length === 1 && top && <p className="mu" style={{ padding: '16px 0' }}>Your next tasks show here.</p>}</div>
            : <div className="card rows">{FIRST.map(([id, n]) => { const x = kindOf(id).examples[n]; return <button key={id} className="nv ln" onClick={() => { mine.current = true; setW(id); setAsk(x); setErr(null); box.current?.focus(); }} style={{ display: 'flex', alignItems: 'center', gap: 18, width: '100%', minHeight: 72, padding: '12px 0', border: 0, background: 'transparent', color: 'var(--tx)', fontSize: 16, lineHeight: 1.38, textAlign: 'left', cursor: 'pointer' }}><Seal id={id} size={27} /><span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 500 }}>{x}</span><span className="mu sm">{kindOf(id).name}</span></span><span className="num" style={{ color: 'var(--sf)', whiteSpace: 'nowrap' }}>{id === 'team' ? 'about $1.40' : usd(WORKERS[id].micros)}{id === 'monitor' && ' a day'}</span></button>; })}<Link className="ln" href="/examples" style={{ display: 'flex', alignItems: 'center', minHeight: 60, color: 'var(--sf)' }}>See real results</Link></div>}
        </div>
        <div>
          {/* Somebody new has nothing planned yet, and finds the forms here. */}
          {!d.tasks.length ? readyMade : <><h2>Next up</h2>
          <div className="card rows" style={{ padding: 0 }}>{next.length ? next.slice(0, 5).map((s) => <Link key={s.id} href={'/app/t/' + s.id} className="ln" style={{ display: 'block', padding: '13px 0', lineHeight: 1.38, textDecoration: 'none' }}><span style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span className="cut">{s.title}</span><span className="num" style={{ color: 'var(--sf)', whiteSpace: 'nowrap' }}>{ready && (day(s.next) === 'Today' ? clock(s.next) : day(s.next))}</span></span><span className="mu sm cut" style={{ display: 'block' }}>{s.sub}</span></Link>) : <p className="mu" style={{ padding: '14px 0' }}>Watches and repeating tasks show here with their next time.</p>}</div></>}
          {d.tasks.length > 0 && <><h2 style={{ marginTop: 52 }}>Spent this week</h2>
          <Week rows={d.week} ready={ready} /></>}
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
  const [strong, setStrong] = useState(null);
  const [tok, setTok] = useState(null);
  const [share, setShare] = useState(false);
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
  useEffect(() => { if (count > 1 && t?.worker !== 'team') end.current?.scrollIntoView({ block: 'end' }); }, [count]);

  if (!t) return <div className="pg"><p className="mu" role="status">{err || 'Opening the task'}</p>{err && <Link className="btn" href="/app" style={{ marginTop: 16 }}>Back to tasks</Link>}</div>;
  const k = workerOf(d, t.worker);
  const act = async (fn) => {
    setErr('');
    try { await fn(); await pull(); load(); return true; } catch (e) { setErr(e.message); }
  };
  const want = shot ?? readShot(t.runs.findLast((r) => r.shot)?.shot);
  const best = canBeBest(t.worker) && (strong ?? !!t.runs.at(-1)?.best);
  const costs = t.worker === 'studio' ? shotMicros(want) : best ? BEST_MICROS : t.site ? CHANGE_MICROS : k.micros, canTok = d.coin?.usd && d.coin.balance > 0 && !t.watch && t.worker !== 'monitor', coin = !!canTok && (tok ?? !!t.runs.at(-1)?.coin);
  const price = coin ? `${many(tokensFor(costs, d.coin.usd))} WORVANE` : t.worker === 'studio' ? shotPrice(want) : usd(costs);
  const send = async (e) => {
    e.preventDefault();
    if (!msg.trim() || sending || f.wait) return;
    setSending(true);
    await act(async () => { await api('tasks/' + id, 'POST', { ask: msg, files: f.ids, shot: t.worker === 'studio' ? want : undefined, best, coin }); setMsg(''); f.clear(); setPick(null); });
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
  const row = d.tasks.find((x) => x.id === id), spent = row?.spent;
  // Nothing to show beside the chat: it gets the whole width.
  const alone = !t.watch && !t.site && !live && !pages.length && !pictures.length && !(busy && ['researcher'].includes(t.worker));
  const pane = t.site ? 'Site' : t.watch ? 'Checks' : pages.length || live || !pictures.length ? 'Computer' : 'Charts';
  const head = <><div style={{ display: 'flex', alignItems: 'center', gap: 12, height: 61, boxSizing: 'border-box', padding: '0 20px', borderBottom: '1px solid var(--ln)' }}>
      <Link className="sq" href="/app" aria-label="Back to tasks" style={{ marginLeft: -8 }}><Ic d={P.back} size={20} w={1.8} /></Link>
      <Seal id={t.worker} size={20} /><h1 className="cut" style={{ flex: 1, minWidth: 0, fontWeight: 500, fontSize: 16 }}>{t.title}</h1>
      {spent !== undefined && <span className={'mu num' + (row.coins ? ' hide' : '')} style={{ whiteSpace: 'nowrap' }}>{cost(row)}</span>}
      {!busy && t.runs.at(-1)?.receipt && <Link className="sq" href={'/receipts/' + t.runs.at(-1).receipt} aria-label={`Receipt ${t.runs.at(-1).receipt}`} title="Receipt"><Ic d="M6 3.500h12v17l-2.400-1.800-2.400 1.800-2.400-1.800-2.400 1.800L6 20.500zM9.500 8.500h5M9.500 12.500h5" /></Link>}
      {t.worker !== 'team' && t.worker !== 'monitor' && t.runs.some((r) => r.status === 'done') && !busy && !sure && <button className="sq" aria-label="Share this task" title="Share" aria-expanded={share} onClick={() => setShare(!share)}><Ic d="M12 14.500V4M8 7.500L12 3.500l4 4M6 11.500v8.500h12v-8.500" /></button>}
      {!busy && (sure ? <span style={{ display: 'flex', gap: 6 }}><button className="btn" onClick={remove} style={{ height: 38, padding: '0 13px', fontSize: 15 }}>Delete</button><button className="btn gh" onClick={() => setSure(false)} style={{ height: 38, padding: '0 13px', fontSize: 15 }}>Keep</button></span> : <button className="sq" aria-label="Delete this task" onClick={() => setSure(true)}><Ic d={P.bin} /></button>)}
    </div>{share && <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--ln)' }}><ShareBox task={id} title={t.title} share={t.share} site={!!t.site && t.site.live === null} reload={pull} /></div>}</>;
  if (t.worker === 'team') return <>{head}{err && <p className="err" role="alert" style={{ padding: '12px 20px' }}>{err}</p>}<TeamView t={t} id={id} act={act} pull={pull} ready={ready} /></>;
  return <>
    {head}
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
            {!studio && t.files.filter((x) => x.run === r.id && x.made && PICTURE.test(x.name)).map((x) => <a key={x.id} href={'/api/files/' + x.id} download aria-label={'Save ' + x.name}><img src={`/api/files/${x.id}?show`} alt={x.name.replace(PICTURE, '')} style={{ display: 'block', width: '100%', borderRadius: 4, background: '#FFFFFF' }} /></a>)}
            {t.files.some((x) => x.run === r.id && x.made) && <div style={{ display: 'grid', gap: 8 }}>{t.files.filter((x) => x.run === r.id && x.made).map((x) => <FileRow key={x.id} f={x} />)}</div>}
            {t.approvals.filter((a) => a.run === r.id).map((a) => <Approval key={a.id} a={a} done={() => { pull(); load(); }} />)}
            {t.site && r === last && r.status === 'done' && <button className="b btn mob" onClick={() => setTab('pc')} style={{ alignSelf: 'flex-start' }}>See the site</button>}
            {r.error && <p className="ask">{r.error}</p>}
            {r.status === 'done' && t.worker === 'researcher' && <a className="b btn gh" href={`/api/tasks/${id}/file/${r.id}`} style={{ alignSelf: 'flex-start', height: 38, padding: '0 14px', fontSize: 15 }}><Ic d={P.down} size={16} />Save as file</a>}
          </div>)}
          {help && <button className="b ask mob" onClick={() => setTab('pc')} style={{ color: 'var(--tx)', fontSize: 16, textAlign: 'left', cursor: 'pointer' }}>{help.text} Open the computer to do it.</button>}
          {t.watch && t.checks.filter((c) => c.alert).slice(0, 8).reverse().map((c) => <div key={c.id} className="ask" style={{ overflowWrap: 'anywhere' }}>{c.message}<div className="sm" style={{ color: '#C3B3A6', marginTop: 3 }}>{ready && when(c.at)}</div></div>)}
          {(err || f.err) && <p className="err" role="alert">{err || f.err}</p>}
          {!busy && last.status === 'done' && d.trial && t.runs.length === 1 && <Trial n={d.trial} last={last} share={t.worker !== 'monitor' ? () => { setShare(true); scrollTo({ top: 0, behavior: 'smooth' }); } : undefined} />}
          <div ref={end} />
        </div>
        {t.plan && <div style={{ margin: '0 18px 10px', display: 'flex', alignItems: 'center', gap: 12 }}><span className="mu sm" style={{ flex: 1, minWidth: 0 }}>{t.plan.on ? <>Runs {spoken(t.plan.spec)}. {ready && `Next: ${soon(t.plan.next)}.`}</> : t.plan.note ?? 'Does not repeat while this is off.'}</span><button className="sw" role="switch" aria-checked={t.plan.on} aria-label="Repeat this task" onClick={() => act(() => api('tasks/' + id, 'PATCH', { plan: true, on: !t.plan.on }))} /></div>}
        {studio && !busy && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '0 18px 10px' }}><ShotPick v={want} set={setShot} /></div>}
        {(canBeBest(t.worker) || canTok) && !busy && <div style={{ margin: '0 18px 10px', display: 'flex', flexWrap: 'wrap', gap: 8 }}>{canBeBest(t.worker) && <button type="button" className="b chip" aria-pressed={best} onClick={() => setStrong(!best)}>Best model</button>}{canTok && <button type="button" className="b chip" aria-pressed={coin} onClick={() => setTok(!coin)}>Pay with WORVANE</button>}</div>}
        {t.worker !== 'monitor' && <form onSubmit={send} style={{ margin: '0 18px 18px', borderRadius: 4, background: 'var(--pan)', padding: 8 }}>{f.files.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingBottom: 9 }}><FileChips f={f} /></div>}<div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{k.files && !(t.worker === 'studio' && want.kind === 'voice') && <FileButton f={f} bare w={t.worker} />}<input aria-label="Reply" placeholder={busy ? `${k.name} is working` : t.site ? `Ask for a change, ${price}` : studio ? `Change it, ${price}` : `Reply to ${k.name}, ${price}`} disabled={busy} maxLength={6000} value={msg} onChange={(e) => setMsg(e.target.value)} style={{ flex: 1, minWidth: 0, height: 38, border: 0, background: 'transparent', color: 'var(--tx)', fontSize: 16, borderRadius: 6, padding: k.files ? 0 : '0 12px' }} /><button className="b btn" type="submit" aria-label="Send" disabled={busy || sending || f.wait || !msg.trim()} style={{ width: 40, height: 40, padding: 0 }}><Ic d={P.up} w={2} /></button></div></form>}
        {t.watch && <div style={{ margin: '0 18px 18px', borderRadius: 4, background: 'var(--pan)', padding: '14px 18px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}><span style={{ flex: '1 1 170px', minWidth: 0, lineHeight: 1.4 }}><span style={{ display: 'block' }}>{t.watch.on ? 'Watching' : 'Switched off'}</span><span className="mu sm" style={{ display: 'block' }}>{t.watch.on ? ready && `Next check ${soon(t.watch.next)}` : 'It costs nothing while it is off.'}</span></span><Every w={t.watch} set={(every) => act(() => api('tasks/' + id, 'PATCH', { every }))} /><button className="sw" role="switch" aria-checked={t.watch.on} aria-label="Keep watching" onClick={() => act(() => api('tasks/' + id, 'PATCH', { on: !t.watch.on }))} /></div>}
      </div>
      {!alone && <div className={'pane ' + (tab === 'pc' ? '' : 'off')} style={{ overflow: 'auto' }}>
        {t.site ? <SiteView task={id} site={t.site} busy={busy} reload={pull} /> : t.watch ? <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 58, padding: '0 8px' }}><span style={{ color: 'var(--sf)' }}>{t.watch.kind ? 'What happened' : 'Checks'}</span>{t.watch.url && <a className="cut sm" href={t.watch.url} target="_blank" rel="noopener noreferrer nofollow">{host(t.watch.url)}</a>}</div>
          <div style={{ flex: 1, overflow: 'auto', borderRadius: 4, background: 'var(--bg)', padding: '20px 20px 8px' }}><div className="mu sm">{t.watch.what}</div><div style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.02em', overflowWrap: 'anywhere', lineHeight: 1.25, margin: '2px 0 14px' }}>{t.watch.value}</div>{t.checks.map((c) => <div key={c.id} className="ln" style={{ display: 'flex', gap: 14, justifyContent: 'space-between', padding: '11px 0' }}><span style={{ minWidth: 0, overflowWrap: 'anywhere', color: c.alert ? 'var(--hot)' : 'var(--sf)' }}>{c.message}</span><span className="mu sm num" style={{ whiteSpace: 'nowrap' }}>{ready && when(c.at)}</span></div>)}</div>
        </> : live ? <LiveScreen key={live.token} live={live} name={k.name} ask={help?.text} /> : pane === 'Charts' ? <>
          <div style={{ display: 'flex', alignItems: 'center', minHeight: 58, padding: '0 8px', color: 'var(--sf)' }}>Charts</div>
          <div style={{ display: 'grid', gap: 12 }}>{pictures.map((x) => <img key={x.id} src={`/api/files/${x.id}?show`} alt={x.name.replace(PICTURE, '')} style={{ display: 'block', width: '100%', borderRadius: 4, background: '#FFFFFF' }} />)}</div>
        </> : <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 58, padding: '0 0 0 8px' }}><span style={{ color: 'var(--sf)' }}>{k.name}'s computer</span>{pages.length > 1 && <span style={{ display: 'flex', alignItems: 'center' }}><button className="sq" aria-label="Page before" disabled={shown <= 0} onClick={() => setPick(shown - 1)} style={{ opacity: shown <= 0 ? 0.35 : 1 }}><Ic d="M14.500 6l-6 6 6 6" /></button><span className="mu sm num">{shown + 1} of {pages.length}</span><button className="sq" aria-label="Page after" disabled={shown >= pages.length - 1} onClick={() => setPick(shown + 1)} style={{ opacity: shown >= pages.length - 1 ? 0.35 : 1 }}><Ic d="M9.500 6l6 6-6 6" /></button></span>}</div>
          <div style={{ borderRadius: 4, overflow: 'hidden', background: frame ? '#FFFFFF' : 'var(--bg)', color: '#1A212C', display: 'flex', flexDirection: 'column', ...(frame ? { flex: 'none' } : { flex: 1, minHeight: 260 }) }}>
            {frame ? <><div style={{ background: '#E7EAEF', padding: '9px 11px', fontSize: 14, color: '#4A5565' }}><span style={{ display: 'flex', alignItems: 'center', gap: 7, background: '#FFFFFF', borderRadius: 4, padding: '7px 12px' }}><Ic d={P.lock} size={13} /><span className="cut">{frame.url.replace(/^https?:\/\//, '')}</span></span></div><img src={frame.src} alt={'The page the worker read at ' + host(frame.url)} width="1280" height="800" style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '1280 / 800' }} /></>
              : <div style={{ margin: 'auto', padding: 24, textAlign: 'center', color: 'var(--mu)' }}><div style={{ display: 'grid', placeItems: 'center', marginBottom: 14 }}><Mark size={34} turn={busy} color="#5B6675" /></div>{busy ? (doing?.do === 'search' ? 'Searching the web. Its screen shows here when it opens a page.' : 'Its screen shows here when it opens a page.') : 'It opened no pages for this task.'}</div>}
          </div>
          {frame && <p className="mu sm" style={{ padding: '10px 8px 0' }}>Pages the worker opened. Pictures are kept for 30 days.</p>}
        </>}
      </div>}
    </div>
  </>;
}
/** After a free task: how many are left, and what to do with this one. */
const Trial = ({ n, last, share }) => { const left = 3 - n.used; return <div className="ask" style={{ display: 'grid', gap: 14, color: 'var(--tx)' }}><span>{n.over || left < 1 ? 'That was your third free task.' : `That one was on us. ${left === 2 ? 'Two more free tasks are' : 'One more free task is'} waiting.`}</span><span style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}><Link className="b btn sm2" href={n.over || left < 1 ? '/app/balance' : '/app'}>{n.over || left < 1 ? 'Add from $5' : 'Start the next one'}</Link>{share && <button type="button" className="b btn gh sm2" onClick={share}>Share the result</button>}{last.receipt && <Link className="b btn gh sm2" href={'/receipts/' + last.receipt}>See the receipt</Link>}</span></div>; };
function Workers({ d, load, go }) {
  const [edit, setEdit] = useState(null), [at, setAt] = useState(null), of = (id) => d.offers.find((o) => o.mine && o.of === id);
  const form = useRef(null), which = edit && (edit.id ?? 'new');
  useEffect(() => { if (which) form.current?.scrollIntoView({ block: 'center' }); }, [which]);
  const [err, setErr] = useState('');
  const save = async (e) => {
    e.preventDefault();
    setErr('');
    try { await api('workers', 'POST', edit); await load(); setEdit(null); } catch (x) { setErr(x.message); }
  };
  const flip = (u) => setEdit({ ...edit, uses: edit.uses.includes(u) ? edit.uses.filter((x) => x !== u) : [...edit.uses, u] });
  return <div className="pg"><h1>Workers</h1><p className="mu" style={{ marginTop: 10, maxWidth: 620, fontSize: 18 }}>{Object.keys(WORKERS).some((k) => isLater(k)) && !d.apps.length ? 'Seven are ready, and Assistant opens later. Describe a job of your own and you get one more.' : 'Eight are ready. Describe a job of your own and you get a ninth.'}</p>
    <WorkerRows mine={d.workers} shut={(id) => isLater(id) && !d.apps.length} change={(w) => { setErr(''); setEdit(w); }} up={d.canBurn && !d.user.guest ? { at, set: setAt, of } : undefined} panel={(w) => <OfferPanel key={w.id + JSON.stringify([w.about, w.uses])} w={w} old={of(w.id)?.old} close={() => setAt(null)} load={load} />} />
    {OPEN && <Link className="ln" href="/workers/made" style={{ display: 'flex', alignItems: 'center', minHeight: 72, borderBottom: '1px solid var(--ln)', color: 'var(--sf)', fontSize: 18 }}>Workers that others made</Link>}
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
  const list = (l) => <div className="card rows" style={{ padding: 0 }}>{l.map((f) => <div key={f.id} className="ln" style={{ display: 'flex', alignItems: 'center', gap: 15, padding: '13px 0' }}><span style={{ display: 'grid', placeItems: 'center', width: 42, height: 42, borderRadius: 4, background: 'var(--up)', color: 'var(--sf)', flex: 'none', overflow: 'hidden' }}>{PICTURE.test(f.name) ? <img src={`/api/files/${f.id}?show`} alt="" loading="lazy" width="42" height="42" style={{ objectFit: 'cover', background: '#fff' }} /> : <Ic d={P.file} />}</span><Link href={'/app/t/' + f.task} style={{ flex: 1, minWidth: 0, lineHeight: 1.4, textDecoration: 'none' }}><span className="cut" style={{ display: 'block', fontWeight: 500 }}>{f.name}</span><span className="mu sm" style={{ display: 'block' }}>{workerOf(d, f.worker).name}, {size(f.size)}</span></Link><span className="hide" style={{ color: 'var(--sf)' }}>{ready && day(f.at)}</span><a className="sq" href={'/api/files/' + f.id} download aria-label={'Save ' + f.name}><Ic d={P.down} /></a></div>)}</div>;
  return <div className="pg"><h1>Files</h1><p className="mu" style={{ marginTop: 10, maxWidth: 620, fontSize: 18 }}>Everything your workers made, kept until you delete the task.</p>
    {seen.length > 0 && <div style={{ marginTop: 40 }}><Gallery files={seen} nameOf={(id) => workerOf(d, id).name} day={(x) => (ready ? day(x) : '\u00a0')} /></div>}
    {seen.length > 0 && made.length > 0 && <h2 style={{ marginTop: 56 }}>Documents and sheets</h2>}<div style={{ marginTop: seen.length ? 0 : 40 }}>{made.length ? list(made) : seen.length ? null : <div className="card" style={{ padding: '22px 20px' }}><p>Nothing made yet.</p><p className="mu">Give Data Analyst a sheet, or Writer your notes, and the chart or document shows here.</p><Link className="btn" href="/app?worker=analyst" style={{ marginTop: 14 }}>Make a chart</Link></div>}</div>
    {mine.length > 0 && <><h2 style={{ marginTop: 52 }}>Added by you</h2>{list(mine)}</>}</div>;
}
function Balance({ d, load, ready }) {
  if (d.user.guest) return <div className="pg"><h1>Balance</h1><p className="ld">Add from $5, once. It does not expire, and what you do not use you can take out again.</p><div style={{ marginTop: 44, maxWidth: 620 }}><h2>Add money</h2><AddMoney load={load} /></div></div>;
  return <div className="pg"><h1>Balance</h1><div className="num" style={{ fontSize: 'clamp(64px,8vw,104px)', fontWeight: 420, letterSpacing: '-.05em', lineHeight: 1, marginTop: 30 }}>{usd(d.balance)}</div><div className="mu" style={{ marginTop: 8 }}>It does not expire.</div><div className="cols" style={{ marginTop: 44 }}>
    <div>{d.ways === 1 && d.balance > 0 && <p className="ask" style={{ marginBottom: 26 }}>You have one way to sign in. <Link href="/app/account">Add a second one</Link>, so that losing it does not cost you this balance.</p>}<h2>Add money</h2><AddMoney load={load} /><TakeMoney load={load} balance={d.balance} />{d.coin && <TokenBox coin={d.coin} load={load} ready={ready} when={when} />}</div>
    <MonthBill rows={d.bill} nameOf={(id) => workerOf(d, id).name} ready={ready} />
  </div>
    <div style={{ marginTop: 72 }}><h2>Every movement</h2><div className="card rows" style={{ padding: 0 }}>{d.ledger.length ? d.ledger.map((h) => <div key={h.id} className="ln" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 0', lineHeight: 1.4 }}><span style={{ minWidth: 0 }}><span className="cut" style={{ display: 'block' }}>{h.label}</span><span className="mu sm">{ready ? when(h.at) : '\u00a0'}</span></span><span className="num" style={{ color: h.micros > 0 ? '#93CDA7' : 'var(--sf)', whiteSpace: 'nowrap' }}>{h.micros > 0 ? '+' : ''}{usd(h.micros)}</span></div>) : <p className="mu" style={{ padding: '14px 0' }}>Nothing yet.</p>}</div></div></div>;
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
/** Sends what the server's wallet does not need to the treasury. The server decides the amount and can send nowhere else. */
function Spare({ o, done }) {
  const [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState(''), [sent, setSent] = useState(null);
  const s = o.spare, d = (n) => '$' + n.toFixed(2), has = s.usd > 0, to = [...new Set(s.list.map((x) => (x.chain === 'Solana' ? o.treasury.sol : o.treasury.evm)))].filter(Boolean);
  const go = () => { setBusy(true); setNote(''); api('owner', 'POST', { send: s.usd }).then((r) => { setSent(r.sent); setAsk(false); done(); }, (e) => { setNote(e.message); setAsk(false); done(); }).finally(() => setBusy(false)); };
  return <div className="card" style={{ padding: '16px 20px', marginTop: 14 }}>
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 20px' }}><div style={{ flex: '1 1 260px', minWidth: 0 }}><p>{has ? `${d(s.usd)} can go to your treasury` : 'Nothing to send to the treasury'}</p><p className="mu sm" style={{ marginTop: 3 }}>{has ? s.list.map((x) => `${d(x.usd)} in ${x.coin} on ${x.chain}`).join(', ') + '. ' : ''}{s.held > 0 ? `${d(s.held)} belongs to people or is on its way, and stays. ` : ''}A little stays for network fees and receipts.</p></div>
      {!ask && <button className="b btn" disabled={!has || busy} onClick={() => { setAsk(true); setNote(''); setSent(null); }}>Send to treasury</button>}</div>
    {ask && <div style={{ borderTop: '1px solid var(--ln)', marginTop: 16, paddingTop: 16 }}><p>Send {d(s.usd)} now?</p><p className="mu sm" style={{ marginTop: 3, overflowWrap: 'anywhere' }}>To {to.join(' and ')}. It cannot be taken back.</p><div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 14 }}><button className="b btn" disabled={busy || !has} onClick={go}>{busy ? 'Sending' : `Send ${d(s.usd)}`}</button><button className="b btn gh" disabled={busy} onClick={() => setAsk(false)}>Never mind</button></div></div>}
    {sent && <p role="status" style={{ marginTop: 12 }}>{sent.map((x) => <span key={x.link} style={{ display: 'block' }}>{d(x.usd)}, {x.what}: <a className="u" href={x.link} target="_blank" rel="noopener noreferrer">it has arrived</a></span>)}</p>}
    {note && <p role="alert" className="err" style={{ marginTop: 12 }}>{note}</p>}</div>;
}
function Tokens({ o, done }) {
  const [v, setV] = useState(String(o.burn)), [note, setNote] = useState('');
  return <form className="card" onSubmit={(e) => { e.preventDefault(); api('owner', 'POST', { burn: Number(v) }).then(() => { setNote('Saved. Workers that were checked before keep their number.'); done(); }, (x) => setNote(x.message)); }} style={{ padding: '16px 20px' }}><p>Lower it when the token becomes worth much more, so that a worker does not become expensive to put up.</p><div style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 12 }}><input aria-label="Tokens" className="in" inputMode="numeric" value={v} onChange={(e) => { setV(e.target.value); setNote(''); }} style={{ width: 150 }} /><span className="mu">WORVANE</span><button className="b btn" type="submit" disabled={!Number(v) || Number(v) === o.burn} style={{ marginLeft: 'auto', height: 46 }}>Save</button></div>{note && <p role="status" className="mu sm" style={{ marginTop: 8 }}>{note}</p>}</form>;
}
function Letter({ l, ready, done }) {
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const send = (method, b) => api('owner', method, { letter: l.id, ...b }).then(done, (e) => setErr(e.message));
  return <div className="card" style={{ padding: '16px 20px' }}><div className="mu sm">{l.name || l.contact || 'A visitor'}, {ready && when(l.at)}</div><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginTop: 4 }}>{l.text}</p>
    {l.answer ? <p className="mu" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginTop: 10 }}>{l.answer}</p>
      : <form onSubmit={(e) => { e.preventDefault(); setErr(''); send('POST', { answer: text }); }} style={{ marginTop: 12 }}><textarea aria-label="Your answer" className="in" rows={3} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} style={{ height: 'auto', padding: '11px 15px', lineHeight: 1.5, resize: 'vertical' }} />{err && <p className="err" role="alert" style={{ marginTop: 8 }}>{err}</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 10 }}><button className="b btn" type="submit" disabled={!text.trim()}>Answer</button>{!l.member && !l.open && <button className="b btn gh" type="button" onClick={() => send('PATCH')}>Mark as answered</button>}</div></form>}</div>;
}
/** A site somebody put online. The owner answers for what is on it, so taking one down is one press. */
function PublicSite({ x, ready, done }) {
  const [why, setWhy] = useState(null), [say, setSay] = useState('');
  const small = { height: 38, padding: '0 13px', fontSize: 15 };
  const send = (v) => api('owner', 'POST', { site: x.id, why: v, say }).then(() => { setWhy(null); done(); }, () => {});
  return <div className="ln" style={{ padding: '12px 0', lineHeight: 1.4 }}><div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px' }}><span style={{ flex: '1 1 200px', minWidth: 0 }}><span className="cut" style={{ display: 'block' }}>{x.blocked || !x.url ? x.title : <a href={x.url} target="_blank" rel="noopener noreferrer">{x.title}</a>}</span><span className="mu sm" style={{ overflowWrap: 'anywhere' }}>{x.name}, {ready && when(x.at)}{x.blocked && `. Taken down: ${x.blocked}`}</span></span>{x.blocked ? <button className="b btn gh" style={small} onClick={() => send(null)}>Allow again</button> : why === null && <button className="b btn gh" style={small} onClick={() => setWhy('')}>Take down</button>}</div>
    {x.reports?.length > 0 && <div className="ask" style={{ marginTop: 10 }}>{x.reports.map((r) => <p key={r.id} style={{ overflowWrap: 'anywhere', marginBottom: 8 }}>{r.reason}{r.text && `. ${r.text}`}<span className="sm" style={{ display: 'block', color: '#C3B3A6' }}>{ready && when(r.at)}</span></p>)}<input className="in" aria-label="Answer to the person who reported it" placeholder="Answer to who reported it, if you like" maxLength={1000} value={say} onChange={(e) => setSay(e.target.value)} style={{ marginBottom: 10 }} /><button className="b btn gh" style={small} onClick={() => api('owner', 'POST', { site: x.id, fine: true, say }).then(done, () => {})}>Nothing is wrong</button></div>}
    {why !== null && <form onSubmit={(e) => { e.preventDefault(); send(why); }} style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 10 }}><input className="in" aria-label="Reason" placeholder="Reason, which the maker will read" maxLength={200} value={why} onChange={(e) => setWhy(e.target.value)} style={{ flex: '1 1 200px', width: 'auto' }} /><button className="b btn" type="submit" style={{ height: 48 }}>Take down</button><button className="b btn gh" type="button" onClick={() => setWhy(null)} style={{ height: 48 }}>Keep it</button></form>}</div>;
}
/** The contract that receipts go into. Published once, with one press. */
function Book({ o, done }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), r = o.receipts;
  const go = () => { setBusy(true); setErr(''); api('owner', 'POST', { receipts: true }).then(done, (e) => setErr(e.message)).finally(() => setBusy(false)); };
  if (r.address) return <div className="card" style={{ padding: '16px 20px' }}><p>{r.pages} {r.pages === 1 ? 'page' : 'pages'} on Robinhood Chain, {r.open} {r.open === 1 ? 'receipt waits' : 'receipts wait'} for the next one.</p><p className="mu sm" style={{ marginTop: 6, overflowWrap: 'anywhere' }}><a href={'https://robinhoodchain.blockscout.com/address/' + r.address} target="_blank" rel="noopener">{r.address}</a>. A page costs about $0.01 and comes out of the server wallet.</p></div>;
  return <div className="card" style={{ padding: '16px 20px' }}><p>{r.missing ?? (r.ready ? 'Ready. Your own wallet becomes the owner of the contract, and the server can only add pages.' : <>Send about $1 of ETH on Robinhood Chain to the server wallet first: <span style={{ overflowWrap: 'anywhere' }}>{r.fuel}</span></>)}</p>{!r.missing && <button className="b btn" disabled={busy || !r.ready} onClick={go} style={{ marginTop: 14 }}>{busy ? 'Publishing, about a minute' : 'Publish the contract'}</button>}{err && <p className="err" role="alert" style={{ marginTop: 10 }}>{err}</p>}</div>;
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
    {o.spare && <Spare o={o} done={load} />}
    <h2 style={{ marginTop: 52 }}>Receipts on Robinhood Chain</h2><Book o={o} done={load} />
    <h2 style={{ marginTop: 52 }}>Daily limit</h2><Cap o={o} done={load} />
    {o.sites.length > 0 && <><h2 style={{ marginTop: 52 }}>Public sites</h2><div className="card rows" style={{ padding: 0 }}>{o.sites.map((x) => <PublicSite key={x.id} x={x} ready={ready} done={load} />)}</div></>}
    {o.pages.length > 0 && <><h2 style={{ marginTop: 52 }}>Shared pages</h2><div className="card rows" style={{ padding: 0 }}>{o.pages.map((x) => <PublicSite key={x.id} x={x} ready={ready} done={load} />)}</div></>}
    {o.coins && <><h2 style={{ marginTop: 52 }}>Paying with the token</h2><CoinSet c={o.coins} done={load} /></>}
    {o.asks.length > 0 && <><h2 style={{ marginTop: 52 }}>The open desk</h2><div className="card rows" style={{ padding: 0 }}>{o.asks.map((x) => <PublicSite key={x.id} x={x} ready={ready} done={load} />)}</div></>}
    {o.burn !== null && <><h2 style={{ marginTop: 52 }}>What putting a worker up burns</h2><Tokens o={o} done={load} /></>}
    {o.made.length > 0 && <><h2 style={{ marginTop: 52 }}>Public workers</h2><div className="card rows" style={{ padding: 0 }}>{o.made.map((x) => <PublicSite key={x.id} x={x} ready={ready} done={load} />)}</div></>}
    <h2 style={{ marginTop: 52 }}>Message to everyone</h2><Notice o={o} done={load} />
    <h2 style={{ marginTop: 52 }}>Set-up, {o.setup.filter((x) => x.state === 'ok').length} of {o.setup.length} done</h2><div className="card rows" style={{ padding: 0 }}>{o.setup.map((x) => <div key={x.name} className="ln" style={{ display: 'flex', gap: 13, padding: '12px 0', lineHeight: 1.45 }}><span style={{ marginTop: 3, display: 'flex', color: x.state === 'ok' ? '#93CDA7' : x.state === 'bad' ? 'var(--hot)' : 'var(--mu)' }}><Ic d={x.state === 'ok' ? P.ok : x.state === 'bad' ? P.x : P.clock} size={17} w={2} /></span><span style={{ minWidth: 0, overflowWrap: 'anywhere' }}><span style={{ display: 'block' }}>{x.name}</span><span className="mu sm">{x.note}</span></span></div>)}</div>
    <p className="mu sm" style={{ marginTop: 10 }}>Settings live in Vercel, under Settings, Environment Variables. Nobody can add money with crypto from: {o.closed.join(', ') || 'no country is closed'}.</p>
    <WalletMaker />
    <h2 style={{ marginTop: 52 }}>Movements</h2><div className="card rows" style={{ padding: 0 }}>{o.moves.length ? o.moves.map((m) => <div key={m.id} className="ln" style={{ display: 'flex', justifyContent: 'space-between', gap: 14, padding: '12px 0', lineHeight: 1.4 }}><span style={{ minWidth: 0 }}><span style={{ display: 'block' }}>{m.what}</span><span className="mu sm" style={{ overflowWrap: 'anywhere' }}>{ready && when(m.at)}, {{ sent: 'on its way', done: 'done', failed: 'failed' }[m.status]}{m.note ? `. ${m.note}` : ''}</span></span><span className="num">{$(m.usd)}</span></div>) : <p className="mu" style={{ padding: '14px 0' }}>Nothing has moved yet.</p>}</div></div>;
}
