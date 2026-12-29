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

