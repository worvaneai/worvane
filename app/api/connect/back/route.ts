import { alarm } from '@/lib/core/alarm';
import { APPS, exchange, saveApp } from '@/lib/channels/apps';
import { addWay, enter, returned, user } from '@/lib/accounts/auth';
import { Say, originOf } from '@/lib/core/http';

/** Where the other site sends the browser back to. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const origin = originOf(req);
  const s = await returned(p.get('state') ?? '');
  const to = (path: string, note?: string) => Response.redirect(origin + path + (note ? '?note=' + encodeURIComponent(note) : ''));
  const home = s?.kind === 'login' ? (s.secret ? '/app/account' : '/sign-in') : '/app/apps';
  try {
    if (!s) return to('/sign-in', 'That sign-in ran out. Please try again.');
    if (!p.get('code')) return to(home, 'You closed the last step, so nothing was connected.');
    if (s.kind === 'login') {
      const t = await exchange('google', p.get('code')!, origin);
      const r = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { authorization: `Bearer ${t.access_token}` }, signal: AbortSignal.timeout(10_000) });
      const g: any = await r.json();
      if (!r.ok || !g.sub || !g.email_verified) throw new Say('Google did not confirm your email address.');
      if (s.secret) {
        const u = await user();
        if (u?.id !== s.secret) return to('/sign-in', 'Please sign in again.');
        await addWay(u.id, 'email', String(g.email).toLowerCase());
        return to('/app/account', 'Added. You can sign in with Google now.');
      }
      // A proven address is the same account as a code sent to that address.
      await enter('email', String(g.email).toLowerCase());
      return to('/app');
    }
    const u = await user();
    if (!u || u.id !== s.value) return to('/sign-in', 'Please sign in again.');
    await saveApp(u.id, s.secret, await exchange(APPS[s.secret].provider, p.get('code')!, origin));
    return to('/app/apps', `${APPS[s.secret].name} is connected.`);
  } catch (e) {
    if (!(e instanceof Say)) alarm('CONNECT', e);
    return to(home, e instanceof Say ? e.message : 'It did not work. Please try again.');
  }
}
