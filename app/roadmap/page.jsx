import { Roadmap } from '@/components/site/Roadmap';
import { visitor } from '@/lib/accounts/door';

const description = 'What is planned for Worvane and does not work yet: paying with the token, workers and addresses for everybody, and the open desk.';
export const metadata = { title: 'Roadmap', description, alternates: { canonical: '/roadmap' }, openGraph: { title: 'What comes next', description } };
export default async function Page() { return <Roadmap {...await visitor()} />; }
