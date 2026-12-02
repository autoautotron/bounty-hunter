'use strict';
// Discover paid bounties across label conventions used by Algora, Opire, IssueHunt.
// Algora: "💎 Bounty" / "$<amount>". Opire: "opire". IssueHunt: "issuehunt".
// This searches GitHub for each convention and normalizes into candidate objects.
const { execFileSync } = require('child_process');
const os = require('os'), path = require('path');
const GH = path.join(os.homedir(), 'bin', 'gh-api');

function api(p) {
  try {
    const out = execFileSync('bash', [GH, 'GET', p], { encoding: 'utf8', maxBuffer: 30 * 1024 * 1024 });
    const s = Math.min(...[out.indexOf('{'), out.indexOf('[')].filter(i => i >= 0));
    return s < 0 ? null : JSON.parse(out.slice(s));
  } catch { return null; }
}

const LABEL_QUERIES = [
  '"💎 Bounty"',
  '"💎 Bounty: $100"',
  '"bounty: $50"',
  'opire',
  'issuehunt',
  '"Algora Bounty"',
];

function norm(it) {
  return {
    title: it.title.slice(0, 90),
    url: it.html_url,
    repo: (it.repository_url || '').split('/repos/')[1] || '',
    body: (it.body || '').slice(0, 4000),
    labels: (it.labels || []).map(l => l.name),
    state: it.state,
    assignee: it.assignee ? it.assignee.login : null,
    competingPRs: 0,
    pushedAtDaysAgo: 0,
    mergedPrs60d: 999,
  };
}

function discover({ perQuery = 30 } = {}) {
  const seen = new Map();
  for (const lq of LABEL_QUERIES) {
    const q = encodeURIComponent(`is:issue is:open label:${lq}`);
    const res = api(`/search/issues?q=${q}&sort=updated&order=desc&per_page=${perQuery}`);
    if (!res || !Array.isArray(res.items)) continue;
    for (const it of res.items) {
      if (!seen.has(it.html_url)) seen.set(it.html_url, norm(it));
    }
  }
  return [...seen.values()];
}

module.exports = { discover, LABEL_QUERIES };
