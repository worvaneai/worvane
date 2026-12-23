import { Legal } from '@/components/Legal';

export const metadata = { title: 'Terms' };
export default () => <Legal title="Terms" parts={[
  ['What you get', 'You describe a task and a Worvane worker does it on its own cloud computer. The price is shown before you start and covers the computer and the AI.'],
  ['What you pay', 'Each task takes its price from your balance when it starts. A watch takes its price once a day while it is on. If a worker cannot finish a task, the price goes back to your balance. Your balance does not expire. You add to it with crypto; such payments cannot be reversed, so check the amount, coin and network before you send.'],
  ['The free first task', 'A new account may get enough for one task. It is given once per person, while the day’s free tasks last, and cannot be used for a computer of your own. We may take it back from accounts made only to collect it.'],
  ['Your own computer', 'It costs money while it is on: a rate for the time and one for how hard its processors work, both shown before you switch it on. A computer that is not switched on for 30 days is deleted. Programs you run there, such as Claude Code or Codex, come with their maker’s own terms and bills.'],
  ['Check what matters', 'Workers use AI and read public web pages. They can be wrong or out of date. Check prices, dates and rules at the source before you act on them. Prices and wallet alerts can be late, wrong or missing. An answer or an alert is not legal, medical or financial advice.'],
  ['Approvals', 'A worker asks before it sends, adds or changes anything in your apps. What you approve goes out in your name, so read it first.'],
  ['What is not allowed', 'Do not use Worvane to break the law, get into accounts or systems that are not yours, send spam, harass anyone, overload a website, or mine crypto on a computer here. We may stop a task or close an account that does this.'],
  ['Your account', 'You sign in with a wallet or an email address. Keep it safe, since whoever controls it can use your balance. We never ask for a recovery phrase or a private key.'],
  ['Changes', 'Worvane is new and will change. When these terms change, the date at the top changes too.'],
]} />;
