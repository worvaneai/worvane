import { checkCode, mustUser, sendCode } from '@/lib/accounts/auth';
import { Say, body, ip, limit, route, str } from '@/lib/core/http';

/** { email } sends a code. { email, code } signs in. With { add: true } the email is added to the account that is signed in. */
export const POST = route(async (req) => {
  const b = await body(req);
  const email = str(b.email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Say('Enter a full email address.');
  const to = b.add === true ? await mustUser() : undefined;
  if (b.code) {
    await limit(`code:${ip(req.headers)}`, 30, 600);
    return checkCode(email, str(b.code, 6), to);
  }
  await limit(`mail:${ip(req.headers)}`, 10, 3600);
  await limit(`mail:${email}`, 4, 900);
  // Each code allows five guesses, so the codes for one address are counted by the day as well.
  await limit(`mailday:${email}`, 12, 86_400);
  await sendCode(email, to);
  return { sent: true };
});
