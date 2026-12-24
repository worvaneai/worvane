import { decodeFunctionResult, encodeFunctionData } from 'viem/utils';
import { ABI, leafOf, rowsOf, type Slip } from '../../lib/onchain/leaf';

const at = new URLSearchParams(location.search).get('data') ?? 'https://huggingface.co/datasets/worvane/receipts/resolve/main/';
const NODE = 'https://rpc.mainnet.chain.robinhood.com', BOOK = '0x9072a727D704E83Ed53F455322dfDCAC40801dd1', SCAN = 'https://robinhoodchain.blockscout.com';
type Row = Slip & { page: number }; interface Sheet { id: number; root: string; sealed: string; tx: string; n: number; state: '' | 'asking' | 'same' | 'other' | 'silent' }
const $ = (id: string) => document.getElementById(id)!;
/** The files hold no line breaks and no quotes inside a field. */
const table = (text: string) => { const [head, ...rows] = text.trim().split('\n').map((l) => l.split(',')); return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]]))) as Record<string, string>[]; };
const node = (tag: string, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const usd = (m: number) => '$' + (m / 1e6).toFixed(2), day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' });
const WORDS = { '': 'Not checked', asking: 'Asking the network', same: 'Matches', other: 'Does not match', silent: 'No answer' };
let rows: Row[] = [], pages: Sheet[] = [], changed: number | null = null;
const of = (p: Sheet) => rows.filter((r) => r.page === p.id);

function draw() {
  const box = $('pages'), open = new Set([...box.querySelectorAll('details[open]')].map((d) => (d as HTMLElement).dataset.id));
  box.replaceChildren(...pages.map((p) => {
    const d = node('details') as HTMLDetailsElement, s = node('summary'), list = of(p), t = node('table'), body = node('tbody'); d.dataset.id = String(p.id); d.open = open.has(String(p.id));
    s.append(node('b', '', `Page ${p.id}`), node('span', 'when', `${day.format(new Date(p.sealed))} UTC`), node('span', 'n', `${p.n} ${p.n === 1 ? 'receipt' : 'receipts'}`), node('span', 'state ' + p.state, WORDS[p.state]));
    t.innerHTML = '<thead><tr><th>No.</th><th>Worker</th><th>Price</th><th>Returned</th><th>Took</th><th></th></tr></thead>';
    for (const r of list) {
      const tr = node('tr'), c = node('td'), b = node('button', 'lnk', changed === r.no ? 'Put it back' : 'Change price'); b.onclick = () => { changed = changed === r.no ? null : r.no; for (const x of pages) if (x.id === p.id) x.state = ''; draw(); void check([p]); };
      tr.append(node('td', '', String(r.no)), node('td', '', r.worker), node('td', changed === r.no ? 'fake' : '', usd(changed === r.no ? r.paid + 10_000 : r.paid)), node('td', '', r.back ? usd(r.back) : ''), node('td', '', `${r.to - r.from} s`)); c.append(b); tr.append(c); body.append(tr);
    }
    t.append(body); const a = node('a', 'lnk', 'See the transaction') as HTMLAnchorElement; a.href = `${SCAN}/tx/${p.tx}`; a.target = '_blank'; a.rel = 'noopener';
    const wrap = node('div', 'in'); wrap.append(t, a); d.append(s, wrap); return d;
  }));
}
/** Now and then one of the nodes behind the address refuses a browser. The next one answers. */
async function ask(body: string, left = 5): Promise<{ result?: `0x${string}` }> {
  try { return await fetch(NODE, { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(15_000) }).then((x) => x.json()); }
  catch (e) { if (!left) throw e; await new Promise((f) => setTimeout(f, 400)); return ask(body, left - 1); }
}
async function check(which: Sheet[]) {
  which.forEach((p) => { p.state = 'asking'; }); draw();
  for (const p of which) {
    try {
      const data = encodeFunctionData({ abi: ABI, functionName: 'page', args: [BigInt(p.id)] });
      const r = await ask(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: BOOK, data }, 'latest'] }));
      if (!r.result) throw new Error('No answer');
      const there = decodeFunctionResult({ abi: ABI, functionName: 'page', data: r.result }) as { root: string; count: number };
      const mine = rowsOf(of(p).map((x) => leafOf(changed === x.no ? { ...x, paid: x.paid + 10_000 } : x))).at(-1)![0];
      p.state = there.root === mine && there.count === p.n ? 'same' : 'other';
    } catch { p.state = 'silent'; }
    draw();
  }
  const bad = pages.filter((p) => p.state === 'other').length, dumb = pages.filter((p) => p.state === 'silent').length, good = pages.filter((p) => p.state === 'same').length;
  $('say').textContent = bad ? (changed !== null ? 'One cent more on one receipt, and the page no longer matches.' : `${bad} of ${pages.length} pages do not match the network.`) : dumb ? 'The network did not answer for every page. Try again in a moment.' : good === pages.length ? `All ${good} pages match what is on Robinhood Chain.` : '';
}
async function start() {
  try {
    const [a, b] = await Promise.all(['data/receipts.csv', 'data/pages.csv'].map((f) => fetch(new URL(f, at)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })));
    rows = table(a).map((r) => ({ no: +r.no, worker: r.worker, paid: +r.paid, back: +r.back, from: +r.from, to: +r.to, mark: r.mark as `0x${string}`, page: +r.page }));
    pages = table(b).map((p) => ({ id: +p.page, root: p.root, sealed: p.sealed_at, tx: p.transaction, n: +p.receipts, state: '' as const })).reverse();
    $('n').textContent = String(rows.length); $('p').textContent = String(pages.length); $('u').textContent = usd(rows.reduce((s, r) => s + r.paid - r.back, 0)); $('b').textContent = usd(rows.reduce((s, r) => s + r.back, 0));
    const go = $('go') as HTMLButtonElement; go.disabled = false; go.onclick = async () => { go.disabled = true; await check(pages); go.disabled = false; }; draw();
  } catch { $('say').textContent = 'The dataset could not be read right now. Load the page again in a moment.'; }
}
void start();
