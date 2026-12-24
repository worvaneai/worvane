import { Lost } from '@/components/site/Lost';

export const metadata = { title: 'Page not found' };
export default function NotFound() {
  return <Lost title="This page does not exist." text="The link may be old or mistyped. Your workers, files and balance are where you left them." />;
}
