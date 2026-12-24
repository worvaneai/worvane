import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leafOf } from '../../lib/onchain/leaf';
import { shapesOf } from '../../lib/onchain/shapes';
import { countable } from '../../lib/core/count';

test('a fingerprint has one picture, and one cent more changes nearly all of it', () => {
  const r = { no: 9, worker: 'Researcher', paid: 80_000, back: 0, from: 1798099549, to: 1798099571, mark: '0x5ce3c1c9a82fe933e34ea11c80b351f224a0ff04bae74dd2ee52bd654c18771f' as const };
  const a = leafOf(r), b = leafOf({ ...r, paid: 90_000 });
  assert.equal(a, '0xb1eb87c663c817a18f03bee5dc79a06284b8701aacd370909b15b126a87dd0c7');
  assert.equal([...a.slice(2)].filter((c, i) => c !== b.slice(2)[i]).length, 61);
  assert.equal(shapesOf(a), shapesOf(a)); assert.notEqual(shapesOf(a), shapesOf(b));
  const each = [...'0123456789abcdef'].map((c) => shapesOf('0x' + c)); assert.equal(new Set(each).size, 16);
  assert.ok(each.every((d) => /^[MHVAZ\d .-]+$/.test(d)));
});
test('visits are counted without what is private in an address', () => {
  const at = (p: string) => countable('https://worvane.xyz' + p).replace('https://worvane.xyz', '');
  assert.equal(at('/answer/rvYHU0OpqVunoMXkPMDoHvZ5'), '/answer'); assert.equal(at('/app/t/abc?x=1#y'), '/app'); assert.equal(at('/r/my-divorce-1a2b'), '/r');
  assert.equal(at('/receipts/9'), '/receipts/9'); assert.equal(at('/?utm_source=x&key=secret'), '/?utm_source=x'); assert.equal(at('/sign-in?to=/app/t/abc'), '/sign-in');
  assert.equal(at('/report?page=my-slug'), '/report');
});
