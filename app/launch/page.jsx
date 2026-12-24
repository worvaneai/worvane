import { Launch } from '@/components/site/Launch';
import { visitor } from '@/lib/accounts/door';

export const metadata = { title: 'Launch a project', description: 'One form, four AI workers: the words, the pictures, a film, a week of posts and a site for your project. You see the price first.', alternates: { canonical: '/launch' } };
export default async function Page() { return <Launch {...await visitor()} />; }
