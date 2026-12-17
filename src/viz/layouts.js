import { splitPartitions } from './svg.js';

// Deterministic cached force-directed layout so graph topology shapes silhouette
const forceCache = new Map();
export function computeForceLayout(setObj, W, H) {
  const cacheKey = `${setObj.num}_${W}_${H}`;
  if (forceCache.has(cacheKey)) return forceCache.get(cacheKey);

  const nodes = setObj.nodes;
  const N = nodes.length;
  const islands = [];
  const active = [];
  nodes.forEach((n, i) => {
    if (n.deg === 0) islands.push(i);
    else active.push(i);
  });

  const M = active.length;
  const idxMap = new Map(active.map((origIdx, k) => [origIdx, k]));
  const maxDeg = Math.max(1, ...active.map(i => nodes[i].deg));

  // Deterministic initial coordinates grouped lightly by community, hubs nearer center
  const sortedActive = [...active].sort((a, b) => (nodes[a].comm - nodes[b].comm) || (nodes[b].deg - nodes[a].deg) || nodes[a].id.localeCompare(nodes[b].id));
  const orderPos = new Map(sortedActive.map((origIdx, r) => [origIdx, r]));

  const xs = new Array(M);
  const ys = new Array(M);
  for (let k = 0; k < M; k++) {
    const orig = active[k];
    const rank = orderPos.get(orig);
    const ang = -Math.PI / 2 + (2 * Math.PI * rank) / Math.max(M, 1);
    const rad = 0.25 + 0.75 * (1 - nodes[orig].deg / (maxDeg + 1));
    xs[k] = Math.cos(ang) * rad * 100;
    ys[k] = Math.sin(ang) * rad * 100;
  }

  const simEdges = [];
  for (const e of setObj.edges) {
    const a = idxMap.get(e.s), b = idxMap.get(e.t);
    if (a !== undefined && b !== undefined) simEdges.push([a, b, e.w]);
  }

  const area = 240 * 240;
  const kLen = Math.sqrt(area / Math.max(M, 1)) * 0.92;
  const iters = 160;
  const fx = new Array(M);
  const fy = new Array(M);

  for (let it = 0; it < iters; it++) {
    const temp = 28 * Math.pow(1 - it / iters, 1.4) + 0.4;
    for (let i = 0; i < M; i++) { fx[i] = 0; fy[i] = 0; }

    // Pairwise repulsion
    for (let i = 0; i < M; i++) {
      for (let j = i + 1; j < M; j++) {
        let dx = xs[i] - xs[j];
        let dy = ys[i] - ys[j];
        let dist = Math.hypot(dx, dy);
        if (dist < 0.01) { dx = 0.1 * ((i + 1) % 3 - 1); dy = 0.1; dist = 0.15; }
        const rep = (kLen * kLen) / dist;
        const rx = (dx / dist) * rep;
        const ry = (dy / dist) * rep;
        fx[i] += rx; fy[i] += ry;
        fx[j] -= rx; fy[j] -= ry;
      }
    }

    // Edge attraction (stronger for w>=2 railroaded pairs)
    for (const [a, b, w] of simEdges) {
      const dx = xs[b] - xs[a];
      const dy = ys[b] - ys[a];
      const dist = Math.hypot(dx, dy) || 0.01;
      const weightMul = 1 + 0.55 * (w - 1);
      const att = ((dist * dist) / kLen) * 0.52 * weightMul;
      const ax = (dx / dist) * att;
      const ay = (dy / dist) * att;
      fx[a] += ax; fy[a] += ay;
      fx[b] -= ax; fy[b] -= ay;
    }

    // Gentle center gravity to keep loose components coherent
    for (let i = 0; i < M; i++) {
      fx[i] -= xs[i] * 0.045;
      fy[i] -= ys[i] * 0.045;
    }

    for (let i = 0; i < M; i++) {
      const disp = Math.hypot(fx[i], fy[i]) || 1;
      const step = Math.min(disp, temp);
      xs[i] += (fx[i] / disp) * step;
      ys[i] += (fy[i] / disp) * step;
    }
  }

  // Aspect-preserving normalization into canvas bounds
  const mini = W < 300;
  const padX = mini ? 16 : 56;
  const padY = mini ? 14 : 34;
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const spanX = (maxX - minX) || 1, spanY = (maxY - minY) || 1;
  const availW = W - padX * 2, availH = H - padY * 2;
  const sc = Math.min(availW / spanX, availH / spanY);
  const ox = (W - spanX * sc) / 2;
  const oy = (H - spanY * sc) / 2;

  const pxs = xs.map(x => ox + (x - minX) * sc);
  const pys = ys.map(y => oy + (y - minY) * sc);

  // Post-normalization elliptical de-overlap so dense central nodes & labels never collide
  const rxF = mini ? 13 : 48;
  const ryF = mini ? 12 : 36;
  for (let it = 0; it < 42; it++) {
    for (let i = 0; i < M; i++) {
      for (let j = i + 1; j < M; j++) {
        let dx = (pxs[i] - pxs[j]) / rxF;
        let dy = (pys[i] - pys[j]) / ryF;
        let d = Math.hypot(dx, dy);
        if (d < 1) {
          if (d < 0.01) { dx = (i % 2 ? 0.5 : -0.5); dy = 0.25; d = 0.56; }
          const push = (1 - d) * 0.42;
          const ux = (dx / d) * push * rxF;
          const uy = (dy / d) * push * ryF;
          pxs[i] += ux; pys[i] += uy;
          pxs[j] -= ux; pys[j] -= uy;
        }
      }
    }
    for (let i = 0; i < M; i++) {
      pxs[i] = Math.max(padX, Math.min(W - padX, pxs[i]));
      pys[i] = Math.max(padY, Math.min(H - padY - (mini ? 0 : 8), pys[i]));
    }
  }

  const pos = new Array(N);
  for (let k = 0; k < M; k++) {
    const px = pxs[k], py = pys[k];
    const ang = Math.atan2(py - H / 2, px - W / 2);
    pos[active[k]] = { x: px, y: py, ang, ring: 'force' };
  }
  islands.forEach((idx, k) => {
    pos[idx] = { x: W - (mini ? 18 : 46), y: H - (mini ? 14 : 28) - k * 28, ang: 0, ring: 'island' };
  });

  forceCache.set(cacheKey, pos);
  return pos;
}

// Compute deterministic canonical layout for a set
export function computeLayout(setObj, mode, W = 560, H = 460) {
  const cx = W / 2, cy = H / 2;
  const nodes = setObj.nodes;
  const pos = new Array(nodes.length);
  const mini = W < 300;

  // Identify disconnected islands (deg === 0)
  const islands = [];
  const active = [];
  nodes.forEach((n, i) => {
    if (n.deg === 0) islands.push(i);
    else active.push(i);
  });

  if (mode === 'dualring') {
    // Partition 0 vs 1 (larger partition on outer ring)
    const p0 = active.filter(i => nodes[i].part === 0);
    const p1 = active.filter(i => nodes[i].part === 1);
    const outer = p0.length >= p1.length ? p0 : p1;
    const inner = p0.length >= p1.length ? p1 : p0;

    // Sort each ring by (community, -units, id) so communities align radially
    const sortFn = (a, b) => (nodes[a].comm - nodes[b].comm) || (nodes[b].u - nodes[a].u) || nodes[a].id.localeCompare(nodes[b].id);
    outer.sort(sortFn);
    inner.sort(sortFn);

    const rOut = Math.min(W, H) * 0.405;
    const rIn = Math.min(W, H) * 0.215;

    outer.forEach((idx, k) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * k) / Math.max(outer.length, 1);
      pos[idx] = { x: cx + rOut * Math.cos(ang), y: cy + rOut * Math.sin(ang), ang, ring: 'outer' };
    });
    inner.forEach((idx, k) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * (k + 0.5)) / Math.max(inner.length, 1);
      pos[idx] = { x: cx + rIn * Math.cos(ang), y: cy + rIn * Math.sin(ang), ang, ring: 'inner' };
    });
    islands.forEach((idx, k) => {
      pos[idx] = { x: cx + (k - (islands.length - 1) / 2) * 34, y: cy, ang: 0, ring: 'island' };
    });
  } else if (mode === 'community') {
    // Community orbital clusters
    const comms = new Map();
    active.forEach(i => {
      const c = nodes[i].comm;
      if (!comms.has(c)) comms.set(c, []);
      comms.get(c).push(i);
    });
    const commKeys = Array.from(comms.keys()).sort((a, b) => comms.get(b).length - comms.get(a).length);
    const K = commKeys.length;
    const bigR = Math.min(W, H) * 0.285;

    commKeys.forEach((ck, ci) => {
      const group = comms.get(ck).sort((a, b) => nodes[b].deg - nodes[a].deg);
      const cAng = -Math.PI / 2 + (2 * Math.PI * ci) / Math.max(K, 1);
      const gcx = cx + (K > 1 ? bigR * Math.cos(cAng) : 0);
      const gcy = cy + (K > 1 ? bigR * Math.sin(cAng) : 0);
      const subR = mini ? Math.min(34, 10 + group.length * 4) : Math.min(82, 24 + group.length * 9.5);
      group.forEach((idx, k) => {
        if (group.length === 1) {
          pos[idx] = { x: gcx, y: gcy, ang: cAng, ring: 'cluster' };
        } else {
          const a = cAng + (2 * Math.PI * k) / group.length;
          pos[idx] = { x: gcx + subR * Math.cos(a), y: gcy + subR * Math.sin(a), ang: a, ring: 'cluster' };
        }
      });
    });
    islands.forEach((idx, k) => {
      pos[idx] = { x: W - (mini ? 18 : 44), y: H - (mini ? 14 : 34) - k * 28, ang: 0, ring: 'island' };
    });
  } else if (mode === 'loom') {
    // Two-column Bipartite Loom sorted top-to-bottom by maxBp (tall verticals at top, small <=5 at bottom)
    const [leftCol, rightCol] = splitPartitions(nodes, active);
    const sortLoom = (a, b) => (nodes[b].maxBp - nodes[a].maxBp) || (nodes[b].u - nodes[a].u) || (nodes[b].deg - nodes[a].deg) || nodes[a].id.localeCompare(nodes[b].id);
    leftCol.sort(sortLoom);
    rightCol.sort(sortLoom);

    const xL = mini ? W * 0.26 : W * 0.305;
    const xR = mini ? W * 0.74 : W * 0.695;
    const yTop = mini ? 15 : 38;
    const yBot = mini ? 176 : H - 30;
    const placeCol = (col, x, sideTag) => {
      const n = col.length;
      col.forEach((idx, k) => {
        const y = n <= 1 ? (yTop + yBot) / 2 : yTop + ((yBot - yTop) * k) / (n - 1);
        pos[idx] = { x, y, ang: sideTag === 'loomL' ? Math.PI : 0, ring: sideTag };
      });
    };
    placeCol(leftCol, xL, 'loomL');
    placeCol(rightCol, xR, 'loomR');
    // Place disconnected islands neatly in bottom-left margin clear of columns and centered footer label
    islands.forEach((idx, k) => {
      pos[idx] = { x: mini ? 14 : 24, y: H - (mini ? 10 : 18) - k * 24, ang: 0, ring: 'loomIsland' };
    });

    // Compute dynamic band cut Ys for >=7 BP and <=5 BP per column
    const bandCut = (col, pred) => {
      const cnt = col.filter(i => pred(nodes[i])).length;
      if (cnt === 0) return yTop - (mini ? 5 : 10);
      if (cnt === col.length) return yBot + (mini ? 5 : 10);
      return (pos[col[cnt - 1]].y + pos[col[cnt]].y) / 2;
    };
    pos.meta = {
      xL, xR, yTop, yBot, leftCol, rightCol,
      y7L: bandCut(leftCol, n => n.maxBp >= 7),
      y7R: bandCut(rightCol, n => n.maxBp >= 7),
      y5L: bandCut(leftCol, n => n.maxBp >= 6),
      y5R: bandCut(rightCol, n => n.maxBp >= 6),
    };
  } else if (mode === 'force') {
    return computeForceLayout(setObj, W, H);
  } else if (mode === 'skyline') {
    // Semantic Cost (X) x Verticality maxBp (Y) Skyline with fixed comparable axes
    const pad = mini ? { l: 14, r: 14, t: 12, b: 14 } : { l: 48, r: 34, t: 24, b: 42 };
    const pW = W - pad.l - pad.r;
    const pH = H - pad.t - pad.b;
    const minC = 1.8, maxC = 4.2;
    const minBp = 1.5, maxBp = 10.6;
    const sx = c => pad.l + (Math.max(0, Math.min(1, (c - minC) / (maxC - minC)))) * pW;
    const sy = bp => pad.t + pH - (Math.max(0, Math.min(1, (bp - minBp) / (maxBp - minBp)))) * pH;

    // Deterministic tiny horizontal tie-break jitter for identical (mc, maxBp) pairs
    const pts = nodes.map((n, idx) => {
      const tx = sx(n.mc);
      const ty = sy(Math.min(10.2, n.maxBp));
      const jx = ((idx % 5) - 2) * (mini ? 0.3 : 0.8);
      return { x: tx + jx, y: ty, tx, ty };
    });

    // Label-aware elliptical de-overlap preserving verticality & cost ordering
    const rxS = mini ? 11 : 58;
    const ryS = mini ? 10 : 30;
    const totalIt = 72;
    for (let it = 0; it < totalIt; it++) {
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          let dx = (pts[i].x - pts[j].x) / rxS;
          let dy = (pts[i].y - pts[j].y) / ryS;
          let d = Math.hypot(dx, dy);
          if (d < 1) {
            if (d < 0.01) { dx = (i % 2 ? 0.6 : -0.6); dy = 0.25; d = 0.65; }
            const push = (1 - d) * 0.44;
            const ux = (dx / d) * push * rxS;
            const uy = (dy / d) * push * ryS;
            pts[i].x += ux; pts[i].y += uy;
            pts[j].x -= ux; pts[j].y -= uy;
          }
        }
      }
      // Soft anchor during early iterations, pure collision relaxation at the end
      const pull = it < 44 ? 0.05 : 0.008;
      for (let i = 0; i < pts.length; i++) {
        pts[i].x += (pts[i].tx - pts[i].x) * pull;
        pts[i].y += (pts[i].ty - pts[i].y) * (pull * 1.6);
        pts[i].x = Math.max(pad.l + (mini ? 4 : 20), Math.min(W - pad.r - (mini ? 4 : 20), pts[i].x));
        pts[i].y = Math.max(pad.t + (mini ? 4 : 12), Math.min(H - pad.b - (mini ? 4 : 16), pts[i].y));
      }
    }

    pts.forEach((pt, i) => {
      pos[i] = { x: pt.x, y: pt.y, ang: 0, ring: 'skyline' };
    });
    pos.meta = { pad, pW, pH, sx, sy };
  }
  return pos;
}

export function filterEdgeByLens(edge, nodes, lens) {
  if (lens === 'all') return { visible: true, weight: edge.w, champs: edge.c, mc: edge.mc };
  if (lens === 'late') {
    const cs = edge.c.filter(x => x[1] >= 4);
    if (!cs.length) return { visible: false };
    return { visible: true, weight: cs.length, champs: cs, mc: cs.reduce((s, x) => s + x[1], 0) / cs.length };
  }
  if (lens === 'early') {
    const cs = edge.c.filter(x => x[1] <= 3);
    if (!cs.length) return { visible: false };
    return { visible: true, weight: cs.length, champs: cs, mc: cs.reduce((s, x) => s + x[1], 0) / cs.length };
  }
  if (lens === 'splash') {
    if (nodes[edge.s].minBp <= 2 && nodes[edge.t].minBp <= 2) return { visible: true, weight: edge.w, champs: edge.c, mc: edge.mc };
    return { visible: false };
  }
  if (lens === 'double') {
    if (edge.w >= 2) return { visible: true, weight: edge.w, champs: edge.c, mc: edge.mc };
    return { visible: false };
  }
  if (lens === 'shortcut') {
    if (edge.sc) return { visible: true, weight: edge.w, champs: edge.c, mc: edge.mc };
    return { visible: false };
  }
  return { visible: true, weight: edge.w, champs: edge.c, mc: edge.mc };
}
