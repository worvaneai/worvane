import { returnPayout, sentPayout } from '@/lib/money/payout';
import { setup } from '@/lib/core/setup';
import { dailyCap } from '@/lib/agents/tasks';
import { closedIn } from '@/lib/money/where';
import { balance } from '@/lib/money/credit';
import { REASONS } from '@/lib/publish/reports';
import { blockAsk } from '@/lib/agents/asks';
import { tokenBooks } from '@/lib/money/token';
import { blockOffer } from '@/lib/agents/offers';
import { price, token } from '@/lib/onchain/burn';
import { blockShare } from '@/lib/publish/share';
import { blockSite, publicUrl } from '@/lib/publish/sites';
import { isOwner, mustUser } from '@/lib/accounts/auth';
import { address, evmReady } from '@/lib/money/chain';
import { CHAINS } from '@/lib/money/coins';
import { q } from '@/lib/core/db';
import { dry, moves, pots, sendSpare, spareNow } from '@/lib/money/flow';
import { Say, body, route, str } from '@/lib/core/http';
import { bookState, publish } from '@/lib/onchain/receipts';
import { emailReady } from '@/lib/channels/mail';
import { notify } from '@/lib/channels/notify';

/** Sending to the treasury waits until the network has it. */
export const maxDuration = 300;

/** Money in, money out and what is left. Only for the wallets or emails in OWNER. */
export const GET = route(async () => {
  const u = await mustUser();
  if (!(await isOwner(u.id))) throw new Say('This page is for the owner.', 403);
  const [letters, faults, [tick], [s], [w], m, wallet, credit] = await Promise.all([
    q(`select l.id, l.text, l.contact, l.answer, l.at, case when u.id is not null then coalesce(nullif(u.name, ''), 'Without a name') end as name, l.user_id is not null as member, l.key is not null as open from letters l left join users u on u.id = l.user_id where l.done_at is null or l.done_at > now() - interval '7 days' order by l.done_at is not null, l.at desc limit 50`),
    q('select id, tag, text, n, last_at from faults order by last_at desc limit 20'),
    q(`select value from settings where key = 'tick'`),
    q(`select (select count(*) from users)::int as users, (select coalesce(sum(usd_micros), 0) from orders where status = 'paid')::float8 as paid, (select coalesce(sum(cost_usd), 0) from runs)::float8 + (select coalesce(sum(cost_usd), 0) from checks)::float8 as cost, (select coalesce(sum(micros), 0) from ledger)::float8 as owed`),
    q(`select count(*)::int as tasks, coalesce(sum(price) filter (where status = 'done'), 0)::float8 as earned, coalesce(sum(cost_usd), 0)::float8 as cost, count(*) filter (where status = 'failed')::int as failed from runs where created_at > now() - interval '7 days'`),
    moves(),
    evmReady() ? pots().catch(() => null) : null,
    process.env.OPENROUTER_MANAGEMENT_KEY ? balance(process.env.OPENROUTER_MANAGEMENT_KEY).catch(() => undefined) : undefined,
  ]);
  const [payouts, items, cap, [day]] = await Promise.all([
    q(`select p.id, p.micros::float8 as micros, p.chain, p.address, p.known, p.at, coalesce(nullif(u.name, ''), 'Without a name') as name, u.created_at as since, (select coalesce(sum(micros), 0) from ledger where user_id = p.user_id and ref like 'pay:%')::float8 as paid from payouts p left join users u on u.id = p.user_id where p.status = 'waiting' order by p.at`),
    setup(),
    dailyCap(),
    q(`select (select coalesce(sum(cost_usd), 0) from runs where created_at > now() - interval '1 day')::float8 + (select coalesce(sum(cost_usd), 0) from checks where at > now() - interval '1 day')::float8 as cost`),
  ]);
  const [n] = await q(`select value from settings where key = 'notice'`);
  const empty = wallet && dry(wallet);
  if (empty) items.splice(items.findIndex((x) => x.name === 'Buying AI credit'), 0, { name: 'Network fees', state: empty.length ? 'todo' : 'ok', note: empty.length ? `USDC, USDT and USDG can only move on where the server wallet also has a little of the network's own coin. Missing: ${empty.map((c) => `${c === 'ethereum' ? '$5' : '$1'} of ${CHAINS[c].native} on ${CHAINS[c].name}`).join(', ')}. Send it to ${[...new Set(empty.map(address))].join(' and ')}.` : 'There is enough on every network.' });
  const sites = await q(`select s.id, s.title, s.slug, s.blocked, s.updated_at as at, coalesce(nullif(u.name, ''), 'Without a name') as name from sites s join users u on u.id = s.user_id where s.live is not null or s.blocked is not null order by exists (select 1 from reports r where r.site_id = s.id and r.done_at is null) desc, s.updated_at desc limit 50`);
  const pages = await q(`select 'page:' || s.task_id as id, t.title, s.slug, s.blocked, s.at, coalesce(nullif(u.name, ''), 'Without a name') as name from shares s join tasks t on t.id = s.task_id join users u on u.id = s.user_id order by exists (select 1 from reports r where r.page_id = s.task_id and r.done_at is null) desc, s.at desc limit 50`);
  const hires = await q(`select 'worker:' || o.id as id, o.name as title, o.slug, o.blocked, o.opened_at as at, o.hired, o.burned::float8 as burned, coalesce(nullif(u.name, ''), 'Without a name') as name from offers o join users u on u.id = o.user_id where o.tx is not null order by exists (select 1 from reports r where r.offer_id = o.id and r.done_at is null) desc, o.opened_at desc limit 50`);
  const asks = await q(`select 'request:' || a.id as id, a.ask as title, a.blocked, a.at, coalesce(nullif(u.name, ''), 'Without a name') as name from asks a join users u on u.id = a.user_id where a.status <> 'closed' order by exists (select 1 from reports r where r.ask_id = a.id and r.done_at is null) desc, a.at desc limit 50`);
  const reports = await q(`select id, coalesce(site_id, 'page:' || page_id, 'worker:' || offer_id, 'request:' || ask_id) as site, reason, text, key is not null as reach, at from reports where done_at is null order by at desc limit 200`);
  const told = (id: string) => reports.filter((r) => r.site === id).slice(0, 5).map((r) => ({ ...r, reason: REASONS[r.reason as keyof typeof REASONS] }));
  return { ...s, receipts: await bookState().catch(() => ({ missing: 'Robinhood Chain did not answer.' })), sites: sites.map((x) => ({ ...x, url: publicUrl(x.slug), reports: told(x.id) })), pages: pages.map((x) => ({ ...x, url: '/r/' + x.slug, reports: told(x.id) })), made: hires.map((x) => ({ ...x, url: '/workers/made/' + x.slug, reports: told(x.id) })), asks: asks.map((x) => ({ ...x, url: '/desk', reports: told(x.id) })), coins: await tokenBooks(), burn: token() ? await price() : null, notice: n?.value ?? '', payouts, setup: items, cap, today: day.cost, closed: closedIn(), letters, faults, tick: tick?.value ?? null, mail: emailReady(), week: w, moves: m, wallet: wallet && wallet.map((x) => ({ coin: x.coin, chain: x.chain, usd: x.usd })), spare: wallet && (await spareNow(wallet)), credit: credit ?? null, treasury: { evm: process.env.TREASURY_EVM ?? null, sol: process.env.TREASURY_SOL ?? null } };
});
/** Answers a question, or takes a solved problem off the list. */
export const POST = route(async (req) => {
  const u = await mustUser();
  if (!(await isOwner(u.id))) throw new Say('This page is for the owner.', 403);
  const b = await body(req);
  if (b.fault) {
    await q('delete from faults where id = $1', [str(b.fault, 40)]);
    return { ok: true };
  }
  if (b.payout) {
    const id = str(b.payout, 40);
    await (b.back ? returnPayout(id, null, str(b.note, 300) || null) : sentPayout(id, str(b.tx, 200)));
    return { ok: true };
  }
  if (b.site) {
    const [, kind, id] = str(b.site, 80).match(/^(?:(page|worker|request):)?(.*)$/)!, page = kind === 'page', hire = kind === 'worker', asked = kind === 'request';
    await q(`update reports set done_at = now(), outcome = $2, answer = $3 where ${asked ? 'ask_id' : hire ? 'offer_id' : page ? 'page_id' : 'site_id'} = $1 and done_at is null`, [id, b.fine === true || b.why === null ? 'fine' : 'down', str(b.say, 1000) || null]);
    if (b.fine === true) return { ok: true };
    await (asked ? blockAsk : hire ? blockOffer : page ? blockShare : blockSite)(id, b.why === null ? null : str(b.why, 200) || 'It was taken down because it is against our terms.');
    return { ok: true };
  }
  if (b.send !== undefined) return { sent: await sendSpare(Number(b.send)) };
  if (b.receipts === true) return { address: await publish() };
  if (b.notice !== undefined) {
    await q(`insert into settings (key, value) values ('notice', $1) on conflict (key) do update set value = excluded.value`, [str(b.notice, 500)]);
    return { ok: true };
  }
  if (b.burn !== undefined) {
    const n = Number(b.burn);
    if (!Number.isInteger(n) || n < 1 || n > 100_000_000) throw new Say('Choose a whole number of tokens between 1 and 100,000,000.');
    await q(`insert into settings (key, value) values ('burn', $1) on conflict (key) do update set value = excluded.value`, [String(n)]);
    return { ok: true };
  }
  if (b.coin !== undefined) {
    const { share, cap } = b.coin as { share?: unknown; cap?: unknown }, s = Number(share), c = Number(cap);
    if (!Number.isInteger(s) || s < 1 || s > 90) throw new Say('Choose a whole percentage from 1 to 90.');
    if (!(c >= 0 && c <= 1000)) throw new Say('Choose between $0 and $1,000.');
    for (const [k, v] of [['coinshare', s], ['coincap', c]]) await q(`insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value`, [k, String(v)]);
    return { ok: true };
  }
  if (b.cap !== undefined) {
    const cap = Number(b.cap);
    if (!(cap >= 1 && cap <= 1000)) throw new Say('Choose between $1 and $1,000.');
    await q(`insert into settings (key, value) values ('cap', $1) on conflict (key) do update set value = excluded.value`, [String(Math.round(cap * 100) / 100)]);
    return { ok: true };
  }
  const answer = str(b.answer, 3000);
  if (!answer) throw new Say('Write an answer.');
  const [l] = await q('select user_id, key from letters where id = $1 and done_at is null', [str(b.letter, 40)]);
  if (!l) throw new Say('This one was already answered.', 409);
  if (!l.user_id && !l.key) throw new Say('This one left no link. Write to the address, then mark it as answered.', 409);
  await q('update letters set answer = $2, done_at = now() where id = $1', [str(b.letter, 40), answer]);
  if (l.user_id) await notify(l.user_id, `Worvane answered your question\n\n${answer}`);
  return { ok: true };
});
/** Marks a question as answered outside Worvane. */
export const PATCH = route(async (req) => {
  const u = await mustUser();
  if (!(await isOwner(u.id))) throw new Say('This page is for the owner.', 403);
  await q(`update letters set done_at = now(), answer = 'Answered.' where id = $1 and done_at is null`, [str((await body(req)).letter, 40)]);
  return { ok: true };
});
