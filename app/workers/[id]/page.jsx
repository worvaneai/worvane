import { notFound } from 'next/navigation';
import { Worker } from '@/components/site/Worker';
import { BY_PATH } from '@/lib/agents/pages';
import { visitor } from '@/lib/accounts/door';

export async function generateMetadata({ params }) {
  const w = BY_PATH[(await params).id];
  return w ? { title: w.title, description: w.text, openGraph: { title: w.title, description: w.text }, alternates: { canonical: '/workers/' + (await params).id } } : {};
}
export default async function Page({ params }) {
  const w = BY_PATH[(await params).id];
  if (!w) notFound();
  return <Worker id={w.id} {...await visitor()} />;
}
