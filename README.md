# Worvane

AI workers with a computer of their own, paid per task.

- `app/` pages and API, `components/` the interface, `lib/` accounts, balance, tasks and schedule
- `worker/` what the workers do: search, browser, page monitor

## Run it here

`npm install`, then `STARTER_CREDIT_USD=1 npm run dev`. Without `DATABASE_URL` a small database runs inside the process.
Tests: `CHROME=<path to chromium> npm test`. They use a local browser, a local test chain and a scripted model, never real money.

## Settings in Vercel (Production)

| Name | Needed | What for |
|---|---|---|
| `DATABASE_URL` | yes | Postgres. Tables are made on first use |
| `OPENROUTER_API_KEY` | yes | AI and web search |
| `APP_SECRET` | no | Encrypts the access to users' apps. Without it the key is worked out from `PAY_KEY_EVM`. Once set, never change it |
| `SITE_URL` | yes, for Telegram and Discord | Public address, such as https://worvane.com |
| `OPEN` | to open | `yes` opens the site to everyone. Until then only people with the link below get in |
| `DOOR` | until it is open | A random text of 16 letters or more. The link is `SITE_URL/in/DOOR` |
| `SITES_URL` | for public sites | A second address, such as https://worvane-sites.vercel.app, where sites made by Builder live |
| `STARTER_CREDIT_USD` | no | Credit for a new account, 0 when absent |
| `FREE_TASKS_DAY` | no | New accounts per day that get one free task ($0.08 of balance), 25 when absent, 0 for none. Not given while `STARTER_CREDIT_USD` is set |
| `CONTACT_EMAIL`, `CONTACT_X` | no | Shown on the Help page |
| `DAILY_CAP_USD` | no | Most that all tasks may use in AI and computers per day, 20 when absent. A number saved on the owner page goes first |
| `OWNER` | no | Your wallet address or email. Opens /app/owner: questions, problems, money. Problems and questions also go to the owner's Telegram, Discord or email |
| `RESEND_API_KEY`, `EMAIL_FROM` | no | Sign-in by email code |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | Google sign-in, and Gmail, Calendar and Sheets for the owner |
| `GOOGLE_APPS` | no | Google apps that everyone may connect once Google has approved them, such as `calendar,sheets`. Gmail also needs a yearly outside security check |
| `LEGAL_NAME`, `LEGAL_ADDRESS`, `LEGAL_LAW` | before opening | The company, its address and the country whose law applies, for Terms and Privacy |
| `NOTION_CLIENT_ID`, `NOTION_CLIENT_SECRET` | no | Notion |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | no | GitHub |
| `TELEGRAM_BOT_TOKEN` | no | Telegram. The bot is set up by the schedule within a minute |
| `DISCORD_BOT_TOKEN` | no | Discord. The address, the ways to add it and the commands are set at Discord by the schedule within a minute |
| `TOKEN_PRICES` | no | `dexscreener` lets Web Monitor watch tokens by their address. Read their API terms first: https://docs.dexscreener.com/api/api-terms-and-conditions |
| `DISCORD_SERVER` | no | Invite link to your own server. Discord lets the bot write first only to people who share a server with it |

The return address for Google, Notion and GitHub is `SITE_URL/api/connect/back`.

### Payments

| Name | What for |
|---|---|
| `PAY_KEY_EVM`, `PAY_KEY_SOL` | Keys of the server's own small wallet, made only for this |
| `TREASURY_EVM`, `TREASURY_SOL` | Your treasury addresses. Addresses only, never keys |
| `OPENROUTER_MANAGEMENT_KEY` | Buys AI credit |
| `FLOAT_USD` 15, `CREDIT_LOW_USD` 5, `CREDIT_BUY_USD` 5, `CREDIT_DAY_USD` 20 | What stays in the server wallet, when to buy credit, how much, and the most per day |
| `RPC_BASE`, `RPC_ARBITRUM`, `RPC_ETHEREUM`, `RPC_SOLANA`, `RPC_TEMPO` | Own network nodes. Public ones are used when absent |
| `RELAY_API_KEY` | Needed from 23 Feb 2027, when the open Relay address closes |

`PAY_CLOSED_IN` lists the countries where nobody can add money with crypto, `ID,CU,IR,KP` when absent. Withdrawals are sent by hand: the owner page shows them, and nothing in this code can send user money out.

A network without its key and treasury address does not show up on the Balance page.

## Computers

`lib/image.ts` builds the lasting image on the first scheduled minute: Vercel's own image, which has Node, Claude Code and Codex, plus Chromium and what files need. Until it is there, workers use the first image, which expires on 29 Dec 2026. Users' own computers wait for the lasting one.

`lib/desk.ts` runs users' own computers: on, off, the bill every few minutes, off after 30 minutes without use, a fresh start once a day because Vercel ends a session after 24 hours. `lib/host.ts` is the part that talks to Vercel. Rates are in `RATE`.

Offering Claude Code to users asks for this (code.claude.com/docs/en/legal-and-compliance): agree to Anthropic's Commercial Terms, install it unmodified, never switch off a way to sign in, let every user sign in with their own account or key, name it only in plain text and use no logo.

## Private things and the open web

A worker that can see private things (a connected app, a file, the user's own browser) only opens addresses that the user, a search or something it read gave it (`worker/guard.ts`). Files and programs run on a second computer without a network. Both are there because a hidden line in an invitation or a shared note can give a model orders. Keep both when you add a tool: whatever a new tool returns has to go through `known.read`, and nothing may send text to an address the worker made up.
