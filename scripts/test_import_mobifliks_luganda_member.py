import unittest
from import_mobifliks_luganda_member import fuzzy_name, member_link


class FuzzyNameTest(unittest.TestCase):
    def test_fixes_vj_typo(self):
        self.assertEqual(fuzzy_name("Firewall (2006 - VJ Junoir - Luganda)")["vj"], "VJ Junior")

    def test_fixes_luganda_typo_and_missing_year(self):
        m = fuzzy_name("A Social Contract (VJ Junior - Lugnada)")
        self.assertEqual((m["title"], m["year"], m["vj"]), ("A Social Contract", None, "VJ Junior"))

    def test_vj_without_prefix(self):
        self.assertEqual(fuzzy_name("Gracie and Pedro (2024 - Uncle T - Luganda)")["vj"], "VJ Uncle T")

    def test_member_link_only_mp4_on_mobifliks(self):
        html = "<a href='https://mobifliks.info/downloadmp4.php?file=luganda/A B by Vj X - Mobifliks.com.mp4'>"
        self.assertTrue(member_link(html).endswith("A%20B%20by%20Vj%20X%20-%20Mobifliks.com.mp4"))
        self.assertIsNone(member_link("<a href='https://evil.com/downloadmp4.php?file=a.mp4'>"))


if __name__ == "__main__":
    unittest.main()
