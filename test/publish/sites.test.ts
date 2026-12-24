import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { MP4, PNG, call, made, say, script, studio, used } from '../support/parts';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';
import { keepFile } from '../../lib/agents/files';
import { overview, replyTask, startTask, taskView, tick } from '../../lib/agents/tasks';
import { blockSite, filesOf, serve, setSite, siteOf, trap } from '../../lib/publish/sites';
import { readShot, shotMicros } from '../../lib/agents/workers';
import { kindOf } from '../../lib/agents/studio';
import { zip } from '../../lib/core/zip';
import { proxy } from '../../proxy';
import { NextRequest } from 'next/server';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let n = 0, me = '', other = '';
const bal = async (u = me) => (await overview(u)).balance;
const person = async (micros: number) => { const id = 's' + ++n; await q('insert into users (id, name) values ($1, $1)', [id]); if (micros) await tx((t) => addMoney(t, id, micros, 'start', 'gift:' + id)); return id; };
beforeEach(async () => { Object.assign(script, { work: [], learn: [], asks: [] }); Object.assign(made, { picture: PNG, clip: MP4, order: undefined, review: undefined }); studio.length = 0; process.env.SITES_URL = 'https://sites.test'; me = await person(10_000_000); other = await person(0); });
const page = (body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Rye and Co</title><link rel="stylesheet" href="style.css"></head><body><h1>Rye and Co</h1><p>Bread from seven every morning, baked on the corner.</p>${body}</body></html>`;
const write = (path: string, content: string) => call('write_file', { path, content });
const get = (path: string, dest = 'document') => serve(path.split('/').slice(path.startsWith('/') ? 1 : 0), new Request('https://sites.test/s/' + path, { headers: { 'sec-fetch-dest': dest } }));
const made1 = async (body = '') => { script.work = [write('index.html', page(body)), write('style.css', 'body{color:#222}'), say('The page is ready.')]; const { id, work } = await startTask(me, 'builder', 'A page for my bakery'); await work(); return id; };

test('Builder writes, looks at the site, repairs it, and keeps versions', async () => {
  script.work = [write('index.html', page('<a href="menu.html">Menu</a><div style="width:900px">x</div><script>nope()</script>')), write('style.css', 'body{color:#222}'), call('look', {}), call('edit_file', { path: 'index.html', find: '<script>nope()</script>', replace: '' }), write('menu.html', page('')), say('The page is ready.')];
  const { id, work } = await startTask(me, 'builder', 'A page for my bakery');
  assert.equal(await bal(), 9_000_000);
  await work();
  const t: any = await taskView(me, id);
  assert.equal(t.status, 'done', JSON.stringify(t.runs)); assert.equal(t.site.version, 1); assert.equal(t.site.live, null); assert.equal(t.runs[0].answer, 'The page is ready.');
  assert.deepEqual(t.runs[0].steps.map((s: any) => s.do), ['write_file', 'write_file', 'look', 'edit_file', 'write_file']);
  const saw = script.asks.at(-1)!;
  assert.match(saw, /link goes nowhere: menu\.html/); assert.match(saw, /nope is not defined/); assert.match(saw, /wider than the screen[^"]*phone/); assert.equal(saw.match(/image\/jpeg/g)!.length, 2);
  script.work = [call('edit_file', { path: 'style.css', find: '#222', replace: '#333' }), say('Darker.')];
  await (await replyTask(me, id, 'Another color'))();
  assert.equal(await bal(), 8_600_000);
  const s = await siteOf(id);
  assert.equal(s.version, 2); assert.equal((await filesOf(s.id, 2)).get('style.css')!.toString(), 'body{color:#333}'); assert.equal((await filesOf(s.id, 1)).get('style.css')!.toString(), 'body{color:#222}');
  await assert.rejects(setSite(other, id, { version: 1 }), /no site/); await setSite(me, id, { version: 1 }); assert.equal((await siteOf(id)).version, 1);
  script.work = [write('index.html', page('new')), say('New.')]; await (await replyTask(me, id, 'Again'))();
  assert.equal((await siteOf(id)).version, 3, 'a version never takes the number of an older one');
});
test('a refusal, a crash and an empty hand are paid back, and a question costs nothing', async () => {
  script.work = [say('I do not make pages that look like a bank.')];
  const a = await startTask(me, 'builder', 'A login page for a bank'); await a.work();
  assert.equal(await bal(), 10_000_000); assert.match(((await taskView(me, a.id)) as any).runs[0].error, /look like a bank.*Your money is back/);
  script.work = [write('index.html', page('')), new Error('gone')];
  const b = await startTask(me, 'builder', 'A page'); await b.work(); assert.equal(await bal(), 10_000_000); assert.equal(await siteOf(b.id), undefined);
  const id = await made1(); script.work = [say('Yes, it works on phones.')]; await (await replyTask(me, id, 'Does it work on phones?'))();
  assert.equal(await bal(), 9_000_000); assert.equal((await siteOf(id)).version, 1);
});
test('Builder keeps to simple paths and cannot be scheduled', async () => {
  script.work = [write('../../etc/x.html', 'x'), write('/abs.html', 'x'), write('a.php', 'x'), write('index.html', page('')), say('Done.')];
  const { id, work } = await startTask(me, 'builder', 'A page'); await work();
  assert.deepEqual([...(await filesOf((await siteOf(id)).id, 1)).keys()], ['index.html']);
  await assert.rejects(startTask(me, 'builder', 'A page', { spec: { every: 'day', at: '08:00' }, tz: 'UTC' } as any), /schedule/);
});
test('a preview is for its owner, a public site for everyone, and both are strangers to Worvane', async () => {
  const id = await made1('<form><input name="q"></form>'); const s = await siteOf(id);
  const f = await get(`~${s.token}/`, 'iframe'); assert.equal(f.status, 200);
  const rules = f.headers.get('content-security-policy')!; assert.match(rules, /^sandbox allow-scripts/); assert.doesNotMatch(rules, /allow-same-origin/); assert.match(rules, /frame-ancestors 'self'/); assert.match(rules, /form-action 'none'/);
  assert.equal((await get(`~${s.token}/style.css`, 'style')).status, 200); assert.equal((await get(`${s.slug}/`)).status, 404);
  await setSite(me, id, { public: true }); const p = await get(`${s.slug}/`); assert.equal(p.status, 200); const html = await p.text(); assert.match(html, /Made with Worvane/); assert.match(p.headers.get('content-security-policy')!, /frame-ancestors 'none'/);
  assert.equal((await get(s.slug)).headers.get('location'), `/s/${s.slug}/`); assert.equal((await get(`${s.slug}/nothing`)).status, 404);
  await setSite(me, id, { slug: 'Rye-And-Co' }); assert.equal((await get('rye-and-co/')).status, 200); assert.equal((await get(`${s.slug}/`)).status, 404);
  for (const bad of ['ab', 'a--b', '-ab', 'login', 'a b c', '../x']) await assert.rejects(setSite(me, id, { slug: bad }), /address/);
  await setSite(me, id, { public: false }); assert.equal((await get('rye-and-co/')).status, 404);
  await assert.rejects(setSite(other, id, { public: true }), /no site/);
  delete process.env.SITES_URL; await assert.rejects(setSite(me, id, { public: true }), /open soon/);
});
test('nothing that collects secrets goes online, and a bad change leaves the good version up', async () => {
  assert.match(trap(new Map([['index.html', Buffer.from('<input type="password">')]]))!, /password/); assert.match(trap(new Map([['a.js', Buffer.from('const i=document.createElement("input");i.type="password"')]]))!, /password/);
  assert.match(trap(new Map([['index.html', Buffer.from('Enter your seed phrase <textarea></textarea>')]]))!, /wallet/); assert.equal(trap(new Map([['index.html', Buffer.from('Never share your seed phrase.')]])), undefined);
  const id = await made1(); await setSite(me, id, { public: true }); const { slug, id: sid } = await siteOf(id);
  script.work = [call('edit_file', { path: 'index.html', find: '</body>', replace: '<input type="password"></body>' }), say('Added.')]; await (await replyTask(me, id, 'Ask for a password'))();
  const s = await siteOf(id); assert.equal(s.version, 2); assert.equal(s.live, 1); assert.match(((await taskView(me, id)) as any).runs[1].answer, /version before/); assert.doesNotMatch(await (await get(slug + '/')).text(), /password/);
  await setSite(me, id, { version: 1 }); made.review = { ok: false, why: 'It looks like a known shop.' }; await assert.rejects(setSite(me, id, { slug: 'some-shop' }), /known shop/);
  made.review = undefined; await blockSite(sid, 'A complaint was right.'); assert.equal((await get(slug + '/')).status, 404); await assert.rejects(setSite(me, id, { public: true }), /complaint/);
});
test('the address of public sites answers for nothing else', () => {
  const go = (host: string, path: string) => proxy(new NextRequest('https://' + host + path, { headers: { host } }));
  assert.equal(go('sites.test', '/s/rye/').status, 200); for (const p of ['/', '/app', '/api/me', '/s/~token/', '/sign-in']) assert.equal(go('sites.test', p).status, 404, p);
  assert.equal(go('worvane.test', '/s/rye/').status, 404); assert.equal(go('worvane.test', '/s/~token/').status, 200); assert.equal(go('worvane.test', '/app').status, 200);
  process.env.SITES_URL = 'https://*.sites.test'; assert.match(go('rye.sites.test', '/menu').headers.get('x-middleware-rewrite')!, /\/s\/rye\/menu$/); assert.equal(go('a.b.sites.test', '/').status, 404); assert.equal(go('worvane.test', '/app').status, 200);
});
test('user pictures become part of the site, and other workers do not take them', async () => {
  const f = await keepFile(me, 'My Shop!.png', async () => PNG); script.work = [write('index.html', page('<img src="assets/my-shop-.png" alt="The shop">')), call('look', {}), say('Done.')];
  const { id, work } = await startTask(me, 'builder', 'Use my picture', { files: [f.id] }); await work();
  const t: any = await taskView(me, id); assert.equal(t.status, 'done', JSON.stringify(t.runs)); const names = [...(await filesOf((await siteOf(id)).id, 1)).keys()]; assert.equal(names.filter((x) => x.startsWith('assets/')).length, 1);
  assert.match(script.asks.at(-1)!, new RegExp('ready to use: ' + names.find((x) => x.startsWith('assets/'))!.replace(/[.]/g, '\\.')));
  const g = await keepFile(me, 'x.png', async () => PNG); await assert.rejects(startTask(me, 'writer', 'Look at this', { files: [g.id] }), /Only Builder and Studio/); await assert.rejects(keepFile(me, 'x.png', async () => Buffer.from('<script>')), /could not be read/);
});
test('the zip opens anywhere', () => {
  const dir = mkdtempSync(join(tmpdir(), 'zip-')); writeFileSync(join(dir, 'a.zip'), zip(new Map([['index.html', Buffer.from('hello')], ['assets/a.png', PNG]])));
  assert.match(execFileSync('python3', ['-I', '-c', 'import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);print(z.testzip(),z.namelist(),z.read("index.html"))', join(dir, 'a.zip')]).toString(), /None \['index\.html', 'assets\/a\.png'\] b'hello'/);
});
test('Studio: prices, a picture, a change to it, and a video', async () => {
  assert.deepEqual([{}, { kind: 'video', seconds: 4 }, { kind: 'video', seconds: 8 }, { kind: 'video', fine: true, seconds: 4 }].map((x) => shotMicros(readShot(x))), [120_000, 400_000, 800_000, 1_900_000]);
  assert.equal(readShot({ kind: 'video', shape: 'square', seconds: 99 }).shape, 'wide'); assert.equal(readShot({ kind: 'video', seconds: 99 }).seconds, 6);
  const { id, work } = await startTask(me, 'studio', 'A mug on wet stone', { shot: readShot({ shape: 'square' }) }); await work();
  let t: any = await taskView(me, id); assert.equal(t.status, 'done', JSON.stringify(t.runs)); assert.equal(await bal(), 9_880_000); assert.equal(t.files[0].name, 'Mug on stone.png'); assert.equal(studio[0].shape, 'square'); assert.equal(studio[0].from.length, 0);
  await (await replyTask(me, id, 'Make it evening'))(); assert.equal(studio[1].from.length, 1); assert.equal(studio[1].shape, 'square'); assert.match(script.asks.at(-1)!, /Earlier orders:\n- An order for: A mug/);
  await (await replyTask(me, id, 'Now let steam rise', [], { kind: 'video', shape: 'tall', seconds: 8 }))(); assert.equal(await bal(), 8_960_000); assert.equal(studio[2].kind, 'clip'); assert.ok(kindOf(studio[2].from)); t = await taskView(me, id); assert.equal(t.files.filter((f: any) => /\.mp4$/.test(f.name)).length, 1); assert.deepEqual(t.runs[2].shot.seconds, 8);
});
test('Studio reads aloud: prices, the words, a change, and what is too long', async () => {
  assert.deepEqual([{ kind: 'voice' }, { kind: 'voice', minutes: 3 }].map((x) => shotMicros(readShot(x))), [150_000, 400_000]);
  assert.deepEqual(readShot({ kind: 'voice', voice: 'constructor', minutes: 9 }), { kind: 'voice', shape: 'wide', seconds: 6, fine: false, voice: 'sarah', minutes: 1 });
  made.voice = undefined; const a = await startTask(me, 'studio', 'Good [laughs] **morning**, and welcome', { shot: readShot({ kind: 'voice', voice: 'george' }) }); await a.work();
  let t: any = await taskView(me, a.id); assert.equal(t.status, 'done', JSON.stringify(t.runs)); assert.equal(await bal(), 9_850_000); assert.equal(t.files[0].name, 'Welcome.mp3');
  assert.equal(studio[0].voice, 'george'); assert.equal(studio[0].text, 'You say: Good morning, and welcome'); assert.match(t.runs[0].answer, /This is what it says:\n\nYou say: Good morning/);
  // The next message keeps the voice, and nothing of the recording is sent as a picture.
  await (await replyTask(me, a.id, 'Shorter'))(); assert.equal(studio[1].voice, 'george'); assert.match(script.asks.at(-1)!, /Earlier texts:\n- You say: Good morning/);
  await (await replyTask(me, a.id, 'Now a picture of it', [], { kind: 'picture' }))(); assert.equal(studio[2].kind, 'picture'); assert.equal(studio[2].from.length, 0); assert.equal(await bal(), 9_580_000);
  const b = await startTask(me, 'studio', 'x'.repeat(1500), { shot: readShot({ kind: 'voice' }) }); await b.work(); assert.match(((await taskView(me, b.id)) as any).runs[0].error, /too long for one minute.*Your money is back/); assert.equal(await bal(), 9_580_000);
  made.voice = Buffer.from('nothing'); const c = await startTask(me, 'studio', 'Hello', { shot: readShot({ kind: 'voice' }) }); await c.work(); assert.equal((await taskView(me, c.id)).status, 'failed'); assert.equal(await bal(), 9_580_000); made.voice = undefined;
});
test('the best model costs more, stays on for a schedule, and is there only where it helps', async () => {
  used.length = 0; const a = await startTask(me, 'writer', 'A hard letter', { best: true }); await a.work(); assert.equal(await bal(), 9_500_000); assert.ok(used.includes('best')); assert.equal(((await taskView(me, a.id)) as any).runs[0].best, true);
  used.length = 0; await (await replyTask(me, a.id, 'Shorter'))(); assert.ok(!used.includes('best')); assert.equal(await bal(), 9_440_000);
  used.length = 0; await (await replyTask(me, a.id, 'Again', [], undefined, undefined, true))(); assert.ok(used.includes('best')); assert.equal(await bal(), 8_940_000);
  const s = await startTask(me, 'researcher', 'News', { best: true, spec: { every: 'day', at: '08:00' } }); await s.work(); await (await replyTask(me, s.id, 'And in short?'))();
  assert.equal((await overview(me)).plans[0].best, true); const was = await bal(); used.length = 0; await q(`update plans set next_at = now() where task_id = $1`, [s.id]); await tick(); assert.equal(await bal(), was - 500_000); assert.ok(used.includes('best'));
  await assert.rejects(startTask(me, 'builder', 'A site', { best: true }), /always uses the same model/); await assert.rejects(startTask(me, 'writer', 'A book', { best: true, big: true }), /one of the two/);
});
test('Studio pays back what it declines or cannot finish, and stops a loop of failures', async () => {
  made.order = { allowed: false, why: 'Studio does not picture real people.', order: '', name: '' };
  const a = await startTask(me, 'studio', 'A famous person'); await a.work(); assert.equal(await bal(), 10_000_000); assert.equal(studio.length, 0); assert.match(((await taskView(me, a.id)) as any).runs[0].error, /real people\. Your money is back/);
  made.order = undefined; made.clip = Buffer.from('nothing'); const b = await startTask(me, 'studio', 'Rain', { shot: readShot({ kind: 'video' }) }); await b.work(); assert.equal(await bal(), 10_000_000); assert.equal((await taskView(me, b.id)).status, 'failed');
  await q(`update runs set cost_usd = 2 where task_id = $1`, [b.id]); await assert.rejects(startTask(me, 'studio', 'Rain'), /wait until tomorrow/);
});
test('the bill of the month adds up what was really spent, and tasks show their result', async () => {
  const id = await made1(); script.work = [say('**Yes.** [See](https://a.example)')]; const b = await startTask(me, 'researcher', 'Compare'); await b.work();
  script.work = [new Error('x')]; const c = await startTask(me, 'researcher', 'Compare again'); await c.work();
  await q(`insert into ledger (user_id, micros, label, ref) values ($1, -2000000, 'Withdrawal', 'out:x' || $1), ($1, -170000, 'Your computer', 'desk:' || $1 || ':d'), ($1, -20000, 'Watch', 'watch:gone:1' || $1)`, [me]);
  let o: any = await overview(me); assert.deepEqual(o.bill.map((r: any) => [r.worker, r.n, r.micros]), [['builder', 1, 1_000_000], ['computer', 1, 170_000], ['researcher', 1, 80_000], ['gone', 1, 20_000]]);
  assert.equal(-o.week.reduce((n: number, r: any) => n + r.micros, 0), 1_270_000, 'a withdrawal is not spending');
  const t = Object.fromEntries(o.tasks.map((x: any) => [x.id, x])); assert.match(t[id].site, /^[\w-]+\/1$/); assert.match(t[b.id].peek, /Yes/); assert.equal(t[c.id].peek, null);
  await (await startTask(me, 'studio', 'A mug')).work(); await q('delete from tasks where id = $1', [id]); o = await overview(me); assert.equal(o.tasks[0].pic.name, 'Mug on stone.png'); assert.equal(o.bill.find((r: any) => r.worker === 'gone').micros, 1_020_000);
  assert.equal((await overview(other)).bill.length, 0);
});
