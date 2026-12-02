#!/usr/bin/env node
'use strict';
// End-to-end: harvest candidates from repos, screen, print PASS list, write dashboard.
const fs = require('fs');
const { harvest } = require('./harvest');
const { evaluate, renderHTML } = require('./report');

const repos = process.argv.slice(2).filter(a => !a.startsWith('-'));
if (!repos.length) {
  console.error('usage: run.js <owner/repo> [<owner/repo> ...]');
  process.exit(2);
}
const cands = harvest(repos);
const rows = evaluate(cands);
const pass = rows.filter(r => r.pass).sort((a, b) => b.amount - a.amount);
const rej = rows.filter(r => !r.pass);

fs.writeFileSync('dashboard.html', renderHTML(cands));
console.log(`\nharvested ${cands.length} candidates from ${repos.length} repos`);
console.log(`\n✅ PASS (${pass.length})`);
for (const r of pass) console.log(`  $${String(r.amount).padStart(5)} [${r.platform}] ${r.title} — ${r.url}`);
console.log(`\n❌ rejected (${rej.length})  → see dashboard.html`);
process.exit(pass.length ? 0 : 1);
