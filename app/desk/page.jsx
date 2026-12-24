import { notFound } from 'next/navigation';
import { Asks } from '@/components/site/Asks';
import { OPEN } from '@/components/shared/us';
import { user } from '@/lib/accounts/auth';
import { visitor } from '@/lib/accounts/door';
import { desk } from '@/lib/agents/asks';
import { rateNow } from '@/lib/money/token';

const description = 'People who cannot pay write down what they need. Pick a request, pay for it with $WORVANE, and an AI worker does it at once.';
export const metadata = { title: 'The open desk', description, alternates: { canonical: '/desk' }, openGraph: { title: 'The open desk', description } };
export const dynamic = 'force-dynamic';
export default async function Page() {
  if (!OPEN) notFound();
  const u = await user(), [v, d, rate] = await Promise.all([visitor(), desk(u?.id), rateNow()]);
  return <Asks {...v} d={JSON.parse(JSON.stringify(d))} rate={typeof rate === 'string' ? null : { usd: rate.usd, share: rate.share }} />;
}
