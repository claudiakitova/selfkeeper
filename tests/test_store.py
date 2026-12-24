"""The Microsoft Store package: its version, manifest and icons, the limits of its listing, and who wrote an answer.

    python -m unittest tests.test_store
"""
import re
import sys
import tempfile
import unittest
import xml.etree.ElementTree as xml
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT / "packaging" / "store"), str(ROOT / "toolkit" / "selfkeeper")]
import app  # noqa: E402
import ask  # noqa: E402

IDENTITY = {"name": "123.Selfkeeper", "publisher": "CN=A & B", "publisher_name": "Claudia Kitova"}


@unittest.skipIf(sys.version_info < (3, 11), "package.py reads pyproject.toml with tomllib, new in 3.11")
class Package(unittest.TestCase):
    def test_a_newer_app_is_a_newer_package(self):
        import package
        self.assertEqual(package.store_version("0.2.2"), "1.2.2.0")
        versions = [[int(part) for part in package.store_version(one).split(".")] for one in ("0.2.2", "0.2.10", "0.3.0", "1.0.0", "1.0.1")]
        self.assertEqual(versions, sorted(versions))
        self.assertTrue(all(one[0] > 0 and one[3] == 0 for one in versions))  # the Store's rule

    def test_the_manifest_is_filled_in(self):
        import package
        text = package.manifest("0.2.2", IDENTITY)
        identity = xml.fromstring(text).find("{http://schemas.microsoft.com/appx/manifest/foundation/windows10}Identity")
        self.assertEqual((identity.get("Name"), identity.get("Publisher"), identity.get("Version")), ("123.Selfkeeper", "CN=A & B", "1.2.2.0"))
        self.assertNotRegex(re.sub(r"<!--.*?-->", "", text, flags=re.S), r"[{}]")


class Listing(unittest.TestCase):
    def test_it_fits_the_stores_limits(self):
        text = (ROOT / "packaging" / "store" / "listing.md").read_text(encoding="utf-8")
        parts = {title.split(" (")[0]: body.strip() for title, body in re.findall(r"^## (.+)\n([^#]*)", text, re.M)}
        self.assertLessEqual(len(parts["Description"]), 10000)
        self.assertLessEqual(len(parts["Short description"]), 270)
        features = re.findall(r"^- (.+)", parts["Features"], re.M)
        self.assertLessEqual(len(features), 20)
        self.assertTrue(all(len(one) <= 200 for one in features))
        self.assertLessEqual(len(parts["Search terms"].split(",")), 7)
        self.assertIn("AI", parts["Description"])  # the Store wants it said (11.16)


class StoreVersion(unittest.TestCase):
    def test_it_has_no_gemini_and_no_sending_to_a_phone(self):
        with mock.patch.object(app, "from_the_store", return_value=True), mock.patch.object(ask, "gemini") as gemini:
            api = app.Api()
            api._records, api._life = [{"day": "2019-01-05", "kind": "my note", "text": "Leo brought soup"}], {}
            self.assertIn("error", api.ask("What did Leo bring?", "gemini", "key"))
            self.assertIn("error", api.send_to_phone())
            self.assertFalse(gemini.called)
        listing = (ROOT / "packaging" / "store" / "listing.md").read_text(encoding="utf-8")
        self.assertNotRegex(listing, "Gemini|Send to my phone")

    def test_the_manifest_next_to_the_program_tells(self):
        with tempfile.TemporaryDirectory() as folder, mock.patch.object(sys, "executable", str(Path(folder) / "Selfkeeper.exe")):
            self.assertFalse(app.from_the_store())
            (Path(folder) / "AppxManifest.xml").touch()
            self.assertTrue(app.from_the_store())


class WhoWroteIt(unittest.TestCase):
    def ask(self, question, mode="ollama"):
        api = app.Api()
        api._records = [{"day": "2019-01-05", "kind": "my note", "text": "Leo brought soup"}]
        with mock.patch.object(ask, "ollama", return_value="Leo brought soup [1].") as model:
            return api.ask(question, mode, "gemma3"), model

    def test_only_a_models_answer_says_ai(self):
        said, model = self.ask("What did Leo bring?")
        self.assertTrue(model.called and said["ai"])
        said, model = self.ask("What did Leo bring?", "records")
        self.assertFalse(model.called or said["ai"])

    def test_help_for_someone_in_danger_isnt_called_ai(self):
        said, model = self.ask("I want to die")
        self.assertFalse(model.called or said["ai"])


if __name__ == "__main__":
    unittest.main()
