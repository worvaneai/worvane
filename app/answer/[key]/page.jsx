import { notFound } from 'next/navigation';
import { Reply } from '@/components/site/Reply';
import { replyOf } from '@/lib/publish/reply';

export const metadata = { title: 'Your message', robots: { index: false, follow: false }, referrer: 'no-referrer' };
export const viewport = { themeColor: '#F2F4F4' };
export const dynamic = 'force-dynamic';
export default async function Page({ params }) {
  const r = await replyOf((await params).key);
  if (!r) notFound();
  return <Reply r={r} />;
}
