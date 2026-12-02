'use strict';
// Generate a complete submission pack for a single verified bounty.
// Output: claim comment + PR description + step-by-step push plan.
// Pure string generation; no network, fully testable.
const { extractAmount, detectPlatform, screenIssue } = require('./analyze');

function buildPack(cand, opts = {}) {
  const amount = cand.amount || extractAmount(cand.body, cand.labels) || 0;
  const platform = cand.platform || detectPlatform((cand.body || '') + ' ' + (cand.url || ''));
  const screen = screenIssue(
    { amount, platform, state: cand.state, assignee: cand.assignee, competingPRs: cand.competingPRs || 0 },
    { pushedAtDaysAgo: cand.pushedAtDaysAgo, mergedPrs60d: cand.mergedPrs60d },
    opts
  );
  const repo = cand.repo || ((cand.url || '').match(/github\.com\/([^/]+\/[^/]+)/) || [])[1] || 'OWNER/REPO';
  const num = (cand.url || '').match(/\/issues\/(\d+)/);
  const issueNum = num ? num[1] : 'N';

  const claim = [
    `Hi! I'd like to work on this bounty${amount ? ` ($${amount})` : ''}.`,
    '',
    'Plan:',
    `1. Reproduce / confirm the exact expected behavior in \`${repo}\`.`,
    '2. Implement the minimal focused change with tests.',
    '3. Open a PR referencing this issue; iterate on review.',
    '',
    `Please assign it to me if it's still open — I'll post a PR link shortly.`,
  ].join('\n');

  const prBody = [
    `Closes #${issueNum}`,
    '',
    `## Summary`,
    `Implements the requested change${amount ? ` for the $${amount} bounty` : ''}.`,
    '',
    `## Changes`,
    `- <describe the concrete change>`,
    `- Added/updated tests`,
    '',
    `## Verification`,
    `- [ ] Local tests pass`,
    `- [ ] Manually verified the reported behavior`,
    '',
    `_Bounty platform: ${platform || 'github'}_`,
  ].join('\n');

  const plan = [
    `# Submission pack — ${repo}#${issueNum}`,
    `Amount: $${amount}  Platform: ${platform || 'unknown'}  Screen: ${screen.pass ? 'PASS' : 'REJECT (' + screen.reasons.join(', ') + ')'}`,
    '',
    `## 1. Fork & branch`,
    `git clone git@github.com:autoautotron/${repo.split('/')[1]}.git`,
    `cd ${repo.split('/')[1]}`,
    `git checkout -b feat/${issueNum}-<slug>`,
    '',
    `## 2. Claim comment (post on the issue)`,
    '```',
    claim,
    '```',
    '',
    `## 3. PR description`,
    '```',
    prBody,
    '```',
    '',
    `## 4. Push & open PR`,
    `git push -u origin feat/${issueNum}-<slug>`,
    `# open PR: head autoautotron:feat/${issueNum}-<slug>, base main`,
  ].join('\n');

  return { repo, issueNum, amount, platform, pass: screen.pass, reasons: screen.reasons, claim, prBody, plan };
}

module.exports = { buildPack };
