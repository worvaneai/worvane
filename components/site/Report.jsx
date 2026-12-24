'use client';
import { useState } from 'react';
import Link from 'next/link';
import { api } from '../shared/bits';
import { Bar } from '../shared/Bar';
import { KeepLink, keepSent } from './Reply';

const CSS = `
.rp1{max-width:680px;margin:0 auto;padding:clamp(48px,7vw,104px) 24px 110px;box-sizing:border-box;font-size:18px;line-height:1.5}.day{min-height:100vh;min-height:100dvh}.rp1 a{color:inherit}.rp1 p{margin:0;text-wrap:pretty}.rp1 h1{font-size:clamp(44px,6.6vw,84px);line-height:1;letter-spacing:-.042em;font-weight:480;margin:0}
.rp1 fieldset{border:0;margin:40px 0 0;padding:0}.rp1 legend,.rp1 .lb{display:block;font-weight:560;margin-bottom:10px;padding:0}.rp1 label.ch{display:flex;align-items:center;gap:16px;min-height:60px;border-top:1px solid var(--ln);cursor:pointer}.rp1 label.ch:last-child{border-bottom:1px solid var(--ln)}.rp1 input[type=radio]{appearance:none;width:22px;height:22px;border-radius:50%;box-shadow:inset 0 0 0 1.5px #8A93A1;margin:0;flex:none}.rp1 input[type=radio]:checked{box-shadow:inset 0 0 0 7px #1A1F28}
.rp1 .fi{display:block;width:100%;box-sizing:border-box;border:1px solid var(--bd,#C6CCD4);border-radius:4px;background:var(--pan);color:var(--tx);font:inherit;padding:13px 16px}.rp1 :focus-visible{outline:2px solid #B4622F;outline-offset:3px}
`;
/** For visitors of a site that Builder made, who have no account here. */
export function Report({ slug, title, reasons, page, hire, asked }) {
  const what = asked ? 'request' : hire ? 'worker' : page ? 'page' : 'site';
  const [site, setSite] = useState(slug);
  const [reason, setReason] = useState('');
  const [text, setText] = useState('');
  const [key, setKey] = useState('');
  const [state, setState] = useState('');
  const [err, setErr] = useState('');
  const send = async (e) => {
    e.preventDefault();
    setErr(''); setState('sending');
    // A whole address works too: its last part, or its first when every site has one of its own.
    const h = site.trim().match(/\/workers\/made\/([\w-]+)/), r = site.trim().match(/\/r\/([\w-]+)/), m = h ?? r ?? site.trim().match(/\/s\/([\w-]+)/) ?? site.trim().match(/^(?:https?:\/\/)?([\w-]+)/);
    try { const a = await api('report', 'POST', { site: asked ? slug : m?.[1] ?? '', request: asked, page: page || !!r, worker: hire || !!h, reason, text }); setKey(a.key); keepSent(a.key, 'Report: ' + (title || site.trim())); setState('sent'); } catch (x) { setErr(x.message); setState(''); }
  };
  return <div className="day"><style dangerouslySetInnerHTML={{ __html: CSS }} /><Bar to="/" label="What is Worvane?" /><main className="rp1">
    {state === 'sent' ? <div role="status"><h1>Thank you</h1><p style={{ marginTop: 22, color: 'var(--sf)' }}>The {what} is being checked again now, and a person will look at your report.</p><KeepLink path={'/answer/' + key} /><p style={{ marginTop: 26, color: 'var(--sf)' }}>If you typed a password or card number into it, change the password or call your bank now.</p></div>
      : <form onSubmit={send}><h1>Report a {what}</h1><p style={{ marginTop: 20, color: 'var(--mu)' }}>{title ? <>“{title.length > 120 ? title.slice(0, 120) + '...' : title}” {asked ? 'was written' : 'was made'} by a user of Worvane, not by us.</> : 'Sites made with Worvane belong to our users. Tell us when one breaks the rules.'}</p>
        {!slug && <div style={{ marginTop: 36 }}><label className="lb" htmlFor="rs">Address of the site, page or worker</label><input id="rs" className="fi" required maxLength={200} autoCapitalize="none" spellCheck="false" value={site} onChange={(e) => setSite(e.target.value)} /></div>}
        <fieldset><legend>What is wrong?</legend>{reasons.map(([k, n]) => <label key={k} className="ch"><input type="radio" name="reason" required checked={reason === k} onChange={() => setReason(k)} />{n}</label>)}</fieldset>
        <div style={{ marginTop: 34 }}><label className="lb" htmlFor="rt">What should we know? <span style={{ fontWeight: 400, color: 'var(--mu)' }}>If you like</span></label><textarea id="rt" className="fi" rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} style={{ resize: 'vertical' }} /></div>
        {err && <p role="alert" style={{ color: '#A3431B', marginTop: 18 }}>{err}</p>}
        <button className="pill" type="submit" disabled={state === 'sending' || !reason} style={{ marginTop: 28 }}>{state === 'sending' ? 'Sending' : 'Send report'}</button>
        <p style={{ marginTop: 26, fontSize: 16, color: 'var(--mu)' }}>{asked ? 'Whoever wrote it' : `The maker of the ${what}`} does not learn that it was you, and you get a link where our answer comes. For anything else, use the <Link href="/help" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Help page</Link>.</p></form>}
  </main></div>;
}
