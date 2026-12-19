/* Executive operations, GovCon, compliance and integrations: constants, field explanations, calculations and starter templates */
(function (SC) {
'use strict';
const F = (k, label, type, help, extra) => Object.assign({ k, label, type, help }, extra || {});
const pad = (n) => String(n).padStart(2, '0');

/* ---------- executive roles ---------- */
const ROLES = ['CFO', 'COO', 'CGO', 'CMO', 'CTO', 'CHRO'];
const ROLE_CATS = ROLES.concat(['Foundation']);
const ROLE_NAME = { CFO: 'Chief Financial Officer', COO: 'Chief Operating Officer', CGO: 'Chief Growth Officer', CMO: 'Chief Marketing Officer', CTO: 'Chief Technology Officer', CHRO: 'Chief People Officer (CHRO)', Foundation: 'Company launch foundation' };
const ROLE_FOCUS = {
  CFO: 'Cash, runway, budgets, forecasting, close, controls, funding and pricing economics.',
  COO: 'Operating cadence, delivery, hiring and people, vendors, process quality and scale.',
  CGO: 'Growth strategy, pipeline coverage, revenue mix, new markets, partnerships and capture.',
  CMO: 'Brand, positioning, demand generation, content, events and marketing-sourced pipeline.',
  CTO: 'Product architecture, engineering velocity, security and compliance, data and AI, tooling.',
  CHRO: 'Workforce plan, hiring, onboarding, performance, engagement, retention and HR compliance.',
  Foundation: 'The registrations, accounts and controls a new company needs before it can sell — commercial and federal.'
};
const ROLE_COLOR = { CFO: '#3ddc97', COO: '#ffb020', CGO: '#1fa3ff', CMO: '#ff8a1f', CTO: '#7ee0ff', CHRO: '#c58bff', Foundation: '#b9c7dc' };
ROLE_CATS.forEach((r) => { SC.CAT_KEY[r] = r.toLowerCase(); SC.KEY_CAT[r.toLowerCase()] = r; SC.CAT_PREFIX[r] = r === 'Foundation' ? 'F' : r; SC.COLORS[r] = ROLE_COLOR[r]; });
SC.anyItem = (id) => SC.store.get('items', id) || SC.store.get('roleitems', id);
SC.colOf = (cat) => (ROLE_CATS.includes(cat) ? 'roleitems' : 'items');

const STAGES = ['Startup (pre-revenue)', 'Early (first customers)', 'Growth (scaling)', 'Mature (optimizing)'];
const MODELS = ['B2B SaaS', 'Professional / IT services', 'Government contractor', 'Product / manufacturing', 'Marketplace / platform', 'Hybrid commercial + federal'];

/* ---------- planning objects ---------- */
const OKR_STATUSES = ['On Track', 'At Risk', 'Off Track', 'Achieved', 'Dropped'];
const RISK_CATS = ['Financial', 'Operational', 'Market', 'Technology / Cyber', 'Compliance / Legal', 'People', 'Government contract'];
const RISK_STATUSES = ['Open', 'Mitigating', 'Accepted', 'Closed'];
const FREQS = ['Weekly', 'Bi-weekly', 'Monthly', 'Quarterly', 'Annually'];
const FREQ_DAYS = { Weekly: 7, 'Bi-weekly': 14, Monthly: 30, Quarterly: 91, Annually: 365 };
const DEPTS = ['Sales', 'Marketing', 'Product / R&D', 'Operations', 'Technology / IT', 'G&A / Finance', 'People / HR'];

/* ---------- GovCon ---------- */
const OPP_STAGES = ['Identified', 'Qualified', 'Capture', 'Proposal', 'Submitted', 'Awarded', 'Lost', 'No-Bid'];
const OPP_OPEN = ['Identified', 'Qualified', 'Capture', 'Proposal', 'Submitted'];
const STAGE_PWIN = { Identified: .05, Qualified: .15, Capture: .3, Proposal: .4, Submitted: .5, Awarded: 1, Lost: 0, 'No-Bid': 0 };
const SET_ASIDES = ['Full & Open', 'Total Small Business', '8(a)', 'WOSB / EDWOSB', 'SDVOSB', 'HUBZone', 'Sole Source', 'Commercial (non-federal)'];
const VEHICLES = ['Open market', 'GSA MAS', 'NASA SEWP', 'OASIS+', 'CIO-SP3/4', 'Alliant 2', 'BPA', 'Agency IDIQ', 'Other / prime\'s vehicle', 'Commercial contract'];
const CTYPES = ['FFP', 'T&M', 'Labor Hour', 'CPFF', 'CPIF', 'IDIQ', 'BPA call', 'Subscription / SaaS', 'Other'];
const OPP_ROLES = ['Prime', 'Subcontractor', 'JV / Mentor-Protégé', 'Direct (commercial)'];
const BID_CRITERIA = [['gCustomer', 'Customer relationship'], ['gFit', 'Capability fit'], ['gPast', 'Past performance'], ['gCompete', 'Competitive position'], ['gPrice', 'Price-to-win confidence'], ['gTeam', 'Resources & teaming ready']];
const CONTRACT_STATUSES = ['Active', 'Option pending', 'Closeout', 'Complete', 'Terminated'];
const COMP_CATS = ['Federal registration', 'Small-business certification', 'Cybersecurity', 'Contract vehicle', 'Corporate & tax', 'Insurance', 'Security & privacy'];
const COMP_STATUSES = ['Not Started', 'In Progress', 'Active', 'Expired', 'Not Applicable'];

/* ---------- integrations ---------- */
const INT_CATS = ['CRM', 'Government contracting', 'Finance & accounting', 'Productivity & comms', 'Project & delivery', 'Marketing', 'HR & people', 'Automation / iPaaS', 'Data & BI'];
const INT_STATUSES = ['Not connected', 'Planned', 'File sync', 'Connected via Claude', 'Live API'];
const INT_METHODS = ['Claude connector (live)', 'REST API', 'CSV / Excel export-import', 'Webhook', 'Zapier / Make / Power Automate', 'Scheduled Claude task', 'Manual entry'];

Object.assign(SC.BADGE, {
  'On Track': 'b-blue', 'Off Track': 'b-bad', Achieved: 'b-ok', Dropped: 'b-na', Open: 'b-warn', Mitigating: 'b-blue', Accepted: 'b-idle', Closed: 'b-ok',
  Identified: 'b-idle', Qualified: 'b-blue', Capture: 'b-blue', Proposal: 'b-warn', Submitted: 'b-risk', Awarded: 'b-ok', Lost: 'b-bad', 'No-Bid': 'b-na',
  Bid: 'b-ok', 'Bid review': 'b-warn', 'No-bid': 'b-bad', 'Not scored': 'b-idle', Active: 'b-ok', 'Option pending': 'b-warn', Closeout: 'b-idle', Terminated: 'b-bad',
  Expired: 'b-bad', 'Renew now': 'b-risk', 'Renew soon': 'b-warn', Current: 'b-ok', 'No expiry': 'b-blue',
  'Not connected': 'b-idle', Planned: 'b-warn', 'File sync': 'b-blue', 'Connected via Claude': 'b-ok', 'Live API': 'b-ok',
  Low: 'b-idle', Moderate: 'b-warn', Severe: 'b-bad', 'Over budget': 'b-bad', 'Under budget': 'b-blue', 'On budget': 'b-ok', Due: 'b-warn'
});

/* ---------- calculations ---------- */
function okrCalc(o) {
  const krs = (o.krs || []).filter((k) => k && k.name);
  const ps = krs.map((k) => { const s = SC.num(k.start) || 0, t = SC.num(k.target), c = SC.num(k.current); if (t == null || c == null || t === s) return null; return Math.max(0, Math.min(1.2, (c - s) / (t - s))); }).filter((p) => p != null);
  const prog = ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 0;
  const q = quarterBounds(o.quarter); let expected = null;
  if (q) { const now = new Date(); expected = Math.max(0, Math.min(1, (now - q.start) / (q.end - q.start))); }
  let status = o.status || '';
  if (!status || status === 'Auto') status = prog >= 1 ? 'Achieved' : expected == null ? 'On Track' : prog >= expected - .1 ? 'On Track' : prog >= expected - .3 ? 'At Risk' : 'Off Track';
  return { prog, expected, status, krs: krs.length };
}
function quarterOf(d) { d = d || new Date(); return d.getFullYear() + '-Q' + (Math.floor(d.getMonth() / 3) + 1); }
function quarterBounds(q) { const m = /^(\d{4})-Q([1-4])$/.exec(q || ''); if (!m) return null; const y = +m[1], s = (+m[2] - 1) * 3; return { start: new Date(y, s, 1), end: new Date(y, s + 3, 1) }; }
function riskCalc(r) {
  const l = SC.num(r.likelihood) || 0, i = SC.num(r.impact) || 0, sc = l * i;
  const level = !sc ? '' : sc >= 15 ? 'Severe' : sc >= 8 ? 'High' : sc >= 4 ? 'Moderate' : 'Low';
  const d = SC.daysUntil(r.reviewDate);
  return { score: sc, level, reviewDue: r.status !== 'Closed' && d != null && d <= 7, overdue: r.status !== 'Closed' && d != null && d < 0 };
}
function cadenceCalc(c) {
  const days = FREQ_DAYS[c.frequency] || 7; let next = c.nextDate || '';
  if (!next && c.lastDate) next = SC.addDays(c.lastDate, days);
  const d = SC.daysUntil(next);
  return { next, days, status: d == null ? 'No Date' : d < 0 ? 'Overdue' : d <= 3 ? 'Due' : 'On Track' };
}
function budgetCalc(b) {
  const plan = SC.num(b.planned) || 0, act = SC.num(b.actual) || 0, fc = SC.num(b.forecast);
  const fy = fc != null ? fc : plan; const v = plan ? (fy - plan) / plan : 0;
  return { plan, act, fy, variance: fy - plan, vpct: v, used: plan ? act / plan : 0, status: !plan ? '' : v > .05 ? 'Over budget' : v < -.1 ? 'Under budget' : 'On budget' };
}
function oppCalc(o) {
  const v = SC.num(o.value) || 0; const pw = SC.num(o.pwin); const p = pw != null ? pw / 100 : (STAGE_PWIN[o.stage] ?? 0);
  const g = BID_CRITERIA.map(([k]) => SC.num(o[k])).filter((x) => x != null);
  const gate = g.length ? g.reduce((a, b) => a + b, 0) / (g.length * 5) : null;
  const rec = gate == null ? 'Not scored' : gate >= .7 ? 'Bid' : gate >= .5 ? 'Bid review' : 'No-bid';
  const due = [['RFI due', o.rfiDue], ['Proposal due', o.proposalDue], ['Award expected', o.awardDate]].filter(([, d]) => d && SC.daysUntil(d) >= 0).sort((a, b) => a[1].localeCompare(b[1]))[0] || null;
  return { value: v, p, weighted: v * p, gate, rec, open: OPP_OPEN.includes(o.stage), next: due };
}
function contractCalc(c) {
  const ceil = SC.num(c.ceiling) || 0, fund = SC.num(c.funded) || 0, inv = SC.num(c.invoiced) || 0;
  const d = SC.daysUntil(c.popEnd);
  return { ceil, fund, inv, burn: fund ? inv / fund : 0, remaining: fund - inv, days: d, alert: c.status === 'Active' && d != null && d <= 120 ? (d < 0 ? 'Expired' : 'Renew now') : '' };
}
function compCalc(c) {
  if (c.status === 'Not Applicable') return { status: 'N/A', days: null };
  const d = SC.daysUntil(c.expires), lead = SC.num(c.lead) || 60;
  if (c.status === 'Not Started' || c.status === 'In Progress') return { status: c.status, days: d };
  if (!c.expires) return { status: 'No expiry', days: null };
  return { status: d < 0 ? 'Expired' : d <= lead / 2 ? 'Renew now' : d <= lead ? 'Renew soon' : 'Current', days: d, remind: SC.addDays(c.expires, -lead) };
}
function finance(f, months) {
  const n = months || 18; let cash = SC.num(f.cash) || 0, rev = SC.num(f.revenue) || 0, opex = SC.num(f.opex) || 0;
  const g = (SC.num(f.growth) || 0) / 100, og = (SC.num(f.opexGrowth) || 0) / 100, gm = (SC.num(f.grossMargin) ?? 70) / 100;
  const rows = []; let zero = null;
  for (let m = 1; m <= n; m++) {
    const net = rev * gm - opex; cash += net;
    if (cash < 0 && zero == null) zero = m;
    rows.push({ m, rev, opex, net, cash }); rev *= 1 + g; opex *= 1 + og;
  }
  const net0 = (SC.num(f.revenue) || 0) * gm - (SC.num(f.opex) || 0);
  const burn = net0 < 0 ? -net0 : 0;
  const runway = burn ? (SC.num(f.cash) || 0) / burn : Infinity;
  return { rows, burn, runway, zero, net0, breakeven: rows.findIndex((r) => r.net >= 0) + 1 || null };
}

/* ---------- field definitions (every field explains itself) ---------- */
const FIELDS2 = {
  company: [
    { sec: 'Who you are' },
    F('name', 'Company name', 'text', 'Shown on the Executive overview and in brief subjects.'),
    F('stage', 'Company stage', 'select', '<b>Startup</b> shows the Launch foundation checklist first. Later stages lean on cadence, budgets and risk.', { options: STAGES, blank: 'Choose…' }),
    F('model', 'Business model', 'select', 'Pick <b>Government contractor</b> or <b>Hybrid</b> to bring the GovCon pipeline, contracts and compliance forward.', { options: MODELS, blank: 'Choose…' }),
    F('fyStart', 'Fiscal year starts (month 1–12)', 'number', 'Used for budget periods. The U.S. federal fiscal year starts in month 10 (October) — useful for timing federal capture.'),
    F('govcon', 'Sells to government?', 'select', '<b>Yes</b> turns on the GovCon section in the navigation.', { options: ['Yes', 'No', 'Planning to'] }),
    F('uei', 'SAM UEI', 'text', 'Your 12-character Unique Entity ID from SAM.gov. Needed on every federal proposal.'),
    F('cage', 'CAGE code', 'text', 'Five-character Commercial and Government Entity code, issued with SAM registration.'),
    F('naics', 'Primary NAICS codes', 'text', 'Comma-separated, primary first. Set-aside eligibility depends on the size standard of the NAICS code on each solicitation.'),
    { sec: 'Executive team' },
    F('cfo', 'CFO', 'text', 'Owner of cash, budgets, forecasting and controls. Leave blank if the CEO covers it — the overview will flag it.', { list: 'owners' }),
    F('coo', 'COO', 'text', 'Owner of operating cadence, delivery and people.', { list: 'owners' }),
    F('cgo', 'CGO', 'text', 'Owner of growth strategy, pipeline and capture.', { list: 'owners' }),
    F('cmo', 'CMO', 'text', 'Owner of brand and demand.', { list: 'owners' }),
    F('cto', 'CTO', 'text', 'Owner of product engineering, security and data.', { list: 'owners' }),
    F('chro', 'CHRO / People lead', 'text', 'Owner of the headcount plan, hiring, performance and HR compliance.', { list: 'owners' })
  ],
  finance: [
    { sec: 'Starting point (this month)' },
    F('cash', 'Cash on hand ($)', 'number', 'Bank balance available to operate today. Exclude restricted cash.'),
    F('revenue', 'Monthly revenue ($)', 'number', 'Recognized revenue this month (or average of the last 3 months).'),
    F('grossMargin', 'Gross margin (%)', 'number', 'Revenue left after direct delivery costs. SaaS 70–85%, services 30–50%, government services often 25–40%.'),
    F('opex', 'Monthly operating expenses ($)', 'number', 'Payroll, rent, tools, marketing — everything except direct cost of delivery.'),
    { sec: 'Assumptions' },
    F('growth', 'Monthly revenue growth (%)', 'number', 'Compounding month over month. 3% monthly ≈ 43% a year.'),
    F('opexGrowth', 'Monthly opex growth (%)', 'number', 'Planned hiring and spend increases, compounding.'),
    F('minRunway', 'Minimum runway target (months)', 'number', 'The CFO’s guardrail. Below this, the overview turns runway red and Copilot flags it.'),
    F('ar', 'Accounts receivable ($)', 'number', 'Invoiced but unpaid. Government invoices commonly pay in 30 days (Prompt Payment Act) once accepted.'),
    F('ap', 'Accounts payable ($)', 'number', 'Bills owed to vendors and subcontractors.')
  ],
  okr: [
    F('id', 'ID', 'ro', 'Permanent reference.'),
    F('quarter', 'Quarter', 'text', 'Format <b>YYYY-Q#</b>, e.g. 2027-Q1. Expected progress is measured against how much of the quarter has passed.'),
    F('role', 'Executive role', 'select', 'Which executive owns this objective.', { options: ROLES.concat(['Company']) }),
    F('objective', 'Objective', 'textarea', 'Qualitative and inspiring: what you want to be true by quarter end.'),
    F('owner', 'Owner', 'text', 'One accountable person.', { list: 'owners' }),
    F('status', 'Status', 'select', 'Leave on <b>Auto</b> to grade from key-result progress vs time elapsed (On Track within 10 pts, At Risk within 30).', { options: ['Auto'].concat(OKR_STATUSES) }),
    F('notes', 'Notes', 'textarea', 'Context, dependencies and links.')
  ],
  risk: [
    F('id', 'ID', 'ro', 'Permanent reference.'),
    F('title', 'Risk', 'text', 'Write it as cause → event → impact, e.g. “Single prime relationship → recompete lost → 40% revenue drop”.'),
    F('category', 'Category', 'select', 'Groups the register and the heatmap filter.', { options: RISK_CATS }),
    F('role', 'Executive owner', 'select', 'Which executive is accountable for watching it.', { options: ROLES }),
    F('owner', 'Risk owner', 'text', 'Person doing the mitigation work.', { list: 'owners' }),
    F('likelihood', 'Likelihood (1–5)', 'select', '1 rare · 2 unlikely · 3 possible · 4 likely · 5 almost certain.', { options: ['1', '2', '3', '4', '5'] }),
    F('impact', 'Impact (1–5)', 'select', '1 minor · 2 moderate · 3 significant · 4 major · 5 severe (existential, or >25% revenue).', { options: ['1', '2', '3', '4', '5'] }),
    F('status', 'Status', 'select', '<b>Accepted</b> means you are knowingly living with it — record why in the mitigation.', { options: RISK_STATUSES }),
    F('mitigation', 'Mitigation plan', 'textarea', 'Concrete actions that reduce likelihood or impact, with dates.'),
    F('trigger', 'Early-warning trigger', 'text', 'The signal that tells you it is happening, e.g. “runway < 9 months”.'),
    F('reviewDate', 'Next review', 'date', 'Flagged on the overview when within 7 days or overdue.'),
    F('_score', 'Risk score', 'calc', 'Likelihood × impact. 15+ Severe, 8–14 High, 4–7 Moderate, 1–3 Low.')
  ],
  cadence: [
    F('id', 'ID', 'ro', 'Permanent reference.'),
    F('name', 'Meeting / report', 'text', 'The recurring rhythm, e.g. “Monthly close & flash report”.'),
    F('role', 'Executive owner', 'select', 'Who runs it.', { options: ROLES.concat(['Company']) }),
    F('frequency', 'Frequency', 'select', 'Used to roll the next date forward when you mark it done.', { options: FREQS }),
    F('audience', 'Audience', 'text', 'Who attends or receives it.'),
    F('output', 'Output / artifact', 'text', 'What comes out: a deck, a decision list, a report.'),
    F('lastDate', 'Last held', 'date', 'Set automatically when you click <b>Mark done</b>.'),
    F('nextDate', 'Next date', 'date', 'Shows in the Calendar and gets an Outlook link.'),
    F('_next', 'Status', 'calc', 'Overdue when the next date has passed; Due within 3 days.')
  ],
  budget: [
    F('id', 'ID', 'ro', 'Permanent reference.'),
    F('dept', 'Department', 'select', 'The budget line. Sales, Marketing and Product / R&D can sync to the Benchmark Selector budgets.', { options: DEPTS }),
    F('role', 'Executive owner', 'select', 'Who owns the spend.', { options: ROLES }),
    F('year', 'Fiscal year', 'text', 'e.g. FY2027.'),
    F('planned', 'Planned annual budget ($)', 'number', 'The approved plan.'),
    F('actual', 'Actual spend to date ($)', 'number', 'Year-to-date actuals from accounting (QuickBooks, Xero, NetSuite…).'),
    F('forecast', 'Full-year forecast ($)', 'number', 'Where you will land. Blank = plan. Over 5% above plan flags <b>Over budget</b>.'),
    F('headcount', 'Headcount (planned)', 'number', 'People funded in this line.'),
    F('notes', 'Notes', 'textarea', 'Drivers of variance, pending hires, big contracts.'),
    F('_var', 'Variance', 'calc', 'Forecast minus plan, and percent of plan used year to date.')
  ],
  opp: [
    { sec: 'The opportunity' },
    F('id', 'ID', 'ro', 'Permanent reference.'),
    F('name', 'Opportunity name', 'text', 'Short title, e.g. “VA Cloud Modernization Support”.'),
    F('agency', 'Agency / customer', 'text', 'Department and sub-agency (e.g. “DHS / CISA”), or the commercial customer.'),
    F('solicitation', 'Solicitation / notice #', 'text', 'The SAM.gov notice ID or RFP number. Paste the SAM.gov link below.'),
    F('url', 'Link (SAM.gov, GovWin, CRM)', 'text', 'Must start with https:// to show as a link.'),
    F('naics', 'NAICS', 'text', 'Sets the size standard for small-business eligibility.'),
    F('psc', 'PSC', 'text', 'Product Service Code, e.g. DA01 (IT application development).'),
    F('setAside', 'Set-aside', 'select', 'Which socio-economic program restricts competition. Check your certifications in Compliance.', { options: SET_ASIDES }),
    F('vehicle', 'Contract vehicle', 'select', 'Task orders under a vehicle can only be won by its holders — team with one if you are not on it.', { options: VEHICLES }),
    F('ctype', 'Contract type', 'select', 'FFP puts cost risk on you; cost-type (CPFF) needs a DCAA-compliant accounting system.', { options: CTYPES }),
    F('role', 'Our role', 'select', 'Prime, sub or joint venture.', { options: OPP_ROLES }),
    { sec: 'Pipeline' },
    F('stage', 'Stage', 'select', 'Identified → Qualified → Capture → Proposal → Submitted → Awarded / Lost / No-Bid.', { options: OPP_STAGES }),
    F('value', 'Total value ($)', 'number', 'Estimated total contract value including options.'),
    F('pwin', 'Pwin (%)', 'number', 'Probability of win. Blank uses the stage default (Identified 5% … Submitted 50%).'),
    F('owner', 'Capture manager', 'text', 'Who owns the pursuit.', { list: 'owners' }),
    F('partners', 'Teaming partners', 'text', 'Primes or subs, and their role.'),
    F('contact', 'Contracting officer / customer contact', 'text', 'Name and role. Respect the quiet period after the RFP drops.'),
    { sec: 'Key dates' },
    F('rfiDue', 'RFI / sources-sought due', 'date', 'Responding shapes the requirement and the set-aside decision.'),
    F('proposalDue', 'Proposal due', 'date', 'Shows on the Calendar with an Outlook reminder.'),
    F('awardDate', 'Expected award', 'date', 'Drives the revenue timing in the forecast.'),
    { sec: 'Bid / no-bid gate (1–5 each)' },
    ...BID_CRITERIA.map(([k, l]) => F(k, l, 'select', { gCustomer: 'Have you met the customer and shaped the need? 5 = trusted advisor.', gFit: 'Can you do the work today with proof? 5 = core capability.', gPast: 'Relevant past performance (yours or a teammate’s) within 3–5 years.', gCompete: 'Incumbent strength and competitor count. 5 = you are the incumbent or clear favorite.', gPrice: 'Do you know the price to win and can you meet it profitably?', gTeam: 'Proposal writers, key personnel and partners committed.' }[k], { options: ['1', '2', '3', '4', '5'], blank: '—' })),
    F('_gate', 'Gate score & recommendation', 'calc', 'Average of the six criteria. 70%+ Bid, 50–69% Bid review, under 50% No-bid.'),
    F('_weighted', 'Weighted value', 'calc', 'Value × Pwin — what this pursuit contributes to the weighted pipeline.'),
    F('notes', 'Notes / win themes', 'textarea', 'Discriminators, customer hot buttons, risks.')
  ],
  contract: [
    F('id', 'ID', 'ro', 'Permanent reference.'),
    F('name', 'Contract / task order', 'text', 'Short name.'),
    F('number', 'Contract number', 'text', 'PIID or commercial contract reference.'),
    F('agency', 'Customer / agency', 'text', 'Who you deliver to.'),
    F('ctype', 'Contract type', 'select', 'Drives invoicing and accounting requirements.', { options: CTYPES }),
    F('role', 'Our role', 'select', 'Prime or sub.', { options: OPP_ROLES }),
    F('ceiling', 'Ceiling value ($)', 'number', 'Maximum value including all options.'),
    F('funded', 'Funded value ($)', 'number', 'Obligated money you can bill against today.'),
    F('invoiced', 'Invoiced to date ($)', 'number', 'Billed so far. Burn = invoiced ÷ funded; above 80% means ask for more funding.'),
    F('popStart', 'Period of performance start', 'date', ''),
    F('popEnd', 'Period of performance end', 'date', 'Flagged 120 days out so you can plan the option exercise or recompete.'),
    F('options', 'Option periods remaining', 'number', 'How many option years are left.'),
    F('cpars', 'Latest CPARS / customer rating', 'select', 'Past-performance rating. Feeds future bid/no-bid “past performance” scores.', { options: ['Exceptional', 'Very Good', 'Satisfactory', 'Marginal', 'Unsatisfactory', 'Not yet rated'], blank: '—' }),
    F('status', 'Status', 'select', 'Lifecycle state.', { options: CONTRACT_STATUSES }),
    F('owner', 'Program manager', 'text', 'Accountable for delivery.', { list: 'owners' }),
    F('notes', 'Notes', 'textarea', 'Modifications, staffing, risks.')
  ],
  comp: [
    F('id', 'ID', 'ro', 'Permanent reference.'),
    F('name', 'Registration / certification', 'text', 'e.g. SAM.gov registration, CMMC Level 2, SOC 2 Type II.'),
    F('category', 'Category', 'select', 'Groups the tracker.', { options: COMP_CATS }),
    F('authority', 'Issued by', 'text', 'GSA (SAM.gov), SBA, DoD, your auditor, your state…'),
    F('ref', 'Number / reference', 'text', 'Certificate number, UEI, score, policy number.'),
    F('owner', 'Owner', 'text', 'Who keeps it current.', { list: 'owners' }),
    F('status', 'Status', 'select', 'Set <b>Active</b> once held; the tracker then grades it from the expiry date.', { options: COMP_STATUSES }),
    F('expires', 'Expires / renews', 'date', 'SAM registration expires every 12 months; SPRS scores must be no older than 3 years.'),
    F('lead', 'Renewal lead time (days)', 'number', 'Start renewing this many days ahead. Default 60. SAM renewals can take weeks — use 60+.'),
    F('url', 'Link', 'text', 'Portal or evidence location (https:// only).'),
    F('notes', 'Notes', 'textarea', 'Requirements, documents needed, who to call.'),
    F('_st', 'Status (calculated)', 'calc', 'Current, Renew soon (inside lead time), Renew now (inside half the lead time) or Expired.')
  ],
  integration: [
    F('id', 'ID', 'ro', 'Permanent reference.'),
    F('name', 'System', 'text', 'The third-party product.'),
    F('category', 'Category', 'select', 'Groups the catalog.', { options: INT_CATS }),
    F('status', 'Status', 'select', '<b>Connected via Claude</b> = a Claude connector is set up; <b>File sync</b> = regular CSV/Excel exchange; <b>Live API</b> = middleware or a scheduled task syncs it.', { options: INT_STATUSES }),
    F('method', 'Connection method', 'select', 'How data moves. See the Integration guide for each option.', { options: INT_METHODS }),
    F('syncs', 'Data it feeds', 'text', 'Which workspace areas it updates, e.g. “Opportunities, Benchmark pipeline”.'),
    F('direction', 'Direction', 'select', 'Into Sidecar, out of Sidecar, or both.', { options: ['Inbound', 'Outbound', 'Two-way'] }),
    F('owner', 'Owner', 'text', 'Who maintains the connection.', { list: 'owners' }),
    F('lastSync', 'Last sync', 'date', 'Set automatically on imports.'),
    F('docs', 'API / help link', 'text', 'Developer documentation (https:// only).'),
    F('notes', 'Notes', 'textarea', 'Field mapping decisions, credentials owner (never paste secrets here).')
  ]
};
Object.assign(SC.FIELDS, FIELDS2);
SC.FIELDS.item[1] = F('id', 'ID', 'ro', 'Permanent reference used by evidence, AI recommendations and decisions. <b>S-</b> Sales, <b>M-</b> Marketing, <b>P-</b> Product Direction, <b>CFO-/COO-/CGO-/CMO-/CTO-/CHRO-</b> executive responsibilities, <b>F-</b> launch foundation.');

/* ---------- starter templates ---------- */
const R = (workstream, item, dod, priority, kpi, aiNext, channel) => ({ workstream, item, dod, priority, kpi, aiNext, channel: channel || 'Document/Task' });
const ROLE_SEED = {
  CFO: [
    R('Cash & runway', 'Publish a 13-week cash forecast', 'Rolling 13-week cash forecast updated every Monday and reviewed with the CEO.', 'Critical', 'Forecast accuracy within ±5%', 'Build the forecast from AR aging, AP schedule and payroll calendar; review weekly.'),
    R('Cash & runway', 'Set the minimum-runway guardrail and funding plan', 'Board-approved runway floor and a funding or profitability plan to stay above it.', 'High', 'Runway ≥ target months', 'Model three scenarios (base, downside, upside) and agree triggers for each.'),
    R('Planning', 'Build the annual operating budget by department', 'Budget by department and month, approved by the leadership team, loaded in Budgets.', 'High', 'Variance within ±5% by quarter', 'Collect bottom-up requests from each executive and reconcile to the revenue plan.'),
    R('Close & controls', 'Close the books within 10 business days', 'Monthly close checklist with reconciliations, flash report sent by day 10.', 'High', 'Close in ≤10 business days', 'Document the close checklist and assign each reconciliation an owner.'),
    R('Unit economics', 'Report CAC, LTV, payback and gross margin monthly', 'Unit-economics dashboard reviewed in the monthly business review.', 'Medium', 'CAC payback < 18 months', 'Pull spend from accounting and new-customer counts from the CRM.'),
    R('Pricing', 'Review pricing and discount approvals', 'Pricing policy with discount bands and approval levels, applied in the CRM.', 'Medium', 'Average discount < 15%', 'Analyse won deals by discount band and margin.'),
    R('Government finance', 'Stand up DCAA-ready accounting (if pursuing cost-type contracts)', 'Timekeeping, job costing and indirect rate structure that would pass a pre-award survey (SF 1408).', 'Medium', 'Indirect rates calculated monthly', 'Engage a GovCon accountant; configure job costing in the accounting system.'),
    R('Risk & insurance', 'Maintain insurance and tax compliance calendar', 'Every policy and filing date tracked in Compliance with owners.', 'Low', 'Zero missed filings', 'List policies and filings and enter them in the Compliance tracker.')
  ],
  COO: [
    R('Cadence', 'Run the weekly leadership operating rhythm', 'Weekly leadership meeting with a standing agenda, decision log and action list.', 'Critical', '100% of weeks held with notes', 'Use the Operating cadence page to schedule and track each rhythm.', 'Working Session'),
    R('Delivery', 'Define delivery quality and SLA metrics', 'SLAs, on-time delivery and customer-satisfaction measures reported monthly.', 'High', 'On-time delivery ≥ 95%', 'Agree three delivery metrics per service line and baseline them.'),
    R('People', 'Build the hiring plan tied to the budget', 'Role-by-role hiring plan with start months, matched to Budgets headcount.', 'High', 'Hires on plan ±1 month', 'Map each open role to a revenue or delivery driver.'),
    R('People', 'Onboarding and 30-60-90 plans for every hire', 'Standard onboarding checklist and role plans in use.', 'Medium', 'Time to productivity < 60 days', 'Draft the onboarding checklist with each function lead.'),
    R('Process', 'Document core SOPs', 'Top 10 operating procedures written, owned and stored in one place.', 'Medium', '10 SOPs published', 'Start with order-to-cash, hiring and incident response.'),
    R('Vendors', 'Vendor and subcontractor management', 'Vendor list with contract terms, renewal dates and owners; subcontract flow-downs checked.', 'Medium', 'No surprise renewals', 'Export vendor spend from accounting and review the top 20.'),
    R('Scale', 'Capacity plan for the next two quarters', 'Capacity vs. booked and weighted-pipeline demand, with gaps called out.', 'High', 'Utilization 70–85%', 'Combine weighted pipeline and contract backlog to forecast demand.')
  ],
  CGO: [
    R('Strategy', 'Set the annual growth thesis and target segments', 'Written growth thesis with ICP, segments, channels and revenue targets agreed by leadership.', 'Critical', 'Plan approved', 'Use the Benchmark Selector to size required pipeline and investment.', 'Working Session'),
    R('Pipeline', 'Maintain 3x+ weighted pipeline coverage', 'Weekly pipeline review with coverage vs target and gap actions.', 'Critical', 'Coverage ≥ 3.0x', 'Sync pipeline from the CRM and review stage conversion weekly.'),
    R('Revenue mix', 'Balance commercial and federal revenue', 'Target mix set and tracked; concentration risk under 30% per customer.', 'High', 'Top customer < 30% of revenue', 'Report revenue by customer and segment monthly.'),
    R('Partnerships', 'Build the partner and teaming ecosystem', 'Top 10 partners (primes, resellers, tech alliances) with joint plans.', 'High', 'Partner-sourced pipeline ≥ 20%', 'Score partners on reach, fit and engagement.'),
    R('Capture', 'Run federal capture gates', 'Every pursuit over threshold passes a bid/no-bid gate before proposal spend.', 'High', '100% of bids gated', 'Use the GovCon pipeline gate scores in the weekly review.'),
    R('Retention', 'Net revenue retention program', 'Expansion and renewal plays for top accounts with owners.', 'Medium', 'NRR ≥ 110%', 'List renewals for the next two quarters and assign plays.')
  ],
  CMO: [
    R('Brand', 'Positioning and messaging framework', 'One-page positioning, proof points and messaging by persona, used by sales.', 'Critical', 'Adopted by 100% of sellers', 'Interview 10 customers and win/loss notes to sharpen messaging.', 'Working Session'),
    R('Demand', 'Marketing-sourced pipeline target', 'Quarterly MQL → SQL → pipeline targets with channel budgets.', 'Critical', 'Marketing-sourced pipeline ≥ 30%', 'Agree MQL definition with sales and instrument the funnel.'),
    R('Content', 'Content and thought-leadership calendar', 'Monthly calendar of content tied to target segments and events.', 'Medium', '4 pieces / month', 'Plan quarterly themes around buyer problems.'),
    R('Federal marketing', 'Federal market presence (capability statement, events)', 'Current capability statement with NAICS, UEI, CAGE and past performance; agency events planned.', 'High', 'Capability statement updated quarterly', 'Pull codes from Company setup and past performance from Contracts.'),
    R('Analytics', 'Attribution and channel ROI reporting', 'Monthly channel ROI report with spend, pipeline and CAC by channel.', 'Medium', 'CAC by channel reported', 'Connect ad platforms and CRM campaign fields.'),
    R('Customer marketing', 'Case studies and references', 'Three published case studies and a reference program.', 'Medium', '3 case studies', 'Ask top customers for references after milestones.', 'Email')
  ],
  CTO: [
    R('Architecture', 'Product and technology roadmap', 'Quarterly roadmap aligned to growth priorities with capacity estimates.', 'Critical', 'Roadmap reviewed quarterly', 'Map roadmap items to Product Direction checklist items.', 'Working Session'),
    R('Security', 'Security program and compliance readiness (SOC 2 / NIST 800-171 / CMMC)', 'Control owner for each requirement; gaps tracked to closure; scores in Compliance.', 'Critical', 'SPRS score current; SOC 2 on schedule', 'Run a gap assessment against NIST SP 800-171 and log the score.'),
    R('Delivery', 'Engineering velocity and quality metrics', 'Deployment frequency, lead time, change-failure rate and MTTR reported monthly.', 'High', 'Change-failure rate < 15%', 'Instrument CI/CD and incident tooling.'),
    R('Data & AI', 'Data platform and AI use policy', 'Central data model for revenue, delivery and finance; approved AI use policy.', 'High', 'Single source of truth for core KPIs', 'Inventory data sources and define owners.'),
    R('Tooling', 'Systems map and integration plan', 'Every system mapped with owner and integration method (see Integrations).', 'Medium', 'All core systems mapped', 'Fill in the Integrations catalog with status and owners.'),
    R('Resilience', 'Backup, disaster recovery and incident response', 'Tested backup restore and written incident response plan.', 'Medium', 'DR test passed in last 12 months', 'Schedule a restore test and a tabletop exercise.')
  ],
  CHRO: [
    R('Workforce planning', 'Build the 12-month headcount plan', 'Every role by department with start date, fully loaded cost and approval status in People & headcount, matched to the budget.', 'Critical', 'Plan approved; payroll within ±5% of budget', 'Collect hiring requests from each executive and tie each role to a revenue or delivery need.', 'Working Session'),
    R('Recruiting', 'Stand up a repeatable hiring process', 'Scorecard, structured interview loop and offer approval for every open role; candidates tracked by stage.', 'High', 'Time to fill ≤ 45 days', 'Write scorecards for the next three open roles first.'),
    R('Onboarding', 'Give every new hire a 30-60-90 plan', 'Written 30-60-90 plan, a buddy and day-one system access for every hire.', 'High', 'New hires on plan at day 90', 'Template the plan and attach it to each accepted offer.'),
    R('Compensation & benefits', 'Set salary bands and the benefits program', 'Pay bands by level and role family, benchmarked to market; benefits plan with renewal date and cost per employee.', 'High', '100% of roles banded; benefits cost within budget', 'Benchmark the top 10 roles against salary survey data and set bands.'),
    R('Performance', 'Run goals and a review cycle', 'Individual goals linked to company OKRs; reviews twice a year with calibration.', 'Medium', '100% of staff with current goals', 'Link each person’s goals to an OKR on Strategy & cascade.'),
    R('Retention & culture', 'Measure engagement and protect key people', 'Quarterly pulse survey and stay interviews for key roles, with actions tracked to closure.', 'Medium', 'Regretted attrition < 10%', 'Run a five-question pulse survey this quarter.'),
    R('Leadership & succession', 'Succession plan for critical roles', 'Named successor or backfill plan for every executive and single-point-of-failure role.', 'Medium', 'Every critical role has a successor', 'List critical roles with the COO and rate bench strength for each.'),
    R('Compliance', 'Keep HR compliance and policies current', 'Handbook, I-9/E-Verify, required postings, trainings, contractor classification and benefits compliance current in every state you employ in.', 'High', 'Zero open HR compliance gaps', 'Audit the handbook and required trainings state by state.'),
    R('Government workforce', 'Federal workforce compliance (if on government contracts)', 'Service Contract Act / Davis-Bacon wage determinations applied, security clearances tracked, key personnel and labor categories matched to each contract.', 'Medium', 'Zero wage-determination findings', 'List each contract’s wage determination and key personnel, and check pay against them.')
  ],
  Foundation: [
    R('Entity', 'Form the legal entity and get an EIN', 'Entity formed, operating agreement or bylaws signed, IRS EIN issued.', 'Critical', 'Done', 'Use a registered agent in your state of formation.'),
    R('Entity', 'Open business bank accounts', 'Operating and payroll accounts open with dual-approval controls.', 'Critical', 'Done', 'Separate operating and reserve accounts.'),
    R('Finance', 'Set up accounting and payroll systems', 'Chart of accounts, payroll provider and expense policy live.', 'High', 'First close completed', 'Choose a system that supports job costing if federal work is likely.'),
    R('Legal', 'Standard contracts and IP assignment', 'MSA, NDA, SOW templates and IP assignment for every employee and contractor.', 'High', 'All staff signed', 'Have counsel review templates once.'),
    R('Insurance', 'Bind core insurance', 'General liability, professional/E&O, cyber, and workers’ comp as required.', 'High', 'Policies bound', 'Ask customers what minimums their contracts require.'),
    R('Federal', 'Register in SAM.gov (UEI and CAGE)', 'Active SAM.gov registration with UEI and CAGE code; reps & certs complete.', 'High', 'Active registration', 'Register at SAM.gov — it is free; allow several weeks for validation.'),
    R('Federal', 'Pick NAICS codes and check size standards', 'Primary and secondary NAICS codes chosen and size status confirmed.', 'Medium', 'Codes in Company setup', 'Match codes to the work in target solicitations.'),
    R('Federal', 'Apply for eligible SBA certifications', 'Eligibility checked for 8(a), WOSB/EDWOSB, HUBZone and VetCert (SDVOSB).', 'Medium', 'Applications submitted', 'Use certify.sba.gov / veterans.certify.sba.gov.'),
    R('Security', 'Baseline cybersecurity (FAR 52.204-21 basic safeguarding)', 'MFA, endpoint protection, access control and backups in place.', 'High', '15 basic controls met', 'Start with MFA on email and finance systems.'),
    R('Go-to-market', 'CRM and pipeline process', 'CRM live with stages, required fields and weekly pipeline review.', 'High', 'All deals in CRM', 'Connect the CRM on the Integrations page.')
  ]
};
function opsStarter(have, cfg) {
  const d = {}, now = SC.nowISO(), q = quarterOf(new Date(Date.now() + 45 * 864e5)), y = new Date().getFullYear();
  const need = (c) => !have || !(have[c] && have[c].length);
  const missingCats = ROLE_CATS.filter((cat) => !have || !(have.roleitems || []).some((i) => i.cat === cat));
  if (missingCats.length) d.roleitems = missingCats.flatMap((cat) => ROLE_SEED[cat].map((r, i) => Object.assign({ id: SC.CAT_PREFIX[cat] + '-' + pad(i + 1), cat, status: 'Not Started', owner: '', targetDate: '', actual: '', lastUpdated: '', nextAction: '', notes: '', order: i, updatedAt: now }, r)));
  const okrs = [
    ['CFO', 'Extend runway and tighten forecasting', [['Months of runway', 12, 18, 12, 'months'], ['13-week forecast accuracy', 80, 95, 80, '%']]],
    ['COO', 'Run a predictable operating rhythm', [['Leadership meetings held with notes', 0, 13, 0, 'meetings'], ['Core SOPs published', 0, 10, 0, 'SOPs']]],
    ['CGO', 'Build a pipeline that covers the plan', [['Pipeline coverage', 1, 3, 1, 'x'], ['Gated federal bids', 0, 4, 0, 'bids']]],
    ['CMO', 'Make marketing a pipeline engine', [['Marketing-sourced pipeline', 0, 30, 0, '%'], ['Published case studies', 0, 3, 0, '']]],
    ['CTO', 'Be audit-ready on security', [['NIST 800-171 controls implemented', 0, 110, 0, 'controls'], ['Change-failure rate', 25, 15, 25, '%']]],
    ['CHRO', 'Hire on plan and keep our best people', [['Planned hires started on time', 0, 100, 0, '%'], ['Regretted attrition (annualized)', 15, 10, 15, '%']]]
  ].map(([role, objective, krs], i) => ({ id: 'O-' + pad(i + 1), quarter: q, role, objective, owner: '', status: 'Auto', krs: krs.map(([name, start, target, current, unit]) => ({ name, start, target, current, unit })), notes: '', order: i }));
  const risks = [
    ['Cash runway falls below the floor', 'Financial', 'CFO', 3, 5, 'Runway < 9 months', 'Monthly scenario model; line of credit in place; hiring gated to bookings.'],
    ['Revenue concentrated in one customer or prime', 'Market', 'CGO', 3, 4, 'Top customer > 30% of revenue', 'Diversify pipeline; add a second vehicle; expand two more accounts.'],
    ['Key-person dependency in delivery', 'People', 'COO', 3, 3, 'Single owner on a critical program', 'Cross-train; document SOPs; succession plan for key roles.'],
    ['Cyber incident or failed CMMC / SOC 2 assessment', 'Technology / Cyber', 'CTO', 2, 5, 'SPRS score not current; open critical findings', 'Close 800-171 gaps; MFA everywhere; incident response tabletop.'],
    ['SAM.gov registration lapses', 'Compliance / Legal', 'CFO', 2, 4, 'Expiry within 60 days', 'Renewal reminder in Compliance; owner named.'],
    ['Recompete loss on largest contract', 'Government contract', 'CGO', 2, 4, 'Recompete within 12 months', 'Start capture 18 months out; collect CPARS and customer feedback.'],
    ['Critical roles not filled on time', 'People', 'CHRO', 3, 4, 'A critical role open more than 60 days', 'Scorecards ready before roles open; referral program; recruiter capacity matched to the hiring plan.'],
    ['HR compliance violation (I-9, wage and hour, contractor misclassification)', 'Compliance / Legal', 'CHRO', 2, 4, 'Audit finding, agency notice or employee complaint', 'Annual HR compliance audit; I-9 check at every hire; classify every contractor; wage determinations on federal contracts.']
  ].map(([title, category, role, likelihood, impact, trigger, mitigation], i) => ({ id: 'R-' + pad(i + 1, 3), title, category, role, owner: '', likelihood: String(likelihood), impact: String(impact), status: 'Open', trigger, mitigation, reviewDate: SC.addDays(SC.todayStr(), 14 + i * 7), order: i }));
  const cadence = [
    ['Weekly leadership meeting', 'COO', 'Weekly', 'Executive team', 'Decision list and actions'], ['Weekly pipeline & capture review', 'CGO', 'Weekly', 'Sales, capture, marketing', 'Coverage and gap actions'],
    ['13-week cash forecast update', 'CFO', 'Weekly', 'CEO, CFO', 'Updated forecast'], ['Monthly close & flash report', 'CFO', 'Monthly', 'Leadership team', 'Flash P&L, cash, KPIs'],
    ['Monthly business review', 'COO', 'Monthly', 'Leadership team', 'KPI review and decisions'], ['Marketing performance review', 'CMO', 'Monthly', 'CGO, sales leads', 'Channel ROI and funnel'],
    ['Engineering & security review', 'CTO', 'Monthly', 'CTO, COO', 'Velocity, incidents, compliance gaps'], ['Quarterly OKR planning', 'Company', 'Quarterly', 'Leadership team', 'Next-quarter OKRs'],
    ['Board meeting', 'Company', 'Quarterly', 'Board', 'Board deck'], ['Annual budget & strategy offsite', 'Company', 'Annually', 'Leadership team', 'Approved plan and budget'],
    ['Monthly people & hiring review', 'CHRO', 'Monthly', 'Leadership team', 'Hiring vs plan, open roles, attrition'], ['Quarterly talent & engagement review', 'CHRO', 'Quarterly', 'CEO, executives', 'Pulse results, succession, retention actions']
  ].map(([name, role, frequency, audience, output], i) => ({ id: 'C-' + pad(i + 1), name, role, frequency, audience, output, lastDate: '', nextDate: SC.addDays(SC.todayStr(), Math.min(FREQ_DAYS[frequency], 7 + i)), order: i }));
  /* new workspace: load everything. Existing workspace: add rows only for an executive role that has none yet (e.g. CHRO). */
  const fill = (col, rows, prefix) => {
    if (need(col)) { d[col] = rows; return; }
    const ex = have[col], roles = new Set(ex.map((x) => x.role));
    const add = rows.filter((r) => ROLES.includes(r.role) && !roles.has(r.role)); if (!add.length) return;
    let n = ex.reduce((m, x) => Math.max(m, parseInt(String(x.id).replace(/\D/g, ''), 10) || 0), 0);
    d[col] = add.map((r, i) => Object.assign({}, r, { id: prefix + pad(++n), order: ex.length + i }));
  };
  fill('okrs', okrs, 'O-'); fill('risks', risks, 'R-'); fill('cadence', cadence, 'C-');
  const c = cfg || SC.store.cfg();
  const budgets = [['Sales', 'CGO', c.salesBudget], ['Marketing', 'CMO', c.mktBudget], ['Product / R&D', 'CTO', c.prodBudget], ['Operations', 'COO', ''], ['Technology / IT', 'CTO', ''], ['G&A / Finance', 'CFO', ''], ['People / HR', 'CHRO', '']].map(([dept, role, planned], i) => ({ id: 'B-' + pad(i + 1), dept, role, year: 'FY' + y, planned: planned || '', actual: '', forecast: '', headcount: '', notes: '', order: i }));
  if (need('budgets')) d.budgets = budgets;
  else if (!have.budgets.some((b) => b.role === 'CHRO')) {
    const hr = have.budgets.find((b) => /people|hr\b|human/i.test(b.dept || ''));
    if (hr) d.budgets = [Object.assign({}, hr, { role: 'CHRO' })]; else fill('budgets', budgets, 'B-');
  }
  if (need('compliance')) d.compliance = [
    ['SAM.gov entity registration', 'Federal registration', 'GSA (SAM.gov)', 'Renews every 12 months. Required to receive any federal award.', 'https://sam.gov/'],
    ['Unique Entity ID (UEI)', 'Federal registration', 'GSA (SAM.gov)', 'Issued in SAM.gov; does not expire but must match your registration.', 'https://sam.gov/'],
    ['CAGE code', 'Federal registration', 'DLA', 'Assigned with SAM registration; renews with it.', 'https://cage.dla.mil/'],
    ['Representations & certifications (FAR 52.204-8)', 'Federal registration', 'GSA (SAM.gov)', 'Completed inside SAM.gov; review at each renewal.', 'https://sam.gov/'],
    ['SBA 8(a) Business Development', 'Small-business certification', 'SBA', 'Nine-year program; annual review.', 'https://certify.sba.gov/'],
    ['Women-Owned Small Business (WOSB / EDWOSB)', 'Small-business certification', 'SBA', 'Certification renews every 3 years.', 'https://certify.sba.gov/'],
    ['HUBZone', 'Small-business certification', 'SBA', 'Annual recertification.', 'https://certify.sba.gov/'],
    ['Service-Disabled Veteran-Owned (VetCert)', 'Small-business certification', 'SBA', 'Certification renews every 3 years.', 'https://veterans.certify.sba.gov/'],
    ['NIST SP 800-171 assessment (SPRS score)', 'Cybersecurity', 'DoD (PIEE / SPRS)', 'Required for DoD contracts with CUI; score must be under 3 years old.', 'https://piee.eb.mil/'],
    ['CMMC certification', 'Cybersecurity', 'DoD / C3PAO', 'Level per contract; Level 2 third-party assessments are valid 3 years.', 'https://dodcio.defense.gov/CMMC/'],
    ['GSA Multiple Award Schedule', 'Contract vehicle', 'GSA', 'Track option periods and annual sales reporting.', 'https://www.gsa.gov/buy-through-us/purchasing-programs/gsa-multiple-award-schedule'],
    ['State business registration / annual report', 'Corporate & tax', 'Secretary of State', 'Annual filing in each state where you are registered.', ''],
    ['General liability & professional (E&O) insurance', 'Insurance', 'Insurer', 'Annual renewal; check contract minimums.', ''],
    ['Cyber liability insurance', 'Insurance', 'Insurer', 'Annual renewal.', ''],
    ['SOC 2 Type II report', 'Security & privacy', 'Independent auditor', 'Annual audit period; commercial buyers ask for it.', '']
  ].map(([name, category, authority, notes, url], i) => ({ id: 'CP-' + pad(i + 1), name, category, authority, notes, url, ref: '', owner: '', status: 'Not Started', expires: '', lead: 60, order: i }));
  if (need('integrations')) d.integrations = INT_CATALOG.map((x, i) => ({ id: 'I-' + pad(i + 1), name: x[0], category: x[1], method: x[2], syncs: x[3], direction: x[4] || 'Inbound', docs: x[5] || '', status: x[6] || 'Not connected', owner: '', lastSync: '', notes: '', order: i }));
  return d;
}
const INT_CATALOG = [
  ['Pipedrive', 'CRM', 'Claude connector (live)', 'Opportunities, Benchmark pipeline, Evidence', 'Two-way', 'https://developers.pipedrive.com/docs/api/v1', 'Connected via Claude'],
  ['Salesforce', 'CRM', 'REST API', 'Opportunities, Evidence, KPIs', 'Two-way', 'https://developer.salesforce.com/docs/apis'],
  ['HubSpot', 'CRM', 'REST API', 'Opportunities, Marketing KPIs', 'Two-way', 'https://developers.hubspot.com/docs/api/overview'],
  ['Microsoft Dynamics 365', 'CRM', 'REST API', 'Opportunities, Evidence', 'Two-way', 'https://learn.microsoft.com/dynamics365/'],
  ['Zoho CRM', 'CRM', 'REST API', 'Opportunities', 'Inbound', 'https://www.zoho.com/crm/developer/docs/api/'],
  ['BrassWolf AI', 'Government contracting', 'Manual entry', 'Primary platform for federal, state and local contracting: opportunities, contracts, compliance', 'Inbound', '', 'Planned'],
  ['SAM.gov (Contract Opportunities & Entity API)', 'Government contracting', 'REST API', 'Opportunities, Compliance (registration expiry)', 'Inbound', 'https://open.gsa.gov/api/get-opportunities-public-api/'],
  ['USAspending.gov', 'Government contracting', 'REST API', 'Market research, competitor awards, Contracts', 'Inbound', 'https://api.usaspending.gov/'],
  ['FPDS / SAM.gov Contract Awards', 'Government contracting', 'REST API', 'Contracts, past performance', 'Inbound', 'https://open.gsa.gov/api/'],
  ['GovWin IQ (Deltek)', 'Government contracting', 'CSV / Excel export-import', 'Opportunities (forecasts and pre-RFP intel)', 'Inbound', 'https://www.deltek.com/en/government-contracting/govwin'],
  ['GovTribe', 'Government contracting', 'CSV / Excel export-import', 'Opportunities, agency contacts', 'Inbound', 'https://govtribe.com/'],
  ['GovSpend / HigherGov', 'Government contracting', 'CSV / Excel export-import', 'State, local and federal opportunities', 'Inbound', ''],
  ['Deltek Costpoint / Vantagepoint', 'Finance & accounting', 'CSV / Excel export-import', 'Budgets, Contracts (funded / invoiced), indirect rates', 'Inbound', 'https://www.deltek.com/'],
  ['QuickBooks Online', 'Finance & accounting', 'REST API', 'Financial plan, Budgets actuals', 'Inbound', 'https://developer.intuit.com/'],
  ['Xero', 'Finance & accounting', 'REST API', 'Financial plan, Budgets actuals', 'Inbound', 'https://developer.xero.com/'],
  ['NetSuite', 'Finance & accounting', 'REST API', 'Financial plan, Budgets, Contracts', 'Inbound', 'https://docs.oracle.com/en/cloud/saas/netsuite/'],
  ['Microsoft 365 (Outlook, Teams, SharePoint)', 'Productivity & comms', 'Claude connector (live)', 'Brief drafts, Calendar reminders', 'Outbound', 'https://learn.microsoft.com/graph/', 'Connected via Claude'],
  ['Slack', 'Productivity & comms', 'Claude connector (live)', 'Brief and alert drafts', 'Outbound', 'https://api.slack.com/', 'Connected via Claude'],
  ['Google Workspace', 'Productivity & comms', 'Claude connector (live)', 'Docs, Sheets and Calendar', 'Two-way', 'https://developers.google.com/workspace'],
  ['Jira', 'Project & delivery', 'REST API', 'Product Direction items, CTO metrics', 'Two-way', 'https://developer.atlassian.com/cloud/jira/platform/rest/v3/'],
  ['Asana', 'Project & delivery', 'REST API', 'Responsibilities, OKR actions', 'Two-way', 'https://developers.asana.com/'],
  ['monday.com', 'Project & delivery', 'REST API', 'Responsibilities, Cadence', 'Two-way', 'https://developer.monday.com/'],
  ['Google Analytics / Ads, LinkedIn Ads', 'Marketing', 'CSV / Excel export-import', 'Marketing KPIs, channel ROI', 'Inbound', ''],
  ['Gusto / Rippling / ADP', 'HR & people', 'CSV / Excel export-import', 'Headcount in Budgets, hiring plan', 'Inbound', ''],
  ['Zapier', 'Automation / iPaaS', 'Zapier / Make / Power Automate', 'Any system → CSV/JSON drop → Import', 'Two-way', 'https://zapier.com/'],
  ['Make', 'Automation / iPaaS', 'Zapier / Make / Power Automate', 'Any system → CSV/JSON drop → Import', 'Two-way', 'https://www.make.com/'],
  ['Power Automate', 'Automation / iPaaS', 'Zapier / Make / Power Automate', 'Microsoft-centric flows to SharePoint/Excel → Import', 'Two-way', 'https://learn.microsoft.com/power-automate/'],
  ['Power BI / Tableau / Looker', 'Data & BI', 'CSV / Excel export-import', 'Reads the Excel / JSON export', 'Outbound', '']
];

Object.assign(SC, { ROLES, ROLE_CATS, ROLE_NAME, ROLE_FOCUS, ROLE_COLOR, STAGES, MODELS, OKR_STATUSES, RISK_CATS, RISK_STATUSES, FREQS, FREQ_DAYS, DEPTS,
  OPP_STAGES, OPP_OPEN, STAGE_PWIN, SET_ASIDES, VEHICLES, CTYPES, OPP_ROLES, BID_CRITERIA, CONTRACT_STATUSES, COMP_CATS, COMP_STATUSES, INT_CATS, INT_STATUSES, INT_METHODS,
  okrCalc, quarterOf, quarterBounds, riskCalc, cadenceCalc, budgetCalc, oppCalc, contractCalc, compCalc, finance, opsStarter, ROLE_SEED });
SC.safeUrl = (u) => (/^https:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');
})(window.SC);
