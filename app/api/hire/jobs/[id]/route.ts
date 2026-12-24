import { job } from '@/lib/money/hire';
import { originOf } from '@/lib/core/http';

export const GET = async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const j = await job((await params).id.slice(0, 60), originOf(req));
  return Response.json(j ?? { error: 'There is no such job.' }, { status: j ? 200 : 404, headers: { 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });
};
