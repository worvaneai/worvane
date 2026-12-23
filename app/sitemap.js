import { metadata } from './layout';

export default () => ['/', '/help', '/terms', '/privacy'].map((p) => ({ url: new URL(p, metadata.metadataBase).href }));
