import { Front } from '@/components/site/Front';
import { visitor } from '@/lib/accounts/door';

export const metadata = { alternates: { canonical: '/' } };
export default async function Page() { return <Front {...await visitor()} />; }
