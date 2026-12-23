import { redirect } from 'next/navigation';
import { Dash } from '@/components/Dash';
import { isOwner, user } from '@/lib/auth';
import { overview } from '@/lib/tasks';

export const metadata = { title: 'Dashboard', robots: { index: false } };
export default async function Page() {
  const u = await user();
  if (!u?.name) redirect('/sign-in');
  // Plain JSON, so that dates look the same as from the API.
  const first = JSON.parse(JSON.stringify({ user: { name: u.name, first: u.first_worker, tz: u.tz, owner: await isOwner(u.id) }, ...(await overview(u.id)) }));
  return <Dash first={first} />;
}
