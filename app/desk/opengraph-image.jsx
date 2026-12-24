import { Page, card, contentType, size } from '@/lib/publish/card';

export const alt = 'The open desk at Worvane';
export { contentType, size };
export default () => card({ room: 'assistant', head: 'The open', tail: 'desk', note: 'Pay for the work of somebody who cannot', chain: true, foot: 'worvane.xyz/desk', cache: 86_400, children: <Page who="Worvane" right="Open" ask="What somebody needs" text="People who cannot pay write down what they need. Pick a request, pay for it with $WORVANE, and a worker does it at once. A part of what you pay is burned." /> });
