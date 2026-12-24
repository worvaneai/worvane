'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { WORKERS } from '@/lib/workers';
import { Ic, Mark, P, api } from './bits';
import { NAV } from './Bar';
import { HOUSE_CSS, House } from './House';
import { Seal } from './Seal';

// Only loaded once somebody presses the button.
const Connect = dynamic(() => import('./Connect').then((m) => m.Connect), { ssr: false });

/** What all public pages share: the look, the menu, the foot and the last picture. */
export const SITE_CSS = `
html{scroll-behavior:smooth;scroll-padding-top:64px}body{margin:0}
.fr{--bg:#12151B;--tx:#F1F1EF;--mu:#A9AFBA;--ln:rgba(255,255,255,.16);--pan:#1B1F27;font-family:Schib,system-ui,sans-serif;font-size:17px;line-height:1.45;letter-spacing:-.006em;color:var(--tx);background:var(--bg);overflow:clip;-webkit-font-smoothing:antialiased}
.fr .day,.fr.day{--bg:#F2F4F4;--tx:#1A1F28;--mu:#59616F;--ln:rgba(20,26,36,.17);--pan:#fff;color:var(--tx);background-color:var(--bg)}
.fr *{box-sizing:border-box}.fr p,.fr h1,.fr h2,.fr h3,.fr ul,.fr ol,.fr dl,.fr dd{margin:0;padding:0}.fr ul,.fr ol{list-style:none}.fr a{color:inherit;text-decoration:none}.fr button,.fr input{font:inherit;color:inherit;letter-spacing:inherit}.fr p{text-wrap:pretty}
.fr :focus-visible{outline:2px solid #F0B48C;outline-offset:3px}.day :focus-visible{outline-color:#A4552A}
.fr h1,.fr h2,.fr h3{font-weight:500;text-wrap:balance}
.fr h1{font-size:clamp(43px,6.7vw,106px);line-height:.98;letter-spacing:-.052em}.fr h2{font-size:clamp(36px,4.7vw,74px);line-height:1;letter-spacing:-.048em}.fr h3{font-size:clamp(22px,2vw,31px);line-height:1.12;letter-spacing:-.034em}
.fr h1 .it,.fr h2 .it{letter-spacing:-.04em;font-size:1.05em;padding-right:.06em}
.mu{color:var(--mu)}.lead{font-size:clamp(17px,1.4vw,21px);line-height:1.42;color:var(--mu);max-width:500px;text-wrap:pretty}
.rl1{max-width:1288px;margin-inline:auto;border-inline:1px solid var(--ln)}.fr ol.rl1,.fr ul.rl1{margin-inline:auto}.bd1{border-block:1px solid var(--ln)}.bt{border-top:1px solid var(--ln)}.fr .pd{padding-inline:32px}
.ttl{padding:clamp(84px,9.5vw,144px) 32px clamp(38px,4.2vw,64px)}
.tp{position:sticky;top:0;z-index:30;background:var(--bg);color:var(--tx);border-bottom:1px solid var(--ln);transition:transform .3s}.tp[data-hid=true]:not(:focus-within){transform:translateY(-101%)}
.tp>div:first-child{display:grid;grid-template-columns:1fr auto 1fr;height:64px;align-items:stretch;padding-left:32px;font-size:16px}.tp .lg{display:inline-flex;align-items:center;gap:11px;font-size:20px;font-weight:600;letter-spacing:-.03em;justify-self:start}
.tp nav{display:flex}.tp nav>a,.tp nav>button{display:flex;align-items:center;gap:8px;padding:0 18px;position:relative;border:0;background:none;cursor:pointer}.tp nav svg{transition:transform .25s}.tp nav [aria-expanded=true] svg{transform:rotate(180deg)}.tp nav>*::after{content:'';position:absolute;left:18px;right:18px;bottom:-1px;height:2px;background:currentColor;transform:scaleX(0);transform-origin:0 0;transition:transform .3s cubic-bezier(.2,.7,.2,1)}.tp nav>[aria-current=page]::after,.tp nav>[aria-expanded=true]::after{transform:none}
.tp .en{justify-self:end;display:flex}.tp .en>*{display:flex;align-items:center;padding:0 24px;border:0;border-left:1px solid var(--ln);background:none;cursor:pointer;white-space:nowrap}.tp .cta{background:#F0B48C;color:#1D130C!important;font-weight:600;transition:background .25s}.mb{display:none!important}
.mg{position:absolute;left:0;right:0;top:64px;background:var(--bg);border-bottom:1px solid var(--ln);box-shadow:0 40px 60px -30px rgba(0,0,0,.45);animation:dn .26s cubic-bezier(.2,.7,.2,1)}.mg ul{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.mg li{border-left:1px solid var(--ln)}.mg li:nth-child(4n+1){border-left:0}.mg li:nth-child(n+5){border-top:1px solid var(--ln)}.mg li a{display:grid;grid-template-columns:34px minmax(0,1fr);grid-template-rows:auto 1fr;gap:4px 16px;height:100%;padding:24px 28px 26px 32px;transition:background .2s}.mg li a>:first-child{grid-row:1/3;margin-top:2px}.mg b{display:flex;justify-content:space-between;gap:10px;font-weight:500;font-size:20px;letter-spacing:-.03em;line-height:1.2}.mg b i{font-style:normal;font-weight:400;font-size:16px;letter-spacing:0;color:var(--mu)}.mg small{font-size:16px;line-height:1.36;color:var(--mu)}.mg .all{display:flex;justify-content:space-between;align-items:center;gap:20px;min-height:60px;padding:0 32px;border-top:1px solid var(--ln)}
.shb{position:fixed;inset:0;border:0;background:rgba(8,10,14,.6);z-index:25;padding:0}.sh{position:absolute;left:0;right:0;top:64px;background:var(--bg);border-bottom:1px solid var(--ln);animation:dn .28s cubic-bezier(.2,.7,.2,1)}@keyframes dn{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0)}}.sh{max-height:calc(100dvh - 64px);overflow-y:auto}.sh>a,.sh>button{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:60px;padding:0 20px;font-size:25px;letter-spacing:-.036em;font-weight:500;border:0;border-bottom:1px solid var(--ln);background:none;text-align:left;cursor:pointer}.sh>button.cw1{background:#F0B48C;color:#1D130C;font-size:19px;font-weight:600;letter-spacing:-.012em;border:0}
.pl{display:inline-flex;align-items:center;justify-content:center;height:52px;padding:0 24px;border:0;border-radius:4px;background:#F0B48C;color:#1D130C!important;font-weight:600!important;letter-spacing:-.012em;cursor:pointer;white-space:nowrap;transition:background .25s,box-shadow .35s,transform .1s;touch-action:manipulation}.pl:active{transform:translateY(1px)}
.pl.o{background:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);color:var(--tx)!important;font-weight:500!important}.pl.dk{background:#1A1F28;color:#fff!important}.pl.gy{background:none;box-shadow:inset 0 0 0 1px var(--ln);color:var(--tx)!important;font-weight:500!important}
@media (hover:hover){.pl:not(.o):not(.dk):not(.gy):hover{background:#FFD9BC;box-shadow:0 0 44px 2px rgba(240,180,140,.5)}.pl.o:hover{background:rgba(255,255,255,.1)}.pl.gy:hover{background:rgba(20,26,36,.06)}.pl.dk:hover{background:#2C333E}.tp .cta:hover{background:#FFD9BC}.tp nav>*:hover::after{transform:none}.mg li a:hover,.mg .all a:hover{background:color-mix(in srgb,var(--tx) 5%,transparent)}.tp .li:hover{background:color-mix(in srgb,var(--tx) 6%,transparent)}.lk a:hover{text-decoration:underline;text-underline-offset:4px}}
.ask1{display:flex;align-items:center;max-width:620px;height:62px;border-radius:4px;background:rgba(18,21,27,.86);color:#F1F1EF;box-shadow:inset 0 0 0 1px rgba(255,255,255,.32);padding:5px 5px 5px 20px;transition:box-shadow .25s}.ask1:focus-within{box-shadow:inset 0 0 0 1px #F0B48C,0 0 60px rgba(240,180,140,.28)}.fr .ask1 input{flex:1;min-width:0;height:100%;border:0;background:none;outline:none;color:#F1F1EF}.ask1 input::placeholder{color:#B4BAC4;opacity:1}
.u1{text-decoration:underline!important;text-underline-offset:5px;text-decoration-thickness:1px;text-decoration-color:color-mix(in srgb,currentColor 42%,transparent)}
.g2,.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.two{border-top:1px solid var(--ln)}.g2>*,.two>*{padding:clamp(28px,3.4vw,52px) 32px;min-width:0}.g2>*+*,.two>*+*{border-left:1px solid var(--ln)}
.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.g3>div{padding:28px 32px 40px;border-right:1px solid var(--ln);border-bottom:1px solid var(--ln)}.g3>div:nth-child(3n){border-right:0}.g3>div:nth-last-child(-n+3){border-bottom:0}.g3 p{color:var(--mu);margin-top:10px}
.ls li{border-top:1px solid var(--ln);padding:15px 0}.ls{margin-top:24px!important}.ls li:last-child{padding-bottom:0}
.hdx{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:20px 48px;align-items:end;padding:clamp(72px,8vw,120px) 32px clamp(32px,3.6vw,52px)}.fr .q1{font-size:clamp(28px,3.3vw,52px);line-height:1.08;letter-spacing:-.03em;font-weight:360;max-width:17em;color:var(--tx)}.st1{display:flex;gap:34px;white-space:nowrap}.st1 b{display:block;font-weight:500;font-size:clamp(24px,2.2vw,32px);letter-spacing:-.04em;line-height:1.1}.st1 span{color:var(--mu);font-size:16px}
.tr1 a{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:24px;align-items:center;border-top:1px solid var(--ln);padding:20px 32px;font-size:clamp(20px,1.9vw,28px);line-height:1.2;letter-spacing:-.034em;transition:padding .3s cubic-bezier(.2,.7,.2,1),background .3s}.tr1 span{font-size:16px;color:var(--mu);letter-spacing:0;white-space:nowrap}@media (hover:hover){.tr1 a:hover{padding-left:46px;background:color-mix(in srgb,var(--tx) 5%,transparent)}}
.nx{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-top:1px solid var(--ln)}.nx a{min-width:0;font-weight:500}.nx a+a{border-left:1px solid var(--ln)}.nx a>span{display:block;padding:14px 12px 18px;font-size:clamp(14px,1.18vw,17px);white-space:nowrap}
.paper{background:#fff;color:#1A1F28;line-height:1.55}.raw{width:100%;border-collapse:collapse;font-size:16px}.raw td,.raw th{text-align:left;padding:9px 10px 9px 0;border-top:1px solid var(--ln);font-weight:400}.raw th{color:var(--mu);border:0}.raw mark{background:#F6D3B8;color:#6B2A08;border-radius:2px;padding:1px 5px;margin-left:-5px;white-space:pre}
.rgw{container-type:inline-size}@container (max-width:600px){.rgw .rg{grid-template-columns:minmax(0,1fr);gap:5px}.rgw .tk1{margin-bottom:14px;height:26px!important}.rgw .tk1 b{display:none}.rgw .rg>div>span:first-child{display:flex;justify-content:space-between;gap:12px}.rgw .rg em{display:inline!important;white-space:nowrap}}.rg em{display:none;font-style:normal}.rg{display:grid;grid-template-columns:190px minmax(0,1fr);gap:14px 28px;align-items:center}.rg .tk1{position:relative;height:44px;background:rgba(20,26,36,.06)}.rg .tk1 i{position:absolute;top:0;bottom:0;background:var(--wc);border-left:2px solid #1A1F28;border-right:2px solid #1A1F28;display:block}.rg .tk1 b{position:absolute;top:50%;transform:translateY(-50%);font-weight:500;white-space:nowrap}
.apv{background:#2B2622;border-radius:4px;padding:24px 26px;color:#F1F1EF;max-width:520px}.apv dl{display:grid;grid-template-columns:auto 1fr;gap:4px 18px;margin:18px 0 20px!important;color:#DCCFC5}.apv dd{color:#F1F1EF}
.ac li{border-top:1px solid var(--ln)}.ac button{display:flex;width:100%;min-height:56px;align-items:center;padding:0 32px;border:0;background:transparent;text-align:left;cursor:pointer;color:var(--mu);font-weight:500}.ac [data-on=true]>button{color:var(--tx)}.ac{overflow-anchor:none}.ac .bd{display:grid;grid-template-rows:0fr;transition:grid-template-rows .35s}.ac .bd>div{overflow:hidden;min-width:0}.ac .bd>div>p{color:var(--mu);padding:0 32px 24px;max-width:520px}.ac [data-on=false] .bd{visibility:hidden}.ac [data-on=true] .bd{grid-template-rows:1fr}.bx{display:none}
@keyframes fd{from{opacity:0}}.rw{display:grid;border-top:1px solid var(--ln);align-items:center;min-height:62px;column-gap:16px}.rw.f{grid-template-columns:120px 90px 220px 1fr}.rw.a{grid-template-columns:150px 190px 1fr;min-height:70px}.rw.n{grid-template-columns:90px 1fr;min-height:72px}.rw.hd{border:0;min-height:34px;font-size:15px;color:var(--mu)}.rw .m{color:var(--mu)}.rw.b1{font-weight:600}
.own{position:absolute;z-index:1;left:44px;top:72px;right:-2px;bottom:-2px;background:#fff;color:#1A1F28;border-radius:4px 0 0 0;padding:22px 28px;box-shadow:0 22px 60px -8px rgba(0,0,0,.5);animation:fd .4s}.oh{font-size:24px;letter-spacing:-.034em;font-weight:500;margin-bottom:14px!important}
.tall{position:relative;min-height:560px;overflow:hidden;background:#12151B url(/h/study.webp) 12% 50%/auto 135%;background-blend-mode:screen}
.scr{position:relative;height:640px;overflow:hidden;background:#12151B url(/h/office.webp) 50% 40%/cover;background-blend-mode:screen}
.scr .win{position:absolute;left:50%;top:86px;width:min(780px,86%);transform:translateX(-50%);background:#fff;color:#1A1F28;border-radius:4px 4px 0 0;box-shadow:0 40px 90px rgba(0,0,0,.7);height:640px;outline:3px solid transparent;transition:outline-color .25s}.scr .win[data-m=true]{outline-color:#F0B48C}
.scr .br{display:flex;align-items:center;justify-content:space-between;height:60px;padding:0 8px 0 24px;border-bottom:1px solid #E2E5E9;color:#59616F;font-size:16px}
.fl{display:block;color:#59616F;font-size:16px;margin-top:22px}.fr .fl input{display:block;width:100%;margin-top:7px;height:56px;border:0;background:#fff;border-radius:4px;box-shadow:inset 0 0 0 1px #CFD4DB;padding:0 18px;color:#1A1F28;font-size:19px;text-overflow:ellipsis}.fl[data-n=true] input,.fl input:not(:read-only):focus{outline:none!important;box-shadow:inset 0 0 0 2px #3E5F8E}
.mor{position:relative;isolation:isolate;overflow:hidden;color:#1A1F28;text-align:center;background:linear-gradient(#F2F4F4 0,#F6E9DF 26%,#F3D9C6 52%,#E9E6E4 78%,#F2F4F4)}.mor .mtx{position:relative;z-index:2;padding:clamp(96px,11vw,170px) 24px 0}.mor .hw{margin-top:-6vw}.mor .ht{margin-top:16px}.fr .mor h2{font-size:clamp(44px,6.7vw,106px)}
.ft{border-top:1px solid var(--ln)}.ft .cl{display:grid;grid-template-columns:1.5fr repeat(4,1fr)}.bo img{width:24px;height:24px;border-radius:4px;margin-right:10px}.bo i{width:24px;height:24px;margin-right:10px;display:grid;place-items:center}.ft .cl>div{padding:34px 32px 44px}.ft .cl>div+div{border-left:1px solid var(--ln)}.lk{display:grid;align-content:start;font-size:16px}.lk>*{min-height:34px;display:flex;align-items:center}.lk span{color:var(--mu)}.ft .bs{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 24px;padding:20px 32px 26px;font-size:16px;color:var(--mu)}
@media (min-width:901px) and (max-width:1180px){.rw.f{grid-template-columns:90px 60px 1fr}.rw.f>:nth-child(4),.rw.a>:nth-child(3){display:none}.rw.a{grid-template-columns:120px 1fr}}
@media (max-width:900px){.rl1{border-inline:0}.fr .pd{padding-inline:20px}.ttl{padding:84px 20px 34px}
.tp>div:first-child{grid-template-columns:1fr auto;padding-left:20px}.tp nav,.tp .li,.mg{display:none!important}.tp .en>*{padding:0 18px}.fr .mb{display:grid!important;place-items:center;width:64px;padding:0!important;border:0;border-left:1px solid var(--ln);background:none;cursor:pointer}
.g2,.two{grid-template-columns:minmax(0,1fr)}.g2>*,.two>*{padding:30px 20px 34px}.g2>*+*,.two>*+*{border-left:0;border-top:1px solid var(--ln)}.g3{grid-template-columns:minmax(0,1fr)}.fr .g3>div{padding:22px 20px 26px;border-right:0;border-bottom:1px solid var(--ln)}.fr .g3>div:last-child{border-bottom:0}
.hdx{grid-template-columns:minmax(0,1fr);padding:72px 20px 30px}.st1{gap:26px}.tr1 a{grid-template-columns:minmax(0,1fr);padding:19px 20px}.tr1 span{display:none}
.nx{grid-template-columns:repeat(2,minmax(0,1fr))}.nx a:last-child{grid-column:1/-1}.nx a>span{font-size:17px}.nx a:nth-child(odd){border-left:0}.nx a:nth-child(n+3){border-top:1px solid var(--ln)}.raw{font-size:15px}.raw td,.raw th{padding-right:6px}
.ac button{padding:0 20px}.ac .bd{transition:none}.ac .bd>div>p{padding:0 20px 22px}.bx{display:block;background:var(--pan);padding:22px 20px 12px;margin:0 0 20px}.rw{column-gap:12px;min-height:54px}.rw.f{grid-template-columns:78px 52px 1fr}.rw.f>:nth-child(4),.rw.a>:nth-child(3){display:none}.rw.a{grid-template-columns:96px 1fr;min-height:54px}.rw.n{grid-template-columns:52px 1fr;min-height:62px;padding:8px 0}
.own{left:22px;top:36px;padding:18px 20px}.tall{min-height:440px}.scr{height:560px}.scr .win{top:44px;width:calc(100% - 32px)}.scr .br .u{display:none}
.ft .cl{grid-template-columns:1fr 1fr}.ft .cl>div{padding:26px 20px 28px;border-top:1px solid var(--ln)}.ft .cl>div:first-child{grid-column:1/-1;border:0}.ft .cl>div:nth-child(2){border-left:0;grid-row:span 2}.ft .cl>div:last-child{grid-column:1/-1}.bo{grid-template-columns:1fr 1fr}.bo>span:first-child{grid-column:1/-1}.lk>*{min-height:44px}.ft .bs{padding:18px 20px 26px;border-top:1px solid var(--ln)}}
@media (prefers-reduced-motion:reduce){.fr *,.fr *::before,.fr *::after{transition:none!important}.sh{animation:none}html{scroll-behavior:auto}}
`;
/** Which worker fits what was typed. It can still be changed before the task starts. */
export const guess = (t) => (/\b(web ?site|web ?page|landing page|one-page|web app|(page|site|app) (for|about) (my|our|a|the)|portfolio|calculator|quiz|game|build (me )?an? app)\b/i.test(t) && !/\b(compare|find|which|best|tell me|watch)\b/i.test(t) ? 'builder' : /\b(video|picture|photo|image|poster|illustration)\b/i.test(t) && !/\b(compare|find|which|best|tell me)\b/i.test(t) ? 'studio' : /\b(tell me when|let me know|watch|alert|notify)\b/i.test(t) ? 'monitor' : /\b0x[0-9a-f]{40,64}\b|\b(tokens?|memecoin|holders?|rug ?pull|honeypot|on-?chain|smart contract|robinhood chain|wallet)\b/i.test(t) ? 'chain' : /\btell me\b/i.test(t) ? 'monitor' : /\b(sheet|chart|csv|excel|spreadsheet)\b/i.test(t) ? 'analyst' : /\b(calendar|meeting|invite|schedule|notion|github)\b/i.test(t) ? 'assistant' : /\b(write|rewrite|draft|notes|letter)\b/i.test(t) ? 'writer' : 'researcher');


/** Whether a request has work for several workers: a page or pictures, and something more. */
export const crew = (t) => { const has = [/\b(web ?site|site|landing page|web ?page|a page)\b/i, /\b(video|film|clip|pictures?|photos?|images?|posters?|illustrations?)\b/i, /\b(write|words|text|copy|names?|story|posts?)\b/i, /\b(find|research|compare|competitors?|what others|who else)\b/i].map((x) => x.test(t)); return (has[0] || has[1]) && has.filter(Boolean).length > 1 && (has.filter(Boolean).length > 2 || /,|\band\b/i.test(t)); };

/** Keeps a task that was typed on a public page until the person is in the dashboard. */
export function useStart() {
  const go = useRouter();
  return (text, w) => { const t = text.trim(); if (t || w) try { sessionStorage.setItem('ask', JSON.stringify({ w: w ?? (crew(t) ? 'team' : guess(t)), text: t })); } catch {} go.push('/app'); };
}
/** Workers in the order they are shown, and the addresses of their pages. */
export const ORDER = ['researcher', 'builder', 'studio', 'chain', 'analyst', 'monitor', 'assistant', 'writer'];
export const PATH = { researcher: 'researcher', builder: 'builder', studio: 'studio', chain: 'chain-analyst', analyst: 'data-analyst', monitor: 'web-monitor', assistant: 'assistant', writer: 'writer' };
export const PRICE = { researcher: 'a task', builder: 'a site', studio: 'and up', chain: 'a task', analyst: 'a task', monitor: 'a day', assistant: 'a task', writer: 'a task' };
export const usd = (m) => '$' + (m / 1e6).toFixed(2);

export function useNarrow() {
  const [m, setM] = useState(false);
  useEffect(() => { const q = matchMedia('(max-width:900px)'), f = () => setM(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  return m;
}
/** What stands in the menu. An entry with a list opens it below the menu. */
const MENU = [['/workers', 'Workers', 'workers'], ['/launch', 'Launch'], [null, 'Onchain', [['/receipts', 'Receipts', 'Every finished job gets a number, and its page goes on Robinhood Chain.', 'M6 3.500h12v17l-2.400-1.800-2.400 1.800-2.400-1.800-2.400 1.800L6 20.500zM9.500 8.500h5M9.500 12.500h5'], ['/agents', 'For agents', 'Your own agent hires a worker and pays with USDG over x402. No account.', 'M8.500 8L4.500 12l4 4M15.500 8l4 4-4 4M13.300 6.500l-2.600 11'], ['/app/balance', 'Add money', 'USDG on Robinhood Chain first. ETH, SOL, USDC and USDT too.', P.pay], ['/stats', 'Stats', 'What the workers finished, how long it took, and what went back.', 'M5 20V11M12 20V4M19 20v-6M3 20h18']]], ['/pricing', 'Pricing'], [null, 'Learn', [['/how-it-works', 'How it works', 'From a sentence to finished work, step by step.', P.tasks], ['/help', 'Help', 'Answers, and a form that reaches us.', P.help], ['/app', 'The dashboard', 'Look around first. Nothing to sign.', P.apps], ['/terms', 'Terms', 'What you can expect from us, and we from you.', P.file]]]];
const Down = () => <svg width="11" height="7" viewBox="0 0 11 7" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M1 1l4.500 4.500L10 1" /></svg>;
/** The menu. It steps aside while the reader goes down, and comes back on the way up. */
export function Top({ signedIn, at }) {
  const go = useRouter(), [menu, setMenu] = useState(false), [hid, setHid] = useState(false), [open, setOpen] = useState(null), [wal, setWal] = useState(0), t = useRef(0);
  useEffect(() => { let y = scrollY; const f = () => { const n = scrollY; if (Math.abs(n - y) > 5) { setHid(n > y && n > 500); if (n > y) setOpen(null); y = n; } }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useEffect(() => { if (!menu && !open) return; const f = (e) => { if (e.key === 'Escape') { setMenu(false); setOpen(null); } }, g = () => (innerWidth > 900 ? setMenu(false) : setOpen(null)); addEventListener('keydown', f); addEventListener('resize', g); return () => { removeEventListener('keydown', f); removeEventListener('resize', g); }; }, [menu, open]);
  const shut = () => { setMenu(false); setOpen(null); }, list = MENU.find((m) => m[1] === open)?.[2];
  // With a mouse the lists open by themselves, with a short wait so that passing over them does nothing.
  const over = (n, ms) => (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(t.current); t.current = setTimeout(setOpen, ms, n); };
  const wallet = () => { shut(); setWal(1); };
  return <>{(menu || open) && <button className="shb" aria-label="Close menu" tabIndex={-1} onClick={shut} />}
    <header className="tp" data-hid={hid && !menu && !open} onPointerLeave={over(null, 220)}><div><Link className="lg" href="/"><Mark size={23} color="currentColor" />Worvane</Link>
      <nav aria-label="Main">{MENU.map(([h, n, l]) => l ? <button key={n} aria-expanded={open === n} aria-current={(h ?? '') === at || (Array.isArray(l) && l.some((x) => x[0] === at)) ? 'page' : undefined} onPointerEnter={over(n, 90)} onClick={(e) => { clearTimeout(t.current); setOpen(open === n && !(e.nativeEvent.pointerType === 'mouse') ? null : n); }}>{n}<Down /></button> : <Link key={n} href={h} onPointerEnter={over(null, 90)} aria-current={at === h ? 'page' : undefined}>{n}</Link>)}</nav>
      <div className="en">{!signedIn && <button className="li" onClick={wallet}>Connect wallet</button>}<Link className="cta" href="/app">Dashboard</Link><button className="mb" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={menu ? 'M5 5l14 14M19 5L5 19' : 'M3 8.500h18M3 15.500h18'} /></svg></button></div></div>
      {list && <div className="mg" onPointerEnter={() => clearTimeout(t.current)}><div className="rl1" style={{ border: 0 }}>{list === 'workers' ? <><ul>{ORDER.map((id) => <li key={id}><Link href={'/workers/' + PATH[id]} onClick={shut}><Seal id={id} size={30} /><b>{WORKERS[id].name}<i>{usd(WORKERS[id].micros)}</i></b><small>{WORKERS[id].does}</small></Link></li>)}</ul><div className="all" style={{ padding: 0 }}><Link href="/workers" onClick={shut} style={{ flex: 1, padding: '18px 32px' }}>See all eight rooms</Link><Link href="/app?worker=team" onClick={shut} style={{ padding: '18px 32px', borderLeft: '1px solid var(--ln)' }}>Ask several at once</Link></div></>
        : <ul>{list.map(([h, n, s, d]) => <li key={h}><Link href={h} onClick={shut}><Ic d={d} size={28} w={1.4} /><b>{n}</b><small>{s}</small></Link></li>)}</ul>}</div></div>}
      {menu && <div className="sh">{NAV.map(([h, n]) => <Link key={h} href={h} onClick={shut} aria-current={at === h ? 'page' : undefined}>{n}</Link>)}{!signedIn && <button className="cw1" onClick={wallet}>Connect wallet<Ic d={P.pay} size={22} /></button>}</div>}</header>
    {wal > 0 && <Connect open={wal === 1} close={() => setWal(2)} terms use={async (w) => { const { walletSignIn } = await import('./wallets'); await walletSignIn(w, api); go.push('/app'); go.refresh(); }} />}</>;
}
const BUILT = [['Robinhood Chain', '/a/net-robinhood.svg', 'https://docs.robinhood.com/chain/'], ['USDG', '/a/usdg.svg', 'https://globaldollar.com/']], REC = 'M6 3.500h12v17l-2.400-1.800-2.400 1.800-2.400-1.800-2.400 1.800L6 20.500zM9.500 8.500h5M9.500 12.500h5', AGT = 'M8.500 8L4.500 12l4 4M15.500 8l4 4-4 4M13.300 6.500l-2.600 11';
export const Foot = () => <div className="day"><footer className="ft"><div className="rl1"><div className="cl"><div><span style={{ display: 'flex', gap: 11, alignItems: 'center', fontSize: 20, fontWeight: 600, letterSpacing: '-.03em' }}><Mark size={23} color="currentColor" />Worvane</span><p className="mu" style={{ marginTop: 14, maxWidth: 270, fontSize: 16 }}>AI workers, hired by the task. No subscription, and the balance does not expire.</p></div>
  <div className="lk"><span>Workers</span>{ORDER.map((id) => <Link key={id} href={'/workers/' + PATH[id]}>{WORKERS[id].name}</Link>)}</div><div className="lk"><span>Worvane</span>{NAV.map(([h, n]) => <Link key={h} href={h}>{n}</Link>)}<Link href="/app">Dashboard</Link></div><div className="lk"><span>Legal</span><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/report">Report a site</Link></div><div className="lk bo"><span>Built on</span>{BUILT.map(([n, src, to]) => <a key={n} href={to} target="_blank" rel="noopener"><img src={src} alt="" />{n}</a>)}<Link href="/receipts"><i><Ic d={REC} size={21} /></i>Receipts</Link><Link href="/agents"><i><Ic d={AGT} size={21} /></i>x402 for agents</Link></div></div>
  <div className="bs bt"><span>© 2026 Worvane</span><a href="https://docs.robinhood.com/chain/" target="_blank" rel="noopener" style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--tx)' }}><img src="/a/net-robinhood.svg" alt="" width="22" height="22" style={{ borderRadius: 4 }} />Built on Robinhood Chain</a></div></div></footer></div>;
/** The morning at the end of a page: the same house by day. */
export const End = ({ free, children, more }) => <section className="mor"><div className="mtx"><h2>{children}<br /><span className="it">{more}</span></h2><Link className="pl dk" href="/app" style={{ height: 58, padding: '0 30px', marginTop: 34 }}>{free ? 'Start with $1 free' : 'Open the dashboard'}</Link></div><House day /></section>;
/** A public page: styles, menu, foot. */
export const Page = ({ signedIn, at, day, css = '', children }) => <div className={'fr' + (day ? ' day' : '')}><style dangerouslySetInnerHTML={{ __html: SITE_CSS + HOUSE_CSS + css }} /><Top signedIn={signedIn} at={at} /><main>{children}</main><Foot /></div>;

const FORM = ['Large room, 4th floor', 'Thursday, 2 pm to 4 pm', 'Dana, Marcus and Priya'];
const FROM = FORM.map((_, i) => FORM.slice(0, i).join('').length);
/** A worker fills in a form. The visitor can take the mouse. */
export function Screen() {
  const [k, setK] = useState(34);
  const [mine, setMine] = useState(false);
  const [own, setOwn] = useState({});
  const box = useRef(null), held = useRef(false);
  held.current = mine;
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let on = false;
    const o = new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { threshold: 0.3 });
    o.observe(box.current);
    const t = setInterval(() => on && !held.current && setK((x) => { if (x > 108) { setOwn({}); return 0; } return x + 1; }), 100);
    return () => { clearInterval(t); o.disconnect(); };
  }, []);
  const made = FORM.map((x, i) => x.slice(0, Math.max(0, k - FROM[i]))), now = made.findIndex((x, i) => x.length < FORM[i].length);
  return <div className="scr" ref={box}><div className="win" data-m={mine}><div className="br"><span className="u">rooms.example/book</span><span>{mine ? 'You have the mouse' : now < 0 ? 'Assistant is done' : 'Assistant is typing'}</span><button className="pl" style={{ height: 42, fontSize: 16, padding: '0 18px' }} onClick={() => setMine(!mine)}>{mine ? 'Hand back' : 'Take over'}</button></div>
    <div style={{ padding: 'clamp(24px,4vw,48px) clamp(20px,6vw,72px)' }}><p style={{ fontSize: 'clamp(23px,2.4vw,30px)', letterSpacing: '-.02em', fontWeight: 480 }}>Book a meeting room</p>{['Room', 'When', 'Who is coming'].map((l, i) => <label key={l} className="fl" data-n={i === now && !mine}>{l}<input value={own[i] ?? made[i]} readOnly={!mine} tabIndex={mine ? 0 : -1} autoComplete="off" maxLength={60} onChange={(e) => setOwn({ ...own, [i]: e.target.value })} /></label>)}</div></div></div>;
}


export const MORE = [['Your files and sign-ins stay', 'Switch on a cloud computer of your own. What you save there is still there tomorrow. It costs $0.12 an hour while it is on, plus $0.17 per processor hour at work.'], ['Claude Code and Codex are installed', 'Open one and sign in with your own account. Leave it working and come back later.'], ['Your apps, when you allow it', 'Calendar, Sheets, Notion and GitHub. Connect one, choose who may use it, and switch it off any time.'], ['Big jobs are split and finished', 'For $0.50 a large task is cut into parts and worked through for up to half an hour, even with the page closed.'], ['A worker of your own', 'Describe a job in plain words and choose what it may use. It is ready at once, for $0.08 a task.']];
export function Accordion({ items, at, set }) {
  const tap = useRef(null);
  // What was pressed stays under the finger when a taller part above it closes.
  useLayoutEffect(() => { if (!tap.current) return; const { el, y } = tap.current; tap.current = null; const d = el.getBoundingClientRect().top - y; if (innerWidth <= 900 && Math.abs(d) > 1) scrollBy({ top: d, behavior: 'instant' }); }, [at]);
  return <ul className="ac">{items.map(([t, d, r, x], i) => <li key={t} data-on={i === at}><button onClick={(e) => { tap.current = { el: e.currentTarget, y: e.currentTarget.getBoundingClientRect().top }; set(i === at && innerWidth <= 900 ? -1 : i); }} aria-expanded={i === at}><span>{t}</span>{r && <span>{r}</span>}</button><div className="bd"><div><p>{d}</p>{x && <div className="bx">{x}</div>}</div></div></li>)}</ul>;
}
