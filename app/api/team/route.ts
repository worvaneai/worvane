import { mustUser } from '@/lib/accounts/auth';
import { q } from '@/lib/core/db';
import { Say, body, limit, route, str } from '@/lib/core/http';
import { alarm } from '@/lib/core/alarm';
import { planTeam } from '@/lib/agents/team';

export const maxDuration = 60;
/** The plan for a team, with nothing started and nothing paid. */
export const POST = route(async (req) => {
  const u = await mustUser();
  const b = await body(req);
  const ask = str(b.ask, 6000);
  if (ask.length < 8) throw new Say('Say what you need in a few more words.');
  await limit(`plan:${u.id}`, 20, 3600);
  const mem = await q('select line from memory where user_id = $1 order by at limit 20', [u.id]);
  const about = `About the user:\n- Name: ${u.name || 'not given'}\n${mem.map((m) => `- ${m.line}\n`).join('')}`;
  const p = await planTeam(ask, about, Math.min(6, Math.max(0, Number(b.pictures) || 0))).catch((e) => { void alarm('PLANNER', e); return undefined; });
  if (!p?.parts.length) throw new Say('The plan did not work out just now. Please try again.', 503);
  return { title: p.title, parts: p.parts };
});
