import { tool, type ToolSet } from 'ai';
import { z } from 'zod';
import { plain } from '../../worker/monitor';
import { ownsWorvane } from '../core/alarm';
import { q, tx, type Row } from '../core/db';
import { googleApps } from '../core/setup';
import { Say } from '../core/http';
import { lock, unlock } from '../core/secret';

type Provider = 'google' | 'notion' | 'github';
type Call = (url: string, o?: { method?: string; json?: unknown }) => Promise<any>;
/** Puts an action in front of the user. It runs only after they approve it, with exactly these values. */
export type Propose = (app: string, action: string, args: any, summary: string) => Promise<string>;
interface App {
  name: string;
  icon: string;
  provider: Provider;
  scope: string;
  can: string;
  tools(call: Call, propose: Propose): ToolSet;
  /** Things that change something outside Worvane. */
  actions: Record<string, (call: Call, args: any) => Promise<string>>;
}
interface Grant {
  access: string;
  refresh?: string;
  until?: number;
}

const PROVIDERS: Record<Provider, { auth: string; token: string; id: string; secret: string; extra?: Record<string, string> }> = {
  google: { auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', id: 'GOOGLE_CLIENT_ID', secret: 'GOOGLE_CLIENT_SECRET', extra: { access_type: 'offline', prompt: 'consent' } },
  notion: { auth: 'https://api.notion.com/v1/oauth/authorize', token: 'https://api.notion.com/v1/oauth/token', id: 'NOTION_CLIENT_ID', secret: 'NOTION_CLIENT_SECRET', extra: { owner: 'user' } },
  github: { auth: 'https://github.com/login/oauth/authorize', token: 'https://github.com/login/oauth/access_token', id: 'GITHUB_CLIENT_ID', secret: 'GITHUB_CLIENT_SECRET' },
};
export const providerReady = (p: Provider) => !!(process.env[PROVIDERS[p].id] && process.env[PROVIDERS[p].secret]);

const one = (s: unknown, most = 300) => String(s ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, most);
const G = 'https://gmail.googleapis.com/gmail/v1/users/me';
const CAL = 'https://www.googleapis.com/calendar/v3/calendars/primary';
const sheetId = (s: string) => {
  const m = s.match(/\/d\/([\w-]{20,})/) ?? s.match(/^([\w-]{20,})$/);
  if (!m) throw new Error('Ask the user for the link of the sheet.');
  return m[1];
};
const sheetUrl = (link: string, range: string, more = '') => `https://sheets.googleapis.com/v4/spreadsheets/${sheetId(link)}/values/${encodeURIComponent(range)}${more}`;
const repoOf = (s: string) => {
  const m = s.replace(/^https?:\/\/github\.com\//, '').match(/^([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:\/|$)/);
  if (!m) throw new Error('Give the repository as owner/name.');
  return `https://api.github.com/repos/${m[1]}/${m[2]}`;
};
const pathOf = (s: string) => s.split('/').filter((x) => x && x !== '..' && x !== '.').map(encodeURIComponent).join('/');

/** Finds the readable text of an email. */
export function mailText(p: any): string {
  const all: { type: string; text: string }[] = [];
  const walk = (x: any) => {
    if (x?.body?.data && /^text\/(plain|html)/.test(x.mimeType)) all.push({ type: x.mimeType, text: Buffer.from(x.body.data, 'base64url').toString('utf8') });
    x?.parts?.forEach(walk);
  };
  walk(p);
  const t = all.find((x) => x.type.startsWith('text/plain'));
  return t ? t.text : all.length ? plain(all[0].text) : '';
}
const head = (m: any, n: string) => m.payload?.headers?.find((h: any) => h.name.toLowerCase() === n)?.value ?? '';
/** A raw email. Line breaks are taken out of the headers, so a value cannot add headers of its own. */
export function mime(a: { to: string; subject: string; text: string; replyTo?: string }) {
  const word = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s).toString('base64')}?=`);
  const h = [`To: ${one(a.to)}`, `Subject: ${word(one(a.subject, 200))}`, ...(a.replyTo ? [`In-Reply-To: ${one(a.replyTo)}`, `References: ${one(a.replyTo)}`] : []), 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64'];
  return Buffer.from(h.join('\r\n') + '\r\n\r\n' + Buffer.from(a.text).toString('base64').replace(/.{76}/g, '$&\r\n')).toString('base64url');
}
/** A reply goes in the same thread as the email it answers. */
async function letter(call: Call, a: any) {
  if (!a.reply_to) return { raw: mime(a) };
  const m = await call(`${G}/messages/${encodeURIComponent(a.reply_to)}?format=metadata&metadataHeaders=Message-ID`);
  return { raw: mime({ ...a, replyTo: head(m, 'message-id') }), threadId: m.threadId };
}
const Mail = z.object({ to: z.string(), subject: z.string(), text: z.string(), reply_to: z.string().optional().describe('The id of the email this answers.') });

export const APPS: Record<string, App> = {
  gmail: {
    name: 'Gmail', icon: 'gmail', provider: 'google', scope: 'https://www.googleapis.com/auth/gmail.modify', can: 'Can read, file and draft',
    tools: (call, propose) => ({
      mail_search: tool({
        description: 'Find emails with a Gmail search, such as "is:unread newer_than:7d". Returns sender, subject, date and the first words.',
        inputSchema: z.object({ query: z.string(), most: z.number().optional() }),
        execute: async ({ query, most }) => {
          const l = await call(`${G}/messages?maxResults=${Math.min(25, Math.max(1, Math.round(most ?? 15)))}&q=${encodeURIComponent(query)}`);
          const all = await Promise.all((l.messages ?? []).map((m: any) => call(`${G}/messages/${m.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`)));
          return all.map((m) => `id ${m.id}\nFrom: ${head(m, 'from')}\nSubject: ${head(m, 'subject')}\nDate: ${head(m, 'date')}\n${plain(m.snippet ?? '')}`).join('\n\n') || 'No emails match.';
        },
      }),
      mail_read: tool({ description: 'Read one email in full.', inputSchema: z.object({ id: z.string() }), execute: async ({ id }) => { const m = await call(`${G}/messages/${encodeURIComponent(id)}?format=full`); return `From: ${head(m, 'from')}\nTo: ${head(m, 'to')}\nSubject: ${head(m, 'subject')}\nDate: ${head(m, 'date')}\n\n${mailText(m.payload).slice(0, 7000)}`; } }),
      mail_file: tool({ description: 'Take emails out of the inbox. They stay in All Mail. Only when the user asked for the inbox to be sorted or cleaned.', inputSchema: z.object({ ids: z.array(z.string()).max(50), label: z.string().describe('A few words on what these emails are.') }), execute: async ({ ids }) => { await call(`${G}/messages/batchModify`, { method: 'POST', json: { ids, removeLabelIds: ['INBOX'] } }); return `${ids.length} emails filed. They are in All Mail.`; } }),
      mail_draft: tool({ description: 'Save a draft in Gmail. It is not sent.', inputSchema: Mail, execute: async (a) => { await call(`${G}/drafts`, { method: 'POST', json: { message: await letter(call, a) } }); return 'The draft is saved in Gmail. It has not been sent.'; } }),
      mail_send: tool({ description: 'Ask the user to approve sending an email.', inputSchema: Mail, execute: (a) => propose('gmail', 'send', a, `Send this email to ${one(a.to, 120)}?`) }),
    }),
    actions: { send: async (call, a) => { await call(`${G}/messages/send`, { method: 'POST', json: await letter(call, a) }); return `Sent to ${one(a.to, 120)}.`; } },
  },
  calendar: {
    name: 'Calendar', icon: 'googlecalendar', provider: 'google', scope: 'https://www.googleapis.com/auth/calendar.events', can: 'Can read and suggest times',
    tools: (call, propose) => ({
      calendar_list: tool({ description: 'List events between two moments, given as RFC 3339 with a time zone offset.', inputSchema: z.object({ from: z.string(), to: z.string() }), execute: async ({ from, to }) => { const l = await call(`${CAL}/events?singleEvents=true&orderBy=startTime&maxResults=80&timeMin=${encodeURIComponent(from)}&timeMax=${encodeURIComponent(to)}`); return `Time zone: ${l.timeZone}\n` + ((l.items ?? []).map((e: any) => `${e.start?.dateTime ?? e.start?.date} to ${e.end?.dateTime ?? e.end?.date}: ${e.summary ?? 'Busy'}${e.location ? ` (${e.location})` : ''}`).join('\n') || 'No events.'); } }),
      calendar_add: tool({ description: 'Ask the user to approve a new event. Guests get an invitation.', inputSchema: z.object({ title: z.string(), from: z.string().describe('RFC 3339 with offset'), to: z.string(), guests: z.array(z.string()).optional(), place: z.string().optional(), text: z.string().optional() }), execute: (a) => propose('calendar', 'add', a, `Add "${one(a.title, 100)}" to your calendar${a.guests?.length ? ' and invite ' + one(a.guests.join(', '), 120) : ''}?`) }),
    }),
    actions: { add: async (call, a) => { await call(`${CAL}/events?sendUpdates=${a.guests?.length ? 'all' : 'none'}`, { method: 'POST', json: { summary: a.title, location: a.place, description: a.text, start: { dateTime: a.from }, end: { dateTime: a.to }, attendees: a.guests?.map((email: string) => ({ email })) } }); return `"${one(a.title, 100)}" is in your calendar.`; } },
  },
  sheets: {
    name: 'Sheets', icon: 'googlesheets', provider: 'google', scope: 'https://www.googleapis.com/auth/spreadsheets', can: 'Can read, and edit when you approve',
    tools: (call, propose) => ({
      sheet_read: tool({ description: 'Read a range of a Google Sheet, such as "Sheet1!A1:H200". Leave the range empty to see the tabs.', inputSchema: z.object({ link: z.string(), range: z.string().optional() }), execute: async ({ link, range }) => { if (!range) { const s = await call(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId(link)}?fields=properties.title,sheets.properties`); return `${s.properties.title}\n` + s.sheets.map((x: any) => `${x.properties.title}: ${x.properties.gridProperties?.rowCount} rows, ${x.properties.gridProperties?.columnCount} columns`).join('\n'); } const r = await call(sheetUrl(link, range)); return (r.values ?? []).map((x: any[]) => x.join('\t')).join('\n').slice(0, 20_000) || 'That range is empty.'; } }),
      sheet_write: tool({ description: 'Ask the user to approve writing rows into a Google Sheet. "add" puts them under the last row, "replace" writes over the range.', inputSchema: z.object({ link: z.string(), range: z.string(), rows: z.array(z.array(z.union([z.string(), z.number()]))).max(200), how: z.enum(['add', 'replace']) }), execute: (a) => (sheetId(a.link), propose('sheets', 'write', a, a.how === 'add' ? `Add ${a.rows.length} rows to your sheet?` : `Write over ${one(a.range, 60)} in your sheet?`)) }),
    }),
    actions: { write: async (call, a) => { await call(a.how === 'add' ? sheetUrl(a.link, a.range, ':append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS') : sheetUrl(a.link, a.range, '?valueInputOption=USER_ENTERED'), { method: a.how === 'add' ? 'POST' : 'PUT', json: { values: a.rows } }); return `${a.rows.length} rows are in your sheet.`; } },
  },
  notion: {
    name: 'Notion', icon: 'notion', provider: 'notion', scope: '', can: 'Can read, and add pages when you approve',
    tools: (call, propose) => ({
      notion_search: tool({ description: 'Find pages in Notion by title.', inputSchema: z.object({ query: z.string() }), execute: async ({ query }) => { const r = await call('https://api.notion.com/v1/search', { method: 'POST', json: { query, page_size: 15 } }); const title = (p: any) => Object.values<any>(p.properties ?? {}).find((x) => x.type === 'title')?.title?.map((t: any) => t.plain_text).join('') ?? p.title?.map((t: any) => t.plain_text).join('') ?? 'Untitled'; return (r.results ?? []).map((p: any) => `id ${p.id} (${p.object}): ${title(p)}`).join('\n') || 'No pages match. The user chooses which pages Worvane may see in Notion.'; } }),
      notion_read: tool({ description: 'Read a Notion page.', inputSchema: z.object({ id: z.string() }), execute: async ({ id }) => { const r = await call(`https://api.notion.com/v1/blocks/${encodeURIComponent(id)}/children?page_size=100`); return (r.results ?? []).map((b: any) => (b[b.type]?.rich_text ?? []).map((t: any) => t.plain_text).join('')).filter(Boolean).join('\n').slice(0, 12_000) || 'The page has no text.'; } }),
      notion_page: tool({ description: 'Ask the user to approve a new page under an existing one.', inputSchema: z.object({ parent: z.string().describe('The id of the page it goes under.'), title: z.string(), text: z.string() }), execute: (a) => propose('notion', 'page', a, `Add the page "${one(a.title, 100)}" to Notion?`) }),
    }),
    actions: { page: async (call, a) => { const rich = (s: string) => [{ type: 'text', text: { content: s.slice(0, 2000) } }]; await call('https://api.notion.com/v1/pages', { method: 'POST', json: { parent: { page_id: a.parent }, properties: { title: { title: rich(a.title) } }, children: String(a.text).split(/\n+/).filter((l) => l.trim()).slice(0, 100).map((l) => { const h = l.match(/^#{1,3}\s+(.*)/), li = l.match(/^\s*[-*]\s+(.*)/); const type = h ? 'heading_2' : li ? 'bulleted_list_item' : 'paragraph'; return { object: 'block', type, [type]: { rich_text: rich((h ?? li)?.[1] ?? l) } }; }) } }); return `"${one(a.title, 100)}" is in Notion.`; } },
  },
  github: {
    name: 'GitHub', icon: 'github', provider: 'github', scope: 'repo', can: 'Can read, and open issues and pull requests when you approve',
    tools: (call, propose) => ({
      github_list: tool({ description: 'List open issues or pull requests of a repository.', inputSchema: z.object({ repo: z.string(), what: z.enum(['issues', 'pulls']) }), execute: async ({ repo, what }) => (await call(`${repoOf(repo)}/${what}?state=open&per_page=30`)).filter((x: any) => what === 'pulls' || !x.pull_request).map((x: any) => `#${x.number} ${x.title} (${x.user?.login}, ${x.updated_at})\n${one(x.body, 300)}`).join('\n\n') || 'None are open.' }),
      github_read: tool({ description: 'Read a file, or list a folder, of a repository.', inputSchema: z.object({ repo: z.string(), path: z.string() }), execute: async ({ repo, path }) => { const r = await call(`${repoOf(repo)}/contents/${pathOf(path)}`); return Array.isArray(r) ? r.map((x: any) => `${x.type} ${x.path}`).join('\n') : Buffer.from(r.content ?? '', 'base64').toString('utf8').slice(0, 16_000); } }),
      github_issue: tool({ description: 'Ask the user to approve a new issue.', inputSchema: z.object({ repo: z.string(), title: z.string(), text: z.string() }), execute: (a) => (repoOf(a.repo), propose('github', 'issue', a, `Open the issue "${one(a.title, 100)}" in ${one(a.repo, 80)}?`)) }),
      github_pr: tool({ description: 'Ask the user to approve a pull request. Give every changed file in full.', inputSchema: z.object({ repo: z.string(), title: z.string(), text: z.string(), files: z.array(z.object({ path: z.string(), content: z.string() })).min(1).max(10) }), execute: (a) => (repoOf(a.repo), propose('github', 'pr', a, `Open the pull request "${one(a.title, 100)}" in ${one(a.repo, 80)}?`)) }),
    }),
    actions: {
      issue: async (call, a) => `Opened ${(await call(`${repoOf(a.repo)}/issues`, { method: 'POST', json: { title: a.title, body: a.text } })).html_url}`,
      pr: async (call, a) => {
        const r = repoOf(a.repo);
        const { default_branch: base } = await call(r);
        const { object } = await call(`${r}/git/ref/heads/${encodeURIComponent(base)}`);
        const branch = `worvane/${one(a.title, 40).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'change'}-${Date.now().toString(36)}`;
        await call(`${r}/git/refs`, { method: 'POST', json: { ref: 'refs/heads/' + branch, sha: object.sha } });
        for (const f of a.files) {
          const had = await call(`${r}/contents/${pathOf(f.path)}?ref=${encodeURIComponent(branch)}`).catch(() => undefined);
          await call(`${r}/contents/${pathOf(f.path)}`, { method: 'PUT', json: { message: a.title, content: Buffer.from(f.content).toString('base64'), branch, sha: had?.sha } });
        }
        return `Opened ${(await call(`${r}/pulls`, { method: 'POST', json: { title: a.title, body: a.text, head: branch, base } })).html_url}`;
      },
    },
  },
};

/* Connecting */

const back = (origin: string) => origin + '/api/connect/back';
export function authUrl(provider: Provider, scope: string, state: string, origin: string) {
  if (!providerReady(provider)) throw new Say('This app cannot be connected yet.', 503);
  const p = PROVIDERS[provider];
  return p.auth + '?' + new URLSearchParams({ client_id: process.env[p.id]!, redirect_uri: back(origin), response_type: 'code', state, ...(scope && { scope }), ...p.extra });
}
async function token(provider: Provider, fields: Record<string, string>): Promise<any> {
  const p = PROVIDERS[provider];
  const id = process.env[p.id]!, secret = process.env[p.secret]!;
  const r = await fetch(p.token, provider === 'notion'
    ? { method: 'POST', headers: { authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64'), 'content-type': 'application/json' }, body: JSON.stringify(fields), signal: AbortSignal.timeout(15_000) }
    : { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...fields, client_id: id, client_secret: secret }), signal: AbortSignal.timeout(15_000) });
  const b: any = await r.json().catch(() => ({}));
  if (!r.ok || !b.access_token) throw new Say('The app did not confirm the connection. Please try again.', 502);
  return b;
}
export const exchange = (provider: Provider, code: string, origin: string) => token(provider, { grant_type: 'authorization_code', code, redirect_uri: back(origin) });

export async function saveApp(userId: string, id: string, b: any) {
  const app = APPS[id];
  if (app.provider === 'google' && !String(b.scope ?? '').split(' ').includes(app.scope)) throw new Say(`${app.name} was not allowed in the last step, so it is not connected.`);
  const g: Grant = { access: b.access_token, refresh: b.refresh_token, until: b.expires_in ? Date.now() + b.expires_in * 1000 : undefined };
  const bare = callWith(app.provider, async () => g.access);
  const label = b.workspace_name ?? (app.provider === 'google' ? (await bare('https://openidconnect.googleapis.com/v1/userinfo').catch(() => ({}))).email : app.provider === 'github' ? (await bare('https://api.github.com/user').catch(() => ({}))).login : '');
  await q('insert into apps (user_id, app, label, secret) values ($1, $2, $3, $4) on conflict (user_id, app) do update set label = excluded.label, secret = excluded.secret, is_on = true', [userId, id, one(label, 120), lock(g)]);
}

const callWith = (provider: Provider, access: () => Promise<string>): Call => async (url, o = {}) => {
  const r = await fetch(url, {
    method: o.method ?? 'GET',
    headers: { authorization: 'Bearer ' + (await access()), accept: 'application/json', 'user-agent': 'Worvane', ...(provider === 'notion' && { 'notion-version': '2022-06-28' }), ...(o.json !== undefined && { 'content-type': 'application/json' }) },
    body: o.json === undefined ? undefined : JSON.stringify(o.json),
    signal: AbortSignal.timeout(25_000),
  });
  const b: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`The app answered ${r.status}: ${one(b.error?.message ?? b.message ?? '', 200)}`);
  return b;
};
const fresh = (g: Grant) => !g.until || g.until > Date.now() + 60_000;
/** Calls an app for its owner, and renews the access when it ran out. */
function callFor(row: Row): Call {
  const p = APPS[row.app].provider;
  let g = unlock<Grant>(row.secret);
  let renewing: Promise<string> | undefined;
  return callWith(p, async () => {
    if (fresh(g)) return g.access;
    if (!g.refresh) throw new Error(`${APPS[row.app].name} has to be connected again.`);
    // A key for renewing works once. The row stays locked meanwhile, so a second task waits and takes the new one.
    return (renewing ??= tx(async (t) => {
      const [now] = await t('select secret from apps where user_id = $1 and app = $2 for update', [row.user_id, row.app]);
      if (!now) throw new Error(`${APPS[row.app].name} is no longer connected.`);
      g = unlock<Grant>(now.secret);
      if (fresh(g)) return g.access;
      const b = await token(p, { grant_type: 'refresh_token', refresh_token: g.refresh! }).catch(() => { throw new Error(`${APPS[row.app].name} did not renew the access. If it happens again, connect it once more on the Apps page.`); });
      g = { access: b.access_token, refresh: b.refresh_token ?? g.refresh, until: b.expires_in ? Date.now() + b.expires_in * 1000 : p === 'google' ? Date.now() + 3_600_000 : undefined };
      await t('update apps set secret = $3 where user_id = $1 and app = $2', [row.user_id, row.app, lock(g)]);
      return g.access;
    }).finally(() => { renewing = undefined; }));
  });
}
/** The tools of the apps that are connected, switched on and allowed for this worker. */
export async function appTools(userId: string, allowed: string[], propose: Propose) {
  const rows = allowed.length ? await q('select * from apps where user_id = $1 and is_on and app = any($2::text[])', [userId, allowed]) : [];
  return { names: rows.map((r) => APPS[r.app].name), tools: Object.assign({}, ...rows.map((r) => APPS[r.app].tools(callFor(r), propose))) as ToolSet };
}
/** Carries out an approved action. The app has to be on at this very moment. */
export async function doAction(userId: string, app: string, action: string, args: any) {
  const [row] = await q('select * from apps where user_id = $1 and app = $2 and is_on', [userId, app]);
  if (!row) throw new Say(`${APPS[app]?.name ?? 'The app'} is switched off, so nothing was done.`);
  return APPS[app].actions[action](callFor(row), args);
}
/** Google apps open one by one, because Google checks each of them first. Until then the owner alone can try them. */
export async function appOpen(id: string, userId: string) {
  const p = APPS[id].provider;
  return providerReady(p) && (p !== 'google' || googleApps().includes(id) || (await ownsWorvane(userId)));
}
export const appList = async (userId: string) => {
  const boss = await ownsWorvane(userId);
  const rows = await q('select app, label, is_on from apps where user_id = $1', [userId]);
  return Object.entries(APPS).map(([id, a]) => { const r = rows.find((x) => x.app === id); return { id, name: a.name, icon: a.icon, can: a.can, ready: providerReady(a.provider) && (a.provider !== 'google' || boss || googleApps().includes(id)), connected: !!r, on: !!r?.is_on, label: r?.label ?? '' }; });
};
