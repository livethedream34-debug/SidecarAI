/* Team & access: Administrator / Member roles, per-section Edit · View only · No access, and the change history */
(function (SC) {
'use strict';
const { esc, $, $$, store } = SC;
const pill = (t, cls) => `<span class="badge ${cls || ''}">${esc(t)}</span>`;
const V = SC.views;

const LEVELS = [['edit', 'Edit'], ['view', 'View only'], ['none', 'No access']];
const LEVEL_NAME = { edit: 'Edit', view: 'View only', none: 'No access' };
const ALWAYS = ['start', 'guide', 'tours', 'mytasks'];          // help pages everyone can open
const ADMIN_ONLY = ['team', 'audit'];       // only Administrators
const CROSS = ['raci', 'prioritize', 'strategy', 'ceo', 'board', 'methods', 'ai', 'recommendations', 'opportunities', 'finance', 'integrations', 'data', 'api', 'company', 'benchmarks', 'brief', 'calendar', 'exec', 'dashboard'];
const COL_SEC = { evidence: 'evidence', recs: 'recommendations', decisions: 'decisions', kpis: 'kpis', bench: 'benchmarks', okrs: 'okrs', risks: 'risks', cadence: 'cadence', budgets: 'finance', opps: 'opportunities', contracts: 'contracts', compliance: 'compliance', integrations: 'integrations', deals: 'crm', positions: 'people', nextactions: 'brief', align: 'dashboard', team: 'team' };
const COPILOT = { id: 'copilot', label: 'Sidecar Copilot', group: 'Assistant', sub: 'The AI assistant reads every section, so only grant it to people who may see everything. If an Administrator turns Copilot off on AI platforms, it is off for everyone.' };
const PREVIEW = 'sidecar-cgo-preview-as';

const AC = SC.access = { ready: false, user: null, me: null, owner: false, preview: null };
try { AC.preview = sessionStorage.getItem(PREVIEW) || null; } catch (e) { /* ignore */ }

/* ---------- identity ---------- */
AC.init = async function () {
  if (store.mode !== 'db') { AC.ready = true; return; }
  let user = null;
  try { user = window.claude && window.claude.use ? await window.claude.use('user') : null; } catch (e) { user = null; }
  AC.user = user;
  if (user) {
    try { AC.me = await user.me(); } catch (e) { AC.me = null; }
    try { AC.owner = !!(await user.isOwner()); } catch (e) { AC.owner = false; }
  }
  AC.ready = true;
  const n = AC.displayName(); if (n) store.me = n;
  SC.render();
};
const lc = (s) => String(s || '').trim().toLowerCase();
AC.team = () => (store.data.team || []).filter((t) => t.active !== false);
AC.entry = function () {
  const me = AC.me; if (!me) return null;
  return AC.team().find((t) => (t.uid && t.uid === me.id) || (t.email && me.email && lc(t.email) === lc(me.email))) || null;
};
AC.displayName = function () { const e = AC.entry(); return (e && e.name) || (AC.me && AC.me.name) || ''; };
const shownName = () => { const p = AC.previewEntry(); return p ? p.name : AC.displayName() || store.me || (store.mode === 'db' ? 'Signed in' : 'You'); };
/* Admin | Member | None | Pending */
AC.realRole = function () {
  if (store.mode !== 'db') return 'Admin';               // single-browser copy: you are the admin
  if (AC.owner) return 'Admin';                           // the artifact owner is always an Administrator
  if (!store.answered.team) return 'Pending';
  if (!AC.team().length) return 'Admin';                  // nobody set up yet: open, so the first admin can set it up
  if (!AC.ready) return 'Pending';
  const e = AC.entry(); return e ? (e.role === 'Admin' ? 'Admin' : 'Member') : 'None';
};
AC.previewEntry = () => (AC.preview && AC.realRole() === 'Admin' ? (store.data.team || []).find((t) => t.id === AC.preview) || null : null);
AC.role = function () { const p = AC.previewEntry(); if (p) return p.role === 'Admin' ? 'Admin' : 'Member'; return AC.realRole(); };
AC.isAdmin = () => AC.role() === 'Admin';
AC.level = function (id) {
  if (id === 'copilot' && SC.copilotOn && !SC.copilotOn()) return 'none';
  if (ALWAYS.includes(id)) return 'edit';
  const role = AC.role();
  if (role === 'Admin') return 'edit';
  if (ADMIN_ONLY.includes(id) || role !== 'Member') return 'none';
  const e = AC.previewEntry() || AC.entry();
  return (e && e.access && e.access[id]) || 'none';
};
AC.can = (id) => AC.level(id) !== 'none';
AC.canEdit = (id) => AC.level(id) === 'edit';
AC.secOf = function (col, rec) {
  if (col === 'items') return SC.CAT_KEY[rec && rec.cat] || null;
  if (col === 'roleitems') return rec && rec.cat ? (rec.cat === 'Foundation' ? 'foundation' : rec.cat.toLowerCase()) : null;
  if (col === 'config') return { company: 'company', finance: 'finance', brief: 'brief', methods: 'methods', canvas: 'strategy', scen: 'scenarios', cash13: 'scenarios', board: 'board', crm: 'crm' }[rec && rec.id] || null;
  return COL_SEC[col] || null;
};
AC.mayWrite = function (col, rec) {
  if (AC.isAdmin()) return true;
  if (col === 'team') return false;
  if (col === 'config' && rec && rec.id === 'ai') return false;
  const was = rec && rec.id ? store.get(col, rec.id) : null;   // the person a task is assigned to may update that task
  if (was && SC.tasks && SC.tasks.isMine(was)) return true;
  const cur = SC.routeId, sec = AC.secOf(col, rec);
  if (!sec) return AC.canEdit(cur);
  return AC.canEdit(sec) || (AC.canEdit(cur) && CROSS.includes(cur));
};
AC.sections = () => (SC.ROUTES || []).filter((r) => !ALWAYS.includes(r.id) && !ADMIN_ONLY.includes(r.id)).concat([COPILOT]);

/* ---------- who did it (for stamps and the change history) ---------- */
AC.actor = function () {
  const e = AC.entry();
  return { uid: (AC.me && AC.me.id) || '', email: (e && e.email) || (AC.me && AC.me.email) || '', name: (e && e.name) || store.me || '' };
};
const nameCache = {};
AC.whoName = function (a) {
  const t = (store.data.team || []).find((x) => (a.uid && x.uid === a.uid) || (a.email && lc(x.email) === lc(a.email)));
  return (t && t.name) || a.name || nameCache[a.uid] || a.email || 'Someone';
};
async function resolveNames(list) {
  if (!AC.user) return; const ids = [...new Set(list.filter((a) => a.uid && !a.name && !nameCache[a.uid]).map((a) => a.uid))].slice(0, 64);
  if (!ids.length) return;
  try { const ps = await AC.user.profiles(ids); let hit = false; ids.forEach((id) => { const n = ps && ps[id] && ps[id].name; if (n) { nameCache[id] = n; hit = true; } }); if (hit && SC.routeId === 'audit') SC.render(); } catch (e) { /* ignore */ }
}

/* ---------- applying access to the shell ---------- */
AC.afterRender = function (id) {
  const lvl = AC.level(id), view = $('#view');
  document.body.classList.toggle('ro', lvl === 'view');
  const cb = $('#copilotBtn'); if (cb) cb.style.display = AC.can('copilot') ? '' : 'none';
  document.body.classList.toggle('no-cp', !AC.can('copilot'));
  if (lvl === 'view' && view) {
    const n = document.createElement('div'); n.className = 'ro-note'; n.innerHTML = `${SC.icon('info')}<span><b>View only.</b> You can look at this section but not change it. Ask an Administrator if you need edit access.</span>`;
    view.prepend(n);
    lockInputs(view);
  }
  previewBar(); whoami();
};
function lockInputs(root) {
  $$('input,select,textarea', root).forEach((x) => { if (x.type === 'search' || x.closest('.toolbar,.guide-toc,[data-keep]')) return; x.disabled = true; });
  $$('[data-add],.btn.danger,[data-addalign],[data-save]', root).forEach((b) => { b.style.display = 'none'; });
  $$('button', root).forEach((b) => { if (b.querySelector('path[d="M12 5v14M5 12h14"]')) b.style.display = 'none'; });
  $$('[draggable="true"]', root).forEach((x) => { x.draggable = false; });
}
AC.lockDrawer = function (d) {
  if (AC.level(SC.routeId) !== 'view') return;
  lockInputs(d);
  const f = $('.d-foot', d); if (f) f.innerHTML = '<span class="muted small">View only — ask an Administrator for edit access to change this.</span><span class="spacer"></span><button class="btn" data-x2>Close</button>';
  const c = $('[data-x2]', d); if (c) c.onclick = SC.closeDrawer;
};
AC.blocked = function (el, id) {
  const role = AC.realRole();
  if (role === 'Pending') { el.innerHTML = '<div class="loading"><div class="spin"></div><p>Checking your access…</p></div>'; return; }
  const any = (SC.ROUTES || []).find((r) => !ALWAYS.includes(r.id) && AC.can(r.id));
  el.innerHTML = `<div class="card" style="max-width:640px;margin:40px auto;text-align:center"><div style="width:44px;margin:0 auto 8px;color:var(--orange)">${SC.icon('shield')}</div>
    <h2 style="margin-bottom:8px">${role === 'None' ? 'You haven’t been added yet' : 'No access to this section'}</h2>
    <p class="muted">${role === 'None' ? 'An Administrator needs to add you on <b>Team &amp; access</b> with the email address of your Claude account' + (AC.me && AC.me.email ? ' (<b>' + esc(AC.me.email) + '</b>)' : '') + '.' : 'An Administrator hasn’t given you access to <b>' + esc(((SC.ROUTES || []).find((r) => r.id === id) || { label: id }).label) + '</b>. Ask them to turn it on for you on Team &amp; access.'}</p>
    <div class="row" style="justify-content:center;margin-top:16px">${any ? `<a class="btn primary" href="#${any.id}">Go to ${esc(any.label)}</a>` : ''}<a class="btn" href="#guide/team">How access works</a></div></div>`;
};
function previewBar() {
  let b = $('#previewBar'); const p = AC.previewEntry();
  if (!p) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'previewBar'; b.className = 'preview-bar'; document.body.appendChild(b); }
  b.innerHTML = `<span>Previewing as <b>${esc(p.name)}</b> · ${esc(p.role === 'Admin' ? 'Administrator' : 'Member')}</span><button class="btn sm" id="pvExit">Exit preview</button>`;
  $('#pvExit', b).onclick = () => AC.setPreview(null);
}
AC.setPreview = function (id) {
  AC.preview = id; try { if (id) sessionStorage.setItem(PREVIEW, id); else sessionStorage.removeItem(PREVIEW); } catch (e) { /* ignore */ }
  location.hash = id ? '#dashboard' : '#team'; SC.render();
};
function whoami() {
  const foot = $('.side-foot'); if (!foot) return;
  let w = $('#whoami'); if (!w) { w = document.createElement('a'); w.id = 'whoami'; w.className = 'whoami'; foot.prepend(w); }
  const role = AC.role(), n = shownName();
  w.href = AC.isAdmin() ? '#team' : '#guide/team';
  w.innerHTML = `<span class="av">${esc((n || '?').trim().charAt(0).toUpperCase())}</span><span class="who"><b></b><small>${esc(role === 'Admin' ? 'Administrator' : role === 'Member' ? 'Member' : role === 'Pending' ? 'Checking access…' : 'Not added yet')}${AC.owner && !AC.previewEntry() ? ' · owner' : ''}</small></span>`;
  $('.who b', w).textContent = n;
}

const od = SC.openDrawer;
SC.openDrawer = function (o) { const m = o.onMount; return od.call(this, Object.assign({}, o, { onMount(d) { if (m) m(d); AC.lockDrawer(d); } })); };

/* ---------- Team & access page ---------- */
const slugEmail = (e) => 'u-' + lc(e).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const allLevel = (lvl) => { const a = {}; AC.sections().forEach((s) => { a[s.id] = s.id === 'copilot' && lvl === 'edit' ? 'none' : lvl; }); return a; };
const summarize = (t) => {
  if (t.role === 'Admin') return pill('Full access', 'b-ok');
  const a = t.access || {}, c = { edit: 0, view: 0 };
  AC.sections().forEach((s) => { if (a[s.id] === 'edit') c.edit++; else if (a[s.id] === 'view') c.view++; });
  return `<span class="small">${c.edit} edit · ${c.view} view only · ${AC.sections().length - c.edit - c.view} hidden</span>`;
};
const ADD_FIELDS = [
  { k: 'name', label: 'Employee name', help: 'Shown in the change history and as “updated by” on everything they save. Start typing to pick someone from your organization and fill in their email.' },
  { k: 'email', label: 'Work email', help: 'Must be the email address of the Claude account they sign in with. That is how the platform recognises them.' },
  { k: 'role', label: 'Access level', help: '<b>Administrator</b> sees and edits everything, manages this team and reads the change history. <b>Member</b> sees only the sections you allow and can’t change anyone’s access.' },
  { k: 'title', label: 'Job title (optional)', help: 'For your reference, e.g. “Capture manager” or “Controller”.' },
  { k: 'start', label: 'Starting access (Members)', help: 'A starting point. You choose section by section right after adding them.' }
];
V.team = function (el) {
  if (!AC.isAdmin()) return AC.blocked(el, 'team');
  const team = (store.data.team || []).slice().sort((a, b) => (a.role === b.role ? 0 : a.role === 'Admin' ? -1 : 1) || String(a.name).localeCompare(String(b.name)));
  const meE = AC.entry();
  const ctl = {
    name: '<input type="text" id="tmName" autocomplete="off" required><div class="suggest" id="tmSug" hidden></div>',
    email: '<input type="email" id="tmEmail" autocomplete="off" required>',
    role: '<select id="tmRole"><option value="Member">Member</option><option value="Admin">Administrator</option></select>',
    title: '<input type="text" id="tmTitle" autocomplete="off">',
    start: '<select id="tmStart"><option value="none">No access — I’ll choose sections next</option><option value="view">View only, every section</option><option value="edit">Edit, every section</option></select>'
  };
  el.innerHTML = `<p class="lede">Add the people who use this platform and decide what each of them can do. <b>Administrators</b> have full access. <b>Members</b> see only the sections you allow, either to edit or view only, and can’t change who has access. Every change anyone makes is recorded in the <a href="#audit">Change history</a>.</p>
  <div class="grid">
    <div class="card c7"><div class="card-h"><h2>Add an employee</h2><p class="hint">Each field explains itself on the right.</p></div>
      <form id="tmAdd" autocomplete="off">${ADD_FIELDS.map((f) => `<div class="field"${f.k === 'start' ? ' id="tmStartRow"' : ''}><label for="tm${f.k.charAt(0).toUpperCase() + f.k.slice(1)}">${esc(f.label)}</label><div class="ctl" style="position:relative">${ctl[f.k]}</div><p class="help">${f.help}</p></div>`).join('')}
      <div class="row" style="margin-top:14px"><button class="btn primary" type="submit">${SC.icon('plus')}Add employee</button><span class="muted small" id="tmMsg"></span></div></form></div>
    <div class="card c5"><div class="card-h"><h2>How access works</h2></div>
      <ol class="steps small">
        <li><span><b>Share the platform</b> with each person from the artifact’s Share menu. Give <b>Administrators</b> the <b>Editor</b> role, Members who edit the <b>Contributor</b> role, and view-only Members the <b>Viewer</b> role.</span></li>
        <li><span><b>Add them here</b> with the email address of their Claude account, and choose Administrator or Member.</span></li>
        <li><span><b>Choose sections</b> for each Member: every item in the left-hand menu has its own dropdown: Edit, View only or No access. Sections set to No access disappear from their menu.</span></li>
        <li><span><b>Check it</b> with “Preview as”, which shows the platform exactly as that person sees it.</span></li>
      </ol>
      <p class="muted small" style="margin-top:10px">You are signed in as <b>${esc(AC.displayName() || 'you')}</b>${AC.me && AC.me.email ? ' (' + esc(AC.me.email) + ')' : ''}${AC.owner ? ', the owner, and always an Administrator' : meE ? '' : ''}. Section access is enforced by the platform’s screens and saves. The share role is the hard limit on what each person’s account can read or write, so use Viewer for anyone who must not change data.</p></div>
    <div class="card c12"><div class="card-h"><h2>Employees</h2>${pill(SC.plural(team.length, 'person', 'people'), 'b-blue')}<p class="hint">Change someone’s level right in the table. Use <b>Section access</b> to choose what a Member can open.</p></div>
      ${team.length ? `<div class="tbl-wrap"><table class="stack"><thead><tr><th>Name</th><th>Email</th><th>Access level</th><th>Sections</th><th>Added</th><th></th></tr></thead><tbody>${team.map((t) => `<tr data-tid="${esc(t.id)}"><td><b>${esc(t.name)}</b>${t.title ? `<div class="muted small">${esc(t.title)}</div>` : ''}${t.active === false ? ' ' + pill('Suspended', 'b-warn') : ''}</td><td>${esc(t.email)}</td>
        <td><select data-role aria-label="Access level for ${esc(t.name)}"><option value="Admin" ${t.role === 'Admin' ? 'selected' : ''}>Administrator</option><option value="Member" ${t.role !== 'Admin' ? 'selected' : ''}>Member</option></select></td>
        <td>${summarize(t)}</td><td class="small muted">${t.addedAt ? esc(new Date(t.addedAt).toLocaleDateString()) : ''}</td>
        <td><div class="row" style="justify-content:flex-end;flex-wrap:wrap;gap:6px">${t.role !== 'Admin' ? '<button class="btn sm primary" data-acc>Section access</button>' : ''}<button class="btn sm" data-pv>Preview as</button><button class="btn sm" data-sus>${t.active === false ? 'Reinstate' : 'Suspend'}</button><button class="btn sm danger" data-rm>Remove</button></div></td></tr>`).join('')}</tbody></table></div>`
      : `<div class="empty"><h3>No one added yet</h3><p>Until you add someone, everyone you share this platform with has full access. Add yourself first as an Administrator, then your team.</p>${AC.me && AC.me.email ? '<button class="btn primary" id="tmSelf">Add me as Administrator</button>' : ''}</div>`}</div>
  </div>`;

  const form = $('#tmAdd'), nm = $('#tmName'), em = $('#tmEmail'), rl = $('#tmRole'), sug = $('#tmSug'); let pickedUid = '';
  const syncStart = () => { $('#tmStartRow').style.display = rl.value === 'Admin' ? 'none' : ''; }; rl.onchange = syncStart; syncStart();
  const search = SC.debounce(async () => {
    const q = nm.value.trim(); if (!AC.user || !AC.user.search || q.length < 2) { sug.hidden = true; return; }
    let hits = []; try { hits = (await AC.user.search(q)) || []; } catch (e) { hits = []; }
    hits = hits.filter((h) => h && h.name).slice(0, 6); if (!hits.length) { sug.hidden = true; return; }
    sug.replaceChildren(...hits.map((h) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sug'; const s1 = document.createElement('b'); s1.textContent = h.name; const s2 = document.createElement('small'); s2.textContent = h.email || ''; b.append(s1, s2); b.onclick = () => { nm.value = h.name; if (h.email) em.value = h.email; pickedUid = h.id || ''; sug.hidden = true; em.focus(); }; return b; }));
    sug.hidden = false;
  }, 250);
  nm.addEventListener('input', () => { pickedUid = ''; search(); });
  nm.addEventListener('blur', () => setTimeout(() => { sug.hidden = true; }, 200));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nm.value.trim(), email = em.value.trim();
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('#tmMsg').textContent = 'Enter a name and a valid email address.'; return; }
    if ((store.data.team || []).some((t) => lc(t.email) === lc(email))) { $('#tmMsg').textContent = email + ' is already on the team.'; return; }
    const role = rl.value;
    const rec = { id: slugEmail(email), name, email, uid: pickedUid, role, title: $('#tmTitle').value.trim(), access: role === 'Admin' ? {} : allLevel($('#tmStart').value), active: true, addedAt: SC.nowISO(), addedBy: AC.actor().name };
    if (!saveTeam(rec)) return;
    SC.toast(name + ' added as ' + (role === 'Admin' ? 'an Administrator.' : 'a Member.'));
    if (role !== 'Admin') setTimeout(() => editAccess(rec.id), 150);
  });
  const self = $('#tmSelf'); if (self) self.onclick = () => { if (saveTeam({ id: slugEmail(AC.me.email), name: AC.me.name || AC.me.email, email: AC.me.email, uid: AC.me.id, role: 'Admin', title: '', access: {}, active: true, addedAt: SC.nowISO(), addedBy: AC.me.name || '' })) SC.toast('You are now on the team as an Administrator.'); };

  el.addEventListener('change', (e) => {
    const s = e.target.closest('[data-role]'); if (!s) return; const t = store.get('team', s.closest('[data-tid]').dataset.tid);
    if (s.value !== 'Admin' && t.role === 'Admin' && !otherAdmin(t)) { s.value = 'Admin'; SC.toast('Keep at least one Administrator besides the owner. Add another first.'); return; }
    const go = () => saveTeam(Object.assign({}, t, { role: s.value, access: s.value === 'Admin' ? t.access || {} : (t.access && Object.keys(t.access).length ? t.access : allLevel('none')) }));
    if (isMe(t) && s.value !== 'Admin' && !AC.owner) SC.confirm('Remove your own Administrator access?', 'You will lose access to Team & access and the change history straight away.', 'Make me a Member', go); else go();
  });
  el.addEventListener('click', (e) => {
    const r = e.target.closest('[data-tid]'); if (!r) return; const t = store.get('team', r.dataset.tid); if (!t) return;
    if (e.target.closest('[data-acc]')) editAccess(t.id);
    else if (e.target.closest('[data-pv]')) AC.setPreview(t.id);
    else if (e.target.closest('[data-sus]')) saveTeam(Object.assign({}, t, { active: t.active === false }));
    else if (e.target.closest('[data-rm]')) {
      if (t.role === 'Admin' && !otherAdmin(t)) { SC.toast('This is the last Administrator. Add another one before removing them.'); return; }
      SC.confirm('Remove ' + t.name + '?', 'They will lose access to every section. Their past changes stay in the change history.', 'Remove', () => { if (writeOk()) store.remove('team', t.id); });
    }
  });
};
const isMe = (t) => AC.me && ((t.uid && t.uid === AC.me.id) || (AC.me.email && lc(t.email) === lc(AC.me.email)));
const otherAdmin = (t) => AC.owner || AC.team().some((x) => x.id !== t.id && x.role === 'Admin');
const writeOk = () => { if (!store.canWrite) { SC.toast('Your share role can’t save changes. Ask the owner to make you an Editor.'); return false; } return true; };
function saveTeam(rec) { if (!writeOk()) return false; return store.save('team', rec) !== null || !!store.get('team', rec.id); }

function editAccess(id) {
  const t = store.get('team', id); if (!t) return;
  const draft = Object.assign({}, t.access || {});
  const groups = []; AC.sections().forEach((s) => { let g = groups.find((x) => x.g === s.group); if (!g) groups.push(g = { g: s.group, items: [] }); g.items.push(s); });
  const sel = (sid, v) => `<select data-sec="${esc(sid)}" aria-label="Access">${LEVELS.map(([k, l]) => `<option value="${k}" ${(v || 'none') === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  SC.openDrawer({ title: 'Section access · ' + t.name, sub: esc(t.email) + ' · Member', wide: true,
    body: `<p class="muted small" style="margin:12px 0">Pick what ${esc(t.name.split(' ')[0])} can do in each section of the left-hand menu. <b>Edit</b> lets them add and change records. <b>View only</b> shows the section with every input locked. <b>No access</b> hides it from their menu and search. Get started and the User guide are always available.</p>
      <div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:8px"><span class="small muted">Set every section to:</span><button class="btn sm" data-all="edit">Edit</button><button class="btn sm" data-all="view">View only</button><button class="btn sm" data-all="none">No access</button></div>
      ${groups.map((g) => `<div class="acc-grp"><div class="form-sec acc-h"><span>${esc(g.g)}</span><select data-grp="${esc(g.g)}" aria-label="Set all in ${esc(g.g)}"><option value="">Set all in group…</option>${LEVELS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
        ${g.items.map((s) => `<div class="acc-row"><div><b>${esc(s.label)}</b><div class="muted small">${esc(s.sub || '')}</div></div>${sel(s.id, draft[s.id])}</div>`).join('')}</div>`).join('')}`,
    foot: '<button class="btn primary" data-save>Save access</button><span class="spacer"></span><button class="btn" data-pv>Preview as ' + esc(t.name.split(' ')[0]) + '</button>',
    onMount(d) {
      const setAll = (lvl, grp) => $$('[data-sec]', d).forEach((s) => { const sec = AC.sections().find((x) => x.id === s.dataset.sec); if (!grp || sec.group === grp) s.value = lvl; });
      $$('[data-all]', d).forEach((b) => { b.onclick = () => setAll(b.dataset.all); });
      $$('[data-grp]', d).forEach((s) => { s.onchange = () => { if (s.value) setAll(s.value, s.dataset.grp); s.value = ''; }; });
      const read = () => { const a = {}; $$('[data-sec]', d).forEach((s) => { a[s.dataset.sec] = s.value; }); return a; };
      $('[data-save]', d).onclick = () => { if (saveTeam(Object.assign({}, store.get('team', id), { access: read() }))) { SC.toast('Access saved for ' + t.name + '.'); SC.closeDrawer(); } };
      $('[data-pv]', d).onclick = () => { if (saveTeam(Object.assign({}, store.get('team', id), { access: read() }))) { SC.closeDrawer(); AC.setPreview(id); } };
    } });
}

/* ---------- Change history page ---------- */
const COL_NAME = { items: 'Checklist item', roleitems: 'Responsibility', align: 'Alignment question', evidence: 'Evidence', recs: 'Recommendation', decisions: 'Decision', kpis: 'KPI row', bench: 'Benchmark', nextactions: 'Next action', config: 'Settings', okrs: 'OKR', risks: 'Risk', cadence: 'Cadence', budgets: 'Budget', opps: 'Opportunity', contracts: 'Contract', compliance: 'Compliance item', integrations: 'Integration', team: 'Team member', '*': 'Workspace' };
const FIELD_NICE = (k) => String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
const secLabel = (id) => (((SC.ROUTES || []).find((r) => r.id === id)) || { label: id || '—' }).label;
const ui = { who: '', sec: '', act: '', q: '', days: '30' };
V.audit = function (el) {
  if (!AC.isAdmin()) return AC.blocked(el, 'audit');
  store.watchAudit();
  const all = store.auditLog || [];
  resolveNames(all.slice(0, 200));
  const since = ui.days ? Date.now() - ui.days * 864e5 : 0;
  const rows = all.filter((a) => (!since || Date.parse(a.at) >= since) && (!ui.who || AC.whoName(a) === ui.who) && (!ui.sec || a.section === ui.sec) && (!ui.act || a.action === ui.act) && (!ui.q || JSON.stringify(a).toLowerCase().includes(ui.q.toLowerCase())));
  const people = [...new Set(all.map(AC.whoName))].sort(), secs = [...new Set(all.map((a) => a.section).filter(Boolean))];
  const o = (arr, v, blank, lab) => `<option value="">${blank}</option>` + arr.map((x) => `<option value="${esc(x)}" ${x === v ? 'selected' : ''}>${esc(lab ? lab(x) : x)}</option>`).join('');
  const fmtV = (v) => v === '' || v == null ? '<span class="muted">empty</span>' : esc(String(v));
  el.innerHTML = `<p class="lede">Every change saved anywhere in the platform: the day, the time, who made it, what they changed and the before and after values. Only Administrators can see this page.</p>
  <div class="card"><div class="card-h"><h2>Change history</h2>${pill(SC.plural(rows.length, 'change'), 'b-blue')}<button class="btn sm" id="auCsv">Download CSV</button><p class="hint">Showing ${all.length >= 500 ? 'the latest 500 changes' : SC.plural(all.length, 'change')}${store.mode === 'db' ? '' : ' saved in this browser'}. Times are in your local time zone.</p></div>
    <div class="toolbar"><div class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" id="auQ" placeholder="Search records, fields, values…" value="${esc(ui.q)}" aria-label="Search changes"></div>
      <select id="auWho" aria-label="Person">${o(people, ui.who, 'Everyone')}</select><select id="auSec" aria-label="Section">${o(secs, ui.sec, 'Every section', secLabel)}</select>
      <select id="auAct" aria-label="Action">${o(['Created', 'Updated', 'Deleted', 'Imported'], ui.act, 'Any action')}</select>
      <select id="auDays" aria-label="Period"><option value="1" ${ui.days === '1' ? 'selected' : ''}>Last 24 hours</option><option value="7" ${ui.days === '7' ? 'selected' : ''}>Last 7 days</option><option value="30" ${ui.days === '30' ? 'selected' : ''}>Last 30 days</option><option value="" ${!ui.days ? 'selected' : ''}>All time</option></select></div>
    ${store.auditLoading ? '<div class="loading"><div class="spin"></div><p>Loading the change history…</p></div>' : rows.length ? `<div class="tbl-wrap"><table class="stack audit"><thead><tr><th>Date</th><th>Time</th><th>Person</th><th>Action</th><th>Section</th><th>Record</th><th>What changed</th></tr></thead><tbody>${rows.map((a) => { const d = new Date(a.at); return `<tr><td>${esc(d.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }))}</td><td>${esc(d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' }))}</td><td><b>${esc(AC.whoName(a))}</b>${a.email ? `<div class="muted small">${esc(a.email)}</div>` : ''}</td><td>${pill(a.action, { Created: 'b-ok', Updated: 'b-blue', Deleted: 'b-bad', Imported: 'b-warn' }[a.action] || '')}</td><td>${esc(secLabel(a.section))}</td><td>${esc(COL_NAME[a.col] || a.col)}<div class="small">${esc(a.label || a.docId || '')}</div></td>
      <td class="chg">${(a.changes || []).length ? (a.changes || []).map((c) => `<div><span class="muted">${esc(FIELD_NICE(c.f))}:</span> ${c.from !== undefined ? fmtV(c.from) + ' <span class="muted">→</span> ' : ''}${fmtV(c.to)}</div>`).join('') : '<span class="muted">—</span>'}</td></tr>`; }).join('')}</tbody></table></div>`
      : '<div class="empty"><h3>No changes in this view</h3><p>Changes appear here the moment anyone saves. Try a longer period or clear the filters.</p></div>'}</div>`;
  const set = (k) => (e) => { ui[k] = e.target.value; SC.render(); };
  $('#auWho').onchange = set('who'); $('#auSec').onchange = set('sec'); $('#auAct').onchange = set('act'); $('#auDays').onchange = set('days');
  const q = $('#auQ'); q.addEventListener('input', SC.debounce(() => { ui.q = q.value; SC.render(); const n = $('#auQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250));
  $('#auCsv').onclick = () => SC.download('sidecar-change-history-' + SC.todayStr() + '.csv', SC.csv(rows.map((a) => { const d = new Date(a.at); return { Date: d.toLocaleDateString(), Time: d.toLocaleTimeString(), Person: AC.whoName(a), Email: a.email || '', Action: a.action, Section: secLabel(a.section), Record: (COL_NAME[a.col] || a.col) + ' ' + (a.label || a.docId || ''), Changes: (a.changes || []).map((c) => FIELD_NICE(c.f) + ': ' + (c.from !== undefined ? (c.from === '' ? 'empty' : c.from) + ' → ' : '') + (c.to === '' ? 'empty' : c.to)).join('; '), 'Timestamp (UTC)': a.at }; })) || 'No changes', 'text/csv');
};
})(window.SC);
