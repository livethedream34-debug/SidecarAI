/* Get started walkthrough (progress-tracked steps + on-page coach bar) and the full User Guide with links to every section */
(function (SC) {
'use strict';
const { esc, $, $$, store } = SC;
const V = SC.views;
const LS = 'sidecar-cgo-start', COACH = 'sidecar-cgo-coach';
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } } };
const n = SC.num;
const L = (route, label) => `<a href="#${route}">${esc(label)}</a>`;

/* ================= THE STEPS ================= */
const PHASES = [
  ['setup', 'Phase 1 · Set up your workspace', 'About 15 minutes. Tell the platform who you are, who runs each function and what kind of company this is.'],
  ['connect', 'Phase 2 · Foundation & connections', 'Get the company legally ready to sell, and bring data in from the tools you already use.'],
  ['plan', 'Phase 3 · Build the plan', 'Money, goals, owners and risks — what every executive is accountable for this quarter.'],
  ['run', 'Phase 4 · Run the weekly rhythm', 'The loop you repeat every week: evidence in, decisions out, brief sent.']
];
const STEPS = [
  { id: 'me', phase: 'setup', title: 'Tell the platform your name', route: 'data', where: 'Setup → Data & export → “Your name”', hl: '#meName',
    what: 'Your name is stamped on every record you save, approval you make and decision you log, and appears in the Change history, so the team can see who changed what and when.',
    how: ['Open Data & export.', 'In the shared workspace your name fills in automatically from Team & access (or your Claude account). Check it under “Signed in as”.', 'In a browser-only copy, type your name in “Your name” and click anywhere else. It saves automatically.'],
    done: () => !!store.me },
  { id: 'team', phase: 'setup', title: 'Add your team and set their access', route: 'team', where: 'Admin → Team & access', hl: '#tmAdd',
    what: 'Decide who can use the platform. Administrators have full access; Members see only the sections you choose, each as Edit or View only.',
    how: ['Open Team & access (Administrators only).', 'Add yourself first with “Add me as Administrator”.', 'For each employee, enter their name and the email of their Claude account, then choose Administrator or Member.', 'For a Member, use the Section access dropdowns to set each left-hand section to Edit, View only or No access.', 'Use “Preview as” to see the platform exactly as they will.', 'Share the artifact with them: Editor for Administrators, Contributor for Members who edit, Viewer for view-only Members.'],
    done: () => (store.data.team || []).length > 0, optional: () => !SC.access.isAdmin() },
  { id: 'company', phase: 'setup', title: 'Complete the company profile', route: 'company', where: 'Setup → Company setup', hl: '#coForm',
    what: 'Stage and business model tailor the workspace: a startup sees the launch foundation first; a government contractor gets the GovCon section.',
    how: ['Open Company setup.', 'Enter the company name, then choose the stage (Startup, Early, Growth or Mature).', 'Choose the business model. Pick “Government contractor” or “Hybrid” if you sell to agencies.', 'Set “Sells to government?” — choosing No hides the GovCon section.', 'If registered with SAM.gov, add your UEI, CAGE code and primary NAICS codes.', 'Everything saves as you type.'],
    done: () => { const c = store.company(); return !!(c.name && c.stage && c.model); } },
  { id: 'team', phase: 'setup', title: 'Name your executive team', route: 'company', where: 'Setup → Company setup → Executive team', hl: '#f-cfo',
    what: 'Each executive (CFO, COO, CGO, CMO, CTO) owns a plan page, OKRs, risks and budget lines. Naming them routes work and alerts to the right person.',
    how: ['Scroll to “Executive team” on Company setup.', 'Type a name for each role. If one person covers two roles (common in startups), enter them in both.', 'The Executive overview stops flagging “No owner named” once all five are set.'],
    done: () => SC.ROLES.every((r) => store.company()[r.toLowerCase()]) },
  { id: 'foundation', phase: 'connect', title: 'Work the launch foundation checklist', route: 'foundation', where: 'Setup → Launch foundation', hl: '#view .tbl-wrap',
    what: 'The ten one-time setup items a company needs before it can sell: entity and EIN, bank accounts, accounting, contracts, insurance, SAM.gov, NAICS, SBA certifications and baseline cybersecurity.',
    how: ['Open Launch foundation.', 'For each item, click the row to open it. Every field explains itself on the right.', 'Set an owner and target date, then change the status as you go (right in the list, or drag cards in Board view).', 'Mark items Not Applicable if they do not apply (for example SBA certifications you are not eligible for).'],
    optional: () => /Growth|Mature/.test(store.company().stage || ''), done: () => store.data.roleitems.filter((i) => i.cat === 'Foundation' && (i.status === 'Complete' || i.status === 'Not Applicable')).length >= 5 },
  { id: 'connect', phase: 'connect', title: 'Connect your CRM and other systems', route: 'integrations', where: 'Setup → Integrations', hl: '#pdPull',
    what: 'Bring real data in instead of retyping it: live deals from Pipedrive, or exports from Salesforce, HubSpot, SAM.gov, GovWin, USAspending, QuickBooks and more.',
    how: ['Open Integrations → Live connections.', 'Click “Pull open deals”. The first time, Claude asks you to allow the Pipedrive connector.', 'Tick the deals you want and click “Import selected as opportunities” (or “Set Benchmark pipeline”).', 'For other systems: export a CSV/Excel file, open “Import & field mapping”, pick the source preset, check the column matches and click Import.', 'Open “Systems catalog” and set the status and owner for every tool you use.'],
    done: () => store.data.integrations.some((i) => i.lastSync) || store.data.opps.length > 0 },
  { id: 'compliance', phase: 'connect', title: 'Record registrations and renewal dates', route: 'compliance', where: 'GovCon → Compliance', hl: '#view .tbl-wrap',
    what: 'SAM.gov expires every 12 months, SBA certifications and CMMC every 3 years, insurance annually. A lapse can make you ineligible for award.',
    how: ['Open Compliance.', 'Click each registration you hold, set Status to Active and enter the expiry date.', 'Adjust “Renewal lead time” (default 60 days). Renewal reminders appear on the Calendar automatically.', 'Mark the ones that do not apply as Not Applicable; add any others with “Add registration”.'],
    optional: () => store.company().govcon === 'No', done: () => store.data.compliance.some((c) => c.status === 'Active' && c.expires) },
  { id: 'finance', phase: 'plan', title: 'Enter the financial plan', route: 'finance', where: 'Executive ops → Financial plan & budgets → CFO inputs', hl: '#finForm',
    what: 'Cash, monthly revenue, gross margin and operating expenses drive runway, burn, cash-out month and the 18-month projection on the Executive overview.',
    how: ['Open Financial plan & budgets.', 'In “CFO inputs”, enter cash on hand, monthly revenue, gross margin % and monthly operating expenses.', 'Set the growth assumptions and your minimum-runway floor (e.g. 12 months).', 'Check the tiles and chart update. Refresh these numbers after each monthly close.'],
    done: () => n(store.fin().cash) != null && n(store.fin().revenue) != null && n(store.fin().opex) != null },
  { id: 'budgets', phase: 'plan', title: 'Set department budgets', route: 'finance', where: 'Financial plan & budgets → Department budgets', hl: '#budWrap',
    what: 'Plan vs actual vs forecast for every department, owned by an executive. Over-plan forecasts raise an alert.',
    how: ['Scroll to “Department budgets — plan vs actual”.', 'Click each line to enter the planned annual budget, actual spend to date and full-year forecast.', 'Click “Sync to Benchmark Selector” to push Sales, Marketing and Product / R&D budgets into the growth benchmarks.'],
    done: () => store.data.budgets.some((b) => n(b.actual) != null) },
  { id: 'okrs', phase: 'plan', title: 'Set this quarter’s OKRs', route: 'okrs', where: 'Executive ops → OKRs', hl: '#okrAdd',
    what: 'One to three objectives per executive, each with 2–4 measurable key results. Progress is graded against how much of the quarter has passed.',
    how: ['Open OKRs and pick the quarter.', 'Click an objective to edit it, or “Add objective”. Starter OKRs are already there for each executive.', 'Give each an owner and set start, target and current values for every key result.', 'Update the “current” values weekly. Or click “Draft OKRs with Copilot” for suggestions.'],
    done: () => store.data.okrs.some((o) => o.owner) },
  { id: 'roles', phase: 'plan', title: 'Assign executive responsibilities', route: 'exec', where: 'Executive ops → CFO / COO / CGO / CMO / CTO plan', hl: '#view .grid',
    what: 'Each executive has a responsibility list (CFO-01, COO-03…). Owners and dates turn it into a tracked plan with health and priority ranking.',
    how: ['Open the Executive overview, then “Open CFO plan” (repeat for each role).', 'Click each responsibility, set owner, target date and the KPI that proves progress.', 'Use the Status dropdown in the list as work moves. At Risk and Blocked items surface on the overview.'],
    done: () => store.data.roleitems.filter((i) => i.cat !== 'Foundation' && i.owner && i.targetDate).length >= 5 },
  { id: 'growth', phase: 'plan', title: 'Own the growth checklists', route: 'sales', where: 'Execution → Sales, Marketing, Product direction', hl: '#fowner',
    what: 'The 76 growth items from the CGO workbook. Each needs an owner, target date and KPI so health, AI priority rank and Outlook reminders work.',
    how: ['Open Sales. Filter Owner = “Unassigned” to see what needs an owner.', 'Click a row, set owner, priority, target date and KPI / target, then Save.', 'Repeat in Marketing and Product direction. Switch to Board view to drag items between statuses.'],
    done: () => store.data.items.filter((i) => i.owner && i.targetDate).length >= 10 },
  { id: 'risks', phase: 'plan', title: 'Review the risk register', route: 'risks', where: 'Executive ops → Risk register', hl: '.heat',
    what: 'The material risks to the plan, scored likelihood × impact on a heatmap, each with a mitigation and an early-warning trigger.',
    how: ['Open Risk register.', 'Click each starter risk: set the owner, adjust likelihood and impact, write the mitigation.', 'Add your own risks with “Add risk”. Click a heatmap cell to filter to it.'],
    done: () => store.data.risks.some((r) => r.owner) },
  { id: 'benchmarks', phase: 'plan', title: 'Check the growth investment benchmarks', route: 'benchmarks', where: 'Measure → Benchmark selector', hl: '#bProf',
    what: 'Compares revenue target, required pipeline, marketing and R&D spend with benchmark ranges for your company profile and growth mode.',
    how: ['Open Benchmark selector.', 'Choose the company profile and growth mode that fit you.', 'Confirm revenue, revenue target, pipeline and budget inputs.', 'Read the pipeline, marketing and R&D range cards and the suggested next actions.'],
    done: () => false },
  { id: 'cadence', phase: 'run', title: 'Start the operating cadence', route: 'cadence', where: 'Executive ops → Operating cadence', hl: '#view .tbl-wrap',
    what: 'The recurring meetings and reports that run the company — weekly leadership meeting, pipeline review, monthly close, board meeting.',
    how: ['Open Operating cadence and adjust the rhythms and next dates to your calendar.', 'Click “Outlook” on any row to put it in your calendar.', 'After each meeting, click “Mark done” — it logs today and rolls the next date forward.'],
    done: () => store.data.cadence.some((c) => c.lastDate) },
  { id: 'calendar', phase: 'run', title: 'Set up calendar reminders', route: 'calendar', where: 'Setup → Calendar & reminders → Outlook calendar setup', hl: '#c-calStart',
    what: 'Every dated item (tasks, reviews, proposal deadlines, renewals, meetings) appears on one calendar with “Add to Outlook” links and an .ics export.',
    how: ['Open Calendar & reminders.', 'In “Outlook calendar setup”, set the default start/end time, reminder minutes and subject prefix.', 'Click any Agenda “Outlook” button to add that event, or “Download all (.ics)” to import everything at once.'],
    done: () => false },
  { id: 'evidence', phase: 'run', title: 'Log this week’s evidence', route: 'evidence', where: 'AI workflow → Weekly evidence', hl: '#view [data-add]',
    what: 'The facts behind every update: CRM numbers, customer feedback, risks and market signals. Complete rows can become AI recommendations.',
    how: ['Open Weekly evidence and click “Log evidence”.', 'Fill the 8 required fields (date, source type, source, category, record type, reference, narrative, owner) — completeness shows live.', 'Add the metric, current and prior values when you have them.', 'Click “Draft recommendation”, or “Draft N recommendations” on the page to process all ready rows.'],
    done: () => store.data.evidence.length > 0 },
  { id: 'approve', phase: 'run', title: 'Approve your first AI recommendation', route: 'recommendations', where: 'AI workflow → AI recommendations', hl: '#view .tbl-wrap',
    what: 'Copilot and the rule-based assistant propose changes; nothing changes until you approve. Approvals update the checklist and log a decision with an outcome review date.',
    how: ['Open AI recommendations.', 'Read the evidence summary, proposed status, next action, owner and due date.', 'Click Approve (choose which changes to apply), Reject, or open it to revise.', 'Check the Decision log — the approval is recorded with a review date.'],
    done: () => store.data.decisions.length > 0 },
  { id: 'kpis', phase: 'run', title: 'Enter weekly KPI actuals', route: 'kpis', where: 'Measure → KPI history', hl: '#kWeek',
    what: 'Weekly targets vs actuals for your KPIs. Status (Above / On / Below target) calculates itself and trends appear in the chart and the 3D landscape.',
    how: ['Open KPI history.', 'Click “Enter this week’s numbers” to fill every KPI’s actual for the week in one panel.', 'Mark values as verified once checked against the source system.'],
    done: () => store.data.kpis.some((k) => k.week && n(k.actual) != null) },
  { id: 'brief', phase: 'run', title: 'Send the Monday brief', route: 'brief', where: 'Command → Monday brief', hl: '#cpBrief',
    what: 'The weekly executive brief writes itself from approvals, priorities and the decision queue. Edit, then send through Outlook or Slack as a draft.',
    how: ['Open Monday brief and review each section. Edit any section to override the automatic text.', 'Set the five priorities for the week.', 'Click Copy, “Open in Outlook”, or go to Integrations → Live connections to create an Outlook or Slack draft.'],
    done: () => { const b = store.brief(); return !!(b.exec || (b.priorities || []).length); } },
  { id: 'dashboard', phase: 'run', title: 'Make the dashboard yours', route: 'dashboard', where: 'Command → Dashboard → Customize dashboard', hl: '#custBtn',
    what: 'Rearrange, resize or hide dashboard tiles so the numbers you check first are at the top.',
    how: ['Open the Dashboard and click “Customize dashboard”.', 'Drag tiles to reorder; use the size buttons to widen or narrow; hide tiles you do not need.', 'Click “Done customizing”. The layout is saved in your browser.'],
    done: () => { try { return !!localStorage.getItem('sidecar-cgo-layout'); } catch (e) { return false; } } },
  { id: 'copilot', phase: 'run', optional: () => !SC.copilotOn(), title: 'Ask Copilot for your weekly review', route: 'dashboard', where: 'Top bar → Copilot', hl: '#copilotBtn',
    what: 'Copilot reads the whole workspace and answers in plain language: what to focus on, which bids to pursue, what is off track. It proposes changes for your approval.',
    how: ['Click the orange Copilot button in the top bar.', 'Try “Give me the executive operating review” or “What should I focus on this week?”.', 'Any change Copilot suggests lands in AI recommendations for you to approve.'],
    done: () => !!ls.get('sidecar-cgo-copilot-used', false) }
];
const manual = () => ls.get(LS, {});
const isOpt = (s) => !!(s.optional && s.optional());
const isDone = (s) => !!manual()[s.id] || (() => { try { return s.done(); } catch (e) { return false; } })();
function progress() { const act = STEPS.filter((s) => !isOpt(s)); const done = act.filter(isDone).length; return { done, total: act.length, pct: act.length ? done / act.length : 1, next: act.find((s) => !isDone(s)) }; }
SC.startProgress = progress;
function setManual(id, v) { const m = manual(); if (v) m[id] = true; else delete m[id]; ls.set(LS, m); }
const base = SC.openCopilot; SC.openCopilot = function () { ls.set('sidecar-cgo-copilot-used', true); return base.apply(this, arguments); };

/* ================= GET STARTED PAGE ================= */
V.start = function (el) {
  const p = progress();
  el.innerHTML = `<div class="grid">
  <div class="card c12 start-hero"><div class="start-hero-in">${SC.charts.ring(p.pct, '#1fa3ff', 'Complete', p.done + ' of ' + p.total + ' steps')}
    <div style="flex:1;min-width:240px"><h2 style="margin-bottom:6px">${p.next ? 'Welcome — let’s get your platform running' : 'You’re fully set up'}</h2>
    <p class="muted">${p.next ? 'Work through the steps in order. Each one says <b>what</b> it is, <b>where</b> it lives and <b>how</b> to complete it. Click <b>Guide me</b> and a coach bar walks you through the step on the page itself. Steps tick themselves off when the platform sees them done.' : 'Every step is complete. Keep the weekly rhythm in Phase 4 going, and use the User Guide whenever you need a refresher.'}</p>
    <div class="row" style="margin-top:14px;flex-wrap:wrap">${p.next ? `<button class="btn primary" data-coach="${p.next.id}">${SC.icon('flag')}Continue: ${esc(p.next.title)}</button>` : ''}<a class="btn" href="#guide">${SC.icon('brief')}Open the User Guide</a><button class="btn ghost" id="stReset">Reset my checkmarks</button></div></div></div></div>
  ${PHASES.map(([pid, title, sub]) => { const S = STEPS.filter((s) => s.phase === pid); const d = S.filter((s) => isDone(s) || isOpt(s)).length;
    return `<div class="card c12"><div class="card-h"><h2>${esc(title)}</h2><span class="badge ${d === S.length ? 'b-ok' : 'b-blue'}">${d} / ${S.length}</span><p class="hint">${esc(sub)}</p></div><div class="steplist">${S.map((s) => stepCard(s, p.next && p.next.id === s.id)).join('')}</div></div>`; }).join('')}
  </div>`;
  $$('[data-coach]', el).forEach((b) => b.onclick = () => startCoach(b.dataset.coach));
  $$('[data-mark]', el).forEach((b) => b.onclick = () => { setManual(b.dataset.mark, b.dataset.v === '1'); SC.render(); });
  $$('[data-askstep]', el).forEach((b) => b.onclick = () => { const s = STEPS.find((x) => x.id === b.dataset.askstep); SC.openCopilot('Help me complete this setup step in the Sidecar platform: “' + s.title + '”. ' + s.what + ' Look at my current data and tell me exactly what to enter.'); });
  $('#stReset', el).onclick = () => { ls.set(LS, {}); SC.toast('Manual checkmarks cleared. Auto-detected steps stay complete.'); SC.render(); };
};
function stepCard(s, current) {
  const i = STEPS.indexOf(s) + 1, done = isDone(s), opt = isOpt(s), auto = (() => { try { return s.done(); } catch (e) { return false; } })();
  return `<details class="stepcard ${done ? 'done' : ''} ${current ? 'cur' : ''}" ${current ? 'open' : ''}><summary><span class="stepnum">${done ? '✓' : i}</span><span class="steptitle">${esc(s.title)}</span>${opt && !done ? '<span class="badge b-idle">Optional for you</span>' : ''}${done ? '<span class="badge b-ok">Done</span>' : current ? '<span class="badge b-blue">Next</span>' : ''}</summary>
    <div class="stepbody"><div class="www"><div><b>What</b><p>${esc(s.what)}</p></div><div><b>Where</b><p><a href="#${s.route}">${esc(s.where)}</a></p></div></div>
    <b class="howlab">How</b><ol class="steps">${s.how.map((h) => `<li><span>${esc(h)}</span></li>`).join('')}</ol>
    <div class="row" style="margin-top:12px;flex-wrap:wrap"><button class="btn primary sm" data-coach="${s.id}">Guide me</button><a class="btn sm" href="#${s.route}">Go to page</a><a class="btn sm ghost" href="#guide/${s.route}">Read the guide</a><button class="btn sm ghost" data-askstep="${s.id}">Ask Copilot</button><span class="spacer"></span>${auto ? '<span class="small muted">Detected automatically</span>' : done ? `<button class="btn sm ghost" data-mark="${s.id}" data-v="0">Undo</button>` : `<button class="btn sm" data-mark="${s.id}" data-v="1">Mark done</button>`}</div></div></details>`;
}

/* ================= COACH BAR (on-page walkthrough) ================= */
function startCoach(id) { try { sessionStorage.setItem(COACH, id); } catch (e) { /* ignore */ } const s = STEPS.find((x) => x.id === id); if (location.hash === '#' + s.route) SC.render(); else location.hash = '#' + s.route; }
/* drag the coach box by its header; position is kept for this browser session and clamped to the window */
const POS = 'sidecar-cgo-coach-pos';
function placeCoach(c, x, y) {
  const w = c.offsetWidth, h = c.offsetHeight, m = 8;
  x = Math.min(Math.max(m, x), window.innerWidth - w - m); y = Math.min(Math.max(m, y), window.innerHeight - Math.min(h, 80) - m);
  c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.bottom = 'auto'; c.style.transform = 'none'; c.classList.add('moved');
  return { x, y };
}
function makeDraggable(c) {
  let saved = null; try { saved = JSON.parse(sessionStorage.getItem(POS)); } catch (e) { saved = null; }
  if (saved) requestAnimationFrame(() => placeCoach(c, saved.x, saved.y));
  let drag = null;
  c.addEventListener('pointerdown', (e) => {
    const h = e.target.closest('.coach-h'); if (!h || e.target.closest('button,a') || e.button !== 0) return;
    const r = c.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
    h.setPointerCapture(e.pointerId); c.classList.add('dragging'); e.preventDefault();
  });
  c.addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id) placeCoach(c, e.clientX - drag.dx, e.clientY - drag.dy); });
  const end = (e) => { if (!drag || e.pointerId !== drag.id) return; drag = null; c.classList.remove('dragging'); const r = c.getBoundingClientRect(); try { sessionStorage.setItem(POS, JSON.stringify({ x: r.left, y: r.top })); } catch (er) { /* ignore */ } };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  c.addEventListener('dblclick', (e) => { if (!e.target.closest('.coach-h') || e.target.closest('button,a')) return; try { sessionStorage.removeItem(POS); } catch (er) { /* ignore */ } c.style.left = c.style.top = c.style.bottom = c.style.transform = ''; c.classList.remove('moved'); });
  c.addEventListener('keydown', (e) => {
    if (!e.target.closest('.coach-h') || !e.altKey || !/^Arrow/.test(e.key)) return;
    const r = c.getBoundingClientRect(), st = e.shiftKey ? 50 : 15; const d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
    const p = placeCoach(c, r.left + d[0], r.top + d[1]); try { sessionStorage.setItem(POS, JSON.stringify(p)); } catch (er) { /* ignore */ } e.preventDefault();
  });
  window.addEventListener('resize', () => { if (!c.isConnected || !c.classList.contains('moved')) return; const r = c.getBoundingClientRect(); placeCoach(c, r.left, r.top); });
}
function stopCoach() { try { sessionStorage.removeItem(COACH); } catch (e) { /* ignore */ } const c = $('#coach'); if (c) c.remove(); $$('.coach-hl').forEach((x) => x.classList.remove('coach-hl')); }
SC.afterRender = function (routeId) {
  let id = null; try { id = sessionStorage.getItem(COACH); } catch (e) { id = null; }
  const s = id && STEPS.find((x) => x.id === id);
  let c = $('#coach'); if (!s) { if (c) c.remove(); updateStartBtn(); return; }
  if (!c) { c = document.createElement('aside'); c.id = 'coach'; c.className = 'coach'; c.setAttribute('aria-label', 'Getting started guide'); document.body.appendChild(c); makeDraggable(c); }
  const i = STEPS.indexOf(s), done = isDone(s), here = routeId === s.route;
  c.innerHTML = `<div class="coach-h" tabindex="0" title="Drag to move · double-click to reset · Alt+arrow keys to nudge"><span class="coach-grip" aria-hidden="true">⋮⋮</span><span class="stepnum">${done ? '✓' : i + 1}</span><div style="flex:1;min-width:0"><div class="small muted">Get started · step ${i + 1} of ${STEPS.length}</div><b>${esc(s.title)}</b></div><button class="icon-btn" data-cx aria-label="Close guide">${SC.icon('x')}</button></div>
    ${here ? `<ol class="steps coach-steps">${s.how.map((h) => `<li><span>${esc(h)}</span></li>`).join('')}</ol>` : `<p class="small" style="margin:8px 0">This step happens on <b>${esc(s.where)}</b>.</p><a class="btn sm primary" href="#${s.route}">Take me there</a>`}
    <div class="row coach-f"><button class="btn sm ghost" data-cp ${i ? '' : 'disabled'}>‹ Back</button><a class="btn sm ghost" href="#start">All steps</a><span class="spacer"></span>${done ? '<span class="badge b-ok">Done</span>' : `<button class="btn sm" data-cd>Mark done</button>`}<button class="btn sm primary" data-cn>${i < STEPS.length - 1 ? 'Next step ›' : 'Finish'}</button></div>`;
  $('[data-cx]', c).onclick = stopCoach;
  const pv = $('[data-cp]', c); pv.onclick = () => { if (i) startCoach(STEPS[i - 1].id); };
  const cd = $('[data-cd]', c); if (cd) cd.onclick = () => { setManual(s.id, true); SC.render(); };
  $('[data-cn]', c).onclick = () => { if (i < STEPS.length - 1) startCoach(STEPS[i + 1].id); else { stopCoach(); location.hash = '#start'; SC.toast('Walkthrough complete.'); } };
  $$('.coach-hl').forEach((x) => x.classList.remove('coach-hl'));
  if (here && s.hl) setTimeout(() => { const t = $(s.hl); if (t) { t.classList.add('coach-hl'); t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); } }, 120);
  updateStartBtn();
};
function updateStartBtn() { const b = $('#startBtn'); if (!b) return; const p = progress(); const t = $('#startPct', b); if (t) t.textContent = p.next ? p.done + '/' + p.total : '✓'; b.title = p.next ? 'Get started — ' + p.done + ' of ' + p.total + ' steps done' : 'Setup complete — open the walkthrough'; }

/* ================= USER GUIDE ================= */
const G = [
  { grp: 'Start here', id: 'start', title: 'Get started walkthrough', what: 'A tracked, step-by-step setup in four phases. Each step explains what, where and how, and the coach bar walks you through it on the page.', how: ['Click “Get started” in the top bar.', 'Click “Guide me” on the next step; follow the coach bar at the bottom of the screen.', 'Steps tick themselves off when the platform sees them done; otherwise click “Mark done”.'] },
  { grp: 'Start here', id: 'rhythm', nolink: 1, title: 'The weekly operating rhythm', what: 'How the platform is meant to be used every week once it is set up.', how: ['Monday: review the Dashboard and Executive overview alerts; send the Monday brief.', 'During the week: update statuses on checklists and responsibilities; log evidence as facts arrive.', 'Weekly pipeline review: pull CRM deals, update capture stages and gate scores.', 'Friday: enter KPI actuals; approve or reject AI recommendations; mark cadence meetings done.', 'Monthly: refresh CFO inputs and budget actuals after the close; review risks and compliance renewals.', 'Quarterly: grade OKRs, set next quarter’s OKRs, revisit benchmarks and the growth plan.'] },
  { grp: 'Command', id: 'dashboard', title: 'Dashboard', what: 'The at-a-glance view of growth execution, investment balance, alignment and what is due.', how: ['Read Copilot insights first — orange items need you now.', 'Click a 3D skyline tower to jump to that workstream.', '“Customize dashboard” lets you drag, resize and hide tiles (saved in your browser).'], fields: [['Headline numbers', 'Completion, at-risk count, pipeline coverage and pending decisions.'], ['Copilot insights', 'Rule-based alerts that need no AI call: overdue work, gaps, pending decisions, executive alerts.']] },
  { grp: 'Command', id: 'mytasks', title: 'My tasks', what: 'Every task assigned to you, every task you assigned to someone else, and the calendar reminders you set. An assigned task stays in its own section (a CFO task stays in the CFO plan) and shows “Assigned to …”.', how: ['To assign: open any task, or use the Assign button on its row, and enter the person’s email. Pick from Team & access or type any address, add a note, then copy the message or create an Outlook draft to let them know.', 'To set a reminder: press Remind on a row, or Reminder inside an editor. Choose the date, time and alert, then add it to Outlook, Google Calendar or download an .ics file for any calendar app.', 'The person a task is assigned to can update it from My tasks, even without edit access to that section.'] },
  { grp: 'Command', id: 'reports', title: '3D reports', what: 'Three interactive 3D views: the growth skyline (workstreams by status), the priority orbit (items by score and due date) and the KPI landscape.', how: ['Drag to orbit, scroll or pinch to zoom, use the on-screen buttons to reset.', 'Hover for details; click to open the item or workstream.'], tips: ['If your device cannot show 3D, a plain-language fallback appears instead.'] },
  { grp: 'Command', id: 'brief', title: 'Monday brief', what: 'The weekly executive brief, assembled from approved recommendations, priorities and the decision queue.', how: ['Edit any section to override the automatic text; clear it to go back to automatic.', 'Set the five weekly priorities (or let them fill from the highest-ranked items).', 'Copy the text, open it in Outlook, or create an Outlook/Slack draft from Integrations.'] },
  { grp: 'Execution', id: 'sales', title: 'Sales, Marketing & Product direction checklists', what: 'The CGO workbook’s growth checklists — 76 items with owner, status, priority, target date, KPI and next action.', how: ['Use filters (status, health, priority, owner, workstream) and sort by AI rank.', 'Change status inline, or switch to Board and drag cards between columns.', 'Click a row for the full editor: every field is explained on the right.', 'Use Copy outreach, Outlook or .ics to act on an item.'], fields: [['Health', 'Overdue, Due Soon (≤14 days), On Track or No Date — from status and target date.'], ['AI priority score', 'Priority (40/30/20/10) + status + health + 5 if unowned + 5 if no next action. Highest first.']], also: [['marketing', 'Marketing'], ['product', 'Product direction']] },
  { grp: 'AI workflow', id: 'evidence', title: 'Weekly evidence', what: 'Facts behind every update: CRM numbers, customer feedback, risks, market signals.', how: ['Click “Log evidence” and complete the 8 required fields.', 'At 100% completeness the row is “Ready for AI Recommendation”.', 'Click “Draft recommendation” or ask Copilot to turn ready rows into proposals.'] },
  { grp: 'AI workflow', id: 'recommendations', title: 'AI recommendations', what: 'The approval queue. Proposed changes to checklist items and executive responsibilities wait here for a human decision.', how: ['Review the evidence summary, confidence and risk.', 'Approve — choose which changes (status, next action, owner, date, KPI) to apply.', 'Reject or mark Needs Revision. Every decision is logged.'] },
  { grp: 'AI workflow', id: 'decisions', title: 'Decision log', what: 'A permanent record of every approval and its outcome review.', how: ['Open a decision to record the actual result on its review date.', 'Overdue outcome reviews show as alerts on the dashboard.'] },
  { grp: 'Executive ops', id: 'exec', title: 'Executive overview', what: 'One card per executive (CFO, COO, CGO, CMO, CTO): responsibility completion, OKR progress, open risks, budget and next meeting — plus company alerts, runway, pipeline and compliance.', how: ['Read the Company alerts card first.', 'Click “Open … plan” on a card to work that role’s list.', '“Ask Copilot” on a card gives a chief-of-staff review for that role.'] },
  { grp: 'Executive ops', id: 'cfo', title: 'Executive plans (CFO, COO, CGO, CMO, CTO)', what: 'Each role’s responsibilities with OKRs, risks, rhythm and budget lines above the list.', how: ['Assign owner, target date and KPI to each responsibility.', 'Update status weekly; At Risk and Blocked surface on the overview.', 'Add responsibilities with “Add item”; IDs follow the role (CFO-09…).'], also: [['coo', 'COO plan'], ['cgo', 'CGO plan'], ['cmo', 'CMO plan'], ['cto', 'CTO plan']] },
  { grp: 'Executive ops', id: 'okrs', title: 'OKRs', what: 'Quarterly objectives and measurable key results for each executive.', how: ['Pick the quarter; click an objective to edit it.', 'Each key result has start, current, target and unit. Lower-is-better works: set target below start.', 'Leave Status on Auto to grade it against time elapsed.'], fields: [['Progress', 'Average of (current − start) ÷ (target − start) across key results.'], ['Auto status', 'On Track within 10 points of time elapsed; At Risk within 30; otherwise Off Track.']] },
  { grp: 'Executive ops', id: 'finance', title: 'Financial plan & budgets', what: 'The CFO’s cash plan and department budgets.', how: ['Enter cash, monthly revenue, gross margin and opex in CFO inputs.', 'Read runway, burn, cash-out and break-even months, and the 18-month chart.', 'Maintain plan, actual and forecast per department; sync to the Benchmark Selector.'], fields: [['Net burn', 'Monthly revenue × gross margin − operating expenses (when negative).'], ['Runway', 'Cash ÷ net burn, in months.']] },
  { grp: 'Executive ops', id: 'risks', title: 'Risk register', what: 'Material risks scored likelihood × impact on a 5×5 heatmap.', how: ['Click a risk to set owner, scores, mitigation and early-warning trigger.', 'Click a heatmap cell or role to filter.', 'Review dates appear on the Calendar.'], fields: [['Score', '15+ Severe, 8–14 High, 4–7 Moderate, 1–3 Low.']] },
  { grp: 'Executive ops', id: 'cadence', title: 'Operating cadence', what: 'The recurring meetings and reports that run the company.', how: ['Set frequency, audience and next date for each rhythm.', '“Mark done” logs today and rolls the next date forward.', '“Outlook” adds it to your calendar.'] },
  { grp: 'GovCon', id: 'opportunities', title: 'Capture pipeline', what: 'Federal, state and commercial pursuits with stage, Pwin, weighted value and a bid/no-bid gate. BrassWolf AI is the primary platform for contracting work; this is the leadership view.', how: ['Add a pursuit, or import from Pipedrive, SAM.gov, GovWin or a CRM export.', 'Score the six gate criteria (1–5) before spending on a proposal.', 'Move stages Identified → Qualified → Capture → Proposal → Submitted → Awarded/Lost.', '“Mark awarded → contract” creates the contract record.'], fields: [['Weighted value', 'Value × Pwin. Blank Pwin uses the stage default.'], ['Gate', '70%+ Bid, 50–69% Bid review, under 50% No-bid.']] },
  { grp: 'GovCon', id: 'contracts', title: 'Contracts & backlog', what: 'Ceiling, funded, invoiced, burn and period of performance for every contract.', how: ['Update invoiced monthly; burn over 80% of funded is flagged.', 'Contracts ending within 120 days are flagged for option or recompete planning.'] },
  { grp: 'GovCon', id: 'compliance', title: 'Compliance', what: 'Registrations, certifications, insurance and audits with expiry dates and renewal reminders.', how: ['Set held items to Active with an expiry date.', 'Renewal lead time sets when “Renew soon” and the calendar reminder start.'] },
  { grp: 'Measure', id: 'kpis', title: 'KPI history', what: 'Weekly targets vs actuals with automatic status, trend chart and 3D landscape.', how: ['“Enter this week’s numbers” fills every KPI in one panel.', 'Status allows ±2% tolerance and understands lower-is-better KPIs (cycle time, CAC, churn).'] },
  { grp: 'Measure', id: 'benchmarks', title: 'Benchmark selector', what: 'Required pipeline and marketing / R&D investment compared with benchmark ranges for your profile and growth mode.', how: ['Choose profile and mode; confirm the inputs.', 'Read the range cards and the generated next actions.', 'Edit the benchmark library if you have better data.'] },
  { grp: 'Setup', id: 'company', title: 'Company setup', what: 'Company profile, stage, model, federal identifiers and the executive team.', how: ['Fill every field; saves as you type.', '“Sells to government? = No” hides the GovCon section.'] },
  { grp: 'Setup', id: 'foundation', title: 'Launch foundation', what: 'The one-time setup checklist for new companies: entity, banking, accounting, legal, insurance, SAM.gov, NAICS, SBA certifications, cybersecurity, CRM.', how: ['Works like any checklist: owner, date, status.', 'Registrations with expiry dates belong in Compliance.'] },
  { grp: 'Setup', id: 'integrations', title: 'Integrations', what: 'Connect CRMs, GovCon platforms, accounting and productivity tools.', how: ['Live connections: pull Pipedrive deals; draft Outlook and Slack messages (drafts only).', 'Import & field mapping: CSV/Excel from any system with presets for Salesforce, HubSpot, SAM.gov, GovWin, USAspending, QuickBooks, Asana/Jira.', 'Systems catalog: every tool, its method, owner and last sync.', 'How to connect: the five supported methods explained.'] },
  { grp: 'Setup', id: 'api', title: 'API & data contract', what: 'JSON Schemas for every record type, a JSON drop for pasted payloads, and example scheduled-task prompts.', how: ['Hand the schema to whoever builds a sync (Claude scheduled task, Zapier/Make, developers).', 'Paste {"collection":[records]} into JSON drop to import; matching id or extId updates instead of duplicating.'], tips: ['The page itself has no public REST endpoint and stores no API keys.'] },
  { grp: 'Setup', id: 'ai', title: 'AI platforms', what: 'Choose how AI is used: Sidecar Copilot, your company’s own AI platform (OpenAI, Azure OpenAI, Anthropic Claude, Google Gemini, Amazon Bedrock, Mistral, a self-hosted model behind your firewall, or a chat app such as Microsoft 365 Copilot), or both. Your own AI runs on your tokens and your data policies; Sidecar never stores API keys.', how: ['Administrators: set Sidecar Copilot to On or Off. Off hides every Copilot button for everyone and Sidecar makes no AI calls.', 'Administrators: choose your AI platform, model or deployment, and endpoint, and whether to replace people’s names.', 'Choose a query (weekly review, executive review, pipeline review, or your own question).', 'Copy the prompt and data into a chat app, or download prompt.txt and sidecar-context.json and run the developer kit.', 'Paste the AI’s JSON reply into step 3 and click Check answer. Add the recommendations to the approval queue, or save the summary as evidence.'], fields: [['Context file', 'Only the sections the exporting person can see. Change history, team emails and record stamps are never included.'], ['Developer kit', 'Ready-to-run curl and jq commands for each platform, using keys from your own environment.']], tips: ['AI answers never change checklists directly. They wait in AI recommendations for a person to approve.'] },
  { grp: 'Setup', id: 'calendar', title: 'Calendar & reminders', what: 'Every date in the platform on one calendar, with Outlook links and an .ics export.', how: ['Set defaults in Outlook calendar setup.', 'Click any event to open its record; use Outlook buttons or Download all (.ics).'] },
  { grp: 'Setup', id: 'data', title: 'Data & export', what: 'Your name, data-quality checks, Excel import/export, JSON backup/restore and CSVs.', how: ['Export the full Excel workbook any time (includes every new area).', 'Download a JSON backup before big imports; restore it if needed.'] },
  { grp: 'Admin', id: 'team', title: 'Team & access', what: 'The employee roster and who can do what. Administrators have full access to every section, manage the team and read the change history. Members see only the sections an Administrator allows, each set to Edit, View only or No access, and cannot change anyone’s access.', how: ['Add an employee: name, the email of their Claude account, and Administrator or Member.', 'Click “Section access” on a Member. Every section of the left-hand menu has its own dropdown (Edit, View only, No access), plus one for Sidecar Copilot.', 'Use “Set all in group” or “Set every section to” for quick changes.', '“Preview as” shows the platform exactly as that person sees it. Use Exit preview at the bottom to return.', 'Suspend someone to switch off their access without deleting them; Remove takes them off the team.'], fields: [['Administrator', 'Full access to every section, Team & access and Change history. Give them the Editor role when sharing the artifact.'], ['Member', 'Only the sections you allow. Give them Contributor (to edit) or Viewer (view only) when sharing.'], ['View only', 'The section is visible with every input locked and add/delete buttons hidden. Saves are refused.'], ['No access', 'The section disappears from their menu, search and links.'], ['Owner', 'The person who owns the artifact is always an Administrator.']], tips: ['Until anyone is added, everyone the platform is shared with has full access. Add yourself first.', 'Section access is enforced by the platform’s screens and saves. The artifact’s share role is the hard limit on each account, so give Viewer to anyone who must not change data.'] },
  { grp: 'Admin', id: 'audit', title: 'Change history', what: 'Every change saved anywhere in the platform: the day, the time, the person who made it, the section, the record and each field’s before and after values.', how: ['Filter by person, section, action (Created, Updated, Deleted, Imported) and period.', 'Search for a record, field or value.', 'Download CSV for an audit file.'], tips: ['Each saved record also shows “last saved” with the time in its editor.'] },
  { grp: 'Help', id: 'tours', title: 'Video tours', what: 'Short animated explainers, 30 to 60 seconds each with captions, for the dashboard, Get started, the growth checklists, the AI workflow, executive ops, OKRs, finance, risks, GovCon, Team & access, AI platforms and the Monday brief.', how: ['Each key section shows its video tour at the top. Press ▶ Play video, or Step-by-step to go scene by scene.', 'Press Hide to remove it from that section for you; Administrators can also Remove for everyone. Bring any back on Help → Video tours.', 'The ▶ button in the top bar always plays the tour for the page you are on.', 'Space pauses, the arrow keys skip scenes, Esc closes.'] },
  { grp: 'Help', id: 'copilot', nolink: 1, title: 'Sidecar Copilot', what: 'The AI chief of staff. It reads the workspace through tools, answers in plain language and proposes changes for your approval.', how: ['Click Copilot in the top bar, or “Ask Copilot” on any page or record.', 'Ask about any area: growth, executive plans, OKRs, risks, finance, GovCon pursuits, compliance.', 'It never changes checklist items directly — proposals land in AI recommendations.'] },
  { grp: 'Help', id: 'shortcuts', nolink: 1, title: 'Shortcuts & tips', what: 'Faster ways around the platform.', how: ['Ctrl/⌘ K searches every page and record.', 'Esc closes panels and dialogs.', 'The ? button in the top bar opens this guide at the page you are on.', 'Every editor explains each field on the right; fields marked “auto” calculate themselves.'] },
  { grp: 'Help', id: 'glossary', nolink: 1, title: 'Glossary', what: 'Terms used across the platform.', fields: [['Pipeline coverage', 'Qualified pipeline ÷ revenue target. 3x is a common floor.'], ['Pwin', 'Probability of win for a pursuit.'], ['Set-aside', 'A federal contract reserved for a small-business program: 8(a), WOSB, SDVOSB, HUBZone or total small business.'], ['UEI / CAGE', 'Your SAM.gov Unique Entity ID and Commercial and Government Entity code.'], ['NAICS / PSC', 'Industry and product-service codes that classify a solicitation and set size standards.'], ['CMMC / NIST 800-171 / SPRS', 'DoD cybersecurity requirements and the system where your self-assessment score is recorded.'], ['CPARS', 'The government’s past-performance rating system.'], ['OKR', 'Objective and key results — a qualitative goal with measurable results.'], ['Runway', 'Months until cash runs out at the current burn.'], ['Backlog', 'Contract value not yet invoiced.']] }
];
V.guide = function (el) {
  const ui = SC.ui, q = (ui.guideQ || '').toLowerCase(), arg = (SC.routeArg || '').split('/')[0];
  const match = (s) => !q || JSON.stringify(s).toLowerCase().includes(q);
  const groups = [...new Set(G.map((s) => s.grp))];
  el.innerHTML = `<div class="guide">
  <nav class="card guide-toc" aria-label="User guide contents"><div class="search" style="margin-bottom:10px"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" id="gq" placeholder="Search the guide…" value="${esc(ui.guideQ || '')}" aria-label="Search the guide"></div>
    ${groups.map((g) => `<div class="grp">${esc(g)}</div>${G.filter((s) => s.grp === g && match(s)).map((s) => `<button class="toc-i ${arg === s.id ? 'on' : ''}" data-jump="${s.id}">${esc(s.title)}</button>`).join('')}`).join('')}
    <div class="row" style="margin-top:14px"><a class="btn sm primary" href="#start">Get started</a></div></nav>
  <div class="guide-body">
    <div class="card"><h2 style="margin-bottom:6px">Sidecar AI platform — User Guide</h2><p class="muted">Every section of the platform: what it is for, how to use it, and the fields that matter. Section titles link straight to that page. New here? Use the <a href="#start">Get started walkthrough</a>.</p>
      <div class="chips" style="margin-top:12px">${groups.map((g) => `<button class="chip" data-jump="${G.find((s) => s.grp === g).id}">${esc(g)}</button>`).join('')}</div></div>
    ${G.filter(match).map((s) => `<section class="card guide-sec" id="g-${s.id}"><div class="card-h"><h2>${s.nolink ? esc(s.title) : `<a href="#${s.id}">${esc(s.title)}</a>`}</h2><span class="badge plain">${esc(s.grp)}</span>${s.nolink ? (s.id === 'copilot' ? '<button class="btn sm accent" data-ask>Open Copilot</button>' : '') : `<a class="btn sm" href="#${s.id}">Open ${esc(s.title.split(' (')[0])} →</a>`}${SC.tourFor && SC.tourFor(s.id) ? `<button class="btn sm" data-tour="${SC.tourFor(s.id)}">▶ Watch tour</button>` : ''}</div>
      <p>${esc(s.what)}</p>
      ${s.how ? `<b class="howlab">How to use it</b><ol class="steps">${s.how.map((h) => `<li><span>${esc(h)}</span></li>`).join('')}</ol>` : ''}
      ${s.fields ? `<dl class="kv gkv">${s.fields.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : ''}
      ${s.tips ? s.tips.map((t) => `<p class="small muted" style="margin-top:8px">Tip: ${esc(t)}</p>`).join('') : ''}
      ${s.also ? `<p class="small" style="margin-top:10px">Also: ${s.also.map(([r, l]) => L(r, l)).join(' · ')}</p>` : ''}
      ${STEPS.some((x) => x.route === s.id) ? `<p class="small" style="margin-top:10px">Setup step: ${STEPS.filter((x) => x.route === s.id).map((x) => `<button class="chip" data-coach="${x.id}">${esc(x.title)}</button>`).join(' ')}</p>` : ''}
    </section>`).join('') || '<div class="card"><div class="empty"><h3>No matches</h3><p>Try another word.</p></div></div>'}
  </div></div>`;
  const gq = $('#gq', el); gq.addEventListener('input', SC.debounce(() => { ui.guideQ = gq.value; SC.render(); const n2 = $('#gq'); n2.focus(); n2.setSelectionRange(n2.value.length, n2.value.length); }, 250));
  const jump = (id, inst) => { const t = $('#g-' + id); if (t) { t.scrollIntoView({ behavior: inst || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1400); } };
  $$('[data-jump]', el).forEach((b) => b.onclick = () => { history.replaceState(null, '', '#guide/' + b.dataset.jump); jump(b.dataset.jump); });
  $$('[data-coach]', el).forEach((b) => b.onclick = () => startCoach(b.dataset.coach));
  $$('[data-tour]', el).forEach((b) => b.onclick = () => SC.playTour(b.dataset.tour));
  const ask = $('[data-ask]', el); if (ask) ask.onclick = () => SC.openCopilot();
  if (arg) { const id = G.some((s) => s.id === arg) ? arg : (['marketing', 'product'].includes(arg) ? 'sales' : ['coo', 'cgo', 'cmo', 'cto'].includes(arg) ? 'cfo' : arg); setTimeout(() => jump(id, true), 60); }
};
})(window.SC);
