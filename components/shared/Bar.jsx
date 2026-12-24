import Link from 'next/link';
import { Mark } from './bits';

export const NAV = [['/workers', 'Workers'], ['/computers', 'Computers'], ['/start', 'Ready made'], ['/tell-me-when', 'Tell me when'], ['/bots', 'Telegram and Discord'], ['/check', 'Check a token'], ['/examples', 'Examples'], ['/agents', 'For agents'], ['/receipts', 'Receipts'], ['/stats', 'Stats'], ['/pricing', 'Pricing'], ['/how-it-works', 'How it works'], ['/help', 'Help']];
/** The menu here is one short row. The front page leads to the rest. */
const SHORT = ['/workers', '/computers', '/start', '/check', '/pricing', '/help'];
/** The top of the plain pages: help, terms, sign-in troubles. */
export const Bar = ({ to, label }) => <header className="bar"><Link className="lg" href="/"><Mark size={24} color="currentColor" />Worvane</Link><nav aria-label="Main">{NAV.filter(([h]) => SHORT.includes(h)).map(([h, n]) => <Link key={h} href={h}>{n}</Link>)}</nav>{to ? <Link className="pill" href={to} style={{ height: 42, padding: '0 19px', fontSize: 16 }}>{label}</Link> : <span />}</header>;
