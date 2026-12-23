import { after } from 'next/server';
import { mustUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { Say, body, limit, route, str } from '@/lib/http';
import { replyTask, setWatch, taskView } from '@/lib/tasks';

export const maxDuration = 300;
type P = { params: Promise<{ id: string }> };

export const GET = route(async (_req, { params }: P) => taskView((await mustUser()).id, (await params).id));

/** A reply in the chat. */
export const POST = route(async (req, { params }: P) => {
  const u = await mustUser();
  const ask = str((await body(req)).ask, 1500);
  if (ask.length < 2) throw new Say('Write a message first.');
  await limit(`task:${u.id}`, 30, 3600);
  after(await replyTask(u.id, (await params).id, ask));
  return { ok: true };
});

/** Switches a watch on or off, or changes how often it looks. */
export const PATCH = route(async (req, { params }: P) => {
  const u = await mustUser();
  const b = await body(req);
  await setWatch(u.id, (await params).id, { on: typeof b.on === 'boolean' ? b.on : undefined, every: typeof b.every === 'number' ? b.every : undefined });
  return { ok: true };
});

export const DELETE = route(async (_req, { params }: P) => {
  const u = await mustUser();
  const [t] = await q(`delete from tasks where id = $1 and user_id = $2 and status <> 'working' returning id`, [(await params).id, u.id]);
  if (!t) throw new Say('A task can be deleted once it is finished.');
  return { ok: true };
});
