import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
// The parts of Next that only exist inside a request.
const jar = new Map<string, string>();
(globalThis as any).__jar = { get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string) => void jar.set(k, v), delete: (k: any) => void jar.delete(typeof k === 'string' ? k : k.name) };
registerHooks({ resolve: (s, c, next) => (s === 'next/headers' ? { url: 'data:text/javascript,export const cookies=async()=>globalThis.__jar;export const headers=async()=>new Headers({"x-real-ip":"9.9.9.9"})', shortCircuit: true, format: 'module' } : next(s, c)) });
import { privateKeyToAccount } from 'viem/accounts';
import { q } from '../../lib/core/db';
const A = await import('../../lib/accounts/auth'); const { askPayout } = await import('../../lib/money/payout');

const real = globalThis.fetch; const mails: { to: string; text: string }[] = [];
before(() => { Object.assign(process.env, { RESEND_API_KEY: 'k', EMAIL_FROM: 'w@x.com', FREE_TASKS_DAY: '50' }); globalThis.fetch = (async (u: any, o: any) => { if (/resend/.test(String(u))) { const b = JSON.parse(o.body); mails.push({ to: b.to[0], text: b.text }); return Response.json({ id: '1' }); } return real(u, o); }) as any; });
after(() => { globalThis.fetch = real; });
const wallet = (n: number) => privateKeyToAccount(('0x' + String(n).padStart(64, '0')) as `0x${string}`);
const site = 'https://worvane.test';
const signIn = async (n: number) => { jar.clear(); const w = wallet(n); const m = await A.walletMessage('eth', w.address, site); await A.walletCheck(m.id, await w.signMessage({ message: m.message })); const u = (await A.user())!; await q(`update users set name = 'Sam' where id = $1 and name = ''`, [u.id]); return (await A.user())!; };
const code = (to: string) => mails.filter((m) => m.to === to && /code/.test(m.text)).at(-1)!.text.match(/\b(\d{6})\b/)![1];
const age = (value: string) => q(`update identities set at = now() - interval '4 days' where value = $1`, [value]);

test('a second way opens the same account, also after the first is gone', async () => {
  const u = await signIn(11); const w = wallet(11).address;
  await A.sendCode('sam@x.com', u); assert.match(mails.at(-1)!.text, /add this email to the Worvane account of Sam/); await assert.rejects(A.checkCode('sam@x.com', code('sam@x.com')), /ran out/, 'not a code to sign in with');
  assert.deepEqual(await A.checkCode('sam@x.com', code('sam@x.com'), u), { added: true }); assert.match(mails.at(-1)!.text, /can now also sign in/);
  jar.clear(); await A.sendCode('sam@x.com'); assert.equal((await A.checkCode('sam@x.com', code('sam@x.com')) as any).isNew, false); assert.equal((await A.user())!.id, u.id);
  await assert.rejects(A.dropWay(u.id, 'eth', w), /three days/); await A.dropWay(u.id, 'email', 'sam@x.com').then(() => assert.fail('too soon'), (e) => assert.match(e.message, /three days/), );
  await age('sam@x.com'); await A.dropWay(u.id, 'eth', w); assert.deepEqual((await A.waysOf(u.id)).map((x) => x.value), ['sam@x.com']); await assert.rejects(A.dropWay(u.id, 'email', 'sam@x.com'), /only way/);
});
test('a wallet is added only by its owner, to the account that asked', async () => {
  const thief = await signIn(21); const sam = await signIn(22); const w = wallet(23);
  const m = await A.walletMessage('eth', w.address, site, thief); assert.match(m.message, /Add this wallet to the Worvane account of Sam/); const sig = await w.signMessage({ message: m.message });
  await assert.rejects(A.walletCheck(m.id, sig, sam), /sign in again/); await assert.rejects(A.walletCheck(m.id, sig), /sign in again/); await assert.rejects(A.walletCheck(m.id, await wallet(24).signMessage({ message: m.message }), thief), /does not match/);
  const k = await A.walletMessage('eth', w.address, site, sam); assert.deepEqual(await A.walletCheck(k.id, await w.signMessage({ message: k.message }), sam), { added: true }); assert.equal((await signIn(23)).id, sam.id);
});
test('a way that has its own account stays there, and six is the most', async () => {
  const other = await signIn(31); const me = await signIn(32); await assert.rejects(A.addWay(me.id, 'eth', wallet(31).address), /account of its own/); await assert.rejects(A.addWay(me.id, 'eth', wallet(32).address), /already on this account/); assert.equal((await A.waysOf(other.id)).length, 1);
  const r = await Promise.allSettled([1, 2, 3, 4, 5, 6, 7].map((i) => A.addWay(me.id, 'email', `m${i}@x.com`))); assert.equal(r.filter((x) => x.status === 'fulfilled').length, 5);
});
test('someone who got in cannot lock the owner out, and a new wallet is not trusted yet', async () => {
  const u = await signIn(41); await age(wallet(41).address); await q(`insert into ledger (user_id, micros, label, ref) values ($1, 9000000, 'x', $2)`, [u.id, 'pay:' + u.id]);
  await A.addWay(u.id, 'eth', wallet(42).address); await assert.rejects(A.dropWay(u.id, 'eth', wallet(41).address), /three days/); await A.dropWay(u.id, 'eth', wallet(42).address); await A.addWay(u.id, 'eth', wallet(42).address);
  const known = async (id: string) => (await q('select known from payouts where id = $1', [id]))[0].known; await q(`update users set created_at = now() - interval '9 days' where id = $1`, [u.id]);
  const a = await askPayout(u.id, 5, 'base', wallet(42).address); assert.equal(await known(a.id), false); await q('delete from payouts where id = $1', [a.id]); await q('delete from ledger where ref = $1', ['out:' + a.id]); assert.equal(await known((await askPayout(u.id, 5, 'base', wallet(41).address)).id), true);
});
test('an added way does not earn another free task', async () => {
  const u = await signIn(51); await A.addWay(u.id, 'email', 'free@x.com'); await age(wallet(51).address); await A.dropWay(u.id, 'email', 'free@x.com'); jar.clear(); await A.sendCode('free@x.com'); await A.checkCode('free@x.com', code('free@x.com')); const n = (await A.user())!; assert.notEqual(n.id, u.id); assert.equal((await q('select 1 from ledger where user_id = $1', [n.id])).length, 0);
});
