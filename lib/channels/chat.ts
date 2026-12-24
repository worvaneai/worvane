import { alarm } from '../core/alarm';
import { q, tx, type Row } from '../core/db';
import { Say, limit } from '../core/http';
import { route as pick } from '../agents/engine';
import { decide, startTask } from '../agents/tasks';
import { WORKERS, pickFrom, pickedByHand, type WorkerId } from '../agents/workers';
import { trialView } from '../money/money';
import { approvalMessage, links, telegram } from './notify';

/** The conversation with our Telegram bot. */
type Key = { text: string; url: string } | { text: string; callback_data: string };
const url = (label: string, path: string): Key[] => links([label, path]).map((x) => ({ text: x.label, url: x.url }));
const usd = (m: number) => '$' + (m / 1e6).toFixed(2);
const cost = (w: WorkerId) => usd(WORKERS[w].micros) + (w === 'monitor' ? ' a day' : '');

/** Tasks that start with one press. The price is on the button, because pressing it spends money. */
export const EXAMPLES: { id: string; w: WorkerId; short: string; ask: string }[] = [
  { id: 'readers', w: 'researcher', short: 'Compare three e-readers', ask: 'Compare three e-readers under $150' },
  { id: 'eth', w: 'monitor', short: 'Tell me when ETH falls', ask: 'Tell me when ETH drops below $1,000' },
  { id: 'bill', w: 'writer', short: 'Remind a client to pay', ask: 'Write a short, friendly reminder to a client whose invoice is two weeks late. Leave blanks for the names, the number and the amount.' },
  { id: 'tsla', w: 'chain', short: 'Which TSLA is real?', ask: 'There are two tokens called TSLA on Robinhood Chain. Which one is Robinhood’s?' },
];
const examples = () => EXAMPLES.map((x) => [{ text: `${x.short}, ${cost(x.w)}`, callback_data: 'x:' + x.id }]);
const WRITE = 'Write what you need in your own words. I pick the worker and tell you the price.\n\nOr press one of these to start it:';

export async function talk(u: any) {
  const m = u.message, c = u.callback_query, from = m?.chat ?? c?.message?.chat, chat = String(from?.id ?? '');
  // Only private chats, so that nobody in a group can use another person's account.
  if (!chat || from?.type !== 'private') return;
  const say = (text: string, keys?: Key[][]) => telegram('sendMessage', { chat_id: chat, text, link_preview_options: { is_disabled: true }, ...(keys?.some((r) => r.length) && { reply_markup: { inline_keyboard: keys.filter((r) => r.length) } }) });
  const owner = async () => (await q(`select user_id from chats where kind = 'telegram' and chat = $1`, [chat]))[0]?.user_id as string | undefined;
  const lost = () => say('This chat is not connected to a Worvane account yet.\n\nPress the button, connect your wallet, and press Connect next to Telegram. That brings you back here, and then you press Start.\n\nYour first three tasks are free.', [url('Connect my account', '/app/apps#pocket'), url('What can it do?', '/bots#telegram')]);
  /** Runs one task and keeps "typing" on the screen until it is done. */
  const run = async (me: string, ask: string, chosen?: WorkerId) => {
    let busy: ReturnType<typeof setInterval> | undefined;
    const typing = () => telegram('sendChatAction', { chat_id: chat, action: 'typing' }).catch(() => {});
    try {
      await limit(`task:${me}`, 30, 3600);
      void typing();
      const worker = chosen ?? ((await pick(ask, pickFrom())) as WorkerId), w = WORKERS[worker];
      if (pickedByHand(worker)) return void (await say(`This is a job for ${w.name}, ${worker === 'builder' ? 'which costs $1.00' : 'from $0.12'}. Start it in Worvane, where you see the price and the result.`, [url(`Open it for ${w.name}`, `/app?worker=${worker}&ask=${encodeURIComponent(ask.slice(0, 600))}`)]));
      const { work } = await startTask(me, worker, ask, { via: 'telegram' });
      await say(`${w.name} is on it. ${cost(worker)}.`);
      void typing();
      busy = setInterval(typing, 4500);
      await work();
      if (worker === 'monitor') {
        const [r] = await q(`select r.answer, r.error from runs r join tasks t on t.id = r.task_id where t.user_id = $1 and t.worker = 'monitor' order by r.created_at desc limit 1`, [me]);
        if (r) await say(r.error ?? r.answer);
      }
    } catch (e) {
      if (!(e instanceof Say)) alarm('TELEGRAM', e);
      await say(e instanceof Say ? e.message : 'Something went wrong on our side. Please try again.', [e instanceof Say && e.code === 'balance' ? url('Add money', '/app/balance') : []]);
    } finally {
      clearInterval(busy);
    }
  };

  if (c) {
    const data = String(c.data ?? ''), done = (text?: string) => telegram('answerCallbackQuery', { callback_query_id: c.id, ...(text && { text }) }).catch(() => {});
    const gone = () => telegram('editMessageReplyMarkup', { chat_id: chat, message_id: c.message.message_id }).catch(() => {});
    const me = await owner(), x = EXAMPLES.find((e) => 'x:' + e.id === data);
    if (me && x) {
      // Two quick presses are one wish.
      const first = await limit(`tg-press:${chat}:${x.id}`, 1, 20).then(() => true, () => false);
      await done(first ? undefined : 'It has started already.');
      if (!first) return;
      await say(`“${x.ask}”`);
      return run(me, x.ask, x.w);
    }
    if (me && data.startsWith('bye:')) {
      await done(); await gone();
      if (data !== 'bye:yes') return say('Nothing changed. This chat stays connected.');
      await q(`delete from chats where kind = 'telegram' and chat = $1`, [chat]);
      return say('This chat is disconnected, and we deleted its number from your account. Your tasks and your balance are untouched.');
    }
    const [, yes, id] = data.match(/^([yn]):([\w-]{8,40})$/) ?? [];
    let text = 'That button is no longer in use.';
    if (me && id) text = await decide(me, id, yes === 'y').then((r) => r.result, (e) => (e instanceof Say ? e.message : 'It did not work. Please try in the dashboard.'));
    await done(); await gone();
    return say(text);
  }

  const text = String(m?.text ?? '').trim(), [, code] = text.match(/^\/start ([\w-]{10,40})$/) ?? [];
  if (code) {
    const [p] = await q(`delete from proofs where id = $1 and kind = 'telegram' and expires_at > now() returning value`, ['tg:' + code]);
    if (!p) return say('That link ran out. Open Apps in Worvane and press Connect next to Telegram again.', [url('Open Apps', '/app/apps#pocket')]);
    await q(`insert into chats (kind, chat, user_id) values ('telegram', $1, $2) on conflict (kind, chat) do update set user_id = excluded.user_id`, [chat, p.value]);
    const [who] = await q('select name from users where id = $1', [p.value]);
    return say(`You are connected to the Worvane account of ${who?.name || 'someone without a name'}.\n\n${WRITE}\n\nNot your account? Then do not write here, and block this chat.`, examples());
  }
  const me = await owner();
  if (!me) return lost();
  const [, name] = text.match(/^\/([a-z]+)(?:@\w+)?(?:\s|$)/i) ?? [];
  if (name) return command(name.toLowerCase(), me, say);
  if (!text) return say(m?.document || m?.photo ? 'I cannot read files here yet. Add yours in Worvane, or with /ask in Discord.' : WRITE, m?.document || m?.photo ? [url('Open Worvane', '/app')] : examples());
  return run(me, text.slice(0, 1500));
}

const STATE: Record<string, string> = { working: 'still working', done: 'finished', failed: 'not finished, money returned', watching: 'watching', paused: 'switched off', waiting: 'needs your approval' };
async function command(name: string, me: string, say: (text: string, keys?: Key[][]) => Promise<unknown>) {
  if (name === 'balance') {
    const [[b], trial] = await Promise.all([q('select coalesce(sum(micros), 0)::float8 as n from ledger where user_id = $1', [me]), tx((t) => trialView(t, me))]);
    const left = trial && !trial.over ? trial.of - trial.used : 0;
    return say(`Your balance is ${usd(b.n)}.${left > 0 ? ` ${left} free ${left === 1 ? 'task is' : 'tasks are'} left, for up to ${usd(trial!.left)} in all.` : ''}`, [url('Add money', '/app/balance')]);
  }
  if (name === 'waiting') {
    const all = await q(`select id, task_id, summary, args from approvals where user_id = $1 and status = 'waiting' order by at limit 6`, [me]);
    if (!all.length) return say('Nothing is waiting for you.');
    for (const a of all.slice(0, 5)) { const x = approvalMessage(a as Row); await say(x.text, x.keys as Key[][]); }
    if (all.length > 5) await say('There are more in Worvane.', [url('Open Worvane', '/app')]);
    return;
  }
  if (name === 'latest') {
    const all = await q('select id, title, status from tasks where user_id = $1 order by updated_at desc limit 5', [me]);
    if (!all.length) return say(`You have no tasks yet. ${WRITE}`, examples());
    const short = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
    return say(all.map((t) => `${short(t.title, 90)}\n${STATE[t.status] ?? t.status}`).join('\n\n'), all.map((t) => url(short(t.title, 34), '/app/t/' + t.id)));
  }
  if (name === 'disconnect') return say('Disconnect this chat from your Worvane account? Alerts and approvals then show only in Worvane.', [[{ text: 'Disconnect', callback_data: 'bye:yes' }, { text: 'Keep it', callback_data: 'bye:no' }]]);
  if (name === 'help') return say('Write what you need. I pick the worker, tell you the price, and send the answer here.\n\n/examples starts one of four tasks\n/latest shows your last five\n/waiting shows what needs your yes\n/balance shows your money\n/disconnect takes this chat off your account\n\nWebsites, pictures, films and big tasks start in Worvane, where you see the full price first.', [url('Open Worvane', '/app'), url('Help', '/help')]);
  return say(WRITE, examples());
}
