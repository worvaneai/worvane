'use client';
import { useEffect, useRef, useState } from 'react';
import { PAGE } from '../shared/House';

/** What was really typed, and what came back. */
const SAID = [['nproc', '2'], ['echo keep > note.txt'], null, ['nproc', '8'], ['cat note.txt', 'keep']];
const LONG = 86;
/** A terminal on a computer that changes its size. */
export function Session() {
  const [t, setT] = useState(LONG);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setT(0);
    const i = setInterval(() => document.hidden || setT((x) => (x > LONG + 60 ? 0 : x + 1)), 90);
    return () => clearInterval(i);
  }, []);
  // Each line is typed, its answer comes at once, and then there is a short wait.
  let at = 6, y = 0, big = false, off = false; const rows = [];
  for (const s of SAID) {
    if (!s) { if (t >= at && t < at + 16) off = true; if (t >= at + 16) { big = true; rows.length = 0; y = 0; } at += 22; continue; }
    const [say, back] = s;
    if (t >= at) { rows.push([say.slice(0, t - at), y, '#F1F1EF']); y += 24; }
    at += say.length + 3;
    if (back && t >= at) { rows.push([back, y, '#F0B48C']); y += 24; }
    if (back) at += 5;
  }
  return <svg {...PAGE}><path fill="#0E1116" d="M0-20h320v220H0z" />{off ? <text x="160" y="94" fontSize="15" textAnchor="middle" fill="#77808E">Off</text> : <><text x="18" y="31" fontSize="13" fill="#8C94A1">{big ? 'Large, 16 GB' : 'Small, 4 GB'}</text><path d="M0 44h320" stroke="#2A303B" />{rows.map(([s, b, c], i) => <text key={i} x="18" y={70 + b} fontSize="15.500" fill={c} style={{ fontFamily: 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace' }}>{c === '#F1F1EF' ? '$ ' : ''}{s}</text>)}</>}</svg>;
}

/** The recording of December 24, 2026: how loud it is, and when each part of a sentence starts and ends. */
const LOUD = [54, 100, 62, 26, 6, 6, 92, 89, 61, 42, 26, 70, 81, 23, 23, 6, 6, 6, 6, 16, 18, 66, 37, 19, 6, 56, 6, 6, 6, 33, 55, 12, 30, 26, 32, 31, 14, 6, 6, 6, 44, 16, 47, 58, 6, 43, 45, 26, 54, 21, 62, 62, 66, 25, 8, 6];
const SAY = [[['Good evening,', 0], ['and welcome to the lighthouse.', .87]], [['The stairs are steep,', 2.92], ['so take your time.', 4.28]], [['At the top', 6], ['you can see the whole bay.', 6.75]]];
const LAST = 8.36, SRC = '/a/real/lighthouse.mp3';
/** Plays the recording once somebody asks for it. */
export function useSay() {
  const a = useRef(null), [on, setOn] = useState(false), [at, setAt] = useState(0);
  useEffect(() => { if (!on) return; let f; const t = () => { setAt(a.current?.currentTime ?? 0); f = requestAnimationFrame(t); }; t(); return () => cancelAnimationFrame(f); }, [on]);
  useEffect(() => () => a.current?.pause(), []);
  const stop = () => a.current?.pause();
  const play = () => {
    if (on) return stop();
    if (!a.current) { const s = a.current = new Audio(SRC); s.onplay = () => setOn(true); s.onpause = () => setOn(false); s.onended = () => { setOn(false); s.currentTime = 0; setAt(0); }; }
    a.current.play().catch(() => {});
  };
  return { on, at, play, stop };
}
/** What is said, on Studio's screen, with the sound as bars below. A tap on the screen plays it. */
export function Say({ s }) {
  const n = s.at > 5.7 ? 2 : s.at > 2.6 ? 1 : 0;
  return <svg {...PAGE} onClick={s.play} style={{ display: 'block', width: '100%', height: '100%', cursor: 'pointer' }}><path fill="#10141B" d="M0-20h320v220H0z" />{SAY[n].map(([t, from], i) => <text key={t} x="20" y={42 + i * 27} fontSize="21.500" style={{ fontFamily: 'News,Georgia,serif', fontStyle: 'italic' }} fill={!s.on || s.at >= from ? '#F1F1EF' : '#6B7585'}>{t}</text>)}
    {LOUD.map((v, i) => <rect key={i} x={20 + i * 5} y={124 - v * .32} width="3" height={v * .64} rx="1" fill={s.at > 0 && (i + .5) / LOUD.length <= s.at / LAST ? '#F0B48C' : '#4A5463'} />)}</svg>;
}
