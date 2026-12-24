import { spawn, type ChildProcess } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Users' computers, played by folders on this machine. Files stay between starts, programs do not. */
export const boxes = new Map<string, { root: string; run: ChildProcess[]; total: number; cpus: number }>();
let port = 42_000 + Math.floor(Math.random() * 10_000);
export const fail = { start: false };
(globalThis as any).__worvaneHost = {
  async start(name: string, token: string, _ms: number, cpus: number) {
    if (fail.start) throw new Error('no computer');
    const b = boxes.get(name) ?? { root: mkdtempSync(join(tmpdir(), 'desk-')), run: [], total: 0, cpus };
    b.cpus = cpus;
    boxes.set(name, b);
    mkdirSync(join(b.root, 'home/.local/bin'), { recursive: true });
    for (const a of ['claude', 'codex', 'opencode', 'openclaw', 'hermes', 'gemini']) { writeFileSync(join(b.root, 'home/.local/bin', a), `#!/bin/bash\nprintf '\\e[1;33m${a} (stand-in)\\e[0m\\nSign in with your own account.\\n> '\nread x; echo "you said: $x"\n`); chmodSync(join(b.root, 'home/.local/bin', a), 0o755); }
    writeFileSync(join(b.root, 'home/.bash_profile'), 'export PATH="$HOME/.local/bin:$PATH"\n');
    const [d, w] = [port++, port++];
    const env = { ...process.env, NODE_OPTIONS: '', DESK_TOKEN: token, BROWSER_TOKEN: token, BROWSER_PROFILE: join(b.root, '.profile') };
    b.run = [spawn('python3', ['worker/box/desk.py', String(d), join(b.root, 'home')], { env, stdio: 'ignore' }), spawn('python3', ['worker/box/browser.py', String(w), process.env.CHROME!], { env, stdio: 'ignore' })];
    const out = { desk: `http://127.0.0.1:${d}`, browser: `http://127.0.0.1:${w}`, cpuMs: b.total };
    for (let i = 0; i < 240; i++) { if (await Promise.all([fetch(out.desk + '/stat', { headers: { 'x-token': token } }), fetch(`${out.browser}/?t=${token}`, { method: 'POST', body: '{"do":"state"}' })]).then((r) => r.every((x) => x.ok), () => false)) return out; await new Promise((r) => setTimeout(r, 200)); }
    throw new Error('stand-in did not start');
  },
  async stop(name: string) { const b = boxes.get(name)!; b.run.forEach((p) => p.kill()); b.run = []; await new Promise((r) => setTimeout(r, 300)); b.total += 3_600_000; return b.total; },
  async extend(name: string) { return !!boxes.get(name)?.run.length; },
  async drop(name: string) { const b = boxes.get(name); b?.run.forEach((p) => p.kill()); if (b) rmSync(b.root, { recursive: true, force: true }); boxes.delete(name); },
};
