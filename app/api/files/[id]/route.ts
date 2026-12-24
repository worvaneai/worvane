import { mustUser } from '@/lib/accounts/auth';
import { q } from '@/lib/core/db';
import { Say, route } from '@/lib/core/http';
import { sendFile } from '@/lib/core/send';

/** A file for its owner. */
export const GET = route(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const u = await mustUser();
  const id = (await params).id;
  const [f] = await q('select id, name, size from files where id = $1 and user_id = $2', [id, u.id]);
  if (!f) throw new Say('That file is gone.', 404);
  return sendFile(f as never, req, 'private, max-age=86400');
});
