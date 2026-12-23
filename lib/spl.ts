import { PublicKey, SystemProgram, TransactionInstruction } from '@solana/web3.js';

/** The three things we need from Solana's token programs, without their library and its unpatched dependency. */
const TOKEN = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
const ATA = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL');

export const tokenAccount = (mint: PublicKey, owner: PublicKey) => PublicKey.findProgramAddressSync([owner.toBuffer(), TOKEN.toBuffer(), mint.toBuffer()], ATA)[0];
/** Opens the receiver's token account if it is not there yet. */
export const openAccount = (payer: PublicKey, owner: PublicKey, mint: PublicKey) =>
  new TransactionInstruction({ programId: ATA, data: Buffer.from([1]), keys: [[payer, true, true], [tokenAccount(mint, owner), false, true], [owner, false, false], [mint, false, false], [SystemProgram.programId, false, false], [TOKEN, false, false]].map(([pubkey, isSigner, isWritable]) => ({ pubkey, isSigner, isWritable }) as any) });
export function sendToken(from: PublicKey, to: PublicKey, mint: PublicKey, units: bigint, decimals: number) {
  const data = Buffer.alloc(10);
  data[0] = 12;
  data.writeBigUInt64LE(units, 1);
  data[9] = decimals;
  return new TransactionInstruction({ programId: TOKEN, data, keys: [[tokenAccount(mint, from), false, true], [mint, false, false], [tokenAccount(mint, to), false, true], [from, true, false]].map(([pubkey, isSigner, isWritable]) => ({ pubkey, isSigner, isWritable }) as any) });
}
