import { redirect } from 'next/navigation';
import { SignIn } from '@/components/SignIn';
import { emailReady, googleReady, user } from '@/lib/auth';

export const metadata = { title: 'Sign in', robots: { index: false } };
export default async function Page() {
  const u = await user();
  if (u?.name) redirect('/app');
  return <SignIn email={emailReady()} google={googleReady()} setup={!!u} />;
}
