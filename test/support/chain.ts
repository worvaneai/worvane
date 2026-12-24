import { createRequire } from 'node:module';
import { createWalletClient, encodeDeployData, http, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { robinhood } from 'viem/chains';
import code from './contracts.json';

const K = (b: string) => ('0x' + b.repeat(32)) as Hex;
/** Three wallets of people, the last one of somebody we do not know. */
export const people = [K('22'), K('44'), K('66')].map((k) => privateKeyToAccount(k));
const ABI = [{ type: 'function', name: 'transfer', inputs: [{ type: 'address' }, { type: 'uint256' }], outputs: [{ type: 'bool' }], stateMutability: 'nonpayable' }, { type: 'function', name: 'burn', inputs: [{ type: 'uint256' }], outputs: [], stateMutability: 'nonpayable' }, { type: 'function', name: 'jam', inputs: [{ type: 'bool' }], outputs: [], stateMutability: 'nonpayable' }, { type: 'function', name: 'balanceOf', inputs: [{ type: 'address' }], outputs: [{ type: 'uint256' }], stateMutability: 'view' }, { type: 'function', name: 'totalSupply', inputs: [], outputs: [{ type: 'uint256' }], stateMutability: 'view' }] as const;
export const T = (n: number) => BigInt(n) * 10n ** 18n;
/** Robinhood Chain on this machine, with a token that can be burned. `price` is what the market says. */
export async function chainWithToken(port: number) {
  const server = createRequire(import.meta.url)('ganache').server({ logging: { quiet: true }, chain: { chainId: 4663, hardfork: 'merge' }, wallet: { accounts: people.map((_, i) => ({ secretKey: [K('22'), K('44'), K('66')][i], balance: '0x56bc75e2d63100000' })) } });
  await server.listen(port);
  const url = 'http://127.0.0.1:' + port;
  Object.assign(process.env, { PAY_KEY_EVM: K('33'), TREASURY_EVM: '0x000000000000000000000000000000000000dEaD', RPC_ROBINHOOD: url });
  const { evm, evmAccount } = await import('../../lib/money/chain');
  const c = evm('robinhood'), wallets = people.map((account) => createWalletClient({ account, chain: robinhood, transport: http(url) }));
  const wait = async (hash: Hex) => { const r = await c.waitForTransactionReceipt({ hash }); return r; };
  const token = (await wait(await wallets[0].sendTransaction({ data: encodeDeployData({ abi: [], bytecode: code.burnable as Hex }) } as any))).contractAddress!;
  const mine = (blocks: number) => server.provider.request({ method: 'evm_mine', params: [{ blocks }] });
  const call = async (who: number, functionName: string, args: unknown[]) => { const h = await wallets[who].writeContract({ address: token, abi: ABI, functionName, args } as any); await wait(h); return h; };
  const read = (functionName: 'balanceOf' | 'totalSupply', ...args: any[]) => c.readContract({ address: token, abi: ABI, functionName, args } as any) as Promise<bigint>;
  const market = { price: 0.00001, pool: 100_000, down: false }, real = globalThis.fetch;
  globalThis.fetch = (async (u: any, o: any) => { if (!String(u?.url ?? u).includes('dexscreener')) return real(u, o); if (market.down) throw new Error('down'); return Response.json({ pairs: [{ chainId: 'robinhood', baseToken: { address: token }, priceUsd: String(market.price), liquidity: { usd: market.pool } }, { chainId: 'base', baseToken: { address: token }, priceUsd: '9', liquidity: { usd: 9e9 } }] }); }) as any;
  const us = evmAccount().address, gas = (wei: string) => server.provider.request({ method: 'evm_setAccountBalance', params: [us, wei] });
  await gas('0x2386f26fc10000');
  return { token, us, call, read, mine, market, gas, c, stop: async () => { globalThis.fetch = real; await server.close(); } };
}
