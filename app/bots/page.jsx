import { Bots } from '@/components/site/Bots';
import { visitor } from '@/lib/accounts/door';
import { botLinks } from '@/lib/channels/links';

const description = 'Give AI workers a task from Telegram or Discord. The answer comes back to the chat, and so do alerts and questions that need your yes.';
export const metadata = { title: 'Telegram and Discord', description, alternates: { canonical: '/bots' }, openGraph: { title: 'Hand over work from a chat', description } };
export default async function Page() { return <Bots {...await visitor()} {...await botLinks()} />; }
