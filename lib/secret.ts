import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

/** Access to a user's apps is stored encrypted. The key is only in the project settings. */
const key = () => {
  // While the door is closed, the secret address of the database stands in. Before opening, APP_SECRET has to be set.
  const s = process.env.APP_SECRET || (!process.env.VERCEL ? 'only for a laptop' : process.env.OPEN !== 'yes' ? process.env.DATABASE_URL : undefined);
  if (!s) throw new Error('APP_SECRET is not set in this project.');
  return createHash('sha256').update('worvane apps ' + s).digest();
};
export function lock(v: unknown): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key(), iv);
  const b = Buffer.concat([c.update(JSON.stringify(v), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), b]).toString('base64');
}
export function unlock<T>(s: string): T {
  const b = Buffer.from(s, 'base64');
  const d = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
}
