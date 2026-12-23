import { balance } from '@/worker/topup';
import { isOwner, mustUser } from '@/lib/auth';
import { evmReady } from '@/lib/chain';
import { q } from '@/lib/db';
import { moves, pots } from '@/lib/flow';
import { Say, route } from '@/lib/http';

/** Money in, money out and what is left. Only for the wallets or emails in OWNER. */
export const GET = route(async () => {
  const u = await mustUser();
  if (!(await isOwner(u.id))) throw new Say('This page is for the owner.', 403);
  const [[s], [w], m, wallet, credit] = await Promise.all([
    q(`select (select count(*) from users)::int as users, (select coalesce(sum(usd_micros), 0) from orders where status = 'paid')::float8 as paid, (select coalesce(sum(cost_usd), 0) from runs)::float8 + (select coalesce(sum(cost_usd), 0) from checks)::float8 as cost, (select coalesce(sum(micros), 0) from ledger)::float8 as owed`),
    q(`select count(*)::int as tasks, coalesce(sum(price) filter (where status = 'done'), 0)::float8 as earned, coalesce(sum(cost_usd), 0)::float8 as cost, count(*) filter (where status = 'failed')::int as failed from runs where created_at > now() - interval '7 days'`),
    moves(),
    evmReady() ? pots().then((p) => p.map((x) => ({ coin: x.coin, chain: x.chain, usd: x.usd })), () => null) : null,
    process.env.OPENROUTER_MANAGEMENT_KEY ? balance(process.env.OPENROUTER_MANAGEMENT_KEY).catch(() => undefined) : undefined,
  ]);
  return { ...s, week: w, moves: m, wallet, credit: credit ?? null, treasury: { evm: process.env.TREASURY_EVM ?? null, sol: process.env.TREASURY_SOL ?? null } };
});
