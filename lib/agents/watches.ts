/** Watches as sentences with blanks. Filled in, each is an ordinary request to Web Monitor, in words that it reads the same way every time. */
export interface Blank { k: string; ph: string; label: string; is: 'page' | 'number' | 'words' | 'coin' | 'address'; free?: boolean }
export interface Sentence { name: string; say: (string | Blank)[]; often: string; hears: string; ask: (f: Record<string, string>) => string }
const page = (ph: string): Blank => ({ k: 'url', ph, label: 'The address of the page', is: 'page' });

export const SENTENCES: Record<string, Sentence> = {
  price: { name: 'A price drops', say: ['the price on ', page('shop.com/item'), ' drops below $', { k: 'n', ph: '150', label: 'Dollars', is: 'number' }], often: 'It looks every two hours.', hears: 'The headphones are $139 now, below $150.', ask: (f) => `Tell me when the price drops below $${f.n} on ${f.url}` },
  back: { name: 'Something is back', say: [{ k: 'what', ph: 'the blue tent', label: 'What you wait for', is: 'words' }, ' can be bought again on ', page('shop.com/tent')], often: 'It looks every two hours.', hears: 'The blue tent is in stock again.', ask: (f) => `Tell me when the availability of ${f.what} changes on ${f.url}. It is sold out now.` },
  tickets: { name: 'Tickets open', say: ['tickets for ', { k: 'what', ph: 'June 12', label: 'Which show or day', is: 'words' }, ' are on sale at ', page('venue.com/tickets')], often: 'It looks every two hours.', hears: 'Tickets for June 12 are on sale.', ask: (f) => `Tell me when the ticket status of ${f.what} changes on ${f.url}. They are not on sale now.` },
  job: { name: 'A job is posted', say: ['a job with ', { k: 'what', ph: 'designer', label: 'A word in the title', is: 'words' }, ' in its title appears on ', page('company.com/careers')], often: 'It looks every two hours.', hears: 'New on the list: Senior designer, Denver.', ask: (f) => `Tell me when the list of open jobs with "${f.what}" in the title changes on ${f.url}` },
  coin: { name: 'A coin moves', say: [{ k: 'coin', ph: 'ETH', label: 'The coin', is: 'coin' }, ' moves by ', { k: 'n', ph: '5', label: 'Percent', is: 'number' }, '%'], often: 'It looks every five minutes.', hears: 'ETH is $3,180, up 6.0% from $3,000.', ask: (f) => `Tell me when $${f.coin.replace(/^\$/, '').toUpperCase()} moves ${f.n}%` },
  wallet: { name: 'A wallet moves', say: ['the wallet ', { k: 'at', ph: '0x094F...E1d7', label: 'The address of the wallet', is: 'address' }, ' sends something'], often: 'It looks every ten minutes.', hears: 'Wallet 0x094F...E1d7 moved. Base: 1 sent, 2 ETH before, 1.4 now.', ask: (f) => `Tell me when wallet ${f.at} moves` },
  token: { name: 'A token turns risky', say: ['the token ', { k: 'at', ph: '0x39dB...4571', label: 'The address of the token', is: 'address' }, ' loses its liquidity, its big holders or its code'], often: 'It looks every five minutes.', hears: 'A large wallet, 0xDade...288E, sold or moved 40% of its PONS.', ask: (f) => `Watch the token ${f.at}: its liquidity, its large holders and its contract.` },
};
/** What is wrong with a blank, or nothing. */
export function wrong(b: Blank, v = ''): string | undefined {
  const s = v.trim();
  if (!s) return `${b.label} is missing.`;
  if (b.is === 'page' && !/^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(:\d+)?([/?#]\S*)?$/i.test(s)) return 'That is not the address of a page. Copy it from the top of your browser.';
  if (b.is === 'number' && !(Number(s.replace(/,/g, '')) > 0)) return `${b.label}: give a number.`;
  if (b.is === 'coin' && !/^\$?[a-z]{2,10}$/i.test(s)) return 'Give the short name of the coin, such as ETH.';
  if (b.is === 'address' && !/^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/.test(s)) return 'That address is not complete. It has 42 letters and digits, or 32 to 44 on Solana.';
}
export const clean = (b: Blank, v = '') => { const s = v.replace(/\s+/g, ' ').trim().slice(0, b.is === 'page' ? 600 : 90); return b.is === 'number' ? s.replace(/,/g, '') : b.is === 'words' ? s.replace(/["]/g, '') : s; };
