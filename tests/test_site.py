"""The website (site/): the privacy page is the app's own policy, and every page it links to is there.

    python -m unittest discover -s tests
"""
import re
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "site"))
import build  # noqa: E402


class Site(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.folder = tempfile.TemporaryDirectory()
        cls.out = build.build(Path(cls.folder.name) / "site")

    @classmethod
    def tearDownClass(cls):
        cls.folder.cleanup()

    def test_the_privacy_page_is_the_apps_policy(self):
        page = (self.out / "privacy" / "index.html").read_text(encoding="utf-8")
        policy = build.POLICY.read_text(encoding="utf-8")
        self.assertIn("<h1>Selfkeeper for iPhone and Android: privacy policy</h1>", page)
        self.assertIn('<p class="date">Last updated:', page)
        self.assertIn("<li>the day and place of each photo</li>", page)
        self.assertIn('<a href="https://github.com/claudiakitova/selfkeeper/issues">', page)
        self.assertEqual(page.count("<h2>"), policy.count("\n## "))
        self.assertEqual(page.count("<li>") - 2, policy.count("\n- "))  # two more in the page's own menu
        self.assertNotRegex(page, r"\n#|\n- |\]\(")  # no Markdown left

    def test_every_link_inside_the_site_leads_somewhere(self):
        for page in self.out.rglob("*.html"):
            for link in re.findall(r'(?:href|src)="(/[^"#]*)', page.read_text(encoding="utf-8")):
                target = self.out / link.lstrip("/")
                self.assertTrue(target.is_file() or (target / "index.html").is_file(), f"{page.name}: {link}")
        self.assertIn("https://selfkeeper.app/privacy/", (self.out / "sitemap.xml").read_text(encoding="utf-8"))
        self.assertEqual((self.out / "CNAME").read_text(encoding="utf-8").strip(), "selfkeeper.app")


if __name__ == "__main__":
    unittest.main()
