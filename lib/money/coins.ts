/** What people can pay with. Used by the server and by the pages. */
export type ChainId = 'base' | 'robinhood' | 'arbitrum' | 'ethereum' | 'solana';
export type Coin = 'ETH' | 'SOL' | 'USDC' | 'USDT' | 'USDG';
export const CHAINS: Record<ChainId, { name: string; id: number; rpc: string; blocks: number; scan: string; native: Coin }> = {
  base: { name: 'Base', id: 8453, rpc: 'https://mainnet.base.org', blocks: 6, scan: 'https://basescan.org/tx/', native: 'ETH' },
  robinhood: { name: 'Robinhood Chain', id: 4663, rpc: 'https://rpc.mainnet.chain.robinhood.com', blocks: 60, scan: 'https://robinhoodchain.blockscout.com/tx/', native: 'ETH' },
  arbitrum: { name: 'Arbitrum', id: 42161, rpc: 'https://arb1.arbitrum.io/rpc', blocks: 20, scan: 'https://arbiscan.io/tx/', native: 'ETH' },
  ethereum: { name: 'Ethereum', id: 1, rpc: 'https://ethereum-rpc.publicnode.com', blocks: 3, scan: 'https://etherscan.io/tx/', native: 'ETH' },
  solana: { name: 'Solana', id: 792703809, rpc: 'https://api.mainnet-beta.solana.com', blocks: 0, scan: 'https://solscan.io/tx/', native: 'SOL' },
};
/** Every coin and where it can come from. Robinhood Chain first, then the cheapest. No address means the network's own coin. */
export const COINS: Record<Coin, { decimals: Partial<Record<ChainId, number>>; at: Partial<Record<ChainId, string | null>> }> = {
  USDG: { decimals: { robinhood: 6 }, at: { robinhood: '0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168' } },
  ETH: { decimals: { robinhood: 18, base: 18, arbitrum: 18, ethereum: 18 }, at: { robinhood: null, base: null, arbitrum: null, ethereum: null } },
  SOL: { decimals: { solana: 9 }, at: { solana: null } },
  USDC: { decimals: { base: 6, solana: 6, arbitrum: 6, ethereum: 6 }, at: { base: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', solana: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', arbitrum: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', ethereum: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' } },
  USDT: { decimals: { arbitrum: 6, solana: 6, ethereum: 6 }, at: { arbitrum: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9', solana: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', ethereum: '0xdAC17F958D2ee523a2206206994597C13D831ec7' } },
};
export const AMOUNTS = [5, 20, 50];
export const shown = (units: bigint, decimals: number) => {
  const s = units.toString().padStart(decimals + 1, '0');
  return (s.slice(0, -decimals) + '.' + s.slice(-decimals)).replace(/\.?0+$/, '');
};
