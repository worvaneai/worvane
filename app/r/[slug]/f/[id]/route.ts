import { sendFile } from '@/lib/core/send';
import { sharedFile } from '@/lib/publish/share';

/** A file of a shared page. "site" is the picture of its site. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const f = await sharedFile(slug, id);
  if (!f) return new Response('Not found', { status: 404 });
  const cache = 'public, max-age=300, s-maxage=300';
  return 'data' in f ? new Response(new Uint8Array(f.data), { headers: { 'content-type': 'image/jpeg', 'cache-control': cache } }) : sendFile(f, req, cache);
}
