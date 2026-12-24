import { headers } from 'next/headers';
import { Agents } from '@/components/site/Agents';
import { visitor } from '@/lib/accounts/door';

export const metadata = { title: 'For agents', description: 'Programs can hire Worvane workers without an account: they sign a payment in USDG on Robinhood Chain and get the work back.', alternates: { canonical: '/agents' } };
export default async function Page() {
  const h = await headers(), host = h.get('x-forwarded-host') ?? h.get('host') ?? 'worvane.xyz';
  return <Agents {...await visitor()} origin={`${/^(localhost|127\.)/.test(host) ? 'http' : 'https'}://${host}`} />;
}
