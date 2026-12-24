import { Examples } from '@/components/Examples';
import { visitor } from '@/lib/door';

export const metadata = { title: 'Examples', description: 'Real results from Worvane: websites, pictures, a film, a voice, research, a token check, a chart and letters, each with the exact request, the time and the price.', alternates: { canonical: '/examples' } };
export default async function Page() { return <Examples {...await visitor()} />; }
