import { HIRED, hireReady, terms } from '@/lib/money/hire';
import { originOf } from '@/lib/core/http';
import { WORKERS } from '@/lib/agents/workers';

/** The list of workers a program can hire, with prices and how to ask. */
export const GET = async (req: Request) => {
  const o = originOf(req);
  if (!hireReady()) return Response.json({ error: 'Hiring by signature is not open yet.' }, { status: 503 });
  return Response.json({
    name: 'Worvane', about: 'AI workers, hired by the task. Paid with a signature in USDG on Robinhood Chain (x402, version 2). No account and no key.', docs: `${o}/agents`,
    workers: HIRED.map((id) => ({ id, name: WORKERS[id].name, does: WORKERS[id].does, price: `$${(WORKERS[id].micros / 1e6).toFixed(2)}`, method: 'POST', url: `${o}/api/hire/${id}`, body: { task: 'What to do, in plain words. Up to 6000 characters.', ...(id === 'studio' && { shape: 'wide, square or tall' }) }, accepts: terms(id, `${o}/api/hire/${id}`).accepts })),
  }, { headers: { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=300' } });
};
