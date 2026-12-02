# bounty-hunter

Screen GitHub / Algora / Opire bounties **before** you invest time. Most "bounty"
issues never pay: the board may have 4,000 open PRs and zero merges, or the reward
lives behind a platform you can't verify. This tool enforces a strict, objective
rule so you only work on bounties that actually cash out.

## The rule it enforces

An issue passes only if **all** hold:

1. **Explicit cash amount** ≥ $25 (from body text or a label like `bounty $100`).
2. **Known payout platform** referenced (algora.io, opire.dev, gitcoin.co, issuehunt.io).
3. **Open, unassigned, no competing open PR.**
4. **Repo active** — last push ≤ 30 days ago.
5. **Real board** — ≥ 5 merged PRs in the last 60 days. `0 merged` = fake board, skip.

## Usage

```bash
node src/cli.js candidates.example.json
```

`candidates.json` is an array of issues you've collected (from the GitHub API or
manually), each shaped like:

```json
{
  "title": "Add rate limiting to /api/upload",
  "url": "https://github.com/acme/app/issues/12",
  "body": "Bounty: $150 via algora.io",
  "labels": ["bounty"],
  "state": "open",
  "assignee": null,
  "competingPRs": 0,
  "pushedAtDaysAgo": 2,
  "mergedPrs60d": 41
}
```

Output separates **PASS** (ranked by amount, then board activity) from **REJECTED**
(with the exact failing reason).

## Library

```js
const { extractAmount, detectPlatform, screenIssue, rank } = require('bounty-hunter');
```

Pure functions, no network — trivially unit-testable and safe to embed in a pipeline.

## Why

Automated agents and humans both waste enormous effort on fake bounty boards. This
encodes the hard-won lesson — *verify merges, not promises* — into code.

## Tests

```bash
node --test    # 6/6 pass
```

## License

MIT

## Dashboard

Render a shareable HTML report of your candidates:

```bash
node src/report-cli.js candidates.example.json dashboard.html
```

Produces a self-contained page: passing bounties ranked by amount, total potential
dollars, and every rejected issue with its exact failing reason. No dependencies,
no network.
