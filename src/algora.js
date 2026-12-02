'use strict';
// Find Algora/Opire bounties via GitHub search. Algora marks issues with a label
// containing a money emoji or "bounty"; the amount is in the issue body/comments.
const { execFileSync } = require('child_process');
const os = require('os'), path = require('path');
const GH = path.join(os.homedir(), 'bin', 'gh-api');

function api(p) {
  try {
    const out = execFileSync('bash', [GH, 'GET', p], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
    const s = Math.min(...[out.indexOf('{'), out.indexOf('[')].filter(i => i >= 0));
    return s < 0 ? null : JSON.parse(out.slice(s));
  } catch { return null; }
}

// GitHub search for open issues labeled as bounties, sorted by recency.
function searchBounties({ label = 'bounty', perPage = 50 } = {}) {
  const q = encodeURIComponent(`is:issue is:open label:"${label}"`);
  const res = api(`/search/issues?q=${q}&sort=updated&order=desc&per_page=${perPage}`);
  if (!res || !Array.isArray(res.items)) return [];
  return res.items.map(it => ({
    title: it.title.slice(0, 90),
    url: it.html_url,
    repo: (it.repository_url || '').split('/repos/')[1] || '',
    body: (it.body || '').slice(0, 4000),
    labels: (it.labels || []).map(l => l.name),
    state: it.state,
    assignee: it.assignee ? it.assignee.login : null,
    competingPRs: 0,
    pushedAtDaysAgo: 0,
    mergedPrs60d: 999, // filled by caller if needed
  }));
}
module.exports = { searchBounties, api };
