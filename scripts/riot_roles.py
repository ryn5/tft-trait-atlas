#!/usr/bin/env python3
"""
Systematic Riot official TFT champion role classifier.

Fetches (and caches locally under data/raw/) official Riot champion role metadata
from MetaTFT's client lookup mirror (`TFTSet{N}_latest_en_us.json`) and maps every
champion systematically using a 3-layer rule:

  1. Direct mapping from Riot's official `role` field:
       *Tank*     -> Tank (f=True, k=False, trueTank if cost >= 3)
       *Fighter*  -> Fighter Carry (f=False, k=True)
       *Assassin* -> Assassin Carry (f=False, k=True)
       *Marksman* -> Marksman Carry (f=False, k=True)
       *Caster*   -> Caster (checked by Layer 3 for pure Support)
  2. Automatic `Specialist` disambiguation via `roleTags` -> `recommendedItems` -> `range`:
       - `Role.*.Tank` tag -> Tank
       - `Fighter` in recommendedItems -> Fighter Carry
       - `Marksman` in recommendedItems or ranged Attack Specialist -> Marksman/AD Carry
       - `Role.Caster` tag -> Caster (checked by Layer 3)
  3. Automatic Support Caster detection via `ability.desc`:
       - Casters whose ability buffs/shields/heals allies without dealing direct
         ability damage (e.g. Set 18 Ivern, Set 19 Lulu) -> Support (f=False, k=False)
"""

import json
import os
import re
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, "data", "raw")
METATFT_LOOKUP_URL = "https://data.metatft.com/lookups/TFTSet{set_num}_latest_en_us.json"


def _strip_html(text):
    return re.sub(r"<[^>]+>", "", text or "").replace("\r", " ").replace("\n", " ").strip()


def _format_dmg_prefix(raw_role, tags):
    s = raw_role or ""
    if "Hybrid" in s:
        return "Hybrid"
    if "Attack" in s or any("Role.Attack" in t for t in (tags or [])):
        return "Attack"
    if "Magic" in s or any("Role.Magic" in t for t in (tags or [])):
        return "Magic"
    return ""


def fetch_or_load_raw_roles(set_num, refresh=False):
    """Return slim cached dict: champ_name -> {role, roleTags, recommendedItems, range, abilityDesc}."""
    cache_path = os.path.join(RAW_DIR, f"riot_roles_set{set_num}.json")
    if not refresh and os.path.exists(cache_path):
        with open(cache_path) as f:
            return json.load(f)

    url = METATFT_LOOKUP_URL.format(set_num=set_num)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        payload = json.loads(r.read().decode("utf-8"))

    out = {}
    for u in payload.get("units", []):
        name = u.get("name")
        if not name or not u.get("traits"):
            continue
        cost = u.get("cost")
        if cost not in (1, 2, 3, 4, 5, 7):
            continue
        # Prefer first shop unit entry (deduplicates dual-form champs like Akali / Seraphine)
        if name in out and not u.get("shopUnit"):
            continue
        if name in out:
            continue
        out[name] = {
            "cost": cost,
            "role": u.get("role") or "",
            "roleTags": u.get("roleTags") or [],
            "recommendedItems": u.get("recommendedItems") or "",
            "range": (u.get("stats") or {}).get("range"),
            "abilityDesc": _strip_html((u.get("ability") or {}).get("desc") or ""),
        }

    os.makedirs(RAW_DIR, exist_ok=True)
    with open(cache_path, "w") as f:
        json.dump(dict(sorted(out.items())), f, indent=2)
    return out


def classify_unit(meta, cost):
    """Classify a single champion from its official Riot role metadata."""
    raw_role = meta.get("role") or ""
    tags = meta.get("roleTags") or []
    rec = meta.get("recommendedItems") or ""
    desc = (meta.get("abilityDesc") or "").lower()
    dmg = _format_dmg_prefix(raw_role, tags)

    # Layer 1 & 2: determine base archetype
    is_specialist = "Specialist" in raw_role
    if "Tank" in raw_role or any("Tank" in t for t in tags):
        base = "Tank"
    elif "Fighter" in raw_role or (is_specialist and "Fighter" in rec):
        base = "Fighter"
    elif "Assassin" in raw_role:
        base = "Assassin"
    elif "Marksman" in raw_role or (is_specialist and "Marksman" in rec):
        base = "Marksman"
    elif "Caster" in raw_role or any("Role.Caster" in t for t in tags):
        base = "Caster"
    elif is_specialist:
        # Remaining specialists (e.g., AttackSpecialist_Ammo Jhin, MagicSpecialist_Manaless Kayle)
        rng = meta.get("range") or 1
        base = "Marksman" if rng >= 3 else "Fighter"
    else:
        base = "Caster"

    # Layer 3: detect pure Support/Utility casters whose active primary effect buffs/shields/heals allies
    active_part = desc.split("active:")[-1] if "active:" in desc else desc
    has_direct_dmg = bool(re.search(r"\bdeal(?:s|ing)?\b[^.]{0,60}\bdamage\b", desc))
    has_ally_grant = bool(re.search(r"\bgrant\s+(?:an?\s+)?all(?:y|ies)\b", active_part))
    has_ally_util = any(w in desc for w in ("ally", "allies", "shield", "heal"))
    if base == "Caster" and (has_ally_grant or (has_ally_util and not has_direct_dmg)):
        is_tank = False
        is_carry = False
        label = "Support"
    elif base == "Tank":
        is_tank = True
        is_carry = False
        label = f"{dmg} Tank".strip()
    else:
        is_tank = False
        is_carry = True
        if is_specialist:
            label = f"{dmg} Specialist ({base})".strip()
        else:
            label = f"{dmg} {base}".strip()

    return {
        "f": is_tank,
        "k": is_carry,
        "trueTank": is_tank and cost >= 3,
        "role": label,
        "rawRole": raw_role,
    }


def classify_set(set_num, refresh=False):
    raw = fetch_or_load_raw_roles(set_num, refresh=refresh)
    return {name: classify_unit(meta, meta["cost"]) for name, meta in raw.items()}


if __name__ == "__main__":
    import sys
    refresh = "--refresh" in sys.argv
    for snum in (18, 19):
        res = classify_set(snum, refresh=refresh)
        tanks = sorted(n for n, r in res.items() if r["f"])
        carries = sorted(n for n, r in res.items() if r["k"])
        supports = sorted(n for n, r in res.items() if not r["f"] and not r["k"])
        print(f"\n=== Set {snum}: {len(res)} champs | Tanks={len(tanks)}, Carries={len(carries)}, Supports={len(supports)} ===")
        print("  Supports:", supports)
        print("  4c/5c breakdown:")
        raw = fetch_or_load_raw_roles(snum)
        for n in sorted(res.keys(), key=lambda x: (raw[x]["cost"], x)):
            if raw[n]["cost"] in (4, 5):
                r = res[n]
                kind = "TANK" if r["f"] else ("CARRY" if r["k"] else "SUPPORT")
                print(f"    {raw[n]['cost']}c {n:16s} -> {kind:7s} | {r['role']}")
