import { Bar } from '../shared/Bar';

export const Legal = ({ title, parts }) => (
  <div className="day"><Bar to="/" label="Home" />
    <main style={{ maxWidth: 1072, margin: '0 auto', padding: 'clamp(48px,7vw,104px) 24px 120px', fontSize: 18, lineHeight: 1.6 }}>
      <h1 style={{ fontWeight: 480, letterSpacing: '-.042em', fontSize: 'clamp(46px, 7vw, 100px)', lineHeight: 1, margin: '0 0 18px' }}>{title}</h1>
      <p style={{ color: 'var(--mu)', margin: '0 0 clamp(44px,6vw,80px)', fontSize: 20 }}>December 23, 2026</p>
      <style>{'.lp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.9fr);gap:8px 48px;border-top:1px solid var(--ln);padding:26px 0 34px}.lp h2{font-size:21px;font-weight:520;letter-spacing:-.012em;line-height:1.3;margin:0;text-wrap:balance}.lp p{margin:0;color:var(--sf);text-wrap:pretty}@media (max-width:700px){.lp{grid-template-columns:minmax(0,1fr)}}'}</style>
      {parts.map(([h, t]) => <section key={h} className="lp"><h2>{h}</h2><p>{t}</p></section>)}
    </main>
  </div>
);
