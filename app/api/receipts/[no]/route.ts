import { user } from '@/lib/accounts/auth';
import { Say, route } from '@/lib/core/http';
import { receipt } from '@/lib/onchain/receipts';

/** One receipt with its proof, for people and programs that check it with their own tools. */
export const GET = route(async (_req, { params }: { params: Promise<{ no: string }> }) => {
  const r = await receipt(Number((await params).no), (await user())?.id);
  if (!r) throw new Say('There is no receipt with that number.', 404);
  return r;
});
