'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Mark } from '../shared/bits';
import { List } from './Launch';
import { End, Page } from './Site';

const CSS = `
.bth{padding:clamp(76px,8.6vw,136px) 32px clamp(38px,4.4vw,68px);display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:24px 48px;align-items:end}
.bt2{display:grid;grid-template-columns:1fr 1fr}.bt2>article{padding:clamp(34px,3.6vw,56px) 32px clamp(36px,4vw,60px);display:flex;flex-direction:column;min-width:0;scroll-margin-top:80px}.bt2>article+article{border-left:1px solid var(--ln)}.bt2 header{display:flex;align-items:center;gap:16px}.bt2 header img{width:44px;height:44px;border-radius:4px}.fr .bt2 h2{font-size:clamp(30px,3vw,46px)}.bt2 .p9{color:var(--mu);margin-top:16px;max-width:460px;text-wrap:pretty}
.tk{margin:30px 0 32px;border-radius:4px;background:#0E1116;box-shadow:inset 0 0 0 1px var(--ln);min-height:372px;display:flex;flex-direction:column}.tk .hd4{display:flex;align-items:center;gap:12px;padding:14px 18px;border-bottom:1px solid var(--ln);font-weight:500}.tk .hd4 small{margin-left:auto;color:var(--mu);font-size:15px;font-weight:400}.tk .in4{flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:10px;padding:20px 18px 22px}
.tk .in4>*{opacity:0;transform:translateY(12px);transition:opacity .45s,transform .5s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--i) * .75s)}.tk[data-on=true] .in4>*{opacity:1;transform:none}
.fr .bb{max-width:min(86%,400px);padding:12px 16px;border-radius:4px 14px 14px 14px;background:#232934;line-height:1.42;overflow-wrap:anywhere}.fr .bb.i{align-self:flex-end;border-radius:14px 4px 14px 14px;background:#F0B48C;color:#1D130C}
.sl9{color:var(--mu);font-size:16px;line-height:1.45}.sl9 b{font-weight:500;color:#C9D6F5;background:rgba(88,101,242,.32);padding:2px 7px;border-radius:4px}.sl9 span{color:var(--tx)}
.em9{border-left:4px solid #F0B48C;border-radius:4px;background:#1B1F27;padding:15px 18px 17px;line-height:1.45;overflow-wrap:anywhere}.em9 em{display:block;font-style:normal;color:var(--mu);font-size:15px;margin-bottom:5px}.kn9{display:inline-flex;align-items:center;min-height:40px;padding:0 16px;border-radius:4px;background:#2B313C;font-weight:500;align-self:flex-start}
.go9{display:flex;flex-wrap:wrap;gap:10px;margin-top:auto}.bt2 ol{margin:0 0 30px!important;padding:0!important;list-style:none;counter-reset:n}.bt2 ol li{counter-increment:n;display:grid;grid-template-columns:28px minmax(0,1fr);gap:8px;padding:13px 0;border-top:1px solid var(--ln);line-height:1.4}.bt2 ol li::before{content:counter(n);color:#F0B48C}.bt2 ol b{font-weight:500}
@media (max-width:900px){.bth{grid-template-columns:minmax(0,1fr);padding:72px 20px 32px}.bt2{grid-template-columns:minmax(0,1fr)}.bt2>article{padding:34px 20px 40px}.bt2>article+article{border-left:0;border-top:1px solid var(--ln)}.tk{min-height:0}.go9 .pl{flex:1 1 100%}}
@media (prefers-reduced-motion:reduce){.tk .in4>*{opacity:1;transform:none;transition:none}}
`;
/** A chat that comes in line by line, once somebody sees it. */
function Talk({ name, note, children }) {
  const box = useRef(null), [on, setOn] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); o.disconnect(); } }, { threshold: .35 }); o.observe(box.current); return () => o.disconnect(); }, []);
  return <div className="tk" ref={box} data-on={on}><div className="hd4"><Mark size={22} color="#F0B48C" />{name}<small>{note}</small></div><div className="in4">{children.map((c, i) => <div key={i} style={{ '--i': i, display: 'contents' }}>{c}</div>)}</div></div>;
}
const at = (i) => ({ '--i': i });
const APPS = '/app/apps#pocket';

/** Our bots: what they do, and how to connect them. `tg` is the name of the Telegram bot, `dc` the address that adds the one in Discord. */
export function Bots({ signedIn, free, tg, dc }) {
  return <Page signedIn={signedIn} free={free} at="/bots" css={CSS}>
    <section className="rl1 bth"><h1>Hand over work<br /><span className="it">from a chat</span></h1><p className="lead">Write to Worvane in Telegram or Discord. A worker starts, the answer comes back to the chat, and so does every alert.</p></section>
    <div className="bt"><div className="rl1 bt2">
      <article id="telegram"><header><img src="/a/telegram.svg" alt="" /><h2>Telegram</h2></header><p className="p9">Just write what you need. Worvane picks the worker and tells you the price.</p>
        <Talk name="Worvane" note={tg ? '@' + tg : 'Bot'}>{[
          <p key="a" className="bb i" style={at(0)}>Tell me when ETH drops below $1,400</p>, <p key="b" className="bb" style={at(1)}>Web Monitor is on it. $0.02 a day.</p>, <p key="c" className="bb" style={at(2)}>Watching ETH. It is $1,521 now. You hear from me when it is below $1,400.</p>]}</Talk>
        <ol><li><span>Connect your wallet on Worvane, then open <b>Apps</b>.</span></li><li><span>Press <b>Connect</b> next to Telegram. It opens the chat with the bot.</span></li><li><span>Press <b>Start</b>, and write. Or open the menu and pick one of four tasks.</span></li></ol>
        <div className="go9">{tg ? <><Link className="pl" href={APPS}>Connect Telegram</Link><a className="pl o" href={'https://t.me/' + tg} target="_blank" rel="noopener">Open @{tg}</a></> : <span className="mu">Opens later</span>}</div></article>
      <article id="discord"><header><img src="/a/discord.svg" alt="" /><h2>Discord</h2></header><p className="p9">Type /ask in any chat, also in a server of others. There, only you see the answer.</p>
        <Talk name="Worvane" note="App">{[
          <p key="a" className="sl9" style={at(0)}><b>/ask</b> <span>There are two tokens called TSLA on Robinhood Chain. Which one is Robinhood’s?</span></p>, <div key="b" className="em9" style={at(1)}><em>Chain Analyst, $0.08</em>The one at 0x322F…3b2d. It is on Robinhood’s own list, with about $355K in its pool. The other TSLA is not on the list and has about $4K.</div>, <span key="c" className="kn9" style={at(2)}>Open in Worvane</span>]}</Talk>
        <ol><li><span>Connect your wallet on Worvane, then open <b>Apps</b>.</span></li><li><span>Press <b>Connect</b> next to Discord, and add Worvane to your account.</span></li><li><span>Type <b>/connect</b> in Discord with the code you see.</span></li></ol>
        <div className="go9">{dc ? <><Link className="pl" href={APPS}>Connect Discord</Link><a className="pl o" href={dc} target="_blank" rel="noopener">Add it to Discord</a></> : <span className="mu">Opens later</span>}</div></article>
    </div></div>
    <div className="day"><section><div className="rl1 g2"><List t="What you can do there" x={['Start a task, for the same price as on the site.', 'Add a sheet, a document or a PDF to a task in Discord.', 'Hear when a price drops, a page changes or a wallet moves.', 'Say yes or no when a worker wants to send something.', 'Open the menu in Telegram for four ready tasks, your last five, what needs your yes and your balance. Discord has /waiting and /balance.']} /><List t="What to know" x={['In Telegram the bot answers in its own chat only, so nobody in a group can use your account.', 'Builder, films and big tasks cost more, so you start them where you see the full price: on Worvane, or by naming the worker in Discord.', 'Disconnect either one on the Apps page. We then delete its number from your account.', 'The answers above are from real tasks of December 24, 2026, shown here as a chat.']} /></div></section>
      <div className="bt"><End free={free} more="from the bus" to={APPS} label="Connect a chat">Send a task</End></div></div>
  </Page>;
}
