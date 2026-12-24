const headers = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];
// Assistant works in the apps of a user. While none of them can be connected, it says that it opens later. It opens by itself with the first deployment that has one.
const has = (...k) => k.every((x) => (process.env[x] ?? '').trim());
const google = has('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_APPS'), notion = has('NOTION_CLIENT_ID', 'NOTION_CLIENT_SECRET'), apps = google || notion || has('GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET');
// Until Google is there, the pages speak of GitHub and Notion, and not of a calendar. Without Notion, of GitHub alone.
export default {
  env: { NEXT_PUBLIC_TOKEN: /^0x[0-9a-fA-F]{40}$/.test((process.env.WORVANE_TOKEN ?? '').trim()) ? '1' : '', NEXT_PUBLIC_LATER: [!apps && 'assistant', !google && 'google', !notion && 'notion'].filter(Boolean).join(',') },
  poweredByHeader: false,
  // A site made by Builder lives below a slash: /s/name/. See app/s.
  skipTrailingSlashRedirect: true,
  serverExternalPackages: ['@electric-sql/pglite', 'pg', '@vercel/sandbox'],
  outputFileTracingIncludes: { '/api/**': ['./worker/box/*.py'], ...Object.fromEntries(['/check/**', '/receipts', '/receipts/**', '/bots', '/bots/**', '/workers/**', '/examples', '/examples/**', '/r/**', '/desk', '/desk/**'].map((p) => [p, ['./lib/publish/type/*', './public/a/net-*.svg']])), '/changelog/**': ['./CHANGELOG.md'], '/changelog': ['./CHANGELOG.md'] },
  headers: async () => [
    { source: '/((?!s/|made/).*)', headers },
    // Pages that Builder made, shown inside the front page.
    { source: '/made/:path*', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Content-Security-Policy', value: "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; frame-ancestors 'self'" }] },
    // A user's file can never run as a page of this site.
    { source: '/api/files/:id', headers: [{ key: 'Content-Security-Policy', value: "sandbox; default-src 'none'; frame-ancestors 'none'" }] },
    { source: '/r/:slug/f/:id', headers: [{ key: 'Content-Security-Policy', value: "sandbox; default-src 'none'; frame-ancestors 'none'" }] },
    { source: '/a/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
    { source: '/h/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
    { source: '/fonts/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
  ],
};
