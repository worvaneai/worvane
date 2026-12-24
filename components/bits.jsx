'use client';

const TILES = ['M46 46H6A40 40 0 0 1 46 6Z', 'M50 50H90A40 40 0 0 1 50 90Z', 'M46 50V90A40 40 0 0 1 6 50Z'];
/** The logo, which is also the sign for what a worker is doing: it turns while working and opens when done. */
export const Mark = ({ size = 18, done, turn, color = '#F1F1EF' }) => (
  <svg width={size} height={size} viewBox="0 0 96 96" fill={color} aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
    <g className={turn ? 'trn' : undefined}>
      {TILES.map((d) => <path key={d} d={d} />)}
      <path d={done ? 'M50 6A40 40 0 0 1 90 46H50Z' : 'M50 6H90V46A40 40 0 0 1 50 6Z'} />
    </g>
  </svg>
);
export const Ic = ({ d, size = 18, w = 1.6 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
    <path d={d} />
  </svg>
);
export const Google = ({ size = 30 }) => <svg width={size} height={size} viewBox="-10 -10 68 68" aria-hidden="true"><circle cx="24" cy="24" r="34" fill="#FFFFFF" /><path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.080 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.650-.389-3.917z" /><path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" /><path fill="#4CAF50" d="M24 44c5.166 0 9.860-1.977 13.409-5.192l-6.190-5.238A11.910 11.910 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" /><path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.040 12.040 0 0 1-4.087 5.571l6.193 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.650-.389-3.917z" /></svg>;
export const P = {
  tasks: 'M4 5.5h16v11H9.500L5 20v-3.500H4z', sched: 'M4.500 6h15v14h-15zM4.500 10h15M8.500 3.500V7M15.500 3.500V7', file: 'M6 3.500h8l4 4v13H6zM14 3.500v4h4',
  mem: 'M5 5h11a3 3 0 0 1 3 3v11H8a3 3 0 0 1-3-3zM9 9.500h6M9 13h4', pay: 'M4 7h16v12H4zM4 7l11-3v3M15.500 13h1', plus: 'M12 5v14M5 12h14', back: 'M19 12H5M11 6l-6 6 6 6',
  up: 'M12 19V5M6 11l6-6 6 6', lock: 'M7 11V8a5 5 0 0 1 10 0v3M5.500 11h13v9h-13z', menu: 'M4 8.500h16M4 15.500h16', ok: 'M5 12.500l4.500 4.500L19 7.500', out: 'M14 4.500H5.500v15H14M10 12h10M16.500 8.500L20 12l-3.500 3.500',
  help: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17M9.600 9.600a2.500 2.500 0 1 1 3.500 2.300c-.7.3-1.100.8-1.100 1.600M12 16.500v.1',
  clock: 'M12 7v5l3 2M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17', x: 'M7 7l10 10M17 7L7 17', search: 'M11 4.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13M16 16l4 4', down: 'M12 4.500V15M7 10.500l5 5 5-5M5 19.500h14', bin: 'M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13', workers: 'M8.500 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M2.500 19.500c.4-3.500 2.700-5.500 6-5.500s5.600 2 6 5.500M16 5a3.300 3.300 0 0 1 0 6.300M17.500 14.300c2.300.6 3.700 2.400 4 5.200', apps: 'M4.500 4.500h6v6h-6zM13.500 4.500h6v6h-6zM4.500 13.500h6v6h-6zM13.500 13.500h6v6h-6z', me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.500 20c.6-4 3.500-6 7.500-6s6.900 2 7.500 6', clip: 'M19 11.500l-7.300 7.300a4.600 4.600 0 0 1-6.500-6.500l7.600-7.600a3.100 3.100 0 0 1 4.400 4.400l-7.500 7.500a1.500 1.500 0 0 1-2.200-2.200l6.800-6.800', pc: 'M4 5h16v11H4zM9 20h6M12 16v4', folder: 'M4 6.500h5.500l2 2H20v10.500H4z', tune: 'M5 8h9M18 8h1M5 16h1M10 16h9M16 5.800v4.400M8 13.800v4.400', bell: 'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4',
};

/* Every page can be read without an account. The first thing that needs one opens the wallet sheet, and once that is done it goes on by itself. */
let gate;
export const setGate = (f) => { gate = f; return () => { if (gate === f) gate = undefined; }; };
/** Resolves once somebody is signed in, and fails when they close the sheet. */
export const enterFirst = (path = '') => (gate ? gate(path) : Promise.reject(new Error('Please sign in first.')));

/** Calls the site's own API. Errors carry the text meant for the user. */
export async function api(path, method = 'GET', data, again) {
  let r;
  try {
    r = await fetch('/api/' + path, { method, headers: data ? { 'content-type': 'application/json' } : undefined, body: data ? JSON.stringify(data) : undefined });
  } catch {
    throw Object.assign(new Error('No connection. Check your internet and try again.'), { code: 'offline' });
  }
  const b = await r.json().catch(() => ({}));
  if (r.ok) return b;
  if (b.code === 'signed-out' && !gate) location.href = '/sign-in';
  if (b.code === 'signed-out' && gate && method !== 'GET' && !again) { await gate(path); return api(path, method, data, true); }
  throw Object.assign(new Error(b.error ?? 'Something went wrong. Please try again.'), { code: b.code });
}

export async function upload(file, again) {
  if (file.size > 4_000_000) throw new Error('That file is too large. The most is 4 MB.');
  const r = await fetch('/api/files?name=' + encodeURIComponent(file.name), { method: 'POST', body: file }).catch(() => null);
  const b = await r?.json().catch(() => ({}));
  if (b?.code === 'signed-out' && gate && !again) { await gate('files'); return upload(file, true); }
  if (!r?.ok) throw new Error(b?.error ?? 'The file could not be added. Please try again.');
  return b;
}

/* Answers come from a model that read the open web: only text, lists, bold and http links are drawn. */
const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>)\]]+[^\s<>)\].,;:!?'"])/g;
const short = (u) => { try { const x = new URL(u); const s = x.hostname.replace(/^www\./, '') + (x.pathname === '/' ? '' : x.pathname); return s.length > 52 ? s.slice(0, 50) + '...' : s; } catch { return u; } };
function inline(s) {
  const out = [];
  let at = 0;
  for (const m of s.matchAll(INLINE)) {
    if (m.index > at) out.push(s.slice(at, m.index));
    if (m[1]) out.push(<strong key={m.index}>{inline(m[1])}</strong>);
    else out.push(<a key={m.index} href={m[3] ?? m[4]} target="_blank" rel="noopener noreferrer nofollow">{m[2] ?? short(m[4])}</a>);
    at = m.index + m[0].length;
  }
  if (at < s.length) out.push(s.slice(at));
  return out;
}
export function Answer({ text }) {
  const out = [];
  let list = null;
  const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  const L = text.split('\n');
  for (let i = 0; i < L.length; i++) {
    const l = L[i].trimEnd();
    const li = l.match(/^\s*(?:[-*•]|(\d+)[.)])\s+(.*)/);
    if (li) {
      if (!list || list.n !== !!li[1]) out.push((list = { n: !!li[1], items: [] }));
      list.items.push(li[2]);
      continue;
    }
    if (!l.trim()) continue;
    list = null;
    if (l.trim().startsWith('|') && /^[\s|:-]+$/.test(L[i + 1] ?? '')) {
      const rows = [cells(l)];
      for (i += 2; L[i]?.trim().startsWith('|'); i++) rows.push(cells(L[i]));
      i--;
      out.push({ rows });
    } else if (/^\s*([-*_])\1{2,}\s*$/.test(l)) continue;
    else out.push(/^#{1,6}\s/.test(l) ? { h: l.replace(/^#+\s*/, '').replace(/\*\*/g, '') } : { p: l.replace(/^>\s?/, '') });
  }
  return (
    <div className="ans">
      {out.map((b, i) => b.items ? (b.n ? <ol key={i}>{b.items.map((x, j) => <li key={j}>{inline(x)}</li>)}</ol> : <ul key={i}>{b.items.map((x, j) => <li key={j}>{inline(x)}</li>)}</ul>)
        : b.rows ? <div key={i} className="tbl"><table><thead><tr>{b.rows[0].map((c, j) => <th key={j}>{inline(c)}</th>)}</tr></thead><tbody>{b.rows.slice(1).map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>)}</tbody></table></div>
        : b.h ? <h3 key={i}>{b.h}</h3> : <p key={i}>{inline(b.p)}</p>)}
    </div>
  );
}
