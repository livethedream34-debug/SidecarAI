/* Sidecar AI — Assign tasks to people, calendar reminders, and the My tasks page.
   An assignment never moves a record: a CFO task stays in the CFO plan and simply shows "Assigned to …". */
(function () {
'use strict';
const SC = window.SC; if (!SC || !SC.store) return;
const store = SC.store, esc = SC.esc, $ = SC.$, $$ = SC.$$;
const lc = (s) => String(s || '').trim().toLowerCase();
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const REM_KEY = 'sidecar-cgo-reminders';

/* ---------- record helpers ---------- */
const DATE_KEYS = ['targetDate', 'closeDate', 'startDate', 'dueDate', 'proposalDue', 'rfiDue', 'nextDate', 'reviewDate', 'expires', 'popEnd', 'awardDate', 'propDue', 'date'];
const TITLE_KEYS = ['item', 'title', 'name', 'q', 'summary', 'metric', 'dept', 'tool', 'ref'];
const ASSIGNABLE = ['items', 'roleitems', 'deals', 'positions', 'opps', 'contracts', 'compliance', 'risks', 'cadence', 'budgets', 'integrations', 'evidence', 'recs', 'decisions', 'kpis'];
const OPEN = { deals: 'editDeal', positions: 'editPosition', opps: 'editOpp', contracts: 'editContract', compliance: 'editComp', integrations: 'editIntegration', risks: 'editRisk', cadence: 'editCadence', budgets: 'editBudget', evidence: 'editEvidence', recs: 'editRec', decisions: 'editDecision', kpis: 'editKpi' };
const dateOf = (r) => { for (const k of DATE_KEYS) if (r && /^\d{4}-\d{2}-\d{2}$/.test(r[k] || '')) return r[k]; return ''; };
const titleOf = (r) => { for (const k of TITLE_KEYS) if (r && r[k]) return String(r[k]); return ''; };
const statusOf = (r) => r.status || r.stage || r.reviewStatus || r.decision || '';
const isDone = (r) => ['Complete', 'Closed', 'Not Applicable', 'Won', 'Lost', 'Approved', 'Rejected', 'Done'].includes(statusOf(r));
function secOf(col, r) { return SC.access && SC.access.secOf ? SC.access.secOf(col, r) : null; }
function secLabel(col, r) { const s = secOf(col, r); const R = (SC.ROUTES || []).find((x) => x.id === s); return R ? R.label : col; }
function openRec(col, id) { if (col === 'items' || col === 'roleitems') return SC.editItem(id); const f = SC[OPEN[col]]; if (f) f(id); }

/* ---------- who am I ---------- */
function me() {
  const A = SC.access, p = A && A.previewEntry && A.previewEntry();
  if (p) return { email: lc(p.email), name: p.name || '' };
  const a = A && A.actor ? A.actor() : {};
  return { email: lc(a.email), name: a.name || store.me || '' };
}
function isMine(r) {
  if (!r || !(r.assigneeEmail || r.assignee)) return false;
  const m = me();
  if (m.email && r.assigneeEmail) return lc(r.assigneeEmail) === m.email;
  return !!m.name && lc(r.assignee) === lc(m.name);
}
function byMe(r) {
  if (!r || !(r.assigneeEmail || r.assignee)) return false;
  const m = me();
  if (m.email && r.assignedByEmail) return lc(r.assignedByEmail) === m.email;
  return !!m.name && lc(r.assignedBy) === lc(m.name);
}
const roster = () => (store.data.team || []).filter((t) => t.email && t.active !== false);
const onRoster = (email) => roster().find((t) => lc(t.email) === lc(email));
function people() { // emails people can pick: the team roster first, then anyone already assigned
  const m = new Map(); roster().forEach((t) => m.set(lc(t.email), { email: t.email, name: t.name || '', title: t.title || '' }));
  ASSIGNABLE.forEach((c) => (store.data[c] || []).forEach((r) => { if (r.assigneeEmail && !m.has(lc(r.assigneeEmail))) m.set(lc(r.assigneeEmail), { email: r.assigneeEmail, name: r.assignee || '', title: '' }); }));
  return [...m.values()];
}
function all() { const out = []; ASSIGNABLE.forEach((c) => (store.data[c] || []).forEach((r) => { if (r.assigneeEmail || r.assignee) out.push({ col: c, r }); })); return out; }
SC.tasks = { isMine, byMe, all, dateOf, titleOf, me };

/* ---------- the "Assigned to" note shown in editors ---------- */
SC.assignNote = function (r) {
  if (!r || !(r.assigneeEmail || r.assignee)) return '';
  const when = r.assignedAt ? new Date(r.assignedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  return `<div class="assign-note">${SC.icon('team')}<span><b>Assigned to ${esc(r.assignee || r.assigneeEmail)}</b>${r.assignee && r.assigneeEmail ? ' · ' + esc(r.assigneeEmail) : ''}${r.assignedBy ? ' · by ' + esc(r.assignedBy) : ''}${when ? ' on ' + esc(when) : ''}${r.assignNote ? `<br><span class="muted">“${esc(r.assignNote)}”</span>` : ''}</span></div>`;
};
SC.assignChip = (r) => (r && (r.assignee || r.assigneeEmail)) ? `<span class="assign-chip" title="Assigned to ${esc(r.assigneeEmail || r.assignee)}">→ ${esc(r.assignee || r.assigneeEmail)}</span>` : '';
const canAssign = (col, r) => !SC.access || !SC.access.mayWrite || SC.access.mayWrite(col, r);

/* ---------- Assign dialog ---------- */
SC.assign = function (col, id) {
  const r = store.get(col, id); if (!r) return;
  if (!canAssign(col, r)) { SC.toast('You have view-only access here, so you can’t assign this.'); return; }
  const P = people(), t = titleOf(r), sec = secLabel(col, r);
  SC.modal(`<h2>Assign ${esc(r.id)}</h2>
  <p class="muted" style="margin-bottom:12px">${esc(t)} <span class="badge plain">${esc(sec)}</span><br><span class="small">It stays in ${esc(sec)}${r.owner ? ', owned by ' + esc(r.owner) : ''}. The person you assign sees it on <b>My tasks</b>.</span></p>
  <div class="field"><label for="asEmail">Email address</label><div><input type="email" id="asEmail" list="asPeople" placeholder="name@company.com" value="${esc(r.assigneeEmail || '')}" autocomplete="off"><datalist id="asPeople">${P.map((p) => `<option value="${esc(p.email)}">${esc(p.name + (p.title ? ' · ' + p.title : ''))}</option>`).join('')}</datalist></div><p class="help">The person doing the work — a bookkeeper, analyst or anyone in the business.</p></div>
  <div class="field"><label for="asName">Name</label><div><input type="text" id="asName" placeholder="Filled in from Team &amp; access when it can be" value="${esc(r.assignee || '')}"></div><p class="help">How their name shows on the task.</p></div>
  <div class="field"><label for="asNote">Note</label><div><textarea id="asNote" rows="2" placeholder="What you need and by when">${esc(r.assignNote || '')}</textarea></div><p class="help">Optional. Shown on the task and in the message.</p></div>
  <p class="small" id="asHint" style="min-height:18px;margin:4px 0 0"></p>
  <div class="row" style="margin-top:14px">${r.assigneeEmail || r.assignee ? '<button class="btn ghost danger" id="asClear">Unassign</button>' : ''}<span class="spacer"></span><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="asGo">Assign</button></div>`, (m) => {
    const em = $('#asEmail', m), nm = $('#asName', m), hint = $('#asHint', m);
    let typedName = !!r.assignee;
    nm.addEventListener('input', () => { typedName = !!nm.value.trim(); });
    const check = () => {
      const v = em.value.trim(), t2 = onRoster(v);
      if (t2 && (!typedName || !nm.value.trim())) { nm.value = t2.name || ''; typedName = false; }
      if (!v) hint.innerHTML = '';
      else if (!EMAIL.test(v)) hint.innerHTML = '<span class="muted">Type a full email address.</span>';
      else if (t2) hint.innerHTML = `<span class="ok-text">${esc(t2.name || v)} is on Team &amp; access${t2.role === 'Admin' ? ' as an Administrator' : ''}.</span>`;
      else hint.innerHTML = store.mode === 'db' ? `<span class="warn-text">${esc(v)} isn’t on Team &amp; access yet. They’ll need to be added before they can open this workspace${SC.access && SC.access.isAdmin && SC.access.isAdmin() ? ' — <a href="#team" data-close>add them</a>' : '; ask an Administrator'}.</span>` : '<span class="muted">Saved on the task. Share the message below so they know.</span>';
    };
    em.addEventListener('input', check); em.addEventListener('change', check); check(); setTimeout(() => em.focus(), 30);
    $('#asGo', m).onclick = () => {
      const v = em.value.trim(); if (!EMAIL.test(v)) { hint.innerHTML = '<span class="warn-text">Enter a valid email address.</span>'; em.focus(); return; }
      const cur = store.get(col, id) || r; const a = SC.access && SC.access.actor ? SC.access.actor() : { name: store.me, email: '' };
      const rec = Object.assign({}, cur, { assigneeEmail: v, assignee: nm.value.trim() || (onRoster(v) || {}).name || v.split('@')[0], assignNote: $('#asNote', m).value.trim(), assignedBy: a.name || store.me || '', assignedByEmail: a.email || '', assignedAt: SC.nowISO() });
      SC.closeModal(); SC.saveUndo(col, rec, rec.id + ' assigned to ' + rec.assignee + '.');
      notify(col, rec);
    };
    const cl = $('#asClear', m); if (cl) cl.onclick = () => { const cur = Object.assign({}, store.get(col, id) || r); ['assigneeEmail', 'assignee', 'assignNote', 'assignedBy', 'assignedByEmail', 'assignedAt'].forEach((k) => { cur[k] = ''; }); SC.closeModal(); SC.saveUndo(col, cur, cur.id + ' unassigned.'); };
  });
};
function message(col, r) {
  const d = dateOf(r), from = r.assignedBy || 'A teammate';
  const subject = 'Task for you: ' + r.id + ' · ' + titleOf(r);
  const body = `Hi ${r.assignee || ''},\n\n${from} assigned you a task in Sidecar AI.\n\n${r.id} · ${titleOf(r)}\nSection: ${secLabel(col, r)}${r.owner ? ' (owner: ' + r.owner + ')' : ''}\n${d ? 'Due: ' + SC.fmtDate(d) + '\n' : ''}${statusOf(r) ? 'Status: ' + statusOf(r) + '\n' : ''}${r.assignNote ? '\nNote: ' + r.assignNote + '\n' : ''}\nOpen Sidecar AI and go to My tasks to update it or set a reminder.\n\nThanks,\n${from}`;
  return { subject, body };
}
function notify(col, r) {
  const msg = message(col, r);
  const ol = SC.mcpAvailable ? SC.mcpAvailable('Microsoft 365') : !!SC.mcpCall;
  SC.modal(`<h2>Let ${esc(r.assignee)} know</h2><p class="muted" style="margin-bottom:10px">${esc(r.id)} now shows <b>Assigned to ${esc(r.assignee)}</b>. Send them a heads-up — nothing is sent for you.</p>
  <textarea id="nfBody" rows="9" style="font-size:13px">${esc(msg.body)}</textarea>
  <p class="small muted" id="nfOut" style="min-height:18px;margin-top:6px"></p>
  <div class="row" style="margin-top:10px"><button class="btn ghost" data-close>Done</button><span class="spacer"></span><button class="btn" id="nfCopy">${SC.icon('copy')}Copy message</button>${ol ? `<button class="btn primary" id="nfOl">${SC.icon('out')}Create Outlook draft</button>` : ''}</div>`, (m) => {
    $('#nfCopy', m).onclick = () => SC.copy('Subject: ' + msg.subject + '\n\n' + $('#nfBody', m).value, 'Message');
    const b = $('#nfOl', m); if (b) b.onclick = async () => {
      const out = $('#nfOut', m); out.textContent = 'Creating draft…'; b.disabled = true;
      try {
        const html = $('#nfBody', m).value.split(/\n{2,}/).map((p) => '<p>' + p.split('\n').map(esc).join('<br>') + '</p>').join('');
        const p = await SC.mcpCall('Microsoft 365', 'outlook_create_draft', { to: [r.assigneeEmail], subject: msg.subject, body: html, bodyType: 'html' });
        const url = SC.safeUrl && SC.safeUrl(p && (p.webLink || p.web_link || (p.data && p.data.webLink)));
        out.innerHTML = 'Draft saved in your Outlook Drafts — review it and send when ready. ' + (url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Open draft</a>` : '');
      } catch (e) { b.disabled = false; out.textContent = 'Couldn’t create the draft (' + ((e && e.message) || 'Outlook not connected') + '). Copy the message instead.'; }
    };
  });
}

/* ---------- Reminder dialog ---------- */
const pad = (n) => String(n).padStart(2, '0');
const stamp = (date, time) => date.replace(/-/g, '') + 'T' + time.replace(':', '') + '00';
function addMin(date, time, mins) { const [y, mo, d] = date.split('-').map(Number), [h, mi] = time.split(':').map(Number); const x = new Date(y, mo - 1, d, h, mi + mins); return { date: x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()), time: pad(x.getHours()) + ':' + pad(x.getMinutes()) }; }
function icsText(o) {
  const e = (s) => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const end = addMin(o.date, o.time, o.dur);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sidecar AI//CGO//EN', 'BEGIN:VEVENT', 'UID:' + o.uid + '-' + Date.now().toString(36) + '@sidecar-cgo', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART:' + stamp(o.date, o.time), 'DTEND:' + stamp(end.date, end.time), 'SUMMARY:' + e(o.subject), 'DESCRIPTION:' + e(o.body), o.location ? 'LOCATION:' + e(o.location) : '',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(o.subject), 'TRIGGER:-PT' + Math.max(0, o.before) + 'M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
}
function outlookUrl(o) { const end = addMin(o.date, o.time, o.dur); return 'https://outlook.office.com/calendar/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&allday=false&subject=' + encodeURIComponent(o.subject) + '&startdt=' + encodeURIComponent(o.date + 'T' + o.time + ':00') + '&enddt=' + encodeURIComponent(end.date + 'T' + end.time + ':00') + '&body=' + encodeURIComponent(o.body + '\n\nReminder: ' + o.before + ' minutes before.') + (o.location ? '&location=' + encodeURIComponent(o.location) : ''); }
function googleUrl(o) { const end = addMin(o.date, o.time, o.dur); return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(o.subject) + '&dates=' + stamp(o.date, o.time) + '/' + stamp(end.date, end.time) + '&details=' + encodeURIComponent(o.body + '\n\nReminder: ' + o.before + ' minutes before.') + (o.location ? '&location=' + encodeURIComponent(o.location) : ''); }
function myReminders() { try { return JSON.parse(localStorage.getItem(REM_KEY) || '[]'); } catch (e) { return []; } }
function keepReminder(x) { try { const L = myReminders().filter((y) => !(y.key === x.key && y.date === x.date && y.time === x.time)); L.push(x); L.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); localStorage.setItem(REM_KEY, JSON.stringify(L.slice(-200))); } catch (e) { /* storage off */ } }
function dropReminder(i) { try { const L = myReminders(); L.splice(i, 1); localStorage.setItem(REM_KEY, JSON.stringify(L)); } catch (e) { /* ignore */ } }

/* opts: { subject, body, date, uid, key, col, id } */
SC.reminder = function (opts) {
  const cal = store.cal ? store.cal() : {}, prefix = (store.cfg().calPrefix || 'Sidecar');
  const o = Object.assign({ subject: prefix + ': ' + (opts.title || 'Reminder'), body: '', date: '', uid: 'rem' }, opts);
  const tomorrow = SC.addDays(SC.todayStr(), 1);
  const startDate = o.date && o.date >= SC.todayStr() ? o.date : (o.date ? SC.todayStr() : tomorrow);
  const befores = [[0, 'At the time'], [5, '5 minutes before'], [15, '15 minutes before'], [30, '30 minutes before'], [60, '1 hour before'], [120, '2 hours before'], [1440, '1 day before'], [2880, '2 days before'], [10080, '1 week before']];
  const defB = +cal.reminder || 30;
  SC.modal(`<h2>${SC.icon('bell')} Set a reminder</h2><p class="muted" style="margin-bottom:12px">Adds an event to <b>your</b> calendar, with an alert. ${o.date && o.date < SC.todayStr() ? '<span class="warn-text">The due date (' + esc(SC.fmtShort(o.date)) + ') has passed, so today is suggested.</span>' : o.date ? 'Due ' + esc(SC.fmtDate(o.date)) + '.' : 'No due date yet, so tomorrow is suggested.'}</p>
  <div class="field"><label for="rmSub">What</label><div><input type="text" id="rmSub" value="${esc(o.subject)}"></div><p class="help">The calendar event’s title.</p></div>
  <div class="rm-grid">
    <div class="field"><label for="rmDate">Date</label><div><input type="date" id="rmDate" value="${esc(startDate)}"></div></div>
    <div class="field"><label for="rmTime">Time</label><div><input type="time" id="rmTime" value="${esc(cal.start || '09:00')}"></div></div>
    <div class="field"><label for="rmDur">Length</label><div><select id="rmDur">${[[15, '15 min'], [30, '30 min'], [45, '45 min'], [60, '1 hour']].map(([v, t]) => `<option value="${v}" ${v === 30 ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
    <div class="field"><label for="rmBefore">Alert</label><div><select id="rmBefore">${befores.map(([v, t]) => `<option value="${v}" ${v === defB ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
  </div>
  <p class="small muted" style="margin:6px 0 10px">Pick your calendar. Outlook and Google open a ready-to-save event in a new tab; the .ics file works with Apple Calendar, Outlook desktop and most others, and carries the alert you chose.</p>
  <div class="rm-btns"><a class="btn" id="rmOl" target="_blank" rel="noopener">${SC.icon('out')}Outlook</a><a class="btn" id="rmGo" target="_blank" rel="noopener">${SC.icon('cal')}Google Calendar</a><button class="btn" id="rmIcs">Download .ics</button></div>
  <div class="row" style="margin-top:14px"><span class="small muted">Your reminders are also listed on <a href="#mytasks" data-close>My tasks</a>.</span><span class="spacer"></span><button class="btn ghost" data-close>Close</button></div>`, (m) => {
    const read = () => ({ subject: $('#rmSub', m).value.trim() || o.subject, body: o.body, date: $('#rmDate', m).value || startDate, time: $('#rmTime', m).value || '09:00', dur: +$('#rmDur', m).value || 30, before: +$('#rmBefore', m).value, location: cal.location || '', uid: o.uid });
    const sync = () => { const x = read(); $('#rmOl', m).href = outlookUrl(x); $('#rmGo', m).href = googleUrl(x); };
    $$('input,select', m).forEach((x) => { x.addEventListener('input', sync); x.addEventListener('change', sync); }); sync();
    const keep = (how) => { const x = read(); keepReminder({ key: o.key || '', col: o.col || '', id: o.id || '', subject: x.subject, date: x.date, time: x.time, before: x.before, how, at: SC.nowISO() }); SC.toast('Reminder for ' + SC.fmtShort(x.date) + ' at ' + x.time + ' — save it in ' + how + '.'); };
    $('#rmOl', m).addEventListener('click', () => keep('Outlook'));
    $('#rmGo', m).addEventListener('click', () => keep('Google Calendar'));
    $('#rmIcs', m).onclick = () => { const x = read(); SC.download((o.id || 'reminder') + '-' + x.date + '.ics', icsText(x), 'text/calendar'); keep('your calendar app'); };
  });
};
SC.remindRec = function (col, id) {
  const r = store.get(col, id); if (!r) return;
  const body = (col === 'items' || col === 'roleitems') && SC.itemBody ? SC.itemBody(r) : [titleOf(r), 'Section: ' + secLabel(col, r), r.owner ? 'Owner: ' + r.owner : '', r.assignee ? 'Assigned to: ' + r.assignee : '', statusOf(r) ? 'Status: ' + statusOf(r) : '', r.nextAction ? 'Next action: ' + r.nextAction : ''].filter(Boolean).join('\n');
  SC.reminder({ title: r.id + ' · ' + titleOf(r), body: body + '\nSource: Sidecar AI', date: dateOf(r), uid: r.id, key: col + '/' + r.id, col, id: r.id });
};

/* ---------- buttons inside every generic editor ---------- */
SC.taskFoot = (col, r) => (ASSIGNABLE.includes(col) && r && r.id ? `${canAssign(col, r) ? `<button class="btn" data-assign-ed>${SC.icon('team')}Assign</button>` : ''}<button class="btn" data-remind-ed>${SC.icon('bell')}Reminder</button>` : '');
SC.taskMount = function (d, col, id, getDraft) {
  const a = $('[data-assign-ed]', d); if (a) a.onclick = () => { SC.closeDrawer(); SC.assign(col, id); };
  const b = $('[data-remind-ed]', d); if (b) b.onclick = () => { const cur = store.get(col, id); if (cur && getDraft) { const dr = getDraft(); if (dr && dateOf(dr) && dateOf(dr) !== dateOf(cur)) { const tmp = Object.assign({}, cur, dr); const body = titleOf(tmp); return SC.reminder({ title: tmp.id + ' · ' + titleOf(tmp), body, date: dateOf(tmp), uid: tmp.id, key: col + '/' + tmp.id, col, id: tmp.id }); } } SC.remindRec(col, id); };
};
/* delegated row buttons: <button data-assign="col/id"> and <button data-remind="col/id"> anywhere in the page */
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-assign]'), b = e.target.closest('[data-remind]');
  const t = a || b; if (!t || !document.getElementById('view').contains(t)) return;
  e.preventDefault(); e.stopPropagation();
  const [col, ...rest] = (t.dataset.assign || t.dataset.remind).split('/'); const id = rest.join('/');
  if (a) SC.assign(col, id); else SC.remindRec(col, id);
}, true);
SC.rowTaskBtns = (col, r) => `<span class="row-acts">${canAssign(col, r) ? `<button class="btn sm ghost" data-assign="${esc(col + '/' + r.id)}" title="Assign to someone by email">${SC.icon('team')}Assign</button>` : ''}<button class="btn sm ghost" data-remind="${esc(col + '/' + r.id)}" title="Add a reminder to your calendar">${SC.icon('bell')}Remind</button></span>`;

/* ---------- My tasks page ---------- */
const ui = { tab: 'mine', showDone: false };
SC.views.mytasks = function (el) {
  const A = all(), mine = A.filter((x) => isMine(x.r)), mineBy = A.filter((x) => byMe(x.r));
  const admin = SC.access && SC.access.isAdmin && SC.access.isAdmin();
  const open = (L) => L.filter((x) => !isDone(x.r));
  const od = open(mine).filter((x) => dateOf(x.r) && dateOf(x.r) < SC.todayStr()).length;
  const wk = open(mine).filter((x) => { const d = dateOf(x.r); return d && d >= SC.todayStr() && d <= SC.addDays(SC.todayStr(), 7); }).length;
  const src = ui.tab === 'mine' ? mine : ui.tab === 'by' ? mineBy : A;
  const L = (ui.showDone ? src : open(src)).slice().sort((a, b) => (dateOf(a.r) || '9999').localeCompare(dateOf(b.r) || '9999'));
  const m = me(), R = myReminders();
  el.innerHTML = `<div class="tiles" style="margin-bottom:16px">
    <div class="tile"><span class="lab">Assigned to me</span><span class="num">${open(mine).length}</span><span class="sub">open tasks</span></div>
    <div class="tile ${od ? 'hot' : ''}"><span class="lab">Overdue</span><span class="num">${od}</span><span class="sub">of mine</span></div>
    <div class="tile"><span class="lab">Due in 7 days</span><span class="num">${wk}</span><span class="sub">of mine</span></div>
    <div class="tile"><span class="lab">I assigned</span><span class="num">${open(mineBy).length}</span><span class="sub">still open</span></div></div>
  <div class="card"><div class="toolbar"><div class="seg" role="group" aria-label="Which tasks"><button data-tab="mine" class="${ui.tab === 'mine' ? 'on' : ''}">Assigned to me</button><button data-tab="by" class="${ui.tab === 'by' ? 'on' : ''}">Assigned by me</button>${admin ? `<button data-tab="all" class="${ui.tab === 'all' ? 'on' : ''}">Everyone</button>` : ''}</div>
    <label class="chk small"><input type="checkbox" id="mtDone" ${ui.showDone ? 'checked' : ''} data-keep> Show completed</label><span class="spacer"></span></div>
  ${!m.email && !m.name ? '<p class="muted small">Add your name on the Data page so tasks assigned to you can be matched.</p>' : ''}
  ${L.length ? `<div class="tbl-wrap"><table class="stack"><thead><tr><th>Task</th><th>Section</th><th>${ui.tab === 'by' ? 'Assigned to' : ui.tab === 'all' ? 'Assigned to / by' : 'Assigned by'}</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>${L.map(({ col, r }) => { const d = dateOf(r), late = d && d < SC.todayStr() && !isDone(r);
    const who = ui.tab === 'by' ? esc(r.assignee || r.assigneeEmail) : ui.tab === 'all' ? esc(r.assignee || r.assigneeEmail) + '<div class="t2">by ' + esc(r.assignedBy || '—') + '</div>' : esc(r.assignedBy || '—');
    const st = (col === 'items' || col === 'roleitems') ? `<select class="inline" data-mts="${esc(col + '/' + r.id)}" aria-label="Status of ${esc(r.id)}" data-keep>${SC.STATUSES.map((s) => `<option ${s === r.status ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>` : (statusOf(r) ? `<span class="badge plain">${esc(statusOf(r))}</span>` : '—');
    return `<tr class="click" data-mt="${esc(col + '/' + r.id)}"><td><div class="t1">${esc(r.id)} · ${esc(titleOf(r))}</div>${r.assignNote ? `<div class="t2">“${esc(r.assignNote)}”</div>` : ''}</td><td>${esc(secLabel(col, r))}${r.owner ? `<div class="t2">Owner: ${esc(r.owner)}</div>` : ''}</td><td>${who}</td><td class="nowrap">${d ? `<span class="${late ? 'bad-text' : ''}">${esc(SC.fmtShort(d))}</span>` : '<span class="muted">—</span>'}</td><td>${st}</td><td class="nowrap"><button class="btn sm ghost" data-remind="${esc(col + '/' + r.id)}">${SC.icon('bell')}Remind</button></td></tr>`; }).join('')}</tbody></table></div>`
    : `<div class="empty"><h3>${ui.tab === 'mine' ? 'Nothing assigned to you' : ui.tab === 'by' ? 'You haven’t assigned anything yet' : 'No assignments yet'}</h3><p>${ui.tab === 'mine' ? 'When someone assigns you a task, it shows up here.' : 'Open any task — for example on the CFO plan — and press <b>Assign</b>. Enter the person’s email; the task stays in its section and shows who it’s assigned to.'}</p></div>`}</div>
  <div class="card" style="margin-top:16px"><div class="row"><h3 style="margin:0">${SC.icon('bell')} My reminders</h3><span class="spacer"></span><span class="small muted">Kept in this browser</span></div>
  ${R.length ? `<div class="tbl-wrap"><table class="stack" style="margin-top:8px"><thead><tr><th>Reminder</th><th>When</th><th>Alert</th><th>Saved to</th><th></th></tr></thead><tbody>${R.map((x, i) => `<tr><td>${esc(x.subject)}</td><td class="nowrap ${x.date < SC.todayStr() ? 'muted' : ''}">${esc(SC.fmtShort(x.date))} · ${esc(x.time)}</td><td>${x.before ? esc(x.before >= 1440 ? (x.before / 1440) + ' day(s)' : x.before >= 60 ? (x.before / 60) + ' hour(s)' : x.before + ' min') + ' before' : 'At the time'}</td><td>${esc(x.how || '')}</td><td class="nowrap">${x.col && x.id && store.get(x.col, x.id) ? `<button class="btn sm ghost" data-mtopen="${esc(x.col + '/' + x.id)}">Open</button>` : ''}<button class="btn sm ghost" data-rmdel="${i}" aria-label="Remove from this list">Remove</button></td></tr>`).join('')}</tbody></table></div><p class="small muted" style="margin-top:6px">Removing a reminder here doesn’t delete the event from your calendar.</p>`
    : '<p class="muted small" style="margin-top:8px">Press <b>Remind</b> on any task, or <b>Reminder</b> inside an editor, to add it to Outlook, Google Calendar or any calendar app.</p>'}</div>`;
  $$('[data-tab]', el).forEach((b) => b.onclick = () => { ui.tab = b.dataset.tab; SC.render(); });
  $('#mtDone', el).onchange = (e) => { ui.showDone = e.target.checked; SC.render(); };
  el.addEventListener('change', (e) => { const s = e.target.closest('select[data-mts]'); if (!s) return; const [col, ...id] = s.dataset.mts.split('/'); const it = store.get(col, id.join('/')); if (it) SC.saveUndo(col, Object.assign({}, it, { status: s.value, lastUpdated: SC.todayStr() }), it.id + ' → ' + s.value); });
  el.addEventListener('click', (e) => {
    const del = e.target.closest('[data-rmdel]'); if (del) { dropReminder(+del.dataset.rmdel); SC.render(); return; }
    const op = e.target.closest('[data-mtopen]'); if (op) { const [c, ...i] = op.dataset.mtopen.split('/'); openRec(c, i.join('/')); return; }
    if (e.target.closest('select,a,button,input,label')) return;
    const r = e.target.closest('[data-mt]'); if (r) { const [c, ...i] = r.dataset.mt.split('/'); openRec(c, i.join('/')); }
  });
};
SC.myTaskCount = () => all().filter((x) => isMine(x.r) && !isDone(x.r)).length;
})();
