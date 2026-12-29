function createFourCostState() {
  return {
    selected: [], // selected 4-cost champion names
    emblems: {}, // traitName -> count (1..3)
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
    emblems: {}, // traitName -> 1
    resultFilter: '',
    missingTier: 'all', // 'all' | number (0, 1, 2, ...)
    showLimit: 50,
  },
  traitLadder: {
    mode: 'transitions', // 'transitions' | 'emblems' | 'best'
    level: 10, // 7 | 8 | 9 | 10
    craftFrom: 'either', // 'either' | 'spatula' | 'pan' | 'all'
    style: 'expensive', // 'expensive' | 'cheap' | 'no5'
    emblems: {}, // traitName -> count (1..3)
    included: [], // champion names forced onto boards
    excluded: [], // champion names banned from boards
    includeUnlocks: true, // include Set 19 unlockable units by default
    kdaTwo: true, // 2 K/DA counts as active (3+ star levels)
    pickerMode: 'include', // 'include' | 'exclude'
    pickerOpen: false, // collapsible full-roster unit filter picker
    rewardsOpen: false, // collapsible full 2-14 reward table
    expandedEmblem: null, // trait name expanded in Emblem Choice view
    resultFilter: '',
  },
  emblemEnsemble: {
    emblems: [], // up to 3 starting emblem trait names (supports duplicates)
    targetBps: {}, // traitName -> sorted array of allowed breakpoints (e.g. [0, 2, 4] or [2, 6]; omitted/empty = Any)
    locked: [], // optional core champions locked onto every solved board
    mode: 'lv8', // 'lv8' | 'lv9' | 'both'
    style: 'all', // 'all' | 'trifecta' | 'vertical' | 'pivot2' | 'smeech' | 'clean'
    sort: 'score', // 'score' | 'emblems' | 'traits' | 'dead'
    query: '', // champion picker search query
    showUnitPicker: true, // full-roster unit picker open by default
  },
};

