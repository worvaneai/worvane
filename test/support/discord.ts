import { generateKeyPairSync, sign } from 'node:crypto';

/** Plays Discord: signs what it sends, checks the address the way Discord does, and refuses what Discord would refuse. */
const pair = generateKeyPairSync('ed25519');
export const APP = '900000000000000001';
export const discord = { sent: [] as { where: string; to: string; c: any }[], commands: [] as any[], config: {} as any, open: true, files: {} as Record<string, Buffer>, calls: 0, post: undefined as undefined | ((r: Request) => Promise<Response>) };
const chats = new Map<string, string>();
const first = new Map<string, number>();
const no = (status: number, code: number, message: string) => Response.json({ code, message }, { status });
const check = (c: any) => {
  for (const e of c.embeds ?? []) if (!e.description || e.description.length > 4096) return no(400, 50035, 'Invalid Form Body: description');
  for (const r of c.components ?? []) for (const b of r.components) if (!b.label || b.label.length > 80 || (b.style === 5 ? !/^https?:/.test(b.url) || b.url.length > 512 || b.custom_id : !b.custom_id || b.custom_id.length > 100)) return no(400, 50035, 'Invalid Form Body: button');
  if (!c.allowed_mentions || c.allowed_mentions.parse.length) return no(400, 1, 'This message could call out to people');
};
export const signed = (o: object | string, at = Math.floor(Date.now() / 1000), key = pair.privateKey) => {
  const body = typeof o === 'string' ? o : JSON.stringify(o);
  return new Request('https://worvane.test/api/discord', { method: 'POST', body, headers: { 'content-type': 'application/json', 'x-signature-timestamp': String(at), 'x-signature-ed25519': sign(null, Buffer.from(at + body), key).toString('hex') } });
};
export const otherKey = generateKeyPairSync('ed25519').privateKey;
let n = 0;
export const command = (who: string, name: string, options: Record<string, string> = {}, x: { context?: number; file?: { filename: string; size: number; url: string } } = {}) => {
  const token = 'tok' + ++n;
  if (x.file) options = { ...options, file: 'f1' };
  return { token, req: signed({ type: 2, id: String(n), application_id: APP, token, context: x.context ?? 1, ...((x.context ?? 1) ? { user: { id: who } } : { member: { user: { id: who } } }), data: { type: 1, name, options: Object.entries(options).map(([name, value]) => ({ type: 3, name, value })), ...(x.file && { resolved: { attachments: { f1: x.file } } }) } }) };
};
export const press = (who: string, custom_id: string, message: any) => ({ token: 'tok' + ++n, req: signed({ type: 3, id: String(n), application_id: APP, token: 'tok' + n, context: 1, user: { id: who }, message, data: { component_type: 2, custom_id } }) });
/** What is under a command now: the last change of it, then what was added. */
export const under = (token: string) => [discord.sent.filter((s) => s.where === 'answer' && s.to === token).at(-1)?.c, ...discord.sent.filter((s) => s.where === 'more' && s.to === token).map((s) => s.c)].filter(Boolean);
export const dms = (who: string) => discord.sent.filter((s) => s.where === 'dm' && s.to === who).map((s) => s.c);

export async function api(u: string, o: any = {}): Promise<Response | undefined> {
  if (/^https:\/\/cdn\.discordapp\.com\//.test(u)) { const f = discord.files[new URL(u).pathname]; return f ? new Response(new Uint8Array(f)) : new Response(null, { status: 404 }); }
  if (!u.startsWith('https://discord.com/api/v10')) return;
  discord.calls++;
  const p = u.slice(27), c = o.body && JSON.parse(o.body), m = o.method;
  if (p.startsWith('/webhooks/')) {
    const [, , app, token, , orig] = p.split('/');
    if (app !== APP || o.headers.authorization) return no(401, 0, 'Unauthorized');
    const bad = check(c); if (bad) return bad;
    if (!orig) { const k = (first.get(token) ?? 0) + 1; first.set(token, k); if (k > 5) return no(400, 40094, 'Too many follow-ups'); }
    discord.sent.push({ where: orig ? 'answer' : 'more', to: token, c }); return Response.json({ id: '1' });
  }
  if (o.headers.authorization !== 'Bot dc-token') return no(401, 0, 'Unauthorized');
  if (m === 'GET' && p === '/applications/@me') return Response.json({ id: APP, name: 'Worvane', verify_key: pair.publicKey.export({ format: 'jwk' }).x && Buffer.from(pair.publicKey.export({ format: 'jwk' }).x!, 'base64url').toString('hex') });
  if (m === 'PATCH' && p === '/applications/@me') {
    const good = await discord.post!(signed({ type: 1 })), bad = await discord.post!(signed({ type: 1 }, undefined, otherKey));
    if (good.status !== 200 || (await good.json()).type !== 1 || bad.status !== 401) return no(400, 50035, 'The interactions endpoint url could not be verified.');
    discord.config = c; return Response.json({});
  }
  if (m === 'PUT' && p === `/applications/${APP}/commands`) { for (const x of c) if (!/^[-_a-z0-9]{1,32}$/.test(x.name) || !x.description || x.description.length > 100 || (x.options ?? []).some((y: any) => !y.description || y.description.length > 100)) return no(400, 50035, 'Invalid command'); discord.commands = c; return Response.json(c); }
  if (p === '/users/@me/channels') { chats.set('ch' + c.recipient_id, c.recipient_id); return Response.json({ id: 'ch' + c.recipient_id }); }
  const ch = p.match(/^\/channels\/(ch\d+)\/messages$/)?.[1];
  if (ch) { if (!discord.open) return no(403, 50007, 'Cannot send messages to this user'); const bad = check(c); if (bad) return bad; discord.sent.push({ where: 'dm', to: chats.get(ch)!, c }); return Response.json({ id: '2' }); }
  return no(404, 0, 'Not Found ' + p);
}
