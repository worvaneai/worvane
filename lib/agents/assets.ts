import sharp from 'sharp';
import { PICTURE } from './files';
import { label } from './label';

export const VIDEO = /\.mp4$/i;
/** The largest video that goes into a site. */
const CLIP = 4_000_000;
/** Pictures and a video on their way into a site: simple names, and no picture larger than a page needs. */
export async function asAssets(files: { name: string; data: Buffer; made?: boolean }[]) {
  const out: { name: string; path: string; data: Buffer }[] = [];
  for (const f of files) {
    const video = VIDEO.test(f.name);
    if (!video && !PICTURE.test(f.name)) continue;
    if (video && f.data.length > CLIP) continue;
    const small = video || f.data.length < 600_000 ? undefined : await sharp(f.data).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer().catch(() => undefined);
    let path = 'assets/' + f.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9.]+/g, '-').replace(/\.(?=.*\.)/g, '-').replace(/^-+/, '').slice(-60);
    if (small) path = path.replace(/\.\w+$/, '.webp');
    for (let i = 2; out.some((x) => x.path === path); i++) path = path.replace(/(?:-\d)?(\.\w+)$/, `-${i}$1`);
    out.push({ name: f.name, path, data: small ? (f.made ? label(small, 'made') : small) : f.data });
  }
  return out;
}
