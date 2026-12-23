import { after } from 'next/server';
import { mustUser } from '@/lib/auth';
import { Say, body, limit, route, str } from '@/lib/http';
import { WORKERS, type WorkerId } from '@/lib/money';
import { startTask } from '@/lib/tasks';

export const maxDuration = 300;

export const POST = route(async (req) => {
  const u = await mustUser();
  const b = await body(req);
  const worker = str(b.worker, 20);
  const ask = str(b.ask, 1500);
  if (!Object.hasOwn(WORKERS, worker)) throw new Say('That worker is not ready yet.');
  if (ask.length < 4) throw new Say('Say what you need in a few words.');
  await limit(`task:${u.id}`, 30, 3600);
  const { id, work } = await startTask(u.id, worker as WorkerId, ask);
  after(work);
  return { id };
});
