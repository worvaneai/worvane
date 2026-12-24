import { concat, encodeAbiParameters, keccak256, sha256, toBytes, type Hex } from 'viem';

/** What is on a receipt. It is the same on the server, in the browser and for anyone who checks it with their own tools. */
export interface Slip { no: number; worker: string; /** Micro-dollars. */ paid: number; back: number; /** Unix seconds. */ from: number; to: number; mark: Hex }
export const ABI = [
  { type: 'constructor', inputs: [{ name: 'owner_', type: 'address' }, { name: 'sealer_', type: 'address' }], stateMutability: 'nonpayable' },
  { type: 'function', name: 'seal', stateMutability: 'nonpayable', inputs: [{ name: 'id', type: 'uint256' }, { name: 'root', type: 'bytes32' }, { name: 'count', type: 'uint32' }, { name: 'from', type: 'uint64' }, { name: 'to', type: 'uint64' }], outputs: [] },
  { type: 'function', name: 'total', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] },
  { type: 'function', name: 'page', stateMutability: 'view', inputs: [{ name: 'id', type: 'uint256' }], outputs: [{ type: 'tuple', components: [{ name: 'root', type: 'bytes32' }, { name: 'count', type: 'uint32' }, { name: 'from', type: 'uint64' }, { name: 'to', type: 'uint64' }, { name: 'sealedAt', type: 'uint64' }] }] },
  { type: 'function', name: 'check', stateMutability: 'view', inputs: [{ name: 'id', type: 'uint256' }, { name: 'leaf', type: 'bytes32' }, { name: 'proof', type: 'bytes32[]' }], outputs: [{ type: 'bool' }] },
  { type: 'function', name: 'owner', stateMutability: 'view', inputs: [], outputs: [{ type: 'address' }] },
  { type: 'function', name: 'sealer', stateMutability: 'view', inputs: [], outputs: [{ type: 'address' }] },
] as const;

/** Hashed twice, so that a receipt can never pass for a pair of hashes. */
export const leafOf = (s: Slip): Hex => keccak256(keccak256(encodeAbiParameters(['uint256', 'string', 'uint256', 'uint256', 'uint64', 'uint64', 'bytes32'].map((type) => ({ type })), [BigInt(s.no), s.worker, BigInt(s.paid), BigInt(s.back), BigInt(s.from), BigInt(s.to), s.mark])));
const pair = (a: Hex, b: Hex) => keccak256(a.toLowerCase() < b.toLowerCase() ? concat([a, b]) : concat([b, a]));
/** The rows of the tree, from the receipts up to the one root. A hash without a partner moves up as it is. */
export function rowsOf(leaves: Hex[]): Hex[][] {
  const rows = [leaves];
  while (rows.at(-1)!.length > 1) {
    const r = rows.at(-1)!;
    rows.push(Array.from({ length: Math.ceil(r.length / 2) }, (_, i) => (r[i * 2 + 1] ? pair(r[i * 2], r[i * 2 + 1]) : r[i * 2])));
  }
  return rows;
}
export const proofOf = (rows: Hex[][], i: number) => rows.slice(0, -1).flatMap((r, k) => { const at = i >> k, other = r[at ^ 1]; return other ? [other] : []; });
export const rootFrom = (leaf: Hex, proof: Hex[]) => proof.reduce<Hex>((h, p) => pair(h, p), leaf);
/** The fingerprint of the work: request, answer and files, mixed with a random number that only the task keeps. */
export const markOf = (salt: Hex, w: { ask: string; answer: string; files: string[] }): Hex => sha256(concat([salt, sha256(toBytes(JSON.stringify([w.ask, w.answer, [...w.files].sort()])))]));
/** Nodes of Robinhood Chain that a browser can ask. The first one sometimes sends its headers twice, and browsers then refuse the answer. */
export const NODES = ['https://rpc.mainnet.chain.robinhood.com', 'https://robinhood-rpc.publicnode.com', 'https://robinhood.drpc.org'];
