#!/usr/bin/env python3
"""
Fetch and curate ~100-115 real HK IPSC Action Air (Hi-Capa 2011 & Competition)
parts directly from https://shop.jkarmy.com.

Outputs:
  - data/jkarmy_ipsc_parts.json
  - docs/hk_ipsc_jkarmy_parts.md
"""

import concurrent.futures
import html as html_lib
import json
import os
import re
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_OUT = ROOT / "data" / "jkarmy_ipsc_parts.json"
DOCS_OUT = ROOT / "docs" / "hk_ipsc_jkarmy_parts.md"

HKD_RATE = 7.80
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}

# Verified signature JK Army IPSC Hi-Capa product URLs to always include
SEED_URLS = [
    # Slides
    ("slides", "https://shop.jkarmy.com/edge-sl013.html"),
    ("slides", "https://shop.jkarmy.com/gunsmith-bros-aluminum-kimber-style-2k11-comp-optic-slide-for-marui-tm-hi-capa-gbbp-series.html"),
    ("slides", "https://shop.jkarmy.com/ctm-naviara-split-slide-for-marui-tm-hi-capa-5-1-gbbp-series.html"),
    ("slides", "https://shop.jkarmy.com/lcc-hy-51sl.html"),
    ("slides", "https://shop.jkarmy.com/5ku-gb-656.html"),
    # Frames
    ("frames", "https://shop.jkarmy.com/ctm-cnc-x-fire-frame-for-hi-capa-gbbp-series.html"),
    ("frames", "https://shop.jkarmy.com/edge-sf002-39.html"),
    ("frames", "https://shop.jkarmy.com/gs-tm-fm-svrif.html"),
    # Grips
    ("grips", "https://shop.jkarmy.com/gs-tm-ag-svcbs.html"),
    ("grips", "https://shop.jkarmy.com/gs-tm-ag-vm.html"),
    ("grips", "https://shop.jkarmy.com/sa-hcp059.html"),
    ("grips", "https://shop.jkarmy.com/jka-jkac-0060.html"),
    ("grips", "https://shop.jkarmy.com/gd-g-capa-100.html"),
    # Outer Barrels
    ("outer_barrels", "https://shop.jkarmy.com/cow-stainless-steel-45-acp-mark-5-1-11mm-cw-threaded-outer-barrel-for-marui-tm-hi-capa-5-1-gbbp-series.html"),
    ("outer_barrels", "https://shop.jkarmy.com/db-43-aob-td-rd.html"),
    # Compensators
    ("compensators", "https://shop.jkarmy.com/ra-10410-10411-10412.html"),
    ("compensators", "https://shop.jkarmy.com/sa-hcp009.html"),
    # Magwells
    ("magwells", "https://shop.jkarmy.com/am-mw-hif.html"),
    ("magwells", "https://shop.jkarmy.com/mechanics-guy-aluminium-2011-type-magwell-for-marui-tm-hi-capa-gbbp-series-for-aluminum-grip-only.html"),
    ("magwells", "https://shop.jkarmy.com/gs-tm-mw-svn.html"),
    # Triggers
    ("triggers", "https://shop.jkarmy.com/revanchist-cnc-aluminum-flat-trigger-type-l-for-marui-tm-hi-capa-gbbp-series.html"),
    # Hammers & Safeties
    ("hammers_safeties", "https://shop.jkarmy.com/am-hp-tmhc-s3.html"),
    ("hammers_safeties", "https://shop.jkarmy.com/cct-tmhc-190-191.html"),
    ("hammers_safeties", "https://shop.jkarmy.com/airsoft-masterpiece-am-steel-grip-safety-infinity-signature-for-tokyo-marui-tm-hi-capa-1911-meu-gbbp.html"),
    ("hammers_safeties", "https://shop.jkarmy.com/airsoft-masterpiece-am-steel-thumb-safety-type-4-for-tokyo-marui-tm-hi-capa-1911-meu-gbbp.html"),
    # Sights
    ("sights", "https://shop.jkarmy.com/bbt-tmhc-001.html"),
    ("sights", "https://shop.jkarmy.com/gs-tm-ars-stif.html"),
    # Optics & Mounts
    ("optics_mounts", "https://shop.jkarmy.com/5ku-c-more-90-degree-mount-base-type-4-for-tm-we-hi-capa-gbbp-series.html"),
    ("optics_mounts", "https://shop.jkarmy.com/revanchist-cnc-aluminum-inf-style-universal-optic-mount-version-2-for-marui-tm-hi-capa-gbbp-series.html"),
    ("optics_mounts", "https://shop.jkarmy.com/nutrek-optics-alpha-core-1x30x22-large-window-rmr-reflex-red-dot-sight-2moa-6moa-dot.html"),
    # Controls (Cocking handles & Thumb rests)
    ("controls", "https://shop.jkarmy.com/mechanics-guy-zig-racker-slide-cocking-handle-for-marui-tm-hi-capa-gbbp-series.html"),
    ("controls", "https://shop.jkarmy.com/sek-inf-tbsr.html"),
    ("controls", "https://shop.jkarmy.com/ra-10374-375-376-377-378-379.html"),
    ("controls", "https://shop.jkarmy.com/keke-0013.html"),
    # Mag & Basepads
    ("magazines", "https://shop.jkarmy.com/ctm-cnc-aluminum-apex-magazine-extension-plate-for-marui-tm-hi-capa-gbbp-series.html"),
    ("magazines", "https://shop.jkarmy.com/mcgpn-mcg-bp-mbx-ti.html"),
    ("magazines", "https://shop.jkarmy.com/jdg-hi-capa-compmag-31-rounds-performance-ver.html"),
    ("magazines", "https://shop.jkarmy.com/jdg-hi-capa-compmag-40-rounds-170mm-one-piece.html"),
    # Internals
    ("internals", "https://shop.jkarmy.com/edge-bbh2.html"),
    ("internals", "https://shop.jkarmy.com/gs-tm-rsg-51.html"),
    ("internals", "https://shop.jkarmy.com/4uad-tdc-003.html"),
    ("internals", "https://shop.jkarmy.com/dr-black-6-01mm-aluminum-inner-barrel-for-gbb-l-97mm-hi-capa-4-3-size.html"),
    ("internals", "https://shop.jkarmy.com/ns-sbhi.html"),
]

# Category listing pages on shop.jkarmy.com (IPSC / Race Gun catalog + subcategory pages)
CATEGORY_PAGES = [
    # Main IPSC / Race Gun Parts catalog (pages 1..14)
    *[("internals", f"https://shop.jkarmy.com/airsoft-parts/ipsc-race-gun-parts.html?p={i}") for i in range(1, 15)],
    # Targeted Hi-Capa & IPSC subcategory pages
    ("slides", "https://shop.jkarmy.com/airsoft-parts/slide-kit-rails-html.html?p=1"),
    ("slides", "https://shop.jkarmy.com/airsoft-parts/slide-kit-rails-html.html?p=2"),
    ("slides", "https://shop.jkarmy.com/airsoft-parts/slide-kit-rails-html.html?p=3"),
    ("frames", "https://shop.jkarmy.com/airsoft-parts/frame-lower-upper-receiver.html?p=1"),
    ("frames", "https://shop.jkarmy.com/airsoft-parts/frame-lower-upper-receiver.html?p=2"),
    ("grips", "https://shop.jkarmy.com/airsoft-parts/foregrip-grip-bipods.html?p=1"),
    ("grips", "https://shop.jkarmy.com/airsoft-parts/foregrip-grip-bipods.html?p=2"),
    ("outer_barrels", "https://shop.jkarmy.com/airsoft-parts/outer-barrel-barrel-adapter-barrel-nut.html?p=1"),
    ("outer_barrels", "https://shop.jkarmy.com/airsoft-parts/outer-barrel-barrel-adapter-barrel-nut.html?p=2"),
    ("outer_barrels", "https://shop.jkarmy.com/airsoft-parts/outer-barrel-barrel-adapter-barrel-nut.html?p=3"),
    ("compensators", "https://shop.jkarmy.com/airsoft-parts/silencer-flash-hider-compensator-muzzle-devices.html?p=1"),
    ("compensators", "https://shop.jkarmy.com/airsoft-parts/silencer-flash-hider-compensator-muzzle-devices.html?p=2"),
    ("magwells", "https://shop.jkarmy.com/airsoft-parts/magbase-magwell-mag-extension.html?p=1"),
    ("magazines", "https://shop.jkarmy.com/airsoft-parts/magbase-magwell-mag-extension.html?p=2"),
    ("triggers", "https://shop.jkarmy.com/airsoft-parts/hammers-triggers-sear-firing-chassis-disconnector-knocker.html?p=1"),
    ("triggers", "https://shop.jkarmy.com/airsoft-parts/hammers-triggers-sear-firing-chassis-disconnector-knocker.html?p=2"),
    ("triggers", "https://shop.jkarmy.com/airsoft-parts/hammers-triggers-sear-firing-chassis-disconnector-knocker.html?p=3"),
    ("hammers_safeties", "https://shop.jkarmy.com/airsoft-parts/selector-safety-stop-related-slide-lock-ejector.html?p=1"),
    ("sights", "https://shop.jkarmy.com/airsoft-parts/front-rear-sight.html?p=1"),
    ("sights", "https://shop.jkarmy.com/airsoft-parts/front-rear-sight.html?p=2"),
    ("optics_mounts", "https://shop.jkarmy.com/airsoft-parts/mount-rings-sling-swivel-mount-base-riser-end-plate.html?p=1"),
    ("optics_mounts", "https://shop.jkarmy.com/airsoft-parts/cover-plate-rmr-plate-mount.html?p=1"),
    ("optics_mounts", "https://shop.jkarmy.com/accessories-airsoft/optics-airsoft/red-dots.html?p=1"),
    ("controls", "https://shop.jkarmy.com/airsoft-parts/charging-handle-cocking-handle.html?p=1"),
    ("controls", "https://shop.jkarmy.com/airsoft-parts/magazine-release-thumb-rest-magazine-catch.html?p=1"),
    ("internals", "https://shop.jkarmy.com/airsoft-parts/bolt-nozzle-housing-piston-bbu-bcg.html?p=1"),
    ("internals", "https://shop.jkarmy.com/airsoft-parts/spring-recoil-chamber-guide-rod-plug.html?p=1"),
    ("internals", "https://shop.jkarmy.com/airsoft-parts/hop-up-related.html?p=1"),
    ("internals", "https://shop.jkarmy.com/airsoft-parts/precision-inner-barrel.html?p=1"),
]

CATEGORY_META = {
    "slides": {"labelZh": "滑套 Slides", "labelEn": "Slides", "slot": "slide", "targetCount": 12},
    "frames": {"labelZh": "下身槍架 Frames", "labelEn": "Frames", "slot": "frame", "targetCount": 8},
    "grips": {"labelZh": "握把 Grips", "labelEn": "Grips", "slot": "grip", "targetCount": 9},
    "outer_barrels": {"labelZh": "外管 Outer Barrels", "labelEn": "Outer Barrels", "slot": "outerBarrel", "targetCount": 9},
    "compensators": {"labelZh": "槍口制退器 Compensators", "labelEn": "Compensators", "slot": "compensator", "targetCount": 7},
    "magwells": {"labelZh": "彈匣井 Magwells", "labelEn": "Magwells", "slot": "magwell", "targetCount": 8},
    "triggers": {"labelZh": "扳機 Triggers", "labelEn": "Triggers", "slot": "trigger", "targetCount": 8},
    "hammers_safeties": {"labelZh": "擊鎚與保險 Hammers & Safeties", "labelEn": "Hammers & Safeties", "slot": "hammer", "targetCount": 10},
    "sights": {"labelZh": "光纖準星照門 Fiber Sights", "labelEn": "Iron / Fiber Sights", "slot": "ironSights", "targetCount": 7},
    "optics_mounts": {"labelZh": "紅點鏡與鏡橋 Red Dots & Mounts", "labelEn": "Optics & Mounts", "slot": "optic", "targetCount": 10},
    "controls": {"labelZh": "拉柄與拇指托 Rackers & Thumb Rests", "labelEn": "Rackers & Thumb Rests", "slot": "controls", "targetCount": 9},
    "magazines": {"labelZh": "彈匣與加長底板 Mags & Base Pads", "labelEn": "Magazines & Base Pads", "slot": "magBasePad", "targetCount": 8},
    "internals": {"labelZh": "IPSC 必改內部件 Internal Upgrades", "labelEn": "Internal Upgrades", "slot": "internal", "targetCount": 12},
}

KNOWN_BRANDS = [
    ("Airsoft Masterpiece", ["airsoft masterpiece", " am "]),
    ("Gunsmith Bros", ["gunsmith bros", "gsb"]),
    ("EDGE", ["edge "]),
    ("CTM TAC", ["ctm ", "ctm-"]),
    ("CowCow", ["cowcow", "cow "]),
    ("LA Capa Customs", ["la capa", "lcc "]),
    ("Dr. Black", ["dr. black", "dr.black", "dr black"]),
    ("Revanchist", ["revanchist"]),
    ("5KU", ["5ku"]),
    ("Mechanics Guy", ["mechanics guy"]),
    ("SAVIA", ["savia"]),
    ("JDG", ["jdg "]),
    ("4UANTUM", ["4uantum"]),
    ("NexxSpeed", ["nexxspeed"]),
    ("Guarder", ["guarder"]),
    ("AIP", ["aip "]),
    ("Nine Ball / LayLax", ["nine ball", "laylax"]),
    ("BBT", ["bbt "]),
    ("Sekio", ["sekio"]),
    ("KEKE TAC", ["keke tac"]),
    ("NUTREK Optics", ["nutrek"]),
    ("Vector Optics", ["vector optics"]),
    ("Ace 1 Arms", ["ace 1 arms", "ace1arms"]),
    ("Holy Warrior", ["holy warrior"]),
    ("Guns Modify", ["guns modify"]),
    ("T-N.T.", ["t-n.t", "tnt "]),
    ("TTI", ["tti "]),
    ("Pro-Arms", ["pro-arms"]),
    ("CL Project", ["cl project"]),
    ("FPR", ["fpr "]),
    ("C&C Tac", ["c&c tac"]),
    ("Maple Leaf", ["maple leaf"]),
    ("J.K. ARMY Custom", ["jk army", "j.k. army", "tree bark stippling"]),
]

COLOR_KEYWORDS = [
    ("Black", ["black", "bk", "matte black", "glossy black"]),
    ("Silver", ["silver", "sv", "stainless", "chrome", "matte silver"]),
    ("Gold", ["gold", "gd", "tin", "brass"]),
    ("Red", ["red", "rd"]),
    ("Blue", ["blue", "bl", "sapphire"]),
    ("Purple", ["purple", "pu", "violet"]),
    ("Green", ["green", "gr", "od"]),
    ("Orange", ["orange", "or"]),
    ("Pink", ["pink", "magenta"]),
    ("Grey", ["grey", "gray", "titanium", "ti"]),
    ("2 Tone", ["2 tone", "two tone", "2-tone"]),
    ("Rainbow", ["rainbow", "oil slick"]),
    ("FDE", ["fde", "tan", "bronze", "copper"]),
]


def fetch_html(url: str, retries: int = 2) -> str:
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=22) as resp:
                return resp.read().decode("utf-8", "ignore")
        except Exception:
            if attempt < retries:
                time.sleep(0.8 * (attempt + 1))
    return ""


def clean_text(text: str) -> str:
    return re.sub(r"\s+", " ", html_lib.unescape(re.sub(r"<[^>]+>", " ", text))).strip()


def detect_brand(title: str) -> str:
    low = f" {title.lower()} "
    for brand, keys in KNOWN_BRANDS:
        if any(k in low for k in keys):
            return brand
    first = title.split(" ")[0]
    return first if len(first) > 1 else "J.K. ARMY"


def detect_finishes(title: str, page_html: str = "") -> list[str]:
    found = []
    # Try swatch option labels on product page
    if page_html:
        swatch_matches = re.findall(r'"label"\s*:\s*"([^"]{2,24})"\s*,\s*"products"', page_html)
        for s in swatch_matches:
            s_clean = s.strip()
            if s_clean and s_clean not in found and len(found) < 12:
                found.append(s_clean)
    if found:
        return found

    low = title.lower()
    for color, keys in COLOR_KEYWORDS:
        if any(re.search(rf"(?:^|\W){re.escape(k)}(?:$|\W)", low) for k in keys):
            if color not in found:
                found.append(color)
    if not found:
        if any(b in low for b in ["edge", "ctm", "revanchist", "la capa", "nexxspeed", "cow"]):
            return ["Black", "Silver", "Red", "Blue", "Gold", "Purple"]
        return ["Black", "Silver"]
    return found


def is_hicapa_or_optic(title: str, category: str) -> bool:
    low = title.lower()
    # Exclude non-pistol / unrelated platforms
    bad_terms = [
        "glock", "g17", "g18", "g19", "g34", "g45", "aap01", "aap-01", "shadow 2",
        "ts 2", "cz ", "p320", "m17", "m18", "m&p", "mp9", "ar15", "m4 ", "mws",
        "ak ", "gbbr", "rifle", "mp5", "scar", "vfc g", "umarex", "p226", "beretta",
        "m9 ", "usp", "hk45", "fnx", "px4", "action army", "hi-capa 1911 holster",
        "holster", "pouch", "belt", "target", "timer", "shirt", "patch", "bb ",
    ]
    if category == "optics_mounts":
        if any(k in low for k in ["rmr", "c-more", "cmore", "reflex", "red dot", "frenzy", "sro", "rts2", "optic mount", "hi-capa", "hicapa"]):
            if not any(b in low for b in ["glock", "g17", "shadow 2", "mws", "ar15", "m4 ", "rifle", "scope 1-", "3-9x", "magnifier", "acog", "eotech", "551", "552", "553", "exps", "lco", "t1 ", "t2 "]):
                return True
        return False

    if any(b in low for b in bad_terms):
        return False

    good_terms = ["hi-capa", "hicapa", "hi capa", "2011", "tmhc", "5.1", "4.3", "1911"]
    return any(g in low for g in good_terms)


def refine_category(raw_cat: str, title: str) -> str:
    low = title.lower()
    if any(k in low for k in ["split slide", "slide kit", "slide set", "open slide", "aluminum slide", "optic slide", "hyper slide", "cnc slide"]):
        if "guide" not in low and "stop" not in low and "racker" not in low and "cocking" not in low and "compensator" not in low:
            return "slides"
    if any(k in low for k in ["compensator", "compansator", "comp kit", "muzzle brake"]):
        if "slide" not in low:
            return "compensators"
    if any(k in low for k in ["outer barrel", "fixed barrel", "threaded barrel"]):
        return "outer_barrels"
    if any(k in low for k in ["magwell", "mag well"]):
        return "magwells"
    if any(k in low for k in ["compmag", "magazine", "magbase", "mag base", "base pad", "basepad", "bumper", "extension plate"]):
        if "release" not in low and "catch" not in low and "well" not in low:
            return "magazines"
    if any(k in low for k in ["thumbrest", "thumb rest", "racker", "cocking handle", "charging handle", "mag release", "magazine release", "magazine catch"]):
        return "controls"
    if any(k in low for k in ["c-more", "optic mount", "rmr", "red dot", "reflex", "mount base", "frenzy", "alpha core"]):
        return "optics_mounts"
    if any(k in low for k in ["fiber optic sight", "front sight", "rear sight", "fiber sight", "iron sight", "sight set"]):
        return "sights"
    if any(k in low for k in ["trigger"]):
        return "triggers"
    if any(k in low for k in ["hammer", "grip safety", "thumb safety", "slide stop", "sear", "beavertail"]):
        return "hammers_safeties"
    if any(k in low for k in ["grip"]) and "safety" not in low and "screw" not in low and "tape" not in low:
        return "grips"
    if any(k in low for k in ["frame", "chassis", "mid frame", "lower frame"]):
        return "frames"
    if any(k in low for k in ["bbu", "blowback", "guide rod", "recoil spring", "hop up", "hop-up", "inner barrel", "short stroke", "buffer", "nozzle", "piston"]):
        return "internals"
    return raw_cat


def assign_3d_mapping(category: str, title: str) -> tuple[str, str, dict]:
    """Return (partSlot, styleKey, metadata) to wire each real SKU into the 3D Hi-Capa engine."""
    low = title.lower()
    meta = {}

    if category == "slides":
        length = "4.3" if "4.3" in low else "5.1"
        meta["length"] = length
        if "split" in low or "naviara" in low:
            return ("slide", "split_naviara", meta)
        if "limcat" in low or "open" in low or "saber" in low:
            return ("slide", "limcat_open", meta)
        if "2k11" in low or "kimber" in low or "optic" in low:
            return ("slide", "gsb_2k11", meta)
        if "hyper" in low or "la capa" in low:
            return ("slide", "lacapa_hyper", meta)
        return ("slide", "edge_mega", meta)

    if category == "frames":
        if "x-fire" in low or "skeleton" in low:
            return ("frame", "ctm_xfire", {"length": "5.1"})
        if "3.9" in low or "tactical" in low or "rail" in low:
            return ("frame", "tactical_39", {"length": "4.3"})
        return ("frame", "full_51", {"length": "5.1"})

    if category == "grips":
        if "nexus" in low or "sandpaper" in low:
            return ("grip", "gsb_nexus", meta)
        if "vulcan" in low or "savia" in low or "aluminum" in low or "cnc" in low:
            return ("grip", "cnc_vulcan", meta)
        if "tree bark" in low or "stippl" in low:
            return ("grip", "stippled_treebark", meta)
        return ("grip", "polymer_classic", meta)

    if category == "outer_barrels":
        meta["length"] = "4.3" if "4.3" in low else "5.1"
        if "tornado" in low or "twist" in low or "spiral" in low:
            return ("outerBarrel", "tornado", meta)
        if "thread" in low or "11mm" in low:
            return ("outerBarrel", "threaded", meta)
        if "flute" in low or "dinging" in low or "cut" in low:
            return ("outerBarrel", "fluted", meta)
        return ("outerBarrel", "bull", meta)

    if category == "compensators":
        if "infinity" in low or "inf" in low or "savia" in low:
            return ("compensator", "inf_2port", meta)
        if "limcat" in low or "3 port" in low or "triple" in low:
            return ("compensator", "limcat_3port", meta)
        return ("compensator", "revanchist_open", meta)

    if category == "magwells":
        if "huge" in low or "open" in low:
            return ("magwell", "am_huge_inf", meta)
        if "2011" in low or "mechanics" in low:
            return ("magwell", "comp_2011", meta)
        return ("magwell", "inf_slim", meta)

    if category == "triggers":
        if "flat" in low or "straight" in low or "type l" in low:
            return ("trigger", "flat_type_l", meta)
        if "short" in low or "speed" in low:
            return ("trigger", "short_speed", meta)
        return ("trigger", "skeleton_curved", meta)

    if category == "hammers_safeties":
        if "grip safety" in low or "beavertail" in low:
            return ("gripSafety", "inf_beavertail", meta)
        if "thumb safety" in low or "ambi" in low:
            return ("thumbSafety", "ambi_comp", meta)
        if "slide stop" in low:
            return ("thumbSafety", "ambi_comp", meta)
        if "tiger" in low or "skeleton" in low:
            return ("hammer", "tiger_skeleton", meta)
        return ("hammer", "inf_ring", meta)

    if category == "sights":
        return ("ironSights", "fiber_optic", meta)

    if category == "optics_mounts":
        if "c-more" in low or "90 degree" in low or "optic mount" in low or "universal" in low or "limcat" in low:
            return ("optic", "cmore_90", meta)
        return ("optic", "rmr_slide", meta)

    if category == "controls":
        if "thumbrest" in low or "thumb rest" in low or "pedal" in low:
            if "pear" in low or "keke" in low:
                return ("thumbRest", "keke_pear", meta)
            return ("thumbRest", "rev_adjustable", meta)
        if "racker" in low or "cocking" in low or "charging" in low:
            if "tall" in low:
                return ("slideRacker", "tall_boy", meta)
            return ("slideRacker", "zig_racker", meta)
        return ("controls", "extended_mag_release", meta)

    if category == "magazines":
        if "170mm" in low or "40 round" in low or "long" in low:
            return ("magBasePad", "open_170mm", {"is170mm": True})
        if "extension" in low or "apex" in low or "plus" in low or "+2" in low:
            return ("magBasePad", "extended_plus2", {"is170mm": False})
        return ("magBasePad", "standard_pad", {"is170mm": False})

    return ("internal", "internal_upgrade", meta)


def assign_ipsc_compliance(category: str, title: str, part_slot: str, style_key: str) -> tuple[list[str], str]:
    """Return (divisions, complianceNotes) strictly aligned with HKAPSC / IPSC Action Air rules."""
    low = title.lower()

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
            return (["open"], "只限 Open 組別：170mm 加長彈匣（起射上限 28 發），會超出 Standard 150mm 盒高。")
        if style_key == "extended_plus2":
            return (["open", "standard"], "Open 通用；用於 Standard 時彈匣連底板須放入 225×150×45mm 量盒且下凸不超 20mm（上限 18 發）。")
        return (["open", "standard"], "Open 及 Standard 通用：標準比賽彈匣／底板，Standard 須符合 18 發裝彈上限及盒規。")

    if category == "slides":
        if "open" in low or "comp" in low or "limcat" in low or "split" in low:
            return (["open"], "Open 比賽專用滑套（含開孔制退或分體結構）；如裝配於 Standard 須確保無外掛制退器且符合 225mm 盒長。")
        return (["open", "standard"], "Open 及 Standard 通用：CNC 輕量化滑套，搭配機械準星即可合規出戰 Standard。")

    if category == "magwells":
        if "huge" in low:
            return (["open", "standard"], "Open 必備；用於 Standard 時須確認總寬度不超過 45mm 測試盒。")
        return (["open", "standard"], "Open 及 Standard 通用（須符合 225×150×45mm 標準測試盒尺寸）。")

    if category == "sights":
        return (["standard", "open"], "Standard 組別必備機械／光纖瞄具；Open 組別通常改用紅點鏡。")

    if category == "internals":
        return (["open", "standard"], "Open 及 Standard 通用內部改裝件：提升循環射速、氣密及彈道穩定度，不影響外部盒規。")

    return (["open", "standard"], "Open 及 Standard 通用：符合 HK IPSC Action Air Hi-Capa 2011 規範（Standard 須配合盒規檢驗）。")


def parse_product_page(url: str, hint_cat: str) -> dict | None:
    page_html = fetch_html(url)
    if not page_html:
        return None

    m_title = re.search(r'<h1[^>]*class="page-title"[^>]*>.*?<span[^>]*>(.*?)</span>', page_html, re.S)
    if not m_title:
        m_title = re.search(r"<title>(.*?)</title>", page_html, re.S)
    if not m_title:
        return None
    title = clean_text(m_title.group(1))
    title = re.sub(r"\s*\|\s*J\.?K\.?\s*ARMY.*$", "", title, flags=re.I).strip()
    if not title or "404" in title.lower():
        return None

    m_price = re.search(r'data-price-amount="([0-9.]+)"', page_html)
    if not m_price:
        m_price = re.search(r'"price"\s*:\s*"?([0-9.]+)"?', page_html)
    price_usd = round(float(m_price.group(1)), 2) if m_price else 0.0
    if price_usd <= 0:
        return None

    in_stock = not bool(re.search(r'class="stock unavailable"', page_html, re.I))
    finishes = detect_finishes(title, page_html)
    category = refine_category(hint_cat, title)
    if category not in CATEGORY_META:
        category = hint_cat

    part_slot, style_key, extra_meta = assign_3d_mapping(category, title)
    divisions, notes = assign_ipsc_compliance(category, title, part_slot, style_key)

    return {
        "name": title,
        "brand": detect_brand(title),
        "category": category,
        "categoryLabelZh": CATEGORY_META[category]["labelZh"],
        "partSlot": part_slot,
        "styleKey": style_key,
        "priceUsd": price_usd,
        "priceHkd": round(price_usd * HKD_RATE),
        "finishes": finishes,
        "divisions": divisions,
        "complianceNotes": notes,
        "inStock": in_stock,
        "url": url,
        "meta": extra_meta,
    }


def parse_listing_page(url: str, hint_cat: str) -> list[dict]:
    page_html = fetch_html(url)
    if not page_html:
        return []
    results = []
    items = re.findall(r'<li class="item product product-item">(.*?)</li>', page_html, re.S)
    for item in items:
        m_link = re.search(r'<a[^>]*class="product-item-link"[^>]*href="([^"]+)"[^>]*>(.*?)</a>', item, re.S)
        m_price = re.search(r'data-price-amount="([0-9.]+)"', item)
        if not m_link or not m_price:
            continue
        p_url = m_link.group(1).strip()
        title = clean_text(m_link.group(2))
        price_usd = round(float(m_price.group(1)), 2)
        if price_usd <= 0:
            continue
        if not is_hicapa_or_optic(title, hint_cat):
            continue

        cat = refine_category(hint_cat, title)
        if cat not in CATEGORY_META:
            cat = hint_cat
        in_stock = not ("unavailable" in item.lower() or "out of stock" in item.lower())
        part_slot, style_key, extra_meta = assign_3d_mapping(cat, title)
        divisions, notes = assign_ipsc_compliance(cat, title, part_slot, style_key)
        results.append({
            "name": title,
            "brand": detect_brand(title),
            "category": cat,
            "categoryLabelZh": CATEGORY_META[cat]["labelZh"],
            "partSlot": part_slot,
            "styleKey": style_key,
            "priceUsd": price_usd,
            "priceHkd": round(price_usd * HKD_RATE),
            "finishes": detect_finishes(title),
            "divisions": divisions,
            "complianceNotes": notes,
            "inStock": in_stock,
            "url": p_url,
            "meta": extra_meta,
        })
    return results


def build_markdown_doc(parts: list[dict]) -> str:
    lines = [
        "# HK IPSC Action Air (Hi-Capa 2011) 合規改裝零件總表（J.K. ARMY）",
        "",
        "> 資料來源：[https://shop.jkarmy.com](https://shop.jkarmy.com)（即時驗證商品連結與售價；匯率以 1 USD ≈ 7.80 HKD 換算）",
        f"> 本精選庫共收錄 **{len(parts)} 件** 香港 IPSC Action Air 最常用 Hi-Capa 2011 實物零件，涵蓋 13 大外部與內部升級分類。",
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
        lines.append("| 品牌 | 零件名稱 | 價錢 (USD / HKD) | 適用組別 | 可選顏色 / 表面 | 庫存 | 合規備註 |")
        lines.append("| :--- | :--- | :---: | :---: | :--- | :---: | :--- |")
        for p in cat_parts:
            divs = " / ".join(d.upper() for d in p["divisions"])
            finishes = ", ".join(p["finishes"][:5]) + ("..." if len(p["finishes"]) > 5 else "")
            stock = "✅ 現貨" if p["inStock"] else "⏳ 暫缺"
            name_link = f"[{p['name'].replace('|', '-')}]({p['url']})"
            lines.append(
                f"| {p['brand']} | {name_link} | US${p['priceUsd']:.2f} / HK${p['priceHkd']} | {divs} | {finishes} | {stock} | {p['complianceNotes']} |"
            )
        lines.append("")

    return "\n".join(lines)


def main():
    print("1/3 Fetching verified signature seed products from shop.jkarmy.com...")
    by_url: dict[str, dict] = {}
    seed_urls_set = set()

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        fut_to_seed = {ex.submit(parse_product_page, url, cat): (cat, url) for cat, url in SEED_URLS}
        for fut in concurrent.futures.as_completed(fut_to_seed):
            cat, url = fut_to_seed[fut]
            item = fut.result()
            if item:
                item["isFeatured"] = True
                by_url[item["url"]] = item
                seed_urls_set.add(item["url"])
    print(f"   Seed items verified: {len(by_url)} / {len(SEED_URLS)}")

    print("2/3 Fetching category pages from shop.jkarmy.com/airsoft-parts (IPSC filter)...")
    listing_items = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        fut_to_page = {ex.submit(parse_listing_page, url, cat): (cat, url) for cat, url in CATEGORY_PAGES}
        for fut in concurrent.futures.as_completed(fut_to_page):
            listing_items.extend(fut.result())
    print(f"   Raw Hi-Capa/Optic listing candidates: {len(listing_items)}")

    # Merge unique listing items
    for item in listing_items:
        if item["url"] not in by_url:
            item["isFeatured"] = False
            by_url[item["url"]] = item

    # Curate balanced ~105 items across all 13 categories (always keeping featured seeds & prioritizing in-stock diverse brands)
    curated: list[dict] = []
    for cat_key, meta in CATEGORY_META.items():
        pool = [p for p in by_url.values() if p["category"] == cat_key]
        # Sort: featured first, then in-stock, then price descending for top CNC parts
        pool.sort(key=lambda x: (not x.get("isFeatured", False), not x["inStock"], -x["priceUsd"]))

        selected = []
        seen_names = set()
        for p in pool:
            # Avoid near-duplicate color-only variants unless pool is small
            norm = re.sub(r"\([^)]*\)", "", p["name"]).strip().lower()[:48]
            if norm in seen_names and not p.get("isFeatured") and len(pool) > meta["targetCount"]:
                continue
            seen_names.add(norm)
            selected.append(p)
            if len(selected) >= meta["targetCount"]:
                break
        curated.extend(selected)

    # Assign stable sequential IDs
    for idx, p in enumerate(curated, 1):
        p["id"] = f"jk-{p['category'][:3]}-{idx:03d}"

    print(f"3/3 Writing {len(curated)} curated HK IPSC parts...")
    for cat_key, meta in CATEGORY_META.items():
        cnt = sum(1 for p in curated if p["category"] == cat_key)
        print(f"   - {cat_key:18s}: {cnt} items")

    DATA_OUT.parent.mkdir(parents=True, exist_ok=True)
    DOCS_OUT.parent.mkdir(parents=True, exist_ok=True)

    payload = {
        "source": "https://shop.jkarmy.com",
        "currencyRateHkd": HKD_RATE,
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%S+08:00"),
        "totalParts": len(curated),
        "categories": [
            {"key": k, "labelZh": v["labelZh"], "labelEn": v["labelEn"], "slot": v["slot"]}
            for k, v in CATEGORY_META.items()
        ],
        "parts": curated,
    }
    DATA_OUT.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    DOCS_OUT.write_text(build_markdown_doc(curated), encoding="utf-8")
    print(f"Saved JSON -> {DATA_OUT}")
    print(f"Saved Docs -> {DOCS_OUT}")


if __name__ == "__main__":
    main()
