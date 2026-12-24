import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { call, made, say, script, studio, PNG } from '../support/parts';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';
import { startTask } from '../../lib/agents/tasks';
import { serve, setSite, siteOf } from '../../lib/publish/sites';
import { report } from '../../lib/publish/reports';
import { replyOf } from '../../lib/publish/reply';
import { setShare, shareOf, shared } from '../../lib/publish/share';

let n = 0;
beforeEach(() => { Object.assign(script, { work: [], learn: [], asks: [] }); Object.assign(made, { picture: PNG, order: undefined, review: undefined }); studio.length = 0; process.env.SITES_URL = 'https://sites.test'; });
const online = async () => {
  const id = 'rp' + ++n;
  await q('insert into users (id, name) values ($1, $1)', [id]); await tx((t) => addMoney(t, id, 10_000_000, 'start', 'gift:' + id));
  script.work = [call('write_file', { path: 'index.html', content: `<!doctype html><title>T${n}</title><body><h1>Bakery</h1></body>` }), say('Ready.')];
  const t = await startTask(id, 'builder', 'A page for my bakery'); await t.work(); await setSite(id, t.id, { public: true, slug: 'bakery-' + n });
  return { slug: 'bakery-' + n, task: t.id };
};
const get = (slug: string) => serve([slug, ''], new Request(`https://sites.test/s/${slug}/`, { headers: { 'sec-fetch-dest': 'document' } }));
test('a report checks the site again, keeps a good one and takes down a bad one', async () => {
  const s = await online(), page = await (await get(s.slug)).text();
  assert.match(page, new RegExp(`/report\\?site=${s.slug}"[^>]*>Report</a>`));
  await assert.rejects(report('nothing-here', { reason: 'poses', text: '' }), /not online/);
  await assert.rejects(report(s.slug, { reason: 'constructor', text: '' }), /Choose/);
  await (await report(s.slug, { reason: 'poses', text: 'It is not them' })).later();
  assert.match(script.asks.at(-1)!, /A visitor reported it: It poses as someone else/); assert.doesNotMatch(script.asks.at(-1)!, /It is not them/, 'the words of a stranger never reach the check');
  assert.equal((await get(s.slug)).status, 200);
  made.review = { ok: false, why: 'It asks for wallet keys.' };
  await (await report(s.slug, { reason: 'secrets', text: '' })).later();
  assert.notEqual((await get(s.slug)).status, 200); assert.match((await siteOf(s.task)).blocked, /wallet keys/);
  await assert.rejects(report(s.slug, { reason: 'secrets', text: '' }), /not online/);
});
test('many reports about one site do not cost many checks', async () => {
  const s = await online(), before = script.asks.length;
  for (let i = 0; i < 6; i++) await (await report(s.slug, { reason: 'other', text: '' })).later();
  assert.equal(script.asks.length - before, 3); assert.equal((await get(s.slug)).status, 200);
});
test('Studio puts the note into what it makes', async () => {
  const id = 'rp' + ++n;
  await q('insert into users (id, name) values ($1, $1)', [id]); await tx((t) => addMoney(t, id, 1_000_000, 'start', 'gift:' + id));
  const t = await startTask(id, 'studio', 'A mug on stone'); await t.work();
  const [f] = await q('select data from files where task_id = $1', [t.id]);
  assert.match(Buffer.from(f.data).toString('latin1'), /digitalsourcetype\/trainedAlgorithmicMedia/);
});
test('a page that a user shared can be reported too', async () => {
  const s = await online(), id = 'rp' + n; await setShare(id, s.task, true); const { slug } = (await shareOf(s.task))!;
  await assert.rejects(report(slug, { reason: 'other', text: '' }), /site is not online/); await assert.rejects(report('no', { reason: 'other', text: '' }, 'page'), /page is not online/);
  await (await report(slug, { reason: 'mine', text: '' }, 'page')).later(); assert.match(script.asks.at(-1)!, /A page for my bakery/); assert.ok(await shared(slug), 'a good one stays');
  made.review = { ok: false, why: 'It threatens someone.' }; await (await report(slug, { reason: 'illegal', text: '' }, 'page')).later(); assert.equal(await shared(slug), undefined);
  const [r] = await q('select count(*)::int as n from reports where page_id = $1 and site_id is null', [s.task]); assert.equal(r.n, 2); assert.equal((await siteOf(s.task)).blocked, null, 'the site is another matter');
});
test('whoever sent a report or a question reads the answer behind a link, and nobody else finds it', async () => {
  const s = await online(), [site] = await q('select id from sites where slug = $1', [s.slug]), r = await report(s.slug, { reason: 'mine', text: 'My photo' }); await r.later();
  assert.deepEqual([(await replyOf(r.key))!.state, (await replyOf(r.key))!.text, (await replyOf(r.key))!.answer], ['waiting', 'My photo', null]);
  await q(`update reports set done_at = now(), outcome = 'fine', answer = 'The maker showed us the rights.' where site_id = $1`, [site.id]);
  assert.equal((await replyOf(r.key))!.state, 'fine'); assert.match((await replyOf(r.key))!.answer!, /rights/);
  const bad = await online(); made.review = { ok: false, why: 'It poses.' }; const b = await report(bad.slug, { reason: 'poses', text: '' }); await b.later(); assert.equal((await replyOf(b.key))!.state, 'down');
  await q(`insert into letters (id, text, key) values ('l1', 'How do I start?', $1)`, ['k'.repeat(24)]); assert.equal((await replyOf('k'.repeat(24)))!.state, 'waiting');
  for (const k of ['', 'x', 'z'.repeat(24), "' or 1=1 --aaaaaaaaaaaaa"]) assert.equal(await replyOf(k), undefined);
});
