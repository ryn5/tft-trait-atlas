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
