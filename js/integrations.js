/* Integrations hub: live Claude connectors (Pipedrive, Microsoft 365, Slack), universal CSV/Excel importer with field mapping, integration catalog, API & data contract */
(function (SC) {
'use strict';
const { esc, $, $$, badge, opts, store } = SC;
const V = SC.views;

/* ---------- connector access (viewer's own claude.ai connectors; drafts only, never auto-send) ---------- */
let mcpP = null;
const mcp = () => mcpP || (mcpP = (window.claude && typeof window.claude.use === 'function' ? window.claude.use('mcp') : Promise.resolve(null)).catch(() => null));
function payloadOf(r) {
  let p = r && r.payload;
  if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { /* keep text */ } }
  if (p == null && r && Array.isArray(r.content)) { const t = r.content.find((c) => c.type === 'text'); if (t) { try { p = JSON.parse(t.text); } catch (e) { p = t.text; } } }
  return p;
}
const errText = (e) => { const c = e && (e.code || ''); if (/not_granted|denied|consent|authoriz/i.test(c + (e && e.message))) return 'Permission was not granted for this connector.'; if (/server_not_connected|not_connected/i.test(c)) return 'This connector is not connected in your Claude settings.'; if (/rate/i.test(c)) return 'Rate limited — try again in a minute.'; return (e && (e.message || c)) || 'The connector call failed.'; };
SC.mcpCall = async function (server, tool, input) { const m = await mcp(); if (!m) throw { code: 'unavailable', message: 'Live connectors are available when this page is opened inside Claude.' }; return payloadOf(await m.callTool(server, tool, input)); };

const live = { deals: null, fetchedAt: null, busy: false, channels: null };

/* ================= INTEGRATIONS HUB ================= */
V.integrations = function (el) {
  const d = store.data, ui = SC.ui; ui.intTab = ui.intTab || 'live';
  const tabs = [['live', 'Live connections'], ['import', 'Import & field mapping'], ['catalog', 'Systems catalog'], ['methods', 'How to connect']];
  el.innerHTML = `<div class="seg" role="tablist" style="margin-bottom:16px;flex-wrap:wrap">${tabs.map(([k, l]) => `<button role="tab" data-tab="${k}" class="${ui.intTab === k ? 'on' : ''}" aria-selected="${ui.intTab === k}">${l}</button>`).join('')}<a class="btn sm ghost" href="#api" style="margin-left:8px">API &amp; data contract →</a></div><div id="intBody"></div>`;
  $$('[data-tab]', el).forEach((b) => b.onclick = () => { ui.intTab = b.dataset.tab; SC.render(); });
  const body = $('#intBody', el);
  ({ live: liveTab, import: importTab, catalog: catalogTab, methods: methodsTab })[ui.intTab](body, d);
};

/* ---------- live tab ---------- */
function liveTab(el) {
  const deals = live.deals;
  el.innerHTML = `<div class="grid">
  <div class="card c12"><div class="card-h"><h2>Pipedrive CRM — live</h2><span id="mcpState" class="badge plain">Checking…</span><p class="hint">Reads open deals through your own Pipedrive connector in Claude. Nothing is written to Pipedrive. Choose what to do with the deals here.</p></div>
    <div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn primary" id="pdPull">${live.busy ? 'Pulling…' : deals ? 'Refresh open deals' : 'Pull open deals'}</button>${deals ? `<button class="btn" id="pdOpps">Import selected as opportunities</button><button class="btn" id="pdPipe">Set Benchmark pipeline to ${SC.money(sumVal(deals), 1)}</button><button class="btn" id="pdEv">Log pipeline as evidence</button>` : ''}<span class="spacer"></span>${live.fetchedAt ? `<span class="small muted">Fetched ${esc(new Date(live.fetchedAt).toLocaleTimeString())}</span>` : ''}</div>
    <div id="pdOut" style="margin-top:12px">${deals ? dealTable(deals) : '<p class="muted small">Pull deals to preview them here. Values stay in this page until you import them.</p>'}</div></div>
  <div class="card c6"><div class="card-h"><h2>Outlook — draft the Monday brief</h2><p class="hint">Creates a <b>draft</b> in your Outlook Drafts folder via Microsoft 365. You review and send it yourself.</p></div>
    <div class="field"><label for="olTo">To (optional)</label><div class="ctl"><input type="text" id="olTo" placeholder="name@company.com, name2@company.com"></div><p class="help">Comma-separated addresses. Leave blank to fill in Outlook.</p></div>
    <div class="row"><button class="btn primary" id="olDraft">Create Outlook draft</button><a class="btn ghost" href="#brief">Edit brief first</a></div><p class="small muted" id="olOut" style="margin-top:8px"></p></div>
  <div class="card c6"><div class="card-h"><h2>Slack — draft an update</h2><p class="hint">Saves a <b>draft</b> in a channel (Slack “Drafts &amp; sent”). Nothing posts until you send it in Slack.</p></div>
    <div class="field"><label for="slQ">Find channel</label><div class="ctl row" style="gap:6px"><input type="text" id="slQ" placeholder="e.g. leadership"><button class="btn" id="slFind">Search</button></div><p class="help">Searches channel names and descriptions through your Slack connector.</p></div>
    <div class="field"><label for="slCh">Channel</label><div class="ctl"><select id="slCh">${live.channels ? live.channels.map((c) => `<option value="${esc(c.id)}">#${esc(c.name)}</option>`).join('') : '<option value="">Search first</option>'}</select></div><p class="help">Check the channel’s purpose before drafting.</p></div>
    <div class="field"><label for="slMsg">What to draft</label><div class="ctl"><select id="slMsg"><option value="brief">Monday brief summary</option><option value="exec">Executive alerts</option><option value="pipe">Capture pipeline snapshot</option></select></div><p class="help">Markdown summary built from this workspace.</p></div>
    <button class="btn primary" id="slDraft">Create Slack draft</button><p class="small muted" id="slOut" style="margin-top:8px"></p></div>
  <div class="card c12"><div class="card-h"><h2>Other systems</h2><p class="hint">Salesforce, HubSpot, SAM.gov, GovWin, USAspending, QuickBooks and the rest connect through file exports, a Claude connector or an automation tool — see <b>Import &amp; field mapping</b> and <b>How to connect</b>. Ask Copilot to walk you through any of them.</p></div>
    <div class="chips">${['Salesforce', 'HubSpot', 'SAM.gov', 'GovWin IQ', 'USAspending', 'QuickBooks', 'Deltek Costpoint', 'Jira'].map((n) => `<button class="chip" data-howto="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>
  </div>`;
  mcp().then((m) => { const s = $('#mcpState'); if (!s) return; s.textContent = m ? 'Connectors available' : 'Open inside Claude to use live connectors'; s.className = 'badge ' + (m ? 'b-ok' : 'b-idle'); });
  $('#pdPull', el).onclick = pullDeals;
  const b1 = $('#pdOpps', el); if (b1) b1.onclick = importDeals;
  const b2 = $('#pdPipe', el); if (b2) b2.onclick = () => { const v = sumVal(live.deals); const prev = Object.assign({}, store.cfg()); store.saveCfg({ pipeline: v }); stamp('Pipedrive'); SC.toast('Benchmark pipeline set to ' + SC.money(v) + '.', () => store.save('config', prev, { noStamp: true })); };
  const b3 = $('#pdEv', el); if (b3) b3.onclick = () => { const v = sumVal(live.deals); const r = { id: store.nextId('evidence', 'E'), date: SC.todayStr(), sourceType: 'CRM', sourceName: 'Pipedrive', category: 'Sales', recordType: 'Metric', ref: 'Pipedrive open deals ' + SC.todayStr(), metric: 'Open pipeline value', cur: v, prior: '', unit: '$', narrative: live.deals.length + ' open deals totalling ' + SC.money(v) + ' pulled live from Pipedrive.', owner: store.me || '', reviewStatus: 'Unreviewed', dueDate: SC.addDays(SC.todayStr(), 3) }; SC.saveUndo('evidence', r, 'Logged ' + r.id + ' from Pipedrive.'); stamp('Pipedrive'); };
  $('#olDraft', el).onclick = outlookDraft;
  $('#slFind', el).onclick = slackFind;
  $('#slDraft', el).onclick = slackDraft;
  $$('[data-howto]', el).forEach((b) => b.onclick = () => SC.openCopilot('Walk me step by step through connecting ' + b.dataset.howto + ' to this Sidecar workspace: which export or connector to use, which fields map to which Sidecar areas, and how often to sync.'));
  const all = $('#pdAll', el); if (all) all.onchange = () => $$('[data-deal]', el).forEach((c) => { c.checked = all.checked; });
}
const sumVal = (L) => (L || []).reduce((a, x) => a + (SC.num(x.value) || 0), 0);
function dealTable(L) {
  if (!L.length) return '<div class="empty"><h3>No open deals</h3><p>Your Pipedrive returned no open deals.</p></div>';
  return `<div class="tbl-wrap" style="max-height:360px;overflow:auto"><table class="stack"><thead><tr><th><input type="checkbox" id="pdAll" checked aria-label="Select all"></th><th>Deal</th><th class="num">Value</th><th>Expected close</th><th>Stage ID</th><th>Probability</th><th>Already imported</th></tr></thead><tbody>${L.map((x) => `<tr><td><input type="checkbox" data-deal="${esc(x.id)}" checked aria-label="Select ${esc(x.title)}"></td><td><b>${esc(x.title || 'Untitled')}</b></td><td class="num">${esc(SC.money(x.value))} ${esc(x.currency || '')}</td><td>${esc(x.expected_close_date ? SC.fmtDate(x.expected_close_date) : '—')}</td><td>${esc(x.stage_id ?? '')}</td><td>${x.probability != null ? esc(x.probability) + '%' : '—'}</td><td>${store.data.opps.some((o) => o.extId === 'pipedrive:' + x.id) ? badge('Yes') : badge('No')}</td></tr>`).join('')}</tbody></table></div><p class="small muted" style="margin-top:6px">${SC.plural(L.length, 'open deal')} · ${SC.money(sumVal(L))}</p>`;
}
async function pullDeals() {
  if (live.busy) return; live.busy = true; SC.render();
  try {
    let all = [], cursor; for (let i = 0; i < 5; i++) {
      const input = { status: ['open'], limit: 500, sort_by: 'update_time', sort_direction: 'desc' }; if (cursor) input.cursor = cursor;
      const p = await SC.mcpCall('Pipedrive', 'getDeals', input);
      const data = p && Array.isArray(p.data) ? p.data : Array.isArray(p) ? p : [];
      all = all.concat(data); cursor = p && p.additional_data && p.additional_data.next_cursor; if (!cursor) break;
    }
    live.deals = all.map((x) => ({ id: x.id, title: String(x.title || ''), value: SC.num(x.value) || 0, currency: String(x.currency || ''), expected_close_date: String(x.expected_close_date || ''), stage_id: x.stage_id, probability: SC.num(x.probability) }));
    live.fetchedAt = Date.now(); stamp('Pipedrive');
  } catch (e) { SC.toast(errText(e)); }
  live.busy = false; SC.render();
}
function importDeals() {
  const ids = $$('[data-deal]').filter((c) => c.checked).map((c) => String(c.dataset.deal));
  const L = live.deals.filter((x) => ids.includes(String(x.id)));
  if (!L.length) { SC.toast('Select at least one deal.'); return; }
  const out = []; let n = 0;
  L.forEach((x) => {
    const ex = store.data.opps.find((o) => o.extId === 'pipedrive:' + x.id);
    const base = ex || { id: 'OP-' + String(maxNum('opps', 'OP') + (++n)).padStart(3, '0'), stage: 'Qualified', setAside: 'Commercial (non-federal)', vehicle: 'Commercial contract', ctype: 'Other', role: 'Direct (commercial)', owner: '', agency: '', notes: 'Imported from Pipedrive deal ' + x.id + '.' };
    out.push(Object.assign({}, base, { extId: 'pipedrive:' + x.id, name: x.title, value: x.value, pwin: x.probability != null ? x.probability : (base.pwin ?? ''), awardDate: x.expected_close_date ? x.expected_close_date.slice(0, 10) : (base.awardDate || '') }));
  });
  SC.withProgress({ opps: out }); stamp('Pipedrive');
  SC.toast(SC.plural(out.length, 'deal') + ' synced to the capture pipeline. Re-importing updates them instead of duplicating.');
}
const maxNum = (col, pre) => { let m = 0; store.data[col].forEach((x) => { const r = new RegExp('^' + pre + '-(\\d+)$').exec(x.id); if (r) m = Math.max(m, +r[1]); }); return m; };
function stamp(name) { const it = store.data.integrations.find((i) => i.name.toLowerCase().startsWith(name.toLowerCase())); if (it) store.save('integrations', Object.assign({}, it, { lastSync: SC.todayStr(), status: it.status === 'Not connected' || it.status === 'Planned' ? (/claude/i.test(it.method) ? 'Connected via Claude' : 'File sync') : it.status })); }

function briefParts() {
  const e = SC.briefText().email || ''; const lines = e.split('\n');
  const subj = (lines.find((l) => l.startsWith('Subject: ')) || '').slice(9) || 'Monday Growth Brief';
  const bi = lines.findIndex((l) => l.trim() === ''); let body = lines.slice(bi + 1).join('\n');
  const al = SC.execAlerts(); if (al.length) body += '\n\nExecutive Operations\n' + al.slice(0, 6).map((a) => '- ' + a.text).join('\n');
  return { subj, body };
}
function briefHTML() { return briefParts().body.split(/\n{2,}/).map((p) => '<p>' + p.split('\n').map(esc).join('<br>') + '</p>').join(''); }
function briefPlain() { return briefParts().body; }
async function outlookDraft() {
  const out = $('#olOut'); const to = ($('#olTo').value || '').split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean);
  const bad = to.filter((a) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a)); if (bad.length) { out.textContent = 'Check these addresses: ' + bad.join(', '); return; }
  const subject = briefParts().subj;
  out.textContent = 'Creating draft…';
  try {
    const input = { subject, body: briefHTML(), bodyType: 'html' }; if (to.length) input.to = to;
    const p = await SC.mcpCall('Microsoft 365', 'outlook_create_draft', input);
    const url = SC.safeUrl(p && (p.webLink || p.web_link || (p.data && p.data.webLink)));
    out.innerHTML = 'Draft created in Outlook. ' + (url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Open draft</a>` : 'Find it in your Drafts folder.'); stamp('Microsoft 365');
  } catch (e) { out.textContent = errText(e); }
}
async function slackFind() {
  const q = ($('#slQ').value || '').trim(); const out = $('#slOut'); if (!q) { out.textContent = 'Type part of a channel name.'; return; }
  out.textContent = 'Searching…';
  try {
    const p = await SC.mcpCall('Slack', 'slack_search_channels', { keywords: q.split(/\s+/).slice(0, 3), natural_language_query: 'channel for ' + q, limit: 20, response_format: 'concise' });
    let list = [];
    const arr = p && (p.channels || p.results || p.data || (Array.isArray(p) ? p : null));
    if (Array.isArray(arr)) list = arr.map((c) => ({ id: String(c.id || c.channel_id || ''), name: String(c.name || c.channel_name || c.id || '') })).filter((c) => c.id);
    else if (typeof p === 'string') { const re = /#?([a-z0-9][\w-]*)\s*\(?\b(?:ID:?\s*)?(C[A-Z0-9]{6,})\b/gi; let m; while ((m = re.exec(p))) list.push({ id: m[2], name: m[1] }); }
    live.channels = list; out.textContent = list.length ? SC.plural(list.length, 'channel') + ' found.' : 'No channels found — try a shorter word.';
    const sel = $('#slCh'); sel.innerHTML = list.length ? list.map((c) => `<option value="${esc(c.id)}">#${esc(c.name)}</option>`).join('') : '<option value="">No matches</option>';
  } catch (e) { out.textContent = errText(e); }
}
function slackText(kind) {
  if (kind === 'exec') return '*Executive alerts — ' + SC.fmtDate(SC.todayStr()) + '*\n' + (SC.execAlerts().map((a) => '• ' + a.text + (a.sub ? ' — _' + a.sub + '_' : '')).join('\n') || 'All clear.');
  if (kind === 'pipe') { const o = store.data.opps.map((x) => Object.assign({ x }, SC.oppCalc(x))).filter((c) => c.open).sort((a, b) => b.weighted - a.weighted); return '*Capture pipeline — ' + SC.fmtDate(SC.todayStr()) + '*\nOpen: ' + SC.money(o.reduce((a, c) => a + c.value, 0), 1) + ' · Weighted: ' + SC.money(o.reduce((a, c) => a + c.weighted, 0), 1) + '\n' + o.slice(0, 8).map((c) => '• ' + c.x.name + ' (' + (c.x.agency || '—') + ') — ' + c.x.stage + ', ' + SC.money(c.value, 1) + ', gate ' + c.rec).join('\n'); }
  return briefPlain().slice(0, 3800);
}
async function slackDraft() {
  const out = $('#slOut'), ch = $('#slCh').value; if (!ch) { out.textContent = 'Search for and pick a channel first.'; return; }
  out.textContent = 'Creating draft…';
  try { const p = await SC.mcpCall('Slack', 'slack_send_message_draft', { channel_id: ch, message: slackText($('#slMsg').value) }); const url = SC.safeUrl(p && (p.channel_link || p.link)); out.innerHTML = 'Draft saved in Slack. ' + (url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Open channel</a>` : ''); stamp('Slack'); }
  catch (e) { out.textContent = /attached_draft_exists/.test((e && (e.message || e.code)) || '') ? 'A draft already exists in that channel — send or delete it in Slack first.' : errText(e); }
}

/* ---------- universal importer ---------- */
const TARGETS = {
  deals: { label: 'CRM deals (CRM & pipeline)', prefix: 'D', w: 3, fields: { name: ['deal name', 'opportunity name', 'deal - title', 'deal title', 'title', 'name', 'topic', 'opportunity'], account: ['account name', 'company', 'company name', 'organization', 'deal - organization', 'organization name', 'account', 'customer', 'potential customer'], contact: ['contact', 'contact name', 'primary contact', 'person', 'deal - contact person', 'contact person'], value: ['amount', 'deal amount', 'value', 'deal value', 'deal - value', 'est. revenue', 'estimated revenue', 'opportunity amount', 'total contract value'], stage: ['stage', 'deal stage', 'sales stage', 'deal - stage', 'pipeline stage', 'status'], probability: ['probability', 'probability (%)', 'win probability', 'deal probability', 'close probability'], closeDate: ['close date', 'expected close date', 'est. close date', 'estimated close date', 'deal - expected close date', 'closing date'], owner: ['owner', 'deal owner', 'opportunity owner', 'owner name', 'deal - owner', 'assigned to', 'sales rep'], nextStep: ['next step', 'next steps', 'next activity'], crmId: ['record id', 'deal id', 'opportunity id', 'deal - id', 'id'], notes: ['description', 'notes'] } },
  opps: { label: 'Opportunities (capture pipeline)', prefix: 'OP', w: 3, fields: { name: ['opportunity name', 'deal name', 'deal - title', 'title', 'name', 'opportunity title', 'project title'], agency: ['account name', 'company', 'organization', 'deal - organization', 'department/ind.agency', 'department', 'agency', 'awarding_agency_name', 'customer'], solicitation: ['sol#', 'solicitation number', 'solicitation #', 'noticeid', 'notice id', 'rfp number'], url: ['link', 'url', 'additionalinfolink'], naics: ['naicscode', 'naics code', 'naics'], psc: ['classificationcode', 'psc', 'product service code'], setAside: ['setaside', 'set-aside', 'set aside', 'typeofsetasidedescription'], stage: ['stage', 'deal stage', 'deal - stage', 'status', 'type'], value: ['amount', 'value', 'deal - value', 'estimated value', 'award amount', 'potential value', 'total value'], pwin: ['probability (%)', 'probability', 'deal - probability', 'pwin', 'win probability'], owner: ['opportunity owner', 'deal owner', 'deal - owner', 'owner', 'capture manager'], proposalDue: ['responsedeadline', 'response deadline', 'proposal due', 'due date', 'response date'], awardDate: ['close date', 'expected close date', 'deal - expected close date', 'award date', 'anticipated award date'], notes: ['description', 'notes', 'next step'] } },
  contracts: { label: 'Contracts', prefix: 'CT', w: 3, fields: { name: ['title', 'name', 'contract name', 'description'], number: ['award_id_piid', 'piid', 'contract number', 'award id'], agency: ['awarding_agency_name', 'agency', 'customer'], ceiling: ['potential_total_value_of_award', 'ceiling', 'base and all options value', 'total value'], funded: ['total_obligated_amount', 'obligated', 'funded', 'total_dollars_obligated'], invoiced: ['invoiced', 'billed', 'outlayed_amount'], popStart: ['period_of_performance_start_date', 'pop start', 'start date'], popEnd: ['period_of_performance_current_end_date', 'pop end', 'end date'], owner: ['program manager', 'owner'] } },
  compliance: { label: 'Compliance & registrations', prefix: 'CP', w: 2, fields: { name: ['name', 'registration', 'certification'], category: ['category', 'type'], authority: ['authority', 'issued by'], ref: ['number', 'reference', 'id'], owner: ['owner'], expires: ['expires', 'expiration', 'expiration date', 'renewal date'] } },
  risks: { label: 'Risks', prefix: 'R', w: 2, fields: { title: ['risk', 'title', 'description'], category: ['category'], role: ['executive', 'role'], owner: ['owner'], likelihood: ['likelihood', 'probability'], impact: ['impact', 'severity'], mitigation: ['mitigation', 'response'], reviewDate: ['review date', 'next review'] } },
  budgets: { label: 'Budget lines (from accounting)', prefix: 'B', w: 2, fields: { dept: ['department', 'class', 'dept', 'account'], planned: ['budget', 'planned', 'plan'], actual: ['actual', 'ytd actual', 'actuals'], forecast: ['forecast', 'full year forecast'], headcount: ['headcount', 'hc'] } },
  evidence: { label: 'Weekly evidence (metrics from any tool)', prefix: 'E', w: 3, fields: { date: ['date', 'week'], sourceName: ['source', 'system'], category: ['category'], metric: ['metric', 'kpi', 'name'], cur: ['value', 'current', 'actual'], prior: ['prior', 'previous', 'last week'], unit: ['unit'], narrative: ['notes', 'narrative', 'comment', 'description'], owner: ['owner'] } },
  roleitems: { label: 'Executive responsibilities (from Asana, Jira, monday.com…)', prefix: 'COO', w: 2, fields: { item: ['name', 'task name', 'summary', 'title', 'item'], cat: ['role', 'executive', 'team'], owner: ['assignee', 'owner'], targetDate: ['due date', 'due', 'target date'], status: ['status', 'section/column'], notes: ['notes', 'description'], workstream: ['project', 'epic', 'workstream'] } }
};
const PRESETS = ['Auto-detect', 'BrassWolf CRM deals', 'Salesforce opportunities', 'HubSpot deals', 'Pipedrive deals export', 'Microsoft Dynamics 365 opportunities', 'Zoho CRM deals', 'monday CRM deals', 'Close opportunities', 'Freshsales deals', 'Other CRM deals', 'SAM.gov Contract Opportunities CSV', 'GovWin / GovTribe export', 'USAspending awards', 'QuickBooks / Xero budget vs actuals', 'Asana / Jira / monday.com tasks'];
const PRESET_TARGET = { 'BrassWolf CRM deals': 'deals', 'Salesforce opportunities': 'deals', 'HubSpot deals': 'deals', 'Pipedrive deals export': 'deals', 'Microsoft Dynamics 365 opportunities': 'deals', 'Zoho CRM deals': 'deals', 'monday CRM deals': 'deals', 'Close opportunities': 'deals', 'Freshsales deals': 'deals', 'Other CRM deals': 'deals', 'SAM.gov Contract Opportunities CSV': 'opps', 'GovWin / GovTribe export': 'opps', 'USAspending awards': 'contracts', 'QuickBooks / Xero budget vs actuals': 'budgets', 'Asana / Jira / monday.com tasks': 'roleitems' };
const CRM_SRC = { 'BrassWolf CRM deals': 'BrassWolf CRM', 'Salesforce opportunities': 'Salesforce', 'HubSpot deals': 'HubSpot', 'Pipedrive deals export': 'Pipedrive', 'Microsoft Dynamics 365 opportunities': 'Microsoft Dynamics 365', 'Zoho CRM deals': 'Zoho CRM', 'monday CRM deals': 'monday CRM', 'Close opportunities': 'Close', 'Freshsales deals': 'Freshsales', 'Other CRM deals': 'Other CRM' };
SC.crmImport = (crm) => { const p = Object.keys(CRM_SRC).find((k) => CRM_SRC[k] === crm) || 'Other CRM deals'; imp.preset = p; imp.target = 'deals'; imp.rows = null; SC.ui.intTab = 'import'; if (location.hash === '#integrations') SC.render(); else location.hash = '#integrations'; };
const imp = { rows: null, headers: [], file: '', target: 'opps', preset: 'Auto-detect', map: {} };
const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
function autoMap() { const T = TARGETS[imp.target]; imp.map = {}; Object.entries(T.fields).forEach(([k, al]) => { const h = imp.headers.find((x) => al.includes(norm(x))) || imp.headers.find((x) => al.some((a) => a.length > 3 && norm(x).includes(a))); if (h) imp.map[k] = h; }); }
const toDate = (v) => { if (v instanceof Date) return v.getFullYear() + '-' + SC.pad(v.getMonth() + 1) + '-' + SC.pad(v.getDate()); const s = String(v || '').trim(); let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return m[1] + '-' + m[2] + '-' + m[3]; m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(s); if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + SC.pad(+m[1]) + '-' + SC.pad(+m[2]); return ''; };
const stageOf = (v) => { const s = norm(v); const hit = SC.OPP_STAGES.find((x) => norm(x) === s); if (hit) return hit; if (/won|award/.test(s)) return 'Awarded'; if (/lost|closed lost/.test(s)) return 'Lost'; if (/no.?bid/.test(s)) return 'No-Bid'; if (/submit|negotiat/.test(s)) return 'Submitted'; if (/proposal|solicitation|rfp|rfq|quote/.test(s)) return 'Proposal'; if (/capture|pursu|presolic/.test(s)) return 'Capture'; if (/qualif|sources sought|rfi|discovery|demo/.test(s)) return 'Qualified'; return 'Identified'; };
const setAsideOf = (v) => { const s = norm(v); if (!s) return ''; if (/8\(?a/.test(s)) return '8(a)'; if (/wosb|women/.test(s)) return 'WOSB / EDWOSB'; if (/sdvosb|service-disabled|veteran/.test(s)) return 'SDVOSB'; if (/hubzone/.test(s)) return 'HUBZone'; if (/small business|sba|total small/.test(s)) return 'Total Small Business'; if (/sole/.test(s)) return 'Sole Source'; return 'Full & Open'; };
function buildRecords() {
  const T = TARGETS[imp.target], col = imp.target, out = []; let n = maxNum(col, T.prefix);
  const NUMS = ['probability', 'value', 'pwin', 'ceiling', 'funded', 'invoiced', 'planned', 'actual', 'forecast', 'headcount', 'cur', 'prior'];
  const DATES = ['closeDate', 'proposalDue', 'awardDate', 'popStart', 'popEnd', 'expires', 'reviewDate', 'date', 'targetDate'];
  imp.rows.forEach((r) => {
    const o = {}; Object.entries(imp.map).forEach(([k, h]) => { if (!h) return; let v = r[h]; if (NUMS.includes(k)) v = SC.num(v) ?? ''; else if (DATES.includes(k)) v = toDate(v); else v = v instanceof Date ? toDate(v) : String(v ?? '').trim(); o[k] = v; });
    if (col === 'opps') { if (!o.name) return; o.stage = stageOf(o.stage); o.setAside = setAsideOf(o.setAside) || 'Full & Open'; if (o.pwin !== '' && o.pwin != null && o.pwin <= 1) o.pwin = Math.round(o.pwin * 100); if (o.url && !SC.safeUrl(o.url)) o.url = ''; o.vehicle = o.vehicle || 'Open market'; o.ctype = o.ctype || 'FFP'; o.role = o.role || 'Prime'; o.extId = 'import:' + (o.solicitation || o.name); }
    if (col === 'deals') { if (!o.name) return; const src = CRM_SRC[imp.preset] || 'Other CRM'; o.source = src; o.stage = SC.dealStageOf(o.stage); if (o.probability !== '' && o.probability != null && o.probability <= 1) o.probability = Math.round(o.probability * 100); o.forecast = 'Auto'; o.crmId = o.crmId ? String(o.crmId) : ''; o.extId = src + ':' + (o.crmId || (o.name + '|' + (o.account || ''))); }
    if (col === 'contracts') { if (!o.name && !o.number) return; o.name = o.name || o.number; o.status = 'Active'; o.ctype = 'FFP'; o.role = 'Prime'; o.extId = 'import:' + (o.number || o.name); }
    if (col === 'compliance') { if (!o.name) return; o.status = o.expires ? 'Active' : 'Not Started'; o.lead = 60; o.category = SC.COMP_CATS.includes(o.category) ? o.category : 'Federal registration'; o.extId = 'import:' + o.name; }
    if (col === 'risks') { if (!o.title) return; o.status = 'Open'; o.likelihood = String(Math.min(5, Math.max(1, Math.round(SC.num(o.likelihood) || 3)))); o.impact = String(Math.min(5, Math.max(1, Math.round(SC.num(o.impact) || 3)))); o.role = SC.ROLES.includes(String(o.role).toUpperCase()) ? String(o.role).toUpperCase() : 'COO'; o.category = SC.RISK_CATS.includes(o.category) ? o.category : 'Operational'; o.extId = 'import:' + o.title; }
    if (col === 'budgets') { if (!o.dept) return; o.dept = SC.DEPTS.find((x) => norm(x).includes(norm(o.dept).split(' ')[0])) || o.dept; o.role = 'CFO'; o.year = 'FY' + new Date().getFullYear(); o.extId = 'import:' + o.dept; }
    if (col === 'evidence') { if (!o.metric && !o.narrative) return; o.date = o.date || SC.todayStr(); o.sourceType = 'File'; o.recordType = 'Metric'; o.ref = imp.file; o.reviewStatus = 'Unreviewed'; o.category = SC.CATS_X.includes(o.category) ? o.category : 'Cross-Functional'; }
    if (col === 'roleitems') { if (!o.item) return; const c = String(o.cat || '').toUpperCase(); o.cat = SC.ROLES.includes(c) ? c : 'COO'; o.status = /done|complete|closed/i.test(o.status) ? 'Complete' : /progress|doing/i.test(o.status) ? 'In Progress' : /block/i.test(o.status) ? 'Blocked' : 'Not Started'; o.priority = 'Medium'; o.channel = 'Document/Task'; o.dod = o.dod || ''; o.extId = 'import:' + o.item; }
    const ex = o.extId && store.data[col].find((x) => x.extId === o.extId);
    if (ex) { out.push(Object.assign({}, ex, o)); return; }
    const pre = col === 'roleitems' ? SC.CAT_PREFIX[o.cat] : T.prefix;
    const id = col === 'roleitems' ? pre + '-' + String(maxNum(col, pre) + out.filter((x) => x.cat === o.cat && !store.get(col, x.id)).length + 1).padStart(2, '0') : pre + '-' + String(++n).padStart(T.w, '0');
    out.push(Object.assign({ id, owner: '', notes: 'Imported from ' + imp.file + '.' }, o, { id }));
  });
  return out;
}
function importTab(el) {
  const T = TARGETS[imp.target];
  el.innerHTML = `<div class="grid"><div class="card c12"><div class="card-h"><h2>Import from any system</h2><p class="hint">Export a CSV or Excel file from your CRM, SAM.gov, GovWin, USAspending, accounting or project tool, pick what it is, check the field mapping, and import. Re-importing the same file updates matching records instead of duplicating them.</p></div>
    <div class="form-grid">
      <div class="field"><label for="impFile">1 · File</label><div class="ctl"><input type="file" id="impFile" accept=".csv,.xlsx,.xls,.tsv"></div><p class="help">${imp.rows ? '<b>' + esc(imp.file) + '</b> · ' + SC.plural(imp.rows.length, 'row') + ' · ' + imp.headers.length + ' columns' : 'CSV, TSV or Excel. The first row must be the column headers.'}</p></div>
      <div class="field"><label for="impPreset">2 · Source preset</label><div class="ctl"><select id="impPreset">${opts(PRESETS, imp.preset)}</select></div><p class="help">Sets the destination and matches column names used by that system’s standard export.</p></div>
      <div class="field"><label for="impTarget">3 · Import into</label><div class="ctl"><select id="impTarget">${Object.entries(TARGETS).map(([k, t]) => `<option value="${k}" ${k === imp.target ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}</select></div><p class="help">Which workspace area receives the rows.</p></div>
    </div>
    ${imp.rows ? `<div class="form-sec">4 · Field mapping</div><div class="tbl-wrap"><table><thead><tr><th>Sidecar field</th><th>Column in your file</th><th>First value</th></tr></thead><tbody>${Object.keys(T.fields).map((k) => `<tr><td><b>${esc(k)}</b></td><td><select data-map="${k}" aria-label="Column for ${esc(k)}"><option value="">— not imported —</option>${imp.headers.map((h) => `<option ${imp.map[k] === h ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></td><td class="small muted">${esc(imp.map[k] ? String(imp.rows[0][imp.map[k]] ?? '').slice(0, 80) : '')}</td></tr>`).join('')}</tbody></table></div>
      <div class="row" style="margin-top:12px"><button class="btn primary" id="impGo">Import ${SC.plural(imp.rows.length, 'row')}</button><button class="btn ghost" id="impClear">Clear file</button><span class="small muted">Stages, set-asides, dates and percentages are normalised for you.</span></div>` : ''}
  </div>
  <div class="card c12"><div class="card-h"><h2>Where to get each export</h2></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>System</th><th>Export path</th><th>Imports into</th></tr></thead><tbody>
    ${[['Salesforce', 'Reports → Opportunities report → Export → Details only (CSV/XLSX)', 'Opportunities'], ['HubSpot', 'CRM → Deals → Export view (CSV/XLSX)', 'Opportunities'], ['Pipedrive', 'Live pull on the Live tab, or Deals list → … → Export', 'Opportunities, Benchmark pipeline'], ['SAM.gov', 'Data Services → Contract Opportunities → ContractOpportunitiesFullCSV, or saved search → Download', 'Opportunities'], ['GovWin IQ / GovTribe', 'Saved search / pipeline → Export to Excel', 'Opportunities'], ['USAspending.gov', 'Award Search → Download → Prime award data (CSV)', 'Contracts, market research'], ['QuickBooks / Xero / NetSuite', 'Budget vs Actuals report by class or department → Export to Excel', 'Budget lines'], ['Deltek Costpoint', 'Project status / funding reports → Excel', 'Contracts (funded, invoiced)'], ['Asana / Jira / monday.com', 'Project → Export CSV', 'Executive responsibilities']].map((r) => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div></div></div>`;
  $('#impFile', el).onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { const X = await SC.loadXLSX(); const wb = X.read(await f.arrayBuffer(), { type: 'array', cellDates: true }); const ws = wb.Sheets[wb.SheetNames[0]]; const rows = X.utils.sheet_to_json(ws, { defval: '' }); if (!rows.length) { SC.toast('No rows found in that file.'); return; }
      imp.rows = rows.slice(0, 5000); imp.headers = Object.keys(rows[0]); imp.file = f.name;
      if (imp.preset === 'Auto-detect') { const h = imp.headers.map(norm).join('|'); imp.target = /noticeid|sol#|responsedeadline/.test(h) ? 'opps' : /award_id_piid|potential_total_value/.test(h) ? 'contracts' : /budget|actual/.test(h) && !/amount/.test(h) ? 'budgets' : /assignee|task name/.test(h) ? 'roleitems' : imp.target; }
      autoMap(); SC.render();
    } catch (err) { SC.toast('Could not read that file: ' + (err.message || err)); }
  };
  $('#impPreset', el).onchange = (e) => { imp.preset = e.target.value; if (PRESET_TARGET[imp.preset]) imp.target = PRESET_TARGET[imp.preset]; autoMap(); SC.render(); };
  $('#impTarget', el).onchange = (e) => { imp.target = e.target.value; autoMap(); SC.render(); };
  $$('[data-map]', el).forEach((s) => s.onchange = () => { imp.map[s.dataset.map] = s.value; SC.render(); });
  const go = $('#impGo', el); if (go) go.onclick = () => { const recs = buildRecords(); if (imp.target === 'deals' && recs.length) { const c = Object.assign({ id: 'crm', last: {} }, store.data.config.find((x) => x.id === 'crm') || {}); c.last = Object.assign({}, c.last, { [CRM_SRC[imp.preset] || 'Other CRM']: SC.nowISO() }); store.save('config', c); } if (!recs.length) { SC.toast('Nothing to import — map at least the name/title column.'); return; } SC.withProgress({ [imp.target]: recs }); const src = imp.preset !== 'Auto-detect' ? imp.preset.split(' ')[0] : ''; if (src) stamp(src); SC.toast(SC.plural(recs.length, 'record') + ' imported into ' + TARGETS[imp.target].label + '.'); imp.rows = null; };
  const cl = $('#impClear', el); if (cl) cl.onclick = () => { imp.rows = null; SC.render(); };
}

/* ---------- catalog ---------- */
function catalogTab(el, d) {
  const w = document.createElement('div'); el.appendChild(w);
  const rows = d.integrations;
  SC.page(w, { key: 'integrations', title: 'Systems catalog', addLabel: 'Add system', rows,
    hint: 'Every tool the company runs on, how it connects, what it feeds and who owns it. The CTO keeps this current; it doubles as your systems map.',
    top: d.integrations.length ? '' : SC.starterCard(['integrations'], 'integrations catalog'),
    emptyTitle: 'No systems listed', emptyText: 'Load the starter catalog (CRMs, GovCon platforms, accounting, productivity) or add your own.',
    cols: [{ h: 'System', v: (r) => `<div class="t1">${esc(r.name)}</div><div class="t2">${esc(r.category || '')}</div>` }, { h: 'Method', v: (r) => esc(r.method || '') }, { h: 'Feeds', v: (r) => `<span class="small">${esc(r.syncs || '')}</span>` }, { h: 'Direction', v: (r) => esc(r.direction || '') },
      { h: 'Status', v: (r) => badge(r.status || 'Not connected') }, { h: 'Owner', v: (r) => esc(r.owner || '—') }, { h: 'Last sync', v: (r) => r.lastSync ? esc(SC.fmtShort(r.lastSync)) : '—' }, { h: 'Docs', v: (r) => { const u = SC.safeUrl(r.docs); return u ? `<a class="btn sm ghost" href="${esc(u)}" target="_blank" rel="noopener">API docs</a>` : ''; } }],
    edit: SC.editIntegration, mount: SC.mountStarter });
}
SC.editIntegration = (id) => SC.editor({ id, col: 'integrations', defs: SC.FIELDS.integration, newTitle: 'New system', sub: 'Integrations catalog', titleOf: (r) => r.name,
  blank: () => ({ id: store.nextId('integrations', 'I', 2), name: '', category: 'CRM', status: 'Planned', method: 'CSV / Excel export-import', syncs: '', direction: 'Inbound', owner: '', lastSync: '', docs: '', notes: '' }),
  validate: (r) => r.name ? true : (SC.toast('Name the system first.'), false) });

/* ---------- methods ---------- */
function methodsTab(el) {
  const M = [
    ['Claude connectors (live)', 'Best for CRMs, Microsoft 365, Slack, Google Workspace and any tool with a Claude connector.', 'Add the connector once in Claude settings. This page then reads and drafts through it with your own login — no API keys stored here. Pipedrive, Outlook and Slack work today on the Live tab.'],
    ['Scheduled Claude task', 'Best for nightly or weekly syncs from systems with an API (SAM.gov, USAspending, Salesforce, QuickBooks).', 'Ask Claude to create a scheduled task: “Every Monday 7am pull SAM.gov opportunities for NAICS 541512 set-aside SDVOSB and add new ones to the Sidecar capture pipeline.” Claude writes to this workspace’s database using the data contract on the API page.'],
    ['File export → Import', 'Works with every system, including GovWin, GovTribe, Deltek and legacy tools.', 'Export CSV/Excel, use Import & field mapping. Re-imports update matching records. Ideal monthly for budgets and contracts.'],
    ['Zapier / Make / Power Automate', 'Best for event-driven flows (deal won → contract; form submitted → evidence).', 'Have the automation write a CSV or JSON file to SharePoint/OneDrive/Drive, then import it — or trigger a Claude task with the payload. Use the JSON drop on the API page for one-off pastes.'],
    ['Outbound: Excel, JSON, .ics, Outlook, Slack', 'Feed BI tools, board packs and calendars.', 'Data & export produces the full Excel workbook and JSON backup (Power BI / Tableau read both). Calendar exports .ics; Outlook and Slack drafts come from the Live tab and Monday brief.']
  ];
  el.innerHTML = `<div class="grid">${M.map(([t, w, h]) => `<div class="card c6"><div class="card-h"><h2>${esc(t)}</h2><p class="hint">${esc(w)}</p></div><p>${esc(h)}</p></div>`).join('')}
  <div class="card c6"><div class="card-h"><h2>Security notes</h2></div><ul class="steps" style="list-style:disc;padding-left:18px"><li>Never paste API keys or passwords into notes — connectors and scheduled tasks hold credentials, not this page.</li><li>Connector writes from this page are <b>drafts only</b> (Outlook, Slack). Nothing is sent or changed in your CRM automatically.</li><li>Federal data: do not store CUI or classified information here. Keep CUI in your CMMC / NIST 800-171 scoped systems.</li></ul></div></div>`;
}

/* ================= API & DATA CONTRACT ================= */
const COL_DOC = { items: ['item', 'Growth checklist items (Sales, Marketing, Product Direction)'], roleitems: ['item', 'Executive responsibilities (CFO, COO, CGO, CMO, CTO, CHRO, Foundation)'], evidence: ['evidence', 'Weekly evidence rows'], recs: ['rec', 'AI recommendations'], decisions: ['decision', 'Decision log'], kpis: ['kpi', 'KPI weekly history'], okrs: ['okr', 'Quarterly OKRs (krs: array of {name,start,current,target,unit})'], risks: ['risk', 'Risk register'], cadence: ['cadence', 'Operating cadence'], budgets: ['budget', 'Department budgets'], opps: ['opp', 'Capture pipeline opportunities'], contracts: ['contract', 'Contracts'], compliance: ['comp', 'Compliance & registrations'], integrations: ['integration', 'Integrations catalog'] };
function jsonSchema(col) {
  const [fk, desc] = COL_DOC[col]; const props = { id: { type: 'string', description: 'Document id; also the record’s ID field' }, updatedAt: { type: 'string', format: 'date-time' }, updatedBy: { type: 'string' }, extId: { type: 'string', description: 'External system key used to upsert on re-import, e.g. "pipedrive:123"' } };
  (SC.FIELDS[fk] || []).forEach((f) => { if (!f.k || f.type === 'calc' || f.k === 'id') return; const p = { description: String(f.help || '').replace(/<[^>]+>/g, '') }; if (f.type === 'number') p.type = ['number', 'string']; else if (f.type === 'date') { p.type = 'string'; p.format = 'date'; } else p.type = 'string'; if (f.options) p.enum = f.options.slice(); props[f.k] = p; });
  if (col === 'items' || col === 'roleitems') props.cat = { type: 'string', enum: col === 'items' ? SC.CATS : SC.ROLE_CATS };
  if (col === 'okrs') props.krs = { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, start: { type: 'number' }, current: { type: 'number' }, target: { type: 'number' }, unit: { type: 'string' } } } };
  return { $schema: 'https://json-schema.org/draft/2020-12/schema', title: col, description: desc, type: 'object', required: ['id'], properties: props };
}
function contract() { const s = {}; Object.keys(COL_DOC).forEach((c) => { s[c] = jsonSchema(c); }); return { name: 'Sidecar AI workspace data contract', version: 1, storage: 'One document per record at <collection>/<id>. Config documents: config/main, config/company, config/finance, config/brief.', collections: s }; }
V.api = function (el) {
  const cols = Object.keys(COL_DOC); const ui = SC.ui; ui.apiCol = ui.apiCol || 'opps';
  el.innerHTML = `<div class="grid">
  <div class="card c12"><div class="card-h"><h2>How other software talks to this workspace</h2><p class="hint">Plain answer: this page does not host a public REST endpoint, and it does not hold API keys. Data moves through four supported paths, all using the data contract below.</p></div>
    <div class="tiles"><div class="tile"><span class="lab">Inbound live</span><span class="num" style="font-size:18px">Claude connectors</span><span class="sub">Pipedrive, M365, Slack today</span></div><div class="tile"><span class="lab">Inbound scheduled</span><span class="num" style="font-size:18px">Claude tasks</span><span class="sub">write records per the contract</span></div><div class="tile"><span class="lab">Inbound files</span><span class="num" style="font-size:18px">CSV · Excel · JSON</span><span class="sub">Import &amp; JSON drop</span></div><div class="tile"><span class="lab">Outbound</span><span class="num" style="font-size:18px">Excel · JSON · .ics</span><span class="sub">BI tools, calendars, drafts</span></div></div></div>
  <div class="card c7"><div class="card-h"><h2>Record schemas (JSON Schema)</h2><select id="apiCol" aria-label="Collection">${cols.map((c) => `<option value="${c}" ${c === ui.apiCol ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><button class="btn sm" id="apiCopy">Copy</button><button class="btn sm" id="apiDl">Download full contract</button><p class="hint">Give this to whoever builds a sync (a Claude scheduled task, Zapier/Make, or your developers). Field descriptions are the same explanations you see in every editor.</p></div><pre class="pre" style="max-height:440px;overflow:auto" id="apiPre">${esc(JSON.stringify(jsonSchema(ui.apiCol), null, 2))}</pre></div>
  <div class="card c5"><div class="card-h"><h2>JSON drop (webhook landing pad)</h2><p class="hint">Paste a payload from an automation or another system: <code>{"opps":[{...}],"risks":[{...}]}</code>. Records with an existing <code>id</code> or <code>extId</code> are updated; others are added.</p></div>
    <textarea id="dropTa" style="min-height:220px" placeholder='{"opps":[{"name":"Navy logistics analytics","agency":"NAVSUP","stage":"Qualified","value":2400000,"setAside":"SDVOSB"}]}' aria-label="JSON payload"></textarea>
    <div class="row" style="margin-top:10px"><button class="btn primary" id="dropGo">Validate &amp; import</button><span class="small muted" id="dropOut"></span></div>
    <div class="card-h" style="margin-top:18px"><h2>Example scheduled-task prompt</h2></div><pre class="pre small">Every Monday at 7:00, search SAM.gov for active opportunities matching NAICS ${esc((store.company().naics || '541512').split(',')[0].trim())} posted in the last 7 days. For each new one, add a record to the Sidecar workspace "opps" collection per its data contract: stage "Identified", solicitation = notice ID, url = SAM.gov link, proposalDue = response deadline, extId = "sam:" + notice ID. Skip ones already present.</pre>
    <button class="btn sm" id="apiAsk" style="margin-top:8px">Ask Copilot to tailor this</button></div>
  </div>`;
  $('#apiCol', el).onchange = (e) => { ui.apiCol = e.target.value; SC.render(); };
  $('#apiCopy', el).onclick = () => SC.copy(JSON.stringify(jsonSchema(ui.apiCol), null, 2), ui.apiCol + ' schema');
  $('#apiDl', el).onclick = () => SC.download('sidecar-data-contract.json', JSON.stringify(contract(), null, 2), 'application/json');
  $('#apiAsk', el).onclick = () => SC.openCopilot('Help me design a scheduled sync that keeps this Sidecar workspace updated from our other systems (CRM, SAM.gov, accounting). Recommend which collections each system should feed, how often, and write the scheduled-task prompts.');
  $('#dropGo', el).onclick = () => {
    const out = $('#dropOut', el); let j; try { j = JSON.parse($('#dropTa', el).value); } catch (e) { out.textContent = 'Not valid JSON: ' + e.message; return; }
    const allowed = Object.keys(COL_DOC); const d = {}; let n = 0, skipped = [];
    Object.keys(j || {}).forEach((c) => { if (!allowed.includes(c) || !Array.isArray(j[c])) { skipped.push(c); return; } const T = TARGETS[c]; let k = maxNum(c, T ? T.prefix : c.slice(0, 2).toUpperCase());
      d[c] = j[c].filter((r) => r && typeof r === 'object').map((r) => { const ex = (r.id && store.get(c, String(r.id))) || (r.extId && store.data[c].find((x) => x.extId === r.extId)); const clean = {}; Object.keys(r).forEach((key) => { const v = r[key]; if (v == null || ['string', 'number', 'boolean'].includes(typeof v) || (key === 'krs' && Array.isArray(v))) clean[key] = v; }); if (clean.url && !SC.safeUrl(clean.url)) clean.url = ''; n++; return Object.assign({}, ex || {}, clean, { id: ex ? ex.id : String(r.id || ((T ? T.prefix : c.slice(0, 2).toUpperCase()) + '-' + String(++k).padStart(3, '0'))) }); }); });
    if (!n) { out.textContent = 'No importable records found.' + (skipped.length ? ' Unknown keys: ' + skipped.join(', ') : ''); return; }
    SC.withProgress(d); out.textContent = SC.plural(n, 'record') + ' imported.' + (skipped.length ? ' Skipped: ' + skipped.join(', ') : '');
  };
};
})(window.SC);
