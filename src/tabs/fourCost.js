import {
  FC_STYLE_META,
  S18_CLASSES,
  S18_FRONTLINE_CLASSES,
  S19_CLASSES,
  S19_FRONTLINE_CLASSES,
} from '../config/constants.js';
import { createFourCostSolver } from '../solvers/fourCost.js';
import { state } from '../state.js';
import { renderChampIconHTML } from '../ui/champIcon.js';
import { renderEmblemPicker } from '../ui/emblemPicker.js';
import { hideTip } from '../ui/tooltip.js';
import { escAttr } from '../utils/dom.js';
import { splitSetTraits } from '../utils/math.js';
import { inferAkaliTraitFromActive, renderCopyTeamCodeBtnHTML } from '../utils/teamCode.js';

const SET_META = {
  19: {
    setNum: 19,
    prefix: 'fc',
    setLabel: 'Set 19',
    setBadge: 'Set 19: Prismatic Tour',
    subtitle: 'Select <strong>any four-cost champions</strong> (and optional <strong>+1 emblems</strong>) you want to build around, and the live solver generates fitting <strong>Level 8</strong> rolldown and <strong>Level 9</strong> cap boards—balancing frontline, trait bridges, 3-trait glue, and Set 19 Unlock requirements.',
    allStylesLabel: 'All Styles (Flex / Vertical / Wide / Clean)',
    hoverHint: 'Hover any icon for name, traits &amp; unlock',
    hasUnlocks: true,
    classes: S19_CLASSES,
    frontClasses: S19_FRONTLINE_CLASSES,
    solverOpts: () => ({ setNum: 19, hasUnlocks: true, teamwide: ['Jazz', 'Prodigy', 'Manager'] }),
  },
  18: {
    setNum: 18,
    prefix: 'fc18',
    setLabel: 'Set 18',
    setBadge: 'Set 18: Enchanted Wilds',
    subtitle: 'Select <strong>any four-cost champions</strong> (and optional <strong>+1 emblems</strong>) you want to build around, and the live solver generates fitting <strong>Level 8</strong> rolldown and <strong>Level 9</strong> cap boards—balancing frontline, trait bridges, and 3-trait glue.',
    allStylesLabel: 'All Styles (Flex / Vertical / Wide)',
    hoverHint: 'Hover any icon for name &amp; traits',
    hasUnlocks: false,
    classes: S18_CLASSES,
    frontClasses: S18_FRONTLINE_CLASSES,
    solverOpts: (data) => ({
      setNum: 18,
      hasUnlocks: false,
      excluded: [],
      teamwide: ['Invoker'],
      trueTanks: data.trueTanks,
    }),
  },
};

function buildTemplate(meta, ids) {
  const modeBtnCls = `${meta.prefix}mode-btn`;
  return `
    <!-- Intro, 4-Cost Champion Picker & Emblems -->
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-3.5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold text-white" style="background:#c94bb3">${meta.setBadge}</span>
            <h2 class="text-sm sm:text-base font-semibold tracking-tight">4-Cost Comp Builder</h2>
          </div>
          <p class="text-xs text-[var(--muted-foreground)] max-w-3xl">${meta.subtitle}</p>
        </div>
        <div class="flex items-center gap-2">
          <span id="${ids.badge}" class="text-xs font-mono px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--secondary)]">0 selected</span>
          <button id="${ids.clear}" class="px-2.5 py-1 rounded-md border border-[var(--border)] text-xs hover:border-[var(--primary)] hidden">Clear Picker</button>
        </div>
      </div>

      <div id="${ids.tray}" class="hidden pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center gap-2 text-xs"></div>

      <div class="pt-2.5 border-t border-[var(--border)] space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-medium text-[var(--muted-foreground)]">Core Picker — Click any four-cost champions to build around (soft purple glow = direct trait partner):</span>
          <input id="${ids.search}" type="text" placeholder="Search 4c champ or trait..."
            class="w-full sm:w-64 bg-[var(--background)] border border-[var(--border)] rounded-md px-2.5 py-1 text-xs text-[var(--foreground)]" />
        </div>
        <div id="${ids.picker}" class="space-y-2"></div>
      </div>

      <div id="${ids.emblems}" class="pt-2.5 border-t border-[var(--border)]"></div>
    </div>

    <!-- Mode + Filter Controls & Quick-Pick Presets -->
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[var(--muted-foreground)] font-medium mr-1">Board Mode:</span>
          <button class="${modeBtnCls} pill-btn px-3 py-1 rounded-full border text-xs font-medium" data-fcmode="lv8" data-active="true">Lv 8 Standard</button>
          <button class="${modeBtnCls} pill-btn px-3 py-1 rounded-full border text-xs font-medium" data-fcmode="lv9" data-active="false">Lv 9 Cap (+5c)</button>
          <button class="${modeBtnCls} pill-btn px-3 py-1 rounded-full border text-xs font-medium" data-fcmode="both" data-active="false">Side-by-Side (Lv 8 → Lv 9)</button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select id="${ids.style}" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs text-[var(--foreground)]">
            <option value="all">${meta.allStylesLabel}</option>
            <option value="flex">Balanced Flex Web</option>
            <option value="vertical">Deep Vertical (4–5+ Trait)</option>
            <option value="wide">Wide Trait Web (Max Synergies)</option>
            ${meta.hasUnlocks ? '<option value="clean">Zero Extra Unlocks</option>' : ''}
          </select>
          <select id="${ids.sort}" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs text-[var(--foreground)]">
            <option value="score">Sort: Best Comp Score</option>
            <option value="dead">Sort: Fewest Dead Traits</option>
            <option value="traits">Sort: Most Active Traits</option>
          </select>
        </div>
      </div>

      <div class="pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center gap-1.5 text-xs">
        <span class="text-[var(--muted-foreground)] shrink-0">
          <strong class="text-[var(--foreground)]">Quick-Pick 4c Duos:</strong>
        </span>
        <div id="${ids.presetBar}" class="flex flex-wrap items-center gap-1.5"></div>
      </div>

      <div id="${ids.legend}" class="pt-2 border-t border-[var(--border)]/60 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted-foreground)]">
        <span><strong class="text-[var(--foreground)]">Icon Guide:</strong> Border color = gold cost (1c–5c)</span>
        <span><span class="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-[9px] text-white align-middle mr-0.5" style="background:#c94bb3">★</span> Selected 4c core</span>
        <span><span class="inline-flex items-center justify-center px-1 h-3.5 rounded-full text-[8px] font-extrabold text-gray-900 align-middle mr-0.5" style="background:#d99b1e">+9</span> Lv 9 addition</span>
        <span class="ml-auto hidden sm:inline">${meta.hoverHint}</span>
      </div>
    </div>

    <!-- Solved Comp Cards -->
    <div id="${ids.results}" class="space-y-5"></div>
  `;
}

function buildCompTitle(comp) {
  const fullTr = comp.tr.filter((x) => !x[3] && !x[5]);
  const top = fullTr.slice(0, 2);
  if (top.length >= 2) return `${top[0][1]} ${top[0][0]} · ${top[1][1]} ${top[1][0]} ${comp.pc || ''}`.trim();
  if (top.length === 1) return `${top[0][1]} ${top[0][0]} ${comp.pc || ''}`.trim();
  return `${comp.pc || '4-Cost'} Flex Web`;
}

export function createFourCostTab(container, setNum) {
  const meta = SET_META[setNum];
  const p = meta.prefix;
  const ids = {
    tray: `${p}SelectedTray`,
    clear: `${p}ClearBtn`,
    picker: `${p}ChampPicker`,
    emblems: `${p}EmblemPicker`,
    presetBar: `${p}PresetBar`,
    results: `${p}Results`,
    badge: `${p}MatchBadge`,
    search: `${p}Search`,
    style: `${p}StyleFilter`,
    sort: `${p}Sort`,
    legend: `${p}IconLegend`,
  };
  const modeBtnSelector = `.${p}mode-btn`;
  const st = state.fourCost[setNum];
  if (!st.emblems || typeof st.emblems !== 'object') st.emblems = {};
  const cache = new Map();

  let mounted = false;
  let data = null;
  let solver = null;

  function getSolvedCached(lockedNames, opts) {
    const embKey = opts.emblems
      ? Object.entries(opts.emblems)
          .filter(([, v]) => v > 0)
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([k, v]) => `${k}:${v}`)
          .join(',')
      : '';
    const key = `${[...lockedNames].sort().join(',')}|${embKey}|${opts.level}|${opts.styleFilter}|${opts.quick ? 1 : 0}`;
    if (cache.has(key)) return cache.get(key);
    const res = solver.solve(lockedNames, opts);
    if (cache.size > 200) cache.clear();
    cache.set(key, res);
    return res;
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
      const info = data.champs[u] || { c: 1, g3: false };
      const isCore = coreSet.has(u);
      const isAdd9 = addedSet ? addedSet.has(u) : false;
      return renderChampIconHTML(u, info.c, {
        setNum: meta.setNum,
        size: 'lg',
        isCore,
        showCoreStar: isCore,
        isLv9Add: isAdd9 && !isCore,
        isCarry: u === pc,
        interactive: true,
        tip: true,
        tipRole: 'fcboard',
        tipExtra: isAdd9 ? 'Added at Level 9 cap' : '',
      });
    }).join('');

    const selTraitHolders = new Map();
    for (const u of st.selected) {
      const uInfo = data.champs[u];
      if (!uInfo) continue;
      for (const ut of uInfo.t) {
        if (!selTraitHolders.has(ut)) selTraitHolders.set(ut, []);
        selTraitHolders.get(ut).push(u);
      }
    }

    const renderFcPill = ({ t, bp, cnt, minBp, isSing, isSplash1, isDead, embCnt }) => {
      const holders = selTraitHolders.get(t);
      const hasEmb = embCnt > 0;
      if (isDead) {
        const need = Math.max(1, (minBp || 2) - cnt);
        const cls = hasEmb
          ? 'border-dashed bg-amber-500/5 border-amber-500/45 text-amber-700/80 dark:text-amber-300/80'
          : (holders
            ? 'border-dashed bg-[#c94bb3]/5 border-[#c94bb3]/45 text-[#9c2889]/80 dark:text-[#eba0de]/80'
            : 'border-dashed bg-transparent border-[var(--border)] text-[var(--muted-foreground)] opacity-75');
        const parts = [`Unactivated (${cnt}/${minBp}, need ${need} more)`];
        if (hasEmb) parts.push(`Includes +${embCnt} emblem`);
        if (holders) parts.push(`From selected: ${holders.join(', ')}`);
        return `<span class="px-2 py-0.5 rounded-full text-[11px] border ${cls}" title="${escAttr(parts.join(' · '))}">${cnt}/${minBp} ${escAttr(t)}${hasEmb ? ` (+${embCnt})` : ''}</span>`;
      }
      let cls = 'bg-[var(--secondary)] border-[var(--border)] text-[var(--foreground)]';
      if (hasEmb && !isSplash1 && !isSing) {
        cls = bp >= 5
          ? 'font-semibold bg-amber-500 text-gray-950 border-amber-500'
          : 'font-semibold bg-amber-500/15 border-amber-500/55 text-amber-800 dark:text-amber-200';
      } else if (holders) {
        cls = (bp >= 4 && !isSplash1 && !isSing)
          ? 'font-semibold bg-[#c94bb3] text-white border-[#c94bb3]'
          : 'font-semibold bg-[#c94bb3]/12 border-[#c94bb3]/60 text-[#9c2889] dark:text-[#eba0de]';
      } else if (isSing) {
        cls = 'bg-[var(--background)] border-[var(--border)]/80 text-[var(--muted-foreground)]';
      } else if (bp >= 4 && !isSplash1) {
        cls = 'font-semibold bg-[var(--secondary)] border-[var(--border)] text-[var(--foreground)]';
      }
      const embBadge = hasEmb ? `<span class="ml-0.5 text-[10px] opacity-80">+${embCnt}</span>` : '';
      const tipParts = [];
      if (hasEmb) tipParts.push(`${cnt} total ${t} (${cnt - embCnt} units + ${embCnt} emblem${embCnt > 1 ? 's' : ''}) · Active at ${bp}`);
      if (holders) tipParts.push(`From selected: ${holders.join(', ')}`);
      const tipAttr = tipParts.length ? ` title="${escAttr(tipParts.join(' · '))}"` : '';
      return `<span class="px-2 py-0.5 rounded-full text-[11px] border ${cls}"${tipAttr}>${bp} ${escAttr(t)}${embBadge}</span>`;
    };

    const traitItems = [
      ...comp.tr.map(([t, bp, cnt, isSing, , isSplash1, embCnt]) => ({ t, bp, cnt, isSing, isSplash1, embCnt: embCnt || 0, isDead: 0 })),
      ...(comp.deadTr || []).map(([t, minBp, cnt, embCnt]) => ({ t, bp: 0, cnt, minBp, isSing: 0, isSplash1: 0, embCnt: embCnt || 0, isDead: 1 })),
    ];
    const { origins: originTr, classes: classTr } = splitSetTraits(traitItems, meta.classes, meta.frontClasses);
    const traitRowsHTML = `<div class="space-y-1 pt-1">
      ${originTr.length ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[10px] font-semibold text-[var(--foreground)] w-11 shrink-0">Origins</span>${originTr.map(renderFcPill).join('')}</div>` : ''}
      ${classTr.length ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[10px] font-semibold text-[var(--foreground)] w-11 shrink-0">Classes</span>${classTr.map(renderFcPill).join('')}</div>` : ''}
    </div>`;

    let footerLeftHTML = '';
    if (meta.hasUnlocks) {
      const ulEntries = Object.entries(comp.ul || {});
      const ulCls = 'bg-[var(--secondary)] text-[var(--muted-foreground)] border-[var(--border)]';
      const unlockHTML = ulEntries.length === 0
        ? `<span class="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border ${ulCls}">0 Unlocks</span>`
        : ulEntries.map(([u, info]) => {
            const uCost = (data.champs[u] || { c: 4 }).c;
            const uDisplay = renderChampIconHTML(u, uCost, { setNum: meta.setNum, size: 'xs', isCore: coreSet.has(u), interactive: true, tip: true, tipExtra: `Unlock: ${info.cond}` });
            return `<span class="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full border ${ulCls}">Unlock ${uDisplay}: ${info.cond}</span>`;
          }).join(' ');
      footerLeftHTML = `<div class="flex flex-wrap items-center gap-1.5">${unlockHTML}</div>`;
    }

    const carryHTML = pc
      ? `<span class="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">Carry: ${renderChampIconHTML(pc, pcInfo.c, { setNum: meta.setNum, size: 'xs', isCore: coreSet.has(pc), interactive: true, tip: true, tipExtra: 'Primary Carry' })}</span>`
      : '';

    const embUsedBadge = comp.emblemsTotal > 0
      ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-semibold border ${comp.emblemsUsed === comp.emblemsTotal ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/35' : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/35'}">${comp.emblemsUsed}/${comp.emblemsTotal} ${comp.emblemsTotal === 1 ? 'Emblem' : 'Emblems'}</span>`
      : '';

    const shapeNote = `${comp.n4cC}C / ${comp.n4cT}T (${comp.level >= 9 ? '4c+' : '4c'})`;
    const addNote = (isLv9Upgrade && comp.addedAt9 && comp.addedAt9.length)
      ? `Adds <strong>${comp.addedAt9.join(', ')}</strong> at Lv 9 · `
      : '';

    const copyCodeBtnHTML = renderCopyTeamCodeBtnHTML(comp.board, {
      setNum: meta.setNum,
      akaliTrait: meta.setNum === 19 ? inferAkaliTraitFromActive(comp.tr) : null,
    });

    return `<div class="rounded-lg border border-[var(--border)] bg-[var(--background)]/60 p-3 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2 py-0.5 rounded-md text-[11px] font-semibold border cursor-help ${levelBadgeCls}" data-tip-kind="fcTag" data-tip-key="${levelBadge}">${levelBadge}</span>
          ${embUsedBadge}
          ${carryHTML}
        </div>
        <div class="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--muted-foreground)]">
          <span title="Unified board quality score, active non-unique traits, and unactivated trait slots">Score ${comp.score.toFixed(1)} · ${comp.nAct} traits · ${comp.dead} dead</span>
          ${copyCodeBtnHTML}
        </div>
      </div>
      <div class="flex flex-wrap gap-2.5 pt-1">${champsHTML}</div>
      ${traitRowsHTML}
      <div class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[var(--border)]/70">
        ${footerLeftHTML}
        <span class="text-[11px] text-[var(--muted-foreground)]${meta.hasUnlocks ? '' : ' ml-auto'}">${addNote}${shapeNote} · ${comp.avgCost.toFixed(1)}c avg · ${comp.corePct}% core active</span>
      </div>
    </div>`;
  }

  function renderCompCardHTML(comp, coreList, opts = {}) {
    const { mode = 'lv8', presetMeta = null } = opts;
    const coreSet = new Set(coreList);
    const stMeta = FC_STYLE_META[comp.tagStyle] || FC_STYLE_META.flex;
    const title = presetMeta ? `${presetMeta.label} — ${presetMeta.tag}` : buildCompTitle(comp);

    const corePills = coreList.map((u) => {
      const c = (data.champs[u] || { c: 4 }).c;
      return renderChampIconHTML(u, c, { setNum: meta.setNum, size: 'sm', isCore: true, selected: !presetMeta, interactive: true, tip: true });
    }).join('');

    let bodyHTML = '';
    if (mode === 'both' && comp.lv9Cap) {
      const addedSet = new Set(comp.lv9Cap.addedAt9 || []);
      bodyHTML = `<div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div class="space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Level 8 Rolldown</div>
          ${renderBoardBlockHTML(comp, coreSet)}
        </div>
        <div class="space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Level 9 Cap (+${(comp.lv9Cap.addedAt9 || []).join(', ')})</div>
          ${renderBoardBlockHTML(comp.lv9Cap, coreSet, { isLv9Upgrade: true, addedSet })}
        </div>
      </div>`;
    } else {
      bodyHTML = renderBoardBlockHTML(comp, coreSet);
    }

    const actionBtn = presetMeta
      ? `<button type="button" class="fc-use-preset px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--secondary)] hover:border-[var(--primary)] text-[11px] font-medium text-[var(--foreground)]" data-champs="${escAttr(coreList.join('|'))}">Build Around →</button>`
      : `<span class="px-2 py-0.5 rounded-full text-[11px] font-medium border cursor-help ${stMeta.cls}" data-tip-kind="fcTag" data-tip-key="${stMeta.label}">${stMeta.label}</span>`;

    return `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <div class="flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-1">${corePills}</div>
          <h4 class="text-xs sm:text-sm font-semibold text-[var(--foreground)]">${escAttr(title)}</h4>
        </div>
        <div class="flex items-center gap-2 text-[11px]">
          ${actionBtn}
        </div>
      </div>
      ${bodyHTML}
    </div>`;
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    container.innerHTML = buildTemplate(meta, ids);

    container.querySelectorAll(modeBtnSelector).forEach((b) => {
      b.addEventListener('click', () => {
        st.mode = b.dataset.fcmode;
        container.querySelectorAll(modeBtnSelector).forEach((x) => { x.dataset.active = (x === b) ? 'true' : 'false'; });
        render();
      });
    });
    document.getElementById(ids.style).addEventListener('change', (e) => { st.style = e.target.value; render(); });
    document.getElementById(ids.sort).addEventListener('change', (e) => { st.sort = e.target.value; render(); });
    document.getElementById(ids.search).addEventListener('input', (e) => { st.query = e.target.value; render(); });
    document.getElementById(ids.clear).addEventListener('click', () => {
      st.selected = [];
      st.emblems = {};
      st.query = '';
      st.style = 'all';
      document.getElementById(ids.search).value = '';
      document.getElementById(ids.style).value = 'all';
      render();
    });
  }

  function render(setData = data) {
    if (setData && setData !== data) {
      data = setData;
      solver = createFourCostSolver(data, meta.solverOpts(data));
      cache.clear();
    }
    if (!data || !solver) return;
    mount();

    const sel = st.selected;
    const selSet = new Set(sel);
    const q = st.query.trim().toLowerCase();
    const singSet = new Set(data.singletons);
    const heldEmblemEntries = Object.entries(st.emblems).filter(([, v]) => v > 0).sort((a, b) => a[0].localeCompare(b[0]));
    const totalEmblems = heldEmblemEntries.reduce((s, [, v]) => s + v, 0);

    const selTraitCounts = {};
    for (const u of sel) {
      const info = data.champs[u];
      if (!info) continue;
      for (const t of info.t) {
        if (!singSet.has(t)) selTraitCounts[t] = (selTraitCounts[t] || 0) + 1;
      }
    }

    const trayEl = document.getElementById(ids.tray);
    if (sel.length > 0) {
      trayEl.classList.remove('hidden');
      const chipsHTML = sel.map((u) => {
        const info = data.champs[u];
        return `<span class="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full border border-[#c94bb3]/40 bg-[#c94bb3]/10 text-[var(--foreground)]">
          ${renderChampIconHTML(u, 4, { setNum: meta.setNum, size: 'xs', isCore: true, tip: true })}
          <span class="font-semibold">${escAttr(u)}</span>
          <span class="text-[11px] text-[var(--muted-foreground)]">${info.t.join(' / ')}</span>
          <button type="button" class="fc-remove-chip ml-0.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)] font-bold leading-none" data-champ="${escAttr(u)}" aria-label="Remove ${escAttr(u)}">×</button>
        </span>`;
      }).join('');

      const sharedTraits = Object.entries(selTraitCounts).filter(([, c]) => c >= 2).map(([t]) => t);
      let noteHTML = '';
      if (sel.length >= 2) {
        noteHTML = sharedTraits.length
          ? `<span class="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">Shared: ${sharedTraits.join(', ')}</span>`
          : '<span class="text-[11px] px-2 py-0.5 rounded-full bg-[var(--secondary)] text-[var(--muted-foreground)] border border-[var(--border)]">0 direct overlap — bridging via 3-trait glue</span>';
      }
      if (meta.setNum === 19 && selSet.has('Wukong') && !selSet.has('Xayah')) {
        noteHTML += ' <span class="text-[11px] px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/30">Wukong unlock: auto-pairs Xayah (2 Gu Feng)</span>';
      }

      trayEl.innerHTML = `<span class="text-[var(--muted-foreground)] font-medium">Selected Core (${sel.length}):</span>${chipsHTML}${noteHTML}`;
      trayEl.querySelectorAll('.fc-remove-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = sel.indexOf(btn.dataset.champ);
          if (idx >= 0) sel.splice(idx, 1);
          render();
        });
      });
    } else {
      trayEl.classList.add('hidden');
      trayEl.innerHTML = '';
    }

    document.getElementById(ids.clear).classList.toggle('hidden', sel.length === 0 && totalEmblems === 0 && !q && st.style === 'all');

    const picker = document.getElementById(ids.picker);
    const rows = [
      { label: 'Carries', sub: `${data.fourCarries.length}`, list: data.fourCarries },
      { label: 'Tanks', sub: `${data.fourTanks.length}`, list: data.fourTanks },
    ];
    picker.innerHTML = rows.map((row) => {
      const tiles = row.list.map((u) => {
        const info = data.champs[u];
        const isSel = selSet.has(u);
        const sharedWithSel = (!isSel && sel.length > 0)
          ? info.t.filter((t) => !singSet.has(t) && selTraitCounts[t] > 0)
          : [];
        const matchesEmb = !isSel && totalEmblems > 0
          ? info.t.filter((t) => (st.emblems[t] || 0) > 0)
          : [];
        const matchesQuery = !q || u.toLowerCase().includes(q) || info.t.some((t) => t.toLowerCase().includes(q));
        let tipExtra = '';
        if (isSel) tipExtra = 'Selected (click to remove)';
        else if (sharedWithSel.length) tipExtra = `Direct trait partner: ${sharedWithSel.join(', ')}`;
        else if (matchesEmb.length) tipExtra = `Matches held emblem: ${matchesEmb.join(', ')}`;
        return `<button type="button" class="fcpick-btn p-0 bg-transparent border-0 rounded-md focus:outline-none" data-champ="${escAttr(u)}">${renderChampIconHTML(u, 4, {
          setNum: meta.setNum,
          size: 'md',
          isCore: isSel,
          showCoreStar: isSel,
          isSynergy: (sharedWithSel.length > 0 || matchesEmb.length > 0) && matchesQuery,
          selected: isSel,
          dimmed: !isSel && !matchesQuery,
          interactive: true,
          tip: true,
          tipExtra,
        })}</button>`;
      }).join('');
      return `<div class="flex flex-wrap items-center gap-2 py-0.5">
        <span class="w-16 text-[11px] font-semibold text-[var(--muted-foreground)] shrink-0">${row.label} <span class="font-mono text-[10px] opacity-75">(${row.sub})</span></span>
        <div class="flex flex-wrap gap-1.5 flex-1">${tiles}</div>
      </div>`;
    }).join('');

    picker.querySelectorAll('.fcpick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        hideTip();
        const u = btn.dataset.champ;
        const idx = sel.indexOf(u);
        if (idx >= 0) sel.splice(idx, 1);
        else sel.push(u);
        render();
      });
    });

    renderEmblemPicker(document.getElementById(ids.emblems), {
      setNum: meta.setNum,
      counts: st.emblems,
      label: 'Emblems (+1)',
      hint: 'click to add/toggle',
      onToggle: (trait, shiftKey) => {
        if (st.emblems[trait] && !shiftKey) delete st.emblems[trait];
        else st.emblems[trait] = Math.min(3, (st.emblems[trait] || 0) + 1);
        render();
      },
      onIncrement: (trait) => {
        st.emblems[trait] = Math.min(3, (st.emblems[trait] || 0) + 1);
        render();
      },
      onDecrement: (trait) => {
        const next = Math.max(0, (st.emblems[trait] || 0) - 1);
        if (next === 0) delete st.emblems[trait];
        else st.emblems[trait] = next;
        render();
      },
      onClear: () => {
        st.emblems = {};
        render();
      },
    });

    const presetBar = document.getElementById(ids.presetBar);
    presetBar.innerHTML = data.presets.map((pr) => {
      const isAct = sel.length === pr.champs.length && pr.champs.every((u) => selSet.has(u));
      const icons = pr.champs.map((u) => renderChampIconHTML(u, 4, { setNum: meta.setNum, size: 'xs', tip: false })).join('');
      return `<button type="button" class="fcpreset-btn inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] transition-colors ${isAct ? 'bg-[#c94bb3] text-white border-[#c94bb3] font-medium' : 'border-[var(--border)] bg-[var(--secondary)]/60 text-[var(--foreground)] hover:border-[#c94bb3]'}" data-champs="${escAttr(pr.champs.join('|'))}">
        <span class="inline-flex items-center -space-x-1">${icons}</span>
        <span>${escAttr(pr.label)}</span>
      </button>`;
    }).join('');
    presetBar.querySelectorAll('.fcpreset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        hideTip();
        const pair = btn.dataset.champs.split('|');
        const same = sel.length === pair.length && pair.every((u) => sel.includes(u));
        st.selected = same ? [] : pair;
        render();
      });
    });

    const resEl = document.getElementById(ids.results);
    const badge = document.getElementById(ids.badge);
    const solveLevel = st.mode === 'lv9' ? 9 : 8;
    const embSummary = heldEmblemEntries.map(([t, c]) => `+${c} ${t}`).join(', ');

    const sortComps = (a, b) => {
      if (st.sort === 'dead') return (a.dead - b.dead) || (b.score - a.score);
      if (st.sort === 'traits') return (b.nAct - a.nAct) || (a.dead - b.dead) || (b.score - a.score);
      return b.score - a.score;
    };

    if (sel.length === 0) {
      const matchingPresets = data.presets.filter((pr) => {
        if (!q) return true;
        if (pr.label.toLowerCase().includes(q) || pr.tag.toLowerCase().includes(q)) return true;
        return pr.champs.some((u) => {
          const info = data.champs[u];
          return u.toLowerCase().includes(q) || (info && info.t.some((t) => t.toLowerCase().includes(q)));
        });
      });

      const solvedPresets = [];
      for (const pr of matchingPresets) {
        const list = getSolvedCached(pr.champs, { level: solveLevel, styleFilter: st.style, quick: true, emblems: st.emblems });
        if (list.length) solvedPresets.push({ preset: pr, comp: list[0] });
      }
      solvedPresets.sort((a, b) => sortComps(a.comp, b.comp));

      badge.textContent = `0 selected${totalEmblems > 0 ? ` · ${totalEmblems} emb` : ''} · ${solvedPresets.length} showcase duos`;
      badge.style.borderColor = totalEmblems > 0 ? 'var(--primary)' : 'var(--border)';

      if (solvedPresets.length === 0) {
        resEl.innerHTML = `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">
          No preset 4-cost duo matches "${escAttr(st.query)}". Click any four-cost champions in the picker above to solve a custom board!
        </div>`;
        return;
      }

      const gridCls = st.mode === 'both' ? 'space-y-3' : 'grid grid-cols-1 xl:grid-cols-2 gap-3';
      resEl.innerHTML = `<div class="space-y-2.5">
        <div class="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h3 class="text-sm font-semibold text-[var(--foreground)]">Popular ${meta.setLabel} 4-Cost Cores${embSummary ? ` (${escAttr(embSummary)})` : ''} — Click any four-costs above to build your own</h3>
          <span class="text-xs text-[var(--muted-foreground)]">${solvedPresets.length} duo templates · ${st.mode === 'lv9' ? 'Level 9 Cap' : (st.mode === 'both' ? 'Lv 8 → Lv 9 Cap' : 'Level 8 Standard')}</span>
        </div>
        <div class="${gridCls}">
          ${solvedPresets.map((x) => renderCompCardHTML(x.comp, x.preset.champs, { mode: st.mode, presetMeta: x.preset })).join('')}
        </div>
      </div>`;

      resEl.querySelectorAll('.fc-use-preset').forEach((btn) => {
        btn.addEventListener('click', () => {
          st.selected = btn.dataset.champs.split('|');
          render();
        });
      });
      return;
    }

    const comps = getSolvedCached(sel, { level: solveLevel, styleFilter: st.style, quick: false, emblems: st.emblems });
    const sortedComps = [...comps].sort(sortComps);

    badge.textContent = `${sel.length} selected${totalEmblems > 0 ? ` · ${totalEmblems} emb` : ''} · ${sortedComps.length} fitting ${sortedComps.length === 1 ? 'comp' : 'comps'}`;
    badge.style.borderColor = '#c94bb3';

    if (sortedComps.length === 0) {
      resEl.innerHTML = `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">
        No fitting board found under those strict filters (try switching style back to <strong>All Styles</strong>).
      </div>`;
      return;
    }

    const modeSub = st.mode === 'lv9'
      ? 'Level 9 Cap (+5c legendaries)'
      : (st.mode === 'both' ? 'Level 8 Rolldown → Level 9 Cap Upgrade' : 'Level 8 (0–2× synergy 5c)');
    const gridCls = st.mode === 'both' ? 'space-y-3' : 'grid grid-cols-1 xl:grid-cols-2 gap-3';

    resEl.innerHTML = `<div class="space-y-2.5">
      <div class="flex flex-wrap items-baseline justify-between gap-2 px-1">
        <h3 class="text-sm font-semibold text-[var(--foreground)]">Fitting Comps for ${escAttr(sel.join(' + '))}${embSummary ? ` (${escAttr(embSummary)})` : ''}</h3>
        <span class="text-xs text-[var(--muted-foreground)]">${sortedComps.length} distinct boards · ${modeSub}</span>
      </div>
      <div class="${gridCls}">
        ${sortedComps.map((c) => renderCompCardHTML(c, sel, { mode: st.mode })).join('')}
      </div>
    </div>`;
  }

  return { render };
}
