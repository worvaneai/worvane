'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { WORKERS } from '@/lib/workers';
import { Mark } from './bits';
import { Blades } from './Scene';
import { DEMO_CSS, Demo, Own } from './Demo';

/* The page is one night: it starts before dawn and ends in the morning, while the work gets done. */
const CSS = `
html{scroll-behavior:smooth}body{margin:0}
.fr{--bg:#12151B;--tx:#F1F1EF;--mu:#A9AFBA;--ln:rgba(255,255,255,.17);--pan:#1B1F27;font-family:Hanken,system-ui,sans-serif;font-size:18px;line-height:1.4;letter-spacing:.002em;color:var(--tx);background:var(--bg);overflow:clip;-webkit-font-smoothing:antialiased}
.fr .day{--bg:#F2F4F4;--tx:#1A1F28;--mu:#59616F;--ln:rgba(20,26,36,.17);--pan:#fff;color:var(--tx);background-color:var(--bg)}
.dawn{position:relative;margin-top:clamp(60px,7vw,110px);padding:clamp(70px,8vw,130px) 0;background:linear-gradient(#12151B,#1A2030 14%,#2A3449 32%,#3E4660 48%,#4E536C 56%,#B59B9E 63%,#D8BDB1 71%,#EADACF 80%,#F1ECE8 90%,#F2F4F4)}.dawn ol{position:relative;z-index:1;list-style:none;margin:0 auto;padding:0 24px;max-width:1072px;box-sizing:border-box}.dawn li{display:grid;grid-template-columns:minmax(0,.62fr) minmax(0,1fr);align-items:baseline;gap:32px;height:clamp(150px,15vw,210px);color:#F1F1EF}.dawn li:nth-child(n+4){color:#1A1F28}.dawn time{font-size:clamp(44px,6.6vw,96px);font-weight:440;letter-spacing:-.045em;line-height:1;font-variant-numeric:tabular-nums}.dawn li p{font-size:clamp(20px,2.1vw,30px);line-height:1.28;letter-spacing:-.014em;max-width:520px}.dawn::after{content:'';position:absolute;inset:0;background:url(/a/grain.png);opacity:.6;-webkit-mask-image:linear-gradient(transparent,#000 35%,#000 65%,transparent);mask-image:linear-gradient(transparent,#000 35%,#000 65%,transparent)}
.nv.hid:not(:focus-within){transform:translateY(-100%)}.nv{transition:background-color .25s,color .25s,transform .3s!important}
.dawn li:last-child{height:auto}.dawn+.day>.sec:first-child{padding-top:clamp(70px,8vw,120px)}
.lgs{position:relative;z-index:3;display:flex;flex-wrap:wrap;justify-content:center;gap:18px clamp(24px,3.4vw,52px);max-width:1072px;margin:clamp(48px,5vw,76px) auto 0;padding:0 24px;color:var(--mu)}.lgs span{display:inline-flex;align-items:center;gap:11px}.lgs i{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:#fff}
.own{position:absolute;z-index:1;left:44px;top:92px;right:-2px;bottom:-2px;background:#fff;color:#1A1F28;border-radius:14px 0 0 0;padding:22px 28px;box-shadow:0 22px 60px -8px rgba(38,48,66,.42);animation:fd .4s}.oh{font-size:24px;letter-spacing:-.015em;font-weight:480;margin-bottom:14px!important}
.fr *{box-sizing:border-box}.fr p,.fr h1,.fr h2,.fr h3,.fr ul,.fr dl,.fr dd{margin:0;padding:0}.fr ul{list-style:none}.fr a{color:inherit;text-decoration:none}.fr button,.fr input{font:inherit;color:inherit;letter-spacing:inherit}.fr p{text-wrap:pretty}
.fr :focus-visible{outline:2px solid #F0B48C;outline-offset:3px}
.fr h1,.fr h2,.fr h3{font-weight:480;text-wrap:balance}
.fr h1{font-size:clamp(50px,8.6vw,136px);line-height:.98;letter-spacing:-.042em}
.fr .big{font-size:clamp(34px,4vw,60px);line-height:1.08;letter-spacing:-.028em;text-align:center}
.fr .mid{font-size:clamp(28px,2.65vw,40px);line-height:1.14;letter-spacing:-.02em}
.fr .sm{font-size:clamp(23px,1.75vw,27px);line-height:1.2;letter-spacing:-.012em}
.mu{color:var(--mu)}
.w{max-width:1072px;margin-inline:auto;padding-inline:24px}
.nv{position:sticky;top:0;z-index:20;height:72px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding-inline:32px;font-size:16px;color:var(--tx);background:var(--bg);transition:background-color .25s,color .25s;margin-bottom:-72px}
.nv.up{background:transparent}
.nv ul{display:flex;gap:8px}.nv li a,.nv .li{display:flex;align-items:center;height:44px;padding:0 16px}.mb,.sh,.shb{display:none}
.pl{display:inline-flex;align-items:center;justify-content:center;height:52px;padding:0 24px;border:0;border-radius:99px;background:#F0B48C;color:#1D130C!important;font-weight:560!important;cursor:pointer;white-space:nowrap;transition:background .2s,opacity .15s;touch-action:manipulation}.pl:active{opacity:.75}
.pl.o{background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.26);color:var(--tx)!important;font-weight:480!important;}
@media (hover:hover){.nv li a:hover,.nv .li:hover,.lk a:hover{color:var(--mu)}.pl:not(.gy):hover{background:#F7C8A8}.pl.o:hover{background:rgba(255,255,255,.18)}.ac button:hover{color:var(--tx)}}.pl.gy{background:#E8EBEC}.pl.dk{background:#1A1F28;color:#fff!important}.pl.dk:hover{background:#2C333E!important}
.hero{--tx:#F1F1EF;--mu:#A9AFBA;color:#F1F1EF;position:relative;height:max(760px,100svh);max-height:1120px;text-align:center;background:#12151B}
.hero .im{position:absolute;inset:0;overflow:hidden}.hero .im::after{content:'';position:absolute;inset:auto 0 0;height:32%;background:linear-gradient(rgba(18,21,27,0),#12151B 92%)}.hero .im>div{position:absolute;left:50%;bottom:-25%;width:max(100%,calc(max(760px,100svh)*1.6364),1300px);max-width:none;aspect-ratio:2880/1760;transform:translateX(-50%);background:url(/a/night.webp) center/100% 100%}
.hero .tx{position:relative;padding:clamp(128px,17.5svh,205px) 20px 0}
.hero .sb{text-wrap:balance;font-size:clamp(18px,1.6vw,23px);line-height:1.32;margin-top:clamp(20px,2.6svh,30px)!important}
.go{display:flex;justify-content:center;gap:10px;margin-top:clamp(26px,3.8svh,42px)}
.go .in{display:flex;align-items:center;width:470px;height:60px;border-radius:99px;padding:0 4px 0 26px;background:rgba(22,26,34,.78);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)}.go input{flex:1;min-width:0;border:0;background:transparent;height:100%;outline:none}.go input::placeholder{color:#C6CAD2;opacity:1}.go .in:focus-within{box-shadow:inset 0 0 0 2px #F0B48C}.go .pl.o{height:60px}
.team{display:grid;grid-template-columns:minmax(0,470px) minmax(0,1fr);gap:clamp(56px,10vw,150px);padding:clamp(120px,14vw,210px) 0 0 max(24px,calc((100vw - 1140px)/2));align-items:center}
.ac{margin-top:clamp(40px,5vw,76px)!important}.ac li{border-top:1px solid var(--ln);position:relative}.ac li[data-on=true]{border-top-color:var(--tx)}.ac li[data-on=true]::before{content:'';position:absolute;left:-19px;top:21px;width:8px;height:8px;border-radius:50%;background:#F0B48C}
.ac button{display:flex;justify-content:space-between;width:100%;min-height:50px;align-items:center;padding:0;border:0;background:transparent;text-align:left;cursor:pointer;color:var(--mu);font-weight:480}.ac [data-on=true]>button{color:var(--tx)}.ac{overflow-anchor:none}
.ac .bd{display:grid;grid-template-rows:0fr;transition:grid-template-rows .35s}.ac .bd>div{overflow:hidden;min-width:0}.ac .bd>div>p{color:var(--mu);padding:0 12% 26px 0}.ac [data-on=false] .bd{visibility:hidden}.ac [data-on=true] .bd{grid-template-rows:1fr}.bx{display:none}
.pan{height:680px;border-radius:14px 0 0 14px;background:var(--pan);padding:44px 0 0 44px;overflow:hidden;position:relative;-webkit-mask-image:linear-gradient(90deg,#000 74%,transparent),linear-gradient(#000 78%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,#000 74%,transparent),linear-gradient(#000 78%,transparent);mask-composite:intersect}
.pan .ct{width:640px;animation:fd .5s}@keyframes fd{from{opacity:0}}
.ti{font-size:32px;letter-spacing:-.02em;font-weight:440;line-height:1.15}
.rw{display:grid;border-top:1px solid var(--ln);align-items:center;min-height:62px;column-gap:16px}.rw.f{grid-template-columns:120px 90px 220px 1fr}.rw.a{grid-template-columns:150px 190px 1fr;min-height:70px}.rw.n{grid-template-columns:90px 1fr;min-height:72px}.rw.hd{border:0;min-height:34px;font-size:15px;color:var(--mu)}.rw .m{color:var(--mu)}.rw.b1{font-weight:600}
.wat{margin-top:clamp(130px,14vw,220px)}
.scr{position:relative;height:610px;border-radius:14px;overflow:hidden;background:#333A45 url(/a/night.webp) 58% 44%/190%}
.scr .win{position:absolute;left:50%;top:86px;width:min(780px,86%);transform:translateX(-50%);background:#fff;color:#1A1F28;border-radius:12px 12px 0 0;box-shadow:0 40px 90px rgba(0,0,0,.55);height:620px;outline:3px solid transparent;transition:outline-color .25s}.scr .win[data-m=true]{outline-color:#F0B48C}
.scr .br{display:flex;align-items:center;justify-content:space-between;height:60px;padding:0 10px 0 24px;border-bottom:1px solid #E2E5E9;color:#59616F;font-size:16px}
.fl{display:block;color:#59616F;font-size:16px;margin-top:22px}.fr .fl input{display:block;width:100%;margin-top:7px;height:56px;border:0;background:#fff;border-radius:9px;box-shadow:inset 0 0 0 1px #CFD4DB;padding:0 18px;color:#1A1F28;font-size:19px;text-overflow:ellipsis}.fl[data-n=true] input,.fl input:not(:read-only):focus{outline:none!important;box-shadow:inset 0 0 0 2px #3E5F8E}
.cap{margin-top:16px!important}.cap b,.fr dt{display:block;font-weight:580;font-size:18px;color:var(--tx)}
.sec{padding-top:clamp(130px,14vw,220px)}
.gr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:50px 32px;margin-top:44px}
.sw{width:46px;height:44px;border:0;padding:0;background:none;cursor:pointer;display:flex;align-items:center}.sw i{display:block;width:46px;height:28px;border-radius:99px;background:#A9B1BB;position:relative;transition:background .2s}.sw i::after{content:'';position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s}.sw[aria-checked=true] i{background:#3E5F8E}.sw[aria-checked=true] i::after{transform:translateX(18px)}
#app{scroll-margin-top:92px}#workers,#price{scroll-margin-top:-40px}#watch{scroll-margin-top:130px}
.tl{position:relative;height:340px;border-radius:12px;overflow:hidden;color:#1A1F28}.tl::after,.tall::after{content:'';position:absolute;inset:0;background:url(/a/grain.png);pointer-events:none}
.fog{background:#DDE1E1}.blu{background:#C9D6DC}.slt{background:#2C333E;color:#F1F1EF}.snd{background:#E6D9CE}
.crd{position:absolute;z-index:1;background:#fff;border-radius:14px;box-shadow:0 22px 60px -8px rgba(38,48,66,.42)}
.spl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:32px;align-items:stretch}.tall{position:relative;height:600px;border-radius:12px;overflow:hidden;background:#CBD3DA url(/a/morning.webp) 72% 50%/auto 135%}.spl>div:last-child{display:flex;flex-direction:column;justify-content:space-between;padding-left:18px}
.nm{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px;margin-top:clamp(50px,6vw,90px)}.nm b{display:block;font-weight:440;font-size:clamp(38px,4.4vw,64px);letter-spacing:-.035em;line-height:1.05}.nm p{color:var(--mu);margin-top:8px}
.end{position:relative;margin-top:clamp(130px,14vw,220px);height:max(720px,92svh);max-height:1000px;color:#1A1F28;text-align:center;overflow:hidden;padding-top:clamp(90px,15svh,160px)}.end::before{content:'';position:absolute;inset:0 0 auto;height:240px;background:linear-gradient(#F2F4F4,rgba(242,244,244,0))}.end>*{position:relative}.end .im{position:absolute;inset:0}.end .im>div{position:absolute;left:50%;bottom:0;width:max(100%,calc(max(720px,92svh)*2.5043));aspect-ratio:2880/1150;transform:translateX(-50%);background:url(/a/morning.webp) center/100% 100%}.end::before{z-index:1}.end h2,.end h2+div{z-index:2}.end h2{font-size:clamp(44px,7vw,108px);line-height:1;letter-spacing:-.04em}
.ft{display:grid;grid-template-columns:1.6fr repeat(3,1fr);gap:32px;padding-block:64px 72px;font-size:16px}.lk{display:grid;align-content:start}.lk>*{min-height:36px;display:flex;align-items:center}.lk span{color:var(--mu)}
@media (min-width:901px) and (max-width:1180px){.pan{padding-left:32px}.pan .ct{width:calc(100% - 40px)}.rw.f{grid-template-columns:90px 60px 1fr}.rw.f>:nth-child(4),.rw.a>:nth-child(3){display:none}.rw.a{grid-template-columns:120px 1fr}}
@media (max-width:900px){.fr{font-size:17px}.nv{padding-inline:20px;grid-template-columns:1fr auto;height:66px;margin-bottom:-66px}.nv nav,.nv .li{display:none}.mb{display:grid;place-items:center;width:44px;height:44px;margin-right:-10px;padding:0;border:0;background:none;cursor:pointer}.sh{display:block;position:absolute;left:0;right:0;top:66px;background:var(--bg);border-top:1px solid var(--ln);padding:8px 20px 20px;box-shadow:0 30px 50px -20px rgba(0,0,0,.4)}.sh a{display:flex;align-items:center;min-height:56px;font-size:21px;border-bottom:1px solid var(--ln)}.sh a:last-child{border:0}.shb{display:block;position:fixed;inset:0;border:0;background:rgba(10,12,16,.45);z-index:19}.w{padding-inline:20px}
.hero{height:max(700px,100svh);max-height:900px}.hero .im>div{width:max(100%,calc(max(700px,100svh)*.78));aspect-ratio:1460/1640;bottom:-13%;background-image:url(/a/night-p.webp)}.hero .tx{padding-top:clamp(112px,15.5svh,150px)}.fr h1{font-size:clamp(42px,13.4vw,92px)}.hero br.d{display:none}
.go{flex-direction:column;align-items:center}.go .in{width:100%;max-width:440px}.go .pl.o{display:none}
.team{display:block;padding:120px 20px 0}.pan{display:none}.ac .bd{transition:none}.ac .bd>div>p{padding-right:0;padding-bottom:22px}.bx{display:block;background:var(--pan);border-radius:12px;padding:22px 20px 12px;margin-bottom:26px;font-size:16px}.bx .ti{font-size:23px}.rw{column-gap:12px;min-height:54px}.rw.f{grid-template-columns:78px 52px 1fr}.rw.f>:nth-child(4),.rw.a>:nth-child(3){display:none}.rw.a{grid-template-columns:96px 1fr;min-height:54px}.rw.n{grid-template-columns:52px 1fr;min-height:62px;padding:8px 0}.ac li[data-on=true]::before{left:-14px}.pan{height:540px;padding:28px 0 0 24px;-webkit-mask-image:linear-gradient(90deg,#000 86%,transparent),linear-gradient(#000 80%,transparent);mask-image:linear-gradient(90deg,#000 86%,transparent),linear-gradient(#000 80%,transparent)}.pan .ct{width:520px}.ti{font-size:27px}
.pr{display:grid;grid-template-columns:1fr 1fr;gap:30px 20px}.dawn li{grid-template-columns:minmax(0,1fr);gap:10px;align-content:start;height:178px}.dawn ol{padding:0 20px}.own{left:22px;top:36px;padding:18px 20px}.lgs{display:grid;grid-template-columns:repeat(3,auto);justify-content:space-between;gap:20px 10px;font-size:16px}.lgs span{flex-direction:column;gap:7px}#watch{scroll-margin-top:100px}.lk>*{min-height:44px}.scr{height:540px;margin-inline:-8px;background-size:auto 150%}.scr .win{top:44px;width:calc(100% - 32px)}.scr .br .u{display:none}
.gr{grid-template-columns:minmax(0,1fr);gap:42px}.spl{grid-template-columns:minmax(0,1fr)}.tall{height:440px}.spl>div:last-child{padding-left:0}.nm{grid-template-columns:1fr 1fr;row-gap:40px}.end{height:680px}.end .im>div{width:max(100%,652px);aspect-ratio:1200/1150;background-image:url(/a/morning-p.webp)}.end .im>div{width:max(100%,710px)}.ft{grid-template-columns:1fr 1fr}.ft>div:first-child{grid-column:1/-1}}
@media (max-width:520px){.hero .sb br{display:none}}
@media (prefers-reduced-motion:reduce){.pan .ct{animation:none}.nv,.ac .bd,.sw i,.sw i::after{transition:none}html{scroll-behavior:auto}}
`;
const usd = (m) => '$' + (m / 1e6).toFixed(2);
const ORDER = ['researcher', 'builder', 'studio', 'analyst', 'monitor', 'assistant', 'writer'];
const WHAT = {
  builder: 'Makes a website or a small web app from a few sentences, tries it on a computer and a phone, and gives you a link.', studio: 'Makes pictures, and videos of up to eight seconds with sound. You see the price of each before it starts.',
  researcher: 'Reads the sources, checks them against each other, and gives you one answer with the links.', analyst: 'Takes a messy sheet, fixes what is broken, tells you what it changed, and draws the chart.',
  monitor: 'Keeps an eye on a page, a coin or a wallet, and writes to you when something happens.', assistant: 'Works in your calendar, sheets, notes and code. Email comes later.', writer: 'Turns rough notes into a page that sounds like you, saved as a document.',
};
/** Which worker fits what was typed. It can still be changed before the task starts. */
const guess = (t) => (/\b(web ?site|web ?page|landing page|web app|portfolio|calculator|quiz|game|build (me )?an? app)\b/i.test(t) && !/\b(compare|find|which|best|tell me|watch)\b/i.test(t) ? 'builder' : /\b(video|picture|photo|image|poster|illustration)\b/i.test(t) && !/\b(compare|find|which|best|tell me)\b/i.test(t) ? 'studio' : /\b(tell me|let me know|watch|alert|notify)\b/i.test(t) ? 'monitor' : /\b(sheet|chart|csv|excel|spreadsheet)\b/i.test(t) ? 'analyst' : /\b(calendar|meeting|invite|schedule|notion|github)\b/i.test(t) ? 'assistant' : /\b(write|rewrite|draft|notes|letter)\b/i.test(t) ? 'writer' : 'researcher');

/** What Builder made, on two screens. */
const Loaf = (p) => <svg viewBox="0 0 220 130" aria-hidden="true" {...p}><path d="M14 92C6 48 44 16 110 16s104 32 96 76c-3 17-16 24-34 24H48c-18 0-31-7-34-24z" fill="#C98642" /><path d="M26 84C22 50 56 28 110 28s88 22 84 56c-2 12-12 15-26 15H52c-14 0-24-3-26-15z" fill="#DFA45F" /><path d="M58 88c4-24 14-39 28-48M100 90c2-26 10-42 22-52M142 88c0-22 6-36 16-44" fill="none" stroke="#FFF1DA" strokeWidth="7" strokeLinecap="round" /></svg>;
function Bakery({ small }) {
  const u = small ? .52 : 1, px = (n) => n * u;
  const page = (ph) => <div style={{ background: '#F7D35E', color: '#3A2012', height: '100%', position: 'relative', overflow: 'hidden', lineHeight: 1 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: ph ? `${px(16)}px ${px(14)}px 0` : `${px(20)}px ${px(26)}px 0`, fontSize: px(ph ? 13 : 16), fontWeight: 600 }}><span>Rye &amp; Corner</span>{!ph && <span style={{ fontWeight: 460 }}>Bread&ensp; Hours&ensp; Find us</span>}</div>
    <div style={{ fontSize: px(ph ? 40 : 84), fontWeight: 760, letterSpacing: '-.055em', lineHeight: .88, padding: ph ? `${px(24)}px ${px(14)}px` : `${px(38)}px ${px(26)}px` }}>Warm<br />at seven</div>
    <Loaf style={{ position: 'absolute', right: ph ? '-14%' : '-3%', bottom: ph ? '24%' : '-4%', width: ph ? '104%' : '56%' }} />
    <div style={{ position: 'absolute', left: px(ph ? 14 : 26), bottom: px(ph ? 16 : 24), background: '#3A2012', color: '#F7D35E', borderRadius: 4, padding: `${px(10)}px ${px(14)}px`, fontSize: px(ph ? 13 : 15), fontWeight: 600 }}>See today’s bread</div></div>;
  return <div aria-hidden="true" style={{ position: 'relative', height: small ? 214 : 400, marginTop: small ? 18 : 34, marginBottom: small ? 10 : 0 }}><div style={{ position: 'absolute', inset: small ? '0 34px 22px 0' : '0 158px 40px 0', borderRadius: small ? 8 : 12, overflow: 'hidden' }}>{page(false)}</div><div style={{ position: 'absolute', right: small ? 4 : 86, bottom: 0, width: small ? 88 : 168, height: small ? 176 : 336, borderRadius: small ? 13 : 24, overflow: 'hidden', border: `${small ? 4 : 7}px solid #12151B`, boxSizing: 'border-box' }}>{page(true)}</div></div>;
}
/** What Studio made: a frame of a video, in its player. */
const Boats = ({ small }) => <div aria-hidden="true" style={{ position: 'relative', marginTop: small ? 18 : 34, marginBottom: small ? 10 : 0, borderRadius: 12, overflow: 'hidden', aspectRatio: '16/9', maxWidth: small ? undefined : '89%' }}>
  <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" style={{ display: 'block', width: '100%', height: '100%' }}><defs><linearGradient id={small ? 'bw1' : 'bw'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#25465B" /><stop offset=".55" stopColor="#17303F" /><stop offset="1" stopColor="#0D1D29" /></linearGradient><radialGradient id={small ? 'bl1' : 'bl'} cx=".74" cy=".16" r=".62"><stop offset="0" stopColor="#F3B26F" stopOpacity=".85" /><stop offset=".45" stopColor="#D9844D" stopOpacity=".24" /><stop offset="1" stopColor="#D9844D" stopOpacity="0" /></radialGradient></defs>
    <rect width="640" height="360" fill={small ? 'url(#bw1)' : 'url(#bw)'} /><rect width="640" height="360" fill={small ? 'url(#bl1)' : 'url(#bl)'} />
    <path d="M0 0h640v40C520 66 400 40 250 78 150 104 60 96 0 122zM0 360v-40c120-6 220 22 350 4 110-15 200-54 290-40v76z" fill="#0B151E" opacity=".72" /><path d="M0 122c60-26 150-18 250-44C400 40 520 66 640 40M0 320c120-6 220 22 350 4 110-15 200-54 290-40" fill="none" stroke="#8FB0BF" strokeOpacity=".28" strokeWidth="2" />
    <g fill="none" stroke="#C9DEE6">{[[96, 176, 15], [286, 128, 11], [356, 262, 17], [560, 118, 12], [520, 236, 14], [196, 282, 10], [606, 190, 9], [30, 238, 12]].map(([x, y, r]) => <g key={x}><ellipse cx={x} cy={y} rx={r} ry={r * .42} strokeOpacity=".55" /><ellipse cx={x} cy={y} rx={r * 1.9} ry={r * .8} strokeOpacity=".22" /></g>)}</g>
    {[[402, 150, 1.25, -9], [214, 208, .92, 7], [478, 88, .6, -5], [92, 252, .55, 10]].map(([x, y, s, r]) => <g key={x} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><ellipse cx="4" cy="33" rx="62" ry="9" fill="#08131B" opacity=".5" /><path d="M-60 4L0 14 60 4 38 32h-76z" fill="#E9E2D2" /><path d="M0 14L60 4 38 32H2z" fill="#C9BEA8" /><path d="M-30 9L0-44 30 9 0 14z" fill="#F7F2E6" /><path d="M0-44L30 9 0 14z" fill="#D8CDB7" /></g>)}
    <g stroke="#DDEAF0" strokeLinecap="round" strokeWidth="1.3" strokeOpacity=".34">{Array.from({ length: 34 }, (_, i) => { const x = (i * 97) % 660, y = (i * 61) % 330, l = 15 + (i * 7) % 16; return <path key={i} d={`M${x} ${y}l${-l * .22} ${l}`} />; })}</g></svg>
  <div style={{ position: 'absolute', inset: 'auto 0 0', padding: small ? '30px 12px 10px' : '48px 20px 18px', background: 'linear-gradient(transparent,rgba(6,12,18,.82))', display: 'flex', alignItems: 'center', gap: small ? 10 : 14, color: '#fff', fontSize: small ? 13 : 15, fontVariantNumeric: 'tabular-nums' }}><svg width={small ? 15 : 19} viewBox="0 0 16 18" fill="#fff"><path d="M1 1l14 8-14 8z" /></svg><span style={{ flex: 1, height: 3, borderRadius: 3, background: 'linear-gradient(90deg,#F0B48C 38%,rgba(255,255,255,.3) 38%)' }} /><span>0:02 / 0:06</span></div></div>;

/** One finished result per worker. `small` is the version for a phone, where everything has to fit. */
function Panel({ w, small }) {
  const mu = { color: 'var(--mu)' }, gap = small ? 18 : 34;
  const head = (t, d) => <><p className="ti">{t}</p><p style={{ ...mu, padding: 0, marginTop: 8 }}>{d}</p></>;
  if (w === 'researcher') return <>{head('Chicago to Tokyo in March', 'March 12 fits best. Nonstop, one bag included.')}
    <div style={{ marginTop: gap }}><div className="rw f hd"><span>Leaves</span><span>Fare</span><span>Flight</span><span>Bag</span></div>{[['March 12', '$812', '13h 05m, nonstop', 'One'], ['March 14', '$867', '13h 20m, nonstop', 'None'], ['March 9', '$894', '13h 10m, nonstop', 'None'], ['March 10', '$738', '24h, one stop', 'One'], ['March 17', '$779', '19h, one stop', 'None']].map((r, i) => <div key={r[0]} className={i ? 'rw f' : 'rw f b1'}>{r.map((c, j) => <span key={j} className={i && j !== 1 ? 'm' : undefined}>{small && j === 2 ? c.replace(', nonstop', '') : c}</span>)}</div>)}</div></>;
  if (w === 'analyst') { const v = [5.1, 6.9, 5.95, 8, 7.6, 8.4, 9.6, 8.1], W = small ? 300 : 620, L = small ? 34 : 48, st = (W - L) / 8, bw = st * .63, H = small ? 170 : 320, y = (n) => H + 14 - (n / 10) * H; return <>{head('Sales by week', 'Week 7 was the best so far, at $9,600.')}
    <svg viewBox={`0 0 ${W} ${H + 44}`} style={{ display: 'block', width: '100%', maxWidth: small ? 460 : W, marginTop: gap }} aria-hidden="true">{[0, 5, 10].map((n) => <g key={n}><line x1={L} x2={W} y1={y(n)} y2={y(n)} stroke="var(--ln)" /><text x="0" y={y(n) + 5} fontSize={small ? 13 : 15} fill="var(--mu)">{n ? `$${n}k` : '$0'}</text></g>)}{v.map((n, i) => <g key={i}><rect x={L + i * st + (st - bw) / 2} y={y(n)} width={bw} height={y(0) - y(n)} rx={small ? 2 : 3} fill={i === 6 ? '#F0B48C' : '#6F86A6'} opacity={i === 2 ? .45 : 1} /><text x={L + (i + .5) * st} y={H + 38} fontSize={small ? 13 : 15} fill="var(--mu)" textAnchor="middle">{i + 1}</text></g>)}</svg><p style={{ ...mu, padding: '0 0 10px', marginTop: 12 }}>Week 3 was empty. I filled it with the median.</p></>; }
  if (w === 'monitor') { const line = 'M0 74H66V58H140V88H204V70H270V98H330V84H372V132H420V226H620'; return <>{head('It is $588 now, down from $742', 'You asked to hear about anything below $600.')}
    <div style={{ position: 'relative', height: small ? 170 : 330, marginTop: small ? 14 : 40 }} aria-hidden="true"><svg viewBox="0 0 620 330" preserveAspectRatio="none" style={{ display: 'block', width: '100%', height: '100%' }}><path d={line + 'V330H0Z'} fill="#6F86A6" opacity=".2" /><path d={line} fill="none" stroke="#A9BCD4" strokeWidth="2.5" vectorEffect="non-scaling-stroke" /><line x1="0" x2="620" y1="206" y2="206" stroke="#F0B48C" strokeDasharray="3 7" vectorEffect="non-scaling-stroke" /></svg><span style={{ position: 'absolute', left: 8, bottom: '39%', color: '#F0B48C', fontSize: small ? 14 : 16 }}>$600</span><i style={{ position: 'absolute', left: '67.7%', top: '68.5%', width: 12, height: 12, margin: -6, borderRadius: '50%', background: '#F0B48C' }} /></div><p style={{ ...mu, padding: '0 0 10px', marginTop: 14 }}>Seen at 02:10. One message sent to Telegram.</p></>; }
  if (w === 'assistant') return <>{head('Thursday has the most room', 'Found four openings of two hours or more.')}
    <div style={{ marginTop: gap }}>{[['Thursday', '2 pm to 5 pm', 'All clear'], ['Tuesday', '9 am to 11 am', 'Before a call'], ['Wednesday', '3 pm to 5 pm', 'End of the day'], ['Friday', '10 am to noon', 'Before lunch']].map((r, i) => <div key={r[0]} className={i ? 'rw a' : 'rw a b1'}>{r.map((c) => <span key={c} className={i ? 'm' : undefined}>{c}</span>)}</div>)}</div><p style={{ padding: '18px 0 10px', borderTop: '1px solid var(--ln)', color: 'var(--mu)' }}>Dana gets an invite for Thursday once you say yes.</p></>;
  if (w === 'builder') return <>{head('A page for a bakery', 'Tried on a computer and on a phone. Nothing is broken.')}<Bakery small={small} /></>;
  if (w === 'studio') return <>{head('Paper boats in the rain', 'Six seconds, with the sound of the street.')}<Boats small={small} /></>;
  return <><p className="ti">Week 51</p><p style={{ marginTop: 12, padding: 0, color: 'var(--tx)', fontSize: small ? 17 : 20, lineHeight: 1.45, maxWidth: 500 }}>Sales had their best week yet, and two things were finished that we had carried since October.</p><div style={{ marginTop: small ? 16 : 28 }}>{[['Done', 'The contract with Halden is ready to sign.'], ['Next', 'The photo shoot is on Tuesday, nine to one.'], ['Open', 'Who picks the final pictures.']].map(([a, b]) => <div key={a} className="rw n"><b style={{ fontWeight: 600 }}>{a}</b><span className="m">{b}</span></div>)}</div><p style={{ ...mu, padding: '14px 0 10px', borderTop: '1px solid var(--ln)' }}>Saved as a Word file. Nothing added that is not in your notes.</p></>;
}

const FORM = ['Large room, 4th floor', 'Thursday, 2 pm to 4 pm', 'Dana, Marcus and Priya'];
const FROM = FORM.map((_, i) => FORM.slice(0, i).join('').length);
function Screen() {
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

const NIGHT = [['23:41', 'You ask for a venue, then close the laptop.'], ['23:52', 'Researcher has read fourteen pages and has three that fit.'], ['02:10', 'Web Monitor sees the Tokyo fare drop to $588 and writes to you.'], ['05:30', 'Assistant finds an hour with Dana. It waits for your yes.'], ['07:00', 'You wake up. Everything is there.']];

const MORE = [['Your files and sign-ins stay', 'Switch on a cloud computer of your own. What you save there is still there tomorrow. It costs $0.12 an hour while it is on, plus $0.17 per processor hour at work.'], ['Claude Code and Codex are installed', 'Open one and sign in with your own account. Leave it working and come back later.'], ['Your apps, when you allow it', 'Calendar, Sheets, Notion and GitHub. Connect one, choose who may use it, and switch it off any time.'], ['A worker of your own', 'Describe a job in plain words and choose what it may use. It is ready at once, for $0.08 a task.']];
function Accordion({ items, at, set }) {
  const tap = useRef(null);
  // What was pressed stays under the finger when a taller part above it closes.
  useLayoutEffect(() => { if (!tap.current) return; const { el, y } = tap.current; tap.current = null; const d = el.getBoundingClientRect().top - y; if (innerWidth <= 900 && Math.abs(d) > 1) scrollBy({ top: d, behavior: 'instant' }); }, [at]);
  return <ul className="ac">{items.map(([t, d, r, x], i) => <li key={t} data-on={i === at}><button onClick={(e) => { tap.current = { el: e.currentTarget, y: e.currentTarget.getBoundingClientRect().top }; set(i === at && innerWidth <= 900 ? -1 : i); }} aria-expanded={i === at}><span>{t}</span>{r && <span>{r}</span>}</button><div className="bd"><div><p>{d}</p>{x && <div className="bx">{x}</div>}</div></div></li>)}</ul>;
}

function Times() {
  const [on, set] = useState([1, 1, 1, 0]);
  return [['Morning summary', 'Every day at 07:00'], ['Price watch', 'Every two hours'], ['Weekly report', 'Fridays at 16:00'], ['Rent search', 'Mondays at 09:00']].map(([a, b], i) => <div key={a} style={{ display: 'grid', gridTemplateColumns: '1fr 150px', alignItems: 'center', minHeight: 64, borderTop: i ? '1px solid #E2E5E9' : 0 }}><span style={{ lineHeight: 1.3 }}><span style={{ display: 'block', fontWeight: 560 }}>{a}</span><span style={{ color: '#59616F', fontSize: 16 }}>{on[i] ? b : 'Switched off'}</span></span><button className="sw" role="switch" aria-checked={!!on[i]} aria-label={a} onClick={() => set(on.map((v, j) => (j === i ? 1 - v : v)))}><i /></button></div>);
}

export function Front({ signedIn, free }) {
  const go = useRouter();
  const [at, setAt] = useState(0);
  const [more, setMore] = useState(0);
  const [text, setText] = useState('');
  const [day, setDay] = useState(false);
  const [up, setUp] = useState(true);
  const [hid, setHid] = useState(false);
  const [yes, setYes] = useState('');
  const [menu, setMenu] = useState(false);
  const turn = useRef(null);
  useEffect(() => {
    const f = () => { const { top, bottom, height } = turn.current.getBoundingClientRect(); setUp(scrollY < 40); setHid(top < 60 && bottom > 160); setDay(bottom < height * 0.42); };
    f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f);
    return () => { removeEventListener('scroll', f); removeEventListener('resize', f); };
  }, []);
  useEffect(() => { if (!menu) return; const f = (e) => e.key === 'Escape' && setMenu(false), g = () => innerWidth > 900 && setMenu(false); addEventListener('keydown', f); addEventListener('resize', g); return () => { removeEventListener('keydown', f); removeEventListener('resize', g); }; }, [menu]);
  const shut = () => setMenu(false);
  const door = signedIn ? '/app' : '/sign-in';
  const start = (e) => { e.preventDefault(); const t = text.trim(); if (t) try { sessionStorage.setItem('ask', JSON.stringify({ w: guess(t), text: t })); } catch {} go.push(door); };
  return <div className="fr"><style dangerouslySetInnerHTML={{ __html: CSS + DEMO_CSS }} />
    {menu && <button className="shb" aria-label="Close menu" tabIndex={-1} onClick={shut} />}
    <header className={'nv' + (up && !menu ? ' up' : '') + (hid && !menu ? ' hid' : '') + (day ? ' day' : '')}><Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 11, fontSize: 20, fontWeight: 560, letterSpacing: '-.01em', justifySelf: 'start', minHeight: 44 }}><Mark size={24} color="currentColor" />Worvane</Link>
      <nav aria-label="Main"><ul><li><a href="#workers">Workers</a></li><li><a href="#watch">How it works</a></li><li><a href="#price">Pricing</a></li><li><Link href="/help">Help</Link></li></ul></nav>
      <div style={{ justifySelf: 'end', display: 'flex', alignItems: 'center', gap: 10 }}>{!signedIn && <Link className="li" href="/sign-in">Sign in</Link>}<Link className="pl" href={door} style={{ height: 42, padding: '0 19px' }}>{signedIn ? 'Open Worvane' : 'Get started'}</Link><button className="mb" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d={menu ? 'M6 6l12 12M18 6L6 18' : 'M4 9h16M4 15.5h16'} /></svg></button></div>
      {menu && <div className="sh"><a href="#workers" onClick={shut}>Workers</a><a href="#watch" onClick={shut}>How it works</a><a href="#price" onClick={shut}>Pricing</a><Link href="/help" onClick={shut}>Help</Link>{!signedIn && <Link href="/sign-in" onClick={shut}>Sign in</Link>}</div>}</header>
    <main>
      <section className="hero"><div className="im" aria-hidden="true"><div><Blades at={[0, 0, 2880, 1760]} on="rl" /><Blades at={[1180, 120, 1460, 1640]} on="rp" /></div></div>
        <div className="tx"><h1>Hire AI workers<br />by the task</h1><p className="sb">You see the price before anything starts.<br /> They work on their own computers, day and night.</p>
          <form className="go" onSubmit={start}><div className="in"><input aria-label="Your task" placeholder="Describe a task" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} /><button className="pl" type="submit">{free ? 'Try one free' : 'Get started'}</button></div><a className="pl o" href="#app">See it work</a></form></div></section>

      <Demo />
      <div className="lgs">{[['googlecalendar', 'Calendar'], ['googlesheets', 'Sheets'], ['notion', 'Notion'], ['github', 'GitHub'], ['telegram', 'Telegram'], ['discord', 'Discord']].map(([i, n]) => <span key={n}><i><img src={`/a/${i}.svg`} alt="" width="23" height="23" /></i>{n}</span>)}</div>

      <section className="team" id="workers"><div><h2 className="sm">Seven workers are ready now.<br /><span className="mu">Each has a price, not a plan.</span></h2><Accordion items={ORDER.map((id) => [WORKERS[id].name, WHAT[id], (id === 'studio' ? 'from ' : '') + usd(WORKERS[id].micros) + (id === 'monitor' ? ' a day' : ''), <Panel key={id} w={id} small />])} at={at} set={setAt} /></div>
        <div className="pan"><div className="ct" key={at}><Panel w={ORDER[Math.max(0, at)]} /></div></div></section>

      <section className="w wat" id="watch"><h2 className="big">Watch every step,<br />or take the mouse</h2><p className="mu" style={{ textAlign: 'center', maxWidth: 560, margin: '22px auto 54px' }}>You see the worker’s screen live. Step in for a sign-in or a choice, then hand it back.</p><Screen /></section>

      <section className="dawn" ref={turn} aria-label="One night"><ol>{NIGHT.map(([t, p]) => <li key={t}><time>{t}</time><p>{p}</p></li>)}</ol></section>
      <div className="day">
      <section className="w sec"><div style={{ borderTop: '1px solid var(--ln)', paddingTop: 26 }}><h2 className="mid" style={{ maxWidth: 620 }}>Ask in the evening. Read the answer over coffee.</h2></div>
        <div className="gr">
          <div><div className="tl fog"><div className="crd" style={{ left: '50%', top: 48, transform: 'translateX(-50%)', width: 'min(380px,88%)', padding: 26, zIndex: 1 }}><div style={{ display: 'flex', gap: 12, alignItems: 'center', fontWeight: 580, fontSize: 19 }}><img src="/a/googlecalendar.svg" alt="" width="26" height="26" />{yes === 'y' ? 'Approved' : yes === 'n' ? 'Rejected' : 'Add this event?'}</div><p style={{ margin: '12px 0 18px', color: '#59616F', minHeight: 75 }}>{yes === 'y' ? 'It is in your calendar, and Dana has the invite.' : yes === 'n' ? 'Nothing was added, and nobody was told.' : 'Contract review, Thursday from 2 pm to 4 pm. Dana Reyes gets an invite.'}</p>
            {yes ? <button className="pl gy" style={{ height: 44 }} onClick={() => setYes('')}>Undo</button> : <div style={{ display: 'flex', gap: 8 }}><button className="pl" style={{ height: 44 }} onClick={() => setYes('y')}>Approve</button><button className="pl gy" style={{ height: 44 }} onClick={() => setYes('n')}>Reject</button></div>}</div></div>
            <p className="cap mu"><b>It asks before it acts</b>Reading and drafting it does alone. Sending, adding and changing wait until you have seen the exact words.</p></div>
          <div><div className="tl blu"><div className="crd" style={{ left: 44, top: 60, width: '110%', padding: '24px 26px', borderRadius: '22px 0 0 6px' }}><div style={{ display: 'flex', alignItems: 'center', gap: 11 }}><img src="/a/telegram.svg" alt="" width="26" height="26" /><span style={{ fontWeight: 580 }}>Worvane</span><span style={{ color: '#59616F', fontSize: 16 }}>02:10</span></div><p style={{ fontSize: 'clamp(21px,2vw,25px)', letterSpacing: '-.012em', lineHeight: 1.3, marginTop: 14, maxWidth: 'min(330px,64vw)' }}>Tokyo is $588 now, down from $742. You asked for anything below $600.</p></div></div>
            <p className="cap mu"><b>It writes to you first</b>Alerts, answers and approvals reach you in Telegram or Discord, only when something needs you.</p></div>
          <div><div className="tl slt"><div style={{ position: 'absolute', left: 'clamp(24px,6vw,44px)', top: 38, right: 0 }}><p style={{ fontSize: 24, letterSpacing: '-.015em', marginBottom: 18 }}>Five shops compared</p>{[['Prices and plans', 2], ['What buyers complain about', 2], ['Shipping and returns', 1], ['The report', 0]].map(([t, st]) => <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 16, minHeight: 56, borderTop: '1px solid rgba(255,255,255,.16)', color: st ? '#F1F1EF' : '#A9AFBA' }}><Mark size={22} done={st === 2} turn={st === 1} color={st === 1 ? '#F0B48C' : st ? '#F1F1EF' : '#7D8794'} />{t}</div>)}</div></div><p className="cap mu"><b>Big jobs are split and finished</b>For $0.50 a large task is cut into parts and worked through for up to half an hour, even with the page closed.</p></div>
          <div><div className="tl snd"><div className="crd" style={{ left: 40, top: 44, width: '105%', padding: '10px 0 60px 28px', borderRadius: '14px 0 0 0' }}><Times /></div></div>
            <p className="cap mu"><b>It keeps a schedule</b>Every morning, every Friday, or whenever something changes. Each run is paid from your balance.</p></div></div></section>

      <section className="w sec spl"><div className="tall" aria-hidden="true"><Own key={more} at={more} /></div><div><h2 className="sm" style={{ maxWidth: 380 }}>Room for longer work, <span className="mu">and for your own tools.</span></h2><Accordion items={MORE} at={more} set={setMore} /></div></section>

      <section className="w sec" id="price"><h2 className="big">No subscription.<br />Your balance does not expire.</h2>
        <div className="nm">{[['$5', 'is enough to start, in ETH, SOL, USDC or USDT'], [usd(WORKERS.researcher.micros), 'for a research task, computer and AI included'], ['$0.02', 'a day to watch a page, a coin or a wallet'], ['$0', 'in a month you do not use it']].map(([a, b]) => <div key={b}><b>{a}</b><p>{b}</p></div>)}</div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 60 }}>{['eth', 'sol', 'usdc', 'usdt'].map((c) => <img key={c} src={`/a/${c}.svg`} alt={c.toUpperCase()} width="34" height="34" />)}</div><p className="mu" style={{ textAlign: 'center', marginTop: 20 }}>A task that fails is paid back in full. Money you did not use can be withdrawn, from $5.</p></section>

      <section className="end"><div className="im" aria-hidden="true"><div><Blades day at={[0, 120, 2880, 1150]} on="rl" /><Blades day at={[1500, 120, 1200, 1150]} on="rp" /></div></div><h2>Good morning.<br />It’s done.</h2><div style={{ marginTop: 38 }}><Link className="pl dk" href={door} style={{ height: 58, padding: '0 30px' }}><span style={{ color: '#fff' }}>{free ? 'Start with a free task' : 'Get started'}</span></Link></div></section></div>
    </main>
    <div className="day"><footer className="w ft"><div style={{ display: 'flex', gap: 11, alignItems: 'flex-start', fontSize: 20, fontWeight: 560 }}><Mark size={24} color="currentColor" />Worvane</div>
      <div className="lk"><span>Product</span><a href="#workers">Workers</a><a href="#watch">How it works</a><a href="#price">Pricing</a></div><div className="lk"><span>Account</span><Link href="/sign-in">Sign in</Link><Link href="/help">Help</Link></div><div className="lk"><span>Legal</span><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><span>© 2026 Worvane</span></div></footer></div></div>;
}
