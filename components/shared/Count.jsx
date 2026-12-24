'use client';
import { Analytics } from '@vercel/analytics/next';
import { countable } from '@/lib/core/count';

/** Vercel counts the visits, without cookies. What is in a private address stays out of it. */
export const Count = () => <Analytics beforeSend={(e) => ({ ...e, url: countable(e.url) })} />;
