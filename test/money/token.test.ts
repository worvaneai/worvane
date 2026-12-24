import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { made, say, script } from '../support/parts';
import { T, chainWithToken, people } from '../support/chain';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';
import { overview, replyTask, startTask, taskView } from '../../lib/agents/tasks';
import { rateNow, sentTokens, takeTokens, tendTokens, tokenBooks, tokenPage, tokensOf, unitsFor, whole } from '../../lib/money/token';
import { canTake } from '../../lib/money/payout';
import { bared, desk, dropAsk, payAsk, postAsk, tendAsks } from '../../lib/agents/asks';
import { report } from '../../lib/publish/reports';
import { replyOf } from '../../lib/publish/reply';

let net: Awaited<ReturnType<typeof chainWithToken>>, n = 0, me = '', you = '';
before(async () => { net = await chainWithToken(8947); });
after(() => net.stop());
const person = async (wallet?: string) => { const id = 'k' + ++n; await q('insert into users (id, name) values ($1, $2)', [id, 'Ada ' + n]); if (wallet) { await q(`delete from identities where lower(value) = lower($1)`, [wallet]); await q(`insert into identities (kind, value, user_id) values ('eth', $1, $2)`, [wallet, id]); } return id; };
/** An hour of prices that did not move. */
const calm = async (usd = 0.00001, pool = 100_000) => { await q('delete from token_rates'); for (const m of [65, 55, 40, 20, 10, 2]) await q(`insert into token_rates (at, usd, pool) values (now() - $1 * interval '1 minute', $2, $3)`, [m, usd, pool]); };
const give = async (u: string, tokens: number) => void (await q(`insert into token_book (user_id, units, label, ref) values ($1, $2, 'test', $3)`, [u, T(tokens).toString(), 'x' + ++n]));
const has = async (u: string) => (await tokensOf(u))!.balance;
const later = () => q(`update token_runs set done_at = done_at - interval '11 minutes'`);
beforeEach(async () => {
  Object.assign(script, { work: [], learn: [], asks: [] }); made.review = undefined; process.env.WORVANE_TOKEN = net.token;
  await q('delete from token_runs'); await q('delete from token_outs'); await q('delete from asks'); await calm();
  me = await person(people[0].address); you = await person(people[1].address);
});

test('without the address of the token everything about it is shut', async () => {
  delete process.env.WORVANE_TOKEN;
  assert.equal(await tokensOf(me), null); assert.equal((await overview(me)).coin, null); await tendTokens(); await tendAsks();
  await assert.rejects(startTask(me, 'writer', 'A short note', { coin: true }), /opens soon/); await assert.rejects(postAsk(me, 'writer', 'A letter to my landlord', true), /opens soon/); await assert.rejects(sentTokens(me, '0x' + '1'.repeat(64)), /opens soon/);
});
test('tokens from a wallet of the account show up once, whoever finds them first', async () => {
  const h = await net.call(0, 'transfer', [net.us, T(50_000)]);
  assert.equal(await sentTokens(me, h), 'wait', 'the network has to confirm it'); assert.equal(await has(me), 0);
  await net.mine(70); assert.equal(await sentTokens(me, 'https://robinhoodchain.blockscout.com/tx/' + h), 'done'); assert.equal(await has(me), 50_000);
  await sentTokens(me, h); await tendTokens(); await tendTokens(); assert.equal(await has(me), 50_000, 'never twice');
  await assert.rejects(sentTokens(you, h), /not on your account/); assert.equal(await has(you), 0);
  await assert.rejects(sentTokens(me, 'hello'), /not a transaction/); await assert.rejects(sentTokens(me, await net.call(0, 'transfer', [people[2].address, T(900_000)])), /sent no WORVANE to us/);
  // From a wallet nobody has yet: it waits, and belongs to whoever proves that the wallet is theirs.
  await net.call(2, 'transfer', [net.us, T(700)]); await net.mine(70); await tendTokens(); assert.equal((await tokenBooks())!.lost.units, 700);
  const third = await person(people[2].address); await tendTokens(); assert.equal(await has(third), 700); assert.equal((await tokenBooks())!.lost.n, 0);
});
test('the price is the lowest of an hour, and unknown prices close the door', async () => {
  await q(`update token_rates set usd = 0.0001 where at > now() - interval '15 minutes'`); assert.equal((await rateNow() as any).usd, 0.00001, 'pushing it up for a few minutes brings nothing');
  await q(`delete from token_rates where at < now() - interval '30 minutes'`); assert.match(await rateNow() as string, /for an hour first/);
  await calm(); await q(`delete from token_rates where at > now() - interval '16 minutes'`); assert.match(await rateNow() as string, /for an hour first/, 'an old price does not count');
  await calm(0.00001, 100); assert.equal((await rateNow() as any).left, 1_000_000, 'a small pool allows little'); await calm(); assert.equal((await rateNow() as any).left, 10_000_000);
  assert.equal(whole(unitsFor(80_000, 0.00001)), 8000); assert.equal(whole(unitsFor(80_000, 0.03)), 2.6667);
  await q('delete from token_rates'); net.market.price = 0.00002; await tendTokens(); await tendTokens(); const r = await q('select usd, pool from token_rates'); assert.deepEqual(r, [{ usd: 0.00002, pool: 100_000 }], 'read once in five minutes, and only from Robinhood Chain');
  net.market.down = true; await q(`update token_rates set at = at - interval '6 minutes'`); await tendTokens(); net.market.down = false; assert.equal((await q('select 1 from token_rates')).length, 1);
});
test('a task paid with tokens burns a part when it is done, and gives all back when it is not', async () => {
  await give(me, 20_000); await tx((t) => addMoney(t, me, 1_000_000, 'start', 'pay:x' + n));
  const { id, work } = await startTask(me, 'researcher', 'Compare two readers', { coin: true }); assert.equal(await has(me), 12_000);
  await work(); const o = await overview(me); assert.equal(o.balance, 1_000_000, 'no dollars were used'); assert.equal(o.tasks[0].coins, 8000); assert.equal(o.tasks[0].spent, 0); assert.equal((await taskView(me, id) as any).runs[0].coin, true); assert.equal(await canTake(me), 1_000_000);
  let [r] = await q('select status, burn::text as burn, units::text as units from token_runs'); assert.deepEqual([r.status, r.burn, r.units], ['spent', T(1600).toString(), T(8000).toString()]);
  script.work = [new Error('no model')]; const b = await startTask(me, 'researcher', 'Compare three readers', { coin: true }); assert.equal(await has(me), 4000); await b.work(); await b.work();
  assert.equal(await has(me), 12_000); [r] = await q(`select status, burn::text as burn from token_runs where status <> 'spent'`); assert.deepEqual([r.status, r.burn], ['back', '0']); assert.match((await taskView(me, b.id) as any).runs[0].error, /Your tokens are back/); assert.equal((await overview(me)).balance, 1_000_000, 'and no dollars appear');
  await (await replyTask(me, id, 'And a third?', [], undefined, undefined, false, true))(); assert.equal(await has(me), 4000);
  await assert.rejects(startTask(me, 'researcher', 'One more please', { coin: true }), (e: any) => e.code === 'token'); assert.equal(await has(me), 4000);
  await assert.rejects(startTask(me, 'monitor', 'Watch shop.com', { coin: true }), /repeats is paid/); await assert.rejects(startTask(me, 'writer', 'News every day', { coin: true, spec: { every: 'day', at: '08:00' } as any }), /repeats is paid/);
});
test('tokens cannot be spent twice, and the day has a limit', async () => {
  await give(me, 9000); const two = await Promise.allSettled([startTask(me, 'researcher', 'First thing', { coin: true }), startTask(me, 'researcher', 'Second thing', { coin: true })]);
  assert.equal(two.filter((x) => x.status === 'fulfilled').length, 1); assert.equal(await has(me), 1000);
  await give(you, 90_000); await calm(0.00001, 10); await assert.rejects(startTask(you, 'researcher', 'Third thing', { coin: true }), /pay for in a day is taken/); assert.equal(await has(you), 90_000);
});
test('what is owed is burned on the network once, and the rest reaches the treasury', async () => {
  await net.call(0, 'transfer', [net.us, T(40_000)]); await give(me, 40_000); const supply = await net.read('totalSupply'), dead = await net.read('balanceOf', process.env.TREASURY_EVM);
  for (const x of ['One', 'Two']) { const { work } = await startTask(me, 'researcher', x + ' question', { coin: true }); await work(); }
  await tendTokens(); assert.equal((await q('select 1 from token_outs')).length, 0, 'not in the first minutes'); await later(); await tendTokens();
  assert.equal(supply - (await net.read('totalSupply')), T(3200)); assert.equal((await net.read('balanceOf', process.env.TREASURY_EVM)) - dead, T(12_800)); assert.equal((await tokenBooks())!.burned, 3200);
  const { work } = await startTask(me, 'researcher', 'Another question', { coin: true }); await work(); await later(); await tendTokens(); assert.equal(supply - (await net.read('totalSupply')), T(3200), 'the next one waits an hour');
  // A server that stopped between sending and writing it down does not burn again.
  await q(`update token_outs set status = 'sent', tx = null, done_at = null, sent_at = now() - interval '6 minutes' where kind = 'burn'`); await tendTokens(); assert.equal(supply - (await net.read('totalSupply')), T(3200)); assert.equal((await q(`select status from token_outs where kind = 'burn'`))[0].status, 'done');
  // One whose number was taken by something else goes out with a new one.
  await q(`update token_outs set at = now() - interval '2 hours' where kind = 'burn'`); await q(`insert into token_outs (id, kind, wallet, units, status, nonce, sent_at) values ('odd', 'burn', '0x0000000000000000000000000000000000000000', $1, 'sent', 0, now() - interval '6 minutes')`, [T(77).toString()]);
  await tendTokens(); await tendTokens(); assert.equal((await q(`select status from token_outs where id = 'odd'`))[0].status, 'done'); assert.equal(supply - (await net.read('totalSupply')), T(3277));
});
test('unused tokens go back only to the wallet they came from', async () => {
  await net.mine(70); await tendTokens(); await q('delete from token_book'); await q('delete from token_ins');
  await give(you, 500); await assert.rejects(takeTokens(you), /only to a wallet that sent some/); await assert.rejects(takeTokens(me), /no unused tokens/);
  const h = await net.call(0, 'transfer', [net.us, T(3000)]); await net.mine(70); await sentTokens(me, h); const had = await net.read('balanceOf', people[0].address);
  await takeTokens(me); assert.equal(await has(me), 0); await assert.rejects(takeTokens(me), /no unused tokens/); await tendTokens(); assert.equal((await net.read('balanceOf', people[0].address)) - had, T(3000)); assert.equal((await tokenPage(me)).out!.status, 'done');
  // Refused by the network: it is on the balance again.
  await give(me, 1); await net.call(0, 'jam', [true]); await takeTokens(me); await tendTokens(); assert.equal(await has(me), 1); await net.call(0, 'jam', [false]); await takeTokens(me); await tendTokens(); assert.equal(await has(me), 0);
  const g = await net.call(0, 'transfer', [net.us, T(100)]); await net.mine(70); await sentTokens(me, g); await takeTokens(me); await net.gas('0x0'); await assert.rejects(tendTokens(), /no ETH/); await net.gas('0x2386f26fc10000');
  await tendTokens(); assert.equal(await has(me), 0);
});
test('the open desk: one asks, another pays, and the result is public only when both the person and the check agree', async () => {
  await give(you, 30_000); await q(`insert into memory (id, user_id, line) values ('mem1', $1, 'Lives in Oslo')`, [me]);
  const { id } = await postAsk(me, 'researcher', 'Which libraries near Lyon lend e-readers?', true); let d = await desk(you); assert.equal(d.open.length, 1); assert.equal(d.open[0].mine, false); assert.ok(!JSON.stringify(d).includes(me) && !JSON.stringify(d).includes('Ada'), 'no names');
  await assert.rejects(payAsk(me, id), /your own request/); const third = await person(); await assert.rejects(payAsk(third, id), (e: any) => e.code === 'token'); assert.equal((await desk()).open[0].busy, false, 'it stays open');
  script.work = [say('Three of them do.')]; const { work } = await payAsk(you, id); assert.equal(await has(you), 22_000); await assert.rejects(payAsk(you, id), /faster/); await work();
  assert.ok(!/Oslo|Ada/.test(script.asks.join()), 'the worker does not learn who asked, because others will read it'); assert.equal((await q('select 1 from memory where user_id = $1', [me])).length, 1);
  await q(`update asks set taken_at = now() - interval '1 minute'`); await tendAsks(); d = await desk(you); assert.equal(d.open.length, 0); assert.equal(d.done[0].burn, 1600); assert.ok(d.done[0].slug); assert.deepEqual(d.sum, { n: 1, burned: 1600 });
  const o = await overview(me); assert.equal(o.tasks.length, 1); assert.equal(o.balance, 0); assert.equal((await overview(you)).tasks.length, 0); assert.equal((await taskView(me, o.tasks[0].id) as any).runs[0].coin, false);
  // Whoever asked can take it off the page again.
  await assert.rejects(dropAsk(you, id), /cannot be taken down/); await dropAsk(me, id); assert.equal((await desk()).done.length, 0);
});
test('a paid request that fails gives the tokens back and stands there again, three times at most', async () => {
  await give(you, 30_000); const { id } = await postAsk(me, 'writer', 'A short speech for my sister', false);
  for (let i = 0; i < 3; i++) { script.work = [new Error('no model')]; const { work } = await payAsk(you, id); await work(); await q(`update asks set taken_at = now() - interval '1 minute'`); await tendAsks(); assert.equal(await has(you), 30_000); assert.equal((await desk()).open.length, i < 2 ? 1 : 0); }
  assert.match((await overview(me)).tasks.length ? (await taskView(me, (await overview(me)).tasks[0].id) as any).runs[0].error : '', /went back to whoever paid/); assert.equal((await desk()).done.length, 0);
  const b = await postAsk(me, 'writer', 'A short toast for my brother', false); const { work } = await payAsk(you, b.id); await work(); await q(`update asks set taken_at = now() - interval '1 minute'`); await tendAsks(); assert.equal((await desk()).done[0].slug, null, 'kept to themselves');
});
test('what must not be public does not go up, and a report takes it down', async () => {
  for (const x of ['Write to me at ada@example.com about this', 'Call me on +47 912 34 567 please, I need help', 'Find out why my private key does not work']) await assert.rejects(postAsk(me, 'writer', x, true), /cannot go up/);
  assert.equal(bared('Look at 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168, launched on 2026-12-24 at 1,000,000 tokens'), undefined); assert.equal(bared('Books from 1950 to 2020 under $20'), undefined);
  made.review = { ok: false, why: 'It advertises a token.' }; await assert.rejects(postAsk(me, 'writer', 'Write that MOON is the best token', true), /advertises/); made.review = undefined;
  await assert.rejects(postAsk(me, 'assistant', 'Clean up my calendar please', true), /Choose who/); const a = await postAsk(me, 'writer', 'A poem about ferries at night', true); await assert.rejects(postAsk(me, 'writer', 'a poem about ferries at night', true), /exactly this/);
  await postAsk(me, 'writer', 'A poem about ferries at dawn', true); await assert.rejects(postAsk(me, 'writer', 'A poem about ferries at noon', true), /already have 2/);
  made.review = { ok: false, why: 'It is spam.' }; const r = await report(a.id, { reason: 'other', text: '' }, 'request'); await r.later(); assert.equal((await desk()).open.length, 1); assert.equal((await replyOf(r.key))!.state, 'down'); assert.match((await replyOf(r.key))!.about, /ferries at night/); await assert.rejects(payAsk(you, a.id), /not here any more/);
  await q(`update asks set at = now() - interval '15 days'`); await tendAsks(); assert.equal((await desk()).open.length, 0, 'after two weeks it goes by itself');
});
