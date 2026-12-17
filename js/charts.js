/* 2D charts: rings, stacked health bars, KPI trend lines, benchmark range bars */
(function (SC) {
'use strict';
const { esc } = SC;
const C = {};
C.ring = function (p, color, label, sub) {
  const r = 46, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, p || 0));
  return `<figure><svg viewBox="0 0 116 116" role="img" aria-label="${esc(label)} ${Math.round(v * 100)} percent complete">
    <defs><linearGradient id="rg${esc(label).replace(/\W/g, '')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${color}"/><stop offset="1" stop-color="${color}"/></linearGradient></defs>
    <circle cx="58" cy="58" r="${r}" stroke="#14213a" stroke-width="10"/>
    <circle cx="58" cy="58" r="${r}" stroke="url(#rg${esc(label).replace(/\W/g, '')})" stroke-width="10" stroke-dasharray="${(c * v).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 58 58)" style="filter:drop-shadow(0 0 6px ${color}66)"/>
    <text x="58" y="56" text-anchor="middle" fill="#eaf1fb" stroke="none" style="font:600 22px 'Exo 2',sans-serif">${Math.round(v * 100)}%</text>
    <text x="58" y="76" text-anchor="middle" fill="#8193ad" stroke="none" style="font:11px 'Exo 2',sans-serif">${esc(sub || 'complete')}</text>
  </svg><figcaption>${esc(label)}</figcaption></figure>`;
};
/* rows of stacked bars: rows=[{label, parts:[{k,v}], total}] */
C.stack = function (rows, keys) {
  const body = rows.map((r) => {
    const t = r.parts.reduce((s, p) => s + p.v, 0) || 1;
    return `<div class="bar-row"><span>${esc(r.label)}</span><div class="stackbar" role="img" aria-label="${esc(r.label)}: ${r.parts.map((p) => p.v + ' ' + p.k).join(', ')}">${r.parts.filter((p) => p.v).map((p) => `<i style="width:${(p.v / t * 100).toFixed(2)}%;background:${SC.COLORS[p.k]}" title="${esc(p.k)}: ${p.v}"></i>`).join('')}</div><span class="v">${r.right != null ? esc(r.right) : t}</span></div>`;
  }).join('');
  return `<div class="bars">${body}</div><div class="legend">${keys.map((k) => `<span><i style="background:${SC.COLORS[k]}"></i>${esc(k)}</span>`).join('')}</div>`;
};
C.range = function (lo, hi, val, max, fmt, label) {
  const m = Math.max(max || 0, hi * 1.25, val * 1.1) || 1;
  const P = (v) => Math.max(0, Math.min(100, v / m * 100)).toFixed(2) + '%';
  return `<div class="range" role="img" aria-label="Benchmark ${fmt(lo)} to ${fmt(hi)}, current ${fmt(val)}"><div class="track"></div><div class="band" style="left:${P(lo)};width:calc(${P(hi)} - ${P(lo)})"></div><div class="pin" style="left:${P(val)}"></div></div>
  <div class="range-lab"><span>0</span><span>${label || 'Range ' + fmt(lo) + ' – ' + fmt(hi)}</span><span>${fmt(m)}</span></div>`;
};
/* line chart of target vs actual, drawn at real pixel size */
const observers = new WeakMap();
C.line = function (el, series, opts) {
  const draw = () => {
    const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
    const small = W < 520;
    const pts = series.flatMap((s) => s.pts.filter((p) => p.y != null));
    if (!pts.length) { el.innerHTML = '<div class="no3d">No values yet. Add Target and Actual on KPI rows to see the trend.</div>'; return; }
    const xs = [...new Set(series.flatMap((s) => s.pts.map((p) => p.x)))].sort();
    let lo = Math.min(...pts.map((p) => p.y)), hi = Math.max(...pts.map((p) => p.y));
    if (lo === hi) { lo -= 1; hi += 1; } const padY = (hi - lo) * .12; lo -= padY; hi += padY;
    const L = small ? 40 : 56, R = 16, T = 16, B = 30;
    const X = (x) => L + (xs.length === 1 ? (W - L - R) / 2 : xs.indexOf(x) / (xs.length - 1) * (W - L - R));
    const Y = (y) => T + (1 - (y - lo) / (hi - lo)) * (H - T - B);
    const fmt = opts && opts.fmt || ((v) => (+v.toFixed(2)).toLocaleString());
    const ticks = 4; let g = '';
    for (let i = 0; i <= ticks; i++) { const v = lo + (hi - lo) * i / ticks, y = Y(v); g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#16233a"/><text x="${L - 8}" y="${y + 4}" text-anchor="end" fill="#8193ad" stroke="none" font-size="11">${esc(fmt(v))}</text>`; }
    const step = Math.ceil(xs.length / (small ? 3 : 7));
    xs.forEach((x, i) => { if (i % step === 0 || i === xs.length - 1) g += `<text x="${X(x)}" y="${H - 8}" text-anchor="middle" fill="#8193ad" stroke="none" font-size="11">${esc(SC.fmtShort(x) || x)}</text>`; });
    const lines = series.map((s) => {
      const p = s.pts.filter((q) => q.y != null);
      const d = p.map((q, i) => (i ? 'L' : 'M') + X(q.x).toFixed(1) + ' ' + Y(q.y).toFixed(1)).join(' ');
      const dots = p.map((q) => `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="3.5" fill="${s.color}" stroke="#05070c" stroke-width="1.5"><title>${esc(s.name)} ${esc(q.x)}: ${esc(fmt(q.y))}</title></circle>`).join('');
      return `<path d="${d}" stroke="${s.color}" stroke-width="2.4" ${s.dash ? 'stroke-dasharray="6 5"' : ''} style="filter:drop-shadow(0 0 4px ${s.color}55)"/>${dots}`;
    }).join('');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts && opts.label || 'Trend')}">${g}${lines}</svg>`;
  };
  if (observers.has(el)) observers.get(el).disconnect();
  const ro = new ResizeObserver(draw); ro.observe(el); observers.set(el, ro); draw();
};
/* horizontal bar list */
C.hbars = function (rows, fmt) {
  const m = Math.max(1, ...rows.map((r) => r.v));
  return `<div class="bars">${rows.map((r) => `<div class="bar-row"><span title="${esc(r.label)}">${esc(r.label)}</span><div class="stackbar"><i style="width:${(r.v / m * 100).toFixed(2)}%;background:${r.color || '#1fa3ff'}"></i></div><span class="v">${esc(fmt ? fmt(r.v) : r.v)}</span></div>`).join('')}</div>`;
};
SC.charts = C;
})(window.SC);
