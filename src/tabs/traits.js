import { COST_COLORS } from '../config/constants.js';
import { TRAIT_ARCH_COPY } from '../config/copy.js';
import { state } from '../state.js';
import { renderChampIconHTML } from '../ui/champIcon.js';
import { sortedTraitChamps } from '../utils/dom.js';
import { cosineSim } from '../utils/math.js';

const TRAITS_TEMPLATE = `
  <!-- 6 Trait Archetype Cards -->
  <div id="traitArchCards" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"></div>

  <!-- Search & Twin Explorer -->
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
    <div class="lg:col-span-5 bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-3">
      <div class="flex flex-wrap items-center gap-2">
        <input id="traitSearch" type="text" placeholder="Search 448 traits (e.g. Jazz, Fortune, Riftbeast)..."
          class="flex-1 min-w-[180px] bg-[var(--background)] border border-[var(--border)] rounded-md px-3 py-1.5 text-xs text-[var(--foreground)]" />
        <select id="traitSetFilter" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1.5 text-xs">
          <option value="all">All Sets</option>
        </select>
      </div>
      <div id="traitListCount" class="text-xs text-[var(--muted-foreground)]"></div>
      <div id="traitCatalogList" class="space-y-1 max-h-[520px] overflow-y-auto pr-1"></div>
    </div>

    <div class="lg:col-span-7 bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-4">
      <div id="twinDetailPane"></div>
    </div>
  </div>
`;

export function createTraitsTab(container, { atlas, allTraits, switchTab }) {
  let mounted = false;
  const tr = state.traits;

  function mount() {
    if (mounted) return;
    mounted = true;
    container.innerHTML = TRAITS_TEMPLATE;

    const setFilter = document.getElementById('traitSetFilter');
    for (const s of atlas.sets) {
      setFilter.add(new Option(`${s.label}: ${s.title}`, s.num));
    }

    document.getElementById('traitSearch').addEventListener('input', (e) => { tr.query = e.target.value; render(); });
    setFilter.addEventListener('change', (e) => { tr.setFilter = e.target.value; render(); });
  }

  function render() {
    mount();
    const order = [0, 5, 3, 4, 2, 1];
    const cardsEl = document.getElementById('traitArchCards');
    cardsEl.innerHTML = order.map((id) => {
      const meta = atlas.traitArch[id];
      const cnt = allTraits.filter((t) => t.node.arch === id).length;
      const active = String(tr.archFilter) === String(id);
      return `
        <button class="tarch-btn text-left bg-[var(--card)] border rounded-xl p-3.5 space-y-1 transition-colors"
          data-arch="${id}" style="border-color:${active ? meta.color : 'var(--border)'};box-shadow:${active ? '0 0 0 1px ' + meta.color : 'none'}">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold" style="color:${meta.color}">${meta.name}</span>
            <span class="text-xs font-mono text-[var(--muted-foreground)]">${cnt} traits</span>
          </div>
          <p class="text-xs text-[var(--muted-foreground)] leading-relaxed">${(TRAIT_ARCH_COPY[String(id)] && TRAIT_ARCH_COPY[String(id)].box) || meta.desc}</p>
        </button>`;
    }).join('');

    cardsEl.querySelectorAll('.tarch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        tr.archFilter = (String(tr.archFilter) === btn.dataset.arch) ? 'all' : btn.dataset.arch;
        render();
      });
    });

    const q = tr.query.trim().toLowerCase();
    const filtered = allTraits.filter((t) => {
      if (tr.archFilter !== 'all' && String(t.node.arch) !== String(tr.archFilter)) return false;
      if (tr.setFilter !== 'all' && String(t.setNum) !== String(tr.setFilter)) return false;
      if (q && !(t.node.id.toLowerCase().includes(q) || t.setLabel.toLowerCase().includes(q))) return false;
      return true;
    });

    document.getElementById('traitListCount').textContent =
      `Showing ${filtered.length} of ${allTraits.length} core traits${tr.archFilter !== 'all' ? ' · filtered by ' + atlas.traitArch[tr.archFilter].name : ''}`;

    const listEl = document.getElementById('traitCatalogList');
    listEl.innerHTML = filtered.slice(0, 150).map((t) => {
      const isSel = tr.activeTwinTrait && tr.activeTwinTrait.setNum === t.setNum && tr.activeTwinTrait.id === t.node.id;
      const arch = atlas.traitArch[t.node.arch];
      return `
        <button class="trow-btn w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs ${isSel ? 'border-[var(--primary)] bg-[var(--background)] font-semibold' : 'border-transparent hover:bg-[var(--background)]'}"
          data-set="${t.setNum}" data-id="${t.node.id}">
          <span class="flex items-center gap-2 min-w-0">
            <span class="w-2 h-2 rounded-full shrink-0" style="background:${arch.color}"></span>
            <span class="truncate">${t.node.id}</span>
            <span class="text-[var(--muted-foreground)] font-normal shrink-0">${t.setLabel}</span>
          </span>
          <span class="font-mono text-[11px] text-[var(--muted-foreground)] shrink-0">${t.node.u} units · ${t.node.bp.join('/')}</span>
        </button>`;
    }).join('');

    listEl.querySelectorAll('.trow-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        tr.activeTwinTrait = { setNum: Number(btn.dataset.set), id: btn.dataset.id };
        render();
      });
    });

    const cur = allTraits.find((t) => t.setNum === tr.activeTwinTrait.setNum && t.node.id === tr.activeTwinTrait.id) || allTraits[0];
    const n = cur.node;
    const arch = atlas.traitArch[n.arch];

    const twins = allTraits
      .filter((t) => t.setNum !== cur.setNum)
      .map((t) => ({ ...t, sim: cosineSim(n.z, t.node.z) }))
      .sort((a, b) => b.sim - a.sim)
      .slice(0, 10);

    const costBar = n.cc.map((cnt, idx) => {
      if (!cnt) return '';
      return `<div style="width:${(cnt / n.u) * 100}%;background:${COST_COLORS[idx + 1]}" title="${cnt} × ${idx + 1}c" class="h-full"></div>`;
    }).join('');

    document.getElementById('twinDetailPane').innerHTML = `
      <div class="space-y-3">
        <div class="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[var(--border)]">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-base font-semibold">${n.id}</h2>
              <span class="text-xs font-mono text-[var(--muted-foreground)]">${cur.setLabel}: ${cur.setTitle}</span>
            </div>
            <span class="inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium cursor-help" data-tip-kind="traitArch" data-tip-key="${n.arch}" style="background:${arch.color}22;color:${arch.color}">${arch.name}</span>
          </div>
          <button id="openInCompareBtn" class="px-2.5 py-1 rounded-md border border-[var(--border)] text-xs hover:border-[var(--primary)]">Open in Comparator →</button>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
          <div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)]"><div class="text-[11px] text-[var(--muted-foreground)]">Units / BP</div><b>${n.u} units · ${n.bp.join('/')}</b></div>
          <div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)]"><div class="text-[11px] text-[var(--muted-foreground)]">Mean Cost</div><b>${n.mc}c</b></div>
          <div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)]"><div class="text-[11px] text-[var(--muted-foreground)]">Degree / Clust</div><b>${n.deg} · ${n.cl.toFixed(2)}</b></div>
          <div class="p-2 rounded-lg bg-[var(--background)] border border-[var(--border)]"><div class="text-[11px] text-[var(--muted-foreground)]">Bridge BC / EmbGap</div><b>${n.bc.toFixed(3)} · ${n.embGap}</b></div>
        </div>

        <div class="space-y-1">
          <div class="text-xs text-[var(--muted-foreground)]">Champion Cost Distribution &amp; Roster</div>
          <div class="w-full h-2.5 rounded-full overflow-hidden flex bg-[var(--border)]">${costBar}</div>
          <div class="flex flex-wrap gap-1.5 pt-1">
            ${sortedTraitChamps(n).map(([ch, c]) => renderChampIconHTML(ch, c, { setNum: cur.setNum, size: 'md', interactive: true })).join('')}
          </div>
        </div>

        <div class="pt-2 border-t border-[var(--border)] space-y-2">
          <div class="text-xs font-semibold">Top 10 Structural Trait Twins Across Other 18 Sets (Pure Graph + Cost + Breakpoint Cosine)</div>
          <div class="space-y-1.5">
            ${twins.map((tw, idx) => {
              const ta = atlas.traitArch[tw.node.arch];
              const pct = Math.max(0, Math.round(tw.sim * 100));
              return `
                <button class="twin-jump w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[var(--primary)] text-xs"
                  data-set="${tw.setNum}" data-id="${tw.node.id}">
                  <div class="min-w-0 flex items-center gap-2">
                    <span class="font-mono text-[var(--muted-foreground)] w-4">${idx + 1}.</span>
                    <span class="w-2 h-2 rounded-full shrink-0" style="background:${ta.color}"></span>
                    <span class="font-semibold truncate">${tw.node.id}</span>
                    <span class="text-[var(--muted-foreground)] shrink-0">${tw.setLabel}</span>
                    <span class="font-mono text-[11px] text-[var(--muted-foreground)] hidden sm:inline">${tw.node.u} units · ${tw.node.bp.join('/')} · ${tw.node.mc}c</span>
                  </div>
                  <div class="flex items-center gap-2 shrink-0 font-mono">
                    <span class="w-16 h-1.5 rounded-full bg-[var(--border)] overflow-hidden hidden sm:inline-block">
                      <span class="block h-full rounded-full" style="width:${pct}%;background:${ta.color}"></span>
                    </span>
                    <b>${pct}%</b>
                  </div>
                </button>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('openInCompareBtn').addEventListener('click', () => {
      state.compare.setA = cur.setNum;
      if (twins[0]) state.compare.setB = twins[0].setNum;
      state.compare.selected = { side: 'A', setNum: cur.setNum, traitId: cur.node.id };
      switchTab('compare');
    });

    container.querySelectorAll('.twin-jump').forEach((btn) => {
      btn.addEventListener('click', () => {
        tr.activeTwinTrait = { setNum: Number(btn.dataset.set), id: btn.dataset.id };
        render();
      });
    });
  }

  return { render };
}
