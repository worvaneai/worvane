'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { OWN_MICROS, WORKERS, isLater } from '@/lib/agents/workers';
import { Ic, Mark, P } from '../shared/bits';
import { Room } from '../shared/House';
import { Seal, tint } from '../shared/Seal';
import { many } from '../shared/us';

export const BOARD_CSS = `
.chip.pk{gap:9px;padding:0 15px 0 12px}.chip.pk[aria-pressed=true]{background:var(--wc);color:#14171D}
.fresh{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(0,1fr);border-radius:4px;overflow:hidden;background:var(--pan);text-decoration:none;color:var(--tx);height:clamp(340px,31vw,440px);margin-bottom:56px}.fresh .art{position:relative;overflow:hidden;background:#0E1116;min-width:0}.fresh .art img,.fresh .art video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.fresh .art iframe{position:absolute;left:0;top:0;border:0;background:#fff;transform-origin:0 0;pointer-events:none}.fresh .art.chart{background:#fff}.fresh .art.chart img{object-fit:contain;padding:22px;box-sizing:border-box}
.fresh .say{position:absolute;inset:0;padding:clamp(24px,3vw,42px);box-sizing:border-box;color:#14171D;font-size:clamp(23px,2.25vw,34px);line-height:1.2;letter-spacing:-.022em;font-weight:470;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical}.fresh .say span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:7;overflow:hidden}
.fresh .inf{display:flex;flex-direction:column;justify-content:space-between;gap:20px;padding:26px 28px;min-width:0}.fresh h2{font-size:clamp(23px,1.9vw,29px)!important;line-height:1.16!important;letter-spacing:-.02em!important;margin:14px 0 0!important;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden;overflow-wrap:anywhere}
.tr{display:grid;grid-template-columns:34px minmax(0,1fr) auto auto;gap:0 18px;align-items:center;min-height:76px;padding:13px 0;box-sizing:border-box;text-decoration:none}.tr .th{width:74px;height:50px;border-radius:4px;object-fit:cover;background:#fff;display:block}
.wr{display:grid;grid-template-columns:200px minmax(0,1fr) auto 150px;gap:0 32px;align-items:center;padding:22px 0;border-top:1px solid var(--ln)}.wr>svg{width:104px;margin:auto}.wr h2{font-size:clamp(26px,2.6vw,38px)!important;letter-spacing:-.028em!important;line-height:1.08!important;margin:0!important}.wr .pr{font-size:clamp(23px,2vw,30px);letter-spacing:-.022em;text-align:right;white-space:nowrap}.wr .pr small{display:block;font-size:15px;letter-spacing:0;color:var(--mu)}.wr .act{justify-self:end}
.bl .q{display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:14px;align-items:center;min-height:58px;border-top:1px solid var(--ln)}.bl .sum{border-top:2px solid var(--tx);padding-top:20px;margin-top:0;display:flex;align-items:flex-end;justify-content:space-between;gap:20px}.bl .sum b{font-size:clamp(64px,7.4vw,108px);line-height:.8;letter-spacing:-.06em;font-weight:440}
.gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:30px 22px}.gal .im{display:block;position:relative;aspect-ratio:3/2;border-radius:4px;overflow:hidden;background:#0E1116}.gal img,.gal video{width:100%;height:100%;object-fit:cover;display:block}.gal .chart{background:#fff}.gal .chart img{object-fit:contain;padding:12px;box-sizing:border-box}
@media (max-width:900px){.fresh{grid-template-columns:minmax(0,1fr);grid-template-rows:260px auto;height:auto;margin-bottom:44px}.fresh .inf{padding:20px 20px 22px}.fresh .say span{-webkit-line-clamp:6}
.tr{grid-template-columns:30px minmax(0,1fr) auto;gap:0 14px}.tr .th,.tr .no{display:none}.chip.pk{padding:0 12px 0 10px;gap:7px}
.wr .big1{border-radius:4px}.wr{grid-template-columns:92px minmax(0,1fr) auto;gap:4px 16px;padding:24px 0;align-items:start}.wr>svg{width:60px;height:auto;margin:4px auto 0}.wr .act{grid-column:2/-1;justify-self:start;margin-top:12px}.wr .pr{font-size:21px;align-self:start;padding-top:3px}}
`;
const usd = (m) => (m < 0 ? '-' : '') + '$' + (Math.abs(m) / 1e6).toFixed(2);
/** What a task cost: dollars, tokens, or both. */
export const cost = (t) => (t.coins ? `${t.spent ? usd(t.spent) + ' + ' : ''}${many(t.coins)} WORVANE` : usd(t.spent));
const VIDEO = /\.mp4$/i;
/** An answer as plain words, for a place where links and bold cannot be shown. */
export const plain = (t) => String(t ?? '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*|`|^#+\s*/gm, '').replace(/^\s*[|].*$/gm, '').replace(/^\s*[-*•]\s+/gm, '').replace(/https?:\/\/\S+/g, '').replace(/\bSources?:\s*$/g, '').replace(/\s*\n\s*/g, ' ').trim();

/** The user's site as a picture of itself: the real page, drawn small. */
function Shot({ site }) {
  const box = useRef(null);
  const [k, setK] = useState(0);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setK(e.contentRect.width / 1200));
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  const [token, v] = site.split('/');
  return <div ref={box} style={{ position: 'absolute', inset: 0 }}>{k > 0 && <iframe key={v} src={`/s/~${token}/`} title="" tabIndex={-1} aria-hidden="true" loading="lazy" sandbox="allow-scripts" style={{ width: 1200, height: 1000, transform: `scale(${k})` }} />}</div>;
}
/** The newest finished work, shown as what it is and not as a line in a list. */
export function Fresh({ t, name, when }) {
  const chart = t.pic && !['studio', 'builder', 'team'].includes(t.worker);
  return <Link href={'/app/t/' + t.id} className="fresh b">
    <div className={'art' + (chart ? ' chart' : '')} style={!t.site && !t.pic ? { background: tint(t.worker) } : undefined}>{t.site ? <Shot site={t.site} /> : t.pic ? (VIDEO.test(t.pic.name) ? <video src={`/api/files/${t.pic.id}?show#t=0.6`} muted playsInline preload="metadata" /> : <img src={`/api/files/${t.pic.id}?show`} alt="" />) : <div className="say" style={plain(t.peek).length < 130 ? { fontSize: 'clamp(29px, 3.3vw, 50px)', lineHeight: 1.1 } : undefined}><span>{plain(t.peek)}</span></div>}</div>
    <div className="inf"><div><span style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--sf)' }}><Seal id={t.worker} size={22} />{name}</span><h2>{t.title}</h2>{(t.site || t.pic) && t.peek && <p className="mu" style={{ marginTop: 10, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{plain(t.peek)}</p>}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', color: 'var(--mu)' }}><span>{when}</span><span className="num" style={{ fontSize: 24, color: 'var(--tx)', letterSpacing: '-.02em' }}>{cost(t)}</span></div></div>
  </Link>;
}
export const canFresh = (t) => t.status === 'done' && (t.site || t.pic || plain(t.peek).length > 60);

export function TaskRow({ t, name, note }) {
  const busy = t.status === 'working', hot = t.unread || t.status === 'waiting';
  const peek = t.status === 'done' && plain(t.peek);
  return <Link href={'/app/t/' + t.id} className="nv ln tr">
    {busy ? <Mark size={27} turn color="#fff" /> : <Seal id={t.worker} size={27} color={['failed', 'paused'].includes(t.status) ? '#667081' : undefined} />}
    <span style={{ minWidth: 0, lineHeight: 1.38 }}><span style={{ display: 'flex', alignItems: 'center', gap: 9 }}><span className="cut" style={{ fontWeight: 500 }}>{t.title}</span>{hot && <i style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--hot)', flex: 'none' }} />}</span><span className="mu sm cut" style={{ display: 'block' }}>{peek || `${name}, ${note}`}</span></span>
    {t.pic && !VIDEO.test(t.pic.name) ? <img className="th" src={`/api/files/${t.pic.id}?show`} alt="" loading="lazy" /> : <span className="no" />}
    <span className="num" style={{ color: 'var(--sf)' }}>{cost(t)}</span>
  </Link>;
}

/** This month by worker, added up like the bill on the front page. */
export function MonthBill({ rows, nameOf, ready }) {
  const sum = rows.reduce((n, r) => n + r.micros, 0);
  const month = ready ? new Date().toLocaleDateString('en-US', { month: 'long' }) : '\u00a0';
  return <div className="bl"><h2>{month} so far</h2>
    {rows.map((r) => <div className="q" key={r.worker}>{r.worker === 'computer' ? <span style={{ color: 'var(--sf)', display: 'grid', placeItems: 'center' }}><Ic d={P.pc} size={23} /></span> : <Seal id={r.worker} size={24} color={r.worker === 'gone' ? '#667081' : undefined} />}<span className="cut">{r.worker === 'computer' ? 'Your computer' : r.worker === 'gone' ? 'Deleted tasks' : nameOf(r.worker)}<span className="mu">{r.worker === 'computer' ? '' : r.worker === 'monitor' ? `, ${r.n} ${r.n === 1 ? 'day' : 'days'}` : r.n > 1 ? `, ${r.n} times` : ''}</span></span><span className="num">{usd(r.micros)}</span></div>)}
    {!rows.length && <p className="mu" style={{ borderTop: '1px solid var(--ln)', padding: '16px 0 22px' }}>No work yet this month.</p>}
    <div className="sum"><span className="mu">AI and computers included</span><b className="num">{usd(sum)}</b></div></div>;
}

const LINE = { chain: 'Reads who holds a token, what its contract can do, and what a wallet or a transaction did.', researcher: 'Reads the sources, checks them against each other, and gives you one answer with links.', assistant: isLater('google') ? (isLater('notion') ? 'Works on GitHub, and asks before it changes anything.' : 'Works in Notion and on GitHub, and asks before it changes anything.') : 'Works in your calendar, sheets, notes and code, and asks before it changes anything.', monitor: 'Watches a page, a coin or a wallet, and writes to you when something happens.', analyst: 'Fixes a messy sheet, tells you what it changed, and draws the chart.', writer: 'Turns rough notes into a finished page that sounds like you.', builder: 'Makes a website or a small web app, and tries it on a computer and a phone.', studio: 'Makes pictures, videos of up to eight seconds with sound, and voice recordings.' };
export const WorkerRows = ({ mine, change, shut = isLater, up, panel }) => <div style={{ marginTop: 44, borderBottom: '1px solid var(--ln)' }}>
  {Object.entries(WORKERS).sort((a, b) => shut(a[0]) - shut(b[0])).map(([id, w]) => <section key={id} className="wr"><Room id={id} bare ratio={1.45} fill={.62} up={.54} play={false} /><div><h2>{w.name}</h2><p className="mu" style={{ marginTop: 7, maxWidth: 440 }}>{LINE[id]}</p></div><span className="pr num">{usd(w.micros)}{id === 'monitor' ? <small>a day</small> : id === 'studio' ? <small>and up</small> : id === 'builder' ? <small>a site</small> : <small>a task</small>}</span><span className="act">{shut(id) ? <span className="mu">Opens later</span> : <Link className="b btn gh" href={'/app?worker=' + id}>Give it a task</Link>}</span></section>)}
  {mine.map((w) => <div key={w.id}><section className="wr"><Seal id={'my:' + w.id} size="100%" /><div style={{ minWidth: 0 }}><h2 className="cut">{w.name}</h2><p className="mu" style={{ marginTop: 7, maxWidth: 440, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{w.about}</p><button className="b" onClick={() => change(w)} style={{ border: 0, background: 'none', padding: '10px 0', color: 'var(--tx)', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', fontSize: 16 }}>Change it</button>{up && <button className="b" onClick={() => up.set(up.at === w.id ? null : w.id)} style={{ border: 0, background: 'none', padding: '10px 0', marginLeft: 22, color: 'var(--hot)', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', fontSize: 16 }}>{{ open: 'Up for everybody', closed: 'Taken down', checked: 'Finish putting it up', blocked: 'Taken down by us' }[up.of(w.id)?.status] ?? 'Put it up for everybody'}</button>}</div><span className="pr num">{usd(OWN_MICROS)}<small>a task</small></span><span className="act"><Link className="b btn gh" href={'/app?worker=my:' + w.id}>Give it a task</Link></span></section>{up?.at === w.id && panel(w)}</div>)}
</div>;

/** Pictures and videos as pictures. Everything else stays a list. */
export const Gallery = ({ files, nameOf, day }) => <div className="gal">{files.map((f) => <div key={f.id}><Link className={'im b' + (['studio', 'team'].includes(f.worker) ? '' : ' chart')} href={'/app/t/' + f.task} aria-label={f.name}>{VIDEO.test(f.name) ? <video src={`/api/files/${f.id}?show#t=0.6`} muted playsInline preload="metadata" /> : <img src={`/api/files/${f.id}?show`} alt="" loading="lazy" />}{VIDEO.test(f.name) && <span style={{ position: 'absolute', left: 12, bottom: 12, width: 38, height: 38, borderRadius: 4, background: 'rgba(12,15,20,.72)', display: 'grid', placeItems: 'center' }}><svg width="13" viewBox="0 0 16 18" fill="#fff" aria-hidden="true"><path d="M2 1l13 8-13 8z" /></svg></span>}</Link>
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 11 }}><span style={{ flex: 1, minWidth: 0, lineHeight: 1.38 }}><span className="cut" style={{ display: 'block', fontWeight: 500 }}>{f.name.replace(/\.\w+$/, '')}</span><span className="mu sm">{nameOf(f.worker)}, {day(f.at)}</span></span><a className="sq" href={'/api/files/' + f.id} download aria-label={'Save ' + f.name}><Ic d={P.down} /></a></div></div>)}</div>;
