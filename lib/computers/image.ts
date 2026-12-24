import { FIRST, buildImage } from '../../worker/computer';
import { q } from '../core/db';

/** Raise this when the recipe in buildImage changes, and a new image is made. */
export const IMAGE = 'image:1';

export async function imageId() {
  const [r] = await q(`select value from settings where key = $1`, [IMAGE]);
  return r?.value ?? FIRST;
}
/** Builds the lasting image once. Called by the schedule; only one server at a time does it. */
export async function ensureImage() {
  if (!process.env.VERCEL || (await q(`select 1 from settings where key = $1`, [IMAGE])).length) return;
  const [mine] = await q(`insert into settings (key, value) values ($1, now()::text) on conflict (key) do update set value = excluded.value where settings.value::timestamptz < now() - interval '15 minutes' returning key`, ['building-' + IMAGE]);
  if (!mine) return;
  const id = await buildImage();
  await q(`insert into settings (key, value) values ($1, $2) on conflict do nothing`, [IMAGE, id]);
  console.log('IMAGE', id);
}
