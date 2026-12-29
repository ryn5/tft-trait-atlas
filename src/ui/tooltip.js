import { COST_COLORS, S19_EMBLEM_BY_TRAIT, SET18_EMBLEM_MAP } from '../config/constants.js';
import { COLLAB_TAG_DESC, EE_TAG_DESC, FC_TAG_DESC, SET_ARCH_COPY, TRAIT_ARCH_COPY } from '../config/copy.js';
import { getCachedData } from '../data/loader.js';
import { escAttr } from '../utils/dom.js';
import { renderEmblemIconHTML } from './emblemPicker.js';

let tipEl = null;
let activeTipBadge = null;
let listenersBound = false;
let tooltipContext = {
  atlas: null,
  setsByNum: {},
  allTraits: [],
};

export function showTip(evt, html) {
  if (!tipEl) tipEl = document.getElementById('tooltip');
  if (!tipEl) return;
  tipEl.innerHTML = html;
  tipEl.classList.remove('hidden');
  moveTip(evt);
}

export function moveTip(evt) {
  if (!tipEl) return;
  const pad = 14;
  const w = tipEl.offsetWidth || 260;
  const h = tipEl.offsetHeight || 120;
  let x = evt.clientX + pad;
  let y = evt.clientY + pad;
  if (x + w > window.innerWidth - 8) x = evt.clientX - w - pad;
  if (y + h > window.innerHeight - 8) y = evt.clientY - h - pad;
  tipEl.style.left = Math.max(8, x) + 'px';
  tipEl.style.top = Math.max(8, y) + 'px';
}

export function hideTip() {
  activeTipBadge = null;
  if (tipEl) tipEl.classList.add('hidden');
}

export function getBadgeTipHTML(kind, key, targetEl) {
  const { atlas, setsByNum, allTraits } = tooltipContext;
  if (kind === 'champ') {
    const ds = targetEl ? targetEl.dataset : {};
    const { set19, set18, collab } = getCachedData();
    const s19Info = set19 && set19.champs[key] ? set19.champs[key] : null;
    const s18Info = set18 && set18.champs[key] ? set18.champs[key] : null;
    const colInfo = collab && collab.champs[key] ? collab.champs[key] : null;
    const setNum = Number(ds.tipSet) || 0;
    const cInfo = setNum === 19 ? (s19Info || colInfo) : (setNum === 18 ? s18Info : null);
    const cost = Number(ds.tipCost) || (cInfo ? cInfo.c : (s19Info ? s19Info.c : (s18Info ? s18Info.c : (colInfo ? colInfo.c : 0))));
    const col = COST_COLORS[cost] || '#8c98a9';
    const isCollab = ds.tipCollab === '1';
    const isCore = ds.tipCore === '1';
    const isCarry = ds.tipCarry === '1';
    const role = ds.tipRole || '';
    const extra = ds.tipExtra || '';
    const riotRole = (cInfo && cInfo.r) ? cInfo.r : '';
    let sub = '';
    if (cInfo) {
      let rolePrefix = '';
      if (role === 'fcboard') {
        rolePrefix = isCore ? '<span style="color:#c94bb3">★ Selected 4c Core</span> · ' : (riotRole ? '' : (cInfo.f ? 'Frontline · ' : (cInfo.k ? 'Carry · ' : 'Support · ')));
      } else if (role === 'board') {
        rolePrefix = isCollab ? '<span style="color:var(--primary)">★ Collab Unit</span> · ' : 'Bridge Unit · ';
      } else if (isCollab) {
        rolePrefix = '<span style="color:var(--primary)">★ Collab Unit</span> · ';
      } else if (isCore) {
        rolePrefix = '<span style="color:#c94bb3">★ Selected 4c Core</span> · ';
      }
      const traitText = cInfo.dyn === 'akali' ? 'K/DA or True Damage / Freestyle' : cInfo.t.join(' / ');
      sub += `<div class="text-[var(--muted-foreground)] mt-0.5">${rolePrefix}${traitText}</div>`;
      if (cInfo.g3) sub += '<div class="text-[11px] mt-1 font-medium" style="color:var(--primary)">3-Trait Web Glue Unit</div>';
      if (cInfo.ul && !extra.startsWith('Unlock:')) sub += `<div class="text-[11px] mt-0.5 text-amber-600 dark:text-amber-400">Unlock: ${escAttr(cInfo.ul)}</div>`;
    } else if (isCollab) {
      sub += '<div class="text-[11px] mt-0.5" style="color:var(--primary)">★ Collab Unit</div>';
    }
    if (isCarry) {
      sub += '<div class="text-[11px] mt-0.5 font-medium" style="color:#e11d48">★ Primary Carry</div>';
    }
    if (extra) {
      sub += `<div class="text-[11px] mt-1 text-[var(--muted-foreground)]">${escAttr(extra)}</div>`;
    }
    return `<div class="flex items-center flex-wrap gap-1.5">
        <span class="font-semibold">${escAttr(key)}</span>
        ${cost ? `<span class="font-mono text-[11px] px-1 rounded" style="background:${col}24;color:${col}">${cost}c</span>` : ''}
        ${riotRole ? `<span class="text-[11px] text-[var(--muted-foreground)]">${escAttr(riotRole)}</span>` : ''}
      </div>${sub}`;
  }
  if (kind === 'setArch' && atlas) {
    const meta = atlas.setArch[key];
    if (!meta) return '';
    const copy = SET_ARCH_COPY[key];
    const cnt = atlas.sets.filter((s) => s.arch === key).length;
    return `<div class="flex items-baseline justify-between gap-2">
        <span class="font-semibold" style="color:${meta.color}">${key}</span>
        <span class="text-[11px] font-mono text-[var(--muted-foreground)]">${cnt} ${cnt === 1 ? 'set' : 'sets'}</span>
      </div>
      <div class="mt-1 text-[var(--foreground)] leading-snug">${copy ? copy.tip : meta.desc}</div>`;
  }
  if (kind === 'setName') {
    const s = setsByNum[Number(key)];
    if (!s) return '';
    return `<div class="font-medium whitespace-nowrap">${s.label}: ${s.title}</div>`;
  }
  if (kind === 'unlockTag') {
    return `<div class="font-semibold text-blue-600 dark:text-blue-400">Unlock Mega-Roster (94–100 units)</div>
      <div class="mt-1 text-[var(--foreground)] leading-snug">Expands the champion pool with in-game Unlock quests and 20+ unique solo traits on top of its core web archetype.</div>`;
  }
  if (kind === 'traitArch' && atlas) {
    const meta = atlas.traitArch[key];
    if (!meta) return '';
    const copy = TRAIT_ARCH_COPY[String(key)];
    const cnt = allTraits.filter((t) => String(t.node.arch) === String(key)).length;
    return `<div class="flex items-baseline justify-between gap-2">
        <span class="font-semibold" style="color:${meta.color}">${meta.name}</span>
        <span class="text-[11px] font-mono text-[var(--muted-foreground)]">${cnt} traits</span>
      </div>
      <div class="mt-1 text-[var(--foreground)] leading-snug">${copy ? copy.tip : meta.desc}</div>`;
  }
  if (kind === 'collabTag') {
    const desc = COLLAB_TAG_DESC[key];
    if (!desc) return '';
    return `<div class="font-semibold text-[var(--foreground)]">${key}</div>
      <div class="mt-1 text-[var(--muted-foreground)] leading-snug">${desc}</div>`;
  }
  if (kind === 'fcTag') {
    const desc = FC_TAG_DESC[key];
    if (!desc) return '';
    return `<div class="font-semibold text-[var(--foreground)]">${key}</div>
      <div class="mt-1 text-[var(--muted-foreground)] leading-snug">${desc}</div>`;
  }
  if (kind === 'eeTag') {
    const desc = EE_TAG_DESC[key];
    if (!desc) return '';
    return `<div class="font-semibold text-[var(--foreground)]">${key}</div>
      <div class="mt-1 text-[var(--muted-foreground)] leading-snug">${desc}</div>`;
  }
  if (kind === 'emblem') {
    const tipSet = targetEl && targetEl.dataset ? Number(targetEl.dataset.tipSet) : 19;
    if (tipSet === 18) {
      const em18 = SET18_EMBLEM_MAP[key];
      if (!em18) return '';
      const { set18 } = getCachedData();
      const bp = set18 && set18.traits[key] ? set18.traits[key].bp.join(' / ') : '';
      const tag = em18.source === 'armory'
        ? '<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-500/15 text-purple-700 dark:text-purple-300">Non-Craftable</span>'
        : `<span class="text-[11px] text-[var(--muted-foreground)]">${escAttr(em18.source === 'spatula' ? 'Spatula' : 'Frying Pan')} + ${escAttr(em18.component)}</span>`;
      const iconHTML = renderEmblemIconHTML(em18.trait, { setNum: 18, size: 'sm' });
      return `<div class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 font-semibold text-[var(--foreground)]">${iconHTML}<span>${escAttr(em18.trait)} Emblem</span></span>
          ${tag}
        </div>
        ${bp ? `<div class="mt-1 text-[11px] font-mono text-[var(--muted-foreground)]">Breakpoints: ${bp}</div>` : ''}`;
    }
    const em = S19_EMBLEM_BY_TRAIT[key];
    if (!em) return '';
    const { set19 } = getCachedData();
    const bp = set19 && set19.traits[key] ? set19.traits[key].bp.join(' / ') : '';
    const tag = em.elusive
      ? '<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-500/15 text-purple-700 dark:text-purple-300">Non-Craftable</span>'
      : `<span class="text-[11px] text-[var(--muted-foreground)]">${escAttr(em.recipe)}</span>`;
    const iconHTML = renderEmblemIconHTML(em.trait, { setNum: 19, size: 'sm' });
    return `<div class="flex items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 font-semibold text-[var(--foreground)]">${iconHTML}<span>${escAttr(em.trait)} Emblem</span></span>
        ${tag}
      </div>
      <div class="mt-1 text-[11px] text-[var(--foreground)] leading-snug">${escAttr(em.stats)}</div>
      ${bp ? `<div class="mt-1 text-[11px] font-mono text-[var(--muted-foreground)]">Breakpoints: ${bp}</div>` : ''}`;
  }
  return '';
}

export function initTooltips(ctx) {
  tooltipContext = ctx;
  tipEl = document.getElementById('tooltip');
  if (listenersBound) return;
  listenersBound = true;

  document.addEventListener('mouseover', (evt) => {
    const target = evt.target && evt.target.closest ? evt.target.closest('[data-tip-kind]') : null;
    if (!target || target === activeTipBadge) return;
    const html = getBadgeTipHTML(target.dataset.tipKind, target.dataset.tipKey, target);
    if (!html) return;
    activeTipBadge = target;
    showTip(evt, html);
  });
  document.addEventListener('mousemove', (evt) => {
    if (!activeTipBadge) return;
    if (!document.contains(activeTipBadge)) {
      hideTip();
      return;
    }
    moveTip(evt);
  });
  document.addEventListener('mouseout', (evt) => {
    if (!activeTipBadge) return;
    const rel = evt.relatedTarget && evt.relatedTarget.closest ? evt.relatedTarget.closest('[data-tip-kind]') : null;
    if (rel !== activeTipBadge) hideTip();
  });
}
