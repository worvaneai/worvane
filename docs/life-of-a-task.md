# Life of a task

```mermaid
sequenceDiagram
  participant P as Person
  participant A as app/api/tasks
  participant T as lib/agents/tasks
  participant E as lib/agents/engine
  participant C as Cloud computer
  participant D as Postgres
  P->>A: a sentence
  A->>T: startTask
  T->>D: charge the price and write the task, in one transaction
  A-->>P: the number of the task
  T->>E: work
  E->>C: open, read, click
  E->>D: every step, so that the page can show it
  E-->>T: an answer, or a reason
  T->>D: finish: close once, pay back if it failed
```

## Before anything starts

`startTask` turns a request away while it is still free: too many tasks at once (three), too many failures today, a worker that is not open yet, or a day in which all tasks together have reached the limit in `DAILY_CAP_USD`.

Then one transaction does everything that belongs together: the price leaves the balance, the task and its first run are written, and files are attached. A person can never pay for a task that does not exist.

## While it runs

A task has one or more **runs**. A reply in the same task is a new run with its own price.

Every run has a limit in dollars, steps and minutes. Steps are written to the database as they happen, one write at a time, so the page shows what the worker is doing now and not what it did a while ago.

## How it ends

`finish()` is the only way out. It changes the run from `working` to `done` or `failed`, and a second caller finds nothing left to close.

| Ending | What happens to the money |
|---|---|
| Done | It stays paid |
| Failed, for any reason | The full price goes back, in the same transaction |
| A team where one part failed | The price of that part goes back |
| The server died | The clock notices after 14 minutes, or 80 for a big task, and pays back |

Anything a failed run had prepared for approval is rejected at the same moment. An issue that waited for a yes cannot slip out afterwards.

## Teams

A request for the whole team is planned first. The person sees the parts and one price, and nothing runs before they say yes.

Researchers go first, then Writer, Studio and Builder. In a report on a token, Chain Analyst goes before all of them. Each kind gets what the ones before it made. A part only starts on a server that still has the time to finish it, and every finished part is saved. If the server ends in the middle, the clock goes on with the rest on another one.

## Watches and schedules

Web Monitor does not run for a month. It writes down what to look at and how, and the clock looks. A coin, a wallet or a token is read without a model, which is why it can be looked at every five minutes. A page is read every two hours at most.

A schedule keeps the time zone of the person. `nextRun` in [`lib/agents/workers.ts`](../lib/agents/workers.ts) gets a clock change right.
