'use client';
import { useEffect, useRef, useState } from 'react';
import '@xterm/xterm/css/xterm.css';

const THEME = { background: '#0B0E13', foreground: '#ECEEF2', cursor: '#F0B48C', cursorAccent: '#0B0E13', selectionBackground: '#27415F', black: '#171C25', brightBlack: '#6B7585', red: '#E5877B', brightRed: '#F0A196', green: '#8CC9A1', brightGreen: '#A8DDB9', yellow: '#E3C07A', brightYellow: '#F2D69B', blue: '#7FB0E8', brightBlue: '#A9C8EC', magenta: '#C6A0DD', brightMagenta: '#D9BDEB', cyan: '#7CC4CB', brightCyan: '#A0DBE0', white: '#C3CAD5', brightWhite: '#FFFFFF' };
/** Keys that a phone keyboard does not have. */
const EXTRA = [['Esc', '\x1b'], ['Tab', '\t'], ['Ctrl C', '\x03'], ['↑', '\x1b[A'], ['↓', '\x1b[B'], ['←', '\x1b[D'], ['→', '\x1b[C'], ['Enter', '\r']];

/** A terminal on the user's computer. It talks to that computer directly, and goes on running when this page is closed. */
export function Terminal({ way, id, run }) {
  const box = useRef(null);
  const send = useRef(() => {});
  const [note, setNote] = useState('');
  useEffect(() => {
    let stop = false, term, watch;
    const quit = new AbortController();
    const call = (path, o = {}) => fetch(way.desk + path, { ...o, headers: { 'x-token': way.token }, signal: quit.signal });
    (async () => {
      const [{ Terminal: X }, { FitAddon }] = await Promise.all([import('@xterm/xterm'), import('@xterm/addon-fit')]);
      if (stop) return;
      const small = matchMedia('(max-width: 900px)').matches;
      term = new X({ theme: THEME, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', fontSize: small ? 12 : 14, lineHeight: 1.2, cursorBlink: true, scrollback: 5000 });
      const fit = new FitAddon();
      term.loadAddon(fit);
      term.open(box.current);
      fit.fit();
      if (!small) term.focus();
      let queue = Promise.resolve(), waiting = '';
      send.current = (s) => {
        // Keys typed while one request is on its way go together in the next.
        const idle = !waiting;
        waiting += s;
        if (idle) queue = queue.then(() => { const b = waiting; waiting = ''; return call('/keys?id=' + id, { method: 'POST', body: new TextEncoder().encode(b) }).catch(() => {}); });
      };
      term.onData((s) => send.current(s));
      const size = () => ({ id, cols: term.cols, rows: term.rows });
      await call('/open', { method: 'POST', body: JSON.stringify({ ...size(), run }) }).catch(() => {});
      let last = '';
      watch = new ResizeObserver(() => { if (!box.current?.clientWidth) return; fit.fit(); const k = term.cols + 'x' + term.rows; if (k !== last) call('/size', { method: 'POST', body: JSON.stringify(size()) }).catch(() => {}); last = k; });
      watch.observe(box.current);
      let at = 0, misses = 0;
      while (!stop) {
        try {
          const r = await call(`/out?id=${id}&at=${at}`);
          if (!r.ok) throw 0;
          const d = await r.json();
          if (stop) break;
          term.write(Uint8Array.from(atob(d.data), (c) => c.charCodeAt(0)));
          at = d.at;
          misses = 0;
          setNote('');
          if (!d.alive) { setNote('This terminal has ended. Leave this page and come back for a new one.'); break; }
        } catch {
          if (stop) break;
          if (++misses > 3) setNote('No connection to your computer. Trying again.');
          await new Promise((r) => setTimeout(r, 1200));
        }
      }
    })();
    return () => { stop = true; quit.abort(); watch?.disconnect(); term?.dispose(); };
  }, [way.desk, way.token, id, run]);
  return <>
    <div ref={box} role="group" aria-label="Terminal" style={{ flex: 1, minHeight: 0, overflow: 'hidden', padding: '10px 4px 6px 12px', background: '#0B0E13' }} />
    {note && <p role="status" className="err" style={{ padding: '6px 14px' }}>{note}</p>}
    <div className="mob" style={{ gap: 6, padding: '8px 10px', overflowX: 'auto', borderTop: '1px solid #222833' }}>{EXTRA.map(([n, k]) => <button key={n} onPointerDown={(e) => { e.preventDefault(); send.current(k); }} style={{ height: 40, minWidth: 44, padding: '0 12px', flex: 'none', border: '1px solid #38414F', borderRadius: 9, background: '#171C25', color: '#FFFFFF', fontSize: 15 }}>{n}</button>)}</div>
  </>;
}
