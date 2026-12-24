import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { call, say, script } from '../support/parts';
import { api, command, discord, dms, otherKey, press, signed, under } from '../support/discord';
import { receive } from '../../lib/channels/commands';
import { discordApp, plain, tendDiscord } from '../../lib/channels/discord';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';
import { overview, startTask, tick } from '../../lib/agents/tasks';
import { saveApp } from '../../lib/channels/apps';

const real = globalThis.fetch;
const mails: string[] = [];
let n = 0, me = '', dc = '';
const go = async (x: { token: string; req: Request }) => { const r = await receive(x.req); const now = r.now.status === 200 ? await r.now.json() : r.now.status; await r.work?.(); return { now: now as any, out: under(x.token) }; };
const person = async (micros: number) => { const id = 'd' + ++n; await q('insert into users (id, name) values ($1, $1)', [id]); if (micros) await tx((t) => addMoney(t, id, micros, 'start', 'gift:' + id)); return id; };
const code = async (u: string, c = 'ABCD' + String(++n).padStart(4, '2')) => { await q(`insert into proofs (id, kind, value, secret, expires_at) values ($1, 'discord', $2, '', now() + interval '15 minutes')`, ['dc:' + c, u]); return c; };
const text = (c: any) => c.embeds[0].description as string;
const ids = (c: any) => c.components.flatMap((r: any) => r.components).map((b: any) => b.custom_id ?? b.url);

before(async () => {
  Object.assign(process.env, { DISCORD_BOT_TOKEN: 'dc-token', SITE_URL: 'https://worvane.test', APP_SECRET: 'x'.repeat(40) });
  globalThis.fetch = (async (u: any, o: any) => { const s = String(u?.url ?? u); if (/userinfo/.test(s)) return Response.json({ email: 'maya@x.com' }); if (/messages\/send/.test(s)) { mails.push(Buffer.from(JSON.parse(o.body).raw, 'base64url').toString()); return Response.json({ id: '1' }); } return (await api(s, o)) ?? real(u, o); }) as any;
  discord.post = async (r) => (await receive(r)).now;
  assert.equal(await discordApp(), undefined); assert.equal((await receive(signed({ type: 1 }))).now.status, 401, 'nothing is believed before the set-up');
  await tick();
});
after(() => { globalThis.fetch = real; });
beforeEach(async () => { Object.assign(script, { work: [], read: [], learn: [], asks: [], page: 'page', route: 'researcher' }); discord.open = true; me = await person(500_000); dc = '1000' + n; await go(command(dc, 'connect', { code: await code(me) })); });

test('the bot sets itself up once, and again after a change', async () => {
  assert.equal(discord.config.interactions_endpoint_url, 'https://worvane.test/api/discord'); assert.deepEqual(discord.commands.map((c) => c.name), ['ask', 'waiting', 'balance', 'connect', 'disconnect']);
  const calls = discord.calls; await tendDiscord(); assert.equal(discord.calls, calls);
  process.env.SITE_URL = 'https://new.test'; await tendDiscord(); assert.equal(discord.calls, calls, 'waits five minutes between tries'); await q(`update settings set value = (now() - interval '1 hour')::text where key = 'discord-setup'`); await tendDiscord(); assert.equal(discord.config.interactions_endpoint_url, 'https://new.test/api/discord'); process.env.SITE_URL = 'https://worvane.test';
  await q(`update settings set value = (now() - interval '1 hour')::text where key = 'discord-setup'`); await tendDiscord();
});
test('only what Discord signed now is taken', async () => {
  const st = async (r: Request) => (await receive(r)).now.status;
  assert.equal(await st(signed({ type: 1 })), 200); assert.equal(await st(signed({ type: 1 }, undefined, otherKey)), 401); assert.equal(await st(signed({ type: 1 }, 1_700_000_000)), 401);
  const good = signed({ type: 1 }); assert.equal(await st(new Request(good.url, { method: 'POST', headers: good.headers, body: '{"type":2}' })), 401); assert.equal(await st(new Request(good.url, { method: 'POST', body: '{"type":1}' })), 401);
  assert.equal(await st(signed({ type: 2, application_id: 'someone else', token: 'x' })), 400);
});
test('a code connects one account, once', async () => {
  const c = await code(me); const a = await go(command('77', 'connect', { code: ` ${c.toLowerCase()} ` }, { context: 0 }));
  assert.equal(a.now.type, 5); assert.equal(a.now.data.flags, 64); assert.match(text(a.out[0]), /You are connected[\s\S]*direct message/); assert.equal(dms('77').length, 1);
  assert.match(text((await go(command('78', 'connect', { code: c }))).out[0]), /not right/);
  assert.match(text((await go(command('78', 'ask', { task: 'Compare' }))).out[0]), /Connect your Worvane account/);
  for (let i = 0; i < 10; i++) await go(command('78', 'connect', { code: 'WRONG' + i + i + i })); assert.match(text((await go(command('78', 'connect', { code: await code(me) }))).out[0]), /Too many tries/);
  await go(command('77', 'disconnect')); assert.match(text((await go(command('77', 'balance'))).out[0]), /Connect your/);
});
test('a task is answered under its command, and only its owner sees it in a server', async () => {
  script.work = [say('**Kobo** wins.\n\n| Model | Price |\n|---|---|\n| Kobo | $139 |\n\n[bad](https://evil.test) @everyone')]; const before = dms(dc).length;
  const r = await go(command(dc, 'ask', { task: 'Compare two readers' }, { context: 0 }));
  assert.equal(r.now.data.flags, 64); assert.equal(r.out.length, 1); assert.match(text(r.out[0]), /^Kobo wins\.[\s\S]*Kobo · \$139[\s\S]*bad \(https:\/\/evil\.test\)/); assert.match(ids(r.out[0])[0], /^https:\/\/worvane\.test\/app\/t\//);
  assert.equal(discord.sent.filter((s) => s.where === 'answer').some((s) => /Researcher is on it\. \$0\.08/.test(text(s.c))), true); assert.equal(dms(dc).length, before, 'not sent twice');
  const o: any = await overview(me); assert.equal(o.balance, 420_000); assert.match(text((await go(command(dc, 'balance'))).out[0]), /\$0\.42/); assert.equal((await go(command(dc, 'balance'))).now.data.flags, undefined);
});
test('no money and a failed task are said plainly', async () => {
  await tx((t) => addMoney(t, me, -500_000, 'x', 'x' + me)); let r = await go(command(dc, 'ask', { task: 'Compare' })); assert.match(text(r.out[0]), /balance is too low/); assert.deepEqual(ids(r.out[0]), ['https://worvane.test/app/balance']);
  await tx((t) => addMoney(t, me, 500_000, 'x', 'y' + me)); script.work = [new Error('no model')]; r = await go(command(dc, 'ask', { task: 'Compare' })); assert.match(text(r.out[0]), /money is back/); assert.equal((await overview(me)).balance, 500_000);
});
test('an approval shows everything, works once and only for its owner', async () => {
  await saveApp(me, 'gmail', { access_token: 'tok', refresh_token: 'ref', expires_in: 3600, scope: 'openid https://www.googleapis.com/auth/gmail.modify' });
  const mail = { to: 'dana@x.com', subject: 'Dates', text: 'Hi [Dana](https://evil.test), ||hidden|| *Thursday* works.' }; mails.length = 0; const before = dms(dc).length;
  script.work = [call('mail_send', mail), say('Waiting for your yes.')]; const r = await go(command(dc, 'ask', { task: 'Answer Dana', worker: 'assistant' }));
  assert.equal(r.out.length, 2); assert.equal(dms(dc).length, before); const c = r.out[1]; assert.equal(text(c), plain('Send this email to dana@x.com?\n\nSubject: Dates\n\n' + mail.text)); assert.ok(text(c).includes('\\|\\|hidden')); assert.deepEqual(ids(c).map((x: string) => x[0]), ['y', 'n']);
  const w = await go(command(dc, 'waiting')); assert.equal(text(w.out[0]), text(c));
  const them = '99' + n; await go(command(them, 'connect', { code: await code(await person(0)) })); const x = await go(press(them, ids(c)[0], c)); assert.equal(mails.length, 0); assert.match(text(x.out[0]), /already answered/); assert.match(text((await go(press('98', ids(c)[0], c))).out[0]), /no longer in use/); assert.equal(mails.length, 0);
  const p = await go(press(dc, ids(c)[0], c)); assert.deepEqual(p.now, { type: 7, data: { components: [] } }); assert.equal(mails.length, 1); assert.match(text(p.out[0]), /Sent to dana/); assert.deepEqual(p.out[0].components, []);
  const again = await go(press(dc, ids(c)[0], c)); assert.equal(mails.length, 1); assert.match(text(again.out[0]), /already answered/); assert.match(text((await go(command(dc, 'waiting'))).out[0]), /Nothing is waiting/);
  script.work = [call('mail_send', { ...mail, text: 'Long words here. '.repeat(400) }), say('Waiting.')]; const l = await go(command(dc, 'ask', { task: 'Again', worker: 'assistant' })); assert.match(text(l.out[1]), /This one is long/); assert.match(ids(l.out[1])[0], /^https:/);
  script.work = [call('mail_send', mail), say('Waiting.')]; await (await startTask(me, 'assistant', 'From the website')).work(); assert.equal(dms(dc).length, before + 1); assert.match(ids(dms(dc).at(-1))[0], /^y:/);
});
test('many approvals stay within what Discord allows', async () => {
  await saveApp(me, 'gmail', { access_token: 'tok', refresh_token: 'ref', expires_in: 3600, scope: 'openid https://www.googleapis.com/auth/gmail.modify' });
  script.work = [...Array.from({ length: 7 }, (_, i) => call('mail_send', { to: `p${i}@x.com`, subject: 's', text: 't' })), say('Waiting.')]; const r = await go(command(dc, 'ask', { task: 'Write to all', worker: 'assistant' }));
  assert.equal(r.out.length, 6); assert.match(text(r.out[5]), /More is waiting/); const w = await go(command(dc, 'waiting')); assert.equal(w.out.length, 6); assert.match(text(w.out[5]), /more in Worvane/);
});
test('a file comes from Discord only and goes in with the task', async () => {
  discord.files['/a/notes.txt'] = Buffer.from('hello from Discord'); script.route = 'writer'; script.work = [call('read_file', { name: 'notes.txt' }), call('save_document', { name: 'Page', format: 'md', text: '# Hi' }), say('Done.')];
  const f = (url: string, filename = 'notes.txt', size = 18) => ({ file: { url, filename, size } });
  const r = await go(command(dc, 'ask', { task: 'Use my notes' }, f('https://cdn.discordapp.com/a/notes.txt?ex=1'))); assert.match(script.asks.at(-2)!, /hello from Discord/); assert.match(text(r.out[0]), /^Done\.\n\nReady in Worvane: Page\\\.md|^Done\.\n\nReady in Worvane: Page\.md/);
  const bad = async (x: any, o: any = {}) => text((await go(command(dc, 'ask', { task: 'Use my notes', ...o }, x))).out[0]); const b = (await overview(me)).balance;
  assert.match(await bad(f('http://169.254.169.254/latest')), /could not be read/); assert.match(await bad(f('https://cdn.discordapp.com.evil.test/a/notes.txt')), /could not be read/); assert.match(await bad(f('https://cdn.discordapp.com/a/x.exe', 'x.exe')), /Add a sheet/); assert.match(await bad(f('https://cdn.discordapp.com/a/notes.txt', 'notes.txt', 9e6)), /too large/); assert.match(await bad(f('https://cdn.discordapp.com/a/notes.txt'), { worker: 'monitor' }), /does not work with files/);
  discord.files['/a/big.txt'] = Buffer.alloc(4_100_000, 'a'); assert.match(await bad(f('https://cdn.discordapp.com/a/big.txt', 'big.txt', 10)), /too large/); assert.equal((await overview(me)).balance, b);
});
test('alerts and schedules come as a direct message, also after Discord refused one', async () => {
  Object.assign(script, { plan: { url: 'https://shop.com/x', what: 'price', rule: 'below', number: 150, text: null }, page: 'Price $160 today', read: [{ line: 'Price $160 today', value: '$160', fits: true }] });
  const r = await go(command(dc, 'ask', { task: 'Tell me when shop.com/x is below $150', worker: 'monitor' })); assert.match(text(r.out[0]), /\$160/); assert.ok(discord.sent.some((s) => /Web Monitor is on it\. \$0\.02 a day/.test(text(s.c))));
  const look = async (v: string) => { script.page = `Price ${v} today`; script.read = [{ line: `Price ${v} today`, value: v, fits: true }]; await q('update watches set next_at = now() where task_id in (select id from tasks where user_id = $1)', [me]); await tick(); };
  const reach = async () => (await q('select reach from chats where chat = $1', [dc]))[0].reach;
  discord.open = false; await look('$140'); assert.equal(await reach(), false); discord.open = true; await look('$170'); await look('$130'); assert.equal(await reach(), true); assert.match(text(dms(dc).at(-1)), /\$130/);
  const { work } = await startTask(me, 'writer', 'Weekly report', { spec: { every: 'day', at: '08:00' } }); script.work = [say('Here it is.')]; await work(); assert.match(text(dms(dc).at(-1)), /Weekly report\n\nHere it is/);
});
