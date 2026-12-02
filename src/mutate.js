'use strict';
// Mutation-based test-gap finder. Given JS source files, it injects small semantic
// mutations (arithmetic operator swaps, comparison flips, return-value changes) into a
// temp copy, then runs the project's test command against each mutant. A mutant that
// the tests STILL PASS means the tests do not cover that behavior — a real, actionable
// coverage gap. Pure Node, no deps beyond child_process. This is the kind of evidence
// maintainers actually act on, and it's what bounty-grade fixes need.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

// Deterministic operator mutations. Each: [regex, replacement, label]
const MUTATIONS = [
  [/\s\+\s/g, ' - ', 'arith:+->-'],
  [/\s-\s/g, ' + ', 'arith:-->+'],
  [/\s\*\s/g, ' / ', 'arith:*->/'],
  [/===/g, '!==', 'eq:===->!=='],
  [/!==/g, '===', 'eq:!==->==='],
  [/==/g, '!=', 'eq:==->!='],
  [/<=/g, '>', 'cmp:<=->>'],
  [/>=\s/g, '< ', 'cmp:>--> <'],
  [/return true/g, 'return false', 'ret:true->false'],
  [/return false/g, 'return true', 'ret:false->true'],
];

function listJs(dir) {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === '.git') continue;
      if (/\.(bak|mutant)\.tmp$/.test(e.name)) continue;
      if (/\.(test|spec)\.(c|m)?js$/.test(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(c|m)?js$/.test(e.name)) out.push(p);
    }
  })(dir);
  return out;
}

function runTests(cwd, testCmd) {
  try {
    execFileSync('bash', ['-c', testCmd], { cwd, stdio: 'ignore', timeout: 60000 });
    return true; // passed
  } catch {
    return false; // failed
  }
}

function findGaps({ root = '.', testCmd = 'npm test', maxFiles = 10 } = {}) {
  const files = listJs(root).slice(0, maxFiles);
  const gaps = [];
  for (const file of files) {
    const orig = fs.readFileSync(file, 'utf8');
    for (const [re, rep, label] of MUTATIONS) {
      if (!re.test(orig)) continue;
      const mutated = orig.replace(re, rep);
      if (mutated === orig) continue;
      const tmp = file + '.mutant.tmp';
      fs.writeFileSync(tmp, mutated);
      // Swap: back up original, move mutant in
      const bak = file + '.bak.tmp';
      fs.renameSync(file, bak);
      fs.renameSync(tmp, file);
      let stillPasses = false;
      try {
        stillPasses = runTests(root, testCmd);
      } finally {
        fs.rmSync(file, { force: true });
        fs.renameSync(bak, file);
      }
      if (stillPasses) {
        gaps.push({ file, mutation: label, survived: true });
      }
    }
  }
  return gaps;
}

module.exports = { findGaps, MUTATIONS, listJs };

if (require.main === module) {
  const i = process.argv.indexOf('--test');
  const testCmd = i >= 0 ? process.argv[i + 1] : 'npm test';
  const root = process.argv.includes('--root') ? process.argv[process.argv.indexOf('--root') + 1] : '.';
  console.log('Running mutation scan in ' + root + ' (tests: ' + testCmd + ')');
  const gaps = findGaps({ root, testCmd });
  if (!gaps.length) console.log('No surviving mutants — tests are strong.');
  else {
    console.log(gaps.length + ' surviving mutant(s) — uncovered behavior:');
    for (const g of gaps) console.log('  ' + g.file + '  ' + g.mutation);
  }
}
