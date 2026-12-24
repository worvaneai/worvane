/**
 * Builds what Worvane publishes on Hugging Face into one folder: the sealed receipts, the examples and the page that checks the receipts.
 * Every page is worked out again from its receipts first. If one does not match its root, nothing is written.
 *   npm run open-data -- out
 */
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from 'esbuild';
import { EXAMPLES } from '../lib/agents/examples.js';
import { WORKERS } from '../lib/agents/workers';
import { leafOf, rowsOf, type Slip } from '../lib/onchain/leaf';

const out = process.argv[2] ?? 'out', site = process.env.SITE ?? 'https://worvane.xyz';
const csv = (rows: (string | number | null)[][]) => rows.map((r) => r.map((v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\n') + '\n';
const iso = (s: number) => new Date(s * 1000).toISOString().replace('.000Z', 'Z'), usd = (m: number) => (m / 1e6).toFixed(2);
const put = async (path: string, text: string) => { const to = join(out, path); await mkdir(join(to, '..'), { recursive: true }); await writeFile(to, text); return { file: path.split('/').slice(1).join('/'), sha256: createHash('sha256').update(text).digest('hex') }; };
type Listed = Slip & { page: number };
interface Sheet { id: number; root: string; count: number; from: number; to: number; sealedAt: string; tx: string }

async function receipts() {
  const list: Listed[] = []; let pages: Sheet[] = [], contract = '', next: number | null = 0;
  while (next !== null) {
    const r = await fetch(`${site}/api/receipts?after=${next}`, { signal: AbortSignal.timeout(30_000) });
    if (!r.ok) throw new Error(`The site answered ${r.status}.`);
    const d: any = await r.json();
    list.push(...d.receipts); pages = d.pages; contract = d.contract; next = d.next;
  }
  // A page that was sealed between two requests waits for the next time.
  pages = pages.filter((p) => list.filter((r) => r.page === p.id).length === p.count);
  for (const p of pages) if (rowsOf(list.filter((r) => r.page === p.id).map(leafOf)).at(-1)![0] !== p.root) throw new Error(`Page ${p.id} does not match its receipts.`);
  const known = new Set(pages.map((p) => p.id)), kept = list.filter((r) => known.has(r.page));
  const files = [
    await put('receipts/data/receipts.csv', csv([['no', 'worker', 'paid_usd', 'returned_usd', 'started_at', 'ended_at', 'seconds', 'page', 'paid', 'back', 'from', 'to', 'mark'], ...kept.map((r) => [r.no, r.worker, usd(r.paid), usd(r.back), iso(r.from), iso(r.to), r.to - r.from, r.page, r.paid, r.back, r.from, r.to, r.mark])])),
    await put('receipts/data/pages.csv', csv([['page', 'receipts', 'first_at', 'last_at', 'sealed_at', 'root', 'transaction'], ...pages.map((p) => [p.id, p.count, iso(p.from), iso(p.to), p.sealedAt.replace(/\.\d+Z$/, 'Z'), p.root, p.tx])])),
  ];
  await put('receipts/manifest.json', JSON.stringify({ contract, chainId: 4663, receipts: kept.length, pages: pages.length, files }, null, 2) + '\n');
  await put('receipts/README.md', await readFile('open-data/receipts.md', 'utf8'));
  return { receipts: kept.length, pages: pages.length };
}
async function examples() {
  const rows = await Promise.all(Object.entries(EXAMPLES as Record<string, any>).map(async ([id, e]) => {
    const media = [e.big ?? e.img, e.film, e.voice && '/a/real/lighthouse.mp3'].filter(Boolean) as string[], files = media.map((m) => 'media/' + m.split('/').at(-1));
    await mkdir(join(out, 'examples/media'), { recursive: true });
    await Promise.all(media.map((m, i) => cp(join('public', m), join(out, 'examples', files[i]))));
    if (e.site) await cp(join('public/made', e.site), join(out, 'examples/sites', e.site), { recursive: true });
    return { id, worker: e.w === 'team' ? 'Team' : (WORKERS as any)[e.w]?.name ?? e.w, title: e.title, request: e.ask, answer: e.text ? [e.lead?.join(' '), e.text].filter(Boolean).join('\n\n') : null, shortened: !!e.cut, note: [e.cut, e.say].filter(Boolean).join(' ') || null, seconds: e.s ?? null, price_usd: e.usd, media: files, site: e.site ? `sites/${e.site}/index.html` : null };
  }));
  await put('examples/examples.jsonl', rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  await put('examples/README.md', await readFile('open-data/examples.md', 'utf8'));
  return rows.length;
}
async function space() {
  await mkdir(join(out, 'space'), { recursive: true });
  await Promise.all(['index.html', 'README.md'].map((f) => cp(join('open-data/space', f), join(out, 'space', f))));
  await build({ entryPoints: ['open-data/space/main.ts'], bundle: true, minify: true, format: 'esm', target: 'es2022', outfile: join(out, 'space/main.js'), logLevel: 'warning' });
}
const [r, n] = await Promise.all([receipts(), examples(), space()]);
console.log(`${r.receipts} receipts on ${r.pages} pages, ${n} examples, in ${out}`);
