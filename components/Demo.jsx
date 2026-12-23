'use client';
import { useEffect, useRef, useState } from 'react';
import { Ic, Mark, P } from './bits';

export const DEMO_CSS = `
.app{position:relative;z-index:2;width:min(1240px,calc(100% - 64px));margin:-138px auto 0;height:720px;display:grid;grid-template-columns:226px minmax(0,1fr) minmax(0,1.02fr);grid-template-rows:minmax(0,1fr);background:#14181F;border-radius:16px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.13),0 60px 120px -30px rgba(0,0,0,.85);font-size:15px;line-height:1.45;color:#F1F1EF}
.app .sd{background:#0E1116;padding:18px 12px;display:flex;flex-direction:column}.app .sd .nw{display:flex;align-items:center;justify-content:center;gap:7px;height:38px;border-radius:99px;background:rgba(255,255,255,.1);margin:18px 0 16px}
.app .sd span.it{display:flex;align-items:center;gap:10px;height:34px;padding:0 9px;color:#A9AFBA}.app .rc{color:#A9AFBA;padding:18px 9px 6px;font-size:14px}
.app .tk{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:6px 9px;border:0;border-radius:10px;background:transparent;color:#CDD1D8;text-align:left;cursor:pointer;line-height:1.3;font-size:15px}.app .tk[aria-pressed=true]{background:#272D38;color:#fff}
.app .ch{display:flex;flex-direction:column;min-width:0;padding:0 26px 20px;border-right:1px solid rgba(255,255,255,.08)}.app .hd{display:flex;align-items:center;justify-content:space-between;gap:12px;height:58px;flex:none;color:#A9AFBA}.app .hd b{font-weight:520;color:#F1F1EF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.app .you{align-self:flex-end;max-width:86%;background:#2E3A4C;border-radius:17px 17px 5px 17px;padding:11px 15px;margin:10px 0 18px;font-size:16px}
.app .st{display:flex;gap:10px;align-items:center;min-height:30px;color:#A9AFBA;animation:ap .35s}.app .st svg{flex:none}.app .an{margin-top:16px;animation:ap .5s;font-size:16px;line-height:1.5}@keyframes ap{from{opacity:0;transform:translateY(5px)}}
.app .row{display:grid;grid-template-columns:minmax(0,1fr) 62px 58px;gap:12px;border-top:1px solid rgba(255,255,255,.13);padding:9px 0;color:#A9AFBA;font-size:15px}.app .row.b{color:#F1F1EF;font-weight:560}.app .row span:nth-child(n+2){text-align:right}
.app .sy{margin-top:auto;height:46px;border-radius:99px;background:#1E232C;display:flex;align-items:center;justify-content:space-between;padding:0 6px 0 18px;color:#A9AFBA;flex:none}.app .sy i{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#343B47;color:#F1F1EF}
.app .pc{background:#0E1116;padding:0 14px 14px;display:flex;flex-direction:column;min-width:0}.app .vw{position:relative;flex:1;border-radius:12px;overflow:hidden;background:#fff;color:#1A1F28}
.app .url{display:flex;align-items:center;gap:8px;height:44px;background:#E7EAEF;padding:0 8px}.app .url span{flex:1;display:flex;align-items:center;gap:7px;height:30px;border-radius:8px;background:#fff;padding:0 11px;font-size:14px;color:#4A5565;white-space:nowrap;overflow:hidden}
.app .ok{background:#2E2925;border-radius:14px;padding:16px 18px;margin-top:16px;animation:ap .5s;font-size:16px}.app .tabs{display:none}
.app .bar2{height:18px;border-radius:4px;transition:width .9s cubic-bezier(.2,.7,.2,1)}
.wk7{display:grid;grid-template-columns:44px repeat(3,1fr);grid-template-rows:42px minmax(0,1fr);height:100%;font-size:13px;color:#59616F}
@media (max-width:1100px){.app{grid-template-columns:200px minmax(0,1fr)}.app .pc{display:none}.app .ch{border:0}}
@media (max-width:900px){.app{width:calc(100% - 24px);height:812px;margin-top:-190px;grid-template-columns:minmax(0,1fr);grid-template-rows:60px 292px minmax(0,1fr);transition:grid-template-rows .6s cubic-bezier(.3,.7,.2,1);font-size:15px}.app .sd{display:none}.app .tabs{display:flex;gap:4px;padding:12px 10px 4px;overflow-x:auto;scrollbar-width:none}.app .tabs button{height:44px;padding:0 12px;flex:1 0 auto;border:0;border-radius:99px;background:rgba(255,255,255,.07);color:#CDD1D8;white-space:nowrap;font-size:15px}.app .tabs button[aria-pressed=true]{background:#F1F1EF;color:#1A1F28;font-weight:560}.app .ch{padding:0 16px 12px}.app .hd,.app .sy{display:none}.app .pc{display:flex;padding:0 10px 10px}.app .pc .hd{display:none}.app .you{margin:12px 0 10px}.vi{height:62px!important;font-size:21px!important;padding:8px 16px!important}.vb{padding:0 16px!important}.vb>p,.vb>div:last-child,.gp{display:none!important}.vb>div{padding:8px 0!important;margin:0!important}.vb>p+div{border:0!important}.gw{padding:14px 18px!important}.gw .gl{margin:0!important;gap:9px!important}.gw .gl>div>div:first-child{margin-bottom:3px!important}.app .bar2{height:8px}}
@media (max-width:900px){.app .vi{transition:height .6s cubic-bezier(.3,.7,.2,1)}.app[data-done=false] .vi{height:218px!important}.app[data-done=true]{grid-template-rows:60px 516px minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){.app{transition:none!important}.app .st,.app .an,.app .ok{animation:none}.app .bar2{transition:none}}
`;

const JOBS = [
  { name: 'Venue for 40 people', who: 'Researcher', price: '$0.08', ask: 'Find a venue in Chicago for 40 people on May 13, under $3,000.', url: 'lakehall.example/book', steps: ['Searched for event spaces in Chicago', 'Read lakehall.example', 'Read the prices of six more', 'Checked May 13 on three calendars'] },
  { name: 'Which products grew', who: 'Data Analyst', price: '$0.06', ask: 'Which products grew the most this quarter?', file: 'Orders Q4.xlsx', steps: ['Read 4,812 rows', 'Removed 37 double orders', 'Compared with last quarter', 'Drew the chart'] },
  { name: 'An hour with Dana', who: 'Assistant', price: '$0.05', ask: 'Find an hour with Dana this week and invite her.', steps: ['Read your calendar', 'Read when Dana is free', 'Wrote the invite'] },
];
const GREW = [['Ceramic mug', 41, '+41%'], ['Desk lamp', 28, '+28%'], ['Linen apron', 19, '+19%'], ['Oak tray', 8, '+8%'], ['Wall clock', 3, '+3%']];

function Venue() {
  return <><div className="url"><span><Ic d={P.lock} size={13} />lakehall.example/book</span></div>
    <div className="vi" style={{ height: '47%', background: 'linear-gradient(180deg,rgba(18,21,27,0) 40%,rgba(18,21,27,.55)),url(/a/morning.webp) 62% 100%/260%', display: 'flex', alignItems: 'flex-end', padding: '16px 22px', color: '#fff', fontSize: 26, fontWeight: 480, letterSpacing: '-.02em' }}>Lake Hall</div>
    <div className="vb" style={{ padding: '18px 22px' }}><p style={{ color: '#59616F' }}>A bright room by the water, for up to 60 guests.</p>
      {[['Thursday, May 13', 'Free'], ['Room, 5 pm to 11 pm', '$2,400'], ['Tables and chairs', 'Included'], ['Cleaning', '$180']].map(([a, b]) => <div key={a} style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #E2E5E9', padding: '10px 0', marginTop: a[0] === 'T' && b === 'Free' ? 14 : 0 }}><span>{a}</span><b style={{ fontWeight: 560, color: b === 'Free' ? '#2B6B45' : undefined }}>{b}</b></div>)}</div></>;
}
function Grew({ on }) {
  return <div className="gw" style={{ padding: '26px 26px', height: '100%', boxSizing: 'border-box' }}><p className="gp" style={{ fontSize: 21, fontWeight: 480, letterSpacing: '-.015em' }}>Growth since last quarter</p><p className="gp" style={{ color: '#59616F', marginTop: 3 }}>Orders, five largest products</p>
    <div className="gl" style={{ display: 'grid', gap: 'clamp(12px,3vw,44px)', marginTop: 'clamp(16px,2.6vw,34px)' }}>{GREW.map(([n, v, t], i) => <div key={n}><div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span>{n}</span><b style={{ fontWeight: 560 }}>{t}</b></div><div className="bar2" style={{ width: on ? (v / 41) * 100 + '%' : '0%', background: i ? '#6F86A6' : '#E39A66' }} /></div>)}</div></div>;
}
function Week({ on, yes }) {
  const ev = [[0, 1, 2, 'Budget'], [0, 5, 1, 'Call with Ana'], [1, 0, 3, 'Workshop'], [1, 4, 2, 'Interviews'], [2, 1, 1, 'Team'], [2, 6, 1, 'Dentist']];
  return <div className="wk7"><span />{['Wed 13', 'Thu 14', 'Fri 15'].map((d) => <b key={d} style={{ padding: '12px 0', fontWeight: 520, color: '#1A1F28', borderLeft: '1px solid #E2E5E9', textAlign: 'center', height: 42, boxSizing: 'border-box' }}>{d}</b>)}
    <div style={{ gridColumn: '1/-1', position: 'relative', borderTop: '1px solid #E2E5E9', flex: 1 }}>{Array.from({ length: 8 }, (_, i) => <span key={i} style={{ position: 'absolute', left: 0, right: 0, top: i * 12.5 + '%', borderTop: i ? '1px solid #EEF0F2' : 0 }}><span style={{ position: 'absolute', left: 9, top: 3 }}>{9 + i > 12 ? i - 3 : 9 + i}</span></span>)}
      {[...ev, ...(on ? [[2, 3, 1, yes ? 'Dana, contract' : 'Dana?']] : [])].map(([d, h, l, t]) => { const me = t.startsWith('Dana'); return <span key={t} style={{ position: 'absolute', left: `calc(44px + (100% - 44px) * ${d} / 3 + 4px)`, width: 'calc((100% - 44px) / 3 - 9px)', top: `calc(${h * 12.5}% + 2px)`, height: `calc(${l * 12.5}% - 4px)`, borderRadius: 7, background: me ? '#F0B48C' : '#E1E8F0', color: me ? '#1D130C' : '#3C4451', fontWeight: me ? 580 : 420, padding: '3px 8px', boxSizing: 'border-box', overflow: 'hidden', whiteSpace: 'nowrap', boxShadow: me && !yes ? 'inset 0 0 0 1.5px #B4622F' : 'none' }}>{t}</span>; })}</div></div>;
}

/** The app itself, doing three jobs one after the other. A press on one shows that one and stops the round. */
export function Demo() {
  const [j, setJ] = useState(0);
  const [n, setN] = useState(0);
  const [yes, setYes] = useState('');
  const box = useRef(null), hold = useRef(false), at = useRef(0);
  at.current = j;
  const job = JOBS[j], end = job.steps.length + 1, done = n >= end;
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { hold.current = true; setN(9); return; }
    let on = false;
    const o = new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { threshold: 0.12 });
    o.observe(box.current);
    const t = setInterval(() => { if (!on || document.hidden) return; setN((x) => { if (x < JOBS[at.current].steps.length + (hold.current ? 1 : 7)) return x + 1; if (hold.current) return x; setJ((k) => (k + 1) % JOBS.length); setYes(''); return 0; }); }, 1000);
    return () => { clearInterval(t); o.disconnect(); };
  }, []);
  const show = (i) => { hold.current = true; setJ(i); setYes(''); setN(matchMedia('(prefers-reduced-motion: reduce)').matches ? 9 : 0); };
  const NAV = [['Tasks', P.tasks], ['Schedule', P.sched], ['Workers', P.workers], ['Computer', P.pc], ['Files', P.file], ['Apps', P.apps]];
  return <div className="app" id="app" data-done={done} ref={box} role="group" aria-label="The Worvane app at work">
    <div className="sd"><div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '0 9px', fontSize: 17, fontWeight: 560 }}><Mark size={18} />Worvane</div><span className="nw"><Ic d={P.plus} size={15} />New task</span>
      {NAV.map(([t, d]) => <span className="it" key={t}><Ic d={d} size={17} />{t}</span>)}<div className="rc">Recent</div>
      {JOBS.map((x, i) => <button key={x.name} className="tk" aria-pressed={i === j} onClick={() => show(i)}><Mark size={17} turn={i === j && !done} done={i !== j || done} color={i === j ? '#F0B48C' : '#A9AFBA'} />{x.name}</button>)}
      <div style={{ marginTop: 'auto', padding: '0 9px' }}><div style={{ color: '#A9AFBA', fontSize: 14 }}>Balance</div><div style={{ fontSize: 21, letterSpacing: '-.02em' }}>$4.81</div></div></div>
    <div className="tabs">{JOBS.map((x, i) => <button key={x.name} aria-pressed={i === j} onClick={() => show(i)}>{x.who}</button>)}</div>
    <div className="ch" key={j}><div className="hd"><b>{job.name}</b><span>{job.price}</span></div>
      <div className="you">{job.ask}{job.file && <span style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 6, fontSize: 15, color: '#CDD1D8' }}><Ic d={P.file} size={15} />{job.file}</span>}</div>
      <div>{job.steps.slice(0, n + 1).map((s, i) => i < n ? <div className="st" key={s} style={{ animation: 'none' }}><span style={{ color: '#93CDA7', display: 'flex' }}><Ic d={P.ok} size={16} w={2} /></span>{s}</div> : <div className="st" key={s} style={{ color: '#F1F1EF' }}><Mark size={16} turn />{s.replace(/^(Searched|Read|Checked|Removed|Compared|Drew|Wrote)/, (w) => ({ Searched: 'Searching', Read: 'Reading', Checked: 'Checking', Removed: 'Removing', Compared: 'Comparing', Drew: 'Drawing', Wrote: 'Writing' })[w])}</div>)}</div>
      {done && j === 0 && <div className="an"><p style={{ marginBottom: 12 }}><b style={{ fontWeight: 580 }}>Lake Hall fits best.</b> It is free that evening and $420 under your limit.</p>{[['Lake Hall', '$2,580', '60'], ['The Foundry', '$2,900', '45'], ['Room 12', '$1,950', '38']].map((r, i) => <div key={r[0]} className={i ? 'row' : 'row b'}><span>{r[0]}</span><span>{r[1]}</span><span>{r[2]}</span></div>)}</div>}
      {done && j === 1 && <div className="an"><p><b style={{ fontWeight: 580 }}>The ceramic mug, up 41%.</b> Most of it came after you put it on the first page in November.</p><p style={{ marginTop: 10, color: '#A9AFBA' }}>37 orders were in the sheet twice. I left them out and marked them.</p></div>}
      {done && j === 2 && <div className="ok">{yes ? <><b style={{ fontWeight: 560 }}>{yes === 'y' ? 'Sent' : 'Not sent'}</b><p style={{ color: '#DCCFC5', margin: '3px 0 12px' }}>{yes === 'y' ? 'Friday at noon is in both calendars.' : 'Nothing was added to any calendar.'}</p><button className="pl" style={{ height: 40, fontSize: 15, background: 'rgba(255,255,255,.13)', color: '#F1F1EF' }} onClick={() => setYes('')}><span style={{ color: '#F1F1EF' }}>Undo</span></button></>
        : <><div style={{ display: 'flex', gap: 11, alignItems: 'center' }}><span style={{ display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: 9, background: '#fff' }}><img src="/a/googlecalendar.svg" alt="" width="20" height="20" /></span><b style={{ fontWeight: 560 }}>Invite Dana for Friday at noon?</b></div><p style={{ color: '#DCCFC5', margin: '10px 0 14px' }}>One hour, about the contract.</p><div style={{ display: 'flex', gap: 8 }}><button className="pl" style={{ height: 40, fontSize: 15 }} onClick={() => { hold.current = true; setYes('y'); }}>Approve</button><button className="pl" style={{ height: 40, fontSize: 15, background: 'rgba(255,255,255,.13)' }} onClick={() => { hold.current = true; setYes('n'); }}><span style={{ color: '#F1F1EF' }}>Reject</span></button></div></>}</div>}
      <div className="sy"><span>{done ? `Reply to ${job.who}` : `${job.who} is working`}</span><i><Ic d={P.up} size={16} w={2} /></i></div></div>
    <div className="pc"><div className="hd"><span>{['Its computer, live', 'Chart', 'Your calendar'][j]}</span></div><div className="vw" key={j} aria-hidden="true">{j === 0 ? <Venue /> : j === 1 ? <Grew on={n > 2} /> : <Week on={n > 1} yes={yes === 'y'} />}</div></div>
  </div>;
}

/** What each part of a computer of your own looks like. */
export function Own({ at }) {
  const row = { display: 'flex', alignItems: 'center', gap: 14, minHeight: 'clamp(56px,4.6vw,68px)', borderTop: '1px solid #E2E5E9' };
  const F = [['Client reports', '14 files', 1], ['Photos', '212 files', 1], ['notes.md', '6 KB'], ['Invoice 0412.pdf', '88 KB'], ['prices.xlsx', '41 KB']];
  if (at === 1) return <div className="own" style={{ background: '#12151B', color: '#CDD1D8', fontFamily: 'ui-monospace,SFMono-Regular,Menlo,monospace', fontSize: 15, lineHeight: 1.75, padding: '24px 26px' }}>{[['~/shop $ claude', 1], ['Signed in with your own account'], [''], ['The checkout test fails on a phone. Fix it.', 1], [''], ['Read 6 files'], ['Changed checkout.js, 11 lines'], ['24 tests passed', 2], [''], ['~/shop $', 1]].map(([t, k], i) => <div key={i} style={{ minHeight: '1.75em', color: k === 1 ? '#fff' : k === 2 ? '#93CDA7' : undefined }}>{t}{i === 9 && <i style={{ display: 'inline-block', width: 9, height: 18, background: '#F0B48C', verticalAlign: -3, marginLeft: 8 }} />}</div>)}</div>;
  if (at === 2) return <div className="own"><p className="oh">Apps</p>{[['googlecalendar', 'Calendar', 1], ['googlesheets', 'Sheets', 1], ['notion', 'Notion', 1], ['github', 'GitHub', 0]].map(([i, n, on]) => <div key={n} style={row}><img src={`/a/${i}.svg`} alt="" width="26" height="26" /><span style={{ flex: 1 }}>{n}</span><span style={{ color: '#59616F', fontSize: 16 }}>{on ? 'On' : 'Off'}</span></div>)}</div>;
  if (at === 3) return <div className="own" style={{ background: '#2C333E', color: '#F1F1EF' }}><p className="oh">Five shops compared</p>{[['Prices and plans', 2], ['What buyers complain about', 2], ['Shipping and returns', 1], ['The report', 0]].map(([t, st]) => <div key={t} style={{ ...row, borderTop: '1px solid rgba(255,255,255,.16)', color: st ? '#F1F1EF' : '#A9AFBA' }}><Mark size={22} done={st === 2} turn={st === 1} color={st === 1 ? '#F0B48C' : st ? '#F1F1EF' : '#7D8794'} />{t}</div>)}</div>;
  if (at === 4) return <div className="own"><p className="oh">Recipe Scout</p><div style={{ ...row, alignItems: 'flex-start', padding: '16px 0' }}>Finds three quick dinners for four people, no pork, with a shopping list sorted by aisle.</div><div style={row}><span style={{ flex: 1 }}>May use</span><span style={{ color: '#59616F' }}>Web, files</span></div><div style={row}><span style={{ flex: 1 }}>Price</span><span style={{ color: '#59616F' }}>$0.08 a task</span></div><div style={row}><span style={{ flex: 1 }}>Starts by itself</span><span style={{ color: '#59616F' }}>Sundays at 16:00</span></div></div>;
  return <div className="own"><p className="oh">Your folder</p>{F.map(([n, s, d]) => <div key={n} style={row}><span style={{ color: d ? '#B4622F' : '#59616F', display: 'flex' }}><Ic d={d ? P.folder : P.file} size={21} /></span><span style={{ flex: 1 }}>{n}</span><span style={{ color: '#59616F', fontSize: 16 }}>{s}</span></div>)}</div>;
}
