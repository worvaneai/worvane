import { after } from 'next/server';
import { mustUser } from '@/lib/accounts/auth';
import { Say, body, limit, route, str, zone } from '@/lib/core/http';
import { startTask } from '@/lib/agents/tasks';
import { readShot, readSpec, readTeam } from '@/lib/agents/workers';

export const maxDuration = 800;

const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 6) : []);

export const POST = route(async (req) => {
  const u = await mustUser();
  // A plan repeats what was typed in every part.
  const b = await body(req, 80_000);
  const worker = str(b.worker, 40);
  const ask = str(b.ask, 6000);
  if (ask.length < 4) throw new Say('Say what you need in a few words.');
  await limit(`task:${u.id}`, 30, 3600);
  const team = worker === 'team' ? { title: str(b.title, 80), parts: readTeam(b.parts) } : undefined;
  const { id, work } = await startTask(u.id, worker, ask, { files: ids(b.files), spec: readSpec(b.repeat), tz: zone(b.tz ?? u.tz), big: b.big === true, best: b.best === true, shot: b.shot ? readShot(b.shot) : undefined, team, coin: b.coin === true });
  after(work);
  return { id };
});
