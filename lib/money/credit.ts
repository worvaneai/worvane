/** Buying OpenRouter credit from the server. Asking for a quote is free; nothing here can pay. */
const BASE = 'https://openrouter.ai/api/v1';

export interface Offer {
  method: string;
  total?: string;
  currency?: string;
  network?: string;
  description?: string;
}
export type Quote = { ok: true; offers: Offer[] } | { ok: false; status: number; reason: string };

/** Reads the "WWW-Authenticate: Payment ..." challenges of a 402. */
export function readOffers(header: string): Offer[] {
  return header
    .split(/(?:^|,\s*)Payment\s+(?=[a-z_-]+=")/i)
    .slice(1)
    .map((part) => {
      const f = Object.fromEntries([...part.matchAll(/([a-z_-]+)="((?:[^"\\]|\\.)*)"/gi)].map((m) => [m[1].toLowerCase(), m[2].replace(/\\(.)/g, '$1')]));
      let r: any = {};
      try {
        r = JSON.parse(Buffer.from(f.request ?? '', 'base64url').toString() || '{}');
      } catch {}
      const network = r.methodDetails?.chainId ?? r.chainId;
      return { method: f.method ?? 'unknown', total: r.amount, currency: r.currency, network: network && String(network), description: f.description };
    });
}

export async function quote(usd: string, key: string, id: string, fetcher: typeof fetch = fetch): Promise<Quote> {
  const res = await fetcher(`${BASE}/credits/purchases`, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'idempotency-key': id, 'content-type': 'application/json' },
    body: JSON.stringify({ credit_amount_usd: usd }),
    signal: AbortSignal.timeout(20_000),
  });
  if (res.status === 402) {
    const offers = readOffers(res.headers.get('www-authenticate') ?? '');
    if (offers.length) return { ok: true, offers };
  }
  const body: any = await res.json().catch(() => ({}));
  const known: Record<number, string> = {
    401: 'The key is not a valid management key.',
    403: 'The key may not buy credits, or buying is not switched on for this account.',
    404: 'Buying credits by API is not available for this account.',
  };
  return { ok: false, status: res.status, reason: [known[res.status], body.error?.message].filter(Boolean).join(' ').slice(0, 300) || 'Unexpected answer.' };
}

export async function balance(key: string, fetcher: typeof fetch = fetch): Promise<number | undefined> {
  const res = await fetcher(`${BASE}/credits`, { headers: { authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(15_000) });
  const b: any = await res.json().catch(() => ({}));
  return res.ok && b.data ? Math.round((b.data.total_credits - b.data.total_usage) * 1e4) / 1e4 : undefined;
}
