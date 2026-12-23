import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { ed25519 } from '@noble/curves/ed25519.js';
import { base58, base64 } from '@scure/base';
import { createPublicClient, getAddress, http, isAddress, recoverMessageAddress } from 'viem';
import { base, mainnet } from 'viem/chains';
import { q, tx } from './db';
import { Say, newId } from './http';
import { addMoney } from './money';

const COOKIE = 'wv';
const DAYS = 30;
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export interface User {
  id: string;
  name: string;
  first_worker: string | null;
  tz: string;
}

export async function user(): Promise<User | undefined> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return;
  const [u] = await q('select u.id, u.name, u.first_worker, u.tz from sessions s join users u on u.id = s.user_id where s.hash = $1 and s.expires_at > now()', [sha(token)]);
  return u as User | undefined;
}
export async function mustUser() {
  const u = await user();
  if (!u) throw new Say('Please sign in again.', 401, 'signed-out');
  return u;
}

/** The wallets or emails in OWNER, separated by commas. */
export async function isOwner(userId: string) {
  const mine = (process.env.OWNER ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return !!mine.length && (await q('select value from identities where user_id = $1', [userId])).some((r) => mine.includes(r.value.toLowerCase()));
}

async function openSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  await q(`insert into sessions (hash, user_id, expires_at) values ($1, $2, now() + $3 * interval '1 day')`, [sha(token), userId, DAYS]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: DAYS * 86_400 });
}
export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await q('delete from sessions where hash = $1', [sha(token)]);
  jar.delete(COOKIE);
}

/** Finds the account behind a proven email or wallet, or makes one. */
export async function enter(kind: 'email' | 'eth' | 'sol' | 'google', value: string) {
  const u = await tx(async (t) => {
    const [had] = await t('select u.id, u.name from identities i join users u on u.id = i.user_id where i.kind = $1 and i.value = $2', [kind, value]);
    if (had) return { id: had.id as string, isNew: !had.name };
    const id = newId();
    await t('insert into users (id) values ($1)', [id]);
    const [mine] = await t('insert into identities (kind, value, user_id) values ($1, $2, $3) on conflict do nothing returning user_id', [kind, value, id]);
    if (!mine) throw new Say('Please try once more.', 409);
    const gift = Math.round(Number(process.env.STARTER_CREDIT_USD ?? 0) * 1e6);
    if (gift > 0) await addMoney(t, id, gift, 'Starter credit', `gift:${id}`);
    return { id, isNew: true };
  });
  await openSession(u.id);
  return { isNew: u.isNew };
}

/* Wallets */

/** The server writes the message and keeps it, so the browser cannot change what gets signed. */
export async function walletMessage(kind: 'eth' | 'sol', address: string, origin: string) {
  if (kind === 'eth') {
    if (!isAddress(address, { strict: false })) throw new Say('That is not an Ethereum address.');
    address = getAddress(address);
  } else {
    let ok = false;
    try {
      ok = base58.decode(address).length === 32;
    } catch {}
    if (!ok) throw new Say('That is not a Solana address.');
  }
  const id = randomBytes(16).toString('hex');
  const url = new URL(origin);
  const now = Date.now();
  const message = `${url.host} wants you to sign in with your ${kind === 'eth' ? 'Ethereum' : 'Solana'} account:\n${address}\n\nSign in to Worvane. This costs nothing and moves no funds.\n\nURI: ${url.origin}\nVersion: 1\nChain ID: ${kind === 'eth' ? '1' : 'mainnet'}\nNonce: ${id}\nIssued At: ${new Date(now).toISOString()}\nExpiration Time: ${new Date(now + 600_000).toISOString()}`;
  await q(`insert into proofs (id, kind, value, secret, expires_at) values ($1, $2, $3, $4, now() + interval '10 minutes')`, [id, kind, address, message]);
  return { id, message };
}

export async function walletCheck(id: string, signature: string) {
  // Taken out first, so one message can be used once.
  const [p] = await q(`delete from proofs where id = $1 and kind in ('eth', 'sol') and expires_at > now() returning kind, value, secret`, [id]);
  if (!p) throw new Say('That request ran out. Please sign again.');
  let ok = false;
  if (p.kind === 'sol') {
    try {
      ok = ed25519.verify(base64.decode(signature), new TextEncoder().encode(p.secret), base58.decode(p.value));
    } catch {}
  } else if (/^0x[0-9a-fA-F]+$/.test(signature) && signature.length < 8000) {
    const sig = signature as `0x${string}`;
    ok = await recoverMessageAddress({ message: p.secret, signature: sig }).then((a) => a === p.value, () => false);
    // Smart wallets sign through a contract, which only their chain can check.
    for (const chain of ok ? [] : [base, mainnet]) {
      ok ||= await createPublicClient({ chain, transport: http(undefined, { timeout: 6000, retryCount: 1 }) }).verifyMessage({ address: p.value, message: p.secret, signature: sig }).catch(() => false);
    }
  }
  if (!ok) throw new Say('The signature does not match that wallet.', 401);
  return enter(p.kind, p.value);
}

/* Email */

export const googleReady = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const emailReady = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
export async function sendCode(email: string) {
  if (!emailReady()) throw new Say('Email sign-in is not open yet. Please use a wallet.', 503);
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const id = `email:${email}`;
  await q(`insert into proofs (id, kind, value, secret, expires_at) values ($1, 'email', $2, $3, now() + interval '10 minutes') on conflict (id) do update set secret = excluded.secret, tries = 0, expires_at = excluded.expires_at`, [id, email, sha(id + code)]);
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [email], subject: `${code} is your Worvane code`, text: `Your code is ${code}. It works for 10 minutes.\n\nIf you did not ask for it, ignore this email.` }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) {
    console.error('EMAIL', r.status, (await r.text()).slice(0, 300));
    throw new Say('We could not send the email. Please try again.', 502);
  }
}
export async function checkCode(email: string, code: string) {
  const id = `email:${email}`;
  const [p] = await q('update proofs set tries = tries + 1 where id = $1 and expires_at > now() and tries < 5 returning secret', [id]);
  if (!p) throw new Say('That code ran out. Ask for a new one.');
  if (!timingSafeEqual(Buffer.from(p.secret), Buffer.from(sha(id + code)))) throw new Say('That code is not right.', 401);
  await q('delete from proofs where id = $1', [id]);
  return enter('email', email);
}

/* Google sign-in and app connections */

const STATE = 'wv_state';
/** One-time state for a trip to another site. It is tied to this browser by a cookie, so nobody can finish someone else's trip. */
export async function leave(kind: 'login' | 'app', value: string, note: string) {
  const state = randomBytes(24).toString('base64url');
  await q(`insert into proofs (id, kind, value, secret, expires_at) values ($1, $2, $3, $4, now() + interval '15 minutes')`, ['go:' + state, kind, value, note]);
  (await cookies()).set(STATE, state, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/connect', maxAge: 900 });
  return state;
}
export async function returned(state: string) {
  const jar = await cookies();
  const mine = jar.get(STATE)?.value;
  jar.delete({ name: STATE, path: '/api/connect' });
  if (!state || state !== mine) return;
  const [p] = await q('delete from proofs where id = $1 and expires_at > now() returning kind, value, secret', ['go:' + state]);
  return p as { kind: 'login' | 'app'; value: string; secret: string } | undefined;
}
