import { SET_ARCH_COPY } from '../config/copy.js';
import { state } from '../state.js';
import { hideTip, moveTip, showTip } from '../ui/tooltip.js';
import { svgEl } from '../viz/svg.js';

const ARCHETYPES_TEMPLATE = `
  <!-- Set Archetype Legend Cards -->
  <div id="setArchCards" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"></div>

  <!-- 2D Scatter Explorer + Historical Timeline -->
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-sm font-semibold">2D Structural Map of All 19 Sets</h2>
        <select id="scatterPreset" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs">
          <option value="wideVert">Wide vs Vertical (V7+/S5− vs Mod Q)</option>
          <option value="vertDepth">Breakpoint Verticality vs Roster Depth (7+ units)</option>
          <option value="pca">PCA Structural DNA (PC1 vs PC2)</option>
          <option value="gridGlue">Grid vs Glue (Bipartiteness vs 3-Core %)</option>
          <option value="flexLate">Modularity Q vs Late-Game 4/5c LCC</option>
        </select>
      </div>
      <svg id="scatterSvg" viewBox="0 0 540 360" class="w-full h-auto"></svg>
      <div id="scatterCaption" class="text-xs text-[var(--muted-foreground)]"></div>
    </div>

    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-sm font-semibold">7-Year Evolution (Set 1 → Set 19)</h2>
        <select id="timelineMetric" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs">
          <option value="v7s5">Vertical / Wide Ratio (V7+ ÷ S5−)</option>
          <option value="dens">Core Graph Density</option>
          <option value="modQ">Modularity Q (Silo Strength)</option>
          <option value="bipart">Bipartiteness (Origin × Class Grid)</option>
          <option value="c3">3-Core Glue Champions (%)</option>
          <option value="lateCC">Late-Game 4/5/7c Connectivity (%)</option>
          <option value="w2">Railroaded Pairs (w≥2 %)</option>
          <option value="embG">Vertical Emblem Gap (avg)</option>
          <option value="sg">Singleton 1-Unit Traits (count)</option>
          <option value="u7">Deep 7+-Unit Traits (count)</option>
        </select>
      </div>
      <svg id="timelineSvg" viewBox="0 0 540 360" class="w-full h-auto"></svg>
      <div id="timelineCaption" class="text-xs text-[var(--muted-foreground)]"></div>
    </div>
  </div>

  <!-- Set Twins & Opposites + Full 19-Set Table -->
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-2.5">
      <h2 class="text-sm font-semibold">Closest Set Twins (Click to Compare)</h2>
      <div id="topTwinsList" class="space-y-1.5 text-xs"></div>
    </div>
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-2.5">
      <h2 class="text-sm font-semibold">Most Structurally Opposite Sets (Click to Compare)</h2>
      <div id="topOppositesList" class="space-y-1.5 text-xs"></div>
    </div>
  </div>

  <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-3">
    <h2 class="text-sm font-semibold">Complete 19-Set Structural Table (Click a Column to Sort)</h2>
    <div class="overflow-x-auto">
      <table id="fullSetTable" class="w-full text-xs border-collapse">
        <thead>
          <tr class="border-b border-[var(--border)] text-[var(--muted-foreground)] text-left">
            <th class="py-2 pr-3 cursor-pointer hover:text-[var(--foreground)]" data-sort="num">Set</th>
            <th class="py-2 pr-3">Archetype</th>
            <th class="py-2 px-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="ch">Ch</th>
            <th class="py-2 px-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="tr">Tr</th>
            <th class="py-2 px-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="sg">Sg</th>
            <th class="py-2 px-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="v7">7+BP</th>
            <th class="py-2 px-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="s5">≤5BP</th>
            <th class="py-2 px-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="u7">7+ Units</th>
            <th class="py-2 px-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="v7s5">V7/S5</th>
            <th class="py-2 px-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="dens">Dens</th>
            <th class="py-2 px-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="modQ">ModQ</th>
            <th class="py-2 px-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="bipart">Biprt</th>
            <th class="py-2 px-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="c3">3C%</th>
            <th class="py-2 px-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="lateCC">LateCC</th>
            <th class="py-2 pl-2 text-right cursor-pointer hover:text-[var(--foreground)]" data-sort="embG">EmbG</th>
          </tr>
        </thead>
        <tbody id="fullSetTableBody"></tbody>
      </table>
    </div>
  </div>
`;

const TIMELINE_META = {
  v7s5: { fmt: (v) => v.toFixed(2), mul: 1, cap: 'Verticality surged in Sets 10–12 (peak 2.60 in Set 11), then dropped sharply in modern wide sets 17–18 (0.42–0.50).' },
  dens: { fmt: (v) => v.toFixed(3), mul: 1, cap: 'Core graph density climbed from Set 2’s all-time low (0.187) to Set 14’s all-time high (0.324).' },
  modQ: { fmt: (v) => v.toFixed(3), mul: 1, cap: 'Modularity dropped from rigid early grids (0.30–0.36) into dense flex webs (0.22), oscillating back up in Sets 17–18 (0.27–0.28).' },
  bipart: { fmt: (v) => v.toFixed(3), mul: 1, cap: 'Origin × Class bipartiteness stayed >0.92 in Sets 1–4, broke open in Set 7 (0.806), and stabilized around 0.84–0.90.' },
  c3: { fmt: (v) => v.toFixed(1) + '%', mul: 100, cap: '3-core glue units jumped from 6–9% (Sets 1–4) to 31% in Set 7, settling into a 12–20% modern band.' },
  lateCC: { fmt: (v) => Math.round(v) + '%', mul: 100, cap: 'Late-game 4/5/7c connectivity peaks at 96% in Sets 5, 6, and 19, vs. more segmented late packages in Sets 13, 17, 18 (54–61%).' },
  w2: { fmt: (v) => v.toFixed(1) + '%', mul: 100, cap: 'Railroaded 2+ shared-champ pairs peak in Set 16 (17.2%, 100-unit roster) and hit an all-time low in Set 17 (2.8%).' },
  embG: { fmt: (v) => v.toFixed(2), mul: 1, cap: 'Emblem gap peaked in Sets 7 & 10–12 (1.5–1.9), then hit 0.00 in Set 19 when Riot moved Prismatics to Quests.' },
  sg: { fmt: (v) => String(Math.round(v)), mul: 1, cap: 'Single-champion traits jumped from 1–5 per set (Sets 1–15) to 10–22 in Sets 16–19.' },
  u7: { fmt: (v) => String(Math.round(v)), mul: 1, cap: 'Deep 7+-unit traits hovered at 3–8 for 15 sets before exploding to 18 (Set 16) and 15 (Set 19) in the mega-roster era.' },
};

export function createArchetypesTab(container, { atlas, setsByLabel, switchTab }) {
  let mounted = false;
  const arc = state.archetypes;

  function openSetInCompare(setA, setB = null) {
    state.compare.setA = setA;
    if (setB !== null) state.compare.setB = setB;
    state.compare.selected = null;
    switchTab('compare');
  }

  function renderScatter() {
    const svg = document.getElementById('scatterSvg');
    svg.innerHTML = '';
    const W = 540;
    const H = 360;
    const pad = { l: 54, r: 26, t: 22, b: 44 };
    const pW = W - pad.l - pad.r;
    const pH = H - pad.t - pad.b;

    const presets = {
      wideVert: {
        xFn: (s) => s.m.v7s5, yFn: (s) => s.m.modQ, rFn: (s) => 5 + s.m.u7 * 0.55,
        xLab: 'Verticality Ratio (7+ BP ÷ ≤5 BP) →', yLab: 'Modularity Q (Siloed ↑)',
        cap: 'Right = tall 7+ vertical sets (Sets 10–12, 7); Left = wide small-trait sets (Sets 17–18, 19). Bubble size = deep 7+-unit traits (Sets 16 & 19 stand out!).',
      },
      vertDepth: {
        xFn: (s) => s.m.v7s5, yFn: (s) => s.m.u7, rFn: (s) => 5 + s.m.sg * 0.35,
        xLab: 'Breakpoint Verticality (V7+ ÷ S5−) →', yLab: 'Deep 7+-Unit Traits (count) ↑',
        cap: 'Reveals the two ways sets feel vertical: Breakpoint-Vertical (Sets 10–12, bottom-right) vs Mega-Roster Deep Bands (Sets 16 & 19, top). Bubble size = singletons.',
      },
      pca: {
        xFn: (s) => s.pca[0], yFn: (s) => s.pca[1], rFn: (s) => 6 + s.m.tr * 0.14,
        xLab: `PC1 (${atlas.pcaVar[0]}%): Classic Grid → Dense Web`, yLab: `PC2 (${atlas.pcaVar[1]}%): Late Soup → Emblem/Assort`,
        cap: '2D PCA embedding across all 14 standardized graph, cost, and breakpoint metrics. Click any set point to inspect it in the Comparator.',
      },
      gridGlue: {
        xFn: (s) => s.m.bipart, yFn: (s) => s.m.c3 * 100, rFn: (s) => 6 + s.m.cl * 26,
        xLab: 'Bipartiteness (1.0 = Strict Origin × Class Grid)', yLab: '3-Core Glue Champions (%) ↑',
        cap: 'Early sets sit bottom-right (strict grids, few 3-trait glue units). Set 7 peaks top-left (31% 3-core glue). Bubble size = clustering.',
      },
      flexLate: {
        xFn: (s) => s.m.modQ, yFn: (s) => s.m.lateCC * 100, rFn: (s) => 5 + s.m.dens * 22,
        xLab: 'Modularity Q (Blended Soup ← → Distinct Silos)', yLab: 'Late-Game 4/5/7c Connectivity (%) ↑',
        cap: 'Set 6 sits in the rare top-right sweet spot: clean early silos (Mod Q 0.300) + 96% late-game flex connectivity!',
      },
    };

    const cfg = presets[arc.scatterPreset];
    document.getElementById('scatterCaption').textContent = cfg.cap;

    const xs = atlas.sets.map(cfg.xFn);
    const ys = atlas.sets.map(cfg.yFn);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const dx = (maxX - minX) || 1;
    const dy = (maxY - minY) || 1;
    const x0 = minX - dx * 0.1;
    const x1 = maxX + dx * 0.1;
    const y0 = minY - dy * 0.12;
    const y1 = maxY + dy * 0.12;

    const sx = (v) => pad.l + ((v - x0) / (x1 - x0)) * pW;
    const sy = (v) => pad.t + pH - ((v - y0) / (y1 - y0)) * pH;

    for (let i = 0; i <= 4; i++) {
      const vx = x0 + ((x1 - x0) * i) / 4;
      const px = sx(vx);
      svgEl('line', { x1: px, y1: pad.t, x2: px, y2: pad.t + pH, stroke: 'var(--border)', 'stroke-opacity': 0.5 }, svg);
      const tx = svgEl('text', { x: px, y: pad.t + pH + 16, 'text-anchor': 'middle', 'font-size': 12, fill: 'var(--muted-foreground)' }, svg);
      tx.textContent = Math.abs(vx) >= 10 ? vx.toFixed(0) : vx.toFixed(2);

      const vy = y0 + ((y1 - y0) * i) / 4;
      const py = sy(vy);
      svgEl('line', { x1: pad.l, y1: py, x2: pad.l + pW, y2: py, stroke: 'var(--border)', 'stroke-opacity': 0.5 }, svg);
      const ty = svgEl('text', { x: pad.l - 8, y: py + 4, 'text-anchor': 'end', 'font-size': 12, fill: 'var(--muted-foreground)' }, svg);
      ty.textContent = Math.abs(vy) >= 10 ? vy.toFixed(0) : vy.toFixed(2);
    }

    const xl = svgEl('text', { x: pad.l + pW / 2, y: H - 6, 'text-anchor': 'middle', 'font-size': 12, fill: 'var(--muted-foreground)' }, svg);
    xl.textContent = cfg.xLab;
    const yl = svgEl('text', { x: 14, y: pad.t + pH / 2, 'text-anchor': 'middle', 'font-size': 12, fill: 'var(--muted-foreground)', transform: `rotate(-90 14 ${pad.t + pH / 2})` }, svg);
    yl.textContent = cfg.yLab;

    for (const s of atlas.sets) {
      const px = sx(cfg.xFn(s));
      const py = sy(cfg.yFn(s));
      const r = cfg.rFn(s);
      const col = atlas.setArch[s.arch].color;
      const g = svgEl('g', { style: 'cursor:pointer' }, svg);
      svgEl('circle', { cx: px, cy: py, r, fill: col, 'fill-opacity': 0.8, stroke: 'var(--card)', 'stroke-width': 1.8 }, g);
      const lbl = svgEl('text', {
        x: px + r + 4, y: py + 4, 'font-size': 12, 'font-weight': '600',
        fill: 'var(--foreground)', 'paint-order': 'stroke', stroke: 'var(--card)', 'stroke-width': 3,
      }, g);
      lbl.textContent = 'S' + s.num;

      g.addEventListener('mouseenter', (evt) => {
        showTip(evt, `
          <div class="font-semibold">${s.label}: ${s.title}</div>
          <div class="text-[11px] mb-1" style="color:${col}">${s.arch}</div>
          <div class="font-mono text-[11px] text-[var(--muted-foreground)]">
            V7+/S5−: <b>${s.m.v7s5.toFixed(2)}</b> (${s.m.v7} vs ${s.m.s5}) · Deep 7+ units: <b>${s.m.u7}</b><br/>
            Dens: <b>${s.m.dens.toFixed(3)}</b> · ModQ: <b>${s.m.modQ.toFixed(3)}</b> · LateCC: <b>${Math.round(s.m.lateCC * 100)}%</b><br/>
            3-Core Glue: <b>${(s.m.c3 * 100).toFixed(1)}%</b> · Singletons: <b>${s.m.sg}</b>
          </div>
        `);
      });
      g.addEventListener('mousemove', moveTip);
      g.addEventListener('mouseleave', hideTip);
      g.addEventListener('click', () => openSetInCompare(s.num));
    }
  }

  function renderTimeline() {
    const svg = document.getElementById('timelineSvg');
    svg.innerHTML = '';
    const W = 540;
    const H = 360;
    const pad = { l: 48, r: 22, t: 24, b: 40 };
    const pW = W - pad.l - pad.r;
    const pH = H - pad.t - pad.b;

    const mk = arc.timelineMetric;
    const cfg = TIMELINE_META[mk];
    document.getElementById('timelineCaption').textContent = cfg.cap;

    const vals = atlas.sets.map((s) => s.m[mk] * cfg.mul);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const dv = (maxV - minV) || 1;
    const y0 = Math.max(0, minV - dv * 0.12);
    const y1 = maxV + dv * 0.12;

    const sx = (i) => pad.l + (i / (atlas.sets.length - 1)) * pW;
    const sy = (v) => pad.t + pH - ((v - y0) / (y1 - y0)) * pH;

    for (let k = 0; k <= 4; k++) {
      const vy = y0 + ((y1 - y0) * k) / 4;
      const py = sy(vy);
      svgEl('line', { x1: pad.l, y1: py, x2: pad.l + pW, y2: py, stroke: 'var(--border)', 'stroke-opacity': 0.5 }, svg);
      const ty = svgEl('text', { x: pad.l - 8, y: py + 4, 'text-anchor': 'end', 'font-size': 12, fill: 'var(--muted-foreground)' }, svg);
      ty.textContent = cfg.fmt(vy);
    }

    const pathD = atlas.sets.map((_, i) => `${i === 0 ? 'M' : 'L'} ${sx(i).toFixed(1)} ${sy(vals[i]).toFixed(1)}`).join(' ');
    svgEl('path', { d: pathD, fill: 'none', stroke: 'var(--primary)', 'stroke-width': 2.2, 'stroke-opacity': 0.85 }, svg);

    atlas.sets.forEach((s, i) => {
      const px = sx(i);
      const py = sy(vals[i]);
      const col = atlas.setArch[s.arch].color;
      if (i % 2 === 0 || i === atlas.sets.length - 1) {
        const tx = svgEl('text', {
          x: px, y: pad.t + pH + 18, 'text-anchor': 'middle', 'font-size': 12,
          fill: 'var(--muted-foreground)', style: 'cursor:default', 'data-tip-kind': 'setName', 'data-tip-key': String(s.num),
        }, svg);
        tx.textContent = 'S' + s.num;
      }
      const g = svgEl('g', { style: 'cursor:pointer' }, svg);
      svgEl('circle', { cx: px, cy: py, r: 5.5, fill: col, stroke: 'var(--card)', 'stroke-width': 1.6 }, g);
      g.addEventListener('mouseenter', (evt) => {
        showTip(evt, `<div class="font-semibold">${s.label}: ${s.title}</div><div class="font-mono mt-0.5">Value: <b>${cfg.fmt(vals[i])}</b> · <span style="color:${col}">${s.arch}</span></div>`);
      });
      g.addEventListener('mousemove', moveTip);
      g.addEventListener('mouseleave', hideTip);
      g.addEventListener('click', () => openSetInCompare(s.num));
    });
  }

  function renderTwinsOpposites() {
    const renderPairList = (containerId, pairs, barColor) => {
      const elBox = document.getElementById(containerId);
      elBox.innerHTML = pairs.map(([a, b, cos]) => {
        const sa = setsByLabel[a];
        const sb = setsByLabel[b];
        const pct = Math.min(100, Math.round(Math.abs(cos) * 100));
        return `
          <button class="pair-jump w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:border-[var(--primary)]" data-a="${sa.num}" data-b="${sb.num}">
            <span class="font-medium truncate">${a} (${sa.title}) ↔ ${b} (${sb.title})</span>
            <span class="flex items-center gap-2 shrink-0 font-mono">
              <span class="hidden sm:inline-block w-14 h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
                <span class="block h-full rounded-full" style="width:${pct}%;background:${barColor}"></span>
              </span>
              <b style="color:${barColor}">${cos >= 0 ? '+' : ''}${cos.toFixed(3)}</b>
            </span>
          </button>`;
      }).join('');
      elBox.querySelectorAll('.pair-jump').forEach((btn) => {
        btn.addEventListener('click', () => openSetInCompare(Number(btn.dataset.a), Number(btn.dataset.b)));
      });
    };

    renderPairList('topTwinsList', atlas.sim.slice(0, 8), '#16a34a');
    renderPairList('topOppositesList', [...atlas.sim.slice(-8)].reverse(), '#e11d48');
  }

  function renderFullSetTable() {
    const k = arc.tableSort;
    const asc = arc.tableAsc;
    const sorted = [...atlas.sets].sort((a, b) => {
      const va = k === 'num' ? a.num : a.m[k];
      const vb = k === 'num' ? b.num : b.m[k];
      return asc ? va - vb : vb - va;
    });

    const tbody = document.getElementById('fullSetTableBody');
    tbody.innerHTML = sorted.map((s) => {
      const col = atlas.setArch[s.arch].color;
      return `
        <tr class="border-b border-[var(--border)] hover:bg-[var(--background)] cursor-pointer" data-num="${s.num}">
          <td class="py-2 pr-3 font-medium whitespace-nowrap">${s.label} <span class="text-[var(--muted-foreground)] font-normal">${s.title}</span></td>
          <td class="py-2 pr-3 whitespace-nowrap"><span class="px-1.5 py-0.5 rounded text-[11px] font-medium cursor-help" data-tip-kind="setArch" data-tip-key="${s.arch}" style="background:${col}20;color:${col}">${s.arch}</span>${s.unlocks ? ' <span class="px-1.5 py-0.5 rounded text-[10px] font-medium border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 cursor-help" data-tip-kind="unlockTag" data-tip-key="Unlocks">Unlocks</span>' : ''}</td>
          <td class="py-2 px-2 text-right font-mono">${s.m.ch}</td>
          <td class="py-2 px-2 text-right font-mono">${s.m.tr}</td>
          <td class="py-2 px-2 text-right font-mono">${s.m.sg}</td>
          <td class="py-2 px-2 text-right font-mono font-semibold">${s.m.v7}</td>
          <td class="py-2 px-2 text-right font-mono">${s.m.s5}</td>
          <td class="py-2 px-2 text-right font-mono">${s.m.u7}</td>
          <td class="py-2 px-2 text-right font-mono font-semibold">${s.m.v7s5.toFixed(2)}</td>
          <td class="py-2 px-2 text-right font-mono">${s.m.dens.toFixed(3)}</td>
          <td class="py-2 px-2 text-right font-mono">${s.m.modQ.toFixed(3)}</td>
          <td class="py-2 px-2 text-right font-mono">${s.m.bipart.toFixed(3)}</td>
          <td class="py-2 px-2 text-right font-mono">${(s.m.c3 * 100).toFixed(1)}%</td>
          <td class="py-2 px-2 text-right font-mono">${Math.round(s.m.lateCC * 100)}%</td>
          <td class="py-2 pl-2 text-right font-mono">${s.m.embG.toFixed(2)}</td>
        </tr>`;
    }).join('');

    tbody.querySelectorAll('tr').forEach((tr) => {
      tr.addEventListener('click', () => openSetInCompare(Number(tr.dataset.num)));
    });
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    container.innerHTML = ARCHETYPES_TEMPLATE;

    document.getElementById('scatterPreset').addEventListener('change', (e) => { arc.scatterPreset = e.target.value; renderScatter(); });
    document.getElementById('timelineMetric').addEventListener('change', (e) => { arc.timelineMetric = e.target.value; renderTimeline(); });

    container.querySelectorAll('#fullSetTable th[data-sort]').forEach((th) => {
      th.addEventListener('click', () => {
        const col = th.dataset.sort;
        if (arc.tableSort === col) arc.tableAsc = !arc.tableAsc;
        else { arc.tableSort = col; arc.tableAsc = (col === 'num'); }
        renderFullSetTable();
      });
    });
  }

  function render() {
    mount();
    const cardsEl = document.getElementById('setArchCards');
    cardsEl.innerHTML = Object.entries(atlas.setArch).map(([name, meta]) => {
      const members = atlas.sets.filter((s) => s.arch === name);
      return `
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold" style="color:${meta.color}">${name}</span>
            <span class="text-xs font-mono text-[var(--muted-foreground)]">${members.length} sets</span>
          </div>
          <p class="text-xs text-[var(--muted-foreground)] leading-relaxed">${(SET_ARCH_COPY[name] && SET_ARCH_COPY[name].box) || meta.desc}</p>
          <div class="flex flex-wrap gap-1 pt-1">
            ${members.map((m) => `<button class="arch-jump px-1.5 py-0.5 rounded text-[11px] font-mono border border-[var(--border)] hover:border-[var(--primary)]" data-num="${m.num}" data-tip-kind="setName" data-tip-key="${m.num}">S${m.num}</button>`).join('')}
          </div>
        </div>`;
    }).join('');

    cardsEl.querySelectorAll('.arch-jump').forEach((btn) => {
      btn.addEventListener('click', () => openSetInCompare(Number(btn.dataset.num)));
    });

    renderScatter();
    renderTimeline();
    renderTwinsOpposites();
    renderFullSetTable();
  }

  return { render };
}
