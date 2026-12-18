/* GovCon: capture pipeline (opportunities), active contracts, compliance & registrations, 3D capture view */
(function (SC) {
'use strict';
const { esc, $, $$, badge, opts, store } = SC;
const V = SC.views;
const link = (u, t) => { const s = SC.safeUrl(u); return s ? `<a href="${esc(s)}" target="_blank" rel="noopener">${esc(t || 'Open')}</a>` : ''; };
const REC_COLOR = { Bid: '#3ddc97', 'Bid review': '#ffb020', 'No-bid': '#ff4d6a', 'Not scored': '#6b7c96' };

/* ================= OPPORTUNITIES ================= */
const BW = (what) => `<div class="bw-note">${SC.icon('flag')}<span><b>BrassWolf AI is your primary platform for federal, state and local contracting.</b> Do the capture work there. ${what}</span></div>`;
V.opportunities = function (el) {
  const d = store.data, ui = SC.ui, f = ui.oppF = ui.oppF || { stage: '', open: '1' };
  const all = d.opps.map((o) => Object.assign({}, o, { _c: SC.oppCalc(o) }));
  const rows = all.filter((o) => (!f.stage || o.stage === f.stage) && (f.open !== '1' || o._c.open)).sort((a, b) => b._c.weighted - a._c.weighted);
  const open = all.filter((o) => o._c.open), tv = open.reduce((a, o) => a + o._c.value, 0), tw = open.reduce((a, o) => a + o._c.weighted, 0);
  const won = all.filter((o) => o.stage === 'Awarded').length, lost = all.filter((o) => o.stage === 'Lost').length;
  const fy = (() => { const now = new Date(); const y = now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear(); return { y, end: new Date(y, 8, 30) }; })();
  const q4 = Math.round((fy.end - new Date()) / 864e5);
  SC.page(el, { key: 'opps', title: 'Capture pipeline', addLabel: 'Add opportunity', rows,
    hint: 'Federal, state and commercial pursuits with stage, Pwin and a bid/no-bid gate. Pursuits are worked in BrassWolf AI; keep the ones leadership tracks here, or import an export on the Integrations page.',
    actions: `<select id="oppStage" aria-label="Filter by stage">${opts(SC.OPP_STAGES, f.stage, 'All stages')}</select><label class="small row" style="gap:6px"><input type="checkbox" id="oppOpen" ${f.open === '1' ? 'checked' : ''}> Open only</label><a class="btn" href="https://sam.gov/search/?index=opp&sort=-modifiedDate&page=1&pageSize=25&sfm%5BsimpleSearch%5D%5BkeywordRadio%5D=ALL&sfm%5Bstatus%5D%5Bis_active%5D=true" target="_blank" rel="noopener">Search SAM.gov</a><a class="btn" href="#integrations">Import</a>`,
    top: BW('This page is the leadership view of the pipeline: stage, Pwin, weighted value and bid/no-bid gates.') + `<div class="tiles" style="margin-bottom:16px"><div class="tile"><span class="lab">Open pipeline</span><span class="num">${SC.money(tv, 1)}</span><span class="sub">${SC.plural(open.length, 'pursuit')}</span></div><div class="tile good"><span class="lab">Weighted (value × Pwin)</span><span class="num">${SC.money(tw, 1)}</span></div>
      <div class="tile"><span class="lab">Win rate</span><span class="num">${won + lost ? Math.round(won / (won + lost) * 100) + '%' : '—'}</span><span class="sub">${won} won · ${lost} lost</span></div><div class="tile ${open.some((o) => o._c.next && SC.daysUntil(o._c.next[1]) <= 14) ? 'hot' : ''}"><span class="lab">Deadlines ≤ 14 days</span><span class="num">${open.filter((o) => o._c.next && SC.daysUntil(o._c.next[1]) <= 14).length}</span></div>
      <div class="tile ${q4 <= 120 && q4 > 0 ? 'hot' : ''}"><span class="lab">Days to federal FY end</span><span class="num">${q4}</span><span class="sub">Sep 30, FY${fy.y} · Q4 spending surge</span></div></div>
      <div class="grid" style="margin-bottom:16px"><div class="card c7"><div class="card-h"><h2>3D capture landscape</h2><p class="hint">Each pillar is a pursuit: lane = stage, height = value, colour = gate recommendation. Drag to orbit, click a pillar to open it.</p></div><div class="fig3d" id="opp3d" style="height:340px"></div></div>
      <div class="card c5"><div class="card-h"><h2>Weighted by stage</h2></div>${SC.charts.hbars(SC.OPP_OPEN.map((s) => ({ label: s, v: open.filter((o) => o.stage === s).reduce((a, o) => a + o._c.weighted, 0), color: '#1fa3ff' })), (v) => SC.money(v, 1))}
        <div class="card-h" style="margin-top:16px"><h2>By set-aside</h2></div>${SC.charts.hbars([...new Set(open.map((o) => o.setAside || 'Unspecified'))].map((s) => ({ label: s, v: open.filter((o) => (o.setAside || 'Unspecified') === s).reduce((a, o) => a + o._c.value, 0), color: '#ff8a1f' })), (v) => SC.money(v, 1))}</div></div>`,
    emptyTitle: 'No opportunities yet', emptyText: 'Add a pursuit, pull open deals from Pipedrive, or import a SAM.gov / GovWin / CRM export.',
    cols: [{ h: 'ID', v: (r) => `<b>${esc(r.id)}</b>` }, { h: 'Opportunity', v: (r) => `<div class="t1">${esc(r.name)}</div><div class="t2">${esc(r.agency || '')}${r.solicitation ? ' · ' + esc(r.solicitation) : ''} ${link(r.url, 'link')}</div>` },
      { h: 'Set-aside / vehicle', v: (r) => `<div class="small">${esc(r.setAside || '—')}</div><div class="t2">${esc(r.vehicle || '')}${r.ctype ? ' · ' + esc(r.ctype) : ''}</div>` }, { h: 'Stage', v: (r) => badge(r.stage) },
      { h: 'Value', cls: 'num', v: (r) => SC.money(r._c.value, 1) }, { h: 'Pwin', cls: 'num', v: (r) => Math.round(r._c.p * 100) + '%' }, { h: 'Weighted', cls: 'num', v: (r) => SC.money(r._c.weighted, 1) },
      { h: 'Gate', v: (r) => badge(r._c.rec) + (r._c.gate != null ? ` <span class="small muted">${Math.round(r._c.gate * 100)}%</span>` : '') }, { h: 'Next deadline', v: (r) => r._c.next ? `<span class="small">${esc(r._c.next[0])}</span><div class="t2 ${SC.daysUntil(r._c.next[1]) <= 14 ? 'hot-t' : ''}">${esc(SC.fmtDate(r._c.next[1]))}</div>` : '—' }, { h: 'Capture', v: (r) => esc(r.owner || '—') }],
    edit: SC.editOpp,
    mount(e2) {
      $('#oppStage', e2).onchange = (e) => { f.stage = e.target.value; SC.render(); };
      $('#oppOpen', e2).onchange = (e) => { f.open = e.target.checked ? '1' : ''; SC.render(); };
      const box = $('#opp3d', e2); if (box && SC.three && SC.three.mount) capture3d(box, open);
    } });
};
function capture3d(el, open) {
  const max = Math.max(1, ...open.map((o) => o._c.value));
  return SC.three.mount(el, (c) => {
    const { THREE, scene } = c; c.grid(40, 20);
    SC.OPP_OPEN.forEach((s, si) => {
      const x = (si - 2) * 7; const L = open.filter((o) => o.stage === s);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.2, 22), c.mat(0x0d1a2e, { metalness: 0.8, roughness: 0.4 })); plate.position.set(x, 0.1, 0); scene.add(plate);
      c.label(s, x, 0.3, 12.5, 'big');
      L.forEach((o, i) => {
        const h = 0.6 + (o._c.value / max) * 12, z = -9 + (i % 6) * 3.4, dx = Math.floor(i / 6) * 1.6 - 0.8 * Math.min(1, Math.floor(L.length / 6));
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, h, 24), c.mat(new THREE.Color(REC_COLOR[o._c.rec]), { transparent: true, opacity: 0.55 }));
        m.position.set(x + dx, h / 2 + 0.2, z); scene.add(m);
        const wh = Math.max(0.15, h * o._c.p);
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, wh, 20), c.mat(new THREE.Color('#1fa3ff')));
        w.position.set(x + dx, wh / 2 + 0.2, z); scene.add(w);
        const info = { title: o.name, lines: [(o.agency || '') + (o.setAside ? ' · ' + o.setAside : ''), SC.money(o._c.value, 1) + ' · Pwin ' + Math.round(o._c.p * 100) + '% · weighted ' + SC.money(o._c.weighted, 1), 'Gate: ' + o._c.rec, 'Click to open'], onClick: () => SC.editOpp(o.id) };
        c.pick(m, info); c.pick(w, info);
      });
    });
  }, { view: { theta: 0.5, phi: 1.05, radius: 42, target: [0, 3, 0] } });
}
SC.editOpp = (id) => SC.editor({ id, col: 'opps', defs: SC.FIELDS.opp, newTitle: 'New opportunity', sub: 'Capture pipeline', titleOf: (r) => r.name,
  intro: 'Score the six gate criteria before spending on a proposal. Blank Pwin uses the stage default.',
  blank: () => ({ id: store.nextId('opps', 'OP', 3), name: '', agency: '', solicitation: '', url: '', naics: (store.company().naics || '').split(',')[0].trim(), psc: '', setAside: 'Total Small Business', vehicle: 'Open market', ctype: 'FFP', role: 'Prime', stage: 'Identified', value: '', pwin: '', owner: store.me || '', partners: '', contact: '', rfiDue: '', proposalDue: '', awardDate: '', notes: '' }),
  calc: (r, k) => { const c = SC.oppCalc(r); return k === '_gate' ? (c.gate == null ? 'Score the criteria above' : Math.round(c.gate * 100) + '% — ' + c.rec) : SC.money(c.weighted) + ' (' + Math.round(c.p * 100) + '% of ' + SC.money(c.value) + ')'; },
  extraFoot: () => '<button class="btn" data-award>Mark awarded → contract</button><button class="btn accent" data-ask>Ask Copilot</button>',
  validate: (r) => r.name ? true : (SC.toast('Name the opportunity first.'), false),
  mountFoot: (d, read) => {
    $('[data-ask]', d).onclick = () => { const r = read(); SC.openCopilot('Help me with the capture strategy for opportunity ' + r.id + ' (“' + r.name + '”, ' + (r.agency || 'agency not set') + ', ' + (r.setAside || '') + ', stage ' + r.stage + '). Assess the bid/no-bid gate, suggest win themes, teaming moves and the next three capture actions.'); };
    $('[data-award]', d).onclick = () => { const r = Object.assign(read(), { stage: 'Awarded' }); if (!r.name) { SC.toast('Name the opportunity first.'); return; } store.save('opps', r);
      const k = { id: store.nextId('contracts', 'CT', 3), name: r.name, number: r.solicitation || '', agency: r.agency, ctype: r.ctype, role: r.role, ceiling: r.value, funded: '', invoiced: 0, popStart: SC.todayStr(), popEnd: SC.addDays(SC.todayStr(), 365), options: '', cpars: 'Not yet rated', status: 'Active', owner: r.owner, notes: 'Created from ' + r.id + '.' };
      store.save('contracts', k); SC.closeDrawer(); SC.toast(r.id + ' awarded — contract ' + k.id + ' created.'); setTimeout(() => SC.editContract(k.id), 300); };
  } });

/* ================= CONTRACTS ================= */
V.contracts = function (el) {
  const rows = store.data.contracts.map((c) => Object.assign({}, c, { _c: SC.contractCalc(c) }));
  const act = rows.filter((r) => r.status === 'Active' || r.status === 'Option pending');
  const backlog = act.reduce((a, r) => a + Math.max(0, r._c.ceil - r._c.inv), 0), funded = act.reduce((a, r) => a + r._c.remaining, 0);
  SC.page(el, { key: 'contracts', title: 'Active contracts & backlog', addLabel: 'Add contract', rows,
    hint: 'Ceiling, funding, invoicing and period of performance for every contract or task order. Contracts ending within 120 days are flagged for option or recompete planning.',
    top: BW('This page is the leadership view of contracts: backlog, burn and period of performance.') + `<div class="tiles" style="margin-bottom:16px"><div class="tile"><span class="lab">Active contracts</span><span class="num">${act.length}</span></div><div class="tile good"><span class="lab">Total backlog</span><span class="num">${SC.money(backlog, 1)}</span><span class="sub">ceiling − invoiced</span></div><div class="tile"><span class="lab">Funded backlog</span><span class="num">${SC.money(funded, 1)}</span><span class="sub">funded − invoiced</span></div><div class="tile ${rows.some((r) => r._c.alert) ? 'hot' : ''}"><span class="lab">Ending ≤ 120 days</span><span class="num">${rows.filter((r) => r._c.alert).length}</span></div></div>`,
    emptyTitle: 'No contracts yet', emptyText: 'Add active contracts, or mark an opportunity Awarded to create one.',
    cols: [{ h: 'Contract', v: (r) => `<div class="t1">${esc(r.name)}</div><div class="t2">${esc(r.number || '')} · ${esc(r.agency || '')}</div>` }, { h: 'Type / role', v: (r) => esc((r.ctype || '') + ' · ' + (r.role || '')) },
      { h: 'Ceiling', cls: 'num', v: (r) => SC.money(r._c.ceil, 1) }, { h: 'Funded', cls: 'num', v: (r) => SC.money(r._c.fund, 1) }, { h: 'Invoiced', cls: 'num', v: (r) => SC.money(r._c.inv, 1) },
      { h: 'Burn', v: (r) => `<div class="mini" style="width:80px"><i style="width:${Math.min(100, Math.round(r._c.burn * 100))}%;${r._c.burn > .8 ? 'background:var(--orange)' : ''}"></i></div><span class="small muted">${Math.round(r._c.burn * 100)}% of funded</span>` },
      { h: 'PoP end', v: (r) => r.popEnd ? `<span class="${r._c.alert ? 'hot-t' : ''}">${esc(SC.fmtDate(r.popEnd))}</span>${r.options ? `<div class="t2">${esc(r.options)} option(s) left</div>` : ''}` : '—' }, { h: 'CPARS', v: (r) => esc(r.cpars || '—') }, { h: 'Status', v: (r) => badge(r._c.alert || r.status) }],
    edit: SC.editContract });
};
SC.editContract = (id) => SC.editor({ id, col: 'contracts', defs: SC.FIELDS.contract, newTitle: 'New contract', sub: 'Contracts', titleOf: (r) => r.name,
  blank: () => ({ id: store.nextId('contracts', 'CT', 3), name: '', number: '', agency: '', ctype: 'FFP', role: 'Prime', ceiling: '', funded: '', invoiced: '', popStart: '', popEnd: '', options: '', cpars: 'Not yet rated', status: 'Active', owner: '', notes: '' }),
  validate: (r) => r.name ? true : (SC.toast('Name the contract first.'), false) });

/* ================= COMPLIANCE ================= */
V.compliance = function (el) {
  const d = store.data, ui = SC.ui, f = ui.compF = ui.compF || '';
  const rows = d.compliance.filter((c) => !f || c.category === f).map((c) => Object.assign({}, c, { _c: SC.compCalc(c) }));
  const st = d.compliance.map((c) => SC.compCalc(c).status);
  const cnt = (s) => st.filter((x) => x === s).length;
  SC.page(el, { key: 'compliance', title: 'Compliance & registrations', addLabel: 'Add registration', rows,
    hint: 'SAM.gov, UEI / CAGE, SBA certifications, CMMC / NIST 800-171, contract vehicles, insurance and SOC 2 — each with an owner, an expiry date and a renewal lead time. Renewals show in the Calendar.',
    top: BW('This page tracks the registrations, certifications and renewals leadership is accountable for.') + `${d.compliance.length ? '' : SC.starterCard(['compliance'], 'compliance tracker')}<div class="tiles" style="margin-bottom:16px"><div class="tile good"><span class="lab">Current</span><span class="num">${cnt('Current') + cnt('No expiry')}</span></div><div class="tile ${cnt('Renew soon') ? 'hot' : ''}"><span class="lab">Renew soon</span><span class="num">${cnt('Renew soon')}</span></div><div class="tile ${cnt('Renew now') + cnt('Expired') ? 'hot' : ''}"><span class="lab">Renew now / expired</span><span class="num">${cnt('Renew now') + cnt('Expired')}</span></div><div class="tile"><span class="lab">Not started / in progress</span><span class="num">${cnt('Not Started') + cnt('In Progress')}</span></div></div>
      <div class="seg" style="margin-bottom:14px;flex-wrap:wrap">${['', ...SC.COMP_CATS].map((c) => `<button data-ccat="${esc(c)}" class="${f === c ? 'on' : ''}">${esc(c || 'All')}</button>`).join('')}</div>`,
    emptyTitle: 'Nothing tracked here', emptyText: 'Add registrations, certifications and policies with expiry dates.',
    cols: [{ h: 'Registration', v: (r) => `<div class="t1">${esc(r.name)}</div><div class="t2">${esc(r.authority || '')}${r.ref ? ' · ' + esc(r.ref) : ''} ${link(r.url, 'portal')}</div>` }, { h: 'Category', v: (r) => esc(r.category || '') }, { h: 'Owner', v: (r) => esc(r.owner || '—') },
      { h: 'Expires', v: (r) => r.expires ? esc(SC.fmtDate(r.expires)) + (r._c.days != null ? `<div class="t2">${r._c.days < 0 ? Math.abs(r._c.days) + ' days ago' : r._c.days + ' days'}</div>` : '') : '—' }, { h: 'Status', v: (r) => badge(r._c.status) }],
    edit: SC.editComp,
    mount(e2) { SC.mountStarter(e2); $$('[data-ccat]', e2).forEach((b) => b.onclick = () => { ui.compF = b.dataset.ccat; SC.render(); }); } });
};
SC.editComp = (id) => SC.editor({ id, col: 'compliance', defs: SC.FIELDS.comp, newTitle: 'New registration', sub: 'Compliance', titleOf: (r) => r.name,
  blank: () => ({ id: store.nextId('compliance', 'CP', 2), name: '', category: 'Federal registration', authority: '', ref: '', owner: '', status: 'Active', expires: '', lead: 60, url: '', notes: '' }),
  calc: (r) => { const c = SC.compCalc(r); return c.status + (c.remind ? ' · start renewal ' + SC.fmtDate(c.remind) : ''); },
  validate: (r) => r.name ? true : (SC.toast('Name it first.'), false) });

/* ================= calendar feed ================= */
(SC.extraEvents = SC.extraEvents || []).push((ev, p) => {
  const d = store.data;
  d.opps.forEach((o) => { if (!SC.OPP_OPEN.includes(o.stage)) return; [['rfiDue', 'RFI due'], ['proposalDue', 'Proposal due'], ['awardDate', 'Award expected']].forEach(([k, l]) => { if (o[k]) ev.push({ date: o[k], t: l + ': ' + o.name, kind: 'GovCon', hot: k === 'proposalDue', open: () => SC.editOpp(o.id), subj: p + ' ' + l + ': ' + o.name, body: 'Agency: ' + (o.agency || '') + '\nSolicitation: ' + (o.solicitation || '') + '\nCapture: ' + (o.owner || ''), uid: o.id + k }); }); });
  d.compliance.forEach((c) => { const x = SC.compCalc(c); if (x.remind) ev.push({ date: x.remind, t: 'Start renewal: ' + c.name, kind: 'Compliance', hot: x.status === 'Renew now' || x.status === 'Expired', open: () => SC.editComp(c.id), subj: p + ' Renewal: ' + c.name, body: 'Expires: ' + SC.fmtDate(c.expires) + '\nOwner: ' + (c.owner || ''), uid: c.id }); });
  d.contracts.forEach((c) => { if (c.popEnd && c.status === 'Active') ev.push({ date: SC.addDays(c.popEnd, -120), t: 'Option / recompete planning: ' + c.name, kind: 'Contract', open: () => SC.editContract(c.id), subj: p + ' Contract end planning: ' + c.name, body: 'PoP ends ' + SC.fmtDate(c.popEnd), uid: c.id }); });
});
})(window.SC);
