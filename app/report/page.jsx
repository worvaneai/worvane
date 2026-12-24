import { Report } from '@/components/site/Report';
import { REASONS, siteBySlug } from '@/lib/publish/reports';
import { shareBySlug } from '@/lib/publish/share';

export const metadata = { title: 'Report a site', robots: { index: false } };
export const viewport = { themeColor: '#F2F4F4' };
export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }) {
  const p = await searchParams, page = !!p.page, slug = String(p.page ?? p.site ?? '').slice(0, 60);
  const s = slug ? await (page ? shareBySlug : siteBySlug)(slug).catch(() => undefined) : undefined;
  return <Report page={page && !!s} slug={s?.slug ?? ''} title={s?.title ?? ''} reasons={Object.entries(REASONS)} />;
}
