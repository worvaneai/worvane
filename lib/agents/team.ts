import { Output, generateText } from 'ai';
import { z } from 'zod';
import { alarm } from '../core/alarm';
import { asAssets, VIDEO } from './assets';
import { guardFrom } from './packages';
import { build, type Site } from './builder';
import { q } from '../core/db';
import { fileName, parts as engine, work } from './engine';
import { PICTURE } from './files';
import { newId } from '../core/http';
import { saveSite } from '../publish/sites';
import { shoot } from './studio';
import { brief, finish, remember, tell, type Note } from './tasks';
import { TEAM, WORKERS, canRepeat, partMicros, readShot, readTeam, type Member, type TeamPart } from './workers';

const cost = (r: any) => Number(r.providerMetadata?.openrouter?.usage?.cost ?? 0);

/** Those whom the planner may choose. Chain Analyst joins only in a report on a token, whose plan is ready made. */
const CHOICE = ['researcher', 'writer', 'studio', 'builder'] as const;

/* The plan: which workers, in which order, with what to do. The user sees it with its price before anything starts. */

const PLAN = `You plan the work of a small team for one request. The team, in the order in which they work:
- researcher finds facts on the web: a market, competitors, prices, rules, dates.
- writer writes the words: names, a story, a page of copy, posts, an email.
- studio makes one picture or one short video per part.
- builder makes one website or small web app from what the others made. It has no logins, payments or database.
Everyone sees what the ones before them made. Builder puts Studio's pictures and Writer's words into the site.

Use only the workers that the request needs, at least two. At most: two researcher parts, two writer parts, three pictures, one video, one builder part.
- A launch, a brand, an event or a product usually needs all four: one researcher, one writer, two or three pictures, one builder.
- Add a video only when the user asks for one, or for a launch, a film or something for social media.
- Leave the researcher out when nothing has to be found out. Leave the builder out when the user wants no page.
- One part of studio is one picture, never a series. Two are enough unless the user asks for more. When pictures go into a site, make the first one wide, for the first screen.
- Several pictures and the video belong together: every studio job names the same light, colors and style, and describes the same product the same way.
- A bag, a bottle or a sign with a name on it looks different each time it is drawn. So only the first picture shows it. The jobs of the others say that no packaging, label or words are in the picture.
- A video is one unbroken shot of four seconds: one thing happens, no cuts, no words in it.
- Words that have to be in a picture, such as on a poster, stand in quotes in its job, only with facts from the request.
When one worker alone can do all of it, return exactly one part.
- What researcher finds is for the user and for the others to work from. Builder's job never asks to show competitors or their prices on the page, unless the page is a comparison.
- Writer's job for a site asks for what stands on the page: a headline, a line below it, two to four short sections, the words on the button. Emails and posts are a job of their own, only when the user asks for them.
Each job is a full instruction that makes sense alone: names, limits, places, prices and tone from the request are repeated in it. Do not add facts about the user's business that the request does not give. Do not plan work that was not asked for or does not serve the request.`;

export async function planTeam(ask: string, about: string, pictures: number) {
  const r = await generateText({
    model: engine().model('none'),
    maxOutputTokens: 2500,
    maxRetries: 1,
    output: Output.object({ schema: z.object({
      title: z.string().describe('What this is, in two to six plain words, such as "Launch of Rye and Co".'),
      parts: z.array(z.object({
        who: z.enum(CHOICE),
        title: z.string().describe('What this part does for the user, in at most eight plain words, such as "Who else sells coffee in Austin".'),
        job: z.string(),
        kind: z.enum(['none', 'picture', 'video']).describe('For studio. Else none.'),
        shape: z.enum(['wide', 'square', 'tall']).describe('For studio: wide for a website or a screen, tall for phones. Else wide.'),
        photo: z.boolean().describe("For studio: true when it starts from the user's own pictures."),
      })),
    }) }),
    system: PLAN,
    prompt: `${about}\n${pictures ? `The user added ${pictures} own ${pictures === 1 ? 'picture' : 'pictures'}.\n` : ''}\nThe request:\n${ask.slice(0, 6000)}`,
  });
  const o = r.output;
  // The shortest video by default: it is the one that costs least, and the user can take it out.
  const parts = readTeam(o.parts.map((p) => ({ who: p.who, title: p.title, job: p.job, shot: { kind: p.kind === 'video' ? 'video' : 'picture', shape: p.shape, seconds: 4 }, photo: p.photo && pictures > 0 })));
  return { title: o.title.replace(/\s+/g, ' ').trim().slice(0, 70), parts, usd: cost(r) };
}

/* The work */

interface Part extends TeamPart { state?: 'doing' | 'done' | 'failed'; tries?: number; note?: string; files?: string[]; from?: number; ms?: number }
/** A server may work for 800 seconds. A part starts only when the server that has it can also finish it. */
const SERVER = 780_000;
const NEEDS = (p: Part) => (p.who === 'builder' ? 540_000 : p.who === 'studio' ? (p.shot?.kind === 'video' ? 620_000 : 300_000) : 330_000);
const BACK = 'Your money for this part is back on your balance.';

const LAST = `A small team has finished its work on a request. You get the request and what each worker reports. Tell the user what they have now.
- answer: two to five short, plain sentences, to the user, about their things: "Your site is ready", "Bags like yours cost $16 to $20 in Portland, so $18 fits." The most useful first, with the one or two findings that matter most. Then what they still have to fill in or decide, if the reports name anything. A site goes online with one button on this page, so never speak of files, uploading or a host. No greeting, no praise, do not say who did what, and nothing that the reports do not say. When they looked into a token: what stands out, the risks first, what could not be found out, and never whether to buy or to sell or that it is safe.
- next: at most two tasks that would be the natural next step, each for one worker: monitor (watches one public web page, needs its full address from the reports), researcher, writer or studio. "ask" is the message the user would send, complete in itself. Leave it empty when nothing is obvious.`;

/**
 * Runs a team: everyone of one kind at the same time, the kinds one after the other. Every finished part is saved,
 * so when this server's time is up, or it breaks, the schedule goes on with the rest on another one.
 */
export async function performTeam(userId: string, taskId: string, runId: string) {
  const began = Date.now();
  const [task] = await q(`select t.title, r.ask, r.job, r.steps, r.price::float8 as price from tasks t join runs r on r.task_id = t.id where t.id = $1 and r.id = $2 and r.status = 'working'`, [taskId, runId]);
  if (!task) return;
  const ask: string = task.ask;
  const parts: Part[] = task.job.parts;
  const notes: Note[][] = parts.map((p, i) => (p.state === 'done' || p.state === 'failed' ? (task.steps as (Note | null)[]).filter((s): s is Note => !!s && s.part === i) : []));
  let closed = false, queue: Promise<unknown> = Promise.resolve(), waiting = false;
  /** Writes down where everyone is, one write at a time and always the newest. It also says that this server is alive. */
  const flush = () => {
    if (waiting) return queue;
    waiting = true;
    return (queue = queue.then(async () => {
      waiting = false;
      const flat = notes.flatMap((l) => l.filter(Boolean)).map((s, n) => ({ ...s, n }));
      const [ok] = await q(`update runs set steps = $2::jsonb, job = jsonb_set(job, '{parts}', $3::jsonb), busy_until = now() + interval '3 minutes' where id = $1 and status = 'working' returning id`, [runId, JSON.stringify(flat), JSON.stringify(parts)]);
      closed ||= !ok;
    }).catch((e) => console.error('TEAM', String(e).slice(0, 200))));
  };
  const spend = (usd: number) => q('update runs set cost_usd = cost_usd + $2 where id = $1', [runId, usd]);
  const alive = setInterval(flush, 45_000);
  alive.unref?.();
  /** What the ones before found and wrote. */
  const before = (i: number) => parts.filter((p, k) => k !== i && p.state === 'done' && p.note && TEAM.indexOf(p.who) < TEAM.indexOf(parts[i].who)).map((p) => `## ${WORKERS[p.who].name}: ${p.title}\n${p.note!.slice(0, 7000)}`).join('\n\n').slice(0, 22_000);
  const keepFile = async (p: Part, name: string, data: Buffer, most: number) => {
    if (data.length > most) return;
    const id = newId();
    await q('insert into files (id, user_id, task_id, run_id, name, size, data, made) values ($1, $2, $3, $4, $5, $6, $7, true)', [id, userId, taskId, runId, fileName(name), data.length, data]);
    (p.files ??= []).push(id);
  };

  /** One part. Says what it made, or why it did not. */
  const one = async (p: Part, i: number): Promise<{ ok: boolean; note: string }> => {
    const onStep = (s: { n: number; do: string; text: string; state: string }) => { notes[i][s.n] = { ...s, text: s.text.slice(0, 300), part: i } as Note; void flush(); };
    if (p.who === 'studio') {
      const own = p.photo ? await q('select data from files where run_id = $1 and not made and name ~* $2 order by at limit 4', [runId, '\\.(png|jpe?g|webp)$']) : [];
      // Without the photo it would show something that does not exist.
      if (p.photo && !own.length) return { ok: false, note: 'It needs a photo of yours to start from.' };
      const r = await shoot({
        ask: `${p.job}\n\nWhat it is for: ${ask.slice(0, 800)}`, shot: readShot(p.shot), own: !!own.length, past: [], from: own.map((f) => Buffer.from(f.data)), onStep,
        onFile: (name, data) => keepFile(p, name, data, 40_000_000),
      });
      await spend(r.usd);
      if (r.error) alarm('TEAM', runId, r.error);
      return r.declined ? { ok: false, note: r.declined } : { ok: !r.error && !!p.files?.length, note: r.order ?? '' };
    }
    const { role, facts, files, said, sealed, tools } = await brief(userId, taskId, runId, p.who);
    const had = before(i);
    const context = `${facts}\n\nThe whole request, for context:\n${ask}${had ? `\n\nWhat the team has so far:\n${had}` : ''}`;
    if (p.who === 'builder') {
      const site: Site = new Map();
      const assets = await asAssets(files.filter((f) => f.run === runId).reverse());
      for (const a of assets) site.set(a.path, a.data);
      const video = assets.find((a) => VIDEO.test(a.path));
      const r = await build({
        facts: context, site, had: false, pictures: assets.map((a) => a.path), docs: files.filter((f) => !f.made && !PICTURE.test(f.name) && !VIDEO.test(f.name)),
        ask: `${p.job}\n\nYou are the last of a team. Use the words that Writer wrote as they stand, and only facts that the request or Researcher gives. The page is for its visitors: what Researcher found out about others, notes to the user, emails and posts are not for the page. When there is a wide picture, the name and the headline stand on it or right beside it, so that the first screen says what this is, on a phone too. Use the pictures that Studio made for this: ${assets.map((a) => `${a.path} shows "${a.name.replace(/\.\w+$/, '')}"`).join('; ') || 'there are none'}. They are large, so give each an alt text and a fixed shape.${video ? ` The video is a short loop: <video src="${video.path}" autoplay muted loop playsinline poster="${assets.find((a) => PICTURE.test(a.path))?.path ?? ''}">. Put it in a box with overflow hidden and make it 3% larger than the box, because its edges can be dark. It does not play in your own look, which is no fault, so do not mention it.` : ''}`,
        maxUsd: (partMicros(p) / 1e6) * 0.6, ms: Math.min(640_000, SERVER - (Date.now() - began)), onStep,
      });
      await spend(r.usd);
      if (r.error) alarm('TEAM', runId, r.error);
      if (r.error || !r.changed) return { ok: false, note: r.error ? '' : r.answer };
      await saveSite(userId, taskId, task.title, r.site, r.shot);
      return { ok: true, note: r.answer };
    }
    const more = parts.some((x) => TEAM.indexOf(x.who) > TEAM.indexOf(p.who));
    const r = await work({
      role: { about: `${role.about}\nYou are one of a team. Do only your own part.${more ? ' The ones after you work from your answer, so put everything they need into the answer itself: names, numbers, dates, addresses, and finished words.' : ''}`, web: role.web, check: role.check, tools: p.who === 'chain' ? tools : {} },
      desk: role.desk, documents: role.documents && (p.doc || !parts.some((x) => x.who === 'builder')), alone: true, files, said: [ask, ...said], sealed: sealed && !!files.length,
      ask: `${context}\n\nThe request now:\n${p.job}`,
      maxUsd: (partMicros(p) / 1e6) * 0.85, onStep,
      onFrame: async (n, url, jpg) => void (await q('insert into frames (run_id, n, url, jpg) values ($1, $2, $3, $4) on conflict do nothing', [runId, n + i * 100, url, jpg])),
      onFile: (name, data) => keepFile(p, name, data, 4_000_000),
      onLive: async () => {},
    });
    await spend(r.usd);
    if (r.error) alarm('TEAM', runId, r.error);
    return { ok: !r.error && !!r.answer, note: r.answer };
  };

  try {
    for (const who of TEAM) {
      const now = parts.map((p, i) => ({ p, i })).filter(({ p }) => p.who === who && p.state !== 'done' && p.state !== 'failed');
      if (!now.length) continue;
      if (Date.now() - began + Math.max(...now.map(({ p }) => NEEDS(p))) > SERVER) {
        await flush();
        await q(`update runs set busy_until = now() where id = $1 and status = 'working'`, [runId]);
        return;
      }
      for (const { p, i } of now) {
        p.tries = (p.tries ?? 0) + 1;
        notes[i] = [];
        // It broke off twice, so a third time would not help.
        if (p.tries > 2) p.state = 'failed';
        else { p.state = 'doing'; p.files = undefined; p.from = Date.now(); }
      }
      // What a broken try left behind would show twice.
      await q('delete from files where run_id = $1 and made and not (id = any($2::text[]))', [runId, parts.flatMap((p) => p.files ?? [])]);
      await flush();
      if (closed) return;
      await Promise.all(now.filter(({ p }) => p.state === 'doing').map(async ({ p, i }) => {
        const r = await one(p, i).catch((e) => { alarm('TEAM', runId, e); return { ok: false, note: '' }; });
        p.state = r.ok ? 'done' : 'failed';
        p.note = r.note.slice(0, 9000);
        p.ms = Date.now() - p.from!;
        await flush();
      }));
      if (closed) return;
    }
    const done = parts.filter((p) => p.state === 'done'), bad = parts.filter((p) => p.state === 'failed');
    clearInterval(alive);
    await queue;
    if (!done.length) throw new Error('Nobody in the team could do a part.');
    const said = parts.map((p) => `## ${WORKERS[p.who].name}: ${p.title}\n${p.state === 'done' ? (p.who === 'studio' ? `Made: ${p.shot?.kind ?? 'picture'}` : p.note) : `Not done. ${p.note ?? ''}`}`).join('\n\n');
    const end = await generateText({
      model: engine().model('none'), maxOutputTokens: 900, maxRetries: 2, system: LAST,
      output: Output.object({ schema: z.object({ answer: z.string(), next: z.array(z.object({ worker: z.enum(['monitor', 'researcher', 'writer', 'studio']), title: z.string().describe('At most seven words, such as "Watch the prices of Halden".'), ask: z.string() })) }) }),
      prompt: `The request:\n${ask}\n\nThe reports:\n${said.slice(0, 40_000)}`,
    }).catch((e) => { alarm('TEAM', runId, e); return undefined; });
    const next = (end?.output.next ?? []).filter((x) => x.ask.trim().length > 5 && (canRepeat(x.worker) || x.worker === 'studio' || /https?:\/\/|\b[a-z0-9-]+\.[a-z]{2,}/i.test(x.ask))).slice(0, 2).map((x) => ({ worker: x.worker as Member | 'monitor', title: x.title.trim().slice(0, 70), ask: x.ask.trim().slice(0, 500) }));
    const guard = parts.some((p) => p.who === 'chain') && guardFrom(ask);
    if (guard) next.unshift({ worker: 'monitor', title: `Watch ${guard.symbol} day and night`, ask: guard.ask });
    await q(`update runs set job = job || jsonb_build_object('next', $2::jsonb) where id = $1`, [runId, JSON.stringify(next.slice(0, 2))]);
    const lost = bad.length ? `\n\n${bad.map((p) => `${WORKERS[p.who].name} could not do "${p.title}".`).join(' ')} ${bad.length === 1 ? BACK : BACK.replace('this part', 'these parts')}` : '';
    const answer = (end?.output.answer.trim() || done.map((p) => p.title + ' is done.').join(' ')) + lost;
    if (!(await finish(userId, taskId, runId, { answer, usd: end ? cost(end) : 0, back: bad.reduce((n, p) => n + partMicros(p), 0) }))) return;
    // What Builder's failed try cost us counts, so that it cannot be repeated without end.
    if (bad.some((p) => p.who === 'builder')) await q(`update runs set opts = coalesce(opts, '{}') || '{"back": true}' where id = $1`, [runId]);
    const mem = await q('select line from memory where user_id = $1 order by at limit 40', [userId]);
    await remember(userId, runId, ask, mem);
    await tell(userId, taskId, runId);
  } catch (e) {
    alarm('TEAM', runId, e);
    await queue;
    if (await finish(userId, taskId, runId, { answer: '', error: 'The team could not do this one. Your money is back on your balance.', usd: 0 })) await tell(userId, taskId, runId);
  } finally {
    clearInterval(alive);
  }
}
