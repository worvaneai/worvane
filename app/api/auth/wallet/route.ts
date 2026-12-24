import { mustUser, user, walletCheck, walletMessage } from '@/lib/accounts/auth';
import { Say, body, ip, limit, route, str } from '@/lib/core/http';

/** First call: { kind, address } gives the message to sign. Second call: { id, signature } signs in. With { add: true } the wallet is added to the account that is signed in. */
export const POST = route(async (req) => {
  await limit(`wallet:${ip(req.headers)}`, 30, 600);
  const b = await body(req);
  if (b.id) return walletCheck(str(b.id, 64), str(b.signature, 9000), await user());
  if (b.kind !== 'eth' && b.kind !== 'sol') throw new Say('Choose an Ethereum or a Solana wallet.');
  return walletMessage(b.kind, str(b.address, 80), req.headers.get('origin')!, b.add === true ? await mustUser() : undefined);
});
