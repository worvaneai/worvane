import { APPS, appOpen, authUrl } from '@/lib/channels/apps';
import { leave, user } from '@/lib/accounts/auth';
import { Say, ip, limit, originOf, route } from '@/lib/core/http';

/** Sends the browser to Google, Notion or GitHub. ?app=gmail connects an app, ?app=login signs in with Google, &add adds that address to the account that is signed in. */
export const GET = route(async (req) => {
  await limit(`go:${ip(req.headers)}`, 40, 600);
  const app = new URL(req.url).searchParams.get('app') ?? '';
  const origin = originOf(req);
  if (app === 'login') return Response.redirect(authUrl('google', 'openid email profile', await leave('login', 'google', new URL(req.url).searchParams.has('add') ? ((await user())?.id ?? '') : ''), origin).replace('prompt=consent', 'prompt=select_account').replace('access_type=offline', 'access_type=online'));
  const u = await user();
  if (!u) return Response.redirect(origin + '/sign-in');
  if (!Object.hasOwn(APPS, app)) throw new Say('There is no such app.', 404);
  const { provider, scope } = APPS[app];
  if (!(await appOpen(app, u.id))) throw new Say('This app is not open yet.', 503);
  return Response.redirect(authUrl(provider, provider === 'google' ? `openid email ${scope}` : scope, await leave('app', u.id, app), origin));
});
