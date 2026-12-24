import { alarm } from '@/lib/core/alarm';
import { timingSafeEqual } from 'node:crypto';
import { after } from 'next/server';
import { q } from '@/lib/core/db';
import { route as pick } from '@/lib/agents/engine';
import { Say, limit } from '@/lib/core/http';
import { telegram, telegramSecret } from '@/lib/channels/notify';
import { decide, startTask } from '@/lib/agents/tasks';
import { WORKERS, pickFrom, pickedByHand } from '@/lib/agents/workers';

export const maxDuration = 800;

/** Messages and button presses from Telegram. Telegram proves itself with the secret we gave it. */
export async function POST(req: Request) {
  const got = Buffer.from(req.headers.get('x-telegram-bot-api-secret-token') ?? '');
  const want = Buffer.from(process.env.TELEGRAM_BOT_TOKEN ? telegramSecret() : '');
  if (!want.length || got.length !== want.length || !timingSafeEqual(got, want)) return new Response(null, { status: 401 });
  const u: any = await req.json().catch(() => ({}));
  after(() => handle(u).catch((e) => alarm('TELEGRAM', e)));
  return Response.json({ ok: true });
}

async function handle(u: any) {
  const m = u.message;
  const c = u.callback_query;
  const chat = String(m?.chat?.id ?? c?.message?.chat?.id ?? '');
  // Only private chats, so that nobody in a group can use another person's account.
  if (!chat || (m?.chat ?? c?.message?.chat)?.type !== 'private') return;
  const say = (text: string) => telegram('sendMessage', { chat_id: chat, text, link_preview_options: { is_disabled: true } });
  const owner = async () => (await q(`select user_id from chats where kind = 'telegram' and chat = $1`, [chat]))[0]?.user_id as string | undefined;
  if (c) {
    const me = await owner();
    const [, yes, id] = String(c.data ?? '').match(/^([yn]):([\w-]{8,40})$/) ?? [];
    let text = 'That button is no longer in use.';
    if (me && id) text = await decide(me, id, yes === 'y').then((r) => r.result, (e) => (e instanceof Say ? e.message : 'It did not work. Please try in the dashboard.'));
    await telegram('answerCallbackQuery', { callback_query_id: c.id }).catch(() => {});
    await telegram('editMessageReplyMarkup', { chat_id: chat, message_id: c.message.message_id }).catch(() => {});
    return say(text);
  }
  const text = String(m?.text ?? '').trim();
  const code = text.match(/^\/start ([\w-]{10,40})$/)?.[1];
  if (code) {
    const [p] = await q(`delete from proofs where id = $1 and kind = 'telegram' and expires_at > now() returning value`, ['tg:' + code]);
    if (!p) return say('That link ran out. In Worvane, open Apps and press Connect next to Telegram again.');
    await q(`insert into chats (kind, chat, user_id) values ('telegram', $1, $2) on conflict (kind, chat) do update set user_id = excluded.user_id`, [chat, p.value]);
    const [who] = await q('select name from users where id = $1', [p.value]);
    return say(`You are connected to the Worvane account of ${who?.name || 'someone without a name'}. Write what you need, and a worker starts on it.\n\nNot your account? Then do not write here, and block this chat.`);
  }
  const me = await owner();
  if (!me) return say('This chat is not connected to a Worvane account yet.\n\n1. Open Worvane in the browser where you are signed in.\n2. Open the menu and choose Apps.\n3. Press Connect next to Telegram.\n\nThat brings you back here. Then press Start.');
  if (!text || text.startsWith('/')) return say('Write what you need, for example: compare three e-readers under $150.');
  try {
    await limit(`task:${me}`, 30, 3600);
    const ask = text.slice(0, 1500);
    const worker = await pick(ask, pickFrom()) as keyof typeof WORKERS;
    if (pickedByHand(worker)) throw new Say(`This is a job for ${WORKERS[worker].name}, ${worker === 'builder' ? 'which costs $1.00' : 'from $0.12'}. Start it in Worvane, where you see the price and the result.`);
    const { work } = await startTask(me, worker, ask, { via: 'telegram' });
    await say(`${WORKERS[worker].name} is on it. $${(WORKERS[worker].micros / 1e6).toFixed(2)}${worker === 'monitor' ? ' a day' : ''}.`);
    await work();
    if (worker === 'monitor') {
      const [r] = await q(`select r.answer, r.error from runs r join tasks t on t.id = r.task_id where t.user_id = $1 and t.worker = 'monitor' order by r.created_at desc limit 1`, [me]);
      if (r) await say(r.error ?? r.answer);
    }
  } catch (e) {
    if (!(e instanceof Say)) alarm('TELEGRAM', e);
    await say(e instanceof Say ? e.message : 'Something went wrong on our side. Please try again.');
  }
}
