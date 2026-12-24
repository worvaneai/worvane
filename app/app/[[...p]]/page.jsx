import { Dash } from '@/components/dashboard/Dash';
import { dashboard } from '@/lib/accounts/door';

export const metadata = { title: 'Dashboard', robots: { index: false } };
/** Open to everyone. An account is needed only to run something or to add money. */
export default async function Page() {
  // Plain JSON, so that dates look the same as from the API.
  return <Dash first={JSON.parse(JSON.stringify(await dashboard()))} />;
}
