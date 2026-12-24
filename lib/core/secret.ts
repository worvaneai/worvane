import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';

/** The keys that may open what we stored, best first. New things are always locked with the first.
    Without APP_SECRET the key is worked out from the server wallet's key: that one is secret, never leaves the project
    settings, and cannot be worked out backwards from this. */
function keys(what: string): Buffer[] {
  const e = process.env, list: Buffer[] = [];
  const plain = (s: string) => createHash('sha256').update(`worvane ${what} ` + s).digest();
  if (e.APP_SECRET) list.push(plain(e.APP_SECRET));
  if (e.PAY_KEY_EVM) list.push(Buffer.from(hkdfSync('sha256', e.PAY_KEY_EVM.trim().toLowerCase().replace(/^0x/, ''), 'worvane', what + ' v1', 32)));
  if (!e.VERCEL) list.push(plain('only for a laptop'));
  // From before the wallet was there, while the door is closed.
  else if (e.OPEN !== 'yes' && e.DATABASE_URL) list.push(plain(e.DATABASE_URL));
  if (!list.length) throw new Error('Neither APP_SECRET nor PAY_KEY_EVM is set in this project.');
  return list;
}
/** A key for marks that cannot be traced back to a person. */
export const markKey = () => keys('free')[0];

/** Access to a user's apps is stored encrypted. */
export function lock(v: unknown): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', keys('apps')[0], iv);
  const b = Buffer.concat([c.update(JSON.stringify(v), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), b]).toString('base64');
}
export function unlock<T>(s: string): T {
  const b = Buffer.from(s, 'base64');
  let last: unknown;
  for (const key of keys('apps')) {
    try {
      const d = createDecipheriv('aes-256-gcm', key, b.subarray(0, 12), { authTagLength: 16 });
      d.setAuthTag(b.subarray(12, 28));
      return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
    } catch (e) { last = e; }
  }
  throw last;
}
