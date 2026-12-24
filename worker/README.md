# On the job

What happens between "here is a task" and "here is an answer". Nothing in this folder knows about users, balances or the database, so it can be read, tested and run alone.

| File | What it does |
|---|---|
| [`worker.ts`](worker.ts) | One run on the web: a model, its tools, and limits in dollars, steps and time |
| [`computer.ts`](computer.ts) | Opens a cloud computer and speaks to it. Also builds the image that computers start from |
| [`search.ts`](search.ts) | Web search in one cheap call |
| [`guard.ts`](guard.ts) | Which addresses a worker may open. Read [threats](../docs/threats.md) before changing it |
| [`monitor.ts`](monitor.ts) | What to look at, and whether it changed enough to tell somebody |

## In the box

[`box/`](box) is copied onto a cloud computer and runs there.

| File | What it does |
|---|---|
| [`browser.py`](box/browser.py) | Drives Chromium and shows it live |
| [`files.py`](box/files.py) | Reads PDF, Word, Excel and tables, and writes Word and PDF |
| [`look.py`](box/look.py) | Opens a site that Builder made, on a phone and on a wide screen, and reports what is broken |
| [`desk.py`](box/desk.py) | The computer that people keep: files, terminal, programs |

They are written in Python because the best tools for browsers and office files are there, and each is one file because it is copied before the work begins.
