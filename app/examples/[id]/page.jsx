import { notFound } from 'next/navigation';
import { Examples } from '@/components/site/Examples';
import { visitor } from '@/lib/accounts/door';
import { EXAMPLES } from '@/lib/agents/examples';

const find = async (params) => { const { id } = await params; return Object.hasOwn(EXAMPLES, id) ? [id, EXAMPLES[id]] : []; };
export async function generateMetadata({ params }) {
  const [id, x] = await find(params);
  return x ? { title: x.title, description: `“${x.ask.length > 150 ? x.ask.slice(0, 149).trimEnd() + '…' : x.ask}” Made on Worvane for $${x.usd.toFixed(2)}.`, alternates: { canonical: '/examples/' + id }, openGraph: { title: x.title, description: `A real task on Worvane, with the exact words that were asked. $${x.usd.toFixed(2)}.` } } : {};
}
/** The page with all examples, with this one open. */
export default async function Page({ params }) {
  const [id] = await find(params);
  if (!id) notFound();
  return <Examples first={id} {...await visitor()} />;
}
