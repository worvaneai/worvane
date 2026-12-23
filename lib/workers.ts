/** The workers that come with Worvane. Used by the server and by the pages. */
export interface Kind {
  name: string;
  /** Price in micro-dollars, for one task. For Web Monitor: for one day. */
  micros: number;
  does: string;
  hint: string;
  examples: string[];
  /** Apps this worker may use when they are connected and on. */
  apps: string[];
  files?: boolean;
}
export const WORKERS = {
  researcher: { name: 'Researcher', micros: 80_000, does: 'Finds and compares sources', hint: 'What should I find out?', examples: ['Compare three e-readers under $150', 'Which US airports have the longest security lines?'], apps: [], files: true },
  assistant: { name: 'Assistant', micros: 50_000, does: 'Sorts mail and calendar', hint: 'What can I take off your list?', examples: ['Which emails from this week still need an answer?', 'Find a free hour on Thursday and draft an invite'], apps: ['gmail', 'calendar', 'sheets', 'notion', 'github'] },
  monitor: { name: 'Web Monitor', micros: 20_000, does: 'Watches a page, a coin or a wallet', hint: 'Tell me when ... on shop.com/item, or when ETH ...', examples: ['Tell me when the price drops below $150 on ', 'Tell me when ETH drops below $2,500', 'Tell me when this wallet moves: '], apps: [] },
  analyst: { name: 'Data Analyst', micros: 60_000, does: 'Turns a sheet into a chart', hint: 'Add a sheet and say what you want to see', examples: ['Clean this sheet and chart sales by week', 'Which three products grew the most?'], apps: ['sheets'], files: true },
  writer: { name: 'Writer', micros: 60_000, does: 'Turns notes into a page', hint: 'Paste your notes, or add them as a file', examples: ['Turn my notes into a one-page update', 'Rewrite this page in plain English'], apps: ['notion'], files: true },
} satisfies Record<string, Kind>;
/** How a message from a chat app finds its worker. */
export const pickFrom = (file = false) => ({
  researcher: 'finds or compares something on the web',
  writer: 'writes or rewrites a text',
  ...(file ? { analyst: 'works with a sheet or with numbers' } : { assistant: 'mail, calendar, sheets, Notion, GitHub', monitor: 'tells the user when a named web page, the price of a coin or a wallet changes' }),
});
export type WorkerId = keyof typeof WORKERS;
/** A worker the user described. Its id starts with "my:". */
export const OWN_MICROS = 80_000;
/** A big task: any worker below, split into parts, up to half an hour. */
export const BIG_MICROS = 500_000;
export const canBeBig = (id: string) => ['researcher', 'analyst', 'writer'].includes(id) || id.startsWith('my:');

export const REPEAT = { once: 'Once', day: 'Every day', weekday: 'Every weekday', week: 'Every week', month: 'Every month' } as const;
export type Repeat = keyof typeof REPEAT;
/** When a scheduled task runs. "day" is 0 (Sunday) to 6 for a week, 1 to 28 for a month. */
export interface Spec {
  every: Exclude<Repeat, 'once'>;
  at: string;
  day?: number;
}

const parts = (ms: number, tz: string) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
};
/** The next moment after "after" that fits, in the user's own time zone, also across a clock change. */
export function nextRun(s: Spec, tz: string, after: number): number {
  const [h, m] = s.at.split(':').map(Number);
  const wall = new Date(parts(after, tz));
  for (let i = 0; i < 40; i++) {
    const d = new Date(Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate() + i, h, m));
    const w = d.getUTCDay();
    if ((s.every === 'weekday' && (w === 0 || w === 6)) || (s.every === 'week' && w !== s.day) || (s.every === 'month' && d.getUTCDate() !== s.day)) continue;
    // Turn wall time into real time: guess, see how far off it reads there, correct once more for a clock change.
    let t = d.getTime();
    for (let k = 0; k < 2; k++) t += d.getTime() - parts(t, tz);
    if (t > after) return t;
  }
  throw new Error('No next run');
}
export function readSpec(v: any): Spec | undefined {
  if (!v || typeof v !== 'object' || v.every === 'once' || !Object.hasOwn(REPEAT, v.every) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.at)) return;
  const day = Number(v.day);
  if (v.every === 'week') return Number.isInteger(day) && day >= 0 && day <= 6 ? { every: 'week', at: v.at, day } : undefined;
  if (v.every === 'month') return Number.isInteger(day) && day >= 1 && day <= 28 ? { every: 'month', at: v.at, day } : undefined;
  return { every: v.every, at: v.at };
}
