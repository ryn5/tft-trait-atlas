#!/usr/bin/env python3
"""
Generate compact Set 18 (Enchanted Wilds) dataset for the interactive
Set 18 4-Cost Comp Builder tab in index.html.

Outputs data/processed/set18_4cost_data.json from data/processed/all_19_sets_clean.json.
"""

import json
import os

FRONTLINE_TRAITS = {"Brawler", "Defender", "Juggernaut", "Vanguard"}

FRONTLINE_UNITS = {
    # 1-cost
    "Kobuko", "Leona", "Ornn", "Rakan", "Rek'Sai", "Yorick",
    # 2-cost
    "Alistar", "Elise", "Gromp", "Scuttlecrab", "Sejuani", "Shen", "Warwick",
    # 3-cost
    "Diana", "Fiddlesticks", "Hecarim", "Krug", "Rammus", "Vi",
    # 4-cost
    "Amumu", "Brambleback", "Lillia", "Malphite", "Sentinel", "Sett",
    # 5-cost
    "Elder Dragon", "Gnar", "Ivern", "Maokai", "Taric",
}

TRUE_TANKS = {
    # Dedicated 3c/4c/5c tanks (separates true frontline tanks from melee carries)
    "Diana", "Fiddlesticks", "Hecarim", "Krug", "Rammus", "Vi",
    "Amumu", "Lillia", "Malphite", "Sentinel", "Sett",
    "Gnar", "Ivern", "Maokai", "Taric",
}

CARRY_UNITS = {
    # 1-cost
    "Akali", "Camille", "Cinderling", "Karma", "Varus", "Veigar", "Xayah",
    # 2-cost
    "Caitlyn", "Kayle", "LeBlanc", "Murkwolf", "Teemo", "Warwick", "Yunara",
    # 3-cost
    "Azir", "Cassiopeia", "Kha'Zix", "Kog'Maw", "Mama Beak", "Master Yi", "Rengar", "Tristana",
    # 4-cost
    "Ahri", "Aphelios", "Brambleback", "Ezreal", "Morgana", "Nidalee", "Sivir", "Soraka", "Zyra",
    # 5-cost
    "Alune", "Ashe", "Draven", "Elder Dragon", "Kennen", "Lux",
}

# Explicit 4-cost role grouping for the picker UI
FOUR_COST_TANKS = {"Amumu", "Lillia", "Malphite", "Sentinel", "Sett"}

# Popular Set 18 4-cost duo presets for quick one-click selection (covers all 14 four-costs)
PRESET_CORES = [
    {"label": "Ahri + Sett", "champs": ["Ahri", "Sett"], "tag": "Blossom Flex"},
    {"label": "Ezreal + Lillia", "champs": ["Ezreal", "Lillia"], "tag": "Elderwood Fae"},
    {"label": "Aphelios + Sentinel", "champs": ["Aphelios", "Sentinel"], "tag": "Lunar Vanguard"},
    {"label": "Brambleback + Sentinel", "champs": ["Brambleback", "Sentinel"], "tag": "Riftbeast"},
    {"label": "Morgana + Sentinel", "champs": ["Morgana", "Sentinel"], "tag": "Coven Invoker"},
    {"label": "Nidalee + Sivir", "champs": ["Nidalee", "Sivir"], "tag": "Primal Duo"},
    {"label": "Soraka + Lillia", "champs": ["Soraka", "Lillia"], "tag": "Flora Defender"},
    {"label": "Ezreal + Soraka", "champs": ["Ezreal", "Soraka"], "tag": "Executioner"},
    {"label": "Zyra + Malphite", "champs": ["Zyra", "Malphite"], "tag": "Blackthorn Summoner"},
    {"label": "Sivir + Amumu", "champs": ["Sivir", "Amumu"], "tag": "Primal Juggernaut"},
    {"label": "Ahri + Amumu", "champs": ["Ahri", "Amumu"], "tag": "Blossom Juggernaut"},
    {"label": "Morgana + Amumu", "champs": ["Morgana", "Amumu"], "tag": "Coven Frontline"},
]


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    in_path = os.path.join(root, "data", "processed", "all_19_sets_clean.json")
    out_path = os.path.join(root, "data", "processed", "set18_4cost_data.json")

    data = json.load(open(in_path))
    s18 = [s for s in data["sets"] if s["number"] == 18][0]
    singletons = set(s18["singletons"])
    all_traits = s18["all_traits"]

    champs = {}
    for c in s18["champions"]:
        name = c["name"]
        if name in champs:
            continue
        core_ts = [t for t in c["traits"] if t not in singletons]
        champs[name] = {
            "c": c["cost"],
            "t": c["traits"],
            "f": name in FRONTLINE_UNITS,
            "k": name in CARRY_UNITS,
            "g3": len(core_ts) >= 3,
        }

    traits = {}
    for t, info in sorted(all_traits.items()):
        if t in singletons:
            continue
        traits[t] = {
            "bp": info["breakpoints"],
            "fr": t in FRONTLINE_TRAITS,
        }

    four_carries = sorted([n for n, info in champs.items() if info["c"] == 4 and n not in FOUR_COST_TANKS])
    four_tanks = sorted([n for n, info in champs.items() if info["c"] == 4 and n in FOUR_COST_TANKS])

    out = {
        "champs": dict(sorted(champs.items())),
        "traits": traits,
        "singletons": sorted(singletons),
        "fourCarries": four_carries,
        "fourTanks": four_tanks,
        "trueTanks": sorted(TRUE_TANKS),
        "presets": PRESET_CORES,
    }

    with open(out_path, "w") as f:
        json.dump(out, f, separators=(",", ":"))

    print(f"Saved {out_path} ({os.path.getsize(out_path)} bytes)")
    print(f"Total champs: {len(champs)}, 4c carries: {len(four_carries)}, 4c tanks: {len(four_tanks)}, core traits: {len(traits)}")


if __name__ == "__main__":
    main()
