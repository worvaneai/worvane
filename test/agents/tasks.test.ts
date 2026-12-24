import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { call, opened, say, script } from '../support/parts';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';
import { decide, overview, replyTask, setPlan, setWatch, startTask, taskView, tick } from '../../lib/agents/tasks';
import { saveApp } from '../../lib/channels/apps';
import { nextRun } from '../../lib/agents/workers';

const seenAt = (value: string) => { script.page = `Price ${value} today`; script.read = [{ line: `Price ${value} today`, value, fits: true }]; };
let n = 0, me = '', other = '';
const bal = async (u = me) => (await overview(u)).balance;
const person = async (micros: number) => { const id = 'u' + ++n; await q('insert into users (id, name) values ($1, $1)', [id]); if (micros) await tx((t) => addMoney(t, id, micros, 'start', 'gift:' + id)); return id; };
beforeEach(async () => { Object.assign(script, { work: [], read: [], learn: [], asks: [], page: 'page', plan: { url: 'https://shop.com/x', what: 'price', rule: 'below', number: 150, text: null } }); me = await person(200_000); other = await person(0); });

test('a task is paid, done and shown to its owner only', async () => {
  script.work = [call('search', { query: 'readers' }), call('open', { url: 'http://127.0.0.1:1/' }), say('Yes.')]; script.learn = ['Prefers small readers'];
  const { id, work } = await startTask(me, 'researcher', 'Compare two readers');
  assert.equal(await bal(), 120_000);
  assert.equal((await taskView(me, id)).status, 'working');
  await work();
  const t: any = await taskView(me, id);
  assert.equal(t.status, 'done'); assert.match(t.runs[0].answer, /^Yes\./); assert.equal(t.runs[0].steps[0].state, 'done'); assert.equal(t.runs[0].steps[1].state, 'failed'); assert.deepEqual((await overview(me)).memory.map((m) => m.line), ['Prefers small readers']);
  assert.equal((await overview(me)).tasks[0].spent, 80_000);
  await assert.rejects(taskView(other, id), /gone/);
  await assert.rejects(replyTask(other, id, 'hello'), /gone/);
});
test('a reply carries the earlier chat and memory, and costs again', async () => {
  await q(`insert into memory (id, user_id, line) values ($1, $2, 'Prefers short answers')`, ['m' + n, me]);
  const { id, work } = await startTask(me, 'researcher', 'Compare two readers'); await work();
  await (await replyTask(me, id, 'And a third?'))();
  assert.match(script.asks.at(-1)!, /Name: u\d+[\s\S]*Prefers short answers[\s\S]*Compare two readers[\s\S]*Yes\.[\s\S]*request now:\nAnd a third\?/);
  assert.equal(await bal(), 40_000);
  await assert.rejects(replyTask(me, id, 'More'), /balance is too low/);
  assert.equal(((await taskView(me, id)) as any).status, 'done');
});
test('a failed task is paid back once', async () => {
  script.work = [new Error('no model')];
  const { id, work } = await startTask(me, 'researcher', 'Compare two readers'); await work(); await work();
  assert.equal(await bal(), 200_000); assert.equal((await taskView(me, id)).status, 'failed');
  assert.equal((await overview(me)).tasks[0].spent, 0);
});
test('a failed reply keeps the earlier answer', async () => {
  const { id, work } = await startTask(me, 'researcher', 'Compare two readers'); await work();
  script.work = [new Error('x')]; await (await replyTask(me, id, 'And now?'))();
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
  await q(`update runs set created_at = now() - interval '15 minutes' where task_id = $1`, [id]);
  await tick(); assert.equal((await taskView(me, id)).status, 'failed'); assert.equal(await bal(), 200_000);
});
test('a watch looks when due, alerts, and is paid per day', async () => {
  seenAt('$160');
  const { id, work } = await startTask(me, 'monitor', 'Tell me when shop.com/x is below $150'); await work();
  assert.equal(await bal(), 180_000); assert.equal((await taskView(me, id)).status, 'watching');
  assert.equal((await tick()).looked, 0);
  const due = () => q('update watches set next_at = now() where task_id = $1', [id]);
  await due(); seenAt('$140');
  assert.deepEqual((await Promise.all([tick(), tick()])).map((x) => x.looked).sort(), [0, 1]);
  let o: any = await overview(me); assert.equal(o.balance, 180_000); assert.equal(o.tasks[0].alert, 'price: $160 before, $140 now.'); assert.equal(o.watches[0].value, '$140');
  await taskView(me, id); assert.equal((await overview(me)).tasks[0].alert, null);
  await q('update watches set next_at = now(), paid_until = now() where task_id = $1', [id]);
  await tick(); o = await overview(me); assert.equal(o.balance, 160_000); assert.equal(o.tasks[0].spent, 40_000);
});
test('a watch stops when the money is gone or the page is dead', async () => {
  seenAt('$160');
  const { id, work } = await startTask(me, 'monitor', 'watch shop.com/x'); await work();
  await tx((t) => addMoney(t, me, -180_000, 'x', 'x' + me));
  await q('update watches set next_at = now(), paid_until = now() where task_id = $1', [id]); await tick();
  let o: any = await overview(me); assert.equal(o.watches[0].on, false); assert.match(o.tasks[0].alert, /balance ran out/); assert.equal(o.balance, 0);
  await tx((t) => addMoney(t, me, 100_000, 'x', 'y' + me)); await setWatch(me, id, { on: true });
  for (let i = 0; i < 5; i++) { script.page = new Error('The page answered 500.') as any; await q('update watches set next_at = now() where task_id = $1', [id]); await tick(); }
  o = await overview(me); assert.equal(o.watches[0].on, false); assert.match(o.tasks[0].alert, /five times/);
  await assert.rejects(setWatch(other, id, { on: true }), /gone/); await assert.rejects(setWatch(me, id, { every: 1 }), /Choose/);
});
test('a watch that cannot read its page costs nothing', async () => {
  script.page = 'nothing here'; script.read = [{ line: '', value: '', fits: false }, { line: '', value: '', fits: false }];
  const { id, work } = await startTask(me, 'monitor', 'watch shop.com/x'); await work();
  const t: any = await taskView(me, id); assert.equal(t.status, 'failed'); assert.match(t.runs[0].error, /could not find|did not open/); assert.equal(await bal(), 200_000);
  await assert.rejects(startTask(me, 'monitor', 'watch the news'), /address/);
});
test('the daily cap stops new tasks', async () => {
  process.env.DAILY_CAP_USD = '0.001'; await assert.rejects(startTask(me, 'researcher', 'Compare'), /busy/); delete process.env.DAILY_CAP_USD;
  assert.equal(await bal(), 200_000);
});

test('files go in with a task, and only the owner\'s', async () => {
  const add = (id: string, u: string) => q(`insert into files (id, user_id, name, size, data) values ($1, $2, 'notes.txt', 5, 'hello')`, [id, u]);
  await add('f' + me, me); await add('f' + other, other);
  await assert.rejects(startTask(me, 'writer', 'Use my notes', { files: ['f' + other] }), /file is gone/); assert.equal(await bal(), 200_000);
  script.work = [call('read_file', { name: 'notes.txt' }), call('save_document', { name: 'Page', format: 'md', text: '# Hi' }), say('Done.')];
  const before = opened; const { id, work } = await startTask(me, 'writer', 'Use my notes', { files: ['f' + me] }); await work();
  assert.match(script.asks[1], /hello/); assert.equal(opened, before, 'no computer was needed');
  const t: any = await taskView(me, id); assert.deepEqual(t.files.map((f: any) => [f.name, f.made]), [['notes.txt', false], ['Page.md', true]]);
  assert.equal((await overview(other)).files.length, 0);
});
test('a scheduled task runs again by itself and stops without money', async () => {
  const { id, work } = await startTask(me, 'writer', 'Weekly report', { spec: { every: 'week', at: '16:00', day: 5 }, tz: 'America/Chicago' }); await work();
  let p = (await overview(me)).plans[0] as any; assert.equal(new Date(p.next).toLocaleString('en-US', { timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric' }), 'Fri 4 PM');
  assert.equal((await tick()).started, 0);
  await q('update plans set next_at = now() where task_id = $1', [id]);
  assert.deepEqual((await Promise.all([tick(), tick()])).map((x) => x.started).sort(), [0, 1]);
  assert.equal(((await taskView(me, id)) as any).runs.length, 2); assert.equal(await bal(), 80_000);
  for (let i = 0; i < 2; i++) { await q('update plans set next_at = now(), locked_until = null where task_id = $1', [id]); await tick(); }
  p = (await overview(me)).plans[0]; assert.equal(p.on, false); assert.match(p.note, /ran out/); assert.equal(await bal(), 20_000);
  await assert.rejects(setPlan(other, id, { on: true }), /gone/); await setPlan(me, id, { on: true, spec: { every: 'day', at: '07:00' } }); assert.equal((await overview(me)).plans[0].on, true);
});
test('times follow the clock where the user lives', () => {
  const at = (s: any, tz: string, from: string) => new Date(nextRun(s, tz, Date.parse(from))).toISOString();
  assert.equal(at({ every: 'day', at: '07:00' }, 'America/New_York', '2026-12-23T11:59:00Z'), '2026-12-23T12:00:00.000Z');
  assert.equal(at({ every: 'day', at: '07:00' }, 'America/New_York', '2026-12-23T12:00:00Z'), '2026-12-24T12:00:00.000Z');
  assert.equal(at({ every: 'day', at: '07:00' }, 'America/New_York', '2027-03-14T00:00:00Z'), '2027-03-14T11:00:00.000Z', 'after the clocks changed');
  assert.equal(at({ every: 'weekday', at: '09:30' }, 'Asia/Bangkok', '2026-12-25T03:00:00Z'), '2026-12-28T02:30:00.000Z');
  assert.equal(at({ every: 'month', at: '08:00', day: 1 }, 'UTC', '2026-12-23T00:00:00Z'), '2027-01-01T08:00:00.000Z');
});
test('an email waits for a yes, goes out once and as shown', async () => {
  const sent: any[] = []; const real = globalThis.fetch;
  globalThis.fetch = (async (u: any, o: any) => { u = String(u); if (/userinfo/.test(u)) return Response.json({ email: 'maya@x.com' }); if (/messages\/send/.test(u)) { sent.push([o.headers.authorization, Buffer.from(JSON.parse(o.body).raw, 'base64url').toString()]); return Response.json({ id: '1' }); } if (/messages\?/.test(u)) return Response.json({ messages: [{ id: 'a1' }] }); if (/messages\/a1/.test(u)) return Response.json({ snippet: 'Can we sign?', payload: { headers: [{ name: 'From', value: 'Dana <dana@x.com>' }, { name: 'Subject', value: 'Contract' }] } }); throw new Error('unexpected ' + u); }) as any;
  try {
    await saveApp(me, 'gmail', { access_token: 'tok', refresh_token: 'ref', expires_in: 3600, scope: 'openid https://www.googleapis.com/auth/gmail.modify' });
    assert.ok(!JSON.stringify(await q('select secret from apps where user_id = $1', [me])).includes('tok'));
    const mail = { to: 'dana@x.com\r\nBcc: evil@x.com', subject: 'Café dates', text: 'Hi Dana, Thursday works.' };
    script.work = [call('mail_search', { query: 'is:unread' }), call('mail_send', mail), say('Waiting for your yes.')];
    const { id, work } = await startTask(me, 'assistant', 'Answer Dana'); await work();
    assert.match(script.asks[1], /Dana <dana@x.com>/); assert.equal(sent.length, 0);
    const o: any = await overview(me); assert.equal(o.tasks[0].status, 'waiting'); const a = o.approvals[0]; assert.match(a.summary, /Send this email to dana@x.com/);
    await assert.rejects(decide(other, a.id, true), /already/);
    const both = await Promise.allSettled([decide(me, a.id, true), decide(me, a.id, true)]); assert.equal(both.filter((x) => x.status === 'fulfilled').length, 1);
    assert.equal(sent.length, 1); assert.equal(sent[0][0], 'Bearer tok'); assert.match(sent[0][1], /^To: dana@x.com Bcc: evil@x.com\r\nSubject: =\?UTF-8\?B\?/); assert.ok(!/\nBcc/.test(sent[0][1]));
    assert.equal((await taskView(me, id)).status, 'done');
    script.work = [call('mail_send', mail), say('Waiting.')]; const t2 = await startTask(me, 'assistant', 'Again'); await t2.work();
    await q('update apps set is_on = false where user_id = $1', [me]);
    assert.match((await decide(me, (await overview(me) as any).approvals[0].id, true)).result, /switched off/); assert.equal(sent.length, 1);
    script.work = [say('Connect Gmail.')]; await (await startTask(me, 'assistant', 'And again')).work(); assert.ok(!script.tools.includes('mail_send')); assert.match(script.asks.at(-1)!, /No apps are connected/);
  } finally { globalThis.fetch = real; }
});
test('a worker of the user\'s own gets its job and its tools', async () => {
  await q(`insert into workers (id, user_id, name, about, uses) values ($1, $2, 'Recipe Scout', 'Finds quick dinners for four.', '["files"]')`, ['w' + me, me]);
  await assert.rejects(startTask(other, 'my:w' + me, 'Dinner please'), /gone/);
  const { id, work } = await startTask(me, 'my:w' + me, 'Dinner please'); await work();
  assert.match(script.asks[0], /You are Recipe Scout[\s\S]*quick dinners/); assert.ok(script.tools.includes('python') && !script.tools.includes('search')); assert.equal((await taskView(me, id)).status, 'done');
});
