import { Roadmap } from '@/components/site/Roadmap';
import { OPEN } from '@/components/shared/us';
import { visitor } from '@/lib/accounts/door';
import { token } from '@/lib/onchain/burn';

const description = OPEN ? 'What $WORVANE is for: paying for a task, putting a worker up for everybody, and paying for the work of somebody who cannot.' : 'What is planned for Worvane and does not work yet: paying with the token, workers for everybody, and the open desk.';
export const metadata = { title: 'Roadmap', description, alternates: { canonical: '/roadmap' }, openGraph: { title: OPEN ? 'Three rooms are open' : 'What comes next', description } };
export default async function Page() { return <Roadmap {...await visitor()} token={token()} />; }
