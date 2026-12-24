# Tests

One folder for each folder in [`lib/`](../lib). How they work, what is imitated and how to look around by hand is in [docs/testing.md](../docs/testing.md).

```bash
pip install -r test/requirements.txt
python3 -m playwright install chromium-headless-shell
CHROME=/path/to/chrome npm test
CHROME=/path/to/chrome node --import tsx --test test/money/hire.test.ts   # one file
```
