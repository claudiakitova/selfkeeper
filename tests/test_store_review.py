"""What Apple's reviewer looks for in the Mac App Store version: faces that can be deleted, a made-up life to try that never
mixes with your own, no other systems in its words, and store texts that fit and are true.

    python -m unittest discover -s tests
"""
import json
import plistlib
import re
import sys
import tempfile
import types
import unittest
from contextlib import closing
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
DEMO = ROOT / "demo" / "exports"
sys.path.insert(0, str(ROOT / "toolkit" / "selfkeeper"))
import app  # noqa: E402
import ask  # noqa: E402
import collect  # noqa: E402
import faces  # noqa: E402
import macstore  # noqa: E402
import sample  # noqa: E402
import selfkeeper  # noqa: E402

PACKED = macstore.sample  # the real one: most tests here put the demo in its place
OTHER_SYSTEMS = re.compile(r"Android|Windows|iTunes|Apple Devices|Linux|Google Play")


class Event(list):
    def __iadd__(self, handler):
        self.append(handler)
        return self


class Window:
    """Stands in for a window: remembers what it was made with, and what was done to it."""
    def __init__(self, title="", html="", **_):
        self.title, self.html, self.done, self.events = title, html, [], types.SimpleNamespace(closed=Event())

    def show(self):
        self.done.append("show")

    def destroy(self):
        self.done.append("destroy")


class Store(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.home, self.windows = Path(folder.name).resolve(), []
        self.own, self.exports = self.home / "app", self.home / "My exports"
        self.exports.mkdir()

        def create_window(*args, **options):
            self.windows.append(Window(*args, **options))
            return self.windows[-1]

        for patch in (mock.patch.object(macstore, "on", return_value=True), mock.patch.object(collect, "data_folder", return_value=self.own),
                      mock.patch.object(macstore, "sample", return_value=DEMO), mock.patch.object(selfkeeper, "FACES_FILE", macstore.faces_file),
                      mock.patch.object(selfkeeper, "HOW_TO", selfkeeper.HOW_TO), mock.patch.object(collect, "OTHER_WORDS", {}),
                      mock.patch.object(app, "show_page"), mock.patch.dict(sys.modules, webview=types.SimpleNamespace(create_window=create_window))):
            patch.start()
            self.addCleanup(patch.stop)
        self.api = app.Api()
        self.api._window = Window()

    def files(self):
        return sorted(str(path.relative_to(self.home)) for path in self.home.rglob("*") if path.is_file())


class Faces(Store):
    def named(self, folder):
        """A photo with a face in it, found and named the way the app keeps it."""
        folder.mkdir(exist_ok=True)
        (folder / "20240501_120000.jpg").write_bytes(b"\xff\xd8\xff\xd9")
        with closing(faces.connect(folder)) as connection:
            connection.execute("INSERT INTO faces(photo,x,y,w,h,score,embedding,crop,person) VALUES ('20240501_120000.jpg',0,0,90,90,0.9,?,?,1)", (b"numbers", b"picture"))
            connection.execute("INSERT INTO names VALUES (1, 'Eileen')")
            connection.commit()

    def test_all_of_them_can_be_deleted(self):
        self.assertFalse(self.api.faces_kept())
        for folder in (self.exports, self.home / "Exports from before"):
            self.named(folder)
        self.assertTrue(self.api.faces_kept())
        self.assertIn("Eileen", app.make_page(self.exports, "")[0].read_text(encoding="utf-8"))
        self.assertEqual(self.api.faces_delete(), {"ok": True})
        self.assertFalse(self.api.faces_kept())
        self.assertEqual(list(self.own.glob("*faces*")), [])
        self.assertNotIn("Eileen", app.make_page(self.exports, "")[0].read_text(encoding="utf-8"))
        self.assertTrue((self.exports / "20240501_120000.jpg").is_file())  # the photos stay

    def test_only_in_the_store_version(self):
        self.named(self.exports)
        with mock.patch.object(macstore, "on", return_value=False):
            self.assertFalse(self.api.faces_kept())


class MadeUp(Store):
    def test_it_opens_and_answers_without_any_folder(self):
        self.assertEqual(self.api.sample_start(), {"person": "Irene Brooks"})
        self.assertEqual([window.title for window in self.windows], ["The made-up life of Irene Brooks"])
        self.assertIn("<h1>The made-up life of Irene Brooks</h1>", self.windows[0].html)
        self.assertIn("Met Leo", self.api.ask("When did I meet Leo?", "records", "")["text"])
        self.assertEqual(self.files(), [])  # nothing written, nothing remembered
        self.api.sample_open()
        self.assertEqual((len(self.windows), self.windows[0].done), (1, ["show"]))
        for closed in self.windows[0].events.closed:  # her window closed with its red button
            closed()
        self.api.sample_open()
        self.assertEqual(len(self.windows), 2)

    def test_it_never_mixes_with_my_own(self):
        (self.exports / "my_events.csv").write_text("date,title,note\n2020-05-01,Moved to Oslo,By the harbor\n", encoding="utf-8")
        self.assertIn("out", self.api.make_page(str(self.exports), ""))
        page, before = self.api._out.read_bytes(), self.files()
        self.api.sample_start()
        self.assertNotIn("Oslo", self.api.ask("When did I move to Oslo?", "records", "")["text"])
        self.api.sample_end()
        self.assertEqual(self.windows[0].done, ["destroy"])
        self.assertIn("Oslo", self.api.ask("When did I move to Oslo?", "records", "")["text"])
        self.assertNotIn("Met Leo", self.api.ask("When did I meet Leo?", "records", "")["text"])
        self.assertEqual((self.api._out.read_bytes(), self.files()), (page, before))

    def test_what_goes_to_the_phone_is_hers_and_is_deleted_after(self):
        offered = []

        class Offer:
            link, until, status = "http://192.168.1.20:5000/x", "6:05 PM", "waiting"

            def __init__(self, path):
                offered.append(path)

            def stop(self):
                offered.append("stopped")

        import send
        self.api.sample_start()
        with mock.patch.object(send, "Offer", Offer):
            self.assertNotIn("error", self.api.send_to_phone())
        self.assertEqual(offered[0].parent, self.own)  # never next to my page
        self.assertEqual(json.loads(offered[0].read_text(encoding="utf-8"))["me"], ["irene brooks"])
        self.api.sample_end()
        self.assertEqual((offered[1:], self.files()), (["stopped"], []))
        self.assertEqual(self.api.send_to_phone(), {"error": "Make your page first."})

    def test_only_where_it_was_packed(self):
        with mock.patch.object(macstore, "sample", return_value=None):
            self.assertFalse(self.api.sample_there())
            self.assertIn("isn't in this copy", self.api.sample_start()["error"])
        with mock.patch.object(macstore, "on", return_value=False):
            self.assertFalse(self.api.sample_there())


    def test_the_store_build_packs_it_where_the_app_looks(self):
        build = (ROOT / "packaging" / "mac-store" / "build.sh").read_text(encoding="utf-8")
        self.assertRegex(build, r'app Selfkeeper .*--add-data "\$PWD/demo/exports:selfkeeper/sample"')
        with tempfile.TemporaryDirectory() as folder, mock.patch.object(sys, "_MEIPASS", folder, create=True):
            self.assertIsNone(PACKED())
            (Path(folder) / "selfkeeper" / "sample").mkdir(parents=True)
            self.assertEqual(PACKED(), (Path(folder) / "selfkeeper" / "sample").resolve())


class Words(Store):
    def test_no_other_systems_and_no_dead_ends(self):
        self.assertRegex(json.dumps(self.api.collect_state()["services"]), OTHER_SYSTEMS)  # what the other versions say stays
        macstore.say_it_for_a_mac(selfkeeper)
        self.assertNotRegex(json.dumps(self.api.collect_state()["services"]), OTHER_SYSTEMS)
        (self.exports / "my_events.csv").write_text("date,title,note\n2020-05-01,Moved to Oslo,By the harbor\n", encoding="utf-8")
        page = app.make_page(self.exports, "")[0].read_text(encoding="utf-8")
        self.assertIn("What to add next", page)
        self.assertNotIn("docs/", page)
        self.assertIn("Get your data, at the top of Selfkeeper's window", page)

    def test_what_went_wrong_is_said_for_a_mac(self):
        with mock.patch.object(ask, "ollama", side_effect=RuntimeError("Ollama isn't running on this computer. Start it, or install it from ollama.com.")):
            self.api.sample_start()
            said = self.api.ask("When did I meet Leo?", "ollama", "gemma3")["error"]
        self.assertEqual(said, "Ollama isn't running on this computer. Open it, then ask again. My records works without it.")
        for before, _ in macstore.SAID:  # these sentences are still the ones the app says
            self.assertTrue(any(before in path.read_text(encoding="utf-8") for path in (ROOT / "toolkit" / "selfkeeper").glob("*.py") if path.name != "macstore.py"), before)
        with mock.patch.object(macstore, "on", return_value=False):
            self.assertIn("ollama.com", macstore.in_mac_words("Start it, or install it from ollama.com."))


class Texts(unittest.TestCase):
    listing = (ROOT / "packaging" / "mac-store" / "listing.md").read_text(encoding="utf-8")

    def part(self, title):
        return self.listing.split(f"\n## {title}")[1].split("\n", 1)[1].split("\n## ")[0].strip()

    def test_they_fit(self):
        for title, limit in (("Promotional text", 170), ("Description", 4000), ("Keywords", 100)):
            self.assertLessEqual(len(self.part(title)), limit, title)

    def notes(self):
        return "\n".join(line[2:] for line in self.part("Notes for App Review").splitlines() if line.startswith("> ") or line == ">")

    def test_the_notes_fit_and_name_every_permission(self):
        self.assertLessEqual(len(self.notes()), 3900)  # 4,000, with room for the Macs it was tested on
        for name in plistlib.loads((ROOT / "packaging" / "mac-store" / "entitlements.plist").read_bytes()):
            self.assertIn(name.removeprefix("com.apple.security."), self.notes())

    def test_no_names_that_get_an_app_refused(self):
        for title in ("Promotional text", "Description", "Keywords", "Notes for App Review"):
            self.assertNotRegex(self.part(title), OTHER_SYSTEMS)
            self.assertNotRegex(self.part(title), r"ChatGPT|OpenAI|sent anywhere")

    def test_the_policy_says_what_happens_to_faces(self):
        policy = (ROOT / "mobile" / "store" / "privacy-policy.md").read_text(encoding="utf-8")
        said = policy.split("\n## Face data")[1].split("\n## ")[0]
        for words in ("Find faces", "Delete all faces", "never", "until"):
            self.assertIn(words, said)

    def test_every_button_the_notes_name_is_in_the_window(self):
        import webui
        for button in ("Try it with a made-up life", "Send to my phone", "Find faces", "Delete all faces", "Watch my Downloads folder", "Move to my folder",
                       "Model on this computer", "Find backups"):
            self.assertIn(button, self.notes())
            self.assertIn(button, webui.PAGE)

    def test_the_store_version_never_has_a_gemini_button(self):
        import webui
        self.assertNotIn('data-mode="gemini"', webui.page(store=True))
        self.assertIn('data-mode="gemini"', webui.page())
        self.assertEqual(webui.page(), webui.PAGE)


if __name__ == "__main__":
    unittest.main()
