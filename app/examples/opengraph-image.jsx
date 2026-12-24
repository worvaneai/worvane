import { Print, card, contentType, size } from '@/lib/publish/card';

export const alt = 'Sixteen real tasks from Worvane';
export { contentType, size };
export default async () => card({ room: 'studio', head: 'Look what', tail: 'came out', note: 'Sixteen real tasks, with their prices', foot: 'worvane.xyz/examples', cache: 86_400, children: await Print({ file: 'ex-boats.jpg', w: 640, h: 360 }) });
