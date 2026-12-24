import { signOut } from '@/lib/accounts/auth';
import { body, route } from '@/lib/core/http';

export const POST = route(async (req) => {
  await signOut((await body(req)).all === true);
  return { ok: true };
});
