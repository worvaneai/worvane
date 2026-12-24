import { after } from 'next/server';
import { mustUser } from '@/lib/accounts/auth';
import { q } from '@/lib/core/db';
import { Say, body, limit, route, str, zone } from '@/lib/core/http';
import { replyTask, setPlan, setWatch, taskView, wrapUp } from '@/lib/agents/tasks';
import { readSpec } from '@/lib/agents/workers';

export const maxDuration = 800;
type P = { params: Promise<{ id: string }> };

export const GET = route(async (_req, { params }: P) => taskView((await mustUser()).id, (await params).id));

/** A reply in the chat. */
export const POST = route(async (req, { params }: P) => {
  const u = await mustUser();
  const b = await body(req);
  const ask = str(b.ask, 6000);
  if (ask.length < 2) throw new Say('Write a message first.');
  await limit(`task:${u.id}`, 30, 3600);
  after(await replyTask(u.id, (await params).id, ask, Array.isArray(b.files) ? b.files.filter((x): x is string => typeof x === 'string').slice(0, 6) : [], b.shot, str(b.who, 20), b.best === true, b.coin === true));
  return { ok: true };
});

/** Switches a watch or a scheduled task on or off, or changes when it runs. */
export const PATCH = route(async (req, { params }: P) => {
  const u = await mustUser();
  const b = await body(req);
  if (b.wrap) {
    await wrapUp(u.id, (await params).id);
    return { ok: true };
  }
  if (b.plan) {
    const spec = b.repeat ? readSpec(b.repeat) : undefined;
    if (b.repeat && !spec) throw new Say('Choose a day and a time.');
    await setPlan(u.id, (await params).id, { on: typeof b.on === 'boolean' ? b.on : undefined, spec, tz: b.tz ? zone(b.tz) : undefined });
    return { ok: true };
  }
  await setWatch(u.id, (await params).id, { on: typeof b.on === 'boolean' ? b.on : undefined, every: typeof b.every === 'number' ? b.every : undefined });
  return { ok: true };
});

export const DELETE = route(async (_req, { params }: P) => {
  const u = await mustUser();
  const [t] = await q(`delete from tasks where id = $1 and user_id = $2 and status <> 'working' returning id`, [(await params).id, u.id]);
  if (!t) throw new Say('A task can be deleted once it is finished.');
  return { ok: true };
});
