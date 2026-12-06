import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from etl import import_uddannelseszoom as uz


class ImportUddannelseszoomTests(unittest.TestCase):
    def test_danish_number_and_period_parsing_preserves_missing_as_none(self):
        self.assertEqual(uz.parse_dk_int("48.600"), 48600)
        self.assertEqual(uz.parse_dk_int("1"), 1)
        self.assertIsNone(uz.parse_dk_int(""))
        self.assertIsNone(uz.parse_dk_int("Ingen data"))
        self.assertAlmostEqual(uz.parse_dk_float("40,19"), 40.19)
        self.assertIsNone(uz.parse_dk_float(None))
        self.assertEqual(uz.clean_period("202201-202412"), "2022–2024")
        self.assertIsNone(uz.clean_period("Ingen data"))

    def test_hash_mismatch_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            fake = Path(tmp) / "fake.xlsx"
            fake.write_bytes(b"not-valid")
            with self.assertRaises(uz.UddannelseszoomImportError):
                uz.build_uddannelseszoom_snapshot(fake, uz.DEFAULT_KOT)

    def test_pinned_snapshot_matches_deterministically_without_ambiguity(self):
        if not uz.DEFAULT_INPUT.exists():
            self.skipTest("Raw Uddannelseszoom XLSX not present")
        full, compare = uz.build_uddannelseszoom_snapshot(uz.DEFAULT_INPUT, uz.DEFAULT_KOT)
        self.assertEqual(full["total_kot2026_count"], 957)
        self.assertGreaterEqual(full["matched_count"], 700)
        self.assertEqual(full["ambiguous_count"], 0)
        self.assertEqual(len(compare["records"]), full["matched_count"])

        # KU Medicin must preserve Bachelor's own None salary while linking its official 99% Kandidat row
        medicin = full["records"]["10110"]
        self.assertEqual(medicin["titel_uz"], "Medicin")
        self.assertIsNone(medicin["maanedloen_nyudd"])
        self.assertEqual(medicin["afbrud_pct"], 6)
        self.assertIsNotNone(medicin["kandidat_udfald"])
        self.assertEqual(medicin["kandidat_udfald"]["maanedloen_nyudd"], 48600)
        self.assertEqual(medicin["kandidat_udfald"]["overgang_pct"], 99)
        self.assertEqual(medicin["ug_url"], "https://www.ug.dk/videregaaende-uddannelser/bacheloruddannelser/medicin")

        # Professionsbachelor directly has observed pay, unemployment and praktik
        sygepleje_kp = full["records"]["56040"]
        self.assertEqual(sygepleje_kp["maanedloen_nyudd"], 36300)
        self.assertEqual(sygepleje_kp["praktik_pct"], 40.19)

        # Empty cells remain None rather than fabricated defaults
        sdu_vejle_sw = full["records"].get("20660")
        if sdu_vejle_sw:
            self.assertIsNone(sdu_vejle_sw["maanedloen_nyudd"])
            self.assertIsNone(sdu_vejle_sw["kandidat_udfald"])


if __name__ == "__main__":
    unittest.main()
