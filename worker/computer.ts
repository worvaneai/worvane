import { Sandbox } from '@vercel/sandbox';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export type Action =
  | { do: 'open'; url: string }
  | { do: 'find'; text: string }
  | { do: 'links'; text: string };

export interface Computer {
  act(a: Action): Promise<string>;
  /** A picture of the screen, as JPEG. */
  shot?(): Promise<Buffer | undefined>;
  close(): Promise<{ cpuMs: number; ms: number }>;
}

/** A ready image with Python, Playwright and Chromium. Rebuild it before it expires on 29 Dec 2026. */
const BASE = process.env.WORKER_BASE ?? 'snap_4af326e60927626a24eb31bfbc06';

/** Starts a fresh cloud computer. It holds no keys and is thrown away after the task. */
export async function openComputer(): Promise<Computer> {
  const box = await Sandbox.create({
    source: { type: 'snapshot', snapshotId: BASE },
    persistent: false,
    timeout: 5 * 60_000,
    resources: { vcpus: 2 },
    networkPolicy: { allow: ['*'], subnets: { deny: ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '169.254.0.0/16'] } },
  });
  try {
    const sh = async (cmd: string) => {
      const r = await box.runCommand('bash', ['-c', cmd]);
      if (r.exitCode !== 0) throw new Error('Computer setup failed: ' + (await r.stderr()).slice(-300));
    };
    await box.writeFiles([{ path: 'browser.py', content: readFileSync(join(process.cwd(), 'worker/browser.py')) }]);
    await box.runCommand({ cmd: '.v/bin/python', args: ['browser.py', '8800'], detached: true });
    await sh('for i in $(seq 40); do curl -s -o /dev/null -XPOST 127.0.0.1:8800 -d "{\\"do\\":\\"\\"}" && exit 0; sleep 0.5; done; exit 1');
  } catch (e) {
    await box.stop();
    throw e;
  }
  return {
    async act(a) {
      const r = await box.runCommand('curl', ['-s', '-m', '60', '-XPOST', '127.0.0.1:8800', '--data-binary', JSON.stringify(a)]);
      return (await r.stdout()) || 'ERROR the browser did not answer';
    },
    async shot() {
      const r = await box.runCommand('curl', ['-s', '-m', '12', '-XPOST', '127.0.0.1:8800', '--data-binary', '{"do":"shot"}']);
      const b = await r.stdout();
      return b && !b.startsWith('ERROR') ? Buffer.from(b, 'base64') : undefined;
    },
    async close() {
      await box.stop();
      return { cpuMs: box.totalActiveCpuDurationMs ?? box.activeCpuUsageMs ?? 0, ms: box.totalDurationMs ?? 0 };
    },
  };
}
