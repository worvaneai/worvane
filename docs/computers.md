# Cloud computers

There are two kinds, and they should not be mixed up.

## The throwaway kind

A worker that needs the web gets a fresh machine, uses it for one task, and it is gone. [`worker/computer.ts`](../worker/computer.ts) opens it.

- It starts from an image with Chromium and a few Python packages, built by [`lib/computers/image.ts`](../lib/computers/image.ts).
- No key is on it. The model runs on our side and sends actions, such as "open this" or "click that".
- It cannot reach private network addresses.

A file that somebody added is never opened there. It goes to a **second** machine that has no network at all, together with any Python that the worker writes. A hidden line in a spreadsheet may fool a model, but from that machine nothing can leave.

## The kind people keep

[`lib/computers/desk.ts`](../lib/computers/desk.ts) runs computers that belong to one person. Files, programs and sign-ins stay when it is off.

| Size | Processors | Memory | An hour |
|---|---|---|---|
| Small | 2 | 4 GB | $0.12 |
| Medium | 4 | 8 GB | $0.24 |
| Large | 8 | 16 GB | $0.48 |

On top of that, one processor at full work costs $0.17 an hour. An idle computer uses almost none.

It opens with one press on Claude Code, Codex, OpenCode, OpenClaw, Hermes Agent or Gemini CLI. People sign in with their own account at the maker of the agent. That sign-in stays on their computer, and we do not resell anything.

### What keeps it from costing money by accident

- It switches itself off after 30 minutes without anybody, unless the person told it to stay on.
- It is billed every few minutes. When the balance ends, it goes off with everything saved.
- It holds a lease of 70 minutes that the clock extends. If the clock ever stops, the computer stops too.
- One that failed to start is stopped and costs nothing.

### Changing the size

A computer that is off can come back in another size with the same files. [`lib/computers/host.ts`](../lib/computers/host.ts) changes the resources first and starts it afterwards.

### Lending the browser

A person can allow workers to use the browser of their own computer, sign-ins included. One worker at a time gets it, for 13 minutes at most, and the person can take the mouse back whenever they like.

## The programs in the box

[`worker/box/`](../worker/box) holds the four small Python programs that run on these machines. Each is one file without a framework, because it has to be copied over before every task.
