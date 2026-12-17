/* 3D reporting: a small orbit engine on three.js plus three report builders */
(function (SC) {
'use strict';
const T = {};
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function webgl() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } }

T.mount = function (el, build, opts) {
  opts = opts || {};
  if (!window.THREE || !webgl()) { el.innerHTML = '<div class="no3d">3D view needs WebGL, which this browser has turned off. Every number here is also in the tables and 2D charts.</div>'; return null; }
  const THREE = window.THREE;
  el.innerHTML = '';
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x04060b, 40, 90);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  scene.add(new THREE.AmbientLight(0x6f86a8, 0.65));
  const key = new THREE.DirectionalLight(0xffffff, 0.9); key.position.set(12, 22, 14); scene.add(key);
  const rim = new THREE.PointLight(0x1fa3ff, 1.2, 60); rim.position.set(-14, 10, -10); scene.add(rim);
  const warm = new THREE.PointLight(0xff8a1f, 0.7, 50); warm.position.set(14, 6, 12); scene.add(warm);
  const tip = document.createElement('div'); tip.className = 'tip'; el.appendChild(tip);
  const hint = document.createElement('div'); hint.className = 'hint3d'; hint.textContent = opts.hint || 'Drag to rotate · scroll or pinch to zoom · click a shape to open it'; el.appendChild(hint);
  const ctl = document.createElement('div'); ctl.className = 'ctl3d';
  ctl.innerHTML = '<button type="button" data-z="-1" aria-label="Zoom in">+</button><button type="button" data-z="1" aria-label="Zoom out">−</button><button type="button" data-r="1" aria-label="Reset view">⟲</button><button type="button" data-a="1" aria-label="Toggle auto-rotate">⏯</button>';
  el.appendChild(ctl);
  const picks = [], labels = [];
  const home = Object.assign({ theta: 0.75, phi: 1.02, radius: 34, target: [0, 3, 0] }, opts.view || {});
  const st = { theta: home.theta, phi: home.phi, radius: home.radius, target: new THREE.Vector3(...home.target), auto: !reduce && opts.auto !== false, alive: true, visible: true };
  const ctx = {
    THREE, scene,
    pick(mesh, info) { mesh.userData.info = info; picks.push(mesh); },
    label(text, x, y, z, cls) { const d = document.createElement('div'); d.className = 'lbl ' + (cls || ''); d.textContent = text; el.appendChild(d); labels.push({ d, v: new THREE.Vector3(x, y, z) }); return d; },
    mat(color, o) { return new THREE.MeshStandardMaterial(Object.assign({ color, metalness: 0.55, roughness: 0.32, emissive: new THREE.Color(color).multiplyScalar(0.16) }, o || {})); },
    grid(size, div) { const g = new THREE.GridHelper(size, div, 0x1f6fb3, 0x12233d); g.material.transparent = true; g.material.opacity = 0.55; scene.add(g); return g; }
  };
  build(ctx);
  function place() {
    const r = st.radius, p = st.phi, t = st.theta;
    camera.position.set(st.target.x + r * Math.sin(p) * Math.sin(t), st.target.y + r * Math.cos(p), st.target.z + r * Math.sin(p) * Math.cos(t));
    camera.lookAt(st.target);
  }
  function size() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const ro = new ResizeObserver(size); ro.observe(el); size();
  const io = new IntersectionObserver((e) => { st.visible = e[0].isIntersecting; }); io.observe(el);
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let hover = null, down = null, moved = 0;
  const pinch = { d: 0 };
  function hit(ev) {
    const b = el.getBoundingClientRect(); mouse.x = ((ev.clientX - b.left) / b.width) * 2 - 1; mouse.y = -((ev.clientY - b.top) / b.height) * 2 + 1;
    ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(picks, false)[0]; return h ? h.object : null;
  }
  function showTip(o, ev) {
    if (hover && hover !== o && hover.material.emissiveIntensity != null) hover.material.emissiveIntensity = 1;
    hover = o;
    if (!o) { tip.style.display = 'none'; el.style.cursor = ''; return; }
    o.material.emissiveIntensity = 3.2; el.style.cursor = 'pointer';
    const i = o.userData.info; tip.innerHTML = '<b>' + SC.esc(i.title) + '</b>' + (i.lines || []).map((l) => SC.esc(l)).join('<br>');
    const b = el.getBoundingClientRect(); let x = ev.clientX - b.left + 14, y = ev.clientY - b.top + 14;
    tip.style.display = 'block'; if (x + 260 > b.width) x = ev.clientX - b.left - 270; if (y + tip.offsetHeight > b.height) y = b.height - tip.offsetHeight - 8;
    tip.style.left = Math.max(4, x) + 'px'; tip.style.top = Math.max(4, y) + 'px';
  }
  const pointers = new Map();
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('.ctl3d')) return; pointers.set(e.pointerId, e); el.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, th: st.theta, ph: st.phi }; moved = 0; st.auto = false;
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch.d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); pinch.r = st.radius; } });
  el.addEventListener('pointermove', (e) => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, e);
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch.d) st.radius = Math.max(12, Math.min(70, pinch.r * pinch.d / d)); moved = 99; return; }
    if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; moved = Math.max(moved, Math.abs(dx) + Math.abs(dy)); st.theta = down.th - dx * 0.008; st.phi = Math.max(0.25, Math.min(1.45, down.ph - dy * 0.006)); tip.style.display = 'none'; return; }
    if (e.pointerType === 'mouse') showTip(hit(e), e);
  });
  const up = (e) => { pointers.delete(e.pointerId); if (down && moved < 6) { const o = hit(e); if (o) { showTip(o, e); const i = o.userData.info; if (i.onClick && e.pointerType === 'mouse') i.onClick(); else if (i.onClick && hover === o && e.pointerType !== 'mouse' && o.userData.tapped) i.onClick(); else o.userData.tapped = true; } else showTip(null); } if (!pointers.size) down = null; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', () => { if (!down) showTip(null); });
  el.addEventListener('wheel', (e) => { e.preventDefault(); st.auto = false; st.radius = Math.max(12, Math.min(70, st.radius * (1 + Math.sign(e.deltaY) * 0.08))); }, { passive: false });
  ctl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.z) st.radius = Math.max(12, Math.min(70, st.radius * (1 + b.dataset.z * 0.15)));
    if (b.dataset.r) { st.theta = home.theta; st.phi = home.phi; st.radius = home.radius; }
    if (b.dataset.a) st.auto = !st.auto; });
  const v = new THREE.Vector3();
  function frame() {
    if (!st.alive) return;
    if (!el.isConnected) { dispose(); return; }
    requestAnimationFrame(frame);
    if (!st.visible) return;
    if (st.auto) st.theta += 0.0016;
    place(); renderer.render(scene, camera);
    const w = el.clientWidth, h = el.clientHeight;
    labels.forEach((l) => { v.copy(l.v).project(camera); const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; l.d.style.display = vis ? '' : 'none'; if (vis) { l.d.style.left = ((v.x + 1) / 2 * w) + 'px'; l.d.style.top = ((1 - v.y) / 2 * h) + 'px'; } });
  }
  function dispose() { st.alive = false; ro.disconnect(); io.disconnect(); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); renderer.dispose(); }
  frame();
  return { dispose };
};

const ORDER = ['Complete', 'In Progress', 'Not Started', 'At Risk', 'Blocked'];
/* 1. Growth Skyline — each tower is a workstream, floors are items coloured by status */
T.skyline = function (el, items, onPick) {
  return T.mount(el, (c) => {
    const { THREE, scene } = c; c.grid(44, 22);
    const lanes = SC.CATS.map((cat, ci) => {
      const ws = [...new Set(items.filter((i) => i.cat === cat).map((i) => i.workstream || 'General'))];
      return { cat, ci, ws };
    });
    const unit = 0.62, gap = 3.1;
    lanes.forEach((ln) => {
      const x = (ln.ci - 1) * 11.5;
      const depth = ln.ws.length * gap;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.25, depth + 1.6), c.mat(0x0d1a2e, { metalness: 0.8, roughness: 0.4, emissive: new THREE.Color(0x041020) }));
      plate.position.set(x, 0.12, 0); scene.add(plate);
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(plate.geometry), new THREE.LineBasicMaterial({ color: new THREE.Color(SC.COLORS[ln.cat]), transparent: true, opacity: 0.85 }));
      edge.position.copy(plate.position); scene.add(edge);
      c.label(ln.cat, x, 0.3, depth / 2 + 2.4, 'big');
      ln.ws.forEach((w, wi) => {
        const L = items.filter((i) => i.cat === ln.cat && (i.workstream || 'General') === w && i.status !== 'Not Applicable');
        const z = -depth / 2 + gap / 2 + wi * gap;
        let y = 0.25;
        ORDER.forEach((s) => {
          const n = L.filter((i) => i.status === s).length; if (!n) return;
          const h = n * unit;
          const m = new THREE.Mesh(new THREE.BoxGeometry(2.3, h, 2.0), c.mat(new THREE.Color(SC.COLORS[s]), s === 'Not Started' ? { metalness: 0.7, roughness: 0.25 } : {}));
          m.position.set(x, y + h / 2, z); scene.add(m); y += h;
          const done = L.filter((i) => i.status === 'Complete').length;
          c.pick(m, { title: ln.cat + ' · ' + w, lines: [n + ' ' + s, L.length + ' active items · ' + Math.round(done / (L.length || 1) * 100) + '% complete', 'Click to open this workstream'], onClick: () => onPick && onPick(ln.cat, w) });
        });
        const cap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 2.1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
        cap.position.set(x, y + 0.03, z); scene.add(cap);
        c.label(w, x + 2.2, y + 0.5, z);
      });
    });
  }, { view: { theta: 0.62, phi: 1.0, radius: 38, target: [0, 3, 0] } });
};
/* 2. Priority Orbit — every open item placed by AI priority (height), due date (depth), function (lane) */
T.orbit = function (el, items, onPick) {
  return T.mount(el, (c) => {
    const { THREE, scene } = c; c.grid(40, 20);
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0x5cc8ff }));
    ax.position.set(-16, 6, 0); scene.add(ax);
    c.label('Priority score ↑', -16, 12.8, 0);
    c.label('← overdue', 0, 0.2, 12.5); c.label('due later →', 0, 0.2, -12.5);
    const zone = new THREE.Mesh(new THREE.PlaneGeometry(36, 6), new THREE.MeshBasicMaterial({ color: 0xff4d6a, transparent: true, opacity: 0.07, side: THREE.DoubleSide }));
    zone.rotation.x = -Math.PI / 2; zone.position.set(0, 0.02, 9.5); scene.add(zone);
    SC.CATS.forEach((cat, ci) => c.label(cat, (ci - 1) * 11, 0.2, 15, 'big'));
    const geo = new THREE.SphereGeometry(1, 24, 18);
    items.forEach((it, i) => {
      if (it.status === 'Not Applicable') return;
      const sc = SC.score(it), h = SC.health(it), d = SC.daysUntil(it.targetDate);
      const x = (SC.CATS.indexOf(it.cat) - 1) * 11 + (((i * 37) % 9) - 4) * 0.75;
      const y = sc == null ? 0.5 : sc / 10;
      const z = d == null ? -11 + ((i * 13) % 5) * 0.3 : -Math.max(-30, Math.min(90, d)) / 90 * 11 + (d < 0 ? 6 : 0);
      const r = { Critical: 0.62, High: 0.52, Medium: 0.42, Low: 0.34 }[it.priority] || 0.4;
      const m = new THREE.Mesh(geo, c.mat(new THREE.Color(SC.COLORS[h] || '#8193ad'), { transparent: sc == null, opacity: sc == null ? 0.35 : 1 }));
      m.scale.setScalar(r); m.position.set(x, y, z); scene.add(m);
      if (sc != null) { const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, y, 4), new THREE.MeshBasicMaterial({ color: 0x27395a })); stem.position.set(x, y / 2, z); scene.add(stem); }
      c.pick(m, { title: it.id + ' · ' + it.item, lines: [it.cat + ' · ' + it.status + ' · ' + h, 'Priority score ' + (sc == null ? '—' : sc) + ' · ' + (it.priority || ''), it.targetDate ? 'Target ' + SC.fmtDate(it.targetDate) : 'No target date', 'Owner: ' + (it.owner || 'unassigned')], onClick: () => onPick && onPick(it) });
    });
  }, { view: { theta: 0.55, phi: 1.08, radius: 40, target: [0, 4, 0] } });
};
/* 3. KPI Landscape — rows are KPIs, columns are weeks, height is attainment vs target */
T.kpiLand = function (el, kpis, onPick) {
  const rows = kpis.filter((k) => SC.num(k.target) != null && SC.num(k.actual) != null && k.week);
  if (!rows.length) { el.innerHTML = '<div class="no3d"><div><b>No KPI history yet.</b><br>Add weekly rows with a week, target and actual on the KPI History page and the landscape builds itself.</div></div>'; return null; }
  return T.mount(el, (c) => {
    const { THREE, scene } = c; c.grid(40, 20);
    const names = [...new Set(rows.map((k) => k.kpi))], weeks = [...new Set(rows.map((k) => k.week))].sort();
    const sx = Math.min(2.4, 30 / Math.max(1, weeks.length)), sz = Math.min(2.4, 30 / Math.max(1, names.length));
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(weeks.length * sx + 2, names.length * sz + 2), new THREE.MeshBasicMaterial({ color: 0x1fa3ff, transparent: true, opacity: 0.08, side: THREE.DoubleSide }));
    plane.rotation.x = -Math.PI / 2; plane.position.y = 5; scene.add(plane);
    c.label('100% of target', -(weeks.length * sx) / 2 - 1, 5.2, (names.length * sz) / 2 + 1);
    rows.forEach((k) => {
      const kc = SC.kpiCalc(k); const att = Math.max(0.05, Math.min(2, kc.att || 0));
      const xi = weeks.indexOf(k.week), zi = names.indexOf(k.kpi);
      const h = att * 5, col = kc.status === 'Above Target' ? '#3ddc97' : kc.status === 'On Target' ? '#1fa3ff' : '#ff4d6a';
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.7, h, sz * 0.7), c.mat(new THREE.Color(col)));
      m.position.set((xi - (weeks.length - 1) / 2) * sx, h / 2, (zi - (names.length - 1) / 2) * sz); scene.add(m);
      c.pick(m, { title: k.kpi + ' · ' + SC.fmtShort(k.week), lines: ['Target ' + k.target + ' ' + (k.unit || '') + ' · Actual ' + k.actual + ' ' + (k.unit || ''), Math.round((kc.att || 0) * 100) + '% of target · ' + kc.status], onClick: () => onPick && onPick(k) });
    });
    names.forEach((n, zi) => c.label(n, (weeks.length * sx) / 2 + 2.5, 0.3, (zi - (names.length - 1) / 2) * sz));
  }, { view: { theta: 0.9, phi: 1.0, radius: 36, target: [0, 3, 0] } });
};
SC.three = T;
})(window.SC);
