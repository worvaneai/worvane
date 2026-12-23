import { Front } from '@/components/Front';
import { user } from '@/lib/auth';
import { freeLeft } from '@/lib/free';

export const metadata = { alternates: { canonical: '/' } };
export const viewport = { themeColor: '#12151B' };
export default async function Page() {
  const u = await user();
  return <Front signedIn={!!u} free={!u && (await freeLeft()) > 0} />;
}
