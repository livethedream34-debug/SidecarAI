/* Executive operations: company setup, executive overview, CFO/COO/CGO/CMO/CTO/CHRO responsibilities, OKRs, risk register, operating cadence, financial plan & budgets */
(function (SC) {
'use strict';
const { esc, $, $$, badge, opts, store } = SC;
const V = SC.views;
const pctTxt = (p) => Math.round((p || 0) * 100) + '%';

/* starter loader shown when an existing workspace predates a collection */
SC.starterCard = function (cols, what, text) {
  return `<div class="card" style="max-width:760px;margin:10px auto 18px;text-align:center"><h2 style="margin-bottom:8px">Load the ${esc(what)} starter</h2><p class="muted" style="margin-bottom:14px">${text || 'This workspace has nothing here yet. Load a ready-made starter you can edit, or add your own records.'}</p><button class="btn primary" data-starter="${esc(cols.join(','))}">Load ${esc(what)} starter</button></div>`;
};
SC.mountStarter = function (el) {
  $$('[data-starter]', el).forEach((b) => b.onclick = () => {
    const want = b.dataset.starter.split(','); const all = SC.opsStarter(store.data, store.cfg()); const d = {};
    want.forEach((c) => { if (all[c]) d[c] = all[c]; });
    if (!Object.keys(d).length) { SC.toast('Already loaded.'); return; }
    SC.withProgress(d);
  });
};
const roleOwner = (r) => { const c = store.company(); return c[String(r).toLowerCase()] || ''; };

/* ================= COMPANY SETUP ================= */
V.company = function (el) {
  const c = store.company(), f = store.fin();
  el.innerHTML = `<div class="grid">
  <div class="card c7"><div class="card-h"><h2>Company profile</h2><p class="hint">Saved as you type. These answers tailor the workspace: stage brings the launch foundation forward; “Sells to government” turns on the GovCon section.</p></div><form id="coForm" class="form-grid1">${SC.form(SC.FIELDS.company, c)}</form></div>
  <div class="card c5"><div class="card-h"><h2>Getting started path</h2><p class="hint">Recommended order for a new company. Existing companies can jump to step 3.</p></div>
    <ol class="steps">
      <li><span><b>Profile &amp; team.</b> Fill in this page — name each executive so responsibilities route to them.</span></li>
      <li><span><b>Launch foundation.</b> Work the <a href="#foundation">foundation checklist</a>: entity, banking, insurance, SAM.gov, certifications.</span></li>
      <li><span><b>Connect your systems.</b> On <a href="#integrations">Integrations</a>, pull deals from your CRM, import from SAM.gov / GovWin exports, and map every tool you use.</span></li>
      <li><span><b>Set the plan.</b> Enter the <a href="#finance">financial plan</a>, department budgets and quarterly <a href="#okrs">OKRs</a> per executive.</span></li>
      <li><span><b>Run the rhythm.</b> Use the <a href="#cadence">operating cadence</a>, <a href="#risks">risk register</a> and the Monday brief each week.</span></li>
    </ol>
    <div class="kv" style="margin-top:16px"><dt>Stage</dt><dd>${esc(c.stage || 'Not set')}</dd><dt>Model</dt><dd>${esc(c.model || 'Not set')}</dd><dt>Runway</dt><dd>${(() => { const x = SC.finance(f); return x.runway === Infinity ? (SC.num(f.cash) ? 'Cash-flow positive' : 'Enter financials') : x.runway.toFixed(1) + ' months'; })()}</dd></div>
  </div></div>`;
  const form = $('#coForm', el);
  const save = SC.debounce(() => store.saveDoc('company', SC.readForm(form, SC.FIELDS.company, store.company())), 500);
  form.addEventListener('input', save); form.addEventListener('change', save); form.addEventListener('submit', (e) => e.preventDefault());
};

/* ================= EXECUTIVE OVERVIEW ================= */
V.exec = function (el) {
  const d = store.data, c = store.company(), f = SC.finance(store.fin()), fin = store.fin();
  const OPS = ['roleitems', 'okrs', 'risks', 'cadence', 'budgets'];
  const needs = OPS.filter((k) => !d[k].length);
  const gap = SC.opsStarter(d, store.cfg()), gaps = OPS.filter((k) => gap[k] && d[k].length);
  const gapRoles = SC.ROLES.filter((r) => gaps.some((k) => (gap[k] || []).some((x) => (x.cat || x.role) === r)));
  const card = (r) => {
    const L = d.roleitems.filter((i) => i.cat === r), s = SC.summary(L, [r])[r];
    const ok = d.okrs.filter((o) => o.role === r), okp = ok.length ? ok.reduce((a, o) => a + SC.okrCalc(o).prog, 0) / ok.length : null;
    const rk = d.risks.filter((x) => x.role === r && x.status !== 'Closed'), hi = rk.filter((x) => SC.riskCalc(x).score >= 8).length;
    const bud = d.budgets.filter((b) => b.role === r).map(SC.budgetCalc), plan = bud.reduce((a, b) => a + b.plan, 0), fy = bud.reduce((a, b) => a + b.fy, 0);
    const cad = d.cadence.filter((x) => x.role === r).map((x) => Object.assign({ x }, SC.cadenceCalc(x))).filter((x) => x.next).sort((a, b) => a.next.localeCompare(b.next))[0];
    const own = roleOwner(r);
    return `<div class="card c4 role-card" style="border-top:3px solid ${SC.ROLE_COLOR[r]}"><div class="card-h"><h2>${esc(r)}</h2><span class="badge plain">${esc(own || 'Unassigned')}</span><p class="hint">${esc(SC.ROLE_FOCUS[r])}</p></div>
      <div class="ring" style="justify-content:flex-start;gap:18px">${SC.charts.ring(s.pct, SC.ROLE_COLOR[r], 'Responsibilities', s.complete + ' of ' + s.active)}${okp != null ? SC.charts.ring(Math.min(1, okp), '#7ee0ff', 'OKR progress', SC.plural(ok.length, 'objective')) : ''}</div>
      <dl class="kv" style="margin-top:10px"><dt>Overdue / at risk</dt><dd>${s.overdue + s.riskBlocked ? `<b style="color:var(--orange2)">${s.overdue} / ${s.riskBlocked}</b>` : '0 / 0'}</dd><dt>Open risks</dt><dd>${rk.length}${hi ? ` · <b style="color:var(--orange2)">${hi} high+</b>` : ''}</dd><dt>Budget</dt><dd>${plan ? SC.money(fy, 1) + ' of ' + SC.money(plan, 1) + (fy > plan * 1.05 ? ' ' + badge('Over budget') : '') : '<span class="muted">No plan</span>'}</dd><dt>Next rhythm</dt><dd>${cad ? esc(cad.x.name) + ' · ' + esc(SC.fmtShort(cad.next)) : '<span class="muted">None</span>'}</dd></dl>
      <div class="row" style="margin-top:12px"><a class="btn sm" href="#${r.toLowerCase()}">Open ${esc(r)} plan</a><button class="btn sm ghost" data-askrole="${esc(r)}">Ask Copilot</button></div></div>`;
  };
  const runwayTxt = f.runway === Infinity ? (SC.num(fin.cash) ? '∞' : '—') : f.runway.toFixed(1);
  const minR = SC.num(fin.minRunway) || 12;
  const rOpen = d.risks.filter((x) => x.status !== 'Closed');
  const comp = d.compliance.map((x) => SC.compCalc(x).status);
  const pipe = d.opps.map(SC.oppCalc).filter((o) => o.open);
  const fnd = SC.summary(d.roleitems.filter((i) => i.cat === 'Foundation'), ['Foundation']).Foundation;
  el.innerHTML = `${needs.length ? SC.starterCard(needs, 'executive operations') : gaps.length && gapRoles.length ? SC.starterCard(gaps, gapRoles.join(', ') + ' plan', 'The ' + esc(gapRoles.join(', ')) + ' role has no ' + esc(gaps.map((k) => ({ roleitems: 'responsibilities', okrs: 'OKR', risks: 'risks', cadence: 'meetings', budgets: 'budget line' })[k]).join(', ')) + ' yet. Load the starter set; nothing you already have is changed' + (gaps.includes('budgets') ? ' except the People / HR budget line moving to the CHRO' : '') + '.') : ''}
  <div class="tiles" style="margin-bottom:16px">
    <div class="tile ${!SC.num(fin.cash) ? '' : f.runway < minR ? 'hot' : 'good'}"><span class="lab">Cash runway</span><span class="num">${runwayTxt}</span><span class="sub">months · floor ${minR}</span></div>
    <div class="tile"><span class="lab">Monthly burn</span><span class="num">${f.burn ? SC.money(f.burn, 1) : '$0'}</span><span class="sub">${f.burn ? 'net of gross margin' : 'cash-flow positive or not entered'}</span></div>
    <div class="tile"><span class="lab">Weighted pipeline</span><span class="num">${SC.money(pipe.reduce((a, o) => a + o.weighted, 0), 1)}</span><span class="sub">${SC.plural(pipe.length, 'open pursuit')}</span></div>
    <div class="tile ${rOpen.some((x) => SC.riskCalc(x).score >= 15) ? 'hot' : ''}"><span class="lab">Open risks</span><span class="num">${rOpen.length}</span><span class="sub">${rOpen.filter((x) => SC.riskCalc(x).score >= 15).length} severe</span></div>
    <div class="tile ${comp.some((s) => s === 'Expired' || s === 'Renew now') ? 'hot' : ''}"><span class="lab">Compliance alerts</span><span class="num">${comp.filter((s) => s === 'Expired' || s === 'Renew now' || s === 'Renew soon').length}</span><span class="sub">of ${d.compliance.length} tracked</span></div>
    <div class="tile"><span class="lab">Launch foundation</span><span class="num">${pctTxt(fnd.pct)}</span><span class="sub">${fnd.complete} of ${fnd.active} done</span></div>
  </div>
  <div class="grid">${SC.ROLES.map(card).join('')}
    <div class="card c4"><div class="card-h"><h2>Company</h2><p class="hint">${esc(c.name || 'Name your company')} · ${esc(c.stage || 'stage not set')} · ${esc(c.model || 'model not set')}</p></div>
      <div class="ins">${execAlerts().slice(0, 6).map((i) => `<div class="ins-item ${i.hot ? 'hot' : ''}"><div class="ico">${SC.icon(i.icon)}</div><div><p>${esc(i.text)}</p><p class="t2">${esc(i.sub || '')}</p></div>${i.go ? `<a class="btn sm ghost" href="${i.go}">Open</a>` : ''}</div>`).join('') || '<div class="empty"><h3>All clear</h3><p>No executive alerts.</p></div>'}</div>
      <div class="row" style="margin-top:12px"><a class="btn sm" href="#company">Company setup</a><a class="btn sm ghost" href="#foundation">Launch foundation</a></div></div>
  </div>`;
  SC.mountStarter(el);
  $$('[data-askrole]', el).forEach((b) => b.onclick = () => SC.openCopilot('Act as my ' + b.dataset.askrole + ' chief of staff. Review the ' + b.dataset.askrole + ' responsibilities, OKRs, risks, budget and cadence, then tell me the three things that most need attention this week and why.'));
};
function execAlerts() {
  const d = store.data, out = [], f = SC.finance(store.fin()), fin = store.fin(), minR = SC.num(fin.minRunway) || 12;
  if (f.runway < minR) out.push({ hot: 1, icon: 'warn', text: 'Runway ' + f.runway.toFixed(1) + ' months — below the ' + minR + '-month floor', sub: f.zero ? 'At the current plan cash runs out in month ' + f.zero + '.' : 'Review burn and funding plan.', go: '#finance' });
  const sev = d.risks.filter((x) => x.status !== 'Closed' && SC.riskCalc(x).score >= 15);
  if (sev.length) out.push({ hot: 1, icon: 'warn', text: SC.plural(sev.length, 'severe risk') + ' open', sub: sev.map((x) => x.title).slice(0, 2).join(' · '), go: '#risks' });
  const rv = d.risks.filter((x) => SC.riskCalc(x).overdue);
  if (rv.length) out.push({ icon: 'cal', text: SC.plural(rv.length, 'risk review') + ' overdue', sub: rv.map((x) => x.id).join(', '), go: '#risks' });
  const cp = d.compliance.filter((x) => ['Expired', 'Renew now'].includes(SC.compCalc(x).status));
  if (cp.length) out.push({ hot: 1, icon: 'warn', text: SC.plural(cp.length, 'registration') + ' expired or due for renewal', sub: cp.map((x) => x.name).slice(0, 2).join(' · '), go: '#compliance' });
  const off = d.okrs.filter((o) => SC.okrCalc(o).status === 'Off Track');
  if (off.length) out.push({ icon: 'kpi', text: SC.plural(off.length, 'OKR') + ' off track', sub: off.map((o) => o.role + ': ' + o.objective).slice(0, 2).join(' · '), go: '#okrs' });
  const cad = d.cadence.filter((x) => SC.cadenceCalc(x).status === 'Overdue');
  if (cad.length) out.push({ icon: 'cal', text: SC.plural(cad.length, 'operating rhythm') + ' overdue', sub: cad.map((x) => x.name).slice(0, 2).join(' · '), go: '#cadence' });
  const over = d.budgets.filter((b) => SC.budgetCalc(b).status === 'Over budget');
  if (over.length) out.push({ icon: 'bench', text: SC.plural(over.length, 'budget line') + ' forecast over plan', sub: over.map((b) => b.dept).join(' · '), go: '#finance' });
  const ro = d.roleitems.filter((i) => SC.health(i) === 'Overdue');
  if (ro.length) out.push({ icon: 'warn', text: SC.plural(ro.length, 'executive responsibility', 'executive responsibilities') + ' overdue', sub: ro.slice(0, 3).map((i) => i.id + ' ' + i.item).join(' · '), go: '#' + ro[0].cat.toLowerCase() });
  const c = store.company(); const miss = SC.ROLES.filter((r) => !c[r.toLowerCase()]);
  if (miss.length) out.push({ icon: 'info', text: 'No owner named for ' + miss.join(', '), sub: 'Name each executive (or who covers the role) in Company setup.', go: '#company' });
  const ct = d.contracts.filter((x) => SC.contractCalc(x).alert);
  if (ct.length) out.push({ hot: 1, icon: 'warn', text: SC.plural(ct.length, 'contract') + ' ending within 120 days', sub: ct.map((x) => x.name).slice(0, 2).join(' · '), go: '#contracts' });
  const bid = d.opps.filter((o) => { const x = SC.oppCalc(o); return x.open && x.next && SC.daysUntil(x.next[1]) <= 14; });
  if (bid.length) out.push({ hot: 1, icon: 'cal', text: SC.plural(bid.length, 'GovCon deadline') + ' in the next 14 days', sub: bid.map((o) => o.name).slice(0, 2).join(' · '), go: '#opportunities' });
  return out;
}
SC.execAlerts = execAlerts;
/* merge executive alerts into the dashboard insights */
const baseInsights = SC.insights;
SC.insights = () => execAlerts().filter((i) => i.hot).concat(baseInsights());

/* ================= ROLE PAGES ================= */
['cfo', 'coo', 'cgo', 'cmo', 'cto', 'chro', 'foundation'].forEach((key) => {
  V[key] = function (el) {
    const r = SC.KEY_CAT[key], d = store.data;
    if (!d.roleitems.some((i) => i.cat === r)) { el.innerHTML = SC.starterCard(r === 'Foundation' ? ['roleitems'] : ['roleitems', 'okrs', 'risks', 'cadence', 'budgets'], 'executive responsibilities', r === 'Foundation' ? '' : 'Loads the ' + esc(r) + ' responsibilities plus a starter OKR, risks, operating meetings and budget line, set up the same way as the other executives. Nothing you already have is changed' + (r === 'CHRO' ? ' except the People / HR budget line moving to the CHRO' : '') + '.'); const w = document.createElement('div'); el.appendChild(w); SC.mountStarter(el); SC.views.checklist(w, key); return; }
    const head = document.createElement('div'), body = document.createElement('div');
    el.append(head, body);
    if (r === 'Foundation') {
      head.innerHTML = `<div class="card" style="margin-bottom:16px"><div class="card-h"><h2>Launch foundation</h2><p class="hint">${esc(SC.ROLE_FOCUS[r])} Registrations with expiry dates live in <a href="#compliance">Compliance</a>; each item here is the one-time setup.</p></div></div>`;
    } else {
      const ok = d.okrs.filter((o) => o.role === r), rk = d.risks.filter((x) => x.role === r && x.status !== 'Closed'), cad = d.cadence.filter((x) => x.role === r), bud = d.budgets.filter((b) => b.role === r);
      head.innerHTML = `<div class="grid" style="margin-bottom:16px">
        <div class="card c4" style="border-top:3px solid ${SC.ROLE_COLOR[r]}"><div class="card-h"><h2>${esc(SC.ROLE_NAME[r])}</h2><p class="hint">${esc(SC.ROLE_FOCUS[r])}</p></div><dl class="kv"><dt>Owner</dt><dd>${esc(roleOwner(r) || 'Unassigned')} <a class="small" href="#company">change</a></dd><dt>Budget lines</dt><dd>${bud.length ? bud.map((b) => esc(b.dept) + ' ' + SC.money(SC.budgetCalc(b).fy, 1)).join('<br>') : '—'}</dd></dl></div>
        <div class="card c4"><div class="card-h"><h2>OKRs</h2><a class="btn sm ghost" href="#okrs">All</a></div>${ok.length ? ok.map((o) => { const x = SC.okrCalc(o); return `<div class="click" data-okr="${esc(o.id)}" style="margin-bottom:10px;cursor:pointer"><div class="row"><span class="t1" style="flex:1">${esc(o.objective)}</span>${badge(x.status)}</div>${progress(x.prog, x.expected)}</div>`; }).join('') : '<p class="muted small">No OKRs for this role yet.</p>'}<button class="btn sm" data-newokr>Add OKR</button></div>
        <div class="card c4"><div class="card-h"><h2>Risks &amp; rhythm</h2></div>${rk.slice(0, 4).map((x) => { const c = SC.riskCalc(x); return `<div class="row click" data-risk="${esc(x.id)}" style="margin-bottom:6px;cursor:pointer"><span class="small" style="flex:1">${esc(x.title)}</span>${badge(c.level)}</div>`; }).join('') || '<p class="muted small">No open risks.</p>'}<hr style="border:0;border-top:1px solid var(--line);margin:10px 0">${cad.map((x) => { const c = SC.cadenceCalc(x); return `<div class="row" style="margin-bottom:6px"><span class="small" style="flex:1">${esc(x.name)} <span class="muted">· ${esc(x.frequency)}</span></span>${badge(c.status)}</div>`; }).join('') || '<p class="muted small">No rhythms.</p>'}</div></div>`;
      $$('[data-okr]', head).forEach((b) => b.onclick = () => SC.editOkr(b.dataset.okr));
      $$('[data-risk]', head).forEach((b) => b.onclick = () => SC.editRisk(b.dataset.risk));
      const n = $('[data-newokr]', head); if (n) n.onclick = () => SC.editOkr(null, r);
      if (r === 'CHRO' && SC.peopleSummary) {
        const p = SC.peopleSummary(), pos = d.positions || [], stuck = pos.filter((x) => x.status !== 'Filled' && x.startDate && x.startDate < SC.todayStr());
        const extra = document.createElement('div'); extra.className = 'tiles'; extra.style.marginBottom = '16px';
        extra.innerHTML = `<a class="tile" href="#people"><span class="lab">Headcount now</span><span class="num">${p.filled}</span><span class="sub">filled roles · People &amp; headcount →</span></a>
          <a class="tile" href="#people"><span class="lab">Open &amp; planned</span><span class="num">${p.open}</span><span class="sub">${p.next90} starting in 90 days</span></a>
          <a class="tile ${stuck.length ? 'hot' : ''}" href="#people"><span class="lab">Past start date</span><span class="num">${stuck.length}</span><span class="sub">open roles behind plan</span></a>
          <a class="tile" href="#scenarios"><span class="lab">Loaded payroll</span><span class="num">${SC.money(p.payNow, 1)}</span><span class="sub">per year now · ${SC.money(p.pay12, 1)} in 12 months</span></a>
          <a class="tile" href="#raci"><span class="lab">People in the matrix</span><span class="num">${store.methods ? (store.methods().people || []).length : 0}</span><span class="sub">Responsibility matrix →</span></a>`;
        head.appendChild(extra);
      }
    }
    SC.views.checklist(body, key);
  };
});
function progress(p, exp) {
  const w = Math.min(100, Math.round((p || 0) * 100));
  return `<div class="pbar" title="${w}% complete${exp != null ? ' · ' + Math.round(exp * 100) + '% of quarter elapsed' : ''}"><i style="width:${w}%"></i>${exp != null ? `<b style="left:${Math.round(exp * 100)}%"></b>` : ''}</div><div class="small muted" style="margin-top:3px">${w}% done${exp != null ? ' · ' + Math.round(exp * 100) + '% of quarter elapsed' : ''}</div>`;
}
SC.progressBar = progress;

/* ================= OKRs ================= */
V.okrs = function (el) {
  const d = store.data, ui = SC.ui; if (!ui.okrQ) { const cq = SC.quarterOf(); ui.okrQ = d.okrs.some((o) => o.quarter === cq) ? cq : (d.okrs.map((o) => o.quarter).filter((q) => q > cq).sort()[0] || cq); }
  const qs = [...new Set(d.okrs.map((o) => o.quarter).concat([SC.quarterOf()]))].sort();
  const L = d.okrs.filter((o) => o.quarter === ui.okrQ);
  const groups = SC.ROLES.concat(['Company']).filter((r) => L.some((o) => o.role === r));
  el.innerHTML = `${d.okrs.length ? '' : SC.starterCard(['okrs'], 'OKR')}<div class="card" style="margin-bottom:16px"><div class="toolbar"><label class="small muted" for="okrQ">Quarter</label><select id="okrQ">${opts(qs, ui.okrQ)}</select><span class="spacer"></span><button class="btn accent" id="okrAsk">Draft OKRs with Copilot</button><button class="btn primary" id="okrAdd">${SC.icon('plus')}Add objective</button></div><p class="muted small">Objectives per executive with measurable key results. Progress = average of (current − start) ÷ (target − start); the marker shows how much of the quarter has passed.</p></div>
  <div class="grid">${groups.map((r) => `<div class="card c6" style="border-top:3px solid ${SC.ROLE_COLOR[r] || '#5cc8ff'}"><div class="card-h"><h2>${esc(r)}</h2></div>${L.filter((o) => o.role === r).map((o) => { const x = SC.okrCalc(o); return `<div class="okr click" data-okr="${esc(o.id)}"><div class="row"><b style="flex:1">${esc(o.objective)}</b>${badge(x.status)}</div>${progress(x.prog, x.expected)}<ul class="krs">${(o.krs || []).map((k) => { const s = SC.num(k.start) || 0, t = SC.num(k.target), c = SC.num(k.current); const p = t != null && c != null && t !== s ? Math.max(0, Math.min(1, (c - s) / (t - s))) : 0; return `<li><span>${esc(k.name)}</span><span class="muted">${esc(k.current ?? '')} / ${esc(k.target ?? '')} ${esc(k.unit || '')}</span><span class="mini"><i style="width:${Math.round(p * 100)}%"></i></span></li>`; }).join('')}</ul><div class="small muted">${esc(o.owner || roleOwner(o.role) || 'No owner')}</div></div>`; }).join('')}</div>`).join('') || '<div class="card c12"><div class="empty"><h3>No OKRs for ' + esc(ui.okrQ) + '</h3><p>Add one objective per executive with 2–4 measurable key results.</p></div></div>'}</div>`;
  SC.mountStarter(el);
  $('#okrQ').onchange = (e) => { ui.okrQ = e.target.value; SC.render(); };
  $('#okrAdd').onclick = () => SC.editOkr(null);
  $('#okrAsk').onclick = () => SC.openCopilot('Draft next quarter’s OKRs for the CFO, COO, CGO, CMO, CTO and CHRO based on our responsibilities, risks, pipeline and KPIs. One objective each with 2–3 measurable key results (start, target, unit). Present them for my review.');
  $$('[data-okr]', el).forEach((b) => b.onclick = () => SC.editOkr(b.dataset.okr));
};
SC.editOkr = function (id, role) {
  const isNew = !id;
  const cur = isNew ? { id: store.nextId('okrs', 'O', 2), quarter: SC.ui.okrQ || SC.quarterOf(), role: role || 'CGO', objective: '', owner: '', status: 'Auto', krs: [{ name: '', start: 0, target: '', current: 0, unit: '' }], notes: '' } : JSON.parse(JSON.stringify(store.get('okrs', id)));
  const krRow = (k, i) => `<div class="kr-row" data-kr="${i}"><input type="text" data-k="name" placeholder="Key result, e.g. Pipeline coverage" value="${esc(k.name || '')}" aria-label="Key result ${i + 1}"><input type="number" step="any" data-k="start" placeholder="Start" value="${esc(k.start ?? '')}" aria-label="Start"><input type="number" step="any" data-k="current" placeholder="Current" value="${esc(k.current ?? '')}" aria-label="Current"><input type="number" step="any" data-k="target" placeholder="Target" value="${esc(k.target ?? '')}" aria-label="Target"><input type="text" data-k="unit" placeholder="Unit" value="${esc(k.unit || '')}" aria-label="Unit"><button type="button" class="icon-btn" data-delkr="${i}" aria-label="Remove key result">${SC.icon('x')}</button></div>`;
  SC.openDrawer({ title: isNew ? 'New objective' : cur.id + ' · ' + cur.role, sub: 'Quarterly OKR', wide: true,
    body: `<form id="okForm">${SC.form(SC.FIELDS.okr, cur)}<div class="form-sec">Key results</div><p class="help" style="margin-bottom:8px">2–4 measurable results. Lower-is-better works too: set target below start (e.g. churn 8 → 5).</p><div id="krs">${cur.krs.map(krRow).join('')}</div><button type="button" class="btn sm" id="addKr">${SC.icon('plus')}Add key result</button><div class="field calc" style="margin-top:14px"><label>Progress <span class="tag-auto">auto</span></label><div class="ctl" id="okCalc"></div><p class="help">Average key-result progress vs time elapsed in the quarter.</p></div></form>`,
    foot: `<button class="btn primary" id="okSave">Save</button><span class="spacer"></span>${isNew ? '' : '<button class="btn danger" id="okDel">Delete</button>'}`,
    onMount(d) {
      const form = $('#okForm', d);
      const read = () => { const r = SC.readForm(form, SC.FIELDS.okr, cur); r.krs = $$('[data-kr]', d).map((row) => { const o = {}; $$('[data-k]', row).forEach((i) => { o[i.dataset.k] = i.type === 'number' ? (i.value === '' ? '' : +i.value) : i.value.trim(); }); return o; }).filter((k) => k.name); return r; };
      const upd = () => { const x = SC.okrCalc(read()); $('#okCalc', d).innerHTML = progress(x.prog, x.expected) + ' ' + badge(x.status); };
      form.addEventListener('input', upd); form.addEventListener('change', upd); upd();
      $('#addKr', d).onclick = () => { const n = $$('[data-kr]', d).length; $('#krs', d).insertAdjacentHTML('beforeend', krRow({ start: 0, current: 0 }, n)); };
      $('#krs', d).addEventListener('click', (e) => { const b = e.target.closest('[data-delkr]'); if (b) { b.parentElement.remove(); upd(); } });
      $('#okSave', d).onclick = () => { const r = read(); if (!r.objective) { SC.toast('Write the objective first.'); return; } SC.saveUndo('okrs', r, (isNew ? 'Added ' : 'Saved ') + r.id + '.'); SC.closeDrawer(); };
      const del = $('#okDel', d); if (del) del.onclick = () => { SC.removeUndo('okrs', cur.id, 'Deleted ' + cur.id + '.'); SC.closeDrawer(); };
    } });
};

/* ================= RISK REGISTER ================= */
V.risks = function (el) {
  const d = store.data, ui = SC.ui, fr = ui.riskF = ui.riskF || {};
  const rows = d.risks.filter((x) => (!fr.cell || (x.likelihood + 'x' + x.impact) === fr.cell) && (!fr.role || x.role === fr.role)).map((x) => Object.assign({}, x, { _c: SC.riskCalc(x) })).sort((a, b) => b._c.score - a._c.score);
  const open = d.risks.filter((x) => x.status !== 'Closed');
  let heat = '<div class="heat"><div class="heat-y">Likelihood →</div><div class="heat-grid">';
  for (let l = 5; l >= 1; l--) for (let i = 1; i <= 5; i++) { const n = open.filter((x) => +x.likelihood === l && +x.impact === i).length; const s = l * i; const cls = s >= 15 ? 'sev' : s >= 8 ? 'hi' : s >= 4 ? 'mod' : 'low'; heat += `<button class="hc ${cls} ${fr.cell === l + 'x' + i ? 'on' : ''}" data-cell="${l}x${i}" aria-label="Likelihood ${l}, impact ${i}: ${n} risks">${n || ''}</button>`; }
  heat += '</div><div class="heat-x">Impact →</div></div>';
  SC.page(el, { key: 'risks', title: 'Risk register', addLabel: 'Add risk', rows,
    hint: 'Every material risk with likelihood × impact, an owner, a mitigation and an early-warning trigger. Click a heatmap cell to filter.',
    top: `${d.risks.length ? '' : SC.starterCard(['risks'], 'risk register')}<div class="grid" style="margin-bottom:16px"><div class="card c5"><div class="card-h"><h2>Heatmap</h2>${fr.cell || fr.role ? '<button class="chip" id="rkClear">Clear filter</button>' : ''}<p class="hint">Open risks by likelihood (rows) and impact (columns).</p></div>${heat}</div>
      <div class="card c7"><div class="card-h"><h2>By executive</h2></div>${SC.charts.hbars(SC.ROLES.map((r) => ({ label: r, v: open.filter((x) => x.role === r).reduce((a, x) => a + SC.riskCalc(x).score, 0), color: SC.ROLE_COLOR[r] })), (v) => v + ' pts')}<div class="seg" style="margin-top:12px">${['', ...SC.ROLES].map((r) => `<button data-rrole="${r}" class="${(fr.role || '') === r ? 'on' : ''}">${r || 'All'}</button>`).join('')}</div></div></div>`,
    emptyTitle: 'No risks match', emptyText: 'Add the risks that would hurt most: cash, concentration, key people, cyber, compliance, recompetes.',
    cols: [{ h: 'ID', v: (r) => `<b>${esc(r.id)}</b>` }, { h: 'Risk', v: (r) => `<div class="t1">${esc(r.title)}</div><div class="t2">${esc(r.mitigation || '')}</div>` }, { h: 'Category', v: (r) => esc(r.category || '') }, { h: 'Exec', v: (r) => esc(r.role || '') }, { h: 'Owner', v: (r) => esc(r.owner || '—') },
      { h: 'L×I', cls: 'num', v: (r) => r._c.score ? `${esc(r.likelihood)}×${esc(r.impact)} = <b>${r._c.score}</b>` : '—' }, { h: 'Level', v: (r) => badge(r._c.level || 'Not scored') }, { h: 'Status', v: (r) => badge(r.status) }, { h: 'Review', v: (r) => r.reviewDate ? `<span class="${r._c.overdue ? 'hot-t' : ''}">${esc(SC.fmtShort(r.reviewDate))}</span>` : '—' }],
    edit: SC.editRisk,
    mount(e2) { SC.mountStarter(e2); $$('[data-cell]', e2).forEach((b) => b.onclick = () => { fr.cell = fr.cell === b.dataset.cell ? '' : b.dataset.cell; SC.render(); }); $$('[data-rrole]', e2).forEach((b) => b.onclick = () => { fr.role = b.dataset.rrole; SC.render(); }); const c = $('#rkClear', e2); if (c) c.onclick = () => { ui.riskF = {}; SC.render(); }; } });
};
SC.editRisk = (id) => SC.editor({ id, col: 'risks', defs: SC.FIELDS.risk, newTitle: 'New risk', sub: 'Risk register', titleOf: (r) => r.title,
  blank: () => ({ id: store.nextId('risks', 'R', 2), title: '', category: 'Operational', role: 'COO', owner: '', likelihood: '3', impact: '3', status: 'Open', mitigation: '', trigger: '', reviewDate: SC.addDays(SC.todayStr(), 14) }),
  calc: (r, k) => { const c = SC.riskCalc(r); return k === '_score' ? (c.score ? c.score + ' — ' + c.level : '—') : ''; },
  validate: (r) => r.title ? true : (SC.toast('Describe the risk first.'), false) });

/* ================= OPERATING CADENCE ================= */
V.cadence = function (el) {
  const d = store.data, p = store.cfg().calPrefix || 'Sidecar AI';
  const rows = d.cadence.map((x) => Object.assign({}, x, { _c: SC.cadenceCalc(x) })).sort((a, b) => (a._c.next || '9999').localeCompare(b._c.next || '9999'));
  SC.page(el, { key: 'cadence', title: 'Operating cadence', addLabel: 'Add rhythm', rows,
    hint: 'The recurring meetings and reports that run the company. “Mark done” logs today and rolls the next date forward by the frequency. Every date appears in the Calendar.',
    top: d.cadence.length ? '' : SC.starterCard(['cadence'], 'operating cadence'),
    emptyTitle: 'No rhythms yet', emptyText: 'Start with a weekly leadership meeting, a weekly pipeline review and a monthly close.',
    cols: [{ h: 'Rhythm', v: (r) => `<div class="t1">${esc(r.name)}</div><div class="t2">${esc(r.audience || '')}${r.output ? ' · ' + esc(r.output) : ''}</div>` }, { h: 'Owner', v: (r) => esc(r.role || '') }, { h: 'Frequency', v: (r) => esc(r.frequency || '') },
      { h: 'Last', v: (r) => r.lastDate ? esc(SC.fmtShort(r.lastDate)) : '—' }, { h: 'Next', v: (r) => r._c.next ? esc(SC.fmtDate(r._c.next)) : '—' }, { h: 'Status', v: (r) => badge(r._c.status) },
      { h: '', v: (r) => `<button class="btn sm" data-done="${esc(r.id)}">Mark done</button> ${r._c.next ? `<a class="btn sm ghost" target="_blank" rel="noopener" href="${esc(SC.outlookLink(p + ': ' + r.name, r._c.next, 'Owner: ' + (r.role || '') + '\nAudience: ' + (r.audience || '') + '\nOutput: ' + (r.output || ''), store.cal()))}">Outlook</a>` : ''}` }],
    edit: SC.editCadence,
    mount(e2) { SC.mountStarter(e2); $$('[data-done]', e2).forEach((b) => b.onclick = () => { const x = store.get('cadence', b.dataset.done); const t = SC.todayStr(); SC.saveUndo('cadence', Object.assign({}, x, { lastDate: t, nextDate: SC.addDays(t, SC.FREQ_DAYS[x.frequency] || 7) }), x.name + ' logged; next ' + SC.fmtShort(SC.addDays(t, SC.FREQ_DAYS[x.frequency] || 7)) + '.'); }); } });
};
SC.editCadence = (id) => SC.editor({ id, col: 'cadence', defs: SC.FIELDS.cadence, newTitle: 'New rhythm', sub: 'Operating cadence', titleOf: (r) => r.name,
  blank: () => ({ id: store.nextId('cadence', 'C', 2), name: '', role: 'COO', frequency: 'Weekly', audience: '', output: '', lastDate: '', nextDate: SC.addDays(SC.todayStr(), 7) }),
  calc: (r) => { const c = SC.cadenceCalc(r); return c.status + (c.next ? ' · next ' + SC.fmtDate(c.next) : ''); },
  validate: (r) => r.name ? true : (SC.toast('Name the rhythm first.'), false) });

/* ================= FINANCIAL PLAN & BUDGETS ================= */
V.finance = function (el) {
  const fin = store.fin(), f = SC.finance(fin), d = store.data, minR = SC.num(fin.minRunway) || 12;
  const B = d.budgets.map((b) => Object.assign({}, b, { _c: SC.budgetCalc(b) }));
  const tp = B.reduce((a, b) => a + b._c.plan, 0), ta = B.reduce((a, b) => a + b._c.act, 0), tf = B.reduce((a, b) => a + b._c.fy, 0);
  const have = SC.num(fin.cash) != null || SC.num(fin.opex) != null;
  el.innerHTML = `<div class="tiles" style="margin-bottom:16px">
    <div class="tile ${!have ? '' : f.runway < minR ? 'hot' : 'good'}"><span class="lab">Runway</span><span class="num">${f.runway === Infinity ? (have ? '∞' : '—') : f.runway.toFixed(1)}</span><span class="sub">months at today’s burn</span></div>
    <div class="tile"><span class="lab">Net burn / month</span><span class="num">${SC.money(f.burn, 1)}</span><span class="sub">revenue × margin − opex</span></div>
    <div class="tile ${f.zero ? 'hot' : ''}"><span class="lab">Cash-out month</span><span class="num">${!have ? '—' : f.zero ? 'M' + f.zero : 'None'}</span><span class="sub">in the 18-month projection</span></div>
    <div class="tile"><span class="lab">Break-even month</span><span class="num">${have && f.breakeven ? 'M' + f.breakeven : '—'}</span><span class="sub">first month net ≥ 0</span></div>
    <div class="tile"><span class="lab">Working capital</span><span class="num">${SC.money((SC.num(fin.ar) || 0) - (SC.num(fin.ap) || 0), 1)}</span><span class="sub">AR − AP</span></div></div>
  <div class="grid">
    <div class="card c5"><div class="card-h"><h2>CFO inputs</h2><p class="hint">Saved as you type. Pull these from your accounting system monthly (QuickBooks, Xero, NetSuite, Deltek).</p></div><form id="finForm" class="form-grid1">${SC.form(SC.FIELDS.finance, fin)}</form></div>
    <div class="card c7"><div class="card-h"><h2>18-month cash projection</h2><p class="hint">Compounds the growth assumptions. Orange line = month-end cash; blue = monthly revenue.</p></div><div class="fig" id="finLine" style="height:300px"></div>
      <div class="tbl-wrap" style="margin-top:12px;max-height:260px;overflow:auto"><table><thead><tr><th>Month</th><th class="num">Revenue</th><th class="num">Opex</th><th class="num">Net</th><th class="num">Cash</th></tr></thead><tbody>${f.rows.map((r) => `<tr><td>M${r.m}</td><td class="num">${SC.money(r.rev, 1)}</td><td class="num">${SC.money(r.opex, 1)}</td><td class="num" style="${r.net < 0 ? 'color:var(--orange2)' : ''}">${SC.money(r.net, 1)}</td><td class="num" style="${r.cash < 0 ? 'color:#ff4d6a' : ''}">${SC.money(r.cash, 1)}</td></tr>`).join('')}</tbody></table></div></div>
  </div><div id="budWrap" style="margin-top:16px"></div>`;
  const form = $('#finForm', el);
  const save = SC.debounce(() => store.saveDoc('finance', SC.readForm(form, SC.FIELDS.finance, store.fin())), 600);
  form.addEventListener('input', save); form.addEventListener('submit', (e) => e.preventDefault());
  const base = new Date(); const lbl = (m) => { const x = new Date(base.getFullYear(), base.getMonth() + m, 1); return x.getFullYear() + '-' + SC.pad(x.getMonth() + 1) + '-01'; };
  if (have) SC.charts.line($('#finLine', el), [{ name: 'Cash', color: '#ff8a1f', pts: f.rows.map((r) => ({ x: lbl(r.m), y: r.cash })) }, { name: 'Revenue', color: '#1fa3ff', pts: f.rows.map((r) => ({ x: lbl(r.m), y: r.rev })) }], { label: 'Cash projection', fmt: (v) => SC.money(v, 1) });
  else $('#finLine', el).innerHTML = '<div class="empty" style="height:100%;display:grid;place-content:center"><h3>No projection yet</h3><p>Enter cash, monthly revenue and operating expenses on the left.</p></div>';
  SC.page($('#budWrap', el), { key: 'budgets', title: 'Department budgets — plan vs actual', addLabel: 'Add budget line', rows: B,
    hint: `Total plan ${SC.money(tp, 1)} · actual YTD ${SC.money(ta, 1)} · forecast ${SC.money(tf, 1)}. Sales, Marketing and Product / R&D plans can be pushed to the Benchmark Selector.`,
    actions: '<button class="btn" id="budSync">Sync to Benchmark Selector</button>',
    top: d.budgets.length ? '' : SC.starterCard(['budgets'], 'department budget'),
    emptyTitle: 'No budget lines', emptyText: 'Add one line per department with plan, actual and forecast.',
    cols: [{ h: 'Department', v: (r) => `<b>${esc(r.dept)}</b><div class="t2">${esc(r.year || '')}</div>` }, { h: 'Exec', v: (r) => esc(r.role || '') }, { h: 'Plan', cls: 'num', v: (r) => SC.money(r._c.plan) }, { h: 'Actual YTD', cls: 'num', v: (r) => SC.money(r._c.act) },
      { h: 'Used', v: (r) => `<div class="mini" style="width:90px"><i style="width:${Math.min(100, Math.round(r._c.used * 100))}%"></i></div><span class="small muted">${pctTxt(r._c.used)}</span>` }, { h: 'Forecast', cls: 'num', v: (r) => SC.money(r._c.fy) }, { h: 'Variance', cls: 'num', v: (r) => r._c.plan ? SC.money(r._c.variance) + ' (' + (r._c.vpct * 100).toFixed(1) + '%)' : '—' }, { h: 'Status', v: (r) => r._c.status ? badge(r._c.status) : '—' }, { h: 'HC', cls: 'num', v: (r) => esc(r.headcount ?? '') }],
    edit: SC.editBudget,
    mount(e2) { SC.mountStarter(e2); $('#budSync', e2).onclick = () => { const g = (dep) => { const b = d.budgets.find((x) => x.dept === dep); return b ? SC.budgetCalc(b).fy : null; }; const p = {}; [['salesBudget', 'Sales'], ['mktBudget', 'Marketing'], ['prodBudget', 'Product / R&D']].forEach(([k, dep]) => { const v = g(dep); if (v) p[k] = v; }); if (!Object.keys(p).length) { SC.toast('Add Sales, Marketing or Product / R&D budget lines first.'); return; } const prev = Object.assign({}, store.cfg()); store.saveCfg(p); SC.toast('Benchmark Selector budgets updated.', () => store.save('config', prev, { noStamp: true })); }; } });
};
SC.editBudget = (id) => SC.editor({ id, col: 'budgets', defs: SC.FIELDS.budget, newTitle: 'New budget line', sub: 'Department budget', titleOf: (r) => r.dept,
  blank: () => ({ id: store.nextId('budgets', 'B', 2), dept: 'Operations', role: 'COO', year: 'FY' + new Date().getFullYear(), planned: '', actual: '', forecast: '', headcount: '', notes: '' }),
  calc: (r) => { const c = SC.budgetCalc(r); return c.plan ? SC.money(c.variance) + ' (' + (c.vpct * 100).toFixed(1) + '%) · ' + pctTxt(c.used) + ' of plan used · ' + (c.status || '') : 'Enter a planned budget.'; } });

/* ================= calendar feed ================= */
(SC.extraEvents = SC.extraEvents || []).push((ev, p) => {
  const d = store.data;
  d.roleitems.forEach((i) => { if (i.targetDate && i.status !== 'Complete' && i.status !== 'Not Applicable') ev.push({ date: i.targetDate, t: i.id + ' ' + i.item, kind: i.cat, hot: SC.health(i) === 'Overdue', open: () => SC.editItem(i.id), subj: p + ': ' + i.item, body: SC.itemBody(i), uid: i.id }); });
  d.cadence.forEach((x) => { const c = SC.cadenceCalc(x); if (c.next) ev.push({ date: c.next, t: x.name, kind: 'Cadence · ' + (x.role || ''), hot: c.status === 'Overdue', open: () => SC.editCadence(x.id), subj: p + ': ' + x.name, body: 'Audience: ' + (x.audience || '') + '\nOutput: ' + (x.output || ''), uid: x.id }); });
  d.risks.forEach((x) => { if (x.reviewDate && x.status !== 'Closed') ev.push({ date: x.reviewDate, t: 'Risk review: ' + x.title, kind: 'Risk', hot: SC.riskCalc(x).score >= 15, open: () => SC.editRisk(x.id), subj: p + ' Risk Review: ' + x.title, body: 'Mitigation: ' + (x.mitigation || '') + '\nTrigger: ' + (x.trigger || ''), uid: x.id }); });
});
})(window.SC);
