import {
  getCachedData,
  loadAtlas,
  loadCollab,
  loadFourCost,
  loadIcons,
  preloadTooltipDatasets,
} from './data/loader.js';
import { state } from './state.js';
import { createArchetypesTab } from './tabs/archetypes.js';
import { createCollabTab } from './tabs/collab.js';
import { createCompareTab } from './tabs/compare.js';
import { createEmblemEnsembleTab } from './tabs/emblemEnsemble.js';
import { createFourCostTab } from './tabs/fourCost.js';
import { createGalleryTab } from './tabs/gallery.js';
import { createSmeechTab } from './tabs/smeech.js';
import { createTraitLadderTab } from './tabs/traitLadder.js';
import { createTraitsTab } from './tabs/traits.js';
import { initChampIcons } from './ui/champIcon.js';
import { initEmblemIcons } from './ui/emblemPicker.js';
import { hideTip, initTooltips } from './ui/tooltip.js';
import { escAttr } from './utils/dom.js';
import { initTeamCodeCopy } from './utils/teamCode.js';

const TAB_NAMES = ['compare', 'gallery', 'archetypes', 'traits', 'collab', 'fourcost', 'smeech', 'traitladder', 'emblems', 'fourcost18'];

function renderLoadError(container, err) {
  const fileHint = window.location.protocol === 'file:'
    ? '<p class="mt-2 text-xs text-[var(--muted-foreground)]">Opening <code>index.html</code> directly via <code>file://</code> blocks ES module and JSON loads. Run <code>python3 -m http.server</code> in the repo folder instead.</p>'
    : '';
  container.innerHTML = `<div class="bg-[var(--card)] border border-rose-500/40 rounded-xl p-6 text-center text-sm text-[var(--foreground)]">
    <p class="font-semibold">Unable to load view data</p>
    <p class="mt-1 text-xs font-mono text-[var(--muted-foreground)]">${escAttr(err && err.message ? err.message : String(err))}</p>
    ${fileHint}
  </div>`;
}

async function boot() {
  const mainEl = document.querySelector('main');
  let atlas;
  let icons;
  try {
    [atlas, icons] = await Promise.all([loadAtlas(), loadIcons()]);
  } catch (err) {
    if (mainEl) renderLoadError(mainEl, err);
    return;
  }

  initChampIcons(icons);
  initEmblemIcons(icons);
  initTeamCodeCopy();

  const setsByNum = Object.fromEntries(atlas.sets.map((s) => [s.num, s]));
  const setsByLabel = Object.fromEntries(atlas.sets.map((s) => [s.label, s]));
  const allTraits = [];
  for (const s of atlas.sets) {
    for (const n of s.nodes) {
      allTraits.push({ setNum: s.num, setLabel: s.label, setTitle: s.title, node: n });
    }
  }

  initTooltips({ atlas, setsByNum, allTraits });

  const views = Object.fromEntries(TAB_NAMES.map((name) => [name, document.getElementById(`view-${name}`)]));
  const tabBtns = Object.fromEntries(TAB_NAMES.map((name) => [name, document.getElementById(`tab-${name}`)]));

  const ctx = { atlas, setsByNum, setsByLabel, allTraits, switchTab };
  const tabs = {
    compare: createCompareTab(views.compare, ctx),
    gallery: createGalleryTab(views.gallery, ctx),
    archetypes: createArchetypesTab(views.archetypes, ctx),
    traits: createTraitsTab(views.traits, ctx),
    collab: createCollabTab(views.collab),
    fourcost: createFourCostTab(views.fourcost, 19),
    smeech: createSmeechTab(views.smeech),
    traitladder: createTraitLadderTab(views.traitladder),
    emblems: createEmblemEnsembleTab(views.emblems, ctx),
    fourcost18: createFourCostTab(views.fourcost18, 18),
  };

  async function resolveTabData(tabName) {
    const cached = getCachedData();
    if (tabName === 'collab') return cached.collab || loadCollab();
    if (tabName === 'fourcost' || tabName === 'smeech' || tabName === 'traitladder' || tabName === 'emblems') {
      return cached.set19 || loadFourCost(19);
    }
    if (tabName === 'fourcost18') return cached.set18 || loadFourCost(18);
    return null;
  }

  async function switchTab(tabName) {
    if (!tabs[tabName]) return;
    hideTip();
    state.tab = tabName;
    for (const name of TAB_NAMES) {
      views[name].classList.toggle('hidden', name !== tabName);
      tabBtns[name].dataset.active = (name === tabName) ? 'true' : 'false';
    }

    const view = views[tabName];
    const cached = getCachedData();
    const needsFetch =
      (tabName === 'collab' && !cached.collab) ||
      ((tabName === 'fourcost' || tabName === 'smeech' || tabName === 'traitladder' || tabName === 'emblems') && !cached.set19) ||
      (tabName === 'fourcost18' && !cached.set18);

    if (needsFetch) {
      view.innerHTML = '<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-xs text-[var(--muted-foreground)]">Loading dataset…</div>';
    }

    try {
      const tabData = await resolveTabData(tabName);
      if (state.tab !== tabName) return;
      tabs[tabName].render(tabData);
    } catch (err) {
      if (state.tab !== tabName) return;
      renderLoadError(view, err);
    }
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => { switchTab(btn.dataset.tab); });
  });

  await switchTab('compare');
  preloadTooltipDatasets();
}

boot();
