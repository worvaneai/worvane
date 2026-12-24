# Tests

```bash
CHROME=/path/to/chrome npm test
```

There are more than 160 and they take a few minutes, because most of them run the real thing: a real Postgres inside the process, a real browser, a real local chain.

## What is imitated

| Part | In a test |
|---|---|
| The model | A script. Each test says what the "model" answers, so a run is the same every time |
| Web search | A fixed answer |
| The cloud computer | The same Python programs, on your own machine |
| Networks | A local chain with chain number 4663 and test coins |
| GitHub, Notion, Telegram, Discord | Small stand-ins that check what we send and sign |

Nothing else is replaced. No test uses a key or real money, and none leaves your machine.

## Where they are

The folders follow [`lib/`](../lib). [`test/support`](../test/support) holds the stand-ins, and [`test/fixtures`](../test/fixtures) the sample site and film.

| File | What it gives you |
|---|---|
| `parts.ts` | `script`, `say` and `call`: the scripted model. Start here |
| `host.ts` | A rented computer on your own machine |
| `discord.ts` | Discord, with signatures |
| `preview.ts` | The whole site with all of the above, for looking around by hand |
| `simulate.ts` | The same, with payments on a local chain |

## Look around by hand

```bash
npm run build
OPEN=yes STARTER_CREDIT_USD=9 NODE_OPTIONS="--import tsx --import ./test/support/preview.ts" npm start
```

Every page works, every task finishes, and nothing costs anything.

## What you need

Node 22 or newer, Python 3 with the packages in [`test/requirements.txt`](../test/requirements.txt), `ffmpeg`, and Chrome or Chromium. Without `CHROME` the tests that open a page fail, which is the most common surprise.

## Writing one

A test reads like a small story: somebody does something, and then the balance, the page or the message is what it should be. Prefer that to a test of a single function. The title is a sentence that would make sense to somebody who uses Worvane.
