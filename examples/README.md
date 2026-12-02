# Examples

## Screen candidates
```bash
node src/cli.js examples/candidates.json
```
Expect: two PASS (real boards, stated amounts) and one REJECT (`fake/board`, 0 merged/60d).

## Build a submission bundle
```bash
node src/fixpack-cli.js --repo acme/app --issue 42 --amount 150 \
  --title "Fix: sum() subtracts instead of adding" \
  --file examples/bug.js --find 'a - b' --replace 'a + b' \
  --test 'node -e "if(require(\"./examples/bug.js\")(2,3)!==5)process.exit(1)"' \
  --out examples/bundle
ls examples/bundle   # patch.diff PR.md CLAIM.md VERIFY.sh
```
