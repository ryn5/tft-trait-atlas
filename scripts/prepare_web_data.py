#!/usr/bin/env python3
"""
Pack analysis_results.json into a lean, ultra-fast JSON payload for the TFT Trait Atlas web app.
Includes all 19 main sets (Sets 1-19), 448 core traits, edges with champion rosters & costs,
standardized 14-D trait vectors for instant client-side Trait Twin cosine similarity,
PCA coordinates, Set Archetypes, and Set-to-Set similarity scores.
"""

import json
import math
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
PROCESSED_DIR = REPO_ROOT / "data" / "processed"
ANALYSIS_INPUT_PATH = PROCESSED_DIR / "analysis_results.json"
ATLAS_OUTPUT_PATH = PROCESSED_DIR / "atlas_data.json"


TRAIT_ARCHETYPES = {
    0: {"id": 0, "name": "Prismatic Chase Vertical", "short": "Prismatic Vertical", "color": "#d97706", "desc": "Large 6-10 unit verticals stretching to 8-10+ breakpoints with high Emblem gap (~2.1) and heavy bridge centrality."},
    5: {"id": 5, "name": "Core 2/4/6 Backbone",      "short": "Core Backbone",      "color": "#0d9488", "desc": "High-degree 6-7 unit frontline/carry classes (2/4/6) with almost zero Emblem gap; the structural skeleton of every set."},
    3: {"id": 3, "name": "Mid-Size Balanced",        "short": "Mid Balanced",       "color": "#2563eb", "desc": "Flexible 4-5 unit traits capping around 4-5 with balanced cost curves across early, mid, and late game."},
    4: {"id": 4, "name": "Low-Cost Reroll Pocket",   "short": "Low-Cost Reroll",    "color": "#16a34a", "desc": "1c and 2c heavy traits (65% low-cost, mean 2.19c) anchoring early boards and reroll lines."},
    2: {"id": 2, "name": "Late-Game High-Cost Splash","short": "Late-Game Splash",  "color": "#db2777", "desc": "Compact 3-4 unit high-cost splashes (68% 4/5c+, mean 3.90c) with highest local clustering and ~0 double-links."},
    1: {"id": 1, "name": "Disconnected Island",      "short": "Island Wildcard",    "color": "#64748b", "desc": "Degree-0 standalone traits (Threat, Monster Trainer, Targon, Rival) with no multi-unit overlaps."},
}

SET_ARCHETYPE_META = {
    "Tall Verticals":      {"color": "#d97706", "desc": "Built around chasing tall 7- or 9-piece vertical traits, with very few small splash traits. Boards usually commit hard to one main trait and hunt emblems to cap out."},
    "Connected Web":       {"color": "#0d9488", "desc": "Fluid, tightly linked trait webs where traits weave across each other cleanly from early reroll boards to late-game pivots, rather than locking you into one lane or isolated pockets."},
    "Small-Trait Pockets": {"color": "#2563eb", "desc": "Packed with small 2–5 piece traits grouped into separate neighborhoods, with a less connected 4/5c late game (56–61%). Rewards piecing together compact mini-combos."},
    "Classic Grid":        {"color": "#64748b", "desc": "Early TFT sets built like a clean Origin × Class grid with very few 3-trait glue units and clearly separated comp lines."},
}

UNLOCK_ROSTER_SETS = {16, 19}


def classify_set_archetype(num, m):
    if m["modularity"] >= 0.30 and m["pct_3core_champs"] < 0.10:
        return "Classic Grid"
    if m["v7_to_s5_ratio"] >= 1.1:
        return "Tall Verticals"
    if m["modularity"] >= 0.26 and m["late_lcc_ratio"] < 0.70:
        return "Small-Trait Pockets"
    return "Connected Web"


def main():
    with ANALYSIS_INPUT_PATH.open() as f:
        d = json.load(f)

    # Map trait cluster IDs
    t_cluster = {(a["set"], a["trait"]): a["cluster"] for a in d["trait_archetypes"]["assignments"]}
    t_features = d["trait_archetypes"]["features"]

    # Recompute z-standardized vectors for all 448 traits (rounded to 3 dec for compact exact client cosine sim)
    all_t_rows = []
    for s in d["sets"]:
        for tname, tp in sorted(s["trait_profiles"].items()):
            all_t_rows.append((s["label"], tname, [tp[f] for f in t_features]))
    dim = len(t_features)
    n_t = len(all_t_rows)
    means = [sum(r[2][j] for r in all_t_rows) / n_t for j in range(dim)]
    stds = [math.sqrt(sum((r[2][j] - means[j]) ** 2 for r in all_t_rows) / n_t) or 1.0 for j in range(dim)]
    z_map = {}
    for lbl, tname, vec in all_t_rows:
        zv = [round((vec[j] - means[j]) / stds[j], 3) for j in range(dim)]
        z_map[(lbl, tname)] = zv

    # Build compact per-set records
    sets_out = []
    for s in d["sets"]:
        num = s["number"]
        m = s["metrics"]
        arch = classify_set_archetype(num, m)
        pca_pt = d["pca"]["coords"][s["label"]]
        tnames = sorted(s["trait_profiles"].keys())
        t_idx = {t: i for i, t in enumerate(tnames)}

        # Deep 7+-unit trait count
        u7_count = sum(1 for tp in s["trait_profiles"].values() if tp["unit_count"] >= 7)

        nodes_out = []
        for t in tnames:
            tp = s["trait_profiles"][t]
            cc = [tp["cost_counts"].get(str(k), tp["cost_counts"].get(k, 0)) for k in range(1, 6)]
            nodes_out.append({
                "id": t,
                "u": tp["unit_count"],
                "bp": tp["breakpoints"],
                "minBp": tp["min_bp"],
                "maxBp": tp["max_bp"],
                "embGap": tp["emblem_gap"],
                "mc": round(tp["mean_cost"], 2),
                "cc": cc,
                "deg": tp["degree"],
                "ndeg": round(tp["norm_degree"], 3),
                "wdeg": tp["weighted_degree"],
                "cl": round(tp["local_clustering"], 3),
                "bc": round(tp["betweenness"], 4),
                "d2r": round(tp["double_edge_ratio"], 3),
                "comm": tp["community"],
                "part": tp["partition"],
                "arch": t_cluster[(s["label"], t)],
                "champs": tp["champions"],
                "costs": tp["costs"],
                "z": z_map[(s["label"], t)],
            })

        edges_out = []
        for e in s["edges"]:
            u_i, v_i = t_idx[e["source"]], t_idx[e["target"]]
            part_same = (s["trait_profiles"][e["source"]]["partition"] == s["trait_profiles"][e["target"]]["partition"])
            edges_out.append({
                "s": u_i,
                "t": v_i,
                "w": e["weight"],
                "mc": round(e["mean_cost"], 2),
                "sc": part_same,  # bipartite shortcut!
                "c": [[c["name"], c["cost"]] for c in e["champions"]],
            })

        sets_out.append({
            "num": num,
            "label": s["label"],
            "title": s["title"],
            "patch": s["patch"],
            "arch": arch,
            "unlocks": num in UNLOCK_ROSTER_SETS,
            "pca": [round(pca_pt["x"], 3), round(pca_pt["y"], 3)],
            "singletons": s["singletons"],
            "glue3": [[n, c, ts] for n, c, ts in s["three_core_champs"]],
            "m": {
                "ch": m["n_champs"],
                "tr": m["n_traits_core"],
                "sg": m["n_singletons"],
                "c3": round(m["pct_3core_champs"], 4),
                "dens": round(m["density"], 4),
                "avgD": round(m["avg_degree"], 2),
                "w2": round(m["double_link_ratio"], 4),
                "nW2": m["n_double_edges"],
                "cl": round(m["avg_clustering"], 4),
                "tri": m["n_triangles"],
                "pl": round(m["avg_path_length"], 3),
                "modQ": round(m["modularity"], 4),
                "nComm": m["n_communities"],
                "assort": round(m["assortativity"], 4),
                "bipart": round(m["bipartiteness"], 4),
                "nShort": m["n_bipartite_shortcuts"],
                "splPct": round(m["pct_splash_traits"], 4),
                "splCC": round(m["splash_lcc_ratio"], 4),
                "lateCC": round(m["late_lcc_ratio"], 4),
                "lateEd": m["late_edges"],
                "earlyEd": m["early_edges"],
                "v6": m["n_verticals_6plus"],
                "v7": m["n_verticals_7plus"],
                "v7Pct": round(m["pct_verticals_7plus"], 4),
                "v9": m["n_prismatics_9plus"],
                "s4": m["n_small_4minus"],
                "s5": m["n_small_5minus"],
                "s5Pct": round(m["pct_small_5minus"], 4),
                "u7": u7_count,
                "avgMaxBp": round(m["mean_max_bp"], 2),
                "v7s5": round(m["v7_to_s5_ratio"], 2),
                "embG": round(m["mean_emblem_gap_v6"], 2),
            },
            "nodes": nodes_out,
            "edges": edges_out,
        })

    # Compact pairwise similarity map
    sim_out = [
        [p["a"], p["b"], round(p["cosine"], 3), round(p["euclidean"], 2)]
        for p in d["set_similarity"]
    ]

    bundle = {
        "sets": sets_out,
        "sim": sim_out,
        "pcaVar": [round(v * 100, 1) for v in d["pca"]["variance_explained"]],
        "traitArch": TRAIT_ARCHETYPES,
        "setArch": SET_ARCHETYPE_META,
    }

    ATLAS_OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    s_json = json.dumps(bundle, separators=(",", ":"))
    with ATLAS_OUTPUT_PATH.open("w") as f:
        f.write(s_json)
    print(f"Wrote {ATLAS_OUTPUT_PATH}: {len(s_json)//1024} KB ({len(sets_out)} sets, {sum(len(x['nodes']) for x in sets_out)} core traits, {sum(len(x['edges']) for x in sets_out)} edges)")


if __name__ == "__main__":
    main()
