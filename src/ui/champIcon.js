import { COST_COLORS, exactCostColor } from '../config/constants.js';
import { escAttr } from '../utils/dom.js';

let iconData = {
  ddLolBase: 'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/',
  ddTft19Base: 'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/tft-champion/',
  lolIdOverrides: {},
  tftOnlyIcons: {},
  set19Icons: {},
  setSkinIcons: {},
};

let errorListenerBound = false;

function handleChampImgError(evt) {
  const img = evt.target;
  if (!(img instanceof HTMLImageElement) || !img.hasAttribute('data-champ-img')) return;
  const fb = img.getAttribute('data-fb');
  if (fb && img.src !== fb) {
    img.removeAttribute('data-fb');
    img.classList.remove('is-splash');
    img.src = fb;
    return;
  }
  img.style.display = 'none';
  if (img.nextElementSibling) img.nextElementSibling.style.display = 'flex';
}

export function initChampIcons(data) {
  if (data) iconData = data;
  if (!errorListenerBound && typeof document !== 'undefined') {
    document.addEventListener('error', handleChampImgError, true);
    errorListenerBound = true;
  }
}

export function getChampFallbackUrl(name) {
  if (iconData.tftOnlyIcons[name]) return iconData.tftOnlyIcons[name];
  const id = iconData.lolIdOverrides[name] || name.replace(/[\s'.]/g, '');
  return iconData.ddLolBase + id + '.png';
}

export function getChampIconMeta(name, setNum) {
  if (setNum === 19 && iconData.set19Icons[name]) {
    return { src: iconData.ddTft19Base + iconData.set19Icons[name], isSplash: false };
  }
  const setMap = setNum ? iconData.setSkinIcons[String(setNum)] : null;
  const spec = setMap ? setMap[name] : null;
  if (spec) {
    const sep = spec.indexOf('|');
    const patch = spec.slice(0, sep) || 'latest';
    const sp = spec.slice(sep + 1);
    let path = sp;
    let isSplash = false;
    if (sp.startsWith('C/')) {
      path = 'assets/characters/' + sp.slice(2);
    } else if (sp.startsWith('S/')) {
      path = 'assets/ux/tft/championsplashes/' + sp.slice(2);
      isSplash = !sp.includes('_mobile');
    }
    return { src: `https://raw.communitydragon.org/${patch}/game/${path}`, isSplash };
  }
  return { src: getChampFallbackUrl(name), isSplash: false };
}

export function champInitials(name) {
  const parts = String(name).split(/[\s&]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name).slice(0, 2);
}

export function renderChampIconHTML(name, cost, opts = {}) {
  const {
    setNum = null,
    size = 'md',
    isCollab = false,
    showCollabStar = false,
    isCore = false,
    showCoreStar = false,
    isSynergy = false,
    isLv9Add = false,
    isCarry = false,
    isAvailable = false,
    showAvailCheck = false,
    isPinned = false,
    showPinStar = false,
    isMissing = false,
    showUnlockDot = false,
    selected = false,
    dimmed = false,
    interactive = false,
    tip = true,
    badgeText = '',
    tipRole = '',
    tipExtra = '',
    extraClass = '',
  } = opts;
  const col = COST_COLORS[cost] || exactCostColor(cost || 1);
  const { src, isSplash } = getChampIconMeta(name, setNum);
  const fb = getChampFallbackUrl(name);
  const cls = [
    'champ-tile',
    `champ-tile-${size}`,
    interactive ? 'is-interactive' : '',
    selected ? 'is-selected' : '',
    isPinned ? 'is-pinned' : (isAvailable ? 'is-available' : (isMissing ? 'is-missing-hl' : '')),
    (!selected && !isAvailable && !isPinned && isSynergy) ? 'is-synergy' : '',
    dimmed ? 'is-dimmed' : '',
    extraClass,
  ].filter(Boolean).join(' ');

  const tipAttrs = tip
    ? ` data-tip-kind="champ" data-tip-key="${escAttr(name)}" data-tip-cost="${cost || ''}" data-tip-set="${setNum || ''}" data-tip-collab="${isCollab ? '1' : '0'}" data-tip-core="${isCore ? '1' : '0'}" data-tip-carry="${isCarry ? '1' : '0'}"${tipRole ? ` data-tip-role="${escAttr(tipRole)}"` : ''}${tipExtra ? ` data-tip-extra="${escAttr(tipExtra)}"` : ''}`
    : '';

  const badges = [
    showPinStar ? '<span class="champ-badge-pin">★</span>'
      : (showAvailCheck ? '<span class="champ-badge-avail">✓</span>'
        : (showCollabStar ? '<span class="champ-badge-collab">★</span>'
          : (showCoreStar ? '<span class="champ-badge-core">★</span>'
            : (isLv9Add ? '<span class="champ-badge-lv9">+9</span>' : '')))),
    showUnlockDot ? '<span class="champ-badge-lock">U</span>' : '',
    badgeText ? `<span class="champ-badge-corner">${escAttr(badgeText)}</span>` : '',
  ].join('');

  return `<span class="${cls}" style="--cost-color:${col};border-color:${col};"${tipAttrs} aria-label="${escAttr(name)} (${cost}c)">` +
    `<img${isSplash ? ' class="is-splash"' : ''} data-champ-img src="${escAttr(src)}"${fb !== src ? ` data-fb="${escAttr(fb)}"` : ''} alt="${escAttr(name)}" loading="lazy" decoding="async" />` +
    `<span class="champ-fb">${escAttr(champInitials(name))}</span>` +
    `${badges}</span>`;
}
