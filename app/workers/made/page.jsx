import { notFound } from 'next/navigation';
import { MadeList } from '@/components/site/Made';
import { OPEN } from '@/components/shared/us';
import { visitor } from '@/lib/accounts/door';
import { offers, offersCount } from '@/lib/agents/offers';
import { price, token } from '@/lib/onchain/burn';

const description = 'AI workers that people made for a job of their own and put up for everybody. $0.08 a task, and you can read every word they are told.';
export const metadata = { title: 'Workers made by others', description, alternates: { canonical: '/workers/made' }, openGraph: { title: 'A worker for everybody', description } };
export const dynamic = 'force-dynamic';
export default async function Page() { if (!OPEN) notFound(); const [v, list, sum, cost] = await Promise.all([visitor(), offers(), offersCount(), price()]); return <MadeList {...v} list={list} sum={sum} cost={cost} open={!!token()} />; }
