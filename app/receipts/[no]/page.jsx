import { notFound } from 'next/navigation';
import { Receipt } from '@/components/Receipts';
import { user } from '@/lib/auth';
import { visitor } from '@/lib/door';
import { receipt } from '@/lib/receipts';

export async function generateMetadata({ params }) {
  return { title: `Receipt ${Number((await params).no) || ''}`, robots: { index: false } };
}
export default async function Page({ params }) {
  const r = await receipt(Number((await params).no), (await user())?.id);
  if (!r) notFound();
  return <Receipt {...await visitor()} r={r} />;
}
