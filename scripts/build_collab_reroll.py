#!/usr/bin/env python3
"""
TFT Set 19 (Prismatic Tour) Collab 1/2/3-Cost Reroll Comp Builder
Uses the 40 preset Set 19 Collab champion combinations and all_19_sets_clean.json
to solve optimal 1/2/3-cost reroll boards grouped by:
  - 3 Collab (Level 6 pure 1-3g reroll boards + Level 7 cap)
  - 5 Collab (Level 7 boards: Pure 1-3g 5-Collab vs. Lv7 4g-Anchor 5-Collab)

Respects Set 19 Unlock conditions, frontline/carry balance, and trait-web bridging.
"""

import json
import os
from collections import Counter
from itertools import combinations

# All 40 preset Set 19 Collab combinations (Sona 7g always has Collab at Lv 10, excluded from 1-3g reroll)
COLLAB_GROUPS = [
    (1,  ["Taric", "Camille", "Ezreal", "Senna", "Tibbers", "Dr. Mundo"]),
    (2,  ["Gnar", "Camille", "Nasus", "Yuumi", "Shyvana"]),
    (3,  ["Kennen", "Sett", "Karthus", "Bard", "Evelynn", "Twisted Fate"]),
    (4,  ["Lillia", "Karthus", "Camille", "Braum", "Aurora"]),
    (5,  ["Taric", "Kayn", "Renata Glasc", "Bard", "Shyvana"]),
    (6,  ["Gnar", "Kennen", "Gragas", "Amumu", "Aurora"]),
    (7,  ["Kayn", "Varus", "Karthus", "Illaoi", "Tibbers", "Graves"]),
    (8,  ["Elise", "Kayn", "Karthus", "Malzahar", "Jhin"]),
    (9,  ["Sett", "Yunara", "Qiyana", "Braum", "Xayah"]),
    (10, ["Kennen", "Gnar", "Ezreal", "Renata Glasc", "Evelynn", "Locke"]),
    (11, ["Kayn", "Yunara", "Nasus", "Senna", "Evelynn", "Nunu & Willump"]),
    (12, ["Gnar", "Yunara", "Gragas", "Qiyana", "Syndra", "Vladimir"]),
    (13, ["Varus", "Zoe", "Nasus", "Bard", "Draven"]),
    (14, ["Elise", "Gnar", "Gragas", "Qiyana", "Ezreal", "Jinx"]),
    (15, ["Katarina", "Lux", "Renekton", "K'Sante", "Evelynn", "Rell"]),
    (16, ["Lillia", "Illaoi", "Renata Glasc", "Briar", "Mel"]),
    (17, ["Katarina", "Zoe", "Gragas", "Malzahar", "Garen"]),
    (18, ["Lillia", "Sett", "Renata Glasc", "Draven", "Jinx", "Vi"]),
    (19, ["Lillia", "Ezreal", "Renekton", "Malzahar", "Jinx", "Zeri"]),
    (20, ["Katarina", "Yunara", "Renekton", "Draven", "Ahri"]),
    (21, ["Katarina", "Taric", "Karthus", "Galio", "Xayah"]),
    (22, ["Sett", "Zoe", "Renata Glasc", "Senna", "Tibbers", "Rell"]),
    (23, ["Yunara", "Zoe", "Illaoi", "K'Sante", "Jhin"]),
    (24, ["Varus", "Lux", "Renekton", "Braum", "Garen"]),
    (25, ["Sett", "Gragas", "Karthus", "Briar", "Yuumi"]),
    (26, ["Lillia", "Lux", "Qiyana", "Bard", "Yorick"]),
    (27, ["Elise", "Gragas", "Renata Glasc", "Draven", "Graves"]),
    (28, ["Gnar", "Taric", "Illaoi", "Malzahar", "Ahri"]),
    (29, ["Katarina", "Varus", "Illaoi", "Senna", "Tibbers", "Twisted Fate"]),
    (30, ["Elise", "Zoe", "Nasus", "Braum", "Yone"]),
    (31, ["Taric", "Varus", "Qiyana", "Briar", "Vayne", "Miss Fortune"]),
    (32, ["Lillia", "Yunara", "Ezreal", "Galio", "Garen"]),
    (33, ["Gnar", "Gragas", "Renekton", "K'Sante", "Mel"]),
    (34, ["Kennen", "Karthus", "Renekton", "Draven", "Yone"]),
    (35, ["Sett", "Varus", "Nasus", "Malzahar", "Aurora"]),
    (36, ["Kennen", "Zoe", "Lux", "Galio", "Evelynn", "Dr. Mundo"]),
    (37, ["Katarina", "Lillia", "Karthus", "Syndra", "Jinx", "Nunu & Willump"]),
    (38, ["Kayn", "Renata Glasc", "Renekton", "Braum", "Evelynn", "Dr. Mundo"]),
    (39, ["Zoe", "Camille", "Illaoi", "Bard", "Xayah"]),
    (40, ["Elise", "Karthus", "Qiyana", "K'Sante", "Ahri"]),
]

# Set 19 unlock conditions for champions relevant to 1/2/3g reroll (and 4g 5-Collab anchors)
UNLOCK_NOTES = {
    "Kobuko":    "2* Ziggs w/ 1 item",
    "Ashe":      "Beach Pop unit w/ 2 items",
    "Lulu":      "Hyperpop casts 10x",
    "Samira":    "Classical/Renegade/Trickshot w/ 2 items",
    "Seraphine": "Reroll 4x before Stage 2 carousel",
    "Tristana":  "5 kills w/ Hyperpop active",
    "Evelynn":   "3 unique K/DA or Renegade",
    "Tibbers":   "2* Annie w/ 1 item",
    "Jinx":      "Lv 7 + Ionic Spark/Hitmaker w/ 3 items",
    "Vayne":     "Lv 7 + 5 unique star levels of Rock/Trickshot",
    "Alune":     "Lv 7 + 4 unique Heartsteel/Prodigy",
    "Kayle":     "Lv 7 + 4 unique Pentakill/Swiftstriker",
    "Yasuo":     "Lv 7 + 7 unique star levels of True Damage/Slayer",
    "Zac":       "Lv 7 + 5 unique Beach Pop/Juggernaut",
    "Thresh":    "275s Captivated by Classical",
    "Wukong":    "25k ally dmg w/ Xayah",
    "Alistar":   "Lv 7 + Chain Vest on Caster/Marksman",
}

FRONTLINE_TRAITS = {"Bodyguard", "Frontman", "Juggernaut"}
FRONTLINE_UNITS = {
    "Elise", "Kennen", "Kobuko", "Lillia", "Olaf", "Sett", "Taric", "Neeko",
    "Annie", "Gragas", "Illaoi", "Jax", "Nasus", "Renekton",
    "Amumu", "Braum", "Briar", "Ekko", "Galio", "K'Sante", "Swain", "Tibbers", "Viego",
    "Garen", "Leona", "Shyvana", "Thresh", "Wukong", "Yorick", "Zac", "Alistar",
}
CARRY_UNITS = {
    # 1-cost carries
    "Gnar", "Katarina", "Kayn", "Varus", "Yunara", "Ziggs", "Zoe",
    # 2-cost carries
    "Annie", "Ashe", "Camille", "Ezreal", "Karthus", "Lucian", "Lux", "Qiyana",
    "Renata Glasc", "Samira", "Tristana",
    # 3-cost carries
    "Bard", "Briar", "Draven", "Evelynn", "Kai'Sa", "Malzahar", "Senna", "Swain",
    "Syndra", "Viego",
    # 4-cost carries (for 5-Collab Lv7 anchor boards)
    "Ahri", "Aurora", "Graves", "Jhin", "Jinx", "Mel", "Vayne", "Xayah", "Yone", "Yuumi", "Locke",
}
# Dedicated damage traits (buffing carry output)
OFFENSIVE_TRAITS = {
    "Arcanist", "Choreographer", "Classical", "Encore", "Hitmaker", "Hyperpop",
    "Illbeats", "Ionic Spark", "Jazz", "K/DA", "Pentakill", "Prodigy",
    "Renegade", "Rock", "Slayer", "Swiftstriker", "Trickshot", "True Damage",
    "Beach Pop", "Heartsteel", "Gu Feng", "R&B",
}


def load_set19():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    path = os.path.join(root, "data", "processed", "all_19_sets_clean.json")
    data = json.load(open(path))
    s19 = [s for s in data["sets"] if s["number"] == 19][0]
    cmap = {c["name"]: c for c in s19["champions"]}
    tmap = s19["all_traits"]
    singletons = set(s19["singletons"])
    return cmap, tmap, singletons


def active_traits_for_board(board, collab_set, cmap, tmap, singletons):
    """Return active traits dict {trait: (count, active_bp)} and dead trait counts."""
    tc = Counter()
    for name in board:
        for t in cmap[name]["traits"]:
            tc[t] += 1
    c_cnt = sum(1 for name in board if name in collab_set)
    if c_cnt >= 5:
        collab_bp = 5
    elif c_cnt >= 3:
        collab_bp = 3
    else:
        collab_bp = 0

    active = {}
    dead_slots = 0
    if collab_bp:
        active["Collab"] = (c_cnt, collab_bp)
    for t, cnt in tc.items():
        if t in singletons:
            active[t] = (cnt, 1)
            continue
        bps = tmap[t]["breakpoints"]
        hit = [b for b in bps if cnt >= b]
        if hit:
            active[t] = (cnt, max(hit))
        else:
            dead_slots += cnt
    return active, tc, dead_slots


def unlock_valid_flex(unit, board_set, tc, cmap):
    """Ensure flex additions respect Set 19 low-cost unlock rules cleanly."""
    if unit == "Seraphine":
        return False
    if unit == "Kobuko":
        return "Ziggs" in board_set
    if unit in ("Lulu", "Tristana"):
        return ("Ziggs" in board_set) and ("Kobuko" in board_set)
    if unit == "Ashe":
        # Needs any Beach Pop unit holding 2 items (satisfied if another Beach Pop exists or Ashe herself isn't sole)
        return tc["Beach Pop"] >= 2
    if unit == "Samira":
        # Needs any Classical, Renegade, or Trickshot unit holding 2 items (excluding Samira alone)
        others = [u for u in board_set if u != "Samira"]
        return any(t in ("Classical", "Renegade", "Trickshot") for u in others for t in cmap[u]["traits"])
    if unit == "Tibbers":
        return "Annie" in board_set
    if unit == "Evelynn":
        others = [u for u in board_set if u != "Evelynn"]
        kda_cnt = sum(1 for u in others if "K/DA" in cmap[u]["traits"])
        ren_cnt = sum(1 for u in others if "Renegade" in cmap[u]["traits"])
        return (kda_cnt >= 2) or (ren_cnt >= 2)
    return True


def score_board(board, collab_core, collab_set, cmap, tmap, singletons, mode="3collab"):
    board_set = set(board)
    active, tc, dead_slots = active_traits_for_board(board, collab_set, cmap, tmap, singletons)

    # Strict unlock validation for all flex (non-Collab) units
    for u in board:
        if u not in collab_core:
            if not unlock_valid_flex(u, board_set, tc, cmap):
                return None

    # Special rule: if Tibbers is in the Collab core, require Annie so Tibbers is actually unlocked!
    if "Tibbers" in collab_core and "Annie" not in board_set:
        return None

    # Frontline & carry sanity checks
    n_front = sum(1 for u in board if u in FRONTLINE_UNITS)
    n_carry = sum(1 for u in board if u in CARRY_UNITS)
    if n_front < 2 or n_carry < 1:
        return None

    has_front_trait = any(t in active for t in FRONTLINE_TRAITS)
    if not has_front_trait and mode == "3collab":
        return None

    score = 0.0
    # 1. Trait activation score
    non_unique_active = 0
    for t, (cnt, bp) in active.items():
        if t == "Collab":
            continue
        if t in singletons:
            score += 2.5
            continue
        if t in ("Heartsteel", "R&B") and bp == 1:
            # 1-piece Heartsteel/R&B is nice bonus, not equal to a full 2/3-piece synergy
            score += 3.5
            continue
        non_unique_active += 1
        score += 12.0
        # Reward hitting deeper breakpoints (3-piece bands or 4+ breakpoints)
        bps = tmap[t]["breakpoints"]
        tier_idx = bps.index(bp)
        if bp >= 3:
            score += 4.5
        if tier_idx >= 1:
            score += 5.0 * tier_idx
        if t in FRONTLINE_TRAITS:
            score += 4.0

    # Extra frontline check for 5-collab
    if has_front_trait:
        score += 5.0
    if n_front >= 3:
        score += 3.0

    # 2. Collab carry synergy: Collab units get AD/AP + free copies, so activating traits on Collab carries is huge!
    collab_carries = [u for u in collab_core if u in CARRY_UNITS]
    best_carry_bonus = 0.0
    primary_carry = None
    for u in collab_carries:
        u_active = [t for t in cmap[u]["traits"] if t in active and not (t in ("Heartsteel", "R&B") and active[t][1] == 1)]
        # Prefer 2g/3g Collab carries (or 1g with both traits active)
        cb = len(u_active) * 5.0 + (2.0 if cmap[u]["cost"] in (2, 3) else 1.0)
        if len(u_active) == len(cmap[u]["traits"]):
            cb += 3.5
        if cb > best_carry_bonus:
            best_carry_bonus = cb
            primary_carry = u

    # Fallback if no Collab unit is a carry (rare, e.g. 3 tanks): check non-Collab low-cost carry
    if primary_carry is None:
        for u in board:
            if u in CARRY_UNITS:
                u_active = [t for t in cmap[u]["traits"] if t in active]
                cb = len(u_active) * 3.0
                if cb > best_carry_bonus:
                    best_carry_bonus = cb
                    primary_carry = u
    score += best_carry_bonus

    # 3. Evelynn unlock bonus if Evelynn is in the Collab core and board satisfies K/DA or Renegade naturally
    if "Evelynn" in collab_core:
        kda_cnt = tc["K/DA"]
        ren_cnt = tc["Renegade"]
        if kda_cnt >= 3 or ren_cnt >= 3:
            score += 7.0
        elif kda_cnt >= 2 or ren_cnt >= 2:
            score += 2.0

    # 4. Reroll cost cohesion (co-rolling at Lv5 / Lv6 / Lv7)
    low_costs = [cmap[u]["cost"] for u in board if cmap[u]["cost"] <= 3]
    cost_hist = Counter(low_costs)
    max_same_tier = max(cost_hist.values()) if cost_hist else 0
    score += max_same_tier * 1.2

    # Prefer low-cost reroll shells without unnecessary unlock friction
    if mode == "3collab":
        unlock_in_core = sum(1 for u in collab_core if u in UNLOCK_NOTES)
        if unlock_in_core == 0:
            score += 3.5

    # 5. Penalize dead/unactivated trait slots for clean webs
    score -= dead_slots * 1.6

    # Slight penalty for over-stacked singletons/high avg cost
    avg_cost = sum(cmap[u]["cost"] for u in board) / len(board)
    score -= avg_cost * 0.6

    return {
        "score": round(score, 2),
        "board": sorted(board, key=lambda u: (cmap[u]["cost"], u)),
        "collab_core": sorted(collab_core, key=lambda u: (cmap[u]["cost"], u)),
        "flex_units": sorted([u for u in board if u not in collab_core], key=lambda u: (cmap[u]["cost"], u)),
        "active_traits": {t: {"count": v[0], "bp": v[1]} for t, v in sorted(active.items(), key=lambda x: (-x[1][1], x[0]))},
        "n_active_non_unique": non_unique_active + 1,  # +1 for Collab
        "dead_slots": dead_slots,
        "primary_carry": primary_carry,
        "avg_cost": round(avg_cost, 2),
    }


def determine_reroll_tier(res, cmap):
    """Classify comp as 1-Cost Reroll (Lv5), 2-Cost Reroll (Lv6), or 3-Cost Reroll (Lv7)."""
    carry = res["primary_carry"]
    core = res["collab_core"]
    max_core_cost = max(cmap[u]["cost"] for u in core)
    if max_core_cost >= 4:
        return "3-Cost / Lv7 Slow-Roll (+4g Anchor)"
    if carry and cmap[carry]["cost"] == 3:
        return "3-Cost Reroll (Lv7)"
    if carry and cmap[carry]["cost"] == 2:
        return "2-Cost Reroll (Lv6)"
    if carry and cmap[carry]["cost"] == 1:
        # Check if core also has a 2-cost tank/duo
        c_costs = [cmap[u]["cost"] for u in core]
        if 3 in c_costs:
            return "1/3-Cost Tempo Reroll (Lv5→7)"
        return "1-Cost Reroll (Lv5)"
    # Fallback by median core cost
    c_costs = sorted(cmap[u]["cost"] for u in core)
    med = c_costs[len(c_costs) // 2]
    return f"{med}-Cost Reroll (Lv{med + 4})"


def unlock_notes_for_board(board):
    return {u: UNLOCK_NOTES[u] for u in board if u in UNLOCK_NOTES}


def solve_best_3collab(idx, group, cmap, tmap, singletons, all_low_units):
    """Find best Level 6 (pure 1-3g) 3-Collab reroll comp, plus best per-tier highlight."""
    collab_set = set(group)
    low_collab = [u for u in group if cmap[u]["cost"] <= 3]

    best_overall = None
    best_by_cost = {}  # 1, 2, 3 -> best comp whose primary carry is that cost

    for core in combinations(low_collab, 3):
        core_set = set(core)
        core_traits = {t for u in core for t in cmap[u]["traits"]}

        # Candidate flex units: strictly 1-3g non-Collab units that share >=1 trait with core (or Annie if Tibbers)
        cands = []
        for u in all_low_units:
            if u in collab_set or u == "Seraphine":
                continue
            ut = set(cmap[u]["traits"])
            if (ut & core_traits) or (u == "Annie" and "Tibbers" in core_set):
                cands.append(u)

        # If Tibbers is in core, force Annie into flex and choose 2 other flex units
        if "Tibbers" in core_set:
            rem_cands = [u for u in cands if u != "Annie"]
            flex_iter = (("Annie", a, b) for a, b in combinations(rem_cands, 2))
        else:
            flex_iter = combinations(cands, 3)

        for flex in flex_iter:
            board = list(core) + list(flex)
            res = score_board(board, core_set, collab_set, cmap, tmap, singletons, mode="3collab")
            if res is None:
                continue
            if best_overall is None or res["score"] > best_overall["score"]:
                best_overall = res
            pc = res["primary_carry"]
            if pc and cmap[pc]["cost"] in (1, 2, 3):
                c = cmap[pc]["cost"]
                if c not in best_by_cost or res["score"] > best_by_cost[c]["score"]:
                    best_by_cost[c] = res

    if best_overall:
        best_overall["reroll_tier"] = determine_reroll_tier(best_overall, cmap)
        best_overall["unlocks"] = unlock_notes_for_board(best_overall["board"])
    for c, r in best_by_cost.items():
        r["reroll_tier"] = determine_reroll_tier(r, cmap)
        r["unlocks"] = unlock_notes_for_board(r["board"])
    return best_overall, best_by_cost


def solve_best_5collab(idx, group, cmap, tmap, singletons, all_low_units):
    """
    Build Level 7 (5 Collab + 2 low-cost 1-3g bridge units) reroll comp.
    - Pure 1-3g 5-Collab if >=5 units in group are <=3g (13 combinations!)
    - Lv7 4g-Anchor 5-Collab if 4 units are <=3g + a 4g unit (26 combinations)
    - Lv7/8 Dual-4g 5-Collab if 3 units are <=3g + two 4g units (#02)
    """
    collab_set = set(group)
    low_collab = [u for u in group if cmap[u]["cost"] <= 3]
    four_collab = [u for u in group if cmap[u]["cost"] == 4]

    if len(low_collab) >= 5:
        tier_class = "Pure 1/2/3-Cost 5-Collab (No 4-Cost Needed)"
        cores = list(combinations(low_collab, 5))
    elif len(low_collab) == 4 and len(four_collab) >= 1:
        tier_class = "Lv7 Reroll 5-Collab (4 Low-Cost + 1 Four-Cost Anchor)"
        cores = [tuple(low_collab + [f]) for f in four_collab]
    else:
        tier_class = "Lv7/8 Dual-4g 5-Collab (3 Low-Cost + 2 Four-Costs)"
        cores = [tuple(sorted(group, key=lambda u: cmap[u]["cost"])[:5])]

    best_overall = None
    for core in cores:
        core_set = set(core)
        core_traits = {t for u in core for t in cmap[u]["traits"]}

        # Candidate flex units: strictly 1-3g non-Collab units sharing >=1 trait with core (or Annie if Tibbers)
        cands = []
        for u in all_low_units:
            if u in collab_set or u == "Seraphine":
                continue
            ut = set(cmap[u]["traits"])
            if (ut & core_traits) or (u == "Annie" and "Tibbers" in core_set):
                cands.append(u)

        if "Tibbers" in core_set:
            rem_cands = [u for u in cands if u != "Annie"]
            flex_iter = (("Annie", a) for a in rem_cands)
        else:
            flex_iter = combinations(cands, 2)

        for flex in flex_iter:
            board = list(core) + list(flex)
            res = score_board(board, core_set, collab_set, cmap, tmap, singletons, mode="5collab")
            if res is None:
                continue
            if best_overall is None or res["score"] > best_overall["score"]:
                best_overall = res

    if best_overall:
        best_overall["five_collab_category"] = tier_class
        best_overall["reroll_tier"] = determine_reroll_tier(best_overall, cmap)
        best_overall["unlocks"] = unlock_notes_for_board(best_overall["board"])
    return best_overall


def fmt_traits(active_traits):
    parts = []
    for t, info in active_traits.items():
        if t == "Collab":
            parts.insert(0, f"{info['bp']} Collab")
        else:
            parts.append(f"{info['bp']} {t}")
    return ", ".join(parts)


def fmt_units(units, collab_core, cmap):
    out = []
    for u in units:
        c = cmap[u]["cost"]
        tag = "*" if u in collab_core else ""
        out.append(f"{u}{tag} ({c}g)")
    return ", ".join(out)


def main():
    cmap, tmap, singletons = load_set19()
    all_low_units = sorted([c["name"] for c in cmap.values() if c["cost"] <= 3])

    out_data = {"groups": [], "summary": {}}

    for idx, grp in COLLAB_GROUPS:
        best3, best3_by_cost = solve_best_3collab(idx, grp, cmap, tmap, singletons, all_low_units)
        best5 = solve_best_5collab(idx, grp, cmap, tmap, singletons, all_low_units)
        low_u = [u for u in grp if cmap[u]["cost"] <= 3]
        out_data["groups"].append({
            "id": idx,
            "collab_units": [{"name": u, "cost": cmap[u]["cost"], "traits": cmap[u]["traits"]} for u in grp],
            "n_total": len(grp),
            "n_low_cost": len(low_u),
            "pure_low_5collab": len(low_u) >= 5,
            "best_3collab": best3,
            "best_3collab_by_carry_cost": {str(k): v for k, v in best3_by_cost.items()},
            "best_5collab": best5,
        })

    # Rank and print summary
    pure5 = [g for g in out_data["groups"] if g["pure_low_5collab"]]
    anchor5 = [g for g in out_data["groups"] if not g["pure_low_5collab"] and g["n_low_cost"] == 4]
    dual4_5 = [g for g in out_data["groups"] if g["n_low_cost"] == 3]

    out_data["summary"] = {
        "total_groups": len(out_data["groups"]),
        "pure_123g_5collab_count": len(pure5),
        "lv7_4g_anchor_5collab_count": len(anchor5),
        "dual_4g_5collab_count": len(dual4_5),
    }

    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out_json = os.path.join(root, "data", "processed", "collab_reroll_comps.json")
    with open(out_json, "w") as f:
        json.dump(out_data, f, indent=2)

    print(f"Saved {out_json}")
    print("\n=== TOP 10 3-COLLAB REROLL COMPS (Lv 6 Pure 1/2/3-Cost) ===")
    top3 = sorted(out_data["groups"], key=lambda g: g["best_3collab"]["score"], reverse=True)[:10]
    for g in top3:
        r = g["best_3collab"]
        print(f"#{g['id']:02d} [Score {r['score']:>5.1f} | {r['reroll_tier']}] Carry: {r['primary_carry']}({cmap[r['primary_carry']]['cost']}g)")
        print(f"    Board (6): {fmt_units(r['board'], set(r['collab_core']), cmap)}")
        print(f"    Traits ({r['n_active_non_unique']}): {fmt_traits(r['active_traits'])}  [dead={r['dead_slots']}]")
        if r["unlocks"]:
            print(f"    Unlocks: {r['unlocks']}")

    print("\n=== ALL 13 PURE 1/2/3-COST 5-COLLAB COMPS (Lv 7, Zero 4-Costs) ===")
    for g in sorted(pure5, key=lambda g: g["best_5collab"]["score"], reverse=True):
        r = g["best_5collab"]
        print(f"#{g['id']:02d} [Score {r['score']:>5.1f}] Carry: {r['primary_carry']}({cmap[r['primary_carry']]['cost']}g)")
        print(f"    Board (7): {fmt_units(r['board'], set(r['collab_core']), cmap)}")
        print(f"    Traits ({r['n_active_non_unique']}): {fmt_traits(r['active_traits'])}  [dead={r['dead_slots']}]")
        if r["unlocks"]:
            print(f"    Unlocks: {r['unlocks']}")

    print("\n=== TOP 10 Lv7 4g-ANCHOR 5-COLLAB COMPS (Lv 7, 4 Low-Cost + 1 4g) ===")
    for g in sorted(anchor5, key=lambda g: g["best_5collab"]["score"], reverse=True)[:10]:
        r = g["best_5collab"]
        print(f"#{g['id']:02d} [Score {r['score']:>5.1f}] Carry: {r['primary_carry']}({cmap[r['primary_carry']]['cost']}g)")
        print(f"    Board (7): {fmt_units(r['board'], set(r['collab_core']), cmap)}")
        print(f"    Traits ({r['n_active_non_unique']}): {fmt_traits(r['active_traits'])}  [dead={r['dead_slots']}]")
        if r["unlocks"]:
            print(f"    Unlocks: {r['unlocks']}")

    # Check if any group failed to solve
    missing3 = [g["id"] for g in out_data["groups"] if g["best_3collab"] is None]
    missing5 = [g["id"] for g in out_data["groups"] if g["best_5collab"] is None]
    print(f"\nUnsolved 3-Collab: {missing3}, Unsolved 5-Collab: {missing5}")


if __name__ == "__main__":
    main()
