import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { base58 } from '@scure/base';
import { createPublicClient, createWalletClient, http, isAddress, parseAbi, type Chain, type Hex, type PublicClient } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { arbitrum, base, mainnet } from 'viem/chains';
import type { ChainId } from './coins';

/**
 * The server's own wallet takes payments in, buys what the workers need and passes the rest on to the treasury.
 * Only the treasury's addresses are here, never its keys.
 */
export const erc20 = parseAbi(['function balanceOf(address) view returns (uint256)', 'function transfer(address,uint256) returns (bool)', 'event Transfer(address indexed from, address indexed to, uint256 value)']);
const VIEM: Record<string, Chain> = { base, arbitrum, ethereum: mainnet };
const RPC: Record<ChainId, string> = { base: 'https://mainnet.base.org', arbitrum: 'https://arb1.arbitrum.io/rpc', ethereum: 'https://ethereum-rpc.publicnode.com', solana: 'https://api.mainnet-beta.solana.com' };
export const rpc = (c: ChainId) => process.env['RPC_' + c.toUpperCase()] ?? RPC[c];

export const evmReady = () => /^0x[0-9a-fA-F]{64}$/.test(process.env.PAY_KEY_EVM ?? '') && isAddress(process.env.TREASURY_EVM ?? '');
export const solReady = () => {
  try {
    return !!solKey() && !!new PublicKey(process.env.TREASURY_SOL!);
  } catch {
    return false;
  }
};
export const ready = (c: ChainId) => (c === 'solana' ? solReady() : evmReady());
export const evmAccount = () => privateKeyToAccount(process.env.PAY_KEY_EVM as Hex);
export const solKey = () => Keypair.fromSecretKey(base58.decode(process.env.PAY_KEY_SOL!));
export const address = (c: ChainId) => (c === 'solana' ? solKey().publicKey.toBase58() : evmAccount().address);

export const evm = (c: ChainId): PublicClient => createPublicClient({ chain: VIEM[c], transport: http(rpc(c), { timeout: 12_000, retryCount: 2 }) }) as PublicClient;
export const evmWallet = (c: ChainId) => createWalletClient({ account: evmAccount(), chain: VIEM[c], transport: http(rpc(c), { timeout: 12_000, retryCount: 0 }) });
export const sol = () => new Connection(rpc('solana'), { commitment: 'confirmed', fetch: (u: any, o: any) => fetch(u, { ...o, signal: AbortSignal.timeout(12_000) }) as any });

/** The price of a coin in dollars. Two exchanges have to agree, otherwise there is no price. */
let kept: Record<string, { usd: number; at: number }> = {};
export async function priceOf(coin: string): Promise<number> {
  if (coin === 'USDC' || coin === 'USDT') return 1;
  if (kept[coin] && Date.now() - kept[coin].at < 30_000) return kept[coin].usd;
  const get = (u: string) => fetch(u, { signal: AbortSignal.timeout(8000) }).then((r) => r.json() as any);
  const [a, b] = await Promise.all([
    get(`https://api.coinbase.com/v2/prices/${coin}-USD/spot`).then((r) => Number(r.data.amount)),
    get(`https://api.kraken.com/0/public/Ticker?pair=${coin}USD`).then((r) => Number(Object.values<any>(r.result)[0].c[0])),
  ]);
  if (!(a > 0) || !(b > 0) || Math.abs(a - b) / a > 0.02) throw new Error(`Prices for ${coin} do not agree: ${a} and ${b}`);
  kept[coin] = { usd: Math.min(a, b), at: Date.now() };
  return kept[coin].usd;
}
export const forgetPrices = () => void (kept = {});
