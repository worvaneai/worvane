import { mustUser } from '@/lib/auth';
import { keepFile } from '@/lib/files';
import { route } from '@/lib/http';

/** One file as the raw body, with its name in ?name=. */
export const POST = route(async (req) => {
  const u = await mustUser();
  return keepFile(u.id, new URL(req.url).searchParams.get('name') ?? '', async () => Buffer.from(await req.arrayBuffer()));
});
