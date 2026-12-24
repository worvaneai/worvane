import { cache } from 'react';
import { notFound } from 'next/navigation';
import { Shared } from '@/components/site/Shared';
import { visitor } from '@/lib/accounts/door';
import { shared } from '@/lib/publish/share';

export const dynamic = 'force-dynamic';
const get = cache(async (slug) => shared(slug));

export async function generateMetadata({ params }) {
  const p = await get((await params).slug);
  if (!p) return { title: 'Not here', robots: { index: false } };
  const still = p.files.findLast((f) => /\.(png|jpe?g|webp)$/i.test(f.name) && f.size < 4_000_000);
  const picture = p.site?.look ? { url: `/r/${p.slug}/f/site?v=${p.site.version}`, width: 1280, height: 800 } : still ? { url: `/r/${p.slug}/f/${still.id}?show` } : { url: '/opengraph-image.jpg', width: 1200, height: 630 };
  const sum = p.runs.reduce((n, r) => n + r.price, 0) / 1e6;
  const description = p.runs[0].team ? `One request, ${p.runs[0].team.length} parts, $${sum.toFixed(2)}. Made with Worvane.` : `Made with Worvane for $${sum.toFixed(2)}.`;
  // Found by people who were given the link, not by search engines.
  return { title: p.title, description, robots: { index: false }, openGraph: { title: p.title, description, images: [picture] }, twitter: { card: 'summary_large_image', images: [picture.url] } };
}
export default async function Page({ params }) {
  const p = await get((await params).slug);
  if (!p) notFound();
  return <Shared p={JSON.parse(JSON.stringify(p))} {...await visitor()} />;
}
