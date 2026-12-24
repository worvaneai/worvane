import { after } from 'next/server';
import { mustUser, user } from '@/lib/accounts/auth';
import { deskView, dropDesk, setDesk, turnOff, turnOn } from '@/lib/computers/desk';
import { isSize } from '@/lib/computers/machines';
import { Say, body, limit, route } from '@/lib/core/http';

export const maxDuration = 300;

export const GET = route(async () => deskView((await user())?.id ?? ''));
/** { on: true, size? } switches the user's computer on, in that size, { on: false } off. */
export const POST = route(async (req) => {
  const u = await mustUser();
  const { on, size } = await body(req);
  if (typeof on !== 'boolean') throw new Say('Say on or off.');
  if (size !== undefined && !isSize(size)) throw new Say('That size does not exist.');
  await limit(`desk:${u.id}`, 20, 3600);
  if (on) {
    const boot = await turnOn(u.id, size);
    if (boot) after(boot);
  } else after(() => turnOff(u.id));
  return { ok: true };
});
export const PATCH = route(async (req) => {
  const u = await mustUser();
  const b = await body(req);
  await setDesk(u.id, { keep: typeof b.keep === 'boolean' ? b.keep : undefined, workers: typeof b.workers === 'boolean' ? b.workers : undefined });
  return { ok: true };
});
/** Deletes the computer and everything on it. */
export const DELETE = route(async () => {
  await dropDesk((await mustUser()).id);
  return { ok: true };
});
