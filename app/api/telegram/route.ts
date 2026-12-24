import { alarm } from '@/lib/core/alarm';
import { timingSafeEqual } from 'node:crypto';
import { after } from 'next/server';
import { talk } from '@/lib/channels/chat';
import { telegramSecret } from '@/lib/channels/notify';

export const maxDuration = 800;

/** Messages and button presses from Telegram. Telegram proves itself with the secret we gave it. */
export async function POST(req: Request) {
  const got = Buffer.from(req.headers.get('x-telegram-bot-api-secret-token') ?? '');
  const want = Buffer.from(process.env.TELEGRAM_BOT_TOKEN ? telegramSecret() : '');
  if (!want.length || got.length !== want.length || !timingSafeEqual(got, want)) return new Response(null, { status: 401 });
  const u: any = await req.json().catch(() => ({}));
  after(() => talk(u).catch((e) => alarm('TELEGRAM', e)));
  return Response.json({ ok: true });
}
