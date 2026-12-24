import './preview';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
const K = (n: string) => ('0x' + n.repeat(32)) as `0x${string}`;
const before = globalThis.fetch;
globalThis.fetch = (async (u: any, o: any) => {
  const s = String(u?.url ?? u);
  if (s.includes('coinbase')) return Response.json({ data: { amount: '1504.2' } });
  if (s.includes('kraken')) return Response.json({ result: { X: { c: ['1504.9'] } } });
  return before(u, o);
}) as any;
if (process.env.SIM && !(globalThis as any).__sim && process.argv.some((a) => /next/.test(a))) {
  (globalThis as any).__sim = 1;
  const web = createServer(async (q, r) => { try { const { flow } = await import('../../lib/money/flow'); const { checkOrders } = await import('../../lib/money/pay'); await checkOrders(); await flow(); r.end('ok'); } catch (e) { r.end(String(e)); } });
  web.on('error', () => {}).listen(8972);
}
