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
        self.assertGreaterEqual(len(self.parts), 90, "Expected at least 90 curated parts")
        self.assertLessEqual(len(self.parts), 130, "Expected curated list under 130 parts")
        self.assertEqual(len(self.parts), self.data["totalParts"])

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

            self.assertTrue(p["url"].startswith("https://shop.jkarmy.com/"), f"Bad URL: {p['url']}")
            self.assertGreater(p["priceUsd"], 0)
            self.assertGreater(p["priceHkd"], 0)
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
        self.assertGreaterEqual(md.count("https://shop.jkarmy.com/"), len(self.parts))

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


if __name__ == "__main__":
    unittest.main(verbosity=2)
