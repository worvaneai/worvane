import { test } from 'node:test';
import assert from 'node:assert/strict';
import { call, say, script } from '../support/parts';
import { work, type Job } from '../../lib/agents/engine';
import { ROLES } from '../../lib/agents/roles';
import type { Live } from '../../worker/computer';

const job = (o: Partial<Job>) => {
  const out = { files: new Map<string, Buffer>(), steps: [] as string[], lives: [] as (Live | null)[] };
  return { out, job: { role: ROLES.analyst, ask: 'x', files: [], maxUsd: 0.05, onStep: (s) => out.steps.push(`${s.do} ${s.state}`), onFrame: async () => {}, onFile: async (n, d) => void out.files.set(n, d), onLive: async (l) => void out.lives.push(l), ...o } as Job };
};
const csv = Buffer.from('week,sales\n1,100\n2,\n3,300\n');

test('Data Analyst reads a sheet, draws a chart and hands both over', async () => {
  const { job: j, out } = job({ desk: true, files: [{ name: 'sales.csv', data: csv }] });
  script.work = [call('read_file', { name: 'sales.csv' }), call('python', { label: 'Drawing the chart', code: 'import pandas as pd, matplotlib.pyplot as plt\nd=pd.read_csv("sales.csv").dropna()\nd.plot(x="week",y="sales",kind="bar");plt.savefig("Sales by week.png")\nd.to_excel("Sales, clean.xlsx",index=False)\nprint(d.sales.sum())'}), say('Sales were 400.')];
  script.asks = [];
  const r = await work(j);
  assert.equal(r.answer, 'Sales were 400.'); assert.equal(r.error, undefined);
  assert.match(script.asks[1], /3 rows, 2 columns/); assert.match(script.asks[1], /Empty cells: 1/); assert.match(script.asks[2], /400/);
  assert.deepEqual([...out.files.keys()].sort(), ['Sales by week.png', 'Sales, clean.xlsx']);
  assert.equal(out.files.get('Sales by week.png')!.subarray(1, 4).toString(), 'PNG');
  assert.deepEqual(out.steps, ['read_file start', 'read_file done', 'python start', 'python done']);
  assert.ok(!script.tools.includes('open') && !script.tools.includes('save_document'));
});
test('a program that breaks is shown to the worker, which can try again', async () => {
  const { job: j, out } = job({ desk: true, files: [{ name: 'a.csv', data: csv }] });
  script.work = [call('python', { label: 'x', code: '1/0' }), call('python', { label: 'x', code: 'print(7)' }), say('ok')]; script.asks = [];
  await work(j); assert.match(script.asks[1], /ZeroDivisionError/); assert.deepEqual(out.steps.filter((s) => !s.endsWith('start')), ['python failed', 'python done']);
});
test('Writer saves a Word file and a PDF that open again', async () => {
  const { job: j, out } = job({ role: ROLES.writer, documents: true });
  const text = '# Update\n\nSales were **strong**: café, 日本.\n\n- One\n- Two\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n## Next\n\n1. Call [Dana](https://a.com)';
  script.work = [call('save_document', { name: 'Week 51', format: 'docx', text }), call('save_document', { name: 'Week 51.pdf', format: 'pdf', text }), call('save_document', { name: '../../x', format: 'md', text }), say('Written.')];
  const r = await work(j); assert.equal(r.error, undefined);
  assert.deepEqual([...out.files.keys()].sort(), ['Week 51.docx', 'Week 51.pdf', 'x.md']);
  const back = job({ role: ROLES.writer, documents: true, files: [...out.files].map(([name, data]) => ({ name, data })) });
  script.work = [call('read_file', { name: 'Week 51.docx' }), call('read_file', { name: 'Week 51.pdf' }), say('ok')]; script.asks = [];
  await work(back.job); assert.match(script.asks[1], /Sales were strong: café/); assert.match(script.asks[2], /PAGE 1 of 1[\s\S]*Sales were strong/);
  assert.equal(back.out.files.size, 0);
});
test('the user takes the mouse, and the worker waits and then sees the page', async () => {
  const { createServer } = await import('node:http');
  const site = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(q.url === '/in' ? '<h1>Welcome Maya</h1>' : '<a href="/in" style="position:absolute;left:0;top:0;width:300px;height:200px;display:block">Sign in</a>'); }).listen(8955);
  const { job: j, out } = job({ role: ROLES.researcher, onLive: async (l) => { out.lives.push(l); } });
  j.role = { ...ROLES.researcher, check: false };
  const user = async () => {
    while (!out.lives.length) await new Promise((r) => setTimeout(r, 50));
    const l = out.lives[0]!;
    const hand = (a: object, t = l.token) => fetch(`${l.url}/hand?t=${t}`, { method: 'POST', body: JSON.stringify(a) });
    assert.equal((await fetch(`${l.url}/?t=wrong`)).status, 403); assert.equal((await hand({ do: 'hold', on: true }, 'x')).status, 403);
    assert.equal((await fetch(`${l.url}/?t=${l.token}`)).headers.get('content-type'), 'image/jpeg');
    await hand({ do: 'click', x: 50, y: 50 }); // without the mouse nothing happens
    const s: any = await (await hand({ do: 'hold', on: true })).json(); assert.equal(s.hold, true); assert.match(s.url, /8955\/$/);
    await hand({ do: 'click', x: 50, y: 50 }); await new Promise((r) => setTimeout(r, 1800));
    const e: any = await (await hand({ do: 'hold', on: false })).json(); assert.match(e.url, /\/in$/);
  };
  script.work = [call('open', { url: 'http://127.0.0.1:8955/' }), call('hand_over', { reason: 'Please sign in.' }), call('find', { text: 'welcome' }), say('You are signed in.')]; script.asks = [];
  const [r] = await Promise.all([work(j), user()]);
  site.close();
  assert.equal(r.answer, 'You are signed in.'); assert.match(script.asks[2], /The user is done/); assert.match(script.asks[3], /left it on this page: http:\/\/127.0.0.1:8955\/in[\s\S]*Welcome Maya/);
  assert.equal(out.lives.at(-1), null);
});
