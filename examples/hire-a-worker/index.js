// Hires one Worvane worker and pays with a signature: npm start -- chain "Which TSLA on Robinhood Chain is real?"
import { ExactEvmScheme } from '@x402/evm';
import { wrapFetchWithPaymentFromConfig } from '@x402/fetch';
import { privateKeyToAccount } from 'viem/accounts';

const SITE = process.env.SITE ?? 'https://worvane.xyz';
const MOST = Number(process.env.MOST ?? 0.2); // Dollars. Nothing above this is ever signed.
const ROBINHOOD = 'eip155:4663';
const USDG = '0x5fc5360d0400a0fd4f2af552add042d716f1d168';

const [worker = 'chain', task = 'Which TSLA on Robinhood Chain is real?'] = process.argv.slice(2);
const url = `${SITE}/api/hire/${worker}`;
const order = { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ task }) };
const stop = (why) => { console.error(why); process.exit(1); };

// 1. Ask without paying. The answer is 402, with the price and where to pay.
const ask = await fetch(url, order);
const terms = await ask.json().catch(() => stop(`${SITE} did not answer as expected. It may not be open yet.`));
if (ask.status !== 402) stop(terms.error ?? `The site answered ${ask.status}.`);

// 2. Look at the price before anything is signed. USDG has six digits after the point.
const fair = (x) => x.network === ROBINHOOD && x.asset.toLowerCase() === USDG && Number(x.amount) <= MOST * 1e6;
const offer = terms.accepts.find(fair);
if (!offer) stop(`No offer in USDG on Robinhood Chain for $${MOST} or less.`);
console.log(`${worker} costs $${(Number(offer.amount) / 1e6).toFixed(2)}`);
if (!process.env.AGENT_KEY) stop('Set AGENT_KEY to the key of a wallet with a little USDG to go on.');

// 3. Sign and send the same request again. The money moves only when the work is done.
const pay = wrapFetchWithPaymentFromConfig(fetch, {
  schemes: [{ network: ROBINHOOD, client: new ExactEvmScheme(privateKeyToAccount(process.env.AGENT_KEY)) }],
  policies: [(version, offers) => offers.filter(fair)],
});
const res = await pay(url, order);
const job = await res.json();
if (!res.ok) stop(job.error ?? `The site answered ${res.status}.`);

if (res.status === 202) stop(`The work is done, but the network has not confirmed the payment yet. Look at ${SITE}/api/hire/jobs/${job.id}`);
console.log(`\n${job.answer}\n`);
for (const f of job.files ?? []) console.log(`File     ${f.url}`);
if (job.receipt) console.log(`Receipt  ${job.receipt}`);
if (job.transaction) console.log(`Payment  ${job.transaction}`);
