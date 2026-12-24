import { redirect } from 'next/navigation';
import { SignIn } from '@/components/wallet/SignIn';
import { emailReady, googleReady, user } from '@/lib/accounts/auth';

export const metadata = { title: 'Sign in', robots: { index: false } };
export default async function Page() {
  if (await user()) redirect('/app');
  return <SignIn email={emailReady()} google={googleReady()} />;
}
