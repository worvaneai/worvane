'use client';
import Link from 'next/link';
import { WORKERS, partMicros, readShot } from '@/lib/agents/workers';
import { Answer, Ic, P } from '../shared/bits';
import { MAKE_CSS, Voice } from '../dashboard/Make';
import { TeamHouse } from '../dashboard/Team';
import { Post } from '../shared/Post';
import { Seal } from '../shared/Seal';
import { End, Page, usd } from './Site';

const CSS = `
.thw{position:relative;overflow:hidden;aspect-ratio:1536/606}.thw>.hs{margin-top:-10.6%}
.shd .hd3{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);border-top:1px solid var(--ln)}.shd .hd3>*{padding:clamp(34px,4.4vw,68px) 32px;min-width:0}.shd .hd3>*+*{border-left:1px solid var(--ln)}.fr.shd h1{font-size:clamp(42px,5.6vw,88px);overflow-wrap:anywhere}.shd .q9{font-size:clamp(23px,2vw,31px);line-height:1.24;white-space:pre-wrap;overflow-wrap:anywhere;max-height:15em;overflow:auto}
.fct{display:flex;flex-wrap:wrap;gap:10px 34px;margin-top:26px}.fct span{display:flex;align-items:center;gap:10px}
.sc3{border-top:1px solid var(--ln);padding:clamp(40px,5vw,76px) 32px}.fr .sc3 h2{font-size:clamp(28px,3vw,46px);margin-bottom:26px}
.lkc{display:block;border-radius:4px;overflow:hidden;background:var(--pan);transition:box-shadow .3s}.lkc img{display:block;width:100%;height:auto;aspect-ratio:1280/800;object-fit:cover;object-position:top}.lkc>span{display:flex;justify-content:space-between;align-items:center;gap:20px;min-height:66px;padding:0 24px;font-weight:500}.lkc>span span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media (hover:hover){.lkc:hover{box-shadow:0 0 70px rgba(240,180,140,.28)}}
.pc3{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:start}.pc3>:first-child:nth-last-child(odd){grid-column:1/-1}.pc3 img,.pc3 video{display:block;width:100%;border-radius:4px;background:#0B0E13}.pc3 video{max-height:80vh}
.ans{line-height:1.55;overflow-wrap:anywhere;max-width:760px}.ans>*+*{margin-top:12px!important}.fr .ans ul{list-style:disc;padding-left:22px}.fr .ans ol{list-style:decimal;padding-left:22px}.ans li+li{margin-top:6px}.fr .ans h3{font-size:19px;letter-spacing:-.01em}.fr .ans a{text-decoration:underline;text-underline-offset:3px;color:#A9C8EC}.ans.big{font-size:clamp(19px,1.7vw,24px)}
.tbl{overflow-x:auto}.tbl table{border-collapse:collapse;font-size:15px}.tbl th,.tbl td{text-align:left;padding:8px 14px 8px 0;border-bottom:1px solid var(--ln);vertical-align:top}.tbl th{font-weight:500}
.wd3 summary{display:grid;grid-template-columns:32px minmax(0,1fr) auto;gap:0 20px;align-items:center;min-height:78px;border-top:1px solid var(--ln);cursor:pointer;list-style:none;line-height:1.35}.wd3 summary::-webkit-details-marker{display:none}.wd3 details:last-child{border-bottom:1px solid var(--ln)}.wd3 .in3{padding:0 0 34px 52px}.wd3 b{font-weight:500;font-size:clamp(18px,1.4vw,21px)}
@media (max-width:900px){.thw{aspect-ratio:1536/700}.thw>.hs{margin-top:-7%}.shd .hd3{grid-template-columns:minmax(0,1fr)}.shd .hd3>*{padding:30px 20px 34px}.shd .hd3>*+*{border-left:0;border-top:1px solid var(--ln)}.sc3{padding:44px 20px}.pc3{grid-template-columns:minmax(0,1fr)}.wd3 .in3{padding-left:0}.wd3 summary{gap:0 14px;grid-template-columns:26px minmax(0,1fr) auto}}
`;
const AUDIO = /\.mp3$/i, VIDEO = /\.mp4$/i, SHOW = /\.(png|jpe?g|webp|mp4)$/i;
const name = (id) => WORKERS[id]?.name ?? 'A worker of their own';
const took = (s) => (s < 90 ? `${Math.max(2, s)} seconds` : `${Math.round(s / 60)} minutes`);
const and = (l) => (l.length < 2 ? l[0] : l.slice(0, -1).join(', ') + ' and ' + l.at(-1));

/** A finished task as a page for anyone with the link. */
export function Shared({ p, signedIn, free }) {
  const src = (f) => `/r/${p.slug}/f/${f.id}?show`;
  const show = p.files.filter((f) => SHOW.test(f.name)), docs = p.files.filter((f) => !SHOW.test(f.name) && !AUDIO.test(f.name)), heard = p.files.filter((f) => AUDIO.test(f.name));
  const [first] = p.runs, team = first.team, who = team ? [...new Set(team.map((x) => x.who))] : [p.worker], screens = {};
  const still = show.findLast((f) => !VIDEO.test(f.name));
  if (still) screens[p.worker === 'analyst' ? 'analyst' : 'studio'] = <img src={src(still)} alt="" />;
  if (p.site?.look) screens.builder = <img src={`/r/${p.slug}/f/site?v=${p.site.version}`} alt="" />;
  const sum = p.runs.reduce((n, r) => n + r.price, 0), time = p.runs.reduce((n, r) => n + r.s, 0);
  return <Page signedIn={signedIn} free={free} css={(heard.length ? MAKE_CSS : '') + CSS}><div className="fr shd" style={{ overflow: 'visible' }}>
    <TeamHouse lit={who} screens={screens} />
    <div className="bd1"><div className="rl1"><div className="hd3" style={{ borderTop: 0 }}><div><h1>{p.title}</h1><div className="fct mu"><span>{took(time)}</span><span>{usd(sum)}</span>{p.runs.at(-1)?.receipt ? <Link className="u1" href={'/receipts/' + p.runs.at(-1).receipt}>Receipt {p.runs.at(-1).receipt}</Link> : <span>No subscription</span>}</div><div style={{ marginTop: 28 }}><Post look="pl o" path={'/r/' + p.slug} text={`${p.title}\n\nMade by ${team ? 'a team of AI workers' : 'an AI worker'} for ${usd(sum)} in ${took(time)}.`} /></div></div><div><p className="mu" style={{ marginBottom: 14 }}>The whole request</p><p className="nw q9">{first.ask}</p></div></div></div></div>
    <div className="rl1">
      {p.site && <section className="sc3" style={{ borderTop: 0 }}><h2>The site, online</h2><a className="lkc" href={p.site.url} target="_blank" rel="noopener">{p.site.look && <img src={`/r/${p.slug}/f/site?v=${p.site.version}`} alt={'The first page of ' + p.title} width="1280" height="800" />}<span><span>{p.site.url.replace(/^https?:\/\/|\/$/g, '')}</span><Ic d="M8 16L17 7M9 7h8v8" size={22} /></span></a></section>}
      {heard.length > 0 && <section className="sc3"><h2>{heard.length > 1 ? 'The recordings' : 'The recording'}</h2><div style={{ display: 'grid', gap: 14, maxWidth: 820 }}>{heard.map((f) => <Voice key={f.id} src={src(f)} name={f.name.replace(/\.\w+$/, '')} />)}</div></section>}
      {show.length > 0 && <section className="sc3"><h2>{show.some((f) => VIDEO.test(f.name)) ? (show.length > 1 ? 'Pictures and video' : 'The video') : show.length > 1 ? 'The pictures' : p.worker === 'analyst' ? 'The chart' : 'The picture'}</h2><div className="pc3">{show.map((f) => (VIDEO.test(f.name) ? <video key={f.id} src={src(f)} controls playsInline preload="metadata" aria-label={f.name.replace(/\.\w+$/, '')} /> : <img key={f.id} src={src(f)} alt={f.name.replace(/\.\w+$/, '')} />))}</div></section>}
      {p.runs.map((r, i) => <section className="sc3" key={r.id}>{i > 0 && <p className="nw q9" style={{ marginBottom: 22 }}>{r.ask}</p>}<div className={i ? undefined : 'ans big'} style={{ maxWidth: 820 }}><Answer text={r.answer} /></div></section>)}
      {docs.length > 0 && <section className="sc3"><h2>Documents</h2>{docs.map((f) => <a key={f.id} href={`/r/${p.slug}/f/${f.id}`} download className="u1" style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44 }}><Ic d={P.down} />{f.name}</a>)}</section>}
      {team && <section className="sc3"><h2>{and(who.map(name))}</h2><div className="wd3">{team.map((x, i) => <details key={i}><summary><Seal id={x.who} size={27} /><span style={{ minWidth: 0 }}><b>{x.title}</b><span className="mu" style={{ display: 'block', fontSize: 16 }}>{name(x.who)}{x.who === 'studio' ? `, ${readShot(x.shot).kind === 'video' ? 'a video' : 'a picture'}` : ''}</span></span><span>{usd(partMicros(x))}</span></summary><div className="in3">{x.who === 'studio' ? x.files.map((id) => show.find((f) => f.id === id)).filter(Boolean).map((f) => (VIDEO.test(f.name) ? <video key={f.id} src={src(f)} controls playsInline preload="metadata" style={{ width: '100%', maxWidth: 520, borderRadius: 4 }} /> : <img key={f.id} src={src(f)} alt={f.name.replace(/\.\w+$/, '')} style={{ width: '100%', maxWidth: 520, borderRadius: 4 }} />)) : <Answer text={x.note ?? ''} />}</div></details>)}</div></section>}
      <div className="sc3 mu" style={{ paddingBlock: 26, fontSize: 16 }}>Made with AI for a user of Worvane, and not checked by us. Something wrong with it? <a className="u1" href={'/report?page=' + p.slug}>Report it</a>.</div>
    </div></div>
    <End free={free} more="your turn">One request,</End>
  </Page>;
}
