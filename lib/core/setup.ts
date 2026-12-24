import { evmAccount, solKey } from '../money/chain';
import { IMAGE } from '../computers/image';
import { q } from './db';
import { discordApp } from '../channels/discord';
import { emailReady } from '../channels/mail';
import { telegramApp } from '../channels/notify';
import { isAddress } from 'viem';
import { PublicKey } from '@solana/web3.js';

export interface Item { name: string; state: 'ok' | 'todo' | 'bad'; note: string }
const has = (...k: string[]) => k.every((x) => !!process.env[x]);

/** What is still missing before Worvane can open, in the order to do it. Never shows a key. */
export async function setup(): Promise<Item[]> {
  const e = process.env;
  const item = (name: string, ok: boolean, yes: string, no: string, bad = false): Item => ({ name, state: ok ? 'ok' : bad ? 'bad' : 'todo', note: ok ? yes : no });
  const site = e.SITE_URL ?? '';
  const wallet = (name: string, key: string, treasury: string, own: () => string, valid: (s: string) => boolean) => {
    if (!has(key) && !has(treasury)) return item(name, false, '', `Make a server wallet below, then set ${key} and ${treasury}.`);
    let mine = '';
    try { mine = own(); } catch {}
    if (!mine) return item(name, false, '', has(key) ? `${key} is not a valid key.` : `${key} is missing.`, has(key));
    if (!valid(e[treasury] ?? '')) return item(name, false, '', has(treasury) ? `${treasury} is not a valid address.` : `${treasury} is missing.`, has(treasury));
    if (mine.toLowerCase() === e[treasury]!.toLowerCase()) return item(name, false, '', 'The treasury has to be another wallet than the server\'s.', true);
    return item(name, true, `Server ${mine}. The rest goes to ${e[treasury]}.`, '');
  };
  const [image] = await q(`select 1 from settings where key = $1`, [IMAGE]);
  const [paid] = await q(`select 1 from orders where status = 'paid' limit 1`);
  const [swept] = await q(`select 1 from moves where kind = 'sweep' and status = 'done' limit 1`);
  const [tg, dc] = await Promise.all([telegramApp(), discordApp()]);
  const google = has('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET');
  return [
    item('AI', has('OPENROUTER_API_KEY'), 'The key is set.', 'Set OPENROUTER_API_KEY.'),
    item('Encryption', (e.APP_SECRET ?? '').length >= 24 || has('PAY_KEY_EVM'), e.APP_SECRET ? 'APP_SECRET is set. Never change it.' : 'The key comes from the server wallet. If you ever replace PAY_KEY_EVM, people have to connect their apps again.', 'It starts by itself once PAY_KEY_EVM is set.'),
    item('Computers', !!image, 'The lasting image is built.', 'The lasting image is not built yet. The schedule does that by itself.'),
    item('Address', /^https:\/\/[^/]+\.[^/]+\/?$/.test(site), site, 'Set SITE_URL to your domain, such as https://worvane.xyz.', !!site),
    item('Who runs it', has('LEGAL_NAME', 'LEGAL_ADDRESS', 'LEGAL_LAW'), `${e.LEGAL_NAME}, law of ${e.LEGAL_LAW}`, 'Set LEGAL_NAME, LEGAL_ADDRESS and LEGAL_LAW. Terms and Privacy show them.'),
    item('Contact', has('CONTACT_EMAIL') || has('CONTACT_X'), e.CONTACT_EMAIL || e.CONTACT_X || '', 'Set CONTACT_X to the name of your X account, or CONTACT_EMAIL. People need a way to reach you.'),
    wallet('Payments with ETH, USDC, USDT, USDG', 'PAY_KEY_EVM', 'TREASURY_EVM', () => evmAccount().address, (s) => isAddress(s)),
    wallet('Payments with SOL', 'PAY_KEY_SOL', 'TREASURY_SOL', () => solKey().publicKey.toBase58(), (s) => { try { return !!new PublicKey(s); } catch { return false; } }),
    item('Buying AI credit', has('OPENROUTER_MANAGEMENT_KEY'), 'The key is set.', 'Set OPENROUTER_MANAGEMENT_KEY.'),
    item('A real payment', !!paid, 'One came in.', 'Add $5 yourself once, before anyone else does.'),
    item('Treasury', !!swept, 'Money has reached it.', 'Nothing has reached the treasury yet. It starts above $15 in the server wallet.'),
    // People sign in with a wallet. Email is not needed, so it shows only when it is on.
    ...(emailReady() ? [item('Email', true, `From ${e.EMAIL_FROM}`, '')] : []),
    item('Public sites', /^https:\/\/[^/]+\.[^/]+$/.test((e.SITES_URL ?? '').trim().replace(/\/+$/, '')), `Builder puts them at ${e.SITES_URL}.`, 'Add a second free address to the project in Vercel, such as worvane-sites.vercel.app, then set SITES_URL to it. Until then Builder\'s sites can be downloaded but not shared.', !!e.SITES_URL),
    item('Google', google, `Sign-in is open. Apps open to everyone: ${googleApps().join(', ') || 'none'}.`, 'Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.'),
    item('Telegram', !!tg?.name, `@${tg?.name}`, has('TELEGRAM_BOT_TOKEN') ? 'The schedule sets the bot up within a minute.' : 'Set TELEGRAM_BOT_TOKEN. The rest happens by itself.'),
    item('Discord', !!dc?.done, 'The bot is set up.', has('DISCORD_BOT_TOKEN') ? 'The schedule sets the bot up within a minute.' : 'Set DISCORD_BOT_TOKEN. The rest happens by itself.'),
  ];
}
/** Google apps that everyone may connect. Gmail needs a yearly security check by an outside firm, so it is not among them at first. */
export const googleApps = () => (process.env.GOOGLE_APPS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
