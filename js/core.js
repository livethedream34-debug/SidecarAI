/* Sidecar AI CGO Command Center — core: constants, helpers, and the workbook's formulas ported to JS */
window.SC = window.SC || {};
(function (SC) {
'use strict';
const STATUSES = ['Not Started', 'In Progress', 'At Risk', 'Blocked', 'Complete', 'Not Applicable'];
const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
const CHANNELS = ['Email', 'Teams Chat', 'Phone Call', 'Working Session', 'Document/Task'];
const CATS = ['Sales', 'Marketing', 'Product Direction'];
const CATS_X = ['Sales', 'Marketing', 'Product Direction', 'Cross-Functional'];
const CAT_KEY = { Sales: 'sales', Marketing: 'marketing', 'Product Direction': 'product' };
const KEY_CAT = { sales: 'Sales', marketing: 'Marketing', product: 'Product Direction' };
const CAT_PREFIX = { Sales: 'S', Marketing: 'M', 'Product Direction': 'P' };
const SOURCE_TYPES = ['CRM', 'Email', 'Meeting', 'Marketing Analytics', 'Product Analytics', 'Support', 'Finance', 'Survey', 'File', 'Other'];
const RECORD_TYPES = ['Metric', 'Activity', 'Customer Feedback', 'Risk', 'Decision', 'Commitment', 'Market Signal'];
const REVIEW_STATUSES = ['Unreviewed', 'Validated', 'Needs Clarification', 'Excluded'];
const RISKS = ['Low', 'Medium', 'High', 'Critical'];
const APPROVALS = ['Pending Review', 'Approved', 'Rejected', 'Needs Revision'];
const DECISIONS = ['Approved', 'Rejected', 'Revised', 'Deferred'];
const KPI_STATUSES = ['Auto', 'Above Target', 'On Target', 'Below Target', 'Not Evaluated'];
const VERIFIED = ['Yes', 'No', 'Pending'];
const ALIGN_STATUSES = ['Aligned', 'Needs Review', 'Misaligned', 'Resolved'];
const PROFILES = ['General B2B', 'B2B SaaS', 'Industrial / Manufacturing', 'Professional Services', 'Technology Services', 'Early-Stage Company', 'Growth-Stage Company', 'Mature Company'];
const MODES = ['Conservative / Cash Efficient', 'Balanced Growth', 'Aggressive / Product-Led'];
const LOWER_BETTER = /cycle|cost|time to|defect|ticket|churn|cac|payback/i;

const COLORS = {
  'Complete': '#3ddc97', 'In Progress': '#1fa3ff', 'At Risk': '#ff8a1f', 'Blocked': '#ff4d6a', 'Not Started': '#6b7c96', 'Not Applicable': '#45536b',
  'Overdue': '#ff4d6a', 'Due Soon': '#ffb020', 'On Track': '#1fa3ff', 'No Date': '#8193ad', 'N/A': '#45536b',
  Sales: '#1fa3ff', Marketing: '#ff8a1f', 'Product Direction': '#b9c7dc', 'Cross-Functional': '#7ee0ff'
};
const BADGE = {
  'Complete': 'b-ok', 'In Progress': 'b-blue', 'At Risk': 'b-risk', 'Blocked': 'b-bad', 'Not Started': 'b-idle', 'Not Applicable': 'b-na', 'N/A': 'b-na',
  'Overdue': 'b-bad', 'Due Soon': 'b-warn', 'On Track': 'b-blue', 'No Date': 'b-idle',
  Critical: 'b-bad', High: 'b-risk', Medium: 'b-blue', Low: 'b-idle', Normal: 'b-idle',
  'Pending Review': 'b-warn', Approved: 'b-ok', Rejected: 'b-bad', 'Needs Revision': 'b-risk', Revised: 'b-blue', Deferred: 'b-idle',
  Unreviewed: 'b-idle', Validated: 'b-ok', 'Needs Clarification': 'b-bad', Excluded: 'b-na',
  'Above Target': 'b-ok', 'On Target': 'b-blue', 'Below Target': 'b-bad', 'Not Evaluated': 'b-idle',
  Yes: 'b-ok', No: 'b-idle', Pending: 'b-warn', Aligned: 'b-ok', 'Needs Review': 'b-warn', Misaligned: 'b-bad', Resolved: 'b-ok',
  'Ready for AI Recommendation': 'b-ok', 'Ready for Approval': 'b-ok', 'Decision Recorded': 'b-blue', 'Awaiting Evidence': 'b-idle',
  'Outcome Review Overdue': 'b-bad', 'Outcome Review Due Soon': 'b-warn', 'Schedule Outcome Review': 'b-risk', Monitoring: 'b-blue', 'Outcome Recorded': 'b-ok', 'Closed — Rejected': 'b-na'
};

/* ---------- helpers ---------- */
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const pad = (n) => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const parseDate = (s) => { if (!s) return null; const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s)); if (!m) return null; return new Date(+m[1], +m[2] - 1, +m[3]); };
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const daysUntil = (s) => { const d = parseDate(s); if (!d) return null; return Math.round((d - today0()) / 864e5); };
const addDays = (s, n) => { const d = parseDate(s) || today0(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const fmtDate = (s) => { const d = parseDate(s); return d ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : ''; };
const fmtShort = (s) => { const d = parseDate(s); return d ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''; };
const num = (v) => { if (v === '' || v == null) return null; const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[$,%\s]/g, '')); return isFinite(n) ? n : null; };
const money = (v, short) => { const n = num(v); if (n == null) return '—'; const a = Math.abs(n), s = n < 0 ? '-' : '';
  if (short && a >= 1e6) return s + '$' + (a / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.0+$/, '') + 'M';
  if (short && a >= 1e3) return s + '$' + (a / 1e3).toFixed(0) + 'K';
  return s + '$' + Math.round(a).toLocaleString(); };
const pct = (v, d) => { const n = num(v); return n == null ? '—' : (n * 100).toFixed(d == null ? 0 : d) + '%'; };
const uid = (p) => p + '-' + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 5);
const nowISO = () => new Date().toISOString();
const badge = (t, extra) => t ? `<span class="badge ${BADGE[t] || 'b-idle'} ${extra || ''}">${esc(t)}</span>` : '';
const opts = (list, sel, blank) => (blank ? `<option value="">${esc(blank)}</option>` : '') + list.map((o) => `<option ${o === sel ? 'selected' : ''}>${esc(o)}</option>`).join('');
const plural = (n, w, pl) => n + ' ' + (n === 1 ? w : (pl || w + 's'));
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

/* ---------- checklist formulas (Sales / Marketing / Product Direction) ---------- */
function health(it) {
  const s = it.status;
  if (s === 'Complete') return 'Complete';
  if (s === 'Not Applicable') return 'N/A';
  if (s === 'Blocked') return 'Blocked';
  if (s === 'At Risk') return 'At Risk';
  const d = daysUntil(it.targetDate);
  if (d == null) return 'No Date';
  if (d < 0) return 'Overdue';
  if (d <= 14) return 'Due Soon';
  return 'On Track';
}
function score(it) {
  if (it.status === 'Complete' || it.status === 'Not Applicable') return null;
  const p = { Critical: 40, High: 30, Medium: 20, Low: 10 }[it.priority] || 0;
  const s = { Blocked: 30, 'At Risk': 25, 'In Progress': 10, 'Not Started': 5 }[it.status] || 0;
  const h = { Overdue: 25, 'Due Soon': 15, 'No Date': 8 }[health(it)] || 0;
  return p + s + h + (it.owner ? 0 : 5) + (it.nextAction ? 0 : 5);
}
function rankMap(items) {
  const scored = items.map((it, i) => ({ id: it.id, s: score(it), i })).filter((x) => x.s != null);
  scored.sort((a, b) => b.s - a.s || a.i - b.i);
  const m = {}; scored.forEach((x, i) => { m[x.id] = i + 1; }); return m;
}
function outreach(it, signer) {
  if (!it.aiNext) return '';
  const ch = it.channel;
  const pre = { Email: 'Subject: Action required — ' + it.item + '\n\n', 'Teams Chat': 'Quick action: ', 'Phone Call': 'Call agenda: ', 'Working Session': 'Working session objective: ', 'Document/Task': 'Task brief: ' }[ch] || '';
  const hi = (ch === 'Email' || ch === 'Teams Chat') ? 'Hi ' + (it.owner || 'team') + ',\n\n' : '';
  const due = it.targetDate ? ' Please complete by ' + fmtDate(it.targetDate) + '.' : ' Please confirm an owner and due date.';
  const sig = (ch === 'Email' || ch === 'Teams Chat') ? '\n\nThanks, ' + (signer || 'Brett') : '';
  return pre + hi + it.aiNext + ' Success looks like: ' + (it.dod || '') + due + sig;
}
function summary(items, cats) {
  const out = {}; cats = cats || CATS;
  cats.forEach((c) => {
    const L = items.filter((i) => i.cat === c);
    const active = L.filter((i) => i.status !== 'Not Applicable').length;
    const complete = L.filter((i) => i.status === 'Complete').length;
    out[c] = { total: L.length, active, complete, inProgress: L.filter((i) => i.status === 'In Progress').length,
      riskBlocked: L.filter((i) => i.status === 'At Risk' || i.status === 'Blocked').length,
      overdue: L.filter((i) => health(i) === 'Overdue').length, dueSoon: L.filter((i) => health(i) === 'Due Soon').length,
      noOwner: L.filter((i) => !i.owner && i.status !== 'Complete' && i.status !== 'Not Applicable').length,
      notStarted: L.filter((i) => i.status === 'Not Started').length };
    out[c].pct = active ? complete / active : 0;
  });
  const o = { active: 0, complete: 0, inProgress: 0, riskBlocked: 0, overdue: 0, dueSoon: 0, noOwner: 0, notStarted: 0, total: 0 };
  cats.forEach((c) => Object.keys(o).forEach((k) => { o[k] += out[c][k]; }));
  o.pct = o.active ? o.complete / o.active : 0; out.Overall = o; return out;
}

/* ---------- Weekly Data Input ---------- */
const EV_REQ = ['date', 'sourceType', 'sourceName', 'category', 'recordType', 'ref', 'narrative', 'owner'];
function evCalc(e, signer) {
  const any = ['date', 'sourceType', 'sourceName', 'category', 'recordType', 'ref', 'metric', 'cur', 'prior', 'unit', 'narrative', 'owner'].some((k) => e[k] !== '' && e[k] != null);
  if (!any) return { comp: null, priority: '', readiness: 'Awaiting Evidence', dest: '', brief: '', channel: '', next: '', msg: '' };
  const comp = EV_REQ.filter((k) => e[k]).length / 8;
  const c = num(e.cur), p = num(e.prior);
  let priority = e.reviewStatus === 'Needs Clarification' ? 'Critical' : comp < .5 ? 'High' : (c != null && p != null && p !== 0 && Math.abs(c / p - 1) >= .2) ? 'High' : comp < 1 ? 'Medium' : 'Normal';
  const readiness = comp === 1 ? 'Ready for AI Recommendation' : !e.narrative ? 'Needs Narrative' : !e.ref ? 'Needs Source Reference' : !e.owner ? 'Needs Owner' : 'Needs Required Fields';
  const dest = CATS_X.includes(e.category) ? e.category : 'Confirm Category';
  const metric = e.metric ? 'Metric: ' + e.metric + (e.cur !== '' && e.cur != null ? ' = ' + e.cur + (e.unit ? ' ' + e.unit : '') : '') + (e.prior !== '' && e.prior != null ? ' vs prior ' + e.prior : '') + '. ' : '';
  const brief = 'Review ' + e.id + ' for a ' + dest + ' checklist update. Source: ' + (e.sourceName || '—') + ' (' + (e.sourceType || '—') + '). Record type: ' + (e.recordType || '—') + '. ' + metric + 'Evidence: ' + (e.narrative || '—') + ' Determine proposed status, KPI/result, owner, due date, risk, and next action; cite ' + (e.ref || 'the source') + '.';
  const channel = { Critical: 'Phone Call', High: 'Teams Chat', Medium: 'Email' }[priority] || 'Document/Task';
  const next = { 'Ready for AI Recommendation': 'Submit the AI review brief and create a recommendation for approval.', 'Needs Narrative': 'Add the specific result, implication, and decision supported by this evidence.', 'Needs Source Reference': 'Add the source link or document reference before review.', 'Needs Owner': 'Assign the accountable reviewer before submitting this evidence.' }[readiness] || 'Complete the missing required evidence fields before AI review.';
  const pre = { Email: 'Subject: Evidence review required — ' + e.id + '\n\nHi ' + (e.owner || 'team') + ',\n\n', 'Teams Chat': 'Quick review needed for ' + e.id + ': ', 'Phone Call': 'Call agenda for ' + e.id + ': ', 'Document/Task': 'Task brief for ' + e.id + ': ' }[channel] || '';
  const msg = pre + next + ' Priority: ' + priority + '. ' + (e.ref ? 'Source: ' + e.ref + '. ' : '') + ((channel === 'Email' || channel === 'Teams Chat') ? '\n\nThanks, ' + (signer || 'Brett') : '');
  return { comp, priority, readiness, dest, brief, channel, next, msg };
}

/* ---------- AI Recommended Updates ---------- */
function recCalc(r, signer) {
  const fields = ['week', 'category', 'checklistId', 'propStatus', 'confidence', 'summary', 'sources', 'propNext', 'propOwner', 'risk'];
  const any = ['week', 'category', 'checklistId', 'curStatus', 'propStatus', 'confidence', 'summary', 'sources', 'propKpi', 'propNext', 'propOwner', 'propDue', 'risk'].some((k) => r[k] !== '' && r[k] != null);
  if (!any) return { comp: null, score: null, readiness: 'Awaiting Recommendation', channel: '', next: '', msg: '' };
  const comp = fields.filter((k) => r[k] !== '' && r[k] != null).length / 10;
  const dec = r.decision || 'Pending Review';
  const conf = num(r.confidence);
  let sc = 0;
  if (dec === 'Pending Review') {
    sc = ({ Critical: 50, High: 35, Medium: 20, Low: 10 }[r.risk] || 15);
    const d = daysUntil(r.propDue);
    sc += d == null ? 10 : d < 0 ? 25 : d <= 7 ? 15 : 0;
    sc += conf != null && conf >= 80 ? 10 : conf != null && conf >= 60 ? 5 : 0;
    sc += comp < 1 ? 5 : 0;
  }
  const readiness = dec !== 'Pending Review' ? 'Decision Recorded' : comp === 1 ? 'Ready for Approval' : !r.summary ? 'Needs Evidence Summary' : !r.sources ? 'Needs Source References' : !r.propNext ? 'Needs Next Action' : !r.propOwner ? 'Needs Owner' : 'Needs Required Fields';
  const d = daysUntil(r.propDue);
  const channel = dec !== 'Pending Review' ? 'Document/Task' : r.risk === 'Critical' ? 'Phone Call' : (r.risk === 'High' || (d != null && d <= 7)) ? 'Teams Chat' : readiness === 'Ready for Approval' ? 'Email' : 'Document/Task';
  const next = { 'Ready for Approval': 'Review the evidence and approve, reject, or request revision.', 'Decision Recorded': 'Transfer the decision and outcome review date to the Decision & Approval Log.', 'Needs Evidence Summary': 'Summarize the evidence and growth implication before requesting approval.', 'Needs Source References': 'Add traceable source references before requesting approval.', 'Needs Next Action': 'Define the specific action that will follow an approval.', 'Needs Owner': 'Assign the accountable owner before requesting approval.' }[readiness] || 'Complete the missing recommendation fields before requesting approval.';
  const pre = { Email: 'Subject: Decision requested — ' + r.id + ' | ' + (r.category || '') + '\n\nHi leadership team,\n\n', 'Teams Chat': 'Decision requested for ' + r.id + ': ', 'Phone Call': 'Decision call agenda for ' + r.id + ': ', 'Document/Task': 'Decision record for ' + r.id + ': ' }[channel] || '';
  const msg = pre + next + ' Proposed change: ' + (r.checklistId || 'Unassigned item') + ' from ' + (r.curStatus || 'unspecified') + ' to ' + (r.propStatus || 'unspecified') + '. Risk: ' + (r.risk || 'not set') + '. Confidence: ' + (conf == null ? 'not set' : Math.round(conf) + '%') + '. Evidence: ' + (r.summary || 'not supplied') + (r.sources ? ' Source: ' + r.sources + '.' : '') + ((channel === 'Email' || channel === 'Teams Chat') ? '\n\nThanks, ' + (signer || 'Brett') : '');
  return { comp, score: sc, readiness, channel, next, msg };
}

/* ---------- Decision & Approval Log ---------- */
function decCalc(x, signer) {
  const keys = ['recId', 'date', 'category', 'checklistRef', 'decision', 'maker', 'rationale', 'approved', 'evidenceRefs', 'reviewDate'];
  const any = keys.concat(['prev', 'result']).some((k) => x[k]);
  if (!any) return { comp: null, status: 'Awaiting Decision', score: null, channel: '', next: '', msg: '' };
  const comp = keys.filter((k) => x[k]).length / 10;
  const d = daysUntil(x.reviewDate);
  const status = x.decision === 'Rejected' ? 'Closed — Rejected' : !x.reviewDate ? 'Schedule Outcome Review' : x.result ? 'Outcome Recorded' : d < 0 ? 'Outcome Review Overdue' : d <= 14 ? 'Outcome Review Due Soon' : 'Monitoring';
  const base = { 'Closed — Rejected': 0, 'Outcome Recorded': 0, 'Outcome Review Overdue': 50, 'Outcome Review Due Soon': 35, 'Schedule Outcome Review': 25 }[status];
  const score = (base === 0 && (status === 'Closed — Rejected' || status === 'Outcome Recorded')) ? 0 : (base == null ? 15 : base) + (comp < 1 ? 10 : 0) + (x.evidenceRefs ? 0 : 5);
  const channel = { 'Outcome Review Overdue': 'Phone Call', 'Outcome Review Due Soon': 'Teams Chat', 'Schedule Outcome Review': 'Email' }[status] || 'Document/Task';
  const next = { 'Schedule Outcome Review': 'Set an outcome review date, success measure, and accountable owner.', 'Outcome Review Overdue': 'Contact the decision owner and document the observed result immediately.', 'Outcome Review Due Soon': 'Confirm evidence collection and prepare the outcome review.', Monitoring: 'Collect evidence against the approved value before the review date.', 'Outcome Recorded': 'Confirm the result, capture lessons learned, and close or extend monitoring.', 'Closed — Rejected': 'Retain the rationale and evidence for the audit trail.' }[status];
  const pre = { Email: 'Subject: Decision follow-up — ' + x.id + ' | ' + (x.category || '') + '\n\nHi ' + (x.maker || 'decision owner') + ',\n\n', 'Teams Chat': 'Follow-up needed for ' + x.id + ': ', 'Phone Call': 'Call agenda for ' + x.id + ': ', 'Document/Task': 'Follow-up task for ' + x.id + ': ' }[channel];
  const msg = pre + next + ' Decision: ' + (x.decision || 'not recorded') + '. Approved value: ' + (x.approved || 'not recorded') + '. Review status: ' + status + (x.reviewDate ? '; review date ' + fmtDate(x.reviewDate) : '') + (x.evidenceRefs ? '. Evidence: ' + x.evidenceRefs : '') + ((channel === 'Email' || channel === 'Teams Chat') ? '\n\nThanks, ' + (signer || 'Brett') : '');
  return { comp, status, score, channel, next, msg };
}
function rankBy(list, f) { const s = list.map((x, i) => ({ id: x.id, v: f(x), i })).filter((x) => x.v); s.sort((a, b) => b.v - a.v || a.i - b.i); const m = {}; s.forEach((x, i) => { m[x.id] = i + 1; }); return m; }

/* ---------- KPI history ---------- */
function kpiCalc(k) {
  const t = num(k.target), a = num(k.actual);
  const variance = t != null && a != null ? a - t : null;
  let auto = 'Not Evaluated';
  if (variance != null) {
    const lb = LOWER_BETTER.test(k.kpi || '');
    const tol = Math.abs(t) * 0.02;
    if (Math.abs(variance) <= tol) auto = 'On Target';
    else auto = ((variance > 0) !== lb) ? 'Above Target' : 'Below Target';
  }
  const status = (!k.status || k.status === 'Auto' || k.status === 'Not Evaluated') ? auto : k.status;
  const att = t ? (LOWER_BETTER.test(k.kpi || '') ? (a ? t / a : null) : (a != null ? a / t : null)) : null;
  return { variance, status, auto, att };
}

/* ---------- Benchmark Selector ---------- */
function bench(s, lib) {
  const key = (s.profile || 'General B2B') + '|' + (s.mode || 'Balanced Growth');
  const b = lib.find((x) => x.profile + '|' + x.mode === key) || { mLo: 0, mHi: 0, pLo: 0, pHi: 0 };
  const rev = num(s.revenue) || 0, tgt = num(s.revenueTarget) || 0, cov = num(s.coverage) || 0, pipe = num(s.pipeline) || 0;
  const mk = num(s.mktBudget) || 0, pd = num(s.prodBudget) || 0, sl = num(s.salesBudget) || 0;
  const reqPipe = tgt * cov, gap = pipe - reqPipe;
  const mLo = rev * b.mLo, mHi = rev * b.mHi, pLo = rev * b.pLo, pHi = rev * b.pHi;
  const r = {
    b, rev, tgt, cov, pipe, mk, pd, sl, reqPipe, gap, growth: rev ? (tgt - rev) / rev : 0,
    mPct: rev ? mk / rev : 0, pPct: rev ? pd / rev : 0, mLo, mHi, pLo, pHi, mGap: mk - mLo, pGap: pd - pLo,
    combined: sl + mk + pd, combinedPct: rev ? (sl + mk + pd) / rev : 0, coverageNow: tgt ? pipe / tgt : 0
  };
  r.pipeAction = gap < 0 ? 'Pipeline gap: ask Sales/RevOps for a plan to create ' + money(-gap) + ' qualified pipeline.' : 'Pipeline target met: continue weekly deal-quality review.';
  r.mAction = mk < mLo ? 'Under benchmark: generate Marketing + Finance budget review.' : mk > mHi ? 'Above benchmark: validate ROI, attribution, and campaign efficiency.' : 'Within range: connect spend to pipeline, conversion, and Sales capacity.';
  r.pAction = pd < pLo ? 'Under benchmark: generate Product/Development investment review.' : pd > pHi ? 'Above benchmark: validate roadmap ROI and delivery capacity.' : 'Within range: connect roadmap spend to acquisition, retention, and expansion.';
  r.next = [
    gap < 0 ? 'Draft Sales/RevOps request: validate coverage gap of ' + money(-gap) + ' and identify the next 10 pipeline actions.' : 'Maintain weekly pipeline review and confirm deal quality.',
    r.mGap < 0 ? 'Draft Marketing/Finance request: review underfunding of ' + money(-r.mGap) + ' against selected benchmark.' : 'Ask Marketing to tie current spend to qualified pipeline and conversion targets.',
    r.pGap < 0 ? 'Draft Product/Development request: review underfunding of ' + money(-r.pGap) + ' against roadmap and growth goals.' : 'Ask Product to connect roadmap investment to acquisition, retention, and expansion outcomes.',
    (gap < 0 || r.mGap < 0 || r.pGap < 0) ? 'Prepare executive budget alignment decision for the next weekly CGO review.' : 'No urgent budget gap; continue monitoring weekly against outcomes.'
  ];
  return r;
}

/* ---------- Outlook deep link + .ics ---------- */
function outlookLink(subject, date, body, cal) {
  if (!date) return '';
  const c = cal || {};
  const st = date + 'T' + (c.start || '09:00') + ':00', en = date + 'T' + (c.end || '09:30') + ':00';
  const full = body + '\nReminder: set Outlook reminder for ' + (c.reminder || 30) + ' minutes before start.\nSource: ' + (c.source || 'Sidecar AI CGO Command Center');
  return 'https://outlook.office.com/calendar/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&allday=false&subject=' + encodeURIComponent(subject) + '&startdt=' + encodeURIComponent(st) + '&enddt=' + encodeURIComponent(en) + '&location=' + encodeURIComponent(c.location || 'Sidecar AI / CGO Action') + '&body=' + encodeURIComponent(full);
}
function itemBody(it) {
  return 'Owner: ' + (it.owner || 'Unassigned') + '\nCategory: ' + it.cat + '\nDue/Review Date: ' + (it.targetDate ? fmtDate(it.targetDate) : 'Not set') + '\nStatus: ' + (it.status || 'Not set') + '\nPriority: ' + (it.priority || 'Not set') + '\nNext Action: ' + (it.nextAction || 'Confirm next action') + '\nDetail: ' + (it.dod || '') + '\nNotes: ' + (it.notes || '');
}
function icsEvent(uidv, subject, date, body, cal) {
  const c = cal || {}; const d = date.replace(/-/g, '');
  const t = (s) => (s || '09:00').replace(':', '') + '00';
  const escI = (s) => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  return ['BEGIN:VEVENT', 'UID:' + uidv + '@sidecar-cgo', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART:' + d + 'T' + t(c.start), 'DTEND:' + d + 'T' + t(c.end || '09:30'), 'SUMMARY:' + escI(subject), 'LOCATION:' + escI(c.location || ''), 'DESCRIPTION:' + escI(body), 'BEGIN:VALARM', 'TRIGGER:-PT' + (c.reminder || 30) + 'M', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'END:VALARM', 'END:VEVENT'].join('\r\n');
}

/* ---------- field definitions with plain-language explanations ---------- */
const F = (k, label, type, help, extra) => Object.assign({ k, label, type, help }, extra || {});
const FIELDS = {
  item: [
    { sec: 'What this item is' },
    F('id', 'ID', 'ro', 'Permanent reference used by evidence, AI recommendations and decisions. <b>S-</b> Sales, <b>M-</b> Marketing, <b>P-</b> Product Direction.'),
    F('workstream', 'Workstream', 'text', 'The program this belongs to (for example <b>Pipeline</b> or <b>Demand Generation</b>). Groups items on the board and in the 3D skyline.', { list: 'workstreams' }),
    F('item', 'Checklist item', 'text', 'A short, action-shaped name. Start with a verb so owners know what to do.'),
    F('dod', 'Definition of done', 'textarea', 'What must be true to mark this <b>Complete</b>. Write it so a stranger could verify it — it is also quoted in every outreach message.'),
    { sec: 'Ownership and timing' },
    F('owner', 'Owner', 'text', 'One accountable person. Items with no owner get +5 on the AI priority score so they rise to the top.', { list: 'owners' }),
    F('status', 'Status', 'select', '<b>At Risk</b> and <b>Blocked</b> raise urgency and show on the dashboard. <b>Not Applicable</b> removes the item from completion math.', { options: STATUSES }),
    F('priority', 'Priority', 'select', 'Business importance. Worth 40/30/20/10 points (Critical/High/Medium/Low) in the AI priority score.', { options: PRIORITIES }),
    F('targetDate', 'Target date', 'date', 'Drives health: past = <b>Overdue</b>, within 14 days = <b>Due Soon</b>. Required for the Outlook reminder link.'),
    { sec: 'Measurement' },
    F('kpi', 'KPI / target', 'text', 'The measurable result that proves progress, e.g. “3.0x qualified pipeline coverage by Q1”.'),
    F('actual', 'Actual / result', 'text', 'Latest measured value. Update weekly so the Monday brief reflects reality.'),
    F('lastUpdated', 'Last updated', 'date', 'Set automatically when you save; change it if you are back-filling an older update.'),
    { sec: 'Next steps' },
    F('nextAction', 'Next action', 'textarea', 'The very next physical step and who does it. Missing next actions add +5 to the priority score.'),
    F('channel', 'Outreach channel', 'select', 'How the prepared message is phrased: email gets a subject and greeting, Teams a short line, calls an agenda.', { options: CHANNELS }),
    F('aiNext', 'AI next step', 'textarea', 'Recommended approach for this item. Copilot can rewrite it; it feeds the prepared outreach below.'),
    F('notes', 'Notes', 'textarea', 'Context, links, CRM record URLs, blockers. Included in calendar reminders.'),
    { sec: 'Calculated for you' },
    F('_health', 'Health', 'calc', 'Complete / N/A / Blocked / At Risk follow status; otherwise from the target date: Overdue, Due Soon (≤14 days), On Track, or No Date.'),
    F('_score', 'AI priority score', 'calc', 'Priority + status (Blocked 30, At Risk 25, In Progress 10, Not Started 5) + health (Overdue 25, Due Soon 15, No Date 8) + 5 if no owner + 5 if no next action. Blank when complete.'),
    F('_rank', 'Priority rank', 'calc', 'Position within this function, highest score first. Rank 1 is what to push on today.'),
    F('_outreach', 'Prepared outreach', 'calc', 'Ready-to-send message built from the channel, owner, AI next step, definition of done and target date. Use Copy below.')
  ],
  evidence: [
    { sec: 'Source' },
    F('id', 'Evidence ID', 'ro', 'Reference cited by AI recommendations and decisions.'),
    F('date', 'Evidence date', 'date', 'When the fact was observed (not when you typed it). Required.'),
    F('sourceType', 'Source type', 'select', 'Where it came from. Required for evidence completeness.', { options: SOURCE_TYPES, blank: 'Choose…' }),
    F('sourceName', 'Source name', 'text', 'The specific system, report or meeting, e.g. “Salesforce pipeline report”. Required.'),
    F('category', 'Category', 'select', 'Which function this evidence informs. Sets the suggested destination. Required.', { options: CATS_X, blank: 'Choose…' }),
    F('recordType', 'Record type', 'select', 'What kind of signal this is: a metric, risk, customer feedback, decision, etc. Required.', { options: RECORD_TYPES, blank: 'Choose…' }),
    F('ref', 'Reference / URL', 'text', 'Link or document reference so anyone can verify it. Required — recommendations without sources cannot be approved.'),
    { sec: 'The signal' },
    F('metric', 'Metric', 'text', 'Optional metric name, e.g. “Win rate”.'),
    F('cur', 'Current value', 'number', 'Latest value. A change of 20% or more versus prior flags the row as <b>High</b> review priority.'),
    F('prior', 'Prior value', 'number', 'Comparable earlier value (last week, last month).'),
    F('unit', 'Unit', 'text', '%, $, count, days, x…'),
    F('narrative', 'Evidence / narrative', 'textarea', 'What happened, why it matters, and what decision it supports. Required.'),
    { sec: 'Review' },
    F('owner', 'Owner', 'text', 'Accountable reviewer. Required.', { list: 'owners' }),
    F('reviewStatus', 'Review status', 'select', '<b>Needs Clarification</b> makes the row Critical; <b>Excluded</b> keeps it out of AI review.', { options: REVIEW_STATUSES }),
    F('dueDate', 'Review due date', 'date', 'When this evidence must be reviewed. Powers the Outlook reminder.'),
    { sec: 'Calculated for you' },
    F('_comp', 'Evidence completeness', 'calc', 'Share of the 8 required fields filled: date, source type, source name, category, record type, reference, narrative, owner.'),
    F('_priority', 'Review priority', 'calc', 'Critical if needs clarification; High if under 50% complete or the value moved ≥20%; Medium if incomplete; otherwise Normal.'),
    F('_readiness', 'Recommendation readiness', 'calc', 'Whether Copilot can turn this into a recommendation, or what is missing first.'),
    F('_brief', 'AI review brief', 'calc', 'The instruction Copilot uses to draft a recommendation from this evidence.'),
    F('_msg', 'Prepared review request', 'calc', 'Message to the owner on the suggested channel.')
  ],
  rec: [
    { sec: 'Proposal' },
    F('id', 'Recommendation ID', 'ro', 'AI proposals live here before any official checklist change.'),
    F('week', 'Review week', 'date', 'Monday of the review week. Required.'),
    F('category', 'Category', 'select', 'Function affected. Required.', { options: CATS_X, blank: 'Choose…' }),
    F('checklistId', 'Checklist ID', 'text', 'Item to change, e.g. S-07. Required. Approving can apply the change to that item.', { list: 'itemids' }),
    F('curStatus', 'Current status', 'select', 'Filled automatically from the checklist item when you pick an ID.', { options: STATUSES, blank: '—' }),
    F('propStatus', 'Proposed status', 'select', 'What the item should become. Required.', { options: STATUSES, blank: 'Choose…' }),
    F('confidence', 'Confidence %', 'number', '0–100. ≥80% adds 10 and ≥60% adds 5 to decision priority. Required.'),
    { sec: 'Evidence' },
    F('summary', 'Evidence summary', 'textarea', 'The facts and the growth implication in two or three sentences. Required.'),
    F('sources', 'Source references', 'text', 'Evidence IDs or links, e.g. “E-004, CRM report”. Required.'),
    { sec: 'What happens if approved' },
    F('propKpi', 'Proposed KPI / result', 'text', 'Value to write into the item’s Actual / Result on approval.'),
    F('propNext', 'Proposed next action', 'textarea', 'The action that follows approval. Required.'),
    F('propOwner', 'Proposed owner', 'text', 'Who carries it out. Required.', { list: 'owners' }),
    F('propDue', 'Proposed due date', 'date', 'Overdue adds 25, within 7 days adds 15, missing adds 10 to decision priority.'),
    F('risk', 'Risk level', 'select', 'Critical 50, High 35, Medium 20, Low 10 points. Critical routes to a phone call. Required.', { options: RISKS, blank: 'Choose…' }),
    { sec: 'Decision' },
    F('decision', 'Approval decision', 'select', 'Humans decide. Approving offers to apply the change and logs it in the Decision & Approval Log.', { options: APPROVALS }),
    F('approvedBy', 'Approved by', 'text', 'Decision maker.', { list: 'owners' }),
    F('decisionDate', 'Decision date', 'date', 'Set automatically when you approve or reject.'),
    F('notes', 'Decision notes', 'textarea', 'Why it was approved, rejected or sent back.'),
    { sec: 'Calculated for you' },
    F('_comp', 'Review completeness', 'calc', 'Share of the 10 required fields filled.'),
    F('_score', 'Decision priority score', 'calc', 'Risk + due-date urgency + confidence + 5 if incomplete. Zero once decided.'),
    F('_readiness', 'Approval readiness', 'calc', 'Ready for Approval, or the first thing missing.'),
    F('_msg', 'Prepared reviewer message', 'calc', 'Decision request on the suggested channel.')
  ],
  decision: [
    { sec: 'Decision' },
    F('id', 'Decision ID', 'ro', 'Audit-trail reference.'),
    F('recId', 'Recommendation ID', 'text', 'Source recommendation, e.g. AI-003.', { list: 'recids' }),
    F('date', 'Decision date', 'date', 'When it was decided.'),
    F('category', 'Category', 'select', 'Function affected.', { options: CATS_X, blank: 'Choose…' }),
    F('checklistRef', 'Checklist ID / item', 'text', 'What changed.', { list: 'itemids' }),
    F('decision', 'Decision', 'select', '<b>Rejected</b> closes the follow-up; the others start outcome monitoring.', { options: DECISIONS, blank: 'Choose…' }),
    F('maker', 'Decision maker', 'text', 'Accountable executive.', { list: 'owners' }),
    F('rationale', 'Rationale', 'textarea', 'Why — the single most useful field six months from now.'),
    { sec: 'Values' },
    F('prev', 'Previous value', 'text', 'Status or value before the decision.'),
    F('approved', 'Approved value', 'text', 'Status or value after the decision.'),
    F('evidenceRefs', 'Evidence references', 'text', 'Evidence IDs or links. Missing evidence adds +5 to follow-up priority.'),
    { sec: 'Outcome' },
    F('reviewDate', 'Outcome review date', 'date', 'When to check whether the decision worked. Overdue reviews jump to the top.'),
    F('result', 'Observed result', 'textarea', 'What actually happened. Recording it closes the loop.'),
    { sec: 'Calculated for you' },
    F('_comp', 'Decision completeness', 'calc', 'Share of the 10 key fields filled.'),
    F('_status', 'Outcome review status', 'calc', 'Schedule Outcome Review, Monitoring, Due Soon (≤14 days), Overdue, Outcome Recorded, or Closed — Rejected.'),
    F('_score', 'Follow-up priority score', 'calc', 'Overdue 50, Due Soon 35, Unscheduled 25, Monitoring 15, plus 10 if incomplete and 5 if no evidence.'),
    F('_msg', 'Prepared follow-up message', 'calc', 'Message to the decision maker.')
  ],
  kpi: [
    F('week', 'Week start', 'date', 'Monday of the week measured. One row per KPI per week builds the trend.'),
    F('category', 'Category', 'select', 'Function that owns the KPI.', { options: CATS_X }),
    F('kpi', 'KPI name', 'text', 'Use the same name every week so the trend connects. Names with cycle, cost, time or defect are treated as lower-is-better.', { list: 'kpinames' }),
    F('target', 'Target', 'number', 'Goal for the week.'),
    F('actual', 'Actual', 'number', 'Measured value.'),
    F('unit', 'Unit', 'text', '%, $, x, days, count.'),
    F('status', 'Performance status', 'select', '<b>Auto</b> compares actual to target (±2% is On Target). Override if context matters.', { options: KPI_STATUSES }),
    F('source', 'Source', 'text', 'System or report the number came from.'),
    F('owner', 'Owner', 'text', 'Who reports it.', { list: 'owners' }),
    F('notes', 'Evidence notes', 'textarea', 'Why it moved.'),
    F('verified', 'Verified?', 'select', 'Has someone checked the number against the source?', { options: VERIFIED }),
    F('_variance', 'Variance', 'calc', 'Actual minus target.')
  ],
  align: [
    F('q', 'Alignment question', 'textarea', 'A question the leadership team must answer the same way every week.'),
    F('owner', 'Owner', 'text', 'Who brings the answer.', { list: 'owners' }),
    F('status', 'Status', 'select', 'Misaligned items appear as dashboard alerts.', { options: ALIGN_STATUSES }),
    F('reviewDate', 'Review date', 'date', 'When to revisit. Needed for the Outlook reminder.'),
    F('nextAction', 'Next action', 'textarea', 'What will close the gap.'),
    F('notes', 'Notes', 'textarea', 'Evidence and context.')
  ]
};

Object.assign(SC, { STATUSES, PRIORITIES, CHANNELS, CATS, CATS_X, CAT_KEY, KEY_CAT, CAT_PREFIX, SOURCE_TYPES, RECORD_TYPES, REVIEW_STATUSES, RISKS, APPROVALS, DECISIONS, KPI_STATUSES, VERIFIED, ALIGN_STATUSES, PROFILES, MODES, COLORS, BADGE, FIELDS,
  esc, $, $$, pad, todayStr, parseDate, daysUntil, addDays, fmtDate, fmtShort, num, money, pct, uid, nowISO, badge, opts, plural, debounce,
  health, score, rankMap, outreach, summary, evCalc, recCalc, decCalc, rankBy, kpiCalc, bench, outlookLink, itemBody, icsEvent, LOWER_BETTER });
})(window.SC);
