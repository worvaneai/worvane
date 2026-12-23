import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { q, tx } from '../lib/db';
import { addMoney } from '../lib/money';
import { overview, replyTask, setWatch, startTask, taskView, tick } from '../lib/tasks';

let seen: string[] = [], answer: any, looks: any[] = [];
const watch = { url: 'https://shop.com/x', what: 'price', rule: 'below', number: 150, text: null };
const seenAt = (value: string) => ({ value, page: value, met: false, at: '' });
(globalThis as any).__worvaneEngine = {
  research: async ({ ask, onStep, onFrame }: any) => { seen.push(ask); onStep({ n: 0, do: 'open', text: 'https://a.com', state: 'start' }); await onFrame(0, 'https://a.com', Buffer.from([1, 2, 3])); onStep({ n: 0, do: 'open', text: 'https://a.com', state: 'done' }); if (answer instanceof Error) throw answer; return answer; },
  plan: async () => ({ watch: { ...watch }, aiUsd: 0.0001 }),
  look: async (_w: any, last: any) => { const l = looks.shift(); if (l instanceof Error) throw l; return { status: last ? 'changed' : 'first', alert: false, message: 'm', read: 'direct', usd: 0.0002, ...l }; },
};
let n = 0, me = '', other = '';
const bal = async (u = me) => (await overview(u)).balance;
const person = async (micros: number) => { const id = 'u' + ++n; await q('insert into users (id, name) values ($1, $1)', [id]); if (micros) await tx((t) => addMoney(t, id, micros, 'start', 'gift:' + id)); return id; };
beforeEach(async () => { seen = []; looks = []; answer = { answer: 'Yes.', checked: true, usd: 0.01 }; me = await person(200_000); other = await person(0); });

test('a task is paid, done and shown to its owner only', async () => {
  const { id, work } = await startTask(me, 'researcher', 'Compare two readers');
  assert.equal(await bal(), 120_000);
  assert.equal((await taskView(me, id)).status, 'working');
  await work();
  const t: any = await taskView(me, id);
  assert.equal(t.status, 'done'); assert.equal(t.runs[0].answer, 'Yes.'); assert.equal(t.runs[0].steps[0].state, 'done'); assert.equal(t.frames.length, 1);
  assert.equal((await overview(me)).tasks[0].spent, 80_000);
  await assert.rejects(taskView(other, id), /gone/);
  await assert.rejects(replyTask(other, id, 'hello'), /gone/);
});
test('a reply carries the earlier chat and memory, and costs again', async () => {
  await q(`insert into memory (id, user_id, line) values ($1, $2, 'Prefers short answers')`, ['m' + n, me]);
  const { id, work } = await startTask(me, 'researcher', 'Compare two readers'); await work();
  await (await replyTask(me, id, 'And a third?'))();
  assert.match(seen[1], /Prefers short answers[\s\S]*Compare two readers[\s\S]*Yes\.[\s\S]*request now:\nAnd a third\?/);
  assert.equal(await bal(), 40_000);
  await assert.rejects(replyTask(me, id, 'More'), /balance is too low/);
  assert.equal(((await taskView(me, id)) as any).status, 'done');
});
test('a failed task is paid back once', async () => {
  answer = new Error('no sandbox');
  const { id, work } = await startTask(me, 'researcher', 'Compare two readers'); await work(); await work();
  assert.equal(await bal(), 200_000); assert.equal((await taskView(me, id)).status, 'failed');
  assert.equal((await overview(me)).tasks[0].spent, 0);
});
test('a failed reply keeps the earlier answer', async () => {
  const { id, work } = await startTask(me, 'researcher', 'Compare two readers'); await work();
  answer = new Error('x'); await (await replyTask(me, id, 'And now?'))();
  assert.equal((await taskView(me, id)).status, 'done'); assert.equal(await bal(), 120_000);
});
test('no money, no task, also when two start together', async () => {
  await assert.rejects(startTask(other, 'researcher', 'Compare'), /balance is too low/);
  assert.equal((await overview(other)).tasks.length, 0);
  const r = await Promise.allSettled([1, 2, 3].map((i) => startTask(me, 'researcher', 'Compare ' + i)));
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 2); assert.equal(await bal(), 40_000);
});
test('a task whose server went away is closed and paid back', async () => {
  const { id } = await startTask(me, 'researcher', 'Compare two readers');
  await tick(); assert.equal((await taskView(me, id)).status, 'working');
  await q(`update runs set created_at = now() - interval '8 minutes' where task_id = $1`, [id]);
  await tick(); assert.equal((await taskView(me, id)).status, 'failed'); assert.equal(await bal(), 200_000);
});
test('a watch looks when due, alerts, and is paid per day', async () => {
  looks = [{ seen: seenAt('$160') }];
  const { id, work } = await startTask(me, 'monitor', 'Tell me when shop.com/x is below $150'); await work();
  assert.equal(await bal(), 180_000); assert.equal((await taskView(me, id)).status, 'watching');
  assert.equal((await tick()).looked, 0);
  const due = () => q('update watches set next_at = now() where task_id = $1', [id]);
  await due(); looks = [{ seen: seenAt('$140'), alert: true, message: 'price: $160 before, $140 now.' }];
  assert.deepEqual((await Promise.all([tick(), tick()])).map((x) => x.looked).sort(), [0, 1]);
  let o: any = await overview(me); assert.equal(o.balance, 180_000); assert.equal(o.tasks[0].alert, 'price: $160 before, $140 now.'); assert.equal(o.watches[0].value, '$140');
  await taskView(me, id); assert.equal((await overview(me)).tasks[0].alert, null);
  await q('update watches set next_at = now(), paid_until = now() where task_id = $1', [id]); looks = [{ seen: seenAt('$140') }];
  await tick(); o = await overview(me); assert.equal(o.balance, 160_000); assert.equal(o.tasks[0].spent, 40_000);
});
test('a watch stops when the money is gone or the page is dead', async () => {
  looks = [{ seen: seenAt('$160') }];
  const { id, work } = await startTask(me, 'monitor', 'watch shop.com/x'); await work();
  await tx((t) => addMoney(t, me, -180_000, 'x', 'x' + me));
  await q('update watches set next_at = now(), paid_until = now() where task_id = $1', [id]); await tick();
  let o: any = await overview(me); assert.equal(o.watches[0].on, false); assert.match(o.tasks[0].alert, /balance ran out/); assert.equal(o.balance, 0);
  await tx((t) => addMoney(t, me, 100_000, 'x', 'y' + me)); await setWatch(me, id, { on: true });
  for (let i = 0; i < 5; i++) { looks = [new Error('The page answered 500.')]; await q('update watches set next_at = now() where task_id = $1', [id]); await tick(); }
  o = await overview(me); assert.equal(o.watches[0].on, false); assert.match(o.tasks[0].alert, /five times/);
  await assert.rejects(setWatch(other, id, { on: true }), /gone/); await assert.rejects(setWatch(me, id, { every: 1 }), /Choose/);
});
test('a watch that cannot read its page costs nothing', async () => {
  looks = [{ status: 'unclear', message: 'I could not find "price" on the page.' }];
  const { id, work } = await startTask(me, 'monitor', 'watch shop.com/x'); await work();
  const t: any = await taskView(me, id); assert.equal(t.status, 'failed'); assert.match(t.runs[0].error, /could not find/); assert.equal(await bal(), 200_000);
  await assert.rejects(startTask(me, 'monitor', 'watch the news'), /address/);
});
test('the daily cap stops new tasks', async () => {
  process.env.DAILY_CAP_USD = '0.001'; await assert.rejects(startTask(me, 'researcher', 'Compare'), /busy/); delete process.env.DAILY_CAP_USD;
  assert.equal(await bal(), 200_000);
});
