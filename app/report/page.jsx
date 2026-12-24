import { Report } from '@/components/site/Report';
import { REASONS, siteBySlug } from '@/lib/publish/reports';
import { askById } from '@/lib/agents/asks';
import { offerBySlug } from '@/lib/agents/offers';
import { shareBySlug } from '@/lib/publish/share';

export const metadata = { title: 'Report a site', robots: { index: false } };
export const viewport = { themeColor: '#F2F4F4' };
export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }) {
  const p = await searchParams, page = !!p.page, hire = !!p.worker, asked = !!p.request, slug = String(p.request ?? p.worker ?? p.page ?? p.site ?? '').slice(0, 60);
  const s = slug ? await (asked ? askById : hire ? offerBySlug : page ? shareBySlug : siteBySlug)(slug).catch(() => undefined) : undefined;
  return <Report page={page && !!s} hire={hire && !!s} asked={asked && !!s} slug={s?.slug ?? ''} title={s?.title ?? s?.name ?? ''} reasons={Object.entries(REASONS)} />;
}
