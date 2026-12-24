import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY, launchPlan } from '../../lib/agents/launch';
import { readTeam, teamMicros } from '../../lib/agents/workers';

test('the plan of a launch passes the same check as any other plan, in full, and costs what it says', () => {
  const long = 'x'.repeat(900), all = launchPlan({ name: long, what: long, kind: 'token', net: 'robinhood', address: '0x' + 'ab'.repeat(20), links: long, look: long });
  for (const p of [all, launchPlan({ ...EMPTY, name: 'Frog', what: 'A frog that sings.' })]) { assert.equal(p.parts.length, 7); assert.deepEqual(readTeam(p.parts), p.parts); assert.equal(teamMicros(p.parts), 1_840_000); assert.ok(p.text.length < 6000 && p.title.length <= 70); }
});
test('it repeats the address as given, and says when there is none', () => {
  const a = '0x322F0929c4625eD5bAd873c95208D54E1c003b2d', t = launchPlan({ ...EMPTY, name: 'Frog', what: 'A frog', kind: 'token', address: a });
  assert.ok(t.parts.at(-1)!.job.includes(a)); assert.match(t.parts.at(-1)!.job, /Never ask visitors to connect a wallet/); assert.match(t.text, /on Robinhood Chain/);
  assert.match(launchPlan({ ...EMPTY, name: 'Frog', what: 'A frog', kind: 'token' }).text, /comes with the launch/); assert.ok(!/contract/i.test(launchPlan({ ...EMPTY, name: 'Frog', what: 'A frog' }).text));
});
