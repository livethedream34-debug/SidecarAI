/* Sidecar AI — CRM & pipeline: one common deal model for any CRM, BrassWolf CRM built in.
   Deals arrive live through a Claude connector (Pipedrive today), or from any CRM's export with saved field mapping.
   Every deal is qualified with the company's chosen method (MEDDPICC, Strategic Selling, BANT, SPIN, Challenger). */
(function (SC) {
'use strict';
const { esc, $, $$, store, badge } = SC;
const V = SC.views;
const F = (k, label, type, help, extra) => Object.assign({ k, label, type, help }, extra || {});

const DEAL_STAGES = ['Prospect', 'Discovery', 'Qualified', 'Solution / demo', 'Proposal', 'Negotiation', 'Closed won', 'Closed lost'];
const STAGE_P = { Prospect: 0.05, Discovery: 0.1, Qualified: 0.2, 'Solution / demo': 0.35, Proposal: 0.5, Negotiation: 0.7, 'Closed won': 1, 'Closed lost': 0 };
const FCATS = ['Auto', 'Commit', 'Best case', 'Pipeline', 'Omitted'];
/* every CRM Sidecar knows. live = a Claude connector this page can call today. */
const CRMS = [
  { k: 'BrassWolf CRM', live: false, featured: true, how: 'Export deals from BrassWolf CRM (CSV or Excel) and import them here with the BrassWolf preset. Live two-way sync turns on when the BrassWolf CRM connector is added to Claude.', path: 'BrassWolf CRM → Deals → Export' },
  { k: 'Pipedrive', live: true, how: 'Live: pull open deals straight from Pipedrive through your Claude connector.', path: 'Live pull, or Deals → … → Export' },
  { k: 'Salesforce', live: false, how: 'Import an Opportunities report export.', path: 'Reports → Opportunities → Export → Details only' },
  { k: 'HubSpot', live: false, how: 'Import a Deals view export.', path: 'CRM → Deals → Export view' },
  { k: 'Microsoft Dynamics 365', live: false, how: 'Import an Opportunities view export.', path: 'Sales → Opportunities → Export to Excel' },
  { k: 'Zoho CRM', live: false, how: 'Import a Deals module export.', path: 'Setup → Data administration → Export → Deals' },
  { k: 'monday CRM', live: false, how: 'Import a Deals board export.', path: 'Deals board → … → Export to Excel' },
  { k: 'Close', live: false, how: 'Import an Opportunities export.', path: 'Opportunities → Export' },
  { k: 'Freshsales', live: false, how: 'Import a Deals export.', path: 'Deals → Export' },
  { k: 'Other CRM', live: false, how: 'Any CRM that exports deals or opportunities to CSV or Excel. Columns are matched automatically and you can adjust the mapping.', path: 'Your CRM’s deal or opportunity export' }
];
const SOURCES = ['Manual'].concat(CRMS.map((c) => c.k));
SC.DEAL_STAGES = DEAL_STAGES; SC.CRMS = CRMS;
Object.assign(SC.BADGE, { Prospect: 'b-idle', Discovery: 'b-idle', 'Solution / demo': 'b-blue', Negotiation: 'b-warn', 'Closed won': 'b-ok', 'Closed lost': 'b-bad', Commit: 'b-ok', 'Best case': 'b-blue', Pipeline: 'b-idle', Omitted: 'b-na', Closed: 'b-ok' });

SC.FIELDS.deal = [
  F('id', 'ID', 'ro', 'Permanent Sidecar reference.'),
  F('name', 'Deal name', 'text', 'What you’re selling to whom, e.g. “Acme — data platform, year 1”.'),
  F('account', 'Account / company', 'text', 'The buying organisation.'),
  F('contact', 'Main contact', 'text', 'Your day-to-day contact or champion.'),
  F('value', 'Value ($)', 'number', 'Total contract value you expect to book.'),
  F('stage', 'Stage', 'select', 'Where the deal is. Each stage has a default probability you can override below.', { options: DEAL_STAGES }),
  F('probability', 'Probability (%)', 'number', 'Leave blank to use the stage default (Prospect 5% … Negotiation 70%).'),
  F('closeDate', 'Expected close date', 'date', 'Drives which quarter the deal forecasts into.'),
  F('forecast', 'Forecast category', 'select', '<b>Auto</b> sets it from probability: 70%+ Commit, 35%+ Best case, otherwise Pipeline. Override when your judgment differs.', { options: FCATS }),
  F('owner', 'Deal owner', 'text', 'The salesperson accountable for the deal.', { list: 'owners' }),
  F('nextStep', 'Next step', 'text', 'The very next action, with a date — e.g. “Pricing review with CFO 3/14”.'),
  F('source', 'Source system', 'select', 'Which CRM this deal belongs to. Manual means it lives only in Sidecar.', { options: SOURCES }),
  F('crmId', 'CRM record ID', 'text', 'The deal’s ID in the source CRM, so re-imports update instead of duplicating.'),
  F('notes', 'Notes', 'textarea', 'Context, competitors, risks.')
];
const dealCalc = (d) => {
  const v = SC.num(d.value) || 0, pr = SC.num(d.probability), p = pr != null && d.probability !== '' ? pr / 100 : (STAGE_P[d.stage] ?? 0.1);
  const won = d.stage === 'Closed won', lost = d.stage === 'Closed lost';
  const fc = won ? 'Closed' : lost ? 'Omitted' : d.forecast && d.forecast !== 'Auto' ? d.forecast : p >= 0.7 ? 'Commit' : p >= 0.35 ? 'Best case' : 'Pipeline';
  return { value: v, p, weighted: v * p, fc, open: !won && !lost, won, lost };
};
SC.dealCalc = dealCalc;
const qtrOf = (s) => { if (!s) return ''; const d = SC.parseDate(s); return d.getFullYear() + '-Q' + (Math.floor(d.getMonth() / 3) + 1); };
const thisQ = () => qtrOf(SC.todayStr());
SC.pipelineSummary = function () {
  const D = store.data.deals || [], q = thisQ();
  const open = D.filter((d) => dealCalc(d).open), inQ = open.filter((d) => qtrOf(d.closeDate) === q);
  const sum = (L, f) => L.reduce((a, d) => a + f(dealCalc(d), d), 0);
  const wonQ = D.filter((d) => dealCalc(d).won && qtrOf(d.closeDate) === q);
  const closed = D.filter((d) => !dealCalc(d).open), won = closed.filter((d) => dealCalc(d).won);
  return { n: D.length, open: open.length, pipe: sum(open, (c) => c.value), weighted: sum(open, (c) => c.weighted), commit: sum(inQ.filter((d) => dealCalc(d).fc === 'Commit'), (c) => c.value), best: sum(inQ.filter((d) => ['Commit', 'Best case'].includes(dealCalc(d).fc)), (c) => c.value), wonQ: sum(wonQ, (c) => c.value), winRate: closed.length ? won.length / closed.length : null, q };
};

SC.editDeal = (id) => SC.editor({ id, col: 'deals', defs: SC.FIELDS.deal, newTitle: 'New deal', sub: 'CRM & pipeline', titleOf: (r) => r.name,
  blank: () => ({ id: store.nextId('deals', 'D', 3), name: '', account: '', contact: '', value: '', stage: 'Discovery', probability: '', closeDate: '', forecast: 'Auto', owner: store.me || '', nextStep: '', source: 'Manual', crmId: '', notes: '' }),
  calc: () => '', validate: (r) => { if (!r.name) { SC.toast('Give the deal a name.'); return false; } return true; },
  extraFoot: (cur, isNew) => (isNew ? '' : `<button class="btn" data-qual>${SC.icon('dec')}Qualify</button>`),
  mountFoot: (d, read, cur) => { const b = $('[data-qual]', d); if (b) b.onclick = () => { SC.closeDrawer(); SC.qualify(cur.id); }; } });

/* ---------- qualification drawer ---------- */
const LEVELS = [['', 'Not assessed'], ['0', '0 · Unknown'], ['1', '1 · Identified'], ['2', '2 · Validated'], ['3', '3 · Confirmed / strong']];
SC.qualify = function (id) {
  const deal = store.get('deals', id); if (!deal) return;
  const k = SC.method('sales'), m = SC.METHODS.sales.list[k], els = SC.qualEls(k), a = ((deal.qual || {})[k]) || {};
  const name = k === 'meddpicc' ? store.methods().salesVariant : m.name;
  SC.openDrawer({ title: deal.id + ' · ' + deal.name, sub: name + ' qualification',
    body: `<p class="muted small" style="margin:12px 0">Score each element 0–3 and note the evidence. 2 or more counts as validated; anything lower shows as a gap with its next step. Change the method on <a href="#methods">Methodologies</a>.</p><div id="qScore"></div>
    <form id="qForm">${els.map(([e, label, q]) => { const x = a[e] || {}; return `<div class="q-el"><div class="q-h"><b>${esc(label)}</b><select name="${e}.s" aria-label="${esc(label)} score">${LEVELS.map(([v, t]) => `<option value="${v}" ${String(x.s ?? '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div><p class="small muted">${esc(q)}</p><div class="q-two"><textarea name="${e}.ev" rows="2" placeholder="Evidence — what you know and how">${esc(x.ev || '')}</textarea><input type="text" name="${e}.next" placeholder="Next step to strengthen it" value="${esc(x.next || '')}"></div></div>`; }).join('')}</form>`,
    foot: `<button class="btn primary" data-qsave>Save</button>${SC.copilotOn && SC.copilotOn() ? '<button class="btn accent" data-qask>Ask Copilot to review</button>' : ''}<span class="spacer"></span><button class="btn ghost" data-qx>Close</button>`,
    onMount(d) {
      const form = $('#qForm', d);
      const read = () => { const o = {}; els.forEach(([e]) => { o[e] = { s: form.elements[e + '.s'].value, ev: form.elements[e + '.ev'].value.trim(), next: form.elements[e + '.next'].value.trim() }; }); return o; };
      const show = () => { const c = SC.qualCalc(Object.assign({}, deal, { qual: Object.assign({}, deal.qual, { [k]: read() }) }), k); $('#qScore', d).innerHTML = `<div class="q-sum"><span class="num">${Math.round(c.pct * 100)}%</span>${badge(c.rating)}<span class="small muted">${c.scored} of ${c.n} scored${c.gaps.length ? ' · gaps: ' + esc(c.gaps.join(', ')) : ''}</span></div>`; };
      form.addEventListener('change', show); show();
      $('[data-qsave]', d).onclick = () => { const cur = store.get('deals', id) || deal; SC.saveUndo('deals', Object.assign({}, cur, { qual: Object.assign({}, cur.qual || {}, { [k]: read() }) }), deal.id + ' qualification saved.'); SC.closeDrawer(); };
      $('[data-qx]', d).onclick = SC.closeDrawer;
      const ask = $('[data-qask]', d); if (ask) ask.onclick = () => { const r = read(); SC.openCopilot('Review the ' + name + ' qualification for deal ' + deal.id + ' (' + deal.name + ', ' + SC.money(deal.value) + ', stage ' + deal.stage + '). Scores: ' + els.map(([e, l]) => l + ' ' + (r[e].s === '' ? 'not assessed' : r[e].s + '/3') + (r[e].ev ? ' (' + r[e].ev + ')' : '')).join('; ') + '. Tell me the biggest risks and the three questions to ask next.'); };
    } });
};

/* ================= the page ================= */
const ui = { tab: 'pipeline' };
V.crm = function (el) {
  const tabs = [['pipeline', 'Pipeline & forecast'], ['qual', 'Deal qualification'], ['connect', 'Connect a CRM']];
  el.innerHTML = `<div class="seg" role="tablist" style="margin-bottom:16px;flex-wrap:wrap">${tabs.map(([k, l]) => `<button role="tab" data-ctab="${k}" class="${ui.tab === k ? 'on' : ''}" aria-selected="${ui.tab === k}">${l}</button>`).join('')}</div><div id="crmBody"></div>`;
  $$('[data-ctab]', el).forEach((b) => b.onclick = () => { ui.tab = b.dataset.ctab; SC.render(); });
  ({ pipeline, qual: qualTab, connect })[ui.tab]($('#crmBody', el));
};
function pipeline(el) {
  const D = store.data.deals || [], s = SC.pipelineSummary();
  const byStage = DEAL_STAGES.filter((x) => !x.startsWith('Closed')).map((st) => ({ label: st, v: D.filter((d) => d.stage === st).reduce((a, d) => a + dealCalc(d).value, 0) }));
  el.innerHTML = `<div class="tiles" style="margin-bottom:16px">
    <div class="tile"><span class="lab">Open pipeline</span><span class="num">${SC.money(s.pipe, 1)}</span><span class="sub">${SC.plural(s.open, 'deal')} · weighted ${SC.money(s.weighted, 1)}</span></div>
    <div class="tile"><span class="lab">Commit ${esc(s.q)}</span><span class="num">${SC.money(s.commit, 1)}</span><span class="sub">+ won ${SC.money(s.wonQ, 1)}</span></div>
    <div class="tile"><span class="lab">Best case ${esc(s.q)}</span><span class="num">${SC.money(s.best, 1)}</span><span class="sub">commit + best case</span></div>
    <div class="tile"><span class="lab">Win rate</span><span class="num">${s.winRate == null ? '—' : Math.round(s.winRate * 100) + '%'}</span><span class="sub">of closed deals</span></div></div>
  ${D.length ? `<div class="grid" style="margin-bottom:16px"><div class="card c6"><div class="card-h"><h2>Open pipeline by stage</h2></div>${SC.charts.hbars(byStage, (v) => SC.money(v, 1))}</div>
  <div class="card c6"><div class="card-h"><h2>Forecast by quarter</h2><p class="hint">Open deals by expected close quarter and forecast category.</p></div>${fcTable(D)}</div></div>` : ''}
  <div id="dealList"></div>`;
  SC.page($('#dealList', el), { key: 'deals', title: 'Deals', addLabel: 'Add deal', rows: D.slice().sort((a, b) => (a.closeDate || '9999').localeCompare(b.closeDate || '9999')),
    hint: 'One list for every CRM. Click a deal to edit it; use Qualify to score it with your company’s method.',
    actions: `<a class="btn ghost" href="#crm" data-goto="connect">${SC.icon('plug')}Import or sync</a><button class="btn ghost" id="dlCsv">Export CSV</button>`,
    cols: [{ h: 'Deal', v: (d) => `<div class="t1">${esc(d.name)}</div><div class="t2">${esc(d.account || '')}${d.nextStep ? ' · Next: ' + esc(d.nextStep) : ''}</div>${SC.assignChip ? SC.assignChip(d) : ''}` }, { h: 'Stage', v: (d) => badge(d.stage) }, { h: 'Value', cls: 'num', v: (d) => SC.money(d.value) }, { h: 'Close', cls: 'nowrap', v: (d) => (d.closeDate ? esc(SC.fmtShort(d.closeDate)) : '—') }, { h: 'Forecast', v: (d) => badge(dealCalc(d).fc) }, { h: 'Qualification', v: (d) => { const c = SC.qualCalc(d); return c.scored ? `${Math.round(c.pct * 100)}% ${badge(c.rating)}` : `<button class="btn sm ghost" data-q="${esc(d.id)}">Qualify</button>`; } }, { h: 'Owner', v: (d) => esc(d.owner || '—') }, { h: 'Source', v: (d) => `<span class="small">${esc(d.source || 'Manual')}</span>` }],
    emptyTitle: 'No deals yet', emptyText: 'Add a deal, pull from Pipedrive, or import from BrassWolf CRM or any other CRM on the Connect tab.', edit: SC.editDeal });
  el.addEventListener('click', (e) => { const q = e.target.closest('[data-q]'); if (q) { e.stopPropagation(); SC.qualify(q.dataset.q); return; } const g = e.target.closest('[data-goto]'); if (g) { e.preventDefault(); ui.tab = g.dataset.goto; SC.render(); } }, true);
  $('#dlCsv', el).onclick = () => exportCsv();
}
function fcTable(D) {
  const open = D.filter((d) => dealCalc(d).open && d.closeDate); const qs = [...new Set(open.map((d) => qtrOf(d.closeDate)))].sort().slice(0, 4);
  if (!qs.length) return '<p class="muted small">Add expected close dates to see the forecast.</p>';
  const cats = ['Commit', 'Best case', 'Pipeline'];
  return `<div class="tbl-wrap"><table><thead><tr><th>Quarter</th>${cats.map((c) => `<th class="num">${c}</th>`).join('')}<th class="num">Weighted</th></tr></thead><tbody>${qs.map((q) => { const L = open.filter((d) => qtrOf(d.closeDate) === q); return `<tr><td>${esc(q)}</td>${cats.map((c) => `<td class="num">${SC.money(L.filter((d) => dealCalc(d).fc === c).reduce((a, d) => a + dealCalc(d).value, 0), 1)}</td>`).join('')}<td class="num">${SC.money(L.reduce((a, d) => a + dealCalc(d).weighted, 0), 1)}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function qualTab(el) {
  const k = SC.method('sales'), els = SC.qualEls(k), D = (store.data.deals || []).filter((d) => dealCalc(d).open);
  const sc = D.map((d) => ({ d, c: SC.qualCalc(d, k) }));
  const strong = sc.filter((x) => x.c.rating === 'Strong').length, risk = sc.filter((x) => x.c.rating === 'At risk').length, none = sc.filter((x) => !x.c.scored).length;
  const dot = (d, e) => { const v = ((((d.qual || {})[k]) || {})[e] || {}).s; return `<span class="qdot q${v === '' || v == null ? 'n' : v}" title="${v === '' || v == null ? 'Not assessed' : v + ' of 3'}">${v === '' || v == null ? '·' : v}</span>`; };
  el.innerHTML = `<div class="card" style="margin-bottom:16px"><div class="row" style="flex-wrap:wrap;gap:12px">${SC.methodPicker('sales', 'crm')}</div></div>
  <div class="tiles" style="margin-bottom:16px"><div class="tile"><span class="lab">Strong</span><span class="num">${strong}</span><span class="sub">75%+ qualified</span></div><div class="tile ${risk ? 'hot' : ''}"><span class="lab">At risk</span><span class="num">${risk}</span><span class="sub">under 50%</span></div><div class="tile"><span class="lab">Not scored</span><span class="num">${none}</span><span class="sub">open deals</span></div></div>
  <div class="card"><div class="card-h"><h2>Qualification board</h2><p class="hint">0 unknown · 1 identified · 2 validated · 3 confirmed. Click a deal to score it.</p></div>
  ${D.length ? `<div class="tbl-wrap"><table class="stack"><thead><tr><th>Deal</th>${els.map(([, l]) => `<th class="qh" title="${esc(l)}">${esc(l.split(/[\s—(]/)[0])}</th>`).join('')}<th>Score</th><th>Biggest gap</th></tr></thead><tbody>${sc.sort((a, b) => b.d.value - a.d.value).map(({ d, c }) => `<tr class="click" data-qd="${esc(d.id)}"><td><div class="t1">${esc(d.name)}</div><div class="t2">${esc(d.stage)} · ${SC.money(d.value)}</div></td>${els.map(([e]) => `<td>${dot(d, e)}</td>`).join('')}<td class="nowrap">${c.scored ? Math.round(c.pct * 100) + '% ' : ''}${badge(c.rating)}</td><td class="small">${esc(c.gaps[0] || '—')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><h3>No open deals</h3><p>Add or import deals first.</p></div>'}</div>`;
  SC.mountPicker(el);
  el.addEventListener('click', (e) => { const r = e.target.closest('[data-qd]'); if (r) SC.qualify(r.dataset.qd); });
}
const crmCfg = () => store.data.config.find((c) => c.id === 'crm') || { id: 'crm', last: {} };
function connect(el) {
  const last = crmCfg().last || {};
  const counts = {}; (store.data.deals || []).forEach((d) => { counts[d.source || 'Manual'] = (counts[d.source || 'Manual'] || 0) + 1; });
  el.innerHTML = `<p class="lede">Every CRM feeds one deal list with the same fields, so the forecast, the CEO view, the board pack and Copilot work the same whichever CRM a team uses. Credentials never live in Sidecar.</p>
  <div class="crm-grid">${CRMS.map((c) => `<div class="card crm-card ${c.featured ? 'feat' : ''}"><div class="row"><b>${esc(c.k)}</b><span class="spacer"></span>${c.live ? '<span class="badge b-ok">Live connector</span>' : c.featured ? '<span class="badge b-blue">Built in · import</span>' : '<span class="badge plain">File import</span>'}</div>
    <p class="small muted">${esc(c.how)}</p><p class="small"><span class="muted">Export from:</span> ${esc(c.path)}</p>
    <p class="small muted">${counts[c.k] ? SC.plural(counts[c.k], 'deal') + ' in Sidecar' : 'No deals yet'}${last[c.k] ? ' · last sync ' + esc(new Date(last[c.k]).toLocaleString()) : ''}</p>
    <div class="row" style="gap:6px;flex-wrap:wrap">${c.live ? `<button class="btn sm primary" data-pull="${esc(c.k)}">Pull open deals</button>` : ''}<button class="btn sm ${c.live ? 'ghost' : 'primary'}" data-imp="${esc(c.k)}">Import file</button>${c.featured ? '<button class="btn sm ghost" id="bwSpec">Field spec for BrassWolf</button>' : ''}</div></div>`).join('')}</div>
  <div class="card" style="margin-top:16px"><div class="card-h"><h2>Common deal fields</h2><p class="hint">What every CRM maps into. Re-importing updates deals by source and CRM record ID, so nothing duplicates.</p></div>
  <div class="tbl-wrap"><table class="stack"><thead><tr><th>Field</th><th>Meaning</th></tr></thead><tbody>${SC.FIELDS.deal.filter((f) => f.k !== 'id').map((f) => `<tr><td><code>${f.k}</code> · ${esc(f.label)}</td><td class="small">${f.help}</td></tr>`).join('')}</tbody></table></div>
  <div class="row" style="margin-top:10px;gap:8px"><button class="btn ghost" id="cxCsv">Export all deals (CSV)</button><button class="btn ghost" id="cxJson">Export all deals (JSON)</button><span class="small muted">Load these back into any CRM, or hand them to a data team.</span></div></div>`;
  $$('[data-imp]', el).forEach((b) => b.onclick = () => { if (SC.crmImport) SC.crmImport(b.dataset.imp); });
  $$('[data-pull]', el).forEach((b) => b.onclick = () => pullPipedrive(b));
  const bw = $('#bwSpec', el); if (bw) bw.onclick = () => SC.download('sidecar-deal-spec-for-brasswolf-crm.json', JSON.stringify(spec(), null, 2), 'application/json');
  $('#cxCsv', el).onclick = () => exportCsv(); $('#cxJson', el).onclick = () => SC.download('sidecar-deals.json', JSON.stringify((store.data.deals || []).map(plain), null, 2), 'application/json');
}
const plain = (d) => { const o = {}; SC.FIELDS.deal.forEach((f) => { o[f.k] = d[f.k] ?? ''; }); const c = dealCalc(d); o.forecastResolved = c.fc; o.weightedValue = Math.round(c.weighted); return o; };
function exportCsv() { const D = store.data.deals || []; if (!D.length) { SC.toast('No deals to export yet.'); return; } SC.download('sidecar-deals.csv', SC.csv(D.map(plain)), 'text/csv'); }
function spec() {
  return { title: 'Sidecar AI common deal model', version: 1, purpose: 'Field-by-field contract for connecting BrassWolf CRM (or any CRM) to Sidecar. A connector or export that produces these fields works with no further mapping.', upsertKey: ['source', 'crmId'],
    stages: DEAL_STAGES, forecastCategories: FCATS, fields: SC.FIELDS.deal.filter((f) => f.k !== 'id').map((f) => ({ name: f.k, label: f.label, type: f.type === 'number' ? 'number' : f.type === 'date' ? 'date (YYYY-MM-DD)' : f.type === 'select' ? 'enum' : 'string', options: f.options || undefined, meaning: f.help.replace(/<[^>]+>/g, '') })),
    connectorNotes: 'For live two-way sync, BrassWolf CRM can expose an MCP server (the open standard Claude connectors use) with tools to list deals (filter by status and updated-since, paginated) and to update a deal’s stage, next step and notes. Once that connector is added to Claude, Sidecar declares it the same way it uses Pipedrive today.' };
}
async function pullPipedrive(btn) {
  btn.disabled = true; btn.textContent = 'Pulling…';
  try {
    let all = [], cursor; for (let i = 0; i < 5; i++) {
      const input = { status: ['open'], limit: 500, sort_by: 'update_time', sort_direction: 'desc' }; if (cursor) input.cursor = cursor;
      const p = await SC.mcpCall('Pipedrive', 'getDeals', input);
      const data = p && Array.isArray(p.data) ? p.data : Array.isArray(p) ? p : [];
      all = all.concat(data); cursor = p && p.additional_data && p.additional_data.next_cursor; if (!cursor) break;
    }
    const recs = upsert('Pipedrive', all.map((x) => ({ crmId: String(x.id), name: String(x.title || ''), value: SC.num(x.value) || 0, probability: SC.num(x.probability) ?? '', closeDate: String(x.expected_close_date || '').slice(0, 10), account: String((x.org_name || (x.org_id && x.org_id.name) || '')), owner: String(x.owner_name || ''), stage: '' })));
    if (recs.length) await SC.withProgress({ deals: recs }); SC.toast(SC.plural(recs.length, 'deal') + ' pulled from Pipedrive.');
  } catch (e) { SC.toast((e && e.message) || 'Pipedrive isn’t reachable from here. Open this page inside Claude with the Pipedrive connector, or import an export file.'); }
  btn.disabled = false; btn.textContent = 'Pull open deals';
}
/* merge incoming rows (common model) into deals by source + crmId, or name + account */
function upsert(source, rows) {
  const out = [], D = store.data.deals || []; let n = D.reduce((a, d) => Math.max(a, +(String(d.id).match(/\d+$/) || [0])[0]), 0);
  rows.forEach((r) => {
    if (!r.name) return;
    const ex = D.find((d) => d.source === source && r.crmId && d.crmId === r.crmId) || D.find((d) => d.source === source && d.name === r.name && (d.account || '') === (r.account || ''));
    const base = ex || { id: 'D-' + String(++n).padStart(3, '0'), stage: 'Discovery', forecast: 'Auto', owner: '', contact: '', nextStep: '', notes: '', probability: '' };
    const o = Object.assign({}, base, Object.fromEntries(Object.entries(r).filter(([, v]) => v !== '' && v != null)), { source });
    o.stage = stageOf(o.stage || base.stage); out.push(o);
  });
  const c = Object.assign({}, crmCfg()); c.last = Object.assign({}, c.last || {}, { [source]: SC.nowISO() }); store.save('config', c);
  return out;
}
const norm = (s) => String(s || '').toLowerCase().trim();
function stageOf(v) { const s = norm(v); const hit = DEAL_STAGES.find((x) => norm(x) === s); if (hit) return hit; if (/won|closed.?won|booked/.test(s)) return 'Closed won'; if (/lost|closed.?lost|dead/.test(s)) return 'Closed lost'; if (/negot|contract|commit/.test(s)) return 'Negotiation'; if (/propos|quote|pricing/.test(s)) return 'Proposal'; if (/demo|solution|present|evaluat/.test(s)) return 'Solution / demo'; if (/qualif|sql/.test(s)) return 'Qualified'; if (/discover|meeting|needs/.test(s)) return 'Discovery'; if (/lead|prospect|new/.test(s)) return 'Prospect'; return 'Discovery'; }
SC.dealStageOf = stageOf; SC.dealUpsert = upsert;
})(window.SC);
