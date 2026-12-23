import { alarm, tellOwner } from './alarm';
import { q } from './db';
import { Say, newId } from './http';
import { blockSite, filesOf, publicUrl, review } from './sites';

export const REASONS = { poses: 'It poses as someone else', secrets: 'It asks for passwords, cards or wallet keys', illegal: 'It is illegal or harms someone', mine: 'It uses my work, my name or my picture', other: 'Something else' } as const;

export const siteBySlug = async (slug: string) => (await q('select id, slug, title from sites where slug = $1 and live is not null and blocked is null', [slug.toLowerCase().slice(0, 60)]))[0];
/** Anybody can report a public site. The owner is told, and the site is checked again at once. */
export async function report(slug: string, o: { reason: string; text: string; contact: string }) {
  const s = await siteBySlug(slug);
  if (!s) throw new Say('That site is not online any more.', 404);
  if (!Object.hasOwn(REASONS, o.reason)) throw new Say('Choose what is wrong.');
  await q('insert into reports (id, site_id, reason, text, contact) values ($1, $2, $3, $4, $5)', [newId(), s.id, o.reason, o.text, o.contact]);
  return async () => {
    const [n] = await q(`select count(*)::int as n from reports where site_id = $1 and at > now() - interval '1 day'`, [s.id]);
    let gone = '';
    // The check that let it online may have missed something. A few times a day is enough.
    if (n.n <= 3) {
      const [now] = await q('select live from sites where id = $1 and live is not null and blocked is null', [s.id]);
      const r = now && (await review(await filesOf(s.id, now.live), s.slug, `A visitor reported it: ${REASONS[o.reason as keyof typeof REASONS]}. Reports can be wrong.`).catch((e) => { void alarm('REVIEW', e); return undefined; }));
      if (r && !r.ok) { gone = r.why || 'It is against our terms.'; await blockSite(s.id, gone); }
    }
    await tellOwner(`A site was reported: ${publicUrl(s.slug) ?? s.slug}\n${REASONS[o.reason as keyof typeof REASONS]}${o.text ? `\n\n${o.text.slice(0, 900)}` : ''}\n\n${gone ? `It was taken offline by itself: ${gone}` : 'It is still online. Look at it on your owner page.'}`).catch((e) => console.error('REPORT', String(e).slice(0, 200)));
  };
}
