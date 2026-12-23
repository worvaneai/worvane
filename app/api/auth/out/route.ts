import { signOut } from '@/lib/auth';
import { body, route } from '@/lib/http';

export const POST = route(async (req) => {
  await signOut((await body(req)).all === true);
  return { ok: true };
});
