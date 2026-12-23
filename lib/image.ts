import { buildImage } from '../worker/computer';
import { q } from './db';

/** The first image: Python, Playwright, Chromium. It expires on 29 Dec 2026, so it is only used to build the lasting one. */
const FIRST = process.env.WORKER_BASE ?? 'snap_4af326e60927626a24eb31bfbc06';

export async function imageId() {
  const [r] = await q(`select value from settings where key = 'image'`);
  return r?.value ?? FIRST;
}
/** Builds the lasting image once. Called by the schedule; only one server at a time does it. */
export async function ensureImage() {
  if (!process.env.VERCEL || (await q(`select 1 from settings where key = 'image'`)).length) return;
  const [mine] = await q(`insert into settings (key, value) values ('image-building', now()::text) on conflict (key) do update set value = excluded.value where settings.value::timestamptz < now() - interval '15 minutes' returning key`);
  if (!mine) return;
  const id = await buildImage(FIRST);
  await q(`insert into settings (key, value) values ('image', $1) on conflict do nothing`, [id]);
  console.log('IMAGE', id);
}
