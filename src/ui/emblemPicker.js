import {
  SET18_EMBLEM_MAP,
  SET18_EMBLEMS,
  SET19_EMBLEM_MAP,
  SET19_EMBLEMS,
} from '../config/constants.js';
import { escAttr } from '../utils/dom.js';
import { hideTip } from './tooltip.js';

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
 * Renders the unified Trait Ladder-style emblem selector into `containerEl`:
 * - Held emblems tray with short recipe hints, stackable `+` / `×` controls, and `Reset Emblems`
 * - Colored-dot emblem grid (amber = Spatula, sky = Frying Pan, purple = Armory) with hover tooltips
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
        return `<span class="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full border border-[var(--primary)] bg-[var(--primary)]/12 text-[var(--foreground)] font-medium text-[11px]" data-tip-kind="emblem" data-tip-key="${escAttr(trait)}" data-tip-set="${setNum}">
          <span>${escAttr(trait)}${cnt > 1 ? ` ×${cnt}` : ''}</span>
          ${recipe ? `<span class="text-[10px] text-[var(--muted-foreground)] hidden sm:inline">(${escAttr(recipe)})</span>` : ''}
          ${canInc ? `<button type="button" class="ep-inc w-4 h-4 rounded-full hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] inline-flex items-center justify-center font-bold leading-none" data-trait="${escAttr(trait)}" title="Add another ${escAttr(trait)} Emblem">+</button>` : ''}
          <button type="button" class="ep-dec w-4 h-4 rounded-full hover:bg-rose-500 hover:text-white inline-flex items-center justify-center font-bold leading-none" data-trait="${escAttr(trait)}" title="Remove ${escAttr(trait)} Emblem">×</button>
        </span>`;
      }).join('');

  const gridHTML = emblems.map((emb) => {
    const cnt = counts[emb.trait] || 0;
    const active = cnt > 0;
    const disabled = !active && atCap;
    const srcDot = emb.source === 'spatula'
      ? '<span class="inline-block w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true"></span>'
      : (emb.source === 'pan'
        ? '<span class="inline-block w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" aria-hidden="true"></span>'
        : '<span class="inline-block w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" aria-hidden="true"></span>');
    let cls;
    if (active) {
      cls = 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)] font-semibold';
    } else if (disabled) {
      cls = 'bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] opacity-50 cursor-not-allowed';
    } else {
      cls = 'bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-[var(--primary)] hover:text-[var(--foreground)]';
    }
    return `<button type="button" class="ep-btn inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] transition-colors ${cls}" data-trait="${escAttr(emb.trait)}" data-tip-kind="emblem" data-tip-key="${escAttr(emb.trait)}" data-tip-set="${setNum}"${disabled ? ' disabled' : ''}>
      ${active ? '' : srcDot}
      <span>${escAttr(emb.trait)}${cnt > 1 ? ` ×${cnt}` : ''}</span>
    </button>`;
  }).join('');

  const capLabel = Number.isFinite(maxTotal)
    ? ` <span class="font-mono text-[10px] text-[var(--muted-foreground)]">(${totalHeld}/${maxTotal})</span>`
    : '';

  const legendHTML = `<span class="hidden md:inline-flex items-center gap-2 text-[10px] text-[var(--muted-foreground)]">
    <span class="inline-flex items-center gap-1"><span class="inline-block w-1.5 h-1.5 rounded-full bg-amber-500"></span>Spatula</span>
    <span class="inline-flex items-center gap-1"><span class="inline-block w-1.5 h-1.5 rounded-full bg-sky-500"></span>Pan</span>
    <span class="inline-flex items-center gap-1"><span class="inline-block w-1.5 h-1.5 rounded-full bg-purple-500"></span>Armory</span>
  </span>`;

  containerEl.innerHTML = `<div class="space-y-2 text-xs">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="text-[var(--muted-foreground)]"><strong class="text-[var(--foreground)]">${escAttr(label)}</strong>${capLabel} — ${escAttr(hint)}:</span>
        <span class="inline-flex flex-wrap items-center gap-1.5">${heldHTML}</span>
      </div>
      <div class="flex items-center gap-2.5">
        ${legendHTML}
        ${totalHeld > 0 ? '<button type="button" class="ep-clear text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline">Reset Emblems</button>' : ''}
      </div>
    </div>
    <div class="flex flex-wrap gap-1.5">${gridHTML}</div>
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
