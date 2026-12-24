# Working on the house

## Before you start

Read the [README](README.md) and the document for the room you are going into. Ten minutes there save an afternoon.

```bash
npm install
STARTER_CREDIT_USD=1 npm run dev
```

## While you work

- Keep a rule in one place. Prices in `lib/agents/workers.ts`, coins in `lib/money/coins.ts`, tables in `lib/core/db.ts`.
- Write for the person who reads. Sentences on the site are short, say what happens next, and promise nothing that the code does not do.
- A page shows a price before it asks for a yes.
- Use the drawings and seals that are there. No emoji and no icon packs.
- New packages need a reason. We have removed more than we have added.

## Before you push

```bash
npm run types                    # the compiler, and names that do not exist
npm run build
CHROME=/path/to/chrome npm test
```

Then open what you changed on a narrow screen and on a wide one.

## A good change

It does one thing. Its title says what is different for a person, such as "Withdrawals show up in Telegram", and not which file moved. A change to money, sign-in or `worker/guard.ts` comes with a test that fails without it.
