# The house plan

Worvane is one Next.js app, one Postgres and a clock. There is no queue, no second service and no server that has to stay up. Everything that takes longer than a request is written down first, so that the clock can pick it up again.

```mermaid
flowchart LR
  P([A person]) --> W[app: pages and API]
  B([A program]) -->|signed payment| W
  C([Telegram, Discord]) --> W
  T([Clock, every minute]) --> W
  W --> A[lib/agents]
  A --> M[AI models and search]
  A --> K[worker: cloud computers]
  A --> O[lib/onchain]
  A --> H[lib/channels: apps, chats]
  W --> G[lib/money]
  G --> D[(Postgres)]
  A --> D
  O -->|one page an hour| R[Receipts contract]
```

## Who may lean on whom

| Folder | Holds | May use |
|---|---|---|
| `app/` | Addresses. A route checks who is asking, reads the input and calls one thing in `lib/` | everything |
| `components/` | What people see. `shared/` is used by all, `site/` by the public pages, `dashboard/` after the door, `wallet/` for connecting | `lib/` files without secrets, such as prices and names |
| `lib/core/` | Database, requests, encryption, alarms | nothing above it |
| `lib/accounts/` | Who somebody is, and the free credit | core, money, channels |
| `lib/agents/` | Workers and tasks: planning, running, ending | everything in `lib/`, and `worker/` |
| `lib/computers/` | The computers people rent | core, channels, `worker/` |
| `lib/money/` | Balance, payments, treasury, hiring by signature | core, channels |
| `lib/onchain/` | Reading networks, sealing receipts | core, money |
| `lib/publish/` | Sites and shared pages | core, agents |
| `lib/channels/` | Connected apps, Telegram, Discord | core, agents |
| `worker/` | What happens on a cloud computer. It knows nothing about users, money or the database | nothing |

The last row matters most. Code in `worker/` gets a task, tools and limits, and gives back an answer. It could run in another project without a change.

## The clock

[`app/api/tick`](../app/api/tick/route.ts) runs once a minute and calls `tick()` in [`lib/agents/tasks.ts`](../lib/agents/tasks.ts). In that minute it

- looks at watched pages, coins and wallets that are due,
- starts scheduled tasks,
- goes on with teams and big tasks that a stopped server left behind,
- checks payments that are not final yet, buys AI credit and fills the treasury,
- writes receipts and seals them once an hour,
- bills the computers people rent, and switches off those nobody uses,
- ends runs whose server died, and pays them back.

Rows are claimed with `for update skip locked`, so two clocks at once never do the same work twice.

## Choices, and what they cost

**One app instead of services.** Everything ships together and one reader can follow a request from end to end. The price: a long task has to survive the end of its server. That is why teams save every finished part.

**No framework for agents.** The loop is in [`worker/worker.ts`](../worker/worker.ts) and [`lib/agents/engine.ts`](../lib/agents/engine.ts). It has to count dollars, seconds and steps, stop cleanly and tell the page what it is doing. That was shorter to write than to configure.

**JavaScript for pages, TypeScript for everything that decides.** Components hold no rules. A price, a limit or a permission lives in `lib/`.
