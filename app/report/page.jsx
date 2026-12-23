import { Report } from '@/components/Report';
import { REASONS, siteBySlug } from '@/lib/reports';

export const metadata = { title: 'Report a site', robots: { index: false } };
export const viewport = { themeColor: '#F2F4F4' };
export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }) {
  const slug = String((await searchParams).site ?? '').slice(0, 60);
  const s = slug ? await siteBySlug(slug).catch(() => undefined) : undefined;
  return <Report slug={s?.slug ?? ''} title={s?.title ?? ''} reasons={Object.entries(REASONS)} />;
}
