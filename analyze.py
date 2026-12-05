#!/usr/bin/env python3
"""
TFT Trait-Web Structural Analysis Pipeline (Zero External Dependencies)
Analyzes Trait-to-Trait projections + Costs + Breakpoints across all available TFT main sets (Sets 1-18).
"""

import json
import math
import os
import random
from collections import Counter, defaultdict, deque
from itertools import combinations


SET_TITLES = {
    1:  ("Set 1",  "Beta Set"),
    2:  ("Set 2",  "Rise of the Elements"),
    3:  ("Set 3",  "Galaxies"),
    4:  ("Set 4",  "Fates"),
    5:  ("Set 5",  "Reckoning"),
    6:  ("Set 6",  "Gizmos & Gadgets"),
    7:  ("Set 7",  "Dragonlands"),
    8:  ("Set 8",  "Monsters Attack!"),
    9:  ("Set 9",  "Runeterra Reforged"),
    10: ("Set 10", "Remix Rumble"),
    11: ("Set 11", "Inkborn Fables"),
    12: ("Set 12", "Magic N' Mayhem"),
    13: ("Set 13", "Into the Arcane"),
    14: ("Set 14", "Cyber City"),
    15: ("Set 15", "K.O. Coliseum"),
    16: ("Set 16", "Lore & Legends"),
    17: ("Set 17", "Space Gods"),
    18: ("Set 18", "Enchanted Wilds"),
    19: ("Set 19", "Prismatic Tour"),
}

# Dual-form 1-champion unique traits (represented as 2 unit objects in client data)
FORCED_SINGLETON_TRAITS = {
    (10, "Breakout"),  # Akali (K/DA <-> True Damage)
    (11, "Lovers"),    # Xayah & Rakan (1 shared 5-cost unit)
}


def load_all_main_sets():
    """Merge tft_historical.json (Sets 1-12) and tft_slim.json (Sets 13-18) into a dict keyed by int set_num."""
    hist = json.load(open("/home/antigravity/tft_historical.json"))
    latest = json.load(open("/home/antigravity/tft_slim.json"))
    by_mut = {s["mutator"]: s for s in latest.get("setData", [])}

    merged = {}
    # Load Sets 1-12 from historical archive (original main sets, skipping empty entries)
    for k, s in hist.items():
        num = int(k)
        if s.get("champions"):
            merged[num] = {
                "number": num,
                "patch": s.get("patch", "hist"),
                "mutator": s.get("mutator") or f"TFTSet{num}",
                "champions": s["champions"],
                "traits": s["traits"],
            }

    # Load Sets 13-18 from latest client snapshot
    for num in range(13, 20):
        mut = f"TFTSet{num}"
        if mut in by_mut and by_mut[mut].get("champions"):
            s = by_mut[mut]
            merged[num] = {
                "number": num,
                "patch": "latest",
                "mutator": mut,
                "champions": s["champions"],
                "traits": s["traits"],
            }

    # Load Set 6 and Set 19 from tft_set6_set19.json if present
    s619_path = "/home/antigravity/tft_set6_set19.json"
    if os.path.exists(s619_path):
        extra = json.load(open(s619_path))
        if extra.get("set6") and extra["set6"].get("champions"):
            s6 = extra["set6"]
            merged[6] = {
                "number": 6,
                "patch": s6.get("patch", "12.2"),
                "mutator": "TFTSet6",
                "champions": s6["champions"],
                "traits": s6["traits"],
            }
        if extra.get("set19_tftkit"):
            s19 = extra["set19_tftkit"]
            t_dict = s19["traits"]
            # Convert tftkit schema to standard CDragon-like schema
            s19_traits = []
            for tk, tv in t_dict.items():
                bps = tv.get("bp") or []
                # K/DA in Set 19 counts star levels (3/5/7/10/13/15/21 -> 21/3 = 7 3-star units);
                # normalize unit-equivalent max_bp for structural comparability while preserving raw bps
                if tk == "KDA":
                    eff = [{"min": m, "style": None} for m in [3, 5, 7]]
                else:
                    eff = [{"min": m, "style": None} for m in bps]
                s19_traits.append({
                    "name": tv["name"].strip(),
                    "apiName": tk,
                    "effects": eff,
                    "raw_bp": bps,
                })
            s19_champs = []
            for c in s19["champions"]:
                tnames = [t_dict[tk]["name"].strip() for tk in c.get("traits", []) if tk in t_dict]
                s19_champs.append({
                    "name": c["name"].strip(),
                    "apiName": c["key"],
                    "cost": c["cost"],
                    "traits": tnames,
                })
            merged[19] = {
                "number": 19,
                "patch": s19.get("gameBuild", "16.23.1"),
                "mutator": "TFTSet19",
                "champions": s19_champs,
                "traits": s19_traits,
            }

    return merged


def clean_set(raw_set):
    """Clean client anomalies cleanly and transparently."""
    num = raw_set["number"]
    trait_defs = {}
    for t in raw_set["traits"]:
        tname = t["name"].strip()
        bps = sorted({e["min"] for e in t.get("effects", []) if e.get("min") is not None})
        styles = {e["min"]: e.get("style") for e in t.get("effects", []) if e.get("min") is not None}
        trait_defs[tname] = {
            "name": tname,
            "apiName": t.get("apiName") or tname,
            "breakpoints": bps,
            "styles": styles,
        }

    cleaned_champs = []
    notes = []
    seen_set2_lux = False
    seen_set2_qiyana = False
    seen_set9_ryze = False
    seen_set18_lux = False

    valid_costs = (1, 2, 3, 4, 5, 7) if num == 19 else (1, 2, 3, 4, 5)

    for c in raw_set["champions"]:
        api = c.get("apiName") or ""
        cost = c.get("cost", 0)
        name = (c.get("name") or "").strip()

        # Set 2 Lux (10 elemental 7-cost clones) -> 1 wildcard Lux (Avatar)
        if num == 2 and (name == "Lux" or "Lux" in api):
            if not seen_set2_lux:
                seen_set2_lux = True
                cleaned_champs.append({"name": "Lux", "apiName": "TFT2_Lux", "cost": 5, "traits": ["Avatar"]})
            else:
                notes.append(f"collapsed Set 2 Lux clone: {api}")
            continue

        # Set 2 Qiyana (5 elemental hex clones) -> 1 wildcard Qiyana (Assassin)
        if num == 2 and (name == "Qiyana" or "Qiyana" in api):
            if not seen_set2_qiyana:
                seen_set2_qiyana = True
                cleaned_champs.append({"name": "Qiyana", "apiName": "TFT2_Qiyana", "cost": 3, "traits": ["Assassin"]})
            else:
                notes.append(f"collapsed Set 2 Qiyana clone: {api}")
            continue

        # Set 9 Ryze (11 region portal clones, all Wanderer/Invoker) -> 1 Ryze
        if num == 9 and (name == "Ryze" or "Ryze" in api):
            if not seen_set9_ryze:
                seen_set9_ryze = True
                cleaned_champs.append({"name": "Ryze", "apiName": "TFT9_Ryze", "cost": 5, "traits": ["Wanderer", "Invoker"]})
            else:
                notes.append(f"collapsed Set 9 Ryze clone: {api}")
            continue

        # Set 18 Lux (10 origin clones) -> 1 wildcard Lux (Avatar)
        if num == 18 and ("Lux" in api or name.startswith("Lux")):
            if not seen_set18_lux:
                seen_set18_lux = True
                cleaned_champs.append({"name": "Lux", "apiName": "DA_Lux18_Base", "cost": 5, "traits": ["Avatar"]})
            else:
                notes.append(f"collapsed Set 18 Lux clone: {api}")
            continue

        # Drop summons, combat pets, internal dummy/clone helper objects
        if cost not in valid_costs:
            notes.append(f"dropped non-shop cost={cost}: {name} ({api})")
            continue
        if api.endswith("_TraitClone") or "Dummy" in api or api == "TFT5_KindredWolfCombat":
            notes.append(f"dropped helper/summon: {name} ({api})")
            continue

        # Keep only traits that have valid breakpoint definitions (strip trailing spaces like Set 6 'Academy ')
        raw_ts = [t.strip() for t in c.get("traits", []) if t and t.strip()]
        valid_traits = [t for t in raw_ts if trait_defs.get(t, {}).get("breakpoints")]
        dropped_t = [t for t in raw_ts if t not in valid_traits]
        if dropped_t:
            notes.append(f"dropped placeholder trait {dropped_t} on {name}")
        if not valid_traits:
            continue

        cleaned_champs.append({
            "name": name,
            "apiName": api or name,
            "cost": cost,
            "traits": list(dict.fromkeys(valid_traits)),
        })

    # Count champions per trait
    trait_champs = defaultdict(list)
    for c in cleaned_champs:
        for t in c["traits"]:
            trait_champs[t].append(c)

    all_traits = {}
    core_traits = {}
    singletons = []

    for tname, clist in trait_champs.items():
        tdef = trait_defs[tname]
        bps = tdef["breakpoints"]
        costs = [c["cost"] for c in clist]
        # Treat 7-cost unlockables as 5-cost gold tier for 5-tier color rings, while preserving true mean_cost
        capped_costs = [min(c, 5) for c in costs]
        is_sing = (len(clist) == 1) or ((num, tname) in FORCED_SINGLETON_TRAITS)
        info = {
            "name": tname,
            "apiName": tdef["apiName"],
            "unit_count": len(clist),
            "champions": [c["name"] for c in clist],
            "costs": costs,
            "cost_counts": {k: capped_costs.count(k) for k in range(1, 6)},
            "breakpoints": bps,
            "min_bp": min(bps),
            "max_bp": max(bps),
            "n_tiers": len(bps),
            "emblem_gap": max(0, max(bps) - len(clist)),
            "mean_cost": sum(costs) / len(costs),
            "std_cost": math.sqrt(sum((x - sum(costs) / len(costs)) ** 2 for x in costs) / len(costs)),
            "pct_low_cost": sum(1 for x in costs if x <= 2) / len(costs),
            "pct_high_cost": sum(1 for x in costs if x >= 4) / len(costs),
            "is_singleton": is_sing,
        }
        all_traits[tname] = info
        if is_sing:
            singletons.append(tname)
        else:
            core_traits[tname] = info

    label, title = SET_TITLES.get(num, (f"Set {num}", f"Set {num}"))
    return {
        "number": num,
        "patch": raw_set["patch"],
        "mutator": raw_set["mutator"],
        "label": label,
        "title": title,
        "champions": cleaned_champs,
        "all_traits": all_traits,
        "core_traits": core_traits,
        "singletons": sorted(singletons),
        "cleaning_notes": notes,
    }


def build_trait_graph(core_traits, champions, cost_filter=None, trait_filter=None):
    nodes = sorted(t for t in core_traits if (trait_filter is None or trait_filter(core_traits[t])))
    node_set = set(nodes)
    adj = {n: defaultdict(list) for n in nodes}
    for c in champions:
        if cost_filter is not None and c["cost"] not in cost_filter:
            continue
        ts = [t for t in c["traits"] if t in node_set]
        for u, v in combinations(sorted(ts), 2):
            adj[u][v].append(c)
            adj[v][u].append(c)
    return nodes, {n: dict(nbrs) for n, nbrs in adj.items()}


def connected_components(nodes, adj):
    visited = set()
    comps = []
    for n in nodes:
        if n in visited:
            continue
        comp = []
        q = deque([n])
        visited.add(n)
        while q:
            u = q.popleft()
            comp.append(u)
            for v in adj[u]:
                if v not in visited:
                    visited.add(v)
                    q.append(v)
        comps.append(comp)
    comps.sort(key=len, reverse=True)
    return comps


def shortest_path_stats(comp, adj):
    n = len(comp)
    if n <= 1:
        return 0.0, 0
    comp_set = set(comp)
    total_dist = 0
    pairs = 0
    diam = 0
    for s in comp:
        dist = {s: 0}
        q = deque([s])
        while q:
            u = q.popleft()
            for v in adj[u]:
                if v in comp_set and v not in dist:
                    dist[v] = dist[u] + 1
                    q.append(v)
        for t, d in dist.items():
            if t != s:
                total_dist += d
                pairs += 1
                if d > diam:
                    diam = d
    return total_dist / pairs if pairs else 0.0, diam


def clustering_and_triangles(nodes, adj):
    local_c = {}
    tri_sum = 0
    triplets = 0
    for u in nodes:
        nbrs = list(adj[u].keys())
        k = len(nbrs)
        if k < 2:
            local_c[u] = 0.0
            continue
        links = sum(1 for a, b in combinations(nbrs, 2) if b in adj[a])
        possible = k * (k - 1) // 2
        local_c[u] = links / possible
        tri_sum += links
        triplets += possible
    return local_c, (sum(local_c.values()) / len(nodes) if nodes else 0.0), (tri_sum / triplets if triplets else 0.0), tri_sum // 3


def brandes_betweenness(nodes, adj):
    cb = {v: 0.0 for v in nodes}
    for s in nodes:
        stack = []
        pred = {w: [] for w in nodes}
        sigma = {w: 0.0 for w in nodes}
        sigma[s] = 1.0
        dist = {w: -1 for w in nodes}
        dist[s] = 0
        q = deque([s])
        while q:
            v = q.popleft()
            stack.append(v)
            for w in adj[v]:
                if dist[w] < 0:
                    q.append(w)
                    dist[w] = dist[v] + 1
                if dist[w] == dist[v] + 1:
                    sigma[w] += sigma[v]
                    pred[w].append(v)
        delta = {w: 0.0 for w in nodes}
        while stack:
            w = stack.pop()
            for v in pred[w]:
                delta[v] += (sigma[v] / sigma[w]) * (1.0 + delta[w])
            if w != s:
                cb[w] += delta[w]
    n = len(nodes)
    scale = 1.0 / ((n - 1) * (n - 2)) if n > 2 else 1.0
    return {v: cb[v] * scale for v in nodes}


def degree_assortativity(nodes, adj):
    edges = [(u, v) for u in nodes for v in adj[u] if u < v]
    if not edges:
        return 0.0
    deg = {u: len(adj[u]) for u in nodes}
    xs, ys = [], []
    for u, v in edges:
        xs.extend([deg[u], deg[v]])
        ys.extend([deg[v], deg[u]])
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    den = math.sqrt(sum((x - mx) ** 2 for x in xs) * sum((y - my) ** 2 for y in ys))
    return num / den if den > 1e-12 else 0.0


def louvain_modularity(nodes, adj, weighted=True, restarts=25):
    w_adj = {u: {v: (len(cs) if weighted else 1.0) for v, cs in adj[u].items()} for u in nodes}
    two_m = sum(sum(d.values()) for d in w_adj.values())
    if two_m == 0:
        return 0.0, {u: 0 for u in nodes}

    def calc_Q(comm_map):
        q = 0.0
        for u in nodes:
            cu = comm_map[u]
            ku = sum(w_adj[u].values())
            for v in nodes:
                if comm_map[v] == cu:
                    kv = sum(w_adj[v].values())
                    q += w_adj[u].get(v, 0.0) - (ku * kv) / two_m
        return q / two_m

    rng = random.Random(42)
    best_q = -1.0
    best_comm = None

    for _ in range(restarts):
        comm = {u: i for i, u in enumerate(nodes)}
        k = {u: sum(w_adj[u].values()) for u in nodes}
        tot = defaultdict(float)
        for u in nodes:
            tot[comm[u]] += k[u]

        improved = True
        while improved:
            improved = False
            order = list(nodes)
            rng.shuffle(order)
            for u in order:
                cu, ku = comm[u], k[u]
                tot[cu] -= ku
                nbr_c = defaultdict(float)
                for v, w in w_adj[u].items():
                    if v != u:
                        nbr_c[comm[v]] += w
                best_c = cu
                best_gain = nbr_c.get(cu, 0.0) - (tot[cu] * ku) / two_m
                for c_cand, w_in in nbr_c.items():
                    gain = w_in - (tot[c_cand] * ku) / two_m
                    if gain > best_gain + 1e-12:
                        best_gain = gain
                        best_c = c_cand
                comm[u] = best_c
                tot[best_c] += ku
                if best_c != cu:
                    improved = True

        merged = True
        while merged:
            merged = False
            cids = sorted(set(comm.values()))
            cur_q = calc_Q(comm)
            best_pair, best_new_q = None, cur_q
            for c1, c2 in combinations(cids, 2):
                trial = {u: (c1 if c == c2 else c) for u, c in comm.items()}
                tq = calc_Q(trial)
                if tq > best_new_q + 1e-12:
                    best_new_q = tq
                    best_pair = (c1, c2)
            if best_pair:
                c1, c2 = best_pair
                comm = {u: (c1 if c == c2 else c) for u, c in comm.items()}
                merged = True

        q = calc_Q(comm)
        if q > best_q:
            best_q, best_comm = q, comm

    remap = {c: i for i, c in enumerate(sorted(set(best_comm.values())))}
    return best_q, {u: remap[c] for u, c in best_comm.items()}


def max_cut_bipartiteness(nodes, adj, weighted=True, restarts=50):
    w_adj = {u: {v: (len(cs) if weighted else 1.0) for v, cs in adj[u].items()} for u in nodes}
    total_w = sum(sum(d.values()) for d in w_adj.values()) / 2.0
    if total_w == 0:
        return 1.0, {u: 0 for u in nodes}, []

    rng = random.Random(123)
    best_cut, best_part = -1.0, None
    for _ in range(restarts):
        part = {u: rng.randint(0, 1) for u in nodes}
        improved = True
        while improved:
            improved = False
            order = list(nodes)
            rng.shuffle(order)
            for u in order:
                same_w = sum(w for v, w in w_adj[u].items() if part[v] == part[u])
                diff_w = sum(w for v, w in w_adj[u].items() if part[v] != part[u])
                if same_w > diff_w + 1e-12:
                    part[u] = 1 - part[u]
                    improved = True
        cut = sum(w for u in nodes for v, w in w_adj[u].items() if u < v and part[u] != part[v])
        if cut > best_cut:
            best_cut, best_part = cut, part

    same_side = [(u, v, len(adj[u][v])) for u in nodes for v in adj[u] if u < v and best_part[u] == best_part[v]]
    return best_cut / total_w, best_part, same_side


def analyze_set(cleaned):
    nodes, adj = build_trait_graph(cleaned["core_traits"], cleaned["champions"])
    n = len(nodes)
    edges = [(u, v, adj[u][v]) for u in nodes for v in adj[u] if u < v]
    e = len(edges)
    total_w = sum(len(cs) for _, _, cs in edges)
    density = (2 * e) / (n * (n - 1)) if n > 1 else 0.0
    avg_deg = (2 * e) / n if n else 0.0
    avg_w_deg = (2 * total_w) / n if n else 0.0

    double_edges = [(u, v, cs) for u, v, cs in edges if len(cs) >= 2]
    double_link_ratio = len(double_edges) / e if e else 0.0

    local_c, avg_c, transitivity, n_triangles = clustering_and_triangles(nodes, adj)
    betweenness = brandes_betweenness(nodes, adj)
    comps = connected_components(nodes, adj)
    lcc = comps[0] if comps else []
    lcc_ratio = len(lcc) / n if n else 0.0
    avg_pl, diam = shortest_path_stats(lcc, adj)
    assort = degree_assortativity(nodes, adj)
    mod_q, comm_map = louvain_modularity(nodes, adj, weighted=True)
    bipart_ratio, bipart_part, shortcut_edges = max_cut_bipartiteness(nodes, adj, weighted=True)

    core_set = set(nodes)
    core_t_counts = [sum(1 for t in c["traits"] if t in core_set) for c in cleaned["champions"]]
    n_champs = len(cleaned["champions"])
    pct_3core = sum(1 for x in core_t_counts if x >= 3) / n_champs if n_champs else 0.0
    three_core_champs = [
        (c["name"], c["cost"], [t for t in c["traits"] if t in core_set])
        for c in cleaned["champions"]
        if sum(1 for t in c["traits"] if t in core_set) >= 3
    ]

    _, early_adj = build_trait_graph(cleaned["core_traits"], cleaned["champions"], cost_filter={1, 2, 3})
    early_edges = sum(len(v) for v in early_adj.values()) // 2
    early_comps = connected_components(nodes, early_adj)
    early_lcc_ratio = len(early_comps[0]) / n if (n and early_comps) else 0.0

    _, late_adj = build_trait_graph(cleaned["core_traits"], cleaned["champions"], cost_filter={4, 5, 7})
    late_edges = sum(len(v) for v in late_adj.values()) // 2
    late_active = sum(1 for u in nodes if len(late_adj[u]) > 0)
    late_comps = connected_components(nodes, late_adj)
    late_lcc_ratio = len(late_comps[0]) / n if (n and late_comps) else 0.0
    late_density = (2 * late_edges) / (n * (n - 1)) if n > 1 else 0.0

    ct = cleaned["core_traits"]
    min_bps = [ct[u]["min_bp"] for u in nodes]
    max_bps = [ct[u]["max_bp"] for u in nodes]
    sizes = [ct[u]["unit_count"] for u in nodes]

    splash_nodes, splash_adj = build_trait_graph(ct, cleaned["champions"], trait_filter=lambda t: t["min_bp"] <= 2)
    splash_e = sum(len(v) for v in splash_adj.values()) // 2
    splash_comps = connected_components(splash_nodes, splash_adj)
    splash_lcc_ratio = len(splash_comps[0]) / len(splash_nodes) if splash_nodes else 0.0
    splash_density = (2 * splash_e) / (len(splash_nodes) * (len(splash_nodes) - 1)) if len(splash_nodes) > 1 else 0.0

    verticals_6 = [ct[u] for u in nodes if ct[u]["max_bp"] >= 6]
    verticals_7 = [ct[u] for u in nodes if ct[u]["max_bp"] >= 7]
    prismatics_8 = [ct[u] for u in nodes if ct[u]["max_bp"] >= 8]
    prismatics_9 = [ct[u] for u in nodes if ct[u]["max_bp"] >= 9]
    small_4 = [ct[u] for u in nodes if ct[u]["max_bp"] <= 4]
    small_5 = [ct[u] for u in nodes if ct[u]["max_bp"] <= 5]
    min3_traits = [ct[u] for u in nodes if ct[u]["min_bp"] >= 3]
    mean_emblem_gap_v6 = sum(t["emblem_gap"] for t in verticals_6) / len(verticals_6) if verticals_6 else 0.0
    v7_to_s5_ratio = len(verticals_7) / len(small_5) if small_5 else float(len(verticals_7))

    mean_size = sum(sizes) / n if n else 1.0
    trait_profiles = {}
    for u in nodes:
        t = ct[u]
        nbrs = list(adj[u].keys())
        deg = len(nbrs)
        w_deg = sum(len(adj[u][v]) for v in nbrs)
        avg_nbr_size = (sum(ct[v]["unit_count"] for v in nbrs) / deg) if deg else 0.0
        double_inc = sum(1 for v in nbrs if len(adj[u][v]) >= 2) / deg if deg else 0.0
        trait_profiles[u] = {
            **t,
            "degree": deg,
            "norm_degree": deg / (n - 1) if n > 1 else 0.0,
            "weighted_degree": w_deg,
            "double_edge_ratio": double_inc,
            "local_clustering": local_c[u],
            "betweenness": betweenness[u],
            "avg_neighbor_size_ratio": avg_nbr_size / mean_size if mean_size else 0.0,
            "community": comm_map[u],
            "partition": bipart_part[u],
        }

    top_bridges = sorted(nodes, key=lambda u: betweenness[u], reverse=True)[:5]
    top_double = sorted(double_edges, key=lambda x: (-len(x[2]), x[0], x[1]))[:8]

    return {
        "number": cleaned["number"],
        "patch": cleaned["patch"],
        "mutator": cleaned["mutator"],
        "label": cleaned["label"],
        "title": cleaned["title"],
        "metrics": {
            "n_champs": n_champs,
            "n_traits_core": n,
            "n_singletons": len(cleaned["singletons"]),
            "pct_3core_champs": pct_3core,
            "mean_trait_size": mean_size,
            "max_trait_size": max(sizes) if sizes else 0,
            "n_edges": e,
            "total_edge_weight": total_w,
            "density": density,
            "avg_degree": avg_deg,
            "avg_weighted_degree": avg_w_deg,
            "double_link_ratio": double_link_ratio,
            "n_double_edges": len(double_edges),
            "n_triangles": n_triangles,
            "avg_clustering": avg_c,
            "transitivity": transitivity,
            "n_components": len(comps),
            "lcc_ratio": lcc_ratio,
            "avg_path_length": avg_pl,
            "diameter": diam,
            "modularity": mod_q,
            "n_communities": len(set(comm_map.values())),
            "assortativity": assort,
            "bipartiteness": bipart_ratio,
            "n_bipartite_shortcuts": len(shortcut_edges),
            "early_lcc_ratio": early_lcc_ratio,
            "early_edges": early_edges,
            "late_edges": late_edges,
            "late_active_ratio": late_active / n if n else 0.0,
            "late_lcc_ratio": late_lcc_ratio,
            "late_density": late_density,
            "pct_splash_traits": len(splash_nodes) / n if n else 0.0,
            "splash_lcc_ratio": splash_lcc_ratio,
            "splash_density": splash_density,
            "mean_min_bp": sum(min_bps) / n if n else 0.0,
            "mean_max_bp": sum(max_bps) / n if n else 0.0,
            "n_verticals_6plus": len(verticals_6),
            "n_verticals_7plus": len(verticals_7),
            "pct_verticals_7plus": len(verticals_7) / n if n else 0.0,
            "n_prismatics_8plus": len(prismatics_8),
            "n_prismatics_9plus": len(prismatics_9),
            "n_small_4minus": len(small_4),
            "n_small_5minus": len(small_5),
            "pct_small_5minus": len(small_5) / n if n else 0.0,
            "n_min3_traits": len(min3_traits),
            "v7_to_s5_ratio": v7_to_s5_ratio,
            "mean_emblem_gap_v6": mean_emblem_gap_v6,
        },
        "isolated_traits": [c for c in comps[1:]],
        "top_bridges": [(u, round(betweenness[u], 4), trait_profiles[u]["degree"], ct[u]["unit_count"]) for u in top_bridges],
        "top_double_pairs": [(u, v, len(cs), [f"{c['name']}({c['cost']})" for c in cs]) for u, v, cs in top_double],
        "three_core_champs": three_core_champs,
        "trait_profiles": trait_profiles,
        "edges": [
            {
                "source": u,
                "target": v,
                "weight": len(cs),
                "champions": [{"name": c["name"], "cost": c["cost"]} for c in cs],
                "mean_cost": sum(c["cost"] for c in cs) / len(cs),
            }
            for u, v, cs in edges
        ],
        "singletons": cleaned["singletons"],
        "cleaning_notes": cleaned["cleaning_notes"],
    }


def z_standardize(vectors):
    dim, n = len(vectors[0]), len(vectors)
    means = [sum(v[j] for v in vectors) / n for j in range(dim)]
    stds = [math.sqrt(sum((v[j] - means[j]) ** 2 for v in vectors) / n) or 1.0 for j in range(dim)]
    return [[(v[j] - means[j]) / stds[j] for j in range(dim)] for v in vectors], means, stds


def cosine_sim(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    na, nb = math.sqrt(sum(x * x for x in a)), math.sqrt(sum(y * y for y in b))
    return dot / (na * nb) if (na > 1e-12 and nb > 1e-12) else 0.0


def euclid(a, b):
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def kmeans(vectors, k, restarts=40):
    rng = random.Random(2026)
    n, dim = len(vectors), len(vectors[0])
    best_inertia, best_assign, best_centers = float("inf"), None, None

    for _ in range(restarts):
        centers = [list(vectors[rng.randrange(n)])]
        while len(centers) < k:
            dists = [min(euclid(v, c) ** 2 for c in centers) for v in vectors]
            tot = sum(dists)
            if tot <= 1e-12:
                centers.append(list(vectors[rng.randrange(n)]))
                continue
            r, acc = rng.random() * tot, 0.0
            for idx, d2 in enumerate(dists):
                acc += d2
                if acc >= r:
                    centers.append(list(vectors[idx]))
                    break

        assign = [0] * n
        for _it in range(60):
            changed = False
            for i, v in enumerate(vectors):
                c_idx = min(range(k), key=lambda ci: euclid(v, centers[ci]))
                if assign[i] != c_idx:
                    assign[i] = c_idx
                    changed = True
            if not changed:
                break
            for ci in range(k):
                members = [vectors[i] for i in range(n) if assign[i] == ci]
                if members:
                    centers[ci] = [sum(m[j] for m in members) / len(members) for j in range(dim)]

        inertia = sum(euclid(vectors[i], centers[assign[i]]) ** 2 for i in range(n))
        if inertia < best_inertia:
            best_inertia, best_assign, best_centers = inertia, assign, centers

    return best_assign, best_centers, best_inertia


def pca_2d(vectors):
    n, d = len(vectors), len(vectors[0])
    cov = [[sum(vectors[i][a] * vectors[i][b] for i in range(n)) / n for b in range(d)] for a in range(d)]

    def power_iter(mat):
        v = [1.0 / math.sqrt(d)] * d
        for _ in range(250):
            mv = [sum(mat[i][j] * v[j] for j in range(d)) for i in range(d)]
            norm = math.sqrt(sum(x * x for x in mv)) or 1.0
            v = [x / norm for x in mv]
        eigval = sum(v[i] * sum(mat[i][j] * v[j] for j in range(d)) for i in range(d))
        return eigval, v

    l1, pc1 = power_iter(cov)
    cov2 = [[cov[i][j] - l1 * pc1[i] * pc1[j] for j in range(d)] for i in range(d)]
    l2, pc2 = power_iter(cov2)
    total_var = sum(cov[i][i] for i in range(d)) or 1.0
    coords = [(sum(v[j] * pc1[j] for j in range(d)), sum(v[j] * pc2[j] for j in range(d))) for v in vectors]
    return coords, (l1 / total_var, l2 / total_var), pc1, pc2


def main():
    raw_sets = load_all_main_sets()
    results = []
    for num in sorted(raw_sets):
        cleaned = clean_set(raw_sets[num])
        results.append(analyze_set(cleaned))

    print("=" * 120)
    print(f"COMPLETE TFT MAIN-SET COMPARISON ({len(results)} Sets: {[r['number'] for r in results]})")
    print("=" * 120)
    hdr = (
        f"{'Set':<7} {'Ch':>3} {'Tr':>2} {'Sg':>2} {'3C%':>5} | "
        f"{'Dens':>5} {'AvgD':>4} {'2+L%':>5} {'Clust':>5} {'Path':>4} {'ModQ':>5} {'Assrt':>6} {'Biprt':>5} | "
        f"{'Spl%':>4} {'SplCC':>5} {'LtCC':>4} {'LtEd':>4} {'V6+':>3} {'EmbG':>4}"
    )
    print(hdr)
    print("-" * 120)
    for r in results:
        m = r["metrics"]
        print(
            f"{r['label']:<7} {m['n_champs']:>3} {m['n_traits_core']:>2} {m['n_singletons']:>2} {m['pct_3core_champs']*100:>4.1f}% | "
            f"{m['density']:>5.3f} {m['avg_degree']:>4.1f} {m['double_link_ratio']*100:>4.1f}% {m['avg_clustering']:>5.3f} "
            f"{m['avg_path_length']:>4.2f} {m['modularity']:>5.3f} {m['assortativity']:>+6.3f} {m['bipartiteness']:>5.3f} | "
            f"{m['pct_splash_traits']*100:>3.0f}% {m['splash_lcc_ratio']*100:>4.0f}% {m['late_lcc_ratio']*100:>3.0f}% "
            f"{m['late_edges']:>4} {m['n_verticals_6plus']:>3} {m['mean_emblem_gap_v6']:>4.2f}"
        )

    # Set-to-set similarity & PCA
    set_features = [
        "density", "double_link_ratio", "avg_clustering", "avg_path_length",
        "modularity", "assortativity", "bipartiteness", "pct_3core_champs",
        "pct_splash_traits", "splash_lcc_ratio", "late_lcc_ratio", "late_density",
        "mean_max_bp", "mean_emblem_gap_v6",
    ]
    z_vecs, _, _ = z_standardize([[r["metrics"][f] for f in set_features] for r in results])
    pca_coords, var_exp, pc1, pc2 = pca_2d(z_vecs)

    print("\n" + "=" * 100)
    print(f"PCA STRUCTURAL MAP ({len(results)} Sets — PC1={var_exp[0]*100:.1f}%, PC2={var_exp[1]*100:.1f}%, Total={(var_exp[0]+var_exp[1])*100:.1f}%)")
    print("=" * 100)
    print("  PC1 drivers:", ", ".join(f"{f}({w:+.2f})" for f, w in sorted(zip(set_features, pc1), key=lambda x: -abs(x[1]))[:6]))
    print("  PC2 drivers:", ", ".join(f"{f}({w:+.2f})" for f, w in sorted(zip(set_features, pc2), key=lambda x: -abs(x[1]))[:6]))

    # Cluster the 17 sets into structural archetypes (k=4)
    set_k = 4
    set_assign, _, _ = kmeans(z_vecs, set_k)
    print(f"\n  Automatically Discovered Set-Level Archetypes (k={set_k}):")
    for ci in range(set_k):
        members = [results[i] for i in range(len(results)) if set_assign[i] == ci]
        avg_d = sum(m["metrics"]["density"] for m in members) / len(members)
        avg_3c = sum(m["metrics"]["pct_3core_champs"] for m in members) / len(members) * 100
        avg_bp = sum(m["metrics"]["bipartiteness"] for m in members) / len(members)
        avg_q = sum(m["metrics"]["modularity"] for m in members) / len(members)
        avg_lt = sum(m["metrics"]["late_lcc_ratio"] for m in members) / len(members) * 100
        avg_2l = sum(m["metrics"]["double_link_ratio"] for m in members) / len(members) * 100
        names = ", ".join(f"{m['label']} ({m['title']})" for m in members)
        print(f"    Archetype {ci} (n={len(members)}): dens={avg_d:.3f} 3C={avg_3c:.1f}% bipart={avg_bp:.3f} modQ={avg_q:.3f} lateLCC={avg_lt:.0f}% 2+L={avg_2l:.1f}%")
        print(f"      -> {names}")

    sim_pairs = []
    for i in range(len(results)):
        for j in range(i + 1, len(results)):
            sim_pairs.append((cosine_sim(z_vecs[i], z_vecs[j]), euclid(z_vecs[i], z_vecs[j]), results[i]["label"], results[j]["label"]))
    sim_pairs.sort(key=lambda x: -x[0])

    print("\n  Top 10 Closest Set Twins across all 17 sets:")
    for sim, dist, a, b in sim_pairs[:10]:
        print(f"    {a:<7} <-> {b:<7}  cos={sim:+.3f}  euclid={dist:.2f}")
    print("  Top 6 Most Structurally Opposite Sets:")
    for sim, dist, a, b in sim_pairs[-6:]:
        print(f"    {a:<7} <-> {b:<7}  cos={sim:+.3f}  euclid={dist:.2f}")

    # Weight >= 3 edges across all 17 sets
    print("\n" + "=" * 100)
    print("WEIGHT >= 3 'SUPER-RAILROADED' EDGES ACROSS ALL 17 SETS")
    print("=" * 100)
    for r in results:
        for e in r["edges"]:
            if e["weight"] >= 3:
                cs = [f"{c['name']}({c['cost']})" for c in e["champions"]]
                print(f"  {r['label']:<7} ({r['title']:<20}): {e['source']} -- {e['target']} (w={e['weight']}): {cs}")

    # Disconnected components across all 17 sets
    print("\n  Disconnected / Island Traits across all 17 sets:")
    for r in results:
        if r["isolated_traits"]:
            print(f"    {r['label']:<7}: {r['isolated_traits']}")

    # Trait-level clustering across ALL ~400 core traits
    trait_features = [
        "unit_count", "min_bp", "max_bp", "n_tiers", "emblem_gap",
        "mean_cost", "std_cost", "pct_low_cost", "pct_high_cost",
        "norm_degree", "double_edge_ratio", "local_clustering",
        "betweenness", "avg_neighbor_size_ratio",
    ]
    trait_rows = []
    for r in results:
        for tname, tp in r["trait_profiles"].items():
            trait_rows.append({"set": r["label"], "num": r["number"], "trait": tname, "vec": [tp[f] for f in trait_features], "profile": tp})

    t_z, _, _ = z_standardize([row["vec"] for row in trait_rows])
    K = 6
    assign, centers, _ = kmeans(t_z, K)
    print("\n" + "=" * 100)
    print(f"DISCOVERED TRAIT ARCHETYPES (k={K} over {len(trait_rows)} core traits across {len(results)} sets)")
    print("=" * 100)
    clusters = []
    for ci in range(K):
        idxs = [i for i, a in enumerate(assign) if a == ci]
        members = [trait_rows[i] for i in idxs]
        means = {f: sum(m["profile"][f] for m in members) / len(members) for f in trait_features}
        exemplars = sorted(idxs, key=lambda i: euclid(t_z[i], centers[ci]))[:7]
        ex_str = ", ".join(
            f"{trait_rows[i]['set']} {trait_rows[i]['trait']}({trait_rows[i]['profile']['unit_count']}u,{'/'.join(map(str, trait_rows[i]['profile']['breakpoints']))})"
            for i in exemplars
        )
        clusters.append((ci, len(members), means, ex_str))
    clusters.sort(key=lambda x: -x[2]["unit_count"])
    for ci, cnt, m, ex_str in clusters:
        print(
            f"\n  Cluster {ci} (n={cnt:3}): units={m['unit_count']:.1f}, bp={m['min_bp']:.1f}->{m['max_bp']:.1f} (gap={m['emblem_gap']:.1f}), "
            f"cost={m['mean_cost']:.2f} (lo={m['pct_low_cost']*100:.0f}%, hi={m['pct_high_cost']*100:.0f}%), "
            f"deg={m['norm_degree']:.2f}, clust={m['local_clustering']:.2f}, bc={m['betweenness']:.3f}, 2+e={m['double_edge_ratio']*100:.0f}%"
        )
        print(f"    Exemplars: {ex_str}")

    # Iconic Trait Twins across 17 sets
    print("\n" + "=" * 100)
    print("ICONIC CROSS-SET 'TRAIT TWINS' ACROSS ALL 17 SETS (Pure Structure)")
    print("=" * 100)
    queries = [
        ("Set 1", "Noble"),
        ("Set 4", "Fortune"),
        ("Set 10", "Jazz"),
        ("Set 10", "Heartsteel"),
        ("Set 10", "K/DA"),
        ("Set 13", "Chem-Baron"),
        ("Set 14", "Street Demon"),
        ("Set 18", "Riftbeast"),
    ]
    for q_set, q_trait in queries:
        q_idx = next((i for i, r in enumerate(trait_rows) if r["set"] == q_set and r["trait"] == q_trait), None)
        if q_idx is None:
            continue
        qp = trait_rows[q_idx]["profile"]
        sims = sorted(
            [(cosine_sim(t_z[q_idx], t_z[j]), j) for j, row in enumerate(trait_rows) if row["set"] != q_set],
            key=lambda x: -x[0]
        )
        top5 = [
            f"{trait_rows[j]['set']} {trait_rows[j]['trait']}({sim:.2f}; {trait_rows[j]['profile']['unit_count']}u,{'/'.join(map(str, trait_rows[j]['profile']['breakpoints']))},c={trait_rows[j]['profile']['mean_cost']:.1f})"
            for sim, j in sims[:5]
        ]
        print(f"  {q_set} {q_trait} ({qp['unit_count']}u, {'/'.join(map(str, qp['breakpoints']))}, c={qp['mean_cost']:.1f}):")
        print("    -> " + " | ".join(top5))

    # Save complete export for Phase 2!
    os.makedirs("/home/antigravity/tft_analysis", exist_ok=True)
    export = {
        "sets": results,
        "pca": {
            "features": set_features,
            "variance_explained": var_exp,
            "pc1_loadings": dict(zip(set_features, pc1)),
            "pc2_loadings": dict(zip(set_features, pc2)),
            "coords": {r["label"]: {"x": x, "y": y, "archetype": set_assign[i]} for i, (r, (x, y)) in enumerate(zip(results, pca_coords))},
        },
        "set_similarity": [{"a": a, "b": b, "cosine": sim, "euclidean": dist} for sim, dist, a, b in sim_pairs],
        "trait_archetypes": {
            "k": K,
            "features": trait_features,
            "assignments": [
                {"set": row["set"], "num": row["num"], "trait": row["trait"], "cluster": assign[i]}
                for i, row in enumerate(trait_rows)
            ],
        },
    }
    with open("/home/antigravity/tft_analysis/analysis_results.json", "w") as f:
        json.dump(export, f, indent=2)
    print("\nSaved 17-set analysis to /home/antigravity/tft_analysis/analysis_results.json")


if __name__ == "__main__":
    main()
