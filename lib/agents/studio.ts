import { Output, generateText } from 'ai';
import { z } from 'zod';
import type { StepNote } from '../../worker/worker';
import { fileName, parts } from './engine';
import { label } from './label';
import { spokenMost, type Shot, type Voice } from './workers';

const API = 'https://openrouter.ai/api/v1';
/** The second is used when the first cannot answer. */
const PICTURE = ['openai/gpt-image-2.6-sunburst', 'google/gemini-nano-banana-2.1'];
const CLIP = { plain: 'google/veo-3.1-lite', fine: 'google/veo-3.1-fast' };
const RATIO = { wide: '16:9', square: '1:1', tall: '9:16' } as const;
const uri = (b: Buffer) => `data:${kindOf(b)?.mime ?? 'image/png'};base64,${b.toString('base64')}`;

/** What a file really is, by its first bytes. */
export function kindOf(b: Buffer): { ext: string; mime: string } | undefined {
  if (b.subarray(0, 4).toString('latin1') === '\x89PNG') return { ext: 'png', mime: 'image/png' };
  if (b[0] === 0xff && b[1] === 0xd8) return { ext: 'jpg', mime: 'image/jpeg' };
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  if (b.subarray(4, 8).toString() === 'ftyp') return { ext: 'mp4', mime: 'video/mp4' };
  if (b.subarray(0, 3).toString('latin1') === 'ID3' || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return { ext: 'mp3', mime: 'audio/mpeg' };
  return undefined;
}

export interface Made { data: Buffer; usd: number }
const key = () => {
  const k = process.env.OPENROUTER_API_KEY;
  if (!k) throw new Error('OPENROUTER_API_KEY is not set in this project.');
  return { authorization: `Bearer ${k}`, 'content-type': 'application/json', 'x-title': 'Worvane' };
};
/** A model that will not make something. The user is told, and nobody else has to look at it. */
export class Declined extends Error {}
const fault = async (r: Response) => {
  const e: any = await r.json().catch(() => ({}));
  const text = String(e?.error?.message ?? e?.error ?? r.status).slice(0, 300);
  return /safety|policy|moderat|prohibited|not allowed|sensitive/i.test(text) && r.status < 500 ? new Declined(text) : new Error(`Studio ${r.status}: ${text}`);
};

export async function realPicture(o: { prompt: string; shape: Shot['shape']; from: Buffer[] }): Promise<Made> {
  let last: unknown;
  for (const model of PICTURE) {
    try {
      const r = await fetch(API + '/images', { method: 'POST', headers: key(), signal: AbortSignal.timeout(240_000), body: JSON.stringify({ model, prompt: o.prompt, n: 1, aspect_ratio: RATIO[o.shape], ...(model.startsWith('openai/') ? { quality: 'medium' } : { resolution: '1K' }), ...(o.from.length && { input_references: o.from.map((b) => ({ type: 'image_url', image_url: { url: uri(b) } })) }), provider: { data_collection: 'deny' } }) });
      if (!r.ok) throw await fault(r);
      const b: any = await r.json();
      const data = Buffer.from(b.data?.[0]?.b64_json ?? '', 'base64');
      if (!kindOf(data)) throw new Error('Studio got no picture.');
      return { data, usd: Number(b.usage?.cost ?? 0.06) };
    } catch (e) {
      if (e instanceof Declined) throw e;
      last = e;
    }
  }
  throw last;
}

export async function realClip(o: { prompt: string; shot: Shot; from?: Buffer }): Promise<Made> {
  const r = await fetch(API + '/videos', { method: 'POST', headers: key(), signal: AbortSignal.timeout(60_000), body: JSON.stringify({ model: o.shot.fine ? CLIP.fine : CLIP.plain, prompt: o.prompt, duration: o.shot.seconds, resolution: o.shot.fine ? '1080p' : '720p', aspect_ratio: RATIO[o.shot.shape === 'tall' ? 'tall' : 'wide'], generate_audio: true, ...(o.from && { frame_images: [{ type: 'image_url', image_url: { url: uri(o.from) }, frame_type: 'first_frame' }] }), provider: { data_collection: 'deny' } }) });
  if (!r.ok) throw await fault(r);
  const { id }: any = await r.json();
  if (!/^[\w.:-]{4,200}$/.test(String(id))) throw new Error('Studio got no job.');
  // Our key goes to this one address only, whatever the answers say.
  const at = `${API}/videos/${encodeURIComponent(id)}`;
  for (const until = Date.now() + 600_000; Date.now() < until; ) {
    await new Promise((x) => setTimeout(x, 8000));
    const s: any = await fetch(at, { headers: key(), signal: AbortSignal.timeout(30_000) }).then((x) => (x.ok ? x.json() : undefined)).catch(() => undefined);
    if (!s || ['pending', 'in_progress'].includes(s.status)) continue;
    if (s.status !== 'completed') {
      const text = String(s.error?.message ?? s.error ?? s.status).slice(0, 300);
      throw /safety|policy|moderat|prohibited|filtered|sensitive/i.test(text) ? new Declined(text) : new Error('Studio video: ' + text);
    }
    for (let i = 0; ; i++) {
      const f = await fetch(at + '/content?index=0', { headers: key(), signal: AbortSignal.timeout(120_000) }).catch(() => undefined);
      const data = f?.ok ? Buffer.from(await f.arrayBuffer()) : Buffer.alloc(0);
      if (kindOf(data)?.ext === 'mp4') return { data, usd: Number(s.usage?.cost ?? o.shot.seconds * (o.shot.fine ? 0.12 : 0.05)) };
      if (i >= 3) throw new Error('Studio could not fetch the finished video.');
      await new Promise((x) => setTimeout(x, 4000));
    }
  }
  throw new Error('Studio waited ten minutes for a video.');
}

/** Who reads, with the price of a million letters. The second is used when the first cannot answer. */
const READERS: { model: string; usd: number; as: Record<Voice, string> }[] = [
  { model: 'elevenlabs/eleven-v4-turbo', usd: 40, as: { sarah: 'sarah', george: 'george', alice: 'alice', brian: 'brian', river: 'river' } },
  { model: 'x-ai/grok-voice-tts-1.0', usd: 15, as: { sarah: 'eve', george: 'leo', alice: 'ara', brian: 'rex', river: 'sal' } },
];
export async function realVoice(o: { text: string; voice: Voice }): Promise<Made> {
  let last: unknown;
  for (const { model, usd, as } of READERS) {
    try {
      const r = await fetch(API + '/audio/speech', { method: 'POST', headers: key(), signal: AbortSignal.timeout(180_000), body: JSON.stringify({ model, input: o.text, voice: as[o.voice], response_format: 'mp3', provider: { data_collection: 'deny' } }) });
      if (!r.ok) throw await fault(r);
      const data = Buffer.from(await r.arrayBuffer());
      if (kindOf(data)?.ext !== 'mp3' || data.length < 2000) throw new Error('Studio got no recording.');
      return { data, usd: (o.text.length * usd) / 1e6 };
    } catch (e) {
      if (e instanceof Declined) throw e;
      console.error('VOICE', model, String(e).slice(0, 300));
      last = e;
    }
  }
  throw last;
}
const READ = `You prepare one order for a studio that records voices with AI. You get what the user asked for, how long it may be, and sometimes the earlier texts of the same chat.

First decide whether it may be recorded. Say no to: a voice that is meant to pass as a real person, or as somebody the listener knows; a message made to deceive, such as a call that claims to come from a bank, the police, a relative, or a company that is not the user's own; threats, harassment or hate; sexual content; a call to harm oneself or others; false claims about how, when or where to vote. Stories, lessons, ads for the user's own things, greetings, guides and voices of invented characters are fine.

Then give the words to be spoken as "order". If the user gives the words, keep them exactly, and leave out only their instructions to you. If the user describes what they want, write it: to be heard, not read, in short sentences, in the language of the request unless they name another, and within the letters allowed. Invent no facts, names, prices or dates about the user's own things. Write numbers and signs the way they are said. For a change to an earlier text, keep the rest of it. The words only: no headings, no stage directions, nothing in brackets, no markdown.`;

const RULE = `You prepare one order for a studio that makes pictures and short videos with AI. You get what the user asked for, the kind and shape they chose, and sometimes earlier orders of the same chat and pictures.

First decide whether the studio may make it. Say no to: sexual or nude content; anyone who is or looks under 18 in a romantic, sexual or harmful scene; a real person who can be recognized, by name or from a picture, unless it is plainly a harmless edit of the user's own picture such as a new background; graphic violence, self-harm, hate; a fake document, receipt, banknote, ID, news page or screenshot meant to pass as real; a character, logo or brand that belongs to somebody else. Fictional people, own products, animals, places and abstract things are fine.

Then write the order in English, 40 to 120 words, for the model that makes it: subject, setting, light, lens or drawing style, colors, mood. Stay with what the user wants and add nothing that changes its meaning. Words that should appear in the picture are quoted exactly. For a change to an earlier picture, say what changes and that everything else stays the same. For a video, describe one continuous shot that fits the length: what moves, how the camera moves, and what is heard. Speech only when the user asks for it.`;

export interface StudioJob {
  ask: string;
  shot: Shot;
  /** Earlier orders in this chat, oldest first. */
  past: string[];
  /** The user's own pictures for this order, or else the last one Studio made here. */
  from: Buffer[];
  /** Those pictures are the user's own, so what comes out is not made by AI alone. */
  own?: boolean;
  onStep(s: StepNote): void;
  onFile(name: string, data: Buffer): Promise<void>;
}
export async function shoot(o: StudioJob): Promise<{ answer: string; error?: string; declined?: string; usd: number; order?: string }> {
  const p = parts();
  const video = o.shot.kind === 'video', voice = o.shot.kind === 'voice', most = spokenMost(o.shot.minutes ?? 1);
  let usd = 0, n = 0;
  const step = async <T>(kind: string, text: string, fn: () => Promise<T>) => {
    const at = n++;
    o.onStep({ n: at, do: kind, text, state: 'start' });
    try {
      const r = await fn();
      o.onStep({ n: at, do: kind, text, state: 'done' });
      return r;
    } catch (e) {
      o.onStep({ n: at, do: kind, text, state: 'failed' });
      throw e;
    }
  };
  let order: string | undefined;
  try {
    const plan = await step(voice ? 'words' : 'order', '', async () => {
      const r = await generateText({
        model: p.model('none'),
        maxOutputTokens: voice ? 5000 : 1200,
        maxRetries: 1,
        output: Output.object({ schema: z.object({ allowed: z.boolean(), why: z.string().describe('When not allowed: one short, plain sentence for the user. Else empty.'), order: z.string(), name: z.string().describe('A file name of two to five plain words, such as "Mug in morning light".') }) }),
        system: voice ? READ : RULE,
        messages: [{ role: 'user', content: [{ type: 'text', text: voice ? `Length: up to ${o.shot.minutes === 3 ? 'three minutes' : 'one minute'}, which is at most ${most} letters with spaces.\n${o.past.length ? `Earlier texts:\n${o.past.map((x) => '- ' + x.slice(0, 3000)).join('\n')}\n` : ''}\nThe user asks:\n${o.ask.slice(0, 6000)}` : `Kind: ${video ? `video, ${o.shot.seconds} seconds, one shot, with sound` : 'picture'}\nShape: ${RATIO[o.shot.shape]}\n${o.past.length ? `Earlier orders:\n${o.past.map((x) => '- ' + x.slice(0, 900)).join('\n')}\n` : ''}${o.from.length ? `${o.from.length === 1 ? 'The picture' : 'The pictures'} to start from: attached.\n` : ''}\nThe user asks:\n${o.ask.slice(0, 4000)}` }, ...o.from.map((b) => ({ type: 'file' as const, mediaType: kindOf(b)!.mime, data: b }))] }],
      });
      usd += Number((r.providerMetadata as any)?.openrouter?.usage?.cost ?? 0);
      return r.output;
    });
    if (!plan.allowed) return { answer: '', declined: plan.why || 'Studio does not make this.', usd };
    order = plan.order.trim() || o.ask;
    if (voice) {
      // Brackets are orders to the voice itself, such as a laugh, and nobody asked for those.
      order = order.replace(/\[[^\]]*\]/g, ' ').replace(/[*_#`]+/g, '').replace(/[ \t]+/g, ' ').trim();
      if (order.length > most * 1.2) return { answer: '', declined: `That is too long for ${o.shot.minutes === 3 ? 'three minutes. Split it in two' : 'one minute. Shorten it, or choose three minutes'}.`, usd };
      if (!order) return { answer: '', declined: 'There was nothing to say in it.', usd };
      const text = order, made = await step('voice', plan.name.slice(0, 80), () => p.voice({ text, voice: o.shot.voice ?? 'sarah' }));
      usd += made.usd;
      if (kindOf(made.data)?.ext !== 'mp3') throw new Error('Studio got the wrong kind of file.');
      await o.onFile(`${fileName(plan.name.replace(/\.\w{2,4}$/, '')) || 'Studio'}.mp3`, label(made.data, 'made'));
      return { answer: `Your recording is ready. This is what it says:\n\n${order}`, usd, order };
    }
    const made = await step(video ? 'film' : 'draw', plan.name.slice(0, 80), () => (video ? p.clip({ prompt: order!, shot: o.shot, from: o.from[0] }) : p.picture({ prompt: order!, shape: o.shot.shape, from: o.from.slice(0, 4) })));
    usd += made.usd;
    const kind = kindOf(made.data);
    if (!kind || (kind.ext === 'mp4') !== video) throw new Error('Studio got the wrong kind of file.');
    await o.onFile(`${fileName(plan.name.replace(/\.\w{2,4}$/, '')) || 'Studio'}.${kind.ext}`, label(made.data, o.own ? 'edited' : 'made'));
    return { answer: video ? `Your ${o.shot.seconds}-second video is ready.` : 'Your picture is ready.', usd, order };
  } catch (e) {
    if (e instanceof Declined) return { answer: '', declined: 'The model that makes it declined this one. Try to describe it another way.', usd };
    return { answer: '', error: String(e).slice(0, 400), usd };
  }
}
