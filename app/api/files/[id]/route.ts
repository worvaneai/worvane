import { mustUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { Say, route } from '@/lib/http';

/** A file for its owner. Only pictures open in the page; everything else is a download, so a file can never act as a page of this site. */
export const GET = route(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const u = await mustUser();
  const [f] = await q('select name, data from files where id = $1 and user_id = $2', [(await params).id, u.id]);
  if (!f) throw new Say('That file is gone.', 404);
  const picture = /\.(png|jpe?g|webp)$/i.exec(f.name)?.[1].toLowerCase().replace('jpg', 'jpeg');
  const show = picture && new URL(req.url).searchParams.has('show');
  return new Response(new Uint8Array(f.data), {
    headers: { 'content-type': picture ? 'image/' + picture : 'application/octet-stream', 'content-disposition': `${show ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'cache-control': 'private, max-age=86400' },
  });
});
