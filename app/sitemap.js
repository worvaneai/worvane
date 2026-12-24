import { BY_PATH } from '@/lib/agents/pages';
import { metadata } from './layout';

export default () => ['/', '/workers', ...Object.keys(BY_PATH).map((p) => '/workers/' + p), '/computers', '/start', '/start/business', '/start/job', '/start/event', '/start/sell', '/launch', '/tell-me-when', '/check', '/examples', '/how-it-works', '/pricing', '/receipts', '/stats', '/changelog', '/agents', '/help', '/terms', '/privacy'].map((p) => ({ url: new URL(p, metadata.metadataBase).href }));
