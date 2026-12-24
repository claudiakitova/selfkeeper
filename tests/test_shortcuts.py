"""The shortcut for the iPhone app (mobile/plugins/shortcuts/build.py): it hands over the fields the app reads, and only
to Selfkeeper's own action.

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


class TheShortcut(unittest.TestCase):
    def setUp(self):
        with tempfile.TemporaryDirectory() as folder:
            self.made = plistlib.loads(build.bring().save(folder).read_bytes())
        self.actions = [(action["WFWorkflowActionIdentifier"], action["WFWorkflowActionParameters"]) for action in self.made["WFWorkflowActions"]]

    def test_it_hands_over_the_fields_the_app_reads(self):
        reader = (ROOT / "mobile" / "src" / "core" / "shortcut.ts").read_text(encoding="utf-8")
        fields = [[]]
        for name, said in self.actions:
            if name.endswith(".dictionary"):
                fields[-1] += [item["WFKey"]["Value"]["string"] for item in said["WFItems"]["Value"]["WFDictionaryFieldValueItems"]]
            elif name.endswith(".setvalueforkey"):
                fields[-1].append(said["WFDictionaryKey"])
            elif name.endswith(".AddToSelfkeeper"):
                fields.append([])
        self.assertEqual(fields, [["date", "chat", "from", "text"], ["title", "note", "date"], []])
        for field in sum(fields, []):
            self.assertRegex(reader, rf"one\.(?:get|has)\('{field}'\)")

    def test_the_app_has_its_actions_and_apple_takes_their_words(self):
        app = (ROOT / "mobile" / "app.json").read_text(encoding="utf-8")
        self.assertIn(f'"bundleIdentifier": "{build.SELFKEEPER["BundleIdentifier"]}"', app)
        plugin = (ROOT / "mobile" / "plugins" / "with-shortcuts.js").read_text(encoding="utf-8")
        swift = ""
        for file in sorted(FOLDER.glob("*.swift")):
            self.assertIn(f"'{file.name}'", plugin)  # or the app is built without it
            swift += file.read_text(encoding="utf-8")
        ours = [name.removeprefix("io.github.claudiakitova.selfkeeper.") for name, _ in self.actions if name.startswith("io.github.")]
        self.assertEqual(ours, ["DaysOfMessages", "AddToSelfkeeper", "DaysOfNotes", "AddToSelfkeeper"])
        self.assertEqual(set(re.findall(r"struct (\w+): AppIntent", swift)), set(ours))
        self.assertRegex(swift, r"@Parameter\([^)]*\)\s*var text: String")
        code = "\n".join(line for line in swift.splitlines() if not line.lstrip().startswith("//"))
        said = re.findall(r'"([^"]*)"', code)
        self.assertGreaterEqual(len(said), 9)
        for words in said:  # App Store Connect refuses the whole build for one of these in an action's text (ITMS-90626)
            self.assertNotRegex(words, r"(?i)\b(iphone|ipad|ipod|apple|mac|macos|ios|ipados|siri|icloud|imessage|facetime|airpods|homepod)\b")

    def test_the_oldest_messages_come_first(self):
        # the iPhone stops at 500, and the app goes on from the last one it got (src/core/bring.ts)
        self.assertEqual([said["WFContentItemSortOrder"] for _, said in self.actions if "WFContentItemSortOrder" in said], ["Oldest First"])

    def test_it_asks_selfkeeper_how_far_back(self):
        for name, asked in (("MessageEntity", "Days of messages"), ("filter.notes", "Days of notes")):
            said = next(said for action, said in self.actions if action.endswith(name))
            [only] = said["WFContentItemFilter"]["Value"]["WFActionParameterFilterTemplates"]
            self.assertEqual((only["Operator"], only["Values"]["Unit"], only["Values"]["Number"]["Value"]["OutputName"]), (1001, 16, asked))  # in the last so many days

    def test_the_app_gives_the_one_behind_an_icloud_link(self):
        rules = (ROOT / "mobile" / "src" / "core" / "bring.ts").read_text(encoding="utf-8")
        self.assertRegex(rules, r"SHORTCUT: string \| null = 'https://www\.icloud\.com/shortcuts/[0-9a-f]{32}';")

    def test_only_selfkeeper_gets_them(self):
        self.assertFalse([name for name, _ in self.actions if re.search(r"url|download|sendmessage|sendemail|web", name)])  # nothing that goes out
        self.assertEqual(self.actions[-1][0], "is.workflow.actions.nothing")  # and nothing goes back to who started it

    def test_what_comes_out_of_one_action_is_there_for_the_next(self):
        seen = set()
        for name, said in self.actions:
            self.assertLessEqual(set(re.findall(r"'OutputUUID': '([^']+)'", str(said))), seen)
            if said.get("WFControlFlowMode") != 0:  # nothing comes out of the start of a repeat
                self.assertNotIn(said["UUID"], seen)
                seen.add(said["UUID"])
        groups = [said["GroupingIdentifier"] for _, said in self.actions if "GroupingIdentifier" in said]
        self.assertEqual([groups.count(one) for one in groups], [2, 2, 2, 2])


if __name__ == "__main__":
    unittest.main()
