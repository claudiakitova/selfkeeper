"""The two shortcuts for the iPhone app (mobile/plugins/shortcuts/build.py): they hand over the fields the app reads, and
only to Selfkeeper's own action.

    python -m unittest tests.test_shortcuts
"""
import importlib.util
import plistlib
import re
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FOLDER = ROOT / "mobile" / "plugins" / "shortcuts"
spec = importlib.util.spec_from_file_location("shortcuts_build", FOLDER / "build.py")
build = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build)


class Shortcuts(unittest.TestCase):
    def actions(self, made):
        with tempfile.TemporaryDirectory() as folder:
            return plistlib.loads(made.save(folder).read_bytes())["WFWorkflowActions"]

    def test_they_hand_over_the_fields_the_app_reads(self):
        reader = (ROOT / "mobile" / "src" / "core" / "shortcut.ts").read_text(encoding="utf-8")
        for made, fields in ((build.messages(), ["date", "chat", "from", "text"]), (build.notes(), ["date", "title", "note"])):
            rows = next(action for action in self.actions(made) if action["WFWorkflowActionIdentifier"].endswith(".dictionary"))
            items = rows["WFWorkflowActionParameters"]["WFItems"]["Value"]["WFDictionaryFieldValueItems"]
            self.assertEqual([item["WFKey"]["Value"]["string"] for item in items], fields)
            for field in fields:
                self.assertRegex(reader, rf"one\.(?:get|has)\('{field}'\)")

    def test_only_selfkeeper_gets_them(self):
        swift = (FOLDER / "AddToSelfkeeper.swift").read_text(encoding="utf-8")
        self.assertIn("struct AddToSelfkeeper: AppIntent", swift)
        self.assertRegex(swift, r"@Parameter\([^)]*\)\s*var text: String")
        code = "\n".join(line for line in swift.splitlines() if not line.lstrip().startswith("//"))
        said = re.findall(r'"([^"]*)"', code)
        self.assertGreaterEqual(len(said), 5)
        for words in said:  # App Store Connect refuses the whole build for one of these in an action's text (ITMS-90626)
            self.assertNotRegex(words, r"(?i)\b(iphone|ipad|ipod|apple|mac|macos|ios|ipados|siri|icloud|imessage|facetime|airpods|homepod)\b")
        app = (ROOT / "mobile" / "app.json").read_text(encoding="utf-8")
        self.assertIn(f'"bundleIdentifier": "{build.SELFKEEPER["BundleIdentifier"]}"', app)
        for made in (build.messages(), build.notes()):
            names = [action["WFWorkflowActionIdentifier"] for action in self.actions(made)]
            self.assertEqual(names[-1], "io.github.claudiakitova.selfkeeper.AddToSelfkeeper")
            self.assertFalse([name for name in names if re.search(r"url|download|sendmessage|sendemail|web", name)])  # nothing that goes out

    def test_what_comes_out_of_one_action_is_there_for_the_next(self):
        for made in (build.messages(), build.notes()):
            seen = set()
            for action in self.actions(made):
                asked = set(re.findall(r"'OutputUUID': '([^']+)'", str(action)))
                self.assertLessEqual(asked, seen)
                seen.add(action["WFWorkflowActionParameters"]["UUID"])


if __name__ == "__main__":
    unittest.main()
