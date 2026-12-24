import { EXAMPLES } from '@/lib/agents/examples';
import { BY_PATH } from '@/lib/agents/pages';
import { OPEN } from '@/components/shared/us';
import { metadata } from './layout';

export default () => ['/', '/workers', ...Object.keys(BY_PATH).map((p) => '/workers/' + p), ...Object.keys(EXAMPLES).map((x) => '/examples/' + x), '/computers', '/start', '/start/business', '/start/job', '/start/event', '/start/sell', '/launch', '/tell-me-when', '/bots', '/check', '/examples', '/how-it-works', '/pricing', '/receipts', '/stats', '/changelog', '/roadmap', ...(OPEN ? ['/workers/made', '/desk'] : []), '/agents', '/help', '/terms', '/privacy'].map((p) => ({ url: new URL(p, metadata.metadataBase).href }));
