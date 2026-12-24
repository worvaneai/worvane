import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { ed25519 } from '@noble/curves/ed25519.js';
import { base58, base64 } from '@scure/base';
import { createPublicClient, getAddress, http, isAddress, recoverMessageAddress } from 'viem';
import { base, mainnet, robinhood } from 'viem/chains';
import { q, tx } from '../core/db';
import { ownsWorvane } from '../core/alarm';
import { giveFree, noFree } from './free';
import { Say, ip, newId } from '../core/http';
import { emailReady, sendMail } from '../channels/mail';
import { addMoney } from '../money/money';
import { notify } from '../channels/notify';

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

export const isOwner = ownsWorvane;

async function openSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  await q(`insert into sessions (hash, user_id, expires_at) values ($1, $2, now() + $3 * interval '1 day')`, [sha(token), userId, DAYS]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: DAYS * 86_400 });
}
export async function signOut(everywhere = false) {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token && everywhere) await q('delete from sessions where user_id = (select user_id from sessions where hash = $1 and expires_at > now())', [sha(token)]);
  else if (token) await q('delete from sessions where hash = $1', [sha(token)]);
  jar.delete(COOKIE);
}

/** Finds the account behind a proven email or wallet, or makes one. */
export async function enter(kind: 'email' | 'eth' | 'sol' | 'google', value: string) {
  const from = ip(await headers());
  const u = await tx(async (t) => {
    const [had] = await t('select u.id, u.name from identities i join users u on u.id = i.user_id where i.kind = $1 and i.value = $2', [kind, value]);
    if (had) return { id: had.id as string, isNew: !had.name };
    const id = newId();
    await t('insert into users (id) values ($1)', [id]);
    const [mine] = await t('insert into identities (kind, value, user_id) values ($1, $2, $3) on conflict do nothing returning user_id', [kind, value, id]);
    if (!mine) throw new Say('Please try once more.', 409);
    const gift = Math.round(Number(process.env.STARTER_CREDIT_USD ?? 0) * 1e6);
    if (gift > 0) await addMoney(t, id, gift, 'Starter credit', `gift:${id}`);
    else await giveFree(t, id, kind, value, from);
    return { id, isNew: true };
  });
  await openSession(u.id);
  return { isNew: u.isNew };
}

/** The account behind a wallet that paid with a signature. It is the same one that the wallet can sign in to. */
export async function walletUser(address: string): Promise<string> {
  const find = async () => (await q(`select user_id from identities where kind = 'eth' and value = $1`, [address]))[0]?.user_id as string | undefined;
  return (await find()) ?? tx(async (t) => {
    const id = newId();
    await t('insert into users (id) values ($1)', [id]);
    const [mine] = await t(`insert into identities (kind, value, user_id) values ('eth', $1, $2) on conflict do nothing returning user_id`, [address, id]);
    if (!mine) throw new Say('Please try once more.', 409);
    return id;
  });
}

/* More than one way in, so that a lost wallet does not cost anyone their account */

type Way = 'email' | 'eth' | 'sol';
const NAME = { email: 'email', eth: 'Ethereum wallet', sol: 'Solana wallet' };
export const WAYS_MOST = 6;
/** Someone who got into an account must not be able to add a way of their own and then drop the owner's. */
const SETTLED = `interval '3 days'`;
export const waysOf = (userId: string) => q('select kind, value, at from identities where user_id = $1 order by at, kind', [userId]);

/** Tells the user everywhere about a change that a thief would make too. */
async function warn(userId: string, text: string, also: string[] = []) {
  await notify(userId, text);
  if (!emailReady()) return;
  const mails = new Set([...(await q(`select value from identities where user_id = $1 and kind = 'email'`, [userId])).map((r) => r.value as string), ...also]);
  for (const m of mails) await sendMail(m, 'A change to how you sign in to Worvane', text).catch(() => {});
}
/** Ties a proven email or wallet to an account that is already signed in. */
export async function addWay(userId: string, kind: Way, value: string) {
  await tx(async (t) => {
    await t('select id from users where id = $1 for update', [userId]);
    const [n] = await t('select count(*)::int as n from identities where user_id = $1', [userId]);
    if (n.n >= WAYS_MOST) throw new Say(`${WAYS_MOST} ways to sign in is the most. Remove one first.`);
    const [mine] = await t('insert into identities (kind, value, user_id) values ($1, $2, $3) on conflict do nothing returning kind', [kind, value, userId]);
    if (!mine) {
      const [had] = await t('select user_id from identities where kind = $1 and value = $2', [kind, value]);
      throw new Say(had?.user_id === userId ? `That ${NAME[kind]} is already on this account.` : `That ${NAME[kind]} has a Worvane account of its own. Withdraw its balance and delete that account first, or use another one.`, 409);
    }
    await noFree(t, kind, value);
  });
  await warn(userId, `You can now also sign in to Worvane with the ${NAME[kind]} ${value}. Not you? Remove it on your Account page, choose "Sign out on every device", and write to us on the Help page.`);
  return { added: true };
}
export async function dropWay(userId: string, kind: string, value: string) {
  await tx(async (t) => {
    await t('select id from users where id = $1 for update', [userId]);
    const all = await t(`select kind, value, at < now() - ${SETTLED} as settled from identities where user_id = $1`, [userId]);
    if (!all.some((w) => w.kind === kind && w.value === value)) throw new Say('That way to sign in is already gone.', 404);
    const rest = all.filter((w) => w.kind !== kind || w.value !== value);
    if (!rest.length) throw new Say('This is the only way into your account. Add another one first.');
    if (!rest.some((w) => w.settled)) throw new Say('For your safety, this one can be removed once another way has been on your account for three days.');
    await t('delete from identities where user_id = $1 and kind = $2 and value = $3', [userId, kind, value]);
  });
  const name = NAME[kind as Way] ?? kind;
  await warn(userId, `The ${name} ${value} can no longer sign in to your Worvane account. Not you? Write to us on the Help page now.`, kind === 'email' ? [value] : []);
}

/* Wallets */

/** The server writes the message and keeps it, so the browser cannot change what gets signed. */
export async function walletMessage(kind: 'eth' | 'sol', address: string, origin: string, to?: User) {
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
  // Adding a wallet has words of its own, so a signature for one can never be used for the other.
  const id = (to ? to.id + '.' : '') + randomBytes(16).toString('hex');
  const url = new URL(origin);
  const now = Date.now();
  const message = `${url.host} wants you to sign in with your ${kind === 'eth' ? 'Ethereum' : 'Solana'} account:\n${address}\n\n${to ? `Add this wallet to the Worvane account of ${to.name.replace(/[^\p{L}\p{N} .'-]/gu, '') || to.id}. From then on it can sign in there.` : 'Sign in to Worvane.'} This costs nothing and moves no funds.\n\nURI: ${url.origin}\nVersion: 1\nChain ID: ${kind === 'eth' ? '1' : 'mainnet'}\nNonce: ${id}\nIssued At: ${new Date(now).toISOString()}\nExpiration Time: ${new Date(now + 600_000).toISOString()}`;
  await q(`insert into proofs (id, kind, value, secret, expires_at) values ($1, $2, $3, $4, now() + interval '10 minutes')`, [id, (to ? 'add-' : '') + kind, address, message]);
  return { id, message };
}

export async function walletCheck(id: string, signature: string, to?: User) {
  if (id.includes('.') && id.split('.')[0] !== to?.id) throw new Say('Please sign in again.', 401, 'signed-out');
  // Taken out first, so one message can be used once.
  const [p] = await q(`delete from proofs where id = $1 and kind in ('eth', 'sol', 'add-eth', 'add-sol') and expires_at > now() returning kind, value, secret`, [id]);
  if (!p) throw new Say('That request ran out. Please sign again.');
  const kind = p.kind.replace('add-', '') as 'eth' | 'sol';
  let ok = false;
  if (kind === 'sol') {
    try {
      ok = ed25519.verify(base64.decode(signature), new TextEncoder().encode(p.secret), base58.decode(p.value));
    } catch {}
  } else if (/^0x[0-9a-fA-F]+$/.test(signature) && signature.length < 8000) {
    const sig = signature as `0x${string}`;
    ok = await recoverMessageAddress({ message: p.secret, signature: sig }).then((a) => a === p.value, () => false);
    // Smart wallets sign through a contract, which only their chain can check.
    for (const chain of ok ? [] : [base, mainnet, robinhood]) {
      ok ||= await createPublicClient({ chain, transport: http(undefined, { timeout: 6000, retryCount: 1 }) }).verifyMessage({ address: p.value, message: p.secret, signature: sig }).catch(() => false);
    }
  }
  if (!ok) throw new Say('The signature does not match that wallet.', 401);
  return p.kind === kind ? enter(kind, p.value) : addWay(to!.id, kind, p.value);
}

/* Email */

export const googleReady = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export { emailReady };
const codeId = (email: string, to?: User) => (to ? `add:${to.id}:` : 'email:') + email;
export async function sendCode(email: string, to?: User) {
  if (!emailReady()) throw new Say('Email sign-in is not open yet. Please use a wallet.', 503);
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const id = codeId(email, to);
  await q(`insert into proofs (id, kind, value, secret, expires_at) values ($1, 'email', $2, $3, now() + interval '10 minutes') on conflict (id) do update set secret = excluded.secret, tries = 0, expires_at = excluded.expires_at`, [id, email, sha(id + code)]);
  if (!(await sendMail(email, `${code} is your Worvane code`, `${to ? `Your code to add this email to the Worvane account of ${to.name || 'someone'} is ${code}.` : `Your code is ${code}.`} It works for 10 minutes.

If you did not ask for it, ignore this email.`))) throw new Say('We could not send the email. Please try again.', 502);
}
export async function checkCode(email: string, code: string, to?: User) {
  const id = codeId(email, to);
  const [p] = await q('update proofs set tries = tries + 1 where id = $1 and expires_at > now() and tries < 5 returning secret', [id]);
  if (!p) throw new Say('That code ran out. Ask for a new one.');
  if (!timingSafeEqual(Buffer.from(p.secret), Buffer.from(sha(id + code)))) throw new Say('That code is not right.', 401);
  await q('delete from proofs where id = $1', [id]);
  return to ? addWay(to.id, 'email', email) : enter('email', email);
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
