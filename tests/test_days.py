"""Which day a moment was on: this computer's clock says it, once a page is made from my own exports (days_by_this_clock)."""

import json
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "toolkit" / "selfkeeper"))
import app  # noqa: E402
import copies  # noqa: E402
import selfkeeper  # noqa: E402

EVENING = int(datetime(2024, 5, 4, 1, 30, tzinfo=timezone.utc).timestamp())  # May 3, 9:30 PM in New York


class NewYork(datetime):
    """A computer in New York in summer, wherever the tests run."""
    def astimezone(self, tz=None):
        return super().astimezone(tz or timezone(timedelta(hours=-4)))


class Days(unittest.TestCase):
    def setUp(self):
        self.folder = Path(tempfile.mkdtemp())
        patch = mock.patch.object(selfkeeper, "datetime", NewYork)
        patch.start()
        self.addCleanup(patch.stop)
        self.addCleanup(self.londons)

    def londons(self):
        selfkeeper.BY_THIS_CLOCK, copies.day_here = False, None

    def test_without_it_a_day_is_londons(self):
        self.assertEqual(selfkeeper.day_of(EVENING), "2024-05-04")
        self.assertEqual(selfkeeper.day_of("2024-05-04T01:30:00Z"), "2024-05-04")

    def test_the_made_up_life_stays_in_london(self):
        (self.folder / selfkeeper.SAMPLE_MARKER).write_text("")
        selfkeeper.days_by_this_clock(self.folder)
        self.assertEqual(selfkeeper.day_of(EVENING), "2024-05-04")

    def test_a_number_and_a_london_time_go_by_this_clock(self):
        selfkeeper.days_by_this_clock(self.folder)
        for value in (EVENING, str(EVENING), EVENING * 1000, "2024-05-04T01:30:00Z", "2024-05-04T01:30:00.123Z", "2024-05-04 01:30:00 UTC"):
            self.assertEqual(selfkeeper.day_of(value), "2024-05-03", value)
        for value in ("2024-05-04T01:30:00+02:00", "2024-05-04T01:30:00", "2024-05-04"):
            self.assertEqual(selfkeeper.day_of(value), "2024-05-04", value)
        self.assertIsNone(selfkeeper.day_of(1e30))

    def test_two_folders_one_after_the_other_each_have_their_own_clock(self):
        """The window makes a page of my folder, then of the made-up life, then of mine again: none is read by the clock of the one before."""
        mine, sample = self.folder / "mine" / "exports", self.folder / "sample" / "exports"
        for folder in (mine, sample):
            (folder / "data").mkdir(parents=True)
            (folder / "data" / "tweets.js").write_text("window.YTD.tweets.part0 = " + json.dumps([
                {"tweet": {"created_at": "Sat May 04 01:30:00 +0000 2024", "full_text": "Lilacs"}}]), encoding="utf-8")
        (sample / selfkeeper.SAMPLE_MARKER).write_text("")
        days = []
        for folder in (mine, sample, mine):
            _, life = app.make_page(folder, "")
            days += [day for rows in life.posts.values() for day, *_ in rows]
        self.assertEqual(days, ["2024-05-03", "2024-05-04", "2024-05-03"])

    def test_a_visit_is_on_the_day_it_was_there(self):
        selfkeeper.days_by_this_clock(self.folder)
        morning = "2024-05-03T23:00:00Z"  # 8 AM on May 4 in Tokyo
        self.assertEqual(selfkeeper.day_that_was(morning, 139.7), "2024-05-04")
        self.assertEqual(selfkeeper.day_that_was(morning, -74.0), "2024-05-03")
        self.assertEqual(selfkeeper.day_that_was(morning, None), "2024-05-03")
        self.assertEqual(selfkeeper.day_that_was("2024-05-04T05:00:00Z", -118.2), "2024-05-03")
        self.assertEqual(selfkeeper.day_that_was("2024-05-04T05:00:00Z", -80.2), "2024-05-04")
        self.assertEqual(selfkeeper.day_that_was("2024-05-04T08:00:00+09:00", -74.0), "2024-05-04")

    def test_posts_and_tweets_go_by_it(self):
        (self.folder / "data").mkdir()
        (self.folder / "data" / "tweets.js").write_text("window.YTD.tweets.part0 = " + json.dumps([
            {"tweet": {"created_at": "Sat May 04 01:30:00 +0000 2024", "full_text": "Lilacs"}}]), encoding="utf-8")
        selfkeeper.days_by_this_clock(self.folder)
        life = selfkeeper.build(self.folder, [])
        self.assertEqual([day for rows in life.posts.values() for day, *_ in rows], ["2024-05-03"])

    def test_a_chat_from_two_copies_keeps_the_day_each_gives(self):
        selfkeeper.days_by_this_clock(self.folder)
        at = lambda hour: int(datetime(2024, 5, 3, hour, tzinfo=timezone.utc).timestamp())
        words = ["Are the tomatoes in yet", "Most of them, the rest on Sunday", "Bring the green pots along", "And the string, please"]
        exact = [(at(14 + n), "2024-05-03", "me" if n % 2 else "Zoe", said, None) for n, said in enumerate(words)]
        written = [(at(10 + n), "2024-05-03", "me" if n % 2 else "Zoe", said, None) for n, said in enumerate(words)]
        written.append((at(21), "2024-05-03", "Zoe", "Good night then", None))
        for first, second in ((exact, written), (written, exact)):
            told = []
            both = copies.Copies()
            store = both.chats("WhatsApp chats", lambda chat, told=told: told.extend(chat.day), step=60)
            store.add("zoe", "Zoe", first)
            store.add("zoe", "Zoe", second)
            both.settle()
            self.assertEqual(told, ["2024-05-03"] * 5)


if __name__ == "__main__":
    unittest.main()
