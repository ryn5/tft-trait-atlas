import { LENS_INFO } from '../config/constants.js';
import { state } from '../state.js';
import { renderChampIconHTML } from '../ui/champIcon.js';
import { sortedTraitChamps } from '../utils/dom.js';
import { cosineSim, getSetSim } from '../utils/math.js';
import { renderWeb } from '../viz/web.js';

const COMPARE_TEMPLATE = `
  <!-- Presets + Controls Bar -->
  <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 text-xs">
        <span class="text-[var(--muted-foreground)] font-medium mr-1">Matchups:</span>
        <button class="preset-btn px-2.5 py-1 rounded-md border border-[var(--border)] text-xs hover:border-[var(--primary)]" data-a="18" data-b="19">18 vs 19 (Wide vs Deep)</button>
        <button class="preset-btn px-2.5 py-1 rounded-md border border-[var(--border)] text-xs hover:border-[var(--primary)]" data-a="10" data-b="19">10 vs 19 (Music Opposites)</button>
        <button class="preset-btn px-2.5 py-1 rounded-md border border-[var(--border)] text-xs hover:border-[var(--primary)]" data-a="11" data-b="18">11 vs 18 (Peak Vertical vs Wide)</button>
        <button class="preset-btn px-2.5 py-1 rounded-md border border-[var(--border)] text-xs hover:border-[var(--primary)]" data-a="3" data-b="7">3 vs 7 (Grid vs 3-Trait Soup)</button>
        <button class="preset-btn px-2.5 py-1 rounded-md border border-[var(--border)] text-xs hover:border-[var(--primary)]" data-a="9" data-b="13">9 vs 13 (Closest Twins)</button>
        <button class="preset-btn px-2.5 py-1 rounded-md border border-[var(--border)] text-xs hover:border-[var(--primary)]" data-a="6" data-b="14">6 vs 14 (Flex Legends)</button>
      </div>
      <div class="flex items-center gap-2 text-xs">
        <label class="text-[var(--muted-foreground)]">Layout:</label>
        <select id="layoutSelect" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs text-[var(--foreground)]">
          <option value="dualring">Dual-Ring (Origin / Class)</option>
          <option value="community">Community Clusters</option>
          <option value="loom">Bipartite Loom (Max BP Split)</option>
          <option value="matrix">Origin × Class Matrix</option>
          <option value="force">Force-Directed Topology</option>
          <option value="skyline">Cost × Verticality Skyline</option>
        </select>
        <label class="text-[var(--muted-foreground)] ml-1">Node Fill:</label>
        <select id="colorModeSelect" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs text-[var(--foreground)]">
          <option value="archetype">Trait Archetype</option>
          <option value="community">Louvain Community</option>
        </select>
      </div>
    </div>

    <!-- Synchronized Subgraph Lenses -->
    <div class="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-[var(--border)] text-xs">
      <span class="text-[var(--muted-foreground)] font-medium mr-1">Lens (both webs):</span>
      <button class="lens-btn pill-btn px-2.5 py-1 rounded-full border text-xs" data-lens="all" data-active="true">Full Core Web</button>
      <button class="lens-btn pill-btn px-2.5 py-1 rounded-full border text-xs" data-lens="late" data-active="false">4/5/7c Late-Game</button>
      <button class="lens-btn pill-btn px-2.5 py-1 rounded-full border text-xs" data-lens="early" data-active="false">1–3c Early/Mid</button>
      <button class="lens-btn pill-btn px-2.5 py-1 rounded-full border text-xs" data-lens="splash" data-active="false">Splash Backbone (min≤2)</button>
      <button class="lens-btn pill-btn px-2.5 py-1 rounded-full border text-xs" data-lens="double" data-active="false">Railroaded Pairs (w≥2)</button>
      <button class="lens-btn pill-btn px-2.5 py-1 rounded-full border text-xs" data-lens="shortcut" data-active="false">Bipartite Shortcuts</button>
      <span id="lensExplain" class="text-[var(--muted-foreground)] ml-auto hidden lg:inline"></span>
    </div>
  </div>

  <!-- Dual Web Panels -->
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 flex flex-col">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
        <div class="flex flex-wrap items-center gap-2 min-w-0">
          <select id="selectSetA" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2.5 py-1 text-sm font-semibold text-[var(--foreground)]"></select>
          <span id="badgeSetA" class="px-2 py-0.5 rounded-full text-xs font-medium border"></span>
          <span id="unlockSetA" class="hidden px-2 py-0.5 rounded-full text-[11px] font-medium border border-blue-500/35 bg-blue-500/10 text-blue-600 dark:text-blue-400 cursor-help" data-tip-kind="unlockTag" data-tip-key="Unlocks">Unlocks</span>
        </div>
        <div id="subStatsA" class="text-xs text-[var(--muted-foreground)] font-mono"></div>
      </div>
      <div class="relative flex-1 flex items-center justify-center py-1">
        <svg id="svgSetA" viewBox="0 0 560 460" class="svg-web w-full h-auto max-h-[460px]"></svg>
      </div>
      <div id="footSetA" class="pt-2 border-t border-[var(--border)] text-xs text-[var(--muted-foreground)] flex flex-wrap justify-between gap-2"></div>
    </div>

    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 flex flex-col">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
        <div class="flex flex-wrap items-center gap-2 min-w-0">
          <select id="selectSetB" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2.5 py-1 text-sm font-semibold text-[var(--foreground)]"></select>
          <span id="badgeSetB" class="px-2 py-0.5 rounded-full text-xs font-medium border"></span>
          <span id="unlockSetB" class="hidden px-2 py-0.5 rounded-full text-[11px] font-medium border border-blue-500/35 bg-blue-500/10 text-blue-600 dark:text-blue-400 cursor-help" data-tip-kind="unlockTag" data-tip-key="Unlocks">Unlocks</span>
        </div>
        <div id="subStatsB" class="text-xs text-[var(--muted-foreground)] font-mono"></div>
      </div>
      <div class="relative flex-1 flex items-center justify-center py-1">
        <svg id="svgSetB" viewBox="0 0 560 460" class="svg-web w-full h-auto max-h-[460px]"></svg>
      </div>
      <div id="footSetB" class="pt-2 border-t border-[var(--border)] text-xs text-[var(--muted-foreground)] flex flex-wrap justify-between gap-2"></div>
    </div>
  </div>

  <!-- Selected Trait Inspector + Cross-Set Twin Highlighting -->
  <div id="traitInspector" class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 hidden">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="space-y-1.5 min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <span id="inspTitle" class="text-sm font-semibold"></span>
          <span id="inspArch" class="px-2 py-0.5 rounded-full text-xs font-medium"></span>
          <span id="inspBp" class="text-xs font-mono text-[var(--muted-foreground)]"></span>
        </div>
        <div id="inspMetrics" class="text-xs text-[var(--muted-foreground)] font-mono"></div>
        <div id="inspChamps" class="flex flex-wrap gap-1.5 pt-1"></div>
      </div>
      <div class="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-[var(--border)] pt-3 lg:pt-0 lg:pl-4 space-y-1.5">
        <div class="flex items-center justify-between">
          <span id="inspTwinHeader" class="text-xs font-semibold text-[var(--foreground)]">Closest Structural Twins</span>
          <button id="clearSelectionBtn" class="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline">Clear</button>
        </div>
        <div id="inspTwins" class="space-y-1.5 text-xs"></div>
      </div>
    </div>
  </div>

  <!-- Synchronized Metric Comparison Diff Strip -->
  <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-sm font-semibold">Structural DNA Diff</h2>
      <div id="pairSimBadge" class="text-xs font-mono px-2.5 py-1 rounded-md border border-[var(--border)]"></div>
    </div>
    <div id="metricDiffGrid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5"></div>
    <div class="text-xs text-[var(--muted-foreground)] pt-1">
      Tip: Click any trait node (or matrix header) to inspect its roster and highlight its top 3 structural twins in the opposite set. Numbers inside nodes = max breakpoint; dashed halo = 2-piece splash (<code>min_bp ≤ 2</code>); outer ring arcs = cost mix; parallel edge strands = exact cost of each shared champion.
    </div>
  </div>
`;

const METRICS_DEF = [
  { k: 'v7s5', label: 'V7+ / S5− Ratio', fmt: (v) => v.toFixed(2) },
  { k: 'v7', label: '7+ BP Verticals', fmt: (v) => String(v) },
  { k: 's5', label: '≤5 BP Small Traits', fmt: (v) => String(v) },
  { k: 'u7', label: 'Deep 7+ Unit Traits', fmt: (v) => String(v) },
  { k: 'dens', label: 'Graph Density', fmt: (v) => v.toFixed(3) },
  { k: 'modQ', label: 'Modularity Q', fmt: (v) => v.toFixed(3) },
  { k: 'bipart', label: 'Bipartiteness', fmt: (v) => v.toFixed(3) },
  { k: 'c3', label: '3-Core Glue %', fmt: (v) => (v * 100).toFixed(1) + '%' },
  { k: 'lateCC', label: '4/5/7c Late LCC', fmt: (v) => Math.round(v * 100) + '%' },
  { k: 'w2', label: '2+ Pairs Ratio', fmt: (v) => (v * 100).toFixed(1) + '%' },
  { k: 'embG', label: 'Emblem Gap (V6+)', fmt: (v) => v.toFixed(2) },
  { k: 'sg', label: '1-Unit Singletons', fmt: (v) => String(v) },
];

export function createCompareTab(container, { atlas, setsByNum }) {
  let mounted = false;
  const cmp = state.compare;

  function handleNodeClick(side, setObj, n) {
    if (!side) return;
    if (cmp.selected && cmp.selected.side === side && cmp.selected.traitId === n.id) {
      cmp.selected = null;
    } else {
      cmp.selected = { side, setNum: setObj.num, traitId: n.id };
    }
    render();
  }

  function renderInspector(srcSet, node, oppSet, rankedTwins) {
    const box = document.getElementById('traitInspector');
    box.classList.remove('hidden');
    const arch = atlas.traitArch[node.arch];
    document.getElementById('inspTitle').textContent = `${srcSet.label} · ${node.id}`;
    const archEl = document.getElementById('inspArch');
    archEl.textContent = arch.name;
    archEl.style.background = arch.color + '22';
    archEl.style.color = arch.color;
    archEl.dataset.tipKind = 'traitArch';
    archEl.dataset.tipKey = String(node.arch);
    archEl.classList.add('cursor-help');
    document.getElementById('inspBp').textContent = `${node.u} units · BP ${node.bp.join('/')} · EmbGap ${node.embGap}`;
    document.getElementById('inspMetrics').textContent =
      `Degree ${node.deg} (${Math.round(node.ndeg * 100)}%) · Weighted Deg ${node.wdeg} · Clustering ${node.cl.toFixed(2)} · Bridge BC ${node.bc.toFixed(3)} · Mean Cost ${node.mc}c`;

    document.getElementById('inspChamps').innerHTML = sortedTraitChamps(node)
      .map(([ch, c]) => renderChampIconHTML(ch, c, { setNum: srcSet.num, size: 'md', interactive: true }))
      .join('');

    document.getElementById('inspTwinHeader').textContent = `Top Structural Twins in ${oppSet.label}`;
    document.getElementById('inspTwins').innerHTML = rankedTwins.map((r, i) => `
      <div class="flex items-center justify-between gap-2 p-1.5 rounded-md bg-[var(--background)] border border-[var(--border)]">
        <div class="min-w-0">
          <span class="font-semibold">${i + 1}. ${r.id}</span>
          <span class="text-[var(--muted-foreground)] font-mono ml-1">${r.node.u} units · ${r.node.bp.join('/')}</span>
        </div>
        <span class="font-mono font-semibold" style="color:#d97706">${Math.round(r.sim * 100)}%</span>
      </div>`).join('');
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    container.innerHTML = COMPARE_TEMPLATE;

    const selA = document.getElementById('selectSetA');
    const selB = document.getElementById('selectSetB');
    for (const s of atlas.sets) {
      const optStr = `${s.label}: ${s.title}`;
      selA.add(new Option(optStr, s.num));
      selB.add(new Option(optStr, s.num));
    }

    selA.addEventListener('change', (e) => { cmp.setA = Number(e.target.value); cmp.selected = null; render(); });
    selB.addEventListener('change', (e) => { cmp.setB = Number(e.target.value); cmp.selected = null; render(); });
    document.getElementById('layoutSelect').addEventListener('change', (e) => { cmp.layout = e.target.value; render(); });
    document.getElementById('colorModeSelect').addEventListener('change', (e) => { cmp.colorMode = e.target.value; render(); });
    document.getElementById('clearSelectionBtn').addEventListener('click', () => { cmp.selected = null; render(); });

    container.querySelectorAll('.preset-btn').forEach((b) => {
      b.addEventListener('click', () => {
        cmp.setA = Number(b.dataset.a);
        cmp.setB = Number(b.dataset.b);
        cmp.selected = null;
        render();
      });
    });

    container.querySelectorAll('.lens-btn').forEach((b) => {
      b.addEventListener('click', () => {
        cmp.lens = b.dataset.lens;
        container.querySelectorAll('.lens-btn').forEach((x) => { x.dataset.active = (x === b) ? 'true' : 'false'; });
        render();
      });
    });
  }

  function render() {
    mount();
    const sA = setsByNum[cmp.setA];
    const sB = setsByNum[cmp.setB];
    document.getElementById('selectSetA').value = sA.num;
    document.getElementById('selectSetB').value = sB.num;
    document.getElementById('layoutSelect').value = cmp.layout;
    document.getElementById('colorModeSelect').value = cmp.colorMode;
    document.getElementById('lensExplain').textContent = LENS_INFO[cmp.lens];

    const applyBadge = (elId, archName) => {
      const meta = atlas.setArch[archName];
      const b = document.getElementById(elId);
      b.textContent = archName;
      b.style.background = meta.color + '1f';
      b.style.color = meta.color;
      b.style.borderColor = meta.color + '55';
      b.dataset.tipKind = 'setArch';
      b.dataset.tipKey = archName;
      b.classList.add('cursor-help');
    };
    applyBadge('badgeSetA', sA.arch);
    applyBadge('badgeSetB', sB.arch);
    document.getElementById('unlockSetA').classList.toggle('hidden', !sA.unlocks);
    document.getElementById('unlockSetB').classList.toggle('hidden', !sB.unlocks);

    let selA = null;
    let selB = null;
    let twinsA = null;
    let twinsB = null;
    if (cmp.selected) {
      if (cmp.selected.side === 'A' && cmp.selected.setNum === sA.num) {
        selA = cmp.selected.traitId;
        const srcNode = sA.nodes.find((n) => n.id === selA);
        if (srcNode) {
          const ranked = sB.nodes
            .map((n) => ({ id: n.id, node: n, sim: cosineSim(srcNode.z, n.z) }))
            .sort((a, b) => b.sim - a.sim)
            .slice(0, 3);
          twinsB = new Map(ranked.map((r, idx) => [r.id, { rank: idx + 1, sim: r.sim }]));
          renderInspector(sA, srcNode, sB, ranked);
        }
      } else if (cmp.selected.side === 'B' && cmp.selected.setNum === sB.num) {
        selB = cmp.selected.traitId;
        const srcNode = sB.nodes.find((n) => n.id === selB);
        if (srcNode) {
          const ranked = sA.nodes
            .map((n) => ({ id: n.id, node: n, sim: cosineSim(srcNode.z, n.z) }))
            .sort((a, b) => b.sim - a.sim)
            .slice(0, 3);
          twinsA = new Map(ranked.map((r, idx) => [r.id, { rank: idx + 1, sim: r.sim }]));
          renderInspector(sB, srcNode, sA, ranked);
        }
      } else {
        cmp.selected = null;
        document.getElementById('traitInspector').classList.add('hidden');
      }
    } else {
      document.getElementById('traitInspector').classList.add('hidden');
    }

    const resA = renderWeb(document.getElementById('svgSetA'), sA, {
      lens: cmp.lens,
      layout: cmp.layout,
      colorMode: cmp.colorMode,
      side: 'A',
      selectedTraitId: selA,
      twinHighlights: twinsA,
      traitArch: atlas.traitArch,
      onNodeClick: handleNodeClick,
    });
    const resB = renderWeb(document.getElementById('svgSetB'), sB, {
      lens: cmp.lens,
      layout: cmp.layout,
      colorMode: cmp.colorMode,
      side: 'B',
      selectedTraitId: selB,
      twinHighlights: twinsB,
      traitArch: atlas.traitArch,
      onNodeClick: handleNodeClick,
    });

    document.getElementById('subStatsA').textContent = `${sA.m.ch} units · ${sA.m.tr} core · ${resA.visibleEdgeCount} links`;
    document.getElementById('subStatsB').textContent = `${sB.m.ch} units · ${sB.m.tr} core · ${resB.visibleEdgeCount} links`;

    document.getElementById('footSetA').innerHTML = `<span>7+ BP: <b>${sA.m.v7}</b> · ≤5 BP: <b>${sA.m.s5}</b> · 7+ Unit Deep: <b>${sA.m.u7}</b></span><span>Singletons excluded: <b>${sA.m.sg}</b></span>`;
    document.getElementById('footSetB').innerHTML = `<span>7+ BP: <b>${sB.m.v7}</b> · ≤5 BP: <b>${sB.m.s5}</b> · 7+ Unit Deep: <b>${sB.m.u7}</b></span><span>Singletons excluded: <b>${sB.m.sg}</b></span>`;

    const pSim = getSetSim(atlas, sA.label, sB.label);
    const simBadge = document.getElementById('pairSimBadge');
    const simColor = pSim.cos >= 0.35 ? '#16a34a' : (pSim.cos <= -0.35 ? '#e11d48' : 'var(--foreground)');
    simBadge.innerHTML = `${sA.label} ↔ ${sB.label} DNA Similarity: <b style="color:${simColor}">${pSim.cos >= 0 ? '+' : ''}${pSim.cos.toFixed(3)}</b> (dist ${pSim.euc.toFixed(2)})`;

    document.getElementById('metricDiffGrid').innerHTML = METRICS_DEF.map((md) => {
      const va = sA.m[md.k];
      const vb = sB.m[md.k];
      const winA = va > vb ? 'font-bold text-[var(--foreground)]' : 'text-[var(--muted-foreground)]';
      const winB = vb > va ? 'font-bold text-[var(--foreground)]' : 'text-[var(--muted-foreground)]';
      return `
        <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] px-2.5 py-2">
          <div class="text-[11px] text-[var(--muted-foreground)] truncate">${md.label}</div>
          <div class="flex items-baseline justify-between mt-1 font-mono text-xs">
            <span class="${winA}">${md.fmt(va)}</span>
            <span class="text-[10px] text-[var(--muted-foreground)]">vs</span>
            <span class="${winB}">${md.fmt(vb)}</span>
          </div>
        </div>`;
    }).join('');
  }

  return { render };
}
