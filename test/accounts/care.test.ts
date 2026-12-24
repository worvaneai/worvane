import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { script } from '../support/parts';
import { alarm } from '../../lib/core/alarm';
import { q, tx } from '../../lib/core/db';
import { turnOn } from '../../lib/computers/desk';
import { FREE, freeLeft, giveFree, net, paidOnce } from '../../lib/accounts/free';
import { addMoney } from '../../lib/money/money';
import { canTake } from '../../lib/money/payout';
import { overview, replyTask, startTask, tick } from '../../lib/agents/tasks';

const real = globalThis.fetch, log = console.error; const told: string[] = []; let n = 0;
const person = async () => { const id = 'c' + ++n; await q('insert into users (id, name) values ($1, $1)', [id]); return id; };
const free = async (value: string, ip: string, kind = 'eth') => { const id = await person(); return { id, got: await tx((t) => giveFree(t, id, kind, value, ip)) }; };
before(() => { Object.assign(process.env, { TELEGRAM_BOT_TOKEN: '1:a', OWNER: '0xAbC, boss@x.com', RESEND_API_KEY: 'k', EMAIL_FROM: 'w@x.com' }); console.error = () => {}; globalThis.fetch = (async (u: any, o: any) => { const s = String(u); if (/api.telegram.org/.test(s)) { told.push('tg ' + JSON.parse(o.body).chat_id + ' ' + JSON.parse(o.body).text); return Response.json({ ok: true }); } if (/resend/.test(s)) { told.push('mail ' + JSON.parse(o.body).to[0] + ' ' + JSON.parse(o.body).text); return Response.json({ id: '1' }); } return real(u, o); }) as any; });
after(() => { globalThis.fetch = real; console.error = log; });
beforeEach(async () => { await q('delete from freed'); await q('delete from faults'); told.length = 0; process.env.FREE_TASKS_DAY = '4'; });

const has = async (id: string) => (await overview(id));
test('a new account gets $1.50 for three tasks, and what is left then goes away', async () => {
  const a = await free('0x1', '1.1.1.1'); assert.equal(a.got, true); assert.equal(await paidOnce(a.id), false); assert.deepEqual((await has(a.id)).trial, { used: 0, of: 3, over: false, left: FREE });
  await (await startTask(a.id, 'researcher', 'Compare')).work(); let v = await has(a.id); assert.deepEqual([v.balance, v.trial!.used, v.trial!.left], [FREE - 80_000, 1, FREE - 80_000]);
  // An answer in the same task is not another one, and a task that fails does not count.
  await (await replyTask(a.id, v.tasks[0].id, 'And cheaper?'))(); assert.deepEqual([(await has(a.id)).balance, (await has(a.id)).trial!.used], [FREE - 160_000, 1]);
  script.work = [new Error('down')]; await (await startTask(a.id, 'researcher', 'Fails')).work(); assert.deepEqual([(await has(a.id)).balance, (await has(a.id)).trial!.used], [FREE - 160_000, 1]);
  // Deleting a task does not make room for another.
  await (await startTask(a.id, 'researcher', 'Second')).work(); await q('delete from tasks where user_id = $1', [a.id]); assert.equal((await has(a.id)).trial!.used, 2);
  const three = await startTask(a.id, 'researcher', 'Third'); await assert.rejects(startTask(a.id, 'researcher', 'Fourth'), /three free tasks are used/);
  await three.work(); v = await has(a.id); assert.deepEqual([v.balance, v.trial], [0, { used: 3, of: 3, over: true, left: 0 }]); assert.match(v.ledger[0].label, /ended after three/); assert.equal(v.bill.reduce((n: number, r: any) => n + r.micros, 0), 320_000, 'credit that ended is not spending'); assert.equal(v.week.reduce((n: number, r: any) => n - r.micros, 0), 320_000); await assert.rejects(startTask(a.id, 'researcher', 'Fourth'), /too low/);
  await q('delete from users where id = $1', [a.id]); assert.equal((await free('0x1', '9.9.9.9')).got, false, 'a new account with the same wallet gets nothing');
});
test('money that was paid in stays, and free credit is never paid out', async () => {
  const a = await free('0x40', '6.6.6.6'); await tx((t) => addMoney(t, a.id, 5_000_000, 'Added', 'pay:t' + a.id));
  for (const x of ['One', 'Two']) await (await startTask(a.id, 'researcher', x)).work(); assert.equal(await canTake(a.id), 5_000_000);
  const three = await startTask(a.id, 'researcher', 'Three'), four = await startTask(a.id, 'researcher', 'Four'); await three.work(); await four.work(); const v = await has(a.id); assert.equal(v.trial!.over, true); assert.equal(v.balance, 5_000_000 - 0, 'the fourth ran while credit was left, the rest of it went'); assert.equal(await canTake(a.id), 5_000_000);
  await (await startTask(a.id, 'researcher', 'Five')).work(); assert.equal((await has(a.id)).balance, 4_920_000);
});
test('three at the same moment, and no more', async () => {
  const a = await free('0x41', '7.7.7.7'); const r = await Promise.allSettled(['1', '2', '3', '4', '5'].map((x) => startTask(a.id, 'researcher', 'Task ' + x))); assert.equal(r.filter((x) => x.status === 'fulfilled').length, 3);
});
test('it is limited per network and per day, also at the same moment', async () => {
  assert.deepEqual([(await free('0x2', '2.2.2.2')).got, (await free('0x3', '2.2.2.2')).got, (await free('0x4', '2.2.2.2')).got], [true, true, false]);
  const r = await Promise.all(['5', '6', '7', '8', '9'].map((x) => free('0x' + x, x + '.0.0.1'))); assert.equal(r.filter((x) => x.got).length, 2); assert.equal(await freeLeft(), 0);
  await q(`update freed set at = now() - interval '25 hours'`); assert.equal(await freeLeft(), 4); await tick(); assert.equal((await q('select 1 from freed where net is not null')).length, 0); assert.equal((await free('0x2', '3.3.3.3')).got, false);
  process.env.FREE_TASKS_DAY = '0'; assert.equal(await freeLeft(), 0); assert.equal((await free('0x99', '4.4.4.4')).got, false);
});
test('one mailbox and one home network count once', async () => {
  assert.equal((await free('jo.hn+a@gmail.com', '1.0.0.1', 'email')).got, true); assert.equal((await free('john@googlemail.com', '1.0.0.2', 'email')).got, false); assert.equal((await free('john@x.com', '1.0.0.3', 'email')).got, true);
  assert.equal(net('2001:db8:1:2:aaaa::1'), net('2001:db8:1:2:bbbb:cccc:dddd:1')); assert.notEqual(net('2001:db8:1:2::1'), net('2001:db8:1:3::1')); assert.equal(net('1.2.3.4'), '1.2.3.4');
  assert.ok(!JSON.stringify(await q('select * from freed')).match(/john|gmail|1\.0\.0/));
});
test('the free credit does not pay for a computer, real money does', async () => {
  const a = await free('0x20', '5.5.5.5'); await tx((t) => addMoney(t, a.id, 200_000, 'x', 'back:zz' + a.id)); await assert.rejects(turnOn(a.id), /does not cover a computer/);
  await tx((t) => addMoney(t, a.id, 200_000, 'Added', 'pay:' + a.id)); assert.equal(typeof (await turnOn(a.id)), 'function');
});
test('the owner hears of a problem once, without secrets', async () => {
  const boss = await person(); await q(`insert into identities (kind, value, user_id) values ('eth', '0xaBc', $1)`, [boss]); await q(`insert into chats (kind, chat, user_id) values ('telegram', '42', $1)`, [boss]);
  for (let i = 0; i < 3; i++) await alarm('RUN', 'x' + i, new Error(`Failed after ${i}s for maya@shop.com with sk-or-v1-abcdefabcdefabcdefabcdef`));
  assert.equal(told.length, 1); assert.match(told[0], /^tg 42 Something broke in Worvane: RUN/); assert.ok(!/maya|abcdef/.test(told[0])); const [f] = await q('select n, text from faults'); assert.equal(f.n, 3); assert.ok(!/maya|abcdef/.test(f.text));
  for (let i = 0; i < 14; i++) await alarm('T' + 'abcdefghijklmnop'[i], new Error('Different')); assert.equal(told.length, 10, 'at most ten a day');
  await q(`update faults set told_at = now() - interval '2 days'`); await q('delete from chats'); await alarm('RUN', new Error('Without a chat')); assert.match(told.at(-1)!, /^mail boss@x.com/);
});
test('a full day limit and a broken task reach the owner', async () => {
  const a = await person(); await tx((t) => addMoney(t, a, 500_000, 'x', 'pay:' + a)); script.work = [new Error('No credit left at the model')]; await (await startTask(a, 'researcher', 'Compare')).work(); await new Promise((r) => setTimeout(r, 200)); assert.match((await q('select text from faults')).map((x) => x.text).join(), /No credit left/);
  process.env.DAILY_CAP_USD = '0'; await assert.rejects(startTask(a, 'researcher', 'Compare'), /busy/); delete process.env.DAILY_CAP_USD; await new Promise((r) => setTimeout(r, 200)); assert.match((await q(`select text from faults where tag = 'CAP'`))[0].text, /owner page/);
});
test('an account from before keeps what it was given, and its own money is not taken for free credit', async () => {
  const a = await free('0x77', '7.1.1.1'); await q(`update ledger set micros = 1000000 where user_id = $1 and ref like 'free:%'`, [a.id]); await tx((t) => addMoney(t, a.id, 5_000_000, 'Added', 'pay:o' + a.id));
  assert.equal((await has(a.id)).trial!.left, 1_000_000); for (const x of ['One', 'Two', 'Three']) await (await startTask(a.id, 'researcher', x)).work(); assert.equal((await has(a.id)).balance, 5_000_000);
});
