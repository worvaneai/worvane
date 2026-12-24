'use client';
import { GITHUB } from '../shared/us';
import { End, Page } from './Site';

const CSS = `
.cgh{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:end}.fr .cgh>*{padding:clamp(64px,7.4vw,112px) 32px clamp(34px,4vw,56px)}.fr .cgh>*+*{padding-top:0}.cgh .lk9{display:flex;flex-wrap:wrap;gap:8px 24px;margin-top:20px}
.cgd{display:grid;grid-template-columns:minmax(0,.62fr) minmax(0,1.38fr);border-top:1px solid var(--ln)}.cgd>time{padding:clamp(34px,4vw,60px) 32px;font-weight:500;font-size:clamp(26px,2.5vw,40px);letter-spacing:-.044em;line-height:1.08}.cgd>div{border-left:1px solid var(--ln);padding:clamp(34px,4vw,60px) 32px;display:grid;gap:44px}.fr .cgd h3{font-size:clamp(20px,1.6vw,24px)}.cgd li{border-top:1px solid var(--ln);padding:14px 0;line-height:1.45}.cgd ul{margin-top:14px!important}.cgd li:last-child{padding-bottom:0}
@media (max-width:900px){.cgh{grid-template-columns:minmax(0,1fr)}.fr .cgh>*{padding:60px 20px 16px}.fr .cgh>*+*{padding:0 20px 34px}.cgd{grid-template-columns:minmax(0,1fr)}.cgd>time{padding:34px 20px 0}.cgd>div{border-left:0;padding:26px 20px 40px}}`;
const REPO = `https://github.com/${GITHUB}/worvane`;

export const Changelog = ({ days, signedIn, free }) => <Page signedIn={signedIn} free={free} at="/changelog" css={CSS}>
  <section className="rl1 cgh"><h1>What<br /><span className="it">changed</span></h1><div><p className="lead">Everything that is different for somebody who uses Worvane, by day. Dates are in UTC.</p><div className="lk9"><a className="u1" href={REPO} target="_blank" rel="noopener">Source code</a><a className="u1" href={REPO + '/commits/main'} target="_blank" rel="noopener">Every commit</a><a className="u1" href="/changelog/feed.xml">Feed</a></div></div></section>
  <div className="day"><section><div className="rl1">{days.map((d) => <article key={d.iso} id={d.iso} className="cgd"><time dateTime={d.iso}>{d.date}</time><div>{d.groups.map((g) => <div key={g.name}><h3>{g.name}</h3><ul>{g.lines.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div></article>)}</div></section>
    <div className="bt"><End free={free} more="yourself">See it for</End></div></div>
</Page>;
