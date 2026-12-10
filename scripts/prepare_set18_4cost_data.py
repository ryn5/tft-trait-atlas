#!/usr/bin/env python3
"""
Generate compact Set 18 (Enchanted Wilds) dataset for the interactive
Set 18 4-Cost Comp Builder tab in index.html.

Champion roles (`f`, `k`, `trueTanks`, `fourCarries`, `fourTanks`, and official
Riot role label `r`) are classified systematically from Riot's official client
role metadata via `scripts/riot_roles.py`.

Outputs data/processed/set18_4cost_data.json from data/processed/all_19_sets_clean.json.
"""

import json
import os
import sys

from riot_roles import classify_set

FRONTLINE_TRAITS = {"Brawler", "Defender", "Juggernaut", "Vanguard"}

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
    refresh = "--refresh" in sys.argv
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    in_path = os.path.join(root, "data", "processed", "all_19_sets_clean.json")
    out_path = os.path.join(root, "data", "processed", "set18_4cost_data.json")

    data = json.load(open(in_path))
    s18 = [s for s in data["sets"] if s["number"] == 18][0]
    singletons = set(s18["singletons"])
    all_traits = s18["all_traits"]
    role_map = classify_set(18, refresh=refresh)

    champs = {}
    true_tanks = []
    for c in s18["champions"]:
        name = c["name"]
        if name in champs:
            continue
        rm = role_map.get(name)
        if not rm:
            raise KeyError(f"Missing official Riot role metadata for Set 18 champion: {name}")
        core_ts = [t for t in c["traits"] if t not in singletons]
        champs[name] = {
            "c": c["cost"],
            "t": c["traits"],
            "f": rm["f"],
            "k": rm["k"],
            "g3": len(core_ts) >= 3,
            "r": rm["role"],
        }
        if rm["trueTank"]:
            true_tanks.append(name)

    traits = {}
    for t, info in sorted(all_traits.items()):
        if t in singletons:
            continue
        traits[t] = {
            "bp": info["breakpoints"],
            "fr": t in FRONTLINE_TRAITS,
        }

    four_tanks = sorted([n for n, info in champs.items() if info["c"] == 4 and info["f"]])
    four_carries = sorted([n for n, info in champs.items() if info["c"] == 4 and not info["f"]])

    out = {
        "champs": dict(sorted(champs.items())),
        "traits": traits,
        "singletons": sorted(singletons),
        "fourCarries": four_carries,
        "fourTanks": four_tanks,
        "trueTanks": sorted(true_tanks),
        "presets": PRESET_CORES,
    }

    with open(out_path, "w") as f:
        json.dump(out, f, separators=(",", ":"))

    print(f"Saved {out_path} ({os.path.getsize(out_path)} bytes)")
    print(f"Total champs: {len(champs)}, 4c carries: {len(four_carries)}, 4c tanks: {len(four_tanks)}, trueTanks(3c+): {len(true_tanks)}, core traits: {len(traits)}")


if __name__ == "__main__":
    main()
