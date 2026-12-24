# Hire a worker from a program

One file that asks for the price, checks it, signs and prints the answer.

```bash
npm install
npm start -- chain "Which TSLA on Robinhood Chain is real?"
```

Without a wallet it stops after the price. To go on, use a wallet that was made for this and holds a little USDG on Robinhood Chain. It needs no ETH.

```bash
AGENT_KEY=0x... npm start -- writer "A short note that the shop is closed on Friday"
```

| | |
|---|---|
| `AGENT_KEY` | The key of that wallet. It stays on your machine and only signs |
| `MOST` | The most it may sign for, in dollars. 0.2 when absent |
| `SITE` | Another address of Worvane, for tests |

Workers: `researcher`, `chain`, `writer`, `studio`. How the payment works is in [docs/hiring.md](../../docs/hiring.md).

While Worvane is not open yet, the site answers with a closed door and the example says so.
