# Money

Amounts are whole numbers of millionths of a dollar. A balance is never stored. It is the sum of the ledger, so it cannot drift away from its history.

```mermaid
flowchart LR
  U([Wallet of a person]) -->|ETH, SOL, USDC, USDT, USDG| S[Server wallet, small on purpose]
  S -->|when credit is low| O[AI credit]
  S -->|everything above the float| T([Treasury, no key here])
  T -.->|by hand| U
```

The owner can also send what is in the server wallet to the treasury with a button. What people paid in and have not used, withdrawals on their way and payments that may be arriving stay, and so does a little for fees. The amount is worked out on the server, and the treasury is the only place it can go.

## Money in

[`lib/money/pay.ts`](../lib/money/pay.ts) asks for an amount with random last digits, so that every payment can be told apart without a contract. The wallet, or the person, says which transaction it was. It counts once the network calls it final.

- One transaction can pay for one order, once. The ledger line carries the transaction, and that column is unique.
- A payment that comes long after its price ran out counts for what it is worth then, and never for more than was asked.
- Networks: Robinhood Chain, Base, Arbitrum, Ethereum and Solana.

## Where it goes

[`lib/money/flow.ts`](../lib/money/flow.ts) runs once a minute, on one server at a time.

1. When less than $5 of AI credit is left, it buys more, up to a limit per day.
2. Whatever is above the float of $15 goes to the treasury.

A movement is written down **before** it is sent. If the server stops in between, a person looks it up. The code never sends it a second time by itself.

### What a stolen server key would cost

The float, plus what one day of credit may cost. The treasury key is not in this project, and there is no code that could use it.

## Money out

People can take out what they paid in and did not use, from $5. For 14 days after a payment it may be less, when it is all that is left. A person sends it by hand after looking at the request in the owner page. That is slow on purpose: no bug and no thief can empty the balances through the code.

A request shows up in every chat app of the account, so nobody can take money out unseen.

## Free credit

A new account gets $1.50 for three tasks. Once per wallet, twice a day per network, and only so many a day in all. When the third task is finished, the rest goes back. What we keep about it is a mark that says "had one already" and does not show who.

## Where it is not allowed

`PAY_CLOSED_IN` lists countries where nobody can add money with crypto. [`lib/money/where.ts`](../lib/money/where.ts) says why each is on it.
