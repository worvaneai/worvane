# Settings

Worvane starts without any of these. Each one switches something on, and what is missing says so on the page instead of breaking. The owner page at `/app/owner` shows the same list with what is still to do.

Nothing here belongs in the repository. On Vercel, keys are stored as sensitive values for Production only. On your own machine they go into `.env.local`, which git ignores.

## The site

| Name | What it does |
|---|---|
| `DATABASE_URL` | Postgres. Tables are made on first use. Without it a small database runs inside the process |
| `SITE_URL` | The public address. Telegram, Discord and links in messages need it |
| `SITES_URL` | A second address for sites that Builder puts online, so that they never share one with us |
| `OPEN` | `yes` opens the site to everyone |
| `DOOR` | Until then: a random text of 16 letters or more. The link is `SITE_URL/in/DOOR` |
| `APP_SECRET` | Encrypts access to connected apps. Without it the key is worked out from `PAY_KEY_EVM`. Never change it once it is set |
| `OWNER` | The wallet that opens the owner page. Questions and problems go to its chat apps |

## AI

| Name | What it does |
|---|---|
| `OPENROUTER_API_KEY` | Models and web search. Without it no worker runs |
| `OPENROUTER_MANAGEMENT_KEY` | Lets the server buy more credit |
| `DAILY_CAP_USD` | The most that all tasks together may cost us in a day, 20 when absent. A number saved on the owner page goes first |
| `FREE_TASKS_DAY` | New accounts a day that get $1 for three tasks, 10 when absent, 0 for none |
| `STARTER_CREDIT_USD` | Credit for every new account, for tests. The $1 is not given while this is above 0 |

## Payments

A network without its key and its treasury address does not show up on the Balance page.

| Name | What it does |
|---|---|
| `PAY_KEY_EVM`, `PAY_KEY_SOL` | Keys of the server's own small wallets, made only for this |
| `TREASURY_EVM`, `TREASURY_SOL` | Addresses of the treasury. Addresses only, never keys |
| `FLOAT_USD` 15 | What stays in the server wallet |
| `CREDIT_LOW_USD` 5, `CREDIT_BUY_USD` 5, `CREDIT_DAY_USD` 20 | When to buy AI credit, how much, and the most in a day |
| `PAY_CLOSED_IN` | Countries where nobody can add money, `ID,CU,IR,KP` when absent |
| `RPC_BASE`, `RPC_ROBINHOOD`, `RPC_ARBITRUM`, `RPC_ETHEREUM`, `RPC_BNB`, `RPC_SOLANA`, `RPC_TEMPO` | Your own network nodes. Public ones are used when absent |
| `RELAY_API_KEY` | Needed from 23 February 2027, when the open address of Relay closes |
| `NEXT_PUBLIC_REOWN_ID` | WalletConnect. It is built into the pages, so deploy again after setting it |

## Apps and chats

The return address for all of them is `SITE_URL/api/connect/back`.

| Name | What it does |
|---|---|
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | GitHub |
| `NOTION_CLIENT_ID`, `NOTION_CLIENT_SECRET` | Notion |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in, and Google apps for the owner |
| `GOOGLE_APPS` | Google apps that everyone may connect, such as `calendar,sheets`, once Google has approved them |
| `TELEGRAM_BOT_TOKEN` | The Telegram bot. The clock sets it up within a minute |
| `DISCORD_BOT_TOKEN` | The Discord bot, set up the same way |
| `DISCORD_SERVER` | An invite to your server. Discord lets the bot write first only to people who share one with it |

The pages are built with the apps that are there: deploy again after adding one.

## The rest

| Name | What it does |
|---|---|
| `CONTACT_X`, `CONTACT_EMAIL` | Shown on the Help page. The X account is `worvane` when absent |
| `LEGAL_NAME`, `LEGAL_ADDRESS`, `LEGAL_LAW` | Who runs this, for Terms and Privacy |
| `BLOCKSCOUT_API_KEY` | More detail for Chain Analyst |
| `TOKEN_PRICES` | `dexscreener` lets Web Monitor watch tokens by address. Read their terms first |
| `RESEND_API_KEY`, `EMAIL_FROM` | Sign-in with a code by email. Not in use: people sign in with a wallet |
