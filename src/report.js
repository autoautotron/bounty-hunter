'use strict';
// Render screening results to a self-contained HTML dashboard (no deps).
const { extractAmount, detectPlatform, screenIssue, rank } = require('./analyze');

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function evaluate(raw, opts){
  return raw.map(c=>{
    const amount=c.amount||extractAmount(c.body,c.labels);
    const platform=c.platform||detectPlatform((c.body||'')+' '+(c.url||''));
    const r=screenIssue({amount,platform,state:c.state,assignee:c.assignee,competingPRs:c.competingPRs||0},
      {pushedAtDaysAgo:c.pushedAtDaysAgo,mergedPrs60d:c.mergedPrs60d},opts);
    return {...c,amount,platform,...r};
  });
}

function renderHTML(raw, opts={}){
  const rows=evaluate(raw,opts);
  const pass=rank(rows.filter(r=>r.pass));
  const rej=rows.filter(r=>!r.pass);
  const total=pass.reduce((s,r)=>s+r.amount,0);
  const card=r=>`<tr class="${r.pass?'ok':'no'}">
    <td>$${esc(r.amount)}</td><td>${esc(r.platform||'—')}</td>
    <td>${esc(r.title||'')}</td>
    <td>${r.pass?'<span class=badge-pass>PASS</span>':'<span class=badge-no>'+esc(r.reasons.join(', '))+'</span>'}</td>
    <td>${r.url?`<a href="${esc(r.url)}" target=_blank rel=noopener>open</a>`:'—'}</td></tr>`;
  return `<!doctype html><html lang=en><head><meta charset=utf-8>
<title>Bounty Dashboard</title><style>
body{font:14px system-ui,sans-serif;margin:2rem;color:#111;background:#fafafa}
h1{margin:0 0 .25rem}.sub{color:#666;margin-bottom:1.5rem}
table{border-collapse:collapse;width:100%;background:#fff;box-shadow:0 1px 3px #0001}
th,td{padding:.5rem .7rem;border-bottom:1px solid #eee;text-align:left;vertical-align:top}
th{background:#f4f4f4;font-size:12px;text-transform:uppercase;letter-spacing:.03em;color:#555}
tr.no td{color:#999}.badge-pass{color:#0a7d33;font-weight:600}
.badge-no{color:#b91c1c;font-size:12px}
.summary{display:flex;gap:2rem;margin-bottom:1rem}
.summary div{background:#fff;padding:.75rem 1rem;border-radius:8px;box-shadow:0 1px 3px #0001}
.summary b{font-size:20px;display:block}
</style></head><body>
<h1>Bounty Dashboard</h1>
<div class=sub>Verified against the 5-part paid-bounty rule — verify merges, not promises.</div>
<div class=summary>
 <div><b>${pass.length}</b>passing</div>
 <div><b>$${total}</b>potential</div>
 <div><b>${rej.length}</b>rejected</div>
</div>
<table><thead><tr><th>Amount</th><th>Platform</th><th>Issue</th><th>Verdict</th><th></th></tr></thead>
<tbody>${pass.concat(rej).map(card).join('')||'<tr><td colspan=5>No candidates.</td></tr>'}</tbody></table>
</body></html>`;
}
module.exports={evaluate,renderHTML};
