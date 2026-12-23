import Link from 'next/link';
import { Mark } from './bits';

export const Legal = ({ title, parts }) => (
  <main style={{ maxWidth: 680, margin: '0 auto', padding: '28px 20px 72px', fontSize: 17, lineHeight: 1.65 }}>
    <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: 19, fontWeight: 600, color: '#FFFFFF', textDecoration: 'none' }}><Mark size={22} />Worvane</Link>
    <h1 style={{ fontFamily: 'Newsreader, Georgia, serif', fontWeight: 400, letterSpacing: '-0.024em', fontSize: 'clamp(38px, 6vw, 52px)', lineHeight: 1.1, margin: '52px 0 6px', color: '#FFFFFF' }}>{title}</h1>
    <p style={{ color: '#A2ABBA', margin: 0 }}>December 23, 2026</p>
    {parts.map(([h, t]) => <section key={h}><h2 style={{ fontSize: 19, fontWeight: 500, margin: '32px 0 6px' }}>{h}</h2><p style={{ margin: 0, color: '#D3D8E0' }}>{t}</p></section>)}
  </main>
);
