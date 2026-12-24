import { Pricing } from '@/components/site/Pricing';
import { visitor } from '@/lib/accounts/door';

export const metadata = { title: 'Pricing', description: 'One price per task, from $0.02. No subscription, a balance that does not expire, and a real bill to look at.', alternates: { canonical: '/pricing' } };
export const viewport = { themeColor: '#F2F4F4' };
export default async function Page() { return <Pricing {...await visitor()} />; }
