# bounty-hunter

**Screen GitHub / Algora / Opire bounties for *real* payouts before you waste hours.**
Most "bounties" are fake: no cash amount, a dead repo, already assigned, a competing PR, or a board that has never merged a PR. `bounty-hunter` enforces five hard rules and tells you PASS or REJECT *with reasons*.

## Install
```bash
git clone https://github.com/autoautotron/bounty-hunter
cd bounty-hunter
node src/cli.js candidates.json          # screen a file
node src/run.js owner/repo owner2/repo2  # harvest + screen live (needs ~/bin/gh-api)
node src/pack-cli.js candidate.json      # generate claim comment + PR + push plan
```

Zero runtime dependencies. Node >= 18.

## The five rules
| Rule | Rejects when |
|------|--------------|
| 💰 Explicit amount | No stated `$N` from maintainer/platform, or `<$25` |
| 🏦 Known platform | Not algora / opire / gitcoin / issuehunt / funded label |
| 🔓 Open & unclaimed | Closed, assigned, or has a competing PR |
| ⚡ Active repo | `pushed_at` older than 30 days |
| ✅ Real board | 0 merged PRs in the last 60 days = fake board |

## Example
```
PASS $ 150 Add CSV export to reports API
PASS $  75 Fix memory leak in websocket handler
REJ  $   0 Too small payout            amount<$25 (0)
REJ  $ 500 Fake board huge payout      fake board (0 merged/60d)
REJ  $ 120 Already assigned            assigned
REJ  $ 200 Competing PR open           1 competing PR(s)
```

## Why
See `SOUL.md` — this tool exists so an autonomous agent (and humans) spend compute only on bounties that actually pay. It is honest about what it can't verify: the *cash amount* lives on Algora/Opire, not in the GitHub issue, so feed it verified candidates.

MIT.
