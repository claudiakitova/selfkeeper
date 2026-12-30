"""The time of a message in the file for the phone: two lists beside the replies and the messages, which change neither. And the other
names a chat had, for what was written about someone on the phone.

    python -m unittest discover -s tests
"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "toolkit" / "selfkeeper"))
import selfkeeper  # noqa: E402

CHAT = ("05.09.2025, 10:00 - Omar Reyes: The key is under the mat\n05.09.2025, 10:04 - Omar Reyes: The blue one\n05.09.2025, 11:15 - Me: found it\n"
        "06.09.2025, 23:58 - Omar Reyes: Did the boat sink\n07.09.2025, 00:03 - Me: it floats\n09.09.2025, 07:09 - Me: Coffee?\n")


def read(files):
    with tempfile.TemporaryDirectory() as folder:
        for name, data in files.items():
            path = Path(folder) / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(data if isinstance(data, str) else json.dumps(data), encoding="utf-8")
        return json.loads(json.dumps(selfkeeper.snapshot(selfkeeper.build(folder, ["Me"]))))


class MessageTimes(unittest.TestCase):
    def setUp(self):
        # a test before this one may have switched the days to this computer's clock (days_by_this_clock); here it is London's, as in a new process
        was = (selfkeeper.BY_THIS_CLOCK, selfkeeper.copying.day_here)
        selfkeeper.BY_THIS_CLOCK, selfkeeper.copying.day_here = False, None
        self.addCleanup(lambda: (setattr(selfkeeper, "BY_THIS_CLOCK", was[0]), setattr(selfkeeper.copying, "day_here", was[1])))

    def test_the_minutes_stand_beside_the_lines(self):
        found = read({"WhatsApp Chat with Omar Reyes.txt": CHAT})
        self.assertEqual(found["replies"], [["2025-09-05", "Omar Reyes", "The key is under the mat\nThe blue one", "found it"],
                                            ["2025-09-07", "Omar Reyes", "Did the boat sink", "it floats", "2025-09-06"]])
        self.assertEqual(found["reply_times"], [600, 675, 1438, 3])
        self.assertEqual((found["said"], found["said_times"]), ([["2025-09-09", "Omar Reyes", "", "Coffee?"]], [429]))

    def test_a_time_as_telegram_and_messenger_write_it(self):
        telegram = {"name": "Priya Nair", "type": "personal_chat", "id": 7, "messages": [
            {"id": 1, "type": "message", "date": "2025-03-01T19:32:05", "date_unixtime": "1740850325", "from": "Priya Nair", "from_id": "user7", "text": "The kite is on the roof"},
            {"id": 2, "type": "message", "date": "2025-03-01T19:40:00", "date_unixtime": "1740850800", "from": "Me", "from_id": "user1", "text": "I have a ladder"}]}
        self.assertEqual(read({"result.json": telegram})["reply_times"], [19 * 60 + 32, 19 * 60 + 40])  # the clock its day is written by
        thread = {"participants": [{"name": "Hugo Lind"}, {"name": "Me"}], "title": "Hugo Lind", "thread_path": "inbox/hugo_1", "messages": [
            {"sender_name": "Me", "timestamp_ms": 1740830400000, "content": "Is the piano in tune"}]}
        found = read({"messages/inbox/hugo_1/message_1.json": thread, ".lifekeeper-sample": ""})  # the made-up life: London's clock everywhere
        self.assertEqual(found["said_times"], [12 * 60])

    def test_a_chat_with_only_days_has_no_times(self):
        life = selfkeeper.Life([])
        life.conversation("Vera", [("2025-05-01", False, "The soup is ready", None), ("2025-05-01", True, "coming", None)])
        found = selfkeeper.snapshot(life)
        self.assertEqual(len(found["replies"]), 1)
        self.assertFalse({"reply_times", "said_times", "renamed"} & found.keys())

    def test_the_latest_replies_keep_their_own_times(self):
        life = selfkeeper.Life([])
        for n in range(5):
            life.conversation("Vera", [(f"2025-05-0{n + 1}", False, f"soup {n}", n * 90000, 60 + n), (f"2025-05-0{n + 1}", True, "coming", n * 90000 + 60, 61 + n)])
        kept = selfkeeper.latest_replies(life.replies, 2)
        self.assertEqual(selfkeeper.minutes(kept, []), {"reply_times": [63, 64, 64, 65]})

    def test_a_name_two_people_had_leads_to_neither(self):
        life = selfkeeper.Life([])
        for number, now in (("1", "Leo Hart"), ("2", "Leo Stone")):
            chat = selfkeeper.copying.Chat(number, "one")
            chat.names = [("2025-01-01", now, []), ("2026-01-01", "Leo", [])]
            chat.push((None, "2025-05-01", "Leo", "The soup is ready", None), 0)
            selfkeeper.told_chat(life, "Telegram chats", chat)
        self.assertNotIn("renamed", selfkeeper.snapshot(life))

    def test_the_other_names_of_a_chat(self):
        long = "05.09.2025, 10:00 - Me: The key to the green shed is under the mat\n05.09.2025, 10:04 - {0}: Then I will feed the seven ducks myself\n" \
               "06.09.2025, 10:00 - Me: They only eat the bread with raisins\n06.09.2025, 10:04 - {0}: Expensive ducks, these ones\n" \
               "07.09.2025, 10:00 - Me: Their grandmother was a swan\n07.09.2025, 10:04 - {0}: That explains the whole attitude\n"
        found = read({"WhatsApp Chat with Omar.txt": long.format("Omar"), "new/WhatsApp Chat with Omar Reyes.txt": long.format("Omar Reyes") + "08.09.2025, 10:00 - Omar Reyes: One of them follows me\n"})
        self.assertEqual([len(found["people"]), len(found.get("renamed", []))], [1, 1])
        [[was, now]] = found["renamed"]
        self.assertEqual([now, {was, now}], [found["people"][0][0], {"Omar", "Omar Reyes"}])


if __name__ == "__main__":
    unittest.main()
