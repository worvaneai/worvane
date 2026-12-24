import { Receipts } from '@/components/site/Receipts';
import { visitor } from '@/lib/accounts/door';
import { ledgerOfWork } from '@/lib/onchain/receipts';

export const metadata = { title: 'Receipts', description: 'Every job on Worvane leaves a receipt: the worker, the price and the time, sealed on Robinhood Chain once an hour.', openGraph: { title: 'Every job leaves a receipt', description: 'Every job on Worvane leaves a receipt: the worker, the price and the time, sealed on Robinhood Chain once an hour.' }, alternates: { canonical: '/receipts' } };
export default async function Page({ searchParams }) {
  const before = Number((await searchParams).before);
  return <Receipts {...await visitor()} r={await ledgerOfWork(Number.isSafeInteger(before) && before > 0 ? before : 0)} before={before > 0 ? before : 0} />;
}
