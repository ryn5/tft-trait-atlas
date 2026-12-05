#!/usr/bin/env python3
"""
TFT Cross-Set Meta Blueprint Extraction & Set 19 Comp Inference Engine
----------------------------------------------------------------------
1. Loads 30 verified historical S/A-tier meta comps across Sets 6, 10, 11, 13, 14, 15, 16, and 18.
2. Encodes every historical comp into a Set-Agnostic 14-D Structural Blueprint using
   all_19_sets_clean.json and analysis_results.json (6 trait archetypes + graph metrics + cost curve).
3. Computes empirical meta invariants across 6 Universal TFT Meta Families.
4. Projects each family's blueprint onto Set 19 (Prismatic Tour) via multi-start local search
   with strict Set 19 Unlock feasibility, frontline/carry balance, and Jaccard diversification.
5. Outputs set19_inferred_meta.json and set19_meta_inference_report.md.
"""

import json
import math
import os
import random
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "data", "processed")

# ---------------------------------------------------------------------------
# 1. VERIFIED HISTORICAL META COMPS CORPUS (Sets 6, 10, 11, 13, 14, 15, 16, 18)
#    All champion names verified against all_19_sets_clean.json
# ---------------------------------------------------------------------------
HISTORICAL_COMPS = [
    # Family A: 1/2-Cost Trait-Dense Reroll (Lv 6-7)
    {"family": "A_LowCost_Reroll", "set": 6,  "name": "Yordle Arcanist Reroll",
     "champs": ["Ziggs", "Poppy", "Lulu", "Tristana", "Vex", "Swain", "Malzahar"]},
    {"family": "A_LowCost_Reroll", "set": 10, "name": "Emo Annie Spellweaver",
     "champs": ["Annie", "Kennen", "Lillia", "Amumu", "Ekko", "Neeko", "Vex"]},
    {"family": "A_LowCost_Reroll", "set": 11, "name": "Ghostly Senna Reroll",
     "champs": ["Caitlyn", "Aatrox", "Senna", "Shen", "Illaoi", "Kayn", "Morgana"]},
    {"family": "A_LowCost_Reroll", "set": 13, "name": "Family Pit Fighter Reroll",
     "champs": ["Violet", "Powder", "Darius", "Draven", "Vander", "Gangplank", "Vi"]},
    {"family": "A_LowCost_Reroll", "set": 14, "name": "Vayne Slayer Vanguard",
     "champs": ["Skarner", "Rhaast", "Vayne", "Jarvan IV", "Senna", "Leona", "Zed"]},

    # Family B: 3-Cost Mid-Game Engine Reroll (Lv 7)
    {"family": "B_3Cost_Reroll", "set": 10, "name": "Country Executioner Samira",
     "champs": ["Tahm Kench", "Katarina", "Amumu", "Samira", "Sett", "Urgot", "Vex"]},
    {"family": "B_3Cost_Reroll", "set": 10, "name": "Jazz Miss Fortune / Bard",
     "champs": ["Kennen", "Lillia", "Bard", "Kai'Sa", "Ekko", "Miss Fortune", "Neeko"]},
    {"family": "B_3Cost_Reroll", "set": 11, "name": "Mythic Bard / Tahm Kench",
     "champs": ["Cho'Gath", "Neeko", "Bard", "Soraka", "Tahm Kench", "Zoe", "Nautilus"]},
    {"family": "B_3Cost_Reroll", "set": 13, "name": "Watcher Kog'Maw / Scar",
     "champs": ["Amumu", "Darius", "Vander", "Vladimir", "Zeri", "Kog'Maw", "Scar"]},
    {"family": "B_3Cost_Reroll", "set": 14, "name": "Street Demon Rengar / Jinx",
     "champs": ["Dr. Mundo", "Zyra", "Ekko", "Jinx", "Rengar", "Brand", "Neeko"]},

    # Family C: Deep Band Vertical + Backbone (Lv 8)
    {"family": "C_Deep_Vertical", "set": 6,  "name": "Chemtech Bruiser Urgot",
     "champs": ["Singed", "Vi", "Warwick", "Lissandra", "Zac", "Dr. Mundo", "Urgot", "Jinx"]},
    {"family": "C_Deep_Vertical", "set": 10, "name": "K/DA Spellweaver Ahri",
     "champs": ["Evelynn", "Lillia", "Kai'Sa", "Seraphine", "Ekko", "Neeko", "Ahri", "Akali"]},
    {"family": "C_Deep_Vertical", "set": 10, "name": "Pentakill Karthus / Akali",
     "champs": ["Gnar", "Kayle", "Mordekaiser", "Vex", "Akali", "Karthus", "Viego", "Yorick"]},
    {"family": "C_Deep_Vertical", "set": 13, "name": "Rebel Sentinel Zoe / Jinx",
     "champs": ["Irelia", "Vex", "Akali", "Sett", "Ezreal", "Illaoi", "Zoe", "Jinx"]},
    {"family": "C_Deep_Vertical", "set": 14, "name": "Anima Squad Vanguard",
     "champs": ["Seraphine", "Sylas", "Illaoi", "Vayne", "Yuumi", "Leona", "Xayah", "Aurora"]},
    {"family": "C_Deep_Vertical", "set": 15, "name": "Star Guardian Prodigy",
     "champs": ["Rell", "Syndra", "Xayah", "Ahri", "Neeko", "Jinx", "Poppy", "Seraphine"]},
    {"family": "C_Deep_Vertical", "set": 16, "name": "Ionia Slayer / Quickstriker",
     "champs": ["Jhin", "Shen", "Xin Zhao", "Yasuo", "Ahri", "Kennen", "Wukong", "Yone"]},
    {"family": "C_Deep_Vertical", "set": 18, "name": "Blossom Spellweaver Ahri",
     "champs": ["Karma", "Yorick", "Yunara", "Master Yi", "Ahri", "Sett", "Alune", "Ashe"]},

    # Family D: 4-Cost Duo-Carry Flex Web (Lv 8)
    {"family": "D_4Cost_Flex", "set": 6,  "name": "Sniper Clockwork Jhin",
     "champs": ["Camille", "Zilean", "Miss Fortune", "Taric", "Braum", "Janna", "Jhin", "Orianna"]},
    {"family": "D_4Cost_Flex", "set": 11, "name": "Fated Dryad Syndra",
     "champs": ["Ahri", "Gnar", "Kindred", "Aphelios", "Thresh", "Ornn", "Syndra", "Sett"]},
    {"family": "D_4Cost_Flex", "set": 11, "name": "Porcelain Warden Ashe",
     "champs": ["Lux", "Amumu", "Illaoi", "Annie", "Ashe", "Nautilus", "Lissandra", "Sett"]},
    {"family": "D_4Cost_Flex", "set": 13, "name": "Black Rose Visionary Heimer",
     "champs": ["Morgana", "Vladimir", "Cassiopeia", "Swain", "Elise", "Garen", "Heimerdinger", "LeBlanc"]},
    {"family": "D_4Cost_Flex", "set": 14, "name": "Vanguard Marksman Aphelios/Xayah",
     "champs": ["Sylas", "Jhin", "Braum", "Jarvan IV", "Aphelios", "Leona", "Xayah", "Aurora"]},
    {"family": "D_4Cost_Flex", "set": 16, "name": "Bilgewater Warden / Gunslinger",
     "champs": ["Graves", "Twisted Fate", "Gangplank", "Nautilus", "Braum", "Fizz", "Miss Fortune", "Tahm Kench"]},

    # Family E: Wide Multi-Trait Splash Soup / "Bronze for Life" (Lv 8)
    {"family": "E_Wide_Splash_Flex", "set": 6,  "name": "Innovator Scrap Clockwork Flex",
     "champs": ["Ezreal", "Singed", "Zilean", "Ekko", "Heimerdinger", "Seraphine", "Janna", "Jayce"]},
    {"family": "E_Wide_Splash_Flex", "set": 10, "name": "Jazz True Damage Flex",
     "champs": ["Kennen", "Lillia", "Bard", "Ekko", "Neeko", "Ahri", "Miss Fortune", "Lucian"]},
    {"family": "E_Wide_Splash_Flex", "set": 13, "name": "Emissary Corki / Scrap Flex",
     "champs": ["Tristana", "Nami", "Gangplank", "Swain", "Ambessa", "Corki", "Garen", "Rumble"]},
    {"family": "E_Wide_Splash_Flex", "set": 14, "name": "Cyberboss / Street Flex Soup",
     "champs": ["Ekko", "Illaoi", "Gragas", "Brand", "Neeko", "Ziggs", "Kobuko", "Viego"]},

    # Family F: Fast-9 High-Cost Splash / Legendary Cap (Lv 9)
    {"family": "F_Fast9_Cap", "set": 6,  "name": "Socialite Legendary Kai'Sa",
     "champs": ["Taric", "Braum", "Janna", "Orianna", "Seraphine", "Galio", "Jayce", "Kai'Sa", "Yuumi"]},
    {"family": "F_Fast9_Cap", "set": 11, "name": "Dragonlord Sage 5-Cost Cap",
     "champs": ["Janna", "Diana", "Lee Sin", "Morgana", "Azir", "Irelia", "Rakan", "Udyr", "Wukong"]},
    {"family": "F_Fast9_Cap", "set": 14, "name": "Fast-9 Cyberboss / Dynamo Cap",
     "champs": ["Poppy", "Veigar", "Miss Fortune", "Ziggs", "Aurora", "Garen", "Kobuko", "Viego", "Zac"]},
]

FAMILY_META = {
    "A_LowCost_Reroll": {
        "title": "1/2-Cost Trait-Dense Reroll (Lv 6–7)",
        "target_level": 7,
        "allowed_costs": {1, 2, 3},
        "max_4g": 1,
        "max_5g": 0,
        "min_low_12": 3,
        "min_depth": 3,
        "desc": "Hyper-efficient low-cost reroll shells activating 5–6 synergies around 1g/2g carries & 3-trait glue.",
    },
    "B_3Cost_Reroll": {
        "title": "3-Cost Mid-Game Engine Reroll (Lv 7)",
        "target_level": 7,
        "allowed_costs": {1, 2, 3, 4},
        "max_4g": 1,
        "max_5g": 0,
        "min_3g": 3,
        "min_depth": 3,
        "desc": "Level 7 slow-roll engines anchored by 2–3 three-cost carries/tanks with tight 2/3-piece web bridges.",
    },
    "C_Deep_Vertical": {
        "title": "Deep Band Vertical + Backbone (Lv 8)",
        "target_level": 8,
        "allowed_costs": {1, 2, 3, 4, 5},
        "min_depth": 5,
        "min_4plus": 2,
        "max_5g": 2,
        "desc": "Classic 5/6/7-piece Band or Class vertical backed by a 2/4 frontline backbone and a 4g/5g capstone.",
    },
    "D_4Cost_Flex": {
        "title": "4-Cost Duo-Carry Flex Web (Lv 8)",
        "target_level": 8,
        "allowed_costs": {1, 2, 3, 4, 5},
        "min_4g": 3,
        "max_5g": 2,
        "max_depth": 4,
        "desc": "Mid-depth (2/3/4 breakpoint) Lv 8 flex webs built around 3–4 four-cost anchors and high trait efficiency.",
    },
    "E_Wide_Splash_Flex": {
        "title": "Wide Multi-Trait Splash Soup / Bronze-for-Life (Lv 8)",
        "target_level": 8,
        "allowed_costs": {1, 2, 3, 4, 5},
        "min_active": 6,
        "max_depth": 4,
        "max_5g": 2,
        "desc": "Maximum simultaneous active traits (6–8+ synergies) wired through 3-trait glue units for Jazz/Bronze-for-Life.",
    },
    "F_Fast9_Cap": {
        "title": "Fast-9 Legendary Cap & Smeech 9-Trait Shell (Lv 9)",
        "target_level": 9,
        "allowed_costs": {1, 2, 3, 4, 5, 7},
        "min_4plus": 4,
        "min_5plus": 2,
        "desc": "High-cost Lv 9 cap boards layering 4/5/7-cost splashes (Gu Feng, R&B, Manager, and Smeech 9-trait unlock).",
    },
}

# Set 19 Domain Tags (Frontline, Carries, Unlock Rules)
S19_FRONTLINE_TRAITS = {"Bodyguard", "Frontman", "Juggernaut"}
S19_FRONTLINE_UNITS = {
    "Elise", "Kennen", "Kobuko", "Lillia", "Olaf", "Sett", "Taric", "Neeko",
    "Annie", "Gragas", "Illaoi", "Jax", "Nasus", "Renekton",
    "Amumu", "Braum", "Briar", "Ekko", "Galio", "K'Sante", "Swain", "Tibbers", "Viego",
    "Alistar", "Garen", "Leona", "Shyvana", "Thresh", "Wukong", "Yorick", "Zac",
    "Dr. Mundo", "Mordekaiser", "Nunu & Willump", "Rell", "Vi", "Lee Sin",
    "Baron Nashor", "Rakan",
}
S19_CARRY_UNITS = {
    "Gnar", "Katarina", "Kayn", "Varus", "Yunara", "Ziggs", "Zoe",
    "Annie", "Ashe", "Camille", "Ezreal", "Karthus", "Lucian", "Lux", "Qiyana", "Renata Glasc", "Samira", "Tristana",
    "Bard", "Briar", "Draven", "Evelynn", "Kai'Sa", "Malzahar", "Senna", "Swain", "Syndra", "Viego",
    "Ahri", "Alune", "Aurora", "Graves", "Jhin", "Jinx", "Kayle", "Locke", "Mel", "Vayne", "Xayah", "Yasuo", "Yone", "Yuumi",
    "Akali", "Aphelios", "Gwen", "Miss Fortune", "Pyke", "Taliyah", "Teemo", "Twisted Fate", "Vladimir", "Zeri",
    "Baron Nashor", "Rakan", "Smeech",
}

S19_UNLOCK_NOTES = {
    "Kobuko": "2* Ziggs w/ 1 item",
    "Ashe": "Beach Pop w/ 2 items",
    "Lulu": "Hyperpop casts 10x",
    "Samira": "Classical/Renegade/Trickshot w/ 2 items",
    "Seraphine": "Reroll 4x before Stage 2 carousel",
    "Tristana": "5 kills w/ Hyperpop",
    "Evelynn": "3 unique K/DA or Renegade",
    "Tibbers": "2* Annie w/ 1 item",
    "Alistar": "Lv7 + Chain Vest on Caster/Marksman",
    "Alune": "Lv7 + 4 unique Heartsteel/Prodigy",
    "Jinx": "Lv7 + Ionic Spark/Hitmaker w/ 3 items",
    "Kayle": "Lv7 + 4 unique Pentakill/Swiftstriker",
    "Thresh": "275s Captivated by Classical",
    "Vayne": "Lv7 + 5 star levels Rock/Trickshot",
    "Wukong": "25k ally dmg w/ Xayah",
    "Yasuo": "Lv7 + 7 star levels True Damage/Slayer",
    "Zac": "Lv7 + 5 unique Beach Pop/Juggernaut",
    "Akali": "12 K/DA stars OR 320 True Damage Bling",
    "Aphelios": "2* Alune or Yone",
    "Gwen": "250 Ionic Spark cheers",
    "Janna": "25 interest w/ Xayah",
    "Lee Sin": "40 player dmg w/ Xayah",
    "Mordekaiser": "9 Pentakill star levels",
    "Pyke": "Lv7 + 85 gold end of combat",
    "Taliyah": "1 unit of each cost in Beach Pop hex",
    "Teemo": "900 Hyperpop Hype",
    "Vladimir": "Lv8 + solo frontline 1 round",
    "Baron Nashor": "5 ensemble + 60k Malzahar dmg (2 slots)",
    "Rakan": "Lv8 + 4-win & 3-loss streak",
    "Smeech": "Lv9 + 9 active non-unique traits",
    "Sona": "Lv10 + 20 Collab inspirations",
}

# Known Patch 19.1b Live Meta Signatures (for backtest validation vs. Sleeper detection)
LIVE_19_1B_META = [
    ("Classical Encore / Carnage", {"Jhin", "Thresh", "Vladimir"}),
    ("Synthwave Choreographer / Jazz Ahri", {"Ahri", "Garen"}),
    ("Trickshot Vayne / Rock", {"Vayne", "Locke"}),
    ("Beach Pop Juggernaut / Graves", {"Graves", "Zac"}),
    ("Draven n Bass (Illbeats/KDA Trickshot)", {"Draven", "Braum"}),
    ("K/DA Rising Stars", {"Ahri", "Leona", "Akali"}),
    ("Zeri Fast 9 / Smeech Cap", {"Zeri", "Smeech"}),
    ("Hyperpop Arcanist Reroll", {"Kobuko", "Ziggs", "Lulu", "Tristana"}),
    ("Ionic Spark Vertical", {"Jinx", "Shyvana", "Gwen"}),
    ("Pentakill / Kayle / Yorick", {"Kayle", "Yorick", "Mordekaiser"}),
    ("Gu Feng Xayah / Wukong", {"Xayah", "Wukong"}),
    ("Slayer Yasuo / Yone", {"Yasuo", "Yone"}),
]

FEATURE_NAMES = [
    "board_size",
    "mean_cost",
    "pct_low_12",
    "pct_mid_3",
    "pct_high_4plus",
    "n_active_traits",
    "max_bp_depth",
    "trait_efficiency",
    "n_3trait_glue",
    "arch_vertical_share",
    "arch_backbone_share",
    "arch_mid_share",
    "arch_lowreroll_share",
    "arch_latesplash_share",
]


def load_data():
    clean = json.load(open(os.path.join(DATA_DIR, "all_19_sets_clean.json")))
    analysis = json.load(open(os.path.join(DATA_DIR, "analysis_results.json")))
    sets_by_num = {s["number"]: s for s in clean["sets"]}
    arch_map = {(a["set"], a["trait"]): a["cluster"] for a in analysis["trait_archetypes"]["assignments"]}
    return sets_by_num, arch_map


def encode_board(set_num, champ_names, sets_by_num, arch_map):
    """Convert any TFT board in Sets 1-19 into a 14-D set-agnostic structural blueprint."""
    s = sets_by_num[set_num]
    # Handle duplicate champion names (e.g. Set 10 Akali K/DA vs True Damage) by picking first
    cmap = {}
    for c in s["champions"]:
        if c["name"] not in cmap:
            cmap[c["name"]] = c
    tmap = s["all_traits"]
    singletons = set(s["singletons"])
    core_set = set(s["core_traits"].keys())
    label = s["label"]

    units = []
    for name in champ_names:
        if name not in cmap:
            raise ValueError(f"Champion '{name}' not found in Set {set_num}!")
        units.append(cmap[name])

    n = len(units)
    costs = [u["cost"] for u in units]
    mean_cost = sum(costs) / n
    pct_low = sum(1 for c in costs if c <= 2) / n
    pct_mid = sum(1 for c in costs if c == 3) / n
    pct_high = sum(1 for c in costs if c >= 4) / n

    tc = Counter()
    total_core_slots = 0
    n_3glue = 0
    for u in units:
        core_ts = [t for t in u["traits"] if t in core_set]
        if len(core_ts) >= 3:
            n_3glue += 1
        for t in core_ts:
            tc[t] += 1
            total_core_slots += 1

    active_core = {}
    active_slots = 0
    for t, cnt in tc.items():
        bps = tmap[t]["breakpoints"]
        hit = [b for b in bps if cnt >= b]
        if hit:
            bp = max(hit)
            # Treat 1-piece Heartsteel/R&B/Mentor as partial splash unless >=2
            if bp == 1 and len(bps) > 1:
                active_core[t] = (cnt, bp)
                active_slots += cnt
            else:
                active_core[t] = (cnt, bp)
                active_slots += cnt

    # Count "true" non-unique active traits (bp >= 2, or standalone bp==1 non-singleton like Threat/Targon)
    n_active_full = sum(1 for t, (cnt, bp) in active_core.items() if bp >= 2 or len(tmap[t]["breakpoints"]) == 1)
    max_depth = max((bp for t, (cnt, bp) in active_core.items()), default=0)
    trait_eff = active_slots / total_core_slots if total_core_slots else 0.0

    # Distribution across the 6 structural trait archetypes (0:Vertical, 5:Backbone, 3:Mid, 4:LowReroll, 2:LateSplash, 1:Island)
    arch_counts = Counter()
    for t in active_core:
        if (label, t) in arch_map:
            arch_counts[arch_map[(label, t)]] += 1
    tot_a = sum(arch_counts.values()) or 1

    vec = [
        float(n),
        mean_cost,
        pct_low,
        pct_mid,
        pct_high,
        float(n_active_full),
        float(max_depth),
        trait_eff,
        float(n_3glue),
        arch_counts[0] / tot_a,  # Prismatic Vertical
        arch_counts[5] / tot_a,  # Core Backbone
        arch_counts[3] / tot_a,  # Mid Balanced
        arch_counts[4] / tot_a,  # Low-Cost Reroll
        arch_counts[2] / tot_a,  # Late-Game Splash
    ]

    # Collect active singleton traits for display
    active_sing = [t for u in units for t in u["traits"] if t in singletons]
    return {
        "vec": vec,
        "active_core": {t: {"count": v[0], "bp": v[1]} for t, v in sorted(active_core.items(), key=lambda x: (-x[1][1], x[0]))},
        "active_singletons": sorted(set(active_sing)),
        "n_active_full": n_active_full,
        "max_depth": max_depth,
        "trait_efficiency": round(trait_eff, 3),
        "dead_slots": total_core_slots - active_slots,
        "n_3glue": n_3glue,
        "mean_cost": round(mean_cost, 2),
        "costs": sorted(costs),
    }


def z_fit(vecs):
    d = len(vecs[0])
    n = len(vecs)
    means = [sum(v[j] for v in vecs) / n for j in range(d)]
    stds = [math.sqrt(sum((v[j] - means[j]) ** 2 for v in vecs) / n) or 1.0 for j in range(d)]
    return means, stds


def z_transform(vec, means, stds):
    return [(vec[j] - means[j]) / stds[j] for j in range(len(vec))]


def cosine_sim(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return dot / (na * nb) if (na > 1e-12 and nb > 1e-12) else 0.0


def set19_unlock_feasible(board_set, tc, active_core, level, cmap):
    """Strict Set 19 Unlock feasibility validator so inferred boards are genuinely playable."""
    # Exclude Baron Nashor (takes 2 slots) and Sona (Lv 10) and Rakan (requires 4W+3L streak) from standard Lv6-9 shells
    if "Sona" in board_set or "Baron Nashor" in board_set or "Seraphine" in board_set:
        return False
    if "Rakan" in board_set and level < 9:
        return False
    if "Smeech" in board_set:
        # Smeech requires Level 9 AND >= 9 active non-unique traits!
        n_non_unique = sum(1 for t, (_, bp) in active_core.items() if bp >= 2 or t in ("Heartsteel", "R&B"))
        if level < 9 or n_non_unique < 9:
            return False
    # Hyperpop chain
    if "Kobuko" in board_set and "Ziggs" not in board_set:
        return False
    if ("Lulu" in board_set or "Tristana" in board_set) and not ("Ziggs" in board_set and "Kobuko" in board_set):
        return False
    if "Teemo" in board_set and tc["Hyperpop"] < 4:
        return False
    # Low-cost unlocks
    if "Ashe" in board_set and tc["Beach Pop"] < 2:
        return False
    if "Samira" in board_set:
        others = [u for u in board_set if u != "Samira"]
        if not any(t in ("Classical", "Renegade", "Trickshot") for u in others for t in cmap[u]["traits"]):
            return False
    if "Tibbers" in board_set and "Annie" not in board_set:
        return False
    if "Evelynn" in board_set and not (tc["K/DA"] >= 3 or tc["Renegade"] >= 3):
        return False
    # 4-cost unlocks (require Lv7+ & natural board support)
    if "Alune" in board_set and not (tc["Heartsteel"] >= 3 or tc["Prodigy"] >= 3):
        return False
    if "Jinx" in board_set and not (tc["Ionic Spark"] >= 3 or tc["Hitmaker"] >= 2):
        return False
    if "Kayle" in board_set and not (tc["Pentakill"] >= 3 or tc["Swiftstriker"] >= 3):
        return False
    if "Thresh" in board_set and tc["Classical"] < 3:
        return False
    if "Vayne" in board_set and not (tc["Rock"] >= 3 or tc["Trickshot"] >= 3):
        return False
    if "Wukong" in board_set and "Xayah" not in board_set:
        return False
    if "Yasuo" in board_set and not (tc["True Damage"] >= 3 or tc["Slayer"] >= 3):
        return False
    if "Zac" in board_set and not (tc["Beach Pop"] >= 3 or tc["Juggernaut"] >= 4):
        return False
    # 5-cost unlocks
    if "Akali" in board_set and not (tc["K/DA"] >= 4 or tc["True Damage"] >= 3):
        return False
    if "Aphelios" in board_set and not ("Alune" in board_set or "Yone" in board_set):
        return False
    if "Gwen" in board_set and tc["Ionic Spark"] < 4:
        return False
    if ("Janna" in board_set or "Lee Sin" in board_set) and "Xayah" not in board_set:
        return False
    if "Mordekaiser" in board_set and tc["Pentakill"] < 4:
        return False
    if "Taliyah" in board_set and tc["Beach Pop"] < 4:
        return False
    if "Vladimir" in board_set and level < 8:
        return False
    return True


def evaluate_set19_candidate(board, fam_key, target_z, means, stds, sets_by_num, arch_map, s19_cmap):
    fm = FAMILY_META[fam_key]
    level = fm["target_level"]
    board_set = set(board)

    # Cost constraints
    costs = [s19_cmap[u]["cost"] for u in board]
    if any(c not in fm["allowed_costs"] for c in costs):
        return None
    n_4g = sum(1 for c in costs if c == 4)
    n_5plus = sum(1 for c in costs if c >= 5)
    n_4plus = n_4g + n_5plus
    n_low12 = sum(1 for c in costs if c <= 2)
    n_3g = sum(1 for c in costs if c == 3)

    if "max_4g" in fm and n_4g > fm["max_4g"]:
        return None
    if "max_5g" in fm and n_5plus > fm["max_5g"]:
        return None
    if "min_low_12" in fm and n_low12 < fm["min_low_12"]:
        return None
    if "min_3g" in fm and n_3g < fm["min_3g"]:
        return None
    if "min_4g" in fm and n_4g < fm["min_4g"]:
        return None
    if "min_4plus" in fm and n_4plus < fm["min_4plus"]:
        return None
    if "min_5plus" in fm and n_5plus < fm["min_5plus"]:
        return None

    # Frontline & carry requirements
    n_front = sum(1 for u in board if u in S19_FRONTLINE_UNITS)
    n_carry = sum(1 for u in board if u in S19_CARRY_UNITS)
    if n_front < 3 or n_carry < 2:
        return None

    enc = encode_board(19, board, sets_by_num, arch_map)
    tc = Counter(t for u in board for t in s19_cmap[u]["traits"])
    active_core_raw = {t: (v["count"], v["bp"]) for t, v in enc["active_core"].items()}

    if not set19_unlock_feasible(board_set, tc, active_core_raw, level, s19_cmap):
        return None

    # Must activate at least one real frontline trait
    if not any(t in enc["active_core"] for t in S19_FRONTLINE_TRAITS):
        return None

    if "min_depth" in fm and enc["max_depth"] < fm["min_depth"]:
        return None
    if "max_depth" in fm and enc["max_depth"] > fm["max_depth"]:
        return None

    # Must have a top carry with >= 1 active damage/band trait (prefer both traits active)
    top_cost = max(s19_cmap[u]["cost"] for u in board if u in S19_CARRY_UNITS)
    top_carries = [u for u in board if u in S19_CARRY_UNITS and s19_cmap[u]["cost"] >= top_cost - 1]
    best_carry = None
    best_carry_active = -1
    for u in top_carries:
        act_t = sum(1 for t in s19_cmap[u]["traits"] if t in enc["active_core"] and enc["active_core"][t]["bp"] >= 2)
        if act_t > best_carry_active or (act_t == best_carry_active and best_carry and s19_cmap[u]["cost"] > s19_cmap[best_carry]["cost"]):
            best_carry_active = act_t
            best_carry = u
    if best_carry_active < 1:
        return None

    # Compute Blueprint Cosine Similarity to target historical family centroid
    z = z_transform(enc["vec"], means, stds)
    sim = cosine_sim(z, target_z)

    # Combined objective: Blueprint Similarity + Trait Efficiency + Playable Carry Bonus
    eff_bonus = enc["trait_efficiency"] * 0.35
    carry_bonus = 0.08 if best_carry_active >= 2 else 0.0
    smeech_bonus = 0.25 if (fam_key == "F_Fast9_Cap" and "Smeech" in board_set) else 0.0
    active_bonus = 0.09 * enc["n_active_full"] if fam_key == "E_Wide_Splash_Flex" else 0.0
    vert_bonus = 0.06 * enc["n_active_full"] if fam_key == "C_Deep_Vertical" else 0.0
    obj = sim + eff_bonus + carry_bonus + smeech_bonus + active_bonus + vert_bonus

    return {
        "obj": obj,
        "sim": sim,
        "z": z,
        "board": sorted(board, key=lambda u: (s19_cmap[u]["cost"], u)),
        "primary_carry": best_carry,
        "enc": enc,
        "unlocks": {u: S19_UNLOCK_NOTES[u] for u in sorted(board) if u in S19_UNLOCK_NOTES},
    }


def search_set19_for_family(fam_key, target_z, means, stds, sets_by_num, arch_map, hist_records):
    """Multi-start local search across all Set 19 traits to discover diverse high-similarity comps."""
    s19 = sets_by_num[19]
    s19_cmap = {c["name"]: c for c in s19["champions"]}
    fm = FAMILY_META[fam_key]
    level = fm["target_level"]

    # Pool of legal Set 19 units for this family
    pool = [
        c["name"] for c in s19["champions"]
        if c["cost"] in fm["allowed_costs"]
        and c["name"] not in ("Sona", "Baron Nashor", "Seraphine")
    ]
    glue3_pool = [u for u in pool if len([t for t in s19_cmap[u]["traits"] if t in s19["core_traits"]]) >= 3]

    rng = random.Random(1900 + hash(fam_key) % 10000)
    core_traits = sorted(s19["core_traits"].keys())
    found = []

    for seed_idx in range(110):
        anchor_trait = core_traits[seed_idx % len(core_traits)]
        t_units = [u for u in s19["core_traits"][anchor_trait]["champions"] if u in pool]
        rng.shuffle(t_units)

        if fam_key == "C_Deep_Vertical":
            take = min(len(t_units), rng.choice([5, 6]))
            board = list(t_units[:take])
        elif fam_key == "E_Wide_Splash_Flex":
            # Seed with 3-4 three-trait glue units so Bronze-for-Life webs emerge immediately
            board = rng.sample(glue3_pool, min(len(glue3_pool), rng.choice([3, 4])))
        elif fam_key == "F_Fast9_Cap" and seed_idx % 2 == 0:
            # Seed Smeech 9-trait unlock shells with 3-trait glue + 4/5-cost splashes
            board = ["Smeech"] + rng.sample(glue3_pool, min(len(glue3_pool), 3))
        elif fam_key in ("A_LowCost_Reroll", "B_3Cost_Reroll"):
            take = min(len(t_units), rng.choice([2, 3]))
            board = list(t_units[:take])
        else:
            take = min(len(t_units), rng.choice([2, 3, 4]))
            board = list(t_units[:take])

        tries = 0
        while len(board) < level and tries < 250:
            tries += 1
            cand = rng.choice(pool)
            if cand in board:
                continue
            c = s19_cmap[cand]["cost"]
            if "max_5g" in fm and c >= 5 and sum(1 for x in board if s19_cmap[x]["cost"] >= 5) >= fm["max_5g"]:
                continue
            if "max_4g" in fm and c == 4 and sum(1 for x in board if s19_cmap[x]["cost"] == 4) >= fm["max_4g"]:
                continue
            board.append(cand)

        if len(board) != level:
            continue

        cur_eval = evaluate_set19_candidate(board, fam_key, target_z, means, stds, sets_by_num, arch_map, s19_cmap)
        best_local = cur_eval

        for step in range(200):
            idx_out = rng.randrange(level)
            cand_in = rng.choice(pool)
            if cand_in in board:
                continue
            trial = list(board)
            trial[idx_out] = cand_in
            ev = evaluate_set19_candidate(trial, fam_key, target_z, means, stds, sets_by_num, arch_map, s19_cmap)
            if ev is None:
                if cur_eval is None and rng.random() < 0.30:
                    board = trial
                continue
            if cur_eval is None or ev["obj"] >= cur_eval["obj"] - (0.015 if step < 100 else 0.0):
                board = trial
                cur_eval = ev
                if best_local is None or ev["obj"] > best_local["obj"]:
                    best_local = ev

        if best_local is not None:
            if "min_active" in fm and best_local["enc"]["n_active_full"] < fm["min_active"]:
                continue
            found.append(best_local)

    # Sort by objective and deduplicate using Jaccard similarity (< 0.50 overlap)
    found.sort(key=lambda x: x["obj"], reverse=True)
    diverse = []
    for item in found:
        bset = set(item["board"])
        if any(len(bset & set(d["board"])) / len(bset | set(d["board"])) >= 0.50 for d in diverse):
            continue
        # Find closest historical twin across all 31 historical meta comps
        twins = sorted(
            [(cosine_sim(item["z"], h["z"]), h["set"], h["name"], h["family"]) for h in hist_records],
            reverse=True,
        )[:3]
        item["closest_hist_twins"] = [
            {"sim": round(t[0], 3), "set": t[1], "name": t[2], "family": t[3]} for t in twins
        ]
        # Classify against Patch 19.1b Live Meta (Validated Hit vs Structural Sleeper)
        live_match = None
        for mname, mcore in LIVE_19_1B_META:
            if mcore.issubset(bset):
                live_match = mname
                break
        item["live_19_1b_status"] = f"Meta-Validated ({live_match})" if live_match else "Structural Sleeper (Under-Explored)"
        item["sim"] = round(item["sim"], 3)
        item["obj"] = round(item["obj"], 3)
        del item["z"]
        diverse.append(item)
        if len(diverse) >= 4:
            break

    return diverse


def main():
    sets_by_num, arch_map = load_data()

    # 1. Validate & encode all historical meta comps
    hist_records = []
    for h in HISTORICAL_COMPS:
        enc = encode_board(h["set"], h["champs"], sets_by_num, arch_map)
        hist_records.append({**h, **enc})

    means, stds = z_fit([h["vec"] for h in hist_records])
    for h in hist_records:
        h["z"] = z_transform(h["vec"], means, stds)

    # 2. Compute family centroids & empirical invariants
    fam_centroids = {}
    fam_stats = {}
    for fk in FAMILY_META:
        members = [h for h in hist_records if h["family"] == fk]
        d = len(FEATURE_NAMES)
        fam_centroids[fk] = [sum(m["z"][j] for m in members) / len(members) for j in range(d)]
        fam_stats[fk] = {
            "n_hist": len(members),
            "avg_size": round(sum(len(m["champs"]) for m in members) / len(members), 1),
            "avg_cost": round(sum(m["mean_cost"] for m in members) / len(members), 2),
            "avg_active_traits": round(sum(m["n_active_full"] for m in members) / len(members), 1),
            "avg_max_depth": round(sum(m["max_depth"] for m in members) / len(members), 1),
            "avg_efficiency": round(sum(m["trait_efficiency"] for m in members) / len(members), 3),
            "avg_3glue": round(sum(m["n_3glue"] for m in members) / len(members), 2),
        }

    # Global empirical invariants across all 31 historical S/A-tier comps
    global_inv = {
        "n_historical_comps": len(hist_records),
        "mean_trait_efficiency": round(sum(h["trait_efficiency"] for h in hist_records) / len(hist_records), 3),
        "mean_active_traits": round(sum(h["n_active_full"] for h in hist_records) / len(hist_records), 2),
        "mean_3glue_units": round(sum(h["n_3glue"] for h in hist_records) / len(hist_records), 2),
        "pct_with_eff_70plus": round(sum(1 for h in hist_records if h["trait_efficiency"] >= 0.70) / len(hist_records), 3),
    }

    # 3. Infer Set 19 comps for every family
    inferred = {}
    for fk in FAMILY_META:
        inferred[fk] = search_set19_for_family(fk, fam_centroids[fk], means, stds, sets_by_num, arch_map, hist_records)

    out = {
        "global_invariants": global_inv,
        "feature_names": FEATURE_NAMES,
        "family_stats": fam_stats,
        "historical_comps": [
            {k: v for k, v in h.items() if k != "z"} for h in hist_records
        ],
        "inferred_set19": inferred,
    }
    out_path = os.path.join(DATA_DIR, "set19_inferred_meta.json")
    with open(out_path, "w") as f:
        json.dump(out, f, indent=2)

    print(f"Saved {out_path}")
    print("Global Historical Invariants:", global_inv)
    s19_cmap = {c["name"]: c for c in sets_by_num[19]["champions"]}
    for fk, comps in inferred.items():
        print(f"\n=== {FAMILY_META[fk]['title']} ===")
        for i, c in enumerate(comps, 1):
            t_str = ", ".join(f"{v['bp']} {t}" for t, v in c["enc"]["active_core"].items())
            b_str = ", ".join(f"{u}({s19_cmap[u]['cost']}g)" for u in c["board"])
            tw = c["closest_hist_twins"][0]
            print(f"  {i}. [Sim {c['sim']:.3f} | Eff {c['enc']['trait_efficiency']*100:.0f}%] {c['live_19_1b_status']}")
            print(f"     Carry: {c['primary_carry']} | Twin: Set {tw['set']} {tw['name']} ({tw['sim']:.3f})")
            print(f"     Board: {b_str}")
            print(f"     Traits: {t_str}")


if __name__ == "__main__":
    main()
