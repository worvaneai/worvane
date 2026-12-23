import { Front } from '@/components/Front';
import { visitor } from '@/lib/door';

export const metadata = { alternates: { canonical: '/' } };
export default async function Page() { return <Front {...await visitor()} />; }
