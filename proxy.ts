import { NextResponse, type NextRequest } from 'next/server';
import { closed } from './lib/core/closed';

/** Until OPEN is "yes", the online version is only for people who were given the link /in/<DOOR>. What has a check of its own stays reachable. */
const FREE = /^\/(_next|a|h|fonts|s|made)\/|^\/api\/(telegram|discord)(\/|$)|^\/(icon\.svg|apple-icon\.png|opengraph-image\.jpg)$/;
function door(req: NextRequest): NextResponse | undefined {
  if (!process.env.VERCEL || process.env.OPEN === 'yes') return;
  const code = (process.env.DOOR ?? '').trim(), path = req.nextUrl.pathname;
  if (FREE.test(path)) return;
  if (code.length >= 16) {
    if (path === '/in/' + code) {
      const r = NextResponse.redirect(new URL('/', req.url));
      r.cookies.set('door', code, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 86_400 });
      return r;
    }
    if (req.cookies.get('door')?.value === code) return;
  }
  return path.startsWith('/api/') ? NextResponse.json({ error: 'Worvane is not open yet.' }, { status: 403 }) : new NextResponse(closed((process.env.SITE_URL ?? req.nextUrl.origin).trim().replace(/\/+$/, '')), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

const OLD = 'worvane.vercel.app';
/** The first address leads to the real one, with the same page. Programs that still call it keep their answer. */
function moved(req: NextRequest): NextResponse | undefined {
  const home = (process.env.SITE_URL ?? '').trim().replace(/\/+$/, ''), path = req.nextUrl.pathname;
  if ((req.headers.get('host') ?? '').toLowerCase() !== OLD || !home.startsWith('https://') || home === 'https://' + OLD || /^\/(api|_next)\//.test(path)) return;
  return NextResponse.redirect(home + path + req.nextUrl.search, 308);
}

/** Public sites have an address of their own. There, nothing of Worvane itself answers, and here, no public site does. */
export function proxy(req: NextRequest) {
  const to = moved(req);
  if (to) return to;
  const sites = (process.env.SITES_URL ?? '').trim().replace(/\/+$/, '');
  if (!sites) return door(req) ?? NextResponse.next();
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
  return /^\/s\/(?!~)/.test(path) ? no() : door(req) ?? NextResponse.next();
}
