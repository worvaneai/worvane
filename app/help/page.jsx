import { Help } from '@/components/site/Help';
import { user } from '@/lib/accounts/auth';
import { freeLeft } from '@/lib/accounts/free';
import { X } from '@/components/shared/us';
import { legal } from '@/lib/core/legal';

export const metadata = { title: 'Help', description: 'How tasks, prices, payments and privacy work in Worvane, and how to reach us.', alternates: { canonical: '/help' } };
export const viewport = { themeColor: '#F2F4F4' };
export default async function Page() {
  const [u, free] = await Promise.all([user(), freeLeft()]);
  return <Help signedIn={!!u?.name} free={free > 0} email={legal().email || null} x={process.env.CONTACT_X?.replace(/^@/, '') || X} />;
}
