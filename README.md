# TFT Trait Atlas (Sets 1–19)

**Live Site:** [https://ryn5.github.io/tft-trait-atlas/](https://ryn5.github.io/tft-trait-atlas/)

An interactive structural graph atlas and data study comparing the **Trait-to-Trait projections** (`nodes = core multi-unit traits`, `edges = shared champions`) across **all 19 main Teamfight Tactics sets** (Set 1 through Set 19 — 448 core traits, 1,344 shared-champion links), enriched with champion gold costs and trait breakpoints.

## What's Inside

- **`index.html`** — Self-contained interactive web app (zero build step, ready for **GitHub Pages**):
  - **Side-by-Side Web Comparator** with synchronized subgraph lenses (*Full Core Web*, *4/5/7c Late-Game Backbone*, *1–3c Early/Mid*, *Splash Backbone (`min_bp ≤ 2`)*, *Railroaded Pairs (`w ≥ 2`)*, and *Bipartite Shortcuts*), Dual-Ring & Community layouts, 5-tier TFT cost rings, and interactive cross-set **Trait Twin** highlighting.
  - **All 19 Sets Small Multiples Gallery** with synchronized lenses and sorting by Verticality (`V7+/S5−`), Density, Modularity $Q$, Late-Game Connectivity, or Set Archetype.
  - **Set Archetypes, 2D Structural Maps & 7-Year Timeline** contrasting *Tall Verticals* (Sets 10–12) vs. *Connected Web* (Sets 5, 6, 8, 14–16, 19) vs. *Small-Trait Pockets* (Sets 17–18) vs. *Classic Grid* (Sets 1–4).
  - **Trait Archetypes & Cross-Set Twin Finder** clustering all 448 core traits into 6 pure-structural templates with instant cosine-similarity twin search.
  - **Set 19: Collab Reroll Finder (Separate Tool Tab)** — Interactive Stage 1–2 lobby detector across all 40 preset Set 19 Collab combinations, grouped into **3 Collab (Lv 6 pure 1–3c)** and **5 Collab (Lv 7)** reroll boards with carry-cost variants, MVP 3-trait bridge filters, and Set 19 Unlock badges.
  - **Set 19: 4-Cost Comp Builder (Separate Tool Tab)** — Interactive four-cost core picker across all 22 Set 19 four-costs (grouped by Carries & Tanks with direct trait-partner highlighting and quick-pick duos) powered by an in-browser beam + local-search comp solver generating diverse **Level 8** (1–4c or +5c splash) and **Level 9 Cap** boards across Balanced Flex, Deep Vertical, Wide Trait Web, and Zero Extra Unlocks styles.
  - **Set 19: Smeech Unlock Solver (Separate Tool Tab)** — Interactive **9+ non-unique trait** unlock solver supporting **Level 8 / 9 / 10** board sizes and a full-roster **Available Units** picker (board, bench, and shop, with instant keyboard toggle, optional unit pinning, `2 K/DA = 3★` toggle, and `+1` Trait Emblems). Uses an in-browser iterative branch-and-bound + bitmask completer to return a long ranked list of 9+ trait boards ordered strictly by the **fewest unavailable units needed**, with missing-unit cost/unlock filters, a "Top units to look for" quick-filter strip, and one-click `+ Got` tracking.
  - **Set 18: 4-Cost Comp Builder (Separate Tool Tab)** — Interactive four-cost core picker across all 14 Set 18 (*Enchanted Wilds*) four-costs (9 Carries, 5 Tanks, 12 duo presets) using the same live solver for **Level 8** and **Level 9 Cap** boards across Balanced Flex, Deep Vertical, and Wide Trait Web styles.
- **Reports & Guides (`docs/`):**
  - [`docs/trait_web_exploration.md`](docs/trait_web_exploration.md) — Full written Phase 1 structural exploration report covering all 19 main sets.
  - [`docs/set19_meta_inference_report.md`](docs/set19_meta_inference_report.md) — Cross-set historical meta blueprint extraction (31 S/A-tier comps across Sets 6–18) projected onto Set 19 to infer validated & sleeper comps.
  - [`docs/set19_collab_reroll_guide.md`](docs/set19_collab_reroll_guide.md) — Complete 40-combination Set 19 Collab 1/2/3c reroll reference grouped by 3 Collab and 5 Collab.
- **Pipelines (`scripts/`):**
  - [`scripts/analyze.py`](scripts/analyze.py) — Zero-dependency Python 3 graph, modularity, bipartiteness, PCA, and k-means analysis pipeline.
  - [`scripts/prepare_web_data.py`](scripts/prepare_web_data.py) — Packs `data/processed/analysis_results.json` into the lean `data/processed/atlas_data.json` bundle embedded in `index.html`.
  - [`scripts/infer_set19_meta.py`](scripts/infer_set19_meta.py) — Cross-set historical meta blueprint encoder & Set 19 subgraph inference engine.
  - [`scripts/build_collab_reroll.py`](scripts/build_collab_reroll.py) — Set 19 Collab 1/2/3c reroll solver across all 40 preset combinations.
  - [`scripts/riot_roles.py`](scripts/riot_roles.py) — Official Riot in-game role classifier (`Tank`, `Fighter`, `Marksman`, `Assassin`, `Caster`, `Specialist` disambiguation, and Support detection) cached into `data/raw/riot_roles_set{18,19}.json`.
  - [`scripts/prepare_set19_4cost_data.py`](scripts/prepare_set19_4cost_data.py) — Packs Set 19 champions, traits, official Riot roles, unlock rules, and duo presets into `data/processed/set19_4cost_data.json` embedded in `index.html`.
  - [`scripts/prepare_set18_4cost_data.py`](scripts/prepare_set18_4cost_data.py) — Packs Set 18 (*Enchanted Wilds*) champions, traits, official Riot roles, and duo presets into `data/processed/set18_4cost_data.json` embedded in `index.html`.
- **`data/raw/`** — Raw merged 19-set dataset (`all_19_sets_raw_slim.json`) and cached official Riot role metadata (`riot_roles_set18.json`, `riot_roles_set19.json`).
- **`data/processed/`** — Cleaned 19-set datasets (`all_19_sets_clean.json`, `all_19_sets_clean_slim.json`) and precomputed analysis outputs (`analysis_results.json`, `atlas_data.json`, `set19_inferred_meta.json`, `collab_reroll_comps.json`, `collab_web_data.json`, `set19_4cost_data.json`, `set18_4cost_data.json`).

## Project Structure

```text
.
├── index.html                             # Self-contained interactive web app (GitHub Pages root)
├── README.md
├── data/
│   ├── raw/
│   │   ├── all_19_sets_raw_slim.json      # Raw merged Sets 1–19 champions & traits
│   │   ├── riot_roles_set18.json          # Cached official Riot role metadata (Set 18)
│   │   └── riot_roles_set19.json          # Cached official Riot role metadata (Set 19)
│   └── processed/
│       ├── all_19_sets_clean.json         # Cleaned Sets 1–19 dataset (pretty-printed)
│       ├── all_19_sets_clean_slim.json    # Cleaned Sets 1–19 dataset (minified)
│       ├── analysis_results.json          # Graph, PCA, similarity & k-means outputs
│       ├── atlas_data.json                # Compact Atlas payload embedded in index.html
│       ├── collab_reroll_comps.json       # Full 40-lobby Set 19 Collab reroll boards
│       ├── collab_web_data.json           # Compact Collab Finder payload embedded in index.html
│       ├── set18_4cost_data.json          # Compact Set 18 4-Cost Comp Builder payload embedded in index.html
│       ├── set19_4cost_data.json          # Compact Set 19 4-Cost Comp Builder payload embedded in index.html
│       └── set19_inferred_meta.json       # Historical meta blueprints & inferred Set 19 comps
├── docs/
│   ├── trait_web_exploration.md           # Written Phase 1 structural exploration report
│   ├── set19_meta_inference_report.md     # Cross-set meta blueprint extraction -> Set 19 report
│   └── set19_collab_reroll_guide.md       # Complete 40-combination Set 19 Collab reroll guide
└── scripts/
    ├── analyze.py                         # Raw -> analysis_results.json pipeline
    ├── prepare_web_data.py                # analysis_results.json -> atlas_data.json packer
    ├── infer_set19_meta.py                # Historical meta blueprint -> Set 19 comp inference
    ├── build_collab_reroll.py             # 40-lobby Set 19 Collab 1/2/3c reroll solver
    ├── riot_roles.py                      # Official Riot role classifier & lookup cache
    ├── prepare_set18_4cost_data.py        # Set 18 4-Cost Comp Builder data packer
    └── prepare_set19_4cost_data.py        # Set 19 4-Cost Comp Builder data packer
```

## Reproducing the Pipeline

All scripts require only Python 3 (standard library, zero external dependencies):

```bash
python3 scripts/analyze.py
python3 scripts/prepare_web_data.py
python3 scripts/infer_set19_meta.py
python3 scripts/build_collab_reroll.py
python3 scripts/prepare_set18_4cost_data.py
python3 scripts/prepare_set19_4cost_data.py
```

## Publishing on GitHub Pages

1. Push this repository to GitHub.
2. Open **Settings → Pages → Build and deployment**.
3. Set **Source** to **Deploy from a branch**, select **`main`** and **`/ (root)`**, and save.
4. Your interactive atlas will be live at `https://<your-username>.github.io/<repo-name>/` within a minute (this repository is deployed at [https://ryn5.github.io/tft-trait-atlas/](https://ryn5.github.io/tft-trait-atlas/)).

## Data Sources

- **Sets 1–18:** CommunityDragon (`raw.communitydragon.org`) historical patch archives (`9.21`–`14.22`, `12.2` for Set 6) and live client snapshot (`latest`).
- **Set 19 (*Prismatic Tour*):** Riot Data Dragon (`16.23.1`) + LoLChess/Blitz validated bundle via [`nkhoit/tftkit`](https://github.com/nkhoit/tftkit), plus Mobalytics Set 19 Collab combinations & Unlock rules.
- **Official In-Game Champion Roles (Sets 18–19):** Riot `DA_Role_*` metadata (`role`, `roleTags`, `recommendedItems`, `stats.range`, `ability.desc`) cached via MetaTFT's client lookup mirror (`data.metatft.com/lookups/`).
