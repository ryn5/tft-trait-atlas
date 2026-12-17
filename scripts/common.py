"""Shared repository paths, UTF-8 JSON I/O helpers, and Set 18/19 constants."""

import json
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = REPO_ROOT / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"

S18_FRONTLINE_TRAITS = {"Brawler", "Defender", "Juggernaut", "Vanguard"}
S19_FRONTLINE_TRAITS = {"Bodyguard", "Frontman", "Juggernaut"}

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


def load_json(path):
    """Read and parse a UTF-8 JSON file."""
    with Path(path).open(encoding="utf-8") as f:
        return json.load(f)


def save_json(path, data, *, indent=None, compact=False):
    """Write data as UTF-8 JSON, creating parent directories if needed."""
    out_path = Path(path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    kwargs = {"separators": (",", ":")} if compact else {"indent": indent}
    with out_path.open("w", encoding="utf-8") as f:
        json.dump(data, f, **kwargs)
    return out_path


def load_clean_set(set_num):
    """Return the cleaned set record for `set_num` from all_19_sets_clean.json."""
    data = load_json(PROCESSED_DIR / "all_19_sets_clean.json")
    for s in data["sets"]:
        if s["number"] == set_num:
            return s
    raise KeyError(f"Set {set_num} not found in all_19_sets_clean.json")
