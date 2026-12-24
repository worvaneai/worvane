# lib

Everything that decides something. No file here draws a page, and no page decides a price.

| Folder | Read first | Because |
|---|---|---|
| [`core/`](core) | `db.ts` | All tables are described there, in one text |
| [`accounts/`](accounts) | `auth.ts` | A person is an account with one or more ways to sign in |
| [`agents/`](agents) | `tasks.ts` | `startTask` and `finish` hold the two ends of every task |
| [`computers/`](computers) | `desk.ts` | Switching on, billing and switching off |
| [`money/`](money) | `money.ts` | The ledger. A balance is always a sum of it |
| [`onchain/`](onchain) | `leaf.ts` | What a receipt is, for the server and the browser alike |
| [`publish/`](publish) | `sites.ts` | What may go online, and how it comes down again |
| [`channels/`](channels) | `apps.ts` | Connected apps, and the yes they wait for |

## Habits

- A function that people can trigger throws `Say` when it has something to tell them. Everything else that is thrown is a fault, and reaches the owner through `alarm`.
- Money moves inside `tx`, with the user's row locked first.
- Work that a server may lose is written down before it starts.
- Files that the browser also loads hold no secret and import nothing from `core/db.ts`: `workers.ts`, `coins.ts`, `leaf.ts`, `machines.ts`.
- Comments say why. The code says what.
