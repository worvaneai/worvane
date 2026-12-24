import { test } from 'node:test';
import assert from 'node:assert/strict';
import { say, script } from '../support/parts';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';
import { overview, replyTask, startTask } from '../../lib/agents/tasks';
import { isLater, pickFrom } from '../../lib/agents/workers';

test('a worker that cannot do its work yet takes no money, and opens for who has an app', async () => {
  await q(`insert into users (id, name) values ('l1', 'l1')`); await tx((t) => addMoney(t, 'l1', 5_000_000, 'start', 'gift:l1'));
  assert.equal(isLater('assistant'), false); assert.ok('assistant' in pickFrom());
  script.work = [say('Done.')]; const old = await startTask('l1', 'assistant', 'What is on my calendar?'); await old.work(); const was = (await overview('l1')).balance;
  process.env.NEXT_PUBLIC_LATER = 'assistant';
  try {
    assert.equal(isLater('assistant'), true); assert.equal(isLater('writer'), false); assert.ok(!('assistant' in pickFrom()));
    await assert.rejects(startTask('l1', 'assistant', 'What is on my calendar?'), /opens later.*paid nothing/); await assert.rejects(replyTask('l1', old.id, 'And tomorrow?'), /opens later/);
    assert.equal((await overview('l1')).balance, was); await (await startTask('l1', 'writer', 'A short note')).work();
    await q(`insert into apps (user_id, app, secret) values ('l1', 'notion', 'x')`); await startTask('l1', 'assistant', 'Make a page');
  } finally { delete process.env.NEXT_PUBLIC_LATER; }
});
