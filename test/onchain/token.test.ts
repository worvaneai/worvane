import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { decodeFunctionData, encodeFunctionResult, multicall3Abi, parseAbi } from 'viem';
import '../support/parts';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';
import { cardCheck, checkToken, findTokens, keptCheck, tidy, tokenFacts } from '../../lib/onchain/facts';
import { tokenReport } from '../../lib/onchain/chains';
import { forgetPools, placeIn, wantsGuard } from '../../lib/onchain/guard';
import { age, big, findings, headline, pct } from '../../lib/onchain/verdict';
import { startTask, taskView, tick } from '../../lib/agents/tasks';

const real = globalThis.fetch, log = console.error, T = '0x' + 'aB'.repeat(20), COPY = '0x' + 'cd'.repeat(20), W = (n: number) => ('0x' + String(n).repeat(40)) as `0x${string}`;
const abi = parseAbi(['function balanceOf(address) view returns (uint256)', 'function totalSupply() view returns (uint256)', 'function owner() view returns (address)']);
let pool = 400_000, price = 2, trades = 900, plus: any, asked = 0, calls = 0, down = false, me = '', n = 0, rpc: Server;
const pons: { v2?: number; v3?: number; of?: string } = {}; let pid: string = W(9);
const net = { supply: 1_000_000n, owner: W(7), held: {} as Record<string, bigint>, impl: '0x' + '0'.repeat(64), code: '0x6001' };
const pair = (address: string, liq: number, t: number, x: any = {}) => ({ chainId: 'robinhood', pairAddress: pid, url: 'https://dexscreener.com/robinhood/x', dexId: 'uniswap', baseToken: { address, name: 'Frog Coin', symbol: 'FROG' }, priceUsd: String(price), priceChange: { h24: 4.2 }, marketCap: 2_000_000, liquidity: { usd: liq }, volume: { h24: t * 100 }, txns: { h24: { buys: t / 2, sells: t / 2 } }, pairCreatedAt: Date.now() - 90 * 86_400_000, info: { websites: [{ url: 'https://frog.example' }, { url: 'javascript:alert(1)' }] }, ...x });
before(async () => {
  console.error = () => {};
  rpc = createServer((rq, rs) => {
    let b = '';
    rq.on('data', (d) => (b += d));
    rq.on('end', () => {
      if (down) { rs.statusCode = 500; return rs.end('{}'); }
      const one = (x: any) => {
        let result: any = '0x0';
        if (x.method === 'eth_getCode') result = net.code;
        if (x.method === 'eth_getStorageAt') result = x.params[1].startsWith('0x3608') ? net.impl : '0x' + '0'.repeat(64);
        if (x.method === 'eth_call' && x.params[0].to.toLowerCase() !== '0xca11bde05977b3631167028862be2a173976ca11') {
          // The two contracts of Pons: the older one goes by the token, the newer one by the pool.
          const old = x.params[0].data.length < 100 && x.params[0].to.startsWith('0x7ed5');
          const f = (v: bigint | number | string | boolean) => (typeof v === 'string' ? v.slice(2) : Number(v).toString(16)).toLowerCase().padStart(64, '0');
          result = '0x' + (old ? [pons.v2 !== undefined ? T : W(0), W(1), W(6), W(6), W(0), 0, 0, 0, pons.v2 ?? 0, false, 0, 0, 0, 0, pons.v2 !== undefined] : [pons.v3 !== undefined, true, pons.of ?? T, W(0), W(6), W(6), pons.v3 ?? 0, 3000, 5000, 100, 300, false, 0]).map(f).join('');
        } else if (x.method === 'eth_call') {
          const { args } = decodeFunctionData({ abi: multicall3Abi, data: x.params[0].data });
          result = encodeFunctionResult({ abi: multicall3Abi, functionName: 'aggregate3', result: (args![0] as any[]).map((c) => { const f = decodeFunctionData({ abi, data: c.callData }); return { success: true, returnData: encodeFunctionResult({ abi, functionName: f.functionName, result: (f.functionName === 'totalSupply' ? net.supply : f.functionName === 'owner' ? net.owner : net.held[String(f.args![0]).toLowerCase()] ?? 0n) as never }) }; }) });
        }
        return { jsonrpc: '2.0', id: x.id, result };
      };
      const j = JSON.parse(b);
      rs.setHeader('content-type', 'application/json');
      rs.end(JSON.stringify(Array.isArray(j) ? j.map(one) : one(j)));
    });
  }).listen(0);
  await new Promise((r) => rpc.once('listening', r));
  process.env.RPC_ROBINHOOD = `http://127.0.0.1:${(rpc.address() as any).port}`;
  globalThis.fetch = (async (u: any, o: any) => {
    const s = String(u?.url ?? u);
    if (/dexscreener/.test(s)) { calls++; return Response.json(/search/.test(s) ? { pairs: [pair(T, pool, trades), pair(COPY, 200_000_000, 6), { ...pair(T, 5, 2), chainId: 'moonbeam' }] } : /robinhood\//.test(s) && s.toLowerCase().includes(T.toLowerCase()) ? [pair(T, pool, trades)] : []); }
    if (/gopluslabs/.test(s)) { asked++; return Response.json({ result: plus && { [T]: plus } }); }
    return real(u, o);
  }) as any;
});
after(() => { globalThis.fetch = real; console.error = log; rpc.close(); });
beforeEach(async () => {
  pool = 400_000; price = 2; trades = 900; down = false; forgetPools();
  plus = { buy_tax: '0', sell_tax: '0', holder_count: '1200', owner_address: W(7), creator_address: W(6), creator_percent: '0.02', lp_holders: [{ address: W(9), percent: '0.9', is_locked: 1 }], holders: [{ address: W(9), percent: '0.3', is_contract: 1 }, { address: W(1), percent: '0.12', is_contract: 0 }, { address: W(2), percent: '0.05', is_contract: 0 }, { address: '0x000000000000000000000000000000000000dEaD', percent: '0.04', is_contract: 0 }] };
  Object.assign(net, { supply: 1_000_000n, owner: W(7), held: { [W(1)]: 120_000n, [W(2)]: 50_000n }, impl: '0x' + '0'.repeat(64), code: '0x6001' });
  await q('delete from looks'); await q('delete from limits');
  me = 'g' + ++n; await q('insert into users (id, name) values ($1, $1)', [me]); await tx((t) => addMoney(t, me, 1_000_000, 'x', 'pay:' + me));
});
const titles = async () => findings((await tokenFacts(T))!).map((x) => [x.tone, x.title]);

test('an address is taken out of a link, and nonsense is not one', () => {
  assert.equal(tidy(' https://dexscreener.com/robinhood/' + T.toLowerCase() + '?a=1 ')?.toLowerCase(), T.toLowerCase());
  assert.equal(tidy('So11111111111111111111111111111111111111112'), 'So11111111111111111111111111111111111111112');
  for (const x of ['', 'PONS', '0x12', 'https://example.com']) assert.equal(tidy(x), undefined, x);
  assert.deepEqual([big(1234), big(2_500_000), pct(0), pct(0.0004), pct(0.0123), pct(0.4)], ['$1K', '$2.5M', '0%', 'less than 0.1%', '1.2%', '40%']);
  assert.equal(age(Date.now() - 3 * 86_400_000), '3 days');
});
test('a real token is told from a copy with a huge pool that nobody trades in', async () => {
  const f = (await tokenFacts(T))!;
  assert.equal(f.symbol, 'FROG'); assert.equal(f.net, 'Robinhood Chain'); assert.equal(f.twins.length, 1); assert.ok(f.twins[0].pool > f.pool * 100 && f.twins[0].worth < f.worth);
  assert.deepEqual(f.links, ['https://frog.example'], 'only web addresses are links');
  assert.deepEqual(f.holders.map((h) => h.kind), ['contract', 'wallet', 'wallet', 'burned']);
  const l = findings(f);
  assert.equal(headline(l), 'Nothing stood out'); assert.ok(l.some((x) => /most traded of all tokens called FROG/.test(x.title)));
  trades = 2; assert.ok((await titles()).some(([t, x]) => t === 'bad' && /hardly any trades/.test(x)));
});
test('what can cost a holder money comes first, in plain words', async () => {
  Object.assign(plus, { is_honeypot: '1', is_mintable: '1', sell_tax: '0.12', creator_percent: '0.2', lp_holders: [{ address: W(3), percent: '1', is_locked: 0 }] }); plus.holders[1].percent = '0.6'; pool = 4000;
  const l = findings((await tokenFacts(T))!), bad = l.filter((x) => x.tone === 'bad').map((x) => x.title);
  assert.match(bad.join('|'), /honeypot/i); assert.match(bad.join('|'), /Tax on selling: 12/); assert.match(bad.join('|'), /Only \$4K in the pools/); assert.match(bad.join('|'), /wallets hold 65%/);
  assert.ok(l.every((x) => x.text), 'each says what it means'); assert.equal(l[0].tone, 'bad'); assert.match(headline(l), /^Four serious warnings, \w+ more to know$/);
  assert.ok(!/\b(buy it|sell it now|safe)\b/i.test(l.map((x) => x.title).join(' ')));
  plus = undefined; assert.ok((await titles()).some(([, x]) => /did not answer/.test(x)), 'a silent source is said, not hidden');
});
test('what the maker of a Pons token takes is read from Pons, and only for that token', async () => {
  const tax = async () => { const f = (await tokenFacts(T))!; return [f.launch, findings(f).find((x) => /maker takes/.test(x.title))] as const; };
  Object.assign(pons, { v2: undefined, v3: undefined, of: undefined }); assert.deepEqual(await tax(), [undefined, undefined]);
  pons.v2 = 180; let [l, x] = await tax(); assert.deepEqual(l, { by: 'Pons', tax: 1.8, fee: 1 }); assert.match(x!.title, /takes 1\.8% of every trade/); assert.equal(x!.tone, 'mind'); assert.match(x!.text, /cannot go up/);
  assert.ok(!findings((await tokenFacts(T))!).some((y) => /No tax/.test(y.text)), 'it does not say "no tax" next to a tax'); assert.match(await tokenReport(T), /Creator tax: 1\.8% of every buy and every sale/);
  pons.v2 = undefined; pons.v3 = 1000; pid = '0x' + 'e7'.repeat(32); [l, x] = await tax(); assert.equal(l!.tax, 10); assert.equal(x!.tone, 'bad');
  pons.v3 = 0; [l, x] = await tax(); assert.equal(x!.tone, 'good'); assert.match(x!.title, /takes nothing/);
  pons.v3 = 1000; pons.of = COPY; assert.equal((await tax())[0], undefined, 'a pool that belongs to another token says nothing about this one');
  Object.assign(pons, { v3: undefined, of: undefined }); pid = W(9);
});
test('a free check is kept for everyone, and one person cannot ask without end', async () => {
  asked = 0; await checkToken(T, '1.1.1.1'); await checkToken(T, '2.2.2.2'); assert.equal(asked, 1); assert.equal((await keptCheck(T))?.symbol, 'FROG');
  await assert.rejects(checkToken(COPY, '1.1.1.1'), /No market was found/);
  await q(`insert into limits (key, n, until) values ('check:3.3.3.3', 25, now() + interval '1 minute')`); assert.equal((await checkToken(T, '3.3.3.3')).symbol, 'FROG', 'what is kept costs nothing'); await q('delete from looks'); await assert.rejects(checkToken(T, '3.3.3.3'), /Too many/);
  const l = await findTokens('$frog', '4.4.4.4'), c = calls; assert.deepEqual(l.map((x) => x.address), [T, COPY], 'the one that is traded comes first'); await findTokens('FROG', '5.5.5.5'); assert.equal(calls, c);
});

const say = `Watch the token FROG on Robinhood Chain: its liquidity, its large holders and its contract. ${T}`;
const begin = async () => { const { id, work } = await startTask(me, 'monitor', say); await work(); const t: any = await taskView(me, id); return { id, t, text: t.runs[0].error ?? t.runs[0].answer }; };
const look = async (id: string) => { forgetPools(); await q('update watches set next_at = now() where task_id = $1', [id]); await tick(); return (await taskView(me, id)) as any; };
test('a request about safety is told from one about the price', () => {
  assert.ok(wantsGuard(say)); assert.ok(wantsGuard(`Watch the liquidity of ${T}`)); assert.ok(!wantsGuard(`Tell me when ${T} is above $2`)); assert.ok(!wantsGuard(`Tell me when wallet ${T} moves its contract`));
  assert.equal(placeIn(say), 'robinhood'); assert.equal(placeIn('x on BNB Chain'), 'bnb'); assert.equal(placeIn('x'), undefined);
});
test('a watch over a token speaks up for pools, large wallets, new tokens, code and owner, once each', async () => {
  const { id, t, text } = await begin();
  assert.match(text, /Watching FROG on Robinhood Chain\. \$400K is in its pools, and its 2 largest wallets hold 17%\. You hear from me when/); assert.equal(t.watch.kind, 'token'); assert.equal(t.title, 'Watch over FROG'); assert.equal(t.watch.every, 5); assert.equal(t.status, 'watching');
  assert.equal((await look(id)).checks.length, 1, 'nothing happened, nothing is said');
  pool = 300_000; assert.equal((await look(id)).checks.length, 1, 'a quarter less is ordinary'); pool = 150_000;
  let v = await look(id); assert.match(v.checks[0].message, /FROG: Liquidity fell 63%, from \$400K to \$150K, while the price went up 0%\. So a good part of it was taken out/); assert.equal((await look(id)).checks.length, 2, 'said once');
  net.held[W(1)] = 115_000n; assert.equal((await look(id)).checks.length, 2, 'a small sale is ordinary'); net.held[W(1)] = 60_000n; v = await look(id); assert.match(v.checks[0].message, /A large wallet, 0x1111\.\.\.1111, sold or moved 50% of its FROG\. That is 6\.0% of all there are\. It keeps 6\.0%/);
  net.supply = 1_100_000n; v = await look(id); assert.match(v.checks[0].message, /New FROG were made\. There are 10% more/); assert.equal((await look(id)).checks.length, 4);
  net.impl = '0x' + '0'.repeat(24) + 'ee'.repeat(20); v = await look(id); assert.match(v.checks[0].message, /code of its contract was replaced.*0xeeee/); net.owner = W(5); v = await look(id); assert.match(v.checks[0].message, /new owner, 0x5555/); net.owner = W(0); v = await look(id); assert.match(v.checks[0].message, /gave the contract up/);
  assert.equal(v.checks.length, 7); assert.equal(v.watch.on, true);
});
test('a network that is down raises no alarm, and a token without a market costs nothing', async () => {
  const { id } = await begin(); down = true; net.held[W(1)] = 0n; const v = await look(id); assert.equal(v.checks.length, 1); assert.equal(v.watch.on, true); down = false; assert.match((await look(id)).checks[0].message, /sold or moved 100%/);
  const { id: b, work } = await startTask(me, 'monitor', `Watch the liquidity of ${COPY}`); await work(); const x: any = await taskView(me, b); assert.match(x.runs[0].error, /could not find a market.*money is back/);
});
test('who provides liquidity is never mistaken for who holds the token, and a small pool does not speak for all', async () => {
  const { tokenReport } = await import('../../lib/onchain/chains');
  plus.lp_holders = [{ address: W(3), percent: '0.5', is_locked: 0, value: '300000' }]; const r = await tokenReport(T); assert.match(r, /not of the token:\n- 0x3333\S+ provides 50\.0% of the liquidity, not locked/); assert.doesNotMatch(r, /0x3333\S+ holds/);
  plus.lp_holders[0].value = '1216'; assert.match(await tokenReport(T), /not known\. GoPlus lists only positions worth \$1,216 of the \$400,000/); const f = (await tokenFacts(T))!; assert.equal(f.safe, null); assert.ok(!findings(f).some((x) => /lock/i.test(x.title)));
});

test('a card shows an older reading, takes a new one afterwards, and never uses up the free check', async () => {
  await q('delete from looks'); await q('delete from limits');
  const work: (() => Promise<unknown>)[] = [], later = (f: () => Promise<unknown>) => void work.push(f), old = (h: number) => q(`update looks set at = now() - $1 * interval '1 hour'`, [h]);
  const f = await cardCheck(T, later);
  assert.equal(f?.symbol, 'FROG');
  const had = asked;
  await cardCheck(T, later);
  assert.equal(asked, had, 'a fresh reading is not asked for twice'); assert.equal(work.length, 0);
  await old(2); price = 9;
  assert.equal((await cardCheck(T, later))?.price, 2, 'the older one is shown at once'); assert.equal(work.length, 1);
  await q('delete from limits'); await work[0](); assert.equal((await keptCheck(T))?.price, 9);
  await old(30); await q('delete from limits'); price = 11;
  assert.equal((await cardCheck(T, later))?.price, 11, 'more than a day old: it waits for a new one');
  // Many cards at once run into their own limit. The old answer stays, and people on the site can still check.
  await old(30); await q(`insert into limits (key, n, until) values ('card', 99, now() + interval '1 minute') on conflict (key) do update set n = 99, until = excluded.until`); price = 13;
  assert.equal((await cardCheck(T, later))?.price, 11); assert.equal(await cardCheck('0x' + '12'.repeat(20), later), undefined);
  assert.equal((await checkToken(T, 'someone')).price, 13);
  assert.equal((await q(`select 1 from limits where key like 'check%' and n > 1`)).length, 0);
});
