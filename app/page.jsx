import { Home } from '@/components/Home';
import { user } from '@/lib/auth';

export default async function Page() {
  return <Home signedIn={!!(await user())} />;
}
