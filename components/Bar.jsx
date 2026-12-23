import Link from 'next/link';
import { Mark } from './bits';

/** The top of the pages outside the dashboard. */
export const Bar = ({ to, label }) => <header className="bar"><Link className="lg" href="/"><Mark size={24} color="currentColor" />Worvane</Link>{to && <Link className="pill" href={to} style={{ height: 42, padding: '0 19px', fontSize: 16 }}>{label}</Link>}</header>;
