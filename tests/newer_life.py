"""Eighteen months of a made-up life as every service would export it, whole or in part, so the same life can be exported
twice and the copies laid side by side: in June, again in December, only the last six months, with something deleted since,
in another time zone, or from a second account of mine. Everything here is made up (Irene Brooks doesn't exist).

tests/test_newer.py checks what the toolkit makes of the pairs, and mobile/scripts/make_fixtures.py hands the same pairs
to the phone app's tests.
"""
import io
import json
import random
import sqlite3
import tempfile
import zipfile
from datetime import datetime, timedelta, timezone
from email.utils import format_datetime
from pathlib import Path

START, JUNE, DECEMBER = datetime(2025, 7, 1), datetime(2026, 6, 14), datetime(2026, 12, 20)
APPLE = 978307200
SAID = ["Are you around this week?", "Look at this view", "Dinner on Friday?", "The knee is better today", "I found your blue scarf",
        "Did the parcel come?", "Tell me about the interview", "Good night", "I'm at the station", "The cat ate my notes", "ok", "yes!",
        "See you at the lake", "Which train do I take?", "We should paint the kitchen", "Happy to hear that", "Call me when you can"]


def moments(seed, a_week):
    """Times over the eighteen months, about `a_week` a week, each to the second and none twice."""
    dice = random.Random(seed)
    span = int((DECEMBER - START).total_seconds())
    return [START + timedelta(seconds=second) for second in sorted(dice.sample(range(span), round(span / 604800 * a_week)))]


class Export:
    """What a service has when I ask for my copy: everything from `since` until `until`, less what was `gone` by then.
    `account` is another account of mine when it isn't "irene": its own chats and posts, not these. `hours` moves the
    clock of files that say the time as the phone showed it (WhatsApp's), as when I moved between the two copies.
    `summer`: and one more hour from April to October. `renamed`: someone has another name in it. `edited`: some of what I wrote was changed since."""

    def __init__(self, until=DECEMBER, since=START, gone=False, account="irene", hours=0, summer=False, renamed=False, edited=False):
        self.until, self.since, self.gone, self.account, self.hours = until, since, gone, account, hours
        self.summer, self.renamed, self.edited = summer, renamed, edited
        self.seed = 0 if account == "irene" else 5000

    def those(self, seed, a_week):
        """(number, time) of each thing in this copy; the number is the thing's own, whichever copy it is in."""
        return [(n, when) for n, when in enumerate(moments(seed + self.seed, a_week))
                if self.since <= when < self.until and not (self.gone and n % 9 == 4)]

    def talk(self, seed, a_week):
        """(number, time, mine, words) of a chat: questions and answers, and now and then the same words twice in a minute."""
        out = []
        for n, when in self.those(seed, a_week):
            words = SAID[(n * 7 + seed) % len(SAID)] + (f" No. {n}" if n % 5 == 0 else "")
            if self.edited and n % 20 == 7:
                words += " (I mean it)"
            out.append((n * 3, when, False, words))
            answer = SAID[(n * 5 + seed) % len(SAID)] + (f" {n}" if n % 4 == 0 else "")
            if n % 3:
                out.append((n * 3 + 1, when + timedelta(seconds=70), True, answer))
                if n % 25 == 1:
                    out.append((n * 3 + 2, when + timedelta(seconds=70), True, answer))  # twice, for real
        return sorted(out, key=lambda one: one[1])

    # ---------- chats ----------

    def telegram(self):
        me = 1000001 if self.account == "irene" else 1000002
        chats = []
        for seed, (name, other) in enumerate([("Leo Hart", 2000004), ("Anna Berg", 2000002)]):
            shown = "Leo (work)" if self.renamed and name == "Leo Hart" else name
            messages = [{"id": 10 + n + seed * 100000, "type": "message", "date": when.isoformat(), "date_unixtime": str(stamp(when)),
                         "from": "Irene" if mine else shown, "from_id": f"user{me if mine else other}", "text": words}
                        for n, when, mine, words in self.talk(10 + seed, 3)]
            chats.append({"name": shown, "type": "personal_chat", "id": other, "messages": messages})
        chats.append({"name": "Book club", "type": "private_group", "id": 3000001, "messages": [
            {"id": 900000 + n, "type": "message", "date": when.isoformat(), "date_unixtime": str(stamp(when)), "from": "Irene" if mine else "Rosa",
             "from_id": f"user{me if mine else 2000007}", "text": words} for n, when, mine, words in self.talk(14, 1)]})
        return {"result.json": dumps({"personal_information": {"user_id": me, "first_name": "Irene"}, "chats": {"list": chats}})}

    def whatsapp(self):
        out = {}
        for seed, name in enumerate(["Grandpa", "Sofia Lind", "Kai"]):
            shown = "Kai Berlin" if self.renamed and name == "Kai" else name
            lines = [f"{when + timedelta(hours=self.hours + (self.summer and 4 <= when.month <= 10)):%d/%m/%Y, %H:%M} - {'Irene' if mine else shown}: {words}"
                     for _, when, mine, words in self.talk(20 + seed, 2)]
            out[f"WhatsApp Chat with {shown}.txt"] = "\n".join(lines) + "\n"
        return out

    def threads(self, seed, folder):
        out = {}
        for n, (name, number) in enumerate([("Anna Berg", 111), ("Leo Hart", 222), ("Daniel Ross", 333)]):
            shown = "Danny Ross" if self.renamed and name == "Daniel Ross" else name
            messages = [{"sender_name": "Irene Brooks" if mine else shown, "timestamp_ms": stamp(when) * 1000 + number, "content": meta(words)}
                        for _, when, mine, words in self.talk(seed + n, 1.5)]
            slug = f"{shown.lower().replace(' ', '')}_{number + self.seed}"
            out[f"{folder}/inbox/{slug}/message_1.json"] = dumps({
                "participants": [{"name": shown}, {"name": "Irene Brooks"}], "messages": messages[::-1], "title": shown, "thread_path": f"inbox/{slug}"})
        return out

    def messenger(self):
        return self.threads(30, "your_facebook_activity/messages")

    def instagram_chats(self):
        return self.threads(40, "your_instagram_activity/messages")

    def texts(self):
        rows = [f'<sms address="{number}" date="{stamp(when) * 1000 + 7}" type="{2 if mine else 1}" body="{words}" contact_name="{name}" />'
                for seed, (name, number) in enumerate([("Anna Berg", "+15550102345"), ("(Unknown)", "+15559990000")])
                for _, when, mine, words in self.talk(50 + seed, 1)]
        return {"sms.xml": f'<?xml version="1.0"?><smses count="{len(rows)}">' + "".join(rows) + "</smses>"}

    # ---------- what I wrote ----------

    def facebook_posts(self):
        return {"your_facebook_activity/posts/your_posts_1.json": dumps([
            {"timestamp": stamp(when), "data": [{"post": meta(f"Post {n}: день {n}" + (", corrected" if self.edited and n % 12 == 3 else ""))}]}
            for n, when in self.those(60, 1)])}

    def facebook_comments(self):
        return {"your_facebook_activity/comments_and_reactions/comments.json": dumps({"comments_v2": [
            {"timestamp": stamp(when), "data": [{"comment": {"comment": f"Lovely, number {n}"}}]} for n, when in self.those(61, 1)]})}

    def instagram_posts(self):
        return {"your_instagram_activity/content/posts_1.json": dumps([
            {"media": [{"uri": f"media/posts/{n}.jpg", "creation_timestamp": stamp(when), "title": "" if n % 3 == 0 else f"Caption {n}"}]}
            for n, when in self.those(62, 1)])}

    def instagram_stories(self):
        return {"your_instagram_activity/media/stories.json": dumps({"ig_stories": [
            {"uri": f"media/stories/{n}.jpg", "creation_timestamp": stamp(when), "title": "" if n % 2 else f"Story {n}"} for n, when in self.those(63, 1.5)]})}

    def instagram_comments(self):
        return {"your_instagram_activity/comments/post_comments_1.json": dumps([
            {"string_map_data": {"Comment": {"value": f"So good {n % 5}"}, "Media Owner": {"value": "leo"}, "Time": {"timestamp": stamp(when)}}}
            for n, when in self.those(64, 1)])}

    def x(self):
        items = [{"tweet": {"id_str": str(10 ** 17 + self.seed * 1000 + n), "created_at": when.strftime("%a %b %d %H:%M:%S +0000 %Y"),
                            "full_text": f"RT @someone: number {n}" if n % 10 == 0 else f"My own words {n}"}} for n, when in self.those(65, 1)]
        return {"data/tweets.js": "window.YTD.tweets.part0 = " + dumps(items)}

    def keep(self):
        return {f"Takeout/Keep/{self.account} note {n}.json": dumps({
            "title": f"List {n}", "textContent": "milk", "createdTimestampUsec": stamp(when) * 1000000 + 5,
            "userEditedTimestampUsec": stamp(when) * 1000000 + 9}) for n, when in self.those(66, 0.3)}

    # ---------- days ----------

    def calendar(self):
        events = []
        for n, when in self.those(70, 1):
            moved = when + timedelta(days=2) if self.edited and n % 12 == 5 else when
            events += ["BEGIN:VEVENT", f"UID:{self.account}-{n}@example.com", f"DTSTAMP:{self.until:%Y%m%dT%H%M%SZ}", f"DTSTART:{moved:%Y%m%dT%H%M%SZ}",
                       f"SUMMARY:{'Dentist' if n % 6 == 0 else f'Event {n}'}", "END:VEVENT"]
        return {"Takeout/Calendar/Irene.ics": "\r\n".join(["BEGIN:VCALENDAR", *events, "END:VCALENDAR"]) + "\r\n"}

    def linkedin(self):
        rows = ["Company Name,Title,Started On,Finished On"]
        newer = self.until == DECEMBER
        if self.account != "irene":
            rows += ["Night School,Teacher,Sep 2025,"]
        else:
            rows += [f"Lumen,Senior Designer,Jun 2024,{'Oct 2026' if newer else ''}", "Kran,Designer,Dec 2020,May 2024"] + (["Harbor,Art Director,Nov 2026,"] if newer else [])
        return {"Positions.csv": "\n".join(rows) + "\n"}

    def mood_diary(self):
        rows = ["full_date,date,weekday,time,mood,activities,note_title,note"]
        for n in range((self.until - self.since).days):
            day = self.since + timedelta(days=n)
            number = (day - START).days
            if number % 3 or self.gone and number % 9 == 3:
                continue
            evening = "21:30" if self.account == "irene" else "20:15"
            for hour in ("09:00" if self.account == "irene" else "08:45", evening) if number % 5 == 0 else (evening,):
                rows.append(f"{day:%Y-%m-%d},{day.day} {day:%B},{day:%A},{hour},{('good', 'meh', 'rad')[number % 7 % 3]},,,{f'A line about day {number}' if number % 4 == 0 else ''}")
        return {"daylio_export.csv": "\n".join(rows) + "\n"}

    def time_tracker(self):
        rows = [f"{('Work', 'Reading')[n % 2]},0{1 + n % 5}:30,{when:%Y-%m-%d %H:%M},," for n, when in self.those(71, 2)]
        return {"timelogger.csv": "Activity type,Duration,From,To,Comment\n" + "\n".join(rows) + "\n"}

    def cycle(self):
        days = [START + timedelta(days=28 * n) for n in range(20)]
        return {"flo.json": dumps({"operationalData": {"cycles": [{"period_start_date": f"{day:%Y-%m-%d} 00:00:00.0"} for day in days if self.since <= day < self.until]}})}

    def health(self):
        record = '<Record type="{}" sourceName="Irene\'s Watch" startDate="{} +0100" endDate="{} +0100" value="{}"/>'
        rows = []
        for n in range((self.until - self.since).days):
            day = self.since + timedelta(days=n)
            if (day - START).days % 5:
                continue
            rows.append(record.format("HKQuantityTypeIdentifierStepCount", f"{day:%Y-%m-%d} 08:00:00", f"{day:%Y-%m-%d} 20:00:00", 4000 + (day - START).days))
            rows.append(record.format("HKCategoryTypeIdentifierSleepAnalysis", f"{day:%Y-%m-%d} 00:10:00", f"{day:%Y-%m-%d} 07:10:00", "HKCategoryValueSleepAnalysisAsleepCore"))
        return {"apple_health_export/export.xml": '<?xml version="1.0"?>\n<HealthData locale="en_US">\n' + "\n".join(rows) + "\n</HealthData>\n"}

    # ---------- what I listened to, watched, read and looked for ----------

    def spotify(self):
        artists = ["Björk", "Khruangbin", "Nils Frahm"] if self.account == "irene" else ["The Wiggles"]
        return {"Spotify Extended Streaming History/Streaming_History_Audio_0.json": dumps([
            {"ts": f"{when:%Y-%m-%dT%H:%M:%SZ}", "master_metadata_album_artist_name": artists[n % len(artists)], "master_metadata_track_name": f"Song {n % 40}",
             "ms_played": 120000 + (n % 100) * 1000} for n, when in self.those(80, 4)])}

    def spotify_last_year(self):
        """Spotify's quick copy ("Account data"): the last year only, each song to the minute."""
        artists = ["Björk", "Khruangbin", "Nils Frahm"]
        return {"Spotify Account Data/StreamingHistory_music_0.json": dumps([
            {"endTime": f"{when:%Y-%m-%d %H:%M}", "artistName": artists[n % 3], "trackName": f"Song {n % 40}", "msPlayed": 120000 + (n % 100) * 1000}
            for n, when in self.those(80, 4) if when >= self.until - timedelta(days=365)])}

    def watched_and_looked(self, header, title, seed, a_week, **more):
        return [{"header": header, "title": title(n), "time": f"{when:%Y-%m-%dT%H:%M:%S}.{n % 1000:03d}Z", **{key: value(n) for key, value in more.items()}}
                for n, when in self.those(seed, a_week)][::-1]

    def youtube(self):
        channels = ("TED", "Cat Tales", "Slow Trains")
        return {"Takeout/YouTube and YouTube Music/history/watch-history.json": dumps(self.watched_and_looked(
            "YouTube", lambda n: f"Watched Video {n}", 81, 3, titleUrl=lambda n: f"https://youtube.com/watch?v={n}",
            subtitles=lambda n: [{"name": "TED Talks" if self.renamed and n % 3 == 0 else channels[n % 3]}]))}

    def youtube_twice(self):
        """One Takeout with both YouTube and My Activity ticked: every video is in two of its files."""
        (name, videos), = self.youtube().items()
        return {name: videos, "Takeout/My Activity/YouTube/MyActivity.json": videos}

    def searches(self):
        return {"Takeout/My Activity/Search/MyActivity.json": dumps(self.watched_and_looked("Search", lambda n: f"Searched for thing {n % 30}", 82, 3))}

    def netflix(self):
        seen = self.those(83, 2)
        rows = [f'"Dark: Season {1 + n % 3}: Chapter {n % 8}","{when.month}/{when.day}/{when:%y}"' for n, when in seen]
        rows += [f'"Pachinko: Season 1: Chapter One","{when.month}/{when.day}/{when:%y}"' for n, when in seen if n % 30 == 0 for _ in range(2)]  # twice that day
        return {"NetflixViewingHistory.csv": "Title,Date\n" + "\n".join(rows) + "\n"}

    def goodreads(self):
        rows = [f"{n + 1 + self.seed},Book {n} of {self.account},Someone {n},{when:%Y/%m/%d},read" for n, when in self.those(84, 0.3)]
        return {"goodreads_library_export.csv": "Book Id,Title,Author,Date Read,Exclusive Shelf\n" + "\n".join(rows) + "\n9001,Momo,Michael Ende,,read\n"}

    def chatgpt(self):
        return {"conversations.json": dumps([
            {"id": f"{self.account}-{n}", "mapping": {}, "create_time": stamp(when) + 0.5, "update_time": stamp(when) + (self.until - when).days,
             "title": f"Question {n}" + (" (renamed)" if self.edited and n % 10 == 3 else "")} for n, when in self.those(85, 1)])}

    def timeline(self):
        towns = [(52.52, 13.40), (38.72, -9.14)]
        return {"location-history.json": dumps({"semanticSegments": [
            {"startTime": f"{when:%Y-%m-%dT%H:%M:%S}.000+00:00", "visit": {"topCandidate": {"placeLocation": {"latLng": f"{towns[n % 2][0]}°, {towns[n % 2][1]}°"}}}}
            for n, when in self.those(86, 2)]})}

    def my_notes(self):
        rows = [f"{when:%Y-%m-%d},Turning point {n} of {self.account},What it was" for n, when in self.those(87, 0.3)]
        return {"my_events.csv": "date,title,note\n" + "\n".join(rows) + "\n"}

    # ---------- only on a computer ----------

    def gmail(self):
        out = []
        for n, when in self.those(90, 1):
            date = format_datetime(when.replace(tzinfo=timezone.utc))
            out.append(f"From x {when:%a %b %d %H:%M:%S %Y}\nX-Gmail-Labels: Sent\nMessage-ID: <{self.account}-{n}@example.com>\nFrom: me@example.com\n"
                       f"To: Anna Berg <anna@example.com>\nDate: {date}\nSubject: hi {n}\n\nhello\n\n")
        return {"Takeout/Mail/All mail.mbox": "".join(out)}

    def iphone_messages(self):
        rows = [(i + 1, f"{self.account}-{n}", words, 1, int((stamp(when) - APPLE) * 1e9), int(mine)) for i, (n, when, mine, words) in enumerate(self.talk(91, 2))]
        return {"sms.db": database("CREATE TABLE handle (ROWID INTEGER PRIMARY KEY, id TEXT); CREATE TABLE message (ROWID INTEGER PRIMARY KEY, guid TEXT, "
                                   "text TEXT, handle_id INTEGER, date INTEGER, is_from_me INTEGER);", handle=[(1, "+15550102345")], message=rows)}

    def iphone_whatsapp(self):
        rows = [(i + 1, 1, int(mine), stamp(when) - APPLE, f"{self.account}-{n}", words) for i, (n, when, mine, words) in enumerate(self.talk(20, 2))]
        return {"ChatStorage.sqlite": database("CREATE TABLE ZWACHATSESSION (Z_PK INTEGER PRIMARY KEY, ZCONTACTJID VARCHAR, ZPARTNERNAME VARCHAR); CREATE TABLE ZWAMESSAGE "
                                               "(Z_PK INTEGER PRIMARY KEY, ZCHATSESSION INTEGER, ZISFROMME INTEGER, ZMESSAGEDATE TIMESTAMP, ZSTANZAID VARCHAR, ZTEXT VARCHAR);",
                                               ZWACHATSESSION=[(1, "15550102345@s.whatsapp.net", "Grandpa")], ZWAMESSAGE=rows)}

    def google_photos(self):
        store = io.BytesIO()
        with zipfile.ZipFile(store, "w") as archive:
            for n, when in self.those(92, 1):
                name = f"Takeout/Google Photos/Photos from {when.year}/{self.account}_{n:04d}.jpg"
                archive.writestr(name, f"not really a picture {n}")
                archive.writestr(name + ".json", dumps({"photoTakenTime": {"timestamp": str(stamp(when))}, "geoData": {"latitude": 38.72, "longitude": -9.14}}))
        return {"takeout-photos.zip": store.getvalue()}


def stamp(when):
    return int(when.replace(tzinfo=timezone.utc).timestamp())


def meta(text):
    return text.encode("utf-8").decode("latin-1")


def dumps(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


def database(script, **tables):
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / "made up.db"
        connection = sqlite3.connect(path)
        connection.executescript(script)
        for table, rows in tables.items():
            connection.executemany(f"INSERT INTO {table} VALUES ({', '.join('?' * len(rows[0]))})", rows)
        connection.commit()
        connection.close()
        return path.read_bytes()


CHATS = ["telegram", "whatsapp", "messenger", "instagram_chats", "texts"]
PHONE = CHATS + ["facebook_posts", "facebook_comments", "instagram_posts", "instagram_stories", "instagram_comments", "x", "keep", "calendar", "linkedin",
                 "mood_diary", "time_tracker", "cycle", "health", "spotify", "youtube", "searches", "netflix", "goodreads", "chatgpt", "timeline", "my_notes"]
COMPUTER = ["gmail", "iphone_messages", "iphone_whatsapp", "google_photos"]

WHOLE, HALF, LATER = "a newer whole copy", "only the last six months", "the older one added later"
GONE, ACCOUNTS = "deleted in the newer one", "two accounts of mine"


def side_by_side(service, first, second):
    """Two copies of one service, each in its own folder, as someone keeps them; "a" is read before "b"."""
    return {f"{folder}/{name}": data for folder, copy in (("a", first), ("b", second)) for name, data in getattr(copy, service)().items()}


def pairs(service):
    """What each way copies overlap → the files of the two copies."""
    june, december = Export(until=JUNE), Export()
    return {WHOLE: side_by_side(service, june, december),
            HALF: side_by_side(service, june, Export(since=JUNE - timedelta(days=5))),
            LATER: side_by_side(service, december, june),
            GONE: side_by_side(service, june, Export(gone=True)),
            ACCOUNTS: side_by_side(service, december, Export(account="second"))}


def everything():
    """For the phone app's tests: a shorter life with every service the phone reads, exported in eight ways, and which
    copies are read together. (copies: name → files, cases: name → copies in the order they are read)"""
    since = datetime(2026, 4, 20)
    ways = {"june": Export(JUNE, since), "december": Export(DECEMBER, since), "half": Export(DECEMBER, JUNE - timedelta(days=5)),
            "gone": Export(DECEMBER, since, gone=True), "second account": Export(DECEMBER, since, account="second"),
            "another time zone": Export(DECEMBER, since, hours=-7), "renamed": Export(DECEMBER, since, renamed=True), "edited": Export(DECEMBER, since, edited=True)}
    copies = {name: {path: data for service in PHONE for path, data in getattr(way, service)().items()} for name, way in ways.items()}
    copies["both of Spotify's files"] = {**ways["december"].spotify(), **ways["december"].spotify_last_year()}
    copies["videos twice"] = ways["december"].youtube_twice()
    cases = {WHOLE: ["june", "december"], HALF: ["june", "half"], LATER: ["december", "june"], GONE: ["june", "gone"], ACCOUNTS: ["december", "second account"],
             "three copies": ["half", "june", "december"]}
    cases.update({name: ["june", name] for name in ("another time zone", "renamed", "edited")})
    cases.update({name: [name] for name in ("december", "both of Spotify's files", "videos twice")})
    return copies, cases
