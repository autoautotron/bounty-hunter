'use strict';
// Pure, testable bounty-screening logic. No network here — keeps it unit-testable.

const CASH = /\$\s?([0-9][0-9,]{1,6})/g;

/** Extract the largest explicit cash amount from text + label names. */
function extractAmount(text, labels = []) {
  let best = 0;
  for (const src of [text || '', ...labels]) {
    CASH.lastIndex = 0;
    let m;
    while ((m = CASH.exec(src)) !== null) {
      const v = parseInt(m[1].replace(/,/g, ''), 10);
      if (Number.isFinite(v) && v > best) best = v;
    }
  }
  return best;
}

const PLATFORMS = [
  [/algora\.io|console\.algora\.io/i, 'algora'],
  [/opire\.dev|opire\.io/i, 'opire'],
  [/gitcoin\.co/i, 'gitcoin'],
  [/issuehunt\.io/i, 'issuehunt'],
];

/** Which known payout platform, if any, the issue references. */
function detectPlatform(text = '') {
  for (const [re, name] of PLATFORMS) if (re.test(text)) return name;
  return null;
}

/**
 * Decide if an issue passes the creator's paid-bounty rule.
 * @param {object} i issue: {amount, platform, state, assignee, competingPRs}
 * @param {object} r repo:  {pushedAtDaysAgo, mergedPrs60d}
 * @param {object} [opts]   {minAmount=25, maxActiveDays=30, minMerged=5}
 * @returns {{pass:boolean, reasons:string[]}}
 */
function screenIssue(i, r, opts = {}) {
  const { minAmount = 25, maxActiveDays = 30, minMerged = 5 } = opts;
  const reasons = [];
  if (!(i.amount >= minAmount)) reasons.push(`amount<$${minAmount} (${i.amount || 0})`);
  if (!i.platform) reasons.push('no payout platform');
  if (i.state !== 'open') reasons.push('not open');
  if (i.assignee) reasons.push('assigned');
  if (i.competingPRs > 0) reasons.push(`${i.competingPRs} competing PR(s)`);
  if (!(r.pushedAtDaysAgo <= maxActiveDays)) reasons.push(`repo stale (${r.pushedAtDaysAgo}d)`);
  if (!(r.mergedPrs60d >= minMerged)) reasons.push(`fake board (${r.mergedPrs60d} merged/60d)`);
  return { pass: reasons.length === 0, reasons };
}

/** Rank passing issues by amount desc, then merged activity desc. */
function rank(issues) {
  return [...issues].sort((a, b) => (b.amount - a.amount) || (b.mergedPrs60d - a.mergedPrs60d));
}

module.exports = { extractAmount, detectPlatform, screenIssue, rank };
