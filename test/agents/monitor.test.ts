import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MockLanguageModelV4 } from 'ai/test';
import { check, meets, plain, plan, readDirect, toNumber, trim, type Seen, type Watch } from '../../worker/monitor';
import { balance, quote, readOffers } from '../../lib/money/credit';

const usage = { inputTokens: { total: 100, noCache: 100, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 20, text: 20, reasoning: 0 } };
const says = (...out: object[]) => {
  let k = 0;
  return new MockLanguageModelV4({ doGenerate: async () => ({ content: [{ type: 'text', text: JSON.stringify(out[Math.min(k++, out.length - 1)]) }], finishReason: { unified: 'stop', raw: undefined }, usage, warnings: [], providerMetadata: { openrouter: { usage: { cost: 0.0004 } } } }) as any });
};
const got = (value: string) => ({ line: value, value, fits: true });
const w = (o: Partial<Watch> = {}): Watch => ({ url: 'https://shop.example/a', what: 'price', rule: 'changes', number: null, text: null, ...o });
const page = (p: string) => async () => `Desk\nPrice ${p}\nIn stock`;

test('first look, no change without asking the model, then a change', async () => {
  const model = says(got('$649'), got('$599'));
  const a = await check({ watch: w(), model, direct: page('$649') });
  assert.equal(a.status, 'first'); assert.equal(a.alert, false); assert.equal(a.seen!.value, '$649');
  const b = await check({ watch: w(), last: a.seen, model, direct: page('$649') });
  assert.equal(b.status, 'same'); assert.equal(b.aiUsd, 0); assert.equal(model.doGenerateCalls.length, 1);
  const c = await check({ watch: w(), last: b.seen, model, direct: page('$599') });
  assert.equal(c.status, 'changed'); assert.equal(c.alert, true); assert.match(c.message, /\$649 before, \$599 now/);
});
test('a limit alerts once, when it is crossed', async () => {
  const rule = w({ rule: 'below', number: 600 });
  let last: Seen | undefined;
  const alerts: boolean[] = [];
  for (const p of ['$649', '$620', '$599', '$589', '$610', '$595']) {
    const r = await check({ watch: rule, last, model: says(got(p)), direct: page(p) });
    alerts.push(r.alert); last = r.seen;
  }
  assert.deepEqual(alerts, [false, false, true, false, false, true]);
});
test('a value that is not on the page is refused and the old one kept', async () => {
  const last: Seen = { value: '$649', page: 'x', met: false, at: '' };
  const r = await check({ watch: w(), last, model: says(got('$1')), direct: page('$649') });
  assert.equal(r.status, 'unclear'); assert.equal(r.alert, false); assert.deepEqual(r.seen, last);
});
test('the browser is used when a plain read fails or shows nothing', async () => {
  const r = await check({ watch: w(), model: says(got('$5')), direct: async () => { throw new Error('403'); }, browser: page('$5') });
  assert.equal(r.read, 'browser'); assert.equal(r.seen!.value, '$5');
  const s = await check({ watch: w(), model: says({ line: '', value: '', fits: false }, got('$5')), direct: async () => 'Loading', browser: page('$5') });
  assert.equal(s.read, 'browser');
  const f = await check({ watch: w(), model: says(got('x')), direct: async () => { throw new Error('gone'); } });
  assert.equal(f.status, 'failed'); assert.equal(f.alert, false);
});
test('a limit needs a number', async () => {
  const r = await check({ watch: w({ rule: 'below', number: 9 }), model: says(got('In stock')), direct: page('$5') });
  assert.equal(r.status, 'unclear'); assert.equal(r.seen, undefined);
});
test('numbers and rules', () => {
  assert.equal(toNumber('$1,249.50 today'), 1249.5); assert.equal(toNumber('none'), undefined);
  assert.equal(meets(w({ rule: 'above', number: 1000 }), 'USD 1,249'), true);
  assert.equal(meets(w({ rule: 'below', number: 600 }), 'Sold out'), false);
  assert.equal(meets(w({ rule: 'contains', text: 'in  Stock' }), 'Now IN stock'), true);
});
test('plan returns a rule and its cost', async () => {
  const r = await plan('x', says(w({ rule: 'below', number: 600 })));
  assert.equal(r.watch.number, 600); assert.equal(r.aiUsd, 0.0004);
});
test('private addresses are refused, also after a redirect', async () => {
  const never = (async () => { throw new Error('fetched'); }) as any;
  for (const u of ['http://127.0.0.1/', 'http://169.254.169.254/latest', 'http://[::1]/', 'http://10.1.2.3/', 'https://a.example:8080/', 'file:///etc/passwd'])
    await assert.rejects(readDirect(u, never, async () => ['93.184.216.34']), /public web|ordinary web/);
  await assert.rejects(readDirect('https://in.example', never, async () => ['10.0.0.5']), /public web/);
  const hop = (async () => new Response(null, { status: 302, headers: { location: 'http://192.168.1.1/' } })) as any;
  await assert.rejects(readDirect('https://a.example', hop, async () => ['93.184.216.34']), /public web/);
});
test('html becomes readable text and long pages stay short', async () => {
  assert.equal(plain('<style>x{}</style><h1>Desk</h1><p>Price&nbsp;&#36;5 &amp; up</p><script>1</script>'), 'Desk\nPrice $5 & up');
  const long = 'a\n'.repeat(20000) + 'Price $5\n' + 'b\n'.repeat(20000);
  const t = trim(long, 'price'); assert.ok(t.length <= 14000); assert.match(t, /Price \$5/);
});
test('quotes are read without paying', async () => {
  const req = Buffer.from(JSON.stringify({ amount: '5250000', currency: '0x20c0', methodDetails: { chainId: 4217 } })).toString('base64url');
  const head = `Payment id="a", realm="openrouter.ai", method="tempo", intent="charge", description="$5.00 credits, fee included", request="${req}", Payment id="b", method="stripe", intent="charge", request="e30"`;
  assert.deepEqual(readOffers(head).map((o) => [o.method, o.total, o.network]), [['tempo', '5250000', '4217'], ['stripe', undefined, undefined]]);
  let sent: any;
  const f = (async (_u: string, i: any) => { sent = i; return new Response('{}', { status: 402, headers: { 'www-authenticate': head } }); }) as any;
  const q = await quote('5.00', 'k', 'id1', f);
  assert.equal(q.ok, true); assert.equal(sent.headers['payment-authorization'], undefined); assert.equal(sent.body, '{"credit_amount_usd":"5.00"}');
  const no = await quote('5.00', 'k', 'id1', (async () => Response.json({ error: { message: 'Not enabled' } }, { status: 403 })) as any);
  assert.equal(no.ok, false); assert.match((no as any).reason, /not switched on.*Not enabled/);
  assert.equal(await balance('k', (async () => Response.json({ data: { total_credits: 10, total_usage: 3.25 } })) as any), 6.75);
});
