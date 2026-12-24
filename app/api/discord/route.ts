import { after } from 'next/server';
import { receive } from '@/lib/channels/commands';

export const maxDuration = 800;

export async function POST(req: Request) {
  const { now, work } = await receive(req);
  if (work) after(work);
  return now;
}
