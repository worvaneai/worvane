/** Runs the built site here with a scripted model, a local browser and a small test chain of answers. Not part of the site. */
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { call, made, say, script } from './parts';
import './host';
import { q as sql } from '../../lib/core/db';
import { api, command, discord, dms, press, under } from './discord';
import { tendDiscord } from '../../lib/channels/discord';
const csv = /sales/;
createServer((q, r) => { r.setHeader('content-type', 'text/html'); const page = (b: string) => r.end(`<title>Reader Review</title><body style="margin:0;font:18px system-ui;color:#1a212c"><div style="background:#22314a;color:#fff;padding:18px 40px;font-weight:600">Reader Review</div><div style="padding:40px">${b}</div>`); q.url!.startsWith('/in') ? page('<h1>Welcome back</h1><p>Your saved list is open.</p>') : q.url === '/login' ? page('<h1>Sign in</h1><form action="/in"><input name=u style="font-size:22px;padding:10px;width:320px" placeholder="Email"><br><br><button style="font-size:22px;padding:10px 30px">Continue</button></form>') : page('<h1>Best e-readers under $150</h1><p>Tested over four months.</p><table cellpadding=12><tr><th align=left>Model<th align=left>Price<tr><td>Kobo Clara BW<td>$139.99<tr><td>Kindle<td>$109.99</table><p>' + 'We read ten books on each. '.repeat(70) + '</p>'); }).on('error', () => {}).listen(8970);
let turn: any[] = [], last = '';
const nap = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sample = (f: string) => readFileSync('test/fixtures/' + f);
made.picture = sample('boats.jpg'); made.clip = sample('boats.mp4'); made.order = { allowed: true, why: '', order: 'Paper boats drift down a rain-filled street at dusk, seen from above.', name: 'Paper boats in the rain' };
if (process.env.SAY) made.voice = readFileSync(process.env.SAY);
const plans: [RegExp, () => any[]][] = [
  [/Write the words/, () => [say('# Warm at seven\n\nBread for the corner of Fifth and Main, out of the oven before the street wakes up.\n\n- Country loaf, $9\n- Rye with caraway, $8')]],
  [/Find three bakeries/, () => [call('open', { url: 'http://127.0.0.1:8970/' }), say('Three bakeries are within two miles.\n\n| Bakery | Opens | Loaf |\n|---|---|---|\n| Halden | 8:00 | $9 |\n| North | 8:30 | $11 |\n\nSources:\n- https://halden.example/menu')]],
  [/bakery/, () => [...['index.html', 'style.css', 'app.js'].map((f) => call('write_file', { path: f, content: sample(f).toString() })), call('look', {}), say('Your page is ready: one big first screen, the shelf with a small order bag, and the opening hours. The order button opens an email.\n\nFill in your address and your real email. The prices are examples.')]],
  [/heading/, () => [call('edit_file', { path: 'index.html', find: 'Warm<br>at seven', replace: 'Fresh<br>at seven' }), say('The first screen now says "Fresh at seven".')]],
  [/You finish a big task/, () => [call('save_document', { name: 'Shops compared', format: 'docx', text: '# Shops compared\n\n- North Loft is cheapest\n- Halden ships fastest' }), say('**North Loft is the best fit.** It is the cheapest of the five, and its returns are free.\n\n- Halden ships a day faster, for $9 more.\n- Buyers of Brightwell complain about late parcels.\n\nThe full comparison is in the document.')]],
  [/fail/, () => [new Error('stand-in failure')]],
  [/Sign in/, () => [call('open', { url: 'http://127.0.0.1:8970/login' }), call('hand_over', { reason: 'Please sign in to Reader Review.' }), call('find', { text: 'saved' }), say('Your saved list is open now.')]],
  [/chart/, () => [call('read_file', { name: 'sales' }), call('python', { label: 'Fixing the empty cell', code: 'import pandas as pd\nd=pd.read_csv("Weekly sales.csv");d["Sales"]=d["Sales"].fillna(d["Sales"].median());d.to_excel("Weekly sales, clean.xlsx",index=False);print(d)' }), call('python', { label: 'Drawing the chart', code: 'import pandas as pd,matplotlib.pyplot as plt\nd=pd.read_excel("Weekly sales, clean.xlsx")\nf,a=plt.subplots(figsize=(8.8,4.8));a.bar(d.Week,d.Sales,color=["#D98653" if v==d.Sales.max() else "#3A5F8C" for v in d.Sales]);a.set_title("Sales by week",loc="left",fontsize=15);a.set_xlabel("Week");a.set_ylabel("Sales, $");a.spines[["top","right"]].set_visible(False);plt.savefig("Sales by week.png",dpi=160,bbox_inches="tight")' }), say('**Week 7 was the best, with $9,600.** Sales have been above $7,000 since week 6.\n\nWeek 3 was empty. I filled it with the median, $5,950, and marked nothing else.')]],
  [/report/, () => [call('save_document', { name: 'Week 51 update', format: 'docx', text: '# Week 51\n\nSales had their best week.\n\n- Contract with Dana is ready\n- Photo shoot is booked' }), say('The update is one page. Your notes do not say who takes the photos, so I left that out.')]],
  [/Dana/, () => [call('calendar_list', { from: '2026-12-24T00:00:00-05:00', to: '2026-12-25T00:00:00-05:00' }), call('mail_send', { to: 'dana@example.com', subject: 'Contract dates', text: 'Hi Dana,\n\nThe contract dates work on our side. Could we sign on Thursday at 2 pm?\n\nMaya' }), say('Thursday at 2 pm is free. The reply to Dana waits for your approval.')]],
];
const work = script.work;
Object.defineProperty(script, 'work', { get: () => ({ shift: () => async (o: any) => { await nap(700); const ask = JSON.stringify(o.prompt).split('request now:').at(-1)!.slice(0, 400); if (!o.prompt.some((m: any) => m.role === 'tool') || ask !== last) { if (!o.prompt.some((m: any) => m.role === 'tool')) { last = ask; turn = (plans.find(([r]) => r.test(ask))?.[1] ?? (() => [call('search', { query: 'best e-readers under $150' }), call('open', { url: 'http://127.0.0.1:8970/' }), call('find', { text: '\\$1\\d\\d' }), say('**Kobo Clara BW** is the best fit at $139.99.\n\n| Model | Price |\n|---|---|\n| Kobo Clara BW | $139.99 |\n| Kindle | $109.99 |\n\n- It reads EPUB files.\n- The Kindle is cheaper, but shows ads.\n\n<script>alert(1)</script> [bad](javascript:alert(1))\n\nSources:\n- https://reader-review.example/best-under-150')]))(); } } const n = turn.shift() ?? say('Done.'); if (n instanceof Error) throw n; return n; } }) });
script.plan = { url: 'https://reader-review.example/kobo', what: 'Price of the Kobo Clara BW', rule: 'below', number: 130, text: null };
script.parts = [{ title: 'Prices of the five shops', job: 'Find the best e-readers prices of the five shops.' }, { title: 'What buyers complain about', job: 'Find what buyers complain about.' }, { title: 'Shipping and returns', job: 'Compare shipping and returns.' }];
script.team = { title: 'Launch of Rye and Co', parts: [
  { who: 'researcher', title: 'Who else sells bread in Austin', job: 'Find three bakeries.', kind: 'none', shape: 'wide', photo: false }, { who: 'writer', title: 'The story and the words for the page', job: 'Write the words.', kind: 'none', shape: 'wide', photo: false },
  { who: 'studio', title: 'Bread on the table at first light', job: 'Bread.', kind: 'picture', shape: 'wide', photo: false }, { who: 'studio', title: 'A loop for the first screen', job: 'A loop of bread.', kind: 'video', shape: 'wide', photo: false }, { who: 'builder', title: 'A site with menu and opening hours', job: 'A site for the bakery.', kind: 'none', shape: 'wide', photo: false } ] };
script.last = { answer: 'You have a site with your story, a picture and a short film. Two other bakeries nearby open at eight, so **opening at seven** is what sets you apart.\n\nFill in your address and your real email before you put it online.', next: [{ worker: 'monitor', title: 'Watch the menu of Halden', ask: 'Tell me when the menu on halden.example changes' }, { worker: 'writer', title: 'Three posts for the first week', ask: 'Write three posts for the first week of Rye and Co' }] };
script.page = 'Kobo Clara BW $139.99'; script.read = { shift: () => ({ line: 'Kobo Clara BW $139.99', value: '$139.99', fits: true }) } as any;
const real = globalThis.fetch;
globalThis.fetch = (async (u: any, o: any) => { const s = String(u?.url ?? u); const d = process.env.DISCORD_BOT_TOKEN && (await api(s, o)); if (d) return d; if (/oauth2.googleapis.com\/token/.test(s)) return Response.json({ access_token: 't', refresh_token: 'r', expires_in: 3600, scope: 'openid email https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/calendar.events' }); if (/userinfo/.test(s)) return Response.json({ email: 'maya@example.com', sub: '1', email_verified: true }); if (/googleapis/.test(s)) return Response.json({ timeZone: 'America/New_York', items: [{ summary: 'Team call', start: { dateTime: '2026-12-24T10:00:00-05:00' }, end: { dateTime: '2026-12-24T11:00:00-05:00' } }], id: 'x' }); if (/api.resend.com/.test(s)) { console.log('MAIL', o.body); return Response.json({ id: '1' }); } if (/coinbase/.test(s)) return Response.json({ data: { amount: '3000' } }); if (/kraken/.test(s)) return Response.json({ result: { X: { c: ['3001'] } } }); if (/api.telegram.org/.test(s)) { console.log('TG', s.split('/').at(-1), o.body); return Response.json({ ok: true }); } return real(u, o); }) as any;
void work; void csv;
if (process.env.TELEGRAM_BOT_TOKEN) void sql(`insert into settings (key, value) values ('telegram', '{"name":"worvane_bot","done":"x"}') on conflict do nothing`).catch(() => {});
if (process.env.DISCORD_BOT_TOKEN) {
  // Discord, for the browser run: GET /<who>/<command>?option=... sends a signed command to the site and shows what came back.
  const send = async (r: Request) => real('http://127.0.0.1:3111/api/discord', { method: 'POST', headers: r.headers, body: await r.text() });
  discord.post = send;
  createServer(async (q, r) => {
    const u = new URL(q.url!, 'http://x'); const [, who, name] = u.pathname.split('/');
    r.setHeader('content-type', 'application/json');
    if (name === 'setup') { await tendDiscord(); return r.end(JSON.stringify(discord.config)); }
    if (name === 'paid') { const [u2] = await sql(`select id from users where name = 'Sam'`); await sql(`insert into ledger (user_id, micros, label, ref) values ($1, 20000000, 'Added with ETH', 'pay:base:test')`, [u2.id]); return r.end('{}'); }
    if (name === 'dms') return r.end(JSON.stringify(dms(who)));
    if (name === 'under') return r.end(JSON.stringify(under(u.searchParams.get('token')!)));
    const x = name === 'press' ? press(who, u.searchParams.get('id')!, { embeds: [{ description: 'It' }] }) : command(who, name, Object.fromEntries(u.searchParams));
    const a = await send(x.req); r.end(JSON.stringify({ token: x.token, status: a.status, now: await a.json().catch(() => null) }));
  }).on('error', () => {}).listen(8971);
}
if (process.env.RECEIPTS) {
  // A small network of its own, the contract on it, and two hours of work.
  const { createRequire } = await import('node:module');
  const net = createRequire(import.meta.url)('ganache').server({ logging: { quiet: true }, chain: { chainId: 4663, hardfork: 'merge' } });
  await net.listen(8946);
  const { evmAccount } = await import('../../lib/money/chain'), { publish, tendReceipts } = await import('../../lib/onchain/receipts');
  await net.provider.request({ method: 'evm_setAccountBalance', params: [evmAccount().address, '0x2386f26fc10000'] });
  // USDG, and an agent with a dollar of it.
  const code = JSON.parse(readFileSync('test/support/contracts.json', 'utf8')), { createWalletClient, http, parseAbi } = await import('viem'), { privateKeyToAccount } = await import('viem/accounts'), USDG = '0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168';
  await net.provider.request({ method: 'evm_setAccountCode', params: [USDG, code.dollar] });
  await createWalletClient({ account: evmAccount(), chain: { id: 4663, name: 'x', nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 }, rpcUrls: { default: { http: ['http://127.0.0.1:8946'] } } }, transport: http() }).writeContract({ address: USDG, abi: parseAbi(['function mint(address,uint256)']), functionName: 'mint', args: [privateKeyToAccount(`0x${'66'.repeat(32)}`).address, 1_000_000n] });
  if (process.env.RECEIPTS !== 'empty') {
    await publish(); await sql(`update settings set value = jsonb_set(value::jsonb, '{since}', to_jsonb((now() - interval '9 hours')::text))::text where key = 'receipts'`);
    await sql(`insert into users (id, name) values ('demo', 'Demo')`);
    const kinds: [string, number, number, number][] = [['researcher', 80000, 46, 0], ['studio', 120000, 23, 0], ['chain', 80000, 12, 0], ['builder', 1000000, 33, 0], ['writer', 60000, 6, 0], ['team', 1780000, 82, 0], ['analyst', 60000, 24, 0], ['studio', 600000, 71, 1], ['my:x', 80000, 31, 0]];
    for (let h = 0; h < 3; h++) {
      for (const [i, [w, p, s, bad]] of kinds.entries()) { const id = `d${h}-${i}`, end = Date.now() - (6 - h * 2) * 3_600_000 + i * 240_000; await sql(`insert into tasks (id, user_id, worker, title, status) values ($1, 'demo', $2, 'x', 'done')`, ['t' + id, w]); await sql(`insert into runs (id, task_id, ask, status, answer, price, created_at, done_at) values ($1, $2, 'x', $3, 'y', $4, $5, $6)`, [id, 't' + id, bad ? 'failed' : 'done', p, new Date(end - s * 1000).toISOString(), new Date(end).toISOString()]); if (bad) await sql(`insert into ledger (user_id, micros, label, ref) values ('demo', $1, 'back', $2)`, [p, 'back:' + id]); }
      await sql(`update seals set at = now() - interval '2 hours'`); await tendReceipts(); await tendReceipts();
    }
  }
}
if (process.env.TOKENS) {
  // Next expects it before any of its parts is loaded.
  (globalThis as any).AsyncLocalStorage ??= (await import('node:async_hooks')).AsyncLocalStorage;
  // The token on a small network of its own, an hour of prices, a few requests on the open desk and two public workers.
  const { chainWithToken } = await import('./chain'), net = await chainWithToken(8947);
  if (net.token.toLowerCase() !== process.env.WORVANE_TOKEN?.toLowerCase()) throw new Error('Build and start with WORVANE_TOKEN=' + net.token);
  Object.assign(net.market, { price: 0.0000042, pool: 90_000 });
  for (const m of [65, 55, 40, 20, 10, 2]) await sql(`insert into token_rates (at, usd, pool) values (now() - $1 * interval '1 minute', 0.0000042, 90000)`, [m]);
  // One turn of the clock, asked for by the browser run. `aged` makes work look as if it ended a while ago.
  createServer(async (r, a) => { const { tick } = await import('../../lib/agents/tasks'); if (r.url === '/aged') await sql(`update token_runs set done_at = done_at - interval '11 minutes'`); a.end(JSON.stringify(await tick().catch((e) => String(e)))); }).on('error', () => {}).listen(8973);
  if (process.env.TOKENS !== 'empty') {
    await sql(`insert into users (id, name) values ('kind', 'Kind'), ('need', 'Need')`); await sql(`insert into identities (kind, value, user_id) values ('eth', $1, 'kind')`, [(await import('./chain')).people[1].address]);
    await net.call(0, 'transfer', [net.us, 900_000n * 10n ** 18n]);
    await sql(`insert into token_book (user_id, units, label, ref) values ('kind', 900000000000000000000000, 'test', 'k1')`);
    const old = async (id: string, worker: string, ask: string, open: boolean, h: number) => sql(`insert into asks (id, user_id, worker, ask, public, at) values ($1, 'need', $2, $3, $4, now() - $5 * interval '1 hour')`, [id, worker, ask, open, h]);
    await old('a1', 'researcher', 'Which grants can a village library in Portugal apply for before March, and what do they ask for?', true, 2); await old('a2', 'writer', 'A letter that asks my landlord to repair the heating. It has been broken for three weeks. Friendly, but firm.', false, 5); await old('a3', 'builder', 'A page for our school concert on March 14, with the programme and how to get there by bus.', true, 9);
    await old('a4', 'researcher', 'Which e-readers under $150 let my grandmother make the letters very large?', true, 30);
    const { payAsk, tendAsks } = await import('../../lib/agents/asks'); await (await payAsk('kind', 'a4')).work(); await sql(`update asks set taken_at = now() - interval '1 minute' where id = 'a4'`); await tendAsks();
    for (const [i, [name, about, n]] of ([['Recipe Scout', 'Finds three quick dinners for four people, with what each costs and one shopping list sorted by aisle. No pork, nothing that takes longer than thirty minutes. When something is out of season, it says so and names what to use instead.', 14], ['Plain Contract Reader', 'Reads a contract you add and says in simple words what you agree to, what it costs you to leave, and which three sentences to ask about. It never says whether you should sign.', 3]] as [string, string, number][]).entries()) await sql(`insert into offers (id, user_id, slug, name, about, uses, status, asked, tx, burned, opened_at, hired) values ($1, 'need', $2, $3, $4, $5::jsonb, 'open', 100000, $6, 100000, now(), $7)`, ['of' + i, name.toLowerCase().replace(/ /g, '-') + '-4f2a1c', name, about, i ? '["files"]' : '["web"]', '0x' + String(i + 1).repeat(64), n]);
  }
}
