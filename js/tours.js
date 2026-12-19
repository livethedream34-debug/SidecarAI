/* Animated tours: 30–60 second captioned explainers for each key section.
   Self-contained so the same player can be recorded to MP4 (window.SCTours). */
(function () {
'use strict';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const chip = (t, c) => `<span class="badge ${c || ''}">${esc(t)}</span>`;
const ST = { 'Complete': 'b-ok', 'On Track': 'b-ok', 'In Progress': 'b-blue', 'At Risk': 'b-warn', 'Overdue': 'b-bad', 'Blocked': 'b-bad', 'Not Started': '', 'Pending Review': 'b-blue', 'Approved': 'b-ok', 'Bid': 'b-ok', 'Bid review': 'b-warn', 'Edit': 'b-ok', 'View only': 'b-warn', 'No access': '' };
const C = (t) => ({ chip: t });

/* ---------- the tours ---------- */
const T = {};
T.dashboard = { title: 'Dashboard', route: 'dashboard', scenes: [
  { kind: 'title', dur: 5, icon: 'dash', title: 'The CGO Dashboard', sub: 'Execution, investment and alignment at a glance', cap: 'The dashboard is your one-screen answer to “how is growth going this week?”' },
  { kind: 'tiles', dur: 7, head: 'Headline numbers', tiles: [['Completion', '42%', '32 of 76 active'], ['At risk / blocked', '5', 'needs owners', 1], ['Pipeline coverage', '2.4x', 'target 3.0x', 1], ['Decisions due', '3', 'outcome reviews']], cap: 'Tiles show completion, risk, pipeline coverage and the decisions waiting on you. Orange means it needs attention.' },
  { kind: 'bars', dur: 7, head: 'Progress by function', bars: [['Sales', 58, '#1fa3ff'], ['Marketing', 41, '#5cc8ff'], ['Product direction', 33, '#ff8a1f']], cap: 'Bars compare Sales, Marketing and Product Direction, so you can see where execution is slipping.' },
  { kind: 'points', dur: 8, head: 'Copilot insights', items: ['2 checklist items overdue: S-03 · M-07', 'Pipeline gap of $1.4M against a 3x target', '3 evidence rows ready for AI recommendations'], cap: 'Insights rank what needs you, and every insight links straight to the record.' },
  { kind: 'cards', dur: 8, head: 'Customize dashboard', cols: ['Showing', 'Available'], cards: [[0, 'Headline tiles'], [0, 'Insights'], [1, 'KPI trend', 0], [0, 'Alignment']], cap: 'Click “Customize dashboard” to drag tiles in, out and into the order you want.' },
  { kind: 'end', dur: 5, title: 'Open your dashboard', sub: 'Command → Dashboard', cap: 'Check it every Monday before the leadership meeting.' }
] };
T.start = { title: 'Get started', route: 'start', scenes: [
  { kind: 'title', dur: 5, icon: 'rocket', title: 'Get started in four phases', sub: 'What, where and how for every setup step', cap: 'Get started walks a new workspace from empty to a weekly rhythm.' },
  { kind: 'flow', dur: 8, steps: [['Set up', 'Name, company, team'], ['Fill the plan', 'Checklists, KPIs'], ['Build the plan', 'Budgets, OKRs, risks'], ['Run the rhythm', 'Evidence → decisions']], cap: 'Twenty-plus steps are grouped into four phases. Do them in order the first time.' },
  { kind: 'points', dur: 8, head: 'Every step tells you', items: ['What it is and why it matters', 'Where it lives in the platform', 'How to complete it, click by click'], cap: 'Each step card explains what, where and how. Most steps tick themselves off when the data is there.' },
  { kind: 'coach', dur: 9, cap: '“Guide me” opens a coach box that takes you to the page and highlights the exact field. Drag it anywhere.' },
  { kind: 'ring', dur: 6, pct: 64, label: '14 of 22 steps', cap: 'The rocket button in the top bar shows your progress from anywhere in the platform.' },
  { kind: 'end', dur: 5, title: 'Start the walkthrough', sub: 'Top bar → Get started', cap: 'You can pause and pick up where you left off at any time.' }
] };
T.checklist = { title: 'Growth checklists', route: 'sales', scenes: [
  { kind: 'title', dur: 5, icon: 'sales', title: 'Sales, Marketing & Product checklists', sub: 'Every growth commitment, owned and dated', cap: 'The three growth checklists hold every commitment from the CGO workbook.' },
  { kind: 'table', dur: 9, head: 'Sales growth checklist', cols: ['ID', 'Item', 'Owner', 'Status'], rows: [['S-01', 'Set revenue targets', 'Dana', C('In Progress')], ['S-02', 'Segment targets by market', 'Lee', C('Not Started')], ['S-03', 'Weekly pipeline review', 'Dana', C('At Risk')]], change: { row: 1, from: 'Not Started', to: 'In Progress', at: 4 }, cap: 'Give each item an owner, status, priority, target date and KPI. Change status right in the list.' },
  { kind: 'form', dur: 10, head: 'S-02 · Segment targets', fields: [['Owner', 'Lee Park', 'Who is accountable'], ['Target date', '2027-01-31', 'Drives health and reminders'], ['KPI / target', '3 segments with quotas', 'How you will know it’s done']], cap: 'Click a row to edit every field. The explanation for each field sits right beside it.' },
  { kind: 'tiles', dur: 7, head: 'Calculated for you', tiles: [['Health', 'Due soon', '12 days left'], ['AI priority score', '86', 'rank 2 of 23'], ['Outreach', 'Ready', 'copy or send to Outlook']], cap: 'Health, AI priority rank and an outreach message calculate themselves as you type.' },
  { kind: 'end', dur: 5, title: 'Own every item', sub: 'Execution → Sales · Marketing · Product', cap: 'Switch between list and board views, and filter by owner, status or health.' }
] };
T.aiflow = { title: 'Evidence → recommendations → decisions', route: 'evidence', scenes: [
  { kind: 'title', dur: 5, icon: 'ai', title: 'The weekly AI workflow', sub: 'Evidence in, decisions out, a person always approves', cap: 'Three pages work together: Weekly evidence, AI recommendations and the Decision log.' },
  { kind: 'form', dur: 9, head: 'Log this week’s evidence', fields: [['Source', 'CRM · Pipedrive', 'Where the fact came from'], ['Metric', 'Open pipeline $7.2M', 'Current vs prior value'], ['Narrative', 'Two enterprise deals slipped to Q1', 'What it means']], cap: 'Log the week’s facts: CRM numbers, customer feedback, risks and market signals.' },
  { kind: 'flow', dur: 7, steps: [['Evidence', 'Complete rows'], ['Copilot / your AI', 'Drafts proposals'], ['You decide', 'Approve or reject'], ['Decision log', 'With review date']], cap: 'Complete rows are ready for AI. Copilot, or your own AI platform, drafts recommendations.' },
  { kind: 'cards', dur: 9, head: 'Approval queue', cols: ['Pending review', 'Approved'], cards: [[0, 'AI-014 · S-03 → At Risk', 1], [0, 'AI-015 · M-07 next action'], [0, 'AI-016 · P-02 owner']], cap: 'Nothing changes until a person approves. Approving applies the change and logs the decision.' },
  { kind: 'points', dur: 7, head: 'Decision log', items: ['Who decided, when, and why', 'Previous value → approved value', 'Outcome review date with an alert'], cap: 'Every decision gets an outcome review date, so you learn whether it worked.' },
  { kind: 'end', dur: 5, title: 'Run it every week', sub: 'AI workflow → Weekly evidence', cap: 'Evidence on Friday, decisions on Monday.' }
] };
T.exec = { title: 'Executive overview', route: 'exec', scenes: [
  { kind: 'title', dur: 5, icon: 'exec', title: 'Executive operations', sub: 'CFO · COO · CGO · CMO · CTO · CHRO', cap: 'Executive ops plans and tracks what each executive is responsible for.' },
  { kind: 'tiles', dur: 8, head: 'One card per executive', tiles: [['CFO', '71%', '2 risks · runway 14 mo'], ['COO', '55%', '1 blocked', 1], ['CGO', '62%', 'pipeline 2.4x'], ['CMO', '48%', 'OKR at risk', 1], ['CTO', '66%', 'next: arch review']], cap: 'Each card shows responsibility completion, OKR progress, open risks, budget and the next meeting.' },
  { kind: 'table', dur: 8, head: 'CFO plan', cols: ['ID', 'Responsibility', 'Status'], rows: [['CFO-01', '13-week cash forecast', C('In Progress')], ['CFO-02', 'Close books by day 5', C('At Risk')], ['CFO-03', 'Indirect rate model', C('Not Started')]], change: { row: 1, from: 'At Risk', to: 'In Progress', at: 4 }, cap: 'Open any role’s plan to work its responsibilities, with owners, dates and KPIs.' },
  { kind: 'points', dur: 7, head: 'Company alerts', items: ['Runway below the 12-month minimum', 'SAM.gov registration renews in 21 days', 'Board deck due Friday'], cap: 'Company alerts put the hottest executive issues at the top of the overview.' },
  { kind: 'end', dur: 5, title: 'Lead the leadership team', sub: 'Executive ops → Executive overview', cap: 'Use it to run your weekly leadership meeting.' }
] };
T.okrs = { title: 'OKRs', route: 'okrs', scenes: [
  { kind: 'title', dur: 5, icon: 'kpi', title: 'OKRs', sub: 'Quarterly objectives and measurable key results', cap: 'OKRs turn each executive’s priorities into measurable quarterly goals.' },
  { kind: 'form', dur: 9, head: 'New objective · CGO', fields: [['Objective', 'Win the federal mid-market', 'Qualitative and inspiring'], ['Key result 1', 'Qualified pipeline $3M → $6M', 'Start, current, target'], ['Key result 2', 'Win rate 18% → 25%', 'Lower-is-better also works']], cap: 'Write an objective, then two to five key results with a start, a current value and a target.' },
  { kind: 'bars', dur: 8, head: 'Progress vs time elapsed', bars: [['Pipeline $6M', 64, '#1fa3ff'], ['Win rate 25%', 38, '#ff8a1f'], ['Time elapsed', 55, '#3d4a60']], cap: 'Progress is graded against how much of the quarter has passed: On Track, At Risk or Off Track.' },
  { kind: 'end', dur: 5, title: 'Set this quarter’s OKRs', sub: 'Executive ops → OKRs', cap: 'Update the current values every week.' }
] };
T.finance = { title: 'Financial plan & budgets', route: 'finance', scenes: [
  { kind: 'title', dur: 5, icon: 'fin', title: 'Financial plan & budgets', sub: 'Runway, burn and an 18-month projection', cap: 'The CFO’s cash plan and department budgets live together.' },
  { kind: 'form', dur: 8, head: 'CFO inputs', fields: [['Cash on hand', '$2,400,000', 'From your bank balance'], ['Monthly revenue', '$410,000', 'Recognised revenue'], ['Operating expenses', '$520,000', 'All monthly opex']], cap: 'Enter cash, monthly revenue, gross margin and operating expenses.' },
  { kind: 'tiles', dur: 7, head: 'Calculated', tiles: [['Net burn', '$233K/mo', 'revenue × margin − opex'], ['Runway', '10.3 mo', 'below 12-mo minimum', 1], ['Break-even', 'Month 9', 'at 3% monthly growth']], cap: 'Runway, burn, cash-out month and break-even calculate instantly, with an 18-month chart.' },
  { kind: 'bars', dur: 7, head: 'Budgets: plan vs actual', bars: [['Sales', 82, '#1fa3ff'], ['Marketing', 104, '#ff8a1f'], ['Product', 71, '#5cc8ff']], cap: 'Track plan, actual and forecast per department, then sync totals to the Benchmark selector.' },
  { kind: 'end', dur: 5, title: 'Keep the plan current', sub: 'Executive ops → Financial plan', cap: 'Update actuals monthly after close.' }
] };
T.risks = { title: 'Risk register', route: 'risks', scenes: [
  { kind: 'title', dur: 5, icon: 'warn', title: 'Risk register', sub: 'Likelihood × impact, owners and mitigations', cap: 'The risk register keeps material risks visible and owned.' },
  { kind: 'heat', dur: 9, dots: [[4, 5, 'R-01'], [3, 4, 'R-04'], [2, 2, 'R-07'], [5, 3, 'R-02']], cap: 'Each risk is scored likelihood × impact on a 5×5 heatmap. Fifteen or more is Severe.' },
  { kind: 'form', dur: 8, head: 'R-01 · Key customer concentration', fields: [['Owner', 'CFO', 'Who manages it'], ['Mitigation', 'Diversify top-3 to under 40%', 'What reduces it'], ['Early warning', 'Any client > 25% of revenue', 'The trigger to act']], cap: 'Give each risk an owner, a mitigation and an early-warning trigger.' },
  { kind: 'end', dur: 5, title: 'Review risks monthly', sub: 'Executive ops → Risk register', cap: 'Review dates appear on the calendar automatically.' }
] };
T.govcon = { title: 'Capture pipeline', route: 'opportunities', scenes: [
  { kind: 'title', dur: 5, icon: 'flag', title: 'GovCon: the leadership view', sub: 'BrassWolf AI does the capture work; Sidecar tracks it', cap: 'BrassWolf AI is your primary contracting platform. These pages are the leadership view.' },
  { kind: 'table', dur: 8, head: 'Capture pipeline', cols: ['Pursuit', 'Stage', 'Weighted', 'Gate'], rows: [['VA data modernization', 'Proposal', '$2.1M', C('Bid')], ['DHS cyber BPA', 'Capture', '$0.9M', C('Bid review')], ['State DOT analytics', 'Qualified', '$0.4M', C('Bid review')]], change: { row: 1, from: 'Bid review', to: 'Bid', at: 5 }, cap: 'Each pursuit shows stage, value × Pwin as weighted value, and a bid/no-bid gate.' },
  { kind: 'bars', dur: 8, head: 'Bid/no-bid gate · six criteria', bars: [['Customer relationship', 80, '#1fa3ff'], ['Past performance', 60, '#5cc8ff'], ['Competitive position', 70, '#1fa3ff'], ['Teaming', 40, '#ff8a1f']], cap: 'Score six criteria from 1 to 5. Seventy percent or more says Bid; under 50 says No-bid.' },
  { kind: 'points', dur: 7, head: 'Also in GovCon', items: ['Contracts: ceiling, funding, burn, end dates', 'Compliance: SAM.gov, SBA, CMMC renewals', 'Awarded pursuits become contracts in one click'], cap: 'Contracts and Compliance track backlog, burn and every renewal date.' },
  { kind: 'end', dur: 5, title: 'Review the pipeline weekly', sub: 'GovCon → Capture pipeline', cap: 'Spend proposal money only where the gate says Bid.' }
] };
T.team = { title: 'Team & access', route: 'team', scenes: [
  { kind: 'title', dur: 5, icon: 'team', title: 'Team & access', sub: 'Administrators, Members and who sees what', cap: 'Team & access controls who can use the platform and what they can do.' },
  { kind: 'form', dur: 8, head: 'Add an employee', fields: [['Name', 'Jordan Ellis', 'Shown in the change history'], ['Email', 'jordan@yourco.com', 'Their Claude sign-in email'], ['Access level', 'Member', 'Administrator = full access']], cap: 'Add each employee with their name and Claude email, as an Administrator or a Member.' },
  { kind: 'table', dur: 9, head: 'Section access · Jordan', cols: ['Section', 'Access'], rows: [['Sales', C('Edit')], ['Financial plan', C('View only')], ['Risk register', C('No access')]], change: { row: 2, from: 'No access', to: 'View only', at: 4 }, cap: 'For Members, every left-hand section has a dropdown: Edit, View only or No access.' },
  { kind: 'table', dur: 8, head: 'Change history', cols: ['When', 'Who', 'Change'], rows: [['Dec 18 · 9:42 AM', 'Dana', 'S-03 status → At Risk'], ['Dec 18 · 9:15 AM', 'Lee', 'Added OP-004'], ['Dec 17 · 4:03 PM', 'Jordan', 'Budget actual $41K → $44K']], cap: 'Every change is logged with the day, time and person, and the before and after values.' },
  { kind: 'end', dur: 5, title: 'Preview as anyone', sub: 'Admin → Team & access', cap: 'Use “Preview as” to see the platform exactly as that person does.' }
] };
T.ai = { title: 'AI platforms', route: 'ai', scenes: [
  { kind: 'title', dur: 5, icon: 'ai', title: 'Your AI, your way', sub: 'Sidecar Copilot, your own AI platform, or both', cap: 'AI platforms lets you choose how AI is used in Sidecar.' },
  { kind: 'points', dur: 7, head: 'Bring your own AI', items: ['OpenAI · Azure OpenAI · Claude · Gemini', 'Amazon Bedrock · Mistral · self-hosted', 'Microsoft 365 Copilot and other chat apps'], cap: 'Connect the AI platform your company already pays for, on your tokens and your policies.' },
  { kind: 'flow', dur: 9, steps: [['Export', 'Only sections you can see'], ['Run on your AI', 'Your keys, your firewall'], ['Paste answer', 'JSON reply'], ['Approve', 'Recommendation queue']], cap: 'Export a context file, run it on your AI, paste the answer back, then approve what you agree with.' },
  { kind: 'tiles', dur: 7, head: 'Controls', tiles: [['Sidecar Copilot', 'On / Off', 'Admins only'], ['API keys stored', 'None', 'they stay with you'], ['Names', 'Optional redaction', '“Person 1”…']], cap: 'Administrators can turn Copilot off for everyone. Sidecar never stores your API keys.' },
  { kind: 'end', dur: 5, title: 'Set up your AI', sub: 'Setup → AI platforms', cap: 'The developer kit has ready-to-run commands for each platform.' }
] };
T.brief = { title: 'Monday brief', route: 'brief', scenes: [
  { kind: 'title', dur: 5, icon: 'brief', title: 'The Monday brief', sub: 'Your weekly executive update, written for you', cap: 'The Monday brief turns the week’s data into a leadership update.' },
  { kind: 'points', dur: 8, head: 'Built automatically from', items: ['Approved decisions and what changed', 'Five priorities for the week', 'Risks, gaps and the decision queue'], cap: 'It pulls approvals, priorities, risks and the decision queue together automatically.' },
  { kind: 'form', dur: 8, head: 'Five priorities', fields: [['Priority 1', 'Close the $1.4M pipeline gap', 'Owner: Dana'], ['Priority 2', 'Approve Q1 marketing plan', 'Owner: Lee'], ['Priority 3', 'Renew SAM.gov registration', 'Owner: COO']], cap: 'Edit the five priorities and any section, then copy it or draft it straight into Outlook.' },
  { kind: 'end', dur: 5, title: 'Send it every Monday', sub: 'Command → Monday brief', cap: 'Copy, send, done in five minutes.' }
] };
const ROUTE_TOUR = { dashboard: 'dashboard', reports: 'dashboard', start: 'start', sales: 'checklist', marketing: 'checklist', product: 'checklist', evidence: 'aiflow', recommendations: 'aiflow', decisions: 'aiflow', exec: 'exec', cfo: 'exec', coo: 'exec', cgo: 'exec', cmo: 'exec', cto: 'exec', chro: 'exec', okrs: 'okrs', finance: 'finance', risks: 'risks', opportunities: 'govcon', contracts: 'govcon', compliance: 'govcon', team: 'team', audit: 'team', ai: 'ai', brief: 'brief' };
const total = (t) => t.scenes.reduce((a, s) => a + s.dur, 0);

/* ---------- scene renderer ---------- */
const d = (s) => `style="--d:${s}s"`;
const icon = (k) => (window.SC && window.SC.icon ? window.SC.icon(k) : '');
function scene(s) {
  const head = s.head ? `<div class="t-head t-in" ${d(0.1)}>${esc(s.head)}</div>` : '';
  switch (s.kind) {
    case 'title': return `<div class="t-title"><div class="t-ico t-pop" ${d(0.2)}>${icon(s.icon)}</div><h2 class="t-in" ${d(0.5)}>${esc(s.title)}</h2><p class="t-in" ${d(1.1)}>${esc(s.sub)}</p></div>`;
    case 'end': return `<div class="t-title"><img class="t-mark t-pop" ${d(0.1)} src="img/mark.webp" alt=""><h2 class="t-in" ${d(0.5)}>${esc(s.title)}</h2><p class="t-in" ${d(1)}>${esc(s.sub)}</p><span class="t-cta t-in t-pulse" ${d(1.6)}>Open it now →</span></div>`;
    case 'points': return `${head}<ul class="t-points">${s.items.map((x, i) => `<li class="t-in" ${d(0.6 + i * 1.3)}><span class="t-dot"></span>${esc(x)}</li>`).join('')}</ul>`;
    case 'flow': return `<div class="t-flow">${s.steps.map(([a, b], i) => `${i ? `<span class="t-arrow t-in" ${d(0.4 + i * 1.4)}>→</span>` : ''}<div class="t-step t-in" ${d(0.5 + i * 1.4)}><span class="stepnum">${i + 1}</span><b>${esc(a)}</b><small>${esc(b)}</small></div>`).join('')}</div>`;
    case 'tiles': return `${head}<div class="t-tiles">${s.tiles.map(([l, v, sub, hot], i) => `<div class="t-tile t-in ${hot ? 'hot' : ''}" ${d(0.4 + i * 0.7)}><span>${esc(l)}</span><b>${esc(v)}</b><small>${esc(sub)}</small></div>`).join('')}</div>`;
    case 'bars': return `${head}<div class="t-bars">${s.bars.map(([l, p, c], i) => `<div class="t-bar"><span class="t-in" ${d(0.3 + i * 0.6)}>${esc(l)}</span><i><em class="t-grow" style="--d:${0.6 + i * 0.6}s;--w:${Math.min(100, p)}%;background:${c}"></em></i><b class="t-in" ${d(1.6 + i * 0.6)}>${p}%</b></div>`).join('')}</div>`;
    case 'form': return `${head}<div class="t-form">${s.fields.map(([l, v, h], i) => `<div class="t-field"><label class="t-in" ${d(0.3 + i * 1.6)}>${esc(l)}</label><div class="t-input t-in" ${d(0.4 + i * 1.6)}><span class="t-type" style="--d:${0.8 + i * 1.6}s;--n:${v.length}">${esc(v)}</span></div><p class="t-in" ${d(1.4 + i * 1.6)}>${esc(h)}</p></div>`).join('')}</div>`;
    case 'table': return `${head}<div class="t-table"><div class="t-tr t-th t-in" style="--d:0.2s;--c:${s.cols.length}">${s.cols.map((c) => `<span>${esc(c)}</span>`).join('')}</div>${s.rows.map((r, i) => `<div class="t-tr t-in ${s.change && s.change.row === i ? 't-hl' : ''}" style="--d:${0.5 + i * 0.5}s;--c:${s.cols.length}${s.change && s.change.row === i ? ';--hd:' + (s.change.at - 0.4) + 's' : ''}">${r.map((c) => `<span>${c && c.chip ? (s.change && s.change.row === i && c.chip === s.change.from ? `<span class="t-swap"><span class="t-old" style="--d:${s.change.at}s">${chip(c.chip, ST[c.chip])}</span><span class="t-new" style="--d:${s.change.at}s">${chip(s.change.to, ST[s.change.to])}</span></span>` : chip(c.chip, ST[c.chip])) : esc(c)}</span>`).join('')}</div>`).join('')}${s.change ? `<div class="t-cursor" style="--d:${s.change.at - 1.2}s;--row:${s.change.row}"></div>` : ''}</div>`;
    case 'cards': return `${head}<div class="t-board">${s.cols.map((c, ci) => `<div class="t-col t-in" ${d(0.2 + ci * 0.3)}><b>${esc(c)}</b>${s.cards.filter((k) => k[0] === ci).map((k, i) => `<div class="t-card t-in ${k[2] !== undefined ? 't-move' : ''}" style="--d:${0.6 + i * 0.5}s;--to:${k[2] !== undefined ? (k[2] - ci) : 0}">${esc(k[1])}</div>`).join('')}</div>`).join('')}</div>`;
    case 'heat': { let cells = ''; for (let l = 5; l >= 1; l--) for (let im = 1; im <= 5; im++) { const sc = l * im; cells += `<span class="t-hc ${sc >= 15 ? 'sev' : sc >= 8 ? 'hi' : sc >= 4 ? 'mod' : 'lo'} t-in" style="--d:${0.1 + (5 - l + im) * 0.08}s">${s.dots.filter(([a, b]) => a === l && b === im).map(([, , n], i) => `<em class="t-pop" style="--d:${1.4 + i * 0.5}s">${esc(n)}</em>`).join('')}</span>`; } return `<div class="t-heatwrap"><span class="t-axis t-in" ${d(0.3)}>Likelihood ↑ · Impact →</span><div class="t-heat">${cells}</div></div>`; }
    case 'ring': return `<div class="t-title"><div class="t-ring" style="--p:${s.pct}"><b class="t-in" ${d(1.4)}>${s.pct}%</b></div><p class="t-in" ${d(1.8)}>${esc(s.label)}</p></div>`;
    case 'coach': return `<div class="t-coachdemo"><div class="t-fakefield t-in" ${d(0.2)}><label>Your name</label><div class="t-input t-hlbox"><span class="t-type" style="--d:3.2s;--n:12">Dana Whitman</span></div></div><div class="t-coachbox t-in t-drag" ${d(0.8)}><span class="t-grip">⋮⋮</span><b>Step 1 of 22 · Tell the platform your name</b><small>Open Data &amp; export → type your name → click away.</small><span class="t-btns"><i>‹ Back</i><i class="pri">Next step ›</i></span></div></div>`;
  }
  return '';
}

/* ---------- player ---------- */
const P = { tour: null, i: 0, t0: 0, elapsed: 0, playing: false, raf: 0, el: null, onEnd: null, opts: {} };
const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function mount(container, opts) {
  P.opts = opts || {};
  const host = container || document.body;
  let el = host.querySelector('.tour-wrap');
  if (!el) { el = document.createElement('div'); el.className = 'tour-wrap' + (container ? ' inline' : ''); host.appendChild(el); }
  P.el = el; return el;
}
function play(id, container, opts) {
  const t = T[id]; if (!t) return;
  const el = mount(container, opts); P.tour = t; P.id = id; P.i = 0; P.elapsed = 0;
  const kiosk = P.opts.kiosk;
  el.innerHTML = `<div class="tour ${kiosk ? 'kiosk' : ''}" role="dialog" aria-modal="${kiosk ? 'false' : 'true'}" aria-label="${esc(t.title)} tour">
    ${kiosk ? '' : `<div class="tour-top"><b>${esc(t.title)}</b><span class="muted small">${Math.round(total(t))}-second tour</span><span class="spacer"></span><button class="icon-btn" data-tx aria-label="Close tour">✕</button></div>`}
    <div class="tour-stage"><div class="tour-frame"><aside class="tour-side"><img src="img/mark.webp" alt=""><span></span><span class="on"></span><span></span><span></span></aside><div class="tour-main" aria-live="polite"></div></div><div class="tour-brand">SIDECAR AI</div></div>
    <div class="tour-cap" aria-live="polite"></div>
    <div class="tour-prog">${t.scenes.map((s, i) => `<button class="seg" data-seg="${i}" aria-label="Scene ${i + 1}" style="flex:${s.dur}"><i></i></button>`).join('')}</div>
    ${kiosk ? '' : `<div class="tour-ctl"><button class="btn sm" data-tr aria-label="Restart">⟲</button><button class="btn sm" data-tp aria-label="Previous scene">‹</button><button class="btn sm primary" data-tt aria-label="Pause">❚❚</button><button class="btn sm" data-tn aria-label="Next scene">›</button><span class="tour-time small muted"></span><span class="spacer"></span><a class="btn sm" href="#${t.route}" data-tgo>Open ${esc(t.title)}</a></div>`}</div>`;
  if (!kiosk) {
    el.classList.add('on');
    el.querySelector('[data-tx]').onclick = close;
    el.querySelector('[data-tr]').onclick = () => go(0);
    el.querySelector('[data-tp]').onclick = () => go(Math.max(0, P.i - 1));
    el.querySelector('[data-tn]').onclick = () => (P.i < t.scenes.length - 1 ? go(P.i + 1) : finish());
    el.querySelector('[data-tt]').onclick = toggle;
    el.querySelector('[data-tgo]').onclick = () => close();
    el.querySelectorAll('[data-seg]').forEach((b) => b.onclick = () => go(+b.dataset.seg));
    el.onclick = (e) => { if (e.target === el) close(); };
    document.addEventListener('keydown', keys);
    setTimeout(() => { const b = el.querySelector('[data-tt]'); b && b.focus(); }, 50);
  }
  go(0);
}
function keys(e) {
  if (!P.el || !P.el.classList.contains('on')) return;
  if (e.key === 'Escape') { close(); e.stopPropagation(); }
  else if (e.key === ' ' && !/BUTTON|A/.test(document.activeElement.tagName)) { toggle(); e.preventDefault(); }
  else if (e.key === 'ArrowRight') go(Math.min(P.tour.scenes.length - 1, P.i + 1));
  else if (e.key === 'ArrowLeft') go(Math.max(0, P.i - 1));
}
function go(i) {
  const t = P.tour, s = t.scenes[i]; P.i = i; P.sceneStart = t.scenes.slice(0, i).reduce((a, x) => a + x.dur, 0); P.elapsed = P.sceneStart;
  const main = P.el.querySelector('.tour-main'); main.className = 'tour-main' + (reduce() ? ' still' : ''); main.innerHTML = `<div class="t-scene">${scene(s)}</div>`;
  P.el.querySelector('.tour-cap').textContent = s.cap;
  P.el.querySelectorAll('.seg').forEach((b, k) => { b.classList.toggle('done', k < i); b.classList.toggle('cur', k === i); });
  P.playing = true; setBtn(); P.el.querySelector('.tour').classList.remove('paused');
  P.t0 = performance.now(); cancelAnimationFrame(P.raf); tick();
}
function tick() {
  P.raf = requestAnimationFrame(() => {
    if (!P.tour || !P.el.isConnected) return;
    if (P.playing) {
      const now = performance.now(), s = P.tour.scenes[P.i]; const inScene = (now - P.t0) / 1000;
      P.elapsed = P.sceneStart + inScene;
      const seg = P.el.querySelectorAll('.seg i')[P.i]; if (seg) seg.style.width = Math.min(100, inScene / s.dur * 100) + '%';
      const tm = P.el.querySelector('.tour-time'); if (tm) tm.textContent = fmt(P.elapsed) + ' / ' + fmt(total(P.tour));
      if (inScene >= s.dur) { if (P.i < P.tour.scenes.length - 1) { go(P.i + 1); return; } finish(); return; }
    }
    tick();
  });
}
const fmt = (x) => Math.floor(x / 60) + ':' + String(Math.floor(x % 60)).padStart(2, '0');
function toggle() {
  if (!P.tour) return;
  if (P.playing) { P.playing = false; P.pausedAt = performance.now(); P.el.querySelector('.tour').classList.add('paused'); }
  else { P.playing = true; P.t0 += performance.now() - P.pausedAt; P.el.querySelector('.tour').classList.remove('paused'); }
  setBtn();
}
function setBtn() { const b = P.el && P.el.querySelector('[data-tt]'); if (b) { b.textContent = P.playing ? '❚❚' : '▶'; b.setAttribute('aria-label', P.playing ? 'Pause' : 'Play'); } }
function finish() {
  P.playing = false; setBtn(); const seg = P.el.querySelectorAll('.seg i'); seg.forEach((x) => { x.style.width = '100%'; });
  P.el.querySelector('.tour').classList.add('ended'); if (P.opts.onEnd) P.opts.onEnd();
  try { const seen = JSON.parse(localStorage.getItem('sidecar-cgo-tours') || '{}'); seen[P.id] = 1; localStorage.setItem('sidecar-cgo-tours', JSON.stringify(seen)); } catch (e) { /* ignore */ }
  window.dispatchEvent(new CustomEvent('sc-tour-end', { detail: P.id }));
}
function close() { cancelAnimationFrame(P.raf); P.playing = false; if (P.el) { P.el.classList.remove('on'); P.el.innerHTML = ''; } document.removeEventListener('keydown', keys); P.tour = null; }

window.SCTours = { T, ROUTE_TOUR, play, close, total, forRoute: (r) => ROUTE_TOUR[r] || null };

/* ---------- hook into the platform (skipped on the recording page) ---------- */
const SC = window.SC;
if (!SC || !SC.views) return;
SC.tourFor = (r) => ROUTE_TOUR[r] || null;
SC.playTour = (id) => play(id);
const btn = document.getElementById('tourBtn');
const HIDE_KEY = 'sidecar-cgo-tourbar';
const mineHidden = () => { try { return JSON.parse(localStorage.getItem(HIDE_KEY) || '{}'); } catch (e) { return {}; } };
const setMine = (o) => { try { localStorage.setItem(HIDE_KEY, JSON.stringify(o)); } catch (e) { /* storage off */ } };
const teamCfg = () => (SC.store.data.config || []).find((c) => c.id === 'tours') || { id: 'tours', hidden: {} };
const isAdmin = () => !SC.access || !SC.access.isAdmin || SC.access.isAdmin();
const hiddenFor = (r) => { const m = mineHidden(); return !!(m._all || m[r] || (teamCfg().hidden || {})[r]); };
const label = (r) => ((SC.ROUTES || []).find((x) => x.id === r) || { label: r }).label;
const videoOf = (t) => 'videos/sidecar-tour-' + t + '.mp4';
const posterOf = (t) => 'videos/poster-' + t + '.webp';
SC.tourHidden = hiddenFor;
const bars = {};   // one banner per section, kept so a playing video survives live re-renders
function banner(r, t) {
  if (bars[r]) return bars[r];
  const tour = T[t], secs = Math.round(total(tour));
  const b = document.createElement('section'); b.className = 'tour-bar'; b.setAttribute('aria-label', 'Video tour');
  b.innerHTML = `<button class="tb-thumb" data-tb="play" aria-label="Play the video tour"><img src="${posterOf(t)}" alt="" loading="lazy"><span class="tb-play">▶</span></button>
  <div class="tb-text"><span class="tb-kicker">Video tour · ${secs} sec</span><b>${esc(tour.title)}</b><span class="small muted">${esc(tour.scenes[0].sub || tour.scenes[0].cap || '')}</span></div>
  <div class="tb-acts"><button class="btn sm primary" data-tb="play">▶ Play video</button><button class="btn sm ghost" data-tb="anim" title="Step through the animated version scene by scene">Step-by-step</button>
  <button class="btn sm ghost" data-tb="hide" title="Hide this tour on ${esc(label(r))} for you">Hide</button>${isAdmin() ? `<button class="btn sm ghost" data-tb="hideall" title="Remove this tour from ${esc(label(r))} for everyone">Remove for everyone</button>` : ''}</div>
  <div class="tb-video" hidden></div>`;
  b.addEventListener('click', (e) => {
    const a = e.target.closest('[data-tb]'); if (!a) return; const k = a.dataset.tb;
    if (k === 'play') {
      const v = b.querySelector('.tb-video'); b.classList.add('open'); v.hidden = false;
      if (!v.firstChild) {
        v.innerHTML = `<video controls playsinline preload="metadata" poster="${posterOf(t)}" src="${videoOf(t)}"></video><div class="tb-vfoot"><span class="small muted">Captions are on screen. Prefer to go at your own pace? Use Step-by-step.</span><span class="spacer"></span><button class="btn sm ghost" data-tb="collapse">Close video</button></div>`;
        const vid = v.querySelector('video');
        vid.addEventListener('ended', () => { try { const seen = JSON.parse(localStorage.getItem('sidecar-cgo-tours') || '{}'); seen[t] = 1; localStorage.setItem('sidecar-cgo-tours', JSON.stringify(seen)); } catch (er) { /* ignore */ } });
        vid.addEventListener('error', () => { v.innerHTML = '<p class="muted small" style="padding:10px">The video file couldn’t load here, so the animated version is playing instead.</p>'; play(t); }, { once: true });
      }
      const vid = v.querySelector('video'); if (vid) { const pr = vid.play(); if (pr && pr.catch) pr.catch(() => {}); }
    } else if (k === 'collapse') { const vid = b.querySelector('video'); if (vid) vid.pause(); b.classList.remove('open'); b.querySelector('.tb-video').hidden = true; }
    else if (k === 'anim') { const vid = b.querySelector('video'); if (vid) vid.pause(); play(t); }
    else if (k === 'hide') { const m = mineHidden(); m[r] = 1; setMine(m); drop(r); SC.toast ? SC.toast('Tour hidden on ' + label(r) + '. Bring it back from Video tours, or watch it any time with the ▶ button at the top.', () => { const m2 = mineHidden(); delete m2[r]; setMine(m2); SC.render(); }) : null; }
    else if (k === 'hideall') {
      const go = () => { const c = Object.assign({}, teamCfg()); c.hidden = Object.assign({}, c.hidden || {}, { [r]: 1 }); SC.store.save('config', c); drop(r); SC.toast && SC.toast('Tour removed from ' + label(r) + ' for everyone. Restore it on Video tours.'); };
      SC.confirm ? SC.confirm('Remove this tour for everyone?', 'Nobody will see the video tour on ' + label(r) + '. The tour stays in the Video tours library and Administrators can bring it back there.', 'Remove for everyone', go) : go();
    }
  });
  bars[r] = b; return b;
}
function drop(r) { const b = bars[r]; if (!b) return; const v = b.querySelector('video'); if (v) v.pause(); b.remove(); delete bars[r]; }
const prevAfter = SC.afterRender;
SC.afterRender = function (id) {
  if (prevAfter) prevAfter.apply(this, arguments);
  const t = ROUTE_TOUR[id];
  if (btn) { btn.style.display = t ? '' : 'none'; if (t) { btn.title = 'Watch the ' + Math.round(total(T[t])) + '-second tour: ' + T[t].title; btn.onclick = () => play(t); } }
  Object.keys(bars).forEach((r) => { if (r !== id) drop(r); });
  const view = document.getElementById('view');
  if (!t || !view || hiddenFor(id) || (SC.access && SC.access.can && !SC.access.can(id))) { drop(id); return; }
  view.prepend(banner(id, t));
};
/* tour library inside the user guide, with the per-section show / hide controls */
SC.views.tours = function (el) {
  let seen = {}; try { seen = JSON.parse(localStorage.getItem('sidecar-cgo-tours') || '{}'); } catch (e) { seen = {}; }
  const mh = mineHidden(), th = teamCfg().hidden || {}, admin = isAdmin();
  const secs = Object.keys(ROUTE_TOUR).filter((r) => (SC.ROUTES || []).some((x) => x.id === r) && (!SC.access || !SC.access.can || SC.access.can(r)));
  const state = (r) => th[r] ? 'Removed for everyone' : (mh._all || mh[r]) ? 'Hidden for you' : 'Showing';
  el.innerHTML = `<p class="lede">Short explainers for each key section, 30 to 60 seconds each with on-screen captions. Each one also sits at the top of its section as a video you can play, hide, or remove.</p>
  <div class="tour-lib">${Object.keys(T).map((k) => `<div class="card tour-card"><button class="tour-thumb tour-poster" data-vid="${k}" aria-label="Play video: ${esc(T[k].title)}"><img src="${posterOf(k)}" alt="" loading="lazy"><span class="tour-playic">▶</span></button><b>${esc(T[k].title)}</b><span class="small muted">${Math.round(total(T[k]))} seconds · ${T[k].scenes.length} scenes${seen[k] ? ' · watched' : ''}</span><span class="row" style="gap:6px;margin-top:4px"><button class="btn sm" data-vid="${k}">▶ Video</button><button class="btn sm ghost" data-play="${k}">Step-by-step</button><a class="btn sm ghost" href="${videoOf(k)}" download="sidecar-tour-${k}.mp4">MP4</a></span></div>`).join('')}</div>
  <div class="card" style="margin-top:18px"><div class="row"><h3 style="margin:0">Tours at the top of each section</h3><span class="spacer"></span><button class="btn sm ghost" id="tbAllMe">${mh._all ? 'Show all again (just me)' : 'Hide all (just me)'}</button></div>
  <p class="muted small" style="margin:6px 0 10px">Hide a tour just for yourself, or — as an Administrator — remove it for everyone. The ▶ button at the top of each page always plays the tour.</p>
  <div class="tbl-wrap"><table class="stack"><thead><tr><th>Section</th><th>Tour</th><th>Status</th><th></th></tr></thead><tbody>${secs.map((r) => { const st = state(r); return `<tr><td><a href="#${r}">${esc(label(r))}</a></td><td>${esc(T[ROUTE_TOUR[r]].title)}</td><td><span class="badge ${st === 'Showing' ? 'b-ok' : st === 'Hidden for you' ? 'b-warn' : ''}">${st}</span></td><td class="nowrap">${st === 'Showing' ? `<button class="btn sm ghost" data-me-hide="${r}">Hide for me</button>${admin ? `<button class="btn sm ghost" data-all-hide="${r}">Remove for everyone</button>` : ''}` : st === 'Hidden for you' ? (mh._all ? '<span class="small muted">All hidden for you</span>' : `<button class="btn sm" data-me-show="${r}">Show again</button>`) : (admin ? `<button class="btn sm" data-all-show="${r}">Restore for everyone</button>` : '<span class="small muted">An Administrator can restore it</span>')}</td></tr>`; }).join('')}</tbody></table></div></div>`;
  el.querySelectorAll('[data-play]').forEach((b) => b.onclick = () => play(b.dataset.play));
  el.querySelectorAll('[data-vid]').forEach((b) => b.onclick = () => SC.modal(`<h2>${esc(T[b.dataset.vid].title)}</h2><video controls autoplay playsinline poster="${posterOf(b.dataset.vid)}" src="${videoOf(b.dataset.vid)}" style="width:100%;border-radius:10px;margin-top:8px;background:#000"></video><div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn" data-close>Close</button></div>`, (m) => { const v = m.querySelector('video'); v.addEventListener('error', () => { SC.closeModal(); play(b.dataset.vid); }, { once: true }); }));
  const re = () => SC.render();
  el.querySelectorAll('[data-me-hide]').forEach((b) => b.onclick = () => { const m = mineHidden(); m[b.dataset.meHide] = 1; setMine(m); re(); });
  el.querySelectorAll('[data-me-show]').forEach((b) => b.onclick = () => { const m = mineHidden(); delete m[b.dataset.meShow]; setMine(m); re(); });
  const team = (r, on) => { const c = Object.assign({}, teamCfg()); c.hidden = Object.assign({}, c.hidden || {}); if (on) c.hidden[r] = 1; else delete c.hidden[r]; SC.store.save('config', c); };
  el.querySelectorAll('[data-all-hide]').forEach((b) => b.onclick = () => team(b.dataset.allHide, true));
  el.querySelectorAll('[data-all-show]').forEach((b) => b.onclick = () => team(b.dataset.allShow, false));
  el.querySelector('#tbAllMe').onclick = () => { const m = mineHidden(); if (m._all) { setMine({}); } else { m._all = 1; setMine(m); } re(); };
};
})();
