'use client';
import { useState } from 'react';
import { X } from './us';

export const XLogo = ({ size = 15 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flex: 'none' }}><path d="M18.244 2.250h3.308l-7.227 8.260 8.502 11.240H16.170l-5.214-6.817L4.990 21.750H1.680l7.730-8.835L1.254 2.250H8.080l4.713 6.231zm-1.161 17.520h1.833L7.084 4.126H5.117z" /></svg>;
export const postUrl = (text, url) => `https://x.com/intent/post?${new URLSearchParams({ text: text + '\n\n', url, via: X })}`;
/** Post a page of ours on X, or copy its link. `path` is an address on this site. */
export function Post({ text, path, look = 'pl gy' }) {
  const [ok, setOk] = useState(false), full = () => new URL(path, location.origin).href;
  const copy = () => navigator.clipboard?.writeText(full()).then(() => { setOk(true); setTimeout(setOk, 1800, false); }, () => {});
  const bare = look === 'u1', st = bare ? { background: 'none', border: 0, padding: 0, margin: 0, display: 'inline-flex', alignItems: 'center', cursor: 'pointer', color: 'inherit' } : {};
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: bare ? 24 : 10 }}>
    <a className={look} href={postUrl(text, 'https://worvane.xyz' + path)} onClick={(e) => { e.currentTarget.href = postUrl(text, full()); }} target="_blank" rel="noopener" style={{ ...st, gap: bare ? 8 : 10 }}><XLogo />Post on X</a>
    <button type="button" className={look} style={st} onClick={copy}>{ok ? 'Copied' : 'Copy link'}</button>
  </div>;
}
