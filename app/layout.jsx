import './globals.css';

export const metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'https://worvane.xyz'),
  title: { default: 'Worvane', template: '%s | Worvane' },
  description: 'AI workers with a computer of their own. Pay per task, no subscription.',
};
export const viewport = { themeColor: '#0B0E13', width: 'device-width', initialScale: 1 };

export default function Layout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/newsreader.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/geist.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}</body>
    </html>
  );
}
