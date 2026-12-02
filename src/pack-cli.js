#!/usr/bin/env node
'use strict';
const fs = require('fs');
const { buildPack } = require('./pack');
const f = process.argv[2];
if (!f) { console.error('usage: pack-cli <candidate.json>'); process.exit(2); }
const cand = JSON.parse(fs.readFileSync(f, 'utf8'));
const pack = buildPack(Array.isArray(cand) ? cand[0] : cand);
process.stdout.write(pack.plan + '\n');
process.exit(pack.pass ? 0 : 1);
