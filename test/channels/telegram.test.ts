import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { say as answer, script } from '../support/parts';
import { EXAMPLES, talk } from '../../lib/channels/chat';
import { MENU } from '../../lib/channels/notify';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';

const real = globalThis.fetch;
let sent: [string, any][] = [], n = 0, me = '', chat = 0;
const words = () => sent.filter((x) => x[0] === 'sendMessage').map((x) => x[1].text as string), keys = () => (sent.filter((x) => x[0] === 'sendMessage').at(-1)![1].reply_markup?.inline_keyboard ?? []).flat();
const write = async (text: string, x: object = {}) => { sent = []; await talk({ message: { chat: { id: chat, type: 'private' }, text, ...x } }); };
const press = async (data: string) => { sent = []; await talk({ callback_query: { id: 'c', data, message: { message_id: 5, chat: { id: chat, type: 'private' } } } }); };

before(() => {
  Object.assign(process.env, { TELEGRAM_BOT_TOKEN: '5:t', SITE_URL: 'https://worvane.test', APP_SECRET: 'x'.repeat(40) });
  globalThis.fetch = (async (u: any, o: any) => { const s = String(u?.url ?? u); if (/api\.telegram\.org/.test(s)) { sent.push([s.split('/').at(-1)!, JSON.parse(o.body)]); return Response.json({ ok: true, result: {} }); } return real(u, o); }) as any;
});
after(() => { globalThis.fetch = real; });
beforeEach(async () => { Object.assign(script, { work: [], read: [], learn: [], asks: [], page: 'page', route: 'researcher' }); me = 't' + ++n; chat = 5000 + n; await q('insert into users (id, name) values ($1, $1)', [me]); await tx((t) => addMoney(t, me, 500_000, 'start', 'gift:' + me)); await q(`insert into chats (kind, chat, user_id) values ('telegram', $1, $2)`, [String(chat), me]); });

test('a stranger is shown the way in, and nothing else happens', async () => {
  chat = 9; for (const t of ['/start', '/balance', 'Compare readers']) { await write(t); assert.match(words()[0], /not connected[\s\S]*first three tasks are free/); assert.deepEqual(keys().map((k: any) => k.url), ['https://worvane.test/app/apps#pocket', 'https://worvane.test/bots#telegram']); }
  await press('x:readers'); assert.match(words()[0], /no longer in use/); assert.equal((await q(`select 1 from tasks where user_id = $1`, [me])).length, 0);
  sent = []; await talk({ message: { chat: { id: chat, type: 'group' }, text: '/start' } }); assert.equal(sent.length, 0, 'silent in groups');
});
test('connecting greets with tasks that show their price', async () => {
  chat = 77; await q(`insert into proofs (id, kind, value, secret, expires_at) values ('tg:abcdefghijkl', 'telegram', $1, '', now() + interval '1 minute')`, [me]);
  await write('/start abcdefghijkl'); assert.match(words()[0], /You are connected[\s\S]*press one of these/); assert.equal(keys().length, EXAMPLES.length); assert.ok(keys().every((k: any) => /, \$0\.\d\d( a day)?$/.test(k.text) && k.callback_data.length <= 64));
  await write('/start abcdefghijkl'); assert.match(words()[0], /ran out/);
});
test('an example starts with one press, once, and types while it works', async () => {
  script.work = [answer('**Kobo** wins.')]; await press('x:readers');
  assert.deepEqual(words().slice(0, 2), ['“Compare three e-readers under $150”', 'Researcher is on it. $0.08.']); assert.ok(words().some((w) => /^Kobo wins\./.test(w))); assert.ok(sent.some((x) => x[0] === 'sendChatAction'));
  await press('x:readers'); assert.equal(words().length, 0); assert.match(sent[0][1].text, /started already/); assert.equal((await q('select 1 from tasks where user_id = $1', [me])).length, 1);
});
test('the menu answers every command it lists', async () => {
  for (const { command } of MENU) { await write('/' + command); assert.ok(words().length, command); }
  await write('/balance@WorvaneBot'); assert.match(words()[0], /\$0\.50/); assert.equal(keys()[0].url, 'https://worvane.test/app/balance');
  await write('/latest'); assert.match(words()[0], /no tasks yet/); script.work = [answer('Yes.')]; await write('Compare two readers'); await write('/latest'); assert.match(words()[0], /Compare two readers\nfinished/); assert.match(keys()[0].url, /\/app\/t\//);
  await write('/nonsense'); assert.equal(keys().length, EXAMPLES.length); await write('', { photo: [{}] }); assert.match(words()[0], /cannot read files/);
});
test('what waits is shown whole, and a no does nothing', async () => {
  await write('/waiting'); assert.match(words()[0], /Nothing is waiting/);
  script.work = [answer('Ok.')]; await write('Compare two readers'); const [r] = await q('select r.id, r.task_id from runs r join tasks t on t.id = r.task_id where t.user_id = $1', [me]), id = 'ap' + 'z'.repeat(10) + n;
  await q(`insert into approvals (id, user_id, task_id, run_id, app, action, summary, args, status) values ($1, $2, $3, $4, 'github', 'issue', 'Open an issue in acme/shop', $5, 'waiting')`, [id, me, r.task_id, r.id, JSON.stringify({ subject: 'Export stops', text: 'At row 1,000.' })]);
  await write('/waiting'); assert.match(words()[0], /Open an issue in acme\/shop[\s\S]*Subject: Export stops[\s\S]*At row 1,000\./); assert.deepEqual(keys().map((k: any) => k.callback_data), ['y:' + id, 'n:' + id]);
  const mine = chat; chat = 31337; await press('y:' + id); assert.match(words()[0], /no longer in use/, 'somebody else cannot press it'); chat = mine;
  await press('n:' + id); assert.match(words()[0], /Rejected\. Nothing was done/); await write('/waiting'); assert.match(words()[0], /Nothing is waiting/);
});
test('dear work is not started by itself, and an empty balance gets a way to fill it', async () => {
  script.route = 'builder'; await write('Make a site & shop for my bakery'); assert.match(words()[0], /Builder, which costs \$1\.00/); assert.equal(keys()[0].url, 'https://worvane.test/app?worker=builder&ask=Make%20a%20site%20%26%20shop%20for%20my%20bakery');
  script.route = 'researcher'; await tx((t) => addMoney(t, me, -500_000, 'x', 'x' + me)); await write('Compare two readers'); assert.match(words()[0], /balance is too low/); assert.equal(keys()[0].url, 'https://worvane.test/app/balance');
});
test('leaving asks first', async () => {
  await write('/disconnect'); assert.deepEqual(keys().map((k: any) => k.callback_data), ['bye:yes', 'bye:no']); await press('bye:no'); assert.match(words()[0], /stays connected/); await press('bye:yes'); assert.match(words()[0], /is disconnected/); await write('/balance'); assert.match(words()[0], /not connected/);
});
