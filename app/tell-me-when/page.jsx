import { Tell } from '@/components/site/Tell';
import { visitor } from '@/lib/accounts/door';
import { SENTENCES } from '@/lib/agents/watches';

export const metadata = { title: 'Tell me when', description: 'A price drops, tickets open, a job is posted, a token turns risky: fill in one sentence and hear about it in Telegram or Discord. $0.02 a day.', alternates: { canonical: '/tell-me-when' } };
export default async function Page({ searchParams }) { const k = String((await searchParams).for ?? ''); return <Tell first={Object.hasOwn(SENTENCES, k) ? k : 'price'} {...await visitor()} />; }
