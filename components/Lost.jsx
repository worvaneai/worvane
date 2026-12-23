import Link from 'next/link';
import { Mark } from './bits';

const b = { display: 'inline-flex', alignItems: 'center', boxSizing: 'border-box', height: 48, padding: '0 22px', borderRadius: 11, border: 0, font: 'inherit', fontSize: 16, fontWeight: 500, textDecoration: 'none', cursor: 'pointer' };
/** A page that could not be shown: what happened, and the ways on. */
export const Lost = ({ title, text, retry }) => (
  <main style={{ minHeight: '100dvh', boxSizing: 'border-box', maxWidth: 1080, margin: '0 auto', padding: '22px 24px 72px', display: 'flex', flexDirection: 'column', fontSize: 17, lineHeight: 1.6 }}>
    <Link href="/" style={{ display: 'inline-flex', alignSelf: 'flex-start', alignItems: 'center', gap: 10, minHeight: 44, fontSize: 19, fontWeight: 600, color: '#FFFFFF', textDecoration: 'none' }}><Mark size={22} />Worvane</Link>
    <div style={{ margin: 'auto 0', maxWidth: 560, padding: '48px 0' }}>
      <h1 style={{ fontFamily: 'Newsreader, Georgia, serif', fontWeight: 400, letterSpacing: '-0.024em', fontSize: 'clamp(40px, 7vw, 64px)', lineHeight: 1.06, margin: '0 0 16px', color: '#FFFFFF', textWrap: 'balance' }}>{title}</h1>
      <p style={{ margin: '0 0 30px', color: '#C3CAD5', textWrap: 'pretty' }}>{text}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {retry
          ? <button onClick={retry} style={{ ...b, background: '#F6F3F0', color: '#11151C' }}>Try again</button>
          : <Link href="/app" style={{ ...b, background: '#F6F3F0', color: '#11151C' }}>Open your workers</Link>}
        <Link href="/help" style={{ ...b, border: '1px solid #38414F', color: '#ECEEF2' }}>Get help</Link>
      </div>
    </div>
  </main>
);
