import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { Output, generateText, tool, type LanguageModel, type ToolSet } from 'ai';
import { z } from 'zod';
import { cut, openComputer, type Computer, type FileIn, type Live } from '../../worker/computer';
import { Known, STRANGE } from '../../worker/guard';
import { Watch, check, plan, readDirect, type Seen } from '../../worker/monitor';
import { searchWeb } from '../../worker/search';
import { computerCost, runTask, type Role, type StepNote } from '../../worker/worker';
import { imageId } from '../computers/image';
import { realClip, realPicture, realVoice } from './studio';

const MODEL = 'anthropic/claude-haiku-5.5';
/** Writes better code and sees its own pages, for twenty times the price. Only Builder uses it. */
const BUILD = 'anthropic/claude-sonnet-5.6';
/** The strongest one, for forty times the price of the first. Used when somebody pays for it. */
const BEST = 'anthropic/claude-opus-5.6';
const MOST = 4_000_000;

export interface Job {
  role: Role;
  /** The user's own browser, when they lend it. Otherwise the worker opens a fresh one. */
  lend?(): Promise<Computer | undefined>;
  /** Gives the worker files and Python. */
  desk?: boolean;
  /** Written pages can be saved as a document. */
  documents?: boolean;
  /** By the strongest model. */
  best?: boolean;
  ask: string;
  /** The user's own words, without anything a model or somebody else wrote. */
  said?: string[];
  /** The worker can see private things, so it only opens addresses it was given. */
  sealed?: boolean;
  files: FileIn[];
  maxUsd: number;
  onStep(s: StepNote): void;
  onFrame(n: number, url: string, jpg: Buffer): Promise<void>;
  onFile(name: string, data: Buffer): Promise<void>;
  onLive(l: Live | null): Promise<void>;
  /** Nobody is watching, so it cannot ask for the mouse. */
  alone?: boolean;
  /** The worker waits for the user to take the mouse. */
  onHelp?(reason: string): Promise<void>;
}
export interface Done {
  answer: string;
  error?: string;
  checked: boolean;
  usd: number;
}

/** Tests replace the model, the search and the computer. Nothing else ever does. */
interface Parts {
  model(effort: 'low' | 'none', use?: 'build' | 'best'): LanguageModel;
  search(q: string): ReturnType<typeof searchWeb>;
  /** A computer without a network cannot send anything anywhere. */
  open(offline?: boolean | string[]): Promise<Computer>;
  direct(url: string): Promise<string>;
  picture: typeof realPicture;
  clip: typeof realClip;
  voice: typeof realVoice;
}
function key() {
  const k = process.env.OPENROUTER_API_KEY;
  if (!k) throw new Error('OPENROUTER_API_KEY is not set in this project.');
  return k;
}
const real: Parts = {
  // Only providers that do not keep or train on what is sent.
  model: (effort, use) => createOpenRouter({ apiKey: key(), appName: 'Worvane' }).chat(use === 'best' ? BEST : use ? BUILD : MODEL, { usage: { include: true }, reasoning: { effort }, provider: { data_collection: 'deny' }, ...(use && { cache_control: { type: 'ephemeral' as const } }) }),
  search: (s) => searchWeb(s, key()),
  open: async (offline) => openComputer(await imageId(), offline),
  direct: (url) => readDirect(url),
  picture: (o) => realPicture(o),
  clip: (o) => realClip(o),
  voice: (o) => realVoice(o),
};
const g = globalThis as unknown as { __worvaneParts?: Partial<Parts> };
export const parts = (): Parts => ({ ...real, ...g.__worvaneParts });

/** A file name that is safe in a folder, an address and a download. */
export const fileName = (s: string) => s.normalize('NFC').replace(/[^\p{L}\p{N} ._()-]+/gu, ' ').replace(/\s+/g, ' ').replace(/^[. ]+/, '').trim().slice(0, 80) || 'file';
const TEXT = /\.(txt|md|csv|tsv|json|html?|xml|ya?ml|log)$/i;

export async function work(o: Job): Promise<Done> {
  const p = parts();
  let box: Promise<Computer> | undefined;
  let shut: Promise<Computer> | undefined;
  const known = new Known();
  for (const s of o.said ?? []) known.told(s);
  let sealed = !!o.sealed;
  let opens = 0;
  let live = false;
  let put = false;
  const before = new Map<string, string>();
  /** The computer starts when the worker first needs it, so a task without one costs less. */
  const pc = () => (box ??= p.open());
  /** Files and programs get a computer of their own, without a network: a file can hold orders for the program too. */
  const safe = () => (shut ??= p.open(true));
  let lent: Promise<Computer | undefined> | undefined;
  /** The computer whose browser the worker uses. */
  const screen = async () => {
    const own = await (lent ??= o.lend?.().catch(() => undefined) ?? Promise.resolve(undefined));
    // The user may be signed in there, so what it shows is private.
    if (own) sealed = true;
    return own ?? pc();
  };
  /** The user's files are on the computer from the first moment a program runs. */
  const desk = async () => {
    const c = await safe();
    if (!put) {
      put = true;
      await c.put!(o.files);
      for (const f of await c.list!()) before.set(f.name, f.size + ' ' + f.at);
    }
    return c;
  };
  const showLive = async (c: Computer) => {
    if (!live && c.live) {
      live = true;
      await o.onLive(c.live).catch(() => {});
    }
  };
  const computer: Computer = {
    async act(a) {
      const c = await screen();
      if (a.do === 'open') {
        if (sealed && !known.has(a.url)) return STRANGE;
        a = { ...a, url: a.url.replace(/#.*$/s, '') };
      }
      const text = await c.act(a);
      if (!text.startsWith('ERROR')) known.read(text, a.do === 'open' ? '' : a.text);
      await showLive(c);
      const at = text.lastIndexOf('WHAT YOU ASKED FOR\n');
      const status = Number((at < 0 ? text : text.slice(at + 19)).match(/^\[(\d+)\]/)?.[1]);
      if (a.do === 'open' && status > 0 && c.shot) {
        const line = text.split('\n').find((l) => l.startsWith(`[${status}] `)) ?? '';
        const jpg = await c.shot().catch(() => undefined);
        if (jpg?.length && jpg.length < 900_000) await o.onFrame(opens++, line.slice(line.indexOf(']') + 2, 500), jpg).catch((e) => console.error('FRAME', String(e).slice(0, 200)));
      }
      return text;
    },
    close: async () => ({ cpuMs: 0, ms: 0 }),
  };

  const tools: ToolSet = Object.fromEntries(Object.entries(o.role.tools ?? {}).map(([name, t]) => [name, { ...t, execute: async (input: any, x: any) => {
    const r = await (t as any).execute(input, x);
    known.read(typeof r === 'string' ? r : JSON.stringify(r) ?? '', JSON.stringify(input));
    return r;
  } }])) as ToolSet;
  const search = async (s: string) => {
    const r = await p.search(s);
    // Only the list of addresses that the search itself gives, not the words around it.
    known.read(r.text.split('ADDRESSES\n')[1] ?? '', s);
    return r;
  };
  if (o.role.web && !o.alone) {
    tools.hand_over = tool({
      description: 'Ask the user to take the mouse for one step that only they can do, such as signing in or proving they are human. Open the page first. Use it at most once, and only when the task cannot be done without it.',
      inputSchema: z.object({ reason: z.string().describe('What the user should do, in one short sentence.') }),
      execute: async ({ reason }) => {
        const c = await screen();
        const st = await c.state!();
        await showLive(c);
        await o.onHelp?.(reason).catch((e) => console.error('HELP', String(e).slice(0, 200)));
        let took = st.hold;
        for (const until = Date.now() + 240_000; Date.now() < until; await new Promise((r) => setTimeout(r, 1500))) {
          const s = await c.state!();
          took ||= s.hold || s.used;
          if (took && !s.hold) return 'The user is done. Look at the page again with find or links.';
        }
        return 'ERROR the user did not take over in time. Go on without this step and say so.';
      },
    });
  }
  if (o.files.length) {
    tools.read_file = tool({
      description: `Read a file the user added. Files: ${o.files.map((f) => f.name).join(', ')}. Sheets come back as a summary with their first rows.`,
      inputSchema: z.object({ name: z.string(), sheet: z.string().optional().describe('One tab of an Excel file.') }),
      execute: async ({ name, sheet }) => {
        const f = o.files.find((x) => x.name === name) ?? o.files.find((x) => x.name.toLowerCase().includes(name.toLowerCase()));
        if (!f) throw new Error('There is no such file. Files: ' + o.files.map((x) => x.name).join(', '));
        if (TEXT.test(f.name) && !/\.(csv|tsv)$/i.test(f.name)) {
          const t = cut(f.data.toString('utf8'), 24_000);
          known.read(t);
          return t;
        }
        const c = await desk();
        const r = await c.sh!('python', ['../files.py', 'read', f.name, ...(sheet ? [sheet] : [])], 60_000);
        if (r.code !== 0) throw new Error('The file could not be read. ' + r.out.trim().split('\n').at(-1)?.slice(0, 200));
        return cut(r.out, 24_000);
      },
    });
  }
  if (o.desk) {
    tools.python = tool({
      description: 'Run a Python program in the folder with the user\'s files. pandas, matplotlib and openpyxl are there. Print what you need to know. Files that the program saves in the folder go to the user.',
      inputSchema: z.object({ label: z.string().describe('What this step does, in a few plain words for the user, such as "Fixing empty cells".'), code: z.string() }),
      execute: async ({ code }) => {
        const c = await desk();
        await c.put!([{ name: '.run.py', data: Buffer.from('import matplotlib\nmatplotlib.use("Agg")\n' + code) }]);
        const r = await c.sh!('python', ['.run.py'], 90_000);
        if (r.code !== 0) throw new Error('The program stopped:\n' + r.out.slice(-1500));
        return cut(r.out, 8000) || 'Done. Nothing was printed.';
      },
    });
  }
  if (o.documents) {
    tools.save_document = tool({
      description: 'Save a finished page as a file for the user. Write the text in Markdown: headings, paragraphs, lists, tables.',
      inputSchema: z.object({ name: z.string().describe('A short name without an ending.'), format: z.enum(['docx', 'pdf', 'md']).describe('docx unless the user asks for another.'), text: z.string() }),
      execute: async ({ name, format, text }) => {
        const out = fileName(name.replace(/\.(docx|pdf|md)$/i, '')) + '.' + format;
        if (format === 'md') {
          await o.onFile(out, Buffer.from(text));
          return `Saved as ${out}.`;
        }
        const c = await desk();
        await c.put!([{ name: '.page.md', data: Buffer.from(text) }]);
        const r = await c.sh!('python', ['../files.py', 'make', '.page.md', out], 60_000);
        if (r.code !== 0) throw new Error('The file could not be made. ' + r.out.trim().split('\n').at(-1)?.slice(0, 200));
        return `Saved as ${out}.`;
      },
    });
  }

  let r;
  let used = { cpuMs: 0, ms: 0 };
  try {
    r = await runTask({ ask: o.ask, id: o.best ? BEST : MODEL, role: { ...o.role, tools }, model: p.model('low', o.best ? 'best' : undefined), plain: p.model('none', o.best ? 'best' : undefined), search, computer, onStep: o.onStep, maxUsd: o.maxUsd, maxMs: o.desk || o.documents ? 240_000 : undefined });
    if (put) {
      const c = await safe();
      const made = (await c.list!()).filter((f) => before.get(f.name) !== f.size + ' ' + f.at && f.size > 0 && f.size <= MOST).slice(0, 8);
      for (const f of made) {
        const data = await c.get!(f.name);
        if (data) await o.onFile(f.name.split('/').at(-1)!, data);
      }
    }
  } finally {
    if (live) await o.onLive(null).catch(() => {});
    await lent?.then((c) => c?.close()).catch(() => {});
    for (const b of [box, shut]) if (b) await b.then((c) => c.close()).then((u) => { used = { cpuMs: used.cpuMs + u.cpuMs, ms: used.ms + Math.max(60_000, u.ms) }; }).catch(() => {});
  }
  return { answer: r.answer, error: r.error, checked: r.checked, usd: r.aiUsd + (box || shut ? computerCost(used.cpuMs, used.ms) : 0) };
}

/** Splits a big request into parts that one worker can each finish in a few minutes. */
export async function split(ask: string, who: string) {
  const r = await generateText({
    model: parts().model('none'),
    maxOutputTokens: 1500,
    maxRetries: 1,
    output: Output.object({ schema: z.object({ parts: z.array(z.object({ title: z.string().describe('What this part does, in at most eight plain words, such as "Prices and plans of the five tools".'), job: z.string().describe('The full instruction for this part. It has to make sense on its own: names, limits and dates from the request are repeated in it.') })).describe('Two to six parts, in the order they have to be done.') }) }),
    system: `You plan the work of ${who}. Split the request into two to six parts that together answer all of it. Each part takes one worker a few minutes. Later parts can use what earlier parts found. Do not add a part for putting everything together or writing the report: that happens afterwards by itself. Do not add work that was not asked for.`,
    prompt: ask.slice(0, 12_000),
  });
  const list = r.output.parts.map((p) => ({ title: p.title.replace(/\s+/g, ' ').trim().slice(0, 90), job: p.job.trim().slice(0, 2500) })).filter((p) => p.title && p.job).slice(0, 6);
  return { parts: list.length ? list : [{ title: 'The whole task', job: ask.slice(0, 6000) }], usd: cost(r) };
}

export const planWatch = (ask: string) => plan(ask, parts().model('none'));

export async function lookAt(watch: Watch, last?: Seen) {
  let extra = 0;
  const p = parts();
  const browser = async (url: string) => {
    const c = await p.open();
    try {
      const text = await c.act({ do: 'open', url, max: 40_000 } as never);
      const status = Number(text.match(/^\[(\d+)\]/)?.[1]);
      if (text.startsWith('ERROR') || !(status >= 200 && status < 400)) throw new Error('The page did not open.');
      return text.split('\n\nLINKS\n')[0].split('\n').slice(1).join('\n');
    } finally {
      const used = await c.close().catch(() => ({ cpuMs: 0, ms: 0 }));
      extra += computerCost(used.cpuMs, used.ms);
    }
  };
  const r = await check({ watch, last, model: p.model('none'), direct: p.direct, browser });
  return { ...r, usd: r.aiUsd + extra };
}

const cost = (r: { providerMetadata?: Record<string, any> }) => Number(r.providerMetadata?.openrouter?.usage?.cost ?? 0);

/** Lasting facts from the user's own words. Pages, files and emails are never read for this, so they cannot plant anything. */
export async function learn(ask: string, known: string[]) {
  const r = await generateText({
    model: parts().model('none'),
    maxOutputTokens: 300,
    maxRetries: 1,
    output: Output.object({ schema: z.object({ lines: z.array(z.string()).describe('At most two short lines, or none.') }) }),
    system: 'You decide what a helper should remember about its user from one message. Only lasting facts or wishes the user states about themself, such as "Prefers window seats" or "Reports in US dollars". Not the task itself, not anything guessed, nothing already known, and nothing about health, beliefs, money owned, passwords or other people. Most messages hold nothing: then return no lines.',
    prompt: `Already known:\n${known.join('\n') || 'nothing'}\n\nThe message:\n${ask.slice(0, 1500)}`,
  });
  return { lines: r.output.lines.map((l) => l.replace(/\s+/g, ' ').trim().slice(0, 200)).filter(Boolean).slice(0, 2), usd: cost(r) };
}

/** Picks the worker for a message that came from a chat app. */
export async function route(ask: string, kinds: Record<string, string>) {
  const r = await generateText({
    model: parts().model('none'),
    maxOutputTokens: 100,
    maxRetries: 1,
    output: Output.object({ schema: z.object({ worker: z.enum(Object.keys(kinds) as [string, ...string[]]) }) }),
    system: 'Pick the worker that fits the message best:\n' + Object.entries(kinds).map(([k, d]) => `${k}: ${d}`).join('\n'),
    prompt: ask.slice(0, 1500),
  });
  return r.output.worker;
}
