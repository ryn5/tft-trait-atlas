#!/usr/bin/env python3
"""
Generate compact Set 18 and/or Set 19 datasets for the interactive
4-Cost Comp Builder (and Set 19 Smeech Unlock Solver) tabs.

Champion roles (`f`, `k`, `trueTanks`, `fourCarries`, `fourTanks`, and official
Riot role label `r`) are classified systematically from Riot's official client
role metadata via `scripts/riot_roles.py`.

Outputs data/processed/set{18,19}_4cost_data.json from data/processed/all_19_sets_clean.json.
"""

import argparse

from common import (
    PROCESSED_DIR,
    S18_FRONTLINE_TRAITS,
    S19_FRONTLINE_TRAITS,
    S19_UNLOCK_NOTES,
    load_clean_set,
    save_json,
)
from riot_roles import classify_set

SET_CONFIGS = {
    18: {
        "frontline_traits": S18_FRONTLINE_TRAITS,
        "unlock_notes": {},
        "presets": [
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
        ],
    },
    19: {
        "frontline_traits": S19_FRONTLINE_TRAITS,
        "unlock_notes": S19_UNLOCK_NOTES,
        "presets": [
            {"label": "Ahri + Leona", "champs": ["Ahri", "Leona"], "tag": "K/DA Flex"},
            {"label": "Ahri + Garen", "champs": ["Ahri", "Garen"], "tag": "Choreographer"},
            {"label": "Jhin + Thresh", "champs": ["Jhin", "Thresh"], "tag": "Classical Encore"},
            {"label": "Vayne + Locke", "champs": ["Vayne", "Locke"], "tag": "Rock Trickshot"},
            {"label": "Graves + Zac", "champs": ["Graves", "Zac"], "tag": "Beach Pop"},
            {"label": "Jinx + Shyvana", "champs": ["Jinx", "Shyvana"], "tag": "Ionic Spark"},
            {"label": "Kayle + Yorick", "champs": ["Kayle", "Yorick"], "tag": "Pentakill"},
            {"label": "Xayah + Wukong", "champs": ["Xayah", "Wukong"], "tag": "Gu Feng"},
            {"label": "Yasuo + Yone", "champs": ["Yasuo", "Yone"], "tag": "Slayer"},
            {"label": "Alune + Leona", "champs": ["Alune", "Leona"], "tag": "Manager Web"},
            {"label": "Aurora + Shyvana", "champs": ["Aurora", "Shyvana"], "tag": "Spark Renegade"},
            {"label": "Yuumi + Jhin", "champs": ["Yuumi", "Jhin"], "tag": "Encore Illbeats"},
        ],
    },
}


def build_fourcost_bundle(set_num, *, refresh=False):
    cfg = SET_CONFIGS[set_num]
    set_data = load_clean_set(set_num)
    singletons = set(set_data["singletons"])
    role_map = classify_set(set_num, refresh=refresh)
    unlock_notes = cfg["unlock_notes"]

    champs = {}
    true_tanks = []
    for c in set_data["champions"]:
        name = c["name"]
        if name in champs:
            continue
        rm = role_map.get(name)
        if not rm:
            raise KeyError(f"Missing official Riot role metadata for Set {set_num} champion: {name}")
        # Deduplicate Set 19 Akali (Freestyle dynamically switches between K/DA and True Damage)
        if set_num == 19 and name == "Akali":
            champs[name] = {
                "c": 5,
                "t": ["K/DA", "Freestyle"],
                "dyn": "akali",
                "f": rm["f"],
                "k": rm["k"],
                "g3": False,
                "r": rm["role"],
                "ul": unlock_notes.get(name, ""),
            }
            continue
        core_ts = [t for t in c["traits"] if t not in singletons]
        champs[name] = {
            "c": c["cost"],
            "t": c["traits"],
            "f": rm["f"],
            "k": rm["k"],
            "g3": len(core_ts) >= 3,
            "r": rm["role"],
        }
        if name in unlock_notes:
            champs[name]["ul"] = unlock_notes[name]
        if rm["trueTank"]:
            true_tanks.append(name)

    traits = {
        t: {"bp": info["breakpoints"], "fr": t in cfg["frontline_traits"]}
        for t, info in sorted(set_data["all_traits"].items())
        if t not in singletons
    }
    four_tanks = sorted(n for n, info in champs.items() if info["c"] == 4 and info["f"])
    four_carries = sorted(n for n, info in champs.items() if info["c"] == 4 and not info["f"])

    return {
        "champs": dict(sorted(champs.items())),
        "traits": traits,
        "singletons": sorted(singletons),
        "fourCarries": four_carries,
        "fourTanks": four_tanks,
        "trueTanks": sorted(true_tanks),
        "presets": cfg["presets"],
    }


def main():
    parser = argparse.ArgumentParser(description="Pack compact Set 18/19 4-cost solver JSON bundles.")
    parser.add_argument("--set", choices=("18", "19", "all"), default="all", help="Which set bundle to build (default: all).")
    parser.add_argument("--refresh", action="store_true", help="Re-fetch Riot role metadata from MetaTFT instead of using cache.")
    args = parser.parse_args()

    targets = (18, 19) if args.set == "all" else (int(args.set),)
    for set_num in targets:
        out = build_fourcost_bundle(set_num, refresh=args.refresh)
        out_path = save_json(PROCESSED_DIR / f"set{set_num}_4cost_data.json", out, compact=True)
        print(f"Saved {out_path} ({out_path.stat().st_size} bytes)")
        print(
            f"Total champs: {len(out['champs'])}, 4c carries: {len(out['fourCarries'])}, "
            f"4c tanks: {len(out['fourTanks'])}, trueTanks(3c+): {len(out['trueTanks'])}, "
            f"core traits: {len(out['traits'])}"
        )


if __name__ == "__main__":
    main()
