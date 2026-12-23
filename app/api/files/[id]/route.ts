import { mustUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { Say, route } from '@/lib/http';

const PIECE = 2_000_000;
/** A file for its owner. Only pictures and videos open in the page; everything else is a download, so a file can never act as a page of this site. */
export const GET = route(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const u = await mustUser();
  const id = (await params).id;
  const [f] = await q('select name, size from files where id = $1 and user_id = $2', [id, u.id]);
  if (!f) throw new Say('That file is gone.', 404);
  const url = new URL(req.url);
  const bytes = async (from: number, n: number) => new Uint8Array((await q('select substring(data from $2::int for $3::int) as data from files where id = $1', [id, from + 1, n]))[0]?.data ?? []);
  if (/\.mp4$/i.test(f.name)) {
    // Phones ask for a video piece by piece, and one answer of a server may not be larger than this.
    const base = { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-disposition': `${url.searchParams.has('show') ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'cache-control': 'private, max-age=86400' };
    const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? '');
    if (r && (r[1] || r[2])) {
      const from = r[1] ? Number(r[1]) : Math.max(0, f.size - Number(r[2]));
      const to = Math.min(f.size - 1, from + PIECE - 1, r[1] && r[2] ? Number(r[2]) : Infinity);
      if (from >= f.size || to < from) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${f.size}` } });
      return new Response(await bytes(from, to - from + 1), { status: 206, headers: { ...base, 'content-range': `bytes ${from}-${to}/${f.size}`, 'content-length': String(to - from + 1) } });
    }
    let at = 0;
    return new Response(new ReadableStream({
      async pull(c) {
        if (at >= f.size) return c.close();
        const b = await bytes(at, PIECE);
        if (!b.length) return c.close();
        at += b.length;
        c.enqueue(b);
      },
    }), { headers: { ...base, 'content-length': String(f.size) } });
  }
  const picture = /\.(png|jpe?g|webp)$/i.exec(f.name)?.[1].toLowerCase().replace('jpg', 'jpeg');
  const show = picture && url.searchParams.has('show');
  return new Response(await bytes(0, f.size), {
    headers: { 'content-type': picture ? 'image/' + picture : 'application/octet-stream', 'content-disposition': `${show ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'cache-control': 'private, max-age=86400' },
  });
});
