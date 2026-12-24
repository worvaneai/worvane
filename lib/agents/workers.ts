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
/** Workers and apps that are not open yet. next.config sets this when the site is built. */
export const isLater = (id: string) => (process.env.NEXT_PUBLIC_LATER ?? '').split(',').includes(id);
const G = isLater('google'), N = isLater('notion');
export const WORKERS = {
  chain: { name: 'Chain Analyst', micros: 80_000, does: 'Reads tokens, wallets and transactions', hint: 'Paste a token, a wallet or a transaction', examples: ['Who holds this token, and what are the risks? ', 'What does this wallet do? ', 'What happened in this transaction? '], apps: [] },
  monitor: { name: 'Web Monitor', micros: 20_000, does: 'Watches a page, a token or a wallet', hint: 'Tell me when ... on shop.com/item, or when ETH ...', examples: ['Tell me when the price drops below $150 on ', 'Tell me when ETH drops below $1,000', 'Tell me when this wallet moves: ', 'Watch the liquidity, the large holders and the contract of this token: '], apps: [] },
  builder: { name: 'Builder', micros: 1_000_000, does: 'Makes websites and small web apps', hint: 'Describe the site or the app you want', examples: ['A one-page site for my bakery, with a menu and opening hours', 'A tip calculator that splits the bill', 'A quiz about space for ten-year-olds'], apps: [], files: true },
  studio: { name: 'Studio', micros: 120_000, does: 'Makes pictures, short videos and voices', hint: 'Describe the picture or the scene', examples: ['A ceramic mug on wet stone, soft morning light', 'Paper boats drifting down a rainy street, seen from above'], apps: [], files: true },
  researcher: { name: 'Researcher', micros: 80_000, does: 'Finds and compares sources', hint: 'What should I find out?', examples: ['Compare three e-readers under $150', 'Which US airports have the longest security lines?'], apps: [], files: true },
  writer: { name: 'Writer', micros: 60_000, does: 'Turns notes into a page', hint: 'Paste your notes, or add them as a file', examples: ['Turn my notes into a one-page update', 'Rewrite this page in plain English'], apps: ['notion'], files: true },
  analyst: { name: 'Data Analyst', micros: 60_000, does: 'Turns a sheet into a chart', hint: 'Add a sheet and say what you want to see', examples: ['Clean this sheet and chart sales by week', 'Which three products grew the most?'], apps: ['sheets'], files: true },
  assistant: { name: 'Assistant', micros: 50_000, does: G ? (N ? 'Issues and code on GitHub' : 'Notes in Notion, code on GitHub') : 'Calendar, sheets, notes and code', hint: 'What can I take off your list?', examples: G ? ['Turn this bug into a clear GitHub issue: ', 'Which open issues have no answer yet, in ', ...(N ? [] : ['Put these notes on a new page in Notion: '])] : ['Find a free hour on Thursday and draft an invite', 'What is on my calendar this week?'], apps: ['gmail', 'calendar', 'sheets', 'notion', 'github'] },
} satisfies Record<string, Kind>;
/** How a message from a chat app finds its worker. */
export const pickFrom = (file = false) => ({
  researcher: 'finds or compares something on the web',
  writer: 'writes or rewrites a text',
  builder: 'makes a website, a landing page, a calculator, a game or another small web app',
  studio: 'makes a picture, a photo, a poster, a video or a voice recording',
  chain: 'looks into a crypto token, a wallet or a transaction now: holders, risks, price, what it holds or did',
  ...(file ? { analyst: 'works with a sheet or with numbers' } : { ...(!isLater('assistant') && { assistant: isLater('google') ? `reads or changes something ${isLater('notion') ? '' : 'in Notion or '}on GitHub` : 'mail, calendar, sheets, Notion, GitHub' }), monitor: 'has to tell the user later, when a named web page, the price of a coin or a wallet changes, or the liquidity, the holders or the contract of a token' }),
});
/** These two cost more than the others, so a chat app never picks them by itself. */
export const pickedByHand = (id: string) => id === 'builder' || id === 'studio';
export type WorkerId = keyof typeof WORKERS;
/** A worker the user described. Its id starts with "my:". */
export const OWN_MICROS = 80_000;
/** A big task: any worker below, split into parts, up to half an hour. */
export const BIG_MICROS = 500_000;
/** Any task by a worker that reads and writes, done by the strongest model instead of the quick one. */
export const BEST_MICROS = 500_000;
export const canBeBest = (id: string) => ['researcher', 'assistant', 'chain', 'analyst', 'writer'].includes(id) || /^(my|pub):/.test(id);
/** A change to a site that Builder made. */
export const CHANGE_MICROS = 400_000;
/** The voices Studio reads with. The first is used when none was chosen. */
export const VOICES = { sarah: 'Sarah, calm', george: 'George, warm', alice: 'Alice, clear', brian: 'Brian, deep', river: 'River, even' } as const;
export type Voice = keyof typeof VOICES;
/** What Studio makes: a picture, a video of 4, 6 or 8 seconds, or a voice for up to one or three minutes. Full HD comes in 8 seconds only. */
export interface Shot { kind: 'picture' | 'video' | 'voice'; shape: 'wide' | 'square' | 'tall'; seconds: 4 | 6 | 8; fine: boolean; voice?: Voice; minutes?: 1 | 3 }
export const SHOT: Shot = { kind: 'picture', shape: 'wide', seconds: 6, fine: false };
export function readShot(v: unknown): Shot {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  if (o.kind === 'voice') return { kind: 'voice', shape: 'wide', seconds: 6, fine: false, voice: Object.hasOwn(VOICES, String(o.voice)) ? (o.voice as Voice) : 'sarah', minutes: o.minutes === 3 ? 3 : 1 };
  const kind = o.kind === 'video' ? 'video' : 'picture';
  const shape = o.shape === 'tall' || (o.shape === 'square' && kind === 'picture') ? o.shape : 'wide';
  const fine = kind === 'video' && o.fine === true;
  return { kind, shape, fine, seconds: fine ? 8 : o.seconds === 4 || o.seconds === 8 ? o.seconds : 6 };
}
/** How much can be said in the time that was chosen, in letters. */
export const spokenMost = (minutes: 1 | 3) => minutes * 900;
export const shotMicros = (s: Shot) => (s.kind === 'voice' ? (s.minutes === 3 ? 400_000 : 150_000) : s.kind === 'picture' ? WORKERS.studio.micros : s.fine ? 1_900_000 : s.seconds * 100_000);
/** A team: several workers on one request, one after the other, each with what the ones before made. In this order. */
export const TEAM = ['chain', 'researcher', 'writer', 'studio', 'builder'] as const;
export type Member = (typeof TEAM)[number];
export interface TeamPart { who: Member; title: string; job: string; /** What Studio makes. */ shot?: Shot; /** Studio starts from the user's own pictures. */ photo?: boolean; /** Writer saves a file, also when there is a site. */ doc?: boolean }
const MOST_OF: Record<Member, number> = { chain: 1, researcher: 2, writer: 2, studio: 4, builder: 1 };
export const partMicros = (p: Pick<TeamPart, 'who' | 'shot'>) => (p.who === 'studio' ? shotMicros(readShot(p.shot)) : WORKERS[p.who].micros);
export const teamMicros = (l: Pick<TeamPart, 'who' | 'shot'>[]) => l.reduce((n, p) => n + partMicros(p), 0);
/** A plan as the browser sends it back, or as a model wrote it. What does not fit is left out. */
export function readTeam(v: unknown): TeamPart[] {
  const n: Record<string, number> = {};
  const text = (x: unknown, most: number) => (typeof x === 'string' ? x.replace(/\0/g, '').trim().slice(0, most) : '');
  let videos = 0;
  return (Array.isArray(v) ? v : []).slice(0, 20).flatMap((x: any): TeamPart[] => {
    const who = x?.who as Member, title = text(x?.title, 90).replace(/\s+/g, ' '), job = text(x?.job, 6000);
    if (!TEAM.includes(who) || !title || !job || (n[who] = (n[who] ?? 0) + 1) > MOST_OF[who]) return [];
    if (who !== 'studio') return [{ who, title, job, ...(who === 'writer' && x.doc === true && { doc: true }) }];
    // In a team, Studio makes what can be seen.
    const shot = readShot(x.shot?.kind === 'voice' ? { shape: x.shot.shape } : x.shot);
    if (shot.kind === 'video' && ++videos > 1) return [];
    return [{ who, title, job, shot, ...(x.photo === true && { photo: true }) }];
  }).sort((a, b) => TEAM.indexOf(a.who) - TEAM.indexOf(b.who));
}
/** These two are asked for one at a time, never on a schedule. */
export const canRepeat = (id: string) => id !== 'monitor' && id !== 'builder' && id !== 'studio' && !id.startsWith('pub:');
export const canBeBig = (id: string) => ['researcher', 'analyst', 'writer'].includes(id) || /^(my|pub):/.test(id);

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
