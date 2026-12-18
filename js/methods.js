/* Sidecar AI — Methodologies: pick the frameworks the company runs on.
   Roles & decisions (RACI, RASCI, DACI, RAPID, MOCHA) → Responsibility matrix
   Deal qualification (MEDDICC/MEDDPICC, Strategic Selling, BANT, SPIN, Challenger) → CRM & pipeline
   Strategy framework (OKRs, EOS, Balanced Scorecard, Hoshin Kanri, V2MOM) → Strategy & cascade
   Prioritization (RICE, ICE, WSJF, MoSCoW, Eisenhower) → Prioritization */
(function (SC) {
'use strict';
const { esc, $, $$, store } = SC;
const V = SC.views;
const uid = () => Math.random().toString(36).slice(2, 9);

/* ================= the library ================= */
const M = {
  roles: { title: 'Roles & decisions', where: ['raci', 'Responsibility matrix'], intro: 'How you record who does the work, who owns the outcome and who needs to be involved on each task.', list: {
    raci: { name: 'RACI', best: 'The most widely used. One owner per task, clear doers, and who to consult or inform.', letters: [['R', 'Responsible', 'Does the work'], ['A', 'Accountable', 'Owns the outcome and signs off — exactly one per task'], ['C', 'Consulted', 'Gives input before the work is done (two-way)'], ['I', 'Informed', 'Kept up to date (one-way)']], combos: ['AR'], one: ['A'], need: ['R'] },
    rasci: { name: 'RASCI', best: 'RACI plus a Support role for people who supply resources or help without owning the work.', letters: [['R', 'Responsible', 'Does the work'], ['A', 'Accountable', 'Owns the outcome — exactly one'], ['S', 'Support', 'Provides resources or help to the doers'], ['C', 'Consulted', 'Gives input before the work is done'], ['I', 'Informed', 'Kept up to date']], combos: ['AR'], one: ['A'], need: ['R'] },
    daci: { name: 'DACI', best: 'Built for decisions and projects: one Driver pushes it forward and one Approver makes the call.', letters: [['D', 'Driver', 'Runs the work or decision to completion — exactly one'], ['A', 'Approver', 'Makes the final decision — exactly one'], ['C', 'Contributor', 'Brings expertise and does parts of the work'], ['I', 'Informed', 'Told about the outcome']], combos: [], one: ['D', 'A'], need: [] },
    rapid: { name: 'RAPID', best: 'Best for big, cross-functional decisions where it must be clear who decides.', letters: [['R', 'Recommend', 'Gathers input and proposes the decision'], ['A', 'Agree', 'Must sign off (e.g. legal, finance) — can block'], ['P', 'Perform', 'Carries out the decision'], ['I', 'Input', 'Consulted for facts and views'], ['D', 'Decide', 'Makes the decision — exactly one']], combos: [], one: ['D'], need: ['R'] },
    mocha: { name: 'MOCHA', best: 'Manager-friendly: separates the overseer, the owner and the helpers on each piece of work.', letters: [['M', 'Manager', 'Assigns and oversees; holds the owner to account'], ['O', 'Owner', 'Overall responsibility for the outcome — exactly one'], ['C', 'Consulted', 'Gives input or perspective'], ['H', 'Helper', 'Does part of the work'], ['A', 'Approver', 'Signs off on the final result']], combos: [], one: ['O'], need: [] }
  } },
  sales: { title: 'Deal qualification', where: ['crm', 'CRM & pipeline'], intro: 'How every deal is qualified and scored. Each element is scored 0–3 with evidence; gaps become next steps.', list: {
    meddpicc: { name: 'MEDDICC / MEDDPICC', best: 'Enterprise and complex B2B sales. Forces proof of value, buyer and process before forecasting.', variants: { MEDDIC: ['metrics', 'eb', 'dc', 'dp', 'pain', 'champ'], MEDDICC: ['metrics', 'eb', 'dc', 'dp', 'pain', 'champ', 'comp'], MEDDPICC: ['metrics', 'eb', 'dc', 'dp', 'paper', 'pain', 'champ', 'comp'] }, els: [
      ['metrics', 'Metrics', 'What measurable result will the customer get, in their numbers?'], ['eb', 'Economic buyer', 'Who controls the budget and can say yes — and have we met them?'], ['dc', 'Decision criteria', 'What will they judge vendors on, and do the criteria favour us?'], ['dp', 'Decision process', 'What steps, people and dates lead to a signed decision?'], ['paper', 'Paper process', 'Legal, security, procurement and signature steps — and how long they take.'], ['pain', 'Identify pain', 'What business pain makes this a priority now, and what happens if nothing changes?'], ['champ', 'Champion', 'Who inside sells for us when we’re not in the room, and do they have power?'], ['comp', 'Competition', 'Who or what else are they considering, including doing nothing?']] },
    strategic: { name: 'Strategic Selling (Miller Heiman)', best: 'Complex deals with many stakeholders. Maps every buying influence and what each one needs to win.', els: [
      ['sso', 'Single sales objective', 'Exactly what, how much and by when are we trying to close?'], ['econ', 'Economic buying influence', 'The one person who gives final approval and releases the money.'], ['user', 'User buying influences', 'People who will use or supervise what we sell — and how they judge it.'], ['tech', 'Technical buying influences', 'Gatekeepers who screen against specs, budget or policy and can say no.'], ['coach', 'Coach', 'Someone who wants us to win and guides us through the account.'], ['flags', 'Red flags cleared', 'Missing information, uncontacted influences or risks — and are they addressed?'], ['wins', 'Win-results for each influence', 'The business result and the personal win each influence gets from choosing us.'], ['mode', 'Response modes understood', 'Is each influence in growth, trouble, even-keel or overconfident mode — and are we responding to it?']] },
    bant: { name: 'BANT', best: 'Fast, high-volume or transactional sales. Quick yes/no on whether a lead is worth pursuing.', els: [
      ['budget', 'Budget', 'Is money set aside, or can it be found, at our price?'], ['auth', 'Authority', 'Are we talking to — or can we reach — the person who decides?'], ['need', 'Need', 'Is there a clear, urgent problem we solve?'], ['time', 'Timeline', 'When will they decide and start, and what drives that date?']] },
    spin: { name: 'SPIN Selling', best: 'Consultative discovery. Grades how well the problem and its value have been uncovered.', els: [
      ['sit', 'Situation', 'Do we understand their current setup, systems and context?'], ['prob', 'Problem', 'Have they named specific difficulties or dissatisfaction?'], ['impl', 'Implication', 'Have they described the cost or consequences of the problem?'], ['need', 'Need-payoff', 'Have they said, in their own words, what solving it is worth?']] },
    challenger: { name: 'Challenger', best: 'Markets where buyers think they know what they need. Leads with insight and takes control of the deal.', els: [
      ['teach', 'Teach — commercial insight', 'Have we reframed how they see their business with an insight that leads to us?'], ['tailor', 'Tailor', 'Is the message tailored to each stakeholder’s goals and metrics?'], ['control', 'Take control', 'Are we steering next steps, pricing and timeline — not just following?'], ['mob', 'Mobilizer', 'Have we found the person who will drive consensus and action inside the account?'], ['consensus', 'Consensus', 'Do the stakeholders agree there is a problem worth fixing now?']] }
  } },
  planning: { title: 'Strategy framework', where: ['strategy', 'Strategy & cascade'], intro: 'The structure your strategy is written in. Goals in the framework link to quarterly OKRs, and OKRs to the work.', list: {
    okr: { name: 'OKRs', best: 'Ambitious, measurable goals that cascade quarterly. Matches the OKRs page already in Sidecar.', top: 'mission', goals: ['goals', 'annual'], secs: [['mission', 'Mission & vision', 'Why the company exists and where it is going.'], ['goals', '3-year goals', 'The few outcomes that define success in three years.'], ['annual', 'Annual objectives', 'This year’s objectives. Quarterly OKRs link to these.']] },
    eos: { name: 'EOS (Traction)', best: 'Founder-led companies of 10–250 people. Vision, quarterly Rocks, a weekly scorecard and an issues list.', top: 'focus', goals: ['picture', 'oneyear'], secs: [['values', 'Core values', 'The 3–7 values you hire, fire and review on.'], ['focus', 'Core focus', 'Purpose and niche — what you do best.'], ['target', '10-year target', 'One big, long-range goal.'], ['marketing', 'Marketing strategy', 'Target market, three uniques, proven process and guarantee.'], ['picture', '3-year picture', 'What the company looks like in three years: revenue, profit, measurables.'], ['oneyear', '1-year plan goals', '3–7 goals for this year. Quarterly Rocks (OKRs) link to these.'], ['issues', 'Issues list', 'Open issues to identify, discuss and solve.']] },
    bsc: { name: 'Balanced Scorecard', best: 'Balances financial goals with customer, process and people goals. Common in larger and public-sector organisations.', top: 'vision', goals: ['financial', 'customer', 'process', 'learning'], secs: [['vision', 'Vision & strategy', 'The strategy each perspective serves.'], ['financial', 'Financial perspective', 'How we succeed financially — objective, measure, target.'], ['customer', 'Customer perspective', 'How customers must see us.'], ['process', 'Internal process perspective', 'The processes we must excel at.'], ['learning', 'Learning & growth perspective', 'People, skills, systems and culture we need.']] },
    hoshin: { name: 'Hoshin Kanri', best: 'Operations-heavy companies. Aligns a few breakthrough objectives through every level with tight metrics.', top: 'breakthrough', goals: ['annual', 'priorities'], secs: [['breakthrough', 'Breakthrough objectives (3–5 years)', 'Two or three changes that transform the business.'], ['annual', 'Annual objectives', 'This year’s step toward each breakthrough.'], ['priorities', 'Top-level improvement priorities', 'The initiatives that deliver the annual objectives.'], ['metrics', 'Metrics to improve', 'The numbers that prove progress, with targets.'], ['owners', 'Owners & resources', 'Who leads each priority and what they need.']] },
    v2mom: { name: 'V2MOM', best: 'Simple alignment document used company-wide and per team. Easy to write, easy to share.', top: 'vision', goals: ['methods'], secs: [['vision', 'Vision', 'What you want to achieve.'], ['values', 'Values', 'What matters most in getting there.'], ['methods', 'Methods', 'The actions and steps to get the job done, in priority order. OKRs link to these.'], ['obstacles', 'Obstacles', 'What could stop you, and how you’ll handle it.'], ['measures', 'Measures', 'How you’ll know you’ve succeeded.']] }
  } },
  prioritize: { title: 'Prioritization', where: ['prioritize', 'Prioritization'], intro: 'How competing work is scored and ranked, so teams agree on what comes first.', list: {
    rice: { name: 'RICE', best: 'Product and growth teams with many ideas. Reach × Impact × Confidence ÷ Effort.', fields: [['reach', 'Reach', 'num', 'People or accounts affected per quarter'], ['impact', 'Impact', [['3', 'Massive'], ['2', 'High'], ['1', 'Medium'], ['0.5', 'Low'], ['0.25', 'Minimal']], 'Effect on each one reached'], ['conf', 'Confidence', [['100', '100%'], ['80', '80%'], ['50', '50%']], 'How sure you are of the estimates'], ['effort', 'Effort', 'num', 'Person-months']], score: (v) => { const r = +v.reach, i = +v.impact, c = +v.conf, e = +v.effort; return r && i && c && e ? Math.round(r * i * (c / 100) / e * 10) / 10 : null; } },
    ice: { name: 'ICE', best: 'Fast scoring for experiments and growth ideas. Impact × Confidence × Ease, each 1–10.', fields: [['impact', 'Impact', 'ten', '1–10'], ['conf', 'Confidence', 'ten', '1–10'], ['ease', 'Ease', 'ten', '1–10']], score: (v) => (+v.impact && +v.conf && +v.ease ? +v.impact * +v.conf * +v.ease : null) },
    wsjf: { name: 'WSJF', best: 'Scaled agile and roadmaps. Cost of delay ÷ job size — do the most valuable, smallest jobs first.', fields: [['value', 'Business value', 'fib', 'Relative value'], ['time', 'Time criticality', 'fib', 'Cost of waiting'], ['risk', 'Risk / opportunity', 'fib', 'Risk reduced or options opened'], ['size', 'Job size', 'fib', 'Relative effort']], score: (v) => (+v.size && (+v.value || +v.time || +v.risk) ? Math.round(((+v.value || 0) + (+v.time || 0) + (+v.risk || 0)) / +v.size * 10) / 10 : null) },
    moscow: { name: 'MoSCoW', best: 'Scoping a release, quarter or contract. Sorts work into Must, Should, Could and Won’t this time.', fields: [['cat', 'Category', [['4', 'Must have'], ['3', 'Should have'], ['2', 'Could have'], ['1', 'Won’t this time']], 'Commitment for this period']], score: (v) => (+v.cat || null), label: (v) => ({ 4: 'Must', 3: 'Should', 2: 'Could', 1: 'Won’t' })[+v.cat] || '' },
    eisenhower: { name: 'Eisenhower matrix', best: 'Personal and executive workloads. Urgent vs important → do, schedule, delegate or drop.', fields: [['urgent', 'Urgent', [['1', 'Yes'], ['0', 'No']], 'Suggested from the due date'], ['important', 'Important', [['1', 'Yes'], ['0', 'No']], 'Suggested from priority']], auto: (it) => ({ urgent: it.targetDate && SC.daysUntil(it.targetDate) <= 14 ? '1' : '0', important: ['Critical', 'High'].includes(it.priority) ? '1' : '0' }), score: (v) => (v.urgent === '' || v.urgent == null || v.important === '' || v.important == null ? null : (+v.important ? 2 : 0) + (+v.urgent ? 1 : 0) + 1), label: (v) => ({ 4: 'Do first', 3: 'Schedule', 2: 'Delegate', 1: 'Drop' })[(+v.important ? 2 : 0) + (+v.urgent ? 1 : 0) + 1] }
  } }
};
const DEF = { roles: 'raci', sales: 'meddpicc', salesVariant: 'MEDDPICC', planning: 'okr', prioritize: 'rice' };
store.methods = () => Object.assign({}, DEF, store.data.config.find((c) => c.id === 'methods') || {}, { id: 'methods' });
const setMethod = (patch) => store.save('config', Object.assign({}, store.methods(), patch, { id: 'methods' }));
SC.METHODS = M;
SC.method = (cat) => { const k = store.methods()[cat]; return M[cat].list[k] ? k : DEF[cat]; };
SC.methodDef = (cat) => M[cat].list[SC.method(cat)];
SC.setMethod = setMethod;
const canEdit = (id) => !SC.access || SC.access.canEdit(id);

/* a method picker any page can drop in */
SC.methodPicker = function (cat, pageId) {
  const cur = SC.method(cat), ed = canEdit(pageId) || canEdit('methods');
  const v = cat === 'sales' && cur === 'meddpicc' ? `<select id="mpVar" aria-label="Variant" data-keep ${ed ? '' : 'disabled'}>${Object.keys(M.sales.list.meddpicc.variants).map((x) => `<option ${x === store.methods().salesVariant ? 'selected' : ''}>${x}</option>`).join('')}</select>` : '';
  return `<div class="mp"><label for="mpSel" class="small muted">${esc(M[cat].title)} method</label><select id="mpSel" data-mp="${cat}" data-keep ${ed ? '' : 'disabled'}>${Object.entries(M[cat].list).map(([k, m]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>${v}<a class="small" href="#methods">Compare methods</a></div>`;
};
SC.mountPicker = function (el) {
  const s = $('[data-mp]', el); if (s) s.onchange = () => { setMethod({ [s.dataset.mp]: s.value }); SC.toast(M[s.dataset.mp].title + ' method set to ' + M[s.dataset.mp].list[s.value].name + ' for the whole company.'); };
  const v = $('#mpVar', el); if (v) v.onchange = () => setMethod({ salesVariant: v.value });
};

/* ---------- deal qualification engine (used by the CRM page) ---------- */
SC.qualEls = function (key) {
  const k = key || SC.method('sales'), m = M.sales.list[k];
  if (k === 'meddpicc') { const keep = m.variants[store.methods().salesVariant] || m.variants.MEDDPICC; return m.els.filter((e) => keep.includes(e[0])); }
  return m.els;
};
SC.qualCalc = function (deal, key) {
  const k = key || SC.method('sales'), els = SC.qualEls(k), a = ((deal.qual || {})[k]) || {};
  let sum = 0, scored = 0; const gaps = [];
  els.forEach(([e, label]) => { const s = a[e] && a[e].s !== '' && a[e].s != null ? +a[e].s : null; if (s != null) { sum += s; scored++; } if (s == null || s < 2) gaps.push(label); });
  const pct = els.length ? sum / (els.length * 3) : 0;
  return { pct, scored, n: els.length, gaps, rating: !scored ? 'Not scored' : pct >= 0.75 ? 'Strong' : pct >= 0.5 ? 'Developing' : 'At risk' };
};
Object.assign(SC.BADGE, { Strong: 'b-ok', Developing: 'b-warn', 'At risk': 'b-bad', 'Not scored': 'b-idle' });

/* ================= Methodologies page ================= */
V.methods = function (el) {
  const cur = store.methods(), ed = canEdit('methods');
  el.innerHTML = `<p class="lede">Choose the frameworks your company runs on. Each choice changes how the linked page works for everyone. You can switch at any time — scores and roles are kept per method, so nothing is lost.</p>
  ${Object.entries(M).map(([cat, C]) => `<div class="card" style="margin-bottom:16px"><div class="card-h"><h2>${esc(C.title)}</h2><a class="btn sm ghost" href="#${C.where[0]}">Open ${esc(C.where[1])} →</a><p class="hint">${esc(C.intro)}</p></div>
    <div class="meth-grid" role="radiogroup" aria-label="${esc(C.title)}">${Object.entries(C.list).map(([k, m]) => `<label class="meth ${SC.method(cat) === k ? 'on' : ''}"><input type="radio" name="m-${cat}" value="${k}" ${SC.method(cat) === k ? 'checked' : ''} ${ed ? '' : 'disabled'} data-keep><b>${esc(m.name)}</b><span class="small muted">${esc(m.best)}</span><span class="meth-els">${esc(detail(cat, m))}</span></label>`).join('')}</div>
    ${cat === 'sales' && SC.method('sales') === 'meddpicc' ? `<div class="row" style="margin-top:10px;gap:8px"><span class="small">Variant</span>${Object.keys(M.sales.list.meddpicc.variants).map((x) => `<button class="chip ${cur.salesVariant === x ? 'on' : ''}" data-var="${x}" ${ed ? '' : 'disabled'}>${x}</button>`).join('')}<span class="small muted">MEDDIC is the original six; MEDDICC adds Competition; MEDDPICC adds the Paper process.</span></div>` : ''}</div>`).join('')}
  <p class="small muted">Method names are trademarks of their respective owners. Sidecar provides working templates based on each method’s publicly described elements; it is not affiliated with or endorsed by them.</p>`;
  $$('input[type=radio]', el).forEach((r) => r.onchange = () => { const cat = r.name.slice(2); setMethod({ [cat]: r.value }); SC.toast(M[cat].title + ': ' + M[cat].list[r.value].name + '.'); });
  $$('[data-var]', el).forEach((b) => b.onclick = () => setMethod({ salesVariant: b.dataset.var }));
};
function detail(cat, m) {
  if (cat === 'roles') return m.letters.map((l) => l[0] + ' ' + l[1]).join(' · ');
  if (cat === 'sales') return (m.variants ? m.els.filter((e) => m.variants.MEDDPICC.includes(e[0])) : m.els).map((e) => e[1].split(' —')[0]).join(' · ');
  if (cat === 'planning') return m.secs.map((s) => s[1]).join(' → ');
  return m.fields.map((f) => f[1]).join(' · ');
}

/* ================= shared: which tasks a page can show ================= */
const SCOPES = () => SC.CATS.map((c) => [c, c, 'items']).concat(SC.ROLE_CATS.map((c) => [c, c === 'Foundation' ? 'Launch foundation' : c + ' plan', 'roleitems']))
  .filter(([c]) => !SC.access || SC.access.can(SC.CAT_KEY[c]));
const ui = { raciScope: '', prioScope: '', newPerson: '' };
function scopePick(id, cur) { return `<select id="${id}" aria-label="Which list" data-keep>${SCOPES().map(([c, l]) => `<option value="${esc(c)}" ${c === cur ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`; }
const tasksIn = (cat) => (store.data[SC.colOf(cat)] || []).filter((i) => i.cat === cat && i.status !== 'Not Applicable');

/* ================= Responsibility matrix ================= */
function peopleFor(L) {
  const set = new Map(); const add = (n) => { n = String(n || '').trim(); if (n && !set.has(n.toLowerCase())) set.set(n.toLowerCase(), n); };
  (store.data.team || []).filter((t) => t.active !== false).forEach((t) => add(t.name));
  L.forEach((i) => { add(i.owner); add(i.assignee); });
  (store.methods().people || []).forEach(add);
  const c = store.company(); SC.ROLES.forEach((r) => add(c[r.toLowerCase()]));
  const k = SC.method('roles'); L.forEach((i) => Object.keys(((i.roles || {})[k]) || {}).forEach(add));
  return [...set.values()];
}
function rowIssues(map, m) {
  const vals = Object.values(map || {}).join(''); const out = [];
  if (!vals) return ['Not set'];
  m.one.forEach((l) => { const n = (vals.match(new RegExp(l, 'g')) || []).length; if (n === 0) out.push('No ' + l); else if (n > 1) out.push(n + '× ' + l); });
  m.need.forEach((l) => { if (!vals.includes(l)) out.push('No ' + l); });
  return out;
}
V.raci = function (el) {
  const k = SC.method('roles'), m = M.roles.list[k], sc = SCOPES();
  if (!sc.length) { el.innerHTML = '<div class="empty"><h3>No lists you can see</h3></div>'; return; }
  if (!sc.some(([c]) => c === ui.raciScope)) ui.raciScope = (sc.find(([c]) => c === 'COO') || sc[0])[0];
  const L = tasksIn(ui.raciScope).slice().sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })), P = peopleFor(L), col = SC.colOf(ui.raciScope);
  const choices = m.letters.map((l) => l[0]).concat(m.combos);
  const issues = L.map((i) => rowIssues(((i.roles || {})[k]), m));
  const ok = issues.filter((x) => !x.length).length;
  const load = P.map((p) => L.reduce((a, i) => { const v = (((i.roles || {})[k]) || {})[p] || ''; return a + (/[RAPDO]/.test(v) ? 1 : 0); }, 0));
  el.innerHTML = `<div class="card" style="margin-bottom:16px"><div class="row" style="flex-wrap:wrap;gap:12px">${SC.methodPicker('roles', 'raci')}<div class="mp"><label class="small muted" for="rcScope">List</label>${scopePick('rcScope', ui.raciScope)}</div><span class="spacer"></span><button class="btn sm ghost" id="rcCsv">Download CSV</button></div>
    <div class="legend" style="margin-top:12px">${m.letters.map((l) => `<span class="rl"><b class="rc-${l[0]}">${l[0]}</b> <b>${esc(l[1])}</b> <span class="muted small">${esc(l[2])}</span></span>`).join('')}</div></div>
  <div class="tiles" style="margin-bottom:16px"><div class="tile ${ok < L.length ? 'hot' : ''}"><span class="lab">Fully assigned</span><span class="num">${ok}/${L.length}</span><span class="sub">tasks pass the ${esc(m.name)} rules</span></div><div class="tile"><span class="lab">People</span><span class="num">${P.length}</span><span class="sub">columns in the matrix</span></div><div class="tile"><span class="lab">Busiest</span><span class="num" style="font-size:20px">${P.length ? esc(P[load.indexOf(Math.max(...load))] || '—') : '—'}</span><span class="sub">${Math.max(0, ...load)} tasks doing or owning</span></div></div>
  <div class="card"><div class="card-h"><h2>${esc(m.name)} matrix</h2><p class="hint">Pick a letter for each person on each task. ${m.one.length ? 'Each task needs exactly one ' + m.one.map((l) => '<b>' + l + '</b>').join(' and one ') + '.' : ''} ${m.need.length ? 'At least one <b>' + m.need.join('</b>, <b>') + '</b>.' : ''} Missing people? Add them below or on Team &amp; access.</p></div>
  ${L.length ? `<div class="tbl-wrap raci-wrap"><table class="raci"><thead><tr><th class="rc-task">Task</th><th>Check</th>${P.map((p) => `<th class="rc-p"><span>${esc(p)}</span></th>`).join('')}</tr></thead><tbody>${L.map((i, ix) => { const map = ((i.roles || {})[k]) || {}; return `<tr><td class="rc-task"><a href="#" data-open="${esc(i.id)}" class="t1">${esc(i.id)}</a> <span class="small">${esc(i.item)}</span></td><td>${issues[ix].length ? issues[ix].map((t) => `<span class="badge b-warn">${esc(t)}</span>`).join(' ') : '<span class="badge b-ok">OK</span>'}</td>${P.map((p) => { const v = map[p] || ''; return `<td class="rc-cell"><select data-rc="${esc(i.id)}" data-p="${esc(p)}" class="rc-sel ${v ? 'rc-' + v[0] : ''}" aria-label="${esc(p)} on ${esc(i.id)}"><option value=""></option>${choices.map((c) => `<option ${c === v ? 'selected' : ''}>${c}</option>`).join('')}</select></td>`; }).join('')}</tr>`; }).join('')}</tbody>
  <tfoot><tr><td class="rc-task small muted">Doing or owning</td><td></td>${load.map((n) => `<td class="num small">${n}</td>`).join('')}</tr></tfoot></table></div>` : '<div class="empty"><h3>No tasks in this list</h3><p>Pick another list, or load the starter on its page.</p></div>'}
  <div class="row" style="margin-top:12px;gap:8px"><input type="text" id="rcAdd" placeholder="Add a person column (name)" style="max-width:280px" list="dl-owners"><button class="btn sm" id="rcAddGo">${SC.icon('plus')}Add person</button></div></div>`;
  SC.mountPicker(el);
  $('#rcScope', el).onchange = (e) => { ui.raciScope = e.target.value; SC.render(); };
  el.addEventListener('change', (e) => {
    const s = e.target.closest('[data-rc]'); if (!s) return;
    const it = store.get(col, s.dataset.rc); if (!it) return;
    const roles = Object.assign({}, it.roles || {}), map = Object.assign({}, roles[k] || {});
    if (s.value) map[s.dataset.p] = s.value; else delete map[s.dataset.p];
    roles[k] = map; store.save(col, Object.assign({}, it, { roles }));
  });
  el.addEventListener('click', (e) => { const a = e.target.closest('[data-open]'); if (a) { e.preventDefault(); SC.editItem(a.dataset.open); } });
  $('#rcAddGo', el).onclick = () => { const n = $('#rcAdd', el).value.trim(); if (!n) return; const p = (store.methods().people || []).slice(); if (!p.includes(n)) p.push(n); setMethod({ people: p }); };
  $('#rcCsv', el).onclick = () => SC.download('responsibility-' + k + '-' + ui.raciScope.toLowerCase() + '.csv', SC.csv(L.map((i) => { const map = ((i.roles || {})[k]) || {}; const o = { ID: i.id, Task: i.item }; P.forEach((p) => { o[p] = map[p] || ''; }); return o; })), 'text/csv');
};
SC.rolesOf = (it) => { const k = SC.method('roles'), map = ((it.roles || {})[k]) || {}; return Object.entries(map).map(([p, v]) => v + ': ' + p).join(' · '); };

/* ================= Prioritization ================= */
V.prioritize = function (el) {
  const k = SC.method('prioritize'), m = M.prioritize.list[k], sc = SCOPES();
  if (!sc.length) { el.innerHTML = '<div class="empty"><h3>No lists you can see</h3></div>'; return; }
  if (!sc.some(([c]) => c === ui.prioScope)) ui.prioScope = sc[0][0];
  const col = SC.colOf(ui.prioScope);
  const L = tasksIn(ui.prioScope).filter((i) => i.status !== 'Complete').map((i) => { const v = Object.assign({}, m.auto ? m.auto(i) : {}, ((i.prio || {})[k]) || {}); return { i, v, s: m.score(v) }; });
  L.sort((a, b) => (b.s ?? -1) - (a.s ?? -1));
  const fib = ['1', '2', '3', '5', '8', '13', '20'], ten = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
  const ctl = (f, i, v) => { const [key, , type] = f; const val = v[key] ?? ''; const name = `data-pf="${esc(i.id)}" data-k="${key}"`;
    if (type === 'num') return `<input type="number" min="0" step="any" ${name} value="${esc(val)}" class="pf-num" aria-label="${esc(f[1])}">`;
    const o = type === 'fib' ? fib.map((x) => [x, x]) : type === 'ten' ? ten.map((x) => [x, x]) : type;
    return `<select ${name} aria-label="${esc(f[1])}"><option value=""></option>${o.map(([a, b]) => `<option value="${a}" ${String(val) === a ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`; };
  const scored = L.filter((x) => x.s != null).length;
  el.innerHTML = `<div class="card" style="margin-bottom:16px"><div class="row" style="flex-wrap:wrap;gap:12px">${SC.methodPicker('prioritize', 'prioritize')}<div class="mp"><label class="small muted" for="prScope">List</label>${scopePick('prScope', ui.prioScope)}</div><span class="spacer"></span><button class="btn sm ghost" id="prCsv">Download CSV</button></div>
    <p class="small muted" style="margin-top:10px">${esc(m.best)} ${m.fields.map((f) => '<b>' + esc(f[1]) + '</b>: ' + esc(f[3])).join(' · ')}</p></div>
  <div class="card"><div class="card-h"><h2>${esc(m.name)} ranking</h2><p class="hint">${scored} of ${L.length} open tasks scored. Highest score first; scores save as you choose. ${m.auto ? 'Blank answers are suggested from due date and priority.' : ''}</p></div>
  ${L.length ? `<div class="tbl-wrap"><table class="stack prio"><thead><tr><th class="num">Rank</th><th>Task</th>${m.fields.map((f) => `<th>${esc(f[1])}</th>`).join('')}<th class="num">Score</th></tr></thead><tbody>${L.map((x, ix) => `<tr><td class="num">${x.s != null ? ix + 1 : '—'}</td><td><a href="#" data-open="${esc(x.i.id)}" class="t1">${esc(x.i.id)} · ${esc(x.i.item)}</a><div class="t2">${esc(x.i.owner || 'No owner')} · ${esc(x.i.priority || '')}${x.i.targetDate ? ' · due ' + esc(SC.fmtShort(x.i.targetDate)) : ''}</div></td>${m.fields.map((f) => `<td>${ctl(f, x.i, x.v)}</td>`).join('')}<td class="num"><b>${x.s == null ? '—' : esc(m.label ? m.label(x.v) : x.s)}</b></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><h3>Nothing open in this list</h3></div>'}</div>`;
  SC.mountPicker(el);
  $('#prScope', el).onchange = (e) => { ui.prioScope = e.target.value; SC.render(); };
  el.addEventListener('change', (e) => {
    const s = e.target.closest('[data-pf]'); if (!s) return;
    const it = store.get(col, s.dataset.pf); if (!it) return;
    const prio = Object.assign({}, it.prio || {}), v = Object.assign({}, m.auto ? m.auto(it) : {}, prio[k] || {});
    v[s.dataset.k] = s.value; prio[k] = v; store.save(col, Object.assign({}, it, { prio }));
  });
  el.addEventListener('click', (e) => { const a = e.target.closest('[data-open]'); if (a) { e.preventDefault(); SC.editItem(a.dataset.open); } });
  $('#prCsv', el).onclick = () => SC.download('priorities-' + k + '-' + ui.prioScope.toLowerCase() + '.csv', SC.csv(L.map((x, ix) => { const o = { Rank: x.s != null ? ix + 1 : '', ID: x.i.id, Task: x.i.item }; m.fields.forEach((f) => { o[f[1]] = x.v[f[0]] ?? ''; }); o.Score = x.s == null ? '' : (m.label ? m.label(x.v) : x.s); return o; })), 'text/csv');
};
})(window.SC);
