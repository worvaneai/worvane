# The receipts contract

[`WorvaneReceipts.sol`](WorvaneReceipts.sol) keeps one page for each hour with work in it. It takes no money, holds no money and has no way to be replaced by another version.

| | |
|---|---|
| Network | Robinhood Chain, 4663 |
| Address | [`0x9072a727d704e83ed53f455322dfdcac40801dd1`](https://robinhoodchain.blockscout.com/address/0x9072a727d704e83ed53f455322dfdcac40801dd1) |
| Compiler | 0.8.30, optimizer with 10,000 runs, target `paris` |

## Who can do what

| Who | Can | Cannot |
|---|---|---|
| Anyone | read a page, and check a receipt with `check` | |
| Sealer, the server's wallet | add the next page | change or remove a page |
| Owner | choose another sealer, and hand over in two steps | touch a page |

If the sealer's key is stolen, false pages could be added after the real ones until the owner chooses another sealer. Pages that are there stay as they are.

## Why it is so small

Names, amounts and proofs stay outside. The contract only has to answer one question: what was the root of page 7? Everything else can be worked out from that, as [docs/receipts.md](../docs/receipts.md) shows.

## Building it again

```bash
npm install --no-save solc@0.8.30
node contracts/build.mjs
```

This writes `WorvaneReceipts.json`, with which the server publishes the contract and shows its source to the explorer. The same source and settings give the same bytes.
