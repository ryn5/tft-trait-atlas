// Plain-English copy: concise 1-liners for hover tooltips, richer readable descriptions for card boxes
export const SET_ARCH_COPY = {
  'Tall Verticals': {
    tip: 'Built around chasing tall 7- or 9-piece vertical traits, with very few small splash synergies.',
    box: 'Sets focused on deep vertical traits (7–10+ breakpoints) with very few small splash traits. Boards usually commit hard to one main trait and chase emblems to hit prismatic caps.',
  },
  'Connected Web': {
    tip: 'Traits overlap fluidly across the whole set, making pivots and mixed synergies easy at every stage.',
    box: 'Fluid, tightly linked trait webs with blurry neighborhood boundaries—traits weave across each other cleanly from early reroll boards to late-game pivots, rather than locking you into one lane or isolated pockets.',
  },
  'Small-Trait Pockets': {
    tip: 'Lots of small traits in separate neighborhoods, with a much less connected 4/5c late game.',
    box: 'Packed with small 2–5 piece traits clustered into distinct pockets, where 4c and 5c units only connect about half the set (56–61%). Rewards piecing together compact mini-combos rather than open late-game soup.',
  },
  'Classic Grid': {
    tip: 'Early TFT Origin × Class layout with fewer trait bridges and clearly separated comp lines.',
    box: 'Early TFT sets built like a clean Origin × Class grid with very few 3-trait glue units and occasional 3-unit shared pairs, making comps clearly separated and less splash-heavy.',
  },
};

export const TRAIT_ARCH_COPY = {
  0: {
    tip: 'Large headline traits scaling to 8–10+ pieces that usually need emblems or quests to cap.',
    box: 'Large headline traits (typically 6–10 champions) that stretch to 8–10+ breakpoints. Usually require emblems or quests to cap out and often share paired units with partner classes.',
  },
  5: {
    tip: 'Main 2/4/6 frontline and carry classes that anchor comps and connect the whole set.',
    box: 'The structural skeleton of every set—large 2/4/6 frontline and carry classes (6–7 units, almost never needing emblems) that connect the most origins together.',
  },
  3: {
    tip: 'Flexible 4–5 unit traits with an even mix of early, mid, and late-game champions.',
    box: 'Versatile 4–5 champion traits capping around 4–5 pieces with an even mix of early, mid, and late-game units—easy to pivot into or pair as a secondary synergy.',
  },
  4: {
    tip: 'Cheap 1c and 2c heavy traits built to anchor early boards and reroll comps.',
    box: '1c and 2c heavy traits (around two-thirds cheap units, ~2.2c average) designed to stabilize early stages and anchor low-cost 3-star reroll comps.',
  },
  2: {
    tip: 'Compact 3–4 unit traits made mostly of 4c and 5c units, splashed in to cap late boards.',
    box: 'Small 3–4 champion traits made mostly of 4c and 5c units (~3.9c average) with almost no overlap—meant to be splashed late to cap out Level 8–9 boards.',
  },
  1: {
    tip: 'Standalone wildcard traits whose champions don’t share other multi-unit traits.',
    box: 'Special wildcard traits (Threat, Monster Trainer, Targon, Rival) whose champions have no multi-unit overlaps, letting you slot them into any board purely for raw unit power.',
  },
};

export const COLLAB_TAG_DESC = {
  'Pure 1–3c 5-Collab': 'All 5 Collab units are 1–3c, so you can hit 5 Collab early with zero 4c units.',
  'Pure 1–3c (Zero 4c)': 'All 5 Collab units are 1–3c, so you can hit 5 Collab early with zero 4c units.',
  'Lv 7 + 4c Anchor': 'Pairs 4 cheap Collab units with one 4c you can roll for naturally at Level 7.',
  'Lv 7/8 Dual-4c': 'Only 3 Collab units are 1–3c here, so 5 Collab needs two 4c units at Level 7–8.',
  '1c Reroll (Lv5)': 'Slow-roll at Level 5 to 3-star your 1c carry while Collab prints extra copies.',
  '1/3c Tempo Reroll (Lv5→7)': 'Roll your 1c core at Level 5, then level up to 3-star the 3c partner.',
  '2c Reroll (Lv6)': 'Slow-roll at Level 6 to 3-star your 2c carry while Collab prints extra copies.',
  '3c Reroll (Lv7)': 'Fast-7 and slow-roll at Level 7 to 3-star your 3c carry.',
};

export const FC_TAG_DESC = {
  'Balanced Flex': 'Well-rounded Level 8/9 web prioritizing full core trait activation, sturdy frontline, and clean trait efficiency.',
  'Deep Vertical': 'Pushes your core’s primary Band or Class to a deeper 4–5+ breakpoint for maximum vertical scaling.',
  'Wide Trait Web': 'Maximizes simultaneous active synergies (6–8+ traits) using 3-trait glue units—ideal for Bronze for Life / Jazz.',
  '0 Extra Unlocks': 'Adds zero extra Set 19 Unlock units beyond your picked core for a straightforward Stage 4-2 rolldown.',
  'Lv 8 · 1–4c': 'Pure 1–4c Level 8 rolldown board—no 5-cost hits required to stabilize on Stage 4-2.',
  'Lv 8 · +5c': 'Level 8 board including 1–2 five-cost units that provide active trait synergies.',
  'Lv 9 Cap': 'Full Level 9 late-game cap layering 5-cost legendaries onto your 4-cost core.',
};

export const EE_TAG_DESC = {
  'All 3 Emblems': 'Maximizes value from all 3 starting emblems simultaneously—hitting breakpoints on every emblem trait with cohesive frontline and carries.',
  'Deep Vertical': 'Pushes your strongest emblem trait(s) to deep 5–7+ vertical breakpoints (e.g. 7 Pentakill, 7 Heartsteel, 6 Arcanist, 5 True Damage).',
  'Best 2 of 3': 'Smart pivot line that builds around the strongest pair of your 3 emblems and cleanly drops or reforges an awkward 3rd emblem.',
  'Smeech 9-Trait': 'Activates 9+ non-unique traits using your 3 starting emblems so you can unlock Smeech while keeping real frontline and carries.',
  '0 Extra Unlocks': 'Adds zero extra Set 19 Unlock units beyond any champions you locked for a straightforward Stage 4-2 rolldown.',
  'Lv 8 · 1–4c': 'Pure 1–4c Level 8 rolldown board—no 5-cost hits required to stabilize on Stage 4-2.',
  'Lv 8 · +5c': 'Level 8 board including 1–2 five-cost units that provide active trait synergies.',
  'Lv 9 Cap': 'Full Level 9 late-game cap layering 5-cost legendaries onto your 3 Emblem Encounter board.',
};

