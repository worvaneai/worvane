import { checkCode, sendCode } from '@/lib/auth';
import { Say, body, ip, limit, route, str } from '@/lib/http';

/** { email } sends a code. { email, code } signs in. */
export const POST = route(async (req) => {
  const b = await body(req);
  const email = str(b.email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Say('Enter a full email address.');
  if (b.code) {
    await limit(`code:${ip(req.headers)}`, 30, 600);
    return checkCode(email, str(b.code, 6));
  }
  await limit(`mail:${ip(req.headers)}`, 10, 3600);
  await limit(`mail:${email}`, 4, 900);
  // Each code allows five guesses, so the codes for one address are counted by the day as well.
  await limit(`mailday:${email}`, 12, 86_400);
  await sendCode(email);
  return { sent: true };
});
