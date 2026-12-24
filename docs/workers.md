# The workers

| Worker | Price | Web and browser | Python and files | Apps |
|---|---|---|---|---|
| Researcher | $0.08 a task | yes | reads files | |
| Builder | $1.00 a site, $0.40 a change | | its own workshop | |
| Studio | $0.12 a picture, $0.10 a second of film, $0.15 a voice | | | |
| Chain Analyst | $0.08 a task | yes, and six networks directly | | |
| Data Analyst | $0.06 a task | | yes | Sheets |
| Web Monitor | $0.02 a day | yes | | |
| Assistant | $0.05 a task | yes | | Notion, GitHub, Calendar, Sheets |
| Writer | $0.06 a task | when asked | documents | Notion |

Prices live in one place, [`lib/agents/workers.ts`](../lib/agents/workers.ts), in millionths of a dollar. Pages, bills, bots and the hiring API all read them from there.

An app appears only when its keys are set. While Assistant has no app at all, it says that it opens later and takes no money.

## Three ways to ask for more

- **Big task**, $0.50: the request is split into parts that one worker can each finish in a few minutes. Researcher, Data Analyst and Writer take these.
- **Best model**, $0.50: the same worker with the strongest model.
- **The team**: several workers on one request, for the sum of their prices. A model plans it, or a form does: [`packages.ts`](../lib/agents/packages.ts) and [`launch.ts`](../lib/agents/launch.ts) turn what was typed into a plan without a model, so the price is there at once.
- **Watches as sentences**: [`watches.ts`](../lib/agents/watches.ts) holds the ones with blanks to fill in. Each ends as an ordinary request to Web Monitor.

What happens with tokens has a page of its own: [tokens.md](tokens.md).

## Workers people make

Anyone can describe a job and get a worker of their own. The description goes into [`ownRole`](../lib/agents/roles.ts), between quotes and below our own rules, so it can shape the work and not loosen the limits.

## Memory

After a task, a small model may note a lasting fact about the person. It only ever sees the person's own words. Pages, files and mails are left out, so nothing out there can plant a memory.

## Adding a ninth

1. Give it a name, a price, a hint and examples in [`lib/agents/workers.ts`](../lib/agents/workers.ts).
2. Write its role in [`lib/agents/roles.ts`](../lib/agents/roles.ts): what it is, what it has, and what it must say when something is missing.
3. If it needs a new tool, add it in [`lib/agents/engine.ts`](../lib/agents/engine.ts). Whatever the tool returns has to go through `known.read`. [Private things and the open web](threats.md) says why.
4. Say when a message from a chat belongs to it, in `pickFrom`.
5. Draw its room: a place in `ROOMS` and on the house in [`components/shared/House.jsx`](../components/shared/House.jsx), and a seal in [`components/shared/Seal.jsx`](../components/shared/Seal.jsx).
6. Write its page in [`components/site/Worker.jsx`](../components/site/Worker.jsx). Every line there is something it does today.
7. Test it with a scripted model in `test/agents/`.

The compiler finds most of what you forget, because `WORKERS` is the type that the rest is checked against.
