#!/usr/bin/env python3
"""
Automated validation tests for HK IPSC Action Air JK Army catalog & web app files.
"""

import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data" / "jkarmy_ipsc_parts.json"
DOCS_FILE = ROOT / "docs" / "hk_ipsc_jkarmy_parts.md"


class TestJkArmyIpscCatalog(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        assert DATA_FILE.exists(), f"Missing {DATA_FILE}"
        cls.data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        cls.parts = cls.data["parts"]

    def test_part_count_within_curated_target(self):
        self.assertGreaterEqual(len(self.parts), 300, "Expected at least 300 curated parts across JK Army + Bang Bang")
        self.assertLessEqual(len(self.parts), 450, "Expected curated list under 450 parts")
        self.assertEqual(len(self.parts), self.data["totalParts"])

    def test_bangbang_exterior_parts_coverage(self):
        bb_parts = [p for p in self.parts if p.get("store") == "Bang Bang"]
        self.assertGreaterEqual(len(bb_parts), 120, "Expected at least 120 Bang Bang exterior Hi-Capa parts")
        bb_cats = {p["category"] for p in bb_parts}
        for req_cat in (
            "kits", "slides", "frames", "grips", "outer_barrels", "guide_rods", "compensators",
            "magwells", "triggers", "hammers_safeties", "sights", "optics_mounts",
            "controls", "magazines",
        ):
            self.assertIn(req_cat, bb_cats, f"Expected Bang Bang items in {req_cat}")
        for p in bb_parts:
            self.assertTrue(p.get("imageUrl", "").startswith("https://www.bangbang.com.hk/"), f"Missing Bang Bang photo: {p['name']}")
            self.assertTrue(p["url"].startswith("https://www.bangbang.com.hk/"), f"Bad Bang Bang URL: {p['url']}")

    def test_focus_brands_coverage(self):
        gsb_parts = [p for p in self.parts if p["brand"] == "Gunsmith Bros"]
        mg_parts = [p for p in self.parts if p["brand"] == "Mechanics Guy"]
        self.assertGreaterEqual(len(gsb_parts), 90, "Expected comprehensive Gunsmith Bros Hi-Capa/2011 coverage")
        self.assertGreaterEqual(len(mg_parts), 8, "Expected all Mechanics Guy Hi-Capa/2011 parts")
        # Both in-stock and out-of-stock parts should be present for 3D design preview
        self.assertTrue(any(not p["inStock"] for p in gsb_parts), "Expected OOS Gunsmith Bros parts to be included")
        self.assertTrue(any(not p["inStock"] for p in mg_parts), "Expected OOS Mechanics Guy parts to be included")
        # Gunsmith Bros should span major part categories
        gsb_cats = {p["category"] for p in gsb_parts}
        for req_cat in ("slides", "frames", "grips", "outer_barrels", "magwells", "triggers", "hammers_safeties", "internals"):
            self.assertIn(req_cat, gsb_cats, f"Expected Gunsmith Bros items in {req_cat}")

    def test_no_misclassified_slides_or_pure_1911(self):
        for p in self.parts:
            low = p["name"].lower()
            if p["category"] == "internals":
                self.assertNotIn("slide", low, f"Slide misclassified into internals: {p['name']}")
                self.assertNotIn("tactical kit set", low, f"Slide kit misclassified into internals: {p['name']}")
            if p["category"] == "controls":
                self.assertNotIn("tracker", low, f"Sight tracker slide misclassified into controls: {p['name']}")
            if p["category"] == "magwells":
                self.assertFalse(
                    "style grip" in low or "type grip" in low,
                    f"Grip misclassified into magwells: {p['name']}",
                )
            if "1911" in low:
                self.assertTrue(
                    any(k in low for k in ("hi-capa", "hicapa", "hi capa", "2011")),
                    f"Pure single-stack 1911 part should be excluded: {p['name']}",
                )
            self.assertLess(p["priceUsd"], 5000, f"Placeholder price found: {p['name']} (${p['priceUsd']})")

    def test_all_categories_populated(self):
        expected_cats = {c["key"] for c in self.data["categories"]}
        present_cats = {p["category"] for p in self.parts}
        self.assertEqual(expected_cats, present_cats, "Every category must have at least 1 real item")
        self.assertGreaterEqual(len(expected_cats), 12)

    def test_schema_and_urls_valid(self):
        seen_ids = set()
        seen_urls = set()
        for p in self.parts:
            for field in ("id", "name", "brand", "category", "partSlot", "styleKey", "priceUsd", "priceHkd", "finishes", "divisions", "complianceNotes", "url"):
                self.assertIn(field, p, f"Missing {field} in {p.get('name')}")
            self.assertNotIn(p["id"], seen_ids, f"Duplicate id {p['id']}")
            self.assertNotIn(p["url"], seen_urls, f"Duplicate url {p['url']}")
            seen_ids.add(p["id"])
            seen_urls.add(p["url"])

            self.assertTrue(
                p["url"].startswith("https://shop.jkarmy.com/") or p["url"].startswith("https://www.bangbang.com.hk/"),
                f"Bad URL: {p['url']}",
            )
            if p["inStock"]:
                self.assertGreater(p["priceUsd"], 0, f"In-stock item must have price > 0: {p['name']}")
                self.assertGreater(p["priceHkd"], 0, f"In-stock item must have HKD > 0: {p['name']}")
            else:
                self.assertGreaterEqual(p["priceUsd"], 0)
                self.assertGreaterEqual(p["priceHkd"], 0)
            self.assertTrue(len(p["divisions"]) >= 1)
            for d in p["divisions"]:
                self.assertIn(d, ("open", "standard"))

    def test_ipsc_division_classification_rules(self):
        # Compensators and optics_mounts must be Open-only (not Standard)
        for p in self.parts:
            if p["category"] in ("compensators", "optics_mounts"):
                self.assertEqual(p["divisions"], ["open"], f"{p['name']} must be Open-only")
            if p["partSlot"] in ("thumbRest", "slideRacker"):
                self.assertEqual(p["divisions"], ["open"], f"{p['name']} must be Open-only")
            if p["styleKey"] == "open_170mm":
                self.assertEqual(p["divisions"], ["open"], f"170mm mag {p['name']} must be Open-only")

    def test_markdown_docs_generated(self):
        self.assertTrue(DOCS_FILE.exists())
        md = DOCS_FILE.read_text(encoding="utf-8")
        self.assertIn("225 × 150 × 45 mm", md)
        self.assertIn("https://shop.jkarmy.com/", md)
        self.assertIn("https://www.bangbang.com.hk/", md)
        total_links = md.count("https://shop.jkarmy.com/") + md.count("https://www.bangbang.com.hk/")
        self.assertGreaterEqual(total_links, len(self.parts))

    def test_new_photo_sculpted_3d_styles_wired(self):
        geo = (ROOT / "js" / "pistolGeometry.js").read_text(encoding="utf-8")
        app = (ROOT / "js" / "app.js").read_text(encoding="utf-8")
        for style_key in (
            "drblack_type_y",
            "hypertek_sight_tracker",
            "edge_shield_hex",
            "drblack_skeleton",
            "staccato_master",
            "hexcut",
            "rev_stac",
            "drblack_type_c",
            "rev_type_h",
            "drblack_anvil",
            "inf_bridge",
            "rev_ts_pedal",
        ):
            self.assertIn(style_key, geo, f"Missing 3D geometry for {style_key}")
            self.assertIn(style_key, app, f"Missing UI option for {style_key}")

    def test_webapp_files_exist(self):
        required = [
            "index.html",
            "serve.py",
            "css/styles.css",
            "js/app.js",
            "js/scene3d.js",
            "js/pistolGeometry.js",
            "js/materials.js",
            "js/ipscRules.js",
            "js/catalogView.js",
            "js/bomExport.js",
            "js/partSearch.js",
        ]
        for rel in required:
            self.assertTrue((ROOT / rel).exists(), f"Missing web app file: {rel}")

    def test_ipsc_rules_js_contains_standard_box_constants(self):
        js = (ROOT / "js" / "ipscRules.js").read_text(encoding="utf-8")
        self.assertIn("lengthMm: 225", js)
        self.assertIn("heightMm: 150", js)
        self.assertIn("widthMm: 45", js)
        self.assertIn("NO_OPTICS_IN_STANDARD", js)
        self.assertIn("NO_COMP_IN_STANDARD", js)

    def test_kits_category_and_schema(self):
        self.assertEqual(self.data["categories"][0]["key"], "kits", "Expected kits category first in catalog")
        kits = [p for p in self.parts if p["category"] == "kits"]
        self.assertGreaterEqual(len(kits), 35, "Expected at least 35 bundled kits across JK Army + Bang Bang")
        self.assertTrue(any(p.get("store") == "Bang Bang" for p in kits), "Expected Bang Bang kits")
        self.assertTrue(any(p.get("store") == "J.K. ARMY" for p in kits), "Expected J.K. ARMY kits")

        valid_kit_types = {
            "open_slide_frame_kit",
            "open_slide_kit",
            "slide_frame_kit",
            "slide_barrel_kit",
            "barrel_comp_kit",
        }
        for p in kits:
            self.assertEqual(p["partSlot"], "kit", f"Kit {p['name']} must have partSlot='kit'")
            spec = p.get("kitSpec")
            self.assertIsInstance(spec, dict, f"Kit {p['name']} missing kitSpec")
            self.assertIn(spec.get("kitType"), valid_kit_types)
            self.assertTrue(spec.get("kitTypeLabelZh"))
            slots = spec.get("includedSlots", [])
            labels = spec.get("includedLabelsZh", [])
            self.assertGreaterEqual(len(slots), 2, f"Kit {p['name']} must bundle at least 2 slots")
            self.assertEqual(len(slots), len(labels), f"Mismatched includedLabelsZh in {p['name']}")
            self.assertIsInstance(spec.get("presetConfig"), dict)

    def test_limcat_open_kits_and_bundles_not_split(self):
        kits = [p for p in self.parts if p["category"] == "kits"]
        # 5KU & GSB & Revanchist Limcat Saber Cat Open Kits must bundle slide + outerBarrel + compensator
        limcat_open_kits = [p for p in kits if "saber cat" in p["name"].lower() or "sabercat" in p["name"].lower()]
        self.assertGreaterEqual(len(limcat_open_kits), 3, "Expected Limcat Saber Cat Open Kits in kits category")
        for p in limcat_open_kits:
            self.assertEqual(p["kitSpec"]["includedSlots"], ["slide", "outerBarrel", "compensator"])
            self.assertEqual(p["divisions"], ["open"])

        # Slide & Frame kits must bundle slide + frame
        sf_kits = [p for p in kits if p["kitSpec"]["kitType"] == "slide_frame_kit"]
        self.assertGreaterEqual(len(sf_kits), 3)
        for p in sf_kits:
            self.assertEqual(p["kitSpec"]["includedSlots"], ["slide", "frame"])

        # Sight Tracker slide sets must bundle slide + outerBarrel
        tracker_kits = [p for p in kits if "sight tracker" in p["name"].lower()]
        self.assertGreaterEqual(len(tracker_kits), 4)
        for p in tracker_kits:
            self.assertEqual(p["kitSpec"]["includedSlots"], ["slide", "outerBarrel"])

    def test_no_multi_part_kits_left_in_standalone_slides(self):
        standalone_slides = [p for p in self.parts if p["category"] == "slides"]
        self.assertGreaterEqual(len(standalone_slides), 40)
        for p in standalone_slides:
            low = p["name"].lower()
            self.assertNotIn("open slide set", low, f"Open slide kit left in slides: {p['name']}")
            self.assertNotIn("open slide kit", low, f"Open slide kit left in slides: {p['name']}")
            self.assertNotIn("slide & frame", low, f"Slide & frame kit left in slides: {p['name']}")
            self.assertNotIn("slide and frame", low, f"Slide & frame kit left in slides: {p['name']}")
            self.assertNotIn("kitSpec", p, f"Standalone slide should not carry kitSpec: {p['name']}")

    def test_webapp_kit_wiring(self):
        bom_js = (ROOT / "js" / "bomExport.js").read_text(encoding="utf-8")
        app_js = (ROOT / "js" / "app.js").read_text(encoding="utf-8")
        cat_js = (ROOT / "js" / "catalogView.js").read_text(encoding="utf-8")

        for token in ("resolveActiveKit", "getKitLockedSlots", "lockedSlots.has(entry.slot)"):
            self.assertIn(token, bom_js)
        for token in ("activeKitId", "applyKitPart", "detachActiveKit", "kit-lock-banner", "bom-row-kit"):
            self.assertIn(token, app_js)
        for token in ("kits_only", "badge-kit", "kit-contents-strip"):
            self.assertIn(token, cat_js)


    def test_guide_rod_separated_from_outer_barrel(self):
        # 1. Dedicated guide_rods catalog category with both JK Army & Bang Bang products
        rods = [p for p in self.parts if p["category"] == "guide_rods"]
        self.assertGreaterEqual(len(rods), 20, "Expected >= 20 guide rod & plug products")
        self.assertTrue(any(p.get("store") == "J.K. ARMY" for p in rods), "Expected JK Army guide rods")
        self.assertTrue(any(p.get("store") == "Bang Bang" for p in rods), "Expected Bang Bang guide rods")
        for p in rods:
            self.assertEqual(p["partSlot"], "guideRod")
            self.assertIn(p["styleKey"], ("cowcow_rm1", "lacapa_tornado", "nexxspeed_fluted", "keketac_tungsten"))

        # 2. Separate 3D assemblies in pistolGeometry.js & blowback coupling in scene3d.js
        geo = (ROOT / "js" / "pistolGeometry.js").read_text(encoding="utf-8")
        scene = (ROOT / "js" / "scene3d.js").read_text(encoding="utf-8")
        app = (ROOT / "js" / "app.js").read_text(encoding="utf-8")
        bom = (ROOT / "js" / "bomExport.js").read_text(encoding="utf-8")

        self.assertIn("registerPart('outerBarrel'", geo)
        self.assertIn("registerPart('guideRod'", geo)
        self.assertIn("registerPart('guidePlug'", geo)
        self.assertIn("assemblies.guidePlug", scene)
        for st in ("cowcow_rm1", "lacapa_tornado", "nexxspeed_fluted", "keketac_tungsten"):
            self.assertIn(st, geo)
            self.assertIn(st, app)
        self.assertIn("slot: 'guideRod'", bom)

    def test_per_category_part_search_wiring(self):
        search_js = (ROOT / "js" / "partSearch.js").read_text(encoding="utf-8")
        app_js = (ROOT / "js" / "app.js").read_text(encoding="utf-8")
        cat_js = (ROOT / "js" / "catalogView.js").read_text(encoding="utf-8")
        css = (ROOT / "css" / "styles.css").read_text(encoding="utf-8")

        for token in ("tokenizeQuery", "matchesSearchQuery", "buildPartSearchText", "filterParts", "highlightText"):
            self.assertIn(token, search_js)

        for token in (
            "partSearchState",
            "internalsSearchQuery",
            "_renderPartSearchBarHtml",
            "_renderVisualSkuPickerHtml",
            "partSearchInput",
            "partSearchableBody",
            "internalsSearchInput",
            "bomInternalsList",
            "studio-sku-list",
        ):
            self.assertIn(token, app_js)

        for token in ("highlightText", "_updateResultsOnly", "btnClearCatSearch", "catalogResultMeta"):
            self.assertIn(token, cat_js)

        for token in (".part-search-panel", ".studio-sku-list", ".studio-sku-item", "mark.search-hl"):
            self.assertIn(token, css)


if __name__ == "__main__":
    unittest.main(verbosity=2)
