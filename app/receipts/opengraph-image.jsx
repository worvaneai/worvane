import { leafOf } from '@/lib/onchain/leaf';
import { ledgerOfWork } from '@/lib/onchain/receipts';
import { Slip, card, contentType, size } from '@/lib/publish/card';

export const alt = 'Every job on Worvane leaves a receipt, sealed on Robinhood Chain';
export { contentType, size };
export const dynamic = 'force-dynamic';
const usd = (m) => '$' + (m / 1e6).toFixed(2);
export default async function Image() {
  const r = (await ledgerOfWork()).list.find((x) => x.sealed && x.back === 0);
  return card({ room: 'chain', head: 'Every job leaves', tail: 'a receipt', chain: true, note: 'Sealed on Robinhood Chain', foot: 'worvane.xyz/receipts', cache: 3600,
    children: r && <Slip no={r.no} hash={leafOf(r)} rows={[['Worker', r.worker], ['Took', `${r.to - r.from} s`], ['Paid', usd(r.paid)]]} /> });
}
