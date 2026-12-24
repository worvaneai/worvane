import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { proxy } from '../../proxy';

test('the first address leads to the real one, once there is one', () => {
  const was = { ...process.env }, go = (host: string, path: string) => proxy(new NextRequest(`https://${host}${path}`, { headers: { host } })).headers.get('location');
  try {
    delete process.env.SITES_URL; process.env.SITE_URL = 'https://worvane.vercel.app';
    assert.equal(go('worvane.vercel.app', '/pricing'), null);
    process.env.SITE_URL = 'https://worvane.xyz/';
    assert.equal(go('worvane.vercel.app', '/pricing?a=1'), 'https://worvane.xyz/pricing?a=1'); assert.equal(go('worvane.vercel.app', '/in/abc'), 'https://worvane.xyz/in/abc');
    assert.equal(go('worvane.vercel.app', '/api/telegram'), null); assert.equal(go('worvane.xyz', '/pricing'), null); assert.equal(go('worvane-sites.vercel.app', '/s/x/'), null);
  } finally { for (const k of ['SITES_URL', 'SITE_URL']) { if (was[k] === undefined) delete process.env[k]; else process.env[k] = was[k]; } }
});
