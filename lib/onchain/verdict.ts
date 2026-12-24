import type { Facts } from './facts';

export const NET = { robinhood: 'Robinhood Chain', base: 'Base', ethereum: 'Ethereum', arbitrum: 'Arbitrum', bnb: 'BNB Chain', solana: 'Solana' };

/** $64,123, $2.50, $0.0000456. */
export const money = (n: number) => {
  if (n >= 1) return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n >= 1000 ? 0 : 2, maximumFractionDigits: n >= 1000 ? 0 : 2 });
  const s = n > 0 ? n.toFixed(Math.min(18, 2 - Math.floor(Math.log10(n)))) : '0.00';
  return '$' + s.replace(/(\.\d\d\d*?)0+$/, '$1');
};
export const short = (a: string) => a.slice(0, 6) + '...' + a.slice(-4);

/** What stands out about a token, in words that say what it means for a holder. Worked out from the numbers, without a model, so the same token always gets the same answer. */
export interface Find { tone: 'bad' | 'mind' | 'good'; title: string; text: string }
export const big = (v: number) => (v >= 1e9 ? `$${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : v >= 1000 ? `$${Math.round(v / 1000)}K` : `$${Math.round(v)}`);
export const pct = (v: number) => (v === 0 ? '0%' : v < 0.001 ? 'less than 0.1%' : `${(v * 100).toFixed(v < 0.1 ? 1 : 0)}%`);
export const age = (ms: number, now = Date.now()) => { const h = (now - ms) / 3_600_000; return h < 1 ? 'less than an hour' : h < 48 ? `${Math.round(h)} ${Math.round(h) === 1 ? 'hour' : 'hours'}` : h < 24 * 60 ? `${Math.round(h / 24)} days` : `${Math.round(h / 24 / 30)} months`; };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** What a flag means. Common ones of large issuers are no alarm by themselves. */
const MEANS: [RegExp, string][] = [
  [/honeypot\)/, 'You could buy it and never get out.'], [/cannot sell everything/, 'Something would stay behind when you sell.'], [/cannot be bought/, 'The market is closed for buyers.'],
  [/same maker/, 'Somebody who did it once may do it again.'], [/change balances/, 'Your tokens could disappear without your doing.'], [/hidden owner/, 'Somebody keeps control and does not show it.'],
  [/taken back/, 'Giving up ownership means nothing here.'], [/delete itself/, 'The token could stop existing.'], [/not published/, 'Nobody can read what it really does.'],
  [/Tax on buying|Tax on selling/, 'This part of each trade goes to the maker.'], [/change the tax/, 'It can be low today and high tomorrow.'], [/still be made/, 'More tokens make each one worth less.'],
  [/stop all transfers/, 'Selling could be switched off.'], [/block addresses/, 'A single wallet could be shut out of selling.'], [/replaced \(proxy\)/, 'What is true of the contract today can change. Common for large issuers, serious for a young token.'],
  [/frozen/, 'A single account could be shut out of selling.'], [/runs on every transfer/, 'It can refuse a sale.'],
];
export const means = (risk: string) => MEANS.find(([r]) => r.test(risk))?.[1] ?? '';

export function findings(f: Facts, now = Date.now()): Find[] {
  const l: Find[] = [], add = (tone: Find['tone'], title: string, text: string) => l.push({ tone, title, text });
  for (const r of f.risks) { const grave = (r.startsWith('WARNING: ') && !(/same maker/.test(r) && f.worth > 250_000)) || /cannot be bought/.test(r) || (/Tax on (buying|selling): (\d+)/.test(r) && Number(r.match(/: (\d+)/)![1]) >= 10); add(grave ? 'bad' : 'mind', cap(r.replace('WARNING: ', '')), means(r)); }
  const deeper = f.twins.filter((t) => t.worth > Math.max(f.worth, 1000) * 3)[0], here = deeper?.at === f.at;
  if (deeper) add(here ? 'bad' : 'mind', here ? `Another ${f.symbol} here has far more trading` : `A ${f.symbol} on ${NET[deeper.at]} has far more trading`, `${here ? 'Anyone can copy a name' : 'It can belong to the same project, or be a different token'}, so make sure that this address is the one you mean.`);
  if (f.pool >= 100_000 && f.worth < f.pool / 20) add('bad', `${big(f.pool)} in the pools, but hardly any trades`, 'A large pool that nobody uses is a common sign of a fake market.');
  if (f.pool < 10_000) add('bad', `Only ${big(f.pool)} in the pools`, 'Even a small sale would push the price down hard.');
  else if (f.pool < 60_000) add('mind', `${big(f.pool)} in the pools`, 'A thin market. A larger sale would move the price.');
  if (f.buys >= 25 && f.sells === 0) add('bad', 'Nobody has sold it in 24 hours', `${f.buys} buys and no sale. That can mean that selling does not work.`);
  if (f.born && now - f.born < 7 * 86_400_000) add('mind', `First traded ${age(f.born, now)} ago`, 'There is little history to judge it by.');
  const wallets = f.holders.filter((h) => h.kind === 'wallet'), sum = wallets.reduce((n, h) => n + h.share, 0);
  if (!f.blind && sum >= 0.25) add(sum >= 0.5 ? 'bad' : 'mind', `${wallets.length === 1 ? 'One wallet holds' : `${wallets.length} wallets hold`} ${pct(sum)}`, 'If they sell, everybody else feels it.');
  if (f.maker && f.maker.share >= 0.05) add('mind', `Its maker still holds ${pct(f.maker.share)}`, 'That much in one hand can weigh on the price.');
  if (f.safe !== null && f.safe < 0.5 && f.pool < 2_000_000) add('mind', f.safe > 0.005 ? `Only ${pct(f.safe)} of the liquidity is locked` : 'No lock on the liquidity was found', 'Whoever holds the rest may be able to take it out. A locker that the check does not know can be missed.');
  if (!f.checked) add('mind', 'The contract check did not answer', 'So nothing can be said about its code right now.');
  else if (!f.risks.length) add('good', 'No warning signs in the contract check', `No ${f.launch?.tax ? '' : 'tax, no '}block list, no way to make more, as far as it can see.`);
  if (f.launch?.tax) add(f.launch.tax >= 5 ? 'bad' : 'mind', `Its maker takes ${f.launch.tax}% of every trade`, `When you buy and again when you sell, on top of the ${f.launch.fee}% fee of ${f.launch.by}. It was fixed at launch and cannot go up. A check of the contract does not show it, so we read it from ${f.launch.by}.`);
  else if (f.launch) add('good', 'Its maker takes nothing from a trade', `Read from ${f.launch.by}, where it was launched. A trade pays the ${f.launch.fee}% fee there.`);
  if (f.twins.length && !deeper) add('good', `The most traded of all tokens called ${f.symbol}`, `${f.twins.length === 1 ? 'One other uses' : `${f.twins.length} others use`} the same letters. The address is what counts.`);
  if (f.pool >= 500_000 && f.worth >= 250_000) add('good', `${big(f.pool)} in ${f.pools === 1 ? 'one pool' : f.pools >= 30 ? '30 pools or more' : `${f.pools} pools`}`, 'Deep enough for ordinary sales.');
  const rank = { bad: 0, mind: 1, good: 2 };
  return l.sort((a, b) => rank[a.tone] - rank[b.tone]);
}
/** One line for the top of the page and the picture. Never says to buy, to sell or that something is safe. */
export function headline(l: Find[]) {
  const bad = l.filter((x) => x.tone === 'bad').length, mind = l.filter((x) => x.tone === 'mind').length, w = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  if (bad) return `${w[bad] ?? bad} serious ${bad === 1 ? 'warning' : 'warnings'}${mind ? `, ${(w[mind] ?? String(mind)).toLowerCase()} more to know` : ''}`;
  if (mind) return `${w[mind] ?? mind} ${mind === 1 ? 'thing' : 'things'} to know`;
  return 'Nothing stood out';
}
