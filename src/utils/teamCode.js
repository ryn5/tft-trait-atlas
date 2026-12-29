import { escAttr } from './dom.js';

// Official Riot TFT Team Planner hex IDs (3 hex chars per champion; 10 slots padded with '000')
// Verified against Riot/MetaTFT Set 19 lookup (Patch 19.2b) & CommunityDragon Set 18 teamplanner data
export const SET19_TEAM_CODES = {
  Ahri: '3E9',
  Akali: '3EC', // K/DA Akali (default); True Damage Akali uses SET19_AKALI_TD_CODE ('3EA')
  Alistar: '3ED',
  Alune: '3EE',
  Amumu: '3EF',
  Annie: '3F0',
  Aphelios: '3F1',
  Ashe: '3F2',
  Aurora: '3F3',
  Bard: '3F4',
  'Baron Nashor': '3F5',
  Braum: '3F6',
  Briar: '3F7',
  Camille: '3F8',
  'Dr. Mundo': '3FB',
  Draven: '3FA',
  Ekko: '3FC',
  Elise: '3FD',
  Evelynn: '3FE',
  Ezreal: '3FF',
  Galio: '400',
  Garen: '401',
  Gnar: '402',
  Gragas: '403',
  Graves: '449',
  Gwen: '404',
  Illaoi: '405',
  Janna: '406',
  Jax: '407',
  Jhin: '408',
  Jinx: '409',
  "K'Sante": '411',
  "Kai'Sa": '40A',
  Karthus: '40B',
  Katarina: '40C',
  Kayle: '40D',
  Kayn: '40E',
  Kennen: '40F',
  Kobuko: '410',
  'Lee Sin': '44F',
  Leona: '412',
  Lillia: '413',
  Locke: '414',
  Lucian: '415',
  Lulu: '416',
  Lux: '417',
  Malzahar: '418',
  Mel: '419',
  'Miss Fortune': '41A',
  Mordekaiser: '44B',
  Nasus: '44A',
  Neeko: '41C',
  Nidalee: '41D',
  'Nunu & Willump': '41E',
  Olaf: '447',
  Pyke: '420',
  Qiyana: '421',
  Rakan: '448',
  Rell: '422',
  'Renata Glasc': '423',
  Renekton: '424',
  Samira: '425',
  Senna: '426',
  Seraphine: '427',
  Sett: '428',
  Shyvana: '429',
  Smeech: '42A',
  Sona: '42C',
  Swain: '42D',
  Syndra: '42E',
  Taliyah: '42F',
  Taric: '430',
  Teemo: '431',
  Thresh: '432',
  Tibbers: '433',
  Tristana: '434',
  'Twisted Fate': '435',
  Varus: '436',
  Vayne: '437',
  Vi: '438',
  Viego: '439',
  Vladimir: '43A',
  Wukong: '43B',
  Xayah: '43C',
  Yasuo: '43D',
  Yone: '43E',
  Yorick: '43F',
  Yunara: '440',
  Yuumi: '441',
  Zac: '442',
  Zeri: '443',
  Ziggs: '444',
  Zoe: '445',
};

export const SET19_AKALI_TD_CODE = '3EA';

export const SET18_TEAM_CODES = {
  Ahri: '3E9',
  Akali: '3EA',
  Alistar: '3EB',
  Alune: '3EC',
  Amumu: '3ED',
  Aphelios: '3EF',
  Ashe: '3F0',
  Azir: '3F1',
  Brambleback: '3F3',
  Caitlyn: '3F4',
  Camille: '3F5',
  Cassiopeia: '3F6',
  Cinderling: '3F7',
  Diana: '3FA',
  Draven: '3FB',
  'Elder Dragon': '3FC',
  Elise: '3FD',
  Ezreal: '3FF',
  Fiddlesticks: '400',
  Gnar: '401',
  Gromp: '402',
  Hecarim: '403',
  Ivern: '404',
  Karma: '407',
  Kayle: '40A',
  Kennen: '40B',
  "Kha'Zix": '40C',
  Kobuko: '43D',
  "Kog'Maw": '40E',
  Krug: '40F',
  LeBlanc: '410',
  Leona: '411',
  Lillia: '412',
  Lux: '405',
  Malphite: '414',
  'Mama Beak': '422',
  Maokai: '415',
  'Master Yi': '416',
  Morgana: '418',
  Murkwolf: '419',
  Nidalee: '41B',
  Ornn: '41F',
  Pebbles: '429',
  Rakan: '420',
  Rammus: '421',
  "Rek'Sai": '423',
  Rengar: '424',
  Scuttlecrab: '426',
  Sejuani: '427',
  Sentinel: '428',
  Sett: '42A',
  Shen: '42B',
  Sivir: '42C',
  Soraka: '42E',
  Taric: '430',
  Teemo: '431',
  Tristana: '433',
  Varus: '435',
  Veigar: '436',
  Vi: '437',
  Warwick: '438',
  Xayah: '439',
  Yorick: '43A',
  Yunara: '43B',
  Zyra: '43C',
};

const TEAM_CODE_TABLES = {
  19: SET19_TEAM_CODES,
  18: SET18_TEAM_CODES,
};

const REVERSE_TABLES = {
  19: {
    ...Object.fromEntries(Object.entries(SET19_TEAM_CODES).map(([name, hex]) => [hex, name])),
    [SET19_AKALI_TD_CODE]: 'Akali',
  },
  18: Object.fromEntries(Object.entries(SET18_TEAM_CODES).map(([name, hex]) => [hex, name])),
};

const MAX_PLANNER_SLOTS = 10;

const COPY_ICON_SVG = '<svg class="w-3 h-3 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V3.5A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h2"/></svg>';
const CHECK_ICON_SVG = '<svg class="w-3 h-3 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>';

/**
 * Encode an array of champion names into an official Riot TFT Team Planner code
 * (`02` + 10 × 3-char hex IDs + `TFTSet19` / `TFTSet18`).
 */
export function encodeTeamCode(champs, { setNum = 19, akaliTrait = null } = {}) {
  const table = TEAM_CODE_TABLES[setNum];
  if (!table || !Array.isArray(champs) || champs.length === 0) return null;

  const hexSlots = [];
  const seen = new Set();
  for (const name of champs) {
    if (seen.has(name)) continue;
    let hex = table[name];
    if (setNum === 19 && name === 'Akali' && akaliTrait === 'True Damage') {
      hex = SET19_AKALI_TD_CODE;
    }
    if (!hex) continue;
    seen.add(name);
    hexSlots.push(hex);
    if (hexSlots.length >= MAX_PLANNER_SLOTS) break;
  }
  if (hexSlots.length === 0) return null;

  while (hexSlots.length < MAX_PLANNER_SLOTS) hexSlots.push('000');
  return `02${hexSlots.join('')}TFTSet${setNum}`;
}

/**
 * Decode a Riot TFT Team Planner code back into `{ setNum, champs }`.
 */
export function decodeTeamCode(code) {
  const m = /^02([0-9A-Fa-f]{30})TFTSet(\d+)$/.exec(String(code || '').trim());
  if (!m) return null;
  const setNum = Number(m[2]);
  const rev = REVERSE_TABLES[setNum];
  if (!rev) return null;
  const body = m[1].toUpperCase();
  const champs = [];
  for (let i = 0; i < 30; i += 3) {
    const chunk = body.slice(i, i + 3);
    if (chunk === '000') continue;
    if (rev[chunk]) champs.push(rev[chunk]);
  }
  return { setNum, champs };
}

/**
 * Infer whether Set 19 Akali resolved to True Damage from a board's active trait list.
 */
export function inferAkaliTraitFromActive(activeTraits) {
  if (!Array.isArray(activeTraits)) return null;
  let hasTD = false;
  let hasKDA = false;
  for (const tr of activeTraits) {
    const name = Array.isArray(tr) ? tr[0] : tr.t;
    if (name === 'True Damage') hasTD = true;
    if (name === 'K/DA') hasKDA = true;
  }
  if (hasTD && !hasKDA) return 'True Damage';
  return null;
}

/**
 * Render a compact, reusable "Copy Code" button that copies the Riot Team Planner code.
 */
export function renderCopyTeamCodeBtnHTML(champs, { setNum = 19, akaliTrait = null, label = 'Copy Code', compact = false } = {}) {
  const code = encodeTeamCode(champs, { setNum, akaliTrait });
  if (!code) return '';
  const pad = compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]';
  return `<button type="button" class="copy-team-code-btn inline-flex items-center gap-1 ${pad} rounded-md border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] hover:text-[var(--primary)] text-[var(--foreground)] font-medium transition-colors cursor-pointer shrink-0" data-copy-team-code="${escAttr(code)}" data-copy-label="${escAttr(label)}" title="Copy in-game TFT Team Planner code">${COPY_ICON_SVG}<span>${escAttr(label)}</span></button>`;
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  ta.style.pointerEvents = 'none';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

let copyListenerBound = false;
const resetTimers = new WeakMap();

export function initTeamCodeCopy() {
  if (copyListenerBound || typeof document === 'undefined') return;
  copyListenerBound = true;

  document.addEventListener('click', (evt) => {
    const btn = evt.target && evt.target.closest ? evt.target.closest('[data-copy-team-code]') : null;
    if (!btn) return;
    evt.stopPropagation();
    const code = btn.dataset.copyTeamCode;
    if (!code) return;

    const origLabel = btn.dataset.copyLabel || 'Copy Code';
    copyTextToClipboard(code).then((ok) => {
      if (!ok || !document.contains(btn)) return;
      const prevTimer = resetTimers.get(btn);
      if (prevTimer) clearTimeout(prevTimer);

      btn.classList.add('border-emerald-500/60', 'bg-emerald-500/15', 'text-emerald-700', 'dark:text-emerald-300');
      btn.innerHTML = `${CHECK_ICON_SVG}<span>Copied!</span>`;
      const tid = setTimeout(() => {
        if (!document.contains(btn)) return;
        btn.classList.remove('border-emerald-500/60', 'bg-emerald-500/15', 'text-emerald-700', 'dark:text-emerald-300');
        btn.innerHTML = `${COPY_ICON_SVG}<span>${escAttr(origLabel)}</span>`;
        resetTimers.delete(btn);
      }, 1600);
      resetTimers.set(btn, tid);
    });
  });
}
