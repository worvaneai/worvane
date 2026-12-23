import './globals.css';

export const metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'https://worvane.xyz'),
  title: { default: 'Worvane: AI workers, paid by the task', template: '%s | Worvane' },
  description: 'Five AI workers research, sort, watch, chart and write for you, each on its own cloud computer. From $0.02 a task, no subscription.',
  openGraph: { type: 'website', siteName: 'Worvane', title: 'Hire AI workers by the task', description: 'No subscription. From $0.02 a task, with a cloud computer included.' },
  twitter: { card: 'summary_large_image' },
};
export const viewport = { themeColor: '#12151B', width: 'device-width', initialScale: 1 };

export default function Layout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/hanken.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}</body>
    </html>
  );
}
