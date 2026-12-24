import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../support/parts';
import { q } from '../../lib/core/db';
import { authUrl, doAction, exchange, saveApp } from '../../lib/channels/apps';

/** GitHub and Notion as they answer today: an access key that ends, and a key for renewing that works once. */
test('GitHub and Notion connect, and two tasks at once renew the access only once', async () => {
  Object.assign(process.env, { GITHUB_CLIENT_ID: 'gid', GITHUB_CLIENT_SECRET: 'gsec', NOTION_CLIENT_ID: 'nid', NOTION_CLIENT_SECRET: 'nsec' });
  await q(`insert into users (id, name) values ('rn', 'rn')`);
  const real = globalThis.fetch; let turn = 0, renewed = 0; const used = new Set<string>(), opened: string[] = [];
  globalThis.fetch = (async (url: any, o: any = {}) => {
    const u = String(url), out = (b: any, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
    if (u === 'https://github.com/login/oauth/access_token') {
      const f = new URLSearchParams(String(o.body)); assert.equal(f.get('client_secret'), 'gsec');
      if (f.get('grant_type') === 'refresh_token') { const r = f.get('refresh_token')!; if (used.has(r)) return out({ error: 'bad_refresh_token' }); used.add(r); renewed++; await new Promise((x) => setTimeout(x, 60)); }
      else assert.equal(f.get('redirect_uri'), 'https://w.test/api/connect/back');
      turn++; return out({ access_token: 'a' + turn, refresh_token: 'r' + turn, expires_in: turn === 1 ? 30 : 28_800 });
    }
    if (u === 'https://api.notion.com/v1/oauth/token') { assert.match(o.headers.authorization, /^Basic /); return out({ access_token: 'n1', refresh_token: 'nr', workspace_name: 'Acme' }); }
    if (u === 'https://api.notion.com/v1/pages') { assert.equal(o.headers.authorization, 'Bearer n1'); return out({ id: 'p' }); }
    if (u === 'https://api.github.com/user') return out({ login: 'june' });
    if (u === 'https://api.github.com/repos/acme/shop/issues') { opened.push(o.headers.authorization); return out({ html_url: 'https://github.com/acme/shop/issues/1' }); }
    return out({ message: 'unknown ' + u }, 404);
  }) as any;
  try {
    const at = new URL(authUrl('github', 'repo', 'st', 'https://w.test')); assert.equal(at.searchParams.get('redirect_uri'), 'https://w.test/api/connect/back'); assert.equal(at.searchParams.get('scope'), 'repo');
    assert.equal(new URL(authUrl('notion', '', 'st', 'https://w.test')).searchParams.get('owner'), 'user');
    await saveApp('rn', 'github', await exchange('github', 'c', 'https://w.test')); await saveApp('rn', 'notion', await exchange('notion', 'c', 'https://w.test'));
    const rows = await q(`select app, label, secret from apps where user_id = 'rn' order by app`); assert.deepEqual(rows.map((r) => r.label), ['june', 'Acme']); assert.ok(!/\W(a1|r1)\W/.test(JSON.stringify(rows)));
    const issue = () => doAction('rn', 'github', 'issue', { repo: 'acme/shop', title: 'Export stops', text: 'x' });
    const all = await Promise.all([issue(), issue(), issue()]);
    assert.ok(all.every((x) => x.includes('/issues/1'))); assert.equal(renewed, 1); assert.deepEqual(new Set(opened), new Set(['Bearer a2']));
    await issue(); assert.equal(renewed, 1);
    assert.match(await doAction('rn', 'notion', 'page', { parent: 'x', title: 'Plan', text: '# A\n- b' }), /in Notion/);
  } finally { globalThis.fetch = real; for (const k of ['GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'NOTION_CLIENT_ID', 'NOTION_CLIENT_SECRET']) delete process.env[k]; }
});
