import { notFound } from 'next/navigation';
import { Receipt } from '@/components/site/Receipts';
import { user } from '@/lib/accounts/auth';
import { visitor } from '@/lib/accounts/door';
import { receipt } from '@/lib/onchain/receipts';

export async function generateMetadata({ params }) {
  const no = Number((await params).no), r = await receipt(no);
  if (!r) return { title: 'Receipts', robots: { index: false } };
  const title = `Receipt No. ${no}: ${r.worker}, $${((r.paid - r.back) / 1e6).toFixed(2)}`, description = 'A job done on Worvane, with its price, its time and a fingerprint. Your browser checks it against Robinhood Chain.';
  return { title, description, robots: { index: false }, openGraph: { title, description } };
}
export default async function Page({ params }) {
  const r = await receipt(Number((await params).no), (await user())?.id);
  if (!r) notFound();
  return <Receipt {...await visitor()} r={r} />;
}
