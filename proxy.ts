import { NextResponse, type NextRequest } from 'next/server';

/** Public sites have an address of their own. There, nothing of Worvane itself answers, and here, no public site does. */
export function proxy(req: NextRequest) {
  const sites = (process.env.SITES_URL ?? '').trim().replace(/\/+$/, '');
  if (!sites) return NextResponse.next();
  const host = (req.headers.get('host') ?? '').toLowerCase();
  const path = req.nextUrl.pathname;
  const base = sites.replace(/^https?:\/\//, '').toLowerCase();
  const no = () => new NextResponse('Not found', { status: 404 });
  if (base.startsWith('*.')) {
    const end = base.slice(1);
    if (host.endsWith(end)) {
      const slug = host.slice(0, -end.length);
      if (!/^[a-z0-9-]+$/.test(slug)) return no();
      const to = req.nextUrl.clone();
      to.pathname = `/s/${slug}${path === '/' ? '/' : path}`;
      return NextResponse.rewrite(to);
    }
  } else if (host === base) return /^\/s\/[^~/][^/]*/.test(path) ? NextResponse.next() : no();
  return /^\/s\/(?!~)/.test(path) ? no() : NextResponse.next();
}
