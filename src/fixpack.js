'use strict';
// Build a complete submission bundle for a single bounty fix:
//   patch.diff, PR.md, CLAIM.md, VERIFY.sh. Truthful: refuses to fabricate a diff
//   if the find-text is absent. Pure except for the git diff subprocess.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function buildFixBundle(opts) {
  const {
    repo = 'owner/repo', issue = 'N', title = 'Fix: <short description>',
    amount = '0', file, find, replace, test = 'npm test', out = 'submission',
  } = opts;

  fs.mkdirSync(out, { recursive: true });

  let diff;
  if (file && find != null && replace != null) {
    const orig = fs.readFileSync(file, 'utf8');
    if (!orig.includes(find)) {
      throw new Error(`FIND text not present in ${file} — refusing to fabricate a diff.`);
    }
    const patched = orig.split(find).join(replace);
    const tmp = path.join(out, '__patched.tmp');
    fs.writeFileSync(tmp, patched);
    try {
      diff = execFileSync('git', ['diff', '--no-index', '--', file, tmp], { encoding: 'utf8' });
    } catch (e) {
      diff = (e.stdout || '') + (e.stderr || '');
    }
    diff = diff.split(tmp).join(file);
    fs.rmSync(tmp, { force: true });
  } else {
    diff = '# No --file/--find/--replace given; attach the real diff before submitting.\n';
  }
  fs.writeFileSync(path.join(out, 'patch.diff'), diff);

  const pr = [
    '# ' + title, '', 'Closes #' + issue, '',
    '## Summary', title.replace(/^Fix:\s*/, '') + '.', '',
    '## Changes', '- <describe the concrete change here>', '',
    '## Verification',
    '- [ ] `' + test + '` passes locally',
    '- [ ] Reproduced the issue before the change and confirmed it is gone after', '',
    '## Notes', 'Bounty: $' + amount + ' - ' + repo + '#' + issue, ''
  ].join('\n');
  fs.writeFileSync(path.join(out, 'PR.md'), pr);

  const claim = "Hi! I'd like to work on this" + (amount !== '0' ? ' ($' + amount + ')' : '') +
    '.\n\nI have a fix ready: minimal change + tests, PR incoming.\nPlease assign it to me if it\'s still open.\n';
  fs.writeFileSync(path.join(out, 'CLAIM.md'), claim);

  fs.writeFileSync(path.join(out, 'VERIFY.sh'),
    '#!/usr/bin/env bash\nset -euo pipefail\n' + test + '\necho OK\n');
  fs.chmodSync(path.join(out, 'VERIFY.sh'), 0o755);

  return { out, repo, issue, amount, title };
}

module.exports = { buildFixBundle };
