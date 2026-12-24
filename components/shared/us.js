/** Our account on X. CONTACT_X in the settings puts another one on the Help page. */
export const X = 'worvane';
/** Our profile on GitHub. */
export const GITHUB = 'worvaneai';
/** The contract that keeps the receipts, on the explorer of Robinhood Chain. */
export const RECEIPTS = 'https://robinhoodchain.blockscout.com/address/0x9072a727D704E83Ed53F455322dfDCAC40801dd1';
/** Our open data on Hugging Face: the receipts, the examples and the page that checks the receipts. */
export const HF = 'https://huggingface.co/worvane';
/** Whether everything that uses the token is open. It opens with the first deployment that knows the address of the token. */
export const OPEN = process.env.NEXT_PUBLIC_TOKEN === '1';
export const many = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: n < 100 ? 2 : 0 });
/** How many tokens a price in micro-dollars is. The server works it out the same way. */
export const tokensFor = (micros, usd) => { const n = micros / 1e6 / usd; return n >= 100 ? Math.ceil(n) : Math.ceil(n * 1e4) / 1e4; };
