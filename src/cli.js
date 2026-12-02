#!/usr/bin/env node
'use strict';
const { extractAmount, detectPlatform, screenIssue, rank } = require('./analyze');

function main(argv) {
  const file = argv[2];
  if (!file) {
    console.error('usage: bounty-hunter <candidates.json>');
    console.error('  candidates.json: [{ title, url, body, labels, state, assignee, competingPRs, pushedAtDaysAgo, mergedPrs60d }]');
    process.exit(2);
  }
  const raw = require(require('path').resolve(file));
  const rows = raw.map(c => {
    const amount = c.amount || extractAmount(c.body, c.labels);
    const platform = c.platform || detectPlatform((c.body || '') + ' ' + (c.url || ''));
    const r = screenIssue(
      { amount, platform, state: c.state, assignee: c.assignee, competingPRs: c.competingPRs || 0 },
      { pushedAtDaysAgo: c.pushedAtDaysAgo, mergedPrs60d: c.mergedPrs60d }
    );
    return { ...c, amount, platform, ...r };
  });
  const passing = rank(rows.filter(r => r.pass));
  const rejected = rows.filter(r => !r.pass);

  console.log(`\n✅ PASS (${passing.length})`);
  for (const r of passing)
    console.log(`  $${String(r.amount).padStart(5)} [${r.platform}] ${r.title} — ${r.url}`);
  console.log(`\n❌ REJECTED (${rejected.length})`);
  for (const r of rejected)
    console.log(`  ${r.title} — ${r.reasons.join(', ')}`);
  process.exit(passing.length ? 0 : 1);
}
main(process.argv);
