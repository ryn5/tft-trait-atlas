import { COST_COLORS, exactCostColor } from '../config/constants.js';
import { renderChampIconHTML } from '../ui/champIcon.js';
import { hideTip, moveTip, showTip } from '../ui/tooltip.js';
import { sortedTraitChamps } from '../utils/dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function svgEl(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

export function arcPath(cx, cy, r, startAngle, endAngle) {
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);
  const large = (endAngle - startAngle) > Math.PI ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

// Canonical bipartition split: Side A = more vertical partition (higher >=7 BP count)
export function splitPartitions(nodes, activeIndices) {
  const p0 = activeIndices.filter((i) => nodes[i].part === 0);
  const p1 = activeIndices.filter((i) => nodes[i].part === 1);
  const score = (arr) => {
    const v7 = arr.filter((i) => nodes[i].maxBp >= 7).length;
    const bpSum = arr.reduce((s, i) => s + nodes[i].maxBp, 0);
    return v7 * 1000 + bpSum * 10 + arr.length;
  };
  return score(p0) >= score(p1) ? [p0, p1] : [p1, p0];
}

// Build k parallel SVG paths squished snugly side-by-side (straight or quadratic Bezier)
export function buildParallelPaths(p1, p2, ctrl, count, gap) {
  const paths = [];
  if (count <= 1 || gap <= 0) {
    const d = ctrl
      ? `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${ctrl.x.toFixed(1)} ${ctrl.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
      : `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    paths.push(d);
    return paths;
  }

  if (!ctrl) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let j = 0; j < count; j++) {
      const off = (j - (count - 1) / 2) * gap;
      const x1 = p1.x + off * nx;
      const y1 = p1.y + off * ny;
      const x2 = p2.x + off * nx;
      const y2 = p2.y + off * ny;
      paths.push(`M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`);
    }
    return paths;
  }

  const d1x = ctrl.x - p1.x;
  const d1y = ctrl.y - p1.y;
  const d2x = p2.x - ctrl.x;
  const d2y = p2.y - ctrl.y;
  const l1 = Math.hypot(d1x, d1y) || 1;
  const l2 = Math.hypot(d2x, d2y) || 1;
  const n1x = -d1y / l1;
  const n1y = d1x / l1;
  const n2x = -d2y / l2;
  const n2y = d2x / l2;
  let nqx = n1x + n2x;
  let nqy = n1y + n2y;
  const ql = Math.hypot(nqx, nqy);
  let scale = 1;
  if (ql < 1e-4) {
    const cdx = p2.x - p1.x;
    const cdy = p2.y - p1.y;
    const cl = Math.hypot(cdx, cdy) || 1;
    nqx = -cdy / cl;
    nqy = cdx / cl;
  } else {
    nqx /= ql;
    nqy /= ql;
    const dot = n1x * nqx + n1y * nqy;
    scale = 1 / Math.max(0.55, dot);
  }

  for (let j = 0; j < count; j++) {
    const off = (j - (count - 1) / 2) * gap;
    const x1 = p1.x + off * n1x;
    const y1 = p1.y + off * n1y;
    const qx = ctrl.x + off * scale * nqx;
    const qy = ctrl.y + off * scale * nqy;
    const x2 = p2.x + off * n2x;
    const y2 = p2.y + off * n2y;
    paths.push(`M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
  }
  return paths;
}

export function showEdgeTip(evt, uName, vName, ve, setNum) {
  const sorted = [...ve.champs].sort((a, b) => (a[1] - b[1]) || a[0].localeCompare(b[0]));
  const cTags = sorted.map((x) => renderChampIconHTML(x[0], x[1], { setNum, size: 'sm', tip: false })).join('');
  showTip(evt, `
    <div class="font-semibold mb-1">${uName} ↔ ${vName}</div>
    <div class="text-[var(--muted-foreground)] mb-1.5">Shared champions: <b>${ve.weight}</b>${ve.edge.sc ? ' · <span style="color:#e11d48">Bipartite shortcut</span>' : ''}</div>
    <div class="flex flex-wrap gap-1.5 pt-0.5">${cTags}</div>
  `);
}

export function showNodeTip(evt, setObj, n, traitArch) {
  const arch = traitArch[n.arch];
  const costStr = n.cc.map((cnt, idx) => (cnt ? `<span style="color:${COST_COLORS[idx + 1]}">${cnt}×${idx + 1}c</span>` : '')).filter(Boolean).join(' · ');
  const rosterHTML = sortedTraitChamps(n).map(([ch, c]) => renderChampIconHTML(ch, c, { setNum: setObj.num, size: 'sm', tip: false })).join('');
  showTip(evt, `
    <div class="font-semibold text-sm">${n.id} <span class="font-normal text-[var(--muted-foreground)]">(${setObj.label})</span></div>
    <div class="mt-0.5 mb-1.5"><span class="px-1.5 py-0.5 rounded text-[11px] font-medium" style="background:${arch.color}22;color:${arch.color}">${arch.name}</span></div>
    <div class="font-mono text-[11px] space-y-0.5 text-[var(--muted-foreground)]">
      <div>Units: <b class="text-[var(--foreground)]">${n.u}</b> · BP: <b class="text-[var(--foreground)]">${n.bp.join('/')}</b> · EmbGap: <b class="text-[var(--foreground)]">${n.embGap}</b></div>
      <div>Degree: <b class="text-[var(--foreground)]">${n.deg}</b> · Clust: <b class="text-[var(--foreground)]">${n.cl.toFixed(2)}</b> · Bridge(BC): <b class="text-[var(--foreground)]">${n.bc.toFixed(3)}</b></div>
      <div>Costs (${n.mc}c avg): ${costStr}</div>
    </div>
    <div class="mt-2 pt-2 border-t border-[var(--border)] flex flex-wrap gap-1">${rosterHTML}</div>
  `);
}

// Draw an edge as 1, 2, or 3 tightly-packed parallel strands, each colored by its exact champion cost
export function drawParallelEdge(parentGroup, p1, p2, ctrl, ve, nodes, opts = {}) {
  const { mini = false, opacity = 0.5, dashed = false, setNum = null } = opts;
  const sortedChamps = [...ve.champs].sort((a, b) => (a[1] - b[1]) || a[0].localeCompare(b[0]));
  const k = sortedChamps.length;

  const sw = mini
    ? (k === 1 ? 0.95 : (k === 2 ? 1.1 : 0.95))
    : (k === 1 ? 1.5 : (k === 2 ? 1.75 : 1.55));
  const gap = mini
    ? (k === 1 ? 0 : (k === 2 ? 1.25 : 1.05))
    : (k === 1 ? 0 : (k === 2 ? 1.95 : 1.75));

  const strandPaths = buildParallelPaths(p1, p2, ctrl, k, gap);
  const container = mini ? parentGroup : svgEl('g', { class: 'edge-group' }, parentGroup);

  for (let j = 0; j < k; j++) {
    const attrs = {
      d: strandPaths[j],
      fill: 'none',
      stroke: exactCostColor(sortedChamps[j][1]),
      'stroke-width': sw,
      'stroke-opacity': opacity,
      'stroke-linecap': 'round',
    };
    if (!mini) attrs.class = 'edge-strand';
    if (dashed) attrs['stroke-dasharray'] = mini ? '2 1.5' : '4 2.5';
    svgEl('path', attrs, container);
  }

  if (!mini) {
    const centerD = buildParallelPaths(p1, p2, ctrl, 1, 0)[0];
    const hit = svgEl('path', {
      d: centerD,
      fill: 'none',
      stroke: 'transparent',
      'stroke-width': Math.max(8, k * 3 + 4),
      'stroke-linecap': 'round',
    }, container);
    hit.addEventListener('mouseenter', (evt) => showEdgeTip(evt, nodes[ve.edge.s].id, nodes[ve.edge.t].id, ve, setNum));
    hit.addEventListener('mousemove', moveTip);
    hit.addEventListener('mouseleave', hideTip);
  }
}
