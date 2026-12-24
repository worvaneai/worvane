import { days } from '@/lib/publish/changes';
import { siteUrl } from '@/lib/publish/sites';

const x = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export async function GET() {
  const site = siteUrl(), items = (await days()).map((d) => `<item><title>${x(`Worvane, ${d.date}`)}</title><link>${site}/changelog#${d.iso}</link><guid isPermaLink="false">worvane-${d.iso}</guid><pubDate>${new Date(d.iso).toUTCString()}</pubDate><description>${x(d.groups.map((g) => `${g.name}: ${g.lines.join('. ')}.`).join('\n'))}</description></item>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Worvane changelog</title><link>${site}/changelog</link><description>What changed in Worvane, by day.</description><language>en</language>${items.join('')}</channel></rss>`, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
