import { Starts } from '@/components/site/Start';
import { visitor } from '@/lib/accounts/door';

export const metadata = { title: 'Ready-made packages', description: 'Open a business, apply for a job, invite people, sell a house or a car, or launch a project. One form and one price you see first.', alternates: { canonical: '/start' } };
export default async function Page() { return <Starts {...await visitor()} />; }
