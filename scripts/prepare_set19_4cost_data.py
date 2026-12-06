#!/usr/bin/env python3
"""
Generate compact Set 19 (Prismatic Tour) dataset for the interactive
4-Cost Comp Builder tab in index.html.

Outputs data/processed/set19_4cost_data.json from data/processed/all_19_sets_clean.json.
"""

import json
import os

FRONTLINE_TRAITS = {"Bodyguard", "Frontman", "Juggernaut"}

FRONTLINE_UNITS = {
    "Elise", "Kennen", "Kobuko", "Lillia", "Olaf", "Sett", "Taric", "Neeko",
    "Annie", "Gragas", "Illaoi", "Jax", "Nasus", "Renekton",
    "Amumu", "Braum", "Briar", "Ekko", "Galio", "K'Sante", "Swain", "Tibbers", "Viego",
    "Alistar", "Garen", "Leona", "Shyvana", "Thresh", "Wukong", "Yorick", "Zac",
    "Dr. Mundo", "Mordekaiser", "Nunu & Willump", "Rell", "Vi", "Lee Sin",
    "Baron Nashor", "Rakan",
}

CARRY_UNITS = {
    "Gnar", "Katarina", "Kayn", "Varus", "Yunara", "Ziggs", "Zoe",
    "Annie", "Ashe", "Camille", "Ezreal", "Karthus", "Lucian", "Lux", "Qiyana",
    "Renata Glasc", "Samira", "Tristana",
    "Bard", "Briar", "Draven", "Evelynn", "Kai'Sa", "Malzahar", "Senna", "Swain",
    "Syndra", "Viego",
    "Ahri", "Alune", "Aurora", "Graves", "Jhin", "Jinx", "Kayle", "Locke", "Mel",
    "Vayne", "Xayah", "Yasuo", "Yone", "Yuumi",
    "Akali", "Aphelios", "Gwen", "Miss Fortune", "Pyke", "Taliyah", "Teemo",
    "Twisted Fate", "Vladimir", "Zeri",
    "Baron Nashor", "Rakan", "Smeech",
}

# Explicit 4-cost role grouping for the picker UI
FOUR_COST_TANKS = {"Alistar", "Garen", "Leona", "Shyvana", "Thresh", "Wukong", "Yorick", "Zac"}

UNLOCK_NOTES = {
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

# Popular Set 19 4-cost duo presets for quick one-click selection
PRESET_CORES = [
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
]


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    in_path = os.path.join(root, "data", "processed", "all_19_sets_clean.json")
    out_path = os.path.join(root, "data", "processed", "set19_4cost_data.json")

    data = json.load(open(in_path))
    s19 = [s for s in data["sets"] if s["number"] == 19][0]
    singletons = set(s19["singletons"])
    all_traits = s19["all_traits"]

    # Deduplicate Akali (Freestyle dynamically switches between K/DA and True Damage)
    champs = {}
    for c in s19["champions"]:
        name = c["name"]
        if name == "Akali":
            champs[name] = {
                "c": 5,
                "t": ["K/DA", "Freestyle"],  # Dynamic K/DA or True Damage handled in solver
                "dyn": "akali",
                "f": False,
                "k": True,
                "g3": False,
                "ul": UNLOCK_NOTES.get(name, ""),
            }
            continue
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
        if name in UNLOCK_NOTES:
            champs[name]["ul"] = UNLOCK_NOTES[name]

    traits = {}
    for t, info in sorted(all_traits.items()):
        if t in singletons:
            continue
        bps = info["breakpoints"]
        traits[t] = {
            "bp": bps,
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
        "presets": PRESET_CORES,
    }

    with open(out_path, "w") as f:
        json.dump(out, f, separators=(",", ":"))

    print(f"Saved {out_path} ({os.path.getsize(out_path)} bytes)")
    print(f"Total champs: {len(champs)}, 4c carries: {len(four_carries)}, 4c tanks: {len(four_tanks)}, core traits: {len(traits)}")


if __name__ == "__main__":
    main()
