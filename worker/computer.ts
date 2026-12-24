import { Sandbox } from '@vercel/sandbox';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export type Action =
  | { do: 'open'; url: string }
  | { do: 'find'; text: string }
  | { do: 'links'; text: string };
export interface FileIn {
  name: string;
  data: Buffer;
}
export interface Live {
  url: string;
  token: string;
}

export interface Computer {
  /** Uses the browser. */
  act(a: Action): Promise<string>;
  close(): Promise<{ cpuMs: number; ms: number }>;
  /** A picture of the screen, as JPEG. */
  shot?(): Promise<Buffer | undefined>;
  /** Whether the user holds the mouse, and whether they used it since the worker last looked. */
  state?(): Promise<{ hold: boolean; used: boolean }>;
  /** Runs a program in the work folder. */
  sh?(cmd: string, args: string[], ms: number): Promise<{ code: number; out: string }>;
  put?(files: FileIn[]): Promise<void>;
  /** Files in the work folder, with their size and time of change. */
  list?(): Promise<{ name: string; size: number; at: string }[]>;
  get?(name: string): Promise<Buffer | undefined>;
  /** Address for watching the screen and taking over. Set once the browser runs. */
  live?: Live;
}

/** What a computer has to offer. The rest is the same on every kind. */
export interface Machine {
  exec(cmd: string, args: string[], o: { cwd?: string; ms: number }): Promise<{ code: number; out: string }>;
  start(args: string[], env: Record<string, string>): Promise<void>;
  write(files: { path: string; content: Buffer }[]): Promise<void>;
  read(path: string): Promise<Buffer | undefined>;
  python: string;
  liveUrl(): string;
  stop(): Promise<{ cpuMs: number; ms: number }>;
  root: string;
}

const code = (name: string) => readFileSync(join(process.cwd(), 'worker', 'box', name));
const PORT = '8800';
/** The folder on a cloud computer where our programs, the browser and the work live. */
export const ROOT = '/vercel/sandbox';
/** Used only until the lasting image is there. It expires on 29 Dec 2026. */
export const FIRST = process.env.WORKER_BASE ?? 'snap_4af326e60927626a24eb31bfbc06';

export async function computerOn(m: Machine, port = PORT, chrome: string[] = []): Promise<Computer> {
  const token = randomBytes(24).toString('base64url');
  const work = m.root + '/work';
  let up: Promise<void> | undefined;
  const ask = (a: object, s = 60) => m.exec('curl', ['-s', '-m', String(s), '-XPOST', `127.0.0.1:${port}/?t=${token}`, '--data-binary', JSON.stringify(a)], { ms: (s + 5) * 1000 }).then((r) => r.out);
  /** The browser starts the first time it is needed. */
  const browser = () => (up ??= (async () => {
    await m.write([{ path: 'browser.py', content: code('browser.py') }]);
    await m.start(['browser.py', port, ...chrome], { BROWSER_TOKEN: token });
    for (let i = 0; i < 40; i++) {
      if ((await ask({ do: 'state' }, 3)).startsWith('{')) {
        self.live = { url: m.liveUrl(), token };
        return;
      }
      await new Promise((r) => setTimeout(r, 400));
    }
    throw new Error('The browser did not start.');
  })().catch((e) => {
    up = undefined;
    throw e;
  }));
  let filed = false;
  const files = async () => {
    if (filed) return;
    filed = true;
    await m.exec('mkdir', ['-p', work], { ms: 10_000 });
    await m.write([{ path: 'files.py', content: code('files.py') }]);
  };
  const self: Computer = {
    async act(a) {
      await browser();
      // While the user holds the mouse, the worker waits, but not for ever.
      for (const until = Date.now() + 300_000; ; ) {
        const r = (await ask(a)) || 'ERROR the browser did not answer';
        if (r !== 'HOLD') return r;
        if (Date.now() > until) return 'ERROR the user still has the browser';
        await new Promise((x) => setTimeout(x, 1200));
      }
    },
    async shot() {
      if (!up) return;
      const b = await ask({ do: 'shot' }, 12);
      return b && !b.startsWith('ERROR') ? Buffer.from(b, 'base64') : undefined;
    },
    async state() {
      await browser();
      return JSON.parse(await ask({ do: 'state' }, 10));
    },
    async sh(cmd, args, ms) {
      await files();
      return m.exec(cmd === 'python' ? m.python : cmd, args, { cwd: work, ms });
    },
    async put(list) {
      await files();
      await m.write(list.map((f) => ({ path: 'work/' + f.name, content: f.data })));
    },
    async list() {
      if (!filed) return [];
      const r = await m.exec('find', ['.', '-maxdepth', '2', '-type', 'f', '-not', '-name', '.*', '-printf', '%s\t%T@\t%P\n'], { cwd: work, ms: 10_000 });
      return r.out.split('\n').filter(Boolean).map((l) => l.split('\t')).map(([size, at, name]) => ({ size: Number(size), at, name }));
    },
    get: (name) => m.read('work/' + name),
    close: () => m.stop(),
  };
  return self;
}

/** Cuts a program's output in the middle, where it matters least. */
export const cut = (s: string, most = 9000) => (s.length <= most ? s : s.slice(0, most * 0.7) + '\n... cut ...\n' + s.slice(-most * 0.3));

/** Starts a fresh cloud computer. It holds no keys and is thrown away after the task. Offline can be a list of the only hosts it may reach. */
export async function openComputer(image: string, offline: boolean | string[] = false, minutes = 13): Promise<Computer> {
  const box = await Sandbox.create({
    source: { type: 'snapshot', snapshotId: image },
    persistent: false,
    timeout: minutes * 60_000,
    ports: offline ? [] : [Number(PORT)],
    resources: { vcpus: 2 },
    networkPolicy: Array.isArray(offline) ? { allow: offline } : offline ? 'deny-all' : { allow: ['*'], subnets: { deny: ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '169.254.0.0/16'] } },
  });
  // The lasting image has a folder of its own for all of this. The first one had it in the home folder.
  const root = image === FIRST ? '/vercel' : ROOT;
  const browsers: Record<string, string> = image === FIRST ? {} : { PLAYWRIGHT_BROWSERS_PATH: root + '/.browsers' };
  return computerOn({
    root,
    python: root + '/.v/bin/python',
    async exec(cmd, args, o) {
      const r = await box.runCommand({ cmd: 'timeout', args: [String(Math.ceil(o.ms / 1000)), cmd, ...args], cwd: o.cwd ?? root });
      const [out, err] = await Promise.all([r.stdout(), r.stderr()]);
      return { code: r.exitCode, out: r.exitCode === 0 ? out : out + err };
    },
    start: async (args, env) => void (await box.runCommand({ cmd: '.v/bin/python', args, env: { ...env, ...browsers }, cwd: root, detached: true })),
    write: (files) => box.writeFiles(files.map((f) => ({ ...f, path: `${root}/${f.path}` }))),
    read: async (path) => (await box.readFileToBuffer({ path: `${root}/${path}` }).catch(() => null)) ?? undefined,
    liveUrl: () => box.domain(Number(PORT)),
    async stop() {
      await box.stop();
      return { cpuMs: box.totalActiveCpuDurationMs ?? box.activeCpuUsageMs ?? 0, ms: box.totalDurationMs ?? 0 };
    },
  });
}

/** Builds the image that every computer starts from: Vercel's own (with Node, Claude Code and Codex) plus Chromium and what files need. It has no end date. */
export async function buildImage(): Promise<string> {
  const box = await Sandbox.create({ persistent: false, timeout: 15 * 60_000, resources: { vcpus: 4 } });
  const root = ROOT;
  try {
    // Vercel's image does not have this folder, whatever its documentation says.
    await box.runCommand({ cmd: 'mkdir', args: ['-p', root], cwd: '/' });
    const run = async (cmd: string, args: string[], sudo = false) => {
      const r = await box.runCommand({ cmd, args, cwd: root, sudo, env: { PLAYWRIGHT_BROWSERS_PATH: root + '/.browsers' } });
      if (r.exitCode !== 0) throw new Error(`Image, ${args.join(' ').slice(0, 60)}: ${(await r.stderr()).slice(-400)}`);
    };
    await run('python3', ['-m', 'venv', '.v']);
    await run('.v/bin/python', ['-m', 'pip', 'install', '-q', 'playwright', 'pandas', 'openpyxl', 'matplotlib', 'python-docx', 'pypdf', 'reportlab']);
    await run('.v/bin/python', ['-m', 'playwright', 'install', 'chromium-headless-shell']);
    await run(root + '/.v/bin/python', ['-m', 'playwright', 'install-deps', 'chromium-headless-shell'], true);
    // A look at the result, so that a broken image is never kept.
    await box.writeFiles([{ path: root + '/try.py', content: Buffer.from('from playwright.sync_api import sync_playwright as s\nwith s() as p:\n b=p.chromium.launch();g=b.new_page();g.set_content("<h1>ok</h1>");assert g.inner_text("h1")=="ok"\nimport pandas,docx,pypdf,reportlab,openpyxl,matplotlib') }]);
    await run('.v/bin/python', ['try.py']);
    await run('bash', ['-lc', 'command -v claude && command -v codex']);
    return (await box.snapshot({ expiration: 0 })).snapshotId;
  } catch (e) {
    await box.stop().catch(() => {});
    throw e;
  }
}
