# Worvane

AI workers with a computer of their own, paid per task.

- `app/` pages and API, `components/` the interface, `lib/` accounts, balance, tasks and schedule
- `worker/` what the workers do: search, browser, page monitor

## Run it here

`npm install`, then `STARTER_CREDIT_USD=1 npm run dev`. Without `DATABASE_URL` a small database runs inside the process.
Tests: `CHROME=<path to chromium> npm test`

## Settings in Vercel (Production)

| Name | Needed | What for |
|---|---|---|
| `DATABASE_URL` | yes | Postgres. Tables are made on first use |
| `OPENROUTER_API_KEY` | yes | AI and web search |
| `STARTER_CREDIT_USD` | no | Credit for a new account, 0 when absent |
| `DAILY_CAP_USD` | no | Most that all tasks may use in AI and computers per day, 5 when absent |
| `RESEND_API_KEY`, `EMAIL_FROM` | no | Turns on sign-in by email code |
| `SITE_URL` | no | Public address |

The image that workers start from expires on 29 Dec 2026 (`worker/computer.ts`).
