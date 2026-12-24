---
license: cc-by-4.0
pretty_name: Worvane receipts
tags: [ai-agents, onchain, robinhood-chain, merkle-tree, receipts, provenance]
size_categories: [n<1K]
configs:
- config_name: receipts
  data_files: data/receipts.csv
  default: true
- config_name: pages
  data_files: data/pages.csv
---

# Worvane receipts

What AI workers did, what each job cost, how long it took, and what was paid back when one failed.

[Worvane](https://worvane.xyz) hires out AI workers by the task. Every paid task leaves a receipt, and once an hour the new receipts are sealed as one page of a contract on Robinhood Chain. A page cannot be changed or removed afterwards, not even by us. This dataset holds every sealed receipt, together with what you need to check it.

**[Check them in your browser](https://huggingface.co/spaces/worvane/check-the-receipts)** without trusting this file, our site or us.

## Tables

**receipts**, one row per task

| Column | Meaning |
|---|---|
| `no` | The number of the receipt |
| `worker` | Who did it, such as Researcher or Builder |
| `paid_usd`, `returned_usd` | The price, and the money that went back if the task failed |
| `started_at`, `ended_at`, `seconds` | When it ran, in UTC, and for how long |
| `page` | The page of the contract that holds it |
| `paid`, `back`, `from`, `to`, `mark` | The exact values that were hashed. Money is in millionths of a dollar, time in Unix seconds, and `mark` is a fingerprint of the work |

**pages**, one row per sealed page: its number, how many receipts it holds, the hours it covers, when it was sealed, the Merkle root and the transaction.

There is no name, no wallet and no word of the work in here. The fingerprint is mixed with a random number that only the owner of the task can see.

## Check it yourself

A receipt is packed with the ABI types `uint256, string, uint256, uint256, uint64, uint64, bytes32` in the order `no, worker, paid, back, from, to, mark` and hashed twice with keccak-256. Pairs are sorted before they are hashed, and a hash without a partner moves up as it is. The root has to equal `page(id).root` in the contract:

```
0x9072a727D704E83Ed53F455322dfDCAC40801dd1 on Robinhood Chain, chain ID 4663
```

[The hashing code](https://github.com/worvaneai/worvane/blob/main/lib/onchain/leaf.ts) is 30 lines, and [how receipts work](https://github.com/worvaneai/worvane/blob/main/docs/receipts.md) explains the rest.

## Good to know

- Worvane opened on December 24, 2026. The first receipts come from our own tests, so do not read them as demand.
- A receipt proves that a task was recorded in that hour and has not been altered since. It does not prove that the work was good.
- The contract counts pages from 0, and this dataset uses that number. worvane.xyz and the page that checks receipts show them from 1.
- New pages are added every six hours. `manifest.json` has the counts and a SHA-256 for each file.
