import { OPEN } from '@/components/shared/us';
import { Page, card, contentType, size } from '@/lib/publish/card';

export const alt = 'What comes next at Worvane';
export { contentType, size };
export default () => card({ room: 'own', head: OPEN ? 'Three rooms' : 'What comes', tail: OPEN ? 'are open' : 'next', note: OPEN ? 'What $WORVANE is for' : 'Planned, and not open yet', chain: true, foot: 'worvane.xyz/roadmap', cache: 86_400, children: <Page who="Worvane" right={OPEN ? 'Open' : 'Planned'} ask="Pay with $WORVANE" text="A task paid with the token is split. One part pays for the AI and the computer, another part is burned, and the receipt shows both. If the task fails, the tokens go back." /> });
