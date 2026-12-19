/* Sidecar Copilot — an agent that reads the workspace through tools and proposes changes for human approval */
(function (SC) {
'use strict';
const { esc, $, $$, store } = SC;
const A = { history: [], busy: false, ctrl: null, sample: undefined, tab: 'chat', created: [] };
const CHIPS = ['Give me the executive operating review', 'Which GovCon pursuits should we bid?', 'What should I focus on this week?', 'Where is our growth investment out of balance?', 'Which items are overdue or blocked, and who owns them?', 'Turn ready evidence into recommendations', 'Draft outreach for the top 3 priorities', 'Write my Monday brief'];
const SYSTEM = `You are Sidecar Copilot, the chief-of-staff agent inside the Sidecar AI CGO Command Center used by a Chief Growth Officer.
The workspace mirrors their CGO workbook: Sales, Marketing and Product Direction checklists (each item has ID, workstream, owner, status, priority, target date, KPI, next action, health and an AI priority score), Weekly Evidence, AI Recommended Updates (human approval queue), a Decision & Approval Log, Weekly KPI History, a Benchmark Selector (revenue, target, pipeline coverage, marketing and R&D budgets vs benchmark ranges) and a Monday Executive Brief.
It also runs the whole company's operating plan: Executive operations (CFO, COO, CGO, CMO, CTO, CHRO responsibility lists with IDs like CFO-03, quarterly OKRs, a risk register, operating cadence, an 18-month cash plan and department budgets), a Launch foundation checklist (F-01…) for new companies, GovCon (capture pipeline with bid/no-bid gates, contracts and backlog, SAM.gov / SBA / CMMC compliance renewals) and an Integrations hub (CRMs, SAM.gov, GovWin, USAspending, accounting tools via Claude connectors, file import or scheduled Claude tasks).
Rules:
- Always ground answers in tool results; call get_overview first when you need the big picture. Cite item IDs (S-07, M-12, P-03), evidence IDs and money figures.
- You never change checklist items directly. To recommend a change, call propose_update — it lands in AI Recommended Updates as Pending Review for the CGO to approve. Only propose when the user asks for proposals, recommendations or updates.
- propose_update also works for executive responsibilities (CFO-01, COO-02, F-03…). add_okr and add_risk create planning records directly — use them only when the user asks you to add or draft OKRs or risks.
- For federal work, be precise about FAR, SAM.gov, set-asides and CMMC, and say when the user should confirm with a contracting officer, counsel or a PTAC/APEX Accelerator.
- log_evidence only when the user gives you new facts to record. save_brief_sections only when asked to write the Monday brief.
- Be concise and executive: short paragraphs or tight bullet lists, plain text (no markdown tables, no headings with #). Lead with the answer, then the 3–5 moves, each with an owner and date when known.
- Today is ${'{TODAY}'}.`;

function compactItem(i) { return { id: i.id, cat: i.cat, workstream: i.workstream, item: i.item, owner: i.owner || null, status: i.status, priority: i.priority, targetDate: i.targetDate || null, health: SC.health(i), score: SC.score(i), kpi: i.kpi || null, actual: i.actual || null, nextAction: i.nextAction || null }; }
const TOOLS = () => [
  { name: 'get_overview', description: 'Workspace snapshot: completion and risk by function, investment balance vs benchmark, review queue counts, and the current rule-based insights.', inputSchema: { type: 'object', properties: {} },
    execute() { const s = SC.summary(store.data.items), b = SC.bench(store.cfg(), store.data.bench);
      return { today: SC.todayStr(), execution: SC.CATS.concat(['Overall']).map((c) => ({ category: c, active: s[c].active, complete: s[c].complete, inProgress: s[c].inProgress, atRiskOrBlocked: s[c].riskBlocked, overdue: s[c].overdue, dueSoon: s[c].dueSoon, unowned: s[c].noOwner, completionPct: Math.round(s[c].pct * 100) })),
        investment: { profile: b.b.profile, mode: b.b.mode, revenue: b.rev, revenueTarget: b.tgt, requiredPipeline: b.reqPipe, currentPipeline: b.pipe, pipelineGap: b.gap, coverageNow: +b.coverageNow.toFixed(2), coverageTarget: b.cov, marketingPctOfRevenue: +(b.mPct * 100).toFixed(1), marketingRangePct: [b.b.mLo * 100, b.b.mHi * 100], marketingGapVsLow: b.mGap, rdPctOfRevenue: +(b.pPct * 100).toFixed(1), rdRangePct: [b.b.pLo * 100, b.b.pHi * 100], rdGapVsLow: b.pGap, nextActions: b.next },
        queue: { evidence: store.data.evidence.length, pendingRecommendations: store.data.recs.filter((r) => (r.decision || 'Pending Review') === 'Pending Review').length, decisions: store.data.decisions.length },
        alignment: store.data.align.map((a) => ({ q: a.q, owner: a.owner, status: a.status, reviewDate: a.reviewDate })),
        insights: SC.insights().map((i) => i.text + ' — ' + i.sub) }; } },
  { name: 'list_items', description: 'List checklist items, optionally filtered. Returns compact rows sorted by AI priority score (highest first).', inputSchema: { type: 'object', properties: { category: { type: 'string', enum: SC.CATS }, health: { type: 'string', enum: ['Overdue', 'Due Soon', 'On Track', 'No Date', 'At Risk', 'Blocked', 'Complete', 'N/A'] }, status: { type: 'string', enum: SC.STATUSES }, owner: { type: 'string' }, query: { type: 'string', description: 'text search' }, limit: { type: 'number' } } },
    execute(a) { a = a || {}; let L = store.data.items.filter((i) => (!a.category || i.cat === a.category) && (!a.health || SC.health(i) === a.health) && (!a.status || i.status === a.status) && (!a.owner || (i.owner || '').toLowerCase().includes(a.owner.toLowerCase())) && (!a.query || (i.item + ' ' + i.dod + ' ' + i.workstream).toLowerCase().includes(a.query.toLowerCase())));
      L.sort((x, y) => (SC.score(y) ?? -1) - (SC.score(x) ?? -1)); return { count: L.length, items: L.slice(0, Math.min(40, a.limit || 25)).map(compactItem) }; } },
  { name: 'get_item', description: 'Full detail of one checklist item including definition of done, notes, AI next step and prepared outreach.', inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
    execute(a) { const i = SC.anyItem(String(a.id).toUpperCase()); if (!i) throw new Error('No item ' + a.id); return Object.assign(compactItem(i), { dod: i.dod, notes: i.notes, aiNext: i.aiNext, channel: i.channel, preparedOutreach: SC.outreach(i, store.cfg().signer) }); } },
  { name: 'list_evidence', description: 'Weekly evidence rows with completeness, review priority and readiness.', inputSchema: { type: 'object', properties: {} },
    execute() { return store.data.evidence.map((e) => { const c = SC.evCalc(e); return { id: e.id, date: e.date, category: e.category, recordType: e.recordType, source: e.sourceName, ref: e.ref, metric: e.metric, current: e.cur, prior: e.prior, unit: e.unit, narrative: e.narrative, owner: e.owner, reviewStatus: e.reviewStatus, completenessPct: c.comp == null ? null : Math.round(c.comp * 100), priority: c.priority, readiness: c.readiness, alreadyRecommended: store.data.recs.some((r) => (r.sources || '').includes(e.id)) }; }); } },
  { name: 'list_recommendations', description: 'AI recommended updates with decision status and priority.', inputSchema: { type: 'object', properties: { decision: { type: 'string', enum: SC.APPROVALS } } },
    execute(a) { return store.data.recs.filter((r) => !a || !a.decision || (r.decision || 'Pending Review') === a.decision).map((r) => { const c = SC.recCalc(r); return { id: r.id, category: r.category, checklistId: r.checklistId, from: r.curStatus, to: r.propStatus, confidence: r.confidence, risk: r.risk, summary: r.summary, nextAction: r.propNext, owner: r.propOwner, due: r.propDue, decision: r.decision || 'Pending Review', readiness: c.readiness, priorityScore: c.score }; }); } },
  { name: 'list_decisions', description: 'Decision & approval log with outcome review status.', inputSchema: { type: 'object', properties: {} },
    execute() { return store.data.decisions.map((x) => ({ id: x.id, recId: x.recId, ref: x.checklistRef, decision: x.decision, maker: x.maker, reviewDate: x.reviewDate, result: x.result, status: SC.decCalc(x).status })); } },
  { name: 'list_kpis', description: 'Weekly KPI history rows (target, actual, variance, status). Optional KPI name filter.', inputSchema: { type: 'object', properties: { kpi: { type: 'string' } } },
    execute(a) { return store.data.kpis.filter((k) => !a || !a.kpi || (k.kpi || '').toLowerCase().includes(a.kpi.toLowerCase())).map((k) => { const c = SC.kpiCalc(k); return { week: k.week || null, category: k.category, kpi: k.kpi, target: k.target, actual: k.actual, unit: k.unit, variance: c.variance, status: c.status, verified: k.verified }; }); } },
  { name: 'get_exec_overview', description: 'Company-level snapshot: company profile, each executive role (responsibility completion, overdue, OKR progress, open risks, budget), cash runway and burn, GovCon pipeline totals, compliance alerts and executive alerts.', inputSchema: { type: 'object', properties: {} },
    execute() { const d = store.data, f = SC.finance(store.fin()), c = store.company();
      return { company: { name: c.name, stage: c.stage, model: c.model, govcon: c.govcon, naics: c.naics, team: { CFO: c.cfo, COO: c.coo, CGO: c.cgo, CMO: c.cmo, CTO: c.cto, CHRO: c.chro } },
        finance: { cash: SC.num(store.fin().cash), monthlyBurn: Math.round(f.burn), runwayMonths: f.runway === Infinity ? 'cash-flow positive or not entered' : +f.runway.toFixed(1), cashOutMonth: f.zero, breakevenMonth: f.breakeven, minRunway: store.fin().minRunway },
        roles: SC.ROLE_CATS.map((r) => { const L = d.roleitems.filter((i) => i.cat === r), s = SC.summary(L, [r])[r], ok = d.okrs.filter((o) => o.role === r); return { role: r, active: s.active, complete: s.complete, overdue: s.overdue, atRiskOrBlocked: s.riskBlocked, okrs: ok.map((o) => ({ id: o.id, objective: o.objective, progressPct: Math.round(SC.okrCalc(o).prog * 100), status: SC.okrCalc(o).status })), openRisks: d.risks.filter((x) => x.role === r && x.status !== 'Closed').length, budget: d.budgets.filter((b) => b.role === r).map((b) => ({ dept: b.dept, plan: SC.num(b.planned), forecast: SC.budgetCalc(b).fy, status: SC.budgetCalc(b).status })) }; }),
        govcon: (() => { const o = d.opps.map(SC.oppCalc).filter((x) => x.open); return { openPursuits: o.length, openValue: o.reduce((a, x) => a + x.value, 0), weighted: Math.round(o.reduce((a, x) => a + x.weighted, 0)), contracts: d.contracts.length }; })(),
        complianceAlerts: d.compliance.filter((x) => ['Expired', 'Renew now', 'Renew soon'].includes(SC.compCalc(x).status)).map((x) => x.name + ' — ' + SC.compCalc(x).status),
        alerts: SC.execAlerts().map((a) => a.text + ' — ' + a.sub) }; } },
  { name: 'list_role_items', description: 'Executive responsibility items for one role (CFO, COO, CGO, CMO, CTO, CHRO or Foundation), sorted by AI priority.', inputSchema: { type: 'object', properties: { role: { type: 'string', enum: SC.ROLE_CATS } }, required: ['role'] },
    execute(a) { const L = store.data.roleitems.filter((i) => i.cat === a.role).sort((x, y) => (SC.score(y) ?? -1) - (SC.score(x) ?? -1)); return L.map(compactItem); } },
  { name: 'list_opportunities', description: 'GovCon / capture pipeline opportunities with stage, value, Pwin, weighted value, gate score and next deadline.', inputSchema: { type: 'object', properties: { openOnly: { type: 'boolean' } } },
    execute(a) { return store.data.opps.map((o) => Object.assign({ o }, SC.oppCalc(o))).filter((x) => !a || !a.openOnly || x.open).map((x) => ({ id: x.o.id, name: x.o.name, agency: x.o.agency, solicitation: x.o.solicitation, setAside: x.o.setAside, vehicle: x.o.vehicle, contractType: x.o.ctype, stage: x.o.stage, value: x.value, pwinPct: Math.round(x.p * 100), weighted: Math.round(x.weighted), gatePct: x.gate == null ? null : Math.round(x.gate * 100), gateRecommendation: x.rec, nextDeadline: x.next, owner: x.o.owner, partners: x.o.partners })); } },
  { name: 'list_contracts_and_compliance', description: 'Active contracts (ceiling, funded, invoiced, burn, PoP end) and compliance registrations with renewal status.', inputSchema: { type: 'object', properties: {} },
    execute() { return { contracts: store.data.contracts.map((c) => { const x = SC.contractCalc(c); return { id: c.id, name: c.name, agency: c.agency, type: c.ctype, ceiling: x.ceil, funded: x.fund, invoiced: x.inv, burnPct: Math.round(x.burn * 100), popEnd: c.popEnd, alert: x.alert, cpars: c.cpars }; }), compliance: store.data.compliance.map((c) => ({ id: c.id, name: c.name, category: c.category, owner: c.owner, expires: c.expires, status: SC.compCalc(c).status })) }; } },
  { name: 'list_risks_and_cadence', description: 'Risk register (likelihood, impact, score, mitigation) and the operating cadence with next dates.', inputSchema: { type: 'object', properties: {} },
    execute() { return { risks: store.data.risks.map((x) => ({ id: x.id, title: x.title, role: x.role, category: x.category, owner: x.owner, likelihood: x.likelihood, impact: x.impact, score: SC.riskCalc(x).score, status: x.status, mitigation: x.mitigation, reviewDate: x.reviewDate })), cadence: store.data.cadence.map((x) => ({ name: x.name, role: x.role, frequency: x.frequency, next: SC.cadenceCalc(x).next, status: SC.cadenceCalc(x).status })) }; } },
  { name: 'add_okr', description: 'Create a quarterly OKR for an executive. Only when the user asks to add or draft OKRs.', inputSchema: { type: 'object', properties: { role: { type: 'string', enum: SC.ROLES.concat(['Company']) }, quarter: { type: 'string', description: 'YYYY-Q#' }, objective: { type: 'string' }, owner: { type: 'string' }, keyResults: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, start: { type: 'number' }, target: { type: 'number' }, unit: { type: 'string' } }, required: ['name', 'start', 'target'] } } }, required: ['role', 'objective', 'keyResults'] },
    execute(a) { const o = { id: store.nextId('okrs', 'O', 2), quarter: /^\d{4}-Q[1-4]$/.test(a.quarter || '') ? a.quarter : SC.quarterOf(), role: a.role, objective: a.objective, owner: a.owner || '', status: 'Auto', krs: (a.keyResults || []).slice(0, 5).map((k) => ({ name: k.name, start: k.start, target: k.target, current: k.start, unit: k.unit || '' })), notes: 'Drafted by Copilot.' }; store.save('okrs', o); A.created.push(o.id); return { created: o.id }; } },
  { name: 'add_risk', description: 'Add a risk to the register. Only when the user asks to add risks.', inputSchema: { type: 'object', properties: { title: { type: 'string' }, category: { type: 'string', enum: SC.RISK_CATS }, role: { type: 'string', enum: SC.ROLES }, likelihood: { type: 'number', description: '1-5' }, impact: { type: 'number', description: '1-5' }, mitigation: { type: 'string' }, trigger: { type: 'string' } }, required: ['title', 'role', 'likelihood', 'impact', 'mitigation'] },
    execute(a) { const cl = (v) => String(Math.min(5, Math.max(1, Math.round(+v || 3)))); const r = { id: store.nextId('risks', 'R', 2), title: a.title, category: a.category || 'Operational', role: a.role, owner: '', likelihood: cl(a.likelihood), impact: cl(a.impact), status: 'Open', mitigation: a.mitigation, trigger: a.trigger || '', reviewDate: SC.addDays(SC.todayStr(), 14) }; store.save('risks', r); A.created.push(r.id); return { created: r.id }; } },
  { name: 'propose_update', description: 'Create an AI Recommended Update (Pending Review) proposing a change to a checklist item. The CGO approves before anything changes. Use for every recommendation you make.', inputSchema: { type: 'object', properties: {
      checklistId: { type: 'string', description: 'e.g. S-07' }, proposedStatus: { type: 'string', enum: SC.STATUSES }, confidence: { type: 'number', description: '0-100' }, evidenceSummary: { type: 'string', description: 'facts and growth implication, 1-3 sentences' }, sources: { type: 'string', description: 'evidence IDs, KPI names or tool facts used' },
      proposedNextAction: { type: 'string' }, proposedOwner: { type: 'string' }, proposedDueDate: { type: 'string', description: 'YYYY-MM-DD' }, risk: { type: 'string', enum: SC.RISKS }, proposedKpi: { type: 'string' } }, required: ['checklistId', 'proposedStatus', 'evidenceSummary', 'proposedNextAction', 'risk'] },
    execute(a) { const it = SC.anyItem(String(a.checklistId).toUpperCase()); if (!it) throw new Error('No checklist item ' + a.checklistId);
      const r = { id: store.nextId('recs', 'AI'), week: SC.mondayOf(), category: it.cat, checklistId: it.id, curStatus: it.status, propStatus: a.proposedStatus, confidence: a.confidence == null ? 70 : Math.max(0, Math.min(100, Math.round(a.confidence))), summary: a.evidenceSummary, sources: a.sources || 'Copilot analysis of workspace data', propKpi: a.proposedKpi || '', propNext: a.proposedNextAction, propOwner: a.proposedOwner || it.owner || '', propDue: /^\d{4}-\d{2}-\d{2}$/.test(a.proposedDueDate || '') ? a.proposedDueDate : SC.addDays(SC.todayStr(), 14), risk: a.risk, decision: 'Pending Review', approvedBy: '', decisionDate: '', notes: 'Proposed by Sidecar Copilot.' };
      store.save('recs', r); A.created.push(r.id); return { created: r.id, status: 'Pending Review' }; } },
  { name: 'log_evidence', description: 'Record a new weekly evidence row from facts the user gave you.', inputSchema: { type: 'object', properties: { category: { type: 'string', enum: SC.CATS_X }, recordType: { type: 'string', enum: SC.RECORD_TYPES }, sourceType: { type: 'string', enum: SC.SOURCE_TYPES }, sourceName: { type: 'string' }, ref: { type: 'string' }, metric: { type: 'string' }, current: { type: 'number' }, prior: { type: 'number' }, unit: { type: 'string' }, narrative: { type: 'string' }, owner: { type: 'string' } }, required: ['category', 'narrative'] },
    execute(a) { const e = { id: store.nextId('evidence', 'E'), date: SC.todayStr(), sourceType: a.sourceType || 'Other', sourceName: a.sourceName || 'Copilot conversation', category: a.category, recordType: a.recordType || 'Activity', ref: a.ref || '', metric: a.metric || '', cur: a.current ?? '', prior: a.prior ?? '', unit: a.unit || '', narrative: a.narrative, owner: a.owner || store.me || '', reviewStatus: 'Unreviewed', dueDate: SC.addDays(SC.todayStr(), 3) }; store.save('evidence', e); A.created.push(e.id); return { created: e.id }; } },
  { name: 'save_brief_sections', description: 'Write sections of the Monday Executive Brief. Only when the user asks for the brief.', inputSchema: { type: 'object', properties: { exec: { type: 'string' }, sales: { type: 'string' }, marketing: { type: 'string' }, product: { type: 'string' }, cross: { type: 'string' } } },
    execute(a) { const p = {}; ['exec', 'sales', 'marketing', 'product', 'cross'].forEach((k) => { if (a[k]) p[k] = a[k]; }); store.saveBrief(p); return { saved: Object.keys(p) }; } }
];

/* ---------- panel ---------- */
function panel() {
  const c = $('#copilot');
  c.innerHTML = `<div class="d-head"><img src="img/mark.webp" alt="" style="height:30px;width:auto;mix-blend-mode:screen"><div style="flex:1"><h2>Sidecar Copilot</h2><div class="sub">Reads your workspace · proposes, you approve</div></div><button class="icon-btn" id="cpClose" aria-label="Close Copilot">${SC.icon('x')}</button></div>
  <div style="padding:10px 18px 0"><div class="seg" role="tablist"><button role="tab" data-tab="chat" class="${A.tab === 'chat' ? 'on' : ''}">Chat</button><button role="tab" data-tab="ins" class="${A.tab === 'ins' ? 'on' : ''}">Insights</button></div></div>
  <div id="cpBody" style="flex:1;display:flex;flex-direction:column;min-height:0"></div>`;
  $('#cpClose', c).onclick = () => SC.closeCopilot();
  $$('[data-tab]', c).forEach((b) => b.onclick = () => { A.tab = b.dataset.tab; panel(); });
  body();
}
function body() {
  const b = $('#cpBody');
  if (A.tab === 'ins') {
    const ready = store.data.evidence.filter((e) => SC.evCalc(e).readiness === 'Ready for AI Recommendation' && e.reviewStatus !== 'Excluded' && !store.data.recs.some((r) => (r.sources || '').includes(e.id)));
    b.innerHTML = `<div class="chat"><p class="muted small">Rule-based checks that run on every change — no AI call needed.</p>${SC.insightHTML(SC.insights())}
      <div class="card" style="margin-top:6px"><h3 style="margin-bottom:8px">Quick automations</h3><div class="row"><button class="btn sm" id="qaDraft" ${ready.length ? '' : 'disabled'}>Draft ${ready.length} recommendation${ready.length === 1 ? '' : 's'} from evidence</button><button class="btn sm" id="qaOut">Copy outreach for top 5</button></div></div></div>`;
    $$('.ins a', b).forEach((a) => a.addEventListener('click', () => SC.closeCopilot()));
    const d = $('#qaDraft', b); if (d) d.onclick = () => { ready.forEach((e) => SC.draftRecFrom(e, true)); SC.toast('Drafted ' + SC.plural(ready.length, 'recommendation') + '.'); body(); };
    $('#qaOut', b).onclick = () => { const top = store.data.items.filter((i) => SC.score(i) != null).sort((x, y) => SC.score(y) - SC.score(x)).slice(0, 5); SC.copy(top.map((i) => '— ' + i.id + ' ' + i.item + ' —\n' + (SC.outreach(i, store.cfg().signer) || i.nextAction || '')).join('\n\n'), 'Outreach for top 5'); };
    return;
  }
  b.innerHTML = `<div class="chat" id="chat"></div><div class="chips" id="chips"></div><form class="composer" id="cpForm"><textarea id="cpIn" placeholder="Ask about pipeline, priorities, owners, budgets… or tell me new facts to log" aria-label="Message Copilot"></textarea><button class="btn accent" id="cpSend" type="submit">${A.busy ? 'Stop' : 'Send'}</button></form>`;
  drawChat();
  $('#cpForm').onsubmit = (e) => { e.preventDefault(); if (A.busy) { A.ctrl && A.ctrl.abort(); return; } const v = $('#cpIn').value.trim(); if (v) { $('#cpIn').value = ''; ask(v); } };
  $('#cpIn').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#cpForm').requestSubmit(); } });
}
function drawChat() {
  const c = $('#chat'); if (!c) return;
  const intro = `<div class="msg a">Hi${store.me ? ' ' + esc(store.me.split(' ')[0]) : ''} — I’m your growth chief of staff. I can read every checklist, KPI, budget and decision here, find what needs you, and draft recommendations into the approval queue. ${A.sample === null ? '\n\nAI chat isn’t available in this view, so I’ll answer with the built-in analysis.' : ''}</div>`;
  c.innerHTML = intro + A.history.map((m) => m.role === 'tool' ? `<div class="msg tool">${esc(m.content)}</div>` : `<div class="msg ${m.role === 'user' ? 'u' : 'a'}">${esc(m.content)}${m.links ? `<div class="row" style="margin-top:8px">${m.links}</div>` : ''}</div>`).join('');
  c.scrollTop = c.scrollHeight;
  const ch = $('#chips'); if (ch) ch.innerHTML = A.history.length ? '' : CHIPS.map((t) => `<button class="chip" type="button">${esc(t)}</button>`).join('');
  $$('.chip', ch || document.createElement('div')).forEach((b) => b.onclick = () => ask(b.textContent));
  $$('[data-open]', c).forEach((b) => b.onclick = () => { const id = b.dataset.open; SC.closeCopilot(); setTimeout(() => (id.startsWith('AI') ? SC.editRec : id.startsWith('E') ? SC.editEvidence : SC.editItem)(id), 200); });
}
async function getSample() {
  if (A.sample !== undefined) return A.sample;
  try { A.sample = window.claude && window.claude.use ? await window.claude.use('sample') : null; } catch (e) { A.sample = null; }
  return A.sample;
}
async function ask(text) {
  A.history.push({ role: 'user', content: text }); A.busy = true; A.created = []; body();
  const sample = await getSample();
  if (!sample) { A.history.push({ role: 'assistant', content: offline(text) }); A.busy = false; body(); return; }
  const turns = A.history.filter((m) => m.role === 'user' || m.role === 'assistant').map((m) => ({ role: m.role, content: m.content }));
  turns[0] = { role: 'user', content: SYSTEM.replace('{TODAY}', SC.fmtDate(SC.todayStr())) + '\n\n---\n\n' + turns[0].content };
  const live = { role: 'assistant', content: 'Thinking…' }; A.history.push(live); drawChat();
  A.ctrl = new AbortController();
  const tools = TOOLS().map((t) => Object.assign({}, t, { execute: (inp) => { A.history.splice(A.history.indexOf(live), 0, { role: 'tool', content: '⚙ ' + t.name.replace(/_/g, ' ') + (inp && inp.checklistId ? ' · ' + inp.checklistId : '') }); drawChat(); return t.execute(inp || {}); } }));
  try {
    const res = await sample(turns, { tools, signal: A.ctrl.signal, cache: false, modelTier: 'default', onText: ({ text: t }) => { live.content = t; const last = $$('#chat .msg.a'); const el = last[last.length - 1]; if (el) { el.textContent = t; $('#chat').scrollTop = 1e9; } } });
    live.content = (res && res.text) || live.content;
  } catch (e) {
    if (e && e.code === 'not_granted') { A.sample = null; live.content = 'AI chat was not allowed, so here is the built-in analysis instead.\n\n' + offline(text); }
    else if (e && e.code === 'rate_limited') live.content = 'I’m being rate-limited right now. Give it a minute and ask again.' + (e.text ? '\n\n' + e.text : '');
    else if (e && (e.name === 'AbortError' || e.code === 'aborted')) live.content = (e.text || live.content.replace('Thinking…', '')) + '\n\n(stopped)';
    else live.content = (e && e.text ? e.text + '\n\n' : '') + 'Something went wrong: ' + (e && (e.message || e.code) || 'unknown error');
  }
  if (A.created.length) live.links = A.created.map((id) => `<button class="btn sm" type="button" data-open="${esc(id)}">Open ${esc(id)}</button>`).join('') + (A.created.some((id) => id.startsWith('AI')) ? '<a class="btn sm ghost" href="#recommendations">Approval queue</a>' : '');
  A.busy = false; A.ctrl = null; body();
}
/* built-in answers when AI is unavailable */
function offline(q) {
  const s = q.toLowerCase(), items = store.data.items, b = SC.bench(store.cfg(), store.data.bench);
  const top = (L, n) => L.slice(0, n || 5).map((i) => '• ' + i.id + ' ' + i.item + ' — ' + (i.owner || 'unassigned') + (i.targetDate ? ', ' + SC.fmtShort(i.targetDate) : '') + ' (' + SC.health(i) + ', score ' + SC.score(i) + ')').join('\n');
  const ranked = items.filter((i) => SC.score(i) != null).sort((x, y) => SC.score(y) - SC.score(x));
  if (/exec|operating review|cfo|coo|cmo|cto|runway|okr/.test(s)) { const al = SC.execAlerts(); return 'Executive operating review:\n' + (al.length ? al.map((a) => '• ' + a.text + (a.sub ? ' — ' + a.sub : '')).join('\n') : '• No executive alerts right now.') + '\n\nOpen the Executive overview for each role’s plan, OKRs, risks and budget.'; }
  if (/govcon|bid|capture|sam\.gov|opportunit|federal/.test(s)) { const o = store.data.opps.map((x) => Object.assign({ x }, SC.oppCalc(x))).filter((c) => c.open).sort((a, b2) => b2.weighted - a.weighted); return o.length ? 'Open pursuits by weighted value:\n' + o.slice(0, 8).map((c) => '• ' + c.x.id + ' ' + c.x.name + ' — ' + c.x.stage + ', ' + SC.money(c.value, 1) + ' × ' + Math.round(c.p * 100) + '% = ' + SC.money(c.weighted, 1) + '; gate: ' + c.rec).join('\n') + '\n\nScore all six gate criteria before committing proposal spend.' : 'No open pursuits yet. Add them on Capture pipeline, pull deals from Pipedrive, or import a SAM.gov / GovWin export on Integrations.'; }
  if (/budget|invest|balance|benchmark|pipeline|spend/.test(s)) return 'Investment balance (' + b.b.profile + ', ' + b.b.mode + '):\n• Pipeline: ' + SC.money(b.pipe, 1) + ' vs ' + SC.money(b.reqPipe, 1) + ' required (' + b.coverageNow.toFixed(1) + 'x of ' + b.cov + 'x). ' + b.pipeAction + '\n• Marketing: ' + SC.pct(b.mPct, 1) + ' of revenue vs ' + SC.pct(b.b.mLo, 1) + '–' + SC.pct(b.b.mHi, 1) + '. ' + b.mAction + '\n• Product/R&D: ' + SC.pct(b.pPct, 1) + ' vs ' + SC.pct(b.b.pLo, 1) + '–' + SC.pct(b.b.pHi, 1) + '. ' + b.pAction + '\n\nNext: ' + b.next[3];
  if (/overdue|blocked|risk|late/.test(s)) { const L = ranked.filter((i) => ['Overdue', 'Blocked', 'At Risk'].includes(SC.health(i))); return L.length ? 'Overdue, blocked or at-risk items:\n' + top(L, 10) : 'Nothing is overdue, blocked or at risk. ' + SC.plural(ranked.filter((i) => SC.health(i) === 'No Date').length, 'open item') + ' still need target dates.'; }
  if (/evidence|recommend/.test(s)) { const ready = store.data.evidence.filter((e) => SC.evCalc(e).readiness === 'Ready for AI Recommendation'); return ready.length ? SC.plural(ready.length, 'evidence row') + ' are ready. Open the Insights tab and use “Draft recommendations from evidence”.' : 'No evidence rows are complete yet. Log evidence with all 8 required fields and I can draft recommendations.'; }
  if (/brief|monday/.test(s)) return SC.briefText().email;
  if (/outreach|message|email/.test(s)) return ranked.slice(0, 3).map((i) => '— ' + i.id + ' —\n' + (SC.outreach(i, store.cfg().signer) || i.nextAction || i.aiNext)).join('\n\n');
  return 'Top priorities by AI score:\n' + top(ranked, 5) + '\n\nWhat needs you:\n' + SC.insights().slice(0, 4).map((i) => '• ' + i.text).join('\n');
}
SC.openCopilot = function (prompt) {
  SC.closeDrawer(); const c = $('#copilot'); A.tab = 'chat'; panel(); c.classList.add('on'); $('#scrim').classList.add('on');
  if (prompt) ask(prompt); else setTimeout(() => { const i = $('#cpIn'); i && i.focus(); }, 260);
};
SC.closeCopilot = function (keepScrim) { $('#copilot').classList.remove('on'); if (!keepScrim && !$('#drawer').classList.contains('on')) $('#scrim').classList.remove('on'); };
SC.copilotRefresh = () => { if ($('#copilot').classList.contains('on') && A.tab === 'ins') body(); };
})(window.SC);
