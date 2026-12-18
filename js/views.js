/* App shell helpers, dashboard, checklist views and the record editor */
(function (SC) {
'use strict';
const { esc, $, $$, badge, opts, store } = SC;
const ui = SC.ui = { filters: {}, mode: {}, customizing: false };
const ICON = {
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.8.3 5 2.6 5 5.8"/>', grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  tree: '<rect x="9" y="2.5" width="6" height="4.5" rx="1"/><rect x="2.5" y="17" width="6" height="4.5" rx="1"/><rect x="15.5" y="17" width="6" height="4.5" rx="1"/><path d="M12 7v5M5.5 17v-5h13v5"/>', crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  sort: '<path d="M4 6h10M4 12h7M4 18h4M17 4v16M14 17l3 3 3-3"/>', layers: '<path d="M12 3 2 8l10 5 10-5z"/><path d="m2 13 10 5 10-5"/>', crm: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 8 2.5 8h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>', task: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8 12 2.5 2.5L16 9"/>',
  dash: '<path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 4v4h6V4z"/>', cube: '<path d="M12 3 3 7.5v9L12 21l9-4.5v-9z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
  brief: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>', sales: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
  mkt: '<path d="M3 11v3l12 5V6L3 11z"/><path d="M15 9a3 3 0 0 1 0 6M6 14l1 5h3l-1-4"/>', prod: '<path d="M12 2l3 6 6 1-4.5 4.5L18 20l-6-3-6 3 1.5-6.5L3 9l6-1z"/>',
  ev: '<path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5"/>', ai: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/>',
  dec: '<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>', kpi: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  bench: '<path d="M12 3v18M5 8h14M7 8l-3 7h6zM17 8l-3 7h6z"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  data: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  warn: '<path d="M12 3 2 21h20z"/><path d="M12 10v5M12 18h.01"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 8h.01"/>',
  out: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>', copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  exec: '<circle cx="12" cy="7" r="3"/><path d="M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/><path d="M3 10h3M18 10h3"/>', fin: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  ops: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/>',
  tech: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3"/>', flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>', plug: '<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/>', code: '<path d="m8 8-5 4 5 4M16 8l5 4-5 4M14 4l-4 16"/>',
  rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2"/><path d="M9 15l-3-3c1-4 4-8 11-9-1 7-5 10-9 11z"/><circle cx="14.5" cy="9.5" r="1.5"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"/>',
  team: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14h1a4 4 0 0 1 4 4v1"/>', hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'
};
SC.icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ''}</svg>`;

/* ---------- small UI services ---------- */
SC.toast = function (msg, undo) {
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `<span>${esc(msg)}</span>` + (undo ? '<button type="button">Undo</button>' : '');
  if (undo) t.querySelector('button').onclick = () => { undo(); t.remove(); };
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), undo ? 7000 : 3800);
};
SC.banner = function (msg, kind, html) { $('#banner').innerHTML = msg ? `<div class="banner ${kind || ''}">${html ? msg : esc(msg)}</div>` : ''; };
SC.copy = async function (text, label) {
  try { await navigator.clipboard.writeText(text); SC.toast((label || 'Text') + ' copied.'); }
  catch (e) { SC.modal(`<h2>Copy ${esc(label || 'text')}</h2><p class="muted small" style="margin-bottom:8px">Your browser blocked automatic copying. Select all and copy.</p><textarea style="min-height:260px" readonly>${esc(text)}</textarea><div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" data-close>Close</button></div>`, (m) => { const ta = $('textarea', m); ta.focus(); ta.select(); }); }
};
SC.download = async function (filename, data, mime) {
  let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dl = null; }
  if (dl) { try { await dl.save({ filename, data: typeof data === 'string' ? new Blob([data], { type: mime || 'text/plain' }) : data }); SC.toast(filename + ' saved.'); return; } catch (e) { if (e && /declin|cancel|abort/i.test(e.code || e.message || '')) { SC.toast('Download cancelled.'); return; } } }
  if (typeof data === 'string') { SC.copy(data, filename); return; }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); SC.toast('Downloading ' + filename + '…'); } catch (e) { SC.toast('Downloads are not available in this view.'); }
};
SC.modal = function (html, onMount) {
  const w = $('#modal'); w.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`; w.classList.add('on');
  w.onclick = (e) => { if (e.target === w || e.target.closest('[data-close]')) SC.closeModal(); };
  onMount && onMount(w.firstElementChild);
};
SC.closeModal = () => { const w = $('#modal'); w.classList.remove('on'); w.innerHTML = ''; };
SC.confirm = (title, text, yes, fn) => SC.modal(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p><div class="row" style="margin-top:16px"><span class="spacer"></span><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="cfYes">${esc(yes)}</button></div>`, (m) => { $('#cfYes', m).onclick = () => { SC.closeModal(); fn(); }; });
const scrim = () => $('#scrim');
SC.openDrawer = function ({ title, sub, body, foot, onMount, wide }) {
  const d = $('#drawer'); SC.closeCopilot && SC.closeCopilot(true);
  d.style.width = wide ? 'min(900px,100%)' : '';
  d.innerHTML = `<div class="d-head"><div style="flex:1;min-width:0"><h2>${esc(title)}</h2>${sub ? `<div class="sub">${sub}</div>` : ''}</div><button class="icon-btn" data-x aria-label="Close editor">${SC.icon('x')}</button></div><div class="d-body">${body}</div>${foot ? `<div class="d-foot">${foot}</div>` : ''}`;
  d.classList.add('on'); scrim().classList.add('on'); $('[data-x]', d).onclick = SC.closeDrawer;
  onMount && onMount(d); setTimeout(() => { const f = $('input:not([readonly]),select,textarea', d); f && f.focus({ preventScroll: true }); }, 260);
};
SC.closeDrawer = () => { $('#drawer').classList.remove('on'); if (!$('#copilot').classList.contains('on') && !$('#side').classList.contains('on')) scrim().classList.remove('on'); };

/* ---------- datalists shared by every form ---------- */
SC.datalists = function () {
  const d = store.data;
  const owners = new Set(); d.items.forEach((i) => i.owner && owners.add(i.owner)); d.align.forEach((a) => a.owner && owners.add(a.owner));
  d.evidence.forEach((e) => e.owner && owners.add(e.owner)); d.recs.forEach((r) => { r.propOwner && owners.add(r.propOwner); r.approvedBy && owners.add(r.approvedBy); }); d.decisions.forEach((x) => x.maker && owners.add(x.maker)); d.kpis.forEach((k) => k.owner && owners.add(k.owner)); ['roleitems', 'opps', 'contracts', 'risks', 'compliance', 'okrs', 'integrations'].forEach((c) => (d[c] || []).forEach((x) => x.owner && owners.add(x.owner)));
  const L = (id, arr) => `<datalist id="dl-${id}">${[...arr].map((v) => `<option value="${esc(v)}">`).join('')}</datalist>`;
  return L('owners', owners) + L('workstreams', new Set(d.items.concat(d.roleitems || []).map((i) => i.workstream).filter(Boolean))) + L('itemids', d.items.map((i) => i.id)) + L('recids', d.recs.map((r) => r.id)) + L('kpinames', new Set(d.kpis.map((k) => k.kpi).filter(Boolean)));
};
/* ---------- generic explained form ---------- */
SC.form = function (defs, rec, calc) {
  return SC.datalists() + defs.map((f) => {
    if (f.sec) return `<div class="form-sec">${esc(f.sec)}</div>`;
    const v = rec[f.k] == null ? '' : rec[f.k];
    let ctl;
    if (f.type === 'calc') return `<div class="field calc"><label>${esc(f.label)} <span class="tag-auto">auto</span></label><div class="ctl" data-calc="${f.k}">${calc ? calc(f.k) : ''}</div><p class="help">${f.help}</p></div>`;
    if (f.type === 'ro') ctl = `<input type="text" name="${f.k}" value="${esc(v)}" readonly>`;
    else if (f.type === 'select') ctl = `<select name="${f.k}">${opts(f.options, v, f.blank)}</select>`;
    else if (f.type === 'textarea') ctl = `<textarea name="${f.k}">${esc(v)}</textarea>`;
    else ctl = `<input type="${f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}" ${f.type === 'number' ? 'step="any"' : ''} name="${f.k}" value="${esc(v)}" ${f.list ? `list="dl-${f.list}"` : ''}>`;
    return `<div class="field"><label for="f-${f.k}">${esc(f.label)}</label><div class="ctl">${ctl.replace('name=', `id="f-${f.k}" name=`)}</div><p class="help">${f.help}</p></div>`;
  }).join('');
};
SC.readForm = function (root, defs, rec) {
  const out = Object.assign({}, rec);
  defs.forEach((f) => { if (!f.k || f.type === 'calc' || f.type === 'ro') return; const el = root.querySelector(`[name="${f.k}"]`); if (!el) return; out[f.k] = f.type === 'number' ? (el.value === '' ? '' : +el.value) : el.value.trim(); });
  return out;
};
/* save with undo */
SC.saveUndo = function (col, rec, msg) {
  const prev = store.save(col, rec); if (prev === null && !store.get(col, rec.id)) return;
  SC.toast(msg || 'Saved.', () => { if (prev) store.save(col, prev, { noStamp: true }); else store.remove(col, rec.id); });
};
SC.removeUndo = function (col, id, msg) { const prev = store.remove(col, id); if (prev) SC.toast(msg || 'Deleted.', () => store.save(col, prev, { noStamp: true })); };

/* ---------- insights engine (always on, no AI call needed) ---------- */
SC.insights = function () {
  const d = store.data, out = [], items = d.items, sum = SC.summary(items), b = SC.bench(store.cfg(), d.bench);
  const over = items.filter((i) => SC.health(i) === 'Overdue');
  if (over.length) out.push({ hot: 1, icon: 'warn', text: SC.plural(over.length, 'checklist item') + ' overdue', sub: over.slice(0, 3).map((i) => i.id + ' ' + i.item).join(' · '), go: '#' + SC.CAT_KEY[over[0].cat] });
  const blocked = items.filter((i) => i.status === 'Blocked' || i.status === 'At Risk');
  if (blocked.length) out.push({ hot: 1, icon: 'warn', text: SC.plural(blocked.length, 'item') + ' at risk or blocked', sub: blocked.slice(0, 3).map((i) => i.id + ' ' + i.item).join(' · '), go: '#' + SC.CAT_KEY[blocked[0].cat] });
  if (b.gap < 0) out.push({ hot: 1, icon: 'bench', text: 'Pipeline gap of ' + SC.money(-b.gap, 1), sub: 'Coverage is ' + b.coverageNow.toFixed(1) + 'x against a ' + b.cov + 'x target. ' + b.pipeAction, go: '#benchmarks' });
  if (b.mGap < 0) out.push({ icon: 'bench', text: 'Marketing budget ' + SC.money(-b.mGap, 1) + ' under benchmark', sub: SC.pct(b.mPct, 1) + ' of revenue vs ' + SC.pct(b.b.mLo, 1) + '–' + SC.pct(b.b.mHi, 1) + ' for ' + b.b.profile + ', ' + b.b.mode + '.', go: '#benchmarks' });
  if (b.pGap < 0) out.push({ icon: 'bench', text: 'Product / R&D budget ' + SC.money(-b.pGap, 1) + ' under benchmark', sub: SC.pct(b.pPct, 1) + ' of revenue vs ' + SC.pct(b.b.pLo, 1) + '–' + SC.pct(b.b.pHi, 1) + '.', go: '#benchmarks' });
  const noDate = items.filter((i) => SC.health(i) === 'No Date');
  if (noDate.length) out.push({ icon: 'cal', text: SC.plural(noDate.length, 'open item') + ' with no target date', sub: 'Dates drive health, ranking and Outlook reminders. Start with High priority items.', go: '#' + SC.CAT_KEY[noDate[0].cat] });
  if (sum.Overall.noOwner) out.push({ icon: 'info', text: SC.plural(sum.Overall.noOwner, 'open item') + ' with no owner', sub: 'Unowned items add 5 points to priority so they surface first.', go: '#' + SC.CAT_KEY[(items.find((i) => !i.owner) || {}).cat || 'Sales'] });
  const mis = d.align.filter((a) => a.status === 'Misaligned');
  if (mis.length) out.push({ hot: 1, icon: 'warn', text: SC.plural(mis.length, 'alignment question') + ' marked misaligned', sub: mis.map((a) => a.q).join(' · '), go: '#dashboard' });
  const pend = d.recs.filter((r) => (r.decision || 'Pending Review') === 'Pending Review');
  if (pend.length) out.push({ icon: 'ai', text: SC.plural(pend.length, 'AI recommendation') + ' awaiting your decision', sub: 'Approve, reject or send back. Approved changes flow to the checklist and the Decision Log.', go: '#recommendations' });
  const ready = d.evidence.filter((e) => SC.evCalc(e).readiness === 'Ready for AI Recommendation' && e.reviewStatus !== 'Excluded' && !d.recs.some((r) => (r.sources || '').includes(e.id)));
  if (ready.length) out.push({ icon: 'ev', text: SC.plural(ready.length, 'evidence row') + ' ready to become recommendations', sub: 'Copilot can draft them for you.', go: '#evidence' });
  const clar = d.evidence.filter((e) => e.reviewStatus === 'Needs Clarification');
  if (clar.length) out.push({ hot: 1, icon: 'ev', text: SC.plural(clar.length, 'evidence row') + ' need clarification', sub: clar.map((e) => e.id).join(', '), go: '#evidence' });
  const decOver = d.decisions.filter((x) => SC.decCalc(x).status === 'Outcome Review Overdue');
  if (decOver.length) out.push({ hot: 1, icon: 'dec', text: SC.plural(decOver.length, 'decision outcome review') + ' overdue', sub: decOver.map((x) => x.id).join(', '), go: '#decisions' });
  const kpiBelow = latestKpis().filter((k) => SC.kpiCalc(k).status === 'Below Target');
  if (kpiBelow.length) out.push({ icon: 'kpi', text: SC.plural(kpiBelow.length, 'KPI') + ' below target in the latest week', sub: kpiBelow.map((k) => k.kpi).join(' · '), go: '#kpis' });
  if (!d.kpis.some((k) => k.week && SC.num(k.actual) != null)) out.push({ icon: 'kpi', text: 'No weekly KPI actuals recorded yet', sub: 'Enter this week’s numbers to unlock trends and the 3D KPI landscape.', go: '#kpis' });
  return out;
};
function latestKpis() { const m = {}; store.data.kpis.forEach((k) => { if (!k.week || SC.num(k.actual) == null) return; if (!m[k.kpi] || k.week > m[k.kpi].week) m[k.kpi] = k; }); return Object.values(m); }
SC.latestKpis = latestKpis;
SC.insightHTML = (list) => list.length ? `<div class="ins">${list.map((i) => `<div class="ins-item ${i.hot ? 'hot' : ''}"><div class="ico">${SC.icon(i.icon)}</div><div><p>${esc(i.text)}</p><p class="t2">${esc(i.sub || '')}</p></div>${i.go ? `<a class="btn sm ghost" href="${i.go}">Open</a>` : ''}</div>`).join('')}</div>` : '<div class="empty"><h3>All clear</h3><p>No overdue work, gaps or pending decisions right now.</p></div>';

/* ================= DASHBOARD ================= */
const WIDGETS = [
  { id: 'kpis', name: 'Headline numbers', size: 'c12' }, { id: 'skyline', name: '3D growth skyline', size: 'c8' }, { id: 'insights', name: 'Copilot insights', size: 'c4' },
  { id: 'rings', name: 'Completion by function', size: 'c6' }, { id: 'health', name: 'Health mix', size: 'c6' },
  { id: 'summary', name: 'Growth execution summary', size: 'c12' }, { id: 'focus', name: 'This week’s top priorities', size: 'c7' }, { id: 'aiqueue', name: 'AI-assisted weekly review', size: 'c5' },
  { id: 'invest', name: 'Growth investment balance', size: 'c12' }, { id: 'align', name: 'Weekly CGO alignment check', size: 'c12' }, { id: 'upcoming', name: 'Due in the next 14 days', size: 'c6' }, { id: 'howto', name: 'How to run this workspace', size: 'c6' }
];
function layout() {
  let L = null; try { L = JSON.parse(localStorage.getItem('sidecar-cgo-layout') || 'null'); } catch (e) { L = null; }
  if (!Array.isArray(L)) L = WIDGETS.map((w) => ({ id: w.id, size: w.size, hidden: false }));
  WIDGETS.forEach((w) => { if (!L.find((x) => x.id === w.id)) L.push({ id: w.id, size: w.size, hidden: false }); });
  return L.filter((x) => WIDGETS.find((w) => w.id === x.id));
}
function saveLayout(L) { try { localStorage.setItem('sidecar-cgo-layout', JSON.stringify(L)); } catch (e) { /* ignore */ } }
const SIZES = ['c4', 'c6', 'c8', 'c12'];

const W = {};
W.kpis = () => {
  const s = SC.summary(store.data.items).Overall, b = SC.bench(store.cfg(), store.data.bench);
  const pend = store.data.recs.filter((r) => (r.decision || 'Pending Review') === 'Pending Review').length;
  return `<div class="tiles">
    <div class="tile"><span class="lab">Execution complete</span><span class="num">${Math.round(s.pct * 100)}%</span><span class="sub">${s.complete} of ${s.active} active items</span></div>
    <div class="tile ${s.riskBlocked ? 'hot' : ''}"><span class="lab">At risk / blocked</span><span class="num">${s.riskBlocked}</span><span class="sub">${s.inProgress} in progress</span></div>
    <div class="tile ${s.overdue ? 'hot' : ''}"><span class="lab">Overdue</span><span class="num">${s.overdue}</span><span class="sub">${s.dueSoon} due in 14 days</span></div>
    <div class="tile ${b.gap < 0 ? 'hot' : 'good'}"><span class="lab">Pipeline coverage</span><span class="num">${b.coverageNow.toFixed(1)}x</span><span class="sub">target ${b.cov}x · ${b.gap < 0 ? 'gap ' + SC.money(-b.gap, 1) : 'surplus ' + SC.money(b.gap, 1)}</span></div>
    <div class="tile"><span class="lab">Revenue target</span><span class="num">${SC.money(b.tgt, 1)}</span><span class="sub">${SC.money(b.rev, 1)} today</span></div>
    <div class="tile ${pend ? 'hot' : ''}"><span class="lab">Decisions waiting</span><span class="num">${pend}</span><span class="sub">AI recommendations</span></div></div>`;
};
W.skyline = () => `<div class="card-h"><h2>Growth skyline</h2><a class="btn sm ghost" href="#reports">Full 3D reports</a><p class="hint">Each tower is a workstream; floors are items coloured by status. Tall orange or red floors need attention.</p></div><div class="fig3d" id="dashSky"></div><div class="legend">${['Complete', 'In Progress', 'Not Started', 'At Risk', 'Blocked'].map((k) => `<span><i style="background:${SC.COLORS[k]}"></i>${k}</span>`).join('')}</div>`;
W.insights = () => `<div class="card-h"><h2>Copilot insights</h2><button class="btn sm accent" data-ask="What should I focus on this week? Give me the top 5 moves with owners.">Ask Copilot</button><p class="hint">Recalculated on every change from your checklists, evidence, KPIs and budgets.</p></div>${SC.insightHTML(SC.insights().slice(0, 6))}`;
W.rings = () => { const s = SC.summary(store.data.items); return `<div class="card-h"><h2>Completion by function</h2></div><div class="ring">${SC.CATS.map((c) => SC.charts.ring(s[c].pct, SC.COLORS[c] === '#b9c7dc' ? '#7ee0ff' : SC.COLORS[c], c, s[c].complete + ' of ' + s[c].active)).join('')}</div>`; };
W.health = () => {
  const items = store.data.items, keys = ['Complete', 'On Track', 'Due Soon', 'No Date', 'At Risk', 'Blocked', 'Overdue'];
  return `<div class="card-h"><h2>Health mix</h2><p class="hint">Health combines status with target dates. “No Date” items cannot be tracked — give them dates.</p></div>` + SC.charts.stack(SC.CATS.map((c) => { const L = items.filter((i) => i.cat === c && i.status !== 'Not Applicable'); return { label: c, parts: keys.map((k) => ({ k, v: L.filter((i) => SC.health(i) === k).length })) }; }), keys);
};
W.summary = () => {
  const s = SC.summary(store.data.items);
  const row = (c, k) => `<tr ${k ? `class="click" data-go="#${k}"` : ''}><td><b>${esc(c)}</b></td><td class="num">${s[c].active}</td><td class="num">${s[c].complete}</td><td class="num">${s[c].inProgress}</td><td class="num">${s[c].riskBlocked ? `<span class="badge b-risk plain">${s[c].riskBlocked}</span>` : 0}</td><td class="num">${s[c].overdue ? `<span class="badge b-bad plain">${s[c].overdue}</span>` : 0}</td><td class="num">${Math.round(s[c].pct * 100)}%</td></tr>`;
  return `<div class="card-h"><h2>Growth execution summary</h2><p class="hint">Active excludes Not Applicable. Click a row to open that checklist.</p></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Category</th><th class="num">Active</th><th class="num">Complete</th><th class="num">In progress</th><th class="num">At risk / blocked</th><th class="num">Overdue</th><th class="num">Completion</th></tr></thead><tbody>${SC.CATS.map((c) => row(c, SC.CAT_KEY[c])).join('')}${row('Overall')}</tbody></table></div>`;
};
W.focus = () => {
  const items = store.data.items.filter((i) => SC.score(i) != null).sort((a, b) => SC.score(b) - SC.score(a)).slice(0, 7);
  return `<div class="card-h"><h2>This week’s top priorities</h2><p class="hint">Highest AI priority scores across all three functions.</p></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Item</th><th>Owner</th><th>Health</th><th class="num">Score</th></tr></thead><tbody>${items.map((i) => `<tr class="click" data-item="${esc(i.id)}"><td><div class="t1">${esc(i.id)} · ${esc(i.item)}</div><div class="t2">${esc(i.cat)} · ${esc(i.priority)}</div></td><td>${esc(i.owner || '—')}</td><td>${badge(SC.health(i))}</td><td class="num">${SC.score(i)}</td></tr>`).join('')}</tbody></table></div>`;
};
W.aiqueue = () => {
  const d = store.data, pend = d.recs.filter((r) => (r.decision || 'Pending Review') === 'Pending Review').length;
  const hi = d.recs.filter((r) => r.risk === 'High' || r.risk === 'Critical').length;
  const weeks = d.recs.map((r) => r.week).filter(Boolean).sort();
  return `<div class="card-h"><h2>AI-assisted weekly review</h2><p class="hint">Evidence → recommendation → human decision → outcome review.</p></div><div class="tiles">
  <a class="tile" href="#evidence" style="text-decoration:none;color:inherit"><span class="lab">Evidence rows</span><span class="num">${d.evidence.length}</span></a>
  <a class="tile" href="#recommendations" style="text-decoration:none;color:inherit"><span class="lab">Recommendations</span><span class="num">${d.recs.length}</span></a>
  <a class="tile ${pend ? 'hot' : ''}" href="#recommendations" style="text-decoration:none;color:inherit"><span class="lab">Pending approval</span><span class="num">${pend}</span></a>
  <div class="tile good"><span class="lab">Approved</span><span class="num">${d.recs.filter((r) => r.decision === 'Approved').length}</span></div>
  <div class="tile"><span class="lab">Rejected</span><span class="num">${d.recs.filter((r) => r.decision === 'Rejected').length}</span></div>
  <div class="tile ${hi ? 'hot' : ''}"><span class="lab">High / critical risk</span><span class="num">${hi}</span></div></div>
  <p class="muted small" style="margin-top:10px">Latest review week: ${weeks.length ? SC.fmtDate(weeks[weeks.length - 1]) : 'none yet'}</p>`;
};
W.invest = () => {
  const b = SC.bench(store.cfg(), store.data.bench);
  const row = (m, v, t, g, n) => `<tr><td><b>${m}</b></td><td class="num">${v}</td><td>${t}</td><td>${g}</td><td>${esc(n)}</td></tr>`;
  return `<div class="card-h"><h2>Growth investment balance</h2><a class="btn sm ghost" href="#benchmarks">Adjust inputs</a><p class="hint">${esc(b.b.profile)} · ${esc(b.b.mode)} benchmark. Change the profile and budgets on the Benchmark Selector.</p></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Metric</th><th class="num">Value</th><th>Benchmark / target</th><th>Gap / status</th><th>Next action</th></tr></thead><tbody>
  ${row('Annual revenue / ARR', SC.money(b.rev), '—', '—', '')}
  ${row('Revenue target', SC.money(b.tgt), SC.pct(b.growth, 1) + ' growth', '—', '')}
  ${row('Required pipeline', SC.money(b.reqPipe), 'Target × ' + b.cov + 'x coverage', '—', '')}
  ${row('Current qualified pipeline', SC.money(b.pipe), b.coverageNow.toFixed(1) + 'x coverage', b.gap < 0 ? badge('Below target', 'b-bad') : badge('Meets target', 'b-ok'), b.pipeAction)}
  ${row('Marketing budget % of revenue', SC.pct(b.mPct, 1), SC.pct(b.b.mLo, 1) + ' – ' + SC.pct(b.b.mHi, 1), b.mGap < 0 ? badge('Under range', 'b-risk') : b.mk > b.mHi ? badge('Above range', 'b-warn') : badge('Within range', 'b-ok'), b.mAction)}
  ${row('Product dev / R&D % of revenue', SC.pct(b.pPct, 1), SC.pct(b.b.pLo, 1) + ' – ' + SC.pct(b.b.pHi, 1), b.pGap < 0 ? badge('Under range', 'b-risk') : b.pd > b.pHi ? badge('Above range', 'b-warn') : badge('Within range', 'b-ok'), b.pAction)}
  </tbody></table></div>`;
};
W.align = () => `<div class="card-h"><h2>Weekly CGO alignment check</h2><button class="btn sm" data-addalign>${SC.icon('plus')}Add question</button><p class="hint">Five questions the leadership team answers every week. Click one to update it; Misaligned answers become dashboard alerts.</p></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>#</th><th>Alignment question</th><th>Owner</th><th>Status</th><th>Review date</th><th>Next action</th><th>Reminder</th></tr></thead><tbody>${store.data.align.map((a, i) => {
  const link = a.reviewDate && a.nextAction ? SC.outlookLink(store.cfg().calPrefix + ' Alignment: ' + a.q, a.reviewDate, 'Owner: ' + (a.owner || 'Unassigned') + '\nStatus: ' + a.status + '\nNext Action: ' + a.nextAction + '\nNotes: ' + (a.notes || ''), store.cal()) : '';
  return `<tr class="click" data-align="${esc(a.id)}"><td class="num">${i + 1}</td><td><div class="t1">${esc(a.q)}</div></td><td>${esc(a.owner || '—')}</td><td>${badge(a.status || 'Needs Review')}</td><td class="nowrap">${a.reviewDate ? esc(SC.fmtDate(a.reviewDate)) + (SC.daysUntil(a.reviewDate) < 0 ? ' ' + badge('Past', 'b-bad') : '') : '—'}</td><td>${esc(a.nextAction || '—')}</td><td>${link ? `<a class="btn sm ghost" href="${esc(link)}" target="_blank" rel="noopener" data-stop>Add to Outlook</a>` : '<span class="muted small">Add date + next action</span>'}</td></tr>`;
}).join('')}</tbody></table></div>`;
W.upcoming = () => {
  const L = store.data.items.filter((i) => { const d = SC.daysUntil(i.targetDate); return d != null && d >= 0 && d <= 14 && i.status !== 'Complete' && i.status !== 'Not Applicable'; }).sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  return `<div class="card-h"><h2>Due in the next 14 days</h2><a class="btn sm ghost" href="#calendar">Calendar</a></div>${L.length ? `<div class="tbl-wrap"><table class="stack"><tbody>${L.map((i) => `<tr class="click" data-item="${esc(i.id)}"><td class="nowrap">${esc(SC.fmtShort(i.targetDate))}</td><td><div class="t1">${esc(i.item)}</div><div class="t2">${esc(i.id)} · ${esc(i.owner || 'Unassigned')}</div></td><td>${badge(i.status)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><h3>Nothing due in two weeks</h3><p>Add target dates to checklist items to see them here.</p></div>'}`;
};
W.howto = () => `<div class="card-h"><h2>How to run this workspace</h2><button class="btn sm ghost" data-guide>Full guide</button></div><ol class="steps">${(store.cfg().howto || []).map((h) => `<li>${esc(String(h).replace(/^\d+\.\s*/, ''))}</li>`).join('')}</ol>`;

SC.views = SC.views || {};
SC.views.dashboard = function (el) {
  const L = layout();
  el.innerHTML = `<div class="row" style="margin-bottom:16px"><p class="lede" style="margin:0;flex:1">One view of execution across Sales, Marketing and Product Development &amp; Direction — with investment balance, alignment and the AI review queue.</p>
    <button class="btn ${ui.customizing ? 'primary' : ''}" id="custBtn">${SC.icon('gear')}${ui.customizing ? 'Done customizing' : 'Customize dashboard'}</button></div>
    ${ui.customizing ? `<div class="card" style="margin-bottom:16px"><div class="card-h"><h2>Customize</h2><button class="btn sm ghost" id="resetLayout">Reset layout</button><p class="hint">Drag tiles to reorder. Use the size buttons to make a tile wider or narrower, and hide what you don’t need. Layout is saved in this browser.</p></div><div class="hidden-list">${L.filter((x) => x.hidden).map((x) => `<button class="chip" data-show="${x.id}">+ ${esc(WIDGETS.find((w) => w.id === x.id).name)}</button>`).join('') || '<span class="muted small">All tiles are visible.</span>'}</div></div>` : ''}
    <div class="grid ${ui.customizing ? 'customizing' : ''}" id="dashGrid">${L.filter((x) => !x.hidden).map((x) => `<section class="card widget ${x.size}" data-w="${x.id}" ${ui.customizing ? 'draggable="true"' : ''}><div class="wctl"><button data-size="-1" aria-label="Narrower">−</button><button data-size="1" aria-label="Wider">+</button><button data-hide aria-label="Hide tile">Hide</button></div>${W[x.id]()}</section>`).join('')}</div>`;
  $('#custBtn').onclick = () => { ui.customizing = !ui.customizing; SC.render(); };
  const rl = $('#resetLayout'); if (rl) rl.onclick = () => { try { localStorage.removeItem('sidecar-cgo-layout'); } catch (e) { /* ignore */ } SC.render(); };
  $$('[data-show]').forEach((b) => b.onclick = () => { const L2 = layout(); L2.find((x) => x.id === b.dataset.show).hidden = false; saveLayout(L2); SC.render(); });
  const grid = $('#dashGrid');
  grid.addEventListener('click', (e) => {
    const w = e.target.closest('[data-w]'); const id = w && w.dataset.w;
    if (e.target.closest('[data-size]')) { const L2 = layout(); const x = L2.find((y) => y.id === id); x.size = SIZES[Math.max(0, Math.min(3, SIZES.indexOf(x.size) + +e.target.closest('[data-size]').dataset.size))]; saveLayout(L2); SC.render(); return; }
    if (e.target.closest('[data-hide]')) { const L2 = layout(); L2.find((y) => y.id === id).hidden = true; saveLayout(L2); SC.render(); return; }
    if (e.target.closest('[data-stop]')) return;
    const it = e.target.closest('[data-item]'); if (it) { SC.editItem(it.dataset.item); return; }
    const al = e.target.closest('[data-align]'); if (al) { SC.editAlign(al.dataset.align); return; }
    const go = e.target.closest('[data-go]'); if (go) { location.hash = go.dataset.go; return; }
    const ask = e.target.closest('[data-ask]'); if (ask) { SC.openCopilot(ask.dataset.ask); return; }
    if (e.target.closest('[data-addalign]')) { SC.editAlign(null); return; }
    if (e.target.closest('[data-guide]')) { SC.guide(); }
  });
  if (ui.customizing) {
    let drag = null;
    $$('.widget', grid).forEach((w) => {
      w.addEventListener('dragstart', () => { drag = w.dataset.w; });
      w.addEventListener('dragover', (e) => { e.preventDefault(); w.classList.add('dragover'); });
      w.addEventListener('dragleave', () => w.classList.remove('dragover'));
      w.addEventListener('drop', (e) => { e.preventDefault(); w.classList.remove('dragover'); if (!drag || drag === w.dataset.w) return; const L2 = layout(); const a = L2.findIndex((x) => x.id === drag); const [m] = L2.splice(a, 1); L2.splice(L2.findIndex((x) => x.id === w.dataset.w), 0, m); saveLayout(L2); SC.render(); });
    });
  }
  const sky = $('#dashSky'); if (sky) SC.three.skyline(sky, store.data.items, (cat, ws) => { ui.filters[SC.CAT_KEY[cat]] = { ws }; location.hash = '#' + SC.CAT_KEY[cat]; });
};

/* ================= CHECKLISTS ================= */
SC.views.checklist = function (el, key) {
  const cat = SC.KEY_CAT[key], col = SC.colOf(cat);
  const all = store.data[col].filter((i) => i.cat === cat);
  const f = ui.filters[key] = Object.assign({ q: '', status: '', priority: '', health: '', owner: '', ws: '', sort: 'rank' }, ui.filters[key] || {});
  const mode = ui.mode[key] || 'list';
  const ranks = SC.rankMap(all), s = SC.summary(all, [cat])[cat];
  const owners = [...new Set(all.map((i) => i.owner).filter(Boolean))].sort();
  const wss = [...new Set(all.map((i) => i.workstream).filter(Boolean))];
  let L = all.filter((i) => (!f.q || (i.id + ' ' + i.item + ' ' + i.dod + ' ' + i.owner + ' ' + i.notes + ' ' + i.nextAction).toLowerCase().includes(f.q.toLowerCase())) && (!f.status || i.status === f.status) && (!f.priority || i.priority === f.priority) && (!f.health || SC.health(i) === f.health) && (!f.owner || (f.owner === '_none' ? !i.owner : i.owner === f.owner)) && (!f.ws || i.workstream === f.ws));
  const sorters = { rank: (a, b) => (ranks[a.id] || 999) - (ranks[b.id] || 999), id: (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }), date: (a, b) => (a.targetDate || '9999').localeCompare(b.targetDate || '9999'), owner: (a, b) => (a.owner || 'zzz').localeCompare(b.owner || 'zzz') };
  L.sort(sorters[f.sort] || sorters.rank);
  el.innerHTML = `<div class="tiles" style="margin-bottom:16px">
    <div class="tile"><span class="lab">Completion</span><span class="num">${Math.round(s.pct * 100)}%</span><span class="sub">${s.complete} of ${s.active} active</span></div>
    <div class="tile"><span class="lab">In progress</span><span class="num">${s.inProgress}</span><span class="sub">${s.notStarted} not started</span></div>
    <div class="tile ${s.riskBlocked ? 'hot' : ''}"><span class="lab">At risk / blocked</span><span class="num">${s.riskBlocked}</span></div>
    <div class="tile ${s.overdue ? 'hot' : ''}"><span class="lab">Overdue</span><span class="num">${s.overdue}</span><span class="sub">${s.dueSoon} due soon</span></div>
    <div class="tile ${s.noOwner ? 'hot' : ''}"><span class="lab">Unowned</span><span class="num">${s.noOwner}</span><span class="sub">open items</span></div></div>
  <div class="card"><div class="toolbar">
    <div class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" id="fq" placeholder="Search ${esc(cat)} items, owners, notes…" value="${esc(f.q)}" aria-label="Search"></div>
    <select id="fstatus" aria-label="Filter by status">${opts(SC.STATUSES, f.status, 'All statuses')}</select>
    <select id="fhealth" aria-label="Filter by health">${opts(['Overdue', 'Due Soon', 'On Track', 'No Date', 'At Risk', 'Blocked', 'Complete', 'N/A'], f.health, 'All health')}</select>
    <select id="fprio" aria-label="Filter by priority">${opts(SC.PRIORITIES, f.priority, 'All priorities')}</select>
    <select id="fowner" aria-label="Filter by owner"><option value="">All owners</option><option value="_none" ${f.owner === '_none' ? 'selected' : ''}>Unassigned</option>${owners.map((o) => `<option ${o === f.owner ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
    <select id="fws" aria-label="Filter by workstream">${opts(wss, f.ws, 'All workstreams')}</select>
    <select id="fsort" aria-label="Sort">${[['rank', 'Sort: AI rank'], ['id', 'Sort: ID'], ['date', 'Sort: target date'], ['owner', 'Sort: owner']].map(([v, t]) => `<option value="${v}" ${v === f.sort ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <div class="seg" role="group" aria-label="View"><button class="${mode === 'list' ? 'on' : ''}" data-mode="list">List</button><button class="${mode === 'board' ? 'on' : ''}" data-mode="board">Board</button></div>
    <button class="btn primary" id="addItem">${SC.icon('plus')}Add item</button>
  </div>
  <p class="muted small" style="margin:-4px 0 12px">${L.length} of ${all.length} items${(f.q || f.status || f.health || f.priority || f.owner || f.ws) ? ' · <button class="chip" id="clearF">Clear filters</button>' : ''} · Change status right in the list, or click a row to edit every field with explanations.</p>
  ${mode === 'board' ? board(L) : list(L, ranks)}</div>`;
  const set = (k) => (e) => { f[k] = e.target.value; SC.render(); };
  $('#fq').addEventListener('input', SC.debounce((e) => { f.q = e.target.value; SC.render(); const q = $('#fq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 250));
  $('#fstatus').onchange = set('status'); $('#fhealth').onchange = set('health'); $('#fprio').onchange = set('priority'); $('#fowner').onchange = set('owner'); $('#fws').onchange = set('ws'); $('#fsort').onchange = set('sort');
  const cf = $('#clearF'); if (cf) cf.onclick = () => { ui.filters[key] = { sort: f.sort }; SC.render(); };
  $$('[data-mode]').forEach((b) => b.onclick = () => { ui.mode[key] = b.dataset.mode; SC.render(); });
  $('#addItem').onclick = () => SC.editItem(null, cat);
  el.addEventListener('change', (e) => { const s2 = e.target.closest('select[data-qs]'); if (!s2) return; const it = store.get(col, s2.dataset.qs); SC.saveUndo(col, Object.assign({}, it, { status: s2.value, lastUpdated: SC.todayStr() }), it.id + ' → ' + s2.value); });
  el.addEventListener('click', (e) => { if (e.target.closest('select,a,button')) return; const r = e.target.closest('[data-item]'); if (r) SC.editItem(r.dataset.item); });
  if (mode === 'board') {
    let drag = null;
    $$('.kcard', el).forEach((c) => c.addEventListener('dragstart', () => { drag = c.dataset.item; }));
    $$('.col', el).forEach((c) => { c.addEventListener('dragover', (e) => { e.preventDefault(); c.classList.add('drop'); }); c.addEventListener('dragleave', () => c.classList.remove('drop'));
      c.addEventListener('drop', (e) => { e.preventDefault(); c.classList.remove('drop'); const it = drag && store.get(col, drag); if (it && it.status !== c.dataset.status) SC.saveUndo(col, Object.assign({}, it, { status: c.dataset.status, lastUpdated: SC.todayStr() }), it.id + ' → ' + c.dataset.status); }); });
  }
};
function list(L, ranks) {
  if (!L.length) return '<div class="empty"><h3>No items match</h3><p>Clear a filter or add a new item.</p></div>';
  return `<div class="tbl-wrap"><table class="stack"><thead><tr><th class="num">Rank</th><th>Item</th><th>Owner</th><th>Status</th><th>Priority</th><th>Target</th><th>Health</th><th class="num">Score</th><th>Assign · remind</th></tr></thead><tbody>${L.map((i) => {
    const col = SC.colOf(i.cat);
    return `<tr class="click" data-item="${esc(i.id)}"><td class="num">${ranks[i.id] || '—'}</td><td><div class="t1">${esc(i.id)} · ${esc(i.item)}</div><div class="t2">${esc(i.workstream || '')}${i.nextAction ? ' · Next: ' + esc(i.nextAction) : ''}</div></td><td>${esc(i.owner || '—')}${SC.assignChip && SC.assignChip(i) ? '<div>' + SC.assignChip(i) + '</div>' : ''}</td>
    <td><select class="inline" data-qs="${esc(i.id)}" aria-label="Status of ${esc(i.id)}">${opts(SC.STATUSES, i.status)}</select></td><td>${badge(i.priority)}</td><td class="nowrap">${i.targetDate ? esc(SC.fmtShort(i.targetDate)) : '<span class="muted">—</span>'}</td><td>${badge(SC.health(i))}</td><td class="num">${SC.score(i) ?? '—'}</td>
    <td class="nowrap">${SC.rowTaskBtns ? SC.rowTaskBtns(col, i) : ''}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function board(L) {
  const cols = ['Not Started', 'In Progress', 'At Risk', 'Blocked', 'Complete'];
  return `<div class="board">${cols.map((c) => { const C = L.filter((i) => i.status === c); return `<div class="col" data-status="${c}"><h3><span class="badge ${SC.BADGE[c]}">${c}</span><span class="muted">${C.length}</span></h3>${C.map((i) => `<div class="kcard" draggable="true" data-item="${esc(i.id)}"><b>${esc(i.id)}</b> ${esc(i.item)}<div class="meta">${badge(i.priority)}${badge(SC.health(i))}${i.owner ? `<span class="badge plain">${esc(i.owner)}</span>` : ''}${SC.assignChip ? SC.assignChip(i) : ''}</div></div>`).join('') || '<p class="muted small" style="padding:8px">Drop items here</p>'}</div>`; }).join('')}</div><p class="muted small" style="margin-top:8px">Drag a card to another column to change its status.</p>`;
}

/* ---------- item editor ---------- */
SC.editItem = function (id, cat) {
  const isNew = !id;
  const col = isNew ? SC.colOf(cat) : (store.get('items', id) ? 'items' : 'roleitems');
  const cur = isNew ? { id: store.nextId(col, SC.CAT_PREFIX[cat], 2), cat, status: 'Not Started', priority: 'Medium', channel: 'Document/Task', workstream: '', item: '', dod: '', owner: '', targetDate: '', kpi: '', actual: '', lastUpdated: '', nextAction: '', notes: '', aiNext: '', order: 999 } : Object.assign({}, store.get(col, id));
  if (!cur.id) return;
  const defs = SC.FIELDS.item; let draft = cur;
  const calc = (k) => { const all = store.data[col].filter((i) => i.cat === draft.cat && i.id !== draft.id).concat([draft]); return esc({ _health: SC.health(draft), _score: SC.score(draft) ?? '— (complete or N/A)', _rank: SC.rankMap(all)[draft.id] || '—', _outreach: SC.outreach(draft, store.cfg().signer) || 'Add an AI next step to generate outreach.' }[k]); };
  SC.openDrawer({ title: isNew ? 'New ' + (SC.ROLE_NAME && SC.ROLE_NAME[cat] ? cat + ' responsibility' : cat + ' item') : cur.id + ' · ' + cur.item, sub: esc(cur.cat) + (cur.updatedAt ? ' · last saved ' + esc(new Date(cur.updatedAt).toLocaleString()) : ''),
    body: `${SC.assignNote ? SC.assignNote(cur) : ''}<form id="itemForm" class="form-grid1">${SC.form(defs, cur, calc)}</form>`,
    foot: `<button class="btn primary" id="saveIt">Save</button>${!isNew && cur.status !== 'Complete' ? '<button class="btn" id="doneIt">Mark complete</button>' : ''}<button class="btn" id="cpIt">${SC.icon('copy')}Copy outreach</button>${isNew ? '' : (SC.taskFoot ? SC.taskFoot(col, cur) : '')}<button class="btn accent" id="askIt">Ask Copilot</button><span class="spacer"></span>${isNew ? '' : '<button class="btn danger" id="delIt">Delete</button>'}`,
    onMount(d) {
      const form = $('#itemForm', d);
      const refresh = () => { draft = SC.readForm(form, defs, cur); $$('[data-calc]', d).forEach((c) => { c.innerHTML = calc(c.dataset.calc); }); };
      form.addEventListener('input', refresh); form.addEventListener('change', refresh); refresh();
      form.addEventListener('submit', (e) => e.preventDefault());
      const save = (patch) => { const rec = Object.assign(SC.readForm(form, defs, cur), patch || {}); if (!rec.item) { SC.toast('Give the item a name first.'); return; } if (!patch || !patch.lastUpdated) rec.lastUpdated = rec.lastUpdated && rec.lastUpdated !== cur.lastUpdated ? rec.lastUpdated : SC.todayStr(); SC.saveUndo(col, rec, (isNew ? 'Added ' : 'Saved ') + rec.id + '.'); SC.closeDrawer(); };
      $('#saveIt', d).onclick = () => save();
      const dn = $('#doneIt', d); if (dn) dn.onclick = () => save({ status: 'Complete', lastUpdated: SC.todayStr() });
      $('#cpIt', d).onclick = () => { const t = SC.outreach(draft, store.cfg().signer); t ? SC.copy(t, 'Outreach') : SC.toast('Add an AI next step first.'); };
      if (!isNew && SC.taskMount) SC.taskMount(d, col, cur.id, () => draft);
      $('#askIt', d).onclick = () => SC.openCopilot('Help me move ' + draft.id + ' (“' + draft.item + '”) forward. Suggest a sharper KPI, a concrete next action, a realistic target date and an owner, then propose the update for approval.');
      const del = $('#delIt', d); if (del) del.onclick = () => SC.confirm('Delete ' + cur.id + '?', 'This removes the item from the ' + cur.cat + ' list. You can undo right after.', 'Delete', () => { SC.removeUndo(col, cur.id, 'Deleted ' + cur.id + '.'); SC.closeDrawer(); });
    } });
};
SC.editAlign = function (id) {
  const isNew = !id; const cur = isNew ? { id: 'A' + Date.now().toString(36), q: '', owner: '', status: 'Needs Review', reviewDate: '', nextAction: '', notes: '', order: store.data.align.length } : Object.assign({}, store.get('align', id));
  SC.openDrawer({ title: isNew ? 'New alignment question' : 'Alignment check', sub: 'Weekly CGO alignment', body: `<form id="alForm">${SC.form(SC.FIELDS.align, cur)}</form>`,
    foot: `<button class="btn primary" id="saveAl">Save</button><span class="spacer"></span>${isNew ? '' : '<button class="btn danger" id="delAl">Delete</button>'}`,
    onMount(d) { $('#saveAl', d).onclick = () => { const r = SC.readForm($('#alForm', d), SC.FIELDS.align, cur); if (!r.q) { SC.toast('Write the question first.'); return; } SC.saveUndo('align', r, 'Alignment check saved.'); SC.closeDrawer(); };
      const del = $('#delAl', d); if (del) del.onclick = () => { SC.removeUndo('align', cur.id, 'Question removed.'); SC.closeDrawer(); }; } });
};
})(window.SC);
