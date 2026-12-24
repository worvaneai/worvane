import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { call, say, script } from '../support/parts';
import { q, tx } from '../../lib/core/db';
import { addMoney } from '../../lib/money/money';
import { FORMS, PACKAGES, guardAsk, guardFrom, priceOf, reportPlan, type PackageId } from '../../lib/agents/packages';
import { SENTENCES, clean, wrong } from '../../lib/agents/watches';
import { startTask, taskView } from '../../lib/agents/tasks';
import { TEAM, readTeam, teamMicros } from '../../lib/agents/workers';
import { findCoin } from '../../lib/onchain/onchain';
import { wantsGuard } from '../../lib/onchain/guard';

const log = console.error, real = globalThis.fetch, A = '0x322F0929c4625eD5bAd873c95208D54E1c003b2d'; let me = '', n = 0;
before(() => { console.error = () => {}; globalThis.fetch = (async (u: any, o: any) => { const s = String(u?.url ?? u); return /dexscreener/.test(s) ? Response.json(/search/.test(s) ? { pairs: [] } : /robinhood\//.test(s) ? [{ baseToken: { address: A, name: 'Frog', symbol: 'FROG' }, priceUsd: '2', liquidity: { usd: 5000 }, volume: { h24: 9000 }, txns: { h24: { buys: 40, sells: 30 } } }] : []) : /gopluslabs/.test(s) ? Response.json({ result: {} }) : real(u, o); }) as any; });
after(() => { console.error = log; globalThis.fetch = real; });
beforeEach(async () => { Object.assign(script, { work: [], learn: [], asks: [], last: undefined }); me = 'p' + ++n; await q('insert into users (id, name) values ($1, $1)', [me]); await tx((t) => addMoney(t, me, 5_000_000, 'x', 'pay:' + me)); });
const ids = Object.keys(PACKAGES) as PackageId[];
const run = async (p: ReturnType<typeof reportPlan>) => { const { id, work } = await startTask(me, 'team', p.text, { team: { title: p.title, parts: readTeam(p.parts) } }); await work(); return (await taskView(me, id)) as any; };

test('every package is a plan that the server takes as it is, empty or full to the brim', () => {
  for (const id of ids) {
    const p = PACKAGES[id], full = Object.fromEntries(p.fields.map((f) => [f.k, 'word '.repeat(600)]));
    for (const f of [{}, full, ...(p.choose ? Object.keys(p.choose.of).map((k) => ({ ...full, [p.choose!.k]: k })) : [])]) {
      const x = p.plan(f);
      assert.deepEqual(readTeam(x.parts), [...x.parts].sort((a, b) => TEAM.indexOf(a.who) - TEAM.indexOf(b.who)), id); assert.ok(x.title.length <= 70 && x.text.length < 6000, `${id} ${x.text.length}`); assert.ok(JSON.stringify(x).length < 60_000);
      assert.ok(x.parts.every((q1) => !/undefined|null|NaN/.test(q1.job)), id);
    }
    assert.ok(p.fields.some((f) => f.need) && p.fields.some((f) => f.k === p.key));
  }
  assert.deepEqual(FORMS.map(([h]) => priceOf(h)), ['$1.44', '$1.20', '$1.30', '$1.54', '$1.84']);
});
test('the job of each part holds what it needs, and no more', () => {
  const p = PACKAGES.job.plan({ name: 'Maya Torres', job: 'Store manager at Harbor Books', past: 'Six years at a garden center.', reach: 'maya@example.com', ad: 'https://harbor.example/job' }).parts;
  assert.match(p.find((x) => x.title === 'The CV')!.job, /garden center[\s\S]*maya@example\.com|maya@example\.com[\s\S]*garden center/); assert.ok(p.find((x) => x.title === 'The CV')!.doc);
  assert.doesNotMatch(p.find((x) => x.who === 'researcher')!.job, /maya@example|garden center/, 'the web search does not get the life story');
  assert.doesNotMatch(p.find((x) => x.who === 'builder')!.job, /Harbor Books|harbor\.example/, 'a public page does not say where somebody applies');
  const s = PACKAGES.sell.plan({ what: 'Outback', facts: 'A scratch on the door.' }).parts, film = s.find((x) => x.who === 'studio')!; assert.equal(film.photo, true); assert.match(film.job, /exactly as it is/); assert.match(s.find((x) => x.who === 'writer')!.job, /leave a blank for it/);
});
test('a film from a photo is not made without the photo, and that part is paid back', async () => {
  const s = PACKAGES.sell.plan({ what: 'Outback', facts: 'A scratch on the door.' }); script.work = [say('Seen for $19,000 to $23,000.')];
  const t = await run({ ...s, parts: s.parts.filter((x) => x.who === 'researcher' || x.who === 'studio') }); assert.equal(t.runs[0].team[1].state, 'failed'); assert.match(t.runs[0].team[1].note, /needs a photo of yours/); assert.match(t.runs[0].answer, /money for this part is back/);
  assert.equal((await q('select sum(micros)::float8 as n from ledger where user_id = $1', [me]))[0].n, 5_000_000 - 80_000);
});
test('Writer saves a file also when the plan has a site', async () => {
  const j = PACKAGES.job.plan({ name: 'Maya', job: 'Store manager', past: 'Six years at a garden center.' }).parts, cv = j.find((x) => x.doc)!;
  let had: string[] = []; script.work = [() => { had = script.tools as any; return say('Here is the CV.'); }, new Error('no site')];
  await run({ title: 'x', text: 'Help me apply', parts: [cv, j.find((x) => x.who === 'builder')!] }); assert.ok(had.includes('save_document'), had.join());
  script.work = [() => { had = script.tools as any; return say('Words.'); }, new Error('no site')]; await run({ title: 'x', text: 'Help me apply', parts: [{ ...cv, doc: undefined }, j.find((x) => x.who === 'builder')!] }); assert.ok(!had.includes('save_document'));
});
test('a report on a token reads the network and the web, and offers to keep watch', async () => {
  const p = reportPlan({ address: A, net: 'Robinhood Chain', symbol: 'FROG', links: ['https://frog.example'] }); assert.equal(teamMicros(p.parts), 160_000); assert.deepEqual(readTeam(p.parts), p.parts); assert.ok(p.parts.every((x) => /Never say whether to buy or to sell/.test(x.job)));
  let tools: string[] = [], seen = '';
  script.work = [() => { tools = script.tools as any; return call('token', { name: A }); }, (o: any) => { seen = JSON.stringify(o.prompt.at(-1)); return say('Its owner can still make more.'); }, say('Nobody gives a name.')]; script.last = { answer: 'The owner can still make more.', next: [{ worker: 'monitor', title: 'Watch the site', ask: 'Tell me when frog.example changes' }] };
  const t = await run(p), r = t.runs[0];
  assert.equal(t.status, 'done', JSON.stringify(r)); assert.ok(tools.includes('token')); assert.match(seen, /FROG|Frog/); assert.match(script.asks.find((a) => /You are Researcher/.test(a))!, /can still make more/, 'Researcher starts from what the network says');
  assert.match(script.asks.at(-1)!, /never whether to buy or to sell/); assert.equal(r.next.length, 2); assert.equal(r.next[0].worker, 'monitor'); assert.equal(r.next[0].ask, guardAsk({ address: A, net: 'Robinhood Chain', symbol: 'FROG' })); assert.ok(wantsGuard(r.next[0].ask));
  assert.equal(guardFrom('Launch my bakery'), undefined);
});
test('each sentence turns into a request that Web Monitor takes', () => {
  const good: Record<string, string> = { url: 'shop.com/item?id=2', n: '1,150', what: 'the "blue" tent', coin: '$eth', at: A };
  for (const [k, s] of Object.entries(SENTENCES)) {
    const b = s.say.filter((x) => typeof x !== 'string'); assert.ok(b.every((x) => !wrong(x, good[x.k])), k); assert.ok(b.every((x) => wrong(x, '') && (x.is === 'words' || wrong(x, 'not/ right'))), k);
    const ask = s.ask(Object.fromEntries(b.map((x) => [x.k, clean(x, good[x.k])]))), c = findCoin(ask);
    assert.ok(k === 'coin' ? 'coin' in c! && c.coin === 'ETH' : k === 'wallet' || k === 'token' ? 'address' in c! : !c && ask.includes('shop.com/item'), ask); assert.equal(wantsGuard(ask) && !!c && 'address' in c, k === 'token', ask); assert.doesNotMatch(ask, /undefined/);
  }
  assert.match(SENTENCES.price.ask({ url: 'a.com', n: clean({ is: 'number' } as any, '1,150') }), /below \$1150 on a\.com/);
});
