import assert from 'node:assert/strict';
import test from 'node:test';
import { lock, markKey, unlock } from '../../lib/core/secret';

const env = (o: Record<string, string | undefined>) => { for (const k of ['APP_SECRET', 'PAY_KEY_EVM', 'VERCEL', 'OPEN', 'DATABASE_URL']) { if (o[k] === undefined) delete process.env[k]; else process.env[k] = o[k]; } };
const W = '0x' + '3a'.repeat(32), D = 'postgres://secret';
test('what was locked stays readable when the door opens and when a secret is added', () => {
  env({ VERCEL: '1', DATABASE_URL: D });
  const first = lock({ a: 1 });
  env({ VERCEL: '1', DATABASE_URL: D, PAY_KEY_EVM: W });
  assert.deepEqual(unlock(first), { a: 1 });
  const second = lock({ b: 2 }), m = markKey();
  env({ VERCEL: '1', OPEN: 'yes', DATABASE_URL: D, PAY_KEY_EVM: W.toUpperCase().replace('0X', '0x') + '\n' });
  assert.deepEqual(unlock(second), { b: 2 });
  assert.deepEqual(markKey(), m);
  assert.throws(() => unlock(first), 'the database address no longer opens anything once Worvane is open');
  env({ VERCEL: '1', OPEN: 'yes', PAY_KEY_EVM: W, APP_SECRET: 's'.repeat(40) });
  assert.deepEqual(unlock(second), { b: 2 });
  const third = lock({ c: 3 });
  env({ VERCEL: '1', OPEN: 'yes', PAY_KEY_EVM: W });
  assert.throws(() => unlock(third));
});
test('a changed text, another wallet, and no key at all', () => {
  env({ VERCEL: '1', OPEN: 'yes', PAY_KEY_EVM: W });
  const s = lock('x'), b = Buffer.from(s, 'base64'); b[30] ^= 1;
  assert.throws(() => unlock(b.toString('base64')));
  env({ VERCEL: '1', OPEN: 'yes', PAY_KEY_EVM: '0x' + '4b'.repeat(32) });
  assert.throws(() => unlock(s));
  env({ VERCEL: '1', OPEN: 'yes', DATABASE_URL: D });
  assert.throws(() => lock('x'), /Neither/);
});
