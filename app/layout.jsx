import { Count } from '@/components/shared/Count';
import { X } from '@/components/shared/us';
import './globals.css';

export const metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'https://worvane.xyz'),
  title: { default: 'Worvane: AI workers, paid by the task', template: '%s | Worvane' },
  description: 'AI workers research, write, watch, chart, build websites and make videos for you, each at a price you see first. No subscription.',
  openGraph: { type: 'website', siteName: 'Worvane', title: 'Hire AI workers by the task', description: 'No subscription. From $0.02 a task, with a cloud computer included.' },
  twitter: { card: 'summary_large_image', site: '@' + X, creator: '@' + X },
};
export const viewport = { themeColor: '#12151B', width: 'device-width', initialScale: 1 };

export default function Layout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/schib.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/news-i.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}{process.env.VERCEL && <Count />}</body>
    </html>
  );
}
