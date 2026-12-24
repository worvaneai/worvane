import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import '../support/parts';
import { q, tx } from '../../lib/core/db';
import { APPS, appList, appOpen } from '../../lib/channels/apps';
import { addMoney } from '../../lib/money/money';
import { telegramApp, telegramSecret, tendTelegram } from '../../lib/channels/notify';
import { askPayout, canTake, leastOut, myPayouts, returnPayout, sentPayout } from '../../lib/money/payout';
import { setup } from '../../lib/core/setup';
import { dailyCap, overview, startTask } from '../../lib/agents/tasks';
import { payClosed } from '../../lib/money/where';

const W = '0x19E7E376E7C213B7E7e7e46cc70A5dD086DAff2A', S = 'GmaDrppBC7P5ARKV8g3djiwP89vz1jLK23V2GBjuAEGB', H = '0x' + 'ab'.repeat(32);
const real = globalThis.fetch, env = { ...process.env }; const calls: [string, any][] = []; const told: string[] = []; let n = 0, me = '';
const person = async (paid = 0, free = 0) => { const id = 'p' + ++n; await q('insert into users (id, name) values ($1, $1)', [id]); if (paid) await tx((t) => addMoney(t, id, paid, 'Added', 'pay:base:' + id)); if (free) await tx((t) => addMoney(t, id, free, 'free', 'free:' + id)); return id; };
const bal = async (id = me) => (await overview(id)).balance;
before(() => { globalThis.fetch = (async (u: any, o: any) => { const s = String(u); if (/api.telegram.org/.test(s)) { const m = s.split('/').at(-1)!, b = JSON.parse(o.body); calls.push([m, b]); if (m === 'sendMessage') told.push(b.text); return Response.json({ ok: true, result: { username: 'worvane_bot' } }); } if (/resend/.test(s)) { told.push('mail ' + JSON.parse(o.body).to[0]); return Response.json({}); } return real(u, o); }) as any; });
after(() => { globalThis.fetch = real; });
beforeEach(async () => { for (const k of ['TELEGRAM_BOT_TOKEN', 'SITE_URL', 'OWNER', 'RESEND_API_KEY', 'EMAIL_FROM', 'PAY_CLOSED_IN', 'GOOGLE_APPS', 'PAY_KEY_EVM', 'TREASURY_EVM']) delete process.env[k]; told.length = 0; me = await person(20_000_000, 80_000); });
after(() => { process.env = env; });

test('money that was paid in and not used can go out, free credit cannot', async () => {
  assert.equal(await canTake(me), 20_000_000); const f = await person(0, 80_000); assert.equal(await canTake(f), 0); await assert.rejects(askPayout(f, 5, 'base', W), /up to \$0\.00/);
  await (await startTask(me, 'writer', 'Write')).work(); assert.equal(await canTake(me), 20_000_000); await tx((t) => addMoney(t, me, -8_000_000, 'x', 'x' + me)); assert.equal(await canTake(me), 12_020_000);
  await assert.rejects(askPayout(me, 4.99, 'base', W), /least/); await assert.rejects(askPayout(me, 12.03, 'base', W), /up to \$12\.02/); for (const bad of [NaN, -5, Infinity]) await assert.rejects(askPayout(me, bad, 'base', W), /least/);
  await askPayout(me, 12.02, 'base', W.toLowerCase()); assert.equal(await bal(), 0); assert.equal(await canTake(me), 0); assert.equal((await myPayouts(me))[0].address, W);
});
test('less than $5 can go out for 14 days after a payment, when it is all that is left', async () => {
  const p = await person(); await tx((t) => addMoney(t, p, 5_000_000, 'Added', 'pay:late' + p)); await tx((t) => addMoney(t, p, -2_004_000, 'x', 'y' + p));
  assert.deepEqual(await leastOut(p, await canTake(p)), { recent: true, least: 2_990_000 }); await assert.rejects(askPayout(p, 1, 'base', W), /least you can withdraw is \$2\.99/);
  await q(`update ledger set at = now() - interval '15 days' where user_id = $1`, [p]); assert.deepEqual(await leastOut(p, await canTake(p)), { recent: false, least: 5_000_000 }); await assert.rejects(askPayout(p, 2.99, 'base', W), /is \$5/);
  await q(`update ledger set at = now() - interval '13 days' where user_id = $1`, [p]); await askPayout(p, 2.99, 'base', W); assert.equal(await canTake(p), 6_000); assert.equal((await leastOut(p, 6_000)).least, 5_000_000);
});
test('wrong addresses are refused', async () => {
  for (const [c, a] of [['base', S], ['base', W.slice(0, -1)], ['base', W.replace('19E7', '19e7')], ['solana', W], ['solana', 'So11111111111111111111111111111111111111112x'], ['ethereum', W]] as const) await assert.rejects(askPayout(me, 5, c, a), /address|Choose/, a);
  Object.assign(process.env, { PAY_KEY_EVM: '0x' + '33'.repeat(32), TREASURY_EVM: '0x000000000000000000000000000000000000dEaD' }); await assert.rejects(askPayout(me, 5, 'base', '0x5CbDd86a2FA8Dc4bDdd8a8f69dBa48572EeC07FB'), /our own/); await askPayout(me, 5, 'solana', S);
});
test('two at once take the money once', async () => {
  const r = await Promise.allSettled([1, 2, 3].map(() => askPayout(me, 15, 'base', W))); assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1); assert.equal(await bal(), 5_080_000); await assert.rejects(askPayout(me, 5, 'base', W), /already on its way/);
});
test('it comes back once when cancelled or refused, and never after it was sent', async () => {
  const { id } = await askPayout(me, 10, 'base', W); await assert.rejects(returnPayout(id, await person(), 'x'), /no longer/); const r = await Promise.allSettled([returnPayout(id, me, 'c'), returnPayout(id, me, 'c'), returnPayout(id, null, 'o')]); assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1); assert.equal(await bal(), 20_080_000); assert.equal(await canTake(me), 20_000_000);
  const b = await askPayout(me, 10, 'base', W); await assert.rejects(sentPayout(b.id, 'done'), /Paste/); await sentPayout(b.id, 'https://basescan.org/tx/' + H); await assert.rejects(returnPayout(b.id, me, 'c'), /no longer/); await assert.rejects(sentPayout(b.id, H), /no longer/); assert.equal(await bal(), 10_080_000);
  const c = await askPayout(me, 5, 'base', W); await assert.rejects(sentPayout(c.id, H), /already used/); await returnPayout(c.id, null, 'Wrong'); await q('delete from users where id = $1', [me]); assert.equal((await q('select user_id, tx from payouts where id = $1', [b.id]))[0].user_id, null, 'the record of money sent stays');
});
test('the user and the owner hear of it', async () => {
  Object.assign(process.env, { TELEGRAM_BOT_TOKEN: '9:z', OWNER: 'boss@x.com', RESEND_API_KEY: 'k', EMAIL_FROM: 'a@x.com' }); await q(`insert into chats (kind, chat, user_id) values ('telegram', $1, $2)`, ['c' + me, me]); await q(`insert into identities (kind, value, user_id) values ('email', $1, $2)`, [me + '@x.com', me]);
  const { id } = await askPayout(me, 10, 'base', W); assert.match(told[0], /withdrawal of \$10\.00 to 0x19E7[\s\S]*Not you\? Cancel/); assert.ok(told.includes('mail ' + me + '@x.com') && told.includes('mail boss@x.com')); await sentPayout(id, H.replace('abab', 'cdcd')); assert.match(told.at(-1)!, /on its way to your wallet on Base[\s\S]*basescan/);
});
test('the limit is the owner\'s to set', async () => {
  delete process.env.DAILY_CAP_USD; assert.equal(await dailyCap(), 20); await q(`insert into settings (key, value) values ('cap', '0')`); await assert.rejects(startTask(me, 'writer', 'Write'), /busy/); await q(`update settings set value = '50' where key = 'cap'`); assert.equal(await dailyCap(), 50); await q(`delete from settings where key = 'cap'`);
});
test('crypto is closed where it may not be used to pay', () => {
  const from = (c?: string) => payClosed(new Headers(c ? { 'x-vercel-ip-country': c } : {})); assert.deepEqual(['ID', 'KP', 'id'].map(from), [true, true, true]); assert.deepEqual([from('US'), from('SG'), from()], [false, false, false]); process.env.PAY_CLOSED_IN = 'FR'; assert.deepEqual([from('ID'), from('FR')], [false, true]); process.env.PAY_CLOSED_IN = ''; assert.equal(from('ID'), false);
});
test('the Telegram bot sets itself up from its token', async () => {
  Object.assign(process.env, { TELEGRAM_BOT_TOKEN: '7:q', SITE_URL: 'https://worvane.test/' }); calls.length = 0; await tendTelegram(); assert.deepEqual(calls.map((c) => c[0]), ['getMe', 'setWebhook', 'setMyDescription', 'setMyShortDescription', 'setMyCommands']); assert.equal(calls[1][1].url, 'https://worvane.test/api/telegram'); assert.equal(calls[1][1].secret_token, telegramSecret()); assert.equal(telegramSecret(), createHash('sha256').update('worvane telegram 7:q').digest('hex')); assert.equal((await telegramApp())!.name, 'worvane_bot'); await tendTelegram(); assert.equal(calls.length, 5);
});
test('Google apps open one by one, and set-up never shows a key', async () => {
  Object.assign(process.env, { GOOGLE_CLIENT_ID: 'g', GOOGLE_CLIENT_SECRET: 'verysecret', OWNER: W }); assert.equal(await appOpen('gmail', me), false); { const o = await overview(me); assert.equal(o.mail, false); assert.deepEqual(o.apps, []); } process.env.GOOGLE_APPS = 'calendar, sheets'; assert.deepEqual((await appList(me)).filter((a) => a.ready).map((a) => a.id), ['calendar', 'sheets']); assert.ok(APPS.gmail);
  await q(`insert into identities (kind, value, user_id) values ('eth', $1, $2)`, [W, me]); assert.equal(await appOpen('gmail', me), true);
  const K = '0x' + '33'.repeat(32); Object.assign(process.env, { PAY_KEY_EVM: K, TREASURY_EVM: 'nonsense' }); let s = await setup(); const e = () => s.find((x) => x.name.startsWith('Payments with ETH'))!; assert.equal(e().state, 'bad'); process.env.TREASURY_EVM = '0x5CbDd86a2FA8Dc4bDdd8a8f69dBa48572EeC07FB'; s = await setup(); assert.match(e().note, /another wallet/); process.env.TREASURY_EVM = W; s = await setup(); assert.equal(e().state, 'ok'); assert.ok(!JSON.stringify(s).includes('3333') && !JSON.stringify(s).includes('verysecret'));
});
