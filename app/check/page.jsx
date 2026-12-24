import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { CheckStart } from '@/components/site/Check';
import { visitor } from '@/lib/accounts/door';
import { Say, ip } from '@/lib/core/http';
import { findTokens, tidy } from '@/lib/onchain/facts';

export const metadata = { title: 'Check a token', description: 'Paste the address of a token and see what could cost you money: copies, traps, taxes, large holders and thin pools. Free, on Robinhood Chain and five more networks.', alternates: { canonical: '/check' } };
export default async function Page({ searchParams }) {
  const q = String([(await searchParams).q ?? ''].flat()[0]).trim().slice(0, 200), at = q && tidy(q);
  if (at) redirect('/check/' + at);
  let list, error;
  if (q) try { list = await findTokens(q.slice(0, 40), ip(await headers())); } catch (e) { error = e instanceof Say ? e.message : 'The price service did not answer. Try again in a minute.'; }
  return <CheckStart {...await visitor()} q={q.slice(0, 40)} list={list} error={error} />;
}
