import { mustUser } from '@/lib/accounts/auth';
import { keepFile } from '@/lib/agents/files';
import { route } from '@/lib/core/http';

/** One file as the raw body, with its name in ?name=. */
export const POST = route(async (req) => {
  const u = await mustUser();
  return keepFile(u.id, new URL(req.url).searchParams.get('name') ?? '', async () => Buffer.from(await req.arrayBuffer()));
});
