import { mustUser } from '@/lib/accounts/auth';
import { Say, body, limit, route, str } from '@/lib/core/http';
import { checkOffer, offerBySlug, offerState } from '@/lib/agents/offers';

export const maxDuration = 60;
/** ?slug= gives a worker that anybody can hire. ?worker= says how far the user's own one is. */
export const GET = route(async (req) => {
  const p = new URL(req.url).searchParams, slug = str(p.get('slug'), 60);
  if (!slug) return offerState((await mustUser()).id, str(p.get('worker'), 40));
  const o = await offerBySlug(slug);
  if (!o) throw new Say('That worker is not up any more. Pick another one.', 404);
  return { slug: o.slug, name: o.name, about: o.about, uses: o.uses };
});
export const POST = route(async (req) => {
  const u = await mustUser();
  await limit(`offer:${u.id}`, 12, 86_400);
  return checkOffer(u.id, str((await body(req)).worker, 40));
});
