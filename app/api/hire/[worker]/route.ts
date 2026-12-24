import { alarm } from '@/lib/core/alarm';
import { Unpaid, b64, hire, hireReady, isHired, job, terms } from '@/lib/money/hire';
import { CHAINS } from '@/lib/money/coins';
import { Say, body, ip, limit, originOf, str } from '@/lib/core/http';
import { payClosed } from '@/lib/money/where';

export const maxDuration = 800;
type Ctx = { params: Promise<{ worker: string }> };
const OPEN = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'PAYMENT-REQUIRED, PAYMENT-RESPONSE', 'cache-control': 'no-store' };
const say = (error: string, status: number, more: object = {}) => Response.json({ error, ...more }, { status, headers: OPEN });
const ask = (worker: any, req: Request, error?: string, settled?: object) => { const t = terms(worker, `${originOf(req)}/api/hire/${worker}`, error); return Response.json(t, { status: 402, headers: { ...OPEN, 'PAYMENT-REQUIRED': b64(t), ...(settled && { 'PAYMENT-RESPONSE': b64(settled) }) } }); };

/** Hires one worker for one task. Without a payment it answers 402 and says what to sign. */
async function handle(req: Request, { params }: Ctx) {
  const { worker } = await params;
  if (!isHired(worker)) return say('There is no such worker. See /api/hire for the list.', 404);
  if (!hireReady()) return say('Hiring by signature is not open yet.', 503);
  const header = req.headers.get('payment-signature');
  if (!header || req.method !== 'POST') return ask(worker, req);
  if (payClosed(req.headers)) return say('Paying with crypto is not open in your country.', 451);
  const network = `eip155:${CHAINS.robinhood.id}`;
  try {
    await limit(`hire:${ip(req.headers)}`, 60, 3600);
    const b = await body(req), task = str(b.task, 6000);
    if (task.length < 4) throw new Say('Say what to do: {"task": "..."}');
    const { id, paid } = await hire(worker, task, b.shape, header);
    const settled = { success: paid.ok, ...(paid.reason && { errorReason: paid.reason }), transaction: paid.tx, network, payer: paid.payer };
    const j = await job(id, originOf(req));
    if (paid.ok) return Response.json(j, { headers: { ...OPEN, 'PAYMENT-RESPONSE': b64(settled) } });
    // The work is done but the network has not confirmed the payment. The job waits under its number.
    if (paid.reason === 'settlement_pending') return Response.json(j, { status: 202, headers: { ...OPEN, 'PAYMENT-RESPONSE': b64(settled) } });
    if (j?.status === 'failed') return say(j.error!, 502, { id });
    return ask(worker, req, 'The payment did not go through, so the work was deleted.', settled);
  } catch (e) {
    if (e instanceof Unpaid) return ask(worker, req, e.message, { success: false, errorReason: e.reason, transaction: e.transaction, network, payer: e.payer });
    if (e instanceof Say) return say(e.message, e.status, e.status === 409 && e.code ? { id: e.code } : {});
    void alarm('HIRE', e);
    return say('Something went wrong on our side. You were not charged.', 500);
  }
}
export const POST = handle;
export const GET = handle;
export const OPTIONS = () => new Response(null, { status: 204, headers: { ...OPEN, 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type, payment-signature', 'access-control-max-age': '86400' } });
