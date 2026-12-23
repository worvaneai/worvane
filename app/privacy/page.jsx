import { Legal } from '@/components/Legal';

export const metadata = { title: 'Privacy policy' };
export default () => <Legal title="Privacy policy" parts={[
  ['What we keep', 'Your name, the wallet address or email you sign in with, your tasks and their answers, the files you add and the ones workers make, the pages, coins and wallets you watch, your Memory lines, what was paid from your balance, and what you write to us on the Help page.'],
  ['The free first task', 'So that it is given once per person, we keep a scrambled mark of your sign-in, also after you delete your account, and one of your network for a day. Neither shows us who you are.'],
  ['Pictures of pages', 'We keep pictures of the pages a worker opened for you, so you can see what it read. They are deleted after 30 days, or at once when you delete the task.'],
  ['Who else sees it', 'Your task text and Memory lines go to an AI model through OpenRouter and to its web search. A wallet address you watch is looked up on public network nodes. The site, the database and the workers’ computers run at Vercel and its database partner. We do not sell your data or show ads.'],
  ['Connected apps', 'If you connect Gmail, Calendar, Sheets, Notion or GitHub, we store the access they give us encrypted, and use it only for the tasks you start. Workers read what a task needs, and send or change something only after you approve it. Your mail and documents are not used to train AI models or for ads. Disconnect an app and its access is deleted at once.'],
  ['Workers', 'Each task gets a fresh computer that is thrown away afterwards. It does not have your wallet, your sign-in or your other tasks. When you take over its browser, what you type goes straight to that computer.'],
  ['Telegram and Discord', 'If you connect one of them, we store the number of your account there, and the tasks, answers, alerts and approvals you use there pass through that service. In a Discord server, only you see the answers. Disconnect it on the Apps page and we delete the number.'],
  ['Your own computer', 'Its disk is kept at Vercel, with your files and the sign-ins you made there, until you delete it or do not use it for 30 days. We do not read it. Workers can use its browser only if you switch that on.'],
  ['Cookies', 'One cookie keeps you signed in for 30 days. There are no tracking cookies.'],
  ['Deleting', 'You can delete a finished task and any Memory line in your dashboard. They are removed from our database at once. Deleting your account on the Account page removes everything except the mark for the free first task.'],
]} />;
