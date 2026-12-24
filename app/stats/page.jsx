import { Stats } from '@/components/Stats';
import { visitor } from '@/lib/door';
import { stats } from '@/lib/stats';

export const metadata = { title: 'Stats', description: 'How many tasks the workers of Worvane finished, how long they took, and what went back when one failed. Counted by the server.', alternates: { canonical: '/stats' } };
export const dynamic = 'force-dynamic';
export default async function Page() { return <Stats {...await visitor()} first={await stats()} />; }
