import { test } from 'node:test';
import assert from 'node:assert/strict';
import { script } from '../support/parts';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';
import { stats } from '../../lib/agents/stats';
import { startTask } from '../../lib/agents/tasks';

test('every ended run is counted once, without a trace of who asked', async () => {
  assert.deepEqual([(await stats()).done, (await stats()).since, (await stats()).lit], [0, null, []]);
  await q(`insert into users (id, name) values ('s1', 'Maya')`); await tx((t) => addMoney(t, 's1', 1_000_000, 'Added', 'pay:s1'));
  const run = async (w: string, ask: string) => (await startTask('s1', w, ask)).work();
  await run('researcher', 'Secret plan'); await run('writer', 'A letter'); script.work = [new Error('down')]; await run('researcher', 'Fails');
  const s = await stats(); assert.deepEqual([s.done, s.failed, s.today, s.working, s.returned, s.days.length, s.days.at(-1)!.n], [2, 1, 2, 0, { tasks: 1, usd: 0.08 }, 30, 2]);
  assert.deepEqual(s.workers.map((w) => [w.id, w.done, w.failed]).sort(), [['researcher', 1, 1], ['writer', 1, 0]]); assert.deepEqual(s.lit.sort(), ['researcher', 'writer']);
  // The count stays when the account is gone, and nothing in it says whose it was.
  await q(`delete from users where id = 's1'`); assert.equal((await stats()).done, 2); assert.ok(!/s1|Maya|Secret|letter/.test(JSON.stringify([await stats(), await q('select * from pulse')])));
});
