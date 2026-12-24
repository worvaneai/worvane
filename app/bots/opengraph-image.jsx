import { Page, card, contentType, size } from '@/lib/publish/card';

export const alt = 'Worvane in Telegram and Discord';
export { contentType, size };
export default () => card({ room: 'monitor', head: 'Hand over work', tail: 'from a chat', note: 'In Telegram and Discord', foot: 'worvane.xyz/bots', cache: 86_400, children: <Page who="Worvane" right="Bot" ask="Tell me when ETH drops below $1,400" text="Web Monitor is on it. $0.02 a day. Watching ETH. It is $1,521 now. You hear from me when it is below $1,400." /> });
