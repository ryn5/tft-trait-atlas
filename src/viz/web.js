import { COMM_COLORS, COST_COLORS } from '../config/constants.js';
import { hideTip, moveTip } from '../ui/tooltip.js';
import { computeLayout, filterEdgeByLens } from './layouts.js';
import { renderMatrix } from './matrix.js';
import { arcPath, drawParallelEdge, showNodeTip, svgEl } from './svg.js';

// Render full interactive trait web into an SVG
export function renderWeb(svgEl, setObj, opts = {}) {
  const {
    lens = 'all',
    layout = 'dualring',
    colorMode = 'archetype',
    mini = false,
    side = null,
    selectedTraitId = null,
    twinHighlights = null, // Map<traitId, { rank, sim }>
    traitArch = {},
    onNodeClick = null,
  } = opts;

  if (layout === 'matrix') {
    return renderMatrix(svgEl, setObj, opts);
  }

  svgEl.innerHTML = '';
  const W = mini ? 240 : 560;
  const H = mini ? 190 : 460;
  const pos = computeLayout(setObj, layout, W, H);
  const nodes = setObj.nodes;

  // Layout-specific visual guides
  if (layout === 'dualring' && !mini) {
    const cx = W / 2, cy = H / 2;
    svgEl('circle', { cx, cy, r: Math.min(W, H) * 0.405, fill: 'none', stroke: 'var(--border)', 'stroke-dasharray': '3 4', 'stroke-opacity': '0.55' }, svgEl);
    svgEl('circle', { cx, cy, r: Math.min(W, H) * 0.215, fill: 'none', stroke: 'var(--border)', 'stroke-dasharray': '3 4', 'stroke-opacity': '0.55' }, svgEl);
  } else if (layout === 'loom' && pos.meta) {
    const { xL, xR, yTop, yBot, y7L, y7R, y5L, y5R } = pos.meta;
    const padT = mini ? 4 : 14;
    const padB = mini ? 4 : 14;
    const topY = yTop - padT;
    const botY = yBot + padB;
    const midX = (xL + xR) / 2;

    // Amber top band (>=7 BP verticals) & Teal bottom band (<=5 BP wide traits)
    if (y7L > topY || y7R > topY) {
      const d7 = `M ${xL - (mini ? 24 : 52)} ${topY} L ${xR + (mini ? 24 : 52)} ${topY} L ${xR + (mini ? 24 : 52)} ${Math.max(topY, y7R)} L ${midX + 12} ${Math.max(topY, y7R)} L ${midX - 12} ${Math.max(topY, y7L)} L ${xL - (mini ? 24 : 52)} ${Math.max(topY, y7L)} Z`;
      svgEl('path', { d: d7, fill: '#d97706', 'fill-opacity': mini ? 0.11 : 0.08 }, svgEl);
      const line7 = `M ${xL - (mini ? 24 : 52)} ${Math.max(topY, y7L)} L ${midX - 12} ${Math.max(topY, y7L)} L ${midX + 12} ${Math.max(topY, y7R)} L ${xR + (mini ? 24 : 52)} ${Math.max(topY, y7R)}`;
      svgEl('path', { d: line7, fill: 'none', stroke: '#d97706', 'stroke-opacity': 0.55, 'stroke-dasharray': '4 3', 'stroke-width': mini ? 0.9 : 1.1 }, svgEl);
    }
    if (y5L < botY || y5R < botY) {
      const d5 = `M ${xL - (mini ? 24 : 52)} ${Math.min(botY, y5L)} L ${midX - 12} ${Math.min(botY, y5L)} L ${midX + 12} ${Math.min(botY, y5R)} L ${xR + (mini ? 24 : 52)} ${Math.min(botY, y5R)} L ${xR + (mini ? 24 : 52)} ${botY} L ${xL - (mini ? 24 : 52)} ${botY} Z`;
      svgEl('path', { d: d5, fill: '#0d9488', 'fill-opacity': mini ? 0.1 : 0.07 }, svgEl);
      const line5 = `M ${xL - (mini ? 24 : 52)} ${Math.min(botY, y5L)} L ${midX - 12} ${Math.min(botY, y5L)} L ${midX + 12} ${Math.min(botY, y5R)} L ${xR + (mini ? 24 : 52)} ${Math.min(botY, y5R)}`;
      svgEl('path', { d: line5, fill: 'none', stroke: '#0d9488', 'stroke-opacity': 0.5, 'stroke-dasharray': '4 3', 'stroke-width': mini ? 0.9 : 1.1 }, svgEl);
    }

    if (!mini) {
      const addTag = (x, y, txt, col, anchor = 'middle') => {
        const t = svgEl('text', { x, y, 'text-anchor': anchor, 'font-size': 10, 'font-weight': 600, fill: col, 'fill-opacity': 0.85 }, svgEl);
        t.textContent = txt;
      };
      addTag(xL, 14, `Partition A (${pos.meta.leftCol.length})`, 'var(--muted-foreground)');
      addTag(xR, 14, `Partition B (${pos.meta.rightCol.length})`, 'var(--muted-foreground)');
      addTag(midX, 14, '↑ 7+ BP Verticals', '#d97706');
      addTag(midX, H - 6, '↓ ≤5 BP Wide / Small', '#0d9488');
    }
  } else if (layout === 'skyline' && pos.meta) {
    const { pad, pW, pH, sx, sy } = pos.meta;
    const y7 = sy(6.5);
    const y5 = sy(5.5);
    svgEl('rect', { x: pad.l, y: pad.t, width: pW, height: Math.max(0, y7 - pad.t), fill: '#d97706', 'fill-opacity': mini ? 0.1 : 0.07 }, svgEl);
    svgEl('rect', { x: pad.l, y: y5, width: pW, height: Math.max(0, pad.t + pH - y5), fill: '#0d9488', 'fill-opacity': mini ? 0.1 : 0.07 }, svgEl);
    svgEl('line', { x1: pad.l, y1: y7, x2: pad.l + pW, y2: y7, stroke: '#d97706', 'stroke-opacity': 0.5, 'stroke-dasharray': '4 3', 'stroke-width': 1 }, svgEl);
    svgEl('line', { x1: pad.l, y1: y5, x2: pad.l + pW, y2: y5, stroke: '#0d9488', 'stroke-opacity': 0.5, 'stroke-dasharray': '4 3', 'stroke-width': 1 }, svgEl);

    if (!mini) {
      for (const bp of [2, 4, 6, 8, 10]) {
        const py = sy(bp);
        svgEl('line', { x1: pad.l, y1: py, x2: pad.l + pW, y2: py, stroke: 'var(--border)', 'stroke-opacity': 0.45 }, svgEl);
        const t = svgEl('text', { x: pad.l - 7, y: py + 3.5, 'text-anchor': 'end', 'font-size': 10.5, fill: 'var(--muted-foreground)' }, svgEl);
        t.textContent = String(bp);
      }
      for (const c of [2, 2.5, 3, 3.5, 4]) {
        const px = sx(c);
        svgEl('line', { x1: px, y1: pad.t, x2: px, y2: pad.t + pH, stroke: 'var(--border)', 'stroke-opacity': 0.45 }, svgEl);
        const t = svgEl('text', { x: px, y: pad.t + pH + 15, 'text-anchor': 'middle', 'font-size': 10.5, fill: 'var(--muted-foreground)' }, svgEl);
        t.textContent = `${c}c`;
      }
      const xLbl = svgEl('text', { x: pad.l + pW / 2, y: H - 6, 'text-anchor': 'middle', 'font-size': 10.5, fill: 'var(--muted-foreground)' }, svgEl);
      xLbl.textContent = 'Mean Champion Cost (≤2c Reroll → 4c+ Late Splash)';
      const yLbl = svgEl('text', { x: 13, y: pad.t + pH / 2, 'text-anchor': 'middle', 'font-size': 10.5, fill: 'var(--muted-foreground)', transform: `rotate(-90 13 ${pad.t + pH / 2})` }, svgEl);
      yLbl.textContent = 'Max Breakpoint';
      const zTop = svgEl('text', { x: pad.l + pW - 4, y: pad.t + 12, 'text-anchor': 'end', 'font-size': 10, 'font-weight': 600, fill: '#d97706', 'fill-opacity': 0.85 }, svgEl);
      zTop.textContent = '7+ BP Verticals';
      const zBot = svgEl('text', { x: pad.l + pW - 4, y: pad.t + pH - 5, 'text-anchor': 'end', 'font-size': 10, 'font-weight': 600, fill: '#0d9488', 'fill-opacity': 0.85 }, svgEl);
      zBot.textContent = '≤5 BP Wide / Splash';
    }
  }

  // Compute visible edges & active node degrees under current lens
  const visibleEdges = [];
  const activeDeg = new Array(nodes.length).fill(0);
  for (const e of setObj.edges) {
    const fe = filterEdgeByLens(e, nodes, lens);
    if (fe.visible) {
      visibleEdges.push({ edge: e, ...fe });
      activeDeg[e.s]++;
      activeDeg[e.t]++;
    }
  }

  // Determine selected node index if on this side
  const selIdx = selectedTraitId ? nodes.findIndex(n => n.id === selectedTraitId) : -1;
  const selNbrs = new Set();
  if (selIdx >= 0) {
    for (const ve of visibleEdges) {
      if (ve.edge.s === selIdx) selNbrs.add(ve.edge.t);
      if (ve.edge.t === selIdx) selNbrs.add(ve.edge.s);
    }
  }

  const edgeGroup = svgEl('g', {}, svgEl);
  const nodeGroup = svgEl('g', {}, svgEl);

  // Draw edges as parallel exact-cost strands (1, 2, or 3 side-by-side lines)
  for (const ve of visibleEdges) {
    const p1 = pos[ve.edge.s], p2 = pos[ve.edge.t];
    const isSelEdge = selIdx >= 0 && (ve.edge.s === selIdx || ve.edge.t === selIdx);
    const baseSingleOp = layout === 'skyline' ? (mini ? 0.32 : 0.25) : (mini ? 0.56 : 0.46);
    const baseMultiOp = layout === 'skyline' ? (mini ? 0.68 : 0.76) : (mini ? 0.82 : 0.88);
    let opacity = ve.weight >= 2 ? baseMultiOp : baseSingleOp;
    if (selIdx >= 0) opacity = isSelEdge ? 0.96 : 0.08;
    else if (twinHighlights && twinHighlights.size > 0) opacity = 0.2;

    // Compute quadratic control point when curvature helps readability
    let ctrl = null;
    if (layout === 'dualring' && p1.ring === p2.ring && p1.ring !== 'island') {
      const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      const pull = p1.ring === 'outer' ? 0.16 : -0.18;
      ctrl = { x: mx + (W / 2 - mx) * pull, y: my + (H / 2 - my) * pull };
    } else if (layout === 'loom' && (p1.ring === 'loomL' || p1.ring === 'loomR') && p1.ring === p2.ring) {
      // Same-side bipartite shortcuts bow outward on the flanks!
      const dir = p1.ring === 'loomL' ? -1 : 1;
      const dist = Math.abs(p2.y - p1.y);
      const bow = Math.min(mini ? 46 : 86, (mini ? 15 : 28) + dist * (mini ? 0.24 : 0.25));
      ctrl = { x: p1.x + dir * bow, y: (p1.y + p2.y) / 2 };
      if (selIdx < 0 && !(twinHighlights && twinHighlights.size > 0)) {
        opacity = mini ? 0.78 : Math.max(opacity, 0.72);
      }
    }

    drawParallelEdge(edgeGroup, p1, p2, ctrl, ve, nodes, { mini, opacity, setNum: setObj.num });
  }

  // Draw nodes
  nodes.forEach((n, i) => {
    const p = pos[i];
    const compactNode = (layout === 'loom' || layout === 'skyline' || layout === 'force');
    const r = mini
      ? Math.max(3.0, Math.min(6.8, 2.0 + n.u * 0.48))
      : (compactNode
          ? Math.max(7.2, Math.min(13.5, 5.2 + n.u * 0.85))
          : Math.max(8, Math.min(17.5, 5.5 + n.u * 1.15)));

    const isHiddenBySplash = (lens === 'splash' && n.minBp > 2);
    const isInactiveUnderLens = (lens !== 'all' && activeDeg[i] === 0 && !isHiddenBySplash);
    const twinInfo = twinHighlights ? twinHighlights.get(n.id) : null;

    let nodeOpacity = 1;
    if (isHiddenBySplash) nodeOpacity = 0.12;
    else if (isInactiveUnderLens) nodeOpacity = 0.28;
    if (selIdx >= 0) {
      nodeOpacity = (i === selIdx || selNbrs.has(i)) ? 1 : 0.18;
    } else if (twinHighlights && twinHighlights.size > 0) {
      nodeOpacity = twinInfo ? 1 : 0.25;
    }

    const g = svgEl('g', { class: mini ? '' : 'node-group', opacity: nodeOpacity }, nodeGroup);

    const fillCol = colorMode === 'archetype'
      ? traitArch[n.arch].color
      : COMM_COLORS[n.comm % COMM_COLORS.length];

    // Twin / Selected outer pulse ring
    if (!mini && (i === selIdx || twinInfo)) {
      svgEl('circle', {
        cx: p.x, cy: p.y, r: r + 5.5,
        fill: 'none',
        stroke: i === selIdx ? 'var(--primary)' : '#d97706',
        'stroke-width': i === selIdx ? 2.5 : 2.2,
        'stroke-dasharray': twinInfo ? '4 2' : 'none',
      }, g);
    }

    // Core filled circle
    svgEl('circle', {
      cx: p.x, cy: p.y, r: r - (mini ? 0 : 2.2),
      fill: fillCol,
      'fill-opacity': mini ? 0.92 : 0.88,
      class: 'node-hit',
    }, g);

    // 5-segment TFT Cost Ring around perimeter + maxBp center numeral (full mode)
    if (!mini) {
      const totalU = n.cc.reduce((a, b) => a + b, 0) || 1;
      let ang = -Math.PI / 2;
      for (let c = 1; c <= 5; c++) {
        const cnt = n.cc[c - 1];
        if (!cnt) continue;
        const span = (cnt / totalU) * Math.PI * 2;
        if (cnt === totalU) {
          svgEl('circle', { cx: p.x, cy: p.y, r, fill: 'none', stroke: COST_COLORS[c], 'stroke-width': 2.6 }, g);
        } else {
          svgEl('path', {
            d: arcPath(p.x, p.y, r, ang + 0.04, ang + span - 0.04),
            fill: 'none',
            stroke: COST_COLORS[c],
            'stroke-width': 2.6,
            'stroke-linecap': 'round',
          }, g);
        }
        ang += span;
      }

      // Commitment vs splash indicator ring
      if (n.minBp <= 2) {
        svgEl('circle', {
          cx: p.x, cy: p.y, r: r + 2.6,
          fill: 'none', stroke: 'var(--muted-foreground)',
          'stroke-width': 0.8, 'stroke-dasharray': '2 2', 'stroke-opacity': 0.55,
        }, g);
      }

      // Max breakpoint numeral inside node center so verticality pops in every layout
      const bpTxt = svgEl('text', {
        x: p.x, y: p.y + (r >= 10 ? 3.2 : 2.8),
        'text-anchor': 'middle',
        'font-size': r >= 11 ? '9.5' : '8',
        'font-weight': '700',
        fill: '#ffffff',
        'pointer-events': 'none',
      }, g);
      bpTxt.textContent = String(n.maxBp);

      // Label positioned cleanly per layout
      let lx = p.x, ly = p.y;
      let anchor = 'middle';
      if (p.ring === 'outer' || p.ring === 'inner') {
        const labelR = r + (p.ring === 'outer' ? 11 : 12);
        lx = p.x + Math.cos(p.ang) * labelR;
        ly = p.y + Math.sin(p.ang) * labelR + 4;
        anchor = Math.cos(p.ang) > 0.25 ? 'start' : (Math.cos(p.ang) < -0.25 ? 'end' : 'middle');
      } else if (p.ring === 'loomL') {
        lx = p.x - r - 8;
        ly = p.y + 3.5;
        anchor = 'end';
      } else if (p.ring === 'loomR' || p.ring === 'loomIsland') {
        lx = p.x + r + 8;
        ly = p.y + 3.5;
        anchor = 'start';
      } else if (p.ring === 'force' || p.ring === 'skyline') {
        ly = p.y + r + 11.5;
      } else {
        ly = p.y + r + 12.5;
      }
      // Clamp inside viewBox
      lx = Math.max(8, Math.min(W - 8, lx));
      ly = Math.max(13, Math.min(H - 6, ly));

      const txt = svgEl('text', {
        x: lx, y: ly,
        'text-anchor': anchor,
        'font-size': compactNode ? '10.5' : '11.5',
        'font-weight': (i === selIdx || twinInfo) ? '700' : '500',
        fill: 'var(--foreground)',
        'paint-order': 'stroke',
        stroke: 'var(--card)',
        'stroke-width': '3.4',
        'stroke-linejoin': 'round',
      }, g);
      txt.textContent = twinInfo ? `${n.id} (${Math.round(twinInfo.sim * 100)}%)` : n.id;

      g.addEventListener('mouseenter', evt => showNodeTip(evt, setObj, n, traitArch));
      g.addEventListener('mousemove', moveTip);
      g.addEventListener('mouseleave', hideTip);
      g.addEventListener('click', () => onNodeClick && onNodeClick(side, setObj, n));
    }
  });

  return { visibleEdgeCount: visibleEdges.length };
}
