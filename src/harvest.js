'use strict';
// Fetch real bounty candidates from GitHub + screen them. Uses gh-api helper.
const { execFileSync } = require('child_process');
const os = require('os');
const path = require('path');
const { evaluate } = require('./report');

const GH = path.join(os.homedir(), 'bin', 'gh-api');

function api(p) {
  try {
    const out = execFileSync('bash', [GH, 'GET', p], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
    const s = Math.min(...[out.indexOf('{'), out.indexOf('[')].filter(i => i >= 0));
    if (s < 0) return null;
    return JSON.parse(out.slice(s));
  } catch { return null; }
}

function daysAgo(iso) {
  if (!iso) return 999;
  return Math.floor((Date.now() - Date.parse(iso)) / 86400000);
}

function mergedLast60(repo) {
  const prs = api(`/repos/${repo}/pulls?state=closed&per_page=50&sort=updated`);
  if (!Array.isArray(prs)) return 0;
  const cut = Date.now() - 60 * 86400000;
  return prs.filter(p => p.merged_at && Date.parse(p.merged_at) >= cut).length;
}

function harvest(repos, opts = {}) {
  const maxPer = opts.maxPerRepo || 40;
  const candidates = [];
  for (const repo of repos) {
    const meta = api(`/repos/${repo}`);
    if (!meta || meta.message) continue;
    const pushedDays = daysAgo(meta.pushed_at);
    const merged = mergedLast60(repo);
    const issues = api(`/repos/${repo}/issues?state=open&sort=created&direction=desc&per_page=${maxPer}`);
    if (!Array.isArray(issues)) continue;
    for (const it of issues) {
      if (it.pull_request) continue;
      const body = it.body || '';
      if (!/\$\s?[0-9]/.test(body) && !(it.labels || []).some(l => /\$|bounty|reward/i.test(l.name))) continue;
      candidates.push({
        title: it.title.slice(0, 90),
        url: it.html_url,
        body: body.slice(0, 4000),
        labels: (it.labels || []).map(l => l.name),
        state: it.state,
        assignee: it.assignee ? it.assignee.login : null,
        competingPRs: 0,
        pushedAtDaysAgo: pushedDays,
        mergedPrs60d: merged,
      });
    }
  }
  return candidates;
}

module.exports = { harvest, api, daysAgo, mergedLast60 };
