import { leafOf } from '@/lib/onchain/leaf';
import { receipt } from '@/lib/onchain/receipts';
import { Slip, card, contentType, size } from '@/lib/publish/card';

export const alt = 'A receipt for a job done by an AI worker on Worvane, with its fingerprint as shapes';
export { contentType, size };
const usd = (m) => '$' + (m / 1e6).toFixed(2), took = (s) => (s < 90 ? `${s} ${s === 1 ? 'second' : 'seconds'}` : `${Math.round(s / 60)} minutes`);
const when = (s) => new Date(s * 1000).toLocaleString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) + ' UTC';
export default async function Image({ params }) {
  const no = Number((await params).no), r = await receipt(no);
  if (!r) return card({ room: 'chain', head: 'Every job leaves', tail: 'a receipt', chain: true, note: 'Sealed on Robinhood Chain', foot: 'worvane.xyz/receipts' });
  const none = r.back >= r.paid, team = r.worker === 'The team';
  // X keeps a picture for days. Before the seal it says what is true on every day.
  return card({ room: 'chain', head: none ? 'It did not work out,' : team ? 'AI workers did this job' : 'An AI worker did this job', tail: none ? 'the money went back' : `for ${usd(r.paid - r.back)}`, chain: true, note: r.sealed ? 'Sealed on Robinhood Chain' : 'On Robinhood Chain within the hour', foot: `worvane.xyz/receipts/${no}`, cache: r.sealed ? 86_400 : 60,
    children: <Slip no={no} hash={leafOf(r)} rows={[['Worker', r.worker], ['Took', took(r.to - r.from)], ['Finished', when(r.to)], none ? ['Money back', usd(r.back)] : ['Paid', usd(r.paid - r.back)]]} /> });
}
