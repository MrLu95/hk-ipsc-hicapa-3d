#!/usr/bin/env python3
"""
Curate and merge verified HK IPSC Action Air Hi-Capa 2011 exterior parts
from Bang Bang Airsoft (https://www.bangbang.com.hk) into the unified
HK IPSC parts catalog alongside J.K. ARMY parts.

Preserves all existing J.K. ARMY parts (including Gunsmith Bros & Mechanics Guy)
and adds strictly-filtered, IPSC-rule compliant Hi-Capa exterior parts from
Bang Bang Airsoft with real product image URLs, HKD/USD pricing, and 3D style mappings.
"""

import json
import re
import time
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data" / "jkarmy_ipsc_parts.json"
DOCS_FILE = ROOT / "docs" / "hk_ipsc_jkarmy_parts.md"
BB_RAW_FILE = Path(
    r"C:\Users\leola\.gemini\antigravity\brain\301498f9-f10a-4187-9d52-76c01ebe9e6e\scratch\bangbang_merged_all.json"
)
BB_SAVED_DATA = ROOT / "data" / "bangbang_ipsc_source.json"
GUIDE_RODS_SOURCE = ROOT / "data" / "guide_rods_source.json"

HKD_RATE = 7.80

CATEGORY_META = {
    "kits": {"labelZh": "完整套件 Kits & Sets", "labelEn": "Complete Kits & Sets", "slot": "kit"},
    "slides": {"labelZh": "滑套 Slides", "labelEn": "Slides", "slot": "slide"},
    "frames": {"labelZh": "下身槍架 Frames", "labelEn": "Frames", "slot": "frame"},
    "grips": {"labelZh": "握把 Grips", "labelEn": "Grips", "slot": "grip"},
    "outer_barrels": {"labelZh": "外管 Outer Barrels", "labelEn": "Outer Barrels", "slot": "outerBarrel"},
    "guide_rods": {"labelZh": "回膛桿組 Guide Rods", "labelEn": "Guide Rods & Plugs", "slot": "guideRod"},
    "compensators": {"labelZh": "槍口制退器 Compensators", "labelEn": "Compensators", "slot": "compensator"},
    "magwells": {"labelZh": "彈匣井 Magwells", "labelEn": "Magwells", "slot": "magwell"},
    "triggers": {"labelZh": "扳機 Triggers", "labelEn": "Triggers", "slot": "trigger"},
    "hammers_safeties": {"labelZh": "擊鎚與保險 Hammers & Safeties", "labelEn": "Hammers & Safeties", "slot": "hammer"},
    "sights": {"labelZh": "光纖準星照門 Fiber Sights", "labelEn": "Iron / Fiber Sights", "slot": "ironSights"},
    "optics_mounts": {"labelZh": "紅點鏡與鏡橋 Red Dots & Mounts", "labelEn": "Optics & Mounts", "slot": "optic"},
    "controls": {"labelZh": "拉柄與拇指托 Rackers & Thumb Rests", "labelEn": "Rackers & Thumb Rests", "slot": "controls"},
    "magazines": {"labelZh": "彈匣與加長底板 Mags & Base Pads", "labelEn": "Magazines & Base Pads", "slot": "magBasePad"},
    "internals": {"labelZh": "IPSC 必改內部件 Internal Upgrades", "labelEn": "Internal Upgrades", "slot": "internal"},
}

SLOT_LABELS_ZH = {
    "slide": "滑套 Slide",
    "frame": "下身槍架 Frame",
    "outerBarrel": "外管 Outer Barrel",
    "compensator": "槍口制退器 Comp",
}

KIT_TYPE_LABELS_ZH = {
    "open_slide_frame_kit": "Open 上下身全套件（滑套＋槍架＋外管＋制退器）",
    "open_slide_kit": "Open 開放組滑套套件（滑套＋外管＋制退器）",
    "slide_frame_kit": "上下身套裝（滑套＋槍架）",
    "slide_barrel_kit": "滑套連外管套裝（滑套＋外管）",
    "barrel_comp_kit": "一體制退器外管套裝（外管＋制退器）",
}

KNOWN_BRANDS = [
    ("Dr. Black", ["dr-black", "dr. black", "dr.black", "dr black"]),
    ("Hypertek", ["hypertek"]),
    ("Revanchist", ["revanchist", "revantchist", "revantichist"]),
    ("Airsoft Masterpiece", ["airsoft-masterpiece", "airsoft masterpiece"]),
    ("Gunsmith Bros", ["gunsmith-bros", "gunsmith bros", "gsb"]),
    ("EDGE", ["edge-", "edge "]),
    ("CTM TAC", ["ctm-tac", "ctm ", "ctm-"]),
    ("CowCow", ["cowcow"]),
    ("LA Capa Customs", ["la-capa", "la capa"]),
    ("5KU", ["5ku"]),
    ("AIP", ["aip-", "aip "]),
    ("EMG Staccato", ["emg-staccato", "emg staccato"]),
    ("EMG", ["emg-", "emg "]),
    ("Double Alpha Academy", ["double-alpha", "double alpha", "daa-"]),
    ("KEKE TAC", ["keketac", "keke-tac", "keke tac"]),
    ("HKK Optics", ["hkk-"]),
    ("Nine Ball / LayLax", ["nine-ball", "nine ball", "laylax"]),
    ("Novritsch", ["novritsch"]),
    ("Fuji Airsoft", ["fuji-airsoft", "fuji airsoft"]),
    ("JDG", ["jdg-"]),
    ("NexxSpeed", ["nexxspeed"]),
    ("Guarder", ["guarder"]),
    ("Armorer Works", ["armorer-work", "armorer work"]),
    ("Unicorn Airsoft", ["unicorn-airsoft", "unicorn "]),
    ("JL Progression", ["jl-progression", "jlp "]),
    ("MWC", ["mwc "]),
    ("Tokyo Marui", ["tokyo-marui", "tokyo marui"]),
    ("Mechanics Guy", ["mechanics-guy", "mechanics guy"]),
    ("SAVIA", ["savia"]),
]

COLOR_KEYWORDS = [
    ("Black", ["black", "bk"]),
    ("Silver", ["silver", "sv", "stainless", "chrome"]),
    ("Gold", ["gold", "gd", "tin", "brass"]),
    ("Red", ["red", "rd"]),
    ("Blue", ["blue", "bl", "sapphire"]),
    ("Purple", ["purple", "pu", "violet"]),
    ("Green", ["green", "gr"]),
    ("Orange", ["orange", "or"]),
    ("Pink", ["pink", "magenta"]),
    ("Grey", ["grey", "gray", "titanium", "gunmetal"]),
    ("2 Tone", ["2-tone", "2 tone", "two-tone", "two tone"]),
    ("Rainbow", ["rainbow", "oil-slick"]),
    ("FDE", ["fde", "tan", "bronze", "brown", "copper"]),
]


def slug_to_clean_english_title(handle: str) -> str:
    """Convert Shopify product handle to a clean, readable English product title."""
    # Decode URL-encoded unicode characters (e.g. %e6%ac%b2... -> 欲速則不達)
    handle = urllib.parse.unquote(handle)
    # Remove redundant category prefixes some older Bang Bang handles carry
    cleaned = re.sub(
        r"^(?:accessories-gbb-(?:hammers-and-triggers|other-wa-m4-parts|hop-ups-related-parts|precision-barrels-gbb)|magazines-mag-clamps-mag-wells-accessories)-",
        "",
        handle,
    )
    cleaned = re.sub(r"-copy$", "", cleaned)
    cleaned = re.sub(r"-\d+$", lambda m: f" ({m.group(0)[1:]})" if int(m.group(0)[1:]) <= 5 else "", cleaned)
    words = cleaned.split("-")
    acronyms = {
        "tm": "TM", "gbb": "GBB", "gbbp": "GBBP", "cnc": "CNC", "sv": "SV", "sti": "STI",
        "inf": "INF", "ipsc": "IPSC", "rmr": "RMR", "rts2": "RTS2", "mos": "MOS",
        "3dp": "3DP", "3d": "3D", "xl": "XL", "v2": "V2", "v1": "V1", "ccw": "CCW",
        "cw": "CW", "5ku": "5KU", "aip": "AIP", "ctm": "CTM", "emg": "EMG", "daa": "DAA",
        "hkk": "HKK", "jdg": "JDG", "ssp1": "SSP1", "ssp2": "SSP2", "ssp5": "SSP5",
        "acp": "ACP", "tdc": "TDC", "eg": "EG", "ts": "TS", "xh01": "XH01", "510c": "510C",
        "sai": "SAI", "dvc": "DVC", "svp": "SVP", "6061": "6061", "t6": "T6", "6063": "6063",
        "m11cw": "M11 CW", "14mm": "14mm", "11mm": "11mm", "170mm": "170mm", "31rd": "31rd",
        "3m": "3M", "vip": "VIP", "keketac": "KEKE TAC", "dr": "Dr.",
    }
    out = []
    i = 0
    while i < len(words):
        w = words[i].lower()
        if not w:
            i += 1
            continue
        # Join Hi-Capa / 5.1 / 4.3 / 3.9
        if w == "hi" and i + 1 < len(words) and words[i + 1].lower() in ("capa", "cap"):
            out.append("Hi-Capa")
            i += 2
            continue
        if w in ("5", "4", "3") and i + 1 < len(words) and words[i + 1] in ("1", "3", "9"):
            out.append(f'{w}.{words[i+1]}"')
            i += 2
            continue
        if w == "hicapa":
            out.append("Hi-Capa")
            i += 1
            continue
        if w == "slid":
            out.append("Slide")
            i += 1
            continue
        if w == "hugh":
            out.append("Huge")
            i += 1
            continue
        if w == "flateline":
            out.append("Flatline")
            i += 1
            continue
        if w == "havyweight":
            out.append("Heavyweight")
            i += 1
            continue
        if w in acronyms:
            out.append(acronyms[w])
        else:
            out.append(w.capitalize())
        i += 1
    title = " ".join(out)
    title = re.sub(r"\bTokyo Marui Hi$", "Tokyo Marui Hi-Capa", title)
    title = re.sub(r"\s+", " ", title).strip()
    return title


def detect_brand(handle: str, title: str) -> str:
    low_h = handle.lower()
    low_t = title.lower()
    for brand, keys in KNOWN_BRANDS:
        for k in keys:
            if low_h.startswith(k) or low_t.startswith(k):
                return brand
    for brand, keys in KNOWN_BRANDS:
        if any(k in low_h or k in low_t for k in keys):
            return brand
    return "Bang Bang"


def detect_finishes(handle: str, title: str) -> list[str]:
    low = f" {handle.lower()} {title.lower()} "
    found = []
    for color, keys in COLOR_KEYWORDS:
        if any(re.search(rf"(?:^|[\W_-]){re.escape(k)}(?:$|[\W_-])", low) for k in keys):
            if color not in found:
                found.append(color)
    if not found:
        if any(b in low for b in ["dr-black", "dr. black", "revanchist", "aip", "la-capa", "edge", "5ku"]):
            return ["Black", "Silver", "Red", "Blue", "Gold", "Purple"]
        return ["Black", "Silver"]
    return found


def is_valid_bb_ipsc_exterior_part(item: dict) -> bool:
    handle = item["handle"].lower()
    title = item["title"].lower()
    hay = f"{handle} {title}"

    # Must have a real product photo and sane price
    if not item.get("image_url"):
        return False
    price = float(item.get("price_hkd") or 0)
    if price <= 0 or price >= 6000:
        return False

    # Exclude non-Hi-Capa platforms, complete pistols, holsters, gear, internals, screws
    bad_terms = [
        "glock", "g17", "g18", "g19", "g34", "g45", "g-series", "aap-01", "aap01",
        "shadow-2", "cz-", "m17", "m18", "p320", "m4-", "mws", "aeg", "mp5", "saiga",
        "ghk-", "vfc", "umarex", "kjw-cz", "beretta", "p226", "sig-air",
        "holster", "pouch", "belt", "patch", "shirt", "target", "timer", "gas-bottle",
        "hop-up", "inner-barrel", "bucking", "nozzle", "piston", "buffer", "recoil-spring",
        "sear-spring", "leaf-spring", "hammer-spring", "main-spring", "spring-set", "spring-guide",
        "guide-rod", "disconnector", "valve", "seal", "lip", "o-ring", "blowback-housing", "blowback-unit",
        "bbu", "loading-muzzle", "hpa-", "gas-blow-back-pistols", "complete-pistol", "race-gun",
        "screw", "pin-set", "pins", "detent", "plunger", "recoil-plug", "firing-pin",
        "knocker", "trigger-ring", "trigger-bow", "hammer-pad", "hammer-protection",
        "grip-tape", "frame-weight", "spring-housing", "adapter", "tracer", "flashlight",
        "laser", "pistol-stand", "display-stand", "gun-stand", "oil-", "-oil", "grease", "fiber-optic-for-gun-sight",
        "1911-aluminum", "for-gsb-am-1911", "custom-dr-black-optics-ready", "white-d-o-r",
        "for-tokyo-marui-g-series", "magazine-body", "follower", "short-stroke", "recoil-shock",
        "osight", "a02-max", "single-point", "slide-and-frame-kit", "frame-housing",
    ]
    if any(b in handle for b in bad_terms):
        return False

    # Exclude pure single-stack 1911 (unless Hi-Capa / 2011 also present)
    if "1911" in hay and not any(k in hay for k in ["hi-capa", "hicapa", "hi capa", "2011", "hicap"]):
        return False

    # Require Hi-Capa / 2011 / SSP1 / SSP5 OR verified IPSC pistol red dot / mount / DAA basepad
    good_markers = [
        "hi-capa", "hicapa", "hi capa", "hicap", "2011", "ssp1", "ssp5",
        "xh01", "double-alpha-academy-aluminum-standard-base-pads", "aip-rmr-rts2-sight-mount",
        "aip-sight-mount-type-3", "aip-magazine-catch-set-ver-2",
    ]
    if not any(g in hay for g in good_markers):
        return False

    return True


def classify_bb_category(handle: str, title: str) -> str | None:
    low = f"{handle.lower()} {title.lower()}"

    # 1. Controls (Thumb rests, cocking handles, mag catches) - use word boundary for racker so 'tracker' doesn't match!
    if any(k in handle for k in ["thumbrest", "thumb-rest", "thumb-lock"]):
        return "controls"
    if re.search(r"(?:^|-)racker(?:$|-)", handle) or any(k in handle for k in ["cocking-handle", "charging-handle"]):
        if "optics-mount" in handle:
            return "optics_mounts"
        return "controls"
    if any(k in handle for k in ["magazine-catch", "mag-catch", "mag-release"]):
        return "controls"

    # 2. Optics & Mounts
    if any(k in handle for k in ["optic-mount", "sight-mount", "optics-mount", "scope-mount", "red-dot", "xh01"]):
        return "optics_mounts"

    # 3. Iron / Fiber Sights (exclude Sight Tracker slides)
    if any(k in handle for k in ["front-sight", "rear-sight", "fiber-optic"]):
        if "slide" not in handle and "tracker" not in handle:
            return "sights"

    # 4. Triggers
    if "trigger" in handle and "guard" not in handle and "hammer-strut" not in handle:
        return "triggers"

    # 5. Hammers, Safeties & Slide Stops
    if any(k in handle for k in ["hammer", "grip-safety", "thumb-safety", "slide-stop", "beavertail"]):
        return "hammers_safeties"

    # 6. Magwells (check before grips because magwells say "for-aluminum-grip" / "for-polymer-grip")
    if any(k in handle for k in ["magwell", "mag-well"]):
        return "magwells"

    # 7. Magazines & Base Pads
    if any(k in handle for k in ["magbase", "magazine-base", "base-pad", "bottom-plate", "mag-base", "extension-pad", "31rd-magazine"]):
        return "magazines"

    # 8. Grips
    if any(k in handle for k in ["pistol-grip", "aluminum-grip", "aluminium-grip", "polymer-grip", "omni-grip", "custom-grip"]):
        return "grips"

    # 9. Compensators (exclude full open slide kits)
    if "compensator" in handle and "slide" not in handle:
        return "compensators"

    # 10. Outer Barrels
    if "outer-barrel" in handle:
        return "outer_barrels"

    # 11. Slides
    if "slide" in handle or "slid-" in handle:
        return "slides"

    # 12. Frames
    if "frame" in handle:
        return "frames"

    return None


def assign_3d_mapping_bb(category: str, handle: str, title: str) -> tuple[str, str, dict]:
    low = f"{handle.lower()} {title.lower()}"
    meta = {}

    if category == "slides":
        length = "4.3" if "4-3" in handle or "4.3" in low else "5.1"
        meta["length"] = length
        if "sight-tracker" in handle or "tracker" in low:
            return ("slide", "hypertek_sight_tracker", meta)
        if "type-y" in handle or "type-v" in handle or "type-w" in handle or "type-x" in handle or "dr-black" in handle:
            if any(k in handle for k in ["type-y", "type-v", "type-w", "type-x", "777", "901", "706", "300r"]):
                return ("slide", "drblack_type_y", meta)
        if "shield" in handle or "diva" in handle:
            return ("slide", "edge_shield_hex", meta)
        if "split" in handle or "flatline" in handle or "flateline" in handle or "naviara" in handle:
            return ("slide", "split_naviara", meta)
        if any(k in handle for k in ["limcat", "saber-cat", "tigercat", "open", "hybrid", "lim-style"]):
            return ("slide", "limcat_open", meta)
        if any(k in handle for k in ["keep-pace", "inf-style", "sv-style", "clean", "optic-ready"]):
            return ("slide", "gsb_2k11", meta)
        return ("slide", "edge_mega", meta)

    if category == "frames":
        if "dr-black" in handle:
            meta["length"] = "4.3" if ("3-9" in handle or "4-3" in handle) else "5.1"
            return ("frame", "drblack_skeleton", meta)
        if "3-9" in handle or "3.9" in low or "strat" in handle:
            return ("frame", "tactical_39", {"length": "4.3"})
        return ("frame", "full_51", {"length": "5.1"})

    if category == "grips":
        if "dr-black" in handle and ("type-a" in handle or "type-b" in handle):
            return ("grip", "drblack_skeleton", meta)
        if "staccato" in handle:
            return ("grip", "staccato_master", meta)
        if "limcat" in handle and "triangle" in handle:
            return ("grip", "limcat_cnc", meta)
        if "limcat" in handle:
            return ("grip", "limcat_checkered", meta)
        if "clean" in handle or "omni" in handle:
            return ("grip", "gsb_nexus", meta)
        if "polymer" in handle or "cowcow" in handle:
            return ("grip", "polymer_classic", meta)
        return ("grip", "cnc_vulcan", meta)

    if category == "outer_barrels":
        meta["length"] = "4.3" if "4-3" in handle or "4.3" in low else "5.1"
        if "hexcut" in handle or "geom" in handle or "favos" in handle:
            return ("outerBarrel", "hexcut", meta)
        if "spiral" in handle or "tornado" in handle or "twist" in handle:
            return ("outerBarrel", "tornado", meta)
        if "thread" in handle or "m11" in handle or "11mm" in handle or "tdc" in handle:
            return ("outerBarrel", "threaded", meta)
        if "dinging" in handle or "flute" in handle or "type-1" in handle or "type-2" in handle:
            return ("outerBarrel", "fluted", meta)
        return ("outerBarrel", "bull", meta)

    if category == "compensators":
        if "stac" in handle:
            return ("compensator", "rev_stac", meta)
        if "inf-" in handle or "infinity" in handle:
            return ("compensator", "inf_2port", meta)
        if "dr-black" in handle or "outer-barrel" in handle:
            return ("compensator", "revanchist_open", meta)
        return ("compensator", "limcat_3port", meta)

    if category == "magwells":
        if "dr-black" in handle:
            return ("magwell", "drblack_type_c", meta)
        if any(k in handle for k in ["lim-style", "xl", "hugh", "huge", "enlarged"]):
            return ("magwell", "am_huge_inf", meta)
        if "standard-division" in handle or "standard" in handle or "sv-style" in handle:
            return ("magwell", "inf_slim", meta)
        return ("magwell", "comp_2011", meta)

    if category == "triggers":
        if any(k in handle for k in ["type-h", "type-i", "type-j", "type-k", "type-c"]):
            return ("trigger", "rev_type_h", meta)
        if "short" in handle or "type-g" in handle:
            return ("trigger", "short_speed", meta)
        if "curved" in handle or "type-f" in handle:
            return ("trigger", "skeleton_curved", meta)
        return ("trigger", "flat_type_l", meta)

    if category == "hammers_safeties":
        if "grip-safety" in handle or "beavertail" in handle:
            return ("gripSafety", "inf_beavertail", meta)
        if "thumb-safety" in handle or "slide-stop" in handle:
            return ("thumbSafety", "ambi_comp", meta)
        if "dr-black" in handle:
            return ("hammer", "drblack_anvil", meta)
        if any(k in handle for k in ["limcat", "hexagon", "tiger", "cowcow", "style-1"]):
            return ("hammer", "tiger_skeleton", meta)
        return ("hammer", "inf_ring", meta)

    if category == "sights":
        return ("ironSights", "fiber_optic", meta)

    if category == "optics_mounts":
        if "inf-style" in handle or "510c" in handle or "type-b" in handle:
            return ("optic", "inf_bridge", meta)
        if any(k in handle for k in ["limcat", "cmore", "universal", "sight-mount", "optics-mount"]):
            return ("optic", "cmore_90", meta)
        return ("optic", "rmr_slide", meta)

    if category == "controls":
        if "ts-style" in handle or "slide-stop-thumb" in handle or "thumb-lock" in handle:
            return ("thumbRest", "rev_ts_pedal", meta)
        if "pear" in handle or "keke" in handle:
            return ("thumbRest", "keke_pear", meta)
        if "thumbrest" in handle or "thumb-rest" in handle:
            return ("thumbRest", "rev_adjustable", meta)
        if "cocking-handle" in handle or "racker" in handle:
            return ("slideRacker", "zig_racker", meta)
        return ("controls", "extended_mag_release", meta)

    if category == "magazines":
        if "170mm" in handle:
            return ("magBasePad", "open_170mm", {"is170mm": True})
        if "extended" in handle or "limcat" in handle:
            return ("magBasePad", "extended_plus2", {"is170mm": False})
        return ("magBasePad", "standard_pad", {"is170mm": False})

    return ("internal", "internal_upgrade", meta)


def assign_ipsc_compliance(category: str, handle: str, part_slot: str, style_key: str) -> tuple[list[str], str]:
    if category == "compensators":
        return (["open"], "只限 Open 組別：Standard 組別嚴禁外掛槍口制退器 (Compensator)。")
    if category == "optics_mounts":
        return (["open"], "只限 Open 組別：Standard 組別禁止光學紅點鏡及槍架鏡橋。")
    if category == "controls":
        if part_slot == "thumbRest":
            return (["open"], "只限 Open 組別：外凸拇指托 (Thumb Rest / Gas Pedal) 不符合 Standard 組別規範及 45mm 盒寬。")
        if part_slot == "slideRacker":
            return (["open"], "只限 Open 組別：凸出式滑套拉柄會超出 Standard 45mm 盒規限制。")
        return (["open", "standard"], "Open 及 Standard 通用：加大彈匣釋放鈕須確保不超 45mm 盒寬。")
    if category == "magazines":
        if style_key == "open_170mm":
            return (["open"], "只限 Open 組別：170mm 加長彈匣／底板（起射上限 28 發），會超出 Standard 150mm 盒高。")
        if style_key == "extended_plus2":
            return (["open", "standard"], "Open 通用；用於 Standard 時須放入 225×150×45mm 量盒且下凸不超 20mm（上限 18 發）。")
        return (["open", "standard"], "Open 及 Standard 通用：標準比賽彈匣／底板，Standard 須符合 18 發裝彈上限及盒規。")
    if category == "slides":
        if any(k in handle for k in ["open", "hybrid", "split", "saber-cat", "tigercat", "3dp-7", "3dp-6", "flatline", "flateline", "comp"]):
            return (["open"], "Open 比賽專用滑套（含一體制退器、混合開孔、分體或 6\"/7\" 加長開放結構），只限 Open 組別。")
        return (["open", "standard"], "Open 及 Standard 通用：CNC／輕量化比賽滑套，配合機械／光纖瞄具及 225mm 盒長可合規出戰 Standard。")
    if category == "magwells":
        if any(k in handle for k in ["xl", "hugh", "huge", "enlarged"]):
            return (["open", "standard"], "Open 必備超大喇叭口；用於 Standard 時須確認總寬度不超過 45mm 測試盒。")
        return (["open", "standard"], "Open 及 Standard 通用（須符合 225×150×45mm 標準測試盒尺寸）。")
    if category == "sights":
        return (["standard", "open"], "Standard 組別必備機械／光纖瞄具；Open 組別通常改用紅點鏡。")
    return (["open", "standard"], "Open 及 Standard 通用：符合 HK IPSC Action Air Hi-Capa 2011 規範（Standard 須配合盒規檢驗）。")


def detect_kit_spec(part: dict) -> dict | None:
    """
    Detect whether a catalog item is a multi-component bundled kit/set that must NOT be
    split into loose slots (e.g., Limcat Open Slide Kit, Slide & Frame Kit, Sight Tracker Set,
    Compensator Outer Barrel Kit). Safe and idempotent on both fresh & already-classified items.
    """
    cat = part.get("category", "")
    if cat not in ("slides", "compensators", "kits"):
        return None

    name = part.get("name", "")
    low = name.lower()
    price_usd = float(part.get("priceUsd") or 0)
    base_slide_style = part.get("styleKey") or "limcat_open"
    if base_slide_style not in (
        "drblack_type_y", "hypertek_sight_tracker", "edge_shield_hex",
        "limcat_open", "edge_mega", "gsb_2k11", "split_naviara", "lacapa_hyper",
    ):
        base_slide_style = "limcat_open"

    slide_len = "4.3" if ("4.3" in low or "4-3" in low) else "5.1"

    # 1. One-piece Compensator + Outer Barrel Kit
    if ("compensator" in low and "outer barrel" in low) and "slide" not in low:
        slots = ["outerBarrel", "compensator"]
        return {
            "kitType": "barrel_comp_kit",
            "kitTypeLabelZh": KIT_TYPE_LABELS_ZH["barrel_comp_kit"],
            "includedSlots": slots,
            "includedLabelsZh": [SLOT_LABELS_ZH[s] for s in slots],
            "presetConfig": {
                "division": "open",
                "slideLength": slide_len,
                "outerBarrel": "threaded",
                "compensator": "revanchist_open",
            },
        }

    # 2. Slide & Frame Kits (with or without Open Comp/Barrel)
    if any(k in low for k in ["slide & frame", "slide and frame", "frame kit", "w/ long dust cover frame"]):
        is_open = any(k in low for k in ["imm", "open", "comp", '7"'])
        frame_style = "tactical_39" if "3.9" in low else "full_51"
        if is_open:
            slots = ["slide", "frame", "outerBarrel", "compensator"]
            comp_style = "inf_2port" if ("imm" in low or "inf " in low) else "limcat_3port"
            return {
                "kitType": "open_slide_frame_kit",
                "kitTypeLabelZh": KIT_TYPE_LABELS_ZH["open_slide_frame_kit"],
                "includedSlots": slots,
                "includedLabelsZh": [SLOT_LABELS_ZH[s] for s in slots],
                "presetConfig": {
                    "division": "open",
                    "slideLength": slide_len,
                    "slideStyle": base_slide_style,
                    "frameStyle": frame_style,
                    "outerBarrel": "fluted",
                    "compensator": comp_style,
                },
            }
        slots = ["slide", "frame"]
        return {
            "kitType": "slide_frame_kit",
            "kitTypeLabelZh": KIT_TYPE_LABELS_ZH["slide_frame_kit"],
            "includedSlots": slots,
            "includedLabelsZh": [SLOT_LABELS_ZH[s] for s in slots],
            "presetConfig": {
                "slideLength": slide_len,
                "slideStyle": base_slide_style,
                "frameStyle": frame_style,
            },
        }

    # 3. Open Slide Kits / Comp Slide Sets (Slide + Outer Barrel + Compensator)
    is_kit_word = any(k in low for k in ["kit", "set", "with comp", "gold comp", "comp optic slide"])
    is_open_comp = any(k in low for k in [
        "open slide", "saber cat", "sabercat", "tigercat", "imm ", "smoking holes",
        "dvc steel open", "carry comp", "concealed comp", "pit viper",
        "combat master style open", '7" open', '6" open', '7" lim style',
        '4.3" hybrid slide kit', "tactical kit set", "inf style open slide kit",
        "2k11 comp optic slide",
    ])
    if is_kit_word and is_open_comp:
        slots = ["slide", "outerBarrel", "compensator"]
        if any(k in low for k in ["limcat", "saber", "lim style", "tigercat"]):
            comp_style = "limcat_3port"
        elif any(k in low for k in ["imm ", "inf ", "inf-"]):
            comp_style = "inf_2port"
        elif any(k in low for k in ["stac", "carry comp", "concealed comp", "pit viper", "dvc", "costa", "2k11"]):
            comp_style = "rev_stac"
        else:
            comp_style = "revanchist_open"
        barrel_style = "threaded" if "thread" in low else "fluted"
        return {
            "kitType": "open_slide_kit",
            "kitTypeLabelZh": KIT_TYPE_LABELS_ZH["open_slide_kit"],
            "includedSlots": slots,
            "includedLabelsZh": [SLOT_LABELS_ZH[s] for s in slots],
            "presetConfig": {
                "division": "open",
                "slideLength": slide_len,
                "slideStyle": base_slide_style,
                "outerBarrel": barrel_style,
                "compensator": comp_style,
            },
        }

    # 4. Sight Tracker & Standard / Optic Division Slide + Outer Barrel Kits
    is_sight_tracker_bundle = ("sight tracker" in low) and (is_kit_word or price_usd >= 200)
    is_named_slide_barrel_kit = is_kit_word and any(k in low for k in [
        "tracker standard", "tracker optics", "optic division slide kit",
        "optics slide kit", "double tap 2011 slide kit",
    ])
    if is_sight_tracker_bundle or is_named_slide_barrel_kit:
        slots = ["slide", "outerBarrel"]
        slide_style = "hypertek_sight_tracker" if "tracker" in low else base_slide_style
        barrel_style = "threaded" if "thread" in low else "bull"
        return {
            "kitType": "slide_barrel_kit",
            "kitTypeLabelZh": KIT_TYPE_LABELS_ZH["slide_barrel_kit"],
            "includedSlots": slots,
            "includedLabelsZh": [SLOT_LABELS_ZH[s] for s in slots],
            "presetConfig": {
                "slideLength": slide_len,
                "slideStyle": slide_style,
                "outerBarrel": barrel_style,
            },
        }

    return None


def apply_kit_classification(part: dict) -> dict:
    """Promote multi-part kits into category='kits' with structured kitSpec & accurate IPSC compliance."""
    kit_spec = detect_kit_spec(part)
    if not kit_spec:
        part.pop("kitSpec", None)
        return part

    part["category"] = "kits"
    part["categoryLabelZh"] = CATEGORY_META["kits"]["labelZh"]
    part["partSlot"] = "kit"
    part["kitSpec"] = kit_spec

    included_txt = " ＋ ".join(kit_spec["includedLabelsZh"])
    if kit_spec["kitType"] in ("open_slide_frame_kit", "open_slide_kit", "barrel_comp_kit"):
        part["divisions"] = ["open"]
        part["complianceNotes"] = f"完整 Open 套件（內含：{included_txt}），整組配單唔拆散；含制退器或 Open 結構只限 Open 組別。"
    else:
        part["divisions"] = ["open", "standard"]
        part["complianceNotes"] = f"完整套裝（內含：{included_txt}），整組配單唔拆散；Open 及 Standard 通用（Standard 須配合 225×150×45mm 盒規及機械瞄具）。"
    return part


def normalize_dedup_key(name: str) -> str:
    color_only = re.compile(
        r"(?:\(\s*(?:black|silver|gold|red|blue|purple|grey|gray|green|orange|pink|bronze|tan|fde|brown|bk|sv|gd|rd|bl|pu)\s*\)|\s*-\s*(?:black|silver|gold|red|blue|purple|grey|gray|green|orange|pink|bronze|tan|fde|brown|2\s*tone)\b)",
        re.I,
    )
    cleaned = color_only.sub("", name)
    cleaned = re.sub(r"\s+", " ", cleaned).strip().lower()
    return cleaned


def build_markdown_doc(parts: list[dict]) -> str:
    jk_count = sum(1 for p in parts if p.get("store") != "Bang Bang")
    bb_count = sum(1 for p in parts if p.get("store") == "Bang Bang")
    lines = [
        "# HK IPSC Action Air (Hi-Capa 2011) 合規改裝零件總表（J.K. ARMY × Bang Bang Airsoft）",
        "",
        f"> 資料來源：[J.K. ARMY](https://shop.jkarmy.com)（{jk_count} 件）＋ [Bang Bang Airsoft](https://www.bangbang.com.hk)（{bb_count} 件）",
        f"> 本精選庫共收錄 **{len(parts)} 件** 香港 IPSC Action Air 實戰 Hi-Capa 2011 零件與完整套件，涵蓋 {len(CATEGORY_META)} 大分類（匯率以 1 USD ≈ 7.80 HKD 換算）。",
        "",
        "## HK IPSC Action Air（HKAPSC）組別合規速查",
        "",
        "| 組別 Division | 適用 Hi-Capa? | 紅點鏡 Red Dot | 槍口制退器 Comp | 拇指托 / 拉柄 | 測試盒尺寸限制 | 彈匣上限 |",
        "| :--- | :---: | :---: | :---: | :---: | :---: | :---: |",
        "| **Open（公開組）** | ✅ 主力賽槍 | ✅ 允許（Frame / Slide） | ✅ 允許 | ✅ 允許 | 無上限 | ≤ 170mm，起射 28 發 |",
        "| **Standard（標準組）** | ✅ 5.1 / 4.3 | ❌ 禁止 | ❌ 禁止 | ❌ 禁止凸出 | **225 × 150 × 45 mm** | 下凸 ≤ 20mm，起射 18 發 |",
        "| **Classic（經典組）** | ❌ 須單排 1911 | ❌ 禁止 | ❌ 禁止 | ❌ 禁止 | 225 × 150 × 45 mm | 起射 10 發（Magwell 寬 ≤ 35mm） |",
        "| **Production（原廠組）** | ❌ 禁 SAO 單動 | ❌ 禁止（PO 除外） | ❌ 禁止 | ❌ 禁止 | 原廠批准清單 | 起射 15 發（通常用 CZ / Glock） |",
        "",
        "---",
        "",
    ]

    for cat_key, meta in CATEGORY_META.items():
        cat_parts = [p for p in parts if p["category"] == cat_key]
        if not cat_parts:
            continue
        lines.append(f"## {meta['labelZh']}（{len(cat_parts)} 件）")
        lines.append("")
        lines.append("| 商店 | 品牌 | 零件名稱 | 價錢 (HKD / USD) | 適用組別 | 可選顏色 / 表面 | 庫存 | 合規備註 |")
        lines.append("| :---: | :--- | :--- | :---: | :---: | :--- | :---: | :--- |")
        for p in cat_parts:
            store = p.get("store", "J.K. ARMY")
            divs = " / ".join(d.upper() for d in p["divisions"])
            finishes = ", ".join(p["finishes"][:5]) + ("..." if len(p["finishes"]) > 5 else "")
            stock = "✅ 現貨" if p["inStock"] else "⏳ 暫缺"
            price_str = f"HK${p['priceHkd']} / US${p['priceUsd']:.2f}" if p["priceUsd"] > 0 else "暫缺待定"
            name_link = f"[{p['name'].replace('|', '-')}]({p['url']})"
            note_txt = p["complianceNotes"]
            if p.get("kitSpec"):
                note_txt = f"**【套裝】** {note_txt}"
            lines.append(
                f"| {store} | {p['brand']} | {name_link} | {price_str} | {divs} | {finishes} | {stock} | {note_txt} |"
            )
        lines.append("")

    return "\n".join(lines)


def map_guide_rod_style(title: str) -> tuple[str, dict]:
    low = title.lower()
    meta = {"length": "4.3" if "4.3" in low else "5.1"}
    if "tornado" in low:
        return ("lacapa_tornado", meta)
    if any(k in low for k in ["tungsten", "heavy", "gunsmith bros", "airsoft masterpiece", "guarder", "unicorn", "mwc"]):
        if "plug" not in low:
            return ("keketac_tungsten", meta)
    if any(k in low for k in ["nexxspeed", "aga", "xtreme", "dr. black", "dr black", "plug"]):
        return ("nexxspeed_fluted", meta)
    return ("cowcow_rm1", meta)


def build_guide_rod_parts(existing_urls: set[str]) -> tuple[list[dict], list[dict]]:
    """Build curated Guide Rod & Guide Plug parts from both J.K. ARMY & Bang Bang Airsoft."""
    if not GUIDE_RODS_SOURCE.exists():
        return [], []
    src = json.loads(GUIDE_RODS_SOURCE.read_text(encoding="utf-8"))
    jk_rods = []
    bb_rods = []
    seen_norm_jk = set()
    seen_norm_bb = set()

    for r in src.get("jk", []):
        url = r.get("url", "")
        title = re.sub(r"\s+", " ", r.get("title", "")).strip()
        if not url or url in existing_urls or not title:
            continue
        price_usd = round(float(r.get("price_usd") or 0), 2)
        if price_usd <= 0 or price_usd >= 5000:
            continue
        norm = normalize_dedup_key(title)
        if norm in seen_norm_jk:
            continue
        seen_norm_jk.add(norm)
        existing_urls.add(url)
        style_key, meta = map_guide_rod_style(title)
        brand = detect_brand(url, title)
        if brand == "Bang Bang":
            brand = "CowCow" if title.lower().startswith("cow ") else title.split(" ")[0]
        jk_rods.append({
            "name": title,
            "brand": brand,
            "store": "J.K. ARMY",
            "category": "guide_rods",
            "categoryLabelZh": CATEGORY_META["guide_rods"]["labelZh"],
            "partSlot": "guideRod",
            "styleKey": style_key,
            "priceUsd": price_usd,
            "priceHkd": round(price_usd * HKD_RATE),
            "priceTbd": False,
            "finishes": detect_finishes(url, title),
            "divisions": ["open", "standard"],
            "complianceNotes": "Open 及 Standard 通用：獨立回膛桿／導桿帽組件，不超出槍口即完全符合 Standard 225mm 盒規。",
            "inStock": bool(r.get("in_stock")),
            "url": url,
            "meta": meta,
            "isFeatured": brand in {"CowCow", "LA Capa Customs", "Revanchist", "NexxSpeed", "Gunsmith Bros", "Airsoft Masterpiece"},
        })

    for r in src.get("bb", []):
        url = r.get("url", "")
        handle = r.get("handle", "")
        if not url or url in existing_urls or not r.get("image_url"):
            continue
        title = r.get("title", "").strip()
        if not title or re.search(r"[\u4e00-\u9fff]", title):
            title = slug_to_clean_english_title(handle)
        title = re.sub(r"\bRevant(?:i|c)?hist\b", "Revanchist", title, flags=re.I)
        title = re.sub(r"\s+", " ", title).strip()
        price_hkd = round(float(r.get("price_hkd") or 0))
        if price_hkd <= 0:
            continue
        norm = normalize_dedup_key(title)
        if norm in seen_norm_bb:
            continue
        seen_norm_bb.add(norm)
        existing_urls.add(url)
        style_key, meta = map_guide_rod_style(title)
        brand = detect_brand(handle, title)
        bb_rods.append({
            "name": title,
            "brand": brand,
            "store": "Bang Bang",
            "category": "guide_rods",
            "categoryLabelZh": CATEGORY_META["guide_rods"]["labelZh"],
            "partSlot": "guideRod",
            "styleKey": style_key,
            "priceUsd": round(price_hkd / HKD_RATE, 2),
            "priceHkd": price_hkd,
            "priceTbd": False,
            "finishes": detect_finishes(handle, title),
            "divisions": ["open", "standard"],
            "complianceNotes": "Open 及 Standard 通用：獨立回膛桿／導桿帽組件，不超出槍口即完全符合 Standard 225mm 盒規。",
            "inStock": bool(r.get("in_stock")),
            "url": url,
            "imageUrl": r["image_url"],
            "meta": meta,
            "isFeatured": bool(r.get("in_stock") or brand in {"KEKE TAC", "CowCow", "Dr. Black", "Revanchist"}),
        })

    jk_rods.sort(key=lambda x: (not x["inStock"], not x["isFeatured"], -x["priceUsd"]))
    bb_rods.sort(key=lambda x: (not x["inStock"], not x["isFeatured"], -x["priceHkd"]))
    for idx, p in enumerate(jk_rods, 1):
        p["id"] = f"jk-grd-{idx:03d}"
    for idx, p in enumerate(bb_rods, 1):
        p["id"] = f"bb-grd-{idx:03d}"
    return jk_rods[:16], bb_rods[:16]


def main():
    existing_payload = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    # Keep all J.K. ARMY parts intact (idempotent if re-run) & apply unified kit + guide_rod classification
    jk_parts = [
        p for p in existing_payload["parts"]
        if p.get("store") != "Bang Bang" and not p["id"].startswith("bb-") and not p["id"].startswith("jk-grd-")
    ]
    for p in jk_parts:
        p["store"] = "J.K. ARMY"
        if p["category"] == "internals" and "guide rod" in p["name"].lower():
            style_key, meta = map_guide_rod_style(p["name"])
            p["category"] = "guide_rods"
            p["categoryLabelZh"] = CATEGORY_META["guide_rods"]["labelZh"]
            p["partSlot"] = "guideRod"
            p["styleKey"] = style_key
            p["meta"] = meta
            p["complianceNotes"] = "Open 及 Standard 通用：獨立回膛桿／導桿帽組件，不超出槍口即完全符合 Standard 225mm 盒規。"
        apply_kit_classification(p)

    # Load Bang Bang source (save a clean copy into data/ for reproducibility)
    if BB_RAW_FILE.exists():
        raw_bb = json.loads(BB_RAW_FILE.read_text(encoding="utf-8"))
        BB_SAVED_DATA.write_text(json.dumps(raw_bb, indent=2, ensure_ascii=False), encoding="utf-8")
    else:
        raw_bb = json.loads(BB_SAVED_DATA.read_text(encoding="utf-8"))

    # Filter & transform Bang Bang exterior parts
    bb_candidates = []
    for item in raw_bb:
        if not is_valid_bb_ipsc_exterior_part(item):
            continue
        handle = item["handle"]
        title = item["title"].strip() if item.get("is_en") else slug_to_clean_english_title(handle)
        # Clean up minor typos from store titles
        title = re.sub(r"\bRevant(?:i|c)?hist\b", "Revanchist", title, flags=re.I)
        title = re.sub(r"\s+", " ", title).strip()

        cat = classify_bb_category(handle, title)
        if not cat or cat == "internals":
            continue

        part_slot, style_key, extra_meta = assign_3d_mapping_bb(cat, handle, title)
        divisions, notes = assign_ipsc_compliance(cat, handle, part_slot, style_key)
        price_hkd = round(float(item["price_hkd"]))
        price_usd = round(price_hkd / HKD_RATE, 2)
        brand = detect_brand(handle, title)
        finishes = detect_finishes(handle, title)

        cand = {
            "name": title,
            "brand": brand,
            "store": "Bang Bang",
            "category": cat,
            "categoryLabelZh": CATEGORY_META[cat]["labelZh"],
            "partSlot": part_slot,
            "styleKey": style_key,
            "priceUsd": price_usd,
            "priceHkd": price_hkd,
            "priceTbd": False,
            "finishes": finishes,
            "divisions": divisions,
            "complianceNotes": notes,
            "inStock": bool(item.get("in_stock")),
            "url": item["url"],
            "imageUrl": item["image_url"],
            "meta": extra_meta,
            "isFeatured": bool(item.get("in_stock") and brand in {"Dr. Black", "Hypertek", "Revanchist", "EDGE", "LA Capa Customs", "EMG Staccato", "Double Alpha Academy"}),
        }
        apply_kit_classification(cand)
        bb_candidates.append(cand)

    # Deduplicate single-color Bang Bang variants (prefer iconic flagship styles, in-stock, clean EN)
    flagship_styles = {"hypertek_sight_tracker", "edge_shield_hex", "drblack_type_y", "split_naviara", "hexcut", "drblack_skeleton", "staccato_master", "rev_stac", "inf_bridge", "drblack_anvil", "rev_type_h", "rev_ts_pedal", "drblack_type_c"}
    must_keep_styles = {"edge_shield_hex", "hypertek_sight_tracker"}
    bb_candidates.sort(key=lambda x: (
        x["styleKey"] not in must_keep_styles,
        not x["inStock"],
        x["styleKey"] not in flagship_styles,
        not x["isFeatured"],
        x["category"],
        -x["priceHkd"],
        x["name"],
    ))
    seen_norm = set()
    seen_urls = {p["url"] for p in jk_parts}
    curated_bb = []

    # Per-category generous cap so catalog stays super crisp, rich, and balanced
    per_cat_count = {}
    per_cat_cap = {
        "kits": 24,
        "slides": 26,
        "frames": 14,
        "grips": 12,
        "outer_barrels": 16,
        "compensators": 8,
        "magwells": 16,
        "triggers": 10,
        "hammers_safeties": 14,
        "sights": 6,
        "optics_mounts": 12,
        "controls": 14,
        "magazines": 12,
    }

    for p in bb_candidates:
        if p["url"] in seen_urls:
            continue
        norm = f"{p['category']}|{normalize_dedup_key(p['name'])}"
        if norm in seen_norm:
            continue
        c = p["category"]
        if per_cat_count.get(c, 0) >= per_cat_cap.get(c, 15):
            continue
        seen_norm.add(norm)
        seen_urls.add(p["url"])
        per_cat_count[c] = per_cat_count.get(c, 0) + 1
        curated_bb.append(p)

    # Assign stable sequential Bang Bang IDs
    for idx, p in enumerate(curated_bb, 1):
        p["id"] = f"bb-{p['category'][:3]}-{idx:03d}"

    # Add curated Guide Rods & Guide Plugs from BOTH J.K. ARMY & Bang Bang Airsoft!
    jk_guide_rods, bb_guide_rods = build_guide_rod_parts(seen_urls)
    jk_parts.extend(jk_guide_rods)
    curated_bb.extend(bb_guide_rods)

    # Merge JK Army + Bang Bang grouped nicely by category order
    merged = []
    for cat_key in CATEGORY_META:
        cat_jk = [p for p in jk_parts if p["category"] == cat_key]
        cat_bb = [p for p in curated_bb if p["category"] == cat_key]
        # Keep existing JK featured items + Bang Bang featured in-stock items interleaved cleanly
        merged.extend(cat_jk)
        merged.extend(cat_bb)

    payload = {
        "source": "https://shop.jkarmy.com & https://www.bangbang.com.hk",
        "sources": [
            {"name": "J.K. ARMY", "url": "https://shop.jkarmy.com"},
            {"name": "Bang Bang Airsoft", "url": "https://www.bangbang.com.hk"},
        ],
        "currencyRateHkd": HKD_RATE,
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%S+08:00"),
        "totalParts": len(merged),
        "categories": [
            {"key": k, "labelZh": v["labelZh"], "labelEn": v["labelEn"], "slot": v["slot"]}
            for k, v in CATEGORY_META.items()
        ],
        "parts": merged,
    }

    DATA_FILE.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    DOCS_FILE.write_text(build_markdown_doc(merged), encoding="utf-8")

    print(f"Merged catalog saved -> {DATA_FILE}")
    print(f"Total parts: {len(merged)} (J.K. ARMY: {len(jk_parts)} | Bang Bang: {len(curated_bb)})")
    for cat_key in CATEGORY_META:
        j = sum(1 for p in jk_parts if p["category"] == cat_key)
        b = sum(1 for p in curated_bb if p["category"] == cat_key)
        print(f"  - {cat_key:18s}: total {j+b:3d} (JK: {j:2d}, BB: {b:2d})")


if __name__ == "__main__":
    main()
