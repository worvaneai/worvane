---
license: cc-by-4.0
pretty_name: Worvane examples
language: [en]
tags: [ai-agents, examples, research, web-design, image-generation, code-generation]
size_categories: [n<1K]
configs:
- config_name: default
  data_files: examples.jsonl
---

# Worvane examples

Real requests to AI workers with what came back, the time it took and the price.

Collections of agent output are often picked and polished without saying so. Here each row keeps the exact words of the request. Long answers are shortened, and a row says when that is the case.

| Column | Meaning |
|---|---|
| `worker` | Who did it. Team means several workers one after the other |
| `request` | The exact words, with nothing added |
| `answer` | The text that came back, if the result was text |
| `shortened`, `note` | Whether the answer was cut, and anything worth knowing |
| `seconds`, `price_usd` | How long it ran and what it cost the customer |
| `media`, `site` | The pictures, the film and the voice, and the website as it was built |

The sites are plain HTML files. Download one and open it.

## Good to know

- The tasks ran on December 23 and 24, 2026, and were chosen by us to show what each worker is for. They are examples, not a benchmark.
- Prices and facts in the answers were read from public pages on that day and may be out of date.
- The pictures and the film were made by AI models. The brands and people in the requests are invented.

See them side by side at [worvane.xyz/examples](https://worvane.xyz/examples). The receipts of all paid work are in [worvane/receipts](https://huggingface.co/datasets/worvane/receipts), and the code is on [GitHub](https://github.com/worvaneai/worvane).
