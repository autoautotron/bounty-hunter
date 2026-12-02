#!/usr/bin/env node
'use strict';
const { buildFixBundle } = require('./fixpack');
function arg(flag, def) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : def;
}
try {
  const r = buildFixBundle({
    repo: arg('--repo'), issue: arg('--issue'), title: arg('--title'),
    amount: arg('--amount'), file: arg('--file'), find: arg('--find'),
    replace: arg('--replace'), test: arg('--test'), out: arg('--out'),
  });
  console.log('wrote ' + r.out + '/: patch.diff PR.md CLAIM.md VERIFY.sh');
  console.log('  ' + r.repo + '#' + r.issue + '  $' + r.amount);
} catch (e) {
  console.error(e.message);
  process.exit(3);
}
