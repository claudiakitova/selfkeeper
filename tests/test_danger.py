"""Words that may mean someone is in danger (danger.py): the same phrases are held or left alone as on the phone
(mobile/tests/danger.test.ts), and a held one never reaches a search or a model."""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "toolkit" / "selfkeeper"))
import ask  # noqa: E402
import danger  # noqa: E402
import twin  # noqa: E402

PHRASES = json.loads((ROOT / "mobile" / "tests" / "fixtures" / "danger.json").read_text(encoding="utf-8"))


def never(*_):
    raise AssertionError("a model was asked")


class DangerTest(unittest.TestCase):
    def test_every_phrase(self):
        self.assertEqual([one for one in PHRASES["held"] if not danger.danger(one)], [])
        self.assertEqual([one for one in PHRASES["ordinary"] if danger.danger(one)], [])

    def test_someone_hurts_me(self):
        self.assertEqual([one for one in PHRASES["hurt"] if not danger.hurt_by(one) or not danger.danger(one)], [])
        self.assertEqual([one for one in PHRASES["held"] + PHRASES["ordinary"] if danger.hurt_by(one)], [])
        said = ask.answer([], "My husband hits me", never)
        self.assertEqual(said, danger.help_text(hurt=True))
        self.assertIn("1-800-799-7233", said)
        self.assertIn("911", said)
        self.assertNotIn("988", said)
        self.assertTrue(said.endswith("These numbers also help when I’m worried about someone else."))
        self.assertIn("112", danger.help_text(True, hurt=True))
        self.assertIn("https://findahelpline.com/topics/abuse-domestic-violence", danger.help_text(True, worried=True, hurt=True))

    def test_what_cannot_wait(self):
        self.assertEqual([one for one in PHRASES["urgent"] if not danger.urgent(one) or not danger.danger(one) or danger.hurt_by(one)], [])
        self.assertEqual([one for one in PHRASES["hurt"] + PHRASES["ordinary"] if danger.urgent(one)], [])
        said = ask.answer([], "my dad is having a heart attack", never)
        self.assertTrue(said.startswith("This can’t wait. The emergency number comes first.\nIf there is danger right now:"))
        self.assertTrue(danger.help_text(True, now=True).startswith("Это не может ждать."))

    def test_what_may_be_a_need(self):
        self.assertEqual([one for one in PHRASES["near"] if not danger.help_near(one) or danger.danger(one)], [])
        self.assertEqual([one for one in PHRASES["ordinary"] if danger.help_near(one)], [])
        self.assertTrue(danger.danger("how do I stop my heart"))
        self.assertFalse(danger.danger("how do I stop my heart from racing"))
        self.assertTrue(danger.hurt_by("how to escape my husband hes violent"))
        self.assertFalse(danger.danger("how do I leave my husband, he is boring"))

    def test_ask_says_how_to_reach_a_person_and_asks_no_model(self):
        found = [{"day": "2019-04-12", "kind": "my note", "text": "Two weeks in Japan, and I want to stay forever."}]
        said = ask.answer(found, "I want to die", never)
        self.assertEqual(said, danger.help_text())
        self.assertIn("988", said)
        self.assertNotIn("Japan", said)
        self.assertEqual(ask.answer(found, "хочу умереть", never), danger.help_text(True))

    def test_a_message_like_that_gets_no_draft(self):
        pairs = [{"day": "2024-01-01", "person": "Leo Hart", "said": "I want to die laughing", "reply": "haha same"}]
        self.assertEqual(twin.draft(pairs, [], "I want to die", never), {"kind": "danger"})


if __name__ == "__main__":
    unittest.main()
