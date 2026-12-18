/* Sidecar AI — whole-company planning:
   Strategy & cascade · CEO view · Scenarios & 13-week cash · People & headcount · Board pack */
(function (SC) {
'use strict';
const { esc, $, $$, store, badge } = SC;
const V = SC.views;
const F = (k, label, type, help, extra) => Object.assign({ k, label, type, help }, extra || {});
const uid = (p) => p + Math.random().toString(36).slice(2, 8);
const cfgDoc = (id, def) => Object.assign({}, def || {}, store.data.config.find((c) => c.id === id) || {}, { id });
const saveDoc = (id, patch) => store.save('config', Object.assign({}, cfgDoc(id), patch, { id }));
const pad = (n) => String(n).padStart(2, '0');
const ym = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1);
const monthAdd = (s, n) => { const [y, m] = s.split('-').map(Number); return ym(new Date(y, m - 1 + n, 1)); };
const monthName = (s) => { const [y, m] = s.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'short', year: '2-digit' }); };
const money = (v) => SC.money(v, 1);
const pct = (v) => (v == null ? '—' : Math.round(v * 100) + '%');
const n0 = (v) => SC.num(v) || 0;

/* ================= PEOPLE & HEADCOUNT ================= */
const POS_STATUS = ['Filled', 'Open — hiring', 'Offer out', 'Planned', 'Backfill needed'];
const HIRE_STAGES = ['Not started', 'Sourcing', 'Screening', 'Interviewing', 'Offer', 'Accepted'];
const EMP_TYPES = ['Full-time', 'Part-time', 'Contractor'];
Object.assign(SC.BADGE, { Filled: 'b-ok', 'Open — hiring': 'b-blue', 'Offer out': 'b-warn', Planned: 'b-idle', 'Backfill needed': 'b-bad' });
const posDefs = (selfId) => [
  F('id', 'ID', 'ro', 'Permanent reference.'),
  F('title', 'Role title', 'text', 'e.g. “Senior Financial Analyst”.'),
  F('dept', 'Department', 'select', 'Groups the org chart, headcount and payroll.', { options: SC.DEPTS }),
  F('role', 'Executive owner', 'select', 'Which executive’s plan this role sits in.', { options: SC.ROLES }),
  F('person', 'Person', 'text', 'Who holds the role. Leave blank while it’s open or planned.', { list: 'owners' }),
  F('status', 'Status', 'select', '<b>Filled</b> counts now. Open, offer, planned and backfill roles count from their start date.', { options: POS_STATUS }),
  F('stage', 'Hiring stage', 'select', 'Where recruiting is for open roles.', { options: HIRE_STAGES }),
  F('manager', 'Reports to', 'select', 'The role this one reports to. Builds the org chart.', { options: [''].concat((store.data.positions || []).filter((p) => p.id !== selfId).map((p) => p.id)), blank: 'No manager (top of the chart)' }),
  F('startDate', 'Start date', 'date', 'Actual or planned start. Planned roles add cost from this month.'),
  F('salary', 'Annual base pay ($)', 'number', 'Base salary, or the annual contract value for contractors.'),
  F('load', 'Benefits & taxes (%)', 'number', 'Added on top of base for the fully loaded cost. 20–30% is typical for employees; 0 for most contractors.'),
  F('type', 'Employment type', 'select', 'Full-time, part-time or contractor.', { options: EMP_TYPES }),
  F('location', 'Location', 'text', 'City, state or remote — matters for payroll tax and compliance.'),
  F('notes', 'Notes', 'textarea', 'Why the role is needed, approval status, recruiter.')
];
const loaded = (p) => n0(p.salary) * (1 + (SC.num(p.load) ?? 25) / 100);
const activeOn = (p, iso) => (p.status === 'Filled' ? !p.startDate || p.startDate <= iso : !!p.startDate && p.startDate <= iso);
SC.headcountAt = (iso) => (store.data.positions || []).filter((p) => activeOn(p, iso));
SC.payrollMonth = (m) => { const d = new Date(); const iso = ym(new Date(d.getFullYear(), d.getMonth() + m, 1)) + '-15'; return SC.headcountAt(iso).reduce((a, p) => a + loaded(p) / 12, 0); };
SC.peopleSummary = () => {
  const P = store.data.positions || [], today = SC.todayStr(), in90 = SC.addDays(today, 90);
  const filled = P.filter((p) => p.status === 'Filled'), open = P.filter((p) => p.status !== 'Filled');
  return { total: P.length, filled: filled.length, open: open.length, next90: open.filter((p) => p.startDate && p.startDate <= in90).length, payNow: SC.payrollMonth(0) * 12, pay12: SC.payrollMonth(12) * 12, hc12: SC.headcountAt(ym(new Date(new Date().getFullYear(), new Date().getMonth() + 12, 1)) + '-15').length };
};
SC.editPosition = (id) => SC.editor({ id, col: 'positions', defs: posDefs(id), newTitle: 'New role', sub: 'People & headcount', titleOf: (r) => r.title,
  blank: () => ({ id: store.nextId('positions', 'P', 3), title: '', dept: 'Operations', role: 'COO', person: '', status: 'Planned', stage: 'Not started', manager: '', startDate: '', salary: '', load: 25, type: 'Full-time', location: '', notes: '' }),
  calc: () => '', validate: (r) => { if (!r.title) { SC.toast('Give the role a title.'); return false; } return true; },
  intro: 'Fully loaded cost = base pay × (1 + benefits & taxes). It feeds the payroll line in Scenarios and the board pack.' });
const ppl = { view: 'org' };
V.people = function (el) {
  const P = store.data.positions || [], s = SC.peopleSummary();
  if (!P.length) {
    const c = store.company(), named = SC.ROLES.filter((r) => c[r.toLowerCase()]);
    el.innerHTML = `<div class="card" style="max-width:760px;margin:10px auto;text-align:center"><h2 style="margin-bottom:8px">Build your headcount plan</h2><p class="muted" style="margin-bottom:14px">List every role — filled, open and planned — with its start date and cost. The plan drives payroll in Scenarios, capacity by department, and the people section of the board pack.</p>
      <button class="btn primary" id="ppSeed" ${named.length ? '' : 'disabled'}>Start with the executive team${named.length ? ' (' + named.length + ')' : ''}</button> <button class="btn" id="ppAdd">${SC.icon('plus')}Add a role</button>${named.length ? '' : '<p class="small muted" style="margin-top:8px">Name your executives on <a href="#company">Company setup</a> to start from them.</p>'}</div>`;
    $('#ppAdd', el).onclick = () => SC.editPosition(null);
    const sd = $('#ppSeed', el); if (sd) sd.onclick = () => { const dept = { CFO: 'G&A / Finance', COO: 'Operations', CGO: 'Sales', CMO: 'Marketing', CTO: 'Technology / IT', CHRO: 'People / HR' }; SC.withProgress({ positions: named.map((r, i) => ({ id: 'P-' + pad(i + 1).padStart(3, '0'), title: SC.ROLE_NAME[r], dept: dept[r], role: r, person: c[r.toLowerCase()], status: 'Filled', stage: 'Accepted', manager: '', startDate: '', salary: '', load: 25, type: 'Full-time', location: '', notes: '' })) }); };
    return;
  }
  const depts = SC.DEPTS.map((d) => ({ label: d, v: P.filter((p) => p.dept === d && p.status === 'Filled').length, v2: P.filter((p) => p.dept === d && p.status !== 'Filled').length })).filter((x) => x.v || x.v2);
  const open = P.filter((p) => p.status !== 'Filled');
  el.innerHTML = `<div class="tiles" style="margin-bottom:16px">
    <div class="tile"><span class="lab">Headcount now</span><span class="num">${s.filled}</span><span class="sub">filled roles</span></div>
    <div class="tile"><span class="lab">Open & planned</span><span class="num">${s.open}</span><span class="sub">${s.next90} starting in 90 days</span></div>
    <div class="tile"><span class="lab">Loaded payroll now</span><span class="num">${money(s.payNow)}</span><span class="sub">per year</span></div>
    <div class="tile"><span class="lab">In 12 months</span><span class="num">${s.hc12}</span><span class="sub">people · ${money(s.pay12)}/yr</span></div></div>
  <div class="grid" style="margin-bottom:16px">
    <div class="card c5"><div class="card-h"><h2>By department</h2><p class="hint">Filled now · open or planned in brackets.</p></div>${SC.charts.hbars(depts.map((x) => ({ label: x.label + (x.v2 ? ' (+' + x.v2 + ')' : ''), v: x.v + x.v2 })), (v) => String(v))}</div>
    <div class="card c7"><div class="card-h"><h2>Payroll — next 12 months</h2><p class="hint">Monthly fully loaded cost as planned roles start.</p></div><div class="chart" id="ppLine" style="height:220px"></div></div></div>
  <div class="card" style="margin-bottom:16px"><div class="card-h"><h2>Hiring pipeline</h2><p class="hint">Every role that isn’t filled yet, by recruiting stage. Click a card to update it.</p></div>
    ${open.length ? `<div class="board">${HIRE_STAGES.map((st) => { const C = open.filter((p) => (p.stage || 'Not started') === st); return `<div class="col"><h3><span>${esc(st)}</span><span class="muted">${C.length}</span></h3>${C.map((p) => `<div class="kcard" data-pos="${esc(p.id)}"><b>${esc(p.title)}</b><div class="meta">${badge(p.status)}<span class="badge plain">${esc(p.dept || '')}</span>${p.startDate ? `<span class="badge plain">${esc(SC.fmtShort(p.startDate))}</span>` : ''}</div></div>`).join('') || '<p class="muted small" style="padding:8px">—</p>'}</div>`; }).join('')}</div>` : '<p class="muted small">No open roles.</p>'}</div>
  <div class="card" style="margin-bottom:16px"><div class="card-h"><h2>Org chart</h2><p class="hint">Built from “Reports to”. Dashed boxes are open or planned roles.</p></div><div class="org">${orgTree(P)}</div></div>
  <div id="posList"></div>`;
  const base = new Date(); const lbl = (m) => ym(new Date(base.getFullYear(), base.getMonth() + m, 1)) + '-01';
  SC.charts.line($('#ppLine', el), [{ name: 'Monthly payroll', color: '#c58bff', pts: Array.from({ length: 13 }, (_, m) => ({ x: lbl(m), y: SC.payrollMonth(m) })) }], { label: 'Payroll', fmt: money });
  SC.page($('#posList', el), { key: 'positions', title: 'All roles', addLabel: 'Add role', rows: P,
    hint: 'Every role with its status, start date and fully loaded annual cost. Assign recruiting work or set reminders inside each role.',
    actions: `<button class="btn ghost" id="ppCsv">Export CSV</button>`,
    cols: [{ h: 'Role', v: (p) => `<div class="t1">${esc(p.title)}</div><div class="t2">${esc(p.person || 'Unfilled')}${p.manager ? ' · reports to ' + esc((store.get('positions', p.manager) || {}).title || p.manager) : ''}</div>` }, { h: 'Department', v: (p) => esc(p.dept || '') }, { h: 'Exec', v: (p) => esc(p.role || '') }, { h: 'Status', v: (p) => badge(p.status) }, { h: 'Start', cls: 'nowrap', v: (p) => (p.startDate ? esc(SC.fmtShort(p.startDate)) : '—') }, { h: 'Loaded cost', cls: 'num', v: (p) => (p.salary ? SC.money(loaded(p)) : '—') }],
    emptyTitle: 'No roles', emptyText: '', edit: SC.editPosition });
  el.addEventListener('click', (e) => { const k = e.target.closest('[data-pos]'); if (k) SC.editPosition(k.dataset.pos); });
  $('#ppCsv', el).onclick = () => SC.download('headcount-plan.csv', SC.csv(P.map((p) => ({ ID: p.id, Title: p.title, Department: p.dept, Exec: p.role, Person: p.person, Status: p.status, Stage: p.stage, ReportsTo: p.manager, Start: p.startDate, BasePay: p.salary, LoadPct: p.load, LoadedCost: Math.round(loaded(p)), Type: p.type, Location: p.location }))), 'text/csv');
};
function orgTree(P) {
  const ids = new Set(P.map((p) => p.id)); const kids = (id) => P.filter((p) => (id ? p.manager === id : !p.manager || !ids.has(p.manager)));
  const node = (p, depth) => `<li><div class="org-n ${p.status === 'Filled' ? '' : 'open'}" data-pos="${esc(p.id)}"><b>${esc(p.title)}</b><span class="small muted">${esc(p.person || p.status)}</span></div>${depth < 8 && kids(p.id).length ? `<ul>${kids(p.id).map((k) => node(k, depth + 1)).join('')}</ul>` : ''}</li>`;
  return `<ul class="org-root">${kids(null).map((p) => node(p, 0)).join('')}</ul>`;
}

/* ================= SCENARIOS & 13-WEEK CASH ================= */
const SCN = [['base', 'Base'], ['upside', 'Upside'], ['downside', 'Downside']];
const DRV = [['cash', 'Starting cash ($)', 'Cash in the bank at the start.'], ['revenue', 'Monthly revenue now ($)', 'This month’s revenue run-rate.'], ['growth', 'Revenue growth (% / month)', 'Average month-over-month growth.'], ['gm', 'Gross margin (%)', 'Revenue left after direct delivery costs.'], ['opex', 'Other operating costs ($ / month)', 'Everything except payroll from the people plan (or all costs if that is off).'], ['opexGrowth', 'Cost growth (% / month)', 'How fast those costs rise.'], ['funding', 'New funding ($)', 'Equity, debt or a line of credit drawn.'], ['fundMonth', 'Funding arrives in month', '1–18.']];
function scenDefaults() {
  const f = store.fin(), b = { cash: n0(f.cash), revenue: n0(f.revenue), growth: SC.num(f.growth) ?? 3, gm: SC.num(f.grossMargin) ?? 70, opex: n0(f.opex), opexGrowth: SC.num(f.opexGrowth) ?? 1, funding: 0, fundMonth: 6 };
  return { start: ym(new Date()), usePeople: 'No', s: { base: b, upside: Object.assign({}, b, { growth: +(b.growth * 1.6).toFixed(1) }), downside: Object.assign({}, b, { growth: +(b.growth * 0.4).toFixed(1), gm: Math.max(0, b.gm - 5), opexGrowth: b.opexGrowth }) }, actuals: {} };
}
const scen = () => { const d = scenDefaults(), c = cfgDoc('scen'); return Object.assign(d, c, { s: Object.assign({}, d.s, c.s || {}), actuals: c.actuals || {} }); };
SC.scenProject = function (key, months) {
  const S = scen(), x = S.s[key], N = months || 18, rows = []; let cash = n0(x.cash), zero = null, low = { v: Infinity, m: 0 }, be = null;
  for (let m = 1; m <= N; m++) {
    const rev = n0(x.revenue) * Math.pow(1 + n0(x.growth) / 100, m - 1), gp = rev * n0(x.gm) / 100;
    const pay = S.usePeople === 'Yes' ? SC.payrollMonth(m - 1) : 0, opex = n0(x.opex) * Math.pow(1 + n0(x.opexGrowth) / 100, m - 1);
    const op = gp - pay - opex, fund = m === n0(x.fundMonth) ? n0(x.funding) : 0; cash += op + fund;
    if (be == null && op >= 0) be = m; if (cash < 0 && zero == null) zero = m; if (cash < low.v) low = { v: cash, m };
    rows.push({ m, month: monthAdd(S.start, m - 1), rev, gp, pay, opex, op, fund, cash });
  }
  return { rows, zero, low, be, end: cash };
};
const c13 = () => { const d = cfgDoc('cash13'); d.rows = d.rows || {}; return d; };
const C13 = [['in', 'ar', 'Customer collections'], ['in', 'other', 'Other receipts'], ['out', 'payroll', 'Payroll & benefits'], ['out', 'vendors', 'Vendors & AP'], ['out', 'rent', 'Rent & facilities'], ['out', 'debt', 'Debt, taxes & other']];
SC.cash13 = function () {
  const c = c13(); if (!c.start) return null; let bal = n0(c.opening); const w = [];
  for (let i = 0; i < 13; i++) { const v = (k) => n0((c.rows[k] || [])[i]); const inn = v('ar') + v('other'), out = v('payroll') + v('vendors') + v('rent') + v('debt'); const open = bal; bal += inn - out; w.push({ i, date: SC.addDays(c.start, i * 7), open, inn, out, net: inn - out, close: bal }); }
  const low = w.reduce((a, x) => (x.close < a.close ? x : a), w[0]);
  return { w, low, floor: n0(c.floor), below: w.filter((x) => x.close < n0(c.floor)).length };
};
const sc = { tab: 'scen', show: 'base' };
V.scenarios = function (el) {
  const tabs = [['scen', 'Scenarios'], ['bva', 'Budget vs actual'], ['c13', '13-week cash']];
  el.innerHTML = `<div class="seg" role="tablist" style="margin-bottom:16px">${tabs.map(([k, l]) => `<button role="tab" data-stab="${k}" class="${sc.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div><div id="scBody"></div>`;
  $$('[data-stab]', el).forEach((b) => b.onclick = () => { sc.tab = b.dataset.stab; SC.render(); });
  ({ scen: scenTab, bva: bvaTab, c13: cashTab })[sc.tab]($('#scBody', el));
};
function scenTab(el) {
  const S = scen(), P = Object.fromEntries(SCN.map(([k]) => [k, SC.scenProject(k)]));
  const at = (k, m) => (P[k].rows[m - 1] || {}).cash;
  el.innerHTML = `<div class="grid" style="margin-bottom:16px"><div class="card c6"><div class="card-h"><h2>Drivers</h2><p class="hint">Change any number; projections update as you type. Start month: <input type="month" id="scStart" value="${esc(S.start)}" style="width:auto;min-height:34px;padding:4px 8px"></p></div>
    <div class="tbl-wrap"><table class="drv"><thead><tr><th>Driver</th>${SCN.map(([, l]) => `<th class="num">${l}</th>`).join('')}</tr></thead><tbody>${DRV.map(([k, l, h]) => `<tr><td><b>${esc(l)}</b><div class="t2">${esc(h)}</div></td>${SCN.map(([s]) => `<td><input type="number" step="any" data-drv="${s}.${k}" value="${esc(S.s[s][k] ?? '')}" aria-label="${esc(l)} — ${s}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <label class="chk" style="margin-top:10px"><input type="checkbox" id="scPeople" ${S.usePeople === 'Yes' ? 'checked' : ''}> Add payroll from <a href="#people">People &amp; headcount</a> (${money(SC.payrollMonth(0))}/month now)</label>
    <div class="row" style="margin-top:10px;gap:8px"><button class="btn sm ghost" id="scToFin">Use Base as the financial plan</button><button class="btn sm ghost" id="scReset">Reset from financial plan</button></div></div>
  <div class="card c6"><div class="card-h"><h2>Cash by scenario</h2></div><div class="chart" id="scLine" style="height:260px"></div>
    <div class="tbl-wrap" style="margin-top:10px"><table><thead><tr><th></th>${SCN.map(([, l]) => `<th class="num">${l}</th>`).join('')}</tr></thead><tbody>
      <tr><td>Cash in 6 months</td>${SCN.map(([k]) => `<td class="num">${money(at(k, 6))}</td>`).join('')}</tr>
      <tr><td>Cash in 12 months</td>${SCN.map(([k]) => `<td class="num">${money(at(k, 12))}</td>`).join('')}</tr>
      <tr><td>Lowest cash</td>${SCN.map(([k]) => `<td class="num ${P[k].low.v < 0 ? 'bad-text' : ''}">${money(P[k].low.v)} <span class="t2">${esc(monthName(monthAdd(S.start, P[k].low.m - 1)))}</span></td>`).join('')}</tr>
      <tr><td>Runs out of cash</td>${SCN.map(([k]) => `<td class="num ${P[k].zero ? 'bad-text' : 'ok-text'}">${P[k].zero ? esc(monthName(monthAdd(S.start, P[k].zero - 1))) : 'Not in 18 months'}</td>`).join('')}</tr>
      <tr><td>Operating break-even</td>${SCN.map(([k]) => `<td class="num">${P[k].be ? esc(monthName(monthAdd(S.start, P[k].be - 1))) : '—'}</td>`).join('')}</tr>
      <tr><td>Revenue in month 12</td>${SCN.map(([k]) => `<td class="num">${money((P[k].rows[11] || {}).rev)}</td>`).join('')}</tr></tbody></table></div></div></div>
  <div class="card"><div class="card-h"><h2>Month by month</h2><div class="seg">${SCN.map(([k, l]) => `<button data-show="${k}" class="${sc.show === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="tbl-wrap"><table class="stack"><thead><tr><th>Month</th><th class="num">Revenue</th><th class="num">Gross profit</th><th class="num">Payroll</th><th class="num">Other costs</th><th class="num">Operating result</th><th class="num">Funding</th><th class="num">Cash</th></tr></thead><tbody>${P[sc.show].rows.map((r) => `<tr><td>${esc(monthName(r.month))}</td><td class="num">${money(r.rev)}</td><td class="num">${money(r.gp)}</td><td class="num">${money(r.pay)}</td><td class="num">${money(r.opex)}</td><td class="num ${r.op < 0 ? 'bad-text' : ''}">${money(r.op)}</td><td class="num">${r.fund ? money(r.fund) : ''}</td><td class="num ${r.cash < 0 ? 'bad-text' : ''}"><b>${money(r.cash)}</b></td></tr>`).join('')}</tbody></table></div></div>`;
  SC.charts.line($('#scLine', el), SCN.map(([k, l], i) => ({ name: l, color: ['#1fa3ff', '#3ddc97', '#ff8a1f'][i], pts: P[k].rows.map((r) => ({ x: r.month + '-01', y: r.cash })) })), { label: 'Cash', fmt: money });
  const save = (patch) => saveDoc('scen', Object.assign({ start: S.start, usePeople: S.usePeople, s: S.s, actuals: S.actuals }, patch));
  el.addEventListener('change', (e) => { const i = e.target.closest('[data-drv]'); if (!i) return; const [s, k] = i.dataset.drv.split('.'); const ns = JSON.parse(JSON.stringify(S.s)); ns[s][k] = i.value === '' ? '' : +i.value; save({ s: ns }); });
  $('#scStart', el).onchange = (e) => { if (e.target.value) save({ start: e.target.value }); };
  $('#scPeople', el).onchange = (e) => save({ usePeople: e.target.checked ? 'Yes' : 'No' });
  $$('[data-show]', el).forEach((b) => b.onclick = () => { sc.show = b.dataset.show; SC.render(); });
  $('#scToFin', el).onclick = () => { const b = S.s.base; store.save('config', Object.assign({}, store.fin(), { id: 'finance', cash: b.cash, revenue: b.revenue, growth: b.growth, grossMargin: b.gm, opex: b.opex + (S.usePeople === 'Yes' ? Math.round(SC.payrollMonth(0)) : 0), opexGrowth: b.opexGrowth })); SC.toast('Financial plan updated from the Base scenario.'); };
  $('#scReset', el).onclick = () => SC.confirm('Reset all three scenarios?', 'Drivers go back to the numbers on the Financial plan page. Actuals and 13-week cash are kept.', 'Reset', () => save({ s: scenDefaults().s }));
}
function bvaTab(el) {
  const S = scen(), P = SC.scenProject('base'), now = ym(new Date());
  const months = P.rows.filter((r) => r.month <= now).slice(-12);
  const A = S.actuals;
  const rows = months.map((r) => { const a = A[r.month] || {}; const ps = r.pay + r.opex, ar = SC.num(a.rev), as = SC.num(a.spend); return { r, ar, as, ps, vr: ar == null ? null : ar - r.rev, vs: as == null ? null : as - ps }; });
  const flag = (v, base, good) => (v == null || !base ? '' : Math.abs(v / base) <= 0.05 ? 'ok-text' : (good ? v > 0 : v < 0) ? 'ok-text' : 'bad-text');
  el.innerHTML = `<div class="card"><div class="card-h"><h2>Budget vs actual — Base plan</h2><p class="hint">Enter each month’s actual revenue and total spend from your accounting system. Variances within ±5% show green; unfavourable variances beyond that show red. The plan starts ${esc(monthName(S.start))} — change it on the Scenarios tab.</p></div>
  ${rows.length ? `<div class="tbl-wrap"><table class="stack"><thead><tr><th>Month</th><th class="num">Plan revenue</th><th>Actual revenue</th><th class="num">Variance</th><th class="num">Plan spend</th><th>Actual spend</th><th class="num">Variance</th></tr></thead><tbody>${rows.map((x) => `<tr><td>${esc(monthName(x.r.month))}</td><td class="num">${money(x.r.rev)}</td><td><input type="number" step="any" data-act="${x.r.month}.rev" value="${esc(x.ar ?? '')}" aria-label="Actual revenue ${esc(x.r.month)}"></td><td class="num ${flag(x.vr, x.r.rev, true)}">${x.vr == null ? '—' : money(x.vr) + ' · ' + pct(x.r.rev ? x.vr / x.r.rev : null)}</td><td class="num">${money(x.ps)}</td><td><input type="number" step="any" data-act="${x.r.month}.spend" value="${esc(x.as ?? '')}" aria-label="Actual spend ${esc(x.r.month)}"></td><td class="num ${flag(x.vs, x.ps, false)}">${x.vs == null ? '—' : money(x.vs) + ' · ' + pct(x.ps ? x.vs / x.ps : null)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><h3>The plan hasn’t started yet</h3><p>Months appear here once they begin. Set an earlier start month on the Scenarios tab to compare past months.</p></div>'}
  <p class="small muted" style="margin-top:8px">Department-level budget vs actual stays on <a href="#finance">Financial plan &amp; budgets</a>.</p></div>`;
  el.addEventListener('change', (e) => { const i = e.target.closest('[data-act]'); if (!i) return; const [m, k] = i.dataset.act.split('.'); const act = JSON.parse(JSON.stringify(S.actuals)); act[m] = Object.assign({}, act[m], { [k]: i.value === '' ? '' : +i.value }); saveDoc('scen', { start: S.start, usePeople: S.usePeople, s: S.s, actuals: act }); });
}
function cashTab(el) {
  const c = c13(), R = SC.cash13();
  if (!R) {
    el.innerHTML = `<div class="card" style="max-width:760px;margin:0 auto;text-align:center"><h2 style="margin-bottom:8px">Set up the 13-week cash forecast</h2><p class="muted" style="margin-bottom:14px">A week-by-week view of cash in and out for the next quarter — the CFO’s early-warning system. Sidecar pre-fills it from your Base scenario and people plan; then replace the estimates with real receivables, payables and payroll dates.</p><button class="btn primary" id="c13Go">Create from Base scenario</button></div>`;
    $('#c13Go', el).onclick = () => prefill13(); return;
  }
  el.innerHTML = `<div class="tiles" style="margin-bottom:16px"><div class="tile"><span class="lab">Opening cash</span><span class="num">${money(c.opening)}</span><span class="sub">week of ${esc(SC.fmtShort(c.start))}</span></div><div class="tile ${R.low.close < R.floor ? 'hot' : ''}"><span class="lab">Lowest point</span><span class="num">${money(R.low.close)}</span><span class="sub">week of ${esc(SC.fmtShort(R.low.date))}</span></div><div class="tile ${R.below ? 'hot' : ''}"><span class="lab">Weeks below floor</span><span class="num">${R.below}</span><span class="sub">floor ${money(R.floor)}</span></div><div class="tile"><span class="lab">Cash in 13 weeks</span><span class="num">${money(R.w[12].close)}</span><span class="sub">net ${money(R.w[12].close - n0(c.opening))}</span></div></div>
  <div class="card"><div class="card-h"><h2>13-week cash forecast</h2><p class="hint">Edit any week. Closing cash below the floor turns orange. Roll it forward every Monday.</p></div>
  <div class="row" style="gap:12px;flex-wrap:wrap;margin-bottom:10px"><label class="small">Week 1 starts <input type="date" id="c13Start" value="${esc(c.start)}" style="width:auto;min-height:34px;padding:4px 8px"></label><label class="small">Opening cash <input type="number" id="c13Open" value="${esc(c.opening)}" style="width:150px;min-height:34px;padding:4px 8px"></label><label class="small">Cash floor <input type="number" id="c13Floor" value="${esc(c.floor ?? '')}" style="width:150px;min-height:34px;padding:4px 8px"></label><span class="spacer"></span><button class="btn sm ghost" id="c13Roll">Roll forward one week</button><button class="btn sm ghost" id="c13Pre">Re-fill from Base</button><button class="btn sm ghost" id="c13Csv">CSV</button></div>
  <div class="tbl-wrap c13"><table><thead><tr><th>Week of</th>${R.w.map((x) => `<th class="num">${esc(SC.fmtShort(x.date))}</th>`).join('')}</tr></thead><tbody>
  <tr class="sub"><td>Opening</td>${R.w.map((x) => `<td class="num">${money(x.open)}</td>`).join('')}</tr>
  ${C13.map(([dir, k, l], ix) => `${ix === 0 ? '<tr class="grp"><td colspan="14">Cash in</td></tr>' : ix === 2 ? '<tr class="grp"><td colspan="14">Cash out</td></tr>' : ''}<tr><td>${esc(l)}</td>${R.w.map((x) => `<td><input type="number" step="any" data-c13="${k}.${x.i}" value="${esc(((c.rows[k] || [])[x.i]) ?? '')}" aria-label="${esc(l)} week ${x.i + 1}"></td>`).join('')}</tr>`).join('')}
  <tr class="sub"><td>Net</td>${R.w.map((x) => `<td class="num ${x.net < 0 ? 'bad-text' : ''}">${money(x.net)}</td>`).join('')}</tr>
  <tr class="tot"><td><b>Closing</b></td>${R.w.map((x) => `<td class="num ${x.close < R.floor ? 'warn-cell' : ''}"><b>${money(x.close)}</b></td>`).join('')}</tr></tbody></table></div></div>`;
  const save = (p) => saveDoc('cash13', p);
  el.addEventListener('change', (e) => { const i = e.target.closest('[data-c13]'); if (!i) return; const [k, w] = i.dataset.c13.split('.'); const rows = JSON.parse(JSON.stringify(c.rows)); rows[k] = (rows[k] || Array(13).fill('')).slice(); rows[k][+w] = i.value === '' ? '' : +i.value; save({ rows }); });
  $('#c13Start', el).onchange = (e) => e.target.value && save({ start: e.target.value });
  $('#c13Open', el).onchange = (e) => save({ opening: e.target.value === '' ? 0 : +e.target.value });
  $('#c13Floor', el).onchange = (e) => save({ floor: e.target.value === '' ? 0 : +e.target.value });
  $('#c13Pre', el).onclick = () => SC.confirm('Re-fill every week from the Base scenario?', 'Your edits to weekly amounts will be replaced.', 'Re-fill', prefill13);
  $('#c13Roll', el).onclick = () => { const rows = {}; Object.keys(c.rows).forEach((k) => { const a = (c.rows[k] || []).slice(1); a.push(a.length ? a[a.length - 1] : ''); rows[k] = a; }); save({ start: SC.addDays(c.start, 7), opening: Math.round(R.w[0].close), rows }); };
  $('#c13Csv', el).onclick = () => SC.download('13-week-cash.csv', SC.csv([{ Line: 'Opening' }].concat(C13.map(([, k, l]) => ({ Line: l, key: k }))).concat([{ Line: 'Closing' }]).map((r) => { const o = { Line: r.Line }; R.w.forEach((x) => { o[x.date] = r.Line === 'Opening' ? Math.round(x.open) : r.Line === 'Closing' ? Math.round(x.close) : n0((c.rows[r.key] || [])[x.i]); }); return o; })), 'text/csv');
}
function prefill13() {
  const S = scen(), b = S.s.base, wk = 12 / 52;
  const d = new Date(), mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  const start = mon.getFullYear() + '-' + pad(mon.getMonth() + 1) + '-' + pad(mon.getDate());
  const arr = (f) => Array.from({ length: 13 }, (_, i) => Math.round(f(i)));
  const pay = (i) => SC.payrollMonth(Math.floor(i / 4.33)) * wk;
  saveDoc('cash13', { start, opening: n0(b.cash), floor: SC.num(cfgDoc('cash13').floor) ?? Math.round(n0(b.opex) * 2), rows: { ar: arr((i) => n0(b.revenue) * Math.pow(1 + n0(b.growth) / 100, i / 4.33) * wk), other: arr(() => 0), payroll: arr(pay), vendors: arr(() => n0(b.opex) * wk * 0.75), rent: arr(() => n0(b.opex) * wk * 0.25), debt: arr(() => 0) } });
  SC.toast('13-week forecast created. Replace estimates with real dates and amounts.');
}

/* ================= STRATEGY & CASCADE ================= */
const canvas = () => { const c = cfgDoc('canvas'); return c; };
const curQ = () => SC.quarterOf(new Date());
SC.strategyGoals = function () { const k = SC.method('planning'), m = SC.METHODS.planning.list[k], c = canvas()[k] || {}; return m.goals.flatMap((s) => (c[s] || []).map((g) => Object.assign({ sec: s, secLabel: (m.secs.find((x) => x[0] === s) || [])[1] }, g))); };
SC.alignment = function () {
  const G = SC.strategyGoals(), ids = new Set(G.map((g) => g.id)), O = store.data.okrs.filter((o) => o.quarter === curQ() && o.status !== 'Dropped');
  return { goals: G.length, orphanOkrs: O.filter((o) => !ids.has(o.goal)).length, okrs: O.length, emptyGoals: G.filter((g) => !store.data.okrs.some((o) => o.goal === g.id)).length };
};
function entryModal(k, sec, entry) {
  const m = SC.METHODS.planning.list[k], label = (m.secs.find((x) => x[0] === sec) || [])[1] || sec, e = entry || {};
  SC.modal(`<h2>${entry ? 'Edit' : 'Add to'} ${esc(label)}</h2>
  <div class="field"><label for="enText">Statement</label><div><textarea id="enText" rows="3">${esc(e.text || '')}</textarea></div><p class="help">${esc((m.secs.find((x) => x[0] === sec) || [])[2] || '')}</p></div>
  <div class="field"><label for="enOwner">Owner</label><div><input type="text" id="enOwner" list="dl-owners" value="${esc(e.owner || '')}"></div><p class="help">Who is accountable.</p></div>
  <div class="field"><label for="enMeasure">Measure / target</label><div><input type="text" id="enMeasure" value="${esc(e.measure || '')}" placeholder="e.g. $12M ARR by end of 2028"></div><p class="help">How you’ll know it’s done.</p></div>
  ${SC.datalists ? SC.datalists() : ''}
  <div class="row" style="margin-top:14px">${entry ? '<button class="btn ghost danger" id="enDel">Delete</button>' : ''}<span class="spacer"></span><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="enSave">Save</button></div>`, (mm) => {
    const put = (fn) => { const c = canvas(), all = Object.assign({}, c[k] || {}), L = (all[sec] || []).slice(); fn(L); all[sec] = L; saveDoc('canvas', { [k]: all }); SC.closeModal(); };
    $('#enSave', mm).onclick = () => { const t = $('#enText', mm).value.trim(); if (!t) return; const rec = { id: e.id || uid('G'), text: t, owner: $('#enOwner', mm).value.trim(), measure: $('#enMeasure', mm).value.trim() }; put((L) => { const i = L.findIndex((x) => x.id === rec.id); if (i >= 0) L[i] = rec; else L.push(rec); }); };
    const del = $('#enDel', mm); if (del) del.onclick = () => put((L) => { const i = L.findIndex((x) => x.id === e.id); if (i >= 0) L.splice(i, 1); });
    setTimeout(() => $('#enText', mm).focus(), 30);
  });
}
V.strategy = function (el) {
  const k = SC.method('planning'), m = SC.METHODS.planning.list[k], c = canvas()[k] || {}, q = curQ();
  const G = SC.strategyGoals(), O = store.data.okrs.filter((o) => o.quarter === q && o.status !== 'Dropped'), al = SC.alignment(), ids = new Set(G.map((g) => g.id));
  const ed = !SC.access || SC.access.canEdit('strategy');
  const okrRow = (o) => { const x = SC.okrCalc(o); const open = store.data.roleitems.filter((i) => i.cat === o.role && !['Complete', 'Not Applicable'].includes(i.status)).length; return `<div class="cas-okr"><span class="badge" style="background:${SC.ROLE_COLOR[o.role] || '#888'}22;color:${SC.ROLE_COLOR[o.role] || '#ccc'}">${esc(o.role)}</span><a href="#okrs" class="t1">${esc(o.objective)}</a><span class="small muted">${pct(x.prog)} · ${badge(x.status)}</span>${SC.ROLES.includes(o.role) ? `<a class="small" href="#${o.role.toLowerCase()}">${open} open tasks →</a>` : ''}</div>`; };
  el.innerHTML = `<div class="card" style="margin-bottom:16px"><div class="row" style="flex-wrap:wrap;gap:12px">${SC.methodPicker('planning', 'strategy')}<span class="small muted" style="flex:1;min-width:240px">${esc(m.best)}</span></div></div>
  <div class="tiles" style="margin-bottom:16px"><div class="tile"><span class="lab">Goals</span><span class="num">${al.goals}</span><span class="sub">in ${esc(m.goals.map((s) => (m.secs.find((x) => x[0] === s) || [])[1]).join(' + '))}</span></div><div class="tile"><span class="lab">${esc(q)} OKRs</span><span class="num">${al.okrs}</span><span class="sub">this quarter</span></div><div class="tile ${al.orphanOkrs ? 'hot' : ''}"><span class="lab">Not linked</span><span class="num">${al.orphanOkrs}</span><span class="sub">OKRs with no goal above them</span></div><div class="tile ${al.emptyGoals ? 'hot' : ''}"><span class="lab">Unsupported goals</span><span class="num">${al.emptyGoals}</span><span class="sub">goals with no OKR working on them</span></div></div>
  <div class="grid"><div class="card c5"><div class="card-h"><h2>${esc(m.name)} canvas</h2><p class="hint">Write your strategy in the framework’s own sections. Goals in ${esc(m.goals.map((s) => (m.secs.find((x) => x[0] === s) || [])[1]).join(' and '))} are what quarterly OKRs link to.</p></div>
    ${m.secs.map(([s, l, h]) => `<div class="cv-sec ${m.goals.includes(s) ? 'goal' : ''}"><div class="row"><b>${esc(l)}</b>${m.goals.includes(s) ? '<span class="badge b-blue">links to OKRs</span>' : ''}<span class="spacer"></span>${ed ? `<button class="btn sm ghost" data-cvadd="${s}">${SC.icon('plus')}Add</button>` : ''}</div>${(c[s] || []).length ? (c[s] || []).map((g) => `<div class="cv-e" ${ed ? `data-cved="${s}|${esc(g.id)}"` : ''}><span>${esc(g.text)}</span>${g.measure || g.owner ? `<span class="t2">${esc([g.measure, g.owner].filter(Boolean).join(' · '))}</span>` : ''}</div>`).join('') : `<p class="small muted">${esc(h)}</p>`}</div>`).join('')}</div>
  <div class="card c7"><div class="card-h"><h2>Cascade</h2><p class="hint">${esc((m.secs.find((x) => x[0] === m.top) || [])[1] || '')} → goals → ${esc(q)} OKRs → each executive’s open work.</p></div>
    ${(c[m.top] || []).length ? `<div class="cas-top">${(c[m.top] || []).map((g) => esc(g.text)).join('<br>')}</div>` : `<p class="small muted">Add your ${esc(((m.secs.find((x) => x[0] === m.top) || [])[1] || '').toLowerCase())} on the left.</p>`}
    ${G.length ? G.map((g) => { const L = O.filter((o) => o.goal === g.id); return `<div class="cas-goal"><div class="row"><span class="badge plain">${esc(g.secLabel || '')}</span><b>${esc(g.text)}</b></div>${g.measure ? `<div class="t2">${esc(g.measure)}</div>` : ''}${L.length ? L.map(okrRow).join('') : '<p class="small warn-text" style="margin:6px 0 0 14px">No OKR this quarter supports this goal.</p>'}</div>`; }).join('') : '<div class="empty"><h3>No goals yet</h3><p>Add goals in the highlighted sections of the canvas.</p></div>'}
    ${O.filter((o) => !ids.has(o.goal)).length ? `<div class="cas-orph"><div class="row"><b>OKRs not linked to a goal</b><span class="small muted">Pick the goal each one serves.</span></div>${O.filter((o) => !ids.has(o.goal)).map((o) => `<div class="row" style="gap:8px;margin-top:6px"><span class="badge plain">${esc(o.role)}</span><span style="flex:1">${esc(o.objective)}</span><select data-link="${esc(o.id)}" style="max-width:260px" aria-label="Goal for ${esc(o.id)}" ${ed ? '' : 'disabled'}><option value="">Link to a goal…</option>${G.map((g) => `<option value="${esc(g.id)}">${esc(g.text.slice(0, 60))}</option>`).join('')}</select></div>`).join('')}</div>` : ''}
    ${!O.length ? `<p class="small muted" style="margin-top:10px">No OKRs for ${esc(q)} yet — add them on <a href="#okrs">OKRs</a>.</p>` : ''}</div></div>`;
  SC.mountPicker(el);
  $$('[data-cvadd]', el).forEach((b) => b.onclick = () => entryModal(k, b.dataset.cvadd));
  $$('[data-cved]', el).forEach((b) => b.onclick = () => { const [s, id] = b.dataset.cved.split('|'); entryModal(k, s, (c[s] || []).find((x) => x.id === id)); });
  $$('[data-link]', el).forEach((s) => s.onchange = () => { const o = store.get('okrs', s.dataset.link); if (o && s.value) store.save('okrs', Object.assign({}, o, { goal: s.value })); });
};

/* ================= CEO VIEW ================= */
V.ceo = function (el) {
  const d = store.data, f = SC.finance(store.fin()), pipe = SC.pipelineSummary ? SC.pipelineSummary() : null, ps = SC.peopleSummary(), al = SC.alignment(), c13r = SC.cash13();
  const q = curQ(), O = d.okrs.filter((o) => o.quarter === q && o.status !== 'Dropped'), onT = O.filter((o) => ['On Track', 'Achieved'].includes(SC.okrCalc(o).status)).length;
  const risks = d.risks.filter((x) => x.status !== 'Closed').map((x) => ({ x, s: SC.riskCalc(x).score })).sort((a, b) => b.s - a.s);
  const alerts = SC.execAlerts ? SC.execAlerts() : [];
  const pend = d.recs.filter((r) => (r.decision || 'Pending Review') === 'Pending Review').length;
  const decOver = d.decisions.filter((x) => SC.decCalc(x).status === 'Outcome Review Overdue').length;
  const allItems = d.items.concat(d.roleitems); const sumAll = SC.summary(allItems.map((i) => Object.assign({}, i, { cat: 'All' })), ['All']).All;
  const role = (r) => { const s = SC.summary(d.roleitems.filter((i) => i.cat === r), [r])[r]; const ok = d.okrs.filter((o) => o.role === r && o.quarter === q); const okOn = ok.filter((o) => ['On Track', 'Achieved'].includes(SC.okrCalc(o).status)).length; const rk = d.risks.filter((x) => x.role === r && x.status !== 'Closed' && SC.riskCalc(x).score >= 15).length; return `<tr class="click" data-go="#${r.toLowerCase()}"><td><b style="color:${SC.ROLE_COLOR[r]}">${r}</b><div class="t2">${esc(store.company()[r.toLowerCase()] || 'No owner named')}</div></td><td class="num">${pct(s.pct)}</td><td class="num ${s.overdue ? 'bad-text' : ''}">${s.overdue}</td><td class="num">${ok.length ? okOn + '/' + ok.length : '—'}</td><td class="num ${rk ? 'bad-text' : ''}">${rk}</td><td class="num">${(d.positions || []).filter((p) => p.role === r && p.status !== 'Filled').length}</td></tr>`; };
  el.innerHTML = `<div class="tiles" style="margin-bottom:16px">
    <div class="tile ${f.runway < (SC.num(store.fin().minRunway) || 12) ? 'hot' : ''}"><span class="lab">Runway</span><span class="num">${f.runway === Infinity ? 'Profitable' : f.runway.toFixed(1) + ' mo'}</span><span class="sub">${c13r ? '13-wk low ' + money(c13r.low.close) : 'cash ' + money(store.fin().cash)}</span></div>
    <div class="tile"><span class="lab">Commit ${esc(q)}</span><span class="num">${pipe ? money(pipe.commit + pipe.wonQ) : '—'}</span><span class="sub">${pipe ? 'pipeline ' + money(pipe.pipe) : 'connect a CRM'}</span></div>
    <div class="tile ${O.length && onT / O.length < 0.6 ? 'hot' : ''}"><span class="lab">OKRs on track</span><span class="num">${O.length ? onT + '/' + O.length : '—'}</span><span class="sub">${esc(q)}${al.orphanOkrs ? ' · ' + al.orphanOkrs + ' unlinked' : ''}</span></div>
    <div class="tile"><span class="lab">Execution</span><span class="num">${pct(sumAll.pct)}</span><span class="sub">${sumAll.overdue} overdue of ${sumAll.active}</span></div>
    <div class="tile"><span class="lab">Headcount</span><span class="num">${ps.filled}</span><span class="sub">${ps.open ? '+' + ps.open + ' open or planned' : 'no open roles'}</span></div>
    <div class="tile ${risks.filter((r) => r.s >= 15).length ? 'hot' : ''}"><span class="lab">Severe risks</span><span class="num">${risks.filter((r) => r.s >= 15).length}</span><span class="sub">${risks.length} open</span></div></div>
  <div class="grid">
    <div class="card c7"><div class="card-h"><h2>Executive team</h2><p class="hint">Click a row to open that executive’s plan.</p></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Executive</th><th class="num">Done</th><th class="num">Overdue</th><th class="num">OKRs on track</th><th class="num">Severe risks</th><th class="num">Open roles</th></tr></thead><tbody>${SC.ROLES.map(role).join('')}</tbody></table></div></div>
    <div class="card c5"><div class="card-h"><h2>Needs your attention</h2></div>${alerts.length ? `<div class="ins">${alerts.slice(0, 7).map((a) => `<div class="ins-item ${a.hot ? 'hot' : ''}"><div class="ico">${SC.icon(a.icon || 'warn')}</div><div><p>${esc(a.text)}</p><p class="t2">${esc(a.sub || '')}</p></div>${a.go ? `<a class="btn sm ghost" href="${esc(a.go)}">Open</a>` : ''}</div>`).join('')}</div>` : '<p class="muted small">Nothing urgent.</p>'}</div>
    <div class="card c4"><div class="card-h"><h2>Strategy</h2><a class="btn sm ghost" href="#strategy">Open</a></div><dl class="kv"><dt>Framework</dt><dd>${esc(SC.methodDef('planning').name)}</dd><dt>Goals</dt><dd>${al.goals}</dd><dt>Unlinked OKRs</dt><dd class="${al.orphanOkrs ? 'warn-text' : ''}">${al.orphanOkrs}</dd><dt>Unsupported goals</dt><dd class="${al.emptyGoals ? 'warn-text' : ''}">${al.emptyGoals}</dd></dl></div>
    <div class="card c4"><div class="card-h"><h2>Decisions waiting</h2><a class="btn sm ghost" href="#recommendations">Open</a></div><dl class="kv"><dt>AI recommendations to review</dt><dd>${pend}</dd><dt>Decision reviews overdue</dt><dd class="${decOver ? 'bad-text' : ''}">${decOver}</dd><dt>Board actions open</dt><dd>${(cfgDoc('board').actions || []).filter((a) => !a.done).length}</dd></dl></div>
    <div class="card c4"><div class="card-h"><h2>Top risks</h2><a class="btn sm ghost" href="#risks">Open</a></div>${risks.slice(0, 4).map((r) => `<div class="row" style="margin-bottom:6px"><span class="small" style="flex:1">${esc(r.x.title)}</span>${badge(SC.riskCalc(r.x).level)}</div>`).join('') || '<p class="muted small">No open risks.</p>'}</div></div>
  <div class="row" style="margin-top:16px;gap:8px"><a class="btn primary" href="#board">${SC.icon('layers')}Build the board pack</a><a class="btn" href="#scenarios">Scenarios &amp; cash</a><a class="btn" href="#people">People plan</a><a class="btn" href="#crm">Pipeline</a></div>`;
  el.addEventListener('click', (e) => { const r = e.target.closest('[data-go]'); if (r) location.hash = r.dataset.go; });
};

/* ================= BOARD PACK ================= */
const board = () => cfgDoc('board', { quarter: curQ(), meeting: '', highlights: '', lowlights: '', asks: '', decisions: '', actions: [] });
function packData() {
  const d = store.data, f = SC.finance(store.fin()), fin = store.fin(), q = curQ(), b = board();
  const O = d.okrs.filter((o) => o.quarter === q && o.status !== 'Dropped').map((o) => ({ o, x: SC.okrCalc(o) }));
  const P = cfgDoc('scen').s ? Object.fromEntries(SCN.map(([k]) => [k, SC.scenProject(k)])) : null;
  return { b, q, co: store.company(), f, fin, O, pipe: SC.pipelineSummary ? SC.pipelineSummary() : null, ps: SC.peopleSummary(), P, c13: SC.cash13(), al: SC.alignment(),
    risks: d.risks.filter((x) => x.status !== 'Closed').map((x) => ({ x, c: SC.riskCalc(x) })).sort((a, b2) => b2.c.score - a.c.score).slice(0, 5) };
}
const paras = (t) => String(t || '').split(/\n+/).filter(Boolean);
function packHTML() {
  const D = packData(), b = D.b, name = D.co.name || 'Company';
  const li = (t) => (paras(t).length ? '<ul>' + paras(t).map((p) => '<li>' + esc(p.replace(/^[-•*]\s*/, '')) + '</li>').join('') + '</ul>' : '<p class="m">—</p>');
  const tile = (l, v, s) => `<div class="t"><div class="l">${esc(l)}</div><div class="v">${esc(v)}</div><div class="s">${esc(s || '')}</div></div>`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(name)} — Board pack ${esc(b.quarter)}</title><style>
  body{font:14px/1.5 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#10151f;max-width:900px;margin:32px auto;padding:0 24px}h1{font-size:26px;margin:0}h2{font-size:17px;margin:28px 0 8px;padding-bottom:4px;border-bottom:2px solid #1fa3ff}.sub{color:#5a6577}.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.t{border:1px solid #d9e0ea;border-radius:8px;padding:10px}.l{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#5a6577}.v{font-size:20px;font-weight:700}.s{font-size:12px;color:#5a6577}table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e6ebf2}th{font-size:11px;text-transform:uppercase;color:#5a6577}.n{text-align:right}.m{color:#8a94a6}.two{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media print{body{margin:0}h2{break-after:avoid}}</style></head><body>
  <h1>${esc(name)} · Board pack</h1><p class="sub">${esc(b.quarter)}${b.meeting ? ' · Board meeting ' + esc(SC.fmtDate(b.meeting)) : ''} · Prepared ${esc(SC.fmtDate(SC.todayStr()))} from Sidecar AI</p>
  <h2>1. Summary</h2><div class="two"><div><b>Highlights</b>${li(b.highlights)}</div><div><b>Lowlights</b>${li(b.lowlights)}</div></div>
  <h2>2. Scorecard</h2><div class="tiles">${tile('Runway', D.f.runway === Infinity ? 'Profitable' : D.f.runway.toFixed(1) + ' months', 'cash ' + money(D.fin.cash))}${tile('Monthly revenue', money(D.fin.revenue), 'growth ' + (D.fin.growth ?? '—') + '%/mo')}${tile('Commit ' + D.q, D.pipe ? money(D.pipe.commit + D.pipe.wonQ) : '—', D.pipe ? 'best case ' + money(D.pipe.best + D.pipe.wonQ) : '')}${tile('OKRs on track', D.O.length ? D.O.filter((x) => ['On Track', 'Achieved'].includes(x.x.status)).length + ' of ' + D.O.length : '—', D.q)}${tile('Headcount', String(D.ps.filled), D.ps.open + ' open or planned')}${tile('Win rate', D.pipe && D.pipe.winRate != null ? pct(D.pipe.winRate) : '—', 'closed deals')}</div>
  <h2>3. Financials</h2>${D.P ? `<table><thead><tr><th></th>${SCN.map(([, l]) => `<th class="n">${l}</th>`).join('')}</tr></thead><tbody><tr><td>Cash in 12 months</td>${SCN.map(([k]) => `<td class="n">${money((D.P[k].rows[11] || {}).cash)}</td>`).join('')}</tr><tr><td>Lowest cash</td>${SCN.map(([k]) => `<td class="n">${money(D.P[k].low.v)}</td>`).join('')}</tr><tr><td>Runs out of cash</td>${SCN.map(([k]) => `<td class="n">${D.P[k].zero ? 'Month ' + D.P[k].zero : 'Not in 18 months'}</td>`).join('')}</tr><tr><td>Revenue in month 12</td>${SCN.map(([k]) => `<td class="n">${money((D.P[k].rows[11] || {}).rev)}</td>`).join('')}</tr></tbody></table>` : `<p>Monthly burn ${money(D.f.burn)} · runway ${D.f.runway === Infinity ? 'n/a (profitable)' : D.f.runway.toFixed(1) + ' months'}.</p>`}${D.c13 ? `<p>13-week cash: lowest point ${money(D.c13.low.close)} (week of ${esc(SC.fmtShort(D.c13.low.date))}); ${D.c13.below ? D.c13.below + ' weeks below the ' + money(D.c13.floor) + ' floor.' : 'stays above the floor.'}</p>` : ''}
  <h2>4. Pipeline & forecast</h2>${D.pipe && D.pipe.n ? `<p>Open pipeline ${money(D.pipe.pipe)} across ${D.pipe.open} deals (weighted ${money(D.pipe.weighted)}). ${D.q}: won ${money(D.pipe.wonQ)}, commit ${money(D.pipe.commit)}, best case ${money(D.pipe.best)}.</p>` : '<p class="m">No CRM deals in Sidecar yet.</p>'}
  <h2>5. Strategy & OKRs — ${esc(D.q)}</h2><p class="sub">Framework: ${esc(SC.methodDef('planning').name)} · ${D.al.goals} goals · ${D.al.orphanOkrs} OKRs not linked to a goal</p>${D.O.length ? `<table><thead><tr><th>Exec</th><th>Objective</th><th class="n">Progress</th><th>Status</th></tr></thead><tbody>${D.O.map(({ o, x }) => `<tr><td>${esc(o.role)}</td><td>${esc(o.objective)}</td><td class="n">${pct(x.prog)}</td><td>${esc(x.status)}</td></tr>`).join('')}</tbody></table>` : '<p class="m">No OKRs this quarter.</p>'}
  <h2>6. People</h2><p>${D.ps.filled} people today; ${D.ps.open} roles open or planned (${D.ps.next90} starting within 90 days). Fully loaded payroll ${money(D.ps.payNow)}/yr today, ${money(D.ps.pay12)}/yr in 12 months.</p>
  <h2>7. Top risks</h2>${D.risks.length ? `<table><thead><tr><th>Risk</th><th>Owner</th><th>Level</th><th>Mitigation</th></tr></thead><tbody>${D.risks.map(({ x, c }) => `<tr><td>${esc(x.title)}</td><td>${esc(x.role || '')}</td><td>${esc(c.level)}</td><td>${esc(x.mitigation || '')}</td></tr>`).join('')}</tbody></table>` : '<p class="m">No open risks.</p>'}
  <h2>8. Decisions needed & asks</h2><div class="two"><div><b>Decisions for the board</b>${li(b.decisions)}</div><div><b>Asks</b>${li(b.asks)}</div></div>
  <h2>9. Board action items</h2>${(b.actions || []).length ? `<table><thead><tr><th>Action</th><th>Owner</th><th>Due</th><th>Status</th></tr></thead><tbody>${b.actions.map((a) => `<tr><td>${esc(a.text)}</td><td>${esc(a.owner || '')}</td><td>${a.due ? esc(SC.fmtShort(a.due)) : ''}</td><td>${a.done ? 'Done' : 'Open'}</td></tr>`).join('')}</tbody></table>` : '<p class="m">None.</p>'}
  </body></html>`;
}
function investorText() {
  const D = packData(), name = D.co.name || 'our company', month = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const lines = [`${name} — investor update, ${month}`, '', 'Highlights', ...(paras(D.b.highlights).map((p) => '• ' + p.replace(/^[-•*]\s*/, '')) || []), '', 'Lowlights', ...paras(D.b.lowlights).map((p) => '• ' + p.replace(/^[-•*]\s*/, '')), '', 'Key numbers',
    `• Monthly revenue: ${money(D.fin.revenue)}`, `• Cash: ${money(D.fin.cash)} · runway ${D.f.runway === Infinity ? 'profitable' : D.f.runway.toFixed(1) + ' months'}`];
  if (D.pipe && D.pipe.n) lines.push(`• Pipeline: ${money(D.pipe.pipe)} open · ${D.q} commit ${money(D.pipe.commit + D.pipe.wonQ)}`);
  lines.push(`• Team: ${D.ps.filled} people, ${D.ps.open} open roles`);
  if (D.O.length) lines.push(`• ${D.q} OKRs: ${D.O.filter((x) => ['On Track', 'Achieved'].includes(x.x.status)).length} of ${D.O.length} on track`);
  if (paras(D.b.asks).length) lines.push('', 'How you can help', ...paras(D.b.asks).map((p) => '• ' + p.replace(/^[-•*]\s*/, '')));
  lines.push('', 'Thank you,', store.cfg().signer || store.me || '');
  return lines.join('\n');
}
V.board = function (el) {
  const b = board(), ed = !SC.access || SC.access.canEdit('board'), A = b.actions || [];
  const ta = (k, l, h) => `<div class="field"><label for="bd-${k}">${l}</label><div><textarea id="bd-${k}" data-bd="${k}" rows="4" ${ed ? '' : 'disabled'}>${esc(b[k] || '')}</textarea></div><p class="help">${h}</p></div>`;
  el.innerHTML = `<div class="grid"><div class="card c6"><div class="card-h"><h2>Narrative</h2><p class="hint">The only part you write. Everything else in the pack is pulled live from Sidecar. One point per line.</p></div>
    <div class="field"><label for="bd-quarter">Quarter</label><div><input type="text" id="bd-quarter" data-bd="quarter" value="${esc(b.quarter)}" ${ed ? '' : 'disabled'}></div><p class="help">e.g. 2027-Q1.</p></div>
    <div class="field"><label for="bd-meeting">Board meeting date</label><div><input type="date" id="bd-meeting" data-bd="meeting" value="${esc(b.meeting)}" ${ed ? '' : 'disabled'}></div><p class="help">Shown on the cover; set a reminder from Calendar.</p></div>
    ${ta('highlights', 'Highlights', 'Wins and progress since the last meeting.')}${ta('lowlights', 'Lowlights', 'Misses, surprises and what you’re doing about them. Boards trust candour.')}${ta('decisions', 'Decisions for the board', 'Anything that needs a vote or formal approval.')}${ta('asks', 'Asks', 'Introductions, hires, advice — specific and actionable.')}</div>
  <div class="card c6"><div class="card-h"><h2>Build and send</h2></div>
    <p class="small muted">The pack has nine sections: summary, scorecard, financials and scenarios, pipeline, strategy and OKRs, people, top risks, decisions and asks, and board action items.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin:10px 0 16px"><button class="btn primary" id="bdDl">${SC.icon('brief')}Download board pack</button><button class="btn" id="bdPrev">Preview</button><button class="btn" id="bdInv">Monthly investor update</button></div>
    <div class="card-h" style="padding:0"><h2>Board action items</h2></div>
    ${A.length ? `<div class="tbl-wrap"><table class="stack"><thead><tr><th></th><th>Action</th><th>Owner</th><th>Due</th><th></th></tr></thead><tbody>${A.map((a, i) => `<tr><td><input type="checkbox" data-bdone="${i}" ${a.done ? 'checked' : ''} aria-label="Done" ${ed ? '' : 'disabled'}></td><td class="${a.done ? 'muted' : ''}">${esc(a.text)}</td><td>${esc(a.owner || '')}</td><td class="nowrap">${a.due ? esc(SC.fmtShort(a.due)) : ''}</td><td>${ed ? `<button class="btn sm ghost" data-bdel="${i}" aria-label="Remove">✕</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small muted">No action items yet.</p>'}
    ${ed ? `<div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><input type="text" id="baText" placeholder="Action from the board" style="flex:2;min-width:180px"><input type="text" id="baOwner" placeholder="Owner" list="dl-owners" style="flex:1;min-width:110px"><input type="date" id="baDue" style="width:auto"><button class="btn sm" id="baAdd">${SC.icon('plus')}Add</button></div>${SC.datalists ? SC.datalists() : ''}` : ''}</div></div>`;
  $$('[data-bd]', el).forEach((x) => x.addEventListener('change', () => saveDoc('board', Object.assign(board(), { [x.dataset.bd]: x.value }))));
  $('#bdDl', el).onclick = () => SC.download('board-pack-' + (b.quarter || curQ()) + '.html', packHTML(), 'text/html');
  $('#bdPrev', el).onclick = () => SC.modal(`<h2>Board pack preview</h2><iframe title="Board pack preview" sandbox="" style="width:100%;height:65vh;border:1px solid var(--line);border-radius:10px;background:#fff" srcdoc="${esc(packHTML())}"></iframe><div class="row" style="margin-top:10px"><span class="small muted">Download it to print or save as PDF from your browser.</span><span class="spacer"></span><button class="btn" data-close>Close</button></div>`);
  $('#bdInv', el).onclick = () => { const t = investorText(); const ol = !!SC.mcpCall; SC.modal(`<h2>Monthly investor update</h2><p class="muted small">Built from the narrative and live numbers. Edit before sending — nothing is sent for you.</p><textarea id="ivT" rows="16" style="font-size:13px">${esc(t)}</textarea><p class="small muted" id="ivOut" style="min-height:18px"></p><div class="row" style="margin-top:8px"><button class="btn ghost" data-close>Close</button><span class="spacer"></span><button class="btn" id="ivCopy">${SC.icon('copy')}Copy</button>${ol ? `<button class="btn primary" id="ivOl">${SC.icon('out')}Create Outlook draft</button>` : ''}</div>`, (m) => {
    $('#ivCopy', m).onclick = () => SC.copy($('#ivT', m).value, 'Investor update');
    const o = $('#ivOl', m); if (o) o.onclick = async () => { const out = $('#ivOut', m); out.textContent = 'Creating draft…'; try { const v = $('#ivT', m).value; const p = await SC.mcpCall('Microsoft 365', 'outlook_create_draft', { subject: v.split('\n')[0], body: v.split(/\n{2,}/).map((x) => '<p>' + x.split('\n').map(esc).join('<br>') + '</p>').join(''), bodyType: 'html' }); const url = SC.safeUrl(p && (p.webLink || p.web_link || (p.data && p.data.webLink))); out.innerHTML = 'Draft saved in Outlook — add recipients and send when ready. ' + (url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Open draft</a>` : ''); } catch (e) { out.textContent = 'Couldn’t create the draft (' + ((e && e.message) || 'Outlook not connected') + '). Copy it instead.'; } };
  }); };
  $$('[data-bdone]', el).forEach((c) => c.onchange = () => { const L = A.slice(); L[+c.dataset.bdone] = Object.assign({}, L[+c.dataset.bdone], { done: c.checked }); saveDoc('board', Object.assign(board(), { actions: L })); });
  $$('[data-bdel]', el).forEach((c) => c.onclick = () => { const L = A.slice(); L.splice(+c.dataset.bdel, 1); saveDoc('board', Object.assign(board(), { actions: L })); });
  const add = $('#baAdd', el); if (add) add.onclick = () => { const t = $('#baText', el).value.trim(); if (!t) return; saveDoc('board', Object.assign(board(), { actions: A.concat([{ id: uid('BA'), text: t, owner: $('#baOwner', el).value.trim(), due: $('#baDue', el).value, done: false }]) })); };
};
})(window.SC);
