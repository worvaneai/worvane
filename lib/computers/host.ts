import { APIError, Sandbox } from '@vercel/sandbox';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FIRST, ROOT } from '../../worker/computer';
import { imageId } from './image';

/** Where users' own computers run. */
export interface Host {
  /** Starts the computer, or makes it the first time. cpuMs is all the work it has ever done. */
  start(name: string, token: string, ms: number, cpus: number): Promise<{ desk: string; browser: string; cpuMs: number }>;
  /** Saves the disk, switches off and tells all the work it has ever done. */
  stop(name: string): Promise<number | undefined>;
  /** Lets it run for at least this long from now. False when it is no longer on. */
  extend(name: string, ms: number): Promise<boolean>;
  drop(name: string): Promise<void>;
}
const code = (name: string) => readFileSync(join(process.cwd(), 'worker', name));
const gone = (e: unknown) => e instanceof APIError && e.response.status === 404;

export const real: Host = {
  async start(name, token, ms, cpus) {
    const image = await imageId();
    if (image === FIRST) throw new Error('The lasting image is not built yet.');
    // A size can only change while it is off, and the next start takes it on.
    const old = await Sandbox.get({ name, resume: false }).catch((e) => {
      if (gone(e)) return undefined;
      throw e;
    });
    if (old && old.vcpus !== cpus) await old.update({ resources: { vcpus: cpus } });
    const box = await Sandbox.getOrCreate({
      name,
      resume: true,
      source: { type: 'snapshot', snapshotId: image },
      persistent: true,
      snapshotExpiration: 30 * 86_400_000,
      keepLastSnapshots: { count: 1, expiration: 30 * 86_400_000, deleteEvicted: true },
      timeout: ms,
      ports: [8800, 8900],
      resources: { vcpus: cpus },
      networkPolicy: { allow: ['*'], subnets: { deny: ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '169.254.0.0/16'] } },
    });
    // Our two small servers live outside the user's folder and are written fresh every time.
    await box.runCommand('mkdir', ['-p', `${ROOT}/home`, `${ROOT}/.profile`]);
    await box.writeFiles([{ path: ROOT + '/browser.py', content: code('browser.py') }, { path: ROOT + '/desk.py', content: code('desk.py') }]);
    // The brackets keep pkill from finding this very command.
    // A session that ended without warning leaves this behind, and Chromium would refuse the profile.
    await box.runCommand('bash', ['-c', `rm -f ${ROOT}/.profile/Singleton*; pkill -f '[d]esk.py'; pkill -f '[b]rowser.py'; true`]);
    const py = `${ROOT}/.v/bin/python`;
    await box.runCommand({ cmd: py, args: ['desk.py', '8900', `${ROOT}/home`], env: { DESK_TOKEN: token }, cwd: ROOT, detached: true });
    await box.runCommand({ cmd: py, args: ['browser.py', '8800'], env: { BROWSER_TOKEN: token, BROWSER_PROFILE: `${ROOT}/.profile`, PLAYWRIGHT_BROWSERS_PATH: `${ROOT}/.browsers` }, cwd: ROOT, detached: true });
    const out = { desk: box.domain(8900), browser: box.domain(8800), cpuMs: box.totalActiveCpuDurationMs ?? 0 };
    for (let i = 0; i < 40; i++) {
      const up = await Promise.all([fetch(out.desk + '/stat', { headers: { 'x-token': token } }), fetch(`${out.browser}/?t=${token}`, { method: 'POST', body: '{"do":"state"}' })]).then((r) => r.every((x) => x.ok), () => false);
      if (up) return out;
      await new Promise((r) => setTimeout(r, 750));
    }
    await box.stop().catch(() => {});
    throw new Error('The computer started, but its programs did not answer.');
  },
  async stop(name) {
    try {
      const box = await Sandbox.get({ name });
      await box.stop().catch((e) => console.error('STOP', name, String(e).slice(0, 160)));
      return (await Sandbox.get({ name })).totalActiveCpuDurationMs;
    } catch (e) {
      if (gone(e)) return undefined;
      throw e;
    }
  },
  async extend(name, ms) {
    const box = await Sandbox.get({ name }).catch((e) => {
      if (gone(e)) return undefined;
      throw e;
    });
    if (!box || box.status !== 'running') return false;
    const left = (box.expiresAt?.getTime() ?? 0) - Date.now();
    // Near the end of Vercel's 24 hours there is nothing left to add.
    if (left < ms - 5 * 60_000) await box.extendTimeout(Math.round(ms - left)).catch((e) => console.error('EXTEND', name, String(e).slice(0, 160)));
    return true;
  },
  async drop(name) {
    await Sandbox.get({ name }).then((b) => b.delete({ deleteOrphanSnapshots: true }), (e) => {
      if (!gone(e)) throw e;
    });
  },
};
