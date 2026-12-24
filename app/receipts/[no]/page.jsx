import { notFound } from 'next/navigation';
import { Receipt } from '@/components/site/Receipts';
import { user } from '@/lib/accounts/auth';
import { visitor } from '@/lib/accounts/door';
import { receipt } from '@/lib/onchain/receipts';

export async function generateMetadata({ params }) {
  return { title: `Receipt ${Number((await params).no) || ''}`, robots: { index: false } };
}
export default async function Page({ params }) {
  const r = await receipt(Number((await params).no), (await user())?.id);
  if (!r) notFound();
  return <Receipt {...await visitor()} r={r} />;
}
