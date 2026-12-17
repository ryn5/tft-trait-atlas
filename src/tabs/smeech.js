import { COST_COLORS, SMEECH_PRESETS } from '../config/constants.js';
import { createSmeechSolver } from '../solvers/smeech.js';
import { state } from '../state.js';
import { renderChampIconHTML } from '../ui/champIcon.js';
import { hideTip } from '../ui/tooltip.js';
import { escAttr } from '../utils/dom.js';

const SMEECH_TEMPLATE = `
  <!-- Intro, Level Selector & Full Roster Available Picker -->
  <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-3.5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <span id="smeechTitleIcon" class="inline-flex items-center"></span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold text-gray-900" style="background:#d99b1e">Set 19: Prismatic Tour</span>
          <h2 class="text-sm sm:text-base font-semibold tracking-tight">Smeech Unlock Solver (9+ Active Traits)</h2>
        </div>
        <p class="text-xs text-[var(--muted-foreground)] max-w-xl">
          Smeech unlocks by activating <strong>9+ non-unique traits</strong> (<code>Heartsteel 1</code> &amp; <code>R&amp;B 1</code> count; unique solo traits do not). Choose your board size (<strong>Lv 8 / 9 / 10</strong>) and mark every unit available across your <strong>board, bench, and shop</strong> to get a ranked list of 9-trait boards ordered by the <strong>fewest unavailable units to look for</strong>.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <div class="inline-flex items-center gap-1 p-0.5 rounded-full border border-[var(--border)] bg-[var(--background)]">
          <span class="text-[11px] font-medium text-[var(--muted-foreground)] pl-2 pr-1">Board Size:</span>
          <button type="button" class="smlevel-btn pill-btn px-2.5 py-1 rounded-full border text-xs font-semibold" data-smlevel="8" data-active="false">Lv 8</button>
          <button type="button" class="smlevel-btn pill-btn px-2.5 py-1 rounded-full border text-xs font-semibold" data-smlevel="9" data-active="true">Lv 9</button>
          <button type="button" class="smlevel-btn pill-btn px-2.5 py-1 rounded-full border text-xs font-semibold" data-smlevel="10" data-active="false">Lv 10</button>
        </div>
        <span id="smeechAvailBadge" class="text-xs font-mono px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--secondary)]">0 available</span>
        <button type="button" id="smeechClearBtn" class="px-2.5 py-1 rounded-md border border-[var(--border)] text-xs hover:border-[var(--primary)] hidden">Clear All</button>
      </div>
    </div>

    <div class="pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center gap-1.5 text-xs">
      <span class="text-[var(--muted-foreground)] shrink-0">
        <strong class="text-[var(--foreground)]">Comp Presets:</strong>
      </span>
      <div id="smeechPresetBar" class="flex flex-wrap items-center gap-1.5"></div>
    </div>

    <div id="smeechSelectedTray" class="hidden pt-2.5 border-t border-[var(--border)] space-y-1.5 text-xs"></div>

    <div class="pt-2.5 border-t border-[var(--border)] space-y-2">
      <span class="block text-xs font-medium text-[var(--muted-foreground)]">Available Units (Board + Bench + Shop) — Click to toggle owned:</span>
      <div id="smeechChampPicker" class="space-y-1.5"></div>
    </div>
  </div>

  <!-- Solver Controls & Optional Emblems -->
  <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2.5 text-xs">
      <div class="flex flex-wrap items-center gap-2">
        <select id="smeechTarget" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs text-[var(--foreground)]">
          <option value="9">Target: 9+ Traits (Standard Smeech)</option>
          <option value="8">Target: 8+ Traits (if +1 from 3 Collab)</option>
          <option value="7">Target: 7+ Traits (+2 bonus)</option>
        </select>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <label class="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] cursor-pointer select-none" title="In Set 19, K/DA activates at 3 total star levels (so two K/DA units activate if one is 2-star)">
          <input id="smeechKdaTwo" type="checkbox" class="rounded border-[var(--border)] accent-[var(--primary)]" />
          <span>2 K/DA active <span class="opacity-75">(2★+1★)</span></span>
        </label>
        <button type="button" id="smeechEmblemToggle" class="px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--secondary)] hover:border-[var(--primary)] text-xs font-medium text-[var(--foreground)]">
          + Emblems <span id="smeechEmblemCount" class="hidden ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-[var(--primary)] text-[var(--primary-foreground)]">0</span>
        </button>
      </div>
    </div>

    <div id="smeechEmblemDrawer" class="hidden pt-2.5 border-t border-[var(--border)] space-y-2 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-[var(--muted-foreground)]">Click any non-unique trait to toggle a <strong class="text-[var(--foreground)]">+1 Emblem</strong>:</span>
        <button type="button" id="smeechEmblemClear" class="text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline">Reset Emblems</button>
      </div>
      <div id="smeechEmblemGrid" class="flex flex-wrap gap-1.5"></div>
    </div>
  </div>

  <!-- Summary, Missing-Count Filter & "Units to Look For" Strip -->
  <div id="smeechSummaryCard" class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-2.5">
    <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
      <div id="smeechTierPills" class="flex flex-wrap items-center gap-1.5"></div>
      <div class="flex items-center gap-2 w-full sm:w-auto">
        <input id="smeechResultFilter" type="text" placeholder="Filter boards by champ or trait..."
          class="w-full sm:w-56 bg-[var(--background)] border border-[var(--border)] rounded-md px-2.5 py-1 text-xs text-[var(--foreground)]" />
      </div>
    </div>
    <div id="smeechLookForStrip" class="hidden pt-2 border-t border-[var(--border)]/70 space-y-1.5 text-xs"></div>
  </div>

  <!-- Long Ordered List of Smeech Unlock Boards -->
  <div id="smeechResults" class="space-y-2.5"></div>
  <div id="smeechPager" class="hidden flex flex-wrap items-center justify-center gap-2 pt-1"></div>
`;

export function createSmeechTab(container) {
  const st = state.smeech;
  const cache = new Map();
  let mounted = false;
  let data = null;
  let solver = null;
  let solveTimer = null;

  function resetResultView() {
    st.missingTier = 'all';
    st.lookForUnit = null;
    st.showLimit = 50;
  }

  function getSolvedCached() {
    if (!solver) return null;
    const embKey = Object.entries(st.emblems)
      .filter(([, v]) => v > 0)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([k, v]) => `${k}:${v}`)
      .join(',');
    const key = [
      st.level,
      st.target,
      st.kdaTwo ? 1 : 0,
      embKey,
      [...st.pinned].sort().join(','),
      [...st.avail].sort().join(','),
    ].join('|');
    if (cache.has(key)) return cache.get(key);
    const res = solver.solve(st.avail, {
      level: st.level,
      target: st.target,
      pinned: st.pinned,
      kdaTwo: st.kdaTwo,
      emblems: st.emblems,
      maxBoards: 300,
    });
    if (cache.size > 120) cache.clear();
    cache.set(key, res);
    return res;
  }

  function scheduleSolve() {
    if (solveTimer) clearTimeout(solveTimer);
    solveTimer = setTimeout(() => {
      solveTimer = null;
      renderResults();
    }, 35);
  }

  function toggleAvail(name, opts = {}) {
    const idx = st.avail.indexOf(name);
    if (idx >= 0) {
      st.avail.splice(idx, 1);
      const pIdx = st.pinned.indexOf(name);
      if (pIdx >= 0) st.pinned.splice(pIdx, 1);
    } else {
      st.avail.push(name);
    }
    resetResultView();
    if (opts.immediate) render(data, true);
    else {
      renderPickerAndControls();
      scheduleSolve();
    }
  }

  function renderPickerAndControls() {
    if (!solver || !data) return;
    const availSet = new Set(st.avail);
    const pinSet = new Set(st.pinned);

    const titleIcon = document.getElementById('smeechTitleIcon');
    if (titleIcon && !titleIcon.innerHTML) {
      titleIcon.innerHTML = renderChampIconHTML('Smeech', 7, { setNum: 19, size: 'sm', tip: true, tipExtra: 'Lv 9 + 9 active non-unique traits' });
    }

    container.querySelectorAll('.smlevel-btn').forEach((b) => {
      b.dataset.active = (Number(b.dataset.smlevel) === st.level) ? 'true' : 'false';
    });

    const availBadge = document.getElementById('smeechAvailBadge');
    availBadge.textContent = `${st.avail.length} available${st.pinned.length ? ` · ${st.pinned.length} pinned` : ''}`;
    availBadge.style.borderColor = st.avail.length > 0 ? '#10b981' : 'var(--border)';

    const embTotal = Object.values(st.emblems).reduce((s, v) => s + (v || 0), 0);
    const embBadge = document.getElementById('smeechEmblemCount');
    embBadge.textContent = String(embTotal);
    embBadge.classList.toggle('hidden', embTotal === 0);

    document.getElementById('smeechClearBtn').classList.toggle(
      'hidden',
      st.avail.length === 0 && embTotal === 0 && !st.resultFilter,
    );

    const trayEl = document.getElementById('smeechSelectedTray');
    if (st.avail.length > 0) {
      trayEl.classList.remove('hidden');
      const sortedAvail = [...st.avail].sort((a, b) => {
        const pa = pinSet.has(a) ? 1 : 0;
        const pb = pinSet.has(b) ? 1 : 0;
        if (pa !== pb) return pb - pa;
        const ca = (data.champs[a] || { c: 1 }).c;
        const cb = (data.champs[b] || { c: 1 }).c;
        return ca !== cb ? ca - cb : a.localeCompare(b);
      });
      const chipsHTML = sortedAvail.map((u) => {
        const info = data.champs[u] || { c: 1, t: [] };
        const isPin = pinSet.has(u);
        const chipCls = isPin
          ? 'border-amber-500/60 bg-amber-500/12 text-[var(--foreground)]'
          : 'border-emerald-500/40 bg-emerald-500/10 text-[var(--foreground)]';
        return `<span class="inline-flex items-center gap-1 pl-1 pr-1.5 py-0.5 rounded-full border ${chipCls}">
          <button type="button" class="sm-rm-chip inline-flex items-center p-0 bg-transparent border-0 rounded focus:outline-none" data-champ="${escAttr(u)}" aria-label="Remove ${escAttr(u)}">${renderChampIconHTML(u, info.c, { setNum: 19, size: 'xs', interactive: true, tip: true, tipExtra: isPin ? 'Pinned owned unit (click to remove)' : 'Owned (click to remove)' })}</button>
          <span class="font-medium">${escAttr(u)}</span>
          <button type="button" class="sm-pin-chip px-0.5 text-[11px] leading-none transition-opacity ${isPin ? 'text-amber-500 opacity-100' : 'text-[var(--muted-foreground)] opacity-55 hover:opacity-100'}" data-champ="${escAttr(u)}" title="${isPin ? 'Unpin unit' : 'Pin unit (must appear on every board)'}" aria-label="Pin ${escAttr(u)}">★</button>
          <button type="button" class="sm-rm-chip text-[var(--muted-foreground)] hover:text-[var(--foreground)] font-bold leading-none pl-0.5" data-champ="${escAttr(u)}" aria-label="Remove ${escAttr(u)}">×</button>
        </span>`;
      }).join('');
      trayEl.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-[var(--muted-foreground)] font-medium">Owned (${st.avail.length}) — click <span class="text-amber-500 font-bold">★</span> to pin a unit onto every board:</span>
        ${st.pinned.length ? `<button type="button" id="smeechUnpinAll" class="text-[11px] text-amber-600 dark:text-amber-400 hover:underline">Unpin all (${st.pinned.length})</button>` : ''}
      </div>
      <div class="flex flex-wrap items-center gap-1.5">${chipsHTML}</div>`;

      trayEl.querySelectorAll('.sm-rm-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          hideTip();
          toggleAvail(btn.dataset.champ);
        });
      });
      trayEl.querySelectorAll('.sm-pin-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const u = btn.dataset.champ;
          const idx = st.pinned.indexOf(u);
          if (idx >= 0) st.pinned.splice(idx, 1);
          else st.pinned.push(u);
          resetResultView();
          renderPickerAndControls();
          scheduleSolve();
        });
      });
      const unpinBtn = document.getElementById('smeechUnpinAll');
      if (unpinBtn) {
        unpinBtn.addEventListener('click', () => {
          st.pinned = [];
          render(data, true);
        });
      }
    } else {
      trayEl.classList.add('hidden');
      trayEl.innerHTML = '';
    }

    const pickerEl = document.getElementById('smeechChampPicker');
    const costBuckets = [
      { key: 1, label: '1-Cost', color: COST_COLORS[1], list: [] },
      { key: 2, label: '2-Cost', color: COST_COLORS[2], list: [] },
      { key: 3, label: '3-Cost', color: COST_COLORS[3], list: [] },
      { key: 4, label: '4-Cost', color: COST_COLORS[4], list: [] },
      { key: 5, label: '5/7-Cost', color: COST_COLORS[5], list: [] },
    ];
    for (const u of solver.champs) {
      const c = data.champs[u].c;
      costBuckets[c <= 4 ? c - 1 : 4].list.push(u);
    }

    pickerEl.innerHTML = costBuckets.map((bucket) => {
      const availInRow = bucket.list.filter((u) => availSet.has(u)).length;
      const tiles = bucket.list.map((u) => {
        const info = data.champs[u];
        const isAv = availSet.has(u);
        const isPin = pinSet.has(u);
        const tipExtra = isPin
          ? 'Pinned (must appear on every board · click to remove)'
          : (isAv ? 'Owned (click to remove)' : 'Click to mark owned (board / bench / shop)');
        return `<button type="button" class="smpick-btn p-0 bg-transparent border-0 rounded-md focus:outline-none" data-champ="${escAttr(u)}">${renderChampIconHTML(u, info.c, {
          setNum: 19,
          size: 'md',
          isAvailable: isAv,
          showAvailCheck: isAv && !isPin,
          isPinned: isPin,
          showPinStar: isPin,
          showUnlockDot: !!info.ul,
          interactive: true,
          tip: true,
          tipExtra,
        })}</button>`;
      }).join('');
      return `<div class="flex flex-wrap items-center gap-2 py-0.5">
        <span class="w-20 text-[11px] font-semibold shrink-0 whitespace-nowrap flex items-center gap-1" style="color:${bucket.color}">
          <span>${bucket.label}</span>
          ${availInRow > 0 ? `<span class="font-mono text-[10px] px-1 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">${availInRow}</span>` : ''}
        </span>
        <div class="flex flex-wrap gap-1.5 flex-1">${tiles}</div>
      </div>`;
    }).join('');

    pickerEl.querySelectorAll('.smpick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        hideTip();
        toggleAvail(btn.dataset.champ);
      });
    });

    const embDrawer = document.getElementById('smeechEmblemDrawer');
    embDrawer.classList.toggle('hidden', !st.emblemsOpen);
    if (st.emblemsOpen) {
      const embGrid = document.getElementById('smeechEmblemGrid');
      embGrid.innerHTML = solver.traitNames.map((t) => {
        const active = !!st.emblems[t];
        const cls = active
          ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)] font-semibold'
          : 'bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-[var(--primary)] hover:text-[var(--foreground)]';
        return `<button type="button" class="sm-emb-btn px-2 py-0.5 rounded-full border text-[11px] transition-colors ${cls}" data-trait="${escAttr(t)}">${escAttr(t)}</button>`;
      }).join('');
      embGrid.querySelectorAll('.sm-emb-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const t = btn.dataset.trait;
          if (st.emblems[t]) delete st.emblems[t];
          else st.emblems[t] = 1;
          st.missingTier = 'all';
          st.lookForUnit = null;
          render(data, true);
        });
      });
    }

    const presetBar = document.getElementById('smeechPresetBar');
    presetBar.innerHTML = SMEECH_PRESETS.map((preset, idx) => {
      const isAct = st.avail.length === preset.champs.length && preset.champs.every((u) => availSet.has(u));
      const icons = preset.icons.map((u) => {
        const c = (data.champs[u] || { c: 4 }).c;
        return renderChampIconHTML(u, c, { setNum: 19, size: 'xs', tip: false });
      }).join('');
      const cls = isAct
        ? 'bg-amber-500 text-gray-950 border-amber-500 font-semibold'
        : 'border-[var(--border)] bg-[var(--secondary)]/60 text-[var(--foreground)] hover:border-amber-500';
      return `<button type="button" class="smpreset-btn inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full border text-[11px] transition-colors ${cls}" data-pidx="${idx}" title="${escAttr(preset.champs.join(', '))}">
        <span class="inline-flex items-center -space-x-1">${icons}</span>
        <span>${escAttr(preset.label)}</span>
      </button>`;
    }).join('');
    presetBar.querySelectorAll('.smpreset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = SMEECH_PRESETS[Number(btn.dataset.pidx)];
        if (!preset) return;
        hideTip();
        const same = st.avail.length === preset.champs.length && preset.champs.every((u) => st.avail.includes(u));
        st.avail = same ? [] : [...preset.champs];
        st.pinned = [];
        st.resultFilter = '';
        const filterEl = document.getElementById('smeechResultFilter');
        if (filterEl) filterEl.value = '';
        resetResultView();
        render(data, true);
      });
    });
  }

  function renderBoardCardHTML(comp, rank, pinSet) {
    const m = comp.missing;
    let missBadgeCls = 'bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/30';
    let missLabel = `${m} Missing · ${comp.mCost}g`;
    if (m === 0) {
      missBadgeCls = 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40';
      missLabel = '0 Missing — Ready Now!';
    } else if (m === 1) {
      missBadgeCls = 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/40';
    } else if (m === 2) {
      missBadgeCls = 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40';
    }

    const traitBadgeCls = comp.active > st.target
      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35 font-semibold'
      : 'bg-[var(--secondary)] text-[var(--foreground)] border-[var(--border)] font-semibold';

    const ownedTiles = comp.availUnits.map((u) => {
      const info = data.champs[u] || { c: 1 };
      const isPin = pinSet.has(u);
      return `<button type="button" class="sm-owned-btn p-0 bg-transparent border-0 rounded-md focus:outline-none" data-champ="${escAttr(u)}" aria-label="Remove ${escAttr(u)} from owned">${renderChampIconHTML(u, info.c, {
        setNum: 19,
        size: 'md',
        isAvailable: !isPin,
        showAvailCheck: !isPin,
        isPinned: isPin,
        showPinStar: isPin,
        interactive: true,
        tip: true,
        tipExtra: isPin ? 'Pinned owned unit (click to remove)' : 'Owned (click to remove)',
      })}</button>`;
    }).join('');

    const missingBlockHTML = comp.missingUnits.length > 0
      ? `<div class="inline-flex flex-wrap items-center gap-2 px-2.5 py-1.5 rounded-lg border border-dashed border-amber-500/55 bg-amber-500/[0.07]">
          <span class="text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">Look for (${comp.missingUnits.length})</span>
          ${comp.missingUnits.map((u) => {
            const info = data.champs[u] || { c: 1 };
            return `<button type="button" class="sm-got-btn group inline-flex items-center gap-1.5 pr-1.5 py-0.5 pl-0.5 rounded-md bg-[var(--card)] border border-amber-500/50 hover:border-emerald-500 hover:ring-1 hover:ring-emerald-500 transition cursor-pointer" data-champ="${escAttr(u)}" title="Mark ${escAttr(u)} as owned">
              ${renderChampIconHTML(u, info.c, {
                setNum: 19,
                size: 'sm',
                tip: true,
                tipExtra: 'Unavailable — look for in shop',
              })}
              <span class="text-[11px] font-medium text-[var(--foreground)] leading-tight">${escAttr(u)}</span>
              <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 group-hover:bg-emerald-500 group-hover:text-white transition-colors">+Add</span>
            </button>`;
          }).join('')}
        </div>`
      : '';

    const flexBlockHTML = comp.flexSlots > 0
      ? `<span class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-emerald-500/45 bg-emerald-500/[0.06] text-[11px] font-medium text-emerald-700 dark:text-emerald-300">+${comp.flexSlots} Any ${comp.flexSlots === 1 ? 'Unit' : 'Units'} (flex)</span>`
      : '';

    const activePills = comp.activeTraits.map((tr) => {
      let cls = 'bg-[var(--secondary)] border-[var(--border)] text-[var(--foreground)]';
      if (tr.isKdaStar) cls = 'bg-purple-500/12 border-purple-500/35 text-purple-700 dark:text-purple-300';
      else if (tr.fromEmblem) cls = 'bg-amber-500/12 border-amber-500/35 text-amber-700 dark:text-amber-300';
      const suffix = tr.isKdaStar ? '★' : '';
      const tipTitle = tr.isKdaStar
        ? '2 K/DA counts as active only if combined K/DA star level is 3+ (e.g. one 2★ + one 1★)'
        : (tr.isBp1 ? `${tr.t} activates at 1 unit and counts as a non-unique trait for Smeech` : `${tr.cnt} ${tr.t} (breakpoint ${tr.bp}${tr.fromEmblem ? ', includes emblem' : ''})`);
      return `<span class="px-2 py-0.5 rounded-full text-[11px] border ${cls}" title="${escAttr(tipTitle)}">${tr.bp} ${escAttr(tr.t)}${suffix}</span>`;
    }).join('');

    return `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3 space-y-2 hover:border-[var(--primary)]/50 transition-colors">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="font-mono text-[11px] text-[var(--muted-foreground)] w-7">#${rank}</span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${missBadgeCls}">${missLabel}</span>
          <span class="px-2 py-0.5 rounded-full text-[11px] border ${traitBadgeCls}">${comp.active} Non-Unique Traits</span>
          ${comp.flexSlots > 0 ? `<span class="px-2 py-0.5 rounded-full text-[11px] border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">${comp.availUnits.length + comp.missingUnits.length}/${st.level} slots needed</span>` : ''}
        </div>
        <div class="text-[11px] font-mono text-[var(--muted-foreground)]">
          ${comp.availUnits.length} owned · ${comp.missing} missing
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        ${comp.availUnits.length > 0 ? `<div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400 mr-0.5">Owned (${comp.availUnits.length})</span>
          ${ownedTiles}
        </div>` : ''}
        ${missingBlockHTML}
        ${flexBlockHTML}
      </div>

      <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--border)]/60">
        <span class="text-[10px] font-semibold text-[var(--muted-foreground)] uppercase tracking-wide mr-0.5">Active (${comp.active}):</span>
        ${activePills}
      </div>
    </div>`;
  }

  function renderResults() {
    if (!solver || !data) return;
    const solved = getSolvedCached();
    if (!solved) return;

    const tierPillsEl = document.getElementById('smeechTierPills');
    const lookForEl = document.getElementById('smeechLookForStrip');
    const resEl = document.getElementById('smeechResults');
    const pagerEl = document.getElementById('smeechPager');
    const pinSet = new Set(st.pinned);

    if (solved.error) {
      tierPillsEl.innerHTML = `<span class="text-xs font-medium text-amber-600 dark:text-amber-400">${escAttr(solved.error)}</span>`;
      lookForEl.classList.add('hidden');
      resEl.innerHTML = `<div class="bg-[var(--card)] border border-amber-500/40 rounded-xl p-6 text-center text-sm text-[var(--foreground)]">${escAttr(solved.error)}</div>`;
      pagerEl.classList.add('hidden');
      return;
    }

    const allBoards = solved.results;
    const tiers = [];
    for (let m = 0; m < solved.countByM.length; m++) {
      if (solved.countByM[m] > 0) tiers.push([m, solved.countByM[m]]);
    }

    tierPillsEl.innerHTML = [
      `<button type="button" class="smtier-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-medium" data-tier="all" data-active="${st.missingTier === 'all' ? 'true' : 'false'}">All (${allBoards.length}${solved.totalFound > allBoards.length ? '+' : ''})</button>`,
      ...tiers.map(([m, cnt]) => {
        const isAct = String(st.missingTier) === String(m);
        return `<button type="button" class="smtier-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-medium" data-tier="${m}" data-active="${isAct ? 'true' : 'false'}">${m} Missing (${cnt})</button>`;
      }),
      `<span class="text-[11px] font-mono text-[var(--muted-foreground)] ml-1">Lv ${st.level} · ${solved.ms}ms</span>`,
    ].join('');

    tierPillsEl.querySelectorAll('.smtier-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.missingTier = btn.dataset.tier === 'all' ? 'all' : Number(btn.dataset.tier);
        st.showLimit = 50;
        renderResults();
      });
    });

    if (solved.minMissing !== null && solved.minMissing >= 1 && solved.lookForSummary.length > 0 && st.avail.length > 0) {
      lookForEl.classList.remove('hidden');
      const itemsHTML = solved.lookForSummary.map((item) => {
        const isAct = st.lookForUnit === item.name;
        const cls = isAct
          ? 'border-amber-500 bg-amber-500/18 text-[var(--foreground)] font-semibold'
          : 'border-[var(--border)] bg-[var(--secondary)]/60 text-[var(--foreground)] hover:border-amber-500';
        return `<span class="inline-flex items-center rounded-full border transition-colors ${cls}">
          <button type="button" class="smlook-btn inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 text-[11px]" data-champ="${escAttr(item.name)}" title="Filter boards looking for ${escAttr(item.name)}">
            ${renderChampIconHTML(item.name, item.cost, { setNum: 19, size: 'xs', tip: false })}
            <span>${escAttr(item.name)}</span>
            <span class="font-mono text-[10px] text-[var(--muted-foreground)]">×${item.count}</span>
          </button>
          <button type="button" class="smlook-add pr-2 pl-1 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 border-l border-[var(--border)]/70" data-champ="${escAttr(item.name)}" title="Hit ${escAttr(item.name)} in shop? Add to Owned">+Add</button>
        </span>`;
      }).join('');

      lookForEl.innerHTML = `<div class="flex flex-wrap items-center gap-1.5">
        <span class="text-[var(--muted-foreground)] shrink-0">
          <strong class="text-[var(--foreground)]">Top units to look for (${solved.minMissing} missing):</strong>
        </span>
        ${itemsHTML}
        ${st.lookForUnit ? '<button type="button" id="smeechClearLookFor" class="text-[11px] text-amber-600 dark:text-amber-400 hover:underline ml-1">Clear unit filter</button>' : ''}
      </div>`;

      lookForEl.querySelectorAll('.smlook-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const u = btn.dataset.champ;
          st.lookForUnit = (st.lookForUnit === u) ? null : u;
          st.showLimit = 50;
          renderResults();
        });
      });
      lookForEl.querySelectorAll('.smlook-add').forEach((btn) => {
        btn.addEventListener('click', () => toggleAvail(btn.dataset.champ, { immediate: true }));
      });
      const clrLook = document.getElementById('smeechClearLookFor');
      if (clrLook) {
        clrLook.addEventListener('click', () => {
          st.lookForUnit = null;
          renderResults();
        });
      }
    } else {
      lookForEl.classList.add('hidden');
      lookForEl.innerHTML = '';
    }

    const rf = st.resultFilter.trim().toLowerCase();
    const filtered = allBoards.filter((b) => {
      if (st.missingTier !== 'all' && b.missing !== st.missingTier) return false;
      if (st.lookForUnit && !b.missingUnits.includes(st.lookForUnit)) return false;
      if (rf) {
        const hitUnit = b.availUnits.some((u) => u.toLowerCase().includes(rf)) ||
          b.missingUnits.some((u) => u.toLowerCase().includes(rf));
        const hitTrait = b.activeTraits.some((tr) => tr.t.toLowerCase().includes(rf));
        if (!hitUnit && !hitTrait) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      const hint = allBoards.length === 0
        ? (st.level === 8
          ? 'No 9-trait Level 8 board found under current constraints. Try switching to <strong>Level 9</strong> or unpinning units.'
          : 'No 9-trait board found under current constraints. Try unpinning units or adjusting the target.')
        : 'No solved boards match your current tier/search filter. Click <strong>All</strong> or clear the board filter box above.';
      resEl.innerHTML = `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">${hint}</div>`;
      pagerEl.classList.add('hidden');
      return;
    }

    const shown = filtered.slice(0, st.showLimit);
    const introBanner = st.avail.length === 0
      ? `<div class="text-xs text-[var(--muted-foreground)] px-1 flex flex-wrap items-center justify-between gap-2">
          <span>Showing cheapest shop-ready <strong>Level ${st.level}</strong> boards with <strong>${st.target}+ non-unique traits</strong> — click your owned units above to personalize by fewest missing units.</span>
          <span class="font-mono">${shown.length} of ${filtered.length} boards</span>
        </div>`
      : `<div class="text-xs text-[var(--muted-foreground)] px-1 flex flex-wrap items-center justify-between gap-2">
          <span>Ordered by <strong class="text-[var(--foreground)]">fewest unavailable units needed</strong> (then cheapest missing cost &amp; most active traits)${st.lookForUnit ? ` · Filtering for <strong class="text-amber-600 dark:text-amber-400">${escAttr(st.lookForUnit)}</strong>` : ''}.</span>
          <span class="font-mono">Showing ${shown.length} of ${filtered.length} boards</span>
        </div>`;

    resEl.innerHTML = introBanner + shown.map((c, idx) => renderBoardCardHTML(c, idx + 1, pinSet)).join('');

    resEl.querySelectorAll('.sm-got-btn, .sm-owned-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        hideTip();
        toggleAvail(btn.dataset.champ, { immediate: true });
      });
    });

    if (filtered.length > shown.length) {
      const rem = filtered.length - shown.length;
      const step = Math.min(50, rem);
      pagerEl.classList.remove('hidden');
      pagerEl.innerHTML = `
        <button type="button" id="smeechShowMore" class="px-3.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] text-xs font-medium text-[var(--foreground)]">Show ${step} More (${rem} remaining)</button>
        ${rem > step ? `<button type="button" id="smeechShowAll" class="px-3.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--secondary)] hover:border-[var(--primary)] text-xs font-medium text-[var(--foreground)]">Show All (${filtered.length})</button>` : ''}
      `;
      document.getElementById('smeechShowMore').addEventListener('click', () => {
        st.showLimit += 50;
        renderResults();
      });
      const allBtn = document.getElementById('smeechShowAll');
      if (allBtn) {
        allBtn.addEventListener('click', () => {
          st.showLimit = filtered.length;
          renderResults();
        });
      }
    } else {
      pagerEl.classList.add('hidden');
      pagerEl.innerHTML = '';
    }
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    container.innerHTML = SMEECH_TEMPLATE;

    container.querySelectorAll('.smlevel-btn').forEach((b) => {
      b.addEventListener('click', () => {
        st.level = Number(b.dataset.smlevel);
        resetResultView();
        render(data, true);
      });
    });
    document.getElementById('smeechTarget').addEventListener('change', (e) => {
      st.target = Number(e.target.value);
      resetResultView();
      render(data, true);
    });
    document.getElementById('smeechKdaTwo').addEventListener('change', (e) => {
      st.kdaTwo = !!e.target.checked;
      resetResultView();
      render(data, true);
    });
    document.getElementById('smeechEmblemToggle').addEventListener('click', () => {
      st.emblemsOpen = !st.emblemsOpen;
      renderPickerAndControls();
    });
    document.getElementById('smeechEmblemClear').addEventListener('click', () => {
      st.emblems = {};
      st.missingTier = 'all';
      st.lookForUnit = null;
      render(data, true);
    });
    document.getElementById('smeechResultFilter').addEventListener('input', (e) => {
      st.resultFilter = e.target.value;
      st.showLimit = 50;
      renderResults();
    });
    document.getElementById('smeechClearBtn').addEventListener('click', () => {
      st.avail = [];
      st.pinned = [];
      st.emblems = {};
      st.resultFilter = '';
      resetResultView();
      document.getElementById('smeechResultFilter').value = '';
      render(data, true);
    });
  }

  function render(set19Data = data, immediate = true) {
    if (set19Data && set19Data !== data) {
      data = set19Data;
      solver = createSmeechSolver(data);
      cache.clear();
    }
    if (!data || !solver) return;
    mount();
    renderPickerAndControls();
    if (immediate) renderResults();
    else scheduleSolve();
  }

  return { render };
}
