/* Routing, navigation, search palette, guide and boot */
(function (SC) {
'use strict';
const { esc, $, $$, store } = SC;
const ROUTES = [
  { id: 'start', label: 'Get started', group: 'Command', icon: 'rocket', sub: 'Step-by-step setup: what, where and how for every step' },
  { id: 'dashboard', label: 'Dashboard', group: 'Command', icon: 'dash', sub: 'Execution, investment and alignment at a glance' },
  { id: 'ceo', label: 'CEO view', group: 'Command', icon: 'crown', sub: 'The whole company on one page: strategy, cash, pipeline, people, risk' },
  { id: 'strategy', label: 'Strategy & cascade', group: 'Command', icon: 'tree', sub: 'Mission → goals → annual priorities → OKRs → work, in your chosen framework' },
  { id: 'mytasks', label: 'My tasks', group: 'Command', icon: 'task', sub: 'Tasks assigned to you and by you, plus your calendar reminders' },
  { id: 'reports', label: '3D reports', group: 'Command', icon: 'cube', sub: 'Spin the growth skyline, priority orbit and KPI landscape' },
  { id: 'brief', label: 'Monday brief', group: 'Command', icon: 'brief', sub: 'The weekly executive brief, ready to send' },
  { id: 'board', label: 'Board pack', group: 'Command', icon: 'layers', sub: 'Quarterly board pack and monthly investor update from live data' },
  { id: 'sales', label: 'Sales', group: 'Execution', icon: 'sales', sub: 'Sales growth checklist' },
  { id: 'marketing', label: 'Marketing', group: 'Execution', icon: 'mkt', sub: 'Marketing growth checklist' },
  { id: 'product', label: 'Product direction', group: 'Execution', icon: 'prod', sub: 'Product development & direction checklist' },
  { id: 'crm', label: 'CRM & pipeline', group: 'Execution', icon: 'crm', sub: 'Deals from any CRM, forecast categories and deal qualification' },
  { id: 'prioritize', label: 'Prioritization', group: 'Execution', icon: 'sort', sub: 'Score and rank work with RICE, ICE, WSJF, MoSCoW or Eisenhower' },
  { id: 'evidence', label: 'Weekly evidence', group: 'AI workflow', icon: 'ev', sub: 'Weekly data input — the facts behind every update' },
  { id: 'recommendations', label: 'AI recommendations', group: 'AI workflow', icon: 'ai', sub: 'Proposed updates awaiting your decision' },
  { id: 'decisions', label: 'Decision log', group: 'AI workflow', icon: 'dec', sub: 'Decision & approval log with outcome reviews' },
  { id: 'exec', label: 'Executive overview', group: 'Executive ops', icon: 'exec', sub: 'CFO, COO, CGO, CMO, CTO and CHRO — plans, risks, budgets and rhythm in one view' },
  { id: 'cfo', label: 'CFO plan', group: 'Executive ops', icon: 'fin', sub: 'Chief Financial Officer responsibilities' },
  { id: 'coo', label: 'COO plan', group: 'Executive ops', icon: 'ops', sub: 'Chief Operating Officer responsibilities' },
  { id: 'cgo', label: 'CGO plan', group: 'Executive ops', icon: 'sales', sub: 'Chief Growth Officer responsibilities' },
  { id: 'cmo', label: 'CMO plan', group: 'Executive ops', icon: 'mkt', sub: 'Chief Marketing Officer responsibilities' },
  { id: 'cto', label: 'CTO plan', group: 'Executive ops', icon: 'tech', sub: 'Chief Technology Officer responsibilities' },
  { id: 'chro', label: 'CHRO plan', group: 'Executive ops', icon: 'people', sub: 'Chief People Officer responsibilities' },
  { id: 'okrs', label: 'OKRs', group: 'Executive ops', icon: 'kpi', sub: 'Quarterly objectives and key results per executive' },
  { id: 'finance', label: 'Financial plan & budgets', group: 'Executive ops', icon: 'fin', sub: 'Cash runway, 18-month projection and department budgets' },
  { id: 'scenarios', label: 'Scenarios & 13-week cash', group: 'Executive ops', icon: 'kpi', sub: 'Base, upside and downside plans, budget vs actual, and weekly cash' },
  { id: 'people', label: 'People & headcount', group: 'Executive ops', icon: 'people', sub: 'Org chart, hiring plan, payroll cost and capacity' },
  { id: 'risks', label: 'Risk register', group: 'Executive ops', icon: 'warn', sub: 'Likelihood × impact heatmap, owners and mitigations' },
  { id: 'cadence', label: 'Operating cadence', group: 'Executive ops', icon: 'cal', sub: 'The meetings and reports that run the company' },
  { id: 'raci', label: 'Responsibility matrix', group: 'Executive ops', icon: 'grid', sub: 'Who does, owns, advises and hears about each piece of work' },
  { id: 'opportunities', label: 'Capture pipeline', group: 'GovCon', icon: 'flag', sub: 'Federal, state and commercial pursuits with bid/no-bid gates' },
  { id: 'contracts', label: 'Contracts & backlog', group: 'GovCon', icon: 'brief', sub: 'Ceiling, funding, burn and period of performance' },
  { id: 'compliance', label: 'Compliance', group: 'GovCon', icon: 'shield', sub: 'SAM.gov, SBA certifications, CMMC / NIST, insurance and renewals' },
  { id: 'kpis', label: 'KPI history', group: 'Measure', icon: 'kpi', sub: 'Weekly KPI history and trends' },
  { id: 'benchmarks', label: 'Benchmark selector', group: 'Measure', icon: 'bench', sub: 'Growth investment benchmarks and gaps' },
  { id: 'company', label: 'Company setup', group: 'Setup', icon: 'gear', sub: 'Profile, stage, executive team and getting-started path' },
  { id: 'methods', label: 'Methodologies', group: 'Setup', icon: 'layers', sub: 'Pick the frameworks your company runs on' },
  { id: 'foundation', label: 'Launch foundation', group: 'Setup', icon: 'flag', sub: 'Entity, banking, insurance, SAM.gov and certifications for new companies' },
  { id: 'integrations', label: 'Integrations', group: 'Setup', icon: 'plug', sub: 'CRMs, GovCon platforms, accounting and productivity tools' },
  { id: 'api', label: 'API & data contract', group: 'Setup', icon: 'code', sub: 'Schemas, JSON drop and how other software connects' },
  { id: 'ai', label: 'AI platforms', group: 'Setup', icon: 'ai', sub: 'Turn Copilot on or off, and run queries on your own AI platform with your own tokens' },
  { id: 'calendar', label: 'Calendar & reminders', group: 'Setup', icon: 'cal', sub: 'Every due date, plus Outlook reminder setup' },
  { id: 'data', label: 'Data & export', group: 'Setup', icon: 'data', sub: 'Quality checks, Excel import/export, backups' },
  { id: 'team', label: 'Team & access', group: 'Admin', icon: 'team', sub: 'Employees, Administrator or Member, and who can edit or view each section' },
  { id: 'audit', label: 'Change history', group: 'Admin', icon: 'hist', sub: 'Every change: the day, time and person who made it' },
  { id: 'tours', label: 'Video tours', group: 'Help', icon: 'play', sub: '30–60 second animated explainers for each key section' },
  { id: 'guide', label: 'User guide', group: 'Help', icon: 'help', sub: 'How every section of the platform works, with links to each' }
];
SC.ROUTES = ROUTES;
const visible = () => ROUTES.filter((r) => (r.group !== 'GovCon' || store.company().govcon !== 'No') && SC.access.can(r.id));
const route = () => { const parts = (location.hash || '').slice(1).split('/'); const h = parts[0]; SC.routeArg = parts.slice(1).join('/'); return ROUTES.find((r) => r.id === h) || ROUTES.find((r) => r.id === 'dashboard'); };

function counts() {
  const d = store.data, c = {};
  SC.CATS.forEach((cat) => { c[SC.CAT_KEY[cat]] = d.items.filter((i) => i.cat === cat && ['Overdue', 'At Risk', 'Blocked'].includes(SC.health(i))).length; });
  c.recommendations = d.recs.filter((r) => (r.decision || 'Pending Review') === 'Pending Review').length;
  c.evidence = d.evidence.filter((e) => e.reviewStatus === 'Needs Clarification').length;
  c.decisions = d.decisions.filter((x) => SC.decCalc(x).status === 'Outcome Review Overdue').length;
  SC.ROLE_CATS.forEach((r) => { c[r.toLowerCase()] = d.roleitems.filter((i) => i.cat === r && ['Overdue', 'At Risk', 'Blocked'].includes(SC.health(i))).length; });
  c.risks = d.risks.filter((x) => x.status !== 'Closed' && SC.riskCalc(x).score >= 15).length;
  c.compliance = d.compliance.filter((x) => ['Expired', 'Renew now'].includes(SC.compCalc(x).status)).length;
  c.opportunities = d.opps.filter((o) => { const x = SC.oppCalc(o); return x.open && x.next && SC.daysUntil(x.next[1]) <= 14; }).length;
  c.exec = SC.execAlerts().filter((a) => a.hot).length;
  if (SC.myTaskCount) c.mytasks = SC.myTaskCount();
  return c;
}
function nav() {
  const r = route(), c = counts(); let g = '', html = '';
  visible().forEach((x) => { if (x.group !== g) { g = x.group; html += `<div class="grp">${esc(g)}</div>`; } html += `<a href="#${x.id}" class="${x.id === r.id ? 'on' : ''}" ${x.id === r.id ? 'aria-current="page"' : ''}>${SC.icon(x.icon)}<span>${esc(x.label)}</span>${c[x.id] ? `<span class="count ${x.id === 'recommendations' ? 'blue' : ''} badge plain" style="border:0">${c[x.id]}</span>` : ''}</a>`; });
  $('#nav').innerHTML = html;
}
function sync() {
  const s = $('#sync'); s.className = 'sync ' + (store.mode === 'db' ? 'live' : store.mode === 'local' ? 'local' : '');
  $('#syncText').textContent = store.mode === 'db' ? (store.canWrite ? 'Shared workspace · live' : 'Shared workspace · view only') : store.mode === 'local' ? 'Saved in this browser' : 'Connecting…';
}
let pending = false;
SC.render = function () {
  const r = route(); SC.routeId = r.id; nav(); sync();
  $('#pageTitle').textContent = r.label.charAt(0).toUpperCase() + r.label.slice(1); $('#pageSub').textContent = r.sub;
  document.title = 'Sidecar AI · ' + r.label.charAt(0).toUpperCase() + r.label.slice(1);
  const view = $('#view'); const el = document.createElement('div');
  if (store.mode === 'db' && store.empty) {
    el.innerHTML = `<div class="card" style="max-width:720px;margin:40px auto;text-align:center"><img src="img/logo.webp" alt="Sidecar AI" style="width:min(420px,100%);mix-blend-mode:screen"><h2 style="margin:10px 0">Set up your growth workspace</h2><p class="muted" style="margin-bottom:16px">This shared workspace is empty. Load the CGO workbook template — 76 checklist items across Sales, Marketing and Product Direction, 18 KPIs, the benchmark library and your alignment questions.</p><button class="btn primary" id="seedGo">Load the CGO workbook template</button></div>`;
    view.replaceChildren(el); $('#seedGo').onclick = () => SC.withProgress(store.fromTemplate(store.seed)); return;
  }
  const y = window.scrollY;
  view.replaceChildren(el);
  try { if (!SC.access.can(r.id)) SC.access.blocked(el, r.id); else (SC.views[r.id] ? SC.views[r.id](el) : SC.views.checklist(el, r.id)); }
  catch (e) { console.error(e); el.innerHTML = `<div class="empty"><h3>This view hit a problem</h3><p>${esc(e.message)}</p></div>`; }
  window.scrollTo(0, y);
  SC.copilotRefresh && SC.copilotRefresh();
  SC.access.afterRender(r.id);
  SC.afterRender && SC.afterRender(r.id);
};
['sales', 'marketing', 'product'].forEach((k) => { SC.views[k] = (el) => SC.views.checklist(el, k); });
const typing = () => { const a = document.activeElement; return a && $('#view').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'checkbox'; };
const rerender = SC.debounce(() => { if (typing()) { pending = true; return; } SC.render(); }, 120);
document.addEventListener('focusout', () => { if (pending) setTimeout(() => { if (!typing() && pending) { pending = false; SC.render(); } }, 50); });
store.on((what) => { if (what === 'readonly') SC.banner('You have view-only access to this shared workspace. Ask the owner for edit access to make changes.', 'warn'); rerender(); });

/* hash routing */
window.addEventListener('hashchange', () => { SC.closeDrawer(); $('#side').classList.remove('on'); SC.render(); window.scrollTo(0, 0); $('#view').focus({ preventScroll: true }); });

/* mobile menu */
$('#menuBtn').onclick = () => { $('#side').classList.add('on'); $('#scrim').classList.add('on'); };
$('#scrim').onclick = () => { SC.closeDrawer(); SC.closeCopilot(); $('#side').classList.remove('on'); $('#scrim').classList.remove('on'); };
$('#copilotBtn').onclick = () => SC.openCopilot();
const openCp = SC.openCopilot; SC.openCopilot = function () { if (!SC.access.can('copilot')) { SC.toast('Copilot isn’t turned on for you. Ask an Administrator.'); return; } return openCp.apply(this, arguments); };
$('#startBtn').onclick = () => { location.hash = '#start'; };
$('#helpBtn').onclick = () => { const r = route(); location.hash = '#guide' + (r.id === 'guide' || r.id === 'start' ? '' : '/' + r.id); };

/* search palette */
function palette() {
  SC.modal(`<div class="palette"><h2>Search everything</h2><input type="search" id="palQ" placeholder="Items, owners, evidence, decisions, KPIs, pages…" aria-label="Search"><div class="pal-list" id="palL"></div></div>`, (m) => {
    const q = $('#palQ', m), L = $('#palL', m); let sel = 0, res = [];
    const draw = () => {
      const t = q.value.trim().toLowerCase(); const d = store.data;
      const pages = visible().map((r) => ({ t: r.label, s: 'Page', go: () => { location.hash = '#' + r.id; } }));
      let pool = pages.concat(d.items.map((i) => ({ t: i.id + ' · ' + i.item, s: i.cat + ' · ' + (i.owner || 'unassigned') + ' · ' + i.status, k: i.dod + ' ' + i.workstream + ' ' + i.owner, sec: SC.CAT_KEY[i.cat], go: () => SC.editItem(i.id) })),
        d.evidence.map((e) => ({ t: e.id + ' · ' + (e.metric || e.recordType || 'Evidence'), s: 'Evidence · ' + (e.category || ''), k: e.narrative, sec: 'evidence', go: () => SC.editEvidence(e.id) })),
        d.recs.map((r) => ({ t: r.id + ' · ' + (r.checklistId || '') + ' → ' + (r.propStatus || ''), s: 'Recommendation · ' + (r.decision || 'Pending Review'), k: r.summary, sec: 'recommendations', go: () => SC.editRec(r.id) })),
        d.decisions.map((x) => ({ t: x.id + ' · ' + (x.checklistRef || ''), s: 'Decision · ' + (x.decision || ''), k: x.rationale, sec: 'decisions', go: () => SC.editDecision(x.id) })),
        d.kpis.map((k) => ({ t: k.kpi + (k.week ? ' · ' + SC.fmtShort(k.week) : ''), s: 'KPI · ' + k.category, sec: 'kpis', go: () => SC.editKpi(k.id) })),
        d.roleitems.map((i) => ({ t: i.id + ' · ' + i.item, s: i.cat + ' · ' + (i.owner || 'unassigned') + ' · ' + i.status, k: i.dod + ' ' + i.workstream, sec: i.cat === 'Foundation' ? 'foundation' : String(i.cat).toLowerCase(), go: () => SC.editItem(i.id) })),
        d.opps.map((o) => ({ t: o.id + ' · ' + o.name, s: 'Opportunity · ' + (o.agency || '') + ' · ' + o.stage, k: o.solicitation + ' ' + o.notes, sec: 'opportunities', go: () => SC.editOpp(o.id) })),
        d.contracts.map((o) => ({ t: o.id + ' · ' + o.name, s: 'Contract · ' + (o.agency || ''), k: o.number, sec: 'contracts', go: () => SC.editContract(o.id) })),
        d.risks.map((o) => ({ t: o.id + ' · ' + o.title, s: 'Risk · ' + (o.role || ''), k: o.mitigation, sec: 'risks', go: () => SC.editRisk(o.id) })),
        d.compliance.map((o) => ({ t: o.name, s: 'Compliance · ' + (o.category || ''), sec: 'compliance', go: () => SC.editComp(o.id) })),
        d.okrs.map((o) => ({ t: o.objective, s: 'OKR · ' + o.role + ' · ' + o.quarter, sec: 'okrs', go: () => SC.editOkr(o.id) })),
        d.integrations.map((o) => ({ t: o.name, s: 'Integration · ' + (o.status || ''), sec: 'integrations', go: () => SC.editIntegration(o.id) })));
      pool = pool.filter((p) => !p.sec || SC.access.can(p.sec));
      res = (t ? pool.filter((p) => (p.t + ' ' + p.s + ' ' + (p.k || '')).toLowerCase().includes(t)) : pages).slice(0, 40); sel = Math.min(sel, res.length - 1);
      L.innerHTML = res.map((p, i) => `<div class="pal-item ${i === sel ? 'on' : ''}" data-i="${i}" role="option"><div style="flex:1;min-width:0"><div>${esc(p.t)}</div><div class="t2">${esc(p.s)}</div></div></div>`).join('') || '<p class="muted" style="padding:12px">No matches.</p>';
    };
    const go = (i) => { const p = res[i]; if (!p) return; SC.closeModal(); p.go(); };
    q.addEventListener('input', () => { sel = 0; draw(); });
    q.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { sel = Math.min(res.length - 1, sel + 1); draw(); e.preventDefault(); } if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } if (e.key === 'Enter') go(sel); });
    L.addEventListener('click', (e) => { const it = e.target.closest('[data-i]'); if (it) go(+it.dataset.i); });
    draw(); q.focus();
  });
}
$('#searchBtn').onclick = palette;
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); }
  if (e.key === 'Escape') { if ($('#modal').classList.contains('on')) SC.closeModal(); else { SC.closeDrawer(); SC.closeCopilot(); $('#side').classList.remove('on'); $('#scrim').classList.remove('on'); } }
});
SC.guide = function () {
  SC.modal(`<h2>How the CGO workspace runs</h2><p class="muted" style="margin-bottom:14px">A weekly rhythm in five steps. Every field in every editor explains itself on the right.</p>
  <ol class="steps"><li><span><b>Own every item.</b> In Sales, Marketing and Product Direction, give each active item an owner, status, priority, target date and a measurable KPI. Health and AI priority rank calculate themselves.</span></li>
  <li><span><b>Log the week’s evidence.</b> Add CRM numbers, customer feedback, risks and market signals on Weekly evidence. Complete rows are ready for AI.</span></li>
  <li><span><b>Let Copilot propose; you decide.</b> Copilot (or the rule-based assistant) drafts recommendations. Approve to apply the change to the checklist and log the decision with an outcome review date.</span></li>
  <li><span><b>Measure.</b> Enter weekly KPI actuals and keep the Benchmark Selector current so pipeline coverage and budget balance stay true.</span></li>
  <li><span><b>Brief the team on Monday.</b> The Monday brief writes itself from approvals, priorities and the decision queue — edit, copy, send. Use “Add to Outlook” links to put every follow-up on the calendar.</span></li></ol>
  <p class="small" style="margin-top:14px"><b>Running the whole company?</b> Start at <a href="#company" data-close>Company setup</a>, then the <a href="#exec" data-close>Executive overview</a> for CFO, COO, CGO, CMO, CTO and CHRO plans, the GovCon pipeline and <a href="#integrations" data-close>Integrations</a>.</p><p class="small muted" style="margin-top:8px">Shortcuts: Ctrl/⌘ K search · Esc closes panels · drag tiles in Customize dashboard · drag cards on checklist boards.</p>
  <div class="row" style="margin-top:16px;flex-wrap:wrap"><button class="btn ghost" data-close>Close</button><span class="spacer"></span><a class="btn" href="#guide" data-close>Read the user guide</a><a class="btn primary" href="#start" data-close>Get started — step by step</a></div>`);
};

/* boot */
SC.render();
store.start().then(() => {
  SC.access.init();
  if (store.mode === 'local') SC.banner('<span>Working in <b>this browser only</b> — open this page from Claude to use the shared, synced workspace. Use <a href="#data">Data &amp; export</a> to back up.</span>', '', true);
  SC.render();
});
try { if (!localStorage.getItem('sidecar-cgo-seen')) { localStorage.setItem('sidecar-cgo-seen', '1'); setTimeout(SC.guide, 900); } } catch (e) { /* ignore */ }
})(window.SC);
