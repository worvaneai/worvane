import { alarm } from '../core/alarm';
import { q } from '../core/db';
import { addAnswer, answer, card, direct, fromDiscord, plain, type Card } from './discord';
import { route as pick } from '../agents/engine';
import { FILE_MAX, checkFile, keepFile } from '../agents/files';
import { Say, limit } from '../core/http';
import { approvalCard, links, tidy } from './notify';
import { decide, startTask } from '../agents/tasks';
import { WORKERS, pickFrom, pickedByHand, type WorkerId } from '../agents/workers';


/** Commands and button presses from Discord, each signed by Discord. The answer has to start within three seconds, so "work" comes after it. */
export async function receive(req: Request): Promise<{ now: Response; work?: () => Promise<void> }> {
  const body = await req.text();
  const app = body.length < 200_000 && (await fromDiscord(req.headers.get('x-signature-ed25519') ?? '', req.headers.get('x-signature-timestamp') ?? '', body));
  if (!app) return { now: new Response('Not signed by Discord', { status: 401 }) };
  const i = JSON.parse(body);
  if (i.type === 1) return { now: Response.json({ type: 1 }) };
  if (i.application_id !== app.id || (i.type !== 2 && i.type !== 3)) return { now: new Response(null, { status: 400 }) };
  const pressed = i.type === 3;
  // Only the chat with the bot is private by itself. Everywhere else, only the person who asked sees the answer.
  const hidden = i.context !== 1 || i.data?.name === 'connect';
  const t: Talk = { i, chat: String((i.member?.user ?? i.user)?.id ?? ''), edit: (c) => answer(app.id, i.token, c), add: (c) => addAnswer(app.id, i.token, c, hidden) };
  return {
    // A pressed button is gone at once, so that nobody presses it twice.
    now: Response.json(pressed ? { type: 7, data: { components: [] } } : { type: 5, data: hidden ? { flags: 64 } : {} }),
    work: async () => {
      try {
        await (pressed ? press(t) : command(t));
      } catch (e) {
        const known = e instanceof Say;
        if (!known) void alarm('DISCORD', e);
        const c = card(known ? e.message : 'Something went wrong on our side. Please try again.', known && e.code === 'balance' ? links(['Add money', '/app/balance']) : []);
        await (pressed ? t.add(c) : t.edit(c)).catch(() => {});
      }
    },
  };
}

interface Talk { i: any; chat: string; edit(c: Card): Promise<unknown>; add(c: Card): Promise<unknown> }
const owner = async (chat: string) => (await q(`select user_id from chats where kind = 'discord' and chat = $1`, [chat]))[0]?.user_id as string | undefined;

async function press({ i, chat, edit }: Talk) {
  const me = await owner(chat);
  const [, yes, id] = String(i.data?.custom_id ?? '').match(/^([yn]):([\w-]{8,40})$/) ?? [];
  if (!me || !id) throw new Say('That button is no longer in use.');
  const r = await decide(me, id, yes === 'y');
  await edit(card(`${String(i.message?.embeds?.[0]?.description ?? '').slice(0, 3600)}\n\n**${plain(r.result)}**`));
}

async function command(t: Talk) {
  const { i, chat, edit, add } = t;
  const o = Object.fromEntries((i.data.options ?? []).map((x: any) => [x.name, x.value]));
  const name = i.data.name;
  if (name === 'connect') return connect(t, String(o.code ?? ''));
  const me = await owner(chat);
  if (!me) return edit(card('Connect your Worvane account first. Open the Apps page, choose Discord, and copy the code into **/connect** here.', links(['Open the Apps page', '/app/apps'])));
  if (name === 'disconnect') {
    await q(`delete from chats where kind = 'discord' and chat = $1`, [chat]);
    return edit(card('This Discord account is disconnected.'));
  }
  if (name === 'balance') {
    const [b] = await q('select coalesce(sum(micros), 0)::float8 as n from ledger where user_id = $1', [me]);
    return edit(card(`Your balance is **$${(b.n / 1e6).toFixed(2)}**.`, links(['Add money', '/app/balance'])));
  }
  if (name === 'waiting') {
    if (!(await approvals(t, me))) await edit(card('Nothing is waiting for you.'));
    return;
  }
  if (name === 'ask') return ask(t, me, String(o.task ?? '').trim().slice(0, 1500), o.worker, i.data.resolved?.attachments?.[o.file]);
  return edit(card('That command is no longer in use.'));
}

/** Shows what waits for a yes. Discord allows five more messages per command. */
async function approvals({ edit, add }: Talk, me: string) {
  const all = await q(`select id, task_id, summary, args from approvals where user_id = $1 and status = 'waiting' order by at limit 6`, [me]);
  for (const [n, a] of all.slice(0, 5).entries()) await (n ? add : edit)(approvalCard(a));
  if (all.length > 5) await add(card('There are more in Worvane.', links(['Open Worvane', '/app'])));
  return all.length;
}

async function connect({ chat, edit }: Talk, code: string) {
  await limit(`dc:${chat}`, 10, 600);
  const [p] = await q(`delete from proofs where id = $1 and kind = 'discord' and expires_at > now() returning value`, ['dc:' + code.toUpperCase().replace(/[^A-Z0-9]/g, '')]);
  if (!p) throw new Say('That code is not right, or it ran out. Get a new one on the Apps page.');
  await q(`insert into chats (kind, chat, user_id) values ('discord', $1, $2) on conflict (kind, chat) do update set user_id = excluded.user_id`, [chat, p.value]);
  const reach = await direct(chat, card('Worvane is connected. Alerts and approvals reach you here.'));
  const server = process.env.DISCORD_SERVER;
  await edit(card(`You are connected. Give a worker a task with **/ask**.\n\n${reach ? 'Alerts and approvals come as a direct message.' : `Discord does not let us write to you first yet, so use **/waiting** to see what needs your approval. For alerts, ${server ? 'join our server' : 'be in a server that has Worvane'} and allow direct messages from its members.`}`, !reach && server ? [{ label: 'Join the server', url: server }] : []));
}

/** Fetches a file from Discord's own storage and from nowhere else. */
async function fetchFile(url: string) {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !['cdn.discordapp.com', 'media.discordapp.net'].includes(u.hostname)) throw new Say('That file could not be read. Add it again.');
  const r = await fetch(u, { redirect: 'error', signal: AbortSignal.timeout(30_000) });
  if (!r.ok || !r.body) throw new Say('That file could not be read. Add it again.');
  const all: Uint8Array[] = [];
  let n = 0;
  for await (const c of r.body as unknown as AsyncIterable<Uint8Array>) {
    if ((n += c.length) > FILE_MAX) throw new Say('That file is too large. The most is 4 MB.');
    all.push(c);
  }
  return Buffer.concat(all);
}

async function ask({ chat, edit, add }: Talk, me: string, text: string, chosen: unknown, file?: { url: string; filename: string; size: number }) {
  if (!text) throw new Say('Write what you need, for example: compare three e-readers under $150.');
  await limit(`task:${me}`, 30, 3600);
  if (file) checkFile(file.filename, file.size);
  const worker = (typeof chosen === 'string' && Object.hasOwn(WORKERS, chosen) ? chosen : await pick(text, pickFrom(!!file))) as WorkerId;
  const w = WORKERS[worker];
  if (pickedByHand(worker) && worker !== chosen) throw new Say(`This is a job for ${w.name}, ${worker === 'builder' ? 'which costs $1.00' : '$0.12 a picture'}. If that is fine, ask again and choose ${w.name} as the worker.`);
  if (worker === 'studio' && /\b(video|clip|film|movie)\b/i.test(text)) throw new Say('Here Studio makes pictures only. For a video, open Worvane, where you choose its length and see the price.');
  if (file && !('files' in w)) throw new Say(`${w.name} does not work with files. Leave the worker empty, or pick Data Analyst or Writer.`);
  const kept = file && (await keepFile(me, file.filename, () => fetchFile(file.url)));
  const open = (id: string) => links(['Open in Worvane', '/app/t/' + id]);
  const { id, work } = await startTask(me, worker, text, { via: 'discord', files: kept ? [kept.id] : [], onHelp: (reason, id) => edit(card(`${w.name} needs you for one step. ${plain(reason)}\n\nTake over the screen in Worvane. You have four minutes.`, open(id))).then(() => {}) });
  await edit(card(`${w.name} is on it. $${(w.micros / 1e6).toFixed(2)}${worker === 'monitor' ? ' a day' : ''}.`, open(id))).catch((e) => console.error('DISCORD', String(e).slice(0, 200)));
  await work();
  const [r] = await q('select id, answer, error from runs where task_id = $1 order by created_at desc limit 1', [id]);
  if (!r) return;
  const [made, wait] = await Promise.all([
    q('select name from files where run_id = $1 and made order by at', [r.id]),
    q(`select id, task_id, summary, args from approvals where run_id = $1 and status = 'waiting' order by at limit 5`, [r.id]),
  ]);
  const done = card(`${r.error ?? tidy(r.answer)}${made.length ? `\n\nReady in Worvane: ${made.map((f) => plain(f.name)).join(', ')}` : ''}`, open(id));
  // If the answer can no longer go under the command, it goes to the chat with the bot.
  if (!(await edit(done).then(() => true, (e) => console.error('DISCORD', String(e).slice(0, 200))))) await direct(chat, done);
  for (const a of wait.slice(0, 4)) await add(approvalCard(a));
  if (wait.length > 4) await add(card('More is waiting for your approval in Worvane.', open(id)));
}
