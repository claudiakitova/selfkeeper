"""The website (site/): the privacy page is the app's own policy, every page it links to is there, and what it quotes
from Irene's made-up life is in her data word for word.

    python -m unittest discover -s tests
"""
import html
import json
import re
import sys
import tempfile
import unittest
from unittest import mock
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
        self.assertEqual(page.count("<li>"), policy.count("\n- "))
        self.assertNotRegex(page, r"\n#|\n- |\]\(")  # no Markdown left

    def test_the_page_for_the_apps_shortcuts_has_only_links_that_are_there(self):
        app = (ROOT / "mobile" / "src" / "ui" / "add" / "phone.tsx").read_text(encoding="utf-8")
        self.assertIn(f"{build.ADDRESS}/shortcuts/", app)  # the address the app opens
        now = (self.out / "shortcuts" / "index.html").read_text(encoding="utf-8")
        self.assertIn("aren't here yet", now)
        self.assertIn('href="/#computer">Get the computer app</a>', now)  # the way that works until then
        self.assertIn('id="computer"', (self.out / "index.html").read_text(encoding="utf-8"))
        self.assertIn("const SHORTCUTS_OUT: boolean = false;", app)  # and the app's row waits for them too
        with mock.patch.object(build, "SHORTCUTS", {"messages": "https://www.icloud.com/shortcuts/1", "notes": None}):
            page = build.shortcuts_page()
        self.assertIn('href="https://www.icloud.com/shortcuts/1">Get the shortcut for messages</a>', page)
        self.assertNotIn("Get the shortcut for notes", page)
        self.assertNotIn("aren't here yet", page)

    def test_every_link_inside_the_site_leads_somewhere(self):
        for page in self.out.rglob("*.html"):
            for link in re.findall(r'(?:href|src)="(/[^"#?]*)', page.read_text(encoding="utf-8")):
                target = self.out / link.lstrip("/")
                self.assertTrue(target.is_file() or (target / "index.html").is_file(), f"{page.name}: {link}")
        self.assertIn("https://selfkeeper.app/privacy/", (self.out / "sitemap.xml").read_text(encoding="utf-8"))
        self.assertEqual((self.out / "CNAME").read_text(encoding="utf-8").strip(), "selfkeeper.app")

    def test_a_changed_style_or_script_gets_a_new_address(self):
        # a browser keeps a file for a while under its address: a new page must not be shown with the old look
        def addresses():
            return [re.findall(r'"(/(?:style\.css|site\.js)[^"]*)"', page.read_text(encoding="utf-8")) for page in sorted(self.out.rglob("*.html"))]

        before = addresses()
        self.assertTrue(all(before))
        for link in sum(before, []):
            self.assertRegex(link, r"\?v=[0-9a-f]{10}$")
        self.assertEqual(before, (build.build(self.out), addresses())[1])  # nothing changed, so the address stays
        style = self.out / "style.css"
        style.write_bytes(style.read_bytes() + b"\n")
        for page in self.out.rglob("*.html"):
            page.write_bytes(re.sub(rb"\?v=[0-9a-f]{10}", b"", page.read_bytes()))
        build.stamp(self.out)
        for old, new in zip(sum(before, []), sum(addresses(), [])):
            (self.assertNotEqual if "style" in old else self.assertEqual)(old, new)

    def test_the_computer_page_it_shows_is_the_page_the_app_makes(self):
        def plain(text):
            return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", text))).strip()

        made = plain((ROOT / "demo" / "life.html").read_text(encoding="utf-8"))
        shown = (self.out / "index.html").read_text(encoding="utf-8").split('class="paper"')[1].split("</dl>")[0]
        rows = [plain(row) for row in re.findall(r"<dd>(.*?)</dd>", shown, re.S)]
        self.assertGreater(len(rows), 6)
        for row in rows:
            self.assertIn(row, made)

    def test_every_quote_from_irenes_life_is_in_her_data(self):
        life = json.loads((ROOT / "mobile" / "src" / "data" / "sample-life.json").read_text(encoding="utf-8"))
        said = set()

        def gather(part):
            if isinstance(part, str):
                said.add(part)
            elif isinstance(part, dict):
                for one in part.values():
                    gather(one)
            elif isinstance(part, list):
                for one in part:
                    gather(one)

        gather(life)
        for _, notes in life["files"]["notes"]:  # the app shows a note as its title, a colon and its text
            said.update(f"{title}: {text}" for _, title, text in notes if text)
        for _, posts in life["files"]["posts"]:  # one whole sentence of a post may stand alone
            for post in posts:
                said.update(one.strip() for one in re.findall(r"[^.!?]+[.!?]", post[2]))
        page = (self.out / "index.html").read_text(encoding="utf-8")
        quotes = [html.unescape(re.sub(r"<[^>]+>", "", quote)) for quote in re.findall(r"<q>(.*?)</q>", page, re.S)]
        self.assertGreater(len(quotes), 15)
        for quote in quotes:
            self.assertTrue(quote in said, f"not in sample-life.json: {quote}")
        self.assertNotRegex(page, "\u2014")  # no em dashes


if __name__ == "__main__":
    unittest.main()
