# Tokens

Three things look at a token. They read the same facts, and only the last one uses a model.

| | Where | Price | Model |
|---|---|---|---|
| The check at `/check` | [`lib/onchain/facts.ts`](../lib/onchain/facts.ts), [`verdict.ts`](../lib/onchain/verdict.ts) | free, no account | no |
| The card for other sites, `/check/<address>/card.png` | [`card.png/route.jsx`](../app/check/[address]/card.png/route.jsx) | free, with a small allowance of its own | no |
| A watch over a token | [`lib/onchain/guard.ts`](../lib/onchain/guard.ts) | $0.02 a day | no |
| A full report | `reportPlan` in [`lib/agents/packages.ts`](../lib/agents/packages.ts) | $0.16 | yes, two workers |

The card, here for a token from another project. It is a picture of the last reading with its time, it shows warnings too, and it does not mean that Worvane stands behind a token:

[![What a free check of PONS on Worvane found](https://worvane.xyz/check/0x39dBED3a2bd333467115dE45665cC57F813C4571/card.png)](https://worvane.xyz/check/0x39dBED3a2bd333467115dE45665cC57F813C4571?utm_source=card)

## Where the facts come from

Prices, pools and trades come from DEX Screener, holders and contract flags from GoPlus, and balances, supply and code from the network itself. When a source does not answer, the page says so. It never fills the gap.

## Telling a token from its copy

Anyone can give a token any name, and anyone can put a worthless coin into a pool and call it two hundred million dollars. So a market counts only as far as people trade in it: `real()` in [`chains.ts`](../lib/onchain/chains.ts) takes the smallest of three numbers, what is in the pools, twenty times the trades of a day in dollars, and five hundred dollars per trade.

On 24 December 2026 a search for CASHCAT returned a pool of $202 million with 12 trades and one of $2.2 million with 8,135. By size the first one wins. By `real()` it is the second, by far.

## The words

`findings()` turns the numbers into sentences. Each has a tone, a title, and a line that says what it means for a holder. The same numbers always give the same sentences, so two people who open one link read the same thing. No sentence says buy, sell or safe, and a test looks for those words.

## The watch

A look compares the token with the last message about it, not with the last look. So a pool that is emptied in small steps is still noticed.

It speaks up when

- the liquidity is 30% below its highest point since the last message
- one of the largest wallets has sold or moved a tenth of its tokens, and that is at least 0.1% of all there are
- there are 2% more tokens than before
- the contract runs other code, also behind a proxy or a beacon
- the contract has a new owner, or none

Pools, lockers and burned tokens are not on the list of large wallets. The list is made anew once a day. A network that does not answer changes nothing.

## Staying within limits

A result is kept for four minutes and serves everyone who asks for the same token. One visitor gets 25 new ones in ten minutes, and all visitors together 40 a minute. The picture that X shows with a link uses the last result, and never asks the sources by itself.
