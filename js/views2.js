/* Evidence, AI recommendations, decisions, Monday brief, KPIs, benchmarks, calendar, 3D reports, data */
(function (SC) {
'use strict';
const { esc, $, $$, badge, opts, store } = SC;
const V = SC.views;
const signer = () => store.cfg().signer || 'Brett';
const mondayOf = (s) => { const d = SC.parseDate(s || SC.todayStr()); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return d.getFullYear() + '-' + SC.pad(d.getMonth() + 1) + '-' + SC.pad(d.getDate()); };
SC.mondayOf = mondayOf;
const olBtn = (link) => link ? `<a class="btn sm ghost" href="${esc(link)}" target="_blank" rel="noopener">Outlook</a>` : '<span class="muted small">Add date</span>';
const pctCell = (v) => v == null ? '—' : Math.round(v * 100) + '%';

/* generic list page */
function page(el, o) {
  const f = SC.ui.filters[o.key] = SC.ui.filters[o.key] || { q: '' };
  const rows = o.rows.filter((r) => !f.q || JSON.stringify(r).toLowerCase().includes(f.q.toLowerCase()));
  el.innerHTML = `${o.top || ''}<div class="card"><div class="card-h"><h2>${esc(o.title)}</h2>${o.actions || ''}<button class="btn primary" data-add>${SC.icon('plus')}${esc(o.addLabel)}</button><p class="hint">${o.hint}</p></div>
    <div class="toolbar"><div class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" data-q placeholder="Search…" value="${esc(f.q)}" aria-label="Search"></div></div>
    ${rows.length ? `<div class="tbl-wrap"><table class="stack"><thead><tr>${o.cols.map((c) => `<th class="${c.cls || ''}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr class="click" data-id="${esc(r.id)}">${o.cols.map((c) => `<td class="${c.cls || ''}">${c.v(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<div class="empty"><h3>${esc(o.emptyTitle)}</h3><p>${esc(o.emptyText)}</p><button class="btn primary" data-add>${esc(o.addLabel)}</button></div>`}</div>${o.bottom || ''}`;
  $$('[data-add]', el).forEach((b) => b.onclick = () => o.edit(null));
  const q = $('[data-q]', el); q.addEventListener('input', SC.debounce(() => { f.q = q.value; SC.render(); const n = $('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250));
  el.addEventListener('click', (e) => { if (e.target.closest('a,button,select')) return; const r = e.target.closest('tr[data-id]'); if (r) o.edit(r.dataset.id); });
  o.mount && o.mount(el);
}
function editor(o) {
  const isNew = !o.id; const cur = isNew ? o.blank() : Object.assign({}, store.get(o.col, o.id));
  let draft = cur;
  SC.openDrawer({ title: isNew ? o.newTitle : cur.id + (o.titleOf ? ' · ' + o.titleOf(cur) : ''), sub: o.sub + (cur.updatedAt ? ' · last saved ' + esc(new Date(cur.updatedAt).toLocaleString()) : ''),
    body: `${SC.assignNote && !isNew ? SC.assignNote(cur) : ''}${o.intro ? `<p class="muted small" style="margin:12px 0 0">${o.intro}</p>` : ''}<form id="edForm">${SC.form(o.defs, cur, (k) => esc(o.calc ? o.calc(draft, k) : ''))}</form>`,
    foot: `<button class="btn primary" data-save>Save</button>${o.extraFoot ? o.extraFoot(cur, isNew) : ''}${!isNew && SC.taskFoot ? SC.taskFoot(o.col, cur) : ''}<span class="spacer"></span>${isNew ? '' : '<button class="btn danger" data-del>Delete</button>'}`,
    onMount(d) {
      const form = $('#edForm', d);
      const refresh = (e) => { draft = SC.readForm(form, o.defs, cur); if (o.onInput) o.onInput(draft, form, e); $$('[data-calc]', d).forEach((c) => { c.innerHTML = esc(o.calc ? o.calc(draft, c.dataset.calc) : ''); }); o.refreshFoot && o.refreshFoot(draft, d); };
      form.addEventListener('input', refresh); form.addEventListener('change', refresh); form.addEventListener('submit', (e) => e.preventDefault()); refresh();
      $('[data-save]', d).onclick = () => { const r = SC.readForm(form, o.defs, cur); if (o.validate && !o.validate(r)) return; SC.saveUndo(o.col, r, (isNew ? 'Added ' : 'Saved ') + r.id + '.'); SC.closeDrawer(); };
      const del = $('[data-del]', d); if (del) del.onclick = () => SC.confirm('Delete ' + cur.id + '?', 'You can undo right after.', 'Delete', () => { SC.removeUndo(o.col, cur.id, 'Deleted ' + cur.id + '.'); SC.closeDrawer(); });
      o.mountFoot && o.mountFoot(d, () => SC.readForm(form, o.defs, cur), cur);
      if (!isNew && SC.taskMount) SC.taskMount(d, o.col, cur.id, () => draft);
    } });
}

SC.page = page; SC.editor = editor;
/* ================= WEEKLY EVIDENCE ================= */
V.evidence = function (el) {
  const rows = store.data.evidence.map((e) => Object.assign({}, e, { _c: SC.evCalc(e, signer()) }));
  const ready = rows.filter((r) => r._c.readiness === 'Ready for AI Recommendation' && r.reviewStatus !== 'Excluded' && !store.data.recs.some((x) => (x.sources || '').split(/[,\s]+/).includes(r.id)));
  page(el, { key: 'evidence', title: 'Weekly evidence', addLabel: 'Log evidence', rows,
    hint: 'Capture the facts behind every update: CRM numbers, customer feedback, risks, market signals. Complete rows (8 required fields) become AI recommendations for approval.',
    actions: `<button class="btn" data-draftall ${ready.length ? '' : 'disabled'}>Draft ${ready.length || ''} recommendation${ready.length === 1 ? '' : 's'}</button><button class="btn accent" data-askev>Ask Copilot</button>`,
    top: `<div class="tiles" style="margin-bottom:16px"><div class="tile"><span class="lab">Evidence rows</span><span class="num">${rows.length}</span></div><div class="tile good"><span class="lab">Ready for AI</span><span class="num">${rows.filter((r) => r._c.readiness === 'Ready for AI Recommendation').length}</span></div><div class="tile ${rows.some((r) => r._c.priority === 'Critical' || r._c.priority === 'High') ? 'hot' : ''}"><span class="lab">High / critical review</span><span class="num">${rows.filter((r) => r._c.priority === 'Critical' || r._c.priority === 'High').length}</span></div><div class="tile"><span class="lab">Validated</span><span class="num">${rows.filter((r) => r.reviewStatus === 'Validated').length}</span></div></div>`,
    emptyTitle: 'No evidence logged yet', emptyText: 'Start with this week’s pipeline number, a customer quote, or a lost-deal reason.',
    cols: [{ h: 'ID', v: (r) => `<b>${esc(r.id)}</b>` }, { h: 'Evidence', v: (r) => `<div class="t1">${esc(r.metric || r.recordType || 'Evidence')}${r.cur !== '' && r.cur != null ? ' = ' + esc(r.cur) + ' ' + esc(r.unit || '') : ''}</div><div class="t2">${esc((r.narrative || '').slice(0, 120))}</div>` },
      { h: 'Category', v: (r) => esc(r.category || '—') }, { h: 'Source', v: (r) => esc(r.sourceName || '—') }, { h: 'Owner', v: (r) => esc(r.owner || '—') },
      { h: 'Complete', cls: 'num', v: (r) => pctCell(r._c.comp) }, { h: 'Priority', v: (r) => badge(r._c.priority) }, { h: 'Readiness', v: (r) => badge(r._c.readiness) }, { h: 'Review', v: (r) => badge(r.reviewStatus || 'Unreviewed') },
      { h: 'Reminder', v: (r) => olBtn(r.dueDate ? SC.outlookLink(store.cfg().calPrefix + ' Evidence Review: ' + r.id, r.dueDate, evBody(r), store.cal()) : '') }],
    edit: SC.editEvidence,
    mount(e2) { const b = $('[data-draftall]', e2); if (b) b.onclick = () => { ready.forEach((r) => draftRecFrom(r, true)); SC.toast('Drafted ' + SC.plural(ready.length, 'recommendation') + ' for review.'); location.hash = '#recommendations'; };
      $('[data-askev]', e2).onclick = () => SC.openCopilot('Review the weekly evidence and draft recommendations for each evidence row that is ready, linking each to the best-matching checklist item.'); } });
};
const evBody = (r) => 'Owner: ' + (r.owner || 'Unassigned') + '\nReview Due Date: ' + (r.dueDate ? SC.fmtDate(r.dueDate) : 'Not set') + '\nCategory: ' + (r.category || '') + '\nEvidence: ' + (r.narrative || '') + '\nSource: ' + (r.ref || '');
function draftRecFrom(e, silent) {
  const c = SC.evCalc(e, signer());
  const cat = SC.CATS_X.includes(e.category) ? e.category : 'Cross-Functional';
  const words = (e.metric + ' ' + e.narrative).toLowerCase().split(/\W+/).filter((w) => w.length > 4);
  let best = null, bs = 0; store.data.items.filter((i) => cat === 'Cross-Functional' || i.cat === cat).forEach((i) => { const t = (i.item + ' ' + i.dod + ' ' + i.workstream).toLowerCase(); const s = words.filter((w) => t.includes(w)).length; if (s > bs) { bs = s; best = i; } });
  const it = best || {};
  const cp = SC.num(e.cur), pp = SC.num(e.prior), move = cp != null && pp ? cp / pp - 1 : null;
  const risk = e.reviewStatus === 'Needs Clarification' || e.recordType === 'Risk' ? 'High' : move != null && Math.abs(move) >= .2 ? 'High' : 'Medium';
  const rec = { id: store.nextId('recs', 'AI'), week: mondayOf(e.date), category: cat, checklistId: it.id || '', curStatus: it.status || '', propStatus: it.status === 'Not Started' ? 'In Progress' : (risk === 'High' && it.status !== 'Complete' ? 'At Risk' : it.status || 'In Progress'),
    confidence: Math.round(40 + c.comp * 40 + Math.min(20, bs * 5)), summary: (e.metric ? e.metric + (e.cur !== '' ? ' = ' + e.cur + (e.unit ? ' ' + e.unit : '') : '') + (e.prior !== '' && e.prior != null ? ' (prior ' + e.prior + ')' : '') + '. ' : '') + (e.narrative || ''),
    sources: e.id + (e.ref ? ', ' + e.ref : ''), propKpi: e.metric && e.cur !== '' ? e.metric + ': ' + e.cur + (e.unit ? ' ' + e.unit : '') : '', propNext: it.aiNext || c.next, propOwner: it.owner || e.owner || '', propDue: SC.addDays(SC.todayStr(), risk === 'High' ? 7 : 14), risk, decision: 'Pending Review', approvedBy: '', decisionDate: '', notes: 'Drafted from ' + e.id + ' by the rule-based assistant. Check the matched checklist item before approving.' };
  store.save('recs', rec); if (!silent) { SC.toast('Drafted ' + rec.id + ' from ' + e.id + '.'); SC.editRec(rec.id); }
  return rec;
}
SC.draftRecFrom = draftRecFrom;
SC.editEvidence = (id) => editor({ id, col: 'evidence', defs: SC.FIELDS.evidence, newTitle: 'Log evidence', sub: 'Weekly data input', titleOf: (r) => r.metric || r.recordType || 'Evidence',
  intro: 'Fields marked required in their explanations count toward completeness. At 100% the row is ready for an AI recommendation.',
  blank: () => ({ id: store.nextId('evidence', 'E'), date: SC.todayStr(), sourceType: '', sourceName: '', category: '', recordType: '', ref: '', metric: '', cur: '', prior: '', unit: '', narrative: '', owner: store.me || '', reviewStatus: 'Unreviewed', dueDate: SC.addDays(SC.todayStr(), 3) }),
  calc: (r, k) => { const c = SC.evCalc(r, signer()); return { _comp: c.comp == null ? '—' : Math.round(c.comp * 100) + '%', _priority: c.priority || '—', _readiness: c.readiness, _brief: c.brief || '—', _msg: c.msg || '—' }[k]; },
  extraFoot: () => '<button class="btn" data-cpmsg>Copy request</button><a class="btn" data-ol target="_blank" rel="noopener">Outlook</a><button class="btn" data-draft>Draft recommendation</button><button class="btn accent" data-ask>Ask Copilot</button>',
  refreshFoot: (r, d) => { const a = $('[data-ol]', d); const l = r.dueDate ? SC.outlookLink(store.cfg().calPrefix + ' Evidence Review: ' + r.id, r.dueDate, evBody(r), store.cal()) : ''; if (l) { a.href = l; a.style.opacity = ''; } else { a.removeAttribute('href'); a.style.opacity = .5; } },
  mountFoot: (d, read) => { $('[data-cpmsg]', d).onclick = () => SC.copy(SC.evCalc(read(), signer()).msg || '', 'Review request');
    $('[data-draft]', d).onclick = () => { const r = read(); store.save('evidence', r); SC.closeDrawer(); setTimeout(() => draftRecFrom(r), 280); };
    $('[data-ask]', d).onclick = () => { const r = read(); store.save('evidence', r); SC.openCopilot('Draft an AI recommendation from evidence ' + r.id + '. ' + SC.evCalc(r).brief); }; } });

/* ================= AI RECOMMENDATIONS ================= */
V.recommendations = function (el) {
  const rows = store.data.recs.map((r) => Object.assign({}, r, { _c: SC.recCalc(r, signer()) }));
  const ranks = SC.rankBy(rows, (r) => r._c.score);
  rows.sort((a, b) => (ranks[a.id] || 999) - (ranks[b.id] || 999) || b.id.localeCompare(a.id, undefined, { numeric: true }));
  page(el, { key: 'recs', title: 'AI recommended updates', addLabel: 'New recommendation', rows,
    hint: 'Proposals wait here before any official checklist change. Humans approve, reject or send back; approved changes can be applied to the checklist and logged as decisions in one step.',
    actions: '<button class="btn accent" data-askrec>Ask Copilot to propose</button>',
    top: `<div class="tiles" style="margin-bottom:16px"><div class="tile ${rows.some((r) => (r.decision || 'Pending Review') === 'Pending Review') ? 'hot' : ''}"><span class="lab">Pending review</span><span class="num">${rows.filter((r) => (r.decision || 'Pending Review') === 'Pending Review').length}</span></div><div class="tile good"><span class="lab">Ready for approval</span><span class="num">${rows.filter((r) => r._c.readiness === 'Ready for Approval').length}</span></div><div class="tile"><span class="lab">Approved</span><span class="num">${rows.filter((r) => r.decision === 'Approved').length}</span></div><div class="tile"><span class="lab">Rejected / revise</span><span class="num">${rows.filter((r) => r.decision === 'Rejected' || r.decision === 'Needs Revision').length}</span></div></div>`,
    emptyTitle: 'No recommendations yet', emptyText: 'Log evidence and let Copilot draft proposals, or write one yourself.',
    cols: [{ h: 'Rank', cls: 'num', v: (r) => ranks[r.id] || '—' }, { h: 'ID', v: (r) => `<b>${esc(r.id)}</b>` },
      { h: 'Proposal', v: (r) => `<div class="t1">${esc(r.checklistId || '—')}: ${esc(r.curStatus || '?')} → ${esc(r.propStatus || '?')}</div><div class="t2">${esc((r.summary || '').slice(0, 120))}</div>` },
      { h: 'Category', v: (r) => esc(r.category || '—') }, { h: 'Risk', v: (r) => badge(r.risk) }, { h: 'Confidence', cls: 'num', v: (r) => r.confidence === '' || r.confidence == null ? '—' : Math.round(r.confidence) + '%' },
      { h: 'Readiness', v: (r) => badge(r._c.readiness) }, { h: 'Decision', v: (r) => badge(r.decision || 'Pending Review') },
      { h: 'Quick decide', v: (r) => (r.decision || 'Pending Review') === 'Pending Review' ? `<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm" data-ok="${esc(r.id)}">Approve</button><button class="btn sm ghost" data-no="${esc(r.id)}">Reject</button></div>` : '' }],
    edit: SC.editRec,
    mount(e2) { $('[data-askrec]', e2).onclick = () => SC.openCopilot('Look across all checklists, KPIs, benchmarks and evidence and propose the 3 most valuable checklist updates as AI recommendations for my approval.');
      e2.addEventListener('click', (e) => { const ok = e.target.closest('[data-ok]'), no = e.target.closest('[data-no]'); if (ok) SC.approve(ok.dataset.ok); if (no) decide(no.dataset.no, 'Rejected'); }); } });
};
function decide(id, decision, notes) {
  const r = store.get('recs', id); SC.saveUndo('recs', Object.assign({}, r, { decision, approvedBy: r.approvedBy || store.me || signer(), decisionDate: SC.todayStr(), notes: notes != null ? notes : r.notes }), id + ' ' + decision.toLowerCase() + '.');
  if (decision === 'Rejected') logDecision(r, 'Rejected', '');
}
function logDecision(r, decision, reviewDate) {
  const it = SC.anyItem(r.checklistId);
  const rec = { id: store.nextId('decisions', 'D'), recId: r.id, date: SC.todayStr(), category: r.category, checklistRef: r.checklistId + (it ? ' · ' + it.item : ''), decision, maker: store.me || signer(), rationale: r.notes || r.summary || '', prev: r.curStatus || '', approved: decision === 'Rejected' ? '' : r.propStatus + (r.propKpi ? ' · ' + r.propKpi : ''), evidenceRefs: r.sources || '', reviewDate: reviewDate || '', result: '' };
  store.save('decisions', rec); return rec;
}
SC.approve = function (id) {
  const r = store.get('recs', id); const it = SC.anyItem(r.checklistId);
  SC.modal(`<h2>Approve ${esc(r.id)}</h2><p class="muted" style="margin-bottom:12px">${esc(r.summary || '')}</p>
    ${it ? `<p style="margin-bottom:8px"><b>Apply to ${esc(it.id)} · ${esc(it.item)}</b></p>
    <label class="row small"><input type="checkbox" id="apSt" checked style="width:auto;min-height:0"> Status: ${esc(it.status)} → ${esc(r.propStatus || it.status)}</label>
    ${r.propNext ? `<label class="row small"><input type="checkbox" id="apNx" checked style="width:auto;min-height:0"> Next action: ${esc(r.propNext)}</label>` : ''}
    ${r.propOwner ? `<label class="row small"><input type="checkbox" id="apOw" checked style="width:auto;min-height:0"> Owner: ${esc(r.propOwner)}</label>` : ''}
    ${r.propDue ? `<label class="row small"><input type="checkbox" id="apDu" checked style="width:auto;min-height:0"> Target date: ${esc(SC.fmtDate(r.propDue))}</label>` : ''}
    ${r.propKpi ? `<label class="row small"><input type="checkbox" id="apKp" checked style="width:auto;min-height:0"> Actual / result: ${esc(r.propKpi)}</label>` : ''}` : '<p class="muted small">No matching checklist item; the decision will be logged only.</p>'}
    <div class="field" style="grid-template-columns:1fr"><label for="apRv">Outcome review date</label><input type="date" id="apRv" value="${SC.addDays(SC.todayStr(), 30)}"><p class="muted small">When to check whether this worked. Logged in the Decision & Approval Log.</p></div>
    <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="apGo">Approve and apply</button></div>`, (m) => {
    $('#apGo', m).onclick = () => {
      const chk = (s) => { const x = $(s, m); return x && x.checked; };
      if (it) { const u = Object.assign({}, it); if (chk('#apSt') && r.propStatus) u.status = r.propStatus; if (chk('#apNx')) u.nextAction = r.propNext; if (chk('#apOw')) u.owner = r.propOwner; if (chk('#apDu')) u.targetDate = r.propDue; if (chk('#apKp')) u.actual = r.propKpi; u.lastUpdated = SC.todayStr(); u.notes = ((u.notes ? u.notes + '\n' : '') + 'Updated via ' + r.id + ' on ' + SC.fmtDate(SC.todayStr()) + '.'); store.save(SC.colOf(u.cat), u); }
      store.save('recs', Object.assign({}, r, { decision: 'Approved', approvedBy: r.approvedBy || store.me || signer(), decisionDate: SC.todayStr() }));
      const dRec = logDecision(r, 'Approved', $('#apRv', m).value);
      SC.closeModal(); SC.closeDrawer(); SC.toast(r.id + ' approved' + (it ? ', ' + it.id + ' updated' : '') + ', logged as ' + dRec.id + '.');
    };
  });
};
SC.editRec = (id) => editor({ id, col: 'recs', defs: SC.FIELDS.rec, newTitle: 'New recommendation', sub: 'AI recommended update', titleOf: (r) => (r.checklistId || '') + ' → ' + (r.propStatus || ''),
  intro: 'Recommendations never change the checklist on their own. Approve to apply the change and log the decision.',
  blank: () => ({ id: store.nextId('recs', 'AI'), week: mondayOf(), category: '', checklistId: '', curStatus: '', propStatus: '', confidence: '', summary: '', sources: '', propKpi: '', propNext: '', propOwner: '', propDue: '', risk: '', decision: 'Pending Review', approvedBy: '', decisionDate: '', notes: '' }),
  onInput: (r, form, e) => { if (e && e.target && e.target.name === 'checklistId') { const it = SC.anyItem(r.checklistId.toUpperCase()); if (it) { form.checklistId.value = it.id; form.curStatus.value = it.status; if (!form.category.value) form.category.value = it.cat; if (!form.propOwner.value) form.propOwner.value = it.owner || ''; } } },
  calc: (r, k) => { const c = SC.recCalc(r, signer()); return { _comp: c.comp == null ? '—' : Math.round(c.comp * 100) + '%', _score: c.score == null ? '—' : c.score, _readiness: c.readiness, _msg: c.msg || '—' }[k]; },
  extraFoot: (r, isNew) => (isNew ? '' : '<button class="btn" data-approve>Approve…</button><button class="btn ghost" data-reject>Reject</button><button class="btn ghost" data-revise>Needs revision</button>') + '<button class="btn" data-cpmsg>Copy message</button><a class="btn" data-ol target="_blank" rel="noopener">Outlook</a>',
  refreshFoot: (r, d) => { const a = $('[data-ol]', d); const l = r.propDue ? SC.outlookLink(store.cfg().calPrefix + ' Recommendation: ' + r.id + ' - ' + (r.category || 'General'), r.propDue, 'Owner: ' + (r.propOwner || 'Unassigned') + '\nRisk: ' + (r.risk || '') + '\nProposed: ' + (r.checklistId || '') + ' → ' + (r.propStatus || '') + '\nNext Action: ' + (r.propNext || '') + '\nEvidence: ' + (r.summary || ''), store.cal()) : ''; if (l) { a.href = l; a.style.opacity = ''; } else { a.removeAttribute('href'); a.style.opacity = .5; } },
  mountFoot: (d, read) => { $('[data-cpmsg]', d).onclick = () => SC.copy(SC.recCalc(read(), signer()).msg, 'Reviewer message');
    const ap = $('[data-approve]', d); if (ap) { ap.onclick = () => { store.save('recs', read()); SC.approve(read().id); }; $('[data-reject]', d).onclick = () => { store.save('recs', read()); decide(read().id, 'Rejected'); SC.closeDrawer(); }; $('[data-revise]', d).onclick = () => { store.save('recs', read()); decide(read().id, 'Needs Revision'); SC.closeDrawer(); }; } } });

/* ================= DECISION LOG ================= */
V.decisions = function (el) {
  const rows = store.data.decisions.map((x) => Object.assign({}, x, { _c: SC.decCalc(x, signer()) }));
  const ranks = SC.rankBy(rows, (r) => r._c.score);
  rows.sort((a, b) => (ranks[a.id] || 999) - (ranks[b.id] || 999) || b.id.localeCompare(a.id, undefined, { numeric: true }));
  page(el, { key: 'decisions', title: 'Decision & approval log', addLabel: 'Log decision', rows,
    hint: 'Every accepted, rejected or revised recommendation, with rationale and an outcome review date — so you can prove which decisions moved growth.',
    top: `<div class="tiles" style="margin-bottom:16px"><div class="tile"><span class="lab">Decisions logged</span><span class="num">${rows.length}</span></div><div class="tile ${rows.some((r) => r._c.status === 'Outcome Review Overdue') ? 'hot' : ''}"><span class="lab">Reviews overdue</span><span class="num">${rows.filter((r) => r._c.status === 'Outcome Review Overdue').length}</span></div><div class="tile"><span class="lab">Due soon</span><span class="num">${rows.filter((r) => r._c.status === 'Outcome Review Due Soon').length}</span></div><div class="tile good"><span class="lab">Outcomes recorded</span><span class="num">${rows.filter((r) => r._c.status === 'Outcome Recorded').length}</span></div></div>`,
    emptyTitle: 'No decisions yet', emptyText: 'Approving or rejecting a recommendation logs it here automatically.',
    cols: [{ h: 'Rank', cls: 'num', v: (r) => ranks[r.id] || '—' }, { h: 'ID', v: (r) => `<b>${esc(r.id)}</b><div class="t2">${esc(r.recId || '')}</div>` }, { h: 'Decision', v: (r) => `<div class="t1">${esc(r.checklistRef || '—')}</div><div class="t2">${esc((r.rationale || '').slice(0, 110))}</div>` },
      { h: 'Outcome', v: (r) => badge(r.decision) }, { h: 'Maker', v: (r) => esc(r.maker || '—') }, { h: 'Review date', cls: 'nowrap', v: (r) => r.reviewDate ? esc(SC.fmtDate(r.reviewDate)) : '—' }, { h: 'Review status', v: (r) => badge(r._c.status) },
      { h: 'Reminder', v: (r) => olBtn(r.reviewDate ? SC.outlookLink(store.cfg().calPrefix + ' Decision Follow-Up: ' + r.id, r.reviewDate, decBody(r), store.cal()) : '') }],
    edit: SC.editDecision });
};
const decBody = (x) => 'Decision Maker: ' + (x.maker || 'Unassigned') + '\nOutcome Review Date: ' + (x.reviewDate ? SC.fmtDate(x.reviewDate) : 'Not set') + '\nDecision: ' + (x.decision || '') + '\nApproved Value: ' + (x.approved || '') + '\nRationale: ' + (x.rationale || '');
SC.editDecision = (id) => editor({ id, col: 'decisions', defs: SC.FIELDS.decision, newTitle: 'Log decision', sub: 'Decision & approval log', titleOf: (r) => r.decision || '',
  blank: () => ({ id: store.nextId('decisions', 'D'), recId: '', date: SC.todayStr(), category: '', checklistRef: '', decision: '', maker: store.me || '', rationale: '', prev: '', approved: '', evidenceRefs: '', reviewDate: SC.addDays(SC.todayStr(), 30), result: '' }),
  calc: (r, k) => { const c = SC.decCalc(r, signer()); return { _comp: c.comp == null ? '—' : Math.round(c.comp * 100) + '%', _status: c.status, _score: c.score == null ? '—' : c.score, _msg: c.msg || '—' }[k]; },
  extraFoot: () => '<button class="btn" data-cpmsg>Copy follow-up</button>',
  mountFoot: (d, read) => { $('[data-cpmsg]', d).onclick = () => SC.copy(SC.decCalc(read(), signer()).msg, 'Follow-up'); } });

/* ================= MONDAY EXECUTIVE BRIEF ================= */
SC.briefText = function () {
  const d = store.data, s = SC.summary(d.items).Overall, br = store.brief();
  const appr = d.recs.filter((r) => r.decision === 'Approved');
  const auto = {
    exec: 'Current execution: ' + s.active + ' active items; ' + Math.round(s.pct * 100) + '% complete; ' + s.riskBlocked + ' at risk or blocked; ' + s.overdue + ' overdue. ' + (d.evidence.length ? d.evidence.length + ' evidence rows are available.' : 'No weekly evidence has been submitted.') + ' ' + (appr.length ? appr.map((r) => 'Approved: ' + r.category + ' — ' + r.propNext).join(' ') : 'No newly approved recommendations this week.'),
    sales: catText('Sales'), marketing: catText('Marketing'), product: catText('Product Direction'),
    cross: appr.filter((r) => r.category === 'Cross-Functional').map((r) => r.summary + ' Decision/action: ' + r.propNext).join('\n\n') || 'No approved cross-functional conflicts or decisions this week.'
  };
  function catText(c) { const L = appr.filter((r) => r.category === c); return L.length ? L.map((r) => r.summary + ' Next: ' + r.propNext + (r.propOwner ? ' Owner: ' + r.propOwner + '.' : '')).join('\n\n') : 'No approved ' + c + ' updates this week. Review the pending decision queue below.'; }
  const txt = {}; ['exec', 'sales', 'marketing', 'product', 'cross'].forEach((k) => { txt[k] = (br[k] || '').trim() || auto[k]; });
  const pr = priorities();
  const email = 'To: ' + (store.cfg().briefTo || 'Leadership Team') + '\nSubject: Monday Growth Brief | ' + SC.fmtDate(SC.todayStr()) + '\n\nExecutive Summary\n' + txt.exec + '\n\nSales\n' + txt.sales + '\n\nMarketing\n' + txt.marketing + '\n\nProduct Direction\n' + txt.product + '\n\nCross-Functional\n' + txt.cross + '\n\nFive Priorities\n' + (pr.length ? pr.map((p, i) => (i + 1) + '. ' + p.category + ' — ' + (p.outcome || '') + (p.next ? ' | Next: ' + p.next : '') + (p.owner ? ' (' + p.owner + (p.due ? ', ' + SC.fmtShort(p.due) : '') + ')' : '')).join('\n') : 'No weekly priorities entered.') + '\n\n' + (br.closing || 'Regards, ' + signer());
  return { auto, txt, pr, email };
};
function priorities() {
  const br = store.brief(); const manual = (br.priorities || []).filter((p) => p && (p.category || p.outcome || p.next));
  if (manual.length) return manual.slice(0, 5);
  const recs = store.data.recs.filter((r) => (r.decision || 'Pending Review') === 'Pending Review').map((r) => Object.assign({}, r, { _s: SC.recCalc(r).score })).sort((a, b) => b._s - a._s).slice(0, 5);
  const fromRecs = recs.map((r) => ({ category: r.category, owner: r.propOwner, due: r.propDue, outcome: r.summary, next: r.propNext, channel: SC.recCalc(r).channel }));
  if (fromRecs.length >= 5) return fromRecs;
  const items = store.data.items.filter((i) => SC.score(i) != null).sort((a, b) => SC.score(b) - SC.score(a)).slice(0, 5 - fromRecs.length).map((i) => ({ category: i.cat, owner: i.owner, due: i.targetDate, outcome: i.item + ' — ' + i.dod, next: i.nextAction || i.aiNext, channel: i.channel }));
  return fromRecs.concat(items);
}
V.brief = function (el) {
  const s = SC.summary(store.data.items), b = SC.briefText(), br = store.brief(), d = store.data;
  const pend = d.recs.filter((r) => (r.decision || 'Pending Review') === 'Pending Review').map((r) => Object.assign({}, r, { _c: SC.recCalc(r, signer()) })).sort((a, c) => c._c.score - a._c.score).slice(0, 5);
  const sec = (k, title) => `<div class="card c6"><div class="card-h"><h2>${title}</h2>${(br[k] || '').trim() ? '<span class="badge b-blue plain">Edited</span>' : '<span class="badge plain">Auto</span>'}<p class="hint">Auto-written from approved recommendations. Type to override; clear the box to go back to auto.</p></div><textarea data-bk="${k}" style="min-height:130px" placeholder="${esc(b.auto[k])}">${esc(br[k] || '')}</textarea></div>`;
  el.innerHTML = `<div class="row" style="margin-bottom:16px"><p class="lede" style="margin:0;flex:1">A concise, evidence-backed review for the weekly CGO meeting. Everything below updates live; copy the email at the bottom when you’re ready.</p><button class="btn accent" id="aiBrief">Copilot: write my brief</button></div>
  <div class="grid">
    <div class="card c7"><div class="card-h"><h2>Weekly growth snapshot</h2></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Category</th><th class="num">Active</th><th class="num">Complete</th><th class="num">In progress</th><th class="num">Risk / blocked</th><th class="num">Overdue</th><th class="num">Done</th></tr></thead><tbody>${SC.CATS.concat(['Overall']).map((c) => `<tr><td><b>${c}</b></td><td class="num">${s[c].active}</td><td class="num">${s[c].complete}</td><td class="num">${s[c].inProgress}</td><td class="num">${s[c].riskBlocked}</td><td class="num">${s[c].overdue}</td><td class="num">${Math.round(s[c].pct * 100)}%</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card c5"><div class="card-h"><h2>AI review queue</h2></div><dl class="kv"><dt>Evidence rows</dt><dd>${d.evidence.length}</dd><dt>Pending recommendations</dt><dd>${d.recs.filter((r) => (r.decision || 'Pending Review') === 'Pending Review').length}</dd><dt>Approved recommendations</dt><dd>${d.recs.filter((r) => r.decision === 'Approved').length}</dd><dt>High / critical risks</dt><dd>${d.recs.filter((r) => r.risk === 'High' || r.risk === 'Critical').length}</dd><dt>Needs clarification</dt><dd>${d.evidence.filter((e) => e.reviewStatus === 'Needs Clarification').length}</dd></dl></div>
    <div class="card c12"><div class="card-h"><h2>Executive summary</h2>${(br.exec || '').trim() ? '<span class="badge b-blue plain">Edited</span>' : '<span class="badge plain">Auto</span>'}</div><textarea data-bk="exec" style="min-height:110px" placeholder="${esc(b.auto.exec)}">${esc(br.exec || '')}</textarea></div>
    ${sec('sales', 'Sales update')}${sec('marketing', 'Marketing update')}${sec('product', 'Product direction update')}${sec('cross', 'Cross-functional conflicts &amp; decisions')}
    <div class="card c12"><div class="card-h"><h2>Five priorities &amp; decisions for this week</h2><button class="btn sm" id="prEdit">${(br.priorities || []).some((p) => p && (p.outcome || p.category)) ? 'Edit priorities' : 'Customize priorities'}</button>${(br.priorities || []).some((p) => p && (p.outcome || p.category)) ? '<button class="btn sm ghost" id="prAuto">Back to auto</button>' : ''}<p class="hint">Auto-filled from the highest-ranked pending recommendations, then the highest-scored checklist items.</p></div>
      <div class="tbl-wrap"><table class="stack"><thead><tr><th>#</th><th>Category</th><th>Owner</th><th>Due</th><th>Expected outcome</th><th>Next action</th><th>Channel</th></tr></thead><tbody>${b.pr.map((p, i) => `<tr><td class="num">${i + 1}</td><td>${esc(p.category || '')}</td><td>${esc(p.owner || '—')}</td><td class="nowrap">${p.due ? esc(SC.fmtShort(p.due)) : '—'}</td><td>${esc(p.outcome || '')}</td><td>${esc(p.next || '')}</td><td>${esc(p.channel || '')}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">No priorities yet.</td></tr>'}</tbody></table></div></div>
    <div class="card c12"><div class="card-h"><h2>Email-ready leadership brief</h2><button class="btn primary" id="cpBrief">${SC.icon('copy')}Copy email</button><a class="btn" target="_blank" rel="noopener" href="https://outlook.office.com/mail/deeplink/compose?subject=${encodeURIComponent('Monday Growth Brief | ' + SC.fmtDate(SC.todayStr()))}&body=${encodeURIComponent(b.email.split('\n').slice(3).join('\n'))}">Open in Outlook</a><button class="btn" id="dlBrief">Download .txt</button><p class="hint">1. Review the text · 2. Copy or open in Outlook · 3. Send to the leadership team.</p></div>
      <div class="form-grid" style="margin-bottom:10px"><div class="field" style="grid-template-columns:1fr;border:0"><label for="bTo">To</label><input type="text" id="bTo" value="${esc(store.cfg().briefTo || '')}"></div><div class="field" style="grid-template-columns:1fr;border:0"><label for="bClose">Closing</label><input type="text" id="bClose" value="${esc(br.closing || '')}"></div></div>
      <div class="pre" id="briefPre">${esc(b.email)}</div></div>
    <div class="card c12"><div class="card-h"><h2>AI decision &amp; outreach queue</h2><a class="btn sm ghost" href="#recommendations">All recommendations</a></div>${pend.length ? `<div class="tbl-wrap"><table class="stack"><thead><tr><th>#</th><th>Recommendation</th><th>Category</th><th>Risk</th><th>Readiness</th><th>Channel</th><th>Next approval action</th><th></th></tr></thead><tbody>${pend.map((r, i) => `<tr><td class="num">${i + 1}</td><td><b>${esc(r.id)}</b> ${esc(r.checklistId || '')}</td><td>${esc(r.category || '')}</td><td>${badge(r.risk)}</td><td>${badge(r._c.readiness)}</td><td>${esc(r._c.channel)}</td><td>${esc(r._c.next)}</td><td><button class="btn sm" data-cpq="${esc(r.id)}">Copy message</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><h3>Queue is clear</h3><p>No recommendations are waiting for a decision.</p></div>'}</div>
  </div>`;
  const saveB = SC.debounce((k, v) => store.saveBrief({ [k]: v }), 700);
  $$('[data-bk]', el).forEach((t) => t.addEventListener('input', () => { saveB(t.dataset.bk, t.value); $('#briefPre').textContent = SC.briefText().email; }));
  $('#bTo').addEventListener('change', (e) => store.saveCfg({ briefTo: e.target.value }));
  $('#bClose').addEventListener('change', (e) => store.saveBrief({ closing: e.target.value }));
  $('#cpBrief').onclick = () => SC.copy(SC.briefText().email, 'Brief');
  $('#dlBrief').onclick = () => SC.download('Monday-Growth-Brief-' + SC.todayStr() + '.txt', SC.briefText().email, 'text/plain');
  $('#aiBrief').onclick = () => SC.openCopilot('Write this week’s Monday executive brief. Use get_overview, the approved and pending recommendations, KPIs and budget gaps. Return an executive summary and one short paragraph each for Sales, Marketing, Product Direction and Cross-Functional, then call save_brief_sections to fill them in.');
  el.addEventListener('click', (e) => { const q = e.target.closest('[data-cpq]'); if (q) SC.copy(SC.recCalc(store.get('recs', q.dataset.cpq), signer()).msg, 'Reviewer message'); });
  $('#prEdit').onclick = editPriorities; const pa = $('#prAuto'); if (pa) pa.onclick = () => store.saveBrief({ priorities: [] });
};
function editPriorities() {
  const cur = priorities(); while (cur.length < 5) cur.push({});
  SC.openDrawer({ title: 'Five priorities for this week', sub: 'Monday executive brief', body: cur.map((p, i) => `<div class="form-sec">Priority ${i + 1}</div><div class="form-grid">
    <div class="field" style="grid-template-columns:1fr"><label>Category</label><select data-p="${i}" data-k="category">${opts(SC.CATS_X, p.category, '—')}</select></div>
    <div class="field" style="grid-template-columns:1fr"><label>Owner</label><input type="text" data-p="${i}" data-k="owner" value="${esc(p.owner || '')}" list="dl-owners"></div>
    <div class="field" style="grid-template-columns:1fr"><label>Due date</label><input type="date" data-p="${i}" data-k="due" value="${esc(p.due || '')}"></div>
    <div class="field" style="grid-template-columns:1fr"><label>Review channel</label><select data-p="${i}" data-k="channel">${opts(SC.CHANNELS, p.channel, '—')}</select></div></div>
    <div class="field" style="grid-template-columns:1fr"><label>Expected outcome</label><textarea data-p="${i}" data-k="outcome" style="min-height:64px">${esc(p.outcome || '')}</textarea></div>
    <div class="field" style="grid-template-columns:1fr"><label>Next action</label><textarea data-p="${i}" data-k="next" style="min-height:64px">${esc(p.next || '')}</textarea></div>`).join('') + SC.datalists(),
  foot: '<button class="btn primary" id="prSave">Save priorities</button>',
  onMount(d) { $('#prSave', d).onclick = () => { const out = [{}, {}, {}, {}, {}]; $$('[data-p]', d).forEach((x) => { out[+x.dataset.p][x.dataset.k] = x.value; }); store.saveBrief({ priorities: out }); SC.closeDrawer(); SC.toast('Priorities saved.'); }; } });
}

/* ================= KPI HISTORY ================= */
V.kpis = function (el) {
  const f = SC.ui.filters.kpis = SC.ui.filters.kpis || { cat: '', kpi: '' };
  const all = store.data.kpis;
  const names = [...new Set(all.map((k) => k.kpi).filter(Boolean))];
  const sel = f.kpi && names.includes(f.kpi) ? f.kpi : (names.find((n) => all.some((k) => k.kpi === n && SC.num(k.actual) != null)) || names[0] || '');
  const rows = all.filter((k) => !f.cat || k.category === f.cat).map((k) => Object.assign({}, k, { _c: SC.kpiCalc(k) }));
  const latest = SC.latestKpis();
  el.innerHTML = `<div class="tiles" style="margin-bottom:16px"><div class="tile"><span class="lab">KPIs tracked</span><span class="num">${names.length}</span></div><div class="tile good"><span class="lab">Above target</span><span class="num">${latest.filter((k) => SC.kpiCalc(k).status === 'Above Target').length}</span><span class="sub">latest week</span></div><div class="tile"><span class="lab">On target</span><span class="num">${latest.filter((k) => SC.kpiCalc(k).status === 'On Target').length}</span></div><div class="tile ${latest.some((k) => SC.kpiCalc(k).status === 'Below Target') ? 'hot' : ''}"><span class="lab">Below target</span><span class="num">${latest.filter((k) => SC.kpiCalc(k).status === 'Below Target').length}</span></div><div class="tile"><span class="lab">Unverified rows</span><span class="num">${all.filter((k) => SC.num(k.actual) != null && k.verified !== 'Yes').length}</span></div></div>
  <div class="grid">
    <div class="card c7"><div class="card-h"><h2>Trend: ${esc(sel || 'no KPI')}</h2><select id="kSel" style="width:auto;min-width:220px" aria-label="KPI to chart">${opts(names, sel)}</select><p class="hint">Solid line is actual, dashed is target. ${sel && SC.LOWER_BETTER.test(sel) ? 'Lower is better for this KPI.' : ''}</p></div><div class="fig" id="kLine"></div></div>
    <div class="card c5"><div class="card-h"><h2>3D KPI landscape</h2><p class="hint">Height = % of target; green above, blue on, red below. The glass plane is 100%.</p></div><div class="fig3d" id="kLand" style="height:320px"></div></div>
    <div class="card c12"><div class="card-h"><h2>Weekly KPI history</h2><button class="btn" id="kWeek">Enter this week’s numbers</button><button class="btn primary" id="kAdd">${SC.icon('plus')}Add KPI row</button><p class="hint">One row per KPI per week builds the trend and verifies outcomes of decisions.</p></div>
      <div class="toolbar"><select id="kCat" aria-label="Category">${opts(SC.CATS_X, f.cat, 'All categories')}</select></div>
      ${rows.length ? `<div class="tbl-wrap"><table class="stack"><thead><tr><th>Week</th><th>Category</th><th>KPI</th><th class="num">Target</th><th class="num">Actual</th><th>Unit</th><th class="num">Variance</th><th>Status</th><th>Owner</th><th>Verified</th></tr></thead><tbody>${rows.map((k) => `<tr class="click" data-id="${esc(k.id)}"><td class="nowrap">${k.week ? esc(SC.fmtShort(k.week)) : '<span class="muted">template</span>'}</td><td>${esc(k.category)}</td><td><b>${esc(k.kpi)}</b></td><td class="num">${esc(k.target === '' ? '—' : k.target)}</td><td class="num">${esc(k.actual === '' ? '—' : k.actual)}</td><td>${esc(k.unit)}</td><td class="num">${k._c.variance == null ? '—' : (+k._c.variance.toFixed(2)).toLocaleString()}</td><td>${badge(k._c.status)}</td><td>${esc(k.owner || '—')}</td><td>${badge(k.verified || 'No')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><h3>No KPI rows</h3></div>'}</div>
  </div>`;
  $('#kSel').onchange = (e) => { f.kpi = e.target.value; SC.render(); };
  $('#kCat').onchange = (e) => { f.cat = e.target.value; SC.render(); };
  $('#kAdd').onclick = () => SC.editKpi(null); $('#kWeek').onclick = weekEntry;
  el.addEventListener('click', (e) => { const r = e.target.closest('tr[data-id]'); if (r) SC.editKpi(r.dataset.id); });
  const series = all.filter((k) => k.kpi === sel && k.week).sort((a, b) => a.week.localeCompare(b.week));
  const unit = (series[0] || {}).unit;
  SC.charts.line($('#kLine'), [{ name: 'Actual', color: '#1fa3ff', pts: series.map((k) => ({ x: k.week, y: SC.num(k.actual) })) }, { name: 'Target', color: '#ff8a1f', dash: 1, pts: series.map((k) => ({ x: k.week, y: SC.num(k.target) })) }], { label: sel + ' trend', fmt: (v) => unit === '$' ? SC.money(v, 1) : unit === '%' ? (+v.toFixed(1)) + '%' : (+v.toFixed(1)).toLocaleString() });
  SC.three.kpiLand($('#kLand'), all, (k) => SC.editKpi(k.id));
};
function weekEntry() {
  const wk = mondayOf();
  const names = [...new Map(store.data.kpis.filter((k) => k.kpi).map((k) => [k.kpi, k])).values()];
  const last = (n) => store.data.kpis.filter((k) => k.kpi === n && k.week).sort((a, b) => b.week.localeCompare(a.week))[0];
  SC.openDrawer({ title: 'Enter weekly KPI numbers', sub: 'Targets carry forward from the last entry', wide: true,
    body: `<div class="field" style="grid-template-columns:1fr"><label for="wkD">Week start (Monday)</label><input type="date" id="wkD" value="${wk}"></div><div class="tbl-wrap"><table><thead><tr><th>KPI</th><th>Unit</th><th>Target</th><th>Actual</th><th>Source</th></tr></thead><tbody>${names.map((k, i) => { const l = last(k.kpi) || k; return `<tr><td><b>${esc(k.kpi)}</b><div class="t2">${esc(k.category)}</div></td><td>${esc(k.unit)}</td><td><input type="number" step="any" data-i="${i}" data-k="target" value="${esc(l.target)}" aria-label="${esc(k.kpi)} target"></td><td><input type="number" step="any" data-i="${i}" data-k="actual" aria-label="${esc(k.kpi)} actual"></td><td><input type="text" data-i="${i}" data-k="source" value="${esc(l.source || '')}" aria-label="${esc(k.kpi)} source"></td></tr>`; }).join('')}</tbody></table></div><p class="muted small" style="margin-top:8px">Only rows with an Actual are saved. Template rows without a week are replaced the first time you enter that KPI.</p>`,
    foot: '<button class="btn primary" id="wkSave">Save week</button>',
    onMount(d) { $('#wkSave', d).onclick = () => { const week = $('#wkD', d).value || wk; let n = 0;
      names.forEach((k, i) => { const g = (key) => $(`[data-i="${i}"][data-k="${key}"]`, d).value; if (g('actual') === '') return;
        const blankRow = store.data.kpis.find((x) => x.kpi === k.kpi && !x.week);
        const existing = store.data.kpis.find((x) => x.kpi === k.kpi && x.week === week);
        const base = existing || blankRow || { id: store.nextId('kpis', 'K'), category: k.category, kpi: k.kpi, unit: k.unit, status: 'Auto', owner: k.owner || '', notes: '', verified: 'No' };
        store.save('kpis', Object.assign({}, base, { week, target: g('target') === '' ? '' : +g('target'), actual: +g('actual'), source: g('source') })); n++; });
      SC.closeDrawer(); SC.toast('Saved ' + SC.plural(n, 'KPI') + ' for ' + SC.fmtShort(week) + '.'); }; } });
}
SC.editKpi = (id) => editor({ id, col: 'kpis', defs: SC.FIELDS.kpi, newTitle: 'Add KPI row', sub: 'Weekly KPI history', titleOf: (r) => r.kpi,
  blank: () => ({ id: store.nextId('kpis', 'K'), week: mondayOf(), category: 'Sales', kpi: '', target: '', actual: '', unit: '', status: 'Auto', source: '', owner: '', notes: '', verified: 'No' }),
  calc: (r, k) => { const c = SC.kpiCalc(r); return k === '_variance' ? (c.variance == null ? '—' : (+c.variance.toFixed(2)) + ' ' + (r.unit || '') + ' · status: ' + c.status) : ''; },
  validate: (r) => { if (!r.kpi) { SC.toast('Name the KPI first.'); return false; } return true; } });

/* ================= BENCHMARK SELECTOR ================= */
const BIN = [
  ['revenue', 'Annual revenue / ARR', 'money', 'Current annual revenue or ARR. Everything else is measured as a % of this.'],
  ['revenueTarget', 'Annual revenue target', 'money', 'Next 12-month revenue target. Drives required pipeline.'],
  ['pipeline', 'Current qualified pipeline', 'money', 'From your CRM. Compared with target × coverage to find the pipeline gap.'],
  ['coverage', 'Pipeline coverage target', 'x', 'Multiple of the revenue target you want in qualified pipeline. 3.0 means 3× target.'],
  ['salesBudget', 'Current sales budget', 'money', 'Optional: sales team, tools and enablement spend.'],
  ['mktBudget', 'Current marketing budget', 'money', 'Used to calculate marketing % of revenue against the benchmark range.'],
  ['prodBudget', 'Current product dev / R&D budget', 'money', 'Used to calculate product / R&D % of revenue against the benchmark range.']
];
V.benchmarks = function (el) {
  const c = store.cfg(), b = SC.bench(c, store.data.bench);
  el.innerHTML = `<p class="lede">Connect the Sales target, Marketing budget and Product/R&amp;D investment into one CGO view. Change any input and every gap, range and next action recalculates — here, on the dashboard and in Copilot.</p>
  <div class="grid">
    <div class="card c5"><div class="card-h"><h2>Inputs</h2><p class="hint">Saved automatically when you leave a field.</p></div>
      <div class="field" style="grid-template-columns:1fr"><label for="bProf">Benchmark profile</label><select id="bProf">${opts(SC.PROFILES, c.profile)}</select><p class="muted small">The closest company type. Each profile has its own marketing and R&amp;D ranges.</p></div>
      <div class="field" style="grid-template-columns:1fr"><label for="bMode">Growth mode</label><select id="bMode">${opts(SC.MODES, c.mode)}</select><p class="muted small">Conservative, balanced or aggressive posture shifts the ranges up or down.</p></div>
      ${BIN.map(([k, l, t, h]) => `<div class="field" style="grid-template-columns:1fr"><label for="b-${k}">${l}</label><input type="number" step="any" id="b-${k}" data-b="${k}" value="${esc(c[k])}"><p class="muted small">${h} ${t === 'money' && SC.num(c[k]) != null ? '<b style="color:var(--ink2)">' + SC.money(c[k]) + '</b>' : ''}</p></div>`).join('')}
    </div>
    <div class="c7" style="display:flex;flex-direction:column;gap:16px">
      <div class="card"><div class="card-h"><h2>Pipeline coverage</h2>${b.gap < 0 ? badge('Below target', 'b-bad') : badge('Meets target', 'b-ok')}</div>
        <div class="row" style="align-items:flex-end;gap:24px"><div><div class="hero-kpi">${b.coverageNow.toFixed(2)}x</div><p class="muted small">current coverage of the ${SC.money(b.tgt, 1)} target</p></div><div><div style="font-family:var(--head);font-size:22px;color:${b.gap < 0 ? 'var(--orange2)' : 'var(--ok)'}">${b.gap < 0 ? '−' : '+'}${SC.money(Math.abs(b.gap), 1)}</div><p class="muted small">${b.gap < 0 ? 'gap' : 'surplus'} vs ${SC.money(b.reqPipe, 1)} required</p></div></div>
        ${SC.charts.range(b.reqPipe, b.reqPipe * 1.02, b.pipe, Math.max(b.pipe, b.reqPipe) * 1.3, (v) => SC.money(v, 1), 'Required ' + SC.money(b.reqPipe, 1))}<p class="small" style="margin-top:8px">${esc(b.pipeAction)}</p></div>
      <div class="card"><div class="card-h"><h2>Marketing budget</h2><span class="muted small">${SC.pct(b.mPct, 1)} of revenue</span></div>${SC.charts.range(b.b.mLo, b.b.mHi, b.mPct, Math.max(b.b.mHi * 1.6, b.mPct * 1.2), (v) => SC.pct(v, 1))}<p class="small" style="margin-top:8px">${esc(b.mAction)} Recommended ${SC.money(b.mLo, 1)} – ${SC.money(b.mHi, 1)}.</p></div>
      <div class="card"><div class="card-h"><h2>Product dev / R&amp;D budget</h2><span class="muted small">${SC.pct(b.pPct, 1)} of revenue</span></div>${SC.charts.range(b.b.pLo, b.b.pHi, b.pPct, Math.max(b.b.pHi * 1.6, b.pPct * 1.2), (v) => SC.pct(v, 1))}<p class="small" style="margin-top:8px">${esc(b.pAction)} Recommended ${SC.money(b.pLo, 1)} – ${SC.money(b.pHi, 1)}.</p></div>
    </div>
    <div class="card c12"><div class="card-h"><h2>Growth investment balance</h2></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Category</th><th class="num">Current / target</th><th class="num">% of revenue</th><th class="num">Benchmark low</th><th class="num">Benchmark high</th><th class="num">Recommended low</th><th class="num">Recommended high</th><th class="num">Gap vs low</th><th>AI next action</th></tr></thead><tbody>
      <tr><td><b>Sales target &amp; pipeline</b></td><td class="num">${SC.money(b.tgt)}</td><td class="num">${SC.pct(b.growth, 1)}</td><td class="num">Pipeline multiple</td><td class="num">${b.cov}x</td><td class="num">${SC.money(b.reqPipe)}</td><td class="num">${SC.money(b.pipe)}</td><td class="num">${SC.money(b.gap)}</td><td>${esc(b.pipeAction)}</td></tr>
      <tr><td><b>Marketing budget</b></td><td class="num">${SC.money(b.mk)}</td><td class="num">${SC.pct(b.mPct, 1)}</td><td class="num">${SC.pct(b.b.mLo, 1)}</td><td class="num">${SC.pct(b.b.mHi, 1)}</td><td class="num">${SC.money(b.mLo)}</td><td class="num">${SC.money(b.mHi)}</td><td class="num">${SC.money(b.mGap)}</td><td>${esc(b.mAction)}</td></tr>
      <tr><td><b>Product dev / R&amp;D</b></td><td class="num">${SC.money(b.pd)}</td><td class="num">${SC.pct(b.pPct, 1)}</td><td class="num">${SC.pct(b.b.pLo, 1)}</td><td class="num">${SC.pct(b.b.pHi, 1)}</td><td class="num">${SC.money(b.pLo)}</td><td class="num">${SC.money(b.pHi)}</td><td class="num">${SC.money(b.pGap)}</td><td>${esc(b.pAction)}</td></tr>
      <tr><td><b>Combined growth investment</b></td><td class="num">${SC.money(b.combined)}</td><td class="num">${SC.pct(b.combinedPct, 1)}</td><td></td><td></td><td></td><td></td><td></td><td>Review total Sales + Marketing + Product investment against the 90-day priorities.</td></tr></tbody></table></div></div>
    <div class="card c12"><div class="card-h"><h2>AI-generated next actions from the budget selector</h2><p class="hint">Status and notes are editable; the suggested action rewrites itself as the numbers change.</p></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Trigger</th><th>Suggested next action</th><th>Draft request to</th><th>Owner</th><th>Priority</th><th>Status</th><th>Notes</th></tr></thead><tbody>${store.data.nextactions.map((n, i) => `<tr><td><b>${esc(n.trigger)}</b><div class="t2">${esc(n.sheet || '')} · approval ${esc(n.approval || '')}</div></td><td>${esc(b.next[i] || '')}</td><td>${esc(n.to)}</td><td>${esc(n.owner)}</td><td><select class="inline" data-na="${esc(n.id)}" data-k="priority">${opts(SC.PRIORITIES, n.priority)}</select></td><td><select class="inline" data-na="${esc(n.id)}" data-k="status">${opts(SC.STATUSES, n.status)}</select></td><td class="small">${esc(n.notes || '')}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card c12"><div class="card-h"><h2>Cross-functional budget logic</h2></div><div class="tbl-wrap"><table class="stack"><thead><tr><th>Category change</th><th>What gets checked</th><th>CGO question / next action</th><th>Owner</th><th>Decision needed</th></tr></thead><tbody>${(c.budgetLogic || []).map((r) => `<tr>${r.map((x, i) => `<td>${i ? esc(x) : '<b>' + esc(x) + '</b>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
    <div class="card c12"><div class="card-h"><h2>Benchmark library</h2><p class="hint">Editable starting ranges (as % of revenue). Your selected row is highlighted. Use these as directional planning inputs, not automatic budget decisions — adjust for margin, runway, lifecycle stage, industry, sales cycle and actual ROI.</p></div><div class="tbl-wrap"><table><thead><tr><th>Profile</th><th>Growth mode</th><th class="num">Mkt low %</th><th class="num">Mkt high %</th><th class="num">R&amp;D low %</th><th class="num">R&amp;D high %</th><th>Use case / notes</th></tr></thead><tbody>${store.data.bench.map((r) => { const on = r.profile === c.profile && r.mode === c.mode; return `<tr style="${on ? 'background:rgba(31,163,255,.1)' : ''}"><td>${on ? '<b>' + esc(r.profile) + '</b>' : esc(r.profile)}</td><td>${esc(r.mode)}</td>${['mLo', 'mHi', 'pLo', 'pHi'].map((k) => `<td class="num"><input type="number" step="0.1" data-bl="${esc(r.id)}" data-k="${k}" value="${+(r[k] * 100).toFixed(2)}" style="width:90px;min-height:36px;padding:6px 8px;text-align:right" aria-label="${esc(r.profile + ' ' + r.mode + ' ' + k)}"></td>`).join('')}<td class="small">${esc(r.note || '')}</td></tr>`; }).join('')}</tbody></table></div>
      <div style="margin-top:14px">${(c.sources || []).map((s) => `<p class="small" style="margin-bottom:6px"><b>${esc(s[0])}:</b> ${esc(s[1])} ${String(s[2] || '').split('|').map((u) => u.trim()).filter((u) => /^https:\/\//.test(u)).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">source</a>`).join(' ')}</p>`).join('')}</div></div>
  </div>`;
  $('#bProf').onchange = (e) => store.saveCfg({ profile: e.target.value });
  $('#bMode').onchange = (e) => store.saveCfg({ mode: e.target.value });
  $$('[data-b]', el).forEach((i) => i.addEventListener('change', () => store.saveCfg({ [i.dataset.b]: i.value === '' ? '' : +i.value })));
  $$('[data-na]', el).forEach((s) => s.onchange = () => store.save('nextactions', Object.assign({}, store.get('nextactions', s.dataset.na), { [s.dataset.k]: s.value })));
  $$('[data-bl]', el).forEach((i) => i.addEventListener('change', () => { const r = store.get('bench', i.dataset.bl); store.save('bench', Object.assign({}, r, { [i.dataset.k]: (+i.value || 0) / 100 })); }));
};

/* ================= CALENDAR & REMINDERS ================= */
function events() {
  const d = store.data, ev = [], p = store.cfg().calPrefix || 'Sidecar AI';
  d.items.forEach((i) => { if (i.targetDate && i.status !== 'Complete' && i.status !== 'Not Applicable') ev.push({ date: i.targetDate, t: i.id + ' ' + i.item, kind: i.cat, hot: SC.health(i) === 'Overdue', open: () => SC.editItem(i.id), subj: p + ': ' + i.item, body: SC.itemBody(i), uid: i.id }); });
  d.evidence.forEach((e) => { if (e.dueDate && e.reviewStatus !== 'Validated' && e.reviewStatus !== 'Excluded') ev.push({ date: e.dueDate, t: e.id + ' evidence review', kind: 'Evidence', open: () => SC.editEvidence(e.id), subj: p + ' Evidence Review: ' + e.id, body: evBody(e), uid: e.id }); });
  d.recs.forEach((r) => { if (r.propDue && (r.decision || 'Pending Review') === 'Pending Review') ev.push({ date: r.propDue, t: r.id + ' decision due', kind: 'Recommendation', hot: 1, open: () => SC.editRec(r.id), subj: p + ' Recommendation: ' + r.id, body: r.summary || '', uid: r.id }); });
  d.decisions.forEach((x) => { if (x.reviewDate && !x.result && x.decision !== 'Rejected') ev.push({ date: x.reviewDate, t: x.id + ' outcome review', kind: 'Decision', open: () => SC.editDecision(x.id), subj: p + ' Decision Follow-Up: ' + x.id, body: decBody(x), uid: x.id }); });
  d.align.forEach((a) => { if (a.reviewDate) ev.push({ date: a.reviewDate, t: 'Alignment: ' + a.q, kind: 'Alignment', hot: a.status === 'Misaligned', open: () => SC.editAlign(a.id), subj: p + ' Alignment: ' + a.q, body: 'Owner: ' + (a.owner || '') + '\nNext Action: ' + (a.nextAction || ''), uid: a.id }); });
  (SC.extraEvents || []).forEach((f) => { try { f(ev, p); } catch (e) { console.error(e); } });
  return ev.sort((a, b) => a.date.localeCompare(b.date));
}
SC.events = events;
V.calendar = function (el) {
  const c = store.cfg(); const ui = SC.ui; ui.calMonth = ui.calMonth || SC.todayStr().slice(0, 7);
  const [y, m] = ui.calMonth.split('-').map(Number); const first = new Date(y, m - 1, 1); const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const ev = events(), t = SC.todayStr(); let cells = '';
  for (let i = 0; i < 42; i++) { const d = new Date(start); d.setDate(start.getDate() + i); const ds = d.getFullYear() + '-' + SC.pad(d.getMonth() + 1) + '-' + SC.pad(d.getDate()); const E = ev.filter((e) => e.date === ds);
    cells += `<div class="day ${ds === t ? 'today' : ''} ${ds < t ? 'past' : ''}" style="${d.getMonth() !== m - 1 ? 'opacity:.4' : ''}"><div class="d">${d.getDate()}</div>${E.slice(0, 3).map((e) => `<button class="ev ${e.hot ? 'o' : ''}" data-ev="${ev.indexOf(e)}" title="${esc(e.t)}">${esc(e.t)}</button>`).join('')}${E.length > 3 ? `<span class="muted">+${E.length - 3} more</span>` : ''}</div>`; }
  const overdue = ev.filter((e) => e.date < t), up = overdue.map((e) => Object.assign({}, e, { hot: 1 })).concat(ev.filter((e) => e.date >= t)).slice(0, 14);
  const SET = [['calStart', 'Default start time', 'time', 'Calendar links use this start time on the row’s target / due / review date.'], ['calEnd', 'Default end time', 'time', 'End time for the event.'], ['calReminder', 'Reminder minutes', 'number', 'Written into the event body and the .ics alarm. Outlook may need the reminder set when saving.'], ['calLocation', 'Default location', 'text', 'Placed in the event location field.'], ['calSource', 'Calendar source', 'text', 'Included in the event body for traceability.'], ['calPrefix', 'Subject prefix', 'text', 'Starts every reminder title, e.g. “Sidecar AI: Define CRM pipeline stages”.'], ['signer', 'Message sign-off name', 'text', 'Used in “Thanks, …” on prepared emails and Teams messages.']];
  el.innerHTML = `<div class="grid"><div class="card c8"><div class="card-h"><h2>${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><button class="btn sm ghost" data-mo="-1" aria-label="Previous month">‹</button><button class="btn sm ghost" data-mo="0">Today</button><button class="btn sm ghost" data-mo="1" aria-label="Next month">›</button><button class="btn sm" id="icsAll">Download all (.ics)</button><p class="hint">Every dated checklist item, evidence review, pending decision, outcome review and alignment check. Click one to open it.</p></div>
    <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="dh">${d}</div>`).join('')}${cells}</div></div>
    <div class="card c4"><div class="card-h"><h2>Agenda</h2></div>${overdue.length ? `<p class="small" style="color:var(--orange2);margin-bottom:8px">${SC.plural(overdue.length, 'overdue date')}</p>` : ''}<div class="ins">${up.map((e) => `<div class="ins-item ${e.hot ? 'hot' : ''}"><div class="ico">${SC.icon('cal')}</div><div><p>${esc(e.t)}</p><p class="t2">${esc(SC.fmtDate(e.date))} · ${esc(e.kind)}${e.date < t ? ' · overdue' : ''}</p></div><a class="btn sm ghost" target="_blank" rel="noopener" href="${esc(SC.outlookLink(e.subj, e.date, e.body, store.cal()))}">Outlook</a></div>`).join('') || '<div class="empty"><h3>No upcoming dates</h3><p>Add target dates to items to build your agenda.</p></div>'}</div></div>
    <div class="card c12"><div class="card-h"><h2>Outlook calendar setup</h2><p class="hint">“Add to Outlook” opens a pre-filled Outlook on the web event (title, owner, status, priority, next action, notes). Review it, set the reminder if needed, and save.</p></div><div class="form-grid">${SET.map(([k, l, ty, h]) => `<div class="field"><label for="c-${k}">${l}</label><div class="ctl"><input type="${ty}" id="c-${k}" data-c="${k}" value="${esc(c[k] == null ? '' : c[k])}"></div><p class="help">${h}</p></div>`).join('')}</div></div></div>`;
  $$('[data-c]', el).forEach((i) => i.addEventListener('change', () => store.saveCfg({ [i.dataset.c]: i.type === 'number' ? +i.value : i.value })));
  $$('[data-mo]', el).forEach((b) => b.onclick = () => { const k = +b.dataset.mo; if (!k) ui.calMonth = SC.todayStr().slice(0, 7); else { const d = new Date(y, m - 1 + k, 1); ui.calMonth = d.getFullYear() + '-' + SC.pad(d.getMonth() + 1); } SC.render(); });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-ev]'); if (b) ev[+b.dataset.ev].open(); });
  $('#icsAll').onclick = () => { const up2 = ev.filter((e) => e.date >= t); if (!up2.length) { SC.toast('No upcoming dates to export.'); return; } SC.download('sidecar-cgo-reminders.ics', 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Sidecar AI//CGO//EN\r\n' + up2.map((e) => SC.icsEvent(e.uid + '-' + e.date, e.subj, e.date, e.body, store.cal())).join('\r\n') + '\r\nEND:VCALENDAR', 'text/calendar'); };
};

/* ================= 3D REPORTS ================= */
V.reports = function (el) {
  const items = store.data.items;
  el.innerHTML = `<p class="lede">Spin, zoom and click. Every shape is a live record — click one to open its editor. The same numbers are in the tables if you prefer flat views.</p>
  <div class="grid">
    <div class="card c12"><div class="card-h"><h2>Growth skyline</h2><p class="hint">Three districts — Sales, Marketing, Product Direction. Each tower is a workstream; each floor is a checklist item coloured by status. Click a tower to open that workstream.</p></div><div class="fig3d" id="r1"></div><div class="legend">${['Complete', 'In Progress', 'Not Started', 'At Risk', 'Blocked'].map((k) => `<span><i style="background:${SC.COLORS[k]}"></i>${k}</span>`).join('')}</div></div>
    <div class="card c12"><div class="card-h"><h2>Priority orbit</h2><p class="hint">Every open item as a sphere: height is AI priority score, depth is days to target date (overdue items float in the red zone at the front, undated at the back), size is priority, colour is health. Look for big, high, front-row spheres.</p></div><div class="fig3d" id="r2"></div><div class="legend">${['Overdue', 'Due Soon', 'On Track', 'No Date', 'At Risk', 'Blocked', 'Complete'].map((k) => `<span><i style="background:${SC.COLORS[k]}"></i>${k}</span>`).join('')}</div></div>
    <div class="card c12"><div class="card-h"><h2>KPI landscape</h2><a class="btn sm ghost" href="#kpis">KPI history</a><p class="hint">Rows are KPIs, columns are weeks, height is % of target. The translucent plane marks 100%.</p></div><div class="fig3d" id="r3"></div></div>
  </div>`;
  SC.three.skyline($('#r1'), items, (cat, ws) => { SC.ui.filters[SC.CAT_KEY[cat]] = { ws }; location.hash = '#' + SC.CAT_KEY[cat]; });
  SC.three.orbit($('#r2'), items, (it) => SC.editItem(it.id));
  SC.three.kpiLand($('#r3'), store.data.kpis, (k) => SC.editKpi(k.id));
};

/* ================= DATA, IMPORT & EXPORT ================= */
const XL = {
  items: [['ID', 'id'], ['Category', 'cat'], ['Workstream', 'workstream'], ['Checklist Item', 'item'], ['Definition of Done', 'dod'], ['Owner', 'owner'], ['Status', 'status'], ['Priority', 'priority'], ['Target Date', 'targetDate'], ['KPI / Target', 'kpi'], ['Actual / Result', 'actual'], ['Last Updated', 'lastUpdated'], ['Next Action', 'nextAction'], ['Notes', 'notes'], ['Outreach Channel', 'channel'], ['AI Next Step', 'aiNext']],
  evidence: [['Evidence ID', 'id'], ['Evidence Date', 'date'], ['Source Type', 'sourceType'], ['Source Name', 'sourceName'], ['Category', 'category'], ['Record Type', 'recordType'], ['Reference / URL', 'ref'], ['Metric', 'metric'], ['Current Value', 'cur'], ['Prior Value', 'prior'], ['Unit', 'unit'], ['Evidence / Narrative', 'narrative'], ['Owner', 'owner'], ['Review Status', 'reviewStatus'], ['Review Due Date', 'dueDate']],
  recs: [['Recommendation ID', 'id'], ['Review Week', 'week'], ['Category', 'category'], ['Checklist ID', 'checklistId'], ['Current Status', 'curStatus'], ['Proposed Status', 'propStatus'], ['Confidence %', 'confidence'], ['Evidence Summary', 'summary'], ['Source References', 'sources'], ['Proposed KPI / Result', 'propKpi'], ['Proposed Next Action', 'propNext'], ['Proposed Owner', 'propOwner'], ['Proposed Due Date', 'propDue'], ['Risk Level', 'risk'], ['Approval Decision', 'decision'], ['Approved By', 'approvedBy'], ['Decision Date', 'decisionDate'], ['Decision Notes', 'notes']],
  decisions: [['Decision ID', 'id'], ['Recommendation ID', 'recId'], ['Decision Date', 'date'], ['Category', 'category'], ['Checklist ID / Item', 'checklistRef'], ['Decision', 'decision'], ['Decision Maker', 'maker'], ['Rationale', 'rationale'], ['Previous Value', 'prev'], ['Approved Value', 'approved'], ['Evidence References', 'evidenceRefs'], ['Outcome Review Date', 'reviewDate'], ['Observed Result', 'result']],
  kpis: [['Week Start', 'week'], ['Category', 'category'], ['KPI Name', 'kpi'], ['Target', 'target'], ['Actual', 'actual'], ['Unit', 'unit'], ['Performance Status', 'status'], ['Source', 'source'], ['Owner', 'owner'], ['Evidence Notes', 'notes'], ['Verified?', 'verified']]
};
const toRows = (col, list) => list.map((r) => { const o = {}; XL[col].forEach(([h, k]) => { o[h] = r[k] == null ? '' : r[k]; }); return o; });
function loadXLSX() { return new Promise((res, rej) => { if (window.XLSX) return res(window.XLSX); const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = () => res(window.XLSX); s.onerror = () => rej(new Error('Could not load the Excel library')); document.head.appendChild(s); }); }
const csv = (rows) => { if (!rows.length) return ''; const h = Object.keys(rows[0]); const q = (v) => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }; return [h.map(q).join(',')].concat(rows.map((r) => h.map((k) => q(r[k])).join(','))).join('\n'); };
SC.loadXLSX = loadXLSX; SC.csv = csv;
function quality() {
  const d = store.data, out = [];
  const open = d.items.filter((i) => i.status !== 'Complete' && i.status !== 'Not Applicable');
  out.push(['Open items with an owner', open.filter((i) => i.owner).length, open.length]);
  out.push(['Open items with a target date', open.filter((i) => i.targetDate).length, open.length]);
  out.push(['Open items with a next action', open.filter((i) => i.nextAction).length, open.length]);
  out.push(['Items with a KPI / target', d.items.filter((i) => i.kpi).length, d.items.length]);
  out.push(['Evidence rows 100% complete', d.evidence.filter((e) => SC.evCalc(e).comp === 1).length, d.evidence.length]);
  out.push(['Decisions with an outcome review date', d.decisions.filter((x) => x.reviewDate || x.decision === 'Rejected').length, d.decisions.length]);
  out.push(['KPI rows verified', d.kpis.filter((k) => k.verified === 'Yes').length, d.kpis.filter((k) => SC.num(k.actual) != null).length]);
  return out;
}
V.data = function (el) {
  const m = store.mode;
  el.innerHTML = `<p class="lede">Keep the workspace healthy: check data quality, back it up, move data in and out of Excel, and set your name for the audit trail.</p>
  <div class="grid">
    <div class="card c6"><div class="card-h"><h2>Workspace</h2>${m === 'db' ? badge('Shared & synced', 'b-ok') : m === 'local' ? badge('This browser only', 'b-blue') : badge('Connecting', 'b-warn')}</div>
      <p class="small" style="margin-bottom:12px">${m === 'db' ? 'Changes save to the shared workspace and appear for everyone with access to this page in real time.' : m === 'local' ? 'This copy is saved in this browser only. Use Backup to move it or keep it safe.' : 'Connecting to the shared workspace…'}</p>
      ${m === 'db' && SC.access.me ? `<div class="field" style="grid-template-columns:1fr"><label for="meName">Signed in as</label><input type="text" id="meName" value="${esc(store.me || '')}" readonly><p class="muted small">Your name comes from Team &amp; access (or your Claude account) and is stamped on every record you save and in the <a href="#audit">Change history</a>. Access level: <b>${SC.access.isAdmin() ? 'Administrator' : 'Member'}</b>.</p></div>` : `<div class="field" style="grid-template-columns:1fr"><label for="meName">Your name</label><input type="text" id="meName" value="${esc(store.me || '')}" list="dl-owners" placeholder="Shown as “updated by” on your changes"><p class="muted small">Stamped on every record you save, and used as approver when you approve recommendations. Kept in this browser.</p></div>`}${SC.datalists()}
      <dl class="kv" style="margin-top:12px">${[['Checklist items', store.data.items.length], ['Evidence rows', store.data.evidence.length], ['Recommendations', store.data.recs.length], ['Decisions', store.data.decisions.length], ['KPI rows', store.data.kpis.length], ['Benchmark profiles', store.data.bench.length]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>
    <div class="card c6"><div class="card-h"><h2>Data quality</h2><p class="hint">Gaps here weaken health, ranking and the Monday brief.</p></div>${SC.charts.hbars(quality().map(([l, a, b]) => ({ label: l, v: b ? Math.round(a / b * 100) : 100, color: b && a / b < .5 ? '#ff8a1f' : '#1fa3ff' })), (v) => v + '%')}</div>
    <div class="card c12"><div class="card-h"><h2>Excel</h2><p class="hint">Export the whole workspace as a workbook with one tab per area, or import updates from a workbook laid out like your original CGO file (Sales, Marketing, Product Direction, Weekly Data Input, AI Recommended Updates, Decision &amp; Approval Log, Weekly KPI History). Rows are matched by ID; new IDs are added.</p></div>
      <div class="row"><button class="btn primary" id="xOut">Export to Excel (.xlsx)</button><label class="btn" for="xIn">Import from Excel…</label><input type="file" id="xIn" accept=".xlsx,.xlsm,.xls" hidden></div><p class="muted small" id="xMsg" style="margin-top:8px"></p></div>
    <div class="card c6"><div class="card-h"><h2>Backup &amp; restore</h2><p class="hint">A JSON backup holds every record and setting.</p></div><div class="row"><button class="btn" id="jOut">Download backup</button><button class="btn" id="jCopy">Copy backup</button><label class="btn" for="jIn">Restore from file…</label><input type="file" id="jIn" accept=".json,application/json" hidden></div></div>
    <div class="card c6"><div class="card-h"><h2>CSV per area</h2></div><div class="row">${Object.keys(XL).map((k) => `<button class="btn sm" data-csv="${k}">${{ items: 'Checklists', evidence: 'Evidence', recs: 'Recommendations', decisions: 'Decisions', kpis: 'KPIs' }[k]}</button>`).join('')}</div></div>
    <div class="card c12"><div class="card-h"><h2>Start over</h2><p class="hint">Reload the original workbook template. This overwrites checklist items, KPIs, benchmarks and settings with the template values; evidence, recommendations and decisions you added are kept.</p></div><button class="btn danger" id="reset">Reload workbook template</button></div>
  </div>`;
  if (!$('#meName').readOnly) $('#meName').addEventListener('change', (e) => { store.me = e.target.value.trim(); try { localStorage.setItem('sidecar-cgo-me', store.me); } catch (er) { /* ignore */ } SC.toast('Name saved.'); });
  $('#jOut').onclick = () => SC.download('sidecar-cgo-backup-' + SC.todayStr() + '.json', JSON.stringify(store.exportAll(), null, 1), 'application/json');
  $('#jCopy').onclick = () => SC.copy(JSON.stringify(store.exportAll()), 'Backup');
  $('#jIn').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); if (!d || !Array.isArray(d.items)) throw new Error('Not a Sidecar CGO backup'); SC.confirm('Restore backup?', 'Records in the backup replace records with the same ID. Nothing else is deleted.', 'Restore', () => withProgress(d)); } catch (er) { SC.toast('That file is not a valid backup: ' + er.message); } };
  $$('[data-csv]', el).forEach((b) => b.onclick = () => SC.download(b.dataset.csv + '-' + SC.todayStr() + '.csv', csv(toRows(b.dataset.csv, store.data[b.dataset.csv])), 'text/csv'));
  $('#xOut').onclick = async () => { $('#xMsg').textContent = 'Building workbook…'; try { const X = await loadXLSX(); const wb = X.utils.book_new();
    SC.CATS.forEach((c) => X.utils.book_append_sheet(wb, X.utils.json_to_sheet(toRows('items', store.data.items.filter((i) => i.cat === c)).map((r) => Object.assign(r, { Health: SC.health(store.get('items', r.ID)), 'AI Priority Score': SC.score(store.get('items', r.ID)) ?? '' }))), c));
    X.utils.book_append_sheet(wb, X.utils.json_to_sheet(toRows('evidence', store.data.evidence)), 'Weekly Data Input');
    X.utils.book_append_sheet(wb, X.utils.json_to_sheet(toRows('recs', store.data.recs)), 'AI Recommended Updates');
    X.utils.book_append_sheet(wb, X.utils.json_to_sheet(toRows('decisions', store.data.decisions)), 'Decision & Approval Log');
    X.utils.book_append_sheet(wb, X.utils.json_to_sheet(toRows('kpis', store.data.kpis)), 'Weekly KPI History');
    const c = store.cfg(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Input', 'Value']].concat(BIN.map(([k, l]) => [l, c[k]])).concat([['Benchmark Profile', c.profile], ['Growth Mode', c.mode]])), 'Benchmark Selector');
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Monday Growth Brief']].concat(SC.briefText().email.split('\n').map((l) => [l]))), 'Monday Executive Brief');
    [['roleitems', 'Executive Responsibilities'], ['okrs', 'OKRs'], ['risks', 'Risk Register'], ['cadence', 'Operating Cadence'], ['budgets', 'Budgets'], ['opps', 'Capture Pipeline'], ['contracts', 'Contracts'], ['compliance', 'Compliance'], ['integrations', 'Integrations']].forEach(([k, n]) => { const rows = store.data[k].map((r) => { const o = {}; Object.keys(r).forEach((f) => { o[f] = f === 'krs' ? (r.krs || []).map((x) => x.name + ': ' + x.current + '/' + x.target + ' ' + (x.unit || '')).join('; ') : r[f]; }); return o; }); if (rows.length) X.utils.book_append_sheet(wb, X.utils.json_to_sheet(rows), n); });
    const out = X.write(wb, { type: 'array', bookType: 'xlsx' }); $('#xMsg').textContent = '';
    SC.download('Sidecar-CGO-' + SC.todayStr() + '.xlsx', new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); } catch (er) { $('#xMsg').textContent = er.message; } };
  $('#xIn').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; $('#xMsg').textContent = 'Reading ' + f.name + '…'; try { const X = await loadXLSX(); const wb = X.read(await f.arrayBuffer(), { cellDates: true }); const d = parseWorkbook(X, wb); const n = Object.values(d).reduce((s, l) => s + l.length, 0); $('#xMsg').textContent = 'Found ' + SC.plural(n, 'row') + ' to import.'; if (n) SC.confirm('Import ' + SC.plural(n, 'row') + '?', 'Rows with an existing ID are updated; new IDs are added.', 'Import', () => withProgress(d)); } catch (er) { $('#xMsg').textContent = 'Could not read that workbook: ' + er.message; } };
  $('#reset').onclick = () => SC.confirm('Reload the workbook template?', 'Checklist items, KPI rows, benchmarks and settings return to the original workbook values.', 'Reload template', () => { const t = store.fromTemplate(store.seed); withProgress({ items: t.items, kpis: t.kpis, bench: t.bench, nextactions: t.nextactions, align: t.align, config: t.config }); });
};
function withProgress(d) {
  SC.modal('<h2>Saving…</h2><div class="stackbar" style="margin-top:14px"><i id="pg" style="width:0%;background:var(--blue)"></i></div><p class="muted small" id="pgt" style="margin-top:8px"></p>');
  store.bulk(d, (n, t) => { const p = $('#pg'); if (p) { p.style.width = (n / t * 100) + '%'; $('#pgt').textContent = n + ' of ' + t; } }).then(() => { SC.closeModal(); SC.toast('Done.'); });
}
SC.withProgress = withProgress;
function parseWorkbook(X, wb) {
  const out = { items: [], evidence: [], recs: [], decisions: [], kpis: [] };
  const norm = (v) => v instanceof Date ? v.getFullYear() + '-' + SC.pad(v.getMonth() + 1) + '-' + SC.pad(v.getDate()) : (v == null ? '' : v);
  const grab = (name, col, need, extra) => { const ws = wb.Sheets[name]; if (!ws) return; const A = X.utils.sheet_to_json(ws, { header: 1, defval: '' });
    const hi = A.findIndex((r) => r.includes(need)); if (hi < 0) return; const H = A[hi];
    A.slice(hi + 1).forEach((r) => { const o = {}; XL[col].forEach(([h, k]) => { const i = H.indexOf(h); if (i >= 0) o[k] = norm(r[i]); }); if (extra) extra(o); if (!o.id && col !== 'kpis') return;
      const meaningful = Object.entries(o).some(([k, v]) => !['id', 'cat', 'reviewStatus', 'decision', 'status', 'verified', 'category', 'kpi', 'unit'].includes(k) && v !== '');
      if (col === 'items' || meaningful) out[col].push(o); }); };
  SC.CATS.forEach((c) => grab(c, 'items', 'Checklist Item', (o) => { o.cat = c; const ex = store.get('items', o.id); if (ex) Object.keys(ex).forEach((k) => { if (o[k] === undefined) o[k] = ex[k]; }); o.status = o.status || 'Not Started'; o.priority = o.priority || 'Medium'; }));
  grab('Weekly Data Input', 'evidence', 'Evidence ID', (o) => { o.reviewStatus = o.reviewStatus || 'Unreviewed'; });
  grab('AI Recommended Updates', 'recs', 'Recommendation ID', (o) => { o.decision = o.decision || 'Pending Review'; if (typeof o.confidence === 'number' && o.confidence <= 1) o.confidence = Math.round(o.confidence * 100); });
  grab('Decision & Approval Log', 'decisions', 'Decision ID');
  grab('Weekly KPI History', 'kpis', 'KPI Name', (o) => { const ex = store.data.kpis.find((k) => k.kpi === o.kpi && (k.week || '') === (o.week || '')); o.id = ex ? ex.id : 'K-x' + Math.random().toString(36).slice(2, 8); if (!o.status || o.status === 'Not Evaluated') o.status = 'Auto'; });
  out.kpis = out.kpis.filter((k) => k.kpi);
  return out;
}
})(window.SC);
