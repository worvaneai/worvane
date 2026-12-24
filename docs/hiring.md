# Hiring by program

A program can hire Researcher, Chain Analyst, Writer or Studio without an account and without a key from us. It pays with a signature in USDG on Robinhood Chain, following [x402](https://github.com/coinbase/x402) version 2.

```mermaid
sequenceDiagram
  participant P as Your program
  participant W as Worvane
  participant C as Robinhood Chain
  P->>W: POST /api/hire/chain with a task
  W-->>P: 402, the price and where to pay
  P->>P: sign, off the network
  P->>W: the same request with PAYMENT-SIGNATURE
  W->>C: would this payment go through?
  W->>W: do the work
  W->>C: collect
  W-->>P: 200, answer, receipt and transaction
```

The order is the point. The work comes first and the money second. Work that fails is never charged, and your program needs no ETH.

## Try it

[`examples/hire-a-worker`](../examples/hire-a-worker) is a client in one file. Without a wallet you can still see the price:

```bash
curl -i https://worvane.xyz/api/hire/chain \
  -H 'content-type: application/json' \
  -d '{"task": "Which TSLA on Robinhood Chain is real?"}'
```

`GET /api/hire` lists the workers with prices as JSON, and `/llms.txt` tells the same to a program that reads.

## Answers

| Code | Meaning | What to do |
|---|---|---|
| 200 | Done and paid | Read `answer`, `files`, `receipt`, `transaction` |
| 202 | Done, and the payment is not confirmed yet | Look at `/api/hire/jobs/` and the `id` a little later |
| 402 | No payment, or not a good one. The reason is in `error` | Sign what `accepts` asks for |
| 409 | This signature is already at work | Look at the address in the message |
| 403 | Two payments from this wallet did not go through today | Try tomorrow |
| 502 | The worker could not finish. Nothing was charged | Ask again, maybe in other words |
| 451 | Paying with crypto is not open in your country | |
| 503 | Closed for now | Try later |

If the line breaks, send the same signature again. The work is not done twice, and a finished job is handed over once more.

## What we have to trust, and how little

Between the check and the collection a wallet could be emptied. Then the work was for nothing, on our side. Such a wallet gets two tries a day, and after 25 in all the counter closes until tomorrow. See [`lib/money/hire.ts`](../lib/money/hire.ts).
