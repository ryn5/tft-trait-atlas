import {
  SET18_EMBLEM_MAP,
  SET18_EMBLEMS,
  SET19_EMBLEM_MAP,
  SET19_EMBLEMS,
} from '../config/constants.js';
import { escAttr } from '../utils/dom.js';
import { hideTip } from './tooltip.js';

const SOURCE_COLORS = {
  spatula: '#d99b1e',
  pan: '#0ea5e9',
  armory: '#a855f7',
};

const SOURCE_GROUPS = [
  { key: 'spatula', label: 'Spatula', dotCls: 'bg-amber-500' },
  { key: 'pan', label: 'Pan', dotCls: 'bg-sky-500' },
  { key: 'armory', label: 'Armory', dotCls: 'bg-purple-500' },
];

let emblemIconData = {
  ddTft19ItemBase: 'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/tft-item/',
  cdEmblem19Base: 'https://raw.communitydragon.org/latest/game/tft/plugins/gamefeatures/set_19/content/traits/_traiticons/iconitem/',
  cdEmblem18Base: 'https://raw.communitydragon.org/latest/game/tft/plugins/gamefeatures/set_18/content/traits/_traiticons/iconitem/',
  set19EmblemIcons: {},
  set19EmblemFallbacks: {},
  set18EmblemIcons: {},
};

let emblemErrorBound = false;

function handleEmblemImgError(evt) {
  const img = evt.target;
  if (!(img instanceof HTMLImageElement) || !img.hasAttribute('data-emblem-img')) return;
  const fb = img.getAttribute('data-fb');
  if (fb && img.src !== fb) {
    img.removeAttribute('data-fb');
    img.src = fb;
    return;
  }
  img.style.display = 'none';
  if (img.nextElementSibling) img.nextElementSibling.style.display = 'flex';
}

export function initEmblemIcons(data) {
  if (data) {
    emblemIconData = {
      ddTft19ItemBase: data.ddTft19ItemBase || emblemIconData.ddTft19ItemBase,
      cdEmblem19Base: data.cdEmblem19Base || emblemIconData.cdEmblem19Base,
      cdEmblem18Base: data.cdEmblem18Base || emblemIconData.cdEmblem18Base,
      set19EmblemIcons: data.set19EmblemIcons || {},
      set19EmblemFallbacks: data.set19EmblemFallbacks || {},
      set18EmblemIcons: data.set18EmblemIcons || {},
    };
  }
  if (!emblemErrorBound && typeof document !== 'undefined') {
    document.addEventListener('error', handleEmblemImgError, true);
    emblemErrorBound = true;
  }
}

export function getEmblemIconMeta(trait, setNum = 19) {
  if (setNum === 18) {
    const file = emblemIconData.set18EmblemIcons[trait];
    return {
      src: file ? emblemIconData.cdEmblem18Base + file : '',
      fb: '',
    };
  }
  const file = emblemIconData.set19EmblemIcons[trait];
  const fbFile = emblemIconData.set19EmblemFallbacks[trait];
  return {
    src: file ? emblemIconData.cdEmblem19Base + file : (fbFile ? emblemIconData.ddTft19ItemBase + fbFile : ''),
    fb: file && fbFile ? emblemIconData.ddTft19ItemBase + fbFile : '',
  };
}

export function emblemInitials(trait) {
  const parts = String(trait).split(/[\s/]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(trait).slice(0, 2).toUpperCase();
}

export function renderEmblemIconHTML(trait, opts = {}) {
  const {
    setNum = 19,
    size = 'md',
    selected = false,
    dimmed = false,
    interactive = false,
    tip = false,
    count = 0,
    extraClass = '',
  } = opts;

  const { map: embMap } = getSetEmblems(setNum);
  const meta = embMap[trait];
  const srcColor = (meta && SOURCE_COLORS[meta.source]) || '#8c98a9';
  const { src, fb } = getEmblemIconMeta(trait, setNum);

  const cls = [
    'emblem-tile',
    `emblem-tile-${size}`,
    interactive ? 'is-interactive' : '',
    selected ? 'is-selected' : '',
    dimmed ? 'is-dimmed' : '',
    extraClass,
  ].filter(Boolean).join(' ');

  const tipAttrs = tip
    ? ` data-tip-kind="emblem" data-tip-key="${escAttr(trait)}" data-tip-set="${setNum}"`
    : '';

  const badge = count > 1
    ? `<span class="emblem-badge-count">×${count}</span>`
    : (selected ? '<span class="emblem-badge-check">✓</span>' : '');

  const imgHTML = src
    ? `<img data-emblem-img src="${escAttr(src)}"${fb && fb !== src ? ` data-fb="${escAttr(fb)}"` : ''} alt="${escAttr(trait)} Emblem" loading="lazy" decoding="async" />`
    : '';
  const fbStyle = src ? '' : ' style="display:flex"';

  return `<span class="${cls}" style="--emblem-color:${srcColor};border-color:${srcColor};"${tipAttrs}>` +
    `${imgHTML}<span class="emblem-fb"${fbStyle}>${escAttr(emblemInitials(trait))}</span>${badge}</span>`;
}

export function formatEmblemRecipe(emb, compact = false) {
  if (!emb) return '';
  if (emb.source === 'armory') return compact ? 'Armory' : 'Armory only';
  const base = emb.source === 'spatula' ? (compact ? 'Spat' : 'Spatula') : (compact ? 'Pan' : 'Frying Pan');
  const comp = compact ? emb.shortComponent : emb.component;
  return `${base} + ${comp}`;
}

export function getSetEmblems(setNum = 19) {
  return setNum === 18
    ? { list: SET18_EMBLEMS, map: SET18_EMBLEM_MAP }
    : { list: SET19_EMBLEMS, map: SET19_EMBLEM_MAP };
}

/**
 * Renders the unified emblem selector into `containerEl`:
 * - Held emblems tray with mini emblem icons, short recipe hints, stackable `+` / `×` controls, and `Reset Emblems`
 * - Interactive in-game emblem icon grid grouped by source (Spatula, Frying Pan, Armory) with hover tooltips
 */
export function renderEmblemPicker(containerEl, opts = {}) {
  if (!containerEl) return;
  const {
    setNum = 19,
    counts = {},
    label = 'Emblems Held',
    hint = 'click to add/toggle',
    emptyText = 'None selected',
    maxPerTrait = 3,
    maxTotal = Infinity,
    onToggle,
    onIncrement,
    onDecrement,
    onClear,
  } = opts;

  const { list: emblems, map: embMap } = getSetEmblems(setNum);
  const heldEntries = Object.entries(counts)
    .filter(([, v]) => v > 0)
    .sort((a, b) => a[0].localeCompare(b[0]));
  const totalHeld = heldEntries.reduce((s, [, v]) => s + v, 0);
  const atCap = totalHeld >= maxTotal;

  const heldHTML = heldEntries.length === 0
    ? `<span class="text-[11px] italic text-[var(--muted-foreground)]">${escAttr(emptyText)}</span>`
    : heldEntries.map(([trait, cnt]) => {
        const meta = embMap[trait];
        const recipe = formatEmblemRecipe(meta, true);
        const canInc = cnt < maxPerTrait && totalHeld < maxTotal;
        const miniIcon = renderEmblemIconHTML(trait, { setNum, size: 'xs' });
        return `<span class="inline-flex items-center gap-1 pl-1 pr-1 py-0.5 rounded-full border border-[var(--primary)] bg-[var(--primary)]/12 text-[var(--foreground)] font-medium text-[11px]" data-tip-kind="emblem" data-tip-key="${escAttr(trait)}" data-tip-set="${setNum}">
          ${miniIcon}
          <span>${escAttr(trait)}${cnt > 1 ? ` ×${cnt}` : ''}</span>
          ${recipe ? `<span class="text-[10px] text-[var(--muted-foreground)] hidden sm:inline">(${escAttr(recipe)})</span>` : ''}
          ${canInc ? `<button type="button" class="ep-inc w-4 h-4 rounded-full hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] inline-flex items-center justify-center font-bold leading-none" data-trait="${escAttr(trait)}" title="Add another ${escAttr(trait)} Emblem">+</button>` : ''}
          <button type="button" class="ep-dec w-4 h-4 rounded-full hover:bg-rose-500 hover:text-white inline-flex items-center justify-center font-bold leading-none" data-trait="${escAttr(trait)}" title="Remove ${escAttr(trait)} Emblem">×</button>
        </span>`;
      }).join('');

  const groupedHTML = SOURCE_GROUPS.map((grp) => {
    const items = emblems.filter((e) => e.source === grp.key);
    if (!items.length) return '';
    const tilesHTML = items.map((emb) => {
      const cnt = counts[emb.trait] || 0;
      const active = cnt > 0;
      const disabled = !active && atCap;
      const iconTile = renderEmblemIconHTML(emb.trait, {
        setNum,
        size: 'md',
        selected: active,
        dimmed: disabled,
        interactive: !disabled,
        count: cnt,
      });
      return `<button type="button" class="ep-btn p-0 bg-transparent border-0 rounded-md focus:outline-none${disabled ? ' cursor-not-allowed' : ''}" data-trait="${escAttr(emb.trait)}" data-tip-kind="emblem" data-tip-key="${escAttr(emb.trait)}" data-tip-set="${setNum}" aria-label="${escAttr(emb.trait)} Emblem${cnt > 0 ? ` (selected${cnt > 1 ? ` ×${cnt}` : ''})` : ''}" aria-pressed="${active ? 'true' : 'false'}"${disabled ? ' disabled' : ''}>${iconTile}</button>`;
    }).join('');
    return `<div class="inline-flex flex-wrap items-center gap-1.5">
      <span class="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)] mr-0.5"><span class="inline-block w-1.5 h-1.5 rounded-full ${grp.dotCls}" aria-hidden="true"></span>${grp.label}</span>
      ${tilesHTML}
    </div>`;
  }).filter(Boolean).join('<span class="hidden sm:inline-block w-px h-5 bg-[var(--border)] mx-0.5 self-center" aria-hidden="true"></span>');

  const capLabel = Number.isFinite(maxTotal)
    ? ` <span class="font-mono text-[10px] text-[var(--muted-foreground)]">(${totalHeld}/${maxTotal})</span>`
    : '';

  containerEl.innerHTML = `<div class="space-y-2 text-xs">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="text-[var(--muted-foreground)]"><strong class="text-[var(--foreground)]">${escAttr(label)}</strong>${capLabel} — ${escAttr(hint)}:</span>
        <span class="inline-flex flex-wrap items-center gap-1.5">${heldHTML}</span>
      </div>
      <div class="flex items-center gap-2.5">
        ${totalHeld > 0 ? '<button type="button" class="ep-clear text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline">Reset Emblems</button>' : ''}
      </div>
    </div>
    <div class="flex flex-wrap items-center gap-x-2.5 gap-y-2">${groupedHTML}</div>
  </div>`;

  containerEl.querySelectorAll('.ep-inc').forEach((btn) => {
    btn.addEventListener('click', () => {
      hideTip();
      if (onIncrement) onIncrement(btn.dataset.trait);
    });
  });
  containerEl.querySelectorAll('.ep-dec').forEach((btn) => {
    btn.addEventListener('click', () => {
      hideTip();
      if (onDecrement) onDecrement(btn.dataset.trait);
    });
  });
  containerEl.querySelectorAll('.ep-btn').forEach((btn) => {
    btn.addEventListener('click', (evt) => {
      hideTip();
      if (onToggle) onToggle(btn.dataset.trait, evt.shiftKey);
    });
  });
  const clearBtn = containerEl.querySelector('.ep-clear');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      hideTip();
      if (onClear) onClear();
    });
  }
}
