"""Diaries (Day One, Apple's Journal, Journey), chats (Signal, Snapchat, TikTok, Claude, Gemini), films (Letterboxd) and books
(StoryGraph): one small made-up file per format, written the way each service writes it.

    python -m unittest discover -s tests
"""
import json
import sys
import tempfile
import unittest
import zipfile
import zoneinfo
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "toolkit" / "selfkeeper"))
import collect  # noqa: E402
import selfkeeper  # noqa: E402


def zones():
    try:
        return bool(zoneinfo.ZoneInfo("America/Los_Angeles"))
    except zoneinfo.ZoneInfoNotFoundError:
        return False  # Python on Windows has no list of time zones unless something brought one


def journal(header, title, *paragraphs, prompt=""):
    """A page as Journal writes it, with its pieces across each other."""
    body = "\n".join(f'<p class="p2"><span class="s2">{one}</span></p>' for one in paragraphs)
    asked = f"<div class='reflectionPrompt'>{prompt}</div>" if prompt else ""
    return (f'<!DOCTYPE html><html><head><style>div.title {{ font-weight: bold; }}</style></head>\n<body>\n<p class="p1"><span class="s1"><div class=\'pageContainer\'>'
            f'    <div class="pageHeader">{header}</div>    <div class="assetGrid"><div id="IMG1" class="gridItem assetType_photo"><img src="../Resources/IMG1.heic" class="asset_image"/></div></div>'
            f"{asked}<div class='title'>{title}</div><div class='bodyText'></span></p>\n{body}\n<p class=\"p1\"><span class=\"s1\"></div></div></span></p>\n</body>\n</html>\n")


class Sources(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.root = Path(self.folder.name)

    def tearDown(self):
        self.folder.cleanup()

    def write(self, name, data):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data if isinstance(data, bytes) else (data if isinstance(data, str) else json.dumps(data)).encode("utf-8"))

    def build(self):
        return selfkeeper.build(self.root, [])

    def test_day_one(self):
        self.write("dayone/Journal.json", {"metadata": {"version": "1.0"}, "entries": [
            {"uuid": "A1", "creationDate": "2024-06-14T16:20:00Z", "modifiedDate": "2024-06-14T17:00:00Z", "timeZone": "Europe/Lisbon",
             "text": "# The lake\n\n![](dayone-moment://PHOTO1)\n\nWe swam until noon\\. The water was **cold**\\.\n\n- bread\n- [a map](https://example.com/map)",
             "tags": ["Summer"], "location": {"placeName": "Rua Augusta", "localityName": "Lisbon", "country": "Portugal", "latitude": 38.7223, "longitude": -9.1393}},
            {"uuid": "A2", "creationDate": "2024-06-15T09:00:00Z", "timeZone": "Europe/Lisbon", "text": "![](dayone-moment://PHOTO2)"},
            {"uuid": "A3", "creationDate": "2022-02-02T12:00:00Z", "text": "Just a short one."}]})
        life = self.build()
        self.assertEqual(life.diary["2024-06"], [("2024-06-14", "The lake\nWe swam until noon. The water was cold.\n- bread\n- a map")])  # the second one is a picture
        self.assertEqual(life.diary["2022-02"], [("2022-02-02", "Just a short one.")])
        self.assertEqual(life.read["Day One entries"], 2)
        self.assertEqual(list(life.located["Lisbon"]), ["2024-06-14"])
        self.assertIn("The lake", selfkeeper.render(life, "x"))  # a diary alone is a life too

    @unittest.skipUnless(zones(), "this Python has no list of time zones")
    def test_an_evening_entry_keeps_its_day(self):
        self.write("dayone/Journal.json", {"entries": [
            {"uuid": "B1", "creationDate": "2024-06-15T05:30:00Z", "timeZone": "America/Los_Angeles", "text": "Stars from the roof."},
            {"uuid": "B2", "creationDate": "2024-06-15T16:30:00Z", "timeZone": "Asia/Tokyo", "text": "Rain after midnight."}]})
        self.write("journey/1718429400000-3fe8fd2121c01e26.json", {"text": "<p dir=\"auto\">Tea &amp; a book.</p>", "date_journal": 1718429400000, "date_modified": 1718429500000,
                                                                     "id": "1718429400000-3fe8fd2121c01e26", "timezone": "America/Los_Angeles", "type": "html"})
        life = self.build()
        self.assertEqual(sorted(life.diary["2024-06"]), [("2024-06-14", "Stars from the roof."), ("2024-06-14", "Tea & a book."), ("2024-06-16", "Rain after midnight.")])
        self.assertEqual((life.read["Day One entries"], life.read["Journey entries"]), (2, 1))

    def test_where_a_journey_entry_was_written(self):
        entry = lambda n, day, lat, lon, text="A day": self.write(f"journey/{n}-3fe8fd2121c01e26.json", {"text": text, "date_journal": day, "id": str(n), "timezone": "UTC", "lat": lat, "lon": lon})  # noqa: E731
        entry(1718445600000, 1718445600000, 38.7223, -9.1393)
        entry(1718532000000, 1718532000000, 1.7976931348623157e308, 1.7976931348623157e308)  # an entry without a place
        entry(1718618400000, 1718618400000, 0, 0)
        entry(1718704800000, 1718704800000, 52.52, 13.405, "")  # only a picture, and still a place
        life = self.build()
        self.assertEqual({town: list(days) for town, days in life.located.items()}, {"Lisbon": ["2024-06-15"], "Berlin": ["2024-06-18"]})
        self.assertEqual(life.read["Journey entries"], 3)

    def test_apple_journal_without_its_folder(self):
        self.write("Entries/2024-05-04_The lake.html", journal("Saturday, 4 May 2024", "The lake", "We swam."))
        self.write("Entries/Another page.html", "<html><body>Not from Journal</body></html>")
        life = self.build()
        self.assertEqual((life.diary["2024-05"], life.read["Journal entries"]), ([("2024-05-04", "The lake\nWe swam.")], 1))

    def test_apple_journal(self):
        self.write("AppleJournalEntries/index.html", "<html><body><a href='Entries/2024-05-04_The%20lake.html'>The lake</a></body></html>")
        self.write("AppleJournalEntries/Entries/2024-05-04_The lake.html", journal("Saturday, 4 May 2024", "The lake", "We swam &amp; slept.", "", "Leo made soup.<br/>Twice.", prompt="What made me smile?"))
        self.write("AppleJournalEntries/Entries/2024-05-05.html", journal("Sunday, 5 May 2024", ""))
        self.write("AppleJournalEntries/Entries/Renamed.html", journal("Monday, June 9, 2025", "", "Hello again"))
        life = self.build()
        self.assertEqual(life.diary["2024-05"], [("2024-05-04", "The lake\nWe swam & slept.\nLeo made soup.\nTwice.")])  # not the question, nor the page with a photo only
        self.assertEqual(life.diary["2025-06"], [("2025-06-09", "Hello again")])
        self.assertEqual((life.read["Journal entries"], dict(life.skipped)), (2, {}))

    def test_the_same_diary_in_two_copies(self):
        for copy, words in (("may", "We swam."), ("june", "We swam until noon.")):
            self.write(f"{copy}/AppleJournalEntries/Entries/2024-05-04.html", journal("Saturday, 4 May 2024", "", words))
            self.write(f"{copy}/Journal.json", {"entries": [{"uuid": "A1", "creationDate": "2024-05-04T12:00:00Z", "modifiedDate": f"2024-0{6 if copy == 'june' else 5}-04T12:00:00Z", "timeZone": "UTC", "text": words}]})
        life = self.build()
        self.assertEqual(life.diary["2024-05"], [("2024-05-04", "We swam until noon."), ("2024-05-04", "We swam until noon.")])  # one from each app
        self.assertEqual((life.read["Journal entries"], life.read["Day One entries"]), (1, 1))

    def signal(self, *items, cut=""):
        """main.jsonl as Signal writes it: a line for each thing, and its long numbers as text."""
        who = [{"id": "1", "self": {}}, {"id": "2", "releaseNotes": {}},
               {"id": "3", "contact": {"aci": "AAAAAAAAAAAAAAAAAAAAAA==", "e164": "15555550100", "profileGivenName": "leo", "systemGivenName": "Leo", "systemFamilyName": "Hart", "nickname": {"given": "Bear"}, "registered": {}}},
               {"id": "4", "contact": {"aci": "BBBBBBBBBBBBBBBBBBBBBB==", "profileGivenName": "Nina", "profileFamilyName": "Vale", "registered": {}}},
               {"id": "5", "contact": {"e164": "15555550101", "notRegistered": {"unregisteredTimestamp": "0"}}}, {"id": "6", "deletedContact": {}},
               {"id": "7", "group": {"whitelisted": True, "snapshot": {"title": {"title": "Book  club"}, "version": 3}}}, {"id": "8", "distributionList": {"distributionId": "AA=="}}]
        lines = [{"version": "1", "backupTimeMs": "1705900000000"}, {"account": {"givenName": "Irene", "familyName": "Brooks"}}, *({"recipient": one} for one in who),
                 *({"chat": {"id": str(10 + n), "recipientId": str(n), "expireTimerVersion": 1}} for n in range(1, 8)), {"stickerPack": {}}, *({"chatItem": one} for one in items)]
        return "\n".join(json.dumps(line, ensure_ascii=False) for line in lines) + "\n" + cut

    def test_signal(self):
        said = lambda chat, who, at, text, **more: {"chatId": str(10 + chat), "authorId": str(who), "dateSent": str(at), **({"outgoing": {"sendStatus": []}} if who == 1 else {"incoming": {"read": True}}),  # noqa: E731
                                                    **(more or {"standardMessage": {"text": {"body": text}}})}
        self.write("signal-export-2024-01-22-05-06-40/main.jsonl", self.signal(
            said(3, 3, 1705732385000, "Soup tonight?"), said(3, 1, 1705732505000, "Yes! Bring the big bowl"), said(3, 3, 1705732600000, None, stickerMessage={"sticker": {"emoji": "x"}}),
            said(3, 3, 1705732700000, None, remoteDeletedMessage={}), {"chatId": "13", "authorId": "3", "dateSent": "1705732800000", "directionless": {}, "updateMessage": {"individualCall": {"type": "AUDIO_CALL"}}},
            said(3, 1, 1705732900000, None, directStoryReplyMessage={"textReply": {"text": {"body": "Where is that?"}}}),
            said(7, 1, 1705818800000, "Which day?"), said(7, 4, 1705818900000, "Saturday then, \ufffc"), said(7, 6, 1705818950000, "Fine"),
            said(5, 5, 1705819000000, "Your parcel is here"), said(1, 1, 1705819100000, "Buy salt"), said(2, 2, 1705819200000, "What is new in Signal"), cut='{"chatItem": {"chatId": "13", "aut'))
        self.write("signal-export-2024-01-22-05-06-40/metadata.json", {"version": 1})
        life = self.build()
        self.assertEqual(life.people["Leo Hart"], {"first": "2024-01-20", "last": "2024-01-20", "messages": 4, "mine": 2})
        self.assertEqual(life.people["Book club (group)"]["messages"], 3)
        self.assertEqual(set(life.people), {"Leo Hart", "Book club (group)", "+15555550101"})  # not my notes to myself, and not Signal's news
        self.assertEqual(life.replies[0][:4], ["2024-01-20", "Leo Hart", "Soup tonight?", "Yes! Bring the big bowl"])
        self.assertIn(["2024-01-21", "Book club (group)", "Nina Vale", "Saturday then,"], life.said)
        self.assertEqual({what: n for what, n in life.read.items() if n}, {"Signal chats": 3, "replies I wrote": 1})
        self.assertEqual(sum(life.skipped.values()), 0)

    def test_signal_twice(self):
        said = lambda who, at, text: {"chatId": "13", "authorId": str(who), "dateSent": str(at), ("outgoing" if who == 1 else "incoming"): {}, "standardMessage": {"text": {"body": text}}}  # noqa: E731
        first, second = said(3, 1705732385000, "Soup tonight?"), said(1, 1705732505000, "Yes! Bring the big bowl")
        self.write("signal-export-2024-01-22-05-06-40/main.jsonl", self.signal(first))
        self.write("signal-export-2024-02-22-05-06-40/main.jsonl", self.signal(first, second))
        life = self.build()
        self.assertEqual((life.people["Leo Hart"]["messages"], life.read["Signal chats"]), (2, 1))  # what is in both copies counts once

    def test_another_main_jsonl(self):
        self.write("notes/main.jsonl", '{"title": "Not from Signal"}\n')
        life = self.build()
        self.assertEqual((sum(life.read.values()), sum(life.skipped.values())), (0, 1))

    def test_snapchat(self):
        said = lambda who, mine, stamp, text, kind="TEXT", title=None: {  # noqa: E731
            "From": who, "Media Type": kind, "Created": "2024-01-20 06:33:05 UTC", "Content": text, "Conversation Title": title, "IsSender": mine, "Created(microseconds)": stamp}
        self.write("snap/json/chat_history.json", {
            "leo.hart": [said("irene.b", True, 1705732505000, "Yes! Bring the big bowl"), said("leo.hart", False, 1705732385000, "Soup tonight?"), said("leo.hart", False, 1705732380000, "", "MEDIA"),
                         said("leo.hart", False, 1705732370000, None, "STATUSERASEDMESSAGE")],
            "8f14e45f-ceea": [said("nina_v", False, 1705818900000, "Saturday then", title="Book club"), said("irene.b", True, 1705818800000, "Which day?", title="Book club")]})
        self.write("snap/json/snap_history.json", {"leo.hart": [said("leo.hart", False, 1705732385000, "", "IMAGE")]})
        self.write("snap/json/friends.json", {"Friends": [{"Username": "leo.hart", "Display Name": "Leo Hart", "Creation Timestamp": "2020-01-01 00:00:00 UTC"}], "Blocked Users": [{"Username": "nina_v", "Display Name": "Nina"}]})
        life = self.build()
        self.assertEqual(life.people["Leo Hart"], {"first": "2024-01-20", "last": "2024-01-20", "messages": 3, "mine": 1})
        self.assertEqual(life.people["Book club (group)"]["messages"], 2)
        self.assertEqual(life.replies[0][:4], ["2024-01-20", "Leo Hart", "Soup tonight?", "Yes! Bring the big bowl"])
        self.assertIn(["2024-01-21", "Book club (group)", "Nina", "Saturday then"], life.said)
        self.assertEqual(life.read["Snapchat chats"], 2)

    def test_snapchat_before_2023(self):
        self.write("snap/json/chat_history.json", {
            "Received Saved Chat History": [{"From": "leo.hart", "Media Type": "TEXT", "Created": "2021-05-01 10:00:00 UTC", "Text": "Home yet?"}],
            "Sent Saved Chat History": [{"To": "leo.hart", "Media Type": "TEXT", "Created": "2021-05-01 10:05:00 UTC", "Text": "Almost, I&#39;m on the bus"}]})
        life = self.build()
        self.assertEqual((life.people["leo.hart"]["messages"], life.people["leo.hart"]["mine"]), (2, 1))
        self.assertEqual(life.replies[0][:4], ["2021-05-01", "leo.hart", "Home yet?", "Almost, I'm on the bus"])

    def test_tiktok(self):
        self.write("tiktok/user_data_tiktok.json", {
            "Profile And Settings": {"Profile Info": {"ProfileMap": {"userName": "irene.b", "emailAddress": "x"}}},
            "Direct Message": {"Direct Messages": {"ChatHistory": {"Chat History with leo.hart:": [
                {"Date": "2025-03-02 10:05:00", "From": "irene.b", "Content": "I laughed out loud"},
                {"Date": "2025-03-02 10:00:00", "From": "leo.hart", "Content": "Look at this cat https://www.tiktokv.com/share/video/7300000000000000000/"},
                {"Date": "2025-03-02 09:59:00", "From": "leo.hart", "Content": "[https://media.tenor.com/abc.gif]"}]}},
                "Group Chat": {"GroupChat": {"Group Chat 1": [{"Date": "2025-03-03 10:00:00", "From": "nina_v", "Content": "Who is in?"}, {"Date": "2025-03-03 10:01:00", "From": "irene.b", "Content": "Me"}]}}},
            "Your Activity": {"Searches": {"SearchList": [{"Date": "2025-03-04 08:00:00", "SearchTerm": "how to glaze a bowl"}]},
                              "Watch History": {"VideoList": [{"Date": "2025-03-04 08:00:00", "Link": "https://www.tiktokv.com/share/video/1/"}]}},
            "Comment": {"Comments": {"CommentsList": [{"date": "2025-03-05 08:00:00", "comment": "So calm", "photo": "N/A", "url": "N/A"}]}},
            "Post": {"Posts": {"VideoList": [{"Date": "2025-03-06 08:00:00", "Title": "My first bowl", "Link": "x"}, {"Date": "2025-03-06 09:00:00", "Title": "N/A", "Link": "y"}]}}})
        life = self.build()
        self.assertEqual((life.people["leo.hart"]["messages"], life.people["leo.hart"]["mine"]), (3, 1))
        self.assertEqual(life.replies[0][:4], ["2025-03-02", "leo.hart", "Look at this cat", "I laughed out loud"])
        self.assertEqual(life.people["nina_v (group)"]["messages"], 2)
        self.assertEqual(dict(life.searches["2025-03"]), {"how to glaze a bowl": 1})
        self.assertEqual(life.comments["2025-03"], [("2025-03-05", "TikTok", "So calm")])
        self.assertEqual(life.posts["2025-03"], [("2025-03-06", "TikTok", "My first bowl")])
        self.assertEqual({what: n for what, n in life.read.items() if n}, {"searches on TikTok": 1, "TikTok chats": 2, "comments I wrote": 1, "TikTok posts": 1, "replies I wrote": 1})

    def test_tiktok_as_it_was_before(self):
        self.write("tiktok/user_data.json", {"Activity": {"Video Browsing History": {"VideoList": None}}, "Direct Messages": {"Chat History": {"ChatHistory": {"Chat History with leo.hart:": [
            {"Date": "2022-03-02 10:00:00", "From": "leo.hart", "Content": "Hi"}, {"Date": "2022-03-02 10:01:00", "From": "irene.b", "Content": "Hello"}]}}}, "Comment": {"Comments": {"CommentsList": None}}})
        life = self.build()
        self.assertEqual((life.people["leo.hart"]["messages"], life.people["leo.hart"]["mine"]), (2, 1))  # the file doesn't say who I am, only who the other one is

    def test_claude_and_gemini(self):
        self.write("claude/conversations.json", [
            {"uuid": "c1", "name": "Glaze for a bowl", "created_at": "2025-02-03T10:00:00.000000Z", "updated_at": "2025-02-04T10:00:00.000000Z", "account": {"uuid": "u"},
             "chat_messages": [{"uuid": "m1", "sender": "human", "text": "", "content": [{"type": "text", "text": "Which glaze is safe for food?"}]}, {"uuid": "m2", "sender": "assistant", "text": "One that..."}]},
            {"uuid": "c2", "name": "", "created_at": "2025-02-05T10:00:00.000000Z", "updated_at": "2025-02-05T10:00:00.000000Z", "chat_messages": [{"uuid": "m3", "sender": "human", "text": "A poem  for Grandpa"}]},
            {"uuid": "c3", "name": "", "created_at": "2025-02-06T10:00:00.000000Z", "updated_at": "2025-02-06T10:00:00.000000Z", "chat_messages": []}])
        self.write("takeout/My Activity/Gemini Apps/MyActivity.json", [
            {"header": "Gemini Apps", "title": "Prompted And for ten people?", "time": "2025-03-01T10:20:00.000Z"},
            {"header": "Gemini Apps", "title": "Prompted Soup for two", "time": "2025-03-01T10:00:00.000Z"},
            {"header": "Gemini Apps", "title": "Gave feedback: good response", "time": "2025-03-01T10:01:00.000Z"},
            {"header": "Gemini Apps", "title": "Prompted Trains to Krakow", "time": "2025-03-01T18:00:00.000Z", "details": [{"name": "Chat", "url": "https://gemini.google.com/app/0123456789abcdef"}]},
            {"header": "Gemini Apps", "title": "Prompted And back?", "time": "2025-03-04T18:00:00.000Z", "details": [{"name": "Chat", "url": "https://gemini.google.com/app/0123456789abcdef"}]}])
        life = self.build()
        self.assertEqual(life.asked["2025-02"], [("2025-02-03", "Glaze for a bowl"), ("2025-02-05", "A poem for Grandpa")])
        self.assertEqual(life.asked["2025-03"], [("2025-03-01", "Soup for two"), ("2025-03-01", "Trains to Krakow")])
        self.assertEqual((life.read["chats with Claude"], life.read["chats with Gemini"]), (2, 2))

    def test_letterboxd(self):
        self.write("letterboxd/diary.csv", "Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date\n2024-03-11,The Boat,2019,https://boxd.it/aBcD,4.5,,,2024-03-07\n2024-03-12,The Boat,2019,https://boxd.it/aBcE,5,Yes,,2024-03-12\n")
        self.write("letterboxd/reviews.csv", 'Date,Name,Year,Letterboxd URI,Rating,Rewatch,Review,Tags,Watched Date\n2024-03-11,The Boat,2019,https://boxd.it/aBcD,4.5,,"So <i>quiet</i>, and so long.",,2024-03-07\n')
        self.write("letterboxd/watched.csv", "Date,Name,Year,Letterboxd URI\n2020-01-01,Another Film,1995,https://boxd.it/x\n")  # the day I ticked it, not the day I saw it
        life = self.build()
        self.assertEqual(dict(life.watched["2024-03"]), {"The Boat": 2})
        self.assertEqual(life.comments["2024-03"], [("2024-03-07", "Letterboxd, on The Boat", "So quiet, and so long.")])
        self.assertEqual({what: n for what, n in life.read.items() if n}, {"films in my Letterboxd diary": 2, "comments I wrote": 1})

    def test_storygraph(self):
        self.write("books/storygraph.csv", "Title,Authors,Contributors,ISBN/UID,Format,Read Status,Date Added,Last Date Read,Dates Read,Read Count,Star Rating,Review\n"
                   'The Sea,Mara Lind,,1,paperback,read,2023/01/01,2024/01/02,"2023/05/01-2023/05/14, 2024/01/02",2,4.5,\nOne Day,Pell Arno,,2,digital,to-read,2023/01/01,,,0,,\nOld Tales,Mara Lind,,3,digital,read,2023/01/01,,,1,,\n')
        self.write("books/goodreads_library_export.csv", "Book Id,Title,Author,Date Read,Exclusive Shelf\n77,The Sea,Mara Lind,2023/05/14,read\n")
        life = self.build()
        self.assertEqual((life.books["2023-05"], life.books["2024-01"]), ([("2023-05-14", "The Sea", "Mara Lind")], [("2024-01-02", "The Sea", "Mara Lind")]))  # once, though both apps have it
        self.assertEqual(life.undated_books, [("Old Tales", "Mara Lind")])
        self.assertEqual(sum(life.read[what] for what in ("books read", "books read (StoryGraph)")), 2)


class Arriving(unittest.TestCase):
    def test_downloads_are_told_apart(self):
        with tempfile.TemporaryDirectory() as folder:
            def zipped(name, *inside):
                path = Path(folder) / name
                with zipfile.ZipFile(path, "w") as archive:
                    for one in inside:
                        archive.writestr(one, "{}")
                return path
            for key, path in (
                    ("journal", zipped("AppleJournalEntries.zip", "AppleJournalEntries/index.html")), ("dayone", zipped("2026-12-26.zip", "Journal.json", "photos/a.jpeg")),
                    ("journey", zipped("journey-multiple.zip", "1718429400000-3fe8fd2121c01e26.json")), ("claude", zipped("data-2026-12-26-batch-0000.zip", "conversations.json", "users.json")),
                    ("snapchat", zipped("mydata~1705732505000.zip", "html/chat_history.html")), ("snapchat", zipped("my snaps.zip", "index.html", "json/chat_history.json")),
                    ("tiktok", zipped("TikTok_Data_1741000000.zip", "user_data_tiktok.json")), ("tiktok", zipped("mine.zip", "user_data.json")),
                    ("letterboxd", zipped("letterboxd-irene-2026-12-26-10-00-utc.zip", "diary.csv")),
                    ("letterboxd", zipped("films.zip", "diary.csv", "ratings.csv", "profile.csv"))):
                self.assertEqual((path.name, collect.recognize(path)), (path.name, key))
                self.assertIn(key, collect.NAMES)
            for other in (zipped("settings.zip", "settings.json", "readme.txt"), zipped("chat.zip", "conversations.json")):
                self.assertNotIn(collect.recognize(other), ("claude", "dayone"), other.name)


if __name__ == "__main__":
    unittest.main()
