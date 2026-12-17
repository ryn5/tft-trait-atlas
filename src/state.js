export const state = {
  tab: 'compare',
  setA: 18,
  setB: 19,
  lens: 'all',
  layout: 'dualring',
  colorMode: 'archetype',
  selected: null, // { side: 'A'|'B', setNum, traitId }
  galleryLens: 'all',
  galleryLayout: 'dualring',
  galleryArch: 'all',
  gallerySort: 'num',
  scatterPreset: 'wideVert',
  timelineMetric: 'v7s5',
  tableSort: 'num',
  tableAsc: true,
  traitArchFilter: 'all',
  traitSetFilter: 'all',
  traitQuery: '',
  activeTwinTrait: { setNum: 18, id: 'Riftbeast' },
  // Separate Set 19 Collab Reroll Finder state
  collabSelected: [],
  collabMode: '3collab', // '3collab' | '5collab' | 'both'
  collabSubFilter: 'all',
  collabBridge: 'all',
  collabSort: 'score',
  collabQuery: '',
  collabVariantByLobby: {}, // lobbyId -> 'best' | '1' | '2' | '3'
  // Separate Set 19 4-Cost Comp Builder state
  fcSelected: [],
  fcMode: 'lv8', // 'lv8' | 'lv9' | 'both'
  fcStyle: 'all', // 'all' | 'flex' | 'vertical' | 'wide' | 'clean'
  fcSort: 'score', // 'score' | 'dead' | 'traits'
  fcQuery: '',
  // Separate Set 18 4-Cost Comp Builder state
  fc18Selected: [],
  fc18Mode: 'lv8', // 'lv8' | 'lv9' | 'both'
  fc18Style: 'all', // 'all' | 'flex' | 'vertical' | 'wide'
  fc18Sort: 'score', // 'score' | 'dead' | 'traits'
  fc18Query: '',
  // Separate Set 19 Smeech Unlock Solver state
  smeechLevel: 9, // 8 | 9 | 10
  smeechAvail: [], // champion names on board + bench + shop
  smeechPinned: [], // subset of smeechAvail forced onto every board
  smeechTarget: 9, // 9 | 8 | 7
  smeechKdaTwo: false, // allow 2 K/DA units (if 3+ combined star levels)
  smeechEmblems: {}, // traitName -> 1
  smeechEmblemsOpen: false,
  smeechResultFilter: '',
  smeechMissingTier: 'all', // 'all' | number (0, 1, 2, ...)
  smeechLookForUnit: null, // optional missing unit quick-filter
  smeechShowLimit: 50,
};
