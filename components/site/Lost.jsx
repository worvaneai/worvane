import Link from 'next/link';
import { Bar } from '../shared/Bar';
import { HOUSE_CSS, Night } from '../shared/House';

/** A page that could not be shown: what happened, and the ways on. */
export const Lost = ({ title, text, retry }) => (
  <main style={{ position: 'relative', minHeight: '100dvh', overflow: 'hidden', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', flex: 1 }}><Bar />
      <div style={{ textAlign: 'center', padding: 'clamp(56px,9vh,110px) 20px 0', zIndex: 3, position: 'relative', fontSize: 20, lineHeight: 1.4 }}>
        <h1 style={{ fontWeight: 500, letterSpacing: '-.052em', fontSize: 'clamp(42px, 7.4vw, 112px)', lineHeight: 1, margin: '0 auto 22px', maxWidth: '11em', textWrap: 'balance' }}>{title}</h1>
        <p style={{ margin: '0 auto 34px', maxWidth: 560, textWrap: 'balance' }}>{text}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
          {retry ? <button className="pill" onClick={retry} style={{ height: 56 }}>Try again</button> : <Link className="pill" href="/app" style={{ height: 56 }}>Open your workers</Link>}
          <Link className="pill q" href="/help" style={{ height: 56, background: 'var(--bg)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.3)' }}>Get help</Link>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: HOUSE_CSS }} /><div style={{ marginTop: 'auto', minWidth: 900, marginInline: 'calc(50% - max(50%,450px))' }}><div style={{ marginTop: '-7%' }}><Night one="monitor" /></div></div>
    </div>
  </main>
);
