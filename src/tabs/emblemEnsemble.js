import {
  COST_COLORS,
  EE_GRADE_META,
  EE_STYLE_META,
  EMBLEM_ENSEMBLE_PRESETS,
  S19_CLASSES,
  S19_EMBLEMS,
  S19_FRONTLINE_CLASSES,
} from '../config/constants.js';
import { createEmblemEnsembleSolver } from '../solvers/emblemEnsemble.js';
import { state } from '../state.js';
import { renderChampIconHTML } from '../ui/champIcon.js';
import { renderEmblemPicker } from '../ui/emblemPicker.js';
import { hideTip } from '../ui/tooltip.js';
import { escAttr } from '../utils/dom.js';
import { splitSetTraits } from '../utils/math.js';
import { inferAkaliTraitFromActive, renderCopyTeamCodeBtnHTML } from '../utils/teamCode.js';

const MAX_EMBLEMS = 3;

const EE_TEMPLATE = `
  <!-- Intro, Unified Emblem Picker & Unit Constraints -->
  <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-3.5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <span id="eeTitleIcon" class="inline-flex items-center"></span>
          <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold text-gray-900" style="background:#d99b1e">Set 19: Prismatic Tour</span>
          <h2 class="text-sm sm:text-base font-semibold tracking-tight">Trait Tree Solver</h2>
        </div>
        <p class="text-xs text-[var(--muted-foreground)] max-w-3xl">
          <strong>Trait Tree Solver</strong> builds boards around <strong>up to 3 starting emblems</strong>. Pick your emblems below—and optionally lock any carries or tanks you want to play around—to solve <strong>Level 8</strong> &amp; <strong>Level 9</strong> boards with deep verticals, 2-of-3 pivots, and Smeech 9-trait lines.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" id="eeRandomBtn" class="px-2.5 py-1 rounded-md border border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 text-xs font-medium transition-colors" title="Simulate a random 3-emblem Trait Tree start">Roll 3 Random</button>
        <button type="button" id="eeToSmeechBtn" class="hidden px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--secondary)] hover:border-amber-500 text-xs font-medium text-[var(--foreground)] transition-colors">Open in Smeech Solver →</button>
        <span id="eeMatchBadge" class="text-xs font-mono px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--secondary)]">0/3 emblems</span>
        <button type="button" id="eeClearBtn" class="px-2.5 py-1 rounded-md border border-[var(--border)] text-xs hover:border-[var(--primary)] hidden">Clear All</button>
      </div>
    </div>

    <!-- Unified 22-Emblem Picker (up to 3 starting emblems) -->
    <div id="eeEmblemPicker" class="pt-2.5 border-t border-[var(--border)]"></div>

    <!-- 3-Emblem Start Grade Card -->
    <div id="eeGradeBar" class="hidden pt-2 border-t border-[var(--border)]/70"></div>

    <!-- Optional Target Breakpoints per Emblem Trait -->
    <div id="eeTargetsBar" class="hidden pt-2 border-t border-[var(--border)]/70 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs"></div>

    <!-- Live Synergy Insights (bridges & verticals unlocked) -->
    <div id="eeInsightsBar" class="hidden pt-2 border-t border-[var(--border)]/70 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs"></div>

    <!-- Units to Include Picker (full 1c-5c roster, open by default) -->
    <div class="pt-2.5 border-t border-[var(--border)] space-y-2 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-medium text-[var(--muted-foreground)]"><strong class="text-[var(--foreground)]">Units to Include in Comp</strong> — click any champions you want used on every board:</span>
          <span id="eeLockedCount" class="hidden px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-[#c94bb3]/15 text-[#9c2889] dark:text-[#eba0de] border border-[#c94bb3]/35">0 selected</span>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" id="eeClearUnitsBtn" class="hidden text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline">Clear Units</button>
          <button type="button" id="eeToggleUnitPicker" class="px-2.5 py-0.5 rounded-md border border-[var(--border)] bg-[var(--secondary)] hover:border-[var(--primary)] text-[11px] font-medium text-[var(--foreground)]">Hide Units</button>
        </div>
      </div>
      <div id="eeLockedTray" class="hidden flex flex-wrap items-center gap-1.5"></div>
      <div id="eeUnitPickerWrap" class="space-y-2 pt-1">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-[11px] text-[var(--muted-foreground)]">Soft purple glow = matches a picked emblem · Click any champion below or on a solved board to include/remove it:</span>
          <input id="eeUnitSearch" type="text" placeholder="Filter units by name or trait..."
            class="w-full sm:w-64 bg-[var(--background)] border border-[var(--border)] rounded-md px-2.5 py-1 text-xs text-[var(--foreground)]" />
        </div>
        <div id="eeUnitPicker" class="space-y-1.5"></div>
      </div>
    </div>
  </div>

  <!-- Mode + Angle Filters + Quick-Pick Presets -->
  <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2.5 text-xs">
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="text-[var(--muted-foreground)] font-medium mr-1">Board Mode:</span>
        <button type="button" class="eemode-btn pill-btn px-3 py-1 rounded-full border text-xs font-medium" data-eemode="lv8" data-active="true">Lv 8 Standard</button>
        <button type="button" class="eemode-btn pill-btn px-3 py-1 rounded-full border text-xs font-medium" data-eemode="lv9" data-active="false">Lv 9 Cap (+5c)</button>
        <button type="button" class="eemode-btn pill-btn px-3 py-1 rounded-full border text-xs font-medium" data-eemode="both" data-active="false">Side-by-Side (Lv 8 → Lv 9)</button>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <select id="eeStyleFilter" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs text-[var(--foreground)]">
          <option value="all">All Angles (3-Emblem / Vertical / 2-of-3 / Smeech / Clean)</option>
          <option value="trifecta">All 3 Emblems</option>
          <option value="vertical">Deep Vertical (5–7+ Trait)</option>
          <option value="pivot2">Best 2 of 3 (Drop Brick)</option>
          <option value="smeech">Smeech 9-Trait Unlock</option>
          <option value="clean">Zero Extra Unlocks</option>
        </select>
        <select id="eeSort" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs text-[var(--foreground)]">
          <option value="score">Sort: Best Comp Score</option>
          <option value="emblems">Sort: Most Emblems Used</option>
          <option value="traits">Sort: Most Active Traits</option>
          <option value="dead">Sort: Fewest Dead Traits</option>
        </select>
      </div>
    </div>

    <div class="pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center gap-1.5 text-xs">
      <span class="text-[var(--muted-foreground)] shrink-0">
        <strong class="text-[var(--foreground)]">Example 3-Emblem Starts:</strong>
      </span>
      <div id="eePresetBar" class="flex flex-wrap items-center gap-1.5"></div>
    </div>

    <div class="pt-2 border-t border-[var(--border)]/60 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted-foreground)]">
      <span><strong class="text-[var(--foreground)]">Icon Guide:</strong> Border color = gold cost (1c–5c)</span>
      <span><span class="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-[9px] text-white align-middle mr-0.5" style="background:#c94bb3">★</span> Locked core</span>
      <span><span class="inline-flex items-center justify-center px-1 h-3.5 rounded-full text-[8px] font-extrabold text-gray-900 align-middle mr-0.5" style="background:#d99b1e">+9</span> Lv 9 addition</span>
      <span class="ml-auto hidden sm:inline">Hover any icon or emblem for traits, stats &amp; unlocks</span>
    </div>
  </div>

  <!-- Solved Comp Cards -->
  <div id="eeResults" class="space-y-5"></div>
`;

function buildCompTitle(comp) {
  const fullTr = comp.tr.filter((x) => !x[3] && !x[5]);
  const top = fullTr.slice(0, 2);
  if (top.length >= 2) return `${top[0][1]} ${top[0][0]} · ${top[1][1]} ${top[1][0]} ${comp.pc || ''}`.trim();
  if (top.length === 1) return `${top[0][1]} ${top[0][0]} ${comp.pc || ''}`.trim();
  return `${comp.pc || 'Emblem'} Flex Web`;
}

export function createEmblemEnsembleTab(container, ctx = {}) {
  const st = state.emblemEnsemble;
  if (!st.targetBps || typeof st.targetBps !== 'object') st.targetBps = {};
  const cache = new Map();
  const gradeCache = new Map();

  let mounted = false;
  let data = null;
  let solver = null;

  function pruneTargets() {
    const activeSet = new Set(st.emblems);
    for (const k of Object.keys(st.targetBps)) {
      if (!activeSet.has(k)) delete st.targetBps[k];
    }
  }

  function getActiveTargets() {
    pruneTargets();
    const out = {};
    for (const [k, raw] of Object.entries(st.targetBps)) {
      const list = Array.isArray(raw) ? raw : [raw];
      const clean = [...new Set(list.map(Number).filter((v) => Number.isFinite(v) && v >= 0))].sort((a, b) => a - b);
      if (clean.length > 0) out[k] = clean;
    }
    return out;
  }

  function toggleTargetBp(trait, bpVal) {
    if (bpVal === null) {
      delete st.targetBps[trait];
      render();
      return;
    }
    const prev = Array.isArray(st.targetBps[trait])
      ? st.targetBps[trait].slice()
      : (Number.isFinite(Number(st.targetBps[trait])) ? [Number(st.targetBps[trait])] : []);
    const idx = prev.indexOf(bpVal);
    if (idx >= 0) prev.splice(idx, 1);
    else prev.push(bpVal);
    if (prev.length === 0) {
      delete st.targetBps[trait];
    } else {
      prev.sort((a, b) => a - b);
      st.targetBps[trait] = prev;
    }
    render();
  }

  function getSolvedCached(emblems, locked, opts) {
    const targetKey = opts.targetBps
      ? Object.entries(opts.targetBps)
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([k, v]) => `${k}:${Array.isArray(v) ? v.join('/') : v}`)
          .join(',')
      : '';
    const key = [
      [...emblems].sort().join(','),
      [...locked].sort().join(','),
      targetKey,
      opts.level,
      opts.styleFilter,
      opts.quick ? 1 : 0,
    ].join('|');
    if (cache.has(key)) return cache.get(key);
    const res = solver.solve(emblems, locked, opts);
    if (cache.size > 160) cache.clear();
    cache.set(key, res);
    return res;
  }

  function getGradeCached(emblems, baseComps = null) {
    if (!emblems || emblems.length < MAX_EMBLEMS) return null;
    const key = [...emblems].sort().join(',');
    if (gradeCache.has(key)) return gradeCache.get(key);
    const compsForGrade = baseComps || getSolvedCached(emblems, [], { level: 8, styleFilter: 'all', quick: false });
    const info = solver.gradeEmblems(emblems, compsForGrade);
    if (gradeCache.size > 160) gradeCache.clear();
    gradeCache.set(key, info);
    return info;
  }

  function renderGradeBar(gradeInfo) {
    const gradeEl = document.getElementById('eeGradeBar');
    if (!gradeEl) return;
    if (!gradeInfo) {
      gradeEl.classList.add('hidden');
      gradeEl.innerHTML = '';
      return;
    }
    const meta = EE_GRADE_META[gradeInfo.grade] || EE_GRADE_META.B;
    const proTags = (gradeInfo.pros || []).map((p) => (
      `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-medium border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">+ ${escAttr(p)}</span>`
    )).join('');
    const conTags = (gradeInfo.cons || []).map((c) => (
      `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-medium border border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300">− ${escAttr(c)}</span>`
    )).join('');
    const metersHTML = (gradeInfo.breakdown || []).map((b) => {
      const pct = Math.max(4, Math.min(100, Math.round((b.val / b.max) * 100)));
      return `<div class="space-y-0.5">
        <div class="flex items-center justify-between gap-1 text-[10px] whitespace-nowrap">
          <span class="text-[var(--muted-foreground)] font-medium">${escAttr(b.label)}</span>
          <span class="font-mono font-semibold text-[var(--foreground)]">${b.val}/${b.max}</span>
        </div>
        <div class="h-1.5 rounded-full bg-[var(--border)]/70 overflow-hidden">
          <div class="h-full rounded-full transition-all" style="width:${pct}%;background:${meta.barColor}"></div>
        </div>
      </div>`;
    }).join('');

    gradeEl.classList.remove('hidden');
    gradeEl.innerHTML = `<div class="rounded-lg border ${meta.cardCls} px-3 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div class="flex items-start sm:items-center gap-3 min-w-0">
        <div class="shrink-0 flex flex-col items-center justify-center w-12 h-12 rounded-lg border ${meta.badgeCls}" title="Overall 3-Emblem Start Grade (${gradeInfo.score}/100) based on Lv 8 board cap, natural bridges, vertical ceiling, and role fit">
          <span class="text-lg font-extrabold leading-none tracking-tight">${escAttr(gradeInfo.grade)}</span>
          <span class="text-[10px] font-mono opacity-90 mt-0.5">${gradeInfo.score}/100</span>
        </div>
        <div class="space-y-1 min-w-0">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-xs font-semibold text-[var(--foreground)]">3-Emblem Start Grade · ${escAttr(meta.label)}</span>
            ${proTags}${conTags}
          </div>
          <p class="text-[11px] text-[var(--muted-foreground)] leading-snug">${escAttr(gradeInfo.verdict)}</p>
        </div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1.5 shrink-0 lg:w-[400px]">
        ${metersHTML}
      </div>
    </div>`;
  }

  function addEmblem(trait) {
    if (st.emblems.length >= MAX_EMBLEMS) return;
    st.emblems.push(trait);
    render();
  }

  function removeEmblemAt(idx) {
    if (idx < 0 || idx >= st.emblems.length) return;
    st.emblems.splice(idx, 1);
    pruneTargets();
    render();
  }

  function toggleEmblem(trait, allowDuplicate = false) {
    const idx = st.emblems.lastIndexOf(trait);
    if (idx >= 0 && !allowDuplicate) {
      st.emblems.splice(idx, 1);
      pruneTargets();
      render();
      return;
    }
    if (st.emblems.length < MAX_EMBLEMS) {
      st.emblems.push(trait);
      render();
    }
  }

  function toggleLockedUnit(name) {
    const idx = st.locked.indexOf(name);
    if (idx >= 0) st.locked.splice(idx, 1);
    else st.locked.push(name);
    render();
  }

  function rollRandomEmblems() {
    const pool = S19_EMBLEMS.map((e) => e.trait);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    st.emblems = pool.slice(0, MAX_EMBLEMS);
    st.targetBps = {};
    render();
  }

  function renderBoardBlockHTML(comp, coreSet, opts = {}) {
    const { isLv9Upgrade = false, addedSet = null } = opts;
    const pc = comp.pc;
    const pcInfo = data.champs[pc] || { c: 4 };
    const levelBadge = comp.level > 9
      ? `Lv ${comp.level} (${comp.board.length} units)`
      : (comp.level === 9
        ? 'Lv 9 Cap'
        : (comp.n5c > 0 ? 'Lv 8 · +5c' : 'Lv 8 · 1–4c'));
    const levelBadgeCls = comp.level >= 9
      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
      : (comp.n5c > 0 ? 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/30' : 'bg-[var(--secondary)] text-[var(--foreground)] border-[var(--border)]');

    const champsHTML = comp.board.map((u) => {
      const info = data.champs[u] || { c: 1 };
      const isCore = coreSet.has(u);
      const isAdd9 = addedSet ? addedSet.has(u) : false;
      const extraParts = [];
      if (isAdd9) extraParts.push('Added at Level 9 cap');
      extraParts.push(isCore ? 'Selected for comp (click to remove)' : 'Click to include in every comp');
      return `<button type="button" class="ee-board-unit p-0 bg-transparent border-0 rounded-md focus:outline-none" data-champ="${escAttr(u)}" aria-label="${isCore ? 'Remove' : 'Include'} ${escAttr(u)}">${renderChampIconHTML(u, info.c, {
        setNum: 19,
        size: 'lg',
        isCore,
        showCoreStar: isCore,
        isLv9Add: isAdd9 && !isCore,
        isCarry: u === pc,
        interactive: true,
        tip: true,
        tipRole: 'fcboard',
        tipExtra: extraParts.join(' · '),
      })}</button>`;
    }).join('');

    const embSet = new Set(st.emblems);
    const activeTargets = getActiveTargets();
    const renderTraitPill = ({ t, bp, cnt, minBp, isSing, isSplash1, isDead, embCnt }) => {
      const fromEmb = embCnt > 0 || embSet.has(t);
      const targetHit = !isDead && bp > 0 && Array.isArray(activeTargets[t]) && activeTargets[t].includes(bp);
      if (isDead) {
        const need = Math.max(1, (minBp || 2) - cnt);
        const cls = fromEmb
          ? 'border-dashed bg-amber-500/5 border-amber-500/45 text-amber-700/80 dark:text-amber-300/80'
          : 'border-dashed bg-transparent border-[var(--border)] text-[var(--muted-foreground)] opacity-75';
        const tipText = `Unactivated (${cnt}/${minBp}, need ${need} more)${embCnt > 0 ? ` · Includes +${embCnt} emblem` : ''}`;
        return `<span class="px-2 py-0.5 rounded-full text-[11px] border ${cls}" title="${escAttr(tipText)}">${cnt}/${minBp} ${escAttr(t)}${embCnt > 0 ? ` (+${embCnt})` : ''}</span>`;
      }
      let cls = 'bg-[var(--secondary)] border-[var(--border)] text-[var(--foreground)]';
      if (embCnt > 0 && (!isSplash1 || targetHit) && !isSing) {
        cls = bp >= 5
          ? 'font-semibold bg-amber-500 text-gray-950 border-amber-500'
          : 'font-semibold bg-amber-500/15 border-amber-500/55 text-amber-800 dark:text-amber-200';
      } else if (isSing) {
        cls = 'bg-[var(--background)] border-[var(--border)]/80 text-[var(--muted-foreground)]';
      } else if (bp >= 4 && !isSplash1) {
        cls = 'font-semibold bg-[var(--secondary)] border-[var(--border)] text-[var(--foreground)]';
      }
      if (targetHit) cls += ' ring-1 ring-amber-500/80';
      const embBadge = embCnt > 0 ? `<span class="ml-0.5 text-[10px] opacity-80">+${embCnt}</span>` : '';
      const targetMark = targetHit ? '<span class="ml-0.5 text-[10px]" aria-label="Target hit">✓</span>' : '';
      const tipText = `${embCnt > 0
        ? `${cnt} total ${t} (${cnt - embCnt} units + ${embCnt} emblem${embCnt > 1 ? 's' : ''}) · Active at ${bp}`
        : `${cnt} ${t} · Active at ${bp}`}${targetHit ? ' · Target breakpoint hit' : ''}`;
      return `<span class="px-2 py-0.5 rounded-full text-[11px] border ${cls}" title="${escAttr(tipText)}">${bp} ${escAttr(t)}${embBadge}${targetMark}</span>`;
    };

    const traitItems = [
      ...comp.tr.map(([t, bp, cnt, isSing, , isSplash1, embCnt]) => ({ t, bp, cnt, isSing, isSplash1, embCnt: embCnt || 0, isDead: 0 })),
      ...(comp.deadTr || []).map(([t, minBp, cnt, embCnt]) => ({ t, bp: 0, cnt, minBp, isSing: 0, isSplash1: 0, embCnt: embCnt || 0, isDead: 1 })),
    ];
    const { origins: originTr, classes: classTr } = splitSetTraits(traitItems, S19_CLASSES, S19_FRONTLINE_CLASSES);
    const traitRowsHTML = `<div class="space-y-1 pt-1">
      ${originTr.length ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[10px] font-semibold text-[var(--foreground)] w-11 shrink-0">Origins</span>${originTr.map(renderTraitPill).join('')}</div>` : ''}
      ${classTr.length ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[10px] font-semibold text-[var(--foreground)] w-11 shrink-0">Classes</span>${classTr.map(renderTraitPill).join('')}</div>` : ''}
    </div>`;

    const ulEntries = Object.entries(comp.ul || {});
    const ulCls = 'bg-[var(--secondary)] text-[var(--muted-foreground)] border-[var(--border)]';
    const unlockHTML = ulEntries.length === 0
      ? `<span class="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border ${ulCls}">0 Unlocks</span>`
      : ulEntries.map(([u, info]) => {
          const uCost = (data.champs[u] || { c: 4 }).c;
          const uDisplay = renderChampIconHTML(u, uCost, { setNum: 19, size: 'xs', isCore: coreSet.has(u), interactive: true, tip: true, tipExtra: `Unlock: ${info.cond}` });
          return `<span class="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full border ${ulCls}">Unlock ${uDisplay}: ${escAttr(info.cond)}</span>`;
        }).join(' ');

    const carryHTML = pc
      ? `<span class="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">Carry: ${renderChampIconHTML(pc, pcInfo.c, { setNum: 19, size: 'xs', isCore: coreSet.has(pc), interactive: true, tip: true, tipExtra: 'Primary Carry' })}</span>`
      : '';

    const embUsedBadge = comp.emblemsTotal > 0
      ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-semibold border ${comp.emblemsUsed === comp.emblemsTotal ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/35' : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/35'}">${comp.emblemsUsed}/${comp.emblemsTotal} Emblems</span>`
      : '';

    const smeechBadge = comp.smeechReady
      ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-semibold border bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/35" title="Activates ${comp.smeechTraits} non-unique traits — unlocks Smeech!">Smeech Ready (${comp.smeechTraits})</span>`
      : '';

    const unmetBadge = (comp.targetsMet === false && comp.unmetTargets && comp.unmetTargets.length > 0)
      ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-medium border bg-amber-500/12 text-amber-800 dark:text-amber-200 border-amber-500/45" title="Could not hit all target breakpoints simultaneously at Lv ${comp.level}">Closest: ${escAttr(comp.unmetTargets.map((u) => `${u.trait} ${u.got}/${u.target}`).join(', '))}</span>`
      : '';

    const shapeNote = `${comp.n4cC}C / ${comp.n4cT}T (${comp.level >= 9 ? '4c+' : '4c'})`;
    const addNote = (isLv9Upgrade && comp.addedAt9 && comp.addedAt9.length)
      ? `Adds <strong>${escAttr(comp.addedAt9.join(', '))}</strong> at Lv 9 · `
      : '';

    const copyCodeBtnHTML = renderCopyTeamCodeBtnHTML(comp.board, {
      setNum: 19,
      akaliTrait: inferAkaliTraitFromActive(comp.tr),
    });

    return `<div class="rounded-lg border border-[var(--border)] bg-[var(--background)]/60 p-3 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2 py-0.5 rounded-md text-[11px] font-semibold border cursor-help ${levelBadgeCls}" data-tip-kind="eeTag" data-tip-key="${levelBadge}">${levelBadge}</span>
          ${embUsedBadge}
          ${smeechBadge}
          ${unmetBadge}
          ${carryHTML}
        </div>
        <div class="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--muted-foreground)]">
          <span title="Unified board quality score, active non-unique traits, and unactivated natural trait slots">Score ${comp.score.toFixed(1)} · ${comp.nAct} traits · ${comp.dead} dead</span>
          ${copyCodeBtnHTML}
        </div>
      </div>
      <div class="flex flex-wrap gap-2.5 pt-1">${champsHTML}</div>
      ${traitRowsHTML}
      <div class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[var(--border)]/70">
        <div class="flex flex-wrap items-center gap-1.5">${unlockHTML}</div>
        <span class="text-[11px] text-[var(--muted-foreground)]">${addNote}${shapeNote} · ${comp.avgCost.toFixed(1)}c avg</span>
      </div>
    </div>`;
  }

  function renderCompCardHTML(comp, coreList, opts = {}) {
    const { mode = 'lv8', presetMeta = null } = opts;
    const coreSet = new Set(coreList);
    const stMeta = EE_STYLE_META[comp.tagStyle] || EE_STYLE_META.trifecta;
    const title = presetMeta ? `${presetMeta.label} — ${presetMeta.tag}` : buildCompTitle(comp);

    let bodyHTML = '';
    if (mode === 'both' && comp.lv9Cap) {
      const addedSet = new Set(comp.lv9Cap.addedAt9 || []);
      bodyHTML = `<div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div class="space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Level 8 Rolldown</div>
          ${renderBoardBlockHTML(comp, coreSet)}
        </div>
        <div class="space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Level 9 Cap (+${escAttr((comp.lv9Cap.addedAt9 || []).join(', '))})</div>
          ${renderBoardBlockHTML(comp.lv9Cap, coreSet, { isLv9Upgrade: true, addedSet })}
        </div>
      </div>`;
    } else {
      bodyHTML = renderBoardBlockHTML(comp, coreSet);
    }

    const actionBtn = presetMeta
      ? `<button type="button" class="ee-use-preset px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--secondary)] hover:border-amber-500 text-[11px] font-medium text-[var(--foreground)]" data-emblems="${escAttr(presetMeta.emblems.join('|'))}">Load 3 Emblems →</button>`
      : `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium border cursor-help ${stMeta.cls}" data-tip-kind="eeTag" data-tip-key="${stMeta.label}">${stMeta.label}</span>`;

    return `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-2.5">
      <div class="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <div class="flex flex-wrap items-center gap-2 min-w-0">
          <h4 class="text-xs sm:text-sm font-semibold text-[var(--foreground)]">${escAttr(title)}</h4>
        </div>
        <div class="flex items-center gap-2 text-[11px] shrink-0">
          ${actionBtn}
        </div>
      </div>
      ${bodyHTML}
    </div>`;
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    container.innerHTML = EE_TEMPLATE;

    document.getElementById('eeRandomBtn').addEventListener('click', () => {
      hideTip();
      rollRandomEmblems();
    });

    document.getElementById('eeClearBtn').addEventListener('click', () => {
      hideTip();
      st.emblems = [];
      st.targetBps = {};
      st.locked = [];
      st.query = '';
      st.style = 'all';
      const searchEl = document.getElementById('eeUnitSearch');
      if (searchEl) searchEl.value = '';
      document.getElementById('eeStyleFilter').value = 'all';
      render();
    });

    document.getElementById('eeToSmeechBtn').addEventListener('click', () => {
      hideTip();
      const next = {};
      for (const t of st.emblems) next[t] = (next[t] || 0) + 1;
      state.smeech.emblems = next;
      state.smeech.missingTier = 'all';
      if (typeof ctx.switchTab === 'function') ctx.switchTab('smeech');
    });

    document.getElementById('eeClearUnitsBtn').addEventListener('click', () => {
      hideTip();
      st.locked = [];
      st.query = '';
      const searchEl = document.getElementById('eeUnitSearch');
      if (searchEl) searchEl.value = '';
      render();
    });

    document.getElementById('eeToggleUnitPicker').addEventListener('click', () => {
      st.showUnitPicker = !st.showUnitPicker;
      render();
    });

    document.getElementById('eeUnitSearch').addEventListener('input', (e) => {
      st.query = e.target.value;
      renderUnitPicker();
    });

    container.querySelectorAll('.eemode-btn').forEach((b) => {
      b.addEventListener('click', () => {
        st.mode = b.dataset.eemode;
        container.querySelectorAll('.eemode-btn').forEach((x) => {
          x.dataset.active = (x === b) ? 'true' : 'false';
        });
        render();
      });
    });

    document.getElementById('eeStyleFilter').addEventListener('change', (e) => {
      st.style = e.target.value;
      render();
    });

    document.getElementById('eeSort').addEventListener('change', (e) => {
      st.sort = e.target.value;
      render();
    });
  }

  function renderUnitPicker() {
    if (!data || !solver) return;
    const lockedSet = new Set(st.locked);
    const embSet = new Set(st.emblems);
    const q = st.query.trim().toLowerCase();
    const wrapEl = document.getElementById('eeUnitPickerWrap');
    const toggleBtn = document.getElementById('eeToggleUnitPicker');
    const clearUnitsBtn = document.getElementById('eeClearUnitsBtn');
    const pickerEl = document.getElementById('eeUnitPicker');
    const lockedCountEl = document.getElementById('eeLockedCount');
    const lockedTrayEl = document.getElementById('eeLockedTray');

    toggleBtn.textContent = st.showUnitPicker ? 'Hide Units' : 'Show Units';
    wrapEl.classList.toggle('hidden', !st.showUnitPicker);

    lockedCountEl.textContent = `${st.locked.length} selected`;
    lockedCountEl.classList.toggle('hidden', st.locked.length === 0);
    clearUnitsBtn.classList.toggle('hidden', st.locked.length === 0);

    if (st.locked.length > 0) {
      lockedTrayEl.classList.remove('hidden');
      const sortedLocked = [...st.locked].sort((a, b) => {
        const ca = (data.champs[a] || { c: 1 }).c;
        const cb = (data.champs[b] || { c: 1 }).c;
        return ca !== cb ? ca - cb : a.localeCompare(b);
      });
      lockedTrayEl.innerHTML = sortedLocked.map((u) => {
        const info = data.champs[u] || { c: 4, t: [] };
        return `<span class="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full border border-[#c94bb3]/40 bg-[#c94bb3]/10 text-[var(--foreground)]">
          ${renderChampIconHTML(u, info.c, { setNum: 19, size: 'xs', isCore: true, tip: true })}
          <span class="font-semibold">${escAttr(u)}</span>
          <span class="text-[11px] text-[var(--muted-foreground)]">${escAttr(info.t.join(' / '))}</span>
          <button type="button" class="ee-rm-unit ml-0.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)] font-bold leading-none" data-champ="${escAttr(u)}" aria-label="Remove ${escAttr(u)}">×</button>
        </span>`;
      }).join('');
      lockedTrayEl.querySelectorAll('.ee-rm-unit').forEach((btn) => {
        btn.addEventListener('click', () => {
          hideTip();
          toggleLockedUnit(btn.dataset.champ);
        });
      });
    } else {
      lockedTrayEl.classList.add('hidden');
      lockedTrayEl.innerHTML = '';
    }

    if (!st.showUnitPicker) return;

    const buckets = [
      { cost: 1, label: '1-Cost', color: COST_COLORS[1], list: [] },
      { cost: 2, label: '2-Cost', color: COST_COLORS[2], list: [] },
      { cost: 3, label: '3-Cost', color: COST_COLORS[3], list: [] },
      { cost: 4, label: '4-Cost', color: COST_COLORS[4], list: [] },
      { cost: 5, label: '5-Cost', color: COST_COLORS[5], list: [] },
    ];
    for (const u of solver.poolNames) {
      const c = data.champs[u].c;
      buckets[c <= 4 ? c - 1 : 4].list.push(u);
    }
    for (const b of buckets) b.list.sort((a, bName) => a.localeCompare(bName));

    pickerEl.innerHTML = buckets.map((row) => {
      const selInRow = row.list.filter((u) => lockedSet.has(u)).length;
      const tiles = row.list.map((u) => {
        const info = data.champs[u];
        const isSel = lockedSet.has(u);
        const matchesEmb = embSet.size > 0 && info.t.some((t) => embSet.has(t));
        const matchesQuery = !q || u.toLowerCase().includes(q) || info.t.some((t) => t.toLowerCase().includes(q));
        let tipExtra = isSel ? 'Selected for comp (click to remove)' : 'Click to include in every comp';
        if (!isSel && matchesEmb) {
          const hit = info.t.filter((t) => embSet.has(t)).join(', ');
          tipExtra = `Matches starting emblem: ${hit} · click to include`;
        }
        return `<button type="button" class="eepick-unit p-0 bg-transparent border-0 rounded-md focus:outline-none" data-champ="${escAttr(u)}">${renderChampIconHTML(u, info.c, {
          setNum: 19,
          size: 'md',
          isCore: isSel,
          showCoreStar: isSel,
          isSynergy: matchesEmb && matchesQuery,
          showUnlockDot: !!info.ul,
          selected: isSel,
          dimmed: !isSel && !matchesQuery,
          interactive: true,
          tip: true,
          tipExtra,
        })}</button>`;
      }).join('');
      return `<div class="flex flex-wrap items-center gap-2 py-0.5">
        <span class="w-20 text-[11px] font-semibold shrink-0 whitespace-nowrap flex items-center gap-1" style="color:${row.color}">
          <span>${row.label}</span>
          ${selInRow > 0 ? `<span class="font-mono text-[10px] px-1 rounded bg-[#c94bb3]/15 text-[#9c2889] dark:text-[#eba0de]">${selInRow}</span>` : ''}
        </span>
        <div class="flex flex-wrap gap-1.5 flex-1">${tiles}</div>
      </div>`;
    }).join('');

    pickerEl.querySelectorAll('.eepick-unit').forEach((btn) => {
      btn.addEventListener('click', () => {
        hideTip();
        toggleLockedUnit(btn.dataset.champ);
      });
    });
  }

  function render(setData = data) {
    if (setData && setData !== data) {
      data = setData;
      solver = createEmblemEnsembleSolver(data);
      cache.clear();
      gradeCache.clear();
    }
    if (!data || !solver) return;
    mount();

    // Sync title icon & controls
    const titleIcon = document.getElementById('eeTitleIcon');
    if (titleIcon && !titleIcon.innerHTML) {
      titleIcon.innerHTML = renderChampIconHTML('Smeech', 7, {
        setNum: 19,
        size: 'sm',
        tip: true,
        tipExtra: 'Trait Tree Solver: build around up to 3 starting emblems',
      });
    }

    container.querySelectorAll('.eemode-btn').forEach((x) => {
      x.dataset.active = (x.dataset.eemode === st.mode) ? 'true' : 'false';
    });
    document.getElementById('eeStyleFilter').value = st.style;
    document.getElementById('eeSort').value = st.sort;
    const activeTargets = getActiveTargets();
    const activeTargetKeys = Object.keys(activeTargets);
    const solveLevel = st.mode === 'lv9' ? 9 : 8;
    const effSolveLevel = Math.max(solveLevel, st.locked.length);

    document.getElementById('eeClearBtn').classList.toggle('hidden', st.emblems.length === 0 && st.locked.length === 0 && st.style === 'all' && activeTargetKeys.length === 0);
    document.getElementById('eeToSmeechBtn').classList.toggle('hidden', st.emblems.length === 0);

    // Count picked copies per emblem trait
    const embCounts = {};
    for (const t of st.emblems) embCounts[t] = (embCounts[t] || 0) + 1;

    // Render unified Trait Ladder-style 22-emblem picker (capped at 3 total starting emblems)
    renderEmblemPicker(document.getElementById('eeEmblemPicker'), {
      setNum: 19,
      counts: embCounts,
      label: 'Starting Emblems',
      hint: 'click up to 3 emblems',
      emptyText: 'None selected',
      maxPerTrait: MAX_EMBLEMS,
      maxTotal: MAX_EMBLEMS,
      onToggle: (trait, shiftKey) => toggleEmblem(trait, shiftKey),
      onIncrement: (trait) => addEmblem(trait),
      onDecrement: (trait) => removeEmblemAt(st.emblems.lastIndexOf(trait)),
      onClear: () => {
        st.emblems = [];
        st.targetBps = {};
        render();
      },
    });

    // Render Target Breakpoints Bar (independent multi-select union toggles per emblem)
    const targetsEl = document.getElementById('eeTargetsBar');
    if (st.emblems.length > 0) {
      const uniqueEmbs = [];
      for (const t of st.emblems) {
        if (!uniqueEmbs.includes(t)) uniqueEmbs.push(t);
      }
      const groupHTML = uniqueEmbs.map((trait) => {
        const embCnt = embCounts[trait] || 1;
        const bps = (data.traits[trait] && data.traits[trait].bp) || [];
        const maxReach = solver.getTraitMaxCount(trait, embCnt, effSolveLevel);
        const selList = activeTargets[trait] || [];
        const isAny = selList.length === 0;

        const anyCls = isAny
          ? 'bg-[var(--foreground)] text-[var(--background)] border-[var(--foreground)] font-semibold'
          : 'bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-amber-500 hover:text-[var(--foreground)]';

        const zeroAct = selList.includes(0);
        const zeroCls = zeroAct
          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/55 font-semibold shadow-sm'
          : 'bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-rose-500/60 hover:text-rose-700 dark:hover:text-rose-300';

        const bpBtns = bps.map((bp) => {
          const isAct = selList.includes(bp);
          const unreachable = bp > maxReach && !isAct;
          if (unreachable) {
            return `<button type="button" disabled class="px-2 py-0.5 rounded border text-[11px] font-mono bg-[var(--background)]/50 text-[var(--muted-foreground)] border-[var(--border)] opacity-40 cursor-not-allowed" title="Requires ${bp} units (max ${maxReach} at Lv ${effSolveLevel})">${bp}</button>`;
          }
          const cls = isAct
            ? 'bg-amber-500 text-gray-950 border-amber-500 font-semibold shadow-sm'
            : 'bg-[var(--background)] text-[var(--foreground)] border-[var(--border)] hover:border-amber-500';
          return `<button type="button" class="ee-bp-btn px-2 py-0.5 rounded border text-[11px] font-mono transition-colors ${cls}" data-trait="${escAttr(trait)}" data-bp="${bp}" aria-pressed="${isAct}" title="${isAct ? `${bp} ${trait} enabled (click to toggle off)` : `Toggle ${bp} ${trait} (union)`}">${bp}</button>`;
        }).join('');
        const cntTag = embCnt > 1 ? `<span class="text-[10px] font-mono text-amber-700 dark:text-amber-300">×${embCnt}</span>` : '';

        return `<div class="inline-flex flex-wrap items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--background)]/70">
          <span class="font-semibold text-[var(--foreground)] mr-0.5 cursor-help" data-tip-kind="emblem" data-tip-key="${escAttr(trait)}">${escAttr(trait)}${cntTag}:</span>
          <button type="button" class="ee-bp-btn px-1.5 py-0.5 rounded border text-[11px] transition-colors ${anyCls}" data-trait="${escAttr(trait)}" data-bp="any" aria-pressed="${isAny}" title="Allow any breakpoint for ${escAttr(trait)} (clears toggles)">Any</button>
          <button type="button" class="ee-bp-btn px-2 py-0.5 rounded border text-[11px] font-mono transition-colors ${zeroCls}" data-trait="${escAttr(trait)}" data-bp="0" aria-pressed="${zeroAct}" title="${zeroAct ? `0 (drop/skip ${trait} Emblem) enabled (click to toggle off)` : `Toggle 0 (drop/skip ${trait} Emblem)`}">0</button>
          ${bpBtns}
        </div>`;
      }).join('');

      const resetBtn = activeTargetKeys.length > 0
        ? '<button type="button" id="eeResetTargetsBtn" class="text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline ml-auto">Reset Targets</button>'
        : '';

      targetsEl.classList.remove('hidden');
      targetsEl.innerHTML = `<span class="text-[var(--muted-foreground)] font-medium shrink-0">Target Breakpoints <span class="opacity-75 font-normal">(toggle 1+ per trait)</span>:</span>${groupHTML}${resetBtn}`;
      targetsEl.querySelectorAll('.ee-bp-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          hideTip();
          const raw = btn.dataset.bp;
          toggleTargetBp(btn.dataset.trait, raw === 'any' ? null : Number(raw));
        });
      });
      const resetEl = document.getElementById('eeResetTargetsBtn');
      if (resetEl) {
        resetEl.addEventListener('click', () => {
          hideTip();
          st.targetBps = {};
          render();
        });
      }
    } else {
      targetsEl.classList.add('hidden');
      targetsEl.innerHTML = '';
    }

    // Live Synergy Insights Bar
    const insightsEl = document.getElementById('eeInsightsBar');
    if (st.emblems.length >= 1) {
      const analysis = solver.analyzeEmblems(st.emblems);
      const lockedSet = new Set(st.locked);
      const parts = [];
      if (analysis.bridges.length > 0) {
        const bridgeIcons = analysis.bridges.map((b) => {
          const isLocked = lockedSet.has(b.name);
          return `<button type="button" class="ee-bridge-btn p-0 bg-transparent border-0 rounded-md focus:outline-none" data-champ="${escAttr(b.name)}">${renderChampIconHTML(b.name, b.cost, {
            setNum: 19,
            size: 'xs',
            isCore: isLocked,
            showCoreStar: isLocked,
            interactive: true,
            tip: true,
            tipExtra: `Natural bridge (${b.matched.join(' + ')}) · click to ${isLocked ? 'unlock' : 'lock'}`,
          })}</button>`;
        }).join('');
        parts.push(`<div class="flex flex-wrap items-center gap-1.5"><span class="font-medium text-[var(--muted-foreground)]">Natural Bridges:</span>${bridgeIcons}</div>`);
      } else if (analysis.uniqueTraits.length >= 2) {
        parts.push('<span class="text-[11px] text-[var(--muted-foreground)]">0 direct multi-emblem bridges — check <strong>Best 2 of 3</strong> or <strong>Smeech 9-Trait</strong> lines</span>');
      }
      if (analysis.verticals.length > 0) {
        const vertPills = analysis.verticals.map((v) => {
          const cls = v.breaksCap
            ? 'bg-purple-500/12 border-purple-500/35 text-purple-700 dark:text-purple-300 font-semibold'
            : 'bg-[var(--secondary)] border-[var(--border)] text-[var(--foreground)]';
          return `<span class="px-2 py-0.5 rounded-full text-[11px] border ${cls}" title="${v.natUnits} natural units + ${v.embCnt} emblem">${v.bestReach} ${escAttr(v.trait)}${v.breaksCap ? ' (cap+)' : ''}</span>`;
        }).join('');
        parts.push(`<div class="flex flex-wrap items-center gap-1.5"><span class="font-medium text-[var(--muted-foreground)]">Verticals Reachable:</span>${vertPills}</div>`);
      }
      if (parts.length > 0) {
        insightsEl.classList.remove('hidden');
        insightsEl.innerHTML = parts.join('');
        insightsEl.querySelectorAll('.ee-bridge-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            hideTip();
            toggleLockedUnit(btn.dataset.champ);
          });
        });
      } else {
        insightsEl.classList.add('hidden');
      }
    } else {
      insightsEl.classList.add('hidden');
    }

    renderUnitPicker();

    // Render Presets Bar
    const presetBar = document.getElementById('eePresetBar');
    const curSortedKey = [...st.emblems].sort().join('|');
    presetBar.innerHTML = EMBLEM_ENSEMBLE_PRESETS.map((pr) => {
      const pKey = [...pr.emblems].sort().join('|');
      const isAct = st.emblems.length === pr.emblems.length && curSortedKey === pKey;
      const cls = isAct
        ? 'bg-amber-500 text-gray-950 border-amber-500 font-semibold'
        : 'border-[var(--border)] bg-[var(--secondary)]/60 text-[var(--foreground)] hover:border-amber-500';
      return `<button type="button" class="eepreset-btn px-2.5 py-0.5 rounded-full border text-[11px] transition-colors ${cls}" data-emblems="${escAttr(pr.emblems.join('|'))}">${escAttr(pr.label)}</button>`;
    }).join('');
    presetBar.querySelectorAll('.eepreset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        hideTip();
        const embs = btn.dataset.emblems.split('|');
        const pKey = [...embs].sort().join('|');
        const same = st.emblems.length === embs.length && curSortedKey === pKey;
        st.emblems = same ? [] : embs;
        st.targetBps = {};
        render();
      });
    });

    // Solve & Render Results
    const resEl = document.getElementById('eeResults');
    const badge = document.getElementById('eeMatchBadge');

    const sortComps = (a, b) => {
      if (st.sort === 'emblems') return (b.emblemsUsed - a.emblemsUsed) || (b.score - a.score);
      if (st.sort === 'traits') return (b.smeechTraits - a.smeechTraits) || (b.nAct - a.nAct) || (b.score - a.score);
      if (st.sort === 'dead') return (a.dead - b.dead) || (b.score - a.score);
      return b.score - a.score;
    };

    if (st.emblems.length === 0 && st.locked.length === 0) {
      renderGradeBar(null);
      const solvedPresets = [];
      for (const pr of EMBLEM_ENSEMBLE_PRESETS) {
        const list = getSolvedCached(pr.emblems, [], { level: solveLevel, styleFilter: st.style === 'pivot2' ? 'all' : st.style, quick: true });
        if (list.length) solvedPresets.push({ preset: pr, comp: list[0] });
      }
      solvedPresets.sort((a, b) => sortComps(a.comp, b.comp));

      badge.textContent = `0/3 emblems · ${solvedPresets.length} showcase starts`;
      badge.style.borderColor = 'var(--border)';

      const gridCls = st.mode === 'both' ? 'space-y-3' : 'grid grid-cols-1 xl:grid-cols-2 gap-3';
      resEl.innerHTML = `<div class="space-y-2.5">
        <div class="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h3 class="text-sm font-semibold text-[var(--foreground)]">Example 3-Emblem Starts — Pick your 3 emblems above or click <em>Roll 3 Random</em></h3>
          <span class="text-xs text-[var(--muted-foreground)]">${solvedPresets.length} templates · ${st.mode === 'lv9' ? 'Level 9 Cap' : (st.mode === 'both' ? 'Lv 8 → Lv 9 Cap' : 'Level 8 Standard')}</span>
        </div>
        <div class="${gridCls}">
          ${solvedPresets.map((x) => renderCompCardHTML(x.comp, [], { mode: st.mode, presetMeta: x.preset })).join('')}
        </div>
      </div>`;

      resEl.querySelectorAll('.ee-use-preset').forEach((btn) => {
        btn.addEventListener('click', () => {
          hideTip();
          st.emblems = btn.dataset.emblems.split('|');
          st.targetBps = {};
          render();
        });
      });
      resEl.querySelectorAll('.ee-board-unit').forEach((btn) => {
        btn.addEventListener('click', () => {
          hideTip();
          toggleLockedUnit(btn.dataset.champ);
        });
      });
      return;
    }

    const comps = getSolvedCached(st.emblems, st.locked, {
      level: solveLevel,
      styleFilter: st.style,
      quick: false,
      targetBps: activeTargets,
    });
    const sortedComps = [...comps].sort(sortComps);

    const isBaseSolve = st.emblems.length === MAX_EMBLEMS
      && st.locked.length === 0
      && activeTargetKeys.length === 0
      && solveLevel === 8
      && st.style === 'all';
    const gradeInfo = st.emblems.length === MAX_EMBLEMS
      ? getGradeCached(st.emblems, isBaseSolve ? comps : null)
      : null;
    renderGradeBar(gradeInfo);

    const embHeader = st.emblems.length ? `${st.emblems.length}/3 emblems` : `${st.locked.length} ${st.locked.length === 1 ? 'unit' : 'units'} selected`;
    const gradePart = gradeInfo ? ` · Grade ${gradeInfo.grade} (${gradeInfo.score})` : '';
    badge.textContent = `${embHeader}${gradePart} · ${sortedComps.length} ${sortedComps.length === 1 ? 'comp' : 'comps'}`;
    badge.style.borderColor = '#d99b1e';

    if (sortedComps.length === 0) {
      resEl.innerHTML = `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">
        No fitting board found under those strict filters (note: <strong>Best 2 of 3</strong> requires 3 distinct emblems without all 3 locked to targets). Try switching back to <strong>All Angles</strong> or relaxing a target breakpoint.
      </div>`;
      return;
    }

    const modeSub = st.mode === 'lv9'
      ? 'Level 9 Cap (+5c legendaries)'
      : (st.mode === 'both' ? 'Level 8 Rolldown → Level 9 Cap Upgrade' : 'Level 8 (0–2× synergy 5c)');
    const formatEmblemLabel = (trait) => {
      const vals = activeTargets[trait];
      if (!Array.isArray(vals) || vals.length === 0) return trait;
      if (vals.length === 1 && vals[0] === 0) return `Skip ${trait}`;
      return `${vals.join('/')} ${trait}`;
    };
    const seenTitleTraits = new Set();
    const embTitleParts = [];
    for (const t of st.emblems) {
      if (seenTitleTraits.has(t)) continue;
      seenTitleTraits.add(t);
      const cnt = embCounts[t] || 1;
      embTitleParts.push(`${formatEmblemLabel(t)}${cnt > 1 ? ` (×${cnt})` : ''}`);
    }
    const titleLabel = [
      embTitleParts.length ? embTitleParts.join(' + ') : '',
      st.locked.length ? `Units: ${st.locked.join(', ')}` : '',
    ].filter(Boolean).join(' · ');

    const anyTargetMiss = activeTargetKeys.length > 0 && sortedComps.every((c) => !c.targetsMet);
    const relaxedBannerHTML = anyTargetMiss
      ? `<div class="px-3 py-2 rounded-lg border border-amber-500/45 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <span><strong>Closest matches shown:</strong> Could not hit every selected breakpoint simultaneously at <strong>Lv ${effSolveLevel}</strong>. Try switching to <strong>Lv 9 Cap</strong> or relaxing one target breakpoint.</span>
        </div>`
      : '';

    const gridCls = st.mode === 'both' ? 'space-y-3' : 'grid grid-cols-1 xl:grid-cols-2 gap-3';

    resEl.innerHTML = `<div class="space-y-2.5">
      <div class="flex flex-wrap items-baseline justify-between gap-2 px-1">
        <h3 class="text-sm font-semibold text-[var(--foreground)]">Solved Boards for ${escAttr(titleLabel)}</h3>
        <span class="text-xs text-[var(--muted-foreground)]">${sortedComps.length} distinct lines · ${modeSub}</span>
      </div>
      ${relaxedBannerHTML}
      <div class="${gridCls}">
        ${sortedComps.map((c) => renderCompCardHTML(c, st.locked, { mode: st.mode })).join('')}
      </div>
    </div>`;

    resEl.querySelectorAll('.ee-board-unit').forEach((btn) => {
      btn.addEventListener('click', () => {
        hideTip();
        toggleLockedUnit(btn.dataset.champ);
      });
    });
  }

  return { render };
}
