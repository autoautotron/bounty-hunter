# mutate.js — mutation-based coverage-gap finder

`node src/mutate.js --root <dir> --test "<test command>"`

Injects small semantic mutations (operator swaps, boolean flips) into source files,
reruns the test suite for each, and reports mutants the tests still pass on — i.e.
uncovered behavior.

## Known limitation
This single-pass version mutates and restores files in place. On some shells the
restore races with the walker and can yield false "no gaps" results. For reliable
results, run each mutation in an isolated copy (git stash / temp dir). Tracked for v1.3.
