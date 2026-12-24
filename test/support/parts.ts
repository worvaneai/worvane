import { spawn, execFile, type ChildProcess } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { MockLanguageModelV4 } from 'ai/test';
import { computerOn } from '../../worker/computer';

let port = 20_000 + Math.floor(Math.random() * 20_000);
export let opened = 0;
/** The worker's computer, played by a folder on this machine. */
export async function localComputer() {
  opened++;
  const root = mkdtempSync(join(tmpdir(), 'wv-'));
  const my = String(port++);
  let py: ChildProcess | undefined;
  return computerOn({
    root, python: 'python3', liveUrl: () => 'http://127.0.0.1:' + my,
    exec: (cmd, args, o) => new Promise((ok) => execFile(cmd, args, { env: { ...process.env, NODE_OPTIONS: '' }, cwd: o.cwd ?? root, timeout: o.ms, maxBuffer: 2e7 }, (e: any, out, err) => ok({ code: e ? (e.code ?? 1) : 0, out: e ? out + err : out }))),
    start: async (args, env) => { py = spawn('python3', args, { cwd: root, env: { ...process.env, NODE_OPTIONS: '', ...env }, stdio: 'ignore' }); },
    write: async (files) => { for (const f of files) { mkdirSync(dirname(join(root, f.path)), { recursive: true }); writeFileSync(join(root, f.path), f.content); } },
    read: async (p) => { try { return readFileSync(join(root, p)); } catch { return undefined; } },
    stop: async () => { py?.kill(); rmSync(root, { recursive: true, force: true }); return { cpuMs: 1000, ms: 5000 }; },
  }, my, process.env.CHROME ? [process.env.CHROME] : []);
}
const usage = { inputTokens: { total: 1000, noCache: 1000, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 50, text: 50, reasoning: 0 } };
export const call = (toolName: string, input: object) => ({ content: [{ type: 'tool-call' as const, toolCallId: String(Math.random()), toolName, input: JSON.stringify(input) }], finishReason: { unified: 'tool-calls' as const, raw: undefined }, usage, warnings: [] });
export const say = (text: string) => ({ content: [{ type: 'text' as const, text }], finishReason: { unified: 'stop' as const, raw: undefined }, usage, warnings: [] });

/** What the model answers next, per kind of question. */
export const script = { work: [] as any[], plan: {} as any, read: [] as any[], learn: [] as string[], route: 'researcher', parts: [] as { title: string; job: string }[], page: 'page', team: {} as any, last: undefined as any, asks: [] as string[], tools: [] as string[] };
/** What the studio was asked for, and what it hands back. */
export const studio: any[] = [];
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
export const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(5_000_000, 7)]);
export const MP3 = Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0x64]), Buffer.alloc(6000, 5)]);
export const made: { picture: Buffer | Error; voice?: Buffer | Error; clip: Buffer | Error; order: any; review: any } = { picture: PNG, clip: MP4, order: undefined, review: undefined };
const model = new MockLanguageModelV4({
  doGenerate: async (o: any) => {
    const sys = String(o.prompt[0]?.content ?? '');
    const user = o.prompt.filter((m: any) => m.role === 'user').flatMap((m: any) => m.content).map((c: any) => c.text).join('\n');
    if (/remember about its user/.test(sys)) return say(JSON.stringify({ lines: script.learn })) as any;
    if (/studio that records voices/.test(sys)) { script.asks.push(sys + '\n' + user); return say(JSON.stringify(made.order ?? { allowed: true, why: '', order: 'You say: ' + user.split('The user asks:\n').at(-1)!.slice(0, 5000), name: 'Welcome' })) as any; }
    if (/set up a page monitor/.test(sys)) return say(JSON.stringify(script.plan)) as any;
    if (/read one value from a page/.test(sys)) return say(JSON.stringify(script.read.shift())) as any;
    if (/plan the work of a small team/.test(sys)) { script.asks.push(user); return say(JSON.stringify(script.team)) as any; }
    if (/A small team has finished/.test(sys)) { script.asks.push(sys + '\n' + user); if (script.last instanceof Error) throw script.last; return say(JSON.stringify(script.last ?? { answer: 'It is all there.', next: [] })) as any; }
    if (/You plan the work of/.test(sys)) { script.asks.push(sys + '\n' + user); return say(JSON.stringify({ parts: script.parts })) as any; }
    if (/prepare one order for a studio/.test(sys)) { script.asks.push(sys + '\n' + user); return say(JSON.stringify(made.order ?? { allowed: true, why: '', order: 'An order for: ' + user.split('The user asks:\n').at(-1)!.slice(0, 200), name: 'Mug on stone' })) as any; }
    if (/check a small website|check the description of an AI worker|check a request before it goes/.test(sys)) { script.asks.push(sys + '\n' + user); return say(JSON.stringify(made.review ?? { ok: true, why: '' })) as any; }
    if (/Pick the worker/.test(sys)) return say(JSON.stringify({ worker: script.route })) as any;
    script.asks.push(sys + '\n' + user + '\n' + JSON.stringify(o.prompt.filter((m: any) => m.role === 'tool')));
    script.tools = (o.tools ?? []).map((t: any) => t.name);
    if (process.env.TRACE) console.log('TOOL', JSON.stringify(o.prompt.filter((m: any) => m.role === 'tool').at(-1) ?? '').slice(0, 260));
    const next = script.work.shift() ?? say('Yes.');
    if (next instanceof Error) throw next;
    return typeof next === 'function' ? next(o) : next;
  },
});
/** Which model was asked for. */
export const used: string[] = [];
(globalThis as any).__worvaneParts = {
  model: (_: string, use?: string) => { used.push(use ?? 'quick'); return model; },
  search: async (q: string) => ({ text: `Result for ${q}`, usd: 0.001 }),
  open: localComputer,
  picture: async (o: any) => { studio.push({ kind: 'picture', ...o }); if (made.picture instanceof Error) throw made.picture; return { data: made.picture, usd: 0.043 }; },
  clip: async (o: any) => { studio.push({ kind: 'clip', ...o }); if (made.clip instanceof Error) throw made.clip; return { data: made.clip, usd: o.shot.seconds * 0.05 }; },
  voice: async (o: any) => { studio.push({ kind: 'voice', ...o }); if (made.voice instanceof Error) throw made.voice; return { data: made.voice ?? MP3, usd: o.text.length * 4e-5 }; },
  direct: async () => { if ((script.page as any) instanceof Error) throw script.page; return script.page; },
};
