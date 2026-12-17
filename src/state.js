function createFourCostState() {
  return {
    selected: [], // selected 4-cost champion names
    mode: 'lv8', // 'lv8' | 'lv9' | 'both'
    style: 'all', // 'all' | 'flex' | 'vertical' | 'wide' | 'clean'
    sort: 'score', // 'score' | 'dead' | 'traits'
    query: '',
  };
}

export const state = {
  tab: 'compare',
  compare: {
    setA: 18,
    setB: 19,
    lens: 'all',
    layout: 'dualring',
    colorMode: 'archetype',
    selected: null, // { side: 'A'|'B', setNum, traitId }
  },
  gallery: {
    lens: 'all',
    layout: 'dualring',
    arch: 'all',
    sort: 'num',
  },
  archetypes: {
    scatterPreset: 'wideVert',
    timelineMetric: 'v7s5',
    tableSort: 'num',
    tableAsc: true,
  },
  traits: {
    archFilter: 'all',
    setFilter: 'all',
    query: '',
    activeTwinTrait: { setNum: 18, id: 'Riftbeast' },
  },
  collab: {
    selected: [],
    mode: '3collab', // '3collab' | '5collab' | 'both'
    subFilter: 'all',
    bridge: 'all',
    sort: 'score',
    query: '',
    variantByLobby: {}, // lobbyId -> 'best' | '1' | '2' | '3'
  },
  fourCost: {
    19: createFourCostState(),
    18: createFourCostState(),
  },
  smeech: {
    level: 9, // 8 | 9 | 10
    avail: [], // champion names on board + bench + shop
    pinned: [], // subset of avail forced onto every board
    target: 9, // 9 | 8 | 7
    kdaTwo: false, // allow 2 K/DA units (if 3+ combined star levels)
    emblems: {}, // traitName -> 1
    emblemsOpen: false,
    resultFilter: '',
    missingTier: 'all', // 'all' | number (0, 1, 2, ...)
    lookForUnit: null, // optional missing unit quick-filter
    showLimit: 50,
  },
};
