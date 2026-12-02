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
