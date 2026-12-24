import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { call, say, script } from '../support/parts';
import { boxes, fail } from '../support/host';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';
import { deskView, dropDesk, setDesk, tendDesks, turnOff, turnOn } from '../../lib/computers/desk';
import { overview, startTask, taskView } from '../../lib/agents/tasks';
import { AGENTS } from '../../lib/computers/machines';

let n = 0;
const person = async (usd: number) => { const id = 'd' + ++n; await q('insert into users (id, name) values ($1, $1)', [id]); if (usd) await tx((t) => addMoney(t, id, usd * 1e6, 'start', 'gift:' + id)); return id; };
const bal = async (u: string) => (await overview(u)).balance / 1e6;
const ago = (u: string, col: string, t: string) => q(`update desks set ${col} = now() - interval '${t}', tended_at = null where user_id = $1`, [u]);
const site = createServer((r, s) => { s.setHeader('content-type', 'text/html'); if (r.url === '/in') { s.setHeader('set-cookie', 'me=maya; Max-Age=9999; Path=/'); return s.end('<h1>Signed in</h1>'); } s.end(`<h1>${/me=maya/.test(r.headers.cookie ?? '') ? 'Hello Maya' : 'Please sign in'}</h1>`); }).listen(8954);
after(() => { site.close(); for (const b of boxes.values()) b.run.forEach((p) => p.kill()); });
const on = async (u: string) => { await (await turnOn(u))!(); const v: any = await deskView(u); assert.equal(v.status, 'on', v.note); return v; };
const api = (v: any, path: string, o: any = {}) => fetch(v.way.desk + path, { ...o, headers: { 'x-token': v.way.token, ...o.headers } });
const read = async (v: any, id: string, want: RegExp) => { let at = 0, all = ''; for (let i = 0; i < 40; i++) { const r: any = await (await api(v, `/out?id=${id}&at=${at}`)).json(); at = r.at; all += Buffer.from(r.data, 'base64'); if (want.test(all)) return all; } throw new Error('never saw ' + want + ' in ' + all); };

test('terminal, own agent and files, kept after it was off', async () => {
  const u = await person(5); let v = await on(u);
  assert.equal((await api(v, '/stat', { headers: { 'x-token': 'x' } })).status, 403); assert.equal((await fetch(v.way.browser + '/?t=x')).status, 403);
  await api(v, '/open', { method: 'POST', body: JSON.stringify({ id: 'main', cols: 90, rows: 30 }) });
  await api(v, '/keys?id=main', { method: 'POST', body: 'echo hi-$((40+2)) > note.txt; cat note.txt; env | grep -cE "^DESK_|^BROWSER_"; stty size\n' });
  const out = await read(v, 'main', /30 90/); assert.match(out, /hi-42/); assert.match(out, /\n0\r?\n/, 'no key in the terminal');
  await api(v, '/open', { method: 'POST', body: JSON.stringify({ id: 'agent', cols: 80, rows: 24, run: 'claude' }) }); await read(v, 'agent', /Sign in with your own account/);
  await api(v, '/keys?id=agent', { method: 'POST', body: 'ok\n' }); await read(v, 'agent', /you said: ok/);
  assert.equal((await api(v, '/open', { method: 'POST', body: JSON.stringify({ id: 'x', cols: 80, rows: 24, run: 'rm -rf /' }) })).status, 400);
  assert.deepEqual(((await (await api(v, '/files')).json()) as any).rows.map((r: any) => r.name), ['note.txt']);
  for (const p of ['../desk.py', '/../../etc/passwd', '..']) assert.notEqual((await api(v, '/file?path=' + encodeURIComponent(p))).status, 200, p);
  await api(v, '/file?path=' + encodeURIComponent('up load.bin'), { method: 'POST', body: Buffer.from([1, 0, 255]) });
  await turnOff(u); assert.equal(((await deskView(u)) as any).status, 'off'); assert.equal(((await deskView(u)) as any).way, null);
  const w = await on(u); assert.notEqual(w.way.token, v.way.token); v = w;
  assert.equal(await (await api(v, '/file?path=note.txt')).text(), 'hi-42\n'); assert.deepEqual([...new Uint8Array(await (await api(v, '/file?path=' + encodeURIComponent('up load.bin'))).arrayBuffer())], [1, 0, 255]);
  await dropDesk(u); assert.equal(((await deskView(u)) as any).status, 'none'); assert.equal(boxes.size, 0);
});
test('time and work are billed once, and it goes off without use or money', async () => {
  const u = await person(5); await on(u); await ago(u, 'paid_to', '2 hours');
  await Promise.all([tendDesks(), tendDesks()]); let b = await bal(u); assert.ok(Math.abs(b - 4.76) < 0.02, String(b));
  await q('update desks set seen_at = now(), keep_on = false where user_id = $1', [u]); await ago(u, 'seen_at', '20 minutes'); await tendDesks(); assert.equal(((await deskView(u)) as any).status, 'on');
  await ago(u, 'seen_at', '40 minutes'); await setDesk(u, { keep: true }); await ago(u, 'seen_at', '40 minutes'); await tendDesks(); assert.equal(((await deskView(u)) as any).status, 'on', 'kept on');
  await setDesk(u, { keep: false }); await ago(u, 'seen_at', '40 minutes'); await tendDesks();
  let v: any = await deskView(u); assert.equal(v.status, 'off'); assert.match(v.note, /30 minutes without you/);
  b = await bal(u); assert.ok(Math.abs(b - 4.59) < 0.02, 'one hour of work was added at the end: ' + b);
  assert.equal((await q(`select count(*)::int as n from ledger where user_id = $1 and label = 'Your computer'`, [u]))[0].n, 1);
  await on(u); await q('update ledger set micros = 0 where user_id = $1 and micros > 0', [u]); await tx((t) => addMoney(t, u, 500_000, 'x', 'x' + u)); await ago(u, 'paid_to', '9 hours'); await setDesk(u, { keep: true }); await ago(u, 'paid_to', '9 hours'); await tendDesks();
  v = await deskView(u); assert.equal(v.status, 'off'); assert.match(v.note, /balance ran out/); assert.equal(await bal(u), 0, 'never below zero');
  await assert.rejects(turnOn(u), /at least \$0.12/); assert.equal(((await deskView(u)) as any).status, 'off');
});
test('a start that fails costs nothing, and once a day it starts again', async () => {
  const u = await person(5); fail.start = true; await (await turnOn(u))!(); fail.start = false; let v: any = await deskView(u); assert.equal(v.status, 'off'); assert.match(v.note, /You paid nothing/); assert.equal(await bal(u), 5);
  const first = await on(u); assert.equal(await turnOn(u), undefined, 'already on'); await setDesk(u, { keep: true }); await ago(u, 'started_at', '23 hours 30 minutes'); await tendDesks(); v = await deskView(u); assert.equal(v.status, 'on'); assert.notEqual(v.way.token, first.way.token); assert.ok(Date.now() - new Date(v.since).getTime() < 60_000);
});
test('workers use the browser with its sign-ins only when allowed', async () => {
  const u = await person(5); let v: any = await on(u);
  const hand = (a: object) => fetch(`${v.way.browser}/hand?t=${v.way.token}`, { method: 'POST', body: JSON.stringify(a) });
  await hand({ do: 'hold', on: true }); await hand({ do: 'go', url: 'http://127.0.0.1:8954/in' }); await hand({ do: 'go', url: 'file:///etc/passwd' }); assert.match(((await (await hand({ do: 'hold', on: false })).json()) as any).url, /8954\/in/);
  const ask = async (words = 'Look at my page http://127.0.0.1:8954/') => { script.work = [call('open', { url: 'http://127.0.0.1:8954/' }), say('ok')]; script.asks = []; const t = await startTask(u, 'assistant', words); await t.work(); assert.equal(((await taskView(u, t.id)) as any).status, 'done'); return script.asks[1]; };
  assert.match(await ask(), /Please sign in/);
  await setDesk(u, { workers: true }); assert.match(await ask(), /Hello Maya/); assert.match(await ask('Look around'), /was not opened, because/, 'nobody named that address'); assert.match(await ask(), /Hello Maya/, 'given back after each task');
  await turnOff(u); v = await on(u); assert.match(await ask(), /Hello Maya/, 'still signed in after it was off');
});
test('a bill is not lost to millionths of a second, which a real Postgres keeps', async () => {
  const u = await person(5); await on(u);
  await q(`update desks set paid_to = date_trunc('second', now() - interval '1 hour') + interval '583457 microseconds' where user_id = $1`, [u]);
  await turnOff(u);
  const [l] = await q(`select micros::float8 as n from ledger where user_id = $1 and label = 'Your computer'`, [u]);
  assert.ok(l && l.n <= -120_000, JSON.stringify(l));
});
test('another size costs more, keeps the files, and needs the money for an hour', async () => {
  const u = await person(3); await (await turnOn(u, 'large'))!(); let v: any = await deskView(u); assert.equal(v.status, 'on', v.note); assert.equal(v.size, 'large'); assert.equal(v.rate.hour, 480_000); const box = [...boxes.values()].at(-1)!; assert.equal(box.cpus, 8);
  await api(v, '/file?path=a.txt', { method: 'POST', body: 'still here' });
  // One hour of time, and up to eight processors at work in it.
  const was = await bal(u); await ago(u, 'paid_to', '1 hour'); await tendDesks(); assert.ok(Math.abs(was - (await bal(u)) - 0.48) < 0.02, String(was - (await bal(u))));
  await turnOff(u); await (await turnOn(u, 'medium'))!(); v = await deskView(u); assert.equal(v.size, 'medium'); assert.equal(box.cpus, 4); assert.equal(await (await api(v, '/file?path=a.txt')).text(), 'still here');
  // Without a new choice it stays what it was.
  await turnOff(u); await (await turnOn(u))!(); assert.equal(((await deskView(u)) as any).size, 'medium'); await turnOff(u);
  const p = await person(0.2); await q(`insert into ledger (user_id, micros, label, ref) values ($1, 0, 'x', $2)`, [p, 'pay:base:' + p]); await assert.rejects(turnOn(p, 'medium'), /at least \$0\.24|free credit/);
  await dropDesk(u);
});
test('each agent opens under its own name, and nothing else does', async () => {
  const u = await person(3), v = await on(u);
  for (const id of AGENTS.map((a) => a.id)) { assert.equal((await api(v, '/open', { method: 'POST', body: JSON.stringify({ id, cols: 80, rows: 24, run: id }) })).status, 200, id); await read(v, id, new RegExp(id + ' \\(stand-in\\)')); }
  assert.deepEqual(((await (await api(v, '/stat')).json()) as any).terms.sort(), AGENTS.map((a) => a.id).sort());
  assert.equal((await api(v, '/open', { method: 'POST', body: JSON.stringify({ id: 'x', cols: 80, rows: 24, run: 'pi; ls' }) })).status, 400); await dropDesk(u);
});
