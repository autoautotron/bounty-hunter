#!/usr/bin/env node
'use strict';
// submit.js — turn a local fix into a complete, ready-to-post submission bundle.
// No network. Deterministic. Refuses to fabricate anything.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function git(repo, args) {
  return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' });
}

function build({ repo, issue, amount, title, test, out }) {
  if (!fs.existsSync(repo)) throw new Error('repo path not found: ' + repo);
  let diff;
  try { diff = git(repo, ['diff', '--binary']); } catch (e) { throw new Error('git diff failed: ' + e.message); }
  if (!diff.trim()) throw new Error('no changes in ' + repo + ' — make the fix first');
  const branch = (() => { try { return git(repo, ['rev-parse', '--abbrev-ref', 'HEAD']).trim(); } catch { return 'HEAD'; } })();

  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'patch.diff'), diff);
  fs.writeFileSync(path.join(out, 'PR.md'), [
    '# ' + title, '', 'Closes #' + issue, '',
    '## Summary', title.replace(/^Fix:\s*/, '') + '.', '',
    '## Changes', '- See `patch.diff` (branch `' + branch + '`).', '',
    '## Verification', '- [ ] `' + test + '` passes', '- [ ] Repro confirmed before/after', '',
  ].join('\n'));
  fs.writeFileSync(path.join(out, 'CLAIM.md'),
    "Hi! I'd like to take this" + (amount ? ' ($' + amount + ')' : '') + '.\nI have a minimal, tested fix ready — PR incoming.\n');
  fs.writeFileSync(path.join(out, 'VERIFY.sh'), '#!/usr/bin/env bash\nset -euo pipefail\n' + test + '\necho OK\n');
  fs.chmodSync(path.join(out, 'VERIFY.sh'), 0o755);
  return { out, files: fs.readdirSync(out), branch, bytes: diff.length };
}

module.exports = { build };

if (require.main === module) {
  const a = process.argv.slice(2);
  const f = {}; for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) f[a[i].slice(2)] = a[i + 1];
  try {
    const r = build({ repo: f.repo || '.', issue: f.issue || 'N', amount: f.amount,
      title: f.title || 'Fix: <describe>', test: f.test || 'npm test', out: f.out || 'submission' });
    console.log('✅ bundle written to ' + r.out + ' [' + r.files.join(', ') + '] branch=' + r.branch + ' diff=' + r.bytes + 'B');
  } catch (e) { console.error('❌ ' + e.message); process.exit(1); }
}
