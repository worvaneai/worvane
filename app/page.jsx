import { Home } from '@/components/Home';
import { user } from '@/lib/auth';
import { freeLeft } from '@/lib/free';

export const metadata = { alternates: { canonical: '/' } };
export default async function Page() {
  const u = await user();
  return <Home signedIn={!!u} free={!u && (await freeLeft()) > 0} />;
}
