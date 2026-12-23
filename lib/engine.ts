import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { openComputer, type Computer } from '../worker/computer';
import { Watch, check, plan, type Seen } from '../worker/monitor';
import { searchWeb } from '../worker/search';
import { computerCost, runTask, type StepNote } from '../worker/worker';

const MODEL = 'anthropic/claude-haiku-5.5';

export interface Engine {
  research(o: { ask: string; onStep: (s: StepNote) => void; onFrame: (n: number, url: string, jpg: Buffer) => Promise<void> }): Promise<{ answer: string; error?: string; checked: boolean; usd: number }>;
  plan(ask: string): Promise<{ watch: Watch; aiUsd: number }>;
  look(watch: Watch, last?: Seen): Promise<Awaited<ReturnType<typeof check>> & { usd: number }>;
}

function key() {
  const k = process.env.OPENROUTER_API_KEY;
  if (!k) throw new Error('OPENROUTER_API_KEY is not set in this project.');
  return k;
}
const model = (effort: 'low' | 'none') => createOpenRouter({ apiKey: key(), appName: 'Worvane' }).chat(MODEL, { usage: { include: true }, reasoning: { effort } });

const real: Engine = {
  async research({ ask, onStep, onFrame }) {
    const box = await openComputer();
    let opens = 0;
    let used = { cpuMs: 0, ms: 0 };
    // After a page opens, its picture is kept for the user. A missing picture never stops the task.
    const computer: Computer = {
      ...box,
      async act(a) {
        const text = await box.act(a);
        const status = Number(text.match(/^\[(\d+)\]/)?.[1]);
        if (a.do === 'open' && status > 0 && box.shot) {
          const url = text.slice(text.indexOf(']') + 2, text.indexOf('\n'));
          const jpg = await box.shot().catch(() => undefined);
          if (jpg?.length && jpg.length < 900_000) await onFrame(opens++, url.slice(0, 500), jpg).catch((e) => console.error('FRAME', String(e).slice(0, 200)));
        }
        return text;
      },
    };
    let r;
    try {
      r = await runTask({ ask, id: MODEL, model: model('low'), plain: model('none'), search: (s) => searchWeb(s, key()), computer, onStep, maxUsd: 0.1 });
    } finally {
      used = await box.close().catch(() => used);
    }
    return { answer: r.answer, error: r.error, checked: r.checked, usd: r.aiUsd + computerCost(used.cpuMs, used.ms) };
  },
  plan: (ask) => plan(ask, model('none')),
  async look(watch, last) {
    let extra = 0;
    const browser = async (url: string) => {
      const c = await openComputer();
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
    const r = await check({ watch, last, model: model('none'), browser });
    return { ...r, usd: r.aiUsd + extra };
  },
};

/** Tests put a stand-in on globalThis. Nothing else ever does. */
const g = globalThis as unknown as { __worvaneEngine?: Engine };
export const engine = () => g.__worvaneEngine ?? real;
