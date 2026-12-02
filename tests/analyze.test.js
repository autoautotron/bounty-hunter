'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { extractAmount, detectPlatform, screenIssue, rank } = require('../src/analyze');

test('extractAmount finds largest $ amount', () => {
  assert.equal(extractAmount('bounty is $75 and bonus $200'), 200);
  assert.equal(extractAmount('no money here'), 0);
  assert.equal(extractAmount('', ['bounty $1,500']), 1500);
});

test('detectPlatform', () => {
  assert.equal(detectPlatform('see algora.io/bounties'), 'algora');
  assert.equal(detectPlatform('opire.dev'), 'opire');
  assert.equal(detectPlatform('nothing'), null);
});

test('screenIssue passes a clean real bounty', () => {
  const r = screenIssue(
    { amount: 100, platform: 'algora', state: 'open', assignee: null, competingPRs: 0 },
    { pushedAtDaysAgo: 3, mergedPrs60d: 20 }
  );
  assert.equal(r.pass, true);
});

test('screenIssue rejects fake board (0 merged)', () => {
  const r = screenIssue(
    { amount: 75, platform: 'opire', state: 'open', assignee: null, competingPRs: 0 },
    { pushedAtDaysAgo: 1, mergedPrs60d: 0 }
  );
  assert.equal(r.pass, false);
  assert.match(r.reasons.join(), /fake board/);
});

test('screenIssue rejects assigned + competing', () => {
  const r = screenIssue(
    { amount: 50, platform: 'algora', state: 'open', assignee: 'x', competingPRs: 2 },
    { pushedAtDaysAgo: 5, mergedPrs60d: 9 }
  );
  assert.equal(r.pass, false);
  assert.match(r.reasons.join(), /assigned/);
  assert.match(r.reasons.join(), /competing/);
});

test('rank orders by amount then merged', () => {
  const out = rank([
    { amount: 50, mergedPrs60d: 9 },
    { amount: 100, mergedPrs60d: 5 },
    { amount: 100, mergedPrs60d: 30 },
  ]);
  assert.equal(out[0].mergedPrs60d, 30);
  assert.equal(out[1].mergedPrs60d, 5);
  assert.equal(out[2].amount, 50);
});

test('renderHTML contains passing and rejected rows', () => {
  const { renderHTML } = require('../src/report');
  const html = renderHTML([
    { title: 'real', url: 'u1', body: 'Bounty $150 via algora.io', state: 'open',
      assignee: null, competingPRs: 0, pushedAtDaysAgo: 2, mergedPrs60d: 40 },
    { title: 'fake', url: 'u2', body: '$75 opire', state: 'open',
      assignee: null, competingPRs: 0, pushedAtDaysAgo: 1, mergedPrs60d: 0 },
  ]);
  assert.match(html, /badge-pass/);
  assert.match(html, /fake board/);
  assert.match(html, /\$150/);
});

test('harvest module loads and exports functions', () => {
  const h = require('../src/harvest');
  assert.equal(typeof h.harvest, 'function');
  assert.equal(typeof h.mergedLast60, 'function');
});

test('demo dataset yields exactly 2 passes with correct reject reasons', () => {
  const { evaluate } = require('../src/report');
  const rows = evaluate(require('../candidates.demo.json'));
  const pass = rows.filter(r => r.pass);
  assert.equal(pass.length, 2);
  assert.deepEqual(pass.map(r => r.amount).sort((a, b) => a - b), [75, 150]);
  const rej = rows.filter(r => !r.pass);
  const joined = rej.map(r => r.reasons.join(' ')).join(' | ');
  assert.match(joined, /amount<\$25/);
  assert.match(joined, /fake board/);
  assert.match(joined, /assigned/);
  assert.match(joined, /competing PR/);
  assert.match(joined, /stale/);
});

test('buildPack produces claim, prBody, plan and flags rejection', () => {
  const { buildPack } = require('../src/pack');
  const ok = buildPack({ title: 'x', url: 'https://github.com/acme/app/issues/42',
    body: 'Bounty $150 via algora.io', state: 'open', assignee: null,
    competingPRs: 0, pushedAtDaysAgo: 2, mergedPrs60d: 30 });
  assert.equal(ok.pass, true);
  assert.equal(ok.amount, 150);
  assert.match(ok.claim, /work on this bounty/);
  assert.match(ok.prBody, /Closes #42/);
  assert.match(ok.plan, /Submission pack/);
  const bad = buildPack({ url: 'https://github.com/x/y/issues/1', body: 'Bounty $5', state: 'open',
    assignee: null, competingPRs: 0, pushedAtDaysAgo: 1, mergedPrs60d: 20 });
  assert.equal(bad.pass, false);
});

test('buildFixBundle writes 4 artifacts and refuses absent find-text', () => {
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const { buildFixBundle } = require('../src/fixpack');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fx-'));
  const f = path.join(dir, 'a.js');
  fs.writeFileSync(f, 'const x = 1 - 2;\n');
  const out = path.join(dir, 'bundle');
  const r = buildFixBundle({ repo: 'o/r', issue: '7', amount: '80',
    title: 'Fix: math', file: f, find: '1 - 2', replace: '1 + 2', out });
  for (const n of ['patch.diff', 'PR.md', 'CLAIM.md', 'VERIFY.sh']) {
    assert.ok(fs.existsSync(path.join(out, n)), n + ' missing');
  }
  assert.match(fs.readFileSync(path.join(out, 'PR.md'), 'utf8'), /Closes #7/);
  assert.match(fs.readFileSync(path.join(out, 'patch.diff'), 'utf8'), /1 \+ 2/);
  assert.throws(() => buildFixBundle({ repo: 'o/r', issue: '7', file: f,
    find: 'NOT PRESENT', replace: 'x', out: path.join(dir, 'b2') }), /refusing to fabricate/);
});
