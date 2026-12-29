import { COST_COLORS } from '../config/constants.js';
import { state } from '../state.js';
import { renderChampIconHTML } from '../ui/champIcon.js';
import { hideTip } from '../ui/tooltip.js';
import { escAttr } from '../utils/dom.js';
import { splitS19Traits } from '../utils/math.js';
import { renderCopyTeamCodeBtnHTML } from '../utils/teamCode.js';

const COLLAB_TEMPLATE = `
  <!-- Intro & Lobby Detector -->
  <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-3.5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--primary)] text-[var(--primary-foreground)]">Set 19: Prismatic Tour</span>
          <h2 class="text-sm sm:text-base font-semibold tracking-tight">Collab 1/2/3c Reroll Comp Finder</h2>
        </div>
        <p class="text-xs text-[var(--muted-foreground)] max-w-3xl">
          Click any <strong>1–2 Collab champions</strong> from your Stage 1–2 shop to pinpoint your exact lobby (out of all 40 preset Collab combinations) and view its optimal <strong>3 Collab</strong> (Lv 6 pure 1–3c) and <strong>5 Collab</strong> (Lv 7) reroll boards. Sona (Lv 10) is excluded from reroll shells.
        </p>
      </div>
      <div class="flex items-center gap-2">
        <span id="collabMatchBadge" class="text-xs font-mono px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--secondary)]">40 / 40 lobbies</span>
        <button id="collabClearBtn" class="px-2.5 py-1 rounded-md border border-[var(--border)] text-xs hover:border-[var(--primary)] hidden">Clear Picker</button>
      </div>
    </div>

    <div class="pt-2.5 border-t border-[var(--border)] space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-[var(--muted-foreground)]">Lobby Detector — Click Collab champions seen in your game:</span>
        <input id="collabSearch" type="text" placeholder="Search champ, trait, or #15..."
          class="w-full sm:w-64 bg-[var(--background)] border border-[var(--border)] rounded-md px-2.5 py-1 text-xs text-[var(--foreground)]" />
      </div>
      <div id="collabChampPicker" class="space-y-1.5"></div>
    </div>
  </div>

  <!-- Mode Grouping + Filter Controls -->
  <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2.5 text-xs">
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="text-[var(--muted-foreground)] font-medium mr-1">Group By:</span>
        <button class="cmode-btn pill-btn px-3 py-1 rounded-full border text-xs font-medium" data-cmode="3collab" data-active="true">3 Collab (Lv 6 Pure 1–3c)</button>
        <button class="cmode-btn pill-btn px-3 py-1 rounded-full border text-xs font-medium" data-cmode="5collab" data-active="false">5 Collab (Lv 7)</button>
        <button class="cmode-btn pill-btn px-3 py-1 rounded-full border text-xs font-medium" data-cmode="both" data-active="false">Side-by-Side (3 &amp; 5 Collab)</button>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <select id="collabSubFilter" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs text-[var(--foreground)]">
          <option value="all">All Lobbies</option>
          <option value="pure5">Pure 1–3c 5-Collab Only (13)</option>
          <option value="noUnlock">Zero Unlocks Only</option>
          <option value="tier1">3-Collab: 1c Reroll</option>
          <option value="tier2">3-Collab: 2c Reroll</option>
          <option value="tier3">3-Collab: 3c Reroll</option>
        </select>
        <select id="collabBridgeFilter" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs text-[var(--foreground)]">
          <option value="all">Any Bridge Unit</option>
        </select>
        <select id="collabSort" class="bg-[var(--background)] border border-[var(--border)] rounded-md px-2 py-1 text-xs text-[var(--foreground)]">
          <option value="score">Sort: Best Comp Score</option>
          <option value="dead">Sort: Fewest Dead Traits</option>
          <option value="id">Sort: Lobby # (1 → 40)</option>
        </select>
      </div>
    </div>

    <div class="pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center gap-1.5 text-xs">
      <span class="text-[var(--muted-foreground)]">
        <strong class="text-[var(--foreground)]">38/40 lobbies share 0 internal traits</strong> — click an MVP 3-trait bridge to filter:
      </span>
      <div id="collabMvpBridges" class="flex flex-wrap items-center gap-1.5"></div>
    </div>
    <div id="collabIconLegend" class="pt-2 border-t border-[var(--border)]/60 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted-foreground)]">
      <span><strong class="text-[var(--foreground)]">Icon Guide:</strong> Border color = gold cost (1c–5c)</span>
      <span><span class="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-[9px] bg-[var(--primary)] text-[var(--primary-foreground)] align-middle mr-0.5">★</span> Collab unit</span>
      <span class="ml-auto hidden sm:inline">Hover any icon for name &amp; traits</span>
    </div>
  </div>

  <!-- Grouped Comp Cards -->
  <div id="collabResults" class="space-y-5"></div>
`;

export function createCollabTab(container) {
  let mounted = false;
  let data = null;
  const st = state.collab;

  function getFilteredGroups() {
    const sel = st.selected;
    const q = st.query.trim().toLowerCase();
    return data.groups.filter((g) => {
      if (sel.length && !sel.every((u) => g.r.includes(u))) return false;
      if (q) {
        const idMatch = (`#${g.id}`).includes(q) || String(g.id) === q;
        const rMatch = g.r.some((u) => u.toLowerCase().includes(q));
        const b3Match = g.c3.b.some((u) => u.toLowerCase().includes(q));
        const b5Match = g.c5.b.some((u) => u.toLowerCase().includes(q));
        const tMatch = [...g.c3.tr, ...g.c5.tr].some((t) => t[0].toLowerCase().includes(q));
        if (!idMatch && !rMatch && !b3Match && !b5Match && !tMatch) return false;
      }
      if (st.subFilter === 'pure5' && !g.pure5) return false;
      if (st.subFilter === 'noUnlock') {
        const target = st.mode === '5collab' ? g.c5 : g.c3;
        if (Object.keys(target.ul || {}).length > 0) return false;
      }
      if (st.subFilter === 'tier1' && !g.c3.tier.startsWith('1')) return false;
      if (st.subFilter === 'tier2' && !g.c3.tier.startsWith('2')) return false;
      if (st.subFilter === 'tier3' && !g.c3.tier.startsWith('3')) return false;
      if (st.bridge !== 'all') {
        const in3 = g.c3.fx.includes(st.bridge);
        const in5 = g.c5.fx.includes(st.bridge);
        if (st.mode === '3collab' && !in3) return false;
        if (st.mode === '5collab' && !in5) return false;
        if (st.mode === 'both' && !in3 && !in5) return false;
      }
      return true;
    });
  }

  function renderChampChipHTML(name, isCollab, isCarry) {
    const info = data.champs[name] || { c: 1, t: [], g3: false };
    return renderChampIconHTML(name, info.c, {
      setNum: 19,
      size: 'lg',
      isCollab,
      showCollabStar: isCollab,
      isCarry,
      interactive: true,
      tip: true,
      tipRole: 'board',
    });
  }

  function renderCompBlockHTML(g, comp, kind) {
    const coreSet = new Set(comp.cc);
    const pc = comp.pc;
    const pcInfo = data.champs[pc] || { c: 1 };
    const is3 = kind === '3collab';
    const activeVar = is3 ? (st.variantByLobby[g.id] || 'best') : 'best';

    let varSwitcher = '';
    if (is3 && g.c3v && Object.keys(g.c3v).length > 1) {
      const opts = ['best', '1', '2', '3'].filter((k) => k === 'best' || g.c3v[k]);
      varSwitcher = `<div class="flex items-center gap-1 text-[11px]">
        <span class="text-[var(--muted-foreground)] mr-0.5">Carry:</span>
        ${opts.map((k) => {
          const lbl = k === 'best' ? 'Best' : `${k}c`;
          const act = activeVar === k;
          return `<button class="cvar-btn px-1.5 py-0.5 rounded border text-[11px] ${act ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)] font-medium' : 'border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}" data-gid="${g.id}" data-var="${k}">${lbl}</button>`;
        }).join('')}
      </div>`;
    }

    const selTraitHolders = new Map();
    for (const u of st.selected) {
      const uInfo = data.champs[u];
      if (!uInfo) continue;
      for (const ut of uInfo.t) {
        if (!selTraitHolders.has(ut)) selTraitHolders.set(ut, []);
        selTraitHolders.get(ut).push(u);
      }
    }

    const renderCollabPill = ([t, bp]) => {
      const isC = t === 'Collab';
      const holders = selTraitHolders.get(t);
      const cls = isC
        ? 'font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
        : (holders
          ? 'font-semibold bg-[var(--secondary)] border-[var(--foreground)]/45 text-[var(--foreground)]'
          : 'bg-[var(--secondary)] border-[var(--border)] text-[var(--foreground)]');
      const tipAttr = holders ? ` title="From selected: ${escAttr(holders.join(', '))}"` : '';
      return `<span class="px-2 py-0.5 rounded-full text-[11px] border ${cls}"${tipAttr}>${bp} ${t}</span>`;
    };

    const { origins: originTr, classes: classTr } = splitS19Traits(comp.tr.map(([t, bp]) => ({ t, bp, cnt: bp, isSing: 0 })));
    const traitRowsHTML = `<div class="space-y-1 pt-1">
      ${originTr.length ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[10px] font-semibold text-[var(--foreground)] w-11 shrink-0">Origins</span>${originTr.map((x) => renderCollabPill([x.t, x.bp])).join('')}</div>` : ''}
      ${classTr.length ? `<div class="flex flex-wrap items-center gap-1.5"><span class="text-[10px] font-semibold text-[var(--foreground)] w-11 shrink-0">Classes</span>${classTr.map((x) => renderCollabPill([x.t, x.bp])).join('')}</div>` : ''}
    </div>`;

    const ulEntries = Object.entries(comp.ul || {});
    const ulCls = 'bg-[var(--secondary)] text-[var(--muted-foreground)] border-[var(--border)]';
    const unlockHTML = ulEntries.length === 0
      ? `<span class="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border ${ulCls}">0 Unlocks</span>`
      : ulEntries.map(([u, info]) => {
          const uCost = (data.champs[u] || { c: 1 }).c;
          const uDisplay = renderChampIconHTML(u, uCost, { setNum: 19, size: 'xs', interactive: true, tip: true, tipExtra: `Unlock: ${info.cond}` });
          return `<span class="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full border ${ulCls}">Unlock ${uDisplay}: ${info.cond}</span>`;
        }).join(' ');

    const badgeLabel = is3
      ? comp.tier
      : (g.pure5 ? 'Pure 1–3c (Zero 4c)' : (g.nLow === 4 ? 'Lv 7 + 4c Anchor' : 'Lv 7/8 Dual-4c'));
    const badgeCls = is3
      ? 'bg-[var(--secondary)] text-[var(--foreground)] border-[var(--border)]'
      : (g.pure5 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' : 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30');

    const carryHTML = `<span class="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">Carry: ${renderChampIconHTML(pc, pcInfo.c, { setNum: 19, size: 'xs', isCollab: coreSet.has(pc), interactive: true, tip: true, tipExtra: 'Primary Carry' })}</span>`;

    const copyCodeBtnHTML = renderCopyTeamCodeBtnHTML(comp.b, { setNum: 19 });

    return `<div class="rounded-lg border border-[var(--border)] bg-[var(--background)]/60 p-3 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2 py-0.5 rounded-md text-[11px] font-semibold border cursor-help ${badgeCls}" data-tip-kind="collabTag" data-tip-key="${badgeLabel}">${badgeLabel}</span>
          ${carryHTML}
        </div>
        <div class="flex flex-wrap items-center gap-2">
          ${varSwitcher}
          <span class="text-[11px] font-mono text-[var(--muted-foreground)]" title="Board score & unactivated trait slots">Score ${comp.sc.toFixed(1)} · ${comp.dead} dead</span>
          ${copyCodeBtnHTML}
        </div>
      </div>
      <div class="flex flex-wrap gap-2.5 pt-1">
        ${comp.b.map((u) => renderChampChipHTML(u, coreSet.has(u), u === pc)).join('')}
      </div>
      ${traitRowsHTML}
      <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--border)]/70">
        ${unlockHTML}
      </div>
    </div>`;
  }

  function renderLobbyCardHTML(g, mode) {
    const selSet = new Set(st.selected);
    const rosterPills = g.r.map((u) => {
      const c = (data.champs[u] || { c: 1 }).c;
      return renderChampIconHTML(u, c, { setNum: 19, size: 'sm', isCollab: true, selected: selSet.has(u), interactive: true, tip: true });
    }).join('');

    const vKey = st.variantByLobby[g.id] || 'best';
    const comp3 = (vKey !== 'best' && g.c3v && g.c3v[vKey]) ? g.c3v[vKey] : g.c3;
    const comp5 = g.c5;

    let bodyHTML = '';
    if (mode === '3collab') {
      bodyHTML = renderCompBlockHTML(g, comp3, '3collab');
    } else if (mode === '5collab') {
      bodyHTML = renderCompBlockHTML(g, comp5, '5collab');
    } else {
      bodyHTML = `<div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div class="space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">3 Collab · Level 6 Pure 1–3c</div>
          ${renderCompBlockHTML(g, comp3, '3collab')}
        </div>
        <div class="space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">5 Collab · Level 7</div>
          ${renderCompBlockHTML(g, comp5, '5collab')}
        </div>
      </div>`;
    }

    return `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[var(--secondary)] border border-[var(--border)]">Lobby #${String(g.id).padStart(2, '0')}</span>
          <div class="flex flex-wrap items-center gap-1.5">${rosterPills}</div>
        </div>
        <div class="flex items-center gap-1.5 text-[11px]">
          <span class="font-mono text-[var(--muted-foreground)]">${g.nLow}/${g.r.length} ≤3c</span>
          ${g.pure5 ? '<span class="px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-medium cursor-help" data-tip-kind="collabTag" data-tip-key="Pure 1–3c 5-Collab">Pure 1–3c 5-Collab</span>' : ''}
        </div>
      </div>
      ${bodyHTML}
    </div>`;
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    container.innerHTML = COLLAB_TEMPLATE;

    const bridgeSel = document.getElementById('collabBridgeFilter');
    const bridgeSet = new Set();
    data.groups.forEach((g) => {
      g.c3.fx.forEach((u) => bridgeSet.add(u));
      g.c5.fx.forEach((u) => bridgeSet.add(u));
    });
    Array.from(bridgeSet).sort().forEach((u) => bridgeSel.add(new Option(`Bridge: ${u}`, u)));

    container.querySelectorAll('.cmode-btn').forEach((b) => {
      b.addEventListener('click', () => {
        st.mode = b.dataset.cmode;
        container.querySelectorAll('.cmode-btn').forEach((x) => { x.dataset.active = (x === b) ? 'true' : 'false'; });
        render();
      });
    });
    document.getElementById('collabSubFilter').addEventListener('change', (e) => { st.subFilter = e.target.value; render(); });
    bridgeSel.addEventListener('change', (e) => { st.bridge = e.target.value; render(); });
    document.getElementById('collabSort').addEventListener('change', (e) => { st.sort = e.target.value; render(); });
    document.getElementById('collabSearch').addEventListener('input', (e) => { st.query = e.target.value; render(); });
    document.getElementById('collabClearBtn').addEventListener('click', () => {
      st.selected = [];
      st.query = '';
      st.subFilter = 'all';
      st.bridge = 'all';
      document.getElementById('collabSearch').value = '';
      document.getElementById('collabSubFilter').value = 'all';
      bridgeSel.value = 'all';
      render();
    });
  }

  function render(collabData = data) {
    if (collabData) data = collabData;
    if (!data) return;
    mount();

    const matched = getFilteredGroups();
    const matchedChampSet = new Set();
    for (const g of matched) {
      for (const u of g.r) matchedChampSet.add(u);
    }

    const badge = document.getElementById('collabMatchBadge');
    if (matched.length === 1) {
      badge.textContent = `Exact Match: Lobby #${String(matched[0].id).padStart(2, '0')}`;
      badge.style.borderColor = 'var(--primary)';
    } else {
      badge.textContent = `${matched.length} / ${data.groups.length} lobbies`;
      badge.style.borderColor = 'var(--border)';
    }
    document.getElementById('collabClearBtn').classList.toggle(
      'hidden',
      st.selected.length === 0 && !st.query && st.subFilter === 'all' && st.bridge === 'all',
    );

    const picker = document.getElementById('collabChampPicker');
    const byCost = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    for (const u of data.collabPool) {
      const c = (data.champs[u] || { c: 1 }).c;
      if (byCost[c]) byCost[c].push(u);
    }
    const selSet = new Set(st.selected);
    picker.innerHTML = [1, 2, 3, 4, 5].map((c) => {
      const col = COST_COLORS[c];
      const chips = byCost[c].map((u) => {
        const isSel = selSet.has(u);
        const isAvail = matchedChampSet.has(u) || isSel;
        return `<button type="button" class="cpick-btn p-0 bg-transparent border-0 rounded-md focus:outline-none" data-champ="${escAttr(u)}">${renderChampIconHTML(u, c, { setNum: 19, size: 'md', isCollab: true, selected: isSel, dimmed: !isAvail, interactive: true, tip: true })}</button>`;
      }).join('');
      return `<div class="flex flex-wrap items-center gap-1.5 py-0.5">
        <span class="w-8 text-[11px] font-mono font-semibold shrink-0" style="color:${col}">${c}c</span>
        <div class="flex flex-wrap gap-1.5 flex-1">${chips}</div>
      </div>`;
    }).join('');

    picker.querySelectorAll('.cpick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        hideTip();
        const u = btn.dataset.champ;
        const idx = st.selected.indexOf(u);
        if (idx >= 0) st.selected.splice(idx, 1);
        else st.selected.push(u);
        const nowMatched = getFilteredGroups();
        if (nowMatched.length > 0 && nowMatched.length <= 2 && st.selected.length >= 2) {
          st.mode = 'both';
          container.querySelectorAll('.cmode-btn').forEach((x) => { x.dataset.active = (x.dataset.cmode === 'both') ? 'true' : 'false'; });
        }
        render();
      });
    });

    const mvpList = st.mode === '5collab' ? data.mvpBridges5 : data.mvpBridges3;
    const mvpEl = document.getElementById('collabMvpBridges');
    mvpEl.innerHTML = mvpList.slice(0, 8).map(([u, cnt]) => {
      const info = data.champs[u] || { c: 1 };
      return `<button type="button" class="cmvp-btn p-0 bg-transparent border-0 rounded-md focus:outline-none" data-bridge="${escAttr(u)}">${renderChampIconHTML(u, info.c, { setNum: 19, size: 'sm', selected: st.bridge === u, interactive: true, tip: true, badgeText: String(cnt), tipExtra: `MVP bridge in ${cnt} lobbies` })}</button>`;
    }).join('');
    mvpEl.querySelectorAll('.cmvp-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        hideTip();
        st.bridge = (st.bridge === btn.dataset.bridge) ? 'all' : btn.dataset.bridge;
        document.getElementById('collabBridgeFilter').value = st.bridge;
        render();
      });
    });

    const sortFn = (a, b) => {
      const ka = st.mode === '5collab' ? a.c5 : a.c3;
      const kb = st.mode === '5collab' ? b.c5 : b.c3;
      if (st.sort === 'id') return a.id - b.id;
      if (st.sort === 'dead') return (ka.dead - kb.dead) || (kb.sc - ka.sc);
      return kb.sc - ka.sc;
    };

    const resEl = document.getElementById('collabResults');
    if (matched.length === 0) {
      resEl.innerHTML = `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">
        No Collab combination matches those filters. Click <strong>Clear Picker</strong> to reset.
      </div>`;
      return;
    }

    const sections = [];
    if (st.mode === '3collab') {
      const tiers = [
        ['1c Reroll (Lv5)', '1c Reroll (Slow-Roll Lv 5)'],
        ['1/3c Tempo Reroll (Lv5→7)', '1/3c Tempo Reroll (Lv 5 → Lv 7)'],
        ['2c Reroll (Lv6)', '2c Reroll (Slow-Roll Lv 6)'],
        ['3c Reroll (Lv7)', '3c Reroll (Slow-Roll Lv 7)'],
      ];
      for (const [k, label] of tiers) {
        const items = matched.filter((g) => g.c3.tier === k).sort(sortFn);
        if (items.length) sections.push({ title: label, sub: `${items.length} lobbies · 100% 1/2/3c Level 6 boards`, items, mode: '3collab' });
      }
    } else if (st.mode === '5collab') {
      const pure = matched.filter((g) => g.pure5).sort(sortFn);
      const anchor = matched.filter((g) => !g.pure5 && g.nLow === 4).sort(sortFn);
      const dual = matched.filter((g) => g.nLow === 3).sort(sortFn);
      if (pure.length) sections.push({ title: 'Tier A — Pure 1/2/3c 5-Collab (Zero 4c Needed!)', sub: `${pure.length} lobbies · Activate 5 Collab naturally while slow-rolling Lv 5–7`, items: pure, mode: '5collab' });
      if (anchor.length) sections.push({ title: 'Tier B — Level 7 Reroll 5-Collab + 1 4c Anchor', sub: `${anchor.length} lobbies · 4 low-cost Collab units + 1 4c rollable at Lv 7`, items: anchor, mode: '5collab' });
      if (dual.length) sections.push({ title: 'Tier C — Dual 4c 5-Collab (Level 7/8 Cap)', sub: `${dual.length} lobby · 3 low-cost units + two 4c anchors`, items: dual, mode: '5collab' });
    } else {
      const allSorted = [...matched].sort(sortFn);
      sections.push({ title: 'Side-by-Side: 3 Collab (Lv 6) vs. 5 Collab (Lv 7)', sub: `${allSorted.length} matching ${allSorted.length === 1 ? 'lobby' : 'lobbies'}`, items: allSorted, mode: 'both' });
    }

    resEl.innerHTML = sections.map((sec) => {
      const gridCls = sec.mode === 'both' ? 'space-y-3' : 'grid grid-cols-1 xl:grid-cols-2 gap-3';
      return `<div class="space-y-2.5">
        <div class="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h3 class="text-sm font-semibold text-[var(--foreground)]">${sec.title}</h3>
          <span class="text-xs text-[var(--muted-foreground)]">${sec.sub}</span>
        </div>
        <div class="${gridCls}">
          ${sec.items.map((g) => renderLobbyCardHTML(g, sec.mode)).join('')}
        </div>
      </div>`;
    }).join('');

    resEl.querySelectorAll('.cvar-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.variantByLobby[Number(btn.dataset.gid)] = btn.dataset.var;
        render();
      });
    });
  }

  return { render };
}
