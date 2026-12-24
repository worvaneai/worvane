import { Workers } from '@/components/site/Worker';
import { visitor } from '@/lib/accounts/door';

export const metadata = { title: 'Workers', description: 'Eight AI workers, each with one kind of work and one price: research, websites, pictures and films, tokens and wallets, sheets, alerts, errands and writing.', alternates: { canonical: '/workers' } };
export default async function Page() { return <Workers {...await visitor()} />; }
