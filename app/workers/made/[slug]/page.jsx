import { notFound } from 'next/navigation';
import { cache } from 'react';
import { MadeOne } from '@/components/site/Made';
import { OPEN } from '@/components/shared/us';
import { visitor } from '@/lib/accounts/door';
import { offerBySlug } from '@/lib/agents/offers';

const one = cache(async (p) => offerBySlug((await p.params).slug));
export const dynamic = 'force-dynamic';
export async function generateMetadata(p) {
  const o = await one(p);
  if (!o) return { title: 'Not here', robots: { index: false } };
  const description = `${o.about.replace(/\s+/g, ' ').slice(0, 150)} Hire it on Worvane for $0.08 a task.`;
  return { title: o.name, description, alternates: { canonical: '/workers/made/' + o.slug }, openGraph: { title: o.name, description } };
}
export default async function Page(p) { const o = await one(p); if (!OPEN || !o) notFound(); return <MadeOne {...await visitor()} o={{ slug: o.slug, name: o.name, about: o.about, uses: o.uses, hired: o.hired, burned: o.burned, scan: o.scan, since: new Date(o.since).toISOString() }} />; }
