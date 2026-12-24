import { mustUser } from '@/lib/accounts/auth';
import { body, limit, route } from '@/lib/core/http';
import { setShare, shareOf } from '@/lib/publish/share';

export const maxDuration = 120;
/** Shares a finished task as a page, or closes that page. */
export const PATCH = route(async (req, { params }: { params: Promise<{ task: string }> }) => {
  const u = await mustUser();
  await limit(`share:${u.id}`, 30, 3600);
  const id = (await params).task;
  await setShare(u.id, id, (await body(req)).on === true);
  return { share: await shareOf(id) };
});
