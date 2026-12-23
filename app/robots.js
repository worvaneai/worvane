import { metadata } from './layout';

export default () => ({ rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/app'] }, sitemap: new URL('/sitemap.xml', metadata.metadataBase).href });
