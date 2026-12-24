import { discordApp } from './discord';
import { telegramApp } from './notify';

export const addToDiscord = (id: string) => `https://discord.com/oauth2/authorize?client_id=${id}&integration_type=1&scope=applications.commands`;
/** Where our bots are. One that is not set up yet has no address. */
export async function botLinks() {
  const [tg, dc] = await Promise.all([telegramApp(), discordApp()]).catch(() => []);
  return { tg: tg?.name ?? null, dc: dc?.done ? addToDiscord(dc.id) : null };
}
