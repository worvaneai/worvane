import { mustUser } from '@/lib/accounts/auth';
import { body, limit, route } from '@/lib/core/http';
import { decide } from '@/lib/agents/tasks';

export const maxDuration = 60;
export const POST = route(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const u = await mustUser();
  await limit(`yes:${u.id}`, 60, 600);
  return decide(u.id, (await params).id, (await body(req)).yes === true);
});
