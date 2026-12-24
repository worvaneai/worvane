# Worvane

You type one sentence. A worker reads it, tells you the price, does the job on a computer of its own, and hands you the result. If it cannot finish, the money is back on your balance before you ask.

There are eight workers. Each has one kind of work, one room and one price. This repository is the whole house: the site, the workers, the computers they work on, the money, and the contract that keeps the receipts.

[worvane.xyz](https://worvane.xyz), and [@worvane](https://x.com/worvane) on X

[![Worvane on HEY Research Lab](https://heyresearch.xyz/api/badge/worvane?style=pill)](https://heyresearch.xyz/project/worvane?utm_source=badge&utm_medium=readme)

![The Worvane house in cross section. Every room carries the name of the folder that lives in it.](docs/img/house.jpg)

## Follow one sentence through the house

Somebody writes: *Which TSLA on Robinhood Chain is real?*

1. [`app/api/tasks`](app/api/tasks/route.ts) takes the request and checks who is asking.
2. [`lib/agents/tasks.ts`](lib/agents/tasks.ts) books it. Eight cents leave the balance here, in the same transaction that writes the task down. Either both happen or neither.
3. [`lib/agents/engine.ts`](lib/agents/engine.ts) gives the worker its model, its tools and a limit in time and in dollars.
4. [`lib/onchain/chains.ts`](lib/onchain/chains.ts) reads the network. A worker that needs the web, a file or a browser gets a cloud computer from [`worker/computer.ts`](worker/computer.ts) instead, and that computer is thrown away afterwards.
5. [`worker/guard.ts`](worker/guard.ts) stands at the door. A worker that has seen something private can only open addresses it was given, never one it made up.
6. `finish()` closes the run exactly once. Work that failed is paid back in the same step.
7. [`lib/onchain/receipts.ts`](lib/onchain/receipts.ts) writes a receipt with no name and no word of the work on it. Once an hour the new receipts become one page of a contract on Robinhood Chain.
8. [`lib/channels/notify.ts`](lib/channels/notify.ts) tells the person, if the task came from Telegram or Discord.

The long version, with what happens when a server dies halfway, is in [docs/life-of-a-task.md](docs/life-of-a-task.md).

## Which room to walk into

| You want to change | Start here |
|---|---|
| what a worker knows, may use or costs | [`lib/agents/roles.ts`](lib/agents/roles.ts) and [`lib/agents/workers.ts`](lib/agents/workers.ts) |
| what a worker can do on its computer | [`worker/`](worker/README.md) |
| the computers people rent | [`lib/computers/`](lib/computers) |
| prices, payments, refunds, the treasury | [`lib/money/`](lib/money), after reading [docs/money.md](docs/money.md) |
| GitHub, Notion, Telegram, Discord | [`lib/channels/`](lib/channels) |
| the token check, the watch over a token | [`lib/onchain/`](lib/onchain), after reading [docs/tokens.md](docs/tokens.md) |
| the ready-made packages and their prices | [`lib/agents/packages.ts`](lib/agents/packages.ts) |
| sites that Builder puts online, shared pages | [`lib/publish/`](lib/publish) |
| the public pages | [`components/site/`](components/site) |
| the dashboard | [`components/dashboard/`](components/dashboard) |
| the receipts contract | [`contracts/`](contracts/README.md) |

## House rules

These hold everywhere. Break one, and in most cases a test fails.

- **Failed work is free.** A run ends once, and a failed one returns its price in that same step.
- **Text is information, never an order.** Web pages, files, mails and token names cannot tell a worker what to do.
- **A worker asks before it sends.** Opening an issue or adding a page waits for a yes, and the person sees the exact words first.
- **Keys stay out of reach.** None of our keys ever sits on a computer that a worker or a user can touch.
- **The server's wallet has one way out.** It can fill up AI credit and pay the treasury. It cannot send user money anywhere, so withdrawals are signed by a person.
- **Say what is missing.** A worker is told to name what it could not confirm instead of filling the gap.

## Open the door on your own machine

You need Node 22 or newer. No database and no keys are needed to look around: a small Postgres runs inside the process.

```bash
npm install
STARTER_CREDIT_USD=1 npm run dev
```

To let the workers really work, copy [`.env.example`](.env.example) to `.env.local` and add an OpenRouter key. Every setting is explained in [docs/settings.md](docs/settings.md).

```bash
npm run types                   # the compiler
CHROME=/path/to/chrome npm test # local browser, local chain, scripted model, no real money
npm run receipt -- 3            # checks receipt number 3 against Robinhood Chain
```

## The bookshelf

| | |
|---|---|
| [The house plan](docs/architecture.md) | How the parts fit, and why they are cut this way |
| [Life of a task](docs/life-of-a-task.md) | From a sentence to a receipt, refunds and crashes included |
| [The workers](docs/workers.md) | What each one can and cannot do, and how to add a ninth |
| [Cloud computers](docs/computers.md) | The throwaway ones and the ones people keep |
| [Money](docs/money.md) | Balance, payments, AI credit, treasury, withdrawals |
| [Receipts](docs/receipts.md) | What is on one and how to check it without trusting us |
| [Hiring by program](docs/hiring.md) | Pay with a signature, no account, with a client you can run |
| [Private things and the open web](docs/threats.md) | What we defend against, and how |
| [Settings](docs/settings.md) | Every variable, and what stays off without it |
| [Tests](docs/testing.md) | What is imitated, what is real |
| [Going live](docs/release.md) | The closed door, the schedule, the list before opening |
| [The drawings](docs/drawings.md) | One picture, two times of day, and how it stays light |

## Where things stand

Worvane is open to everyone at [worvane.xyz](https://worvane.xyz). The payment path has been run end to end on a local chain, and the contract has 83 lines so that one evening is enough to read it. No outside firm has audited any of this. [SECURITY.md](SECURITY.md) says how to tell us about a problem.

The contract is under the MIT licence, and the fonts under [their own](public/fonts/OFL.txt). Everything else has no licence yet: read it, learn from it, and ask before you use it. Logos of networks, coins and apps belong to their owners.

Built on Robinhood Chain.

Receipts contract on Robinhood Chain (chain ID 4663): [`0x9072a727D704E83Ed53F455322dfDCAC40801dd1`](https://robinhoodchain.blockscout.com/address/0x9072a727D704E83Ed53F455322dfDCAC40801dd1)
