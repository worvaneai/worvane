import { Legal } from '@/components/Legal';
import { legal, reach } from '@/lib/legal';

export const metadata = { title: 'Privacy policy', description: 'What Worvane keeps about you, why, for how long, and who else sees it.', alternates: { canonical: '/privacy' } };
export const viewport = { themeColor: '#F2F4F4' };
export default function Page() {
  const l = legal();
  return <Legal title="Privacy policy" parts={[
    ['Who is responsible', `${l.name ? `${l.name}${l.address ? `, ${l.address}` : ''}, is responsible for your data in Worvane.` : 'The company that runs Worvane is responsible for your data in it.'} ${reach()}`],
    ['What we keep', 'Your name, the wallet address or email you sign in with, your time zone, your tasks and their answers, the files you add and the ones workers make, the pages, coins and wallets you watch, your Memory lines, your payments and withdrawals with the wallet addresses and transactions, and what you write to us on the Help page.'],
    ['Why we use it', 'To do the tasks you ask for, run your account and handle payments, which is our agreement with you. To keep Worvane safe, stop abuse and fix faults, which is our legitimate interest. To follow the law. For connected apps we ask for your consent, and you can take it back at any time. We make no decisions about you by machine alone that have legal effect.'],
    ['Who else sees it', 'Your task text, Memory lines and what a worker reads for a task go to an AI model through OpenRouter, only to providers that do not collect it or train on it, and search words go to its web search. The site, the database and the workers’ computers run at Vercel and its database partner. Sign-in emails go through Resend. A wallet address you watch or pay from is looked up on public network nodes. Payments and withdrawals are on public blockchains, where everyone can see them. We give data to authorities when the law requires it. We do not sell your data or show ads.'],
    ['Where it is', 'These services work mostly in the United States and may use other countries. Where the law asks for it, we rely on agreements with them that protect your data.'],
    ['Connected apps', 'If you connect Gmail, Calendar, Sheets, Notion or GitHub, we store the access they give us encrypted, and use it only for the tasks you start. Workers read what a task needs, and send or change something only after you approve it. Disconnect an app and its access is deleted at once.'],
    ['Google data', 'Worvane’s use and transfer of information received from Google APIs follows the Google API Services User Data Policy, including the Limited Use requirements. We use Google data only for the features you see, pass it to the AI model only to do your task, never use it for ads or to train AI models, and no person at Worvane reads it unless you ask us to, or the law or a security problem requires it.'],
    ['Pictures of pages', 'We keep pictures of the pages a worker opened for you, so you can see what it read. They are deleted after 30 days, or at once when you delete the task.'],
    ['Workers', 'Each task gets a fresh computer that is thrown away afterwards. It does not have your wallet, your sign-in or your other tasks. When you take over its browser, what you type goes straight to that computer.'],
    ['Your own computer', 'Its disk is kept at Vercel, with your files and the sign-ins you made there, until you delete it or do not use it for 30 days. We do not look into it. Workers can use its browser only if you switch that on.'],
    ['Telegram and Discord', 'If you connect one of them, we store the number of your account there, and the tasks, answers, alerts and approvals you use there pass through that service. In a Discord server, only you see the answers. Disconnect it on the Apps page and we delete the number.'],
    ['The free first task', 'So that it is given once per person, we keep a scrambled mark of your sign-in, also after you delete your account, and one of your network for a day. We use them for nothing else.'],
    ['How long we keep it', 'Until you delete it or your account. You can delete a finished task and any Memory line in your dashboard, and your account on the Account page. They are removed from our database at once, and from backups when those run out. After that we keep only the mark for the free first task and a record of withdrawals we sent, because accounting rules ask for it.'],
    ['Your rights', 'You can ask for a copy of your data, have it corrected or deleted, take back a consent, object to a use or have it limited, and complain to the data protection authority where you live. We answer within 30 days, or sooner where the law says so.'],
    ['How we protect it', 'Connections are encrypted, access to your apps is stored encrypted, and there is no password that could leak. If a breach puts you at risk, we tell you and the authority without delay.'],
    ['Children', 'Worvane is for people of 18 and older. If a child made an account, tell us and we delete it.'],
    ['Cookies', 'One cookie keeps you signed in for 30 days, and a short one is used while you connect an app. There are no tracking cookies.'],
    ['Changes', 'When a change matters to you, we tell you in your dashboard or by message before it starts, and ask again where consent is needed.'],
  ]} />;
}
