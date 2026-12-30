"""Selfkeeper reads each format right: one small made-up file per format, then the page.

    python -m unittest discover -s tests
"""
import json
import sys
import tempfile
import unittest
import zipfile
import zoneinfo
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "toolkit" / "selfkeeper"))
import selfkeeper  # noqa: E402
import places  # noqa: E402


def meta(text):
    return text.encode("utf-8").decode("latin-1")


class Formats(unittest.TestCase):
    def setUp(self):
        # a test before this one may have switched the days to this computer's clock (days_by_this_clock); here it is London's, as in a new process
        was = (selfkeeper.BY_THIS_CLOCK, selfkeeper.copying.day_here)
        selfkeeper.BY_THIS_CLOCK, selfkeeper.copying.day_here = False, None
        self.addCleanup(lambda: (setattr(selfkeeper, "BY_THIS_CLOCK", was[0]), setattr(selfkeeper.copying, "day_here", was[1])))
        self.folder = tempfile.TemporaryDirectory()
        self.root = Path(self.folder.name)

    def tearDown(self):
        self.folder.cleanup()

    def write(self, name, text, encoding="utf-8"):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        if isinstance(text, bytes):
            path.write_bytes(text)
        else:
            path.write_text(text, encoding=encoding, newline="")  # line endings exactly as written, on every system
        return path

    def build(self, *me):
        return selfkeeper.build(self.root, list(me))

    def test_whatsapp_us_and_iphone_formats(self):
        self.write("WhatsApp Chat with Pat.txt", "7/4/19, 9:41 PM - Pat: Happy 4th!\n7/4/19, 9:45 PM - Me: You too!\n")
        self.write("WhatsApp Chat - Sam/_chat.txt", "[03.02.20, 18:22:10] Sam: hey\n[03.02.20, 18:23:01] Me: hi\n")
        life = self.build()
        self.assertEqual(life.people["Pat"]["first"], "2019-07-04")  # July 4, not April 7
        self.assertEqual(life.people["Sam"]["first"], "2020-02-03")
        self.assertEqual(life.people["Pat"]["mine"], 1)  # "Me" is in both chats, so it's me

    def test_whatsapp_from_an_iphone_still_zipped(self):
        with zipfile.ZipFile(self.root / "WhatsApp Chat - Leo Hart.zip", "w") as archive:
            archive.writestr("_chat.txt", "[14.03.21, 19:02:11] Leo Hart: Hi!\n[14.03.21, 19:03:40] Me: Hello\n")
        life = self.build("Me")
        self.assertEqual(list(life.people), ["Leo Hart"])  # not "Leo Hart.zip"

    def test_whatsapp_as_phones_in_other_regions_write_it(self):
        """The same two messages, December 24, 2026 at 9:14 PM and February 3, 2027 at 9:05 AM, as 12 regions write them."""
        ways = {"United States": ("12/24/26, 9:14\u202fPM - ", "2/3/27, 9:05\u202fAM - "),
                "United Kingdom, iPhone": ("[24/12/2026, 21:14:33] ", "\u200e[03/02/2027, 09:05:10] "),
                "Denmark": ("24.12.2026 21.14 - ", "03.02.2027 09.05 - "),
                "Denmark, iPhone": ("[24.12.2026 21.14.33] ", "[03.02.2027 09.05.10] "),
                "Finland": ("24.12.2026 klo 21.14 - ", "3.2.2027 klo 9.05 - "),
                "Indonesia": ("24/12/26 21.14 - ", "03/02/27 09.05 - "),
                "Hungary": ("2026. 12. 24. 21:14 - ", "2027. 02. 03. 9:05 - "),
                "South Korea, iPhone": ("[2026. 12. 24. 오후 9:14:33] ", "[2027. 2. 3. 오전 9:05:10] "),
                "Taiwan": ("2026/12/24 晚上9:14 - ", "2027/2/3 上午9:05 - "),
                "China": ("2026/12/24 21:14 - ", "2027/2/3 09:05 - "),  # one digit for the days 1 to 9
                "Egypt": ("٢٤\u200f/١٢\u200f/٢٠٢٦، ٩:١٤ م - ", "٣/٢/٢٠٢٧، ٩:٠٥ ص - "),
                "Thailand, iPhone": ("[24/12/2569 21:14:33] ", "[3/2/2570 09:05:10] ")}
        for n, (first, second) in enumerate(ways.values()):
            name = f"Person {chr(65 + n)}"
            self.write(f"WhatsApp Chat - {name}/_chat.txt", f"{first}{name}: hello\n{second}Mia Stone: at 8.30: the usual\nand bring 24.12. 18.30 tickets: two\n")
        life = self.build("Mia Stone")
        self.assertEqual({name: (card["first"], card["last"], card["messages"], card["mine"]) for name, card in life.people.items()},
                         {f"Person {chr(65 + n)}": ("2026-12-24", "2027-02-03", 2, 1) for n in range(len(ways))})
        self.assertEqual(life.skipped, {})
        for region, (first, second) in ways.items():
            rows = selfkeeper.whatsapp_messages(f"{first}Zoe Park: hello\n{second}Mia Stone: at 8.30: the usual\nand bring 24.12. 18.30 tickets: two\n")
            self.assertEqual([(day, who, said, at % 86400 // 60) for day, who, said, at in rows],
                             [("2026-12-24", "Zoe Park", "hello", 21 * 60 + 14), ("2027-02-03", "Mia Stone", "at 8.30: the usual\nand bring 24.12. 18.30 tickets: two", 9 * 60 + 5)], region)

    def test_a_whatsapp_chat_with_dates_no_one_can_read_is_counted(self):
        self.write("WhatsApp Chat with Zoe Park.txt", "۱۴۰۵/۱۰/۳ ۲۱:۱۴ - Zoe Park: hello\n۱۴۰۵/۱۰/۴ ۲۱:۱۴ - Mia Stone: hi\n")  # Iran's own calendar
        self.write("WhatsApp Chat with Sam Reed.txt", "Thursday evening, Sam Reed: hello\n")
        self.write("WhatsApp Chat with Joe Lund.txt", "12/24/26, 9:14 PM - Messages and calls are end-to-end encrypted.\n")  # nobody wrote yet
        self.write("WhatsApp Chat with Ann Lee.txt", "")
        life = self.build()
        self.assertEqual((dict(life.people), life.skipped), ({}, {"WhatsApp chats with dates Selfkeeper can't read": 2}))

    def test_what_whatsapp_adds_to_a_message_is_nobodys_words(self):
        """"<This message was edited>" behind the words, the name of a file, a call, each after an invisible sign on an iPhone."""
        sign, rtl = "\u200e", "\u200f"
        self.write("WhatsApp Chat - Zoe Park/_chat.txt", "".join(f"[04.03.26, 11:{26 + n}:41] {line}\n" for n, line in enumerate((
            f"Zoe Park: soup at six, I promise {sign}<This message was edited>", f"Mia Stone: two lines\nof soup {sign}<Сообщение изменено>",
            f"Zoe Park: look {sign}<attached: 00000012-PHOTO-2026-03-04-11-28-41.jpg>", f"Mia Stone: {sign}Missed voice call, {sign}Tap to call back",
            f"Zoe Park: {rtl}התמונה הושמטה", "Mia Stone: 3 < 5 <3 and <b>"))))
        self.write("WhatsApp Chat with Leo Hart.txt", "".join(f"3/4/26, 11:{26 + n} AM - {line}\n" for n, line in enumerate((
            "Leo Hart: the red one <This message was edited>", "Mia Stone: IMG-20260304-WA0003.jpg (file attached)",
            "Leo Hart: IMG-20260304-WA0004.jpg (file attached)\nlook at this one", "Mia Stone: Данное сообщение удалено", "Mia Stone: see report.pdf (page two)"))))
        life = self.build("Mia Stone")
        self.assertEqual({name: (card["messages"], card["mine"]) for name, card in life.people.items()}, {"Zoe Park": (6, 3), "Leo Hart": (5, 3)})
        said = {(person, words) for _, person, theirs, mine, *_ in life.replies for words in (theirs, mine)} | {(person, words) for _, person, _, words in life.said}
        self.assertEqual({words for _, words in said if "\u200e" in words or "edited" in words or "изменено" in words or "attached" in words or "IMG" in words or "call" in words}, set())
        self.assertIn(("Zoe Park", "soup at six, I promise"), said)

    def test_whatsapp_chats_named_in_more_languages(self):
        for name in ("WhatsApp Chat with Zoe Park (1).txt", "WhatsApp-chat med Zoe Park.txt", "WhatsApp-chatt med Zoe Park.txt",
                     "Чат WhatsApp с Zoe Park.txt", "Чат WhatsApp с контактом Zoe Park.txt", "WhatsApp Chat - Zoe Park.zip/_chat.txt"):
            self.assertEqual(selfkeeper.whatsapp_chat_name(name), "Zoe Park", name)

    def test_the_second_copy_of_a_whatsapp_chat_from_an_iphone(self):
        """Files on an iPhone calls it "WhatsApp Chat - Zoe Park 2.zip". Somebody who is called that keeps the number."""
        chat = lambda who, n: "".join(f"[{1 + i // 28}/{1 + i % 28}/26, 9:14:0{i % 10} PM] {who if i % 2 else 'Mia Stone'}: number {i} for {who}\n" for i in range(n))  # noqa: E731
        for name, who, n in (("Zoe Park", "Zoe Park", 60), ("Zoe Park 2", "Zoe Park", 90), ("Flat 2", "Flat 2", 30)):
            with zipfile.ZipFile(self.root / f"WhatsApp Chat - {name}.zip", "w") as archive:
                archive.writestr("_chat.txt", chat(who, n))
        self.assertEqual({name: card["messages"] for name, card in self.build().people.items()}, {"Zoe Park": 90, "Flat 2": 30})

    def test_telegram_owner_from_the_export(self):
        self.write("result.json", json.dumps({"personal_information": {"user_id": 1, "first_name": "Ana"}, "chats": {"list": [
            {"name": "Bo", "type": "personal_chat", "messages": [
                {"type": "message", "date": "2021-05-01T10:00:00", "from": "Ana", "from_id": "user1", "text": "hi"},
                {"type": "message", "date": "2021-05-02T10:00:00", "from": "Bo", "from_id": "user2", "text": "hey"}]}]}}))
        life = self.build()
        self.assertEqual(life.people["Bo"]["messages"], 2)
        self.assertEqual(life.sent["2021-05"], 1)

    def test_messenger_thread_with_meta_encoding(self):
        thread = {"participants": [{"name": meta("Zoë")}, {"name": meta("Ana")}], "messages": [
            {"sender_name": meta("Zoë"), "timestamp_ms": 1620000000000, "content": meta("café?")},
            {"sender_name": meta("Ana"), "timestamp_ms": 1620000100000, "content": "yes"}]}
        self.write("facebook/messages/inbox/zoe_1/message_1.json", json.dumps(thread))
        life = self.build("Ana")
        self.assertIn("Zoë", life.people)  # the broken encoding is fixed
        self.assertEqual(life.read["Messenger chats"], 1)

    def messenger(self, name, first, last, encrypted=0, group=()):
        """One chat with Mia Stone, a message from each every tenth day: in Facebook's download, or in its second file."""
        rows, day = [], datetime.fromisoformat(first).replace(tzinfo=timezone.utc)
        while day.strftime("%Y-%m-%d") <= last:
            rows += [(day.replace(hour=9), group[0] if group else name, f"Are you free on {day:%B %d}?"), (day.replace(hour=10), "Mia Stone", "Yes, at eight")]
            day += timedelta(days=10)
        stamp = lambda when: int(when.timestamp() * 1000)  # noqa: E731
        if encrypted:
            self.write(f"facebook 2/messages/{name}_{encrypted}.json", json.dumps({"participants": ["Mia Stone", name], "threadName": f"{name}_{encrypted}", "messages": [
                {"isUnsent": False, "media": [], "reactions": [], "senderName": who, "text": said, "timestamp": stamp(when), "type": "text"} for when, who, said in rows]
                + [{"isUnsent": True, "senderName": name, "text": "", "timestamp": stamp(rows[-1][0]) + 60000, "type": "text"}]}))
        else:
            people = [*(group or [name]), "Mia Stone"]
            self.write(f"facebook 1/your_activity_across_facebook/messages/inbox/{name.lower().replace(' ', '')}_{len(name)}{sum(map(ord, name))}/message_1.json", json.dumps({
                "participants": [{"name": one} for one in people], "title": name,
                "messages": [{"sender_name": who, "timestamp_ms": stamp(when), "content": said} for when, who, said in reversed(rows)]}))
        return len(rows)

    def test_encrypted_messenger_chats_from_the_second_file(self):
        """Facebook leaves encrypted chats out of its download. They come in a second file, with other names for the same things."""
        friends = ("Zoe Park", "Sam Reed", "Lea Moss")
        written = {name: self.messenger(name, "2020-01-05", "2024-04-10") + self.messenger(name, "2024-04-15", "2026-12-20", encrypted=n) for n, name in enumerate(friends, 1)}
        self.messenger("Book Club", "2023-01-02", "2026-12-21", group=friends)
        life = self.build()
        self.assertEqual({name: (card["messages"], card["first"]) for name, card in life.people.items() if name in friends}, {name: (n, "2020-01-05") for name, n in written.items()})
        self.assertEqual((life.read["Messenger chats"], life.me, life.skipped), (4, {"mia stone"}, {}))
        self.assertEqual(selfkeeper.snapshot(life)["encrypted"][:9], "2026-12-1")

    def test_the_second_file_alone(self):
        for n, name in enumerate(("Zoe Park", "Sam Reed"), 1):
            self.messenger(name, "2024-04-15", "2026-12-20", encrypted=n)
        life = self.build()
        self.assertEqual((sorted(life.people), life.me), (["Sam Reed", "Zoe Park"], {"mia stone"}))

    def test_facebook_without_its_second_file(self):
        """A chat that stops in its download after November 2023 may go on in the second file: counted, not read. One that
        stopped before that, a group, and a chat that goes to the end of the download don't."""
        for name, last in (("Zoe Park", "2024-03-09"), ("Sam Reed", "2024-06-02"), ("Joe Lund", "2022-06-01"), ("Ann Lee", "2026-12-01")):
            self.messenger(name, "2020-01-05", last)
        self.messenger("Book Club", "2023-01-02", "2026-12-21", group=("Zoe Park", "Sam Reed"))
        self.messenger("Old Club", "2023-01-02", "2024-12-21", group=("Zoe Park", "Sam Reed"))
        life = self.build()
        self.assertEqual(selfkeeper.goes_on(life), ["Zoe Park", "Sam Reed"] if list(life.people)[0] == "Zoe Park" else ["Sam Reed", "Zoe Park"])
        self.assertEqual(life.skipped, {selfkeeper.SECOND_FILE: 2})
        self.assertNotIn("encrypted", selfkeeper.snapshot(life))
        self.assertIn("2 Messenger chats that may go on in Facebook", selfkeeper.render(life, "My life"))

    def test_a_newer_download_beside_an_older_second_file(self):
        """The chats that went on to the end of the second file may go on after it; one that had stopped long before didn't."""
        for n, (name, last) in enumerate((("Zoe Park", "2026-12-20"), ("Sam Reed", "2026-11-20"), ("Lea Moss", "2026-05-20")), 1):
            self.messenger(name, "2020-01-05", "2024-04-10")
            self.messenger(name, "2024-04-15", last, encrypted=n)
        self.messenger("Book Club", "2023-01-02", "2027-03-01", group=("Zoe Park", "Sam Reed", "Lea Moss"))
        life = self.build()
        self.assertEqual((sorted(selfkeeper.goes_on(life)), life.skipped), (["Sam Reed", "Zoe Park"], {selfkeeper.SECOND_FILE: 2}))

    def test_the_html_version_of_a_download_is_counted(self):
        for name in ("instagram/your_instagram_activity/messages/inbox/zoe_1/message_1.html", "ChatExport/messages2.html",
                     "Takeout/YouTube and YouTube Music/history/watch-history.html", "Takeout/My Activity/Search/MyActivity.html"):
            self.write(name, "<html></html>")
        for name in ("Takeout/archive_browser.html", "Takeout/Keep/Groceries.html", "chat.html", "instagram/start_here.html"):  # they come beside the JSON
            self.write(name, "<html></html>")
        self.assertEqual(self.build().skipped, {selfkeeper.HTML: 4})

    def test_posts_and_retweets(self):
        self.write("your_posts_1.json", json.dumps([{"timestamp": 1600000000, "data": [{"post": meta("Привет")}]}]))
        self.write("data/tweets.js", "window.YTD.tweets.part0 = " + json.dumps([
            {"tweet": {"created_at": "Wed Oct 10 20:19:24 +0000 2018", "full_text": "my own words"}},
            {"tweet": {"created_at": "Wed Oct 10 21:19:24 +0000 2018", "full_text": "RT @someone: their words"}}]))
        life = self.build()
        texts = [text for items in life.posts.values() for _, _, text in items]
        self.assertIn("Привет", texts)
        self.assertIn("my own words", texts)
        self.assertNotIn("RT @someone: their words", texts)

    def test_calendar_with_folded_line_and_escapes(self):
        self.write("cal.ics", "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;TZID=Europe/Berlin:20220401T090000\r\n"
                              "SUMMARY:Moving day\\, finally and a very long\r\n  title\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n")
        life = self.build()
        self.assertEqual(life.calendar["2022-04"], [("2022-04-01", "Moving day, finally and a very long title", "09:00")])

    def test_an_evening_in_the_zone_of_the_calendar_stays_on_its_day(self):
        try:
            zoneinfo.ZoneInfo("America/Chicago")
        except zoneinfo.ZoneInfoNotFoundError:
            self.skipTest("this computer has no list of time zones")
        self.write("cal.ics", "BEGIN:VCALENDAR\nX-WR-TIMEZONE:America/Chicago\nBEGIN:VEVENT\nDTSTART:20270101T020000Z\nSUMMARY:Party at Nora's\nEND:VEVENT\n"
                              "BEGIN:VEVENT\nDTSTART;VALUE=DATE:20270101\nSUMMARY:Day off\nEND:VEVENT\nEND:VCALENDAR\n")
        life = self.build()
        self.assertEqual({month: list(events) for month, events in life.calendar.items()}, {"2026-12": [("2026-12-31", "Party at Nora's", "20:00")], "2027-01": [("2027-01-01", "Day off")]})

    def test_a_repeating_event_has_all_its_days_up_to_the_day_the_copy_was_made(self):
        event = "BEGIN:VEVENT\nUID:{}\nDTSTAMP:20240620T120000Z\nDTSTART{}\n{}SUMMARY:{}\nEND:VEVENT\n"
        self.write("cal.ics", "BEGIN:VCALENDAR\n"
                   + event.format("yoga", ";TZID=America/Chicago:20240521T183000", "RRULE:FREQ=WEEKLY;BYDAY=TU\nEXDATE;TZID=America/Chicago:20240604T183000\n", "Yoga")
                   + event.format("yoga", ";TZID=America/Chicago:20240612T183000", "RECURRENCE-ID;TZID=America/Chicago:20240611T183000\n", "Yoga")  # moved by a day
                   + event.format("rent", ";VALUE=DATE:20240131", "RRULE:FREQ=MONTHLY;BYMONTHDAY=-1;COUNT=4\n", "Rent")
                   + event.format("band", ":20240426T200000", "RRULE:FREQ=MONTHLY;BYDAY=-1FR;UNTIL=20240531T200000\n", "Band night")
                   + event.format("odd", ":20240501T100000", "RRULE:FREQ=YEARLY;BYWEEKNO=20\n", "Something odd")
                   + event.format("off", ":20240502T100000", "STATUS:CANCELLED\n", "Called off")
                   + "END:VCALENDAR\n")
        life = self.build()
        self.assertEqual({month: list(events) for month, events in life.calendar.items()}, {
            "2024-01": [("2024-01-31", "Rent", "", "2024-02-29 2024-03-31 2024-04-30")],
            "2024-04": [("2024-04-26", "Band night", "20:00", "2024-05-31")],
            "2024-05": [("2024-05-21", "Yoga", "18:30", "2024-05-28 2024-06-18"), ("2024-05-01", "Something odd", "10:00")],
            "2024-06": [("2024-06-12", "Yoga", "18:30")]})
        self.assertEqual(life.read["calendar events"], 5)
        page = selfkeeper.events_in(life, "2024-05")
        self.assertEqual(page, [("2024-05-01", "10:00", "Something odd", 1), ("2024-05-21", "18:30", "Yoga", 2), ("2024-05-31", "20:00", "Band night", 1)])

    def test_spotify_both_formats(self):
        self.write("StreamingHistory_music_0.json", json.dumps([{"endTime": "2023-01-05 10:00", "artistName": "Björk", "msPlayed": 200000}]))
        self.write("Streaming_History_Audio_2023_0.json", json.dumps([
            {"ts": "2023-01-06T10:00:00Z", "master_metadata_album_artist_name": "Björk", "ms_played": 100000},
            {"ts": "2023-01-07T10:00:00Z", "master_metadata_album_artist_name": None, "ms_played": 100000}]))  # a podcast
        life = self.build()
        self.assertAlmostEqual(life.music["2023-01"]["Björk"], 5.0)

    def test_youtube_skips_ads(self):
        self.write("watch-history.json", json.dumps([
            {"header": "YouTube", "title": "Watched A talk", "subtitles": [{"name": "TED"}], "time": "2021-03-14T18:22:05.123Z"},
            {"header": "YouTube", "title": "Watched An ad", "subtitles": [{"name": "Brand"}], "time": "2021-03-14T18:00:00Z",
             "details": [{"name": "From Google Ads"}]}]))
        life = self.build()
        self.assertEqual(dict(life.watched["2021-03"]), {"TED": 1})

    def test_netflix_website_file(self):
        self.write("NetflixViewingHistory.csv", 'Title,Date\n"Dark: Season 1: Secrets","4/2/20"\n')
        life = self.build()
        self.assertEqual(dict(life.watched["2020-04"]), {"Dark": 1})
        self.assertEqual(selfkeeper.counted(life.read), "1 episode or film watched on Netflix")
        self.assertEqual(selfkeeper.counted({"Netflix titles watched": 7}), "7 episodes and films watched on Netflix")

    def test_goodreads_skips_unread(self):
        self.write("goodreads_library_export.csv", "Title,Author,Date Read\nKitchen,Banana Yoshimoto,2025/04/16\nLater,Someone,\n")
        life = self.build()
        self.assertEqual(life.read["books read"], 1)

    def test_goodreads_keeps_read_books_without_a_date(self):
        self.write("goodreads_library_export.csv", "Title,Author,Date Read,Exclusive Shelf\nKitchen,Banana Yoshimoto,2025/04/16,read\n"
                   "Momo,Michael Ende,,read\nMomo,Michael Ende,,read\nLater,Someone,,to-read\nHalfway,Someone,,currently-reading\n")
        life = self.build()
        self.assertEqual(life.undated_books, [("Momo", "Michael Ende")])
        self.assertEqual((life.read["books read"], life.read["books read without a date"]), (1, 1))
        self.assertEqual(selfkeeper.snapshot(life)["undated_books"], [["Momo", "Michael Ende"]])
        page = selfkeeper.render(life, "x")
        self.assertIn("Date unknown", page)
        self.assertIn("Momo", page)
        self.assertNotIn("Halfway", page)

    def test_a_book_with_a_date_in_one_file_is_dated(self):
        head = "Title,Author,Date Read,Exclusive Shelf\n"
        for dated, undated in (("a", "b"), ("b", "a")):  # whatever order the files come in
            self.write(f"{dated}/goodreads_library_export.csv", head + "Momo,Michael Ende,2024/02/03,read\n")
            self.write(f"{undated}/goodreads_library_export.csv", head + "momo,,,read\nEmma,Jane Austen,,read\nMomo,Someone Else,,read\n")
            life = self.build()
            self.assertEqual(life.undated_books, [("Emma", "Jane Austen"), ("Momo", "Someone Else")])
            self.assertEqual(life.read["books read without a date"], 2)

    def test_linkedin_positions(self):
        self.write("Positions.csv", "Company Name,Title,Started On,Finished On\nKran,Designer,Dec 2020,May 2024\n")
        life = self.build()
        self.assertEqual(life.work["2020-12"], [("2020-12", "Started as Designer at Kran")])
        self.assertEqual(life.work["2024-05"], [("2024-05", "Left Kran")])

    def test_keep_skips_trash(self):
        self.write("Keep/a.json", json.dumps({"title": "List", "textContent": "x", "createdTimestampUsec": 1600000000000000}))
        self.write("Keep/b.json", json.dumps({"title": "Gone", "isTrashed": True, "createdTimestampUsec": 1600000000000000}))
        life = self.build()
        self.assertEqual(life.read["Keep notes"], 1)

    def test_text_messages_hide_numbers(self):
        self.write("sms.xml", '<?xml version="1.0"?><smses count="2">'
                              '<sms address="+15550001111" date="1600000000000" type="1" body="hi" contact_name="Anna" />'
                              '<sms address="+15550002222" date="1600000100000" type="2" body="who?" contact_name="(Unknown)" /></smses>')
        life = self.build()
        self.assertIn("Anna", life.people)
        self.assertIn("an unknown number", life.people)
        self.assertNotIn("+15550002222", life.people)

    def test_mail_counts_only_what_i_sent(self):
        self.write("All mail.mbox", "From x Thu Jan 07 10:00:00 2021\nX-Gmail-Labels: Sent\nFrom: me@example.com\n"
                                    "To: Anna Berg <anna@example.com>\nDate: Thu, 07 Jan 2021 10:00:00 +0000\nSubject: hi\n\nhello\n\n"
                                    "From y Fri Jan 08 10:00:00 2021\nX-Gmail-Labels: Inbox\nFrom: news@example.com\n"
                                    "To: me@example.com\nDate: Fri, 08 Jan 2021 10:00:00 +0000\nSubject: sale\n\nbuy\n")
        life = self.build()
        self.assertEqual(list(life.people), ["Anna Berg"])

    def test_location_history_both_formats(self):
        self.write("Semantic Location History/2021/2021_AUGUST.json", json.dumps({"timelineObjects": [
            {"placeVisit": {"location": {"name": "Belém Tower"}, "duration": {"startTimestamp": "2021-08-14T10:12:00Z"}}}]}))
        self.write("Timeline.json", json.dumps({"semanticSegments": [
            {"startTime": "2025-04-06T10:00:00.000+09:00", "visit": {"topCandidate": {"placeLocation": {"latLng": "35.68°, 139.69°"}}}}]}))
        life = self.build()
        self.assertIn("Belém Tower", life.visits["2021-08"])
        self.assertIn("Tokyo", life.visits["2025-04"])

    def test_photos_in_a_zip_with_takeout_json(self):
        with zipfile.ZipFile(self.root / "takeout.zip", "w") as archive:
            archive.writestr("Takeout/Google Photos/IMG_1.jpg", b"not really a picture")
            archive.writestr("Takeout/Google Photos/IMG_1.jpg.json", json.dumps(
                {"photoTakenTime": {"timestamp": "1565000000"}, "geoData": {"latitude": 38.72, "longitude": -9.14}}))
            archive.writestr("Takeout/Google Photos/IMG_20190614_101500.jpg", b"no data, a date in the name")
        life = self.build()
        self.assertEqual(life.places["2019-08"]["Lisbon"], 1)
        self.assertEqual(life.photos["2019-06"], 1)

    def test_telegram_photo_names_and_impossible_dates(self):
        # Telegram Desktop names its photos with the day first; a camera with an unset clock writes "0000:00:00"
        self.write("DataExport/chats/chat_01/photos/photo_12@15-07-2023_12-02-58.jpg", b"not really a picture")
        life = self.build()
        self.assertEqual(life.photos["2023-07"], 1)
        self.assertIsNone(selfkeeper.real_day("0000-00-00"))
        self.assertIsNone(selfkeeper.real_day("2023-13-01"))
        self.assertEqual(selfkeeper.real_day("2023-07-15"), "2023-07-15")
        # a clock's starting day inside a photo isn't its date: the folder's year is used instead
        self.write("Stroidvor 2008/IMGA8299.jpg", b"not really a picture")
        self.write("Stroidvor 2008/IMGA8299.jpg.json", json.dumps({"photoTakenTime": {"timestamp": "946684800"}}))  # Jan 1, 2000
        life = self.build()
        self.assertEqual(life.photos_year["2008"], 1)
        self.assertEqual(life.photos["2000-01"], 0)

    def test_pictures_dated_by_their_exports(self):
        # Instagram and Facebook strip the dates from pictures but keep them in their JSON; X names a picture after its post
        self.write("instagram/media/posts/202101/111.jpg", b"not really a picture")
        self.write("instagram/your_instagram_activity/content/posts_1.json", json.dumps(
            [{"media": [{"uri": "media/posts/202101/111.jpg", "creation_timestamp": 1610000000, "title": ""}]}]))
        with zipfile.ZipFile(self.root / "twitter-archive.zip", "w") as archive:
            archive.writestr("data/tweets_media/1453000000000000000-AbC.jpg", b"a photo from a post")
            archive.writestr("assets/images/home-image.png", b"the archive viewer's own picture")
        self.write("DataExport/chats/chat_01/video_files/video_3@15-07-2023_12-02-58.mp4_thumb.jpg", b"a video's thumbnail")
        life = self.build()
        self.assertEqual(life.photos["2021-01"], 1)
        self.assertEqual(life.photos["2021-10"], 1)  # post 1453000000000000000 was written on Oct 26, 2021
        self.assertEqual(life.skipped["files in program, cache or hidden folders"], 1)
        self.assertEqual(life.skipped["video thumbnails"], 1)
        self.assertEqual(life.skipped["photos without a date"], 0)

    def test_searches_and_ai_chats(self):
        self.write("takeout/My Activity/Search/MyActivity.json", json.dumps([
            {"header": "Search", "title": "Searched for flights to lisbon", "time": "2021-08-01T10:00:00.000Z"},
            {"header": "Search", "title": "Searched for flights to lisbon", "time": "2021-08-02T10:00:00.000Z"},
            {"header": "Search", "title": "Visited Some page", "time": "2021-08-02T10:01:00.000Z"},
            {"header": "Search", "title": "Searched for an ad", "time": "2021-08-02T10:02:00.000Z", "details": [{"name": "From Google Ads"}]}]))
        self.write("chatgpt/conversations.json", json.dumps([
            {"title": "Packing list for Lisbon", "create_time": 1628500000.5, "mapping": {}},
            {"title": None, "create_time": 1628600000, "mapping": {}}]))
        life = self.build()
        self.assertEqual(dict(life.searches["2021-08"]), {"flights to lisbon": 2})
        self.assertEqual(life.asked["2021-08"], [("2021-08-09", "Packing list for Lisbon"), ("2021-08-10", "(no title)")])
        self.assertEqual((life.read["searches"], life.read["AI chats"]), (2, 2))
        page = selfkeeper.render(life, "x")
        self.assertIn("flights to lisbon", page)
        self.assertIn("Packing list for Lisbon", page)

    def test_stories_comments_and_cycles(self):
        self.write("instagram/your_instagram_activity/media/stories.json", json.dumps({"ig_stories": [
            {"uri": "media/stories/1.jpg", "creation_timestamp": 1615723200, "title": meta("Лиссабон!")},
            {"uri": "media/stories/2.jpg", "creation_timestamp": 1615726800, "title": ""}]}))
        self.write("instagram/your_instagram_activity/comments/post_comments_1.json", json.dumps([
            {"string_map_data": {"Comment": {"value": meta("Красота")}, "Media Owner": {"value": "anna.berg"}, "Time": {"timestamp": 1615730400}}}]))
        self.write("instagram/your_instagram_activity/comments/reels_comments.json", json.dumps({"comments_reels_comments": [
            {"string_map_data": {"Comment": {"value": "So good"}, "Media Owner": {"value": "leo"}, "Time": {"timestamp": 1615734000}}}]}))
        self.write("facebook/your_activity_across_facebook/comments_and_reactions/comments.json", json.dumps({"comments_v2": [
            {"timestamp": 1615737600, "data": [{"comment": {"comment": "Happy birthday!", "author": "Irene"}}], "title": "Irene commented"}]}))
        self.write("flo/flo.json", json.dumps({"operationalData": {"cycles": [
            {"period_start_date": "2021-03-02 00:00:00.0", "period_end_date": "2021-03-06 00:00:00.0"},
            {"period_start_date": "2021-03-30 00:00:00.0"}]}}))
        life = self.build()
        self.assertEqual(life.stories["2021-03"], [("2021-03-14", "Лиссабон!"), ("2021-03-14", "")])
        self.assertEqual(sorted(text for _, _, text in life.comments["2021-03"]), ["Happy birthday!", "So good", "Красота"])
        self.assertEqual(life.periods["2021-03"], ["2021-03-02", "2021-03-30"])
        self.assertEqual((life.read["Instagram stories"], life.read["comments I wrote"], life.read["periods (Flo)"]), (2, 3, 2))
        page = selfkeeper.render(life, "x")
        for text in ("stories (2)", "Лиссабон!", "Красота", "Mar 2, 2021, Mar 30, 2021"):
            self.assertIn(text, page)

    def test_people_in_photos_from_the_faces_file(self):
        import sqlite3
        from contextlib import closing
        root = self.root / "exports"  # the faces file sits next to the exports folder, so give it its own folder
        self.write("exports/photos/IMG_20210314_120000.jpg", b"not really a picture")
        self.write("exports/photos/IMG_20210320_090000.jpg", b"not really a picture")
        with closing(sqlite3.connect(selfkeeper.faces_file(root))) as connection:  # what the faces add-on writes
            connection.executescript("""
                CREATE TABLE faces(id INTEGER PRIMARY KEY, photo TEXT, person INTEGER);
                CREATE TABLE names(face_id INTEGER PRIMARY KEY, name TEXT);
                INSERT INTO faces VALUES (1, 'photos/IMG_20210314_120000.jpg', 0), (2, 'photos/IMG_20210320_090000.jpg', 0),
                                         (3, 'photos/IMG_20210314_120000.jpg', 1), (4, 'photos/IMG_20210320_090000.jpg', 2);
                INSERT INTO names VALUES (1, 'Anna'), (3, 'Leo');""")
            connection.commit()
        life = selfkeeper.build(root, [])
        self.assertEqual(dict(life.photo_people["2021-03"]), {"Anna": 2, "Leo": 1})  # group 0 named through one face; group 2 unnamed
        self.assertIn("<span class=k>in photos</span> Anna <span class=n>(2 photos)</span>", selfkeeper.render(life, "x"))

    def test_time_tracker(self):
        self.write("timelogger.csv", "Activity type,Duration,From,To,Comment,Tags\n"
                                     "Work,08:30,\"Mar 1, 2021, 9:00 AM\",\"Mar 1, 2021, 5:30 PM\",,\n"
                                     "Work,07:00,2021-03-02 09:00,2021-03-02 16:00,,\n"
                                     "Reading,00:45,02.03.2021 20:00,02.03.2021 20:45,,\n"
                                     "Work,15:30,,,,\n")  # the totals at the end have no date
        life = self.build()
        self.assertEqual(round(life.hours["2021-03"]["Work"], 2), 15.5)
        self.assertEqual(round(life.hours["2021-03"]["Reading"], 2), 0.75)
        self.assertEqual(life.read["time tracker entries"], 3)
        self.assertIn("Work <span class=n>(16 h)</span>", selfkeeper.render(life, "x"))

    def test_mood_diaries(self):
        self.write("daylio_export.csv", "full_date,date,weekday,time,mood,activities,note_title,note\n"
                                        "2021-03-14,14 March,Sunday,21:00,rad,friends | party,,Met someone at the party.\n"
                                        "2021-03-15,15 March,Monday,21:00,good,work,,\n"
                                        "2021-03-16,16 March,Tuesday,21:00,good,work,,\n")
        self.write("beans/2022.csv", "date,mood,icons,short_diary,sleeps\n2022.12.30,4,\"walk, tea\",A quiet day.,\n2022.12.31,5,,,\n")
        life = self.build()
        self.assertEqual(life.diary["2021-03"], [("2021-03-14", "Met someone at the party.")])
        self.assertEqual(selfkeeper.mood_line(life.moods["2021-03"]), "mostly good <span class=n>(3 days)</span>")
        self.assertEqual(selfkeeper.mood_line(life.moods["2022-12"]), "4.5 on average <span class=n>(2 days)</span>")
        self.assertEqual(life.diary["2022-12"], [("2022-12-30", "A quiet day.")])
        self.assertEqual(life.read["mood diary days"], 5)

    def test_apple_health_steps_and_sleep(self):
        record = '<Record type="{}" sourceName="{}" unit="count" startDate="{}" endDate="{}" value="{}"/>'
        rows = [record.format("HKQuantityTypeIdentifierStepCount", "Irene's iPhone", "2024-03-01 08:00:00 +0100", "2024-03-01 09:00:00 +0100", "4000"),
                record.format("HKQuantityTypeIdentifierStepCount", "Irene's iPhone", "2024-03-01 18:00:00 +0100", "2024-03-01 19:00:00 +0100", "2500.5"),
                record.format("HKQuantityTypeIdentifierStepCount", "Irene's Watch", "2024-03-01 08:00:00 +0100", "2024-03-01 19:00:00 +0100", "7000"),
                record.format("HKCategoryTypeIdentifierSleepAnalysis", "Irene's Watch", "2024-03-01 23:30:00 +0100", "2024-03-02 03:00:00 +0100", "HKCategoryValueSleepAnalysisAsleepCore"),
                record.format("HKCategoryTypeIdentifierSleepAnalysis", "Irene's Watch", "2024-03-02 03:00:00 +0100", "2024-03-02 07:15:30 +0100", "HKCategoryValueSleepAnalysisAsleepDeep"),
                record.format("HKCategoryTypeIdentifierSleepAnalysis", "Irene's Watch", "2024-03-01 23:00:00 +0100", "2024-03-02 07:30:00 +0100", "HKCategoryValueSleepAnalysisInBed"),
                record.format("HKCategoryTypeIdentifierSleepAnalysis", "Sleep app", "2024-03-01 23:00:00 +0100", "2024-03-02 06:00:00 +0100", "HKCategoryValueSleepAnalysisAsleepUnspecified")]
        self.write("apple_health_export/export.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<HealthData locale="en_US">\n' + "\n".join(rows) + "\n</HealthData>\n")
        self.write("Takeout/Fit/Daily activity metrics/Daily activity metrics.csv",
                   "Date,Move Minutes count,Calories (kcal),Step count\n2024-03-01,40,1900,6800\n2024-03-03,12,1700,3100\n2024-03-04,,1600,\n")
        life = self.build()
        self.assertEqual(life.steps["2024-03"], {"2024-03-01": 7000, "2024-03-03": 3100})  # the watch's 7,000, more than the phone's 6,500
        self.assertEqual(life.sleep["2024-03"], {"2024-03-02": 465})  # 3 h 30 min + 4 h 15 min asleep, not the 8 h 30 min in bed
        self.assertEqual(selfkeeper.sleep_line(life.sleep["2024-03"]), "7 h 45 min a night on average (1 night)")
        self.assertEqual(selfkeeper.steps_line(life.steps["2024-03"]), "5,050 steps a day on average (2 days)")
        self.assertEqual((life.read["days of steps"], life.read["nights of sleep"]), (2, 1))
        page = selfkeeper.render(life, "Test")
        self.assertIn("<span class=k>sleep</span> 7 h 45 min a night", page)

    def test_other_csv_files_are_left_alone(self):
        self.write("bank.csv", "date,amount,description\n2021-03-01,-12.50,coffee\n")
        life = self.build()
        self.assertFalse(life.moods or life.hours)

    def test_year_in_name(self):
        self.assertEqual(selfkeeper.year_in_name("Albums/1977/scan 3.jpg"), "1977")
        self.assertEqual(selfkeeper.year_in_name("1985 dacha.jpg"), "1985")
        self.assertIsNone(selfkeeper.year_in_name("IMG_1943.jpg"))  # a camera number
        self.assertIsNone(selfkeeper.year_in_name("e46141c79ac1903ee7b9f95a0915030d-360.jpg"))  # a hash holds no year
        self.assertIsNone(selfkeeper.year_in_name("photo1984x.jpg"))  # glued to letters: not a year on its own
        self.assertEqual(selfkeeper.year_in_name("archive_2007-2011/2008/November/Promo/Team/IMGA1.jpg"), "2008")  # deep, nearest year
        self.assertIsNone(selfkeeper.year_in_name("archive_2007-2011/misc/IMGA2.jpg"))  # a span of years isn't one year

    def test_sample_data_and_program_folders_are_left_out(self):
        # someone opens a whole downloaded copy of the project: the made-up demo and program folders stay out of their life
        self.write("project/demo/exports/.lifekeeper-sample", "made up\n")
        self.write("project/demo/exports/my_events.csv", "date,title,note\n2020-05-01,Irene's note,\n")
        self.write("project/node_modules/pkg/photo_1@01-01-2020_10-00-00.jpg", b"an icon")
        self.write("project/.cache/IMG_20200101_100000.jpg", b"a thumbnail")
        self.write("mine/my_events.csv", "date,title,note\n2021-06-01,My note,\n")
        life = self.build()
        self.assertEqual(list(life.notes), ["2021-06"])
        self.assertEqual(life.photos, {})
        self.assertEqual(life.skipped["files of the made-up sample data"], 1)
        self.assertEqual(life.skipped["files in program, cache or hidden folders"], 2)
        sample = selfkeeper.build(self.root / "project" / "demo" / "exports", [])  # opened on its own, it reads as usual
        self.assertEqual(list(sample.notes), ["2020-05"])

    def test_broken_file_is_counted_not_skipped_silently(self):
        self.write("broken.json", "{not json")
        self.write("my_events.csv", "date,title,note\n2020-12,First design job,\n")
        life = self.build()
        self.assertEqual(life.skipped["unreadable .json"], 1)
        self.assertEqual(life.notes["2020-12"][0][1], "First design job")

    def test_the_page(self):
        self.write("my_events.csv", "date,title,note\n2021-03-14,Met Leo,At a party\n")
        self.write("WhatsApp Chat with Leo.txt", "14.03.2021, 21:00 - Leo: hi\n14.03.2021, 21:01 - Me: hi!\n")
        page = selfkeeper.render(self.build("Me"), "Test")
        self.assertIn("Met Leo", page)
        self.assertIn("Mar 14, 2021", page)
        self.assertIn("Leo", page)
        self.assertNotIn("2021-03-14", page.split("<main>")[1])  # no machine dates on the page

    def test_a_year_is_where_i_lived_and_the_trips_i_took(self):
        homes = {"2025-04": "Berlin", "2025-05": "Berlin"}
        japan = {"start": "2025-04-02", "days": 14, "places": ["Tokyo", "Kyoto", "Nara"]}
        weekend = {"start": "2025-05-03", "days": 1, "places": ["Oslo"]}
        months = ["2025-04", "2025-05"]
        self.assertEqual(selfkeeper.where_lines(months, homes, [japan]), ["At home in Berlin.", "A trip to Tokyo and Kyoto, 14 days."])
        self.assertEqual(selfkeeper.where_lines(months, homes, [weekend, japan]), ["At home in Berlin.", "Trips to Tokyo and Oslo."])
        self.assertEqual(selfkeeper.where_lines(months, {"2025-04": "Vienna", "2025-05": "Berlin"}, []), ["At home in Vienna, then Berlin."])
        self.assertEqual(selfkeeper.where_lines(["2024-01"], homes, [japan]), [])

    def test_mostly_is_more_than_half_the_days(self):
        def said(**days):
            return selfkeeper.mood_words([("2025-04-01", mood) for mood, n in days.items() for _ in range(n)]).split(" <")[0]
        self.assertEqual(said(rad=5, meh=5, good=4), "as often very good as okay")
        self.assertEqual(said(good=8, meh=6), "mostly good")
        self.assertEqual(said(good=6, meh=4, rad=4), "most often good")
        self.assertEqual(said(good=2, meh=2, bad=2), "good, okay and bad, 2 days each")
        self.assertEqual(selfkeeper.mood_words([("a", "4"), ("b", "3,5")]).split(" <")[0], "3.8 on average")

    def test_my_trips(self):
        self.write("notes/my_trips.csv", "from,until,note\n2023-06-02,2023-06-20,By train\n")
        self.assertEqual(self.build().told_trips, [("2023-06-02", "2023-06-20", "By train")])

    def test_my_replies_with_the_message_before_each(self):
        ana, bo = {"from": "Ana", "from_id": "user1"}, {"from": "Bo", "from_id": "user2"}
        said = lambda who, when, text, **more: {"type": "message", "date": f"2021-05-{when}:00", "text": text, **who, **more}  # noqa: E731
        self.write("result.json", json.dumps({"personal_information": {"user_id": 1, "first_name": "Ana"}, "chats": {"list": [
            {"name": "Bo", "type": "personal_chat", "messages": [
                said(bo, "01T10:00", "Lunch?"), said(bo, "01T10:01", ["At ", {"type": "bold", "text": "noon"}]),  # two in a row: one message
                said(ana, "01T10:05", "yes!"), said(ana, "01T10:06", "the usual place"),
                said(bo, "03T09:00", "Are you there?"), said(ana, "05T09:00", "sorry, late"),  # two days later: not a reply
                said(bo, "06T09:00", "Look"), said(bo, "06T09:01", "", photo="x.jpg"), said(ana, "06T09:02", "wow"),  # an answer to a picture
                said(bo, "07T09:00", "Did you read this?"), said(ana, "07T09:02", "someone else's words", forwarded_from="News"),
                said(bo, "08T23:00", "Good night"), said(ana, "09T08:00", "good   morning\nsleepyhead")]},  # the next day still counts
            {"name": "Club", "type": "private_group", "messages": [said(bo, "01T10:00", "Next book?"), said(ana, "01T10:05", "Kitchen")]}]}}))
        life = self.build()
        self.assertEqual(life.replies, [["2021-05-01", "Bo", "Lunch?\nAt noon", "yes!\nthe usual place"],
                                        ["2021-05-09", "Bo", "Good night", "good morning sleepyhead", "2021-05-08"]])  # they wrote it the day before
        self.assertEqual(life.read["replies I wrote"], 2)
        self.assertEqual(life.people["Bo"]["messages"], 13)  # every message still counts for the page

    def test_my_replies_in_whatsapp_messenger_and_texts(self):
        self.write("WhatsApp Chat with Pat.txt",
                   "7/4/19, 9:40 PM - Messages and calls are end-to-end encrypted.\n"
                   "7/4/19, 9:41 PM - Pat: Happy 4th!\nSee you at the lake?\n7/4/19, 9:45 PM - Me: You too!\n7/4/19, 9:46 PM - Me: <Media omitted>\n"
                   "7/5/19, 8:00 AM - Pat: \u200eimage omitted\n7/5/19, 8:01 AM - Me: nice one\n"
                   "7/5/19, 9:00 AM - Pat: Thanks\n7/5/19, 9:01 AM - Pat changed the group description\n7/5/19, 9:05 AM - Me: any time\n")
        thread = {"participants": [{"name": meta("Zoë")}, {"name": "Me"}], "messages": [  # the newest first, as Meta writes them
            {"sender_name": "Me", "timestamp_ms": 1620000400000, "photos": [{"uri": "x.jpg"}]},
            {"sender_name": meta("Zoë"), "timestamp_ms": 1620000300000, "content": "ok"},
            {"sender_name": "Me", "timestamp_ms": 1620000250000, "content": "fine"},
            {"sender_name": meta("Zoë"), "timestamp_ms": 1620000200000, "content": meta("Zoë sent an attachment.")},
            {"sender_name": "Me", "timestamp_ms": 1620000100000, "content": meta("sí, mañana")},
            {"sender_name": meta("Zoë"), "timestamp_ms": 1620000000000, "content": meta("café?")}]}
        self.write("facebook/messages/inbox/zoe_1/message_1.json", json.dumps(thread))
        self.write("sms.xml", '<?xml version="1.0"?><smses count="4">'
                              '<sms address="+15550001111" date="1600000000000" type="1" body="Are you up?" contact_name="Anna" />'
                              '<sms address="+15550002222" date="1600000050000" type="1" body="Your code is 123456" contact_name="(Unknown)" />'
                              '<sms address="+15550001111" date="1600000100000" type="2" body="yes &amp; hungry" contact_name="Anna" />'
                              '<sms address="+15550002222" date="1600000200000" type="2" body="stop" contact_name="(Unknown)" /></smses>')
        life = self.build("Me")
        self.assertEqual(life.replies, [["2020-09-13", "Anna", "Are you up?", "yes & hungry"],
                                        ["2019-07-04", "Pat", "Happy 4th! See you at the lake?", "You too!"],
                                        ["2019-07-05", "Pat", "Thanks", "any time"],
                                        ["2021-05-03", "Zoë", "café?", "sí, mañana"]])

    def test_a_pause_splits_a_run_of_messages(self):
        """My reply goes with the other person's last burst only: a message more than 10 minutes after the one before
        it starts a new one. The same for my side: a second burst of mine later that day isn't part of my reply."""
        ana, bo = {"from": "Ana", "from_id": "user1"}, {"from": "Bo", "from_id": "user2"}
        said = lambda who, when, text: {"type": "message", "date": f"2021-05-{when}:00", "text": text, **who}  # noqa: E731
        self.write("result.json", json.dumps({"personal_information": {"user_id": 1, "first_name": "Ana"}, "chats": {"list": [
            {"name": "Bo", "type": "personal_chat", "messages": [
                said(bo, "01T09:00", "Yes, after 8"), said(bo, "01T13:00", "Look at this view"), said(bo, "01T13:09", "the lake!"),
                said(ana, "01T13:12", "wow"), said(ana, "01T13:20", "take me with you"), said(ana, "01T18:00", "home now"),
                said(bo, "02T23:55", "still up?"), said(bo, "03T00:04", "can't sleep"), said(ana, "03T00:06", "me neither")]}]}}))
        self.write("WhatsApp Chat with Pat.txt",
                   "7/4/19, 11:50 AM - Pat: Sunday works\n7/4/19, 12:30 PM - Pat: Lunch?\n7/4/19, 12:31 PM - Me: yes!\n"
                   "7/5/19, 9:00 AM - Pat: Coffee?\n7/5/19, 9:05 AM - Pat: My treat\n7/5/19, 9:20 AM - Me: deal\n")
        thread = {"participants": [{"name": "Zoë"}, {"name": "Me"}], "messages": [  # the newest first, as Meta writes them
            {"sender_name": "Me", "timestamp_ms": 1620007200000, "content": "sure"},
            {"sender_name": "Zoë", "timestamp_ms": 1620007000000, "content": "Dinner?"},
            {"sender_name": "Zoë", "timestamp_ms": 1620000000000, "content": "Thanks!"}]}
        self.write("facebook/messages/inbox/zoe_1/message_1.json", json.dumps(thread))
        self.write("sms.xml", '<?xml version="1.0"?><smses count="3">'
                              '<sms address="+15550001111" date="1600000000000" type="1" body="Good morning" contact_name="Kim" />'
                              '<sms address="+15550001111" date="1600009000000" type="1" body="Are you up?" contact_name="Kim" />'
                              '<sms address="+15550001111" date="1600009100000" type="2" body="yes" contact_name="Kim" /></smses>')
        life = self.build("Me")
        self.assertEqual(life.replies, [["2021-05-01", "Bo", "Look at this view\nthe lake!", "wow\ntake me with you"],
                                        ["2021-05-03", "Bo", "still up?\ncan't sleep", "me neither", "2021-05-02"],  # a burst over midnight
                                        ["2020-09-13", "Kim", "Are you up?", "yes"],
                                        ["2019-07-04", "Pat", "Lunch?", "yes!"],
                                        ["2019-07-05", "Pat", "Coffee?\nMy treat", "deal"],
                                        ["2021-05-03", "Zoë", "Dinner?", "sure"]])

    def test_a_message_keeps_the_day_it_was_written(self):
        """An answer can come the next morning, or a minute after midnight at the end of a month or a year: my reply has
        its day and their message its own. The same day is not said twice."""
        self.write("WhatsApp Chat with Leo.txt",
                   "31.08.2021, 21:40 - Leo: Movie tonight?\n01.09.2021, 08:10 - Me: slept through it\n"
                   "05.09.2021, 10:00 - Leo: Lunch?\n05.09.2021, 10:05 - Me: yes\n"
                   "31.12.2021, 23:59 - Leo: Almost\n01.01.2022, 00:00 - Me: happy new year!\n")
        life = self.build("Me")
        self.assertEqual(life.replies, [["2021-09-01", "Leo", "Movie tonight?", "slept through it", "2021-08-31"],
                                        ["2021-09-05", "Leo", "Lunch?", "yes"],
                                        ["2022-01-01", "Leo", "Almost", "happy new year!", "2021-12-31"]])
        data = json.loads(json.dumps(selfkeeper.snapshot(life)))
        self.assertEqual((data["replies"], data["their_days"]), (life.replies, True))

    def test_snapshot_for_the_phone(self):
        self.write("my_events.csv", "date,title,note\n2021-03-14,Met Leo,At a party\n")
        self.write("WhatsApp Chat with Leo.txt", "14.03.2021, 21:00 - Leo: hi\n14.03.2021, 21:01 - Me: hi!\n")
        with zipfile.ZipFile(self.root / "takeout.zip", "w") as archive:
            archive.writestr("Takeout/Google Photos/IMG_1.jpg", b"not really a picture")
            archive.writestr("Takeout/Google Photos/IMG_1.jpg.json", json.dumps({
                "photoTakenTime": {"timestamp": "1628935200"}, "geoData": {"latitude": 38.72, "longitude": -9.14}}))
        life = self.build("Me")
        data = json.loads(json.dumps(selfkeeper.snapshot(life)))  # it survives being written and read as JSON
        self.assertEqual((data["lifekeeper"], data["version"]), ("snapshot", 1))
        self.assertEqual(data["notes"], [["2021-03", [["2021-03-14", "Met Leo", "At a party"]]]])
        self.assertEqual(data["people"][0][0], "Leo")
        self.assertEqual(data["photo_months"], [["2021-08", 1, [["Lisbon", 1]]]])
        self.assertEqual(data["countries"], [["Lisbon", "Portugal"]])
        self.assertEqual(data["replies"], [["2021-03-14", "Leo", "hi", "hi!"]])  # for my twin
        self.assertEqual(data["chats"], [])  # a WhatsApp chat has no number
        many = [[f"20{n % 20:02d}-01-01", "Leo", "hi", str(n)] for n in range(50)]
        self.assertEqual(selfkeeper.latest_replies(many, 3), [many[19], many[38], many[39]])  # the latest, in the order found


class Places(unittest.TestCase):
    def test_a_trip_is_named_only_by_a_note_about_it(self):
        names = ["Oslo", "Norway"]
        for note in ("Two weeks in Norway", "Первый день в Осло", "The flight was late", "My aunt died", "Умерла тётя", "In the hospital with a broken arm"):
            self.assertTrue(places.of_the_trip(note, names), note)
        for note in ("Finished the long to-do list", "New chair", "Купила стул"):
            self.assertFalse(places.of_the_trip(note, names), note)

    def test_names(self):
        self.assertEqual(selfkeeper.place_name(52.52, 13.40), "Berlin")
        self.assertEqual(selfkeeper.place_name(52.42, 13.05), "Potsdam")  # a real town of its own, 30 km from Berlin
        self.assertEqual(selfkeeper.place_name(52.47, 13.31), "Berlin")   # a suburb takes the big city's name
        self.assertEqual(selfkeeper.place_name(38.70, -9.15), "Lisbon")
        self.assertIsNone(selfkeeper.place_name(0, 0))  # 0,0 means "no location"
        self.assertTrue(selfkeeper.place_name(-60.0, -40.0).endswith("°"))  # the ocean: no town anywhere near

    def test_visits_and_trips(self):
        located = {"Berlin": {f"2021-{m:02d}-{d:02d}": 1 for m in range(1, 13) for d in (3, 17)},
                   "Lisbon": {"2021-08-13": 5, "2021-08-15": 3}, "Sintra": {"2021-08-17": 4}, "Tokyo": {f"2021-04-{d:02d}": 2 for d in range(1, 15)}}
        trips = places.trips(located, notes=[("2021-04-05", "Two weeks in Japan")])
        self.assertEqual([(t["places"], t["start"], t["end"], t["photos"]) for t in trips],
                         [(["Tokyo"], "2021-04-01", "2021-04-14", 28), (["Lisbon", "Sintra"], "2021-08-13", "2021-08-17", 12)])
        self.assertEqual(trips[0]["note"], "Two weeks in Japan")  # a long trip doesn't make Tokyo home
        self.assertEqual(trips[1]["countries"], ["Portugal"])
        told = places.trips(located, told_homes=[("Lisbon", "2021-08", "2021-08")])
        self.assertNotIn("Lisbon", [p for t in told for p in t["places"]])  # what you wrote wins
        self.assertIn("Berlin", [p for t in told for p in t["places"]])
        # a home I said counts for every month of its time, with photos or without: a childhood home has none
        home = places.homes(located, [("Brno", "1990", "1990-03"), ("Berlin", "2021-11", "")])
        self.assertEqual([month for month, town in home.items() if town == "Brno"], ["1990-01", "1990-02", "1990-03"])
        self.assertEqual(list(home), sorted(home))
        self.assertEqual(places.homes({}, [("Brno", "1990", "1990-02")]), {"1990-01": "Brno", "1990-02": "Brno"})
        self.assertEqual(selfkeeper.span("2021-08-28", "2021-09-03"), "Aug 28 – Sep 3, 2021")
        self.assertEqual(selfkeeper.span("2021-08-13", "2021-08-21"), "Aug 13–21, 2021")

    def test_an_airport_on_the_way_names_no_trip(self):
        """As in places.test.ts."""
        berlin = {f"2021-{m:02d}-{d:02d}": 1 for m in range(1, 13) for d in (3, 17)}
        def there(away):
            return [t["places"] for t in places.trips({"Berlin": berlin} | away)]
        stay = {f"2021-04-{d:02d}": 4 for d in range(6, 13)}
        self.assertEqual(there({"Doha": {"2021-04-05": 2}, "Phuket": stay}), [["Phuket", "Doha"]])
        self.assertEqual(there({"Doha": {"2021-04-05": 1, "2021-04-13": 2}, "Phuket": stay}), [["Phuket", "Doha"]])
        self.assertEqual(there({"Doha": {"2021-04-05": 9}, "Phuket": stay}), [["Doha", "Phuket"]])  # I looked around
        self.assertEqual(there({"Lisbon": {"2021-04-05": 1}, "Porto": stay}), [["Lisbon", "Porto"]])  # the same country
        self.assertEqual(there({"Pittsburgh": {"2021-04-05": 2}, "Las Vegas": stay}), [["Las Vegas", "Pittsburgh"]])  # a photo from the plane
        self.assertEqual(there({"Pittsburgh": {"2021-04-05": 9}, "Las Vegas": stay}), [["Pittsburgh", "Las Vegas"]])
        self.assertEqual(there({"Doha": {"2021-04-05": 1}, "Vienna": {"2021-04-06": 2}}), [["Doha", "Vienna"]])  # nothing says which was the trip

    def test_home_month_by_month(self):
        berlin = {f"{y}-{m:02d}-{d:02d}": 1 for y in (2020, 2021) for m in range(1, 13) for d in (3, 17)}
        located = {"Berlin": {day: n for day, n in berlin.items() if not "2021-03" <= day < "2021-06"},
                   "Porto": {f"2021-{m:02d}-{d:02d}": 1 for m in (3, 4, 5) for d in (5, 12, 20)}}
        home = places.homes(located)
        self.assertEqual([home[f"2021-{m:02d}"] for m in range(1, 8)],
                         ["Berlin", "Berlin", "Porto", "Porto", "Porto", "Berlin", "Berlin"])  # three months is a home, not a trip
        self.assertEqual(places.trips(located), [])
        located["Lisbon"] = {f"2020-07-{d}": 2 for d in range(25, 32)} | {f"2020-08-{d:02d}": 2 for d in range(1, 21)}
        located["Berlin"] = {day: n for day, n in located["Berlin"].items() if not day.startswith("2020-08")}
        self.assertEqual([t["places"] for t in places.trips(located)], [["Lisbon"]])  # four weeks over two months: a trip
        located["Oslo"] = {"2022-01-10": 1, "2022-02-10": 1, "2022-02-20": 1}
        self.assertEqual(places.homes(located)["2022-01"], "Oslo")  # two months at the end of the photos: you moved

    def test_a_home_in_my_own_spelling(self):
        lisbon = {f"{y}-07-{d:02d}": 2 for y in range(2012, 2016) for d in (1, 3, 5)}
        for at, said in [("Saint Petersburg", "Питер"), ("Saint Petersburg", "Санкт-Петербург"), ("Saint Petersburg", "St. Petersburg"), ("Köln", "Cologne"),
                         ("Munich", "München"), ("Kyiv", "Kiev"), ("New York City", "NYC"), ("New York City", "New York"), ("Berlin", "Berlin, Germany"), ("Tver", "деревня Заречье")]:
            days = {f"{y}-{m:02d}-{d:02d}": 2 for y in range(2012, 2016) for m in range(1, 13) for d in (9, 17, 25)}
            trips = places.trips({at: days, "Lisbon": lisbon}, told_homes=[(said, "2012", "2015")])
            self.assertEqual([t["places"] for t in trips], [["Lisbon"]] * 4, said)
        self.assertEqual(places.homes({"Köln": {"2014-05-01": 1}}, [("Cologne", "2014", "2014-02")]), {"2014-01": "Köln", "2014-02": "Köln"})
        # a few days of holidays are no home
        away = {"Lisbon": {"2021-08-14": 3, "2021-08-15": 2, "2022-07-03": 1}, "Kyoto": {"2025-04-05": 1, "2025-04-06": 1}}
        self.assertEqual(places.homes(away), {})
        self.assertEqual(len(places.trips(away)), 3)

    def test_a_home_i_add_leaves_the_rest_of_the_one_before(self):
        """As in mywords.test.ts: months with no photos between two in one town stay with it."""
        located = {"Lisbon": {day: 2 for day in ("2021-08-14", "2021-11-02", "2022-07-03", "2023-05-01", "2025-02-03", "2025-04-04")}}
        berlin = places.homes(located, [("Berlin", "2025", "")])
        self.assertEqual([berlin.get(month) for month in ("2023-05", "2024-01", "2024-12", "2025-01", "2025-04")], ["Lisbon", "Lisbon", "Lisbon", "Berlin", "Berlin"])
        brno = places.homes(located, [("Brno", "2021", "2021-12")])
        self.assertEqual([brno.get(month) for month in ("2021-08", "2021-12", "2022-01", "2022-07")], ["Brno", "Brno", "Lisbon", "Lisbon"])
        self.assertNotIn("2024-01", places.homes(located))

    def test_home_covers_its_neighbors(self):
        located = {"Manhattan": {f"2026-{m:02d}-{d:02d}": 1 for m in range(6, 13) for d in (3, 21)},
                   "Brooklyn": {f"2026-{m:02d}-09": 1 for m in range(6, 13)}, "Yonkers": {"2026-07-27": 1},
                   "Philadelphia": {"2026-08-12": 2, "2026-08-13": 1}}
        trips = places.trips(located, told_homes=[("New York", "2026-06", "")])  # what Claudia-style files call it
        self.assertEqual([t["places"] for t in trips], [["Philadelphia"]])  # 130 km away; the rest is within 30 km
        self.assertEqual(places.where("New York"), places.where("New York City"))
        self.assertTrue(places.near_home("Potsdam", "Berlin"))  # 27 km: a day out, not a trip
        self.assertFalse(places.near_home("Hamburg", "Berlin"))

    def test_a_town_is_the_one_i_was_in(self):
        """The biggest Valencia is in Venezuela, and the biggest Cambridge in England (as in places.test.ts)."""
        life = selfkeeper.Life([])
        for month in range(1, 13):
            for day in (3, 10, 17):
                life.photo(f"2025-{month:02d}-{day:02d}", 42.3736, -71.1097)   # home: Cambridge, Massachusetts
            life.photo(f"2025-{month:02d}-24", 42.3601, -71.0589)              # Boston, 5 km away
        for day in (12, 13, 14):
            life.photo(f"2025-06-{day}", 39.4699, -0.3763)
        mine = places.meant(life.spots)
        self.assertEqual([places.country_of(town, mine) for town in ("Cambridge", "Valencia")], ["United States", "Spain"])
        self.assertEqual([places.country_of(town) for town in ("Cambridge", "Valencia")], ["United Kingdom", "Venezuela"])
        trips = places.trips(life.located, mine=mine)
        self.assertEqual([(trip["places"], trip["countries"]) for trip in trips], [(["Valencia"], ["Spain"])])
        self.assertIn(["Valencia", "Spain"], selfkeeper.snapshot(life)["countries"])

    def test_days_you_say_were_one_trip(self):
        located = {"Berlin": {f"2023-{m:02d}-{d:02d}": 1 for m in range(1, 13) for d in (3, 23)},
                   "Vienna": {"2023-06-02": 3, "2023-06-03": 2}, "Ljubljana": {"2023-06-12": 4}, "Zagreb": {"2023-06-20": 1}}
        self.assertEqual(len(places.trips(located)), 3)  # a week or more with no photos in between: three trips
        one = places.trips(located, told_trips=[("2023-06-02", "2023-06-20", "By train")])
        self.assertEqual([(t["places"], t["start"], t["end"], t["note"]) for t in one],
                         [(["Vienna", "Ljubljana", "Zagreb"], "2023-06-02", "2023-06-20", "By train")])
        self.assertEqual(places.read_trips("from,until,note\n2023-06-02,2023-06-20,By train\n2023-06-25,2023-06-01,backwards\nsoon,later,\n"),
                         [("2023-06-02", "2023-06-20", "By train")])

    def test_a_trip_you_named_is_never_joined_to_the_next(self):
        """As in lifefile.test.ts: two that follow each other, in two towns and in one."""
        home = {f"2025-{m:02d}-{d:02d}": 1 for m in range(1, 13) for d in (3, 12, 27)}
        said = lambda away, told: [(t["start"], t["end"], t["places"], t["photos"], t["note"]) for t in places.trips({"Berlin": home, **away}, told_trips=told)]  # noqa: E731
        two = {"Oslo": {"2025-05-14": 1, "2025-05-16": 1}, "Rome": {"2025-05-18": 1, "2025-05-21": 2}}
        self.assertEqual(len(said(two, [])), 1)
        self.assertEqual(said(two, [("2025-05-14", "2025-05-16", "The boat show"), ("2025-05-18", "2025-05-21", "Hugo turns forty")]),
                         [("2025-05-14", "2025-05-16", ["Oslo"], 2, "The boat show"), ("2025-05-18", "2025-05-21", ["Rome"], 3, "Hugo turns forty")])
        self.assertEqual([note for *_, note in said(two, [("2025-05-18", "2025-05-21", "Hugo turns forty")])], ["", "Hugo turns forty"])
        one = {"Lisbon": {"2025-08-14": 1, "2025-08-16": 2, "2025-08-18": 3, "2025-08-20": 4}}
        self.assertEqual(said(one, [("2025-08-14", "2025-08-16", "Surfing"), ("2025-08-17", "2025-08-20", "Lighthouses")]),
                         [("2025-08-14", "2025-08-16", ["Lisbon"], 3, "Surfing"), ("2025-08-18", "2025-08-20", ["Lisbon"], 7, "Lighthouses")])


if __name__ == "__main__":
    unittest.main()
