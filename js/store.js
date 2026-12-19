/* Data layer: shared workspace via the artifact db capability, with a browser-only fallback */
(function (SC) {
'use strict';
const COLS = ['items', 'align', 'evidence', 'recs', 'decisions', 'kpis', 'bench', 'nextactions', 'config', 'roleitems', 'okrs', 'risks', 'cadence', 'budgets', 'opps', 'contracts', 'compliance', 'integrations', 'team', 'deals', 'positions'];
const LS_KEY = 'sidecar-cgo-v1';
const listeners = [];
const S = {
  mode: 'loading', data: blank(), seed: null, answered: {}, empty: false, db: null, canWrite: true,
  on(fn) { listeners.push(fn); },
  emit(what) { listeners.forEach((f) => { try { f(what); } catch (e) { console.error(e); } }); }
};
function blank() { const d = {}; COLS.forEach((c) => { d[c] = []; }); return d; }

/* ---- seed from the workbook template ---- */
function fromTemplate(t) {
  const d = blank(), now = SC.nowISO();
  [['sales', 'Sales'], ['marketing', 'Marketing'], ['product', 'Product Direction']].forEach(([k, cat]) => {
    (t[k] || []).forEach((r, i) => d.items.push(Object.assign({}, r, { cat, order: i, updatedAt: now })));
  });
  (t.alignment || []).forEach((a, i) => d.align.push(Object.assign({ id: 'A' + (i + 1), order: i }, a)));
  (t.kpis || []).forEach((k, i) => d.kpis.push(Object.assign({}, k, { id: 'K-' + String(i + 1).padStart(3, '0'), status: k.status === 'Not Evaluated' ? 'Auto' : k.status })));
  (t.bench || []).forEach((b) => d.bench.push(Object.assign({ id: slug(b.profile + '-' + b.mode) }, b)));
  (t.nextActions || []).forEach((n, i) => d.nextactions.push(Object.assign({ id: 'N' + (i + 1), order: i }, n)));
  d.config.push({ id: 'main', revenue: 10000000, revenueTarget: 1000000, salesBudget: 800000, mktBudget: 500000, prodBudget: 900000, coverage: 3, profile: 'General B2B', mode: 'Balanced Growth', pipeline: 25000000,
    signer: 'Brett', briefTo: 'Leadership Team', calStart: '09:00', calEnd: '09:30', calReminder: 30, calLocation: 'Sidecar AI / CGO Action', calSource: 'Sidecar AI CGO Command Center', calPrefix: 'Sidecar AI',
    howto: t.howto || [], budgetLogic: t.budgetLogic || [], sources: t.sources || [] });
  const ops = SC.opsStarter(null, d.config[0]); Object.keys(ops).forEach((k) => { d[k] = ops[k]; });
  d.config.push({ id: 'company', name: 'Sidecar AI', stage: '', model: '', fyStart: 1, govcon: 'Planning to', uei: '', cage: '', naics: '', cfo: '', coo: '', cgo: 'Brett', cmo: '', cto: '' });
  d.config.push({ id: 'finance', cash: '', revenue: '', grossMargin: 70, opex: '', growth: 3, opexGrowth: 1, minRunway: 12, ar: '', ap: '' });
  d.config.push({ id: 'brief', exec: '', sales: '', marketing: '', product: '', cross: '', priorities: [], closing: 'Regards, Brett' });
  return d;
}
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
S.fromTemplate = fromTemplate;

/* ---- getters ---- */
S.cfg = () => S.data.config.find((c) => c.id === 'main') || {};
S.company = () => S.data.config.find((c) => c.id === 'company') || { id: 'company' };
S.fin = () => S.data.config.find((c) => c.id === 'finance') || { id: 'finance', grossMargin: 70, growth: 3, opexGrowth: 1, minRunway: 12 };
S.saveDoc = (id, patch) => S.save('config', Object.assign({}, S.data.config.find((c) => c.id === id) || {}, patch, { id }));
S.brief = () => S.data.config.find((c) => c.id === 'brief') || { priorities: [] };
S.cal = () => { const c = S.cfg(); return { start: c.calStart, end: c.calEnd, reminder: c.calReminder, location: c.calLocation, source: c.calSource }; };
S.get = (col, id) => S.data[col].find((x) => x.id === id);
const sorters = {
  items: (a, b) => a.cat === b.cat ? natural(a.id, b.id) : SC.CATS.indexOf(a.cat) - SC.CATS.indexOf(b.cat),
  kpis: (a, b) => (a.category || '').localeCompare(b.category || '') || (a.kpi || '').localeCompare(b.kpi || '') || String(a.week || '').localeCompare(String(b.week || '')),
  roleitems: (a, b) => a.cat === b.cat ? natural(a.id, b.id) : SC.ROLE_CATS.indexOf(a.cat) - SC.ROLE_CATS.indexOf(b.cat),
  bench: (a, b) => SC.PROFILES.indexOf(a.profile) - SC.PROFILES.indexOf(b.profile) || SC.MODES.indexOf(a.mode) - SC.MODES.indexOf(b.mode)
};
function natural(a, b) { return String(a).localeCompare(String(b), undefined, { numeric: true }); }
function sortCol(col) { S.data[col].sort(sorters[col] || ((a, b) => (a.order ?? 0) - (b.order ?? 0) || natural(a.id, b.id))); }

/* ---- local fallback ---- */
function loadLocal() {
  try { const raw = localStorage.getItem(LS_KEY); if (raw) { const d = JSON.parse(raw); COLS.forEach((c) => { if (!Array.isArray(d[c])) d[c] = []; }); return d; } } catch (e) { /* storage unavailable */ }
  return null;
}
const persistLocal = SC.debounce(() => { try { localStorage.setItem(LS_KEY, JSON.stringify(S.data)); } catch (e) { /* ignore */ } }, 300);

/* ---- write path ---- */
const queues = {};
function dbWrite(col, id, data) {
  const key = col + '/' + id;
  const run = () => (data == null ? S.db.doc(key).delete() : S.db.doc(key).set(JSON.parse(JSON.stringify(data))));
  queues[key] = (queues[key] || Promise.resolve()).then(run, run).then(() => true).catch((e) => {
    console.error(e);
    const code = e && (e.code || e.message);
    const denied = code && /grant|writer|permission|denied/i.test(code);
    if (denied && col === 'team') { SC.toast && SC.toast('Only people with the Editor role on this artifact can change Team & access. Ask the owner to make you an Editor.'); return false; }
    if (denied) { S.canWrite = false; S.emit('readonly'); }
    SC.toast && SC.toast('Could not save ' + id + (code ? ' (' + code + ')' : '') + '.');
    return false;
  });
  return queues[key];
}
/* section-level access (Team & access); refused writes re-render so inline controls snap back */
function allowed(col, rec) {
  if (!SC.access || SC.access.mayWrite(col, rec)) return true;
  SC.toast('View only: you can’t change this section. Ask an Administrator for edit access.'); S.emit(col); return false;
}
S.save = function (col, rec, opts) {
  if (S.mode === 'loading') { SC.toast('Still connecting to the shared workspace — try again in a moment.'); return null; }
  if (!S.canWrite) { SC.toast('You have view-only access to this workspace.'); return null; }
  if (!allowed(col, rec)) return null;
  const list = S.data[col];
  const i = list.findIndex((x) => x.id === rec.id);
  const prev = i >= 0 ? Object.assign({}, list[i]) : null;
  const next = Object.assign({}, rec);
  if (!(opts && opts.noStamp)) { const a = actor(); next.updatedAt = SC.nowISO(); next.updatedBy = a.name || a.email || ''; next.updatedById = a.uid || ''; }
  if (i >= 0) list[i] = next; else list.push(next);
  sortCol(col);
  if (S.mode === 'db') dbWrite(col, next.id, next).then((ok) => { if (ok) audit(prev ? 'Updated' : 'Created', col, next, prev); else if (col === 'team') { const L = S.data.team, j = L.findIndex((x) => x.id === next.id); if (j >= 0) { if (prev) L[j] = prev; else L.splice(j, 1); } S.emit(col); } });
  else { persistLocal(); audit(prev ? 'Updated' : 'Created', col, next, prev); }
  S.emit(col);
  return prev;
};
S.remove = function (col, id) {
  if (!S.canWrite) { SC.toast('You have view-only access to this workspace.'); return null; }
  const list = S.data[col]; const i = list.findIndex((x) => x.id === id); if (i < 0) return null;
  if (!allowed(col, list[i])) return null;
  const prev = list.splice(i, 1)[0];
  if (S.mode === 'db') dbWrite(col, id, null).then((ok) => { if (ok) audit('Deleted', col, prev, null); });
  else { persistLocal(); audit('Deleted', col, prev, null); }
  S.emit(col); return prev;
};

/* ---- change history: one document per change in the "audit" collection ---- */
const AUDIT_LS = 'sidecar-cgo-audit';
const SKIP = ['updatedAt', 'updatedBy', 'updatedById', 'order'];
const actor = () => (SC.access ? SC.access.actor() : { uid: '', email: '', name: S.me || '' });
const short = (v) => { if (v == null) return ''; const s = typeof v === 'object' ? JSON.stringify(v) : String(v); return s.length > 160 ? s.slice(0, 157) + '…' : s; };
const labelOf = (r) => r ? String(r.item || r.name || r.title || r.objective || r.kpi || r.q || r.metric || r.profile && (r.profile + ' · ' + r.mode) || '').slice(0, 120) : '';
function diff(prev, next) {
  const keys = new Set(Object.keys(prev || {}).concat(Object.keys(next || {}))); const out = [];
  keys.forEach((k) => { if (SKIP.includes(k) || k === 'id') return; const a = short(prev ? prev[k] : ''), b = short(next ? next[k] : ''); if (a !== b) out.push(prev ? { f: k, from: a, to: b } : { f: k, to: b }); });
  return out.slice(0, 30);
}
S.auditLog = [];
function audit(action, col, rec, prev) {
  const changes = action === 'Deleted' ? [] : diff(prev, rec).filter((c) => !(action === 'Created' && c.to === ''));
  if (action === 'Updated' && !changes.length) return;
  const a = actor();
  const e = { id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), at: SC.nowISO(), uid: a.uid, email: a.email, name: a.name, action, col, docId: rec && rec.id || '', label: labelOf(rec), section: (SC.access && SC.access.secOf(col, rec)) || SC.routeId || '', changes };
  writeAudit(e);
}
S.logEvent = (action, col, label, changes) => { const a = actor(); writeAudit({ id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), at: SC.nowISO(), uid: a.uid, email: a.email, name: a.name, action, col, docId: '', label, section: SC.routeId || '', changes: changes || [] }); };
function writeAudit(e) {
  if (S.mode === 'db') { S.db.doc('audit/' + e.id).set(e).catch((err) => console.error('audit', err)); if (!auditWatched) S.auditLog.unshift(e); }
  else { S.auditLog.unshift(e); S.auditLog = S.auditLog.slice(0, 1000); try { localStorage.setItem(AUDIT_LS, JSON.stringify(S.auditLog)); } catch (er) { /* ignore */ } }
}
let auditWatched = false;
S.watchAudit = function () {
  if (auditWatched || S.mode !== 'db') return; auditWatched = true; S.auditLoading = true;
  const t = setTimeout(() => { S.auditLoading = false; S.emit('audit'); }, 10000);
  try {
    S.db.collection('audit').orderBy('at', 'desc').limit(500).onSnapshot((snap) => {
      clearTimeout(t); S.auditLoading = false; S.auditLog = snap.docs.map((d) => d.data()); S.emit('audit');
    }, (err) => { clearTimeout(t); S.auditLoading = false; console.error(err); SC.toast('Could not read the change history' + (err && err.code ? ' (' + err.code + ')' : '') + '.'); S.emit('audit'); });
  } catch (e) { clearTimeout(t); S.auditLoading = false; console.error(e); }
};
S.saveCfg = (patch) => S.save('config', Object.assign({}, S.cfg(), patch, { id: 'main' }));
S.saveBrief = (patch) => S.save('config', Object.assign({ priorities: [] }, S.brief(), patch, { id: 'brief' }));
/* write many records with progress (template load, imports) */
S.bulk = async function (d, onProgress) {
  const jobs = []; COLS.forEach((c) => { if (c !== 'team') (d[c] || []).forEach((r) => jobs.push([c, r])); });
  const per = {}; jobs.forEach(([c]) => { per[c] = (per[c] || 0) + 1; });
  S.logEvent('Imported', '*', jobs.length + ' records', Object.keys(per).map((c) => ({ f: c, to: per[c] + ' records' })));
  let n = 0;
  for (const [c, r] of jobs) {
    const list = S.data[c]; const i = list.findIndex((x) => x.id === r.id);
    if (i >= 0) list[i] = r; else list.push(r);
    if (S.mode === 'db') { await dbWrite(c, r.id, r); if ((n + 1) % 10 === 0) await new Promise((res) => setTimeout(res, 150)); }
    onProgress && onProgress(++n, jobs.length);
  }
  COLS.forEach(sortCol);
  if (S.mode !== 'db') persistLocal();
  S.empty = false; S.emit('all');
};
S.nextId = function (col, prefix, width) {
  const w = width || 3; let max = 0;
  S.data[col].forEach((x) => { const m = new RegExp('^' + prefix + '-(\\d+)$').exec(x.id); if (m) max = Math.max(max, +m[1]); });
  return prefix + '-' + String(max + 1).padStart(w, '0');
};
S.exportAll = () => JSON.parse(JSON.stringify(Object.assign({ app: 'sidecar-cgo', version: 1, exportedAt: SC.nowISO() }, S.data)));

/* ---- boot ---- */
S.start = async function () {
  try { S.me = localStorage.getItem('sidecar-cgo-me') || ''; } catch (e) { S.me = ''; }
  try { const r = await fetch('data/seed.json'); S.seed = await r.json(); } catch (e) { S.seed = {}; }
  const preview = fromTemplate(S.seed);
  S.data = preview; COLS.forEach(sortCol); S.emit('all');
  let db = null;
  if (window.claude && typeof window.claude.use === 'function') {
    try { db = await window.claude.use('db'); } catch (e) { db = null; }
  }
  if (!db) { startLocal(); return; }
  S.db = db; S.data = blank(); S.mode = 'db';
  let timer = setTimeout(() => { SC.banner && SC.banner('Still connecting to the shared workspace… your data will appear as soon as it answers.', 'warn'); }, 10000);
  COLS.forEach((c) => {
    try {
      db.collection(c).onSnapshot((snap) => {
        clearTimeout(timer);
        S.data[c] = snap.docs.map((d) => Object.assign({}, d.data(), { id: d.id || d.data().id }));
        sortCol(c);
        if (!(snap.metadata && snap.metadata.fromCache)) S.answered[c] = true;
        S.empty = COLS.every((k) => S.answered[k]) && S.data.items.length === 0 && S.data.config.length === 0;
        S.emit(c);
      }, (err) => { clearTimeout(timer); console.error(err); SC.banner && SC.banner('Could not read the shared workspace' + (err && err.code ? ' (' + err.code + ')' : '') + '.', 'warn'); });
    } catch (e) { console.error(e); }
  });
};
function startLocal() {
  S.mode = 'local';
  const saved = loadLocal();
  try { S.auditLog = JSON.parse(localStorage.getItem(AUDIT_LS) || '[]'); } catch (e) { S.auditLog = []; }
  S.data = saved || fromTemplate(S.seed);
  COLS.forEach(sortCol);
  if (!saved) persistLocal();
  S.emit('all');
}
SC.store = S;
})(window.SC);
