'use client';
import { useEffect, useRef, useState } from 'react';
import { VOICES, readShot, shotMicros } from '@/lib/workers';
import { Ic, P, api } from './bits';

export const MAKE_CSS = `
.seg{display:inline-flex;background:rgba(255,255,255,.08);border-radius:4px;padding:3px;gap:2px}.seg button{height:36px;min-width:44px;padding:0 13px;border:0;border-radius:4px;background:transparent;color:var(--sf);font-size:15px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px}.seg button[aria-pressed=true]{background:var(--tx);color:#1A1F28;font-weight:560}
.site{display:flex;flex-direction:column;flex:1;min-height:0}.site .top{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-height:58px;padding:9px 0;box-sizing:border-box}
.view{position:relative;flex:1;min-height:300px;border-radius:4px;overflow:hidden;background:#171B22}.view iframe{border:0;background:#fff;display:block;transform-origin:0 0}.view.ph iframe{position:absolute;inset:0;margin:0 auto;height:100%;width:min(100%,390px)}
.pub{margin-top:10px;border-radius:4px;background:var(--pan);padding:14px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px}.pub .tx{flex:1 1 190px;min-width:0;line-height:1.4}
.sm2{height:38px;padding:0 15px;font-size:15px}
.made{display:block;width:100%;max-height:58vh;object-fit:contain;border-radius:4px;background:#0B0E13}.made.tall{width:auto;max-width:100%}
.voc{display:grid;grid-template-columns:56px minmax(0,1fr);gap:0 18px;align-items:center;background:var(--pan,#1B1F27);border-radius:4px;padding:18px 20px;color:#F1F1EF}.voc>button{width:56px;height:56px;border:0;border-radius:4px;background:#F0B48C;color:#1D130C;cursor:pointer;display:grid;place-items:center;transition:background .2s}.voc>button:hover{background:#FFD9BC}.voc .nm9{display:flex;justify-content:space-between;gap:14px;font-size:16px;line-height:1.3}.voc .nm9 span:last-child{color:#A9AFBA;white-space:nowrap;font-variant-numeric:tabular-nums}
.voc .wav{position:relative;height:44px;margin-top:8px;display:flex;align-items:center;gap:2px}.voc .wav i{flex:1;min-width:1px;border-radius:2px;background:#6B7585;transition:background .15s}.voc .wav i[data-on=true]{background:#F0B48C}.voc .wav input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}.voc .wav:focus-within{outline:2px solid #F0B48C;outline-offset:3px;border-radius:2px}
@media (max-width:900px){.view{min-height:340px}.site .top{gap:4px;flex-wrap:nowrap}.site .sel{width:118px}.site .seg button{min-width:42px;padding:0 8px}}
`;
const usd = (m) => '$' + (m / 1e6).toFixed(2);
const Seg = ({ label, v, set, of }) => <span className="seg" role="group" aria-label={label}>{of.map(([k, n, d]) => <button key={k} type="button" aria-pressed={v === k} aria-label={d ? n : undefined} title={d ? n : undefined} onClick={() => set(k)}>{d ? <Ic d={d} size={19} /> : n}</button>)}</span>;

const WIDE = 'M3.500 7h17v10h-17z', SQUARE = 'M6 6h12v12H6z', TALL = 'M7.500 3.500h9v17h-9z';
/** What Studio makes next. The price is on the button next to it, so a second of video never comes as a surprise. */
export function ShotPick({ v, set }) {
  const ch = (o) => set(readShot({ ...v, ...o }));
  return <>
    <Seg label="What to make" v={v.kind} set={(kind) => ch({ kind })} of={[['picture', 'Picture'], ['video', 'Video'], ['voice', 'Voice']]} />
    {v.kind === 'voice' ? <><select className="sel" aria-label="Voice" value={v.voice} onChange={(e) => ch({ voice: e.target.value })}>{Object.entries(VOICES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select><Seg label="Length" v={v.minutes} set={(minutes) => ch({ minutes })} of={[[1, 'Up to 1 min'], [3, 'Up to 3 min']]} /></>
      : <Seg label="Shape" v={v.shape} set={(shape) => ch({ shape })} of={[['wide', 'Wide', WIDE], ...(v.kind === 'picture' ? [['square', 'Square', SQUARE]] : []), ['tall', 'Tall, for phones', TALL]]} />}
    {v.kind === 'video' && <Seg label="Length" v={v.fine ? 8 : v.seconds} set={(seconds) => ch({ seconds, fine: v.fine && seconds === 8 })} of={[[4, '4 s'], [6, '6 s'], [8, '8 s']]} />}
    {v.kind === 'video' && <button type="button" className="b chip" aria-pressed={v.fine} onClick={() => ch({ fine: !v.fine })}>Full HD</button>}
  </>;
}
export const shotPrice = (v) => usd(shotMicros(v));

/** What a request to Studio is about, by its words. */
export const kindFor = (t) => (/\b(voice|voice-?over|narrat\w*|read (it|this|that|them)? ?(out|aloud)|audio|recording|say this)\b/i.test(t) ? 'voice' : /\b(video|film|clip|animation)\b/i.test(t) ? 'video' : 'picture');

const time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** A recording as its own shape. The bars are how loud it is, and a tap on them goes there. */
export function Voice({ src, name }) {
  const a = useRef(null), [bars, setBars] = useState([]), [on, setOn] = useState(false), [at, setAt] = useState(0), [all, setAll] = useState(0);
  useEffect(() => {
    let gone = false;
    (async () => {
      const C = window.OfflineAudioContext ?? window.webkitOfflineAudioContext, d = (await new C(1, 1, 22050).decodeAudioData(await (await fetch(src)).arrayBuffer())), x = d.getChannelData(0), n = 72, w = Math.floor(x.length / n);
      const loud = Array.from({ length: n }, (_, i) => { let s = 0; for (let j = i * w; j < (i + 1) * w; j += 16) s += Math.abs(x[j]); return s; }), top = Math.max(...loud, 1e-6);
      if (!gone) { setBars(loud.map((v) => v / top)); setAll(d.duration); }
    })().catch(() => {});
    return () => { gone = true; };
  }, [src]);
  const list = bars.length ? bars : Array(72).fill(.12);
  return <div className="voc"><audio ref={a} src={src} preload="metadata" onLoadedMetadata={(e) => Number.isFinite(e.target.duration) && setAll(e.target.duration)} onTimeUpdate={(e) => setAt(e.target.currentTime)} onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => { setOn(false); setAt(0); }} />
    <button type="button" aria-label={(on ? 'Pause ' : 'Play ') + name} onClick={() => (on ? a.current.pause() : a.current.play().catch(() => {}))}><svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor" aria-hidden="true"><path d={on ? 'M5 3h4.500v16H5zM12.500 3H17v16h-4.500z' : 'M5 2.500l14 8.500-14 8.500z'} /></svg></button>
    <div style={{ minWidth: 0 }}><div className="nm9"><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span><span>{time(at)} / {time(all)}</span></div>
      <div className="wav">{list.map((h, i) => <i key={i} data-on={all > 0 && (i + .5) / list.length <= at / all} style={{ height: Math.max(7, h * 100) + '%' }} />)}<input type="range" aria-label="Where to listen" min="0" max={all || 1} step="0.1" value={at} onChange={(e) => { a.current.currentTime = +e.target.value; setAt(+e.target.value); }} /></div></div></div>;
}

/** Pictures, videos and recordings that Studio made, large, where the answer is. */
export const Made = ({ f, ready }) => /\.mp3$/i.test(f.name) ? <Voice src={`/api/files/${f.id}?show`} name={f.name.replace(/\.\w+$/, '')} /> : /\.mp4$/i.test(f.name)
  ? <video className="made" onLoadedMetadata={ready} controls playsInline preload="metadata" src={`/api/files/${f.id}?show`} aria-label={f.name.replace(/\.\w+$/, '')} />
  : <img className="made" onLoad={ready} src={`/api/files/${f.id}?show`} alt={f.name.replace(/\.\w+$/, '')} />;

const DESK = 'M4 5h16v11H4zM9 20h6M12 16v4', PHONE = 'M7.500 3.500h9v17h-9zM11 17.800h2';
/** The site as visitors will see it, with its versions and its public address. */
export function SiteView({ task, site, busy, reload }) {
  const [how, setHow] = useState('desk');
  const [box, setBox] = useState(null);
  const [slug, setSlug] = useState(null);
  const [wait, setWait] = useState('');
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const view = useRef(null);
  useEffect(() => {
    if (matchMedia('(max-width:900px)').matches) setHow('phone');
    const see = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    if (view.current) see.observe(view.current);
    return () => see.disconnect();
  }, []);
  const src = `/s/~${site.token}/`;
  const act = async (what, b) => {
    setErr(''); setWait(what);
    try { await api('sites/' + task, 'PATCH', b); setSlug(null); await reload(); } catch (e) { setErr(e.message); }
    setWait('');
  };
  // A computer page in a narrow pane is drawn at its real width and made smaller, so that it does not turn into the phone page.
  const scale = box && how === 'desk' ? Math.min(1, box.w / 1200) : 1;
  return <div className="site">
    <div className="top">
      <Seg label="Screen" v={how} set={setHow} of={[['desk', 'On a computer', DESK], ['phone', 'On a phone', PHONE]]} />
      {site.versions.length > 1 && <select className="sel" aria-label="Version" value={site.version} disabled={busy || !!wait} onChange={(e) => act('version', { version: Number(e.target.value) })}>{[...site.versions].reverse().map((v) => <option key={v} value={v}>Version {v}{v === site.live ? ', public' : ''}</option>)}</select>}
      <span style={{ flex: 1 }} />
      <a className="sq" href={src} target="_blank" rel="noopener" aria-label="Open in a new tab" title="Open in a new tab"><Ic d="M14 5h5v5M19 5l-8 8M11 6H5.500v12.500H18V13" size={19} /></a>
      <a className="sq" href={'/api/sites/' + task} download aria-label="Download all files" title="Download all files"><Ic d={P.down} size={19} /></a>
    </div>
    <div ref={view} className={'view' + (how === 'phone' ? ' ph' : '')}>
      {box && <iframe key={site.version} title="Your site" src={src} sandbox="allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads" style={how === 'desk' ? { width: box.w / scale, height: box.h / scale, transform: `scale(${scale})` } : undefined} />}
    </div>
    <div className="pub">
      {site.blocked ? <span className="tx">This site was taken offline. <span className="mu" style={{ display: 'block' }}>{site.blocked}</span></span>
        : !site.open ? <span className="tx mu">Only you can see it. Public links open soon. Until then you can download the files and put them anywhere.</span>
        : slug !== null ? <form onSubmit={(e) => { e.preventDefault(); act('slug', { slug }); }} style={{ display: 'flex', flexWrap: 'wrap', gap: 9, width: '100%' }}><label htmlFor="slug" className="mu sm" style={{ width: '100%' }}>New address, after {site.at.startsWith('.') ? 'https://' : site.at}</label><input id="slug" className="in" autoFocus autoCapitalize="none" autoCorrect="off" spellCheck="false" maxLength={40} value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} style={{ flex: '1 1 160px', width: 'auto', height: 42 }} /><button className="b btn sm2" type="submit" disabled={!!wait || slug.length < 3 || slug === site.slug} style={{ height: 42 }}>{wait ? 'Checking' : 'Save'}</button><button className="b btn gh sm2" type="button" onClick={() => { setSlug(null); setErr(''); }} style={{ height: 42 }}>Cancel</button></form>
        : site.live === null ? <><span className="tx">Only you can see it.<span className="mu sm" style={{ display: 'block' }}>Putting it online gives you a link for anyone.</span></span><button className="b btn sm2" disabled={busy || !!wait} onClick={() => act('public', { public: true })}>{wait === 'public' ? 'Checking the site' : 'Put it online'}</button></>
        : <><span className="tx"><a href={site.url} target="_blank" rel="noopener" style={{ overflowWrap: 'anywhere' }}>{site.url.replace(/^https?:\/\/|\/$/g, '')}</a><span className="mu sm" style={{ display: 'block' }}>{site.live === site.version ? 'Online for everyone' : `Visitors see version ${site.live}`}</span></span>
          {site.live !== site.version && <button className="b btn sm2" disabled={busy || !!wait} onClick={() => act('public', { public: true })}>{wait === 'public' ? 'Checking' : 'Show this version'}</button>}
          <button className="b btn gh sm2" onClick={() => navigator.clipboard?.writeText(site.url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }, () => {})}>{copied ? 'Copied' : 'Copy link'}</button><button className="b btn gh sm2" onClick={() => setSlug(site.slug)}>Change address</button><button className="b btn gh sm2" disabled={!!wait} onClick={() => act('off', { public: false })}>Take offline</button></>}
      {err && <p className="err" role="alert" style={{ width: '100%' }}>{err}</p>}
    </div>
  </div>;
}

/** Photos from a phone are far larger than a site or a video needs. */
export async function shrink(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return file;
  try {
    const b = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1600 / Math.max(b.width, b.height));
    if (k === 1 && file.size < 700_000) return file;
    const c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    const as = (type) => new Promise((ok) => c.toBlob(ok, type, 0.86));
    let out = file.type === 'image/png' ? await as('image/png') : await as('image/jpeg');
    let ext = file.type === 'image/png' ? 'png' : 'jpg';
    if (ext === 'png' && out.size > 900_000) { const w = await as('image/webp'); if (w.type === 'image/webp') { out = w; ext = 'webp'; } }
    return out && out.size < file.size ? new File([out], file.name.replace(/\.\w+$/, '') + '.' + ext, { type: out.type }) : file;
  } catch { return file; }
}
