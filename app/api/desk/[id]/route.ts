import { after } from 'next/server';
import { mustUser } from '@/lib/accounts/auth';
import { limit, route } from '@/lib/core/http';
import { dropAsk, payAsk } from '@/lib/agents/asks';

type P = { params: Promise<{ id: string }> };
export const maxDuration = 800;
/** Pays for a request, and the work starts. */
export const POST = route(async (_req, { params }: P) => {
  const u = await mustUser();
  await limit(`task:${u.id}`, 30, 3600);
  const { work } = await payAsk(u.id, (await params).id);
  after(work);
  return { ok: true };
});
export const DELETE = route(async (_req, { params }: P) => {
  await dropAsk((await mustUser()).id, (await params).id);
  return { ok: true };
});
