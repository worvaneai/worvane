import { cache } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { CheckResult, CheckStart } from '@/components/site/Check';
import { visitor } from '@/lib/accounts/door';
import { alarm } from '@/lib/core/alarm';
import { Say, ip } from '@/lib/core/http';
import { checkToken, tidy } from '@/lib/onchain/facts';
import { age, findings, headline } from '@/lib/onchain/verdict';
import { siteUrl } from '@/lib/publish/sites';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;
const read = cache(async (raw) => {
  const address = tidy(decodeURIComponent(raw));
  if (!address) return { error: 'That is not the address of a token. It starts with 0x, or is a row of 32 to 44 letters and digits on Solana.', raw: decodeURIComponent(raw).slice(0, 80) };
  try {
    const f = await checkToken(address, ip(await headers())), finds = findings(f);
    return { address, f, finds, line: headline(finds), old: f.born ? age(f.born) : null };
  } catch (e) {
    if (!(e instanceof Say)) void alarm('CHECK', e);
    return { address, raw: address, error: e instanceof Say ? e.message : 'A source did not answer. Try again in a minute.' };
  }
});
export async function generateMetadata({ params }) {
  const r = await read((await params).address);
  if (!r.f) return { title: 'Check a token', robots: { index: false } };
  const title = `${r.f.symbol} on ${r.f.net}: ${r.line}`, description = `${r.finds.slice(0, 3).map((x) => x.title).join('. ')}. Checked free on Worvane.`;
  // Anyone can name a token anything, so these pages are for the people who were given the link.
  return { title, description, robots: { index: false }, openGraph: { title, description }, twitter: { card: 'summary_large_image', title, description } };
}
export default async function Page({ params }) {
  const { address } = await params, r = await read(address), v = await visitor();
  if (r.address && r.address !== address) redirect('/check/' + r.address);
  return r.f ? <CheckResult {...v} f={r.f} finds={r.finds} line={r.line} old={r.old} site={siteUrl()} /> : <CheckStart {...v} q={r.raw} error={r.error} />;
}
