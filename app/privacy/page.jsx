import { Legal } from '@/components/Legal';

export const metadata = { title: 'Privacy policy' };
export default () => <Legal title="Privacy policy" parts={[
  ['What we keep', 'Your name, the wallet address or email you sign in with, your tasks and their answers, the pages you watch, the lines you add to Memory, and what was paid from your balance.'],
  ['Pictures of pages', 'We keep pictures of the pages a worker opened for you, so you can see what it read. They are deleted after 30 days, or at once when you delete the task.'],
  ['Who else sees it', 'Your task text and Memory lines go to an AI model through OpenRouter and to its web search. The site, the database and the workers’ computers run at Vercel and its database partner. We do not sell your data or show ads.'],
  ['Workers', 'Each task gets a fresh computer that is thrown away afterwards. It does not have your wallet, your sign-in or your other tasks.'],
  ['Cookies', 'One cookie keeps you signed in for 30 days. There are no tracking cookies.'],
  ['Deleting', 'You can delete a finished task and any Memory line in your dashboard. They are removed from our database at once.'],
]} />;
