import Link from 'next/link';
import { Bar } from './Bar';
import { Scene } from './Scene';

/** A page that could not be shown: what happened, and the ways on. */
export const Lost = ({ title, text, retry }) => (
  <main style={{ position: 'relative', minHeight: '100dvh', overflow: 'hidden', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
    <Scene style={{ '--b': '-24%', '--w': 'max(100%,1300px,164vh)', '--wp': 'max(100%,82vh)' }} />
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', flex: 1 }}><Bar />
      <div style={{ textAlign: 'center', padding: 'clamp(64px,13vh,150px) 20px 48px', fontSize: 20, lineHeight: 1.4 }}>
        <h1 style={{ fontWeight: 480, letterSpacing: '-.042em', fontSize: 'clamp(42px, 7.4vw, 112px)', lineHeight: 1, margin: '0 auto 22px', maxWidth: '11em', textWrap: 'balance' }}>{title}</h1>
        <p style={{ margin: '0 auto 34px', maxWidth: 560, textWrap: 'balance' }}>{text}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
          {retry ? <button className="pill" onClick={retry} style={{ height: 56 }}>Try again</button> : <Link className="pill" href="/app" style={{ height: 56 }}>Open your workers</Link>}
          <Link className="pill q" href="/help" style={{ height: 56, background: 'rgba(58,64,78,.9)' }}>Get help</Link>
        </div>
      </div>
    </div>
  </main>
);
