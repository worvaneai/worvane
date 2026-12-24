import { alarm, tellOwner } from '../core/alarm';
import { q } from '../core/db';
import { Say, newId } from '../core/http';
import { askById, blockAsk, recheckAsk } from '../agents/asks';
import { blockOffer, offerBySlug, recheck } from '../agents/offers';
import { blockShare, checkPage, shareBySlug, wordsOf } from './share';
import { blockSite, filesOf, publicUrl, review } from './sites';

export const REASONS = { poses: 'It poses as someone else', secrets: 'It asks for passwords, cards or wallet keys', illegal: 'It is illegal or harms someone', mine: 'It uses my work, my name or my picture', other: 'Something else' } as const;

export const siteBySlug = async (slug: string) => (await q('select id, slug, title from sites where slug = $1 and live is not null and blocked is null', [slug.toLowerCase().slice(0, 60)]))[0];
/** Anybody can report a public site, or a page that a user shared. The owner is told, and `later` checks it again. The key opens the page with what came of it. */
export async function report(slug: string, o: { reason: string; text: string }, what: 'site' | 'page' | 'worker' | 'request' = 'site') {
  const page = what === 'page', hire = what === 'worker', asked = what === 'request';
  const s = await (asked ? askById(slug) : hire ? offerBySlug(slug.toLowerCase().slice(0, 60)) : page ? shareBySlug(slug) : siteBySlug(slug)) as any, col = asked ? 'ask_id' : hire ? 'offer_id' : page ? 'page_id' : 'site_id';
  if (!s) throw new Say(`That ${what} is not online any more.`, 404);
  if (!Object.hasOwn(REASONS, o.reason)) throw new Say('Choose what is wrong.');
  const why = REASONS[o.reason as keyof typeof REASONS], more = `A visitor reported it: ${why}. Reports can be wrong.`;
  const key = newId(18);
  await q(`insert into reports (id, ${col}, reason, text, key) values ($1, $2, $3, $4, $5)`, [newId(), s.id, o.reason, o.text, key]);
  const later = async () => {
    const [n] = await q(`select count(*)::int as n from reports where ${col} = $1 and at > now() - interval '1 day'`, [s.id]);
    let gone = '';
    // The check that let it online may have missed something. A few times a day is enough.
    if (n.n <= 3) {
      const again = async () => {
        if (asked) return recheckAsk(s.id, more);
        if (hire) return recheck(s.id, more);
        if (page) return checkPage(await wordsOf(s.id, s.upto), s.slug, more);
        const [now] = await q('select live from sites where id = $1 and live is not null and blocked is null', [s.id]);
        return now && review(await filesOf(s.id, now.live), s.slug, more);
      };
      const r = await again().catch((e) => { void alarm('REVIEW', e); return undefined; });
      if (r && !r.ok) { gone = r.why || 'It is against our terms.'; await (asked ? blockAsk : hire ? blockOffer : page ? blockShare : blockSite)(s.id, gone); }
    }
    const where = asked ? `${process.env.SITE_URL ?? ''}/desk` : hire ? `${process.env.SITE_URL ?? ''}/workers/made/${s.slug}` : page ? `${process.env.SITE_URL ?? ''}/r/${s.slug}` : publicUrl(s.slug) ?? s.slug;
    await tellOwner(`A ${page ? 'shared page' : what} was reported: ${where}\n${why}${o.text ? `\n\n${o.text.slice(0, 900)}` : ''}\n\n${gone ? `It was taken offline by itself: ${gone}` : 'It is still online. Look at it on your owner page.'}`).catch((e) => console.error('REPORT', String(e).slice(0, 200)));
  };
  return { key, later };
}
