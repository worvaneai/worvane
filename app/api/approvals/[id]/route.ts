import { mustUser } from '@/lib/auth';
import { body, limit, route } from '@/lib/http';
import { decide } from '@/lib/tasks';

export const maxDuration = 60;
export const POST = route(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const u = await mustUser();
  await limit(`yes:${u.id}`, 60, 600);
  return decide(u.id, (await params).id, (await body(req)).yes === true);
});
