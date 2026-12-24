import { HIRED } from '@/lib/money/hire';
import { originOf } from '@/lib/core/http';
import { BY_PATH } from '@/lib/agents/pages';
import { OPEN } from '@/components/shared/us';
import { WORKERS } from '@/lib/agents/workers';

/** What Worvane is, for programs that read. */
export const GET = (req: Request) => {
  const o = originOf(req), usd = (m: number) => '$' + (m / 1e6).toFixed(2);
  return new Response(`# Worvane

> AI workers, hired by the task. Each has one kind of work, its own computer and one price. No subscription. Built on Robinhood Chain.

## Hire a worker without an account
Send {"task": "..."} as JSON with POST to one of the addresses below. The answer is 402 with the terms (x402 version 2, scheme "exact", USDG on Robinhood Chain, eip155:4663). Sign them and send the same request again with the header PAYMENT-SIGNATURE. The work comes back in the answer. You are charged only when it is done.
${HIRED.map((id) => `- ${o}/api/hire/${id}: ${WORKERS[id].does}, ${usd(WORKERS[id].micros)}`).join('\n')}
- ${o}/api/hire: this list as JSON

## Pages
${Object.entries(BY_PATH).map(([p, x]) => `- [${x.title}](${o}/workers/${p}): ${x.text}`).join('\n')}
- [Check a token](${o}/check): what could cost a buyer money, free and without a wallet. The result for one token is at ${o}/check/ADDRESS
- [Tell me when](${o}/tell-me-when): one sentence starts a watch over a price, a page, a coin, a wallet or a token, $0.02 a day
- [Ready-made packages](${o}/start): open a business, apply for a job, invite people, sell a house or a car
- [Launch a project](${o}/launch): words, pictures, a film, posts and a site from one form
- [Cloud computers](${o}/computers): a computer of your own with Claude Code, Codex, OpenCode, OpenClaw, Hermes Agent or Gemini CLI, from $0.12 an hour
- [Telegram and Discord](${o}/bots): give a task from a chat, get the answer and the alerts there
- [Examples](${o}/examples): real requests and what came back
- [For agents](${o}/agents): how programs hire workers, with code
- [Receipts](${o}/receipts): every paid job, sealed on Robinhood Chain once an hour
- [Pricing](${o}/pricing)
- [Changelog](${o}/changelog): what changed, by day, with a feed at ${o}/changelog/feed.xml
${OPEN ? `- [Workers made by others](${o}/workers/made): put up by users, for $0.08 a task, each with every word it is told
- [The open desk](${o}/desk): requests of people who cannot pay, which anybody can pay for with $WORVANE
- [Roadmap](${o}/roadmap): what the token is for
` : `- [Roadmap](${o}/roadmap): what is planned and does not work yet, among it the uses of the token
`}- [Source code](https://github.com/worvaneai/worvane)
- [Open data](https://huggingface.co/worvane): every sealed receipt and sixteen real results, on Hugging Face
- [Help](${o}/help)
- [Terms](${o}/terms)
- [Privacy](${o}/privacy)
`, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
};
