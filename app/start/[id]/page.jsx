import { notFound } from 'next/navigation';
import { Start } from '@/components/site/Start';
import { visitor } from '@/lib/accounts/door';
import { PACKAGES } from '@/lib/agents/packages';

const get = async (params) => { const { id } = await params; return Object.hasOwn(PACKAGES, id) ? id : notFound(); };
export async function generateMetadata({ params }) { const id = await get(params), p = PACKAGES[id]; return { title: p.name, description: `${p.line} One form, one price, and you see it first.`, alternates: { canonical: '/start/' + id } }; }
export default async function Page({ params }) { const id = await get(params); return <Start id={id} {...await visitor()} />; }
