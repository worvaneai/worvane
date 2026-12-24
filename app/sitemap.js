import { BY_PATH } from '@/lib/agents/pages';
import { metadata } from './layout';

export default () => ['/', '/workers', ...Object.keys(BY_PATH).map((p) => '/workers/' + p), '/computers', '/launch', '/examples', '/how-it-works', '/pricing', '/receipts', '/stats', '/agents', '/help', '/terms', '/privacy'].map((p) => ({ url: new URL(p, metadata.metadataBase).href }));
