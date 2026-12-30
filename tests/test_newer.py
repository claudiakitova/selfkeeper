"""Two copies of the same service in one folder: what both hold is counted once, and what only one holds stays.

    python -m unittest discover -s tests

The made-up exports are in newer_life.py. mobile/scripts/make_fixtures.py hands these cases to the phone app's tests.
"""
import json
import sys
import tempfile
import unittest
from collections import Counter
from datetime import timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "toolkit" / "selfkeeper"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import selfkeeper  # noqa: E402
import newer_life as exports  # noqa: E402
from newer_life import ACCOUNTS, GONE, HALF, JUNE, LATER, WHOLE, Export, side_by_side  # noqa: E402


def read(files, me=()):
    with tempfile.TemporaryDirectory() as folder:
        for name, data in files.items():
            path = Path(folder) / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data if isinstance(data, bytes) else data.encode("utf-8"))
        return selfkeeper.build(folder, list(me))


def held(life):
    """Everything a life holds, as things that can be counted, whatever order they were found in. Hours and minutes are
    rounded, since adding them up in another order changes the last digit."""
    out = Counter()
    for kind in ("posts", "notes", "work", "books", "calendar", "kept", "asked", "moods", "diary", "stories", "comments", "periods"):
        for items in getattr(life, kind).values():
            out.update((kind, item) for item in items)
    for kind in ("visits", "talk", "music", "watched", "searches", "hours", "places", "located", "steps", "sleep"):
        for month, counts in getattr(life, kind).items():
            for name, count in counts.items():
                out[(kind, month, name)] += round(count, 4)
    for month, count in life.sent.items():
        out[("sent", month)] = count
    for person, card in life.people.items():
        out[("person", person, tuple(sorted(card.items())))] = 1
    out.update(("reply", *reply) for reply in life.replies)
    out.update(("photos", month) for month, count in life.photos.items() for _ in range(count))
    out.update(("undated", *book) for book in life.undated_books)
    return out


class Services(unittest.TestCase):
    """Every service, each way its copies can overlap."""

    def test_two_copies_are_one_life(self):
        for service in exports.PHONE + exports.COMPUTER:
            whole = read(getattr(Export(), service)())
            for way, files in exports.pairs(service).items():
                if way not in (WHOLE, HALF, LATER):
                    continue
                with self.subTest(service=service, way=way):
                    life = read(files)
                    self.assertEqual(held(life), held(whole))
                    self.assertEqual({**life.read, "location history files": 1}, {**whole.read, "location history files": 1})  # that one counts files

    def test_what_was_deleted_since_stays(self):
        for service in exports.PHONE + exports.COMPUTER:
            with self.subTest(service=service):
                june, newer = read(getattr(Export(JUNE), service)()), read(getattr(Export(gone=True), service)())
                life = held(read(exports.pairs(service)[GONE]))
                singles = {"person", "reply", "sent", "steps", "sleep", "work"}  # these are worked out from the whole, or change
                for copy in (june, newer):
                    missing = {one: count for one, count in held(copy).items() if one[0] not in singles and life[one] < count}
                    self.assertEqual(missing, {})

    def test_two_accounts_are_two(self):
        for service in exports.PHONE + exports.COMPUTER:
            if service in ("cycle", "health"):  # one body: the same days
                continue
            with self.subTest(service=service):
                mine, second = (read(getattr(Export(account=account), service)()) for account in ("irene", "second"))
                both = read(exports.pairs(service)[ACCOUNTS])
                count = lambda life: sum(count for one, count in held(life).items() if one[0] not in ("person", "sent", "undated", "located"))  # noqa: E731
                # Netflix's list has only days, so the same episode on the same day in both is one: nothing tells them apart
                self.assertAlmostEqual(count(both), count(mine) + count(second), delta=1.01 if service == "netflix" else 0.01)

    def test_one_download_with_the_same_things_twice(self):
        both = {**Export().spotify(), **Export().spotify_last_year()}
        self.assertEqual(held(read(both)), held(read(Export().spotify())))
        self.assertEqual(held(read(Export().youtube_twice())), held(read(Export().youtube())))

    def test_more_than_two_copies_in_any_order(self):
        copies = {"june": Export(JUNE), "half": Export(since=JUNE - timedelta(days=5)), "whole": Export(), "early": Export(JUNE - timedelta(days=100))}
        for service in exports.PHONE:
            whole = held(read(getattr(Export(), service)()))
            for order in (("half", "june", "whole", "early"), ("early", "half", "june"), ("whole", "whole", "half")):
                with self.subTest(service=service, order=order):
                    files = {f"{n}/{name}": data for n, copy in enumerate(order) for name, data in getattr(copies[copy], service)().items()}
                    self.assertEqual(held(read(files)), whole)


class Changed(unittest.TestCase):
    """What is the same thing though it looks different in the newer copy."""

    def test_another_time_zone(self):
        whole = read(Export().whatsapp())
        for hours in (-7, 3, 5.5):
            for newer in (Export(hours=hours), Export(hours=hours, summer=True), Export(since=JUNE - timedelta(days=20), hours=hours)):
                life = read(side_by_side("whatsapp", Export(JUNE), newer))
                self.assertEqual({name: card["messages"] for name, card in life.people.items()}, {name: card["messages"] for name, card in whole.people.items()})
                self.assertEqual([reply[1:] for reply in life.replies], [reply[1:] for reply in whole.replies])

    def test_someone_has_another_name(self):
        """What I wrote about people is kept under their name, so the name the older copy has stays."""
        for service, name in (("telegram", "Leo Hart"), ("whatsapp", "Kai"), ("messenger", "Daniel Ross"), ("instagram_chats", "Daniel Ross")):
            for order in ((Export(JUNE), Export(renamed=True)), (Export(renamed=True), Export(JUNE))):
                with self.subTest(service=service):
                    life = read(side_by_side(service, *order))
                    self.assertEqual(life.people, {**read(getattr(Export(), service)()).people})
                    self.assertIn(name, life.people)

    def test_edited_since(self):
        """The newer words are kept, once, whichever copy is read first."""
        for service in ("telegram", "whatsapp", "messenger", "facebook_posts", "calendar", "chatgpt"):
            newer = held(read(getattr(Export(edited=True), service)()))
            for order in ((Export(JUNE), Export(edited=True)), (Export(edited=True), Export(JUNE))):
                with self.subTest(service=service):
                    self.assertEqual(held(read(side_by_side(service, *order))), newer)

    def test_i_have_another_name(self):
        files = side_by_side("messenger", Export(JUNE), Export())
        files = {name: data.replace("Irene Brooks", "Irene Hart") if name.startswith("b/") else data for name, data in files.items()}
        self.assertEqual(held(read(files)), held(read(Export().messenger())))
        files = side_by_side("whatsapp", Export(JUNE), Export())
        files = {name: data.replace(" - Irene:", " - Irene Brooks:") if name.startswith("b/") else data for name, data in files.items()}
        self.assertEqual(held(read(files)), held(read(Export().whatsapp())))


class Small(unittest.TestCase):
    """Small cases, one rule each. The phone app's tests read the same files."""

    def setUp(self):
        # a test before this one may have switched the days to this computer's clock (days_by_this_clock); here it is London's, as in a new process
        was = (selfkeeper.BY_THIS_CLOCK, selfkeeper.copying.day_here)
        selfkeeper.BY_THIS_CLOCK, selfkeeper.copying.day_here = False, None
        self.addCleanup(lambda: (setattr(selfkeeper, "BY_THIS_CLOCK", was[0]), setattr(selfkeeper.copying, "day_here", was[1])))
        self.folder = tempfile.TemporaryDirectory()
        self.root = Path(self.folder.name)

    def tearDown(self):
        self.folder.cleanup()

    def write(self, name, text):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8", newline="")

    def build(self, *me):
        return selfkeeper.build(self.root, list(me))

    def test_the_same_words_twice_are_two(self):
        lines = "14/06/2026, 10:00 - Leo: ok\n14/06/2026, 10:00 - Leo: ok\n14/06/2026, 10:05 - Irene: see you there\n"
        self.write("a/WhatsApp Chat with Leo.txt", lines)
        self.write("b/WhatsApp Chat with Leo.txt", lines + "15/06/2026, 10:00 - Leo: ok\n")
        life = self.build("Irene")
        self.assertEqual(life.people["Leo"]["messages"], 4)
        self.assertEqual(life.read["WhatsApp chats"], 1)

    def test_a_song_twice_in_a_day(self):
        self.write("a/StreamingHistory_music_0.json", json.dumps([{"endTime": f"2026-06-01 {hour}:15", "artistName": "Björk", "trackName": "Jóga", "msPlayed": 300000}
                                                                  for hour in ("09", "21")]))
        self.write("b/Streaming_History_Audio_0.json", json.dumps([{"ts": f"2026-06-01T{hour}:15:40Z", "master_metadata_album_artist_name": "Björk", "ms_played": 300000}
                                                                   for hour in ("09", "21")] + [{"ts": "2020-01-01T10:00:00Z", "master_metadata_album_artist_name": "Björk", "ms_played": 60000}]))
        life = self.build()
        self.assertEqual((life.music["2026-06"]["Björk"], life.music["2020-01"]["Björk"]), (10, 1))
        self.assertEqual(life.read["songs played (Spotify)"], 3)

    def test_one_chat_given_twice_does_not_make_the_other_person_me(self):
        for folder in "ab":
            self.write(f"{folder}/WhatsApp Chat with Leo.txt", "14/06/2026, 10:00 - Leo: Are you up?\n14/06/2026, 10:05 - Irene: yes, and hungry\n")
        life = self.build()
        self.assertEqual((life.people["Leo"]["messages"], life.people["Leo"]["mine"]), (2, 1))  # its file is named after Leo, so I am the other one

    def test_who_i_am_in_the_only_chat(self):
        chat = "14/06/2026, 10:00 - Leo: Are you up?\n14/06/2026, 10:05 - Irene: yes, and hungry\n"
        self.write("WhatsApp Chat - Leo.zip/_chat.txt", chat)
        self.assertEqual(self.build().replies, [["2026-06-14", "Leo", "Are you up?", "yes, and hungry"]])

    def test_a_chat_that_does_not_say_who_i_am(self):
        self.write("_chat.txt", "14/06/2026, 10:00 - Leo: Are you up?\n14/06/2026, 10:05 - Irene: yes, and hungry\n")
        life = self.build()
        self.assertEqual((life.replies, [line[2:] for line in life.said]), ([], [["Leo", "Are you up?"], ["Irene", "yes, and hungry"]]))  # each line is its writer's

    def test_my_name_in_whatsapp_is_not_the_one_i_typed(self):
        self.write("WhatsApp Chat with Leo.txt", "14/06/2026, 10:00 - Leo: Are you up?\n14/06/2026, 10:05 - Irene: yes, and hungry\n")
        self.write("WhatsApp Chat with Anna.txt", "15/06/2026, 10:00 - Anna: Coffee?\n")
        life = self.build("Irene Brooks")
        self.assertEqual({name: card["mine"] for name, card in life.people.items()}, {"Leo": 1, "Anna": 0})

    def test_who_i_am_in_one_telegram_chat(self):
        said = [("Leo", "user777", "Are you up?"), ("Irene", "user111", "yes, and hungry")]
        self.write("ChatExport/result.json", json.dumps({"name": "Leo", "type": "personal_chat", "id": 777, "messages": [
            {"id": n, "type": "message", "date": f"2026-06-14T10:0{n}:00", "from": name, "from_id": who, "text": words} for n, (name, who, words) in enumerate(said)]}))
        self.assertEqual(self.build().replies, [["2026-06-14", "Leo", "Are you up?", "yes, and hungry"]])

    def test_names_a_browser_changed(self):
        netflix = "Title,Date\n\"Dark: Season 1: Secrets\",6/1/26\n"
        self.write("NetflixViewingHistory.csv", netflix)
        self.write("NetflixViewingHistory (1).csv", netflix + "\"Pachinko: Season 1: One\",9/1/26\n")
        self.write("goodreads_library_export-2.csv", "Book Id,Title,Author,Date Read,Exclusive Shelf\n1,Momo,Michael Ende,2026/02/03,read\n")
        self.write("Positions copy.csv", "Company Name,Title,Started On,Finished On\nKran,Designer,Dec 2020,May 2024\n")
        self.write("WhatsApp Chat with Leo.txt", "14/06/2026, 10:00 - Leo: Are you up?\n")
        self.write("WhatsApp Chat with Leo (1).txt", "14/06/2026, 10:00 - Leo: Are you up?\n14/12/2026, 10:00 - Leo: Merry Christmas\n")
        life = self.build("Irene")
        self.assertEqual({month: dict(shows) for month, shows in life.watched.items()}, {"2026-06": {"Dark": 1}, "2026-09": {"Pachinko": 1}})
        self.assertEqual((life.read["books read"], life.read["LinkedIn positions"]), (1, 1))
        self.assertEqual({name: card["messages"] for name, card in life.people.items()}, {"Leo": 2})

    def test_both_of_netflix_files(self):
        self.write("NetflixViewingHistory.csv", "Title,Date\n\"Dark: Season 1: Secrets\",6/2/26\n\"Dark: Season 1: Lies\",6/9/26\n\"Dark: Season 1: Lies\",6/9/26\n")
        self.write("ViewingActivity.csv", "Profile Name,Start Time,Duration,Attributes,Title\n"
                                          "Irene,2026-06-01 23:10:00,00:50:00,,Dark: Season 1: Secrets (Episode 1)\nMira,2026-06-09 20:00:00,00:50:00,,Dark: Season 1: Lies (Episode 2)\n")
        self.assertEqual(self.build().watched["2026-06"]["Dark"], 3)  # one day apart is one, and twice that day is two

    def test_what_someone_took_back_stays(self):
        self.write("a/WhatsApp Chat with Leo.txt", "14/06/2026, 10:00 - Leo: I miss you\n14/06/2026, 10:05 - Irene: come over then\n")
        self.write("b/WhatsApp Chat with Leo.txt", "14/06/2026, 10:00 - Leo: This message was deleted\n14/06/2026, 10:05 - Irene: come over then\n")
        life = self.build("Irene")
        self.assertEqual((life.people["Leo"]["messages"], life.replies), (2, [["2026-06-14", "Leo", "I miss you", "come over then"]]))

    def test_someone_who_left_keeps_the_name_i_know(self):
        said = [{"sender_name": "Irene", "timestamp_ms": 1780000100000, "content": "hey"}]
        for folder, name in (("a", "Facebook user"), ("b", "Daniel Ross")):
            older = [{"sender_name": name, "timestamp_ms": 1780000000000 + n, "content": "hi there"} for n in range(2 if folder == "a" else 1)]
            self.write(f"{folder}/messages/inbox/daniel_77/message_1.json", json.dumps({"participants": [{"name": name}, {"name": "Irene"}], "messages": said + older, "title": name}))
        life = self.build("Irene")
        self.assertEqual({name: card["messages"] for name, card in life.people.items()}, {"Daniel Ross": 3})

    def test_a_job_i_left_since(self):
        head = "Company Name,Title,Started On,Finished On\n"
        self.write("a/Positions.csv", head + "Lumen,Senior Designer,Jun 2024,\n")
        self.write("b/Positions.csv", head + "Lumen,Senior Designer,Jun 2024,Oct 2026\n")
        life = self.build()
        self.assertEqual(dict(life.work), {"2024-06": [("2024-06", "Started as Senior Designer at Lumen")], "2026-10": [("2026-10", "Left Lumen")]})
        self.assertEqual(life.read["LinkedIn positions"], 1)

    def test_an_event_that_moved(self):
        event = "BEGIN:VEVENT\r\nUID:1@x\r\nDTSTAMP:{}T000000Z\r\nDTSTART:{}T100000Z\r\nSUMMARY:Dentist\r\nEND:VEVENT\r\n"
        self.write("a/Irene.ics", event.format("20261220", "20260620"))
        self.write("b/Irene.ics", event.format("20260614", "20260618") + event.replace("UID:1", "UID:2").format("20260614", "20260601"))
        self.assertEqual(dict(self.build().calendar), {"2026-06": [("2026-06-20", "Dentist", "10:00"), ("2026-06-01", "Dentist", "10:00")]})

    def test_half_a_day_of_steps(self):
        self.write("a/Daily activity metrics.csv", "Date,Step count\n2026-06-13,8000\n2026-06-14,900\n")
        self.write("b/Daily activity metrics.csv", "Date,Step count\n2026-06-14,7000\n2026-06-15,5000\n")
        life = self.build()
        self.assertEqual(life.steps["2026-06"], {"2026-06-13": 8000, "2026-06-14": 7000, "2026-06-15": 5000})
        self.assertEqual(life.read["days of steps"], 3)

    def test_a_number_that_is_not_in_my_contacts(self):
        lines = "".join(f"{day:02}/06/2026, 10:00 - {{0}}: Your parcel {day} is ready\n{day:02}/06/2026, 10:05 - Irene: ok\n" for day in range(1, 9))
        for folder, more in (("a", ""), ("b", "14/12/2026, 10:00 - {0}: Your parcel 9 is ready\n")):
            self.write(f"{folder}/WhatsApp Chat with +1 555 010 2345.txt", (lines + more).format("+1 555 010 2345"))
            self.write(f"{folder}/WhatsApp Chat with +1 555 010 9999.txt", "14/06/2026, 10:00 - +1 555 010 9999: ok\n")  # nobody answered it
        self.write("a/WhatsApp Chat with Leo.txt", "14/06/2026, 10:00 - Leo: Are you up?\n14/06/2026, 10:05 - Irene: yes, and hungry\n")
        life = self.build("Irene")
        self.assertEqual({name: card["messages"] for name, card in life.people.items()}, {"+1 555 010 2345": 17, "+1 555 010 9999": 1, "Leo": 2})

    def test_a_number_that_got_a_name(self):
        lines = "".join(f"{day:02}/06/2026, 10:00 - {{0}}: Your parcel {day} is ready\n{day:02}/06/2026, 10:05 - Irene: ok\n" for day in range(1, 25))
        self.write("a/WhatsApp Chat with +1 555 010 2345.txt", lines.format("+1 555 010 2345"))
        self.write("b/WhatsApp Chat with Plumber.txt", lines.format("Plumber") + "14/12/2026, 10:00 - Plumber: See you at noon\n")
        # too little was said to know: this number and Rosa stay two
        self.write("a/WhatsApp Chat with +1 555 010 9999.txt", "14/06/2026, 10:00 - +1 555 010 9999: hey\n14/06/2026, 10:01 - Irene: hi!\n")
        self.write("b/WhatsApp Chat with Rosa.txt", "14/06/2026, 10:00 - Rosa: hey\n14/06/2026, 10:01 - Irene: hi!\n")
        life = self.build("Irene")
        self.assertEqual({name: card["messages"] for name, card in life.people.items()}, {"Plumber": 49, "+1 555 010 9999": 2, "Rosa": 2})
        self.assertEqual(len(life.replies), 26)

    def chat(self, folder, name, *talk):
        """A WhatsApp chat; each of `talk` is (day of June, time, whether I wrote it, the words)."""
        self.write(f"{folder}/WhatsApp Chat with {name}.txt", "".join(f"{day:02}/06/2026, {at} - {'Irene' if mine else name}: {said}\n" for day, at, mine, said in sorted(talk)))

    def counts(self):
        return {name: card["messages"] for name, card in sorted(self.build("Irene").people.items())}

    def test_someone_i_renamed(self):
        talk = [one for day in range(1, 7) for one in ((day, "10:00", False, f"The garden on day {day} of June"), (day, "10:05", True, f"I will come by at {day} then"))]
        self.chat("a", "Leo", *talk)
        self.chat("b", "Leo Work", *talk, (20, "10:00", False, "See you at noon"))
        self.assertEqual(self.counts(), {"Leo": 13})

    def test_two_people_who_sent_me_the_same(self):
        # the same texts passed on in the same minutes, and my short thanks for them: Mom and Dad stay two
        passed = [one for day in range(1, 11) for one in ((day, "10:00", False, f"Passed on: recipe {day} for pancakes"), (day, "10:01", True, "thanks!"))]
        self.chat("a", "Mom", *passed)
        self.chat("a", "Dad", *passed)
        # one long greeting from me to both, and wishes from both with the same long answer
        both = [one for day in range(1, 11) for one in ((day, "09:00", True, f"Good morning my dear family, day {day}"), (day, "09:10", False, f"Good morning to you, dear, day {day}"))]
        self.chat("b", "Anna", *both, *((day, "18:00", False, f"Only Anna knows about day {day}") for day in range(1, 11)))
        self.chat("b", "Rosa", *both)
        self.assertEqual(self.counts(), {"Anna": 30, "Dad": 20, "Mom": 20, "Rosa": 20})

    def test_a_renamed_chat_without_answers_of_mine(self):
        news = [(day, "10:00", False, f"School is closed today, notice {day}") for day in range(1, 29)]
        self.chat("a", "+1 555 010 2345", *news)
        self.chat("b", "Dad", *news)
        self.assertEqual(self.counts(), {"+1 555 010 2345": 28, "Dad": 28})

    def test_two_groups_with_the_same_posts(self):
        def group(folder, name, who):
            self.write(f"{folder}/WhatsApp Chat with {name}.txt", "".join(f"{day:02}/06/2026, 10:0{n} - {one}: Post {day} from {one} to everyone\n" for day in range(1, 7) for n, one in enumerate(who)))
        group("a", "Class A", ["Ms Lind", "Mr Ross"])
        group("a", "Class B", ["Ms Lind", "Mr Ross"])
        group("a", "Choir", ["Leo", "Anna", "Rosa", "Irene"])
        group("b", "Choir 2026", ["Leo", "Anna", "Rosa", "Irene"])
        self.assertEqual(self.counts(), {"Choir (group)": 24, "Class A (group)": 12, "Class B (group)": 12})

    def test_one_message_to_many_does_not_make_them_one(self):
        for folder, name in (("a", "Leo"), ("b", "Rosa")):
            self.write(f"{folder}/WhatsApp Chat with {name}.txt", "".join(f"{day:02}/06/2026, 10:00 - Irene: We meet at the lake on day {day}\n" for day in range(1, 5)))
        self.assertEqual(sorted(self.build("Irene").people), ["Leo", "Rosa"])

    def test_the_day_moves_with_the_clock(self):
        # from Tokyo to New York, 13 hours back: Leo wrote at 8:00 on the 11th there, and I answered half an hour later
        self.write("a/WhatsApp Chat with Leo.txt", "10/06/2026, 09:00 - Leo: Are you coming to the lake on Sunday?\n10/06/2026, 09:01 - Irene: Yes, I will bring the boat\n"
                                                   "11/06/2026, 08:00 - Leo: Did you find the scarf?\n")
        self.write("b/WhatsApp Chat with Leo.txt", "09/06/2026, 20:00 - Leo: Are you coming to the lake on Sunday?\n09/06/2026, 20:01 - Irene: Yes, I will bring the boat\n"
                                                   "10/06/2026, 19:00 - Leo: Did you find the scarf?\n10/06/2026, 19:30 - Irene: It was in the car all along\n")
        life = self.build("Irene")
        self.assertEqual(life.replies, [["2026-06-10", "Leo", "Are you coming to the lake on Sunday?", "Yes, I will bring the boat"],
                                        ["2026-06-11", "Leo", "Did you find the scarf?", "It was in the car all along"]])
        self.assertEqual(life.people["Leo"], {"first": "2026-06-10", "last": "2026-06-11", "messages": 4, "mine": 2})

    def test_they_never_wrote_after_my_answer(self):
        # Telegram writes the day by the clock of the computer that made the copy, and the exact time beside it
        def chat(*messages):
            return json.dumps({"personal_information": {"user_id": 1}, "chats": {"list": [{"name": "Leo", "type": "personal_chat", "id": 7, "messages": [
                {"id": n, "type": "message", "date": day, "date_unixtime": str(at), "from": who, "from_id": f"user{7 if who == 'Leo' else 1}", "text": said} for n, day, at, who, said in messages]}]}})
        self.write("a/result.json", chat((5, "2026-06-11T08:00:00", 1781132400, "Leo", "Did you find the scarf?")))
        self.write("b/result.json", chat((5, "2026-06-10T19:00:00", 1781132400, "Leo", "Did you find the scarf?"), (6, "2026-06-10T19:30:00", 1781134200, "Irene", "It was in the car")))
        self.assertEqual(self.build().replies, [["2026-06-10", "Leo", "Did you find the scarf?", "It was in the car"]])

    def test_two_messages_in_one_minute(self):
        lines = "14/06/2026, 10:01 - Irene: Yes, I will bring the boat\n15/06/2026, 09:00 - Leo: Did you find the scarf?\n15/06/2026, 09:05 - Irene: It was in the car\n"
        self.write("a/WhatsApp Chat with Leo.txt", "14/06/2026, 10:00 - Leo: The secret is under the stone\n" + lines + "16/06/2026, 09:00 - Leo: See you on Sunday then\n")
        self.write("b/WhatsApp Chat with Leo.txt", "14/06/2026, 10:00 - Leo: Something else entirely here\n" + lines + "16/06/2026, 09:00 - Leo: See you on Saturday then\n")
        life = self.build("Irene")
        self.assertEqual(life.people["Leo"]["messages"], 6)  # the two at 10:00 both stay, and the one on the 16th was edited
        self.assertEqual(life.replies[0][2], "The secret is under the stone\nSomething else entirely here")

    def test_a_mood_diary_with_a_new_column(self):
        self.write("a/daylio_export.csv", "full_date,date,weekday,time,mood,activities,note_title,note\n2026-05-01,May 1,Friday,21:30,awful,,,A long line about the day\n"
                                          "2026-05-02,May 2,Saturday,21:30,meh,,,\n2026-05-03,May 3,Sunday,21:30,good,,,\n2026-05-04,May 4,Monday,21:30,good,,,\n")
        self.write("b/daylio_export.csv", "full_date,date,weekday,time,mood,activities,scales,note_title,note\n2026-05-01,May 1,Friday,21:30,good,,,,\n"
                                          "2026-05-02,May 2,Saturday,21:30,rad,,,,\n2026-05-03,May 3,Sunday,21:30,good,,,,\n2026-05-04,May 4,Monday,21:30,good,,,,\n2026-05-05,May 5,Tuesday,21:30,meh,,,,\n")
        self.write("b/diary.csv", "date,mood,short_diary\n2026-05-02,calm,Rain\n")  # another app
        life = self.build()
        self.assertEqual(sorted(life.moods["2026-05"]), [("2026-05-01", "good"), ("2026-05-02", "calm"), ("2026-05-02", "rad"), ("2026-05-03", "good"), ("2026-05-04", "good"), ("2026-05-05", "meh")])
        self.assertEqual(sorted(life.diary["2026-05"]), [("2026-05-01", "A long line about the day"), ("2026-05-02", "Rain")])

    def test_two_mood_diaries_with_the_same_times(self):
        self.write("a/daylio.csv", "full_date,date,weekday,time,mood,activities,note_title,note\n2026-05-01,May 1,Friday,20:00,good,,,Walked with Anna\n2026-05-02,May 2,Saturday,20:00,good,,,Quiet day\n"
                                   "2026-05-03,May 3,Sunday,20:00,good,,,A long line about the sea\n")
        self.write("b/other.csv", "date,time,mood,note\n2026-05-01,20:00,good,Dentist was fine\n2026-05-02,20:00,bad,Argued at work\n")
        # the same diary later: one note got longer, one is another one
        self.write("c/daylio.csv", "full_date,date,weekday,time,mood,activities,note_title,note\n2026-05-03,May 3,Sunday,20:00,good,,,A long line about the sea and the wind\n2026-05-02,May 2,Saturday,20:00,good,,,Mom called at noon\n")
        life = self.build()
        self.assertEqual(sorted(life.diary["2026-05"]), [("2026-05-01", "Dentist was fine"), ("2026-05-01", "Walked with Anna"), ("2026-05-02", "Argued at work"), ("2026-05-02", "Mom called at noon"),
                                                         ("2026-05-02", "Quiet day"), ("2026-05-03", "A long line about the sea and the wind")])

    def test_my_own_notes(self):
        self.write("a/my_events.csv", "date,title,note\n2020-01,Moved to Lisbon,\n1977,Dad was born,in Kazan\n")
        self.write("b/my_events.csv", "date,title,note\n2020-01,Moved to Lisbon,with two bags\n1977,Dad was born,in Kazan\n1977,Dad's twin was born,\n")
        self.write("a/my_homes.csv", "place,from,until\nLisbon,2020-01,\n")
        self.write("b/my_homes.csv", "place,from,until\nLisbon,2020-01,2026-08\nPorto,2026-08,\n")
        life = self.build()
        self.assertEqual(life.notes["2020-01"], [("2020-01", "Moved to Lisbon", "with two bags")])
        self.assertEqual(len(life.notes["1977"]), 2)
        self.assertEqual(life.told_homes, [("Lisbon", "2020-01", "2026-08"), ("Porto", "2026-08", "")])

    def test_how_far_my_copies_go(self):
        self.write("a/WhatsApp Chat with Leo.txt", "14/05/2026, 10:00 - Leo: Are you up?\n14/06/2026, 10:05 - Irene: yes, and hungry\n")
        self.write("b/WhatsApp Chat with Leo.txt", "14/05/2026, 10:00 - Leo: Are you up?\n")
        life = self.build("Irene")
        self.assertEqual(life.held["WhatsApp chats"], {"first": "2026-05-14", "last": "2026-06-14", "months": {"2026-05": 1, "2026-06": 1}, "people": {"Leo": ("2026-06-14", 2)}})


if __name__ == "__main__":
    unittest.main()
