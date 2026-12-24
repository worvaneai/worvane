import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { MP4, PNG, call, made, say, script, studio } from '../support/parts';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';
import { keepFile } from '../../lib/agents/files';
import { overview, replyTask, startTask, taskView, tick } from '../../lib/agents/tasks';
import { performTeam, planTeam } from '../../lib/agents/team';
import { serve, siteOf, filesOf } from '../../lib/publish/sites';
import { blockShare, setShare, shareOf, shared, sharedFile } from '../../lib/publish/share';
import { readTeam, teamMicros } from '../../lib/agents/workers';

let n = 0, me = '', big: Buffer;
const bal = async (u = me) => (await overview(u)).balance;
const person = async (micros: number) => { const id = 'tm' + ++n; await q('insert into users (id, name) values ($1, $1)', [id]); if (micros) await tx((t) => addMoney(t, id, micros, 'start', 'gift:' + id)); return id; };
beforeEach(async () => {
  // Noise does not pack, so this one is larger than a site wants.
  big ??= await sharp({ create: { width: 1800, height: 1000, channels: 3, background: '#a63', noise: { type: 'gaussian', mean: 120, sigma: 40 } } }).png().toBuffer();
  Object.assign(script, { work: [], learn: [], asks: [], team: {}, last: undefined }); Object.assign(made, { picture: big, clip: MP4, order: undefined, review: undefined }); studio.length = 0; process.env.SITES_URL = 'https://sites.test'; me = await person(10_000_000);
});
const R = { who: 'researcher', title: 'Who else bakes there', job: 'Find bakeries nearby.' }, W = { who: 'writer', title: 'The words', job: 'Write the page.' }, S = { who: 'studio', title: 'Bread at dawn', job: 'A loaf at dawn', shot: { kind: 'picture', shape: 'wide' } }, B = { who: 'builder', title: 'The site', job: 'Make the page.' };
const page = `<!doctype html><title>Rye</title><body><h1>Rye and Co</h1><img src="assets/mug-on-stone.webp" alt="Bread"></body>`;
const V = { ...S, title: 'A loop', shot: { kind: 'video', shape: 'wide', seconds: 4 } };
const start = (parts: unknown[], x = {}) => startTask(me, 'team', 'Launch my bakery Rye and Co in Austin', { team: { title: 'Launch of Rye and Co', parts: readTeam(parts) }, ...x });
const view = async (id: string) => (await taskView(me, id)) as any;

test('a plan from anywhere is cleaned, sorted and priced', () => {
  const p = readTeam([B, B, V, V, S, S, S, S, W, { who: 'monitor', title: 'x', job: 'y' }, { who: 'researcher', title: '', job: 'y' }, R, null, 5, { ...R, shot: { kind: 'video' } }]);
  assert.deepEqual(p.map((x) => x.who), ['researcher', 'researcher', 'writer', 'studio', 'studio', 'studio', 'builder']); assert.equal(p.filter((x) => x.shot?.kind === 'video').length, 1); assert.equal(p[0].shot, undefined);
  assert.equal(teamMicros(readTeam([R, W, S, B])), 80_000 + 60_000 + 120_000 + 1_000_000); assert.equal(teamMicros(readTeam([V])), 400_000); assert.deepEqual(readTeam('x'), []); assert.deepEqual(readTeam([{ who: '__proto__', title: 'a', job: 'b' }]), []);
});
test('the planner returns a plan and starts nothing', async () => {
  script.team = { title: ' Launch  of Rye ', parts: [{ ...B, kind: 'none', shape: 'wide', photo: false }, { ...R, kind: 'none', shape: 'wide', photo: false }, { who: 'studio', title: 'A loop', job: 'Bread', kind: 'video', shape: 'tall', photo: true }] };
  const p = await planTeam('Launch my bakery', 'About', 0);
  assert.equal(p.title, 'Launch of Rye'); assert.deepEqual(p.parts.map((x) => x.who), ['researcher', 'studio', 'builder']); assert.deepEqual(p.parts[1].shot, { kind: 'video', shape: 'tall', fine: false, seconds: 4 }); assert.equal(p.parts[1].photo, undefined, 'there is no own picture');
});
test('everyone gets what the ones before made, and the site holds the pictures and the video', async () => {
  const turns = [call('write_file', { path: 'index.html', content: page }), call('look', {}), say('The site is ready. Fill in your address.')];
  script.work = { shift: () => (o: any) => (/You are Researcher/.test(o.prompt[0].content) ? say('Two bakeries: Halden (halden.example) and North.') : /You are Writer/.test(o.prompt[0].content) ? say('# Warm at seven\nBread for the corner.') : turns.shift()) } as any;
  script.last = { answer: 'You have a site and a picture.', next: [{ worker: 'monitor', title: 'Watch Halden', ask: 'Tell me when https://halden.example changes' }, { worker: 'monitor', title: 'No address', ask: 'Tell me when something changes' }, { worker: 'writer', title: 'Three posts', ask: 'Write three posts' }] };
  const { id, work } = await start([B, W, V, S, R]);
  assert.equal(await bal(), 10_000_000 - 1_660_000); await assert.rejects(replyTask(me, id, 'More', [], undefined, 'writer'), /finished/);
  await work();
  const t = await view(id), r = t.runs[0];
  assert.equal(t.status, 'done', JSON.stringify(r)); assert.equal(t.title, 'Launch of Rye and Co'); assert.equal(r.parts, null); assert.deepEqual(r.team.map((p: any) => p.state), ['done', 'done', 'done', 'done', 'done'], JSON.stringify(r.team.at(-1)) + JSON.stringify(r.steps)); assert.equal(r.answer, 'You have a site and a picture.');
  assert.deepEqual(r.next.map((x: any) => x.title), ['Watch Halden', 'Three posts']); assert.equal(await bal(), 10_000_000 - 1_660_000);
  const asks = script.asks; assert.match(asks.find((a) => /You are Writer/.test(a))!, /Halden \(halden\.example\)/); assert.match(asks.find((a) => /You are Builder/.test(a))!, /Warm at seven[\s\S]*assets\/mug-on-stone\.webp shows/);
  const s = await siteOf(id), files = await filesOf(s.id, 1);
  assert.deepEqual([...files.keys()], ['assets/mug-on-stone.webp', 'index.html'], 'a video of 5 MB is too large for a site'); assert.ok(files.get('assets/mug-on-stone.webp')!.length < 900_000); assert.ok(files.get('assets/mug-on-stone.webp')!.includes('trainedAlgorithmicMedia'));
  assert.equal(r.team[2].files.length + r.team[3].files.length, 2); assert.deepEqual(new Set(r.steps.map((x: any) => x.part)), new Set([0, 1, 2, 3, 4].filter((i) => r.steps.some((y: any) => y.part === i))));
});
test('a part that does not work out is paid back, the rest stays', async () => {
  made.order = { allowed: false, why: 'Studio does not draw that logo.', order: '', name: '' };
  script.work = [say('Words.'), call('write_file', { path: 'index.html', content: page.replace(/<img[^>]*>/, '') }), say('Ready.')];
  const { id, work } = await start([W, S, B]); await work();
  const t = await view(id); assert.equal(t.status, 'done'); assert.equal(t.runs[0].team[1].state, 'failed'); assert.match(t.runs[0].team[1].note, /that logo/); assert.match(t.runs[0].answer, /Studio could not do "Bread at dawn"\. Your money for this part is back/); assert.equal(await bal(), 10_000_000 - 1_060_000);
});
test('when nobody gets anywhere all of it is paid back', async () => {
  script.work = [new Error('gone'), new Error('gone')]; made.picture = new Error('gone');
  const { id, work } = await start([R, S]); await work();
  const t = await view(id); assert.equal(t.status, 'failed'); assert.match(t.runs[0].error, /money is back/); assert.equal(await bal(), 10_000_000);
});
test('a summary that fails does not take the work away', async () => {
  script.work = [say('Found.'), say('Written.')]; script.last = new Error('busy'); const { id, work } = await start([R, W]); await work(); const t = await view(id); assert.equal(t.status, 'done'); assert.match(t.runs[0].answer, /Who else bakes there is done/);
});
test('another server goes on where one stopped, and does not repeat what is done', async () => {
  const { id } = await start([R, W, S]);
  const [run] = await q('select id, job from runs where task_id = $1', [id]);
  run.job.parts[0] = { ...run.job.parts[0], state: 'done', tries: 1, note: 'Halden is near.', files: [] }; run.job.parts[1] = { ...run.job.parts[1], state: 'doing', tries: 1 };
  await q(`update runs set job = $2::jsonb, busy_until = now() - interval '1 second' where id = $1`, [run.id, JSON.stringify(run.job)]); await q(`insert into files (id, user_id, task_id, run_id, name, size, data, made) values ('half', $1, $2, $3, 'half.docx', 1, '\\x00', true)`, [me, id, run.id]);
  script.work = [say('Words at last.')]; await tick();
  const t = await view(id); assert.equal(t.status, 'done'); assert.equal(t.runs[0].team[1].tries, 2); assert.match(script.asks.find((a) => /You are Writer/.test(a))!, /Halden is near/); assert.ok(!script.asks.some((a) => /You are Researcher/.test(a))); assert.deepEqual(t.files.map((f: any) => f.name), ['Mug on stone.png']);
  const c = await start([W]); const [r2] = await q('select id, job from runs where task_id = $1', [c.id]); r2.job.parts[0].state = 'doing'; r2.job.parts[0].tries = 2; await q('update runs set job = $2::jsonb where id = $1', [r2.id, JSON.stringify(r2.job)]);
  await performTeam(me, c.id, r2.id); assert.equal((await view(c.id)).status, 'failed', 'a part that broke twice is not tried a third time');
});
test('a reply goes to one of them, at the price of that one', async () => {
  script.work = [say('Words.'), call('write_file', { path: 'index.html', content: page.replace(/<img[^>]*>/, '') }), say('Ready.')]; const { id, work } = await start([W, S, B]); await work(); const was = await bal();
  await assert.rejects(replyTask(me, id, 'Darker'), /who should/); await assert.rejects(replyTask(me, id, 'Darker', [], undefined, 'assistant'), /who should/);
  script.work = [call('edit_file', { path: 'index.html', find: 'Rye and Co', replace: 'Rye' }), say('Shorter.')]; await (await replyTask(me, id, 'Shorter name', [], undefined, 'builder'))(); assert.equal(await bal(), was - 400_000); assert.equal((await siteOf(id)).version, 2);
  assert.match(script.asks.findLast((a) => /You are Builder/.test(a))!, /## The words\s+Words\./);
  script.work = [say('Three posts.')]; await (await replyTask(me, id, 'Three posts', [], undefined, 'writer'))(); const t = await view(id); assert.equal(t.runs[2].who, 'writer'); assert.equal(t.runs[2].answer, 'Three posts.'); assert.match(script.asks.at(-1)!, /You are Writer/);
});
test('the user\'s own picture reaches Studio only when the plan says so', async () => {
  const f = await keepFile(me, 'shop.png', async () => PNG); const { id, work } = await start([{ ...S, photo: true }, S, W], { files: [f.id] }); script.work = [say('Words.')]; await work();
  assert.equal((await view(id)).status, 'done'); assert.deepEqual(studio.map((s) => s.from.length).sort(), [0, 1]);
});
test('a shared page shows the result, never the account, and grows only when shared again', async () => {
  const f = await keepFile(me, 'private.txt', async () => Buffer.from('secret'));
  script.work = [say('Words.'), call('write_file', { path: 'index.html', content: page.replace(/<img[^>]*>/, '') }), call('look', {}), say('Ready.')]; const { id, work } = await start([W, S, B], { files: [f.id] }); await assert.rejects(setShare(me, id, true), /finished/); await work();
  await assert.rejects(setShare(await person(0), id, true), /gone/); made.review = { ok: false, why: 'It threatens someone.' }; await assert.rejects(setShare(me, id, true), /threatens/); assert.equal(await shareOf(id), null); made.review = undefined;
  await setShare(me, id, true); const s = (await shareOf(id))!; assert.match(s.slug, /^launch-of-rye-and-co-[0-9a-f]{6}$/); assert.equal(s.newer, false); assert.notEqual((await siteOf(id)).live, null, 'the site goes online with it');
  const p = (await shared(s.slug))!; assert.equal(p.site!.look, !!process.env.CHROME); assert.equal(p.runs[0].team!.length, 3); assert.equal(p.files.length, 1); assert.doesNotMatch(JSON.stringify(p), new RegExp(`${me}"|private`));
  assert.equal(((await sharedFile(s.slug, p.files[0].id)) as any).name, 'Mug on stone.png'); assert.equal(await sharedFile(s.slug, f.id), undefined); if (process.env.CHROME) assert.equal(((await sharedFile(s.slug, 'site')) as any).data[0], 0xff);
  script.work = [say('A later secret.')]; await (await replyTask(me, id, 'Another', [], undefined, 'writer'))(); assert.equal((await shareOf(id))!.newer, true); assert.equal((await shared(s.slug))!.runs.length, 1); await setShare(me, id, true); assert.equal((await shared(s.slug))!.runs.length, 2); assert.equal((await shareOf(id))!.slug, s.slug);
  await blockShare(id, 'Against the rules.'); assert.equal(await shared(s.slug), undefined); assert.equal(await sharedFile(s.slug, p.files[0].id), undefined); await setShare(me, id, false); await assert.rejects(setShare(me, id, true), /Against the rules/); await blockShare(id, null); await setShare(me, id, false); assert.equal(await shareOf(id), null);
});
test('a small video goes into the site and plays in pieces', async () => {
  made.clip = MP4.subarray(0, 3_000_000); script.work = [call('write_file', { path: 'index.html', content: page.replace(/<img[^>]*>/, '') }), say('Ready.')]; const { id, work } = await start([V, B]); await work(); const s = await siteOf(id); assert.ok((await filesOf(s.id, 1)).has('assets/mug-on-stone.mp4'));
  const get = (range?: string) => serve(['~' + s.token, 'assets', 'mug-on-stone.mp4'], new Request('https://x.test/s/~' + s.token + '/assets/mug-on-stone.mp4', { headers: range ? { range } : {} })); const a = await get('bytes=0-1'); assert.equal(a.status, 206); assert.equal(a.headers.get('content-range'), 'bytes 0-1/3000654'); assert.equal((await a.arrayBuffer()).byteLength, 2); assert.equal((await get()).status, 200); assert.equal((await get('bytes=9000000-')).status, 416);
});
