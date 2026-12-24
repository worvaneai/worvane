# Receipts

Every paid task leaves a receipt. Once an hour the new ones become one page of [a contract](../contracts/README.md) on Robinhood Chain. A page cannot be changed or removed, not even by its owner.

## What is on one

| Field | Example |
|---|---|
| `no` | `3` |
| `worker` | `Studio` |
| `paid`, `back` | what it cost and what was paid back, in millionths of a dollar |
| `from`, `to` | when it started and ended, in Unix seconds |
| `mark` | a fingerprint of the request, the answer and the files |

No name, no wallet and no word of the work. The fingerprint is mixed with a random number that only the owner of the task can see, so nobody can guess a short request and compare.

Failed work is on the list too, with the money that went back.

## How it is sealed

A receipt is packed with the ABI types `uint256, string, uint256, uint256, uint64, uint64, bytes32` and hashed twice. Hashing twice keeps a receipt from ever passing for a pair of hashes. Pairs are sorted before they are hashed, up to one root. The root goes on the page.

The code is 30 lines in [`lib/onchain/leaf.ts`](../lib/onchain/leaf.ts), and the same file runs on the server, in the browser and in the script below.

## Check one yourself

```bash
npm run receipt -- 3
```

The script takes the receipt from the site and the page from a Robinhood Chain node, works out the root by itself and compares. Use another node with `RPC=https://...`.

What this proves: the receipt was there at that hour and has not changed since. What it does not prove: that the work was good. Only the person who has the answer can judge that.

## All of them

Every sealed receipt is on Hugging Face as [a dataset](https://huggingface.co/datasets/worvane/receipts), and [a page there](https://huggingface.co/spaces/worvane/check-the-receipts) works out all roots in your browser and compares them with the network. `GET /api/receipts?after=0` gives the same list, a thousand at a time. [`scripts/open-data.ts`](../scripts/open-data.ts) builds the files, and a job in this repository sends them every six hours.

## When something goes wrong

The page is written to the database first and then sent. A page that did not arrive is sent again with the same number, and the contract takes each number once. When the server wallet has no gas, receipts wait and the owner is told.
