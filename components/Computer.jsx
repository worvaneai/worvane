'use client';
import { useEffect, useRef, useState } from 'react';
import { Ic, P } from './bits';

const KEYS = new Set(['Enter', 'Backspace', 'Tab', 'Escape', 'Delete', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown']);
/** The worker's screen, live. During a take-over the user's clicks and keys go straight to the worker's computer, not through our servers. */
export function LiveScreen({ live, name, ask, mine }) {
  const [to, setTo] = useState(null);
  const [src, setSrc] = useState('');
  const [hold, setHold] = useState(false);
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [lost, setLost] = useState(false);
  const holding = useRef(false);
  const queue = useRef(Promise.resolve());
  const hand = (a) => {
    // One after the other, so letters keep their order.
    queue.current = queue.current.then(() => fetch(`${live.url}/hand?t=${live.token}`, { method: 'POST', body: JSON.stringify(a) }).then((r) => r.json()).then((s) => { setUrl(s.url); holding.current = s.hold; setHold(s.hold); }).catch(() => {}));
    return queue.current;
  };
  // On the user's own computer the mouse is theirs from the start.
  useEffect(() => { if (mine) hand({ do: 'hold', on: true }); }, [live.token]); // eslint-disable-line
  useEffect(() => {
    let stop = false, last = '', misses = 0;
    (async () => {
      while (!stop) {
        if (!document.hidden || holding.current) {
          try {
            const r = await fetch(`${live.url}/?t=${live.token}`);
            if (!r.ok) throw 0;
            const u = URL.createObjectURL(await r.blob());
            if (stop) return URL.revokeObjectURL(u);
            setSrc(u);
            if (last) setTimeout(URL.revokeObjectURL, 1000, last);
            last = u;
            misses = 0;
            setLost(false);
          } catch {
            if (++misses > 4) setLost(true);
          }
        }
        await new Promise((r) => setTimeout(r, holding.current ? 250 : 900));
      }
    })();
    return () => {
      stop = true;
      if (last) URL.revokeObjectURL(last);
      if (holding.current) navigator.sendBeacon?.(`${live.url}/hand?t=${live.token}`, JSON.stringify({ do: 'hold', on: false }));
    };
  }, [live.url, live.token]);
  const click = (e) => {
    if (!hold) return;
    const b = e.currentTarget.getBoundingClientRect();
    hand({ do: 'click', x: ((e.clientX - b.left) / b.width) * 1280, y: ((e.clientY - b.top) / b.height) * 800 });
    e.currentTarget.focus({ preventScroll: true });
  };
  const key = (e) => {
    if (!hold || e.metaKey || e.ctrlKey || e.altKey) return;
    if (KEYS.has(e.key)) hand({ do: 'key', key: e.key });
    else if (e.key.length === 1) hand({ do: 'type', text: e.key });
    else return;
    e.preventDefault();
  };
  return <>
    {!mine && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 58, padding: '0 0 0 8px' }}><span style={{ color: '#C3CAD5' }}>{hold ? 'You have the mouse' : `${name}'s computer, live`}</span><button className="b btn gh" onClick={() => hand({ do: 'hold', on: !hold })} disabled={lost} style={{ height: 38, padding: '0 15px', fontSize: 15, ...(hold && { background: '#F0B48C', color: '#22130A', borderColor: '#F0B48C' }) }}>{hold ? 'Hand back' : 'Take over'}</button></div>}
    {ask && !hold && <p style={{ border: '1px solid #6B5140', background: '#1B1816', borderRadius: 12, padding: '12px 15px', margin: '0 0 10px' }}>{ask} Choose Take over, do that step, then hand it back.</p>}
    <div style={{ borderRadius: 12, overflow: 'hidden', background: '#FFFFFF', color: '#1A212C', boxShadow: `0 0 0 ${hold && !mine ? 3 : 0}px #F0B48C`, transition: 'box-shadow .2s' }}>
      {mine ? <form onSubmit={(e) => { e.preventDefault(); const v = (to ?? url).trim(); if (v) hand({ do: 'go', url: /^https?:\/\//i.test(v) ? v : /^[^\s]+\.[^\s]+$/.test(v) ? 'https://' + v : 'https://duckduckgo.com/?q=' + encodeURIComponent(v) }); setTo(null); document.activeElement?.blur(); }} style={{ background: '#E7EAEF', padding: '8px 9px', display: 'flex', gap: 6 }}><button type="button" onClick={() => hand({ do: 'back' })} aria-label="Page before" style={{ width: 40, height: 40, border: 0, borderRadius: 8, background: 'transparent', color: '#4A5565', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><Ic d={P.back} size={17} w={1.9} /></button><input aria-label="Address" value={to ?? (url === 'about:blank' ? '' : url.replace(/^https:\/\//, ''))} onFocus={(e) => e.target.select()} onChange={(e) => setTo(e.target.value)} placeholder="Search, or type an address" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" style={{ flex: 1, minWidth: 0, height: 40, boxSizing: 'border-box', border: 0, borderRadius: 8, background: '#FFFFFF', color: '#1A212C', fontSize: 16, padding: '0 13px' }} /></form>
        : <div style={{ background: '#E7EAEF', padding: '9px 11px', fontSize: 14, color: '#4A5565' }}><span style={{ display: 'flex', alignItems: 'center', gap: 7, background: '#FFFFFF', borderRadius: 8, padding: '7px 12px' }}><Ic d={P.lock} size={13} /><span className="cut">{url ? url.replace(/^https?:\/\//, '') : lost ? 'The computer is closed' : 'Live'}</span></span></div>}
      <div tabIndex={hold ? 0 : -1} onClick={click} onKeyDown={key} onWheel={(e) => hold && hand({ do: 'scroll', y: e.deltaY })} role={hold ? 'application' : 'img'} aria-label={`${name}'s screen`} style={{ aspectRatio: '1280 / 800', cursor: hold ? 'default' : 'inherit', outline: 'none', background: '#F4F6F8' }}>{src && <img src={src} alt="" draggable={false} style={{ display: 'block', width: '100%', height: '100%' }} />}</div>
    </div>
    {hold && <form onSubmit={(e) => { e.preventDefault(); if (text) hand({ do: 'type', text }); else hand({ do: 'key', key: 'Enter' }); setText(''); }} style={{ display: 'flex', gap: 8, marginTop: 10 }}><input aria-label="Type on the worker's computer" placeholder="Click a field, then type here" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" autoCapitalize="none" style={{ flex: 1, minWidth: 0, height: 42, boxSizing: 'border-box', border: '1px solid #38414F', borderRadius: 10, background: '#0B0E13', color: '#FFFFFF', fontSize: 16, padding: '0 13px' }} /><button className="b btn" type="submit">{text ? 'Type' : 'Enter'}</button>{!mine && <button className="b btn gh" type="button" onClick={() => hand({ do: 'back' })} aria-label="Page before" style={{ width: 42, padding: 0 }}><Ic d={P.back} /></button>}</form>}
    <p className="mu sm" style={{ padding: '10px 8px 0' }}>{mine ? 'What you type goes straight to your computer. It keeps you signed in, also after it was off.' : hold ? 'What you type goes straight to this computer.' : 'You can take the mouse at any time.'}</p>
  </>;
}
