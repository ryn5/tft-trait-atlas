import { state } from '../state.js';
import { renderWeb } from '../viz/web.js';

const GALLERY_TEMPLATE = `
  <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
    <div class="flex flex-wrap items-center gap-1.5">
      <span class="text-[var(--muted-foreground)] font-medium">Gallery Lens:</span>
      <button class="glens-btn pill-btn px-2.5 py-1 rounded-full border text-xs" data-glens="all" data-active="true">Full Web</button>
      <button class="glens-btn pill-btn px-2.5 py-1 rounded-full border text-xs" data-glens="late" data-active="false">4/5/7c Late-Game</button>
      <button class="glens-btn pill-btn px-2.5 py-1 rounded-full border text-xs" data-glens="double" data-active="false">Pairs (w≥2)</button>
      <button class="glens-btn pill-btn px-2.5 py-1 rounded-full border text-xs" data-glens="shortcut" data-active="false">Shortcuts</button>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <label class="text-[var(--muted-foreground)]">Layout:</label>
      <select id="galleryLayout" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs text-[var(--foreground)]">
        <option value="dualring">Dual-Ring</option>
        <option value="community">Community</option>
        <option value="loom">Bipartite Loom</option>
        <option value="matrix">Origin × Class Matrix</option>
        <option value="force">Force Topology</option>
        <option value="skyline">Cost × Verticality</option>
      </select>
      <label class="text-[var(--muted-foreground)]">Archetype:</label>
      <select id="galleryArchFilter" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs">
        <option value="all">All 19 Sets</option>
      </select>
      <label class="text-[var(--muted-foreground)]">Sort:</label>
      <select id="gallerySort" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs">
        <option value="num">Chronological (Set 1 → 19)</option>
        <option value="v7s5">Most Vertical (V7+/S5−)</option>
        <option value="s5Pct">Widest Small-Trait (% ≤5)</option>
        <option value="dens">Highest Density</option>
        <option value="modQ">Highest Modularity Q</option>
        <option value="lateCC">Highest Late-Game 4/5c LCC</option>
        <option value="c3">Most 3-Core Glue Units</option>
      </select>
    </div>
  </div>

  <div id="galleryGrid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5"></div>
`;

export function createGalleryTab(container, { atlas, switchTab }) {
  let mounted = false;
  const gal = state.gallery;

  function mount() {
    if (mounted) return;
    mounted = true;
    container.innerHTML = GALLERY_TEMPLATE;

    const archSel = document.getElementById('galleryArchFilter');
    for (const name of Object.keys(atlas.setArch)) {
      archSel.add(new Option(name, name));
    }

    container.querySelectorAll('.glens-btn').forEach((b) => {
      b.addEventListener('click', () => {
        gal.lens = b.dataset.glens;
        container.querySelectorAll('.glens-btn').forEach((x) => { x.dataset.active = (x === b) ? 'true' : 'false'; });
        render();
      });
    });
    document.getElementById('galleryLayout').addEventListener('change', (e) => { gal.layout = e.target.value; render(); });
    archSel.addEventListener('change', (e) => { gal.arch = e.target.value; render(); });
    document.getElementById('gallerySort').addEventListener('change', (e) => { gal.sort = e.target.value; render(); });
  }

  function render() {
    mount();
    let list = [...atlas.sets];
    if (gal.arch !== 'all') list = list.filter((s) => s.arch === gal.arch);

    const sortKey = gal.sort;
    list.sort((a, b) => (sortKey === 'num' ? a.num - b.num : b.m[sortKey] - a.m[sortKey]));

    const grid = document.getElementById('galleryGrid');
    grid.innerHTML = '';

    for (const s of list) {
      const archMeta = atlas.setArch[s.arch];
      const n9 = s.nodes.filter((n) => n.maxBp >= 9).length;
      const n78 = s.nodes.filter((n) => n.maxBp >= 7 && n.maxBp <= 8).length;
      const n6 = s.nodes.filter((n) => n.maxBp === 6).length;
      const n5 = s.nodes.filter((n) => n.maxBp <= 5).length;
      const nTot = Math.max(1, s.nodes.length);
      const dnaTitle = `Trait max BP mix: ${n9} at 9+, ${n78} at 7–8, ${n6} at 6, ${n5} at ≤5`;

      const card = document.createElement('div');
      card.className = 'mini-card bg-[var(--card)] border border-[var(--border)] rounded-xl p-3 cursor-pointer flex flex-col';
      card.innerHTML = `
        <div class="flex items-start justify-between gap-2 mb-1">
          <div class="min-w-0">
            <div class="text-sm font-semibold truncate">${s.label}: ${s.title}</div>
            <div class="text-[11px] font-mono text-[var(--muted-foreground)]">${s.m.ch} units · ${s.m.tr} tr · ${s.m.sg} sg</div>
          </div>
          <div class="flex flex-col items-end gap-1 shrink-0">
            <span class="px-1.5 py-0.5 rounded text-[11px] font-medium cursor-help" data-tip-kind="setArch" data-tip-key="${s.arch}" style="background:${archMeta.color}20;color:${archMeta.color}">${s.arch}</span>
            ${s.unlocks ? '<span class="px-1.5 py-0.5 rounded text-[10px] font-medium border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 cursor-help" data-tip-kind="unlockTag" data-tip-key="Unlocks">Unlocks</span>' : ''}
          </div>
        </div>
        <svg viewBox="0 0 240 190" class="w-full h-auto my-1"></svg>
        <div class="w-full h-1.5 rounded-full overflow-hidden flex bg-[var(--border)] mb-2" title="${dnaTitle}">
          ${n9 ? `<div style="width:${(n9 / nTot) * 100}%;background:#b45309"></div>` : ''}
          ${n78 ? `<div style="width:${(n78 / nTot) * 100}%;background:#f59e0b"></div>` : ''}
          ${n6 ? `<div style="width:${(n6 / nTot) * 100}%;background:#64748b"></div>` : ''}
          ${n5 ? `<div style="width:${(n5 / nTot) * 100}%;background:#0d9488"></div>` : ''}
        </div>
        <div class="grid grid-cols-3 gap-1 pt-1.5 border-t border-[var(--border)] text-[11px] font-mono text-center">
          <div><span class="text-[var(--muted-foreground)]">V7/S5</span><br/><b>${s.m.v7s5.toFixed(2)}</b></div>
          <div><span class="text-[var(--muted-foreground)]">Dens</span><br/><b>${s.m.dens.toFixed(3)}</b></div>
          <div><span class="text-[var(--muted-foreground)]">ModQ</span><br/><b>${s.m.modQ.toFixed(3)}</b></div>
        </div>
      `;
      renderWeb(card.querySelector('svg'), s, {
        lens: gal.lens,
        layout: gal.layout,
        colorMode: 'archetype',
        mini: true,
        traitArch: atlas.traitArch,
      });

      card.addEventListener('click', () => {
        state.compare.setA = s.num;
        state.compare.layout = gal.layout;
        state.compare.selected = null;
        switchTab('compare');
      });
      grid.appendChild(card);
    }
  }

  return { render };
}
