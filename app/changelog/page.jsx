import { Changelog } from '@/components/site/Changelog';
import { visitor } from '@/lib/accounts/door';
import { days } from '@/lib/publish/changes';

export const metadata = { title: 'Changelog', description: 'What is new, better and different in Worvane, by day.', alternates: { canonical: '/changelog', types: { 'application/rss+xml': '/changelog/feed.xml' } } };
export default async function Page() { return <Changelog {...await visitor()} days={await days()} />; }
