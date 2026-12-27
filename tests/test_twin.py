"""My twin: my replies to messages like a new one, counted notes on how I write, and a model's reply that keeps only
what it was given. The same on the computer as on the phone (mobile/tests/twin.test.ts checks the phone against these
rules, on Irene's made-up chats).

    python -m unittest discover -s tests
"""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "toolkit" / "selfkeeper"))
sys.path.insert(0, str(ROOT / "tests"))
import ask  # noqa: E402
import irene_2025  # noqa: E402
import selfkeeper  # noqa: E402
import twin  # noqa: E402


def pair(day, person, said, reply):
    return {"day": day, "person": person, "said": said, "reply": reply}


MINE = [pair("2021-05-01", "Bo", "Lunch?", "yes! the usual place"), pair("2021-06-01", "Bo", "Lunch today?", "can't, sorry"),
        pair("2022-01-01", "Zoë", "Lunch?", "yes! the usual place\nat noon"), pair("2022-02-01", "Zoë", "Как дела?", "всё хорошо"),
        pair("2022-03-01", "Zoë", "❤️", "❤️❤️"), pair("2022-04-01", "Bo", "Are you coming to the party on Sunday?", "yes, with cake")]


class Twin(unittest.TestCase):
    def test_messages_like_this_one(self):
        replies = lambda message, person=None: [found["reply"] for found in twin.similar(MINE, message, person)]  # noqa: E731
        self.assertEqual(replies("lunch?"), ["yes! the usual place\nat noon", "can't, sorry"])  # the latest first, the same answer once
        self.assertEqual(replies("lunch?", "bo")[0], "yes! the usual place")  # my replies to Bo come first
        self.assertEqual(replies("как дела")[0], "всё хорошо")
        self.assertEqual(replies("❤️"), ["❤️❤️"])  # a message without words finds itself
        self.assertEqual(replies("Coming to the party?"), ["yes, with cake"])
        self.assertEqual(replies("Are you done with the report for the client?"), [])  # "are you … the" isn't enough
        self.assertEqual(replies("zzz"), [])
        self.assertEqual([found["reply"] for found in twin.latest(MINE, 2)], ["yes, with cake", "❤️❤️"])
        closest = lambda message, person=None: [found["reply"] for found in twin.loose(MINE, message, person)]  # noqa: E731
        self.assertEqual(closest("Hi! Any plans for lunch on Friday?"), ["yes! the usual place\nat noon", "can't, sorry"])
        self.assertEqual(closest("Hi! Any plans for lunch on Friday?", "Bo"), ["can't, sorry", "yes! the usual place"])  # Bo's first
        self.assertEqual(closest("hey, hi!"), [])  # greetings aren't shared words

    def test_how_i_write_is_counted(self):
        self.assertEqual(twin.voice(MINE[:4]), [])  # too few replies to say anything
        mine = [pair("2021-01-01", "Bo", "?", reply) for reply in ["ok", "on my way 🙂", "haha yes", "no idea 🙂", "see you there ✨", "fine", "Maybe.",
                                                                    "sure\nat 7", "ok!\nbringing wine", "yes\nyes\nyes"]]
        self.assertEqual(twin.voice(mine), [
            "A usual reply is about 3 words long.", "Replies usually start with a small letter, not a capital.",
            "Replies rarely end with a period.", "About 1 reply in 3 has an emoji, most often 🙂 ✨.",
            "Often several short messages in a row, not one long one."])
        formal = [pair("2021-01-01", "Bo", "?", "Thank you. I will call you tomorrow!")] * 20
        self.assertEqual(twin.voice(formal), ["A usual reply is about 7 words long.", "Replies start with a capital letter.",
                                              "Replies rarely end with a period.", "Exclamation marks are common.", "Replies have no emoji."])

    def test_a_models_reply_keeps_only_what_it_was_given(self):
        self.assertEqual(twin.checked('"yes! see you at 7"', "See you at 7?"), "yes! see you at 7")
        self.assertEqual(twin.checked("Their reply: yes! I'll bring 12 bottles. see you at 7", "See you at 7?"), "yes! see you at 7")
        self.assertEqual(twin.checked("«да, в 7»\n", "в 7?"), "да, в 7")
        self.assertEqual(twin.checked("on my way\nthere by 9", "See you at 7?"), "on my way")  # each line is checked
        self.assertEqual(twin.checked("We met on Mar 14, 2021.", "When did we meet?"), "")

    def test_a_reply_with_and_without_a_model(self):
        records = [{"day": "2021-03-14", "kind": "my note", "text": "Met Leo: At Anna's birthday party."}]
        self.assertEqual(twin.draft([], records, "Lunch?"), {"kind": "nothing"})
        self.assertEqual(twin.draft(MINE, records, "Lunch?")["kind"], "found")
        self.assertEqual(twin.draft(MINE, records, "zzz"), {"kind": "found", "examples": []})
        sent = {}

        def model(system, asked):
            sent.update(system=system, asked=asked)
            return "we met on Mar 14, 2021. it was 2019, I think"

        written = twin.draft(MINE, records, "When did you meet Leo?", model, "Zoë", [("hi", "hey")])
        self.assertEqual((written["kind"], written["text"], written["records"]), ("written", "we met on Mar 14, 2021.", records))
        self.assertEqual(sent["system"], twin.SYSTEM)
        self.assertIn("[1] Mar 14, 2021 · my note · Met Leo: At Anna's birthday party.", sent["asked"])
        self.assertIn("Zoë wrote: hi\nThey replied: hey", sent["asked"])  # the talk so far
        self.assertIn("They replied: yes, with cake", sent["asked"])  # no message like it: my latest replies, to hear my voice
        self.assertTrue(sent["asked"].endswith("Zoë wrote: When did you meet Leo?\nTheir reply:"))
        self.assertEqual(twin.draft(MINE, records, "Lunch?", lambda system, asked: "at 12:30?")["kind"], "unchecked")
        twin.draft(MINE, records, "When did you meet Leo?", model)
        whole = len(sent["asked"])
        twin.draft(MINE, records, "When did you meet Leo?", model, chars=len(twin.SYSTEM) + whole - 200)  # a phone's model reads less
        self.assertLessEqual(len(sent["asked"]), whole - 200)
        self.assertNotIn("Records about their life", sent["asked"])  # the records go first, then the least close replies
        self.assertEqual(sent["asked"].count("They replied:"), 3)

    def test_writing_first(self):
        """Today nudged me to write to Daniel, and the reply screen asked for what he wrote, though he didn't (Dec 13,
        2026). Only my replies are kept, so writing first shows how I wrote to him last."""
        self.assertEqual(twin.first(MINE, "Nobody"), {"kind": "nothing"})
        shown = twin.first(MINE, "bo")
        self.assertEqual([pair["reply"] for pair in shown["examples"]], ["yes, with cake", "can't, sorry", "yes! the usual place"])  # the latest first
        sent = {}

        def model(system, asked):
            sent.update(system=system, asked=asked)
            return "hey! it's been a while. coffee on the 12th?"

        written = twin.first(MINE, "Bo", model)
        self.assertEqual((written["kind"], written["text"]), ("written", "hey! it's been a while."))  # a date it wasn't given is left out
        self.assertEqual(sent["system"], twin.FIRST_SYSTEM)
        self.assertTrue(sent["asked"].endswith("They haven't written to Bo in a while. Their first message to Bo:"))
        self.assertIn("Bo wrote: Lunch?\nThey replied: yes! the usual place", sent["asked"])
        self.assertNotIn("Zoë", sent["asked"])  # only my replies to them
        self.assertEqual(twin.first(MINE, "Bo", lambda system, asked: "on the 12th")["kind"], "unchecked")
        twin.first(MINE, "Bo", model, chars=len(twin.FIRST_SYSTEM) + 160)  # a phone's model reads less: the oldest go first
        self.assertEqual(sent["asked"].count("They replied:"), 1)

    def test_a_pause_splits_a_run_of_messages(self):
        life = selfkeeper.Life([])
        life.conversation("Bo", [("2021-05-01", False, "Yes, after 8", 0), ("2021-05-01", False, "Look at this view", 3600),
                                 ("2021-05-01", False, "the lake!", 4000), ("2021-05-01", True, "wow", 4100),
                                 ("2021-05-01", True, "later: home now", 9000)])
        life.conversation("Zoë", [("2021-05-01", False, "Yes, after 8", None), ("2021-05-01", False, "Look at this view", None),
                                  ("2021-05-01", True, "wow", None), ("2021-05-01", True, "so pretty", None)])  # no time: the day
        self.assertEqual(life.replies, [["2021-05-01", "Bo", "Look at this view\nthe lake!", "wow"],
                                        ["2021-05-01", "Zoë", "Yes, after 8\nLook at this view", "wow\nso pretty"]])

    def test_a_reply_the_next_day_shows_both_days(self):
        life = selfkeeper.Life([])
        life.conversation("Bo", [("2021-08-31", False, "Good night", 0), ("2021-09-01", True, "good morning", 30000),
                                 ("2021-09-01", False, "Coffee?", 40000), ("2021-09-01", True, "yes", 40100)])
        night, coffee = twin.pairs(life)
        self.assertEqual(night, {"day": "2021-09-01", "person": "Bo", "said": "Good night", "reply": "good morning", "wrote": "2021-08-31"})
        self.assertEqual(coffee, {"day": "2021-09-01", "person": "Bo", "said": "Coffee?", "reply": "yes"})  # the same day isn't said twice
        self.assertEqual(twin.shown(night), "  Aug 31, 2021 · Bo: Good night\n      Me, Sep 1, 2021: good morning")
        self.assertEqual(twin.shown(coffee), "  Sep 1, 2021 · Bo: Coffee?\n      Me: yes")

    def test_irene_answers_in_time(self):
        """In the made-up life an answer comes minutes or hours later, and now and then the next morning. No evening
        question ("Movie tonight?") waits for a day."""
        found = twin.pairs(selfkeeper.build(str(ROOT / "demo" / "exports"), []))
        late = [pair for pair in found if pair.get("wrote")]
        self.assertTrue(10 < len(late) < 30, len(late))
        self.assertFalse([pair for pair in late if "tonight" in pair["said"] or "Good" in pair["said"]])
        self.assertIn({"day": "2025-08-17", "person": "Grandpa", "said": "Love you, sweetheart", "reply": "Love you too, Grandpa", "wrote": "2025-08-16"}, late)

    def test_irene(self):
        life = selfkeeper.build(str(ROOT / "demo" / "exports"), [])
        found = twin.pairs(life)
        self.assertEqual(len(found), life.read["replies I wrote"])
        self.assertGreater(len(found), 400)
        self.assertEqual({found["person"] for found in found}, {"Anna Berg", "Mom", "Leo Hart", "Daniel Ross", "Grandpa", "Sofia Lind", "Nina Vogel"})  # no Book club
        first = twin.similar(found, "See you at 7?")[0]
        self.assertEqual((first["person"], first["reply"].split("\n")[0]), ("Leo Hart", "yes! I'll bring wine"))
        before = twin.pairs(selfkeeper.build(str(irene_2025.folder()), []))  # she wrote Russian with her mother then
        self.assertEqual(twin.similar(before, "Как ты, дочка?")[0]["reply"].split("\n")[0], "всё хорошо, мам. позвоню вечером")
        self.assertEqual(twin.voice(found)[:3], ["A usual reply is about 6 words long.", "Replies usually start with a small letter, not a capital.",
                                                 "Replies rarely end with a period."])
        written = twin.draft(found, ask.records(life, chats=False), "See you at 7?", lambda system, asked: "yes! I'll bring wine", "Leo Hart")
        self.assertEqual(written["text"], "yes! I'll bring wine")
        self.assertNotIn("loose", written)

        # No message I answered is close enough: the closest ones that share a word, marked as only the closest.
        coffee = "Hey! Shall we get coffee next month?"
        self.assertEqual(twin.similar(found, coffee, "Anna Berg"), [])
        shown = twin.draft(found, [], coffee, person="Anna Berg")
        self.assertTrue(shown["loose"])
        self.assertIn("yes! the usual place at 11?", [pair["reply"] for pair in shown["examples"]])
        self.assertLessEqual(len(shown["examples"]), 3)
        self.assertEqual({pair["person"] for pair in shown["examples"][:2]}, {"Anna Berg"})  # hers first
        self.assertEqual(twin.draft(found, [], "hey!"), {"kind": "found", "examples": []})  # a greeting isn't a shared word
        self.assertNotIn("loose", twin.draft(found, [], "how are you?"))  # close enough: not marked
        sent = {}
        written = twin.draft(found, [], coffee, lambda system, asked: sent.update(asked=asked) or "yes", "Anna Berg")
        self.assertTrue(written["loose"])
        self.assertIn("They replied: yes! the usual place at 11?", sent["asked"])  # the model gets them too
        # a greeting no message I answered has doesn't hold a message back: this one is close, not loose
        self.assertEqual(twin.similar(found, "Hey! Are you free for coffee on Saturday?")[0]["reply"], "yes! the usual place at 11?")
        self.assertEqual(selfkeeper.snapshot(life)["replies"], life.replies)

    def test_russian_and_english_find_each_other(self):
        """Testers' Russian messages found nothing while their English twins found my replies (Dec 13, 2026)."""
        found = twin.pairs(selfkeeper.build(str(irene_2025.folder()), []))
        first = lambda message: twin.draft(found, [], message)  # noqa: E731
        for russian, english, reply in [("Ты покормила Пикселя?", "Did you feed Pixel?", "twice. she says it was once"),
                                        ("Ты дома?", "Are you home?", "ten minutes away"),
                                        ("Как дела на работе?", "How is work?", "busy, but I like it"),
                                        ("Кофе в субботу?", "Coffee on Saturday?", "yes! the usual place at 11?"),
                                        ("КАК ДЕЛА НА РАБОТЕ", "How is work?", "busy, but I like it")]:  # case, punctuation
            shown = first(russian)
            self.assertEqual(shown["examples"][0]["reply"], reply, russian)
            self.assertEqual((shown.get("loose"), shown["language"]), (None, "en"), russian)  # said: the closest is in English
            self.assertNotIn("language", first(english), english)
        self.assertEqual(twin.tokens("С днём рождения!!"), twin.tokens("Happy birthday!!"))
        self.assertEqual(twin.tokens("С днем рождения!!"), twin.tokens("С днём рождения!!"))  # ё or е
        self.assertEqual(twin.tokens("Кофе в субботу?"), ["coffe", "в", "saturday"])
        # an English message finds a Russian one, and the same language comes first
        night = first("Good night, honey")
        self.assertEqual([pair["said"] for pair in night["examples"][:2]], ["Good night, my dear", "Спокойной ночи"])
        self.assertNotIn("language", night)
        self.assertEqual(first("Спокойной ночи")["examples"][0]["said"], "Спокойной ночи")
        # a name in the other alphabet is read as the one they wrote, only when the messages I answered have it
        self.assertEqual(twin.asked_words(twin.prepared(found), "Пиксель поел?")[0], "pixel")
        self.assertEqual(twin.asked_words(twin.prepared(MINE), "Пиксель поел?")[0], ask.stem("пиксель"))
        self.assertEqual(first("zzz")["examples"], [])


if __name__ == "__main__":
    unittest.main()
