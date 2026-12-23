import { How } from '@/components/How';
import { visitor } from '@/lib/door';

export const metadata = { title: 'How it works', description: 'See the price, watch the worker’s screen, take the mouse, approve what goes out. And where the work happens.', alternates: { canonical: '/how-it-works' } };
export default async function Page() { return <How {...await visitor()} />; }
