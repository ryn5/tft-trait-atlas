import { COMM_COLORS, exactCostColor } from '../config/constants.js';
import { hideTip, moveTip } from '../ui/tooltip.js';
import { filterEdgeByLens } from './layouts.js';
import { drawParallelEdge, showEdgeTip, showNodeTip, splitPartitions, svgEl } from './svg.js';

// Render Origin x Class Bipartite Adjacency Matrix with per-champion cost pips + outer shortcut arcs
export function renderMatrix(svgEl, setObj, opts = {}) {
  const {
    lens = 'all',
    colorMode = 'archetype',
    mini = false,
    side = null,
    selectedTraitId = null,
    twinHighlights = null,
    traitArch = {},
    onNodeClick = null,
  } = opts;

  svgEl.innerHTML = '';
  const W = mini ? 240 : 560;
  const H = mini ? 190 : 460;
  const nodes = setObj.nodes;

  const islands = [];
  const active = [];
  nodes.forEach((n, i) => {
    if (n.deg === 0) islands.push(i);
    else active.push(i);
  });

  const [rows, cols] = splitPartitions(nodes, active);
  const sortFn = colorMode === 'community'
    ? (a, b) => (nodes[a].comm - nodes[b].comm) || (nodes[b].maxBp - nodes[a].maxBp) || (nodes[b].u - nodes[a].u) || nodes[a].id.localeCompare(nodes[b].id)
    : (a, b) => (nodes[b].maxBp - nodes[a].maxBp) || (nodes[b].u - nodes[a].u) || (nodes[b].deg - nodes[a].deg) || nodes[a].id.localeCompare(nodes[b].id);
  rows.sort(sortFn);
  cols.sort(sortFn);

  const rowPos = new Map(rows.map((idx, r) => [idx, r]));
  const colPos = new Map(cols.map((idx, c) => [idx, c]));

  // Filter edges by lens
  const visibleEdges = [];
  const activeDeg = new Array(nodes.length).fill(0);
  const cellEdges = [];
  const rowShortcuts = [];
  const colShortcuts = [];

  for (const e of setObj.edges) {
    const fe = filterEdgeByLens(e, nodes, lens);
    if (!fe.visible) continue;
    const ve = { edge: e, ...fe };
    visibleEdges.push(ve);
    activeDeg[e.s]++;
    activeDeg[e.t]++;

    const rs = rowPos.get(e.s), rt = rowPos.get(e.t);
    const cs = colPos.get(e.s), ct = colPos.get(e.t);
    if (rs !== undefined && ct !== undefined) cellEdges.push({ r: rs, c: ct, ve });
    else if (rt !== undefined && cs !== undefined) cellEdges.push({ r: rt, c: cs, ve });
    else if (rs !== undefined && rt !== undefined) rowShortcuts.push({ r1: Math.min(rs, rt), r2: Math.max(rs, rt), ve });
    else if (cs !== undefined && ct !== undefined) colShortcuts.push({ c1: Math.min(cs, ct), c2: Math.max(cs, ct), ve });
  }

  const selIdx = selectedTraitId ? nodes.findIndex(n => n.id === selectedTraitId) : -1;
  const selNbrs = new Set();
  if (selIdx >= 0) {
    for (const ve of visibleEdges) {
      if (ve.edge.s === selIdx) selNbrs.add(ve.edge.t);
      if (ve.edge.t === selIdx) selNbrs.add(ve.edge.s);
    }
  }

  const nR = Math.max(1, rows.length);
  const nC = Math.max(1, cols.length);
  const gx0 = mini ? 24 : 132;
  const gy0 = mini ? 18 : 98;
  const maxGW = mini ? 164 : 344;
  const maxGH = mini ? 132 : 292;
  const cell = Math.min(maxGW / nC, maxGH / nR, mini ? 11.5 : 24.5);
  const gridW = cell * nC;
  const gridH = cell * nR;
  const gx = gx0 + (maxGW - gridW) * 0.35;
  const gy = gy0 + (maxGH - gridH) * 0.35;

  const bgGroup = svgEl('g', {}, svgEl);
  const cellGroup = svgEl('g', {}, svgEl);
  const arcGroup = svgEl('g', {}, svgEl);
  const hdrGroup = svgEl('g', {}, svgEl);

  // Subtle background grid & verticality (>=7 BP) band shading
  svgEl('rect', { x: gx, y: gy, width: gridW, height: gridH, fill: 'var(--background)', 'fill-opacity': 0.5, rx: mini ? 2 : 4 }, bgGroup);

  if (colorMode === 'archetype') {
    const v7Rows = rows.filter(i => nodes[i].maxBp >= 7).length;
    const v7Cols = cols.filter(i => nodes[i].maxBp >= 7).length;
    if (v7Rows > 0) {
      svgEl('rect', { x: gx, y: gy, width: gridW, height: v7Rows * cell, fill: '#d97706', 'fill-opacity': 0.06 }, bgGroup);
      svgEl('line', { x1: gx, y1: gy + v7Rows * cell, x2: gx + gridW, y2: gy + v7Rows * cell, stroke: '#d97706', 'stroke-opacity': 0.45, 'stroke-dasharray': '3 2', 'stroke-width': 1 }, bgGroup);
    }
    if (v7Cols > 0) {
      svgEl('rect', { x: gx, y: gy, width: v7Cols * cell, height: gridH, fill: '#d97706', 'fill-opacity': 0.05 }, bgGroup);
      svgEl('line', { x1: gx + v7Cols * cell, y1: gy, x2: gx + v7Cols * cell, y2: gy + gridH, stroke: '#d97706', 'stroke-opacity': 0.45, 'stroke-dasharray': '3 2', 'stroke-width': 1 }, bgGroup);
    }
  }

  // Grid lines
  for (let r = 0; r <= nR; r++) {
    svgEl('line', { x1: gx, y1: gy + r * cell, x2: gx + gridW, y2: gy + r * cell, stroke: 'var(--border)', 'stroke-opacity': mini ? 0.45 : 0.6, 'stroke-width': 0.7 }, bgGroup);
  }
  for (let c = 0; c <= nC; c++) {
    svgEl('line', { x1: gx + c * cell, y1: gy, x2: gx + c * cell, y2: gy + gridH, stroke: 'var(--border)', 'stroke-opacity': mini ? 0.45 : 0.6, 'stroke-width': 0.7 }, bgGroup);
  }

  // Selected row/column highlight strip
  if (selIdx >= 0) {
    if (rowPos.has(selIdx)) {
      svgEl('rect', { x: gx, y: gy + rowPos.get(selIdx) * cell, width: gridW, height: cell, fill: 'var(--primary)', 'fill-opacity': 0.12 }, bgGroup);
    }
    if (colPos.has(selIdx)) {
      svgEl('rect', { x: gx + colPos.get(selIdx) * cell, y: gy, width: cell, height: gridH, fill: 'var(--primary)', 'fill-opacity': 0.12 }, bgGroup);
    }
  }

  // Render cross-partition cells with exact per-champion cost pips
  for (const { r, c, ve } of cellEdges) {
    const cx = gx + (c + 0.5) * cell;
    const cy = gy + (r + 0.5) * cell;
    const isSel = selIdx >= 0 && (ve.edge.s === selIdx || ve.edge.t === selIdx);
    let op = 1;
    if (selIdx >= 0) op = isSel ? 1 : 0.18;
    else if (twinHighlights && twinHighlights.size > 0) op = 0.25;

    const g = svgEl('g', { opacity: op, style: mini ? '' : 'cursor:pointer' }, cellGroup);
    const sortedChamps = [...ve.champs].sort((a, b) => (a[1] - b[1]) || a[0].localeCompare(b[0]));
    const k = sortedChamps.length;

    // Cell background tint for w>=2 railroaded pairs
    if (k >= 2) {
      svgEl('rect', {
        x: gx + c * cell + 1.2, y: gy + r * cell + 1.2,
        width: cell - 2.4, height: cell - 2.4,
        rx: mini ? 1.5 : 3.5,
        fill: k >= 3 ? '#d97706' : 'var(--foreground)',
        'fill-opacity': k >= 3 ? 0.2 : 0.08,
        stroke: k >= 3 ? '#d97706' : 'var(--border)',
        'stroke-width': k >= 3 ? 1.1 : 0.8,
      }, g);
    }

    if (k === 1) {
      svgEl('circle', { cx, cy, r: cell * (mini ? 0.31 : 0.27), fill: exactCostColor(sortedChamps[0][1]) }, g);
    } else if (k === 2) {
      const dr = cell * (mini ? 0.24 : 0.22);
      const off = cell * (mini ? 0.22 : 0.21);
      svgEl('circle', { cx: cx - off, cy, r: dr, fill: exactCostColor(sortedChamps[0][1]) }, g);
      svgEl('circle', { cx: cx + off, cy, r: dr, fill: exactCostColor(sortedChamps[1][1]) }, g);
    } else {
      const dr = cell * (mini ? 0.2 : 0.19);
      const off = cell * 0.21;
      svgEl('circle', { cx: cx - off, cy: cy + off * 0.55, r: dr, fill: exactCostColor(sortedChamps[0][1]) }, g);
      svgEl('circle', { cx: cx + off, cy: cy + off * 0.55, r: dr, fill: exactCostColor(sortedChamps[1][1]) }, g);
      svgEl('circle', { cx, cy: cy - off * 0.7, r: dr, fill: exactCostColor(sortedChamps[2][1]) }, g);
    }

    if (!mini) {
      svgEl('rect', { x: gx + c * cell, y: gy + r * cell, width: cell, height: cell, fill: 'transparent' }, g);
      g.addEventListener('mouseenter', evt => showEdgeTip(evt, nodes[ve.edge.s].id, nodes[ve.edge.t].id, ve, setObj.num));
      g.addEventListener('mousemove', moveTip);
      g.addEventListener('mouseleave', hideTip);
    }
  }

  // Render same-partition shortcut arcs on Right margin (row-to-row) & Bottom margin (col-to-col)
  const maxRowBow = mini ? 38 : Math.min(72, W - (gx + gridW) - 10);
  const maxColBow = mini ? 26 : Math.min(54, H - (gy + gridH) - 10);

  for (const { r1, r2, ve } of rowShortcuts) {
    const y1 = gy + (r1 + 0.5) * cell;
    const y2 = gy + (r2 + 0.5) * cell;
    const x0 = gx + gridW + (mini ? 2 : 5);
    const span = (r2 - r1) / Math.max(1, nR - 1);
    const bow = Math.min(maxRowBow, (mini ? 7 : 14) + span * maxRowBow * 0.85);
    const isSel = selIdx >= 0 && (ve.edge.s === selIdx || ve.edge.t === selIdx);
    let op = mini ? 0.72 : (ve.weight >= 2 ? 0.92 : 0.72);
    if (selIdx >= 0) op = isSel ? 1 : 0.12;
    else if (twinHighlights && twinHighlights.size > 0) op = 0.22;
    drawParallelEdge(arcGroup, { x: x0, y: y1 }, { x: x0, y: y2 }, { x: x0 + bow, y: (y1 + y2) / 2 }, ve, nodes, { mini, opacity: op, setNum: setObj.num });
  }

  for (const { c1, c2, ve } of colShortcuts) {
    const x1 = gx + (c1 + 0.5) * cell;
    const x2 = gx + (c2 + 0.5) * cell;
    const y0 = gy + gridH + (mini ? 2 : 5);
    const span = (c2 - c1) / Math.max(1, nC - 1);
    const bow = Math.min(maxColBow, (mini ? 6 : 12) + span * maxColBow * 0.85);
    const isSel = selIdx >= 0 && (ve.edge.s === selIdx || ve.edge.t === selIdx);
    let op = mini ? 0.72 : (ve.weight >= 2 ? 0.92 : 0.72);
    if (selIdx >= 0) op = isSel ? 1 : 0.12;
    else if (twinHighlights && twinHighlights.size > 0) op = 0.22;
    drawParallelEdge(arcGroup, { x: x1, y: y0 }, { x: x2, y: y0 }, { x: (x1 + x2) / 2, y: y0 + bow }, ve, nodes, { mini, opacity: op, setNum: setObj.num });
  }

  if (!mini && (rowShortcuts.length || colShortcuts.length)) {
    const scLbl = svgEl('text', {
      x: gx + gridW + 6, y: gy - 6, 'font-size': 10, fill: 'var(--muted-foreground)', 'font-weight': 500,
    }, hdrGroup);
    scLbl.textContent = `Shortcuts (${rowShortcuts.length + colShortcuts.length})`;
  }

  // Render Row & Column Headers (with archetype/community color + maxBp bar / emblem gap hint)
  const headerOpacity = idx => {
    const n = nodes[idx];
    const isHiddenBySplash = (lens === 'splash' && n.minBp > 2);
    const isInactive = (lens !== 'all' && activeDeg[idx] === 0 && !isHiddenBySplash);
    const twinInfo = twinHighlights ? twinHighlights.get(n.id) : null;
    let op = 1;
    if (isHiddenBySplash) op = 0.15;
    else if (isInactive) op = 0.35;
    if (selIdx >= 0) op = (idx === selIdx || selNbrs.has(idx)) ? 1 : 0.22;
    else if (twinHighlights && twinHighlights.size > 0) op = twinInfo ? 1 : 0.25;
    return op;
  };

  const maxBarLen = mini ? 14 : 20;
  const bpScale = bp => Math.min(maxBarLen, (bp / 10) * maxBarLen);

  // Row headers (Left)
  rows.forEach((idx, r) => {
    const n = nodes[idx];
    const cy = gy + (r + 0.5) * cell;
    const fillCol = colorMode === 'archetype' ? traitArch[n.arch].color : COMM_COLORS[n.comm % COMM_COLORS.length];
    const twinInfo = twinHighlights ? twinHighlights.get(n.id) : null;
    const g = svgEl('g', { opacity: headerOpacity(idx), class: mini ? '' : 'node-group' }, hdrGroup);

    // Bar showing roster size vs maxBp (emblem gap extension)
    const uLen = bpScale(Math.min(n.u, n.maxBp));
    const bpLen = bpScale(n.maxBp);
    if (bpLen > uLen + 0.5) {
      svgEl('rect', { x: gx - 4 - bpLen, y: cy - (mini ? 2 : 3.2), width: bpLen - uLen, height: mini ? 4 : 6.4, fill: fillCol, 'fill-opacity': 0.32, rx: 1 }, g);
    }
    svgEl('rect', { x: gx - 4 - uLen, y: cy - (mini ? 2 : 3.2), width: Math.max(2, uLen), height: mini ? 4 : 6.4, fill: fillCol, rx: 1 }, g);

    if (!mini) {
      if (idx === selIdx || twinInfo) {
        svgEl('rect', { x: 4, y: gy + r * cell + 1, width: gx - 6, height: cell - 2, rx: 3, fill: idx === selIdx ? 'var(--primary)' : '#d97706', 'fill-opacity': 0.15 }, g);
      }
      const txt = svgEl('text', {
        x: gx - 7 - maxBarLen, y: cy + 3.5, 'text-anchor': 'end',
        'font-size': 10.5, 'font-weight': (idx === selIdx || twinInfo) ? 700 : 500,
        fill: 'var(--foreground)',
      }, g);
      const shortName = n.id.length > 13 ? n.id.slice(0, 12) + '…' : n.id;
      txt.textContent = twinInfo ? `${shortName} (${Math.round(twinInfo.sim * 100)}%)` : `${shortName} ·${n.maxBp}`;

      svgEl('rect', { x: 2, y: gy + r * cell, width: gx - 2, height: cell, fill: 'transparent' }, g);
      g.addEventListener('mouseenter', evt => showNodeTip(evt, setObj, n, traitArch));
      g.addEventListener('mousemove', moveTip);
      g.addEventListener('mouseleave', hideTip);
      g.addEventListener('click', () => onNodeClick && onNodeClick(side, setObj, n));
    }
  });

  // Column headers (Top)
  cols.forEach((idx, c) => {
    const n = nodes[idx];
    const cx = gx + (c + 0.5) * cell;
    const fillCol = colorMode === 'archetype' ? traitArch[n.arch].color : COMM_COLORS[n.comm % COMM_COLORS.length];
    const twinInfo = twinHighlights ? twinHighlights.get(n.id) : null;
    const g = svgEl('g', { opacity: headerOpacity(idx), class: mini ? '' : 'node-group' }, hdrGroup);

    const uLen = bpScale(Math.min(n.u, n.maxBp));
    const bpLen = bpScale(n.maxBp);
    if (bpLen > uLen + 0.5) {
      svgEl('rect', { x: cx - (mini ? 2 : 3.2), y: gy - 4 - bpLen, width: mini ? 4 : 6.4, height: bpLen - uLen, fill: fillCol, 'fill-opacity': 0.32, rx: 1 }, g);
    }
    svgEl('rect', { x: cx - (mini ? 2 : 3.2), y: gy - 4 - uLen, width: mini ? 4 : 6.4, height: Math.max(2, uLen), fill: fillCol, rx: 1 }, g);

    if (!mini) {
      const ly = gy - 7 - maxBarLen;
      const txt = svgEl('text', {
        x: cx, y: ly, 'text-anchor': 'start',
        'font-size': 10.5, 'font-weight': (idx === selIdx || twinInfo) ? 700 : 500,
        fill: (idx === selIdx) ? 'var(--primary)' : (twinInfo ? '#d97706' : 'var(--foreground)'),
        transform: `rotate(-45 ${cx.toFixed(1)} ${ly.toFixed(1)})`,
      }, g);
      const shortName = n.id.length > 12 ? n.id.slice(0, 11) + '…' : n.id;
      txt.textContent = twinInfo ? `${shortName} (${Math.round(twinInfo.sim * 100)}%)` : `${shortName} ·${n.maxBp}`;

      svgEl('rect', { x: gx + c * cell, y: 4, width: cell, height: gy - 4, fill: 'transparent' }, g);
      g.addEventListener('mouseenter', evt => showNodeTip(evt, setObj, n, traitArch));
      g.addEventListener('mousemove', moveTip);
      g.addEventListener('mouseleave', hideTip);
      g.addEventListener('click', () => onNodeClick && onNodeClick(side, setObj, n));
    }
  });

  // Disconnected islands (bottom-left badge in full mode)
  if (!mini && islands.length) {
    islands.forEach((idx, k) => {
      const n = nodes[idx];
      const fillCol = traitArch[n.arch].color;
      const twinInfo = twinHighlights ? twinHighlights.get(n.id) : null;
      const ix = 12 + k * 104, iy = H - 22;
      const g = svgEl('g', { class: 'node-group', opacity: headerOpacity(idx) }, hdrGroup);
      svgEl('rect', {
        x: ix, y: iy - 10, width: 96, height: 20, rx: 10,
        fill: fillCol, 'fill-opacity': 0.16,
        stroke: (idx === selIdx) ? 'var(--primary)' : (twinInfo ? '#d97706' : fillCol),
        'stroke-width': (idx === selIdx || twinInfo) ? 1.8 : 1,
      }, g);
      const t = svgEl('text', { x: ix + 48, y: iy + 3.5, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 600, fill: 'var(--foreground)' }, g);
      t.textContent = `${n.id} (Island)`;
      g.addEventListener('mouseenter', evt => showNodeTip(evt, setObj, n, traitArch));
      g.addEventListener('mousemove', moveTip);
      g.addEventListener('mouseleave', hideTip);
      g.addEventListener('click', () => onNodeClick && onNodeClick(side, setObj, n));
    });
  }

  return { visibleEdgeCount: visibleEdges.length };
}
