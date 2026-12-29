export const COST_COLORS = {
  1: '#8c98a9',
  2: '#22a06b',
  3: '#2b7fff',
  4: '#c94bb3',
  5: '#d99b1e',
  7: '#d99b1e',
};

export const COMM_COLORS = [
  '#0d9488',
  '#d97706',
  '#2563eb',
  '#db2777',
  '#16a34a',
  '#e11d48',
  '#0284c7',
  '#65a30d',
];

export const LENS_INFO = {
  all: 'All multi-unit core trait overlaps (1-unit singletons excluded).',
  late: 'Edges formed by 4c, 5c, and 7c champions only — reveals late-game flex backbones.',
  early: 'Edges formed by 1c, 2c, and 3c champions only — reveals early boards and reroll pockets.',
  splash: 'Traits activating at ≤2 pieces (min_bp ≤ 2) — separates splash webs from commitment verticals.',
  double: 'Only edges with ≥2 shared champions — Riot’s hard-wired trait duos.',
  shortcut: 'Edges connecting two traits on the same Origin/Class side (breaking the bipartite grid).',
};

export const S19_CLASSES = new Set([
  'Arcanist',
  'Bodyguard',
  'Choreographer',
  'Encore',
  'Frontman',
  'Hitmaker',
  'Juggernaut',
  'Manager',
  'Prodigy',
  'Renegade',
  'Slayer',
  'Swiftstriker',
  'Trickshot',
]);

export const S19_FRONTLINE_CLASSES = new Set(['Bodyguard', 'Frontman', 'Juggernaut']);

export const S18_CLASSES = new Set([
  'Adaptor',
  'Brawler',
  'Defender',
  'Executioner',
  'Hunter',
  'Invoker',
  'Juggernaut',
  'Rapidfire',
  'Ravager',
  'Rival',
  'Spellweaver',
  'Summoner',
  'Vanguard',
]);

export const S18_FRONTLINE_CLASSES = new Set(['Brawler', 'Defender', 'Juggernaut', 'Vanguard']);

export const FC_STYLE_META = {
  flex: { label: 'Balanced Flex', cls: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/30' },
  vertical: { label: 'Deep Vertical', cls: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/30' },
  wide: { label: 'Wide Trait Web', cls: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30' },
  clean: { label: '0 Extra Unlocks', cls: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
};

export function exactCostColor(cost) {
  return COST_COLORS[cost] || COST_COLORS[5];
}

// TFT Academy Set 19 comps that want Smeech (Smeech itself stripped from the 6 codes that include him)
export const SMEECH_PRESETS = [
  {
    label: 'Jazz Kayle',
    icons: ['Kayle', 'Bard'],
    champs: ['Olaf', 'Bard', 'Galio', 'Swain', 'Kayle', 'Locke', 'Mel', 'Yorick'],
    code: '024473F440042D41441940D43F000000TFTSet19',
  },
  {
    label: 'Jazz Vayne',
    icons: ['Vayne', 'Pyke'],
    champs: ['Samira', 'Galio', 'Swain', 'Vayne', 'Yone', 'Pyke', 'Rell', 'Vladimir'],
    code: '0242A42243742043A42D40043E425000TFTSet19',
  },
  {
    label: 'Zeri 9',
    icons: ['Zeri', 'Vi'],
    champs: ['Jax', 'Bard', 'Galio', 'Leona', 'Dr. Mundo', 'Nunu & Willump', 'Vi', 'Zeri'],
    code: '024073F44004124383FB41E44342A000TFTSet19',
  },
  {
    label: 'Zeri Vlad 9',
    icons: ['Zeri', 'Vladimir'],
    champs: ['Nasus', 'Bard', 'Galio', "K'Sante", 'Swain', 'Rell', 'Vladimir', 'Zeri'],
    code: '0244A3F440041142D42243A44342A000TFTSet19',
  },
  {
    label: 'Backstage Access',
    icons: ['Aurora', 'Locke'],
    champs: ['Bard', 'Galio', 'Swain', 'Alistar', 'Aurora', 'Locke', 'Mel', 'Pyke'],
    code: '0240042D3F44194143ED3F3420000000TFTSet19',
  },
  {
    label: 'Ahri Yuumi',
    icons: ['Ahri', 'Yuumi'],
    champs: ['Illaoi', 'Lucian', 'Galio', "K'Sante", 'Ahri', 'Garen', 'Leona', 'Yuumi'],
    code: '024054154004114124413E940142A000TFTSet19',
  },
  {
    label: 'Jazz Jhin',
    icons: ['Jhin', 'Thresh'],
    champs: ['Lucian', 'Nasus', 'Galio', "K'Sante", 'Jhin', 'Mel', 'Thresh', 'Vladimir'],
    code: '0241544A40041141940843243A000000TFTSet19',
  },
  {
    label: 'Jinx Yuumi',
    icons: ['Jinx', 'Yuumi'],
    champs: ['Annie', 'Lucian', 'Braum', 'Galio', 'Jinx', 'Mel', 'Shyvana', 'Yuumi'],
    code: '023F04193F640044140941542942A000TFTSet19',
  },
  {
    label: 'Xayah Flex',
    icons: ['Xayah', 'Wukong'],
    champs: ['Illaoi', 'Lucian', 'Galio', 'Wukong', 'Xayah', 'Yone', 'Yuumi', 'Rell'],
    code: '0240541540043E43B43C44142242A000TFTSet19',
  },
];

// Set 19 (Prismatic Tour) Emblems: 8 Spatula (Origin), 8 Frying Pan (Class), 6 Armory-only
export const SET19_EMBLEMS = [
  { trait: 'Arcanist', source: 'pan', component: 'Needlessly Large Rod', shortComponent: 'Rod' },
  { trait: 'Beach Pop', source: 'spatula', component: 'Tear of the Goddess', shortComponent: 'Tear' },
  { trait: 'Bodyguard', source: 'pan', component: 'Chain Vest', shortComponent: 'Vest' },
  { trait: 'Choreographer', source: 'armory', component: null, shortComponent: null },
  { trait: 'Classical', source: 'spatula', component: 'Recurve Bow', shortComponent: 'Bow' },
  { trait: 'Frontman', source: 'pan', component: "Giant's Belt", shortComponent: 'Belt' },
  { trait: 'Heartsteel', source: 'spatula', component: 'Chain Vest', shortComponent: 'Vest' },
  { trait: 'Hitmaker', source: 'pan', component: 'B.F. Sword', shortComponent: 'Sword' },
  { trait: 'Hyperpop', source: 'armory', component: null, shortComponent: null },
  { trait: 'Illbeats', source: 'spatula', component: "Giant's Belt", shortComponent: 'Belt' },
  { trait: 'Ionic Spark', source: 'spatula', component: 'Negatron Cloak', shortComponent: 'Cloak' },
  { trait: 'Jazz', source: 'armory', component: null, shortComponent: null },
  { trait: 'Juggernaut', source: 'armory', component: null, shortComponent: null },
  { trait: 'K/DA', source: 'spatula', component: 'Needlessly Large Rod', shortComponent: 'Rod' },
  { trait: 'Manager', source: 'armory', component: null, shortComponent: null },
  { trait: 'Pentakill', source: 'spatula', component: 'B.F. Sword', shortComponent: 'Sword' },
  { trait: 'Prodigy', source: 'pan', component: 'Tear of the Goddess', shortComponent: 'Tear' },
  { trait: 'Renegade', source: 'pan', component: 'Sparring Gloves', shortComponent: 'Gloves' },
  { trait: 'Rock', source: 'spatula', component: 'Sparring Gloves', shortComponent: 'Gloves' },
  { trait: 'Slayer', source: 'pan', component: 'Negatron Cloak', shortComponent: 'Cloak' },
  { trait: 'Swiftstriker', source: 'pan', component: 'Recurve Bow', shortComponent: 'Bow' },
  { trait: 'True Damage', source: 'armory', component: null, shortComponent: null },
];

export const SET19_EMBLEM_MAP = Object.fromEntries(SET19_EMBLEMS.map((e) => [e.trait, e]));

// Set 18 (Enchanted Wilds) Emblems: 8 Spatula (Origin), 8 Frying Pan (Class), 4 Armory-only
export const SET18_EMBLEMS = [
  { trait: 'Blackthorn', source: 'spatula', component: "Giant's Belt", shortComponent: 'Belt' },
  { trait: 'Blossom', source: 'spatula', component: 'Needlessly Large Rod', shortComponent: 'Rod' },
  { trait: 'Brawler', source: 'pan', component: "Giant's Belt", shortComponent: 'Belt' },
  { trait: 'Coven', source: 'armory', component: null, shortComponent: null },
  { trait: 'Defender', source: 'armory', component: null, shortComponent: null },
  { trait: 'Elderwood', source: 'spatula', component: 'Chain Vest', shortComponent: 'Vest' },
  { trait: 'Executioner', source: 'pan', component: 'Sparring Gloves', shortComponent: 'Gloves' },
  { trait: 'Fae', source: 'spatula', component: 'B.F. Sword', shortComponent: 'Sword' },
  { trait: 'Flora Fatalis', source: 'armory', component: null, shortComponent: null },
  { trait: 'Hunter', source: 'pan', component: 'B.F. Sword', shortComponent: 'Sword' },
  { trait: 'Inferno', source: 'spatula', component: 'Recurve Bow', shortComponent: 'Bow' },
  { trait: 'Invoker', source: 'pan', component: 'Tear of the Goddess', shortComponent: 'Tear' },
  { trait: 'Juggernaut', source: 'armory', component: null, shortComponent: null },
  { trait: 'Lunar', source: 'spatula', component: 'Tear of the Goddess', shortComponent: 'Tear' },
  { trait: 'Primal', source: 'spatula', component: 'Sparring Gloves', shortComponent: 'Gloves' },
  { trait: 'Rapidfire', source: 'pan', component: 'Recurve Bow', shortComponent: 'Bow' },
  { trait: 'Ravager', source: 'pan', component: 'Negatron Cloak', shortComponent: 'Cloak' },
  { trait: 'Spellweaver', source: 'pan', component: 'Needlessly Large Rod', shortComponent: 'Rod' },
  { trait: 'Sprykin', source: 'spatula', component: 'Negatron Cloak', shortComponent: 'Cloak' },
  { trait: 'Vanguard', source: 'pan', component: 'Chain Vest', shortComponent: 'Vest' },
];

export const SET18_EMBLEM_MAP = Object.fromEntries(SET18_EMBLEMS.map((e) => [e.trait, e]));

export const TRAIT_LADDER_KEY_RUNGS = [9, 13, 14];

// Set 19 Trait Ladder Prismatic Augment cashout steps
export const TRAIT_LADDER_REWARDS = [
  { traits: 2, reward: '1 Gold + Reforger', key: false },
  { traits: 3, reward: '3 Gold', key: false },
  { traits: 4, reward: '5 Gold', key: false },
  { traits: 5, reward: '1 Random Component', key: false },
  { traits: 6, reward: '7 Gold (50%) or 2 Random 3-Costs (50%)', key: false },
  { traits: 7, reward: 'Component Anvil + 2 Gold', key: false },
  { traits: 8, reward: '2 Components (57%) or Completed Item Anvil (43%)', key: false },
  { traits: 9, reward: '10 Gold + Lucky Item Chest + 2 Random 5-Costs', key: true },
  { traits: 10, reward: 'Nothing', key: false, empty: true },
  { traits: 11, reward: 'Nothing', key: false, empty: true },
  { traits: 12, reward: 'Nothing', key: false, empty: true },
  { traits: 13, reward: "15 Gold + Radiant Thief's Gloves + Duplicator + Remover", key: true },
  { traits: 14, reward: '10 Gold + Masterwork Upgrade', key: true },
];

// Official Set 19 (Patch 19.2b) 22 emblems: 11 Origins + 11 Classes (16 craftable, 6 non-craftable/elusive)
export const S19_EMBLEMS = [
  // Origin Emblems — Craftable (Spatula)
  { trait: 'Beach Pop', kind: 'origin', elusive: false, recipe: 'Spatula + Tear', stats: '250 HP · 2 Mana Regen', holderPref: 'caster' },
  { trait: 'Classical', kind: 'origin', elusive: false, recipe: 'Spatula + Bow', stats: '20 AR/MR · 20% AS · Ability Captivates 3s', holderPref: 'as' },
  { trait: 'Heartsteel', kind: 'origin', elusive: false, recipe: 'Spatula + Vest', stats: '20 AR/MR · 15% AD/AP · 125% Bias bonus', holderPref: 'fighter' },
  { trait: 'Illbeats', kind: 'origin', elusive: false, recipe: 'Spatula + Belt', stats: '300 HP · 20% AS', holderPref: 'fighter' },
  { trait: 'Ionic Spark', kind: 'origin', elusive: false, recipe: 'Spatula + Cloak', stats: '20 AR/MR · 20% AS', holderPref: 'as' },
  { trait: 'K/DA', kind: 'origin', elusive: false, recipe: 'Spatula + Rod', stats: '100 HP · 10% AD/AP', holderPref: 'carry' },
  { trait: 'Pentakill', kind: 'origin', elusive: false, recipe: 'Spatula + Sword', stats: '250 HP · 15% AD/AP', holderPref: 'fighter' },
  { trait: 'Rock', kind: 'origin', elusive: false, recipe: 'Spatula + Gloves', stats: '250 HP · 15% AS · 20% Crit', holderPref: 'ad' },
  // Origin Emblems — Non-Craftable (Elusive)
  { trait: 'Hyperpop', kind: 'origin', elusive: true, recipe: 'Non-Craftable', stats: '250 HP · 20% AS', holderPref: 'caster' },
  { trait: 'Jazz', kind: 'origin', elusive: true, recipe: 'Non-Craftable', stats: '100 HP · 10% AS', holderPref: 'flex' },
  { trait: 'True Damage', kind: 'origin', elusive: true, recipe: 'Non-Craftable', stats: '150 HP · 10% AD/AP', holderPref: 'carry' },
  // Class Emblems — Craftable (Frying Pan)
  { trait: 'Arcanist', kind: 'class', elusive: false, recipe: 'Frying Pan + Rod', stats: '25% AP · +10 Mana on kill', holderPref: 'ap' },
  { trait: 'Bodyguard', kind: 'class', elusive: false, recipe: 'Frying Pan + Vest', stats: '30 AR/MR · 20% AR→AD & 20% MR→AP', holderPref: 'tank' },
  { trait: 'Frontman', kind: 'class', elusive: false, recipe: 'Frying Pan + Belt', stats: '200 HP · Every 5s attack deals 12% max HP magic dmg', holderPref: 'tank' },
  { trait: 'Hitmaker', kind: 'class', elusive: false, recipe: 'Frying Pan + Sword', stats: '25% AD · Become an additional Big Shot', holderPref: 'ad' },
  { trait: 'Prodigy', kind: 'class', elusive: false, recipe: 'Frying Pan + Tear', stats: '150 HP · 1 Mana Regen · +1% max HP per 15 Mana spent', holderPref: 'caster' },
  { trait: 'Renegade', kind: 'class', elusive: false, recipe: 'Frying Pan + Gloves', stats: '20% Crit · 50% chance for +40% Crit Dmg', holderPref: 'carry' },
  { trait: 'Slayer', kind: 'class', elusive: false, recipe: 'Frying Pan + Cloak', stats: '20 AR/MR · 15% AS · Up to +40% dmg vs low HP', holderPref: 'fighter' },
  { trait: 'Swiftstriker', kind: 'class', elusive: false, recipe: 'Frying Pan + Bow', stats: '20% AS · Attacks deal 12–50 bonus true dmg', holderPref: 'as' },
  // Class Emblems — Non-Craftable (Elusive)
  { trait: 'Choreographer', kind: 'class', elusive: true, recipe: 'Non-Craftable', stats: '200 HP · 1 Mana · Front: +25% heal/shield · Back: +20% AS', holderPref: 'flex' },
  { trait: 'Juggernaut', kind: 'class', elusive: true, recipe: 'Non-Craftable', stats: '250 HP · Unstoppable · +5% Dmg Amp per 1k max HP', holderPref: 'tank' },
  { trait: 'Manager', kind: 'class', elusive: true, recipe: 'Non-Craftable', stats: '250 HP · 2 Mana · Cast grants Spotlight ally 20% Mana spent', holderPref: 'caster' },
];

export const S19_EMBLEM_BY_TRAIT = Object.fromEntries(S19_EMBLEMS.map((e) => [e.trait, e]));

export const EE_STYLE_META = {
  trifecta: { label: 'All 3 Emblems', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35' },
  vertical: { label: 'Deep Vertical', cls: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/30' },
  pivot2: { label: 'Best 2 of 3', cls: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/30' },
  smeech: { label: 'Smeech 9-Trait', cls: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30' },
  clean: { label: '0 Extra Unlocks', cls: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
};

export const EE_GRADE_META = {
  'S+': {
    label: 'God-Roll Start',
    badgeCls: 'bg-amber-500 text-gray-950 border-amber-500 shadow-sm',
    cardCls: 'border-amber-500/50 bg-amber-500/[0.07]',
    barColor: '#d99b1e',
  },
  S: {
    label: 'High-Roll Start',
    badgeCls: 'bg-purple-600 text-white border-purple-500 shadow-sm',
    cardCls: 'border-purple-500/45 bg-purple-500/[0.06]',
    barColor: '#9333ea',
  },
  A: {
    label: 'Strong Start',
    badgeCls: 'bg-emerald-600 text-white border-emerald-500',
    cardCls: 'border-emerald-500/40 bg-emerald-500/[0.05]',
    barColor: '#10b981',
  },
  B: {
    label: 'Playable Start',
    badgeCls: 'bg-sky-600 text-white border-sky-500',
    cardCls: 'border-sky-500/35 bg-sky-500/[0.05]',
    barColor: '#0ea5e9',
  },
  C: {
    label: 'Awkward Start',
    badgeCls: 'bg-orange-500/20 text-orange-800 dark:text-orange-200 border-orange-500/45',
    cardCls: 'border-orange-500/35 bg-orange-500/[0.05]',
    barColor: '#f97316',
  },
  D: {
    label: 'Brick Start',
    badgeCls: 'bg-rose-500/20 text-rose-800 dark:text-rose-200 border-rose-500/45',
    cardCls: 'border-rose-500/35 bg-rose-500/[0.05]',
    barColor: '#f43f5e',
  },
};

export const EMBLEM_ENSEMBLE_PRESETS = [
  { label: 'K/DA + Arcanist + Jazz', emblems: ['K/DA', 'Arcanist', 'Jazz'], tag: 'AP Vertical + Jazz' },
  { label: 'Pentakill + Slayer + Frontman', emblems: ['Pentakill', 'Slayer', 'Frontman'], tag: '7 Pentakill / Slayer' },
  { label: 'Heartsteel + Prodigy + Manager', emblems: ['Heartsteel', 'Prodigy', 'Manager'], tag: '7 Heartsteel Web' },
  { label: 'Ionic Spark + Renegade + Bodyguard', emblems: ['Ionic Spark', 'Renegade', 'Bodyguard'], tag: '7 Ionic Spark Crit' },
  { label: 'Beach Pop + Juggernaut + Hitmaker', emblems: ['Beach Pop', 'Juggernaut', 'Hitmaker'], tag: 'Beach Pop Bruiser' },
  { label: 'True Damage + Swiftstriker + Jazz', emblems: ['True Damage', 'Swiftstriker', 'Jazz'], tag: '5 True Damage Tempo' },
  { label: 'Classical + Choreographer + Rock', emblems: ['Classical', 'Choreographer', 'Rock'], tag: 'Classical Tempo' },
  { label: 'Illbeats + Slayer + Bodyguard', emblems: ['Illbeats', 'Slayer', 'Bodyguard'], tag: 'Illbeats Melee' },
];

// Patch 19.2 data-driven breakpoint scaling bonuses (aligned with each trait's bp array in set19_4cost_data.json).
// Captures real in-game power jumps rather than generic tier indices (e.g. Choreographer's smooth linear steps
// vs. Swiftstriker's massive 4/5 spikes, Renegade/Hyperpop 5-piece spikes, and Hitmaker's 4-piece jump).
export const S19_TRAIT_BP_BONUS = {
  // 1-per-breakpoint [2,3,4,5] — curves reflect actual Patch 19.2 stat jumps
  Choreographer: [0, 7, 17, 29],     // 150/6% -> 225/9% -> 375/13% -> 550/18% Shield/DA (smooth linear)
  Swiftstriker: [0, 7, 28, 52],      // 5% -> 8% -> 15% -> 22% AS/stack (huge +7%/stack jumps at 4 & 5)
  Prodigy: [0, 7, 24, 38],           // 2 -> 3 -> 5 -> 6 Mana/s + 10% team heal (spike at 4, capstone at 5)
  Renegade: [0, 7, 15, 36],          // 15/12 -> 20/16 -> 25/20 -> 35/22 + 10% DR (linear 2-4, spike at 5)
  Hyperpop: [0, 8, 18, 42],          // 100/10% -> 150/15% -> 200/20% -> 350/33% HP/AS (huge combat jump at 5)
  // 1-per-breakpoint [2,3,4]
  Jazz: [0, 16, 25],                 // 1% -> 1.5% teamwide (+50% jump at 3) -> +50% Jazz-only at 4
  Manager: [0, 18, 34],              // 6% AD/AP -> +8 Mana/5s (huge jump at 3) -> +1 Gold/5s at 4
  Illbeats: [0, 12, 34],             // 10 dB -> 16 dB -> 18 dB x1.5 = 27 eff dB (huge +69% jump at 4)
  Trickshot: [0, 10, 30],            // 1x22% -> 1x30% -> 2x30% ricochets (2nd bounce jump at 4)
  'Gu Feng': [0, 12, 34],            // AD/AP/AR/MR -> +2% HP/lvl -> Scroll capstone at 4
  // 2-tier [2,4] & [3,5]
  Hitmaker: [0, 34],                 // 1 Big Shot +20% AD -> 2 Big Shots +45% AD (massive 4-piece jump)
  Encore: [0, 26],                   // 25% -> 50% extra projectile effectiveness
  'True Damage': [6, 48],            // 18% -> 30% bonus true dmg + Bling/XP
  // Step-2 [2,4,6]
  Classical: [0, 28, 76],            // 8%/-10% -> 20%/8% heal -> 38%/15% bench print
  Arcanist: [0, 26, 72],             // 12/25% -> 18/50% -> 35/80% AP
  Bodyguard: [0, 32, 82],            // 22 -> 55 -> 105 AR/MR (+team 15)
  Frontman: [0, 30, 80],             // 15-25% -> 22-40% -> 35-60% HP
  Juggernaut: [0, 30, 82],           // 18-25% -> 28-35% -> 35-48% DR
  Slayer: [0, 26, 72],               // 20%/8% -> 35%/10% -> 55%/12% AS/OV
  // Origin verticals [3,5,7] / [1,3,5,7] / [3,4,5,7] / [3,5,7,10]
  Pentakill: [6, 46, 108],           // 15%/2 -> 35%/3 -> 40%/4 + Iron Maiden
  Heartsteel: [0, 10, 44, 110],      // aura -> 1 Bias -> 2 Bias -> +140% all Heartsteel bonuses
  'Ionic Spark': [6, 46, 106, 160],  // 100/7%AS -> 225/25%ADAP -> 400/gold+consumable -> Prismatic
  'Beach Pop': [6, 46, 106],         // 1 inst 25%/5 -> 2 inst 45%/9 -> 20% heal + 30 mana breeze
  'K/DA': [6, 40, 104],              // -8% mana -> +12% shield -> +45% AS
  Rock: [6, 20, 48, 108],            // Idol -> +10% heal -> massive AoE blast (5) -> 18% repeat bolts (7)
  // Small utility traits
  EDM: [4],
  'R&B': [0, 22],                    // 6% team ability DR -> 70% Mel/Rell soul-link
};


