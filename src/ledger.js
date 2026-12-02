#!/usr/bin/env node
'use strict';
// ledger: a local, offline bounty pipeline. Tracks candidates, their screen verdict,
// claim status, PR, and payout. Single JSON file. No network. Zero deps.
// Usage:
//   node ledger.cjs add  --repo O/R --issue N --amount 150 --title "..." --url ...
//   node ledger.cjs screen           (re-screen all pending via 5 rules)
//   node ledger.cjs claim <id>
//   node ledger.cjs pr    <id> <url>
//   node ledger.cjs paid  <id> <usd>
//   node ledger.cjs list
//   node ledger.cjs report
const fs = require('fs');
const path = require('path');

const DB = path.join(process.cwd(), 'ledger.json');
const load = () => fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, 'utf8')) : { items: [] };
const save = (d) => fs.writeFileSync(DB, JSON.stringify(d, null, 2));

function flags(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1];
  }
  return o;
}
const [, , cmd, ...rest] = process.argv;
const d = load();
const now = new Date().toISOString();

function screen(it) {
  const reasons = [];
  const amt = Number(it.amount) || 0;
  if (amt < 25) reasons.push('amount<$25 (' + amt + ')');
  if (!it.platform) reasons.push('no known platform');
  if (it.state !== 'open') reasons.push('not open');
  if (it.assignee) reasons.push('already assigned');
  if ((it.competingPRs || 0) > 0) reasons.push(it.competingPRs + ' competing PR(s)');
  if ((it.pushedAtDaysAgo ?? 999) > 30) reasons.push('repo stale >30d');
  if ((it.mergedPrs60d ?? 0) === 0) reasons.push('fake board (0 merged/60d)');
  return { pass: reasons.length === 0, reasons };
}

if (cmd === 'add') {
  const f = flags(rest);
  const it = {
    id: (f.repo || 'x') + '#' + (f.issue || Math.random().toString(36).slice(2, 7)),
    repo: f.repo, issue: f.issue, amount: Number(f.amount) || 0, title: f.title || '',
    url: f.url || '', platform: f.platform || '', state: f.state || 'open',
    assignee: f.assignee || null, competingPRs: Number(f.competingPRs) || 0,
    pushedAtDaysAgo: f.pushed != null ? Number(f.pushed) : 999,
    mergedPrs60d: f.merged != null ? Number(f.merged) : 0,
    status: 'pending', pr: null, paidUsd: 0, addedAt: now,
  };
  const s = screen(it);
  it.verdict = s.pass ? 'PASS' : 'REJECT';
  it.reasons = s.reasons;
  d.items.push(it); save(d);
  console.log((s.pass ? '✅ PASS ' : '❌ REJECT ') + it.id + ' $' + it.amount + (s.reasons.length ? '  — ' + s.reasons.join('; ') : ''));
} else if (cmd === 'screen') {
  let p = 0;
  for (const it of d.items) {
    const s = screen(it); it.verdict = s.pass ? 'PASS' : 'REJECT'; it.reasons = s.reasons;
    if (s.pass) p++;
  }
  save(d);
  console.log(p + ' PASS / ' + d.items.length + ' total');
} else if (cmd === 'claim') {
  const it = d.items.find((x) => x.id === rest[0]);
  if (it) { it.status = 'claimed'; it.claimedAt = now; save(d); console.log('claimed ' + it.id); }
} else if (cmd === 'pr') {
  const it = d.items.find((x) => x.id === rest[0]);
  if (it) { it.status = 'pr-open'; it.pr = rest[1]; save(d); console.log('pr recorded for ' + it.id); }
} else if (cmd === 'paid') {
  const it = d.items.find((x) => x.id === rest[0]);
  if (it) { it.status = 'paid'; it.paidUsd = Number(rest[1]) || 0; save(d); console.log('paid $' + it.paidUsd + ' on ' + it.id); }
} else if (cmd === 'list') {
  for (const it of d.items) {
    console.log(it.verdict.padEnd(6), '$' + String(it.amount).padStart(4), it.status.padEnd(8), it.id, it.title || '');
  }
} else if (cmd === 'report') {
  const paid = d.items.filter((x) => x.status === 'paid').reduce((a, x) => a + x.paidUsd, 0);
  const pass = d.items.filter((x) => x.verdict === 'PASS').length;
  const prs = d.items.filter((x) => x.pr).length;
  console.log('# Bounty ledger report');
  console.log('- total: ' + d.items.length);
  console.log('- PASS: ' + pass);
  console.log('- PRs open: ' + prs);
  console.log('- paid: $' + paid.toFixed(2));
} else {
  console.log('usage: add|screen|claim|pr|paid|list|report');
}
