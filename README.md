# TFT Trait Atlas (Sets 1–19)

**Live Site:** [https://ryn5.github.io/tft-trait-atlas/](https://ryn5.github.io/tft-trait-atlas/)

An interactive structural graph atlas and data study comparing the **Trait-to-Trait projections** (`nodes = core multi-unit traits`, `edges = shared champions`) across **all 19 main Teamfight Tactics sets** (Set 1 through Set 19 — 448 core traits, 1,344 shared-champion links), enriched with champion gold costs and trait breakpoints.

## What's Inside

- **Interactive Web App (`index.html`, `styles/`, `src/`)** — Zero-build static app using native ES modules, Tailwind CSS via CDN, and cached `fetch()` calls against `data/` (deploys straight to **GitHub Pages** with no bundler or build step):
  - **Side-by-Side Web Comparator** with synchronized subgraph lenses (*Full Core Web*, *4/5/7c Late-Game Backbone*, *1–3c Early/Mid*, *Splash Backbone (`min_bp ≤ 2`)*, *Railroaded Pairs (`w ≥ 2`)*, and *Bipartite Shortcuts*), Dual-Ring, Community, Loom, Matrix, Force, and Skyline layouts, 5-tier TFT cost rings, and interactive cross-set **Trait Twin** highlighting.
  - **All 19 Sets Small Multiples Gallery** with synchronized lenses and sorting by Verticality (`V7+/S5−`), Density, Modularity $Q$, Late-Game Connectivity, or Set Archetype.
  - **Set Archetypes, 2D Structural Maps & 7-Year Timeline** contrasting *Tall Verticals* (Sets 10–12) vs. *Connected Web* (Sets 5, 6, 8, 14–16, 19) vs. *Small-Trait Pockets* (Sets 17–18) vs. *Classic Grid* (Sets 1–4).
  - **Trait Archetypes & Cross-Set Twin Finder** clustering all 448 core traits into 6 pure-structural templates with instant cosine-similarity twin search.
  - **Set 19: Collab Reroll Finder (Separate Tool Tab)** — Interactive Stage 1–2 lobby detector across all 40 preset Set 19 Collab combinations, grouped into **3 Collab (Lv 6 pure 1–3c)** and **5 Collab (Lv 7)** reroll boards with carry-cost variants, MVP 3-trait bridge filters, and Set 19 Unlock badges.
  - **Set 19: 4-Cost Comp Builder (Separate Tool Tab)** — Interactive four-cost core picker across all Set 19 four-costs (grouped by Carries & Tanks with direct trait-partner highlighting and quick-pick duos) powered by an in-browser beam + local-search comp solver generating diverse **Level 8** (1–4c or +5c splash) and **Level 9 Cap** boards across Balanced Flex, Deep Vertical, Wide Trait Web, and Zero Extra Unlocks styles.
  - **Set 19: Smeech Unlock Solver (Separate Tool Tab)** — Interactive **9+ non-unique trait** unlock solver supporting **Level 8 / 9 / 10** board sizes and a full-roster **Available Units** picker (click to mark owned units across board, bench, and shop; optional unit pinning; `2 K/DA active (2★+1★)` toggle; and `+1` Trait Emblems). Uses an in-browser iterative branch-and-bound + bitmask completer against shop-ready non-unlock units to return a ranked list of boards ordered strictly by the **fewest unavailable units needed**, with missing-count tier pills, a "Top units to look for" quick-filter strip, and one-click `+Add` tracking.
  - **Set 19: Trait Ladder Solver (Separate Tool Tab)** — Interactive ceiling & transition planner for the **Trait Ladder** Prismatic Augment across **Levels 7–10** with all 22 Set 19 emblems (8 Spatula, 8 Frying Pan, 6 Armory-only), **Include / Exclude** unit constraints, **Expensive / Cheapest / No 5-Costs** board styles, unlockable champions enabled by default (with shop-ready toggle), `2 K/DA (2★+1★)` toggle, live exact level ceilings & full 2–14 cashout rewards table, plus three solver modes: **Transitions** (minimal-drop **9 → 13 → 14** progression routes with Keep/+Add/−Drop diffs), **Emblem Choice** (ranks Spatula, Frying Pan, or Armory crafts by ceiling & key rungs unlocked), and **Best Board** (exact max-trait ceiling boards).
  - **Set 18: 4-Cost Comp Builder (Separate Tool Tab)** — Interactive four-cost core picker across all 14 Set 18 (*Enchanted Wilds*) four-costs (9 Carries, 5 Tanks, 12 duo presets) using the same parameterized tab module and solver for **Level 8** and **Level 9 Cap** boards across Balanced Flex, Deep Vertical, and Wide Trait Web styles.
- **Reports & Guides (`docs/`):**
  - [`docs/trait_web_exploration.md`](docs/trait_web_exploration.md) — Full written Phase 1 structural exploration report covering all 19 main sets.
  - [`docs/set19_meta_inference_report.md`](docs/set19_meta_inference_report.md) — Cross-set historical meta blueprint extraction (31 S/A-tier comps across Sets 6–18) projected onto Set 19 to infer validated & sleeper comps.
  - [`docs/set19_collab_reroll_guide.md`](docs/set19_collab_reroll_guide.md) — Complete 40-combination Set 19 Collab 1/2/3c reroll reference grouped by 3 Collab and 5 Collab.
- **Pipelines (`scripts/`):**
  - [`scripts/common.py`](scripts/common.py) — Shared repository `Path` constants, UTF-8 JSON load/save helpers, `load_clean_set()`, and canonical Set 18/19 frontline traits and Set 19 unlock notes.
  - [`scripts/analyze.py`](scripts/analyze.py) — Zero-dependency Python 3 graph, modularity, bipartiteness, PCA, and k-means analysis pipeline.
  - [`scripts/prepare_web_data.py`](scripts/prepare_web_data.py) — Packs `data/processed/analysis_results.json` into `data/processed/atlas_data.json`.
  - [`scripts/infer_set19_meta.py`](scripts/infer_set19_meta.py) — Cross-set historical meta blueprint encoder & Set 19 subgraph inference engine.
  - [`scripts/build_collab_reroll.py`](scripts/build_collab_reroll.py) — Set 19 Collab 1/2/3c reroll solver across all 40 preset combinations.
  - [`scripts/riot_roles.py`](scripts/riot_roles.py) — Official Riot in-game role classifier (`Tank`, `Fighter`, `Marksman`, `Assassin`, `Caster`, `Specialist` disambiguation, and Support detection) cached into `data/raw/riot_roles_set{18,19}.json`.
  - [`scripts/prepare_4cost_data.py`](scripts/prepare_4cost_data.py) — Unified Set 18/19 packer (`--set 18|19|all`, `--refresh`) producing `data/processed/set18_4cost_data.json` and `data/processed/set19_4cost_data.json`.
- **Tests (`tests/`):** Zero-dependency Node.js (`node --test`) suites for the pure Smeech, Trait Ladder, and 4-cost solvers (`tests/smeech.test.mjs`, `tests/traitLadder.test.mjs`, `tests/fourCost.test.mjs`).
- **`data/`** — Raw inputs (`data/raw/`), cleaned/precomputed JSON datasets (`data/processed/`), and static champion icon CDN mappings (`data/champ_icons.json`).

## Project Structure

```text
.
├── index.html                             # Slim static shell (GitHub Pages root)
├── styles/
│   └── main.css                           # Custom CSS variables, tab/pill/tile/badge styles
├── src/
│   ├── main.js                            # Bootstrap, tab router, lazy dataset loading
│   ├── state.js                           # Application state partitioned by tab
│   ├── config/
│   │   ├── constants.js                   # Cost/community colors, lenses, Set 18/19 class sets
│   │   └── copy.js                        # Archetype and badge tooltip copy
│   ├── data/
│   │   └── loader.js                      # Cached fetch() JSON loaders
│   ├── utils/
│   │   ├── dom.js                         # Escaping and trait roster sorting helpers
│   │   └── math.js                        # Cosine similarity and Origin/Class trait splitters
│   ├── ui/
│   │   ├── champIcon.js                   # Champion icon tiles & capture-phase fallback listener
│   │   └── tooltip.js                     # Floating tooltip engine & hover delegation
│   ├── viz/
│   │   ├── svg.js                         # SVG helpers, edge/node tooltips, parallel edges
│   │   ├── layouts.js                     # Dual-ring, community, loom, force, skyline layouts
│   │   ├── matrix.js                      # Origin × Class adjacency matrix renderer
│   │   └── web.js                         # Interactive trait-web renderer
│   ├── solvers/                           # Pure, DOM-free solver modules
│   │   ├── traits.js                      # Shared bitmask, breakpoint, and Akali helpers
│   │   ├── fourCost.js                    # Set 18 & 19 4-cost beam + local-search solver
│   │   ├── smeech.js                      # Set 19 Smeech 9+ trait branch-and-bound solver
│   │   └── traitLadder.js                 # Set 19 Trait Ladder ceiling, emblem & transition solver
│   └── tabs/                              # Per-tab templates, bindings, and renderers
│       ├── compare.js
│       ├── gallery.js
│       ├── archetypes.js
│       ├── traits.js
│       ├── collab.js
│       ├── fourCost.js                    # Shared parameterized module for Set 19 & Set 18
│       ├── smeech.js
│       └── traitLadder.js
├── data/
│   ├── champ_icons.json                   # Static Data Dragon / CommunityDragon icon mappings
│   ├── raw/                               # Raw merged Sets 1–19 & cached Riot role lookups
│   └── processed/                         # Cleaned datasets & precomputed JSON bundles
├── docs/                                  # Written reports and guides
├── scripts/
│   ├── common.py                          # Shared paths, UTF-8 JSON helpers, Set 18/19 constants
│   ├── analyze.py                         # Raw -> analysis_results.json pipeline
│   ├── prepare_web_data.py                # analysis_results.json -> atlas_data.json packer
│   ├── prepare_4cost_data.py              # Unified Set 18/19 4-cost data packer (--set 18|19|all)
│   ├── infer_set19_meta.py                # Historical meta blueprint -> Set 19 comp inference
│   ├── build_collab_reroll.py             # 40-lobby Set 19 Collab 1/2/3c reroll solver
│   └── riot_roles.py                      # Official Riot role classifier & lookup cache
├── tests/
│   ├── fourCost.test.mjs                  # 4-cost solver unit tests (Set 18 & 19)
│   ├── smeech.test.mjs                    # Smeech solver & shared trait helper unit tests
│   └── traitLadder.test.mjs               # Trait Ladder ceiling, emblem & transition tests
└── README.md
```

## Local Preview & Tests

Because the app uses native ES modules and `fetch()`, browsers block loading `index.html` directly over `file://`. Serve the repo root with any static HTTP server:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Run the zero-dependency solver unit tests (requires Node.js 22+):

```bash
node --test tests/*.test.mjs
```

## Reproducing the Pipeline

All scripts require only Python 3 (standard library, zero external dependencies):

```bash
python3 scripts/analyze.py
python3 scripts/prepare_web_data.py
python3 scripts/infer_set19_meta.py
python3 scripts/build_collab_reroll.py
python3 scripts/prepare_4cost_data.py --set all
```

*(Note: `data/processed/collab_web_data.json` is kept as a prebuilt compact bundle read directly by `src/tabs/collab.js`.)*

## Publishing on GitHub Pages

1. Push this repository to GitHub.
2. Open **Settings → Pages → Build and deployment**.
3. Set **Source** to **Deploy from a branch**, select **`main`** and **`/ (root)`**, and save.
4. Your interactive atlas will be live at `https://<your-username>.github.io/<repo-name>/` within a minute (this repository is deployed at [https://ryn5.github.io/tft-trait-atlas/](https://ryn5.github.io/tft-trait-atlas/)).

## Data Sources

- **Sets 1–18:** CommunityDragon (`raw.communitydragon.org`) historical patch archives (`9.21`–`14.22`, `12.2` for Set 6) and live client snapshot (`latest`).
- **Set 19 (*Prismatic Tour*):** Riot Data Dragon (`16.23.1`) + LoLChess/Blitz validated bundle via [`nkhoit/tftkit`](https://github.com/nkhoit/tftkit), plus Mobalytics Set 19 Collab combinations & Unlock rules.
- **Official In-Game Champion Roles (Sets 18–19):** Riot `DA_Role_*` metadata (`role`, `roleTags`, `recommendedItems`, `stats.range`, `ability.desc`) cached via MetaTFT's client lookup mirror (`data.metatft.com/lookups/`).
