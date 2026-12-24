'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bar } from '../shared/Bar';

const NOTE = 'worvane.messages';
const read = () => { try { const l = JSON.parse(localStorage.getItem(NOTE) ?? '[]'); return Array.isArray(l) ? l.filter((x) => /^[\w-]{24}$/.test(x?.key)) : []; } catch { return []; } };
/** Messages sent from this browser without an account, so that a lost link can be found again. */
export const sentHere = read;
export const keepSent = (key, text) => { try { localStorage.setItem(NOTE, JSON.stringify([{ key, text: text.slice(0, 80) }, ...read()].slice(0, 5))); } catch {} };

const CSS = `
.rly{max-width:720px;margin:0 auto;padding:clamp(48px,7vw,104px) 24px 110px;box-sizing:border-box;font-size:18px;line-height:1.5}.rly p{margin:0;text-wrap:pretty}.rly h1{font-size:clamp(42px,6vw,76px);line-height:1.02;letter-spacing:-.042em;font-weight:480;margin:0;text-wrap:balance}.rly a{color:inherit;text-underline-offset:3px}
.rly dl{margin:44px 0 0}.rly dt{color:var(--mu);font-size:16px;border-top:1px solid var(--ln);padding-top:18px}.rly dd{margin:6px 0 26px;white-space:pre-wrap;overflow-wrap:anywhere}
.kl{border:1px solid var(--ln);border-radius:4px;background:var(--pan);padding:18px 20px;margin-top:26px;display:grid;gap:12px;justify-items:start}.kl code{font:inherit;font-size:16px;overflow-wrap:anywhere}`;
/** The link that opens the answer, with a button to copy it. */
export function KeepLink({ path }) {
  const [url, setUrl] = useState(path), [done, setDone] = useState(false);
  useEffect(() => setUrl(location.origin + path), [path]);
  return <div className="kl"><style dangerouslySetInnerHTML={{ __html: CSS }} /><p style={{ margin: 0 }}>The answer comes on this page. Keep the link, because only the link opens it.</p><code>{url}</code>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}><button className="pill" type="button" onClick={() => navigator.clipboard.writeText(url).then(() => setDone(true), () => {})}>{done ? 'Copied' : 'Copy link'}</button><Link className="pill q" href={path}>Open it</Link></div></div>;
}
const SAY = {
  question: { waiting: ['We have your question', 'A person reads it and answers here. Look again later, there is no need to write twice.'], answered: ['We answered', ''] },
  report: { waiting: ['We have your report', 'It was checked again by machine, and a person will look at it too. Look again later.'], down: ['It is offline now', 'Thank you. Nobody can open it any more.'], fine: ['It stays online', 'A person looked at it and did not find anything against our rules.'] },
};
export function Reply({ r }) {
  const [h, p] = SAY[r.kind][r.state] ?? SAY[r.kind].waiting, [at, setAt] = useState('');
  useEffect(() => setAt(new Date(r.at).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })), [r.at]);
  return <div className="day" style={{ minHeight: '100dvh' }}><style dangerouslySetInnerHTML={{ __html: CSS }} /><Bar to="/help" label="Help" /><main className="rly"><h1>{h}</h1>{p && <p style={{ marginTop: 20, color: 'var(--mu)' }}>{p}</p>}
    <dl>{r.answer && <><dt>Our answer</dt><dd>{r.answer}</dd></>}{r.about && <><dt>About</dt><dd>{r.about}</dd></>}{r.text && <><dt>You wrote{at && `, ${at}`}</dt><dd>{r.text}</dd></>}</dl>
    <p style={{ borderTop: '1px solid var(--ln)', paddingTop: 20, color: 'var(--mu)', fontSize: 16 }}>Anyone with the link of this page can read it. Is there more to say? <Link href="/help#write">Write to us again</Link>.</p></main></div>;
}
