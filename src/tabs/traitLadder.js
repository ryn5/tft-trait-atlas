import {
  COST_COLORS,
  SET19_EMBLEM_MAP,
  SET19_EMBLEMS,
  TRAIT_LADDER_REWARDS,
} from '../config/constants.js';
import { createTraitLadderSolver, getExactRungReward } from '../solvers/traitLadder.js';
import { state } from '../state.js';
import { renderChampIconHTML } from '../ui/champIcon.js';
import { hideTip } from '../ui/tooltip.js';
import { escAttr } from '../utils/dom.js';
import { inferAkaliTraitFromActive, renderCopyTeamCodeBtnHTML } from '../utils/teamCode.js';

const TRAIT_LADDER_TEMPLATE = `
  <!-- Controls Card -->
  <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-3.5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold text-gray-900" style="background:#d99b1e">Set 19: Prismatic Tour</span>
          <h2 class="text-sm sm:text-base font-semibold tracking-tight">Trait Ladder Solver</h2>
        </div>
        <p class="text-xs text-[var(--muted-foreground)] max-w-2xl">
          Maximize simultaneous non-unique traits for the <strong>Trait Ladder</strong> Prismatic Augment. Plan minimal-swap <strong>9 → 13 → 14</strong> transitions, find the highest-ceiling <strong>Spatula / Frying Pan</strong> craft, or explore exact ceiling boards. <em>(Rungs 10–12 pay nothing.)</em>
        </p>
      </div>

      <!-- Mode Switcher -->
      <div class="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-full border border-[var(--border)] bg-[var(--background)]">
        <button type="button" class="tl-mode-btn pill-btn px-3 py-1 rounded-full border text-xs font-semibold" data-tlmode="transitions" data-active="true">Transitions</button>
        <button type="button" class="tl-mode-btn pill-btn px-3 py-1 rounded-full border text-xs font-semibold" data-tlmode="emblems" data-active="false">Emblem Choice</button>
        <button type="button" class="tl-mode-btn pill-btn px-3 py-1 rounded-full border text-xs font-semibold" data-tlmode="best" data-active="false">Best Board</button>
      </div>
    </div>

    <!-- Primary Controls Row -->
    <div class="pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center gap-2.5 text-xs">
      <!-- Board Slots -->
      <div class="inline-flex items-center gap-1 p-0.5 rounded-full border border-[var(--border)] bg-[var(--background)]">
        <span id="tlLevelLabel" class="text-[11px] font-medium text-[var(--muted-foreground)] pl-2 pr-1">Max Slots:</span>
        <button type="button" class="tl-level-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-semibold" data-tllvl="7" data-active="false">Lv 7</button>
        <button type="button" class="tl-level-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-semibold" data-tllvl="8" data-active="false">Lv 8</button>
        <button type="button" class="tl-level-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-semibold" data-tllvl="9" data-active="false">Lv 9</button>
        <button type="button" class="tl-level-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-semibold" data-tllvl="10" data-active="true">Lv 10</button>
      </div>

      <!-- Board Style -->
      <div class="inline-flex items-center gap-1 p-0.5 rounded-full border border-[var(--border)] bg-[var(--background)]">
        <span class="text-[11px] font-medium text-[var(--muted-foreground)] pl-2 pr-1">Style:</span>
        <button type="button" class="tl-style-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-medium" data-tlstyle="expensive" data-active="true">Expensive</button>
        <button type="button" class="tl-style-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-medium" data-tlstyle="cheap" data-active="false">Cheapest</button>
        <button type="button" class="tl-style-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-medium" data-tlstyle="no5" data-active="false">No 5-Costs</button>
      </div>

      <!-- Craft Source (Emblem Choice mode only) -->
      <div id="tlCraftWrap" class="hidden inline-flex items-center gap-1 p-0.5 rounded-full border border-[var(--border)] bg-[var(--background)]">
        <span class="text-[11px] font-medium text-[var(--muted-foreground)] pl-2 pr-1">Craft:</span>
        <button type="button" class="tl-craft-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-medium" data-tlcraft="either" data-active="true">Spat / Pan</button>
        <button type="button" class="tl-craft-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-medium" data-tlcraft="spatula" data-active="false">Spatula</button>
        <button type="button" class="tl-craft-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-medium" data-tlcraft="pan" data-active="false">Frying Pan</button>
        <button type="button" class="tl-craft-btn pill-btn px-2.5 py-0.5 rounded-full border text-xs font-medium" data-tlcraft="all" data-active="false">All (+Armory)</button>
      </div>

      <!-- Rule Toggles -->
      <div class="inline-flex flex-wrap items-center gap-1.5 ml-auto">
        <button type="button" id="tlUnlocksToggle" class="px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors" title="Include Set 19 unlockable champions (Alune, Tristana, Smeech, etc.) — required for 13/14 traits with 1 emblem"></button>
        <button type="button" id="tlKdaToggle" class="px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors" title="When ON, 2 K/DA units count as active (requires 3+ combined K/DA star levels, e.g. one 2★ + one 1★)"></button>
      </div>
    </div>

    <!-- Held Emblems -->
    <div class="pt-2.5 border-t border-[var(--border)] space-y-2 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[var(--muted-foreground)]"><strong class="text-[var(--foreground)]">Emblems Held</strong> — click to add/toggle:</span>
          <span id="tlHeldEmblemTray" class="inline-flex flex-wrap items-center gap-1.5"></span>
        </div>
        <button type="button" id="tlEmblemClear" class="hidden text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline">Reset Emblems</button>
      </div>
      <div id="tlEmblemGrid" class="flex flex-wrap gap-1.5"></div>
    </div>

    <!-- Include / Exclude Units -->
    <div class="pt-2.5 border-t border-[var(--border)] space-y-2 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[var(--muted-foreground)]"><strong class="text-[var(--foreground)]">Unit Constraints</strong>:</span>
          <span id="tlConstraintSummary" class="text-[var(--muted-foreground)]"></span>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" id="tlClearUnitsBtn" class="hidden text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline">Clear Constraints</button>
          <button type="button" id="tlTogglePickerBtn" class="px-2.5 py-0.5 rounded-md border border-[var(--border)] bg-[var(--secondary)]/60 text-[11px] font-medium text-[var(--foreground)] hover:border-[var(--primary)] transition-colors">
            + Include / Exclude Units
          </button>
        </div>
      </div>
      <div id="tlConstraintTrays" class="hidden flex flex-wrap items-center gap-2"></div>
      <div id="tlUnitPickerWrap" class="hidden pt-2 border-t border-[var(--border)]/60 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="inline-flex items-center gap-1 p-0.5 rounded-full border border-[var(--border)] bg-[var(--background)]">
            <span class="text-[11px] font-medium text-[var(--muted-foreground)] pl-2 pr-1">Click action:</span>
            <button type="button" class="tl-pickmode-btn pill-btn px-2.5 py-0.5 rounded-full border text-[11px] font-semibold" data-tlpm="include" data-active="true">★ Include (Must field)</button>
            <button type="button" class="tl-pickmode-btn pill-btn px-2.5 py-0.5 rounded-full border text-[11px] font-semibold" data-tlpm="exclude" data-active="false">✕ Exclude (Ban)</button>
          </div>
          <span class="text-[11px] text-[var(--muted-foreground)]">Tip: Click any unit on a solved board below to Include it</span>
        </div>
        <div id="tlChampPicker" class="space-y-1.5"></div>
      </div>
    </div>
  </div>

  <!-- Live Ceilings & Cashout Rungs Card -->
  <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-2.5 text-xs">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div id="tlCeilingStrip" class="flex flex-wrap items-center gap-1.5"></div>
      <div class="flex items-center gap-2.5">
        <span id="tlSolveMeta" class="text-[11px] font-mono text-[var(--muted-foreground)]"></span>
        <button type="button" id="tlRewardsToggle" class="px-2.5 py-0.5 rounded-md border border-[var(--border)] text-[11px] font-medium text-[var(--foreground)] hover:border-[var(--primary)] transition-colors">
          Rewards Table (2–14)
        </button>
      </div>
    </div>
    <div id="tlKeyRungsBar" class="grid grid-cols-1 sm:grid-cols-3 gap-2"></div>
    <div id="tlRewardsTableWrap" class="hidden pt-2 border-t border-[var(--border)]/70"></div>
  </div>

  <!-- Main Solver Output -->
  <div id="tlOutput" class="space-y-3"></div>
`;

function formatEmblemRecipe(emb, compact = false) {
  if (!emb) return '';
  if (emb.source === 'armory') return compact ? 'Armory' : 'Armory only';
  const base = emb.source === 'spatula' ? (compact ? 'Spat' : 'Spatula') : (compact ? 'Pan' : 'Frying Pan');
  const comp = compact ? emb.shortComponent : emb.component;
  return `${base} + ${comp}`;
}

function recipeBadgeClass(source) {
  if (source === 'spatula') {
    return 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/35';
  }
  if (source === 'pan') {
    return 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/35';
  }
  return 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/35';
}

function rungBadgeClass(traits) {
  if (traits >= 14) return 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-300 border-emerald-500/45';
  if (traits >= 13) return 'bg-amber-500/18 text-amber-700 dark:text-amber-300 border-amber-500/45';
  if (traits >= 9) return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40';
  return 'bg-[var(--secondary)] text-[var(--foreground)] border-[var(--border)]';
}

export function createTraitLadderTab(container) {
  const st = state.traitLadder;
  const cache = new Map();
  let mounted = false;
  let data = null;
  let solver = null;
  let solveTimer = null;

  function buildCacheKey(prefix) {
    const embKey = Object.entries(st.emblems)
      .filter(([, v]) => v > 0)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([k, v]) => `${k}:${v}`)
      .join(',');
    return [
      prefix,
      st.level,
      st.style,
      st.craftFrom,
      st.includeUnlocks ? 1 : 0,
      st.kdaTwo ? 1 : 0,
      embKey,
      [...st.included].sort().join(','),
      [...st.excluded].sort().join(','),
    ].join('|');
  }

  function getCached(prefix, fn) {
    const key = buildCacheKey(prefix);
    if (cache.has(key)) return cache.get(key);
    const val = fn();
    if (cache.size > 120) cache.clear();
    cache.set(key, val);
    return val;
  }

  function baseSolverOpts() {
    return {
      level: st.level,
      style: st.style,
      craftFrom: st.craftFrom,
      emblems: st.emblems,
      included: st.included,
      excluded: st.excluded,
      includeUnlocks: st.includeUnlocks,
      kdaTwo: st.kdaTwo,
    };
  }

  function scheduleRenderOutput() {
    if (solveTimer) clearTimeout(solveTimer);
    solveTimer = setTimeout(() => {
      solveTimer = null;
      renderOutput();
    }, 30);
  }

  function toggleIncludeUnit(name) {
    const eIdx = st.excluded.indexOf(name);
    if (eIdx >= 0) st.excluded.splice(eIdx, 1);
    const iIdx = st.included.indexOf(name);
    if (iIdx >= 0) st.included.splice(iIdx, 1);
    else st.included.push(name);
    renderControls();
    scheduleRenderOutput();
  }

  function toggleExcludeUnit(name) {
    const iIdx = st.included.indexOf(name);
    if (iIdx >= 0) st.included.splice(iIdx, 1);
    const eIdx = st.excluded.indexOf(name);
    if (eIdx >= 0) st.excluded.splice(eIdx, 1);
    else st.excluded.push(name);
    renderControls();
    scheduleRenderOutput();
  }

  function addEmblem(trait, delta = 1) {
    const next = Math.max(0, Math.min(3, (st.emblems[trait] || 0) + delta));
    if (next === 0) delete st.emblems[trait];
    else st.emblems[trait] = next;
    render(data, true);
  }

  function renderActiveTraitPillsHTML(activeTraits) {
    return activeTraits.map((tr) => {
      let cls = 'bg-[var(--secondary)] border-[var(--border)] text-[var(--foreground)]';
      if (tr.fromEmblem) {
        cls = 'bg-amber-500/12 border-amber-500/35 text-amber-700 dark:text-amber-300';
      } else if (tr.isKdaStar) {
        cls = 'bg-purple-500/12 border-purple-500/35 text-purple-700 dark:text-purple-300';
      }
      const suffix = tr.isKdaStar ? '★' : '';
      const embNote = tr.fromEmblem ? ` (+${tr.emblemCount} emblem)` : '';
      const tipTitle = tr.isKdaStar
        ? `2 K/DA counts as active with 3+ combined K/DA star levels${embNote}`
        : `${tr.cnt} ${tr.t} (breakpoint ${tr.bp})${embNote}`;
      return `<span class="px-2 py-0.5 rounded-full text-[11px] border ${cls}" title="${escAttr(tipTitle)}">${tr.bp} ${escAttr(tr.t)}${suffix}</span>`;
    }).join('');
  }

  function renderUnitRowHTML(units, opts = {}) {
    const { size = 'md', highlightAdded = null, includeSet = new Set(st.included) } = opts;
    return units.map((u) => {
      const info = data.champs[u] || { c: 1 };
      const isInc = includeSet.has(u);
      const isAdded = highlightAdded && highlightAdded.has(u);
      const tipExtra = isInc
        ? 'Included unit (click to unpin)'
        : (isAdded ? 'Added on this transition step (click to include)' : 'Click to include (must appear)');
      return `<button type="button" class="tl-unit-pin p-0 bg-transparent border-0 rounded-md focus:outline-none" data-champ="${escAttr(u)}" aria-label="${isInc ? 'Unpin' : 'Include'} ${escAttr(u)}">${renderChampIconHTML(u, info.c, {
        setNum: 19,
        size,
        isPinned: isInc,
        showPinStar: isInc,
        isAvailable: !isInc && isAdded,
        showAvailCheck: !isInc && isAdded,
        showUnlockDot: Boolean(info.ul),
        interactive: true,
        tip: true,
        tipExtra,
      })}</button>`;
    }).join('');
  }

  function renderUnlockFooterHTML(unlockUnits) {
    if (!unlockUnits || unlockUnits.length === 0) return '';
    const parts = unlockUnits.map((u) => `<span class="inline-flex items-center gap-1">
      <strong class="text-amber-700 dark:text-amber-300">${escAttr(u.name)}</strong>
      <span class="text-[var(--muted-foreground)]">(${escAttr(u.ul)})</span>
    </span>`).join('<span class="text-[var(--muted-foreground)]">·</span>');
    return `<div class="flex flex-wrap items-center gap-1.5 text-[11px] pt-1 border-t border-[var(--border)]/50">
      <span class="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35">Unlocks (${unlockUnits.length})</span>
      ${parts}
    </div>`;
  }

  function renderControls() {
    if (!solver || !data) return;

    container.querySelectorAll('.tl-mode-btn').forEach((b) => {
      b.dataset.active = b.dataset.tlmode === st.mode ? 'true' : 'false';
    });
    container.querySelectorAll('.tl-level-btn').forEach((b) => {
      b.dataset.active = Number(b.dataset.tllvl) === st.level ? 'true' : 'false';
    });
    container.querySelectorAll('.tl-style-btn').forEach((b) => {
      b.dataset.active = b.dataset.tlstyle === st.style ? 'true' : 'false';
    });
    container.querySelectorAll('.tl-craft-btn').forEach((b) => {
      b.dataset.active = b.dataset.tlcraft === st.craftFrom ? 'true' : 'false';
    });

    const levelLabel = document.getElementById('tlLevelLabel');
    levelLabel.textContent = st.mode === 'transitions' ? 'Max Slots:' : 'Board Slots:';
    document.getElementById('tlCraftWrap').classList.toggle('hidden', st.mode !== 'emblems');

    const ulBtn = document.getElementById('tlUnlocksToggle');
    ulBtn.textContent = st.includeUnlocks ? 'Unlocks: ON' : 'Unlocks: OFF (Shop-ready)';
    ulBtn.className = st.includeUnlocks
      ? 'px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-colors bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/45'
      : 'px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:text-[var(--foreground)]';

    const kdaBtn = document.getElementById('tlKdaToggle');
    kdaBtn.textContent = st.kdaTwo ? '2 K/DA (2★+1★): ON' : '2 K/DA (2★+1★): OFF';
    kdaBtn.className = st.kdaTwo
      ? 'px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-colors bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/40'
      : 'px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:text-[var(--foreground)]';

    // Held emblems tray
    const heldEntries = Object.entries(st.emblems)
      .filter(([, v]) => v > 0)
      .sort((a, b) => a[0].localeCompare(b[0]));
    const heldTray = document.getElementById('tlHeldEmblemTray');
    const embClear = document.getElementById('tlEmblemClear');
    embClear.classList.toggle('hidden', heldEntries.length === 0);

    if (heldEntries.length === 0) {
      heldTray.innerHTML = '<span class="text-[11px] italic text-[var(--muted-foreground)]">None selected</span>';
    } else {
      heldTray.innerHTML = heldEntries.map(([trait, cnt]) => {
        const meta = SET19_EMBLEM_MAP[trait];
        const recipe = formatEmblemRecipe(meta, true);
        return `<span class="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full border border-[var(--primary)] bg-[var(--primary)]/12 text-[var(--foreground)] font-medium text-[11px]" title="${escAttr(formatEmblemRecipe(meta))}">
          <span>${escAttr(trait)}${cnt > 1 ? ` ×${cnt}` : ''}</span>
          <span class="text-[10px] text-[var(--muted-foreground)] hidden sm:inline">(${escAttr(recipe)})</span>
          ${cnt < 3 ? `<button type="button" class="tl-emb-inc w-4 h-4 rounded-full hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] inline-flex items-center justify-center font-bold leading-none" data-trait="${escAttr(trait)}" title="Add another ${escAttr(trait)} Emblem">+</button>` : ''}
          <button type="button" class="tl-emb-dec w-4 h-4 rounded-full hover:bg-rose-500 hover:text-white inline-flex items-center justify-center font-bold leading-none" data-trait="${escAttr(trait)}" title="Remove ${escAttr(trait)} Emblem">×</button>
        </span>`;
      }).join('');

      heldTray.querySelectorAll('.tl-emb-inc').forEach((btn) => {
        btn.addEventListener('click', () => addEmblem(btn.dataset.trait, 1));
      });
      heldTray.querySelectorAll('.tl-emb-dec').forEach((btn) => {
        btn.addEventListener('click', () => addEmblem(btn.dataset.trait, -1));
      });
    }

    // All 22 Set 19 emblems grid
    const embGrid = document.getElementById('tlEmblemGrid');
    embGrid.innerHTML = SET19_EMBLEMS.map((emb) => {
      const cnt = st.emblems[emb.trait] || 0;
      const active = cnt > 0;
      const srcDot = emb.source === 'spatula'
        ? '<span class="inline-block w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true"></span>'
        : (emb.source === 'pan'
          ? '<span class="inline-block w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" aria-hidden="true"></span>'
          : '<span class="inline-block w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" aria-hidden="true"></span>');
      const cls = active
        ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)] font-semibold'
        : 'bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-[var(--primary)] hover:text-[var(--foreground)]';
      return `<button type="button" class="tl-emb-btn inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] transition-colors ${cls}" data-trait="${escAttr(emb.trait)}" title="${escAttr(`${emb.trait} Emblem — ${formatEmblemRecipe(emb)}`)}">
        ${active ? '' : srcDot}
        <span>${escAttr(emb.trait)}${cnt > 1 ? ` ×${cnt}` : ''}</span>
      </button>`;
    }).join('');
    embGrid.querySelectorAll('.tl-emb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trait = btn.dataset.trait;
        if (st.emblems[trait]) delete st.emblems[trait];
        else st.emblems[trait] = 1;
        render(data, true);
      });
    });

    // Unit constraints summary + trays
    const hasConstraints = st.included.length > 0 || st.excluded.length > 0;
    const summaryEl = document.getElementById('tlConstraintSummary');
    if (!hasConstraints) {
      summaryEl.innerHTML = '<span>Any unit</span>';
    } else {
      const parts = [];
      if (st.included.length > 0) parts.push(`<span class="text-amber-600 dark:text-amber-400 font-medium">${st.included.length} included</span>`);
      if (st.excluded.length > 0) parts.push(`<span class="text-rose-600 dark:text-rose-400 font-medium">${st.excluded.length} excluded</span>`);
      summaryEl.innerHTML = parts.join(' · ');
    }
    document.getElementById('tlClearUnitsBtn').classList.toggle('hidden', !hasConstraints);

    const togglePickerBtn = document.getElementById('tlTogglePickerBtn');
    togglePickerBtn.textContent = st.pickerOpen ? 'Hide Unit Picker' : '+ Include / Exclude Units';

    const traysEl = document.getElementById('tlConstraintTrays');
    if (hasConstraints) {
      traysEl.classList.remove('hidden');
      const incChips = st.included.map((u) => {
        const info = data.champs[u] || { c: 1 };
        return `<span class="inline-flex items-center gap-1 pl-1 pr-1.5 py-0.5 rounded-full border border-amber-500/55 bg-amber-500/12 text-[var(--foreground)]">
          ${renderChampIconHTML(u, info.c, { setNum: 19, size: 'xs', tip: true, tipExtra: 'Included (must appear on board)' })}
          <span class="font-medium text-[11px]">${escAttr(u)}</span>
          <button type="button" class="tl-rm-inc text-[var(--muted-foreground)] hover:text-[var(--foreground)] font-bold leading-none pl-0.5" data-champ="${escAttr(u)}" aria-label="Remove ${escAttr(u)}">×</button>
        </span>`;
      }).join('');
      const excChips = st.excluded.map((u) => {
        const info = data.champs[u] || { c: 1 };
        return `<span class="inline-flex items-center gap-1 pl-1 pr-1.5 py-0.5 rounded-full border border-rose-500/50 bg-rose-500/10 text-[var(--foreground)]">
          ${renderChampIconHTML(u, info.c, { setNum: 19, size: 'xs', dimmed: true, tip: true, tipExtra: 'Excluded (banned from board)' })}
          <span class="font-medium text-[11px] line-through opacity-80">${escAttr(u)}</span>
          <button type="button" class="tl-rm-exc text-[var(--muted-foreground)] hover:text-[var(--foreground)] font-bold leading-none pl-0.5" data-champ="${escAttr(u)}" aria-label="Unban ${escAttr(u)}">×</button>
        </span>`;
      }).join('');
      traysEl.innerHTML = [
        incChips ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[10px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">Include</span>${incChips}</div>` : '',
        excChips ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[10px] font-semibold uppercase tracking-wide text-rose-600 dark:text-rose-400">Exclude</span>${excChips}</div>` : '',
      ].filter(Boolean).join('');

      traysEl.querySelectorAll('.tl-rm-inc').forEach((btn) => {
        btn.addEventListener('click', () => {
          hideTip();
          toggleIncludeUnit(btn.dataset.champ);
        });
      });
      traysEl.querySelectorAll('.tl-rm-exc').forEach((btn) => {
        btn.addEventListener('click', () => {
          hideTip();
          toggleExcludeUnit(btn.dataset.champ);
        });
      });
    } else {
      traysEl.classList.add('hidden');
      traysEl.innerHTML = '';
    }

    // Collapsible roster picker
    const pickerWrap = document.getElementById('tlUnitPickerWrap');
    pickerWrap.classList.toggle('hidden', !st.pickerOpen);
    if (st.pickerOpen) {
      container.querySelectorAll('.tl-pickmode-btn').forEach((b) => {
        b.dataset.active = b.dataset.tlpm === st.pickerMode ? 'true' : 'false';
      });
      const incSet = new Set(st.included);
      const excSet = new Set(st.excluded);
      const costBuckets = [
        { label: '1-Cost', color: COST_COLORS[1], list: [] },
        { label: '2-Cost', color: COST_COLORS[2], list: [] },
        { label: '3-Cost', color: COST_COLORS[3], list: [] },
        { label: '4-Cost', color: COST_COLORS[4], list: [] },
        { label: '5/7-Cost', color: COST_COLORS[5], list: [] },
      ];
      for (const u of solver.champs) {
        const c = data.champs[u].c;
        costBuckets[c <= 4 ? c - 1 : 4].list.push(u);
      }

      const pickerEl = document.getElementById('tlChampPicker');
      pickerEl.innerHTML = costBuckets.map((bucket) => {
        const tiles = bucket.list.map((u) => {
          const info = data.champs[u];
          const isInc = incSet.has(u);
          const isExc = excSet.has(u);
          const tipExtra = isInc
            ? 'Included (click to toggle)'
            : (isExc ? 'Excluded (click to toggle)' : (st.pickerMode === 'include' ? 'Click to include on every board' : 'Click to exclude from search'));
          return `<button type="button" class="tl-pick-btn p-0 bg-transparent border-0 rounded-md focus:outline-none" data-champ="${escAttr(u)}">${renderChampIconHTML(u, info.c, {
            setNum: 19,
            size: 'sm',
            isPinned: isInc,
            showPinStar: isInc,
            dimmed: isExc,
            extraClass: isExc ? 'is-excluded' : '',
            badgeText: isExc ? '✕' : '',
            showUnlockDot: Boolean(info.ul),
            interactive: true,
            tip: true,
            tipExtra,
          })}</button>`;
        }).join('');
        return `<div class="flex flex-wrap items-center gap-2 py-0.5">
          <span class="w-16 text-[11px] font-semibold shrink-0 whitespace-nowrap" style="color:${bucket.color}">${bucket.label}</span>
          <div class="flex flex-wrap gap-1 flex-1">${tiles}</div>
        </div>`;
      }).join('');

      pickerEl.querySelectorAll('.tl-pick-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          hideTip();
          if (st.pickerMode === 'include') toggleIncludeUnit(btn.dataset.champ);
          else toggleExcludeUnit(btn.dataset.champ);
        });
      });
    }
  }

  function renderCeilingsAndRewards(ceilingByLevel, solveMs) {
    const stripEl = document.getElementById('tlCeilingStrip');
    const metaEl = document.getElementById('tlSolveMeta');
    const keyBarEl = document.getElementById('tlKeyRungsBar');
    const tableWrap = document.getElementById('tlRewardsTableWrap');
    const rewardsBtn = document.getElementById('tlRewardsToggle');

    rewardsBtn.textContent = st.rewardsOpen ? 'Hide Rewards Table' : 'Rewards Table (2–14)';
    metaEl.textContent = solveMs !== null ? `${solveMs}ms` : '';

    const levels = [7, 8, 9, 10];
    stripEl.innerHTML = [
      '<span class="text-[var(--muted-foreground)] font-medium mr-0.5">Exact Ceilings:</span>',
      ...levels.map((lvl) => {
        const val = ceilingByLevel[lvl];
        const isCur = lvl === st.level;
        const badgeCls = isCur
          ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)] font-semibold'
          : 'bg-[var(--background)] text-[var(--foreground)] border-[var(--border)] hover:border-[var(--primary)]';
        const valText = val === null ? '—' : `${val}T`;
        const star = val !== null && val >= 13 ? ' ★' : '';
        return `<button type="button" class="tl-ceil-lvl px-2.5 py-0.5 rounded-full border text-[11px] font-mono transition-colors ${badgeCls}" data-tllvl="${lvl}" title="Switch board slots to Lv ${lvl}">Lv ${lvl}: ${valText}${star}</button>`;
      }),
    ].join('');

    stripEl.querySelectorAll('.tl-ceil-lvl').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.level = Number(btn.dataset.tllvl);
        render(data, true);
      });
    });

    const curCap = ceilingByLevel[st.level] || 0;
    const keyRungs = [
      { traits: 9, label: '9 Traits', short: '10g + Lucky Item Chest + 2× 5-cost' },
      { traits: 13, label: '13 Traits', short: '15g + Radiant TG + Duplicator + Remover' },
      { traits: 14, label: '14 Traits', short: '10g + Masterwork Upgrade' },
    ];
    keyBarEl.innerHTML = keyRungs.map((kr) => {
      let earliest = null;
      for (const lvl of levels) {
        if (ceilingByLevel[lvl] !== null && ceilingByLevel[lvl] >= kr.traits) {
          earliest = lvl;
          break;
        }
      }
      const reachableAtCur = curCap >= kr.traits;
      const cls = reachableAtCur
        ? 'border-emerald-500/45 bg-emerald-500/[0.07]'
        : (earliest !== null
          ? 'border-amber-500/40 bg-amber-500/[0.05]'
          : 'border-[var(--border)] bg-[var(--background)]/60 opacity-75');
      const statusText = reachableAtCur
        ? `Earliest Lv ${earliest}`
        : (earliest !== null ? `Needs Lv ${earliest}` : 'Unreachable');
      const statusCls = reachableAtCur
        ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15'
        : (earliest !== null
          ? 'text-amber-700 dark:text-amber-300 bg-amber-500/15'
          : 'text-[var(--muted-foreground)] bg-[var(--secondary)]');
      return `<div class="rounded-lg border px-2.5 py-2 flex flex-col gap-0.5 ${cls}">
        <div class="flex items-center justify-between gap-1.5">
          <span class="font-semibold text-[var(--foreground)]">${kr.label}</span>
          <span class="px-1.5 py-0.2 rounded-full text-[10px] font-semibold font-mono ${statusCls}">${statusText}</span>
        </div>
        <span class="text-[11px] text-[var(--muted-foreground)] leading-snug">${kr.short}</span>
      </div>`;
    }).join('');

    tableWrap.classList.toggle('hidden', !st.rewardsOpen);
    if (st.rewardsOpen) {
      const rows = TRAIT_LADDER_REWARDS.map((r) => {
        const hit = !r.empty && curCap >= r.traits;
        const rowCls = r.empty
          ? 'text-[var(--muted-foreground)]/70'
          : (r.key
            ? (hit ? 'bg-emerald-500/[0.08] font-medium' : 'bg-amber-500/[0.05] font-medium')
            : '');
        return `<tr class="border-t border-[var(--border)]/60 ${rowCls}">
          <td class="py-1 px-2 font-mono font-semibold whitespace-nowrap">${r.traits} Traits${r.key ? ' ★' : ''}</td>
          <td class="py-1 px-2">${escAttr(r.reward)}</td>
          <td class="py-1 px-2 text-right font-mono text-[11px] whitespace-nowrap">${r.empty ? '—' : (hit ? '<span class="text-emerald-600 dark:text-emerald-400">Reachable</span>' : '<span class="text-[var(--muted-foreground)]">Locked</span>')}</td>
        </tr>`;
      }).join('');
      tableWrap.innerHTML = `<div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="text-[11px] text-[var(--muted-foreground)]">
              <th class="py-1 px-2 font-semibold">Rung</th>
              <th class="py-1 px-2 font-semibold">Set 19 Cashout Reward</th>
              <th class="py-1 px-2 font-semibold text-right">At Lv ${st.level}</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
    }
  }

  function renderTransitionsOutput(outputEl) {
    const res = getCached('transitions', () => solver.solveTransitions(baseSolverOpts()));
    renderCeilingsAndRewards(res.ceilingByLevel, res.ms);

    if (res.error) {
      outputEl.innerHTML = `<div class="bg-[var(--card)] border border-amber-500/40 rounded-xl p-6 text-center text-sm text-[var(--foreground)]">${escAttr(res.error)}</div>`;
      return;
    }

    const heldTotal = Object.values(st.emblems).reduce((s, v) => s + (v || 0), 0);
    const banners = [];
    if (heldTotal === 0) {
      banners.push(`<div class="bg-sky-500/[0.08] border border-sky-500/35 rounded-xl px-3.5 py-2.5 text-xs text-[var(--foreground)] flex flex-wrap items-center justify-between gap-2">
        <span><strong>Tip:</strong> Trait Ladder always grants 1 random emblem on pickup — click your starting emblem above to unlock <strong>13</strong> and <strong>14</strong> trait routes.</span>
        <button type="button" class="tl-jump-emblems px-2.5 py-1 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] text-[11px] font-semibold">Compare All Emblems →</button>
      </div>`);
    } else if (res.maxActiveAtCap < 14) {
      const missingRung = res.maxActiveAtCap < 13 ? 13 : 14;
      const hintParts = [];
      if (st.level < 10 && (res.ceilingByLevel[10] || 0) >= missingRung) {
        hintParts.push(`increase Max Slots to <strong>Lv 10</strong>`);
      }
      if (!st.includeUnlocks) {
        hintParts.push(`enable <strong>Unlocks</strong> (Alune + 1 unlock breaks the cap)`);
      }
      hintParts.push(`add a <strong>2nd emblem</strong> in Emblem Choice`);
      banners.push(`<div class="bg-amber-500/[0.08] border border-amber-500/35 rounded-xl px-3.5 py-2.5 text-xs text-[var(--foreground)] flex flex-wrap items-center justify-between gap-2">
        <span><strong>${missingRung} traits</strong> isn’t reachable under current constraints (max <strong>${res.maxActiveAtCap}</strong> at Lv ${st.level}). To reach ${missingRung}, ${hintParts.join(' or ')}.</span>
        <button type="button" class="tl-jump-emblems px-2.5 py-1 rounded-md border border-amber-500/50 bg-[var(--card)] hover:border-[var(--primary)] text-[11px] font-semibold">Open Emblem Choice →</button>
      </div>`);
    }

    if (res.routes.length === 0) {
      outputEl.innerHTML = banners.join('') + `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">No transition route found under current constraints. Try relaxing Include/Exclude units or switching Board Style.</div>`;
      bindOutputJumpers(outputEl);
      return;
    }

    const planSummary = res.planRungs.map((s) => `<strong>${s.rung}T</strong> <span class="text-[var(--muted-foreground)]">(Lv ${s.level})</span>`).join(' → ');
    const intro = `<div class="text-xs text-[var(--muted-foreground)] px-1 flex flex-wrap items-center justify-between gap-2">
      <span>Optimal cashout progression: ${planSummary} — ranked by <strong class="text-[var(--foreground)]">fewest dropped units</strong>, then board style.</span>
      <span class="font-mono">${res.routes.length} transition ${res.routes.length === 1 ? 'route' : 'routes'}</span>
    </div>`;

    const includeSet = new Set(st.included);
    const routesHTML = res.routes.map((route, rIdx) => {
      const dropBadge = route.totalDrops === 0
        ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border border-emerald-500/45 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">0 Drops · Pure Additive</span>'
        : `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-300">${route.totalDrops} ${route.totalDrops === 1 ? 'Drop' : 'Drops'}</span>`;

      const stepsHTML = route.steps.map((step, sIdx) => {
        const addedSet = step.diff ? new Set(step.diff.added) : null;
        let diffHTML = '';
        if (step.diff) {
          if (step.diff.sameBoard) {
            diffHTML = `<div class="flex items-center gap-2 px-3 py-1.5 text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-500/[0.06] border-y border-[var(--border)]/60">
              <span class="font-bold">↓</span>
              <span><strong>Same board (0 swaps)</strong> — play 1 additional combat to claim ${step.rung} traits after claiming ${route.steps[sIdx - 1].rung} traits.</span>
            </div>`;
          } else {
            const addChips = step.diff.added.map((u) => {
              const info = data.champs[u] || { c: 1 };
              return `<span class="inline-flex items-center gap-1 pl-0.5 pr-1.5 py-0.5 rounded-md border border-emerald-500/45 bg-emerald-500/10 text-[11px] font-medium text-[var(--foreground)]">
                ${renderChampIconHTML(u, info.c, { setNum: 19, size: 'xs', showUnlockDot: Boolean(info.ul), tip: true })}
                <span>${escAttr(u)}</span>
              </span>`;
            }).join('');
            const dropChips = step.diff.dropped.map((u) => {
              const info = data.champs[u] || { c: 1 };
              return `<span class="inline-flex items-center gap-1 pl-0.5 pr-1.5 py-0.5 rounded-md border border-rose-500/45 bg-rose-500/10 text-[11px] font-medium text-[var(--foreground)]">
                ${renderChampIconHTML(u, info.c, { setNum: 19, size: 'xs', dimmed: true, tip: true })}
                <span class="line-through opacity-80">${escAttr(u)}</span>
              </span>`;
            }).join('');
            diffHTML = `<div class="flex flex-wrap items-center gap-2 px-3 py-1.5 text-[11px] bg-[var(--secondary)]/55 border-y border-[var(--border)]/60">
              <span class="font-bold text-[var(--muted-foreground)]">↓ Keep ${step.diff.kept.length}</span>
              ${addChips ? `<span class="inline-flex flex-wrap items-center gap-1"><span class="font-semibold text-emerald-700 dark:text-emerald-300">+Add (${step.diff.added.length}):</span>${addChips}</span>` : ''}
              ${dropChips ? `<span class="inline-flex flex-wrap items-center gap-1"><span class="font-semibold text-rose-700 dark:text-rose-300">−Drop (${step.diff.dropped.length}):</span>${dropChips}</span>` : ''}
            </div>`;
          }
        }

        const rw = step.reward || getExactRungReward(step.rung);
        const rwText = rw && !rw.empty ? rw.reward : '';

        const copyStepBtn = renderCopyTeamCodeBtnHTML(step.board.units, {
          setNum: 19,
          akaliTrait: inferAkaliTraitFromActive(step.board.activeTraits),
          compact: true,
        });

        return `${diffHTML}
        <div class="p-3 space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${rungBadgeClass(step.board.active)}">Rung ${step.rung}${step.board.active > step.rung ? ` (${step.board.active}T)` : ''}</span>
              <span class="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold border border-[var(--border)] bg-[var(--secondary)] text-[var(--foreground)]">Lv ${step.level}</span>
              ${rwText ? `<span class="text-[11px] text-[var(--muted-foreground)]">${escAttr(rwText)}</span>` : ''}
            </div>
            <div class="flex items-center gap-2 text-[11px] font-mono text-[var(--muted-foreground)]">
              <span>${step.board.totalCost}g · ${step.board.unlockCount} ${step.board.unlockCount === 1 ? 'unlock' : 'unlocks'}</span>
              ${copyStepBtn}
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            ${renderUnitRowHTML(step.board.units, { size: 'md', highlightAdded: addedSet, includeSet })}
          </div>

          <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--border)]/50">
            <span class="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)] mr-0.5">Active (${step.board.active}):</span>
            ${renderActiveTraitPillsHTML(step.board.activeTraits)}
          </div>
          ${renderUnlockFooterHTML(step.board.unlockUnits)}
        </div>`;
      }).join('');

      return `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden hover:border-[var(--primary)]/50 transition-colors">
        <div class="px-3.5 py-2.5 bg-[var(--secondary)]/45 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-xs font-bold text-[var(--foreground)]">Route #${rIdx + 1}</span>
            ${dropBadge}
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${rungBadgeClass(route.capActive)}">Cap: ${route.capActive} Traits</span>
          </div>
          <div class="text-[11px] font-mono text-[var(--muted-foreground)]">
            Final ${route.capCost}g · ${route.capUnlocks} ${route.capUnlocks === 1 ? 'unlock' : 'unlocks'}
          </div>
        </div>
        <div>${stepsHTML}</div>
      </div>`;
    }).join('');

    outputEl.innerHTML = banners.join('') + intro + routesHTML;
    bindUnitPinButtons(outputEl);
    bindOutputJumpers(outputEl);
  }

  function renderEmblemChoiceOutput(outputEl) {
    const ceilings = getCached('ceilings', () => solver.getCeilingSummary({ ...baseSolverOpts(), levels: [7, 8, 9, 10] }));
    const res = getCached('emblems', () => solver.solveEmblemChoice(baseSolverOpts()));
    renderCeilingsAndRewards(ceilings, res.ms);

    if (res.error) {
      outputEl.innerHTML = `<div class="bg-[var(--card)] border border-amber-500/40 rounded-xl p-6 text-center text-sm text-[var(--foreground)]">${escAttr(res.error)}</div>`;
      return;
    }

    const craftLabels = {
      either: '16 craftable (Spatula + Frying Pan)',
      spatula: '8 Spatula',
      pan: '8 Frying Pan',
      all: 'all 22 Set 19',
    };
    const intro = `<div class="text-xs text-[var(--muted-foreground)] px-1 flex flex-wrap items-center justify-between gap-2">
      <span>Baseline at <strong class="text-[var(--foreground)]">Lv ${st.level}</strong>: <strong class="text-[var(--foreground)]">${res.baselineActive} traits</strong> — ranking ${craftLabels[st.craftFrom] || 'candidate'} emblems as your next emblem:</span>
      <span class="font-mono">${res.choices.length} emblems evaluated</span>
    </div>`;

    const includeSet = new Set(st.included);
    const cardsHTML = res.choices.map((ch, idx) => {
      const emb = ch.emblem;
      const recipeText = formatEmblemRecipe(emb);
      const isExpanded = st.expandedEmblem === emb.trait || idx < 3;
      const deltaBadge = ch.delta > 0
        ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35">+${ch.delta}</span>`
        : '<span class="px-1.5 py-0.5 rounded-full text-[10px] font-mono text-[var(--muted-foreground)] bg-[var(--secondary)] border border-[var(--border)]">+0</span>';
      const unlockRungBadges = ch.unlockedKeyRungs.map((r) =>
        `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/18 text-amber-700 dark:text-amber-300 border border-amber-500/45">Unlocks ${r}★</span>`,
      ).join('');

      const board = ch.bestBoard;
      const copyEmbBoardBtn = board
        ? renderCopyTeamCodeBtnHTML(board.units, {
            setNum: 19,
            akaliTrait: inferAkaliTraitFromActive(board.activeTraits),
            compact: true,
          })
        : '';
      const boardDetailsHTML = board
        ? `<div class="pt-2 border-t border-[var(--border)]/60 space-y-2 ${isExpanded ? '' : 'hidden'}" data-emb-body="${escAttr(emb.trait)}">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                ${renderUnitRowHTML(board.units, { size: 'sm', includeSet })}
              </div>
              <div class="flex items-center gap-2 text-[11px] font-mono text-[var(--muted-foreground)]">
                <span>${board.totalCost}g · ${board.unlockCount} ${board.unlockCount === 1 ? 'unlock' : 'unlocks'}</span>
                ${copyEmbBoardBtn}
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)] mr-0.5">Active (${board.active}):</span>
              ${renderActiveTraitPillsHTML(board.activeTraits)}
            </div>
            ${renderUnlockFooterHTML(board.unlockUnits)}
          </div>`
        : '';

      return `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3 space-y-2 hover:border-[var(--primary)]/50 transition-colors">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="font-mono text-[11px] text-[var(--muted-foreground)] w-6">#${idx + 1}</span>
            <span class="text-xs font-semibold text-[var(--foreground)]">${escAttr(emb.trait)}</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-medium border ${recipeBadgeClass(emb.source)}">${escAttr(recipeText)}</span>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${rungBadgeClass(ch.maxActive)}">${ch.maxActive} Traits</span>
            ${deltaBadge}
            ${unlockRungBadges}
          </div>
          <div class="flex items-center gap-1.5">
            ${board && idx >= 3 ? `<button type="button" class="tl-emb-expand px-2 py-0.5 rounded-md border border-[var(--border)] text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)]" data-trait="${escAttr(emb.trait)}">${isExpanded ? 'Hide Board' : 'Show Board'}</button>` : ''}
            <button type="button" class="tl-hold-emb px-2.5 py-0.5 rounded-md border border-emerald-500/50 bg-emerald-500/12 hover:bg-emerald-500 hover:text-white text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 transition-colors" data-trait="${escAttr(emb.trait)}" title="Add ${escAttr(emb.trait)} Emblem to held emblems and plan transitions">+ Hold &amp; Plan</button>
          </div>
        </div>
        ${boardDetailsHTML}
      </div>`;
    }).join('');

    outputEl.innerHTML = intro + cardsHTML;
    bindUnitPinButtons(outputEl);

    outputEl.querySelectorAll('.tl-emb-expand').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trait = btn.dataset.trait;
        st.expandedEmblem = st.expandedEmblem === trait ? null : trait;
        renderOutput();
      });
    });
    outputEl.querySelectorAll('.tl-hold-emb').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trait = btn.dataset.trait;
        st.emblems[trait] = Math.min(3, (st.emblems[trait] || 0) + 1);
        st.mode = 'transitions';
        render(data, true);
      });
    });
  }

  function renderBestBoardOutput(outputEl) {
    const ceilings = getCached('ceilings', () => solver.getCeilingSummary({ ...baseSolverOpts(), levels: [7, 8, 9, 10] }));
    const res = getCached('best', () => solver.solveBestBoard({ ...baseSolverOpts(), maxBoards: 24 }));
    renderCeilingsAndRewards(ceilings, res.ms);

    if (res.error) {
      outputEl.innerHTML = `<div class="bg-[var(--card)] border border-amber-500/40 rounded-xl p-6 text-center text-sm text-[var(--foreground)]">${escAttr(res.error)}</div>`;
      return;
    }

    const rf = st.resultFilter.trim().toLowerCase();
    const filtered = res.boards.filter((b) => {
      if (!rf) return true;
      return b.units.some((u) => u.toLowerCase().includes(rf)) ||
        b.activeTraits.some((tr) => tr.t.toLowerCase().includes(rf));
    });

    const rwText = res.reward && !res.reward.empty
      ? ` · Cashout: <strong class="text-[var(--foreground)]">${res.reward.traits}T</strong> (${escAttr(res.reward.reward)})`
      : '';
    const headerBar = `<div class="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
      <div class="text-[var(--muted-foreground)]">
        Exact ceiling at <strong class="text-[var(--foreground)]">Lv ${st.level}</strong>: <strong class="text-[var(--foreground)]">${res.maxActive} active non-unique traits</strong>${rwText}
      </div>
      <div class="flex items-center gap-2 w-full sm:w-auto">
        <input id="tlBestFilter" type="text" value="${escAttr(st.resultFilter)}" placeholder="Filter boards by champ or trait..."
          class="w-full sm:w-56 bg-[var(--card)] border border-[var(--border)] rounded-md px-2.5 py-1 text-xs text-[var(--foreground)]" />
      </div>
    </div>`;

    if (filtered.length === 0) {
      outputEl.innerHTML = headerBar + `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">No ceiling boards match your filter. Clear the search box or relax Include/Exclude constraints.</div>`;
      bindBestFilter(outputEl);
      return;
    }

    const includeSet = new Set(st.included);
    const cardsHTML = filtered.map((b, idx) => {
      const copyBestBtn = renderCopyTeamCodeBtnHTML(b.units, {
        setNum: 19,
        akaliTrait: inferAkaliTraitFromActive(b.activeTraits),
      });
      return `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3 space-y-2 hover:border-[var(--primary)]/50 transition-colors">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="font-mono text-[11px] text-[var(--muted-foreground)] w-7">#${idx + 1}</span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${rungBadgeClass(b.active)}">${b.active} Active Traits</span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-mono border border-[var(--border)] bg-[var(--secondary)] text-[var(--foreground)]">${b.totalCost}g</span>
          ${b.unlockCount === 0
            ? '<span class="px-2 py-0.5 rounded-full text-[11px] border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">0 Unlocks</span>'
            : `<span class="px-2 py-0.5 rounded-full text-[11px] border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300">${b.unlockCount} ${b.unlockCount === 1 ? 'Unlock' : 'Unlocks'}</span>`}
        </div>
        <div class="flex items-center gap-2 text-[11px] font-mono text-[var(--muted-foreground)]">
          <span>${b.deadPips} dead ${b.deadPips === 1 ? 'pip' : 'pips'}</span>
          ${copyBestBtn}
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        ${renderUnitRowHTML(b.units, { size: 'md', includeSet })}
      </div>

      <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--border)]/60">
        <span class="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)] mr-0.5">Active (${b.active}):</span>
        ${renderActiveTraitPillsHTML(b.activeTraits)}
      </div>
      ${renderUnlockFooterHTML(b.unlockUnits)}
    </div>`;
    }).join('');

    outputEl.innerHTML = headerBar + cardsHTML;
    bindBestFilter(outputEl);
    bindUnitPinButtons(outputEl);
  }

  function bindBestFilter(outputEl) {
    const input = outputEl.querySelector('#tlBestFilter');
    if (!input) return;
    input.addEventListener('input', (e) => {
      st.resultFilter = e.target.value;
      const pos = e.target.selectionStart;
      renderOutput();
      const nextInput = document.getElementById('tlBestFilter');
      if (nextInput) {
        nextInput.focus();
        if (pos !== null) nextInput.setSelectionRange(pos, pos);
      }
    });
  }

  function bindUnitPinButtons(outputEl) {
    outputEl.querySelectorAll('.tl-unit-pin').forEach((btn) => {
      btn.addEventListener('click', () => {
        hideTip();
        toggleIncludeUnit(btn.dataset.champ);
      });
    });
  }

  function bindOutputJumpers(outputEl) {
    outputEl.querySelectorAll('.tl-jump-emblems').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.mode = 'emblems';
        render(data, true);
      });
    });
  }

  function renderOutput() {
    if (!solver || !data) return;
    const outputEl = document.getElementById('tlOutput');
    if (!outputEl) return;

    if (st.mode === 'transitions') renderTransitionsOutput(outputEl);
    else if (st.mode === 'emblems') renderEmblemChoiceOutput(outputEl);
    else renderBestBoardOutput(outputEl);
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    container.innerHTML = TRAIT_LADDER_TEMPLATE;

    container.querySelectorAll('.tl-mode-btn').forEach((b) => {
      b.addEventListener('click', () => {
        st.mode = b.dataset.tlmode;
        render(data, true);
      });
    });
    container.querySelectorAll('.tl-level-btn').forEach((b) => {
      b.addEventListener('click', () => {
        st.level = Number(b.dataset.tllvl);
        render(data, true);
      });
    });
    container.querySelectorAll('.tl-style-btn').forEach((b) => {
      b.addEventListener('click', () => {
        st.style = b.dataset.tlstyle;
        render(data, true);
      });
    });
    container.querySelectorAll('.tl-craft-btn').forEach((b) => {
      b.addEventListener('click', () => {
        st.craftFrom = b.dataset.tlcraft;
        render(data, true);
      });
    });
    container.querySelectorAll('.tl-pickmode-btn').forEach((b) => {
      b.addEventListener('click', () => {
        st.pickerMode = b.dataset.tlpm;
        renderControls();
      });
    });

    document.getElementById('tlUnlocksToggle').addEventListener('click', () => {
      st.includeUnlocks = !st.includeUnlocks;
      render(data, true);
    });
    document.getElementById('tlKdaToggle').addEventListener('click', () => {
      st.kdaTwo = !st.kdaTwo;
      render(data, true);
    });
    document.getElementById('tlEmblemClear').addEventListener('click', () => {
      st.emblems = {};
      render(data, true);
    });
    document.getElementById('tlClearUnitsBtn').addEventListener('click', () => {
      st.included = [];
      st.excluded = [];
      render(data, true);
    });
    document.getElementById('tlTogglePickerBtn').addEventListener('click', () => {
      st.pickerOpen = !st.pickerOpen;
      renderControls();
    });
    document.getElementById('tlRewardsToggle').addEventListener('click', () => {
      st.rewardsOpen = !st.rewardsOpen;
      renderOutput();
    });
  }

  function render(set19Data = data, immediate = true) {
    if (set19Data && set19Data !== data) {
      data = set19Data;
      solver = createTraitLadderSolver(data);
      cache.clear();
    }
    if (!data || !solver) return;
    mount();
    renderControls();
    if (immediate) renderOutput();
    else scheduleRenderOutput();
  }

  return { render };
}
