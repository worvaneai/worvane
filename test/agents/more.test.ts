import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { call, say, script } from '../support/parts';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';
import { findCoin, forget, money } from '../../lib/onchain/onchain';
import { overview, replyTask, setWatch, startTask, taskView, tick, wrapUp } from '../../lib/agents/tasks';

const real = globalThis.fetch, log = console.error; let n = 0, me = '', other = ''; let px: Record<string, number | null> = {}; let rpc: Server;
const chain = { nonce: 3, eth: 10n ** 18n, usdc: 250_000000n, down: false };
const person = async (m = 2_000_000) => { const id = 'm' + ++n; await q('insert into users (id, name) values ($1, $1)', [id]); if (m) await tx((t) => addMoney(t, id, m, 'x', 'pay:' + id)); return id; };
const bal = async () => (await overview(me)).balance;
before(async () => {
  console.error = () => {};
  rpc = createServer((rq, rs) => { let b = ''; rq.on('data', (d) => (b += d)); rq.on('end', () => { if (chain.down) { rs.statusCode = 500; return rs.end('{}'); } const one = (x: any) => ({ jsonrpc: '2.0', id: x.id, result: x.method === 'eth_getTransactionCount' ? '0x' + chain.nonce.toString(16) : x.method === 'eth_getBalance' ? '0x' + chain.eth.toString(16) : x.method === 'eth_chainId' ? '0x2105' : '0x' + chain.usdc.toString(16).padStart(64, '0') }); const j = JSON.parse(b); rs.setHeader('content-type', 'application/json'); rs.end(JSON.stringify(Array.isArray(j) ? j.map(one) : one(j))); }); }).listen(0);
  await new Promise((r) => rpc.once('listening', r)); const u = `http://127.0.0.1:${(rpc.address() as any).port}`; Object.assign(process.env, { RPC_BASE: u, RPC_ETHEREUM: 'http://127.0.0.1:1', RPC_ARBITRUM: 'http://127.0.0.1:1', RPC_ROBINHOOD: 'http://127.0.0.1:1' });
  globalThis.fetch = (async (a: any, o: any) => { const s = String(a?.url ?? a); const c = s.match(/coinbase\.com\/v2\/prices\/(\w+)-USD/)?.[1]; if (c) return px[c] ? Response.json({ data: { amount: String(px[c]) } }) : new Response('{}', { status: 404 }); if (/kraken/.test(s)) return new Response('{}', { status: 500 }); if (/dexscreener/.test(s)) return Response.json(/\/base\//.test(s) ? [{ baseToken: { address: '0x' + 'aB'.repeat(20), symbol: 'FROG' }, priceUsd: '0.0000123', liquidity: { usd: 10 } }, { baseToken: { address: '0x' + 'ab'.repeat(20), symbol: 'FROG' }, priceUsd: '0.0000456', liquidity: { usd: 9000 } }, { baseToken: { address: '0x1', symbol: 'X' }, priceUsd: '9', liquidity: { usd: 1e9 } }] : []); return real(a, o); }) as any;
});
after(() => { globalThis.fetch = real; console.error = log; rpc.close(); });
beforeEach(async () => { Object.assign(script, { work: [], read: [], learn: [], asks: [], parts: [], page: 'page', plan: { url: '', what: 'x', rule: 'changes', number: null, text: null } }); px = { ETH: 3000 }; forget(); delete process.env.TOKEN_PRICES; me = await person(); other = await person(0); });
const watch = async (ask: string) => { const { id, work } = await startTask(me, 'monitor', ask); await work(); const t: any = await taskView(me, id); return { id, t, say: t.runs[0].error ?? t.runs[0].answer }; };
const look = async (id: string) => { forget(); await q('update watches set next_at = now() where task_id = $1', [id]); await tick(); const t: any = await taskView(me, id); return t; };

test('coins and addresses are told apart from web pages', () => {
  const W = '0x' + '4f'.repeat(20), S = 'So11111111111111111111111111111111111111112';
  for (const [a, w] of [['Tell me when ETH drops below $2.5k', 'ETH'], ['when bitcoin moves 5%', 'BTC'], ['tell me if $wif hits $3', 'WIF'], ['sol above 200', 'SOL'], [`watch wallet ${W}`, W], [`ping me when ${S} moves`, S]] as const) assert.equal(Object.values(findCoin(a) ?? {})[0]?.toLowerCase(), w.toLowerCase(), a);
  for (const a of ['Tell me when ETH news changes on coindesk.com', 'https://etherscan.io/address/' + W, 'watch the news', 'price of tomatoes', 'someone else']) assert.equal(findCoin(a), undefined, a);
  assert.deepEqual([64123.4, 2.5, 0.42, 0.0000456, 1000].map(money), ['$64,123', '$2.50', '$0.42', '$0.0000456', '$1,000']);
});
test('a coin tells once when it crosses the price, and again after it came back', async () => {
  script.plan = { ...script.plan, rule: 'below', number: 2500 }; const { id, t, say: s } = await watch('Tell me when ETH drops below $2,500');
  assert.match(s, /Watching ETH\. It is \$3,000 now\. You hear from me when it is below \$2,500/); assert.equal(t.status, 'watching'); assert.equal(t.watch.every, 5); assert.equal(await bal(), 1_980_000);
  assert.equal((await look(id)).checks.length, 1, 'quiet looks leave no line'); px.ETH = 2400; let v = await look(id); assert.equal(v.checks.length, 2); assert.match(v.checks[0].message, /ETH is \$2,400, below \$2,500/); px.ETH = 2300; assert.equal((await look(id)).checks.length, 2); px.ETH = 2600; await look(id); px.ETH = 2499; assert.equal((await look(id)).checks.length, 3);
  await assert.rejects(setWatch(me, id, { every: 120 }), /Choose/); await setWatch(me, id, { every: 60 }); await assert.rejects(setWatch(other, id, { on: false }), /gone/); assert.equal(await bal(), 1_980_000, 'looking often costs the same');
});
test('a move is counted from the last alert', async () => {
  script.plan = { ...script.plan, rule: 'below', number: 5 }; const { id, say: s } = await watch('Tell me when ETH moves 5%'); assert.match(s, /each time it moves 5%/);
  px.ETH = 3100; assert.equal((await look(id)).checks.length, 1); px.ETH = 3180; let v = await look(id); assert.match(v.checks[0].message, /ETH is \$3,180, up 6\.0% from \$3,000/); px.ETH = 3050; assert.equal((await look(id)).checks.length, 2); px.ETH = 3000; v = await look(id); assert.match(v.checks[0].message, /down 5\.7% from \$3,180/);
});
test('an exchange that is down does not end the watch, an unknown coin costs nothing', async () => {
  const { id } = await watch('ETH moves 3%'); px.ETH = null; for (let i = 0; i < 7; i++) await look(id); let v: any = await taskView(me, id); assert.equal(v.watch.on, true); assert.equal(v.checks.length, 2); px.ETH = 3300; v = await look(id); assert.match(v.checks[0].message, /up 10\.0%/);
  const b = await bal(); const z = await watch('Tell me when $ZZZZ moves'); assert.match(z.say, /no price for ZZZZ.*money is back/); assert.equal(await bal(), b);
});
test('a wallet tells what moved, and a silent network changes nothing', async () => {
  const W = '0x' + '4f'.repeat(20); const { id, say: s } = await watch(`Tell me when wallet ${W} moves`); assert.match(s, /Watching Wallet 0x4[fF]4[fF]\.\.\..*It holds 1 ETH, 250 USDC/i);
  assert.equal((await look(id)).checks.length, 1); chain.nonce = 5; chain.eth = 4n * 10n ** 17n; let v = await look(id); assert.match(v.checks[0].message, /moved\. Base: 2 sent, 1 ETH before, 0\.4 now\./); chain.usdc = 0n; v = await look(id); assert.match(v.checks[0].message, /Base: 250 USDC before, 0 now/);
  chain.down = true; v = await look(id); assert.equal(v.watch.on, true); assert.match(v.checks[0].message, /did not answer/); chain.down = false; const len = v.checks.length; assert.equal((await look(id)).checks.length, len);
});
test('tokens by address can be switched off by the owner', async () => {
  const T = '0x' + 'ab'.repeat(20); script.plan = { ...script.plan, rule: 'above', number: 0.0001 }; process.env.TOKEN_PRICES = 'off'; let r = await watch(`Tell me when token ${T} is above $0.0001`); assert.match(r.say, /not open yet/);
  delete process.env.TOKEN_PRICES; r = await watch(`Tell me when token ${T} is above $0.0001`); assert.match(r.say, /Watching FROG\. It is \$0\.0000456 now/);
});

const P = [{ title: 'Prices', job: 'Find the prices.' }, { title: 'Complaints', job: 'Find what buyers complain about.' }, { title: 'Shipping', job: 'Compare shipping.' }];
test('a big task does its parts in order and writes one answer', async () => {
  script.parts = P; script.work = [say('Price is $10.'), say('They complain about noise.'), say('Ships in 3 days.'), call('save_document', { name: 'Report', format: 'md', text: '# All' }), say('**A wins.**')];
  const { id, work } = await startTask(me, 'writer', 'Compare the five shops', { big: true }); assert.equal(await bal(), 1_500_000); await work();
  const t: any = await taskView(me, id); const r = t.runs[0]; assert.equal(t.status, 'done'); assert.match(r.answer, /A wins/); assert.deepEqual(r.steps.filter((s: any) => s.do === 'part').map((s: any) => [s.text, s.state]), P.map((p) => [p.title, 'done'])); assert.equal(r.parts, 3); assert.deepEqual(t.files.map((f: any) => f.name), ['Report.md']);
  const a = script.asks; assert.match(a.find((x) => /request now:\nFind what buyers/.test(x))!, /earlier parts found:\n## Prices\nPrice is \$10/); assert.match(a.at(-1)!, /Price is \$10[\s\S]*noise[\s\S]*3 days/); assert.ok(!a.some((x) => /hand_over/.test(x)));
  assert.equal(await bal(), 1_500_000); script.work = [say('Sure.')]; await (await replyTask(me, id, 'And cheaper?'))(); assert.equal(await bal(), 1_440_000, 'a reply is an ordinary task');
});
test('it goes on after the server went away, without doing finished parts again', async () => {
  script.parts = P; let first = 0; script.work = [() => { first++; return say('Price is $10.'); }, () => new Promise(() => {})];
  const { id, work } = await startTask(me, 'writer', 'Compare', { big: true }); void work(); for (let i = 0; i < 100 && (await taskView(me, id) as any).runs[0].steps.filter((s: any) => s?.do === 'part').length < 2; i++) await new Promise((r) => setTimeout(r, 50));
  assert.equal((await tick()).parts, 0, 'still held by the first server'); await q(`update runs set busy_until = now() - interval '1 second' where task_id = $1`, [id]);
  script.work = [say('Noise.'), say('3 days.'), say('Done well.')]; const [a, b] = await Promise.all([tick(), tick()]); assert.deepEqual([a.parts, b.parts].sort(), [0, 1]);
  const t: any = await taskView(me, id); assert.equal(t.status, 'done'); assert.match(t.runs[0].answer, /Done well/); assert.equal(first, 1); assert.equal(t.runs[0].steps.filter((s: any) => s?.do === 'part').length, 3);
});
test('a part that keeps breaking is left out, and nothing done means money back', async () => {
  script.parts = P; script.work = [say('Price is $10.'), new Error('x'), say('3 days.'), say('Without complaints.')]; const a = await startTask(me, 'writer', 'Compare', { big: true }); await a.work(); let t: any = await taskView(me, a.id); assert.equal(t.status, 'done'); assert.match(script.asks.at(-1)!, /missing:\n- Complaints: could not be done/);
  const b = await bal(); script.work = [new Error('x'), new Error('x'), new Error('x')]; const c = await startTask(me, 'writer', 'Compare', { big: true }); await c.work(); t = await taskView(me, c.id); assert.equal(t.status, 'failed'); assert.equal(await bal(), b);
});
test('finish now keeps what is there', async () => {
  script.parts = P; let id = ''; script.work = [async () => { await wrapUp(me, id); return say('Price is $10.'); }, say('Early answer.')]; const s = await startTask(me, 'writer', 'Compare', { big: true }); id = s.id; await assert.rejects(wrapUp(other, id), /already finished/); await s.work();
  const t: any = await taskView(me, id); assert.match(t.runs[0].answer, /Early answer/); assert.match(script.asks.at(-1)!, /Shipping: left out, because the user asked/); await assert.rejects(wrapUp(me, id), /already finished/);
});
test('who may take a big task, and what it needs', async () => {
  await assert.rejects(startTask(me, 'monitor', 'watch shop.com', { big: true }), /cannot take/); await assert.rejects(startTask(me, 'assistant', 'Sort', { big: true }), /cannot take/); await assert.rejects(startTask(me, 'writer', 'Write', { big: true, spec: { every: 'day', at: '08:00' } }), /cannot repeat/); await assert.rejects(startTask(await person(80_000), 'writer', 'Write', { big: true }), /too low/);
  process.env.DAILY_CAP_USD = '0.2'; await assert.rejects(startTask(me, 'writer', 'Write', { big: true }), /busy/); delete process.env.DAILY_CAP_USD;
});
