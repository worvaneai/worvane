import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { proxy } from '../../proxy';

const was = { ...process.env };
after(() => { for (const k of ['VERCEL', 'DOOR', 'OPEN', 'SITES_URL']) if (was[k] === undefined) delete process.env[k]; else process.env[k] = was[k]; });
const go = (path: string, cookie = '', host = 'worvane.test') => proxy(new NextRequest(`https://${host}${path}`, { headers: { host, ...(cookie && { cookie }) } }));
const passes = (r: any) => r.headers.get('x-middleware-next') === '1';
test('nobody gets in without the link until the site is opened', async () => {
  const code = 'abcdefghij1234567890';
  Object.assign(process.env, { VERCEL: '1', SITES_URL: 'https://sites.test' }); delete process.env.OPEN; delete process.env.DOOR;
  const shut = await go('/').text(); assert.match(shut, /opens soon/); assert.match(shut, /x\.com\/worvane/); assert.match(shut, /opengraph-image/);
  for (const [, file] of shut.matchAll(/url\((\/[^)]+)\)/g)) { assert.ok(existsSync('public' + file), file); assert.ok(passes(go(file)), file); }
  assert.equal(go('/in/').headers.get('set-cookie'), null); assert.equal(go('/api/me', 'door=').status, 403);
  process.env.DOOR = 'short'; assert.equal(go('/in/short').headers.get('set-cookie'), null);
  process.env.DOOR = code;
  for (const p of ['/', '/app', '/sign-in', '/in/wrong', '/api/auth/wallet', '/api/telegramx', '//api/me']) assert.ok(!passes(go(p, 'door=wrong')), p);
  assert.equal(go('/api/tasks', 'door=wrong').status, 403);
  const r = go('/in/' + code); assert.equal(r.status, 307); assert.match(r.headers.get('set-cookie')!, /door=abcdefghij1234567890.*HttpOnly/i);
  assert.ok(passes(go('/app', 'door=' + code))); assert.ok(passes(go('/h/wide.webp'))); assert.ok(passes(go('/api/telegram')));
  assert.ok(passes(go('/s/bakery/', '', 'sites.test'))); assert.equal(go('/app', '', 'sites.test').status, 404); assert.equal(go('/s/bakery/', 'door=' + code).status, 404);
  process.env.OPEN = 'yes'; assert.ok(passes(go('/')));
});
