#!/usr/bin/env python3
"""Selfkeeper: turn a few common exports into one readable page about your life.

    python selfkeeper.py EXPORTS_FOLDER [--out life.html] [--json life.json] [--me "Your Name" ...]

It looks everywhere inside EXPORTS_FOLDER, including inside .zip files, for:
  - chats: Telegram Desktop (result.json), WhatsApp (.txt), Messenger and Instagram (message_1.json),
    Android text messages ("SMS Backup & Restore" .xml), and mail I sent (Gmail .mbox from Takeout, unzipped). The page
    counts them; from chats with one person, each reply I wrote is kept with the message before it, for my twin (twin.py)
  - iPhone messages and texts (sms.db), calls (CallHistory.storedata) and all WhatsApp chats (ChatStorage.sqlite) copied from
    an iPhone backup by iphone.py, Messages on a Mac (chat.db), and the contacts that name the people in them (AddressBook)
  - photos (.jpg .jpeg .png .heic .webp): date and place from Google Takeout's .json files next to them, from the
    photo's own data when Pillow is installed (pip install pillow; iPhone .heic photos also need pillow-heif), or else
    the date in the file name
  - Google location history: Takeout's "Semantic Location History" and the newer phone Timeline export
  - Signal (main.jsonl from its own export), Snapchat (chat_history.json) and TikTok (user_data.json: chats, comments and searches)
  - Google searches and what I asked Gemini (Takeout's My Activity), ChatGPT and Claude conversations (conversations.json), a time
    tracker's CSV (aTimeLogger), and a mood diary's CSV (Daylio, DailyBean)
  - diaries: Apple's Journal (AppleJournalEntries.zip), Day One (JSON) and Journey (its zip)
  - steps a day and sleep a night: Apple Health (export.xml) and Google Fit (Takeout's Daily activity metrics.csv)
  - Instagram stories, comments I wrote on Instagram and Facebook, and period start days from Flo's data download
  - posts: Facebook and Instagram (JSON), X/Twitter (tweets.js; retweets are other people's words and are left out)
  - calendars (.ics), Google Keep notes (Takeout JSON), LinkedIn jobs (Positions.csv)
  - what I listened to, watched and read: Spotify streaming history, YouTube watch history (Takeout),
    Netflix viewing history (.csv), Letterboxd (diary.csv, reviews.csv), Goodreads (goodreads_library_export.csv), StoryGraph (.csv)
  - my_events.csv: your own notes (date,title,note). They come first in every month: your account wins.

Two copies of the same service, say from June and from December, can lie in the folder together: what both of them hold is
counted once, and what only one of them holds stays (copies.py).

No network is used, except your home Wi-Fi when you send the file to your own phone with --phone. Files it can't read are counted at the end of the page, never skipped silently.
"""
import argparse
import csv
import html
import io
import json
import math
import re
import sqlite3
import sys
import tempfile
import urllib.parse
import warnings
import zipfile
import zoneinfo
from collections import Counter, defaultdict
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

try:  # installed with pip: part of the selfkeeper package
    from . import pages, places
    from . import copies as copying
    from .copies import Copies, ME, THEM, find_me, find_me_by_title, one_note, real_name
    from .repeats import repeat_days
except ImportError:  # run as a script from this folder
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import pages  # noqa: E402
    import places  # noqa: E402
    import copies as copying  # noqa: E402
    from copies import Copies, ME, THEM, find_me, find_me_by_title, one_note, real_name  # noqa: E402
    from repeats import repeat_days  # noqa: E402

try:
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None  # only a photo's header is read, never its pixels: a huge scan is no danger
    try:  # iPhone photos (.heic): their date and place too, when the reader for them is installed (pip install pillow-heif)
        import pillow_heif
        pillow_heif.register_heif_opener()
    except ImportError:
        pass
except ImportError:  # dates still come from Takeout's .json files and from file names
    Image = None

PHOTO_TYPES = {".jpg", ".jpeg", ".png", ".heic", ".webp"}
SAMPLE_MARKER = ".lifekeeper-sample"  # the made-up demo data has this file: left out unless you open that folder itself
SKIP_DIRS = {"node_modules", "__pycache__", "site-packages", "venv", "$recycle.bin", "system volume information", "thumbs",
             "thumbnails", "cache", "assets"}  # program files, caches and an archive viewer's own icons (X's "assets"), not your
                                               # life; folders starting with "." are left out too
MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
SHORT = [name[:3] for name in MONTH_NAMES]
CITIES = [  # enough to name the places most photos are taken; anything farther than 150 km from all of them shows as coordinates
    ("London", 51.51, -0.13), ("Paris", 48.86, 2.35), ("Berlin", 52.52, 13.40), ("Madrid", 40.42, -3.70), ("Barcelona", 41.39, 2.17),
    ("Rome", 41.90, 12.50), ("Milan", 45.46, 9.19), ("Lisbon", 38.72, -9.14), ("Porto", 41.15, -8.61), ("Amsterdam", 52.37, 4.90),
    ("Brussels", 50.85, 4.35), ("Vienna", 48.21, 16.37), ("Prague", 50.08, 14.44), ("Warsaw", 52.23, 21.01), ("Krakow", 50.06, 19.94),
    ("Budapest", 47.50, 19.04), ("Bucharest", 44.43, 26.10), ("Sofia", 42.70, 23.32), ("Belgrade", 44.79, 20.45), ("Zagreb", 45.81, 15.98),
    ("Athens", 37.98, 23.73), ("Thessaloniki", 40.64, 22.94), ("Istanbul", 41.01, 28.98), ("Ankara", 39.93, 32.86), ("Izmir", 38.42, 27.14),
    ("Antalya", 36.90, 30.71), ("Munich", 48.14, 11.58), ("Hamburg", 53.55, 9.99), ("Frankfurt", 50.11, 8.68), ("Cologne", 50.94, 6.96),
    ("Zurich", 47.38, 8.54), ("Geneva", 46.20, 6.14), ("Copenhagen", 55.68, 12.57), ("Stockholm", 59.33, 18.07), ("Oslo", 59.91, 10.75),
    ("Helsinki", 60.17, 24.94), ("Tallinn", 59.44, 24.75), ("Riga", 56.95, 24.11), ("Vilnius", 54.69, 25.28), ("Dublin", 53.35, -6.26),
    ("Edinburgh", 55.95, -3.19), ("Manchester", 53.48, -2.24), ("Venice", 45.44, 12.33), ("Florence", 43.77, 11.26), ("Naples", 40.85, 14.27),
    ("Nice", 43.70, 7.27), ("Marseille", 43.30, 5.37), ("Lyon", 45.76, 4.84), ("Valencia", 39.47, -0.38), ("Seville", 37.39, -5.98),
    ("Malaga", 36.72, -4.42), ("Podgorica", 42.43, 19.26), ("Budva", 42.29, 18.84), ("Tirana", 41.33, 19.82), ("Skopje", 42.00, 21.43),
    ("Chisinau", 47.01, 28.86), ("Kyiv", 50.45, 30.52), ("Lviv", 49.84, 24.03), ("Odesa", 46.48, 30.72), ("Minsk", 53.90, 27.56),
    ("Moscow", 55.76, 37.62), ("Saint Petersburg", 59.94, 30.31), ("Kazan", 55.79, 49.12), ("Sochi", 43.60, 39.73), ("Krasnodar", 45.04, 38.98),
    ("Rostov-on-Don", 47.24, 39.71), ("Novosibirsk", 55.03, 82.92), ("Yekaterinburg", 56.84, 60.61), ("Nizhny Novgorod", 56.33, 44.00),
    ("Samara", 53.20, 50.15), ("Saratov", 51.53, 46.03), ("Volgograd", 48.71, 44.51), ("Voronezh", 51.66, 39.20), ("Kaliningrad", 54.71, 20.51),
    ("Vladivostok", 43.12, 131.89), ("Irkutsk", 52.29, 104.28), ("Murmansk", 68.97, 33.07), ("Stavropol", 45.04, 41.97),
    ("Makhachkala", 42.98, 47.50), ("Tbilisi", 41.72, 44.79), ("Batumi", 41.64, 41.64), ("Yerevan", 40.18, 44.51), ("Baku", 40.41, 49.87),
    ("Almaty", 43.24, 76.89), ("Astana", 51.17, 71.45), ("Tashkent", 41.30, 69.24), ("Samarkand", 39.65, 66.96), ("Bishkek", 42.87, 74.59),
    ("Dushanbe", 38.56, 68.79), ("Dubai", 25.20, 55.27), ("Abu Dhabi", 24.45, 54.38), ("Doha", 25.29, 51.53), ("Tel Aviv", 32.09, 34.78),
    ("Jerusalem", 31.77, 35.21), ("Cairo", 30.04, 31.24), ("Amman", 31.95, 35.93), ("Beirut", 33.89, 35.50), ("Tehran", 35.69, 51.39),
    ("Delhi", 28.61, 77.21), ("Mumbai", 19.08, 72.88), ("Bangalore", 12.97, 77.59), ("Goa", 15.50, 73.83), ("Kathmandu", 27.72, 85.32),
    ("Colombo", 6.93, 79.86), ("Bangkok", 13.76, 100.50), ("Phuket", 7.88, 98.39), ("Chiang Mai", 18.79, 98.98), ("Ko Samui", 9.51, 100.01),
    ("Hanoi", 21.03, 105.85), ("Ho Chi Minh City", 10.82, 106.63), ("Kuala Lumpur", 3.14, 101.69), ("Singapore", 1.35, 103.82),
    ("Bali", -8.65, 115.22), ("Jakarta", -6.21, 106.85), ("Manila", 14.60, 120.98), ("Hong Kong", 22.32, 114.17), ("Taipei", 25.03, 121.57),
    ("Shanghai", 31.23, 121.47), ("Beijing", 39.90, 116.41), ("Seoul", 37.57, 126.98), ("Tokyo", 35.68, 139.69), ("Osaka", 34.69, 135.50),
    ("Kyoto", 35.01, 135.77),
    ("New York", 40.71, -74.01), ("Boston", 42.36, -71.06), ("Washington", 38.91, -77.04), ("Philadelphia", 39.95, -75.17),
    ("Miami", 25.76, -80.19), ("Orlando", 28.54, -81.38), ("Atlanta", 33.75, -84.39), ("Chicago", 41.88, -87.63), ("Toronto", 43.65, -79.38),
    ("Montreal", 45.50, -73.57), ("Vancouver", 49.28, -123.12), ("Seattle", 47.61, -122.33), ("San Francisco", 37.77, -122.42),
    ("Los Angeles", 34.05, -118.24), ("San Diego", 32.72, -117.16), ("Las Vegas", 36.17, -115.14), ("Denver", 39.74, -104.99),
    ("Austin", 30.27, -97.74), ("Houston", 29.76, -95.37), ("Dallas", 32.78, -96.80), ("Mexico City", 19.43, -99.13), ("Cancun", 21.16, -86.85),
    ("Havana", 23.11, -82.37), ("Bogota", 4.71, -74.07), ("Lima", -12.05, -77.04), ("Santiago", -33.45, -70.67), ("Buenos Aires", -34.60, -58.38),
    ("Sao Paulo", -23.55, -46.63), ("Rio de Janeiro", -22.91, -43.17), ("Cape Town", -33.92, 18.42), ("Johannesburg", -26.20, 28.05),
    ("Nairobi", -1.29, 36.82), ("Marrakesh", 31.63, -7.99), ("Casablanca", 33.57, -7.59), ("Tunis", 36.81, 10.18), ("Sydney", -33.87, 151.21),
    ("Melbourne", -37.81, 144.96), ("Auckland", -36.85, 174.76),
]


def distance_km(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(a))


def place_name(lat, lon):
    """"Berlin" within 40 km, "near Berlin" within 150 km, otherwise the coordinates."""
    if lat is None or lon is None or (abs(lat) < 0.01 and abs(lon) < 0.01):  # 0,0 means "no location"
        return None
    if places.town_at(lat, lon) is not None:
        return places.place_label(lat, lon)
    name, km = min(((city, distance_km(lat, lon, clat, clon)) for city, clat, clon in CITIES), key=lambda item: item[1])
    return name if km <= 40 else f"near {name}" if km <= 150 else f"{lat:.1f}°, {lon:.1f}°"


def readable(text):
    """Meta exports store UTF-8 text as if it were Latin-1 ("ÐŸÑ€Ð¸Ð²ÐµÑ‚" for "Привет"). Undo that when it applies."""
    try:
        return text.encode("latin-1").decode("utf-8")
    except (UnicodeEncodeError, UnicodeDecodeError):
        return text


def true_day(day):
    """The day when the calendar has it: a damaged file may say "2024-02-30", or month 33."""
    try:
        return day if datetime.strptime(day, "%Y-%m-%d") else None
    except ValueError:
        return None


BY_THIS_CLOCK = False
IN_LONDON = re.compile(r"\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z| UTC)")


def days_by_this_clock(folder):
    """From now on a time that names no zone of mine ("Z", or a number of seconds) is on the day this computer's clock had then: what I
    wrote at nine in the evening in New York is not tomorrow's. In the made-up life it stays London's day, the same on every computer."""
    global BY_THIS_CLOCK
    BY_THIS_CLOCK = not (Path(folder) / SAMPLE_MARKER).exists()
    copying.day_here = day_of_moment if BY_THIS_CLOCK else None


def day_of_moment(at, lon=None):
    """The day of a moment (seconds since 1970) on that clock. With a longitude, the day there when the sun is hours away from this
    clock: a morning in Tokyo is not the evening before, though the computer lives in New York."""
    if not BY_THIS_CLOCK:
        return datetime.fromtimestamp(at, timezone.utc).strftime("%Y-%m-%d")
    here = datetime.fromtimestamp(at, timezone.utc).astimezone()
    there = None if lon is None else math.floor(lon / 15 + 0.5)
    if there is not None and abs(here.utcoffset().total_seconds() / 3600 - there) > 3:
        here = datetime.fromtimestamp(at, timezone(timedelta(hours=there)))
    return here.strftime("%Y-%m-%d")


def day_of(value):
    """A date from a Unix timestamp (seconds or milliseconds) or an ISO string, as YYYY-MM-DD. A time that says only when it was in
    London is on the day this computer's clock had then (days_by_this_clock); one with a zone of its own is on the day it is written with."""
    try:
        if isinstance(value, (int, float)) or (isinstance(value, str) and value.isdigit()):
            number = float(value)
            return day_of_moment(number / 1000 if number > 1e11 else number)
        if BY_THIS_CLOCK and isinstance(value, str) and IN_LONDON.fullmatch(value):
            at = clock(value)
            return None if at is None else day_of_moment(at)
        if isinstance(value, str) and re.match(r"\d{4}-\d{2}-\d{2}", value):
            return true_day(value[:10])
    except (ValueError, OverflowError, OSError):
        pass
    return None


def minute_of_moment(at):
    """The minute of the day a moment was (seconds since 1970), on the clock day_of_moment tells the day by."""
    here = datetime.fromtimestamp(at, timezone.utc)
    here = here.astimezone() if BY_THIS_CLOCK else here
    return here.hour * 60 + here.minute


def minute_of(value):
    """The minute of its day a time was, on the clock day_of reads the day by. None when there is only a day."""
    at = clock(value)
    if at is None:
        return None
    if isinstance(value, str) and not value.isdigit() and not (BY_THIS_CLOCK and IN_LONDON.fullmatch(value)):
        return int(at // 60) % 1440
    try:
        return minute_of_moment(at)
    except (ValueError, OverflowError, OSError):
        return None


class Row(list):
    """A line of a chat, [day, person, ...], that also knows the minute of the day it was written, and for a reply of mine
    the minute I answered. Whatever reads it reads a plain list: the times go into the phone's file beside it (minutes)."""
    wrote = answered = None

    @classmethod
    def at(cls, line, wrote, answered=None):
        row = cls(line)
        row.wrote, row.answered = wrote, answered
        return row


class Life:
    def __init__(self, me):
        self.me = {name.casefold() for name in me if name.strip()}
        self.photos = Counter()                 # month → photos
        self.photos_year = Counter()            # year → photos dated only by a year in their file or folder name
        self.places = defaultdict(Counter)      # month → place → photos taken there
        self.visits = defaultdict(Counter)      # month → place → visits in the location history
        self.sent = Counter()                   # month → messages I wrote
        self.talk = defaultdict(Counter)        # month → person → messages both ways
        self.people = {}                        # person → first day, last day, messages, mine
        self.posts = defaultdict(list)          # month → (day, where, text)
        self.notes = defaultdict(list)          # month → (day, title, note)
        self.work = defaultdict(list)           # month → (day, text) from LinkedIn: a sales version, shown below my own notes
        self.music = defaultdict(Counter)       # month → artist → minutes
        self.watched = defaultdict(Counter)     # month → show or channel → times
        self.videos = defaultdict(list)         # month → what the videos I watched on YouTube were called, each once: for the phone's Ask
        self.books = defaultdict(list)          # month → (day, title, author)
        self.undated_books = []                 # (title, author) of books I read, no one knows when
        self.undated_shows = Counter()          # show → episodes I watched, no one knows when (Claudia's snapshots; no export here has them)
        self.calendar = defaultdict(list)       # month → (day, event, its hour, the other days of a repeating one)
        self.repeating = None                   # month → its events with the repeating ones, worked out once (events_in)
        self.did = defaultdict(list)            # month → (day, "call", "Called Mom, 12 min")
        self.kept = defaultdict(list)           # month → (day, note) from Google Keep
        self.searches = defaultdict(Counter)    # month → what I searched for → times
        self.asked = defaultdict(list)          # month → (day, title) of a conversation with an AI
        self.hours = defaultdict(Counter)       # month → activity → hours, from a time tracker
        self.moods = defaultdict(list)          # month → (day, mood) from a mood diary
        self.diary = defaultdict(list)          # month → (day, text) written in a mood diary
        self.stories = defaultdict(list)        # month → (day, caption) of my Instagram stories
        self.comments = defaultdict(list)       # month → (day, where, text) of comments I wrote
        self.periods = defaultdict(list)        # month → day a period started (Flo)
        self.sleep = defaultdict(dict)          # month → {night: minutes asleep}, the night by the day I woke up
        self.steps = defaultdict(dict)          # month → {day: steps}
        self.read = Counter()                   # what was read
        self.skipped = Counter()                # why something wasn't
        self.media = {}                         # picture path in an export → the day its JSON gives it (Instagram, Facebook)
        self.photo_files = {}                   # photo, as its path inside the exports folder → its day ("" if only a year is known)
        self.readers = {}                       # path inside the exports folder → a function that returns the file's bytes
        self.photo_people = defaultdict(Counter)  # month → person → photos they're in (from the faces add-on)
        self.located = defaultdict(dict)        # town → {day: photos taken there that day} (a phone-only day counts 0)
        self.told_homes = []                    # (town, from, until) from my_homes.csv
        self.told_trips = []                    # (from, until, note) from my_trips.csv: days that were one trip
        self.spots = defaultdict(Counter)       # town → {which of the towns of that name (places.spot_of): days there}
        self.trips = []                         # trips away from home (places.trips)
        self.said = []                          # [day, chat, who wrote it ("" for me), words] of the messages no reply of mine goes with: for Ask (ask.py)
        self.replies = []                       # [day, person, what they wrote, what I answered, the day they wrote when it was another]: for my twin (twin.py)
        self.held = {}                          # what was read, as in `read` → its first and last day, how much a month, and with whom
        self.encrypted = ""                     # the last day in Facebook's second file, the one with the encrypted Messenger chats
        self.chats = {}                         # (service, its own number for a chat) → who it is with, so the phone app knows the chat under another name
        self.renamed = {}                       # another name a chat had in one of its copies → the person it is with, for what I wrote on the phone under that name
        self.copies = Copies()                  # what the files read so far hold, to count what two of them share once

    def hold(self, what, day, people=()):
        """One thing of a service, on its day: how far my copies of it go, how much is in them and with whom."""
        card = self.held.setdefault(what, {"first": day, "last": day, "months": Counter(), "people": {}})
        card["first"], card["last"] = min(card["first"], day), max(card["last"], day)
        card["months"][day[:7]] += 1
        for person in people:
            last, count = card["people"].get(person, (day, 0))
            card["people"][person] = (max(last, day), count + 1)

    def message(self, day, person, mine):
        month = day[:7]
        if mine:
            self.sent[month] += 1
        if person:
            self.talk[month][person] += 1
            card = self.people.setdefault(person, {"first": day, "last": day, "messages": 0, "mine": 0})
            card["first"], card["last"] = min(card["first"], day), max(card["last"], day)
            card["messages"] += 1
            card["mine"] += bool(mine)

    def conversation(self, person, rows):
        """My replies in a chat with one person, each with the message before it, for my twin. `rows` are (day, mine,
        text, at), oldest first, where `at` is the message's time in seconds (any clock, the same for the whole chat), or
        None when the export gives only the day; a fifth, where it is known, is the minute of that day. What one of us writes in a burst is one message: each message within
        BURST of the one before it, or on the same day when the time isn't known. So when someone writes "Yes, after 8",
        and hours later "Look at this view", my reply is paired with the second only, and a second burst of mine later
        that day isn't part of the reply. A reply counts when it comes the same day or the next: `day` in it is my
        answer's, and when they wrote on another day, that day comes last in it. A picture or a sticker has no words, so
        it ends the exchange. Group chats and people without a name are left out.
        What is in no reply (they wrote and I didn't answer, or I wrote first) goes into `said`, a burst a line."""
        if not person or person.endswith(" (group)") or person.startswith("an unknown "):
            return
        before = answer = None  # their latest burst as [day, text, minute]; the reply I'm writing, already in self.replies
        last = None  # the day and time of the message before this one
        alone = None  # the burst before this message, when it is the last one in self.said

        def said_alone(day, by, words, together, minute):
            if words and alone is not None and together:
                alone[3] = (alone[3] + "\n" + words)[:REPLY_CHARS]
                return alone
            if words:
                self.said.append(Row.at([day, person, by, words], minute))
                return self.said[-1]
            return None

        for day, mine, said, at, *minute in rows:
            said, minute = chat_text(said), minute[0] if minute else None
            together = last is not None and last[2] == mine and (
                at - last[1] <= BURST if at is not None and last[1] is not None else last[0] == day)
            if mine:
                if said and answer is not None and together:
                    answer[3] = (answer[3] + "\n" + said)[:REPLY_CHARS]
                elif said and before is not None and days_apart(before[0], day) <= 1:
                    answer = Row.at([day, person, before[1], said] + ([before[0]] if before[0] < day else []), before[2], minute)  # never later than my answer
                    self.replies.append(answer)
                    if alone is not None:
                        self.said.pop()  # it has its answer now
                    alone = None
                else:
                    answer = None
                    alone = said_alone(day, "", said, together, minute)
                before = None
            else:
                if said and before is not None and together:
                    before[1] = (before[1] + "\n" + said)[:REPLY_CHARS]
                else:
                    before = [day, said, minute] if said else None
                alone = said_alone(day, person, said, together, minute)
                answer = None
            last = (day, at, mine)

    def in_group(self, group, rows):
        """What was said in a group, a burst a line, for Ask: `rows` are (day, who wrote it ("" for me), text, at, minute). My
        replies there are nobody's in particular, so none of it is for my twin."""
        last = line = None
        for day, by, said, at, *minute in rows:
            said = chat_text(said)
            together = last is not None and last[2] == by and (
                at - last[1] <= BURST if at is not None and last[1] is not None else last[0] == day)
            if said and line is not None and together:
                line[3] = (line[3] + "\n" + said)[:REPLY_CHARS]
            elif said:
                line = Row.at([day, group, by, said], minute[0] if minute else None)
                self.said.append(line)
            else:
                line = None
            last = (day, at, by)

    def photo(self, day, lat=None, lon=None):
        self.photos[day[:7]] += 1
        place = place_name(lat, lon)
        if place:
            self.places[day[:7]][place] += 1
            self.locate(day, place, 1, places.spot_of(place, lat, lon))

    def locate(self, day, place, photos=0, spot=None):
        """A day spent in a town: for visits and trips. Only real towns, not "near ..." or coordinates."""
        if place and len(day) == 10 and not place.startswith("near ") and "°" not in place:
            if spot and day not in self.located[place]:
                self.spots[place][spot] += 1
            self.located[place][day] = self.located[place].get(day, 0) + photos


REPLY_CHARS = 400     # a longer message is cut here: enough to hear how I write
REPLIES_KEPT = 60000  # how many replies go to the phone: the latest ones
SAID_KEPT = 60000     # and how many of the messages no reply goes with
VIDEOS_KEPT = 20000   # titles of videos I watched on YouTube, the latest
BURST = 600           # seconds: messages from one side this close to the one before are one message


def clock(value):
    """A message's time in seconds, to tell a burst of messages from a pause, or None when only the day is known. A
    number is Unix time in seconds or milliseconds, as in day_of; text is an ISO time ("2021-05-01T10:00:00"), read
    without its time zone: only the time between two messages of one chat matters (instant minds the zone)."""
    if isinstance(value, (int, float)) or (isinstance(value, str) and value.isdigit()):
        number = float(value)
        return number / 1000 if number > 1e11 else number
    match = re.match(r"(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?", value) if isinstance(value, str) else None
    if not match:
        return None
    try:
        days = date(int(match.group(1)), int(match.group(2)), int(match.group(3))).toordinal()
    except ValueError:
        return None
    return (days - 719163) * 86400 + int(match.group(4)) * 3600 + int(match.group(5)) * 60 + int(match.group(6) or 0)


ZONE = re.compile(r"([+-])(\d{2}):?(\d{2})$")


def instant(value):
    """The moment itself, in seconds, whichever time zone the text gives it in. None when there is only a day."""
    at = clock(value)
    zone = ZONE.search(value) if at is not None and isinstance(value, str) else None
    return at if not zone else at - (1 if zone.group(1) == "+" else -1) * (int(zone.group(2)) * 3600 + int(zone.group(3)) * 60)


def day_that_was(start, lon):
    """The day of a visit or a photo at that longitude (day_of_moment). A time with a zone of its own keeps its day."""
    at = instant(start)
    if at is None or (isinstance(start, str) and not start.isdigit() and not IN_LONDON.fullmatch(start)):
        return day_of(start)
    try:
        return day_of_moment(at, lon)
    except (ValueError, OverflowError, OSError):
        return None


def apple_clock(value):
    """An Apple time in seconds since 1970: Messages since iOS 11 counts nanoseconds (apple_day)."""
    number = stamp_number(value)
    return (number / 1e9 if number > 1e11 else number) + APPLE_EPOCH


def chat_text(text):
    """A chat message on one line, cut to REPLY_CHARS."""
    return " ".join(str(text or "").split())[:REPLY_CHARS]


def days_apart(first, second):
    if first == second:
        return 0
    try:
        return (date.fromisoformat(second) - date.fromisoformat(first)).days
    except ValueError:
        return 99


def stamp_number(value):
    """A message's time as a number, to put a chat in order."""
    try:
        return float(value)
    except (TypeError, ValueError):
        return 0.0


def latest_replies(replies, limit=REPLIES_KEPT):
    """The latest `limit` replies, or other lines that begin with their day, in the order they were found."""
    copied = lambda row: Row.at(row, getattr(row, "wrote", None), getattr(row, "answered", None))  # noqa: E731
    if len(replies) <= limit:
        return [copied(reply) for reply in replies]
    keep = sorted(range(len(replies)), key=lambda n: (replies[n][0], n))[-limit:]
    return [copied(replies[n]) for n in sorted(keep)]


def minutes(replies, said):
    """The times of the messages, for the phone's file: for each reply the minute they wrote and the minute I answered, one
    after the other, and one for each message by itself. None where only the day is known, and nothing at all when no time
    is. They are lists of their own beside the lines, so an app that doesn't know them reads the lines as always."""
    both, alone = [at for row in replies for at in (row.wrote, row.answered)], [row.wrote for row in said]
    return {name: times for name, times in (("reply_times", both), ("said_times", alone)) if any(at is not None for at in times)}


# ---------- readers ----------

def telegram_text(message):
    """The words of a Telegram message: plain text is a string, text with links or bold is a list of parts. A forwarded
    message is someone else's words, so it counts as a message without words."""
    if message.get("forwarded_from") or message.get("forwarded_from_id"):
        return ""
    said = message.get("text")
    if isinstance(said, list):
        said = "".join(part if isinstance(part, str) else str(part.get("text") or "") if isinstance(part, dict) else "" for part in said)
    if said and isinstance(said, str):
        return said
    poll, todo = (one if isinstance(one, dict) else {} for one in (message.get("poll"), message.get("todo_list")))
    answers = poll.get("answers") or todo.get("answers") or []
    return asked_in_poll(str(poll.get("question") or todo.get("title") or ""), [str(one.get("text") or "") for one in answers if isinstance(one, dict)])


def asked_in_poll(what, answers):
    """A poll or a list of things to do, in one line: "Where do we eat? Thai, Soup", "For the trip: tent, stove"."""
    every = ", ".join(answer for answer in answers if answer)
    return f"{what}{'' if what.strip()[-1] in '?!.:…' else ':'} {every}" if what.strip() and every else what or every


def writer(chat, n):
    """Who wrote a message in a group, by name. Someone who isn't in my contacts is "Someone": a number says nothing to me."""
    name = chat.called.get(chat.who[n], chat.who[n])
    return name if real_name(name) else "Someone"


def told_chat(life, what, chat, each=False):
    """One chat, put together from all its copies: its messages are counted, and my replies in it kept. `each`: the service
    counts messages, not chats."""
    person = chat.name()[0] or chat.unnamed or "deleted account"
    if chat.kind == "group":
        person += " (group)"
    elif chat.kind == "channel":
        person = None  # channels and public groups: only my own messages count
    number = str(chat.key[1] if isinstance(chat.key, tuple) else chat.key)  # Telegram's goes with my account's
    if person and real_name(chat.name()[0]) and re.fullmatch(r"-?[0-9]+", number):
        life.chats[(what, number)] = person if life.chats.get((what, number), person) == person else None  # two accounts of mine, two names
    if chat.kind != "channel" and chat.name()[0]:
        end = " (group)" if chat.kind == "group" else ""
        for _, was, _ in chat.names:
            if real_name(was) and was + end != person:  # a name two chats had, that are two people now, leads to neither (None)
                life.renamed[was + end] = person if life.renamed.get(was + end, person) == person else None
    mine, order = chat.called_by(life.me), chat.order()
    for n in order:
        life.message(chat.day[n], person, mine[chat.who[n]])
        life.hold(what, chat.day[n], (person,) if person else ())
    # a chat of two people that doesn't say which one is me: each line is its writer's, and none is a reply of mine
    unknown = chat.kind == "one" and len(mine) > 1 and not any(mine.values())
    if chat.kind == "one" and not unknown:
        life.conversation(person, [(chat.day[n], mine[chat.who[n]], chat.said[n], chat.at[n], chat.minute[n]) for n in order])
    elif chat.kind != "channel":
        life.in_group(person, [(chat.day[n], "" if mine[chat.who[n]] else writer(chat, n), chat.said[n], chat.at[n], chat.minute[n]) for n in order])
    life.read[what] += len(order) if each else 1


TELEGRAM_KINDS = {"personal_chat": "one", "private_group": "group", "private_supergroup": "group"}


def me_in(chat):
    """Who I am in a chat with one person that was exported by itself: it has their number, so the other one who writes is me."""
    who = list(dict.fromkeys(str(message["from_id"]) for message in chat.get("messages", []) if message.get("from_id")))
    them = f"user{chat.get('id')}"
    if TELEGRAM_KINDS.get(chat.get("type")) != "one" or len(who) != 2 or them not in who:
        return None
    return next(one for one in who if one != them)


def telegram(life, data):
    info = data.get("personal_information") or {}
    owner = f"user{info['user_id']}" if info.get("user_id") else None
    if info.get("first_name"):
        life.me.add(f"{info.get('first_name', '')} {info.get('last_name', '')}".strip().casefold())
    chats = [*data["chats"]["list"], *((data.get("left_chats") or {}).get("list") or [])] if isinstance(data.get("chats"), dict) else [data]  # the groups I left stand apart
    if not owner and not life.me:  # the one who writes in every chat is the owner
        senders = Counter()
        for chat in chats:
            senders.update(list(dict.fromkeys(message.get("from_id") for message in chat.get("messages", []) if message.get("from_id"))))
        owner = senders.most_common(1)[0][0] if senders and len(chats) > 1 else None
    if not owner and len(chats) == 1:
        owner = me_in(chats[0])
    store = life.copies.chats("Telegram chats", lambda chat: told_chat(life, "Telegram chats", chat))
    found, made = [], 0
    for chat in chats:
        kind = TELEGRAM_KINDS.get(chat.get("type"), "channel")
        rows, called = [], {}
        for message in chat.get("messages", []):
            day = day_of(message.get("date"))
            if message.get("type") != "message" or not day:
                continue
            who = str(message.get("from_id") or message.get("from") or "")
            if kind == "channel" and who != owner and (message.get("from") or "").casefold() not in life.me:
                continue
            called.setdefault(who, message.get("from") or "")
            at = clock(message.get("date_unixtime") or message.get("date"))
            rows.append((at, day, who, chat_text(telegram_text(message)), message.get("id"), minute_of(message.get("date"))))
            made = max(made, at or 0)
        found.append((kind, chat, rows, called))
    for kind, chat, rows, called in found:
        name = chat.get("name")
        number = str(chat.get("id") or name or "")
        key = telegram_chat(store, owner, number, called) if number else None
        store.add(key, name, rows, kind, mine=[owner] if owner else [], called=called, made=made, look=False)


def telegram_chat(store, owner, number, called):
    """How the store knows this chat. The same friend writes to two accounts of mine: those are two chats. A chat exported
    by itself doesn't say whose account it is, so there it goes by who writes in it."""
    if owner and (owner, number) not in store.keys:
        return (None, number) if (None, number) in store.keys and owner in store.keys[(None, number)].who else (owner, number)
    if not owner:
        return next((key for key in store.keys if key[1] == number and key[0] in called), (None, number))
    return (owner, number)


# The start of a line that starts a message or a notice: its day, a word before the hour, the hour and the minute. Most
# regions write "12/24/26, 9:14 PM", "[24.12.2026, 21:14:33]" or "2027/2/3 09:05".
WHATSAPP_STAMP = re.compile(r"^\u200e?\[?(\d{1,4}[./-]\d{1,2}[./-]\d{1,4}),?\s+()(\d{1,2}):(\d{2})")
# The others, tried only on a file with no message like the ones above, or hardly any: "24.12.2026 21.14" in Denmark and
# Indonesia, "24.12.2026 klo 21.14" in Finland, "2026. 12. 24. 21:14" in Hungary, "2026. 12. 24. 오후 9:14" in Korea,
# "2026/12/24 晚上9:14" in Taiwan, "24.12.26 г., 21:14 ч." in Bulgaria, "2026-12-24 21 h 14" in Quebec, and with the digits of
# Arabic, Marathi or Bengali, which are made plain before, and the marks of direction that go with them.
WHATSAPP_STAMP_THERE = re.compile(r"^[\u200e\u200f]*\[?(\d{1,4}[\u200e\u200f]?[./-] ?\d{1,2}[\u200e\u200f]?[./-] ?\d{1,4})"
                                  r"[.,\u060c]{0,2}\s+(?:([^\s\d:]{1,4})\s*)?(\d{1,2})(?:[.:]|\s?h\s?)(\d{2})")
# "21:14, 24/12/2026", as Vietnam writes it: the hour comes first
HOUR_FIRST = re.compile(r"^([\u200e\u200f]*\[?)(\d{1,2}:\d{2}(?::\d{2})?(?:\s?(?:[AaPp]\.?\s?[Mm]\.?|SA|CH))?)(,?\s+)(\d{1,4}[./-]\d{1,2}[./-]\d{2,4})(?=\]|\s[-\u2013]\s)")
# what follows: the seconds, the half of the day in whatever language, and the sign before the name, "]" on an iPhone and " - "
# on Android. The iPhones of years ago had only a colon after the seconds. A line without such a sign, "12/24/26, 9:14
# swimming", goes on with the message before it.
WHATSAPP_SIGN = re.compile(r"^(?::\d{2}\s*([AaPp][Mm])?:\s|(?:[.:]\d{2}|\s?min\s?\d{1,2}\s?s)?\s*([AaPp]\.?\s?[Mm]\.?|[^\s\d:\[\]\u2013-][^\d:\[\]]{0,13}?(?=\]|\s[-\u2013]\s))?"
                           r"\s*(?:\]|[-\u2013]\s)\s*)")
# who wrote it; a name can have a colon, as in "Zoe :)"
WHATSAPP_WHO = re.compile(r"^((?:[^:]|:(?!\s|\Z)){1,100}?):(?:\s|\Z)")
# "Omar changed the group name from “Hike” to “Hike: June”": the colon stands inside a name that began before it
HALF_A_QUOTE = re.compile(r"^(?:\S+\s+){3,}(?:\"[^\"]*|“[^”]*|«[^»]*|„[^“”]*)\Z")  # three words before it: Hugo "Huge Lind is a name
# the later half of the day in Korean, Chinese, Japanese, Arabic, Greek, Turkish, Vietnamese and Albanian, and the earlier one
LATER_HALF = re.compile(r"^(?:오후|下午|晚上|傍晚|中午|午後|\u0645|μ|ÖS|CH\Z|e pas|[Pp]\.?\s?[Mm])")
EARLIER_HALF = re.compile(r"^(?:오전|上午|早上|清晨|凌晨|午前|\u0635|π|ÖÖ|SA\Z|e para|[Aa]\.?\s?[Mm])")
ZEROS = (0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0x1040)  # the first digit of the alphabets phones write a date in
PLAIN_DIGITS = {zero + n: str(n) for zero in ZEROS for n in range(10)}
# a message without words: a picture left out of the export ("<Media omitted>", "image omitted", "<attached: …>"), a deleted
# one, a call. On an iPhone all that WhatsApp says itself starts with an invisible sign, with another one in Arabic, Hebrew
# and Urdu
WHATSAPP_ITSELF = re.compile(r"^[\u202a-\u202e]*[\u200e\u200f]")
WHATSAPP_NO_WORDS = re.compile(r"^<[^<>]*>$|^null$|^(?:image|video|audio|sticker|gif|document|contact card) omitted$"
                               r"|^(?:this message was deleted|you deleted this message|данное сообщение удалено|вы удалили данное сообщение"
                               r"|(?:se eliminó|eliminaste) este mensaje|diese nachricht wurde gelöscht|du hast diese nachricht gelöscht"
                               r"|ce message a été supprimé|vous avez supprimé ce message|(?:esta )?mensagem (?:foi )?apagada|(?:você )?apagou esta mensagem"
                               r"|questo messaggio è stato eliminato|hai eliminato questo messaggio|dit bericht is verwijderd|je hebt dit bericht verwijderd|це повідомлення видалено|ви видалили це повідомлення)\.?$",
                               re.IGNORECASE)
# what it puts behind somebody's words: "<This message was edited>" in the phone's language, and the file that came with
# them, "look <attached: 00000012-PHOTO-2026-03-04.jpg>", each after such a sign on an iPhone
WHATSAPP_BEHIND = re.compile(r"\s*(?:[\u200e\u200f]<[^<>\n]+>|<(?:This message was edited|Se editó este mensaje\.?|Diese Nachricht wurde bearbeitet\.?|Ce message a été modifié\.?"
                             r"|Mensagem editada|Questo messaggio è stato modificato\.?|Dit bericht is bewerkt\.?|Сообщение изменено)>)\s*$")
# on Android a file's name stands first, "IMG-20260304-WA0003.jpg (file attached)", or "<Media omitted>" for it, and what was
# written to it below
WHATSAPP_FILE = re.compile(r"^[\u200e\u200f]?(?:(?:IMG|VID|PTT|AUD|STK|DOC)-[0-9]{8}-WA[0-9]{4,}\.\w+ \([^()\n]+\)\s*|<[^<>\n]{0,40}(?:omit|omis|ausgeschlossen|omess|ocult|медиафайл|weggelaten|pomini|edilmedi|пропущ|udelad|utel[aä]m|לא נכלל|استبعاد)[^<>\n]{0,40}>[ \t]*\n\s*)", re.IGNORECASE)
# a poll, its words in the phone's language and in capitals: "POLL:", the question below it, and "OPTION: Soup (3 votes)" for
# each answer, two or more. "Eggs: large (6 pieces)" is a line of somebody's list.
WHATSAPP_POLL = re.compile(r"^\u200e?([^\n:0-9]{2,24}):[ \t]*\n(\S[^\n]*)(\n\u200e?([^\n:0-9]{2,24}): [^\n]*\([0-9]+ [^()\n]+\)[ \t]*(?:\n\u200e?\4: [^\n]*\([0-9]+ [^()\n]+\)[ \t]*)+)\s*\Z")


def whatsapp_words(text, iphone):
    """What somebody wrote, without what WhatsApp adds to it."""
    poll = WHATSAPP_POLL.match(text)
    if poll and not any(sign.islower() for sign in poll[1] + poll[4]):
        return asked_in_poll(poll[2], [one.partition(": ")[2].strip() for one in poll[3].split("\n")])
    if iphone and WHATSAPP_ITSELF.match(text.strip()):
        return ""
    said = re.sub("^[\u200e\u200f]+", "", WHATSAPP_FILE.sub("", text))
    return "" if WHATSAPP_NO_WORDS.search(said.strip()) else WHATSAPP_BEHIND.sub("", said)


def whatsapp_line(line, there):
    """What a line starts: None when it goes on with the message before it, "a notice" when nobody wrote it, else its day in
    three parts, the hour, the minute, "p", "a" or "" for the half of the day, who wrote it, what, "[" on an iPhone,
    and all that stood before what was said. `there`: read the way the other regions write it."""
    read = HOUR_FIRST.sub(r"\1\4\3\2", line.translate(PLAIN_DIGITS)) if there else line  # as long as it was, so what follows stands where it stood
    stamp = (WHATSAPP_STAMP_THERE if there else WHATSAPP_STAMP).match(read)
    sign = stamp and WHATSAPP_SIGN.match(read[stamp.end():])
    if not sign:
        return None
    start = stamp.end() + sign.end()
    who = WHATSAPP_WHO.match(read[start:])
    if not who or HALF_A_QUOTE.search(who[1]):
        return "a notice"
    half = sign[1] or sign[2] or stamp[2] or ""
    return [*re.split(r"[\u200e\u200f]?[./-] ?", stamp[1]), stamp[3], stamp[4], "p" if LATER_HALF.match(half) else "a" if EARLIER_HALF.match(half) else "",
            who[1], line[start + who.end():], "[" if "[" in stamp[0] else "", line[:start + who.end()]]


def whatsapp_lines(text):
    """(day, sender) for every message line."""
    return [(day, sender) for day, sender, *_ in whatsapp_messages(text)]


DAY_BACK = 2 * 86400  # seconds: a clock set anew, and a flight around the world, are less
COPIED = 20           # lines: more than that are no copy


def whatsapp_messages(text):
    """(day, sender, text, at) for every message, `at` its time in seconds (clock). The date order (day first or month
    first) is worked out from the file itself. A message can run over several lines; a notice ("Pat changed the
    subject") belongs to no one."""
    rows = []
    lines = text.splitlines()
    read = [whatsapp_line(line, False) for line in lines]
    usual = sum(isinstance(row, list) for row in read)
    if usual * 5 < len(lines) or not usual:
        there = [whatsapp_line(line, True) for line in lines]
        if usual * 5 < sum(isinstance(row, list) for row in there):  # a few lines can be copied from a chat of another phone
            read = there
    # on an iPhone every line begins with a bracket, on Android none: the few that are otherwise were copied into a message
    starting = [row for row in read if isinstance(row, list)]
    brackets = "[" if sum(row[8] == "[" for row in starting) * 2 > len(starting) else ""
    for line, row in zip(lines, read):
        if isinstance(row, list) and (row[8] == brackets or not rows):
            rows.append(row)
        elif rows and row != "a notice":
            rows[-1][7] += "\n" + line
    if not rows:
        return []
    month_first = any(row[5] for row in rows) and not any(int(row[0]) > 12 for row in rows)
    if any(int(row[1]) > 12 for row in rows):
        month_first = True
    if any(int(row[0]) > 12 and len(row[0]) <= 2 for row in rows):
        month_first = False
    # no number over 12, as in a short chat: a chat runs forward in time, and often only one way of reading it does
    short = [row for row in rows if len(row[0]) <= 2]
    if not any(int(row[0]) > 12 or int(row[1]) > 12 for row in short):
        def back(at):  # how often it goes back in time when the month is the number at `at`
            days = [(int(row[2]), int(row[at]), int(row[1 - at])) for row in short]
            return sum(b < a for a, b in zip(days, days[1:]))
        if back(0) != back(1):
            month_first = back(0) < back(1)

    def jumps(year, month, day):
        days = [(int(row[year]), int(row[month]), int(row[day])) for row in short]
        return sum(b < a for a, b in zip(days, days[1:]))
    # "26/2/3" is a year first, as the Basques write it: read any other way, the chat jumps back and forth in time
    year_first = (len(short) > 1 and all(len(row[2]) <= 2 and int(row[0]) >= 9 and int(row[1]) <= 12 and int(row[2]) <= 31 for row in short)
                  and (any(len(row[2]) == 1 for row in short) or jumps(0, 1, 2) < (jumps(2, 0, 1) if month_first else jumps(2, 1, 0))))
    out, whole = [], []  # whole: each as it stands in the file
    for a, b, year, hour, minute, half, sender, said, phone, before in rows:
        if len(a) == 4:  # 2021-03-14 style
            year, month, day = a, b, year
        elif year_first:
            year, month, day = "20" + a.zfill(2), b, year
        else:
            month, day = (a, b) if month_first else (b, a)
            year = ("20" + year) if len(year) == 2 else year
        year = int(year) - 543 if int(year) > 2400 else int(year)  # an iPhone in Thailand counts the years its own way
        if year < 2009:  # before WhatsApp: a calendar I don't know, as in Iran
            continue
        hour = int(hour) % 12 + (12 if half == "p" else 0) if half else int(hour)  # 12 AM is 0, 12 PM is 12
        try:
            when = datetime(year, int(month), int(day))
        except ValueError:
            continue
        out.append((when.strftime("%Y-%m-%d"), sender.strip(), whatsapp_words(said, phone == "["),
                    (when.toordinal() - 719163) * 86400 + hour * 3600 + int(minute) * 60))
        whole.append(before + said)
    return with_copied(out, whole)


def with_copied(rows, whole):
    """A file runs forward in time. A few lines from days before, with the time going on after them, were copied out of another
    chat into the message above: they are that person's words, and nobody else writes here."""
    out, last, i = [], float("-inf"), 0
    while i < len(rows):
        until = i
        while until < len(rows) and until - i <= COPIED and rows[until][3] < last - DAY_BACK:
            until += 1
        if i < until < len(rows) and until - i <= COPIED:
            day, sender, said, at = out[-1]
            out[-1] = (day, sender, "\n".join(filter(None, [said, *whole[i:until]])), at)
            i = until
        out.append(rows[i])
        last = max(last, rows[i][3])
        i += 1
    return out


CHAT_NAME = [  # how WhatsApp names an exported chat in different languages; the name of the chat is what's left
    re.compile(r"(?i)^(?:whatsapp[ -]?chatt?|chat de whatsapp|conversa do whatsapp|discussion whatsapp|chat whatsapp|czat whatsapp|"
               r"чат whatsapp)\s*(?:with|con|com|mit|avec|met|med|z|с контактом|с|з|-)\s+(.+)$"),
    re.compile(r"(?i)^whatsapp chat\s*-\s*(.+)$"),
    re.compile(r"(?i)^(.+?)\s+ile whatsapp sohbeti$"),
]


TWICE = re.compile(r"\s*\(\d{1,2}\)$")  # what a browser or a phone adds to a file it already has: "WhatsApp Chat with Leo (1).txt"


def whatsapp_chat_name(name):
    """The chat's name from its file, or None. iPhone exports (_chat.txt) carry it on their folder, or on the zip they came
    in ("WhatsApp Chat - Sam.zip")."""
    for text in (Path(name).stem, re.sub(r"(?i)\.zip$", "", TWICE.sub("", Path(name).parent.name))):
        for pattern in CHAT_NAME:
            match = pattern.match(TWICE.sub("", text.strip()))
            if match:
                return match.group(1).strip()
    return None


def name_inside(name, rows):
    """The chat's name as the people in it are called. Files on an iPhone calls the second copy of a chat "WhatsApp Chat - Zoe
    Park 2.zip": when Zoe Park writes in it and nobody called Zoe Park 2 does, it is Zoe's."""
    plain = re.sub(r" \d{1,2}$", "", name) if name else name
    writers = {row[1] for row in rows}
    return plain if plain != name and plain in writers and name not in writers else name


def nobody_wrote(text):
    """Whether nobody has written in a chat yet: its file is empty, or has only notices ("Messages are encrypted")."""
    lines = [whatsapp_line(line, False) or whatsapp_line(line, True) for line in text.splitlines() if line.strip()]
    return not lines or ("a notice" in lines and not any(isinstance(line, list) for line in lines))


def whatsapp_chats(life):
    return life.copies.chats("WhatsApp chats", lambda chat: told_whatsapp(life, chat), step=60)


def told_whatsapp(life, chat):
    mine = chat.called_by(life.me)
    others = [who for who, _ in Counter(chat.who).most_common() if not mine[who]]
    if chat.kind is None:  # more than one other person writes: a group, not a person
        chat.kind = "group" if len(others) >= (2 if life.me else 3) else "one"
    if others and others[0] != THEM:
        chat.unnamed = others[0]
    told_chat(life, "WhatsApp chats", chat)


def whatsapp(life, files):
    """All WhatsApp chats together: whoever writes in most of them is me (unless --me said so). They can be copies of each
    other, or of the chats in an iPhone's WhatsApp database."""
    chats = whatsapp_chats(life)
    for name, text in files:
        rows = whatsapp_messages(text)
        if rows:
            chat = chats.add(None, name_inside(whatsapp_chat_name(name), rows), [(at, day, sender, chat_text(said), None, int(at // 60) % 1440) for day, sender, said, at in rows])
            chat.unnamed = chat.unnamed or Path(name).stem
        elif not nobody_wrote(text):
            life.skipped["WhatsApp chats with dates Selfkeeper can't read"] += 1
    find_me_by_title(life.me, chats)
    find_me(life.me, [chats])


def visit_to(life, day, name, town, spot, start):
    """One visit, known by the minute it began: Google may have learned a better name for the place since."""
    at = instant(start)
    if not life.copies.fresh("visits", f"{day} {name}" if at is None else at // 60):
        return 0
    life.visits[day[:7]][name] += 1
    life.locate(day, town, spot=spot)
    life.hold("location history files", day)
    return 1


def location_history(life, data):
    found = 0
    for item in data.get("timelineObjects", []):  # Takeout's Semantic Location History
        visit = item.get("placeVisit")
        if not visit:
            continue
        place = visit.get("location", {})
        duration = visit.get("duration", {})
        start = duration.get("startTimestamp") or duration.get("startTimestampMs")
        lat, lon = (place.get("latitudeE7") or 0) / 1e7, (place.get("longitudeE7") or 0) / 1e7
        day = day_that_was(start, lon if lat or lon else None)  # Google says when it was in London, and where I was
        town = place_name(lat, lon)
        name = place.get("name") or town
        if day and name:
            found += visit_to(life, day, name, town, places.spot_of(town, lat, lon), start)
    for segment in data.get("semanticSegments", []):  # the newer Timeline export from the phone
        visit = segment.get("visit")
        day = day_of(segment.get("startTime"))
        latlng = ((visit or {}).get("topCandidate", {}).get("placeLocation", {}) or {}).get("latLng", "")
        numbers = re.findall(r"-?\d+(?:\.\d+)?", latlng)
        if day and len(numbers) == 2:
            lat, lon = float(numbers[0]), float(numbers[1])
            name = place_name(lat, lon)
            if name:
                found += visit_to(life, day, name, name, places.spot_of(name, lat, lon), segment.get("startTime"))
    if found:
        life.read["location history files"] += 1
    return found


def written(life, kind, what, service=None):
    """Writes down something of mine that waited until all its copies were read: its day first, then the rest. `service`:
    where it is from, when `what` doesn't say."""
    def put(value):
        getattr(life, kind)[value[0][:7]].append(value)
        life.read[what] += 1
        life.hold(service or what, value[0])
    return put


def posted(life, rows):
    """Posts from one file: (id, (day, where, text), words, version)."""
    life.copies.things("posts", rows, lambda value: written(life, "posts", f"{value[1]} posts")(value))


def commented(life, rows):
    """Comments from one file: (id, (day, where, text), words, version)."""
    life.copies.things("comments", rows, lambda value: written(life, "comments", "comments I wrote", f"{value[1].partition(',')[0]} comments")(value))


def latest(items, stamp):
    """The last time in a file: how new this copy is."""
    return max((instant(stamp(item)) or 0 for item in items if isinstance(item, dict)), default=0)


def under_pictures(post):
    """What I wrote under the pictures of a Facebook post without words of its own, each text once."""
    parts = [part for one in post.get("attachments") or [] if isinstance(one, dict) for part in one.get("data") or [] if isinstance(part, dict)]
    words = [readable(str((part.get("media") or {}).get("description") or "")).strip() for part in parts]
    return list(dict.fromkeys(filter(None, words)))


def facebook_posts(life, items):
    rows, made = [], latest(items, lambda item: item.get("timestamp"))
    for item in items:
        day = day_of(item.get("timestamp"))
        texts = [readable(part["post"]) for part in item.get("data", []) if isinstance(part, dict) and part.get("post")] or under_pictures(item)
        if day and texts:
            rows.append((f"Facebook {item.get('timestamp')}", (day, "Facebook", " ".join(texts)), " ".join(texts), made))
    posted(life, rows)


def instagram_posts(life, items):
    rows = []
    for item in items:
        media = item.get("media") or []
        stamp = item.get("creation_timestamp") or (media[0].get("creation_timestamp") if media else None)
        day = day_of(stamp)
        caption = readable(item.get("title") or (media[0].get("title") if media else "") or "")
        if day:
            rows.append((f"Instagram {stamp}", (day, "Instagram", caption or "(a post without a caption)"), caption, instant(stamp)))
    made = max((row[3] for row in rows), default=0)
    posted(life, [(*row[:3], made) for row in rows])


# what Meta writes in place of a picture or a reaction: not anyone's words
META_NO_WORDS = re.compile(r"^(?:.{0,80} (?:sent an attachment|отправил(?:а|\(-?а\))? вложение|hat einen Anhang gesendet|envió un archivo adjunto|a envoyé une pièce jointe"
                           r"|ha inviato un allegato|enviou um anexo|heeft een bijlage (?:gestuurd|verzonden)|wysłał(?:a|\(a\))? załącznik)\.?"
                           r"|(?:Reacted|(?=.*[\u2600-\u27bf\U0001f000-\U0001faff])\S+) .{0,32} (?:to your message|на ваше сообщение|a tu mensaje|à votre message"
                           r"|al tuo messaggio|à sua mensagem|auf deine Nachricht) ?"
                           r"|(?:Liked a message|Понравилось сообщение|Нравится сообщение|Le gustó un mensaje|A aimé un message|Curtiu uma mensagem|Gefällt eine Nachricht))$")


def sent_this(message, said):
    """"Ann Lee sent an attachment." in whatever language, beside what was sent: a short sentence that begins with the name of
    who sent it."""
    by = readable(message.get("sender_name") or "")
    return bool(by) and said.startswith(by + " ") and len(said) <= len(by) + 50 and any(kind in message for kind in ("share", "photos", "videos", "audio_files", "files", "gifs", "sticker"))


THREAD = re.compile(r"_(\d+)$")


def encrypted_thread(data):
    """A chat from Facebook's second file, messages.zip, as the others are written, or the same chat when it is one of the
    others. Facebook has the encrypted Messenger chats there with other names for the same things: the people by their names
    alone, and the chat's name with a number after it that says nothing outside that file."""
    if "threadName" not in data:
        return data
    messages = [{"sender_name": m.get("senderName") or "", "timestamp_ms": m.get("timestamp"), "content": m.get("text")}
                for m in data["messages"] if isinstance(m, dict) and not m.get("isUnsent")]
    people = [{"name": one} if isinstance(one, str) else one for one in data.get("participants") or []]
    return {"participants": people, "title": THREAD.sub("", str(data["threadName"] or "")), "messages": messages, "encrypted": True}


def meta_threads(life, threads):
    """Messenger and Instagram chats (message_1.json in each chat's folder; a long chat goes on in message_2.json). Whoever
    is in every chat is me. A chat's folder ends in its number, which stays the same in every copy. An encrypted chat, from
    Facebook's second file, has no such number, so it finds the older part of the chat by its name."""
    stores = []
    for name, data in threads:
        data = encrypted_thread(data)
        where = "Instagram chats" if "instagram" in name.lower() else "Messenger chats"
        people = [readable(p.get("name", "")) for p in data.get("participants", [])]
        folder = str(data.get("thread_path") or "").rstrip("/").split("/")[-1] or Path(name).parent.name
        number = THREAD.search(folder) or THREAD.search(Path(name).parent.name)
        rows = []
        for message in data.get("messages", []):
            day = day_of(message.get("timestamp_ms"))
            if day:
                said = readable(message.get("content") or "") if isinstance(message.get("content"), str) else ""
                rows.append((clock(message.get("timestamp_ms")), day, readable(message.get("sender_name", "")), "" if META_NO_WORDS.search(said) or sent_this(message, said) else chat_text(said), None, minute_of(message.get("timestamp_ms"))))
        rows.sort(key=lambda row: row[0])  # Meta lists the newest message first
        if "encrypted" in data and rows:
            life.encrypted = max(life.encrypted, rows[-1][1])
        store = life.copies.chats(where, lambda chat, where=where: told_thread(life, where, chat))
        if store not in stores:
            stores.append(store)
        key = None if "encrypted" in data else number.group(1) if number else str(Path(name).parent)
        store.add(key, readable(data.get("title") or "") or ", ".join(people), rows, people=people)
    find_me(life.me, stores, lambda chat: chat.name()[1])


ENCRYPTED_SINCE = "2023-12-01"
STILL = 60  # days: a chat whose last message is this close to the end of the copy goes to its end
SECOND_FILE = "Messenger chats that may go on in Facebook's second file, the one with encrypted chats"


def goes_on(life):
    """The people whose Messenger chats stop in Facebook's download without having stopped. It encrypts chats with one person
    since December 2023, most since the spring of 2024, and leaves them out; groups go on in it. So a chat that stops after
    that day, two months or more before the last thing Facebook has of me, may go on in its second file. With that file
    here, only the chats that went on to its end, when the rest is from a later day: a newer copy of one, and not of the
    other."""
    chats = life.held.get("Messenger chats")
    if not chats:
        return []
    end = max([chats["last"], *(life.held[what]["last"] for what in ("Facebook posts", "Facebook comments") if what in life.held)])
    before = lambda day: str(date.fromisoformat(day) - timedelta(days=STILL))  # noqa: E731
    if life.encrypted and life.encrypted >= before(end):
        return []
    since = max(ENCRYPTED_SINCE, before(life.encrypted)) if life.encrypted else ENCRYPTED_SINCE
    return [person for person, (last, _) in chats["people"].items() if not person.endswith(" (group)") and since <= last < before(end)]


def told_thread(life, where, chat):
    title, people = chat.name()
    others = [person for person in people if person.casefold() not in life.me]
    chat.kind = "one" if len(people) == 2 and others else "group"
    if chat.kind == "one" or not title or title == ", ".join(people):
        chat.names = [(0, others[0] if chat.kind == "one" else ", ".join(others[:3]), people)]
    told_chat(life, where, chat)


def twitter(life, text):
    """X/Twitter archive (data/tweets.js). Retweets are other people's words, so they're left out."""
    items = json.loads(text[text.index("=") + 1:])
    rows = []
    for item in items:
        tweet = item.get("tweet", item)
        words = tweet.get("full_text") or tweet.get("text") or ""
        try:
            made = datetime.strptime(tweet.get("created_at", ""), "%a %b %d %H:%M:%S %z %Y")
            day = made.strftime("%Y-%m-%d") if made.utcoffset() else day_of_moment(made.timestamp())
        except ValueError:
            continue
        number = f"X {tweet.get('id_str') or tweet.get('id') or tweet.get('created_at')}"
        if words.startswith("RT @"):
            life.read["retweets left out"] += life.copies.fresh("retweets", number)
            continue
        rows.append((number, (day, "X", html.unescape(words)), words, 0))
    posted(life, rows)


EVENT_START = re.compile(r"^DTSTART[^:\n]*:(\d{8}[^\n]*)", re.M)
EVENT_START_ZONE = re.compile(r"^DTSTART[^:\n]*;TZID=\"?([^\":;\n]+)", re.M)
EVENT_OFF = re.compile(r"^STATUS[^:\n]*:CANCELLED\s*$", re.M)
EVENT_RULE = re.compile(r"^RRULE[^:\n]*:(.*)$", re.M)
EVENT_NOT = re.compile(r"^EXDATE[^:\n]*:(.*)$", re.M)
EVENT_ALSO = re.compile(r"^RDATE[^:\n]*:(.*)$", re.M)
EVENT_WRITTEN = re.compile(r"^(?:LAST-MODIFIED|DTSTAMP|CREATED)[^:\n]*:(.*)$", re.M)
CALENDAR_TIME = re.compile(r"(\d{4})(\d{2})(\d{2})(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?")
EVENT_TITLE = re.compile(r"^SUMMARY[^:\n]*:(.*)$", re.M)
EVENT_ID = re.compile(r"^UID[^:\n]*:(.*)$", re.M)
EVENT_ONE = re.compile(r"^RECURRENCE-ID[^:\n]*:(.*)$", re.M)  # one date of a repeating event that was changed
EVENT_ZONE = re.compile(r"^X-WR-TIMEZONE[^:\n]*:(.*)$", re.M)  # the zone of the whole calendar
EVENT_EDITED = re.compile(r"^(?:LAST-MODIFIED|DTSTAMP)[^:\n]*:(.*)$", re.M)


def calendar_time(value, zone):
    """A time of a calendar file, "20240503T193000Z", as the day and the hour where the event is: a time of London ("Z") in `zone`,
    any other as it is written. The hour is "" for a whole day; None when the calendar has no such day."""
    at = CALENDAR_TIME.match(value.strip())
    day = at and true_day(f"{at.group(1)}-{at.group(2)}-{at.group(3)}")
    if not day:
        return None
    hour, minute, second, london = at.group(4, 5, 6, 7)
    if hour is None or int(hour) > 23 or int(minute) > 59:
        return day, ""
    return (london and (zone or BY_THIS_CLOCK) and clock_there(f"{day}T{hour}:{minute}:{second or '00'}Z", zone)) or (day, f"{hour}:{minute}")


def calendar_events(life, text):
    """A calendar file. An event has its hour, and one that repeats all its days, up to the day this copy was made: a class I go to
    every week may have ended the week after."""
    text = re.sub(r"\n[ \t]", "", re.sub(r"\r+\n", "\n", text))  # long lines are folded in .ics files
    zone = EVENT_ZONE.search(text)  # Google writes a party at 8 PM in Chicago as 2 AM of the next day in London
    zone = zone.group(1).strip() if zone else ""
    blocks = re.findall(r"BEGIN:VEVENT(.*?)END:VEVENT", text, re.S)
    made, changed = "", defaultdict(list)  # when the copy was made, in Google's; the number of a repeating event → its times that were moved or called off
    for block in blocks:
        made = max([made] + [when.strip() for when in EVENT_WRITTEN.findall(block)])
        number, one = EVENT_ID.search(block), EVENT_ONE.search(block)
        if number and one:
            changed[number.group(1).strip()].append(one.group(1))
    until = calendar_time(made, zone)
    rows = []
    for block in blocks:
        start, summary = EVENT_START.search(block), EVENT_TITLE.search(block)
        there = start and calendar_time(start.group(1), zone)
        if not there or EVENT_OFF.search(block):
            continue
        day, time = there
        title = re.sub(r"\\([,;\\])", r"\1", summary.group(1).strip()).replace("\\n", " ") if summary else "(no title)"
        number, one = EVENT_ID.search(block), EVENT_ONE.search(block)
        number = number and number.group(1).strip()
        days = []
        if until and not one:
            own = EVENT_START_ZONE.search(block)
            own = own.group(1) if own else zone  # the zone of the event itself
            left = {there[0] for value in ",".join(EVENT_NOT.findall(block) + changed.get(number, [])).split(",") if (there := calendar_time(value, own))}
            named = [there[0] for value in ",".join(EVENT_ALSO.findall(block)).split(",") if (there := calendar_time(value, own))]
            for rule in EVENT_RULE.findall(block):
                ends = re.search(r"UNTIL=([^;]+)", rule, re.I)
                named += repeat_days(rule, day, time, until[0], ends and calendar_time(ends.group(1), own))
            days = sorted({one for one in named if day < one <= until[0]} - left)
        known = f"{number} {one.group(1).strip() if one else ''}" if number is not None else f"{start.group(1).strip()} {title}"
        rows.append((known, (day, title) + ((time,) if time or days else ()) + ((" ".join(days),) if days else ()), title,
                     max((edited.strip() for edited in EVENT_EDITED.findall(block)), default="")))
    # an event that moved keeps its title, one that was renamed keeps its day: with neither, the number is no proof
    put = written(life, "calendar", "calendar events")

    def on_its_days(value):
        put(value)
        if len(value) > 3:  # a weekly class goes on after its first day
            card = life.held["calendar events"]
            card["last"] = max(card["last"], value[3][-10:])
    life.copies.things("calendar", rows, on_its_days, lambda was, now: was[0] == now[0] or was[1] == now[1])


def spotify(life, items):
    """Both of Spotify's files: the "extended" one, and "account data" with the last year only, which gives the time to the
    minute. A song is known by the minute it ended and how long it played, so a year that is in both counts once."""
    for item in items:
        artist = item.get("master_metadata_album_artist_name") or item.get("artistName")
        ended, played = item.get("ts") or item.get("endTime") or "", item.get("ms_played") or item.get("msPlayed") or 0
        day = day_of(item.get("ts") or (f"{ended}Z" if re.fullmatch(r"[\d-]{10} \d{2}:\d{2}", ended) else ended[:10]))  # Spotify writes both in London's time
        at = instant(ended)
        minutes = played / 60000
        if artist and day and minutes >= 0.5 and life.copies.fresh("songs", f"{ended if at is None else at // 60} {played}"):
            life.music[day[:7]][artist] += minutes
            life.read["songs played (Spotify)"] += 1
            life.hold("songs played (Spotify)", day)


VIDEO = re.compile(r"[?&]v=([\w-]+)")


SEARCH_LINK = re.compile(r"https?://(?:www\.|m\.)?(?:google\.[a-z.]+/search|youtube\.com/results)\?(?:[^#]*&)?(?:q|search_query)=([^&#]+)")
WATCH_LINK = re.compile(r"youtube\.com/watch\?")
IS_GEMINI = re.compile("gemini", re.I)


def searched_in(title, link):
    """What I searched for, out of the link: Google writes "Searched for" in the language of my account, the link has only
    my words."""
    found = SEARCH_LINK.match(link)
    if not found:
        return None
    try:
        words = " ".join(urllib.parse.unquote_plus(found.group(1), errors="strict").split())
    except UnicodeDecodeError:
        return None
    said = " ".join(title.split()).casefold()
    return words if words and said != words.casefold() and words.casefold() in said else None


def words_around(titles, end=False):
    """The words most of these titles begin with, or end with: "Vous avez regardé" in "Vous avez regardé Alps by train".
    "" when there are none, as in a language without spaces."""
    rows = [title.split()[::-1] if end else title.split() for title in titles]
    kept, n = rows, 0
    while n < 3:
        counts = Counter(row[n] for row in kept if len(row) > n + 1)
        word, count = counts.most_common(1)[0] if counts else ("", 0)
        if count < len(rows) * (0.8 if n else 0.6):
            break
        kept, n = [row for row in kept if len(row) > n and row[n] == word], n + 1
    words = kept[0][:n]
    return " ".join(words[::-1] if end else words)


def watched_in(items):
    """What a video was called, out of a title of a file in another language that says it was watched: most of a history says
    so, in the same words. None for any other title."""
    titles = [str(item.get("title") or "") for item in items if not item.get("details") and item.get("subtitles") and WATCH_LINK.search(str(item.get("titleUrl") or ""))]
    if len(titles) < 4:
        return lambda title: title
    first, last = words_around(titles), words_around(titles, True)

    def called(title):
        said = " ".join(title.split())
        if first:
            return said[len(first) + 1:] if said.startswith(first + " ") else None
        return said if not last else said[:-len(last) - 1] if said.endswith(" " + last) else None
    return called


def youtube(life, items):
    """Google's "My Activity" files from Takeout: videos watched on YouTube, and what was searched for. One download can
    have the same video twice, in YouTube's own history and in My Activity: it is known by the second and the video."""
    if any(IS_GEMINI.search(str(item.get("header") or "")) for item in items):
        return gemini_chats(life, items)
    # a file in English says "Searched for" and "Watched", and any other has the same links
    english = any(re.match(r"(?:Searched for|Watched|Visited|Viewed) ", str(item.get("title") or "")) for item in items)
    watched = None if english else watched_in(items)
    for item in items:
        title = str(item.get("title", ""))
        if watched:
            link = str(item.get("titleUrl") or "")
            words = searched_in(title, link)
            if words:
                title = f"Searched for {words}"
            elif WATCH_LINK.search(link) and watched(title):
                title = f"Watched {watched(title)}"
        at = instant(item.get("time"))
        second = item.get("time") if at is None else at
        if title.startswith("Searched for ") and not item.get("details"):
            day = day_of(item.get("time"))
            words = " ".join(title[len("Searched for "):].split())
            if day and life.copies.fresh("searches", f"{second} {words}"):
                life.searches[day[:7]][words[:120]] += 1
                life.read["searches"] += 1
                life.hold("searches", day)
            continue
        if item.get("details") or not item.get("subtitles") or not title.startswith("Watched"):
            continue  # ads, removed videos, pages visited
        day = day_of(item.get("time"))
        video = VIDEO.search(str(item.get("titleUrl") or ""))
        if day and life.copies.fresh("videos", f"{second} {video.group(1) if video else title}"):
            life.watched[day[:7]][item["subtitles"][0].get("name", "YouTube")] += 1
            life.read["YouTube videos watched"] += 1
            life.hold("YouTube videos watched", day)
            called = " ".join(title[len("Watched "):].split())
            if called and not called.startswith(("http:", "https:")):
                life.videos[day[:7]].append(called[:120])


EPISODE = re.compile(r"\s*\(Episode \d+\)$")


SLASHED = re.compile(r"\d{1,2}/\d{1,2}/\d{2,4}")


def day_first(dates):
    """Whether a list of dates with slashes says the day first ("25/12/2023"), as in most of the world: a number over 12
    tells, and when none does, the newest-first order of the list does. Month first when nothing tells."""
    parts = [[int(part) for part in date.split("/")] for date in dates]
    over = [sum(one[at] > 12 for one in parts) for at in (0, 1)]
    if over[0] != over[1]:
        return over[0] > over[1]
    def steps_back(month, date):  # how often the list goes back up, read this way
        days = [(one[2], one[month], one[date]) for one in parts]
        return min(sum(a < b for a, b in zip(days, days[1:])), sum(a > b for a, b in zip(days, days[1:])))
    return steps_back(1, 0) < steps_back(0, 1)


def netflix(life, text):
    """Both of Netflix's files: the list on its website (a day for each title), and the copy I can ask for (the time, and
    whose profile it was). What is in both counts once, a day apart at most."""
    def put(full, day):
        life.watched[day[:7]][full.split(":")[0].strip()] += 1  # "Dark: Season 1: Secrets" is Dark
        life.read["Netflix titles watched"] += 1
        life.hold("Netflix titles watched", day)
    days = life.copies.near_days("netflix", put)
    table = list(csv.DictReader(io.StringIO(text)))
    first = day_first([date for date in ((row.get("Date") or "").strip() for row in table) if SLASHED.fullmatch(date)])
    for row in table:
        full = EPISODE.sub("", (row.get("Title") or "").strip())
        started = (row.get("Start Time") or "").strip()
        stamp = started or (row.get("Date") or "").strip()
        day = None
        if re.match(r"\d{4}-\d{2}-\d{2}", stamp):
            day = stamp[:10]
        elif re.fullmatch(r"\d{4}/\d{1,2}/\d{1,2}", stamp):  # year/month/day, as in Japan
            year, month, date = stamp.split("/")
            day = f"{year}-{int(month):02d}-{int(date):02d}"
        elif SLASHED.fullmatch(stamp):  # the website's file: month/day/year in the US, day/month/year in most countries
            month, date, year = stamp.split("/")
            if first:
                month, date = date, month
            day = f"{('20' + year) if len(year) == 2 else year}-{int(month):02d}-{int(date):02d}"
        elif re.fullmatch(r"\d{1,2}([.-])\d{1,2}\1\d{2,4}", stamp):  # day.month.year or day-month-year in many countries
            date, month, year = re.split(r"[.-]", stamp)
            day = f"{('20' + year) if len(year) == 2 else year}-{int(month):02d}-{int(date):02d}"
        if not full.split(":")[0].strip() or not day or not true_day(day):
            continue
        if not started:
            if life.copies.fresh("netflix days", f"{day} {full}"):
                days.rows.append((full, day))
        elif life.copies.fresh("netflix times", f"{started} {row.get('Profile Name') or ''} {full}"):
            days.timed[(full, day)] += 1
            put(full, day)


def goodreads(life, text):
    for row in csv.DictReader(io.StringIO(text)):
        stamp = (row.get("Date Read") or "").strip().replace("/", "-")
        if re.match(r"\d{4}-\d{2}-\d{2}", stamp) and true_day(stamp[:10]) and row.get("Title"):
            new = life.copies.fresh("books", f"{stamp[:10]} {(row.get('Book Id') or row['Title']).strip().casefold()}")
            if not life.copies.fresh("titles", f"{stamp[:10]} {row['Title'].strip().casefold()}") or not new:  # StoryGraph may have it too
                continue
            life.hold("books read", stamp[:10])
            life.books[stamp[:7]].append((stamp[:10], row["Title"].strip(), (row.get("Author") or "").strip()))
            life.read["books read"] += 1
        elif row.get("Title") and (row.get("Exclusive Shelf") or "").strip() == "read":  # read, but Goodreads doesn't know when
            undated_book(life, row["Title"].strip(), (row.get("Author") or "").strip())


def undated_book(life, title, author):
    """A book I read, no one knows when: once, however many files name it."""
    if (title, author) not in life.undated_books:
        life.undated_books.append((title, author))
        life.read["books read without a date"] += 1


STORYGRAPH = "books read (StoryGraph)"


def storygraph(life, text):
    """StoryGraph's list of my books. "Dates Read" has each time I read it ("2023/05/01-2023/05/14, 2024/01/02")."""
    for row in csv.DictReader(io.StringIO(text)):
        title, author = (row.get("Title") or "").strip(), (row.get("Authors") or "").strip()
        if not title or (row.get("Read Status") or "").strip() != "read":
            continue
        times = [time.split("-")[-1] for time in (row.get("Dates Read") or "").split(",")]
        days = [day for day in map(stamp_day, [*times, row.get("Last Date Read")]) if day]
        if not days:
            undated_book(life, title, author)
        for day in dict.fromkeys(days):
            if life.copies.fresh("titles", f"{day} {title.casefold()}"):
                life.books[day[:7]].append((day, title, author))
                life.read[STORYGRAPH] += 1
                life.hold(STORYGRAPH, day)


def letterboxd(life, text):
    """Letterboxd: the diary of films I saw, and in another file what I wrote about them."""
    what, said = "films in my Letterboxd diary", []
    for row in csv.DictReader(io.StringIO(text)):
        name = (row.get("Name") or "").strip()
        day = stamp_day(row.get("Watched Date")) or stamp_day(row.get("Date"))
        if not name or not day:
            continue
        link = (row.get("Letterboxd URI") or "").strip() or name
        if row.get("Review") is not None:
            words = " ".join(html.unescape(re.sub(r"<[^>]*>", "", re.sub(r"(?i)<(?:br|/?p)[^>]*>", " ", row["Review"]))).split())
            if words:
                said.append((f"Letterboxd {link}", (day, f"Letterboxd, on {name}", words), words, 0))
        elif life.copies.fresh("films", f"{day} {link}"):
            life.watched[day[:7]][name] += 1
            life.read[what] += 1
            life.hold(what, day)
    commented(life, said)


def dated_after_all(life):
    """A book one file knows the day of is not undated because another file doesn't: it leaves the list. Run once every file
    has been read, so the order they came in never matters (readers.ts: datedAfterAll)."""
    dated = defaultdict(set)
    for books in life.books.values():
        for _, title, author in books:
            dated[title.casefold()].add((author or "").casefold())
    left = [(title, author) for title, author in life.undated_books
            if not (title.casefold() in dated and (not author or "" in dated[title.casefold()] or author.casefold() in dated[title.casefold()]))]
    if len(left) == len(life.undated_books):
        return
    life.undated_books = left
    if left:
        life.read["books read without a date"] = len(left)
    else:
        del life.read["books read without a date"]


def linkedin_positions(life, text):
    def month_of(value):
        value = (value or "").strip()
        for pattern in ("%b %Y", "%Y"):
            try:
                return datetime.strptime(value, pattern).strftime("%Y-%m")
            except ValueError:
                continue
        return None
    def put(value):
        company, title, started, finished = value
        if started and company:
            life.work[started].append((started, f"Started as {title} at {company}" if title else f"Started at {company}"))
        if finished and company:
            life.work[finished].append((finished, f"Left {company}"))
        life.read["LinkedIn positions"] += 1
        for month in (started, finished):
            if month:
                life.hold("LinkedIn positions", month)
    rows = []
    for row in csv.DictReader(io.StringIO(text)):
        company, title = (row.get("Company Name") or "").strip(), (row.get("Title") or "").strip()
        started, finished = month_of(row.get("Started On")), month_of(row.get("Finished On"))
        if started or finished:  # a job I had in June and left by December is one job
            rows.append((f"{company} {started or title}", (company, title, started or "", finished or ""), finished or "", 0))
    life.copies.things("work", rows, put)


KEEP_LONG = 2000  # how long a note is kept, in characters


def in_one_line(lines):
    """The lines of a note as one, a comma where a line ended without a mark."""
    out = ""
    for line in (" ".join(line.split()) for line in lines):
        if line:
            out = f"{out}{' ' if out[-1] in '.,;:!?…' else ', '}{line}" if out else line
    return out


def keep_note(life, data):
    if data.get("isTrashed"):
        return
    day = day_of(int(data.get("createdTimestampUsec", 0)) // 1000 or None)
    # the whole note: the recipe, the size and the dose are in its body, and not in its title
    title = " ".join((data.get("title") or "").split())
    body = in_one_line([item.get("text") or "" for item in data["listContent"]] if data.get("listContent") else (data.get("textContent") or "").split("\n"))
    text = (f"{title}{'' if title[-1] in '.!?:' else ':'} {body}" if title and body else title or body)[:KEEP_LONG].strip()
    if day and text:
        life.copies.things("kept", [(str(data["createdTimestampUsec"]), (day, text), text, int(data.get("userEditedTimestampUsec") or 0))], written(life, "kept", "Keep notes"))


def texted(life):
    """Texts: from an Android phone, an iPhone and a Mac, which can hold the same ones after I changed phones."""
    return life.copies.chats("text messages", lambda chat: told_chat(life, "text messages", chat, each=True), step=1)


def text_messages(life, data):
    """Android text messages saved by the "SMS Backup & Restore" app. Numbers never reach the page."""
    import xml.etree.ElementTree as ElementTree
    chats = {}  # the other side's number → their name, and (time, day, who, text, no number of its own)
    groups = {}  # the same for texts to several people, by all their numbers
    called = {}  # a number → who it is, for texts among several

    def chat_of(address, name):
        number = handle_key(address) or address or name
        if name:
            called[number] = name
        chat = chats.setdefault(number, [name, []])
        chat[0] = chat[0] or name
        return chat

    # 1 came to me and 2 went out; 4 to 6 are mine too, on their way or not gone through; 3 I never sent
    by_me = {"2", "4", "5", "6"}
    words, sender, pictures = [], "", []  # of the text with parts being read ("mms"): its words come before its own end
    for _, element in ElementTree.iterparse(io.BytesIO(data)):
        if element.tag == "part" and element.get("ct") == "text/plain":
            words.append(element.get("text") or "")
        elif element.tag == "addr" and element.get("type") == "137":
            sender = sender or element.get("address") or ""
        elif element.tag in ("sms", "mms"):
            day = day_of(element.get("date"))
            name, address = element.get("contact_name") or "", element.get("address") or ""
            name = name if name != "(Unknown)" else ""
            if "3" in (element.get("type"), element.get("msg_box")):
                pass
            elif day and element.tag == "sms":
                chat_of(address, name)[1].append((clock(element.get("date")), day, ME if element.get("type") in by_me else THEM, chat_text(element.get("body")), None, minute_of(element.get("date"))))
            elif day:  # a picture with words, a long text, one to several people; the plain ones come before them, so a chat begins as they do
                pictures.append((address, name, clock(element.get("date")), day, element.get("msg_box") in by_me, sender, " ".join(words), minute_of(element.get("date"))))
            words, sender = [], ""
        element.clear()
    for address, name, at, day, mine, sender, said, minute in pictures:
        numbers = address.split("~")
        if len(numbers) < 2:
            chat, by = chat_of(address, name), THEM
        else:
            chat, by = groups.setdefault("group " + " ".join(sorted(handle_key(one) or one for one in numbers)), [name, []]), handle_key(sender) or sender
        chat[1].append((at, day, ME if mine else by, chat_text(said), None, minute))
    for some, kind, unnamed in ((chats, "one", "an unknown number"), (groups, "group", "people without a name")):
        for key, (name, rows) in some.items():
            rows.sort(key=lambda row: row[0])
            texted(life).add(key, name, rows, kind, look=False, called=called if kind == "group" else None).unnamed = unnamed


# ---------- iPhone and Mac databases (copied out of an iPhone backup by iphone.py, or from a Mac) ----------

APPLE_EPOCH = 978307200  # Apple's clocks count from Jan 1, 2001


@contextmanager
def database_file(name, read):
    """A path SQLite can open: the file itself, or a temporary copy of it when it's inside a zip."""
    if Path(name).is_file():
        yield Path(name)
        return
    with tempfile.NamedTemporaryFile(suffix=".sqlite", delete=False) as copy:
        copy.write(read())
    try:
        yield Path(copy.name)
    finally:
        Path(copy.name).unlink(missing_ok=True)


@contextmanager
def opened_database(path):
    """Read-only, and "immutable": SQLite leaves no journal files next to the original and never changes it."""
    connection = sqlite3.connect(Path(path).resolve().as_uri() + "?immutable=1", uri=True)
    try:
        yield connection
    finally:
        connection.close()


def tables_of(connection):
    return {row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type = 'table'")}


def columns_of(connection, table):
    return {row[1] for row in connection.execute(f"PRAGMA table_info({table})")}


def apple_day(value):
    """A day from Apple's clock: seconds since 2001 (WhatsApp, older iPhones) or nanoseconds (Messages since iOS 11)."""
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if number > 1e11:
        number /= 1e9
    if number <= 0:
        return None
    try:
        return day_of_moment(number + APPLE_EPOCH)
    except (ValueError, OverflowError, OSError):
        return None


def phone_key(text):
    """The last 9 digits, so "+1 (555) 010-2345", "5550102345" and "15550102345@s.whatsapp.net" are the same person."""
    digits = re.sub(r"\D", "", text or "")
    return digits[-9:] if len(digits) >= 7 else None


def handle_key(handle):
    handle = (handle or "").strip()
    return handle.casefold() if "@" in handle else phone_key(handle)


def unknown(handle):
    """Someone not in my contacts. Numbers and addresses never reach the page."""
    return "an unknown address" if "@" in (handle or "") else "an unknown number"


def apple_contacts(path, found):
    """Names for numbers and addresses: an iPhone's contacts (AddressBook.sqlitedb) or a Mac's (AddressBook-v22.abcddb)."""
    with opened_database(path) as connection:
        tables = tables_of(connection)
        if {"ABPerson", "ABMultiValue"} <= tables:  # property 3 is a phone number, 4 an email address
            rows = connection.execute("SELECT p.First, p.Last, p.Organization, v.value FROM ABPerson p "
                                      "JOIN ABMultiValue v ON v.record_id = p.ROWID WHERE v.property IN (3, 4)").fetchall()
        elif {"ZABCDRECORD", "ZABCDPHONENUMBER", "ZABCDEMAILADDRESS"} <= tables:
            rows = connection.execute(
                "SELECT r.ZFIRSTNAME, r.ZLASTNAME, r.ZORGANIZATION, p.ZFULLNUMBER FROM ZABCDRECORD r JOIN ZABCDPHONENUMBER p ON p.ZOWNER = r.Z_PK "
                "UNION ALL SELECT r.ZFIRSTNAME, r.ZLASTNAME, r.ZORGANIZATION, e.ZADDRESS FROM ZABCDRECORD r "
                "JOIN ZABCDEMAILADDRESS e ON e.ZOWNER = r.Z_PK").fetchall()
        else:
            return
    for first, last, organization, value in rows:
        name = " ".join(str(part).strip() for part in (first, last) if part and str(part).strip()) or str(organization or "").strip()
        key = handle_key(str(value or ""))
        if name and key:
            found.setdefault(key, name)


def apple_messages(life, path, contacts, seen):
    """Messages and texts from an iPhone (sms.db) or a Mac (chat.db): who I wrote with, and when. Reactions ("Loved …")
    and group notices aren't messages. A message already read from another copy (an older backup) counts once."""
    with opened_database(path) as connection:
        tables = tables_of(connection)
        if not {"message", "handle"} <= tables:
            return
        name_of = lambda handle: contacts.get(handle_key(handle)) or unknown(handle)  # noqa: E731
        chats = {}
        if {"chat", "chat_message_join"} <= tables:
            members = defaultdict(list)
            if "chat_handle_join" in tables:
                for chat, handle in connection.execute("SELECT j.chat_id, h.id FROM chat_handle_join j JOIN handle h ON h.ROWID = j.handle_id"):
                    members[chat].append(handle)
            style = "style" if "style" in columns_of(connection, "chat") else "NULL"
            for chat, identifier, title, kind in connection.execute(f"SELECT ROWID, chat_identifier, display_name, {style} FROM chat"):
                people = members.get(chat, [])
                if kind == 43 or (kind is None and len(people) > 1):  # 43 is a group, 45 one person
                    known = [contacts[handle_key(handle)] for handle in people if contacts.get(handle_key(handle))]
                    named = (title or "").strip() or (", ".join(known[:3]) + (f" and {len(known) - 3} more" if len(known) > 3 else ""))
                    chats[chat] = (identifier or chat, named or "a group chat", "group")
                else:
                    handle = identifier or (people[0] if people else "")
                    chats[chat] = (handle_key(handle) or handle, name_of(handle), "one")
        columns = columns_of(connection, "message")
        rules = ["m.item_type = 0"] if "item_type" in columns else []
        if "associated_message_type" in columns:
            rules.append("(m.associated_message_type IS NULL OR m.associated_message_type = 0)")
        chat = "(SELECT chat_id FROM chat_message_join WHERE message_id = m.ROWID LIMIT 1)" if chats else "NULL"
        guid = "m.guid" if "guid" in columns else "NULL"
        words = "m.text" if "text" in columns else "NULL"
        query = (f"SELECT m.date, m.is_from_me, h.id, {chat}, {guid}, {words} FROM message m LEFT JOIN handle h ON h.ROWID = m.handle_id"
                 + (" WHERE " + " AND ".join(rules) if rules else ""))
        talks = {}  # a chat → its name, and (time, day, who, text, no number of its own)
        for stamp, mine, handle, chat_id, message_id, said in connection.execute(query):
            day = apple_day(stamp)
            if not day or (message_id and ("imessage", message_id) in seen):
                continue
            if message_id:
                seen.add(("imessage", message_id))
            key, person, kind = chats.get(chat_id) or (handle_key(handle) or handle, name_of(handle), "one") if handle or chat_id in chats else ("", None, "channel")
            talks.setdefault((kind, key), (person, []))[1].append((apple_clock(stamp), day, ME if mine else THEM, chat_text(said), None, minute_of_moment(apple_clock(stamp))))
        for (kind, key), (person, rows) in talks.items():
            rows.sort(key=lambda row: row[0])
            unnamed = person if (person or "").startswith("an unknown ") else "an unknown number"
            texted(life).add(key if kind == "one" else (kind, key), None if unnamed == person else person, rows, kind, look=False).unnamed = unnamed


def apple_calls(life, path, contacts, seen):
    """Calls from an iPhone or a Mac (CallHistory.storedata): who called whom, and for how long. Only with people in my
    contacts: the numbers of everyone else are left out, and never reach the page. The phone doesn't say whether a call I
    made was answered, so one with no length is only "Called Mom". A call in two copies counts once."""
    with opened_database(path) as connection:
        if "ZCALLRECORD" not in tables_of(connection):
            return
        for stamp, seconds, address, mine in connection.execute("SELECT ZDATE, ZDURATION, ZADDRESS, ZORIGINATED FROM ZCALLRECORD ORDER BY ZDATE"):
            address = address.decode("utf-8", "replace") if isinstance(address, bytes) else str(address or "")
            day, person = apple_day(stamp), contacts.get(handle_key(address))
            if not day or not person or ("call", int(stamp), person) in seen:
                continue
            seen.add(("call", int(stamp), person))
            minutes = round((seconds or 0) / 60)
            long = f", {minutes // 60} h {minutes % 60} min" if minutes >= 60 else f", {minutes} min" if minutes else ", under a minute" if seconds else ""
            text = f"Called {person}{long}" if mine else f"{person} called{long}" if seconds else f"Missed a call from {person}"
            life.did[day[:7]].append((day, "call", text))
            life.read["calls"] += 1
            life.hold("calls", day, [person])


def apple_whatsapp(life, path, contacts, seen):
    """WhatsApp on an iPhone (ChatStorage.sqlite from a backup): every chat at once, not one export per chat. Status
    updates, broadcast lists and channels aren't conversations. Exports of the same chats can lie next to it."""
    with opened_database(path) as connection:
        if not {"ZWAMESSAGE", "ZWACHATSESSION"} <= tables_of(connection):
            return
        sessions, jids = {}, {}
        for key, jid, partner in connection.execute("SELECT Z_PK, ZCONTACTJID, ZPARTNERNAME FROM ZWACHATSESSION"):
            jid, partner = jid or "", (partner or "").strip()
            if not jid or jid.endswith(("@broadcast", "@newsletter")):
                continue
            jids[key] = jid
            if jid.endswith("@g.us"):
                sessions[key] = (partner or "a group chat", "group")
            elif partner and re.search(r"[^\d\s+()\-.~]", partner):  # a name, not just a number
                sessions[key] = (partner, "one")
            else:
                sessions[key] = (contacts.get(phone_key(jid.split("@")[0])), "one")
        columns = columns_of(connection, "ZWAMESSAGE")
        notices = " AND (ZMESSAGETYPE IS NULL OR ZMESSAGETYPE <> 6)" if "ZMESSAGETYPE" in columns else ""  # 6: "Anna joined"
        stanza = "ZSTANZAID" if "ZSTANZAID" in columns else "NULL"
        words = "ZTEXT" if "ZTEXT" in columns else "NULL"
        talks = defaultdict(list)
        for stamp, mine, session, message_id, said in connection.execute(
                f"SELECT ZMESSAGEDATE, ZISFROMME, ZCHATSESSION, {stanza}, {words} FROM ZWAMESSAGE WHERE ZCHATSESSION IS NOT NULL{notices}"):
            day = apple_day(stamp)
            if session not in sessions or not day or (message_id and ("whatsapp", jids[session], message_id) in seen):
                continue
            if message_id:
                seen.add(("whatsapp", jids[session], message_id))
            talks[session].append((apple_clock(stamp), day, ME if mine else THEM, chat_text(said), None, minute_of_moment(apple_clock(stamp))))
        for session, rows in talks.items():
            rows.sort(key=lambda row: row[0])
            whatsapp_chats(life).add(jids[session], sessions[session][0], rows, sessions[session][1]).unnamed = "an unknown number"


def sent_mail(life, path):
    """Gmail from Google Takeout (an .mbox file). Only mail I sent: the people I wrote to, not newsletters."""
    import mailbox
    from email.utils import getaddresses, parsedate_to_datetime
    box = mailbox.mbox(path, create=False)
    try:
        for message in box:
            if "sent" not in (message.get("X-Gmail-Labels") or "").lower():
                continue
            try:
                day = parsedate_to_datetime(message["Date"]).strftime("%Y-%m-%d")
            except (TypeError, ValueError):
                continue
            to = [name.strip() or address for name, address in getaddresses(message.get_all("To", []) + message.get_all("Cc", []))]
            if not life.copies.fresh("mail", message.get("Message-ID") or f"{message['Date']} {', '.join(to)}"):
                continue
            for person in to:
                life.message(day, person, True)
            life.read["emails I sent"] += 1
            life.hold("emails I sent", day, to)
    finally:
        box.close()


def instagram_stories(life, items):
    rows, made = [], latest(items, lambda item: item.get("creation_timestamp"))
    for item in items:
        day = day_of(item.get("creation_timestamp"))
        if day:
            words = " ".join(readable(item.get("title") or "").split())
            rows.append((str(item["creation_timestamp"]), (day, words), words, made))
    life.copies.things("stories", rows, written(life, "stories", "Instagram stories"))


def instagram_comments(life, items):
    """Comments I wrote on Instagram posts and reels: string_map_data with Comment, Media Owner and Time."""
    rows = []
    for item in items:
        fields = item.get("string_map_data") or {}
        text = readable((fields.get("Comment") or {}).get("value") or "")
        stamp = (fields.get("Time") or {}).get("timestamp")
        day = day_of(stamp)
        owner = readable((fields.get("Media Owner") or {}).get("value") or "")
        if day and text.strip():
            words = " ".join(text.split())
            rows.append((f"Instagram {stamp} {words}", (day, f"Instagram{', on ' + owner if owner else ''}", words), words, 0))
    commented(life, rows)


def facebook_comments(life, items):
    """Comments I wrote on Facebook (comments_v2)."""
    rows, made = [], latest(items, lambda item: item.get("timestamp"))
    for item in items:
        day = day_of(item.get("timestamp"))
        texts = [readable((part.get("comment") or {}).get("comment") or "") for part in item.get("data", []) if isinstance(part, dict)]
        text = " ".join(" ".join(texts).split())
        if day and text:
            rows.append((f"Facebook {item['timestamp']}", (day, "Facebook", text), text, made))
    commented(life, rows)


def flo(life, data):
    """Flo's own data download: the day each period started."""
    for cycle in (data.get("operationalData") or {}).get("cycles") or []:
        day = day_of(str(cycle.get("period_start_date") or "")[:10])
        if day and life.copies.fresh("periods", day):
            life.periods[day[:7]].append(day)
            life.read["periods (Flo)"] += 1
            life.hold("periods (Flo)", day)


def ai_chats(life, items):
    """A ChatGPT export (conversations.json): when each conversation started and what it was called.
    If other people used the account, some of these are theirs."""
    rows = []
    for item in items:
        day = day_of(item.get("create_time"))
        if day:
            title = " ".join(str(item.get("title") or "(no title)").split())[:160]
            rows.append((str(item.get("conversation_id") or item.get("id") or item["create_time"]), (day, title), title, instant(item.get("update_time")) or 0))
    life.copies.things("asked", rows, written(life, "asked", "AI chats"))


def claude_chats(life, items):
    """A copy of my chats with Claude (conversations.json): when each began and what it was called, or what I asked first."""
    what, rows = "chats with Claude", []
    for item in items:
        day = day_of(item.get("created_at"))
        first = next((message for message in item.get("chat_messages") or [] if message.get("sender") == "human"), None)
        if day and first is not None:  # else opened, and nothing asked
            asked = " ".join(str(part.get("text") or "") for part in first.get("content") or [] if isinstance(part, dict)) or str(first.get("text") or "")
            title = " ".join(str(item.get("name") or "").split()) or " ".join(asked.split()) or "(no title)"
            rows.append((str(item.get("uuid") or item["created_at"]), (day, title[:160]), title, instant(item.get("updated_at")) or 0))
    life.copies.things(what, rows, written(life, "asked", what))


PAUSE = 1800  # seconds without a question to Gemini: the next one begins another chat
GEMINI = re.compile(r"gemini\.google\.com/(?:u/[0-9]+/)?app/([A-Za-z0-9_-]+)")


def gemini_chats(life, items):
    """What I asked Gemini, in Google's "My Activity": it lists every question. Those of one chat, or within half an hour of
    each other where the file names no chat, are one, called by its first question."""
    what, asked = "chats with Gemini", []
    # "Prompted" is said in the language of my account: the words most of the titles begin with
    titles = [str(item.get("title") or "") for item in items if IS_GEMINI.search(str(item.get("header") or ""))]
    lead = "Prompted" if len(titles) < 4 or any(title.startswith("Prompted ") for title in titles) else words_around(titles)
    for item in items:
        day, at, title = day_of(item.get("time")), instant(item.get("time")), " ".join(str(item.get("title") or "").split())
        if day and at is not None and lead and IS_GEMINI.search(str(item.get("header") or "")) and title.startswith(lead + " "):
            links = [item.get("titleUrl"), *(one.get("url") for one in item.get("details") or [] if isinstance(one, dict))]
            chat = next((found.group(1) for found in (GEMINI.search(str(url or "")) for url in links) if found), "")
            asked.append((at, day, title[len(lead) + 1:], chat))
    rows, known, last = [], set(), -math.inf
    for at, day, words, chat in sorted(asked, key=lambda one: one[0]):
        if chat not in known if chat else at - last > PAUSE:
            rows.append((chat or str(at), (day, words[:160]), words, 0))
        if chat:
            known.add(chat)
        else:
            last = at
    life.copies.things(what, rows, written(life, "asked", what))


# ---------- diaries ----------

def day_there(value, zone):
    """A day and its time zone, as an app writes them: "2024-06-15T03:20:00Z" and "America/Los_Angeles" are June 14. Without
    the zone, or on a computer that doesn't know it, this computer's own clock says which day it was."""
    at = instant(value)
    if at is None:
        return day_of(value)
    return (clock_there(value, zone) or (day_of(at),))[0]


def clock_there(value, zone):
    """The same with the hour, "19:30". None when the value has no time of its own."""
    at = instant(value)
    if at is None:
        return None
    try:
        there = datetime.fromtimestamp(at, zoneinfo.ZoneInfo(zone))
    except (ValueError, OSError, zoneinfo.ZoneInfoNotFoundError):  # Windows has no list of time zones of its own
        try:
            there = datetime.fromtimestamp(at)
        except (ValueError, OverflowError, OSError):
            return None
    return there.strftime("%Y-%m-%d"), there.strftime("%H:%M")


def plain(markdown):
    """What I wrote, out of Markdown: without its marks, pictures and empty lines."""
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", re.sub(r"!\[[^\]]*\]\([^)]*\)", "", markdown))
    lines = []
    for line in text.split("\n"):
        line = re.sub(r"(\*\*|__)(.+?)\1", r"\2", re.sub(r"^\s*(?:#{1,6}|>)\s+", "", line))
        lines.append(" ".join(re.sub(r"\\([\\`*_{}\[\]()#+\-.!>|~])", r"\1", line).split()))
    return "\n".join(line for line in lines if line)


def day_one(life, data):
    """Day One's copy: a file for each of my journals. Where I was when I wrote it is a visit to that place."""
    what, rows = "Day One entries", []
    for entry in data["entries"]:
        place = entry.get("location") or {}
        day = day_there(entry.get("creationDate"), str(entry.get("timeZone") or place.get("timeZoneName") or ""))
        if not day:
            continue
        words = plain(str(entry.get("text") or ""))
        lat, lon = place.get("latitude"), place.get("longitude")
        if isinstance(lat, (int, float)) and isinstance(lon, (int, float)):
            town = place_name(lat, lon)
            life.locate(day, town, spot=places.spot_of(town, lat, lon))
        if words:  # else a picture
            rows.append((str(entry.get("uuid") or entry["creationDate"]), (day, words), words, str(entry.get("modifiedDate") or "")))
    life.copies.things(what, rows, written(life, "diary", what))


def journey_entry(life, data):
    """An entry of the Journey app: a small file for each. An entry without a place has 0 and 0 there, or a number no place has."""
    what, stamp, said = "Journey entries", data["date_journal"], str(data.get("text") or "")
    day = day_there(stamp, str(data.get("timezone") or ""))
    if re.search(r"<\w+[^>]*>", said):
        said = html.unescape(re.sub(r"<[^>]*>", "", re.sub(r"(?i)<br\s*/?>|</(?:p|li|div|h[0-9])>", "\n", said)))
    words, lat, lon = plain(said), data.get("lat"), data.get("lon")
    if day and isinstance(lat, (int, float)) and isinstance(lon, (int, float)) and (lat or lon) and abs(lat) <= 90 and abs(lon) <= 180:
        town = place_name(lat, lon)
        life.locate(day, town, spot=places.spot_of(town, lat, lon))
    if day and words:
        life.copies.things(what, [(str(data.get("id") or stamp), (day, words), words, str(data.get("date_modified") or "").zfill(16))], written(life, "diary", what))


def journal_entry(life, name, page):
    """One entry of Apple's Journal, a page for each."""
    what, entry = "Journal entries", pages.journal_page(Path(name).name, page)
    if entry is None:
        raise ValueError("not a Journal entry")
    if entry[1]:  # else only pictures
        life.copies.things(what, [(Path(name).stem, entry, entry[1], 0)], written(life, "diary", what))


# ---------- more chats ----------

def snapchat(life, histories, friends):
    """Snapchat's chats (chat_history.json), with the names from friends.json: a chat goes by the other one's user name. Until
    2023 the file had two lists instead, what I got and what I sent, with an apostrophe written as on a web page. What says that
    a message was erased isn't a message."""
    what, called = "Snapchat chats", {}
    if not histories:
        return
    for lists in friends:
        for friend in (one for some in lists.values() if isinstance(some, list) for one in some if isinstance(one, dict)):
            user, name = str(friend.get("Username") or ""), " ".join(str(friend.get("Display Name") or "").split())
            if user and name:
                called.setdefault(user, name)
    store = life.copies.chats(what, lambda chat: told_chat(life, what, chat))
    for data in histories:
        chats = {}
        for key, messages in data.items():
            for message in messages if isinstance(messages, list) else []:
                stamp = message.get("Created(microseconds)") or message.get("Created")  # milliseconds, whatever its name says
                day, kind = day_of(stamp), str(message.get("Media Type") or "").upper()
                now = "IsSender" in message
                other = key if now else str(message.get("From") or message.get("To") or "")
                if not day or not other or kind.startswith("STATUS"):
                    continue
                mine = message["IsSender"] is True if now else key.startswith("Sent")
                chat = chats.setdefault(other, (" ".join(str(message.get("Conversation Title") or "").split()), []))
                words = message.get("Content") if message.get("Content") is not None else message.get("Text")
                words = words if now else html.unescape(str(words or ""))
                chat[1].append((clock(stamp), day, ME if mine else str(message.get("From") or other), chat_text(words) if kind == "TEXT" else "", None, minute_of(stamp)))
        for key, (title, rows) in chats.items():
            rows.sort(key=lambda row: row[0])  # the newest message comes first in the file
            others = [who for who in dict.fromkeys(row[2] for row in rows) if who != ME]
            group = bool(title) or len(others) > 1
            name = (title or ", ".join([called.get(who, who) for who in others][:3])) if group else called.get(key, key)
            store.add(key, name, rows, "group" if group else "one", called=called)


def signal_name(contact):
    """Signal's name for someone: the one in my contacts, which is what my other chats call them, else the one I gave them
    there, their own, or their number."""
    nickname = contact.get("nickname") if isinstance(contact.get("nickname"), dict) else {}
    full = lambda given, family: " ".join(f"{given or ''} {family or ''}".split())  # noqa: E731
    return (full(contact.get("systemGivenName"), contact.get("systemFamilyName")) or full(nickname.get("given"), nickname.get("family"))
            or full(contact.get("profileGivenName"), contact.get("profileFamilyName")) or (f"+{contact['e164']}" if contact.get("e164") else "") or str(contact.get("username") or ""))


# what in a line of Signal's is a message of somebody; the rest is Signal's own: a call, a new member, a message that was deleted
SIGNAL_SAID = {"standardMessage", "directStoryReplyMessage", "contactMessage", "stickerMessage", "viewOnceMessage", "poll", "giftBadge", "paymentNotification"}


def signal(life, content):
    """Signal's own export (main.jsonl): a line for each person, chat and message, first who, then the chats, then what was
    said. My notes to myself and Signal's news are no chat with anyone. A last line that was cut off is left out."""
    what, people, chats, ours = "Signal chats", {}, {}, False
    part = lambda data, *names: part(data.get(names[0]), *names[1:]) if names and isinstance(data, dict) else data if not names else None  # noqa: E731
    for line in content.split("\n"):
        if not line.strip():
            continue
        try:
            frame = json.loads(line)
        except ValueError:
            continue
        frame = frame if isinstance(frame, dict) else {}
        ours = ours or "backupTimeMs" in frame
        if not ours:
            break
        who, chat, item = (frame.get(name) if isinstance(frame.get(name), dict) else {} for name in ("recipient", "chat", "chatItem"))
        if who.get("id"):
            contact = who.get("contact")
            if isinstance(contact, dict):
                people[str(who["id"])] = (signal_name(contact), str(contact.get("aci") or contact.get("e164") or "") or None, False)
            elif isinstance(who.get("deletedContact"), dict):
                people[str(who["id"])] = ("", None, False)
            elif isinstance(who.get("group"), dict):
                people[str(who["id"])] = (" ".join(str(part(who, "group", "snapshot", "title", "title") or "").split()), None, True)
        elif chat.get("id"):
            if str(chat.get("recipientId")) in people:
                chats[str(chat["id"])] = (str(chat["recipientId"]), [])
        elif item.get("chatId"):
            into, day, mine = chats.get(str(item["chatId"])), day_of(item.get("dateSent")), "outgoing" in item
            if not into or not day or not (mine or "incoming" in item) or not SIGNAL_SAID & item.keys():
                continue
            said = part(item, "standardMessage", "text", "body")
            said = part(item, "directStoryReplyMessage", "textReply", "text", "body") if said is None else said
            author = ME if mine else people.get(str(item.get("authorId")), ("",))[0] or "deleted account"
            into[1].append((clock(item["dateSent"]), day, author, chat_text(str(said or "").replace("\ufffc", "")), None, minute_of(item["dateSent"])))  # the sign stands for a name
    if not ours:
        raise ValueError("not Signal's export")
    store = life.copies.chats(what, lambda chat: told_chat(life, what, chat))
    for person, rows in chats.values():
        name, key, group = people[person]
        if rows:
            store.add(key, name or None, sorted(rows, key=lambda row: row[0]), "group" if group else "one")


def key_letters(key):
    return re.sub(r"[^a-z0-9]", "", key.lower())


def under(data, name):
    """What stands under a name in TikTok's file, wherever it is: the parts were moved and renamed over the years ("Chat
    History" → "ChatHistory"), and one often stands inside another of the same name."""
    level = [data]
    for _ in range(5):
        following = []
        for part in level:
            for key, value in part.items() if isinstance(part, dict) else ():
                if key_letters(key) == name:
                    inside = under(value, name)
                    return inside if isinstance(inside, dict) else value
                following.append(value)
        level = following
    return None


def line_parts(line):
    """The parts of one of TikTok's lines, whether their names begin with a capital or not."""
    return {key_letters(key): "" if value is None else str(value) for key, value in line.items()} if isinstance(line, dict) else {}


WITH = re.compile(r"Chat History with (.+?):?")
# a video passed on, a picture or a GIF: a link in the file, and nobody's words
TIKTOK_LINK = re.compile(r"https://www\.tiktokv?\.com/\S+|\[https?://[^\]]+\]|^Camera_(?:Image|Video)/\S*")


def tiktok(life, data):
    """TikTok's copy of me, one file: my chats, what I searched for, my comments, and my videos with words of their own. What I
    watched has only links in it."""
    me = str(under(under(data, "profilemap"), "username") or "").casefold()
    chats, searched = "TikTok chats", "searches on TikTok"
    store = life.copies.chats(chats, lambda chat: told_chat(life, chats, chat))
    lines = lambda name, part=data: [line_parts(line) for line in under(part, name) or [] if isinstance(line, dict)]  # noqa: E731

    def talk(messages, other):
        rows = []
        for message in map(line_parts, messages if isinstance(messages, list) else []):
            day = day_of(message.get("date"))
            if day:
                by = message.get("from", "")
                mine = by.casefold() == me if me else other is not None and by.casefold() != other.casefold()
                rows.append((clock(message["date"]), day, ME if mine else other or by, chat_text(TIKTOK_LINK.sub("", message.get("content", ""))), None, minute_of(message["date"])))
        rows.sort(key=lambda row: row[0])
        others = [who for who in dict.fromkeys(row[2] for row in rows) if who != ME]
        if rows and (other or others):
            store.add(None, other or ", ".join(others[:3]), rows, "one" if other else "group")

    for key, messages in (under(data, "chathistory") or {}).items():
        if WITH.fullmatch(key):
            talk(messages, WITH.fullmatch(key).group(1))
    for messages in (under(data, "groupchat") or {}).values():
        talk(messages, None)  # the file doesn't say what a group is called
    for line in lines("searchlist"):
        day, words = day_of(line.get("date")), " ".join(line.get("searchterm", "").split())
        if day and words and life.copies.fresh(searched, f"{line['date']} {words}"):
            life.searches[day[:7]][words[:120]] += 1
            life.read[searched] += 1
            life.hold(searched, day)

    def said(name, part, where=data):
        found = ((day_of(line.get("date")), " ".join(line.get(part, "").split()), line) for line in lines(name, where))
        return [(f"TikTok {line['date']} {words}", (day, "TikTok", words), words, 0) for day, words, line in found if day and words and words != "N/A"]
    commented(life, said("commentslist", "comment"))
    posted(life, said("videolist", "title", under(data, "post")))


def stamp_day(value):
    """The day in "2024-03-05 08:10", "2024.03.05", "Mar 5, 2024, 8:10 AM" or "05.03.2024 08:10"."""
    value = (value or "").strip()
    found = re.match(r"(\d{4})[-./](\d{1,2})[-./](\d{1,2})", value)
    if found:
        year, month, day = map(int, found.groups())
    else:
        found = re.match(r"([A-Za-z]{3})[a-z]*\.? (\d{1,2}), (\d{4})", value)
        if found and found.group(1).title() in SHORT:
            year, month, day = int(found.group(3)), SHORT.index(found.group(1).title()) + 1, int(found.group(2))
        else:
            found = re.match(r"(\d{1,2})\.(\d{1,2})\.(\d{4})", value)
            if not found:
                return None
            day, month, year = map(int, found.groups())
    try:
        return datetime(year, month, day).strftime("%Y-%m-%d")
    except ValueError:
        return None


def time_tracker(life, text):
    """A time tracker's CSV (aTimeLogger and similar): Activity type, Duration, From. The totals at the end have no date."""
    for row in csv.DictReader(io.StringIO(text)):
        day = stamp_day(row.get("From"))
        parts = re.findall(r"\d+", row.get("Duration") or "")
        activity = (row.get("Activity type") or "").strip()
        if day and activity and len(parts) >= 2 and life.copies.fresh("hours", f"{activity} {row['From'].strip()}"):
            life.hours[day[:7]][activity] += int(parts[0]) + int(parts[1]) / 60 + (int(parts[2]) / 3600 if len(parts) > 2 else 0)
            life.read["time tracker entries"] += 1
            life.hold("time tracker entries", day)


def mood_diary(life, text):
    """A mood diary's CSV (Daylio, DailyBean and similar): a date, a mood, and sometimes a few words."""
    def put(value):
        day, mood, words = value
        life.moods[day[:7]].append((day, mood))
        if words:
            life.diary[day[:7]].append((day, words))
        life.read["mood diary days"] += 1
        life.hold("mood diary days", day)
    rows = []
    for row in csv.DictReader(io.StringIO(text)):
        row = {(key or "").strip().lower(): (value or "").strip() for key, value in row.items() if not isinstance(value, list)}
        day = stamp_day(row.get("full_date") or row.get("date"))
        if not day or not row.get("mood"):
            continue
        words = " ".join(part for part in (row.get("note_title"), row.get("note") or row.get("short_diary") or row.get("diary")) if part)
        rows.append((f"{row.get('full_date') or row.get('date')} {row.get('time') or ''}", (day, row["mood"], " ".join(words.split())), " ".join(words.split())))
    made = max((row[1][0] for row in rows), default="")
    app = life.copies.diary(text.split("\n", 1)[0].strip(), {when: value[1:] for when, value, _ in rows})
    life.copies.things("moods", [(f"{app} {when}", value, words, made) for when, value, words in rows], put,
                       close=lambda was, now: one_note(was[2], now[2]),  # other words at the same minute: both stay
                       blend=lambda was, now: (now[0], now[1], was[2]))  # the newer mood, and the note I had written


ASLEEP = {"HKCategoryValueSleepAnalysisAsleep", "HKCategoryValueSleepAnalysisAsleepCore", "HKCategoryValueSleepAnalysisAsleepDeep",
          "HKCategoryValueSleepAnalysisAsleepREM", "HKCategoryValueSleepAnalysisAsleepUnspecified"}
HEALTH_RECORD = re.compile(r"<Record\b([^>]*)>")
HEALTH_FIELD = re.compile(r'(\w+)="([^"]*)"')


def health_time(value):
    return datetime.strptime(value, "%Y-%m-%d %H:%M:%S %z")


def keep_most(life, kind, what, day, value):
    """One number per day: the largest, as two sources (a phone and a watch, or two apps) count the same steps or sleep, and
    so do two copies. The last day of a copy is rarely a whole one."""
    month = getattr(life, kind)[day[:7]]
    if day not in month:
        life.read[what] += 1
        life.hold(what, day)
    month[day] = max(month.get(day, 0), value)


def apple_health(life, text):
    """Apple Health's export.xml: steps per day and minutes asleep per night. Each source (iPhone, Watch, an app) is added
    up on its own, and the day keeps the largest, since sources count the same steps."""
    steps, sleep = defaultdict(float), defaultdict(int)
    for found in HEALTH_RECORD.finditer(text):
        field = dict(HEALTH_FIELD.findall(found.group(1)))
        kind, start, end, source = field.get("type"), field.get("startDate", ""), field.get("endDate", ""), field.get("sourceName", "")
        try:
            if kind == "HKQuantityTypeIdentifierStepCount" and start:
                steps[(start[:10], source)] += float(field.get("value", "0"))
            elif kind == "HKCategoryTypeIdentifierSleepAnalysis" and field.get("value") in ASLEEP and start and end:
                sleep[(end[:10], source)] += int((health_time(end) - health_time(start)).total_seconds())
        except ValueError:
            continue
    for (day, _), total in steps.items():
        keep_most(life, "steps", "days of steps", day, int(total))
    for (night, _), seconds in sleep.items():
        keep_most(life, "sleep", "nights of sleep", night, seconds // 60)


def daily_activity(life, text):
    """Google Fit's "Daily activity metrics.csv" (Takeout): steps per day."""
    for row in csv.DictReader(io.StringIO(text)):
        row = {(key or "").strip().lower(): (value or "").strip() for key, value in row.items()}
        day, count = row.get("date", ""), row.get("step count", "")
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", day) and count:
            try:
                keep_most(life, "steps", "days of steps", day, int(float(count)))
            except ValueError:
                continue


def my_events(life, text):
    rows = []
    for row in csv.DictReader(io.StringIO(text)):
        day = (row.get("date") or "").strip()
        if re.fullmatch(r"\d{4}(-\d{2}(-\d{2})?)?", day) and (row.get("title") or "").strip():
            # "1977" stays a year: it shows with the year, not under January
            title, note = row["title"].strip(), (row.get("note") or "").strip()
            rows.append((f"{day} {title}", (day, title, note), note, 0))
    life.copies.things("notes", rows, written(life, "notes", "notes of my own"))


def real_day(day):
    """The day if it can be a photo's date: cameras with an unset clock write "0000:00:00", and that isn't a year."""
    match = re.fullmatch(r"(\d{4})-(\d\d)-(\d\d)", day or "")
    if match and 1900 <= int(match.group(1)) <= datetime.now().year + 1 and 1 <= int(match.group(2)) <= 12 and 1 <= int(match.group(3)) <= 31:
        return day
    return None


CLOCK_DEFAULTS = {"1970-01-01", "1980-01-01", "2000-01-01"}  # the first day a camera's or phone's unset clock shows


def stored_day(day):
    """A date stored inside a photo or its .json: not real if it's a clock's starting day (214 photos of one 2008 camera
    all said Jan 1, 2000). Such a photo falls back to the year in its folder's name."""
    day = real_day(day)
    return None if day in CLOCK_DEFAULTS else day


def photo_info(name, data, sidecar):
    """(day, lat, lon) from Takeout's .json next to the photo, the photo's own data, or the date in its file name."""
    if sidecar:
        taken = (sidecar.get("photoTakenTime") or {}).get("timestamp")
        geo = sidecar.get("geoData") or {}
        lat, lon = geo.get("latitude"), geo.get("longitude")
        day = stored_day(day_that_was(taken, lon if lat or lon else None))
        if day:
            return day, lat, lon
    if Image is not None and data is not None:
        try:
            with warnings.catch_warnings(), Image.open(io.BytesIO(data)) as image:  # a damaged header is just "no date"
                warnings.simplefilter("ignore")
                exif = image.getexif()
                stamp = exif.get_ifd(0x8769).get(36867) or exif.get(306)
                gps = exif.get_ifd(0x8825)
                lat = lon = None
                if gps and 2 in gps and 4 in gps:
                    to_degrees = lambda parts: float(parts[0]) + float(parts[1]) / 60 + float(parts[2]) / 3600
                    lat = to_degrees(gps[2]) * (-1 if gps.get(1) == "S" else 1)
                    lon = to_degrees(gps[4]) * (-1 if gps.get(3) == "W" else 1)
                if stamp and re.match(r"\d{4}:\d{2}:\d{2}", str(stamp)) and stored_day(str(stamp)[:10].replace(":", "-")):
                    return str(stamp)[:10].replace(":", "-"), lat, lon
        except Exception:  # an unreadable picture still gets the date in its name
            pass
    base = Path(name).name
    match = re.search(r"@(\d\d)-(\d\d)-(\d{4})_\d\d-\d\d-\d\d", base)  # Telegram Desktop: photo_12@15-07-2023_12-02-58.jpg
    if match and real_day(f"{match.group(3)}-{match.group(2)}-{match.group(1)}"):
        return f"{match.group(3)}-{match.group(2)}-{match.group(1)}", None, None
    match = re.search(r"(?<!\d)((?:19|20)\d\d)[-_]?(0[1-9]|1[0-2])[-_]?(0[1-9]|[12]\d|3[01])(?!\d)", base)
    if match and real_day(f"{match.group(1)}-{match.group(2)}-{match.group(3)}"):
        return f"{match.group(1)}-{match.group(2)}-{match.group(3)}", None, None
    return None, None, None


def media_dates(data, found):
    """Instagram and Facebook date every picture in their JSON ({"uri": "media/posts/202101/1788….jpg", "creation_timestamp": …});
    a chat photo sits in a message with its own "timestamp_ms". Collect uri → day, so the pictures themselves get their dates."""
    stack = [(data, None)]
    while stack:
        item, inherited = stack.pop()
        if isinstance(item, dict):
            own = item.get("creation_timestamp") or item.get("timestamp_ms") or item.get("timestamp") or inherited
            uri = item.get("uri")
            if isinstance(uri, str) and Path(uri).suffix.lower() in PHOTO_TYPES and own:
                day = real_day(day_of(own))
                if day:
                    found.setdefault(uri.replace("\\", "/").lower().lstrip("./"), day)
            stack.extend((value, own) for value in item.values() if isinstance(value, (dict, list)))
        elif isinstance(item, list):
            stack.extend((value, inherited) for value in item if isinstance(value, (dict, list)))


def media_day(name, found):
    """The day an export's JSON gives this picture: its path ends with the JSON's uri ("…/media/posts/202101/1788….jpg")."""
    parts = name.replace("\\", "/").lower().split("/")
    for length in range(2, min(8, len(parts)) + 1):
        day = found.get("/".join(parts[-length:]))
        if day:
            return day
    return None


def tweet_media_day(name):
    """A picture from an X archive is named after its post ("1453…-AbC.jpg"), and a post number holds its time."""
    match = re.match(r"(\d{15,20})-", Path(name).name)
    if match and re.search(r"(?i)tweets?_media|direct_messages?(?:_group)?_media", name.replace("\\", "/")):
        stamp = ((int(match.group(1)) >> 22) + 1288834974657) / 1000
        return real_day(day_of_moment(stamp))
    return None


COUNTER = re.compile(r"(?i)^(?:img|dsc|dscn|dscf|pxl|pict|scan|photo|image|mvi|vid|p)[-_ ]?\d+")  # camera numbers, not years
DECADE = re.compile(r"(?i)(?:19|20)\d0(?:s|’s|'s|-?е|-?ые|-?х)\b")


def year_in_name(name):
    """The year a photo was taken, from its file name or the nearest folder that names one ("1985 dacha.jpg",
    "Albums/1977"). Camera numbers (IMG_2019) and decades ("1980s") don't count as years."""
    parts = Path(name.replace("\\", "/")).parts
    for index, part in enumerate(reversed(parts[-6:])):  # the nearest folder with a year: "2008/November/Promo/photo.jpg"
        text = Path(part).stem if index == 0 else part
        if (index == 0 and COUNTER.match(text)) or DECADE.search(text) or re.search(r"[0-9a-fA-F]{16}", text) \
                or re.search(r"(?:19|20)\d\d\s*[-–]\s*(?:19|20)\d\d", text):
            continue  # a camera number, a decade, a hash ("e46141c79ac1903ee7b9…") or a span of years ("archive 2007-2011")
        # a year alone: not glued to other letters or digits, and not part of a date stamp like 2026-10
        match = re.search(r"(?<![0-9A-Za-z])(19\d\d|20\d\d)(?![-_.]?\d)(?![0-9A-Za-z])", text)
        if match and 1900 <= int(match.group(1)) <= datetime.now().year:
            return match.group(1)
    return None


# ---------- walking the folder (and the zips inside it) ----------

class Source:
    """One file: called, it returns all its bytes. Its size is known without reading it, and its start can be read alone."""

    def __init__(self, path, archive=None):
        self.path, self.archive = path, archive

    def __call__(self):
        return self.archive.read(self.path) if self.archive else self.path.read_bytes()

    def size(self):
        return self.archive.getinfo(self.path).file_size if self.archive else self.path.stat().st_size

    def start(self, count=65536):
        with self.archive.open(self.path) if self.archive else self.path.open("rb") as file:
            return file.read(count)


def entries(root, opened, left_out=None):
    """(name, read) for every file under root and inside every .zip there; read() returns the bytes. Zips go in `opened`.
    Program and cache folders, hidden folders and the made-up sample data (a folder with .lifekeeper-sample in it, unless it's
    the folder you opened) are left out and counted in `left_out`."""
    root = Path(root)
    left_out = left_out if left_out is not None else Counter()
    paths = sorted(root.rglob("*"), key=lambda path: path.parts)  # the same order on every system: Windows compares paths ignoring case
    samples = {path.parent for path in paths if path.name == SAMPLE_MARKER and path.parent != root}

    def kept(folders, name):  # program, cache and hidden folders, and video thumbnails ("…mp4_thumb.jpg"), stay out
        if any(folder.startswith(".") or folder.lower() in SKIP_DIRS for folder in folders):
            left_out["files in program, cache or hidden folders"] += 1
            return False
        if name.lower().endswith("_thumb.jpg"):
            left_out["video thumbnails"] += 1
            return False
        return True

    for path in paths:
        if not path.is_file() or path.name == SAMPLE_MARKER:
            continue
        if not kept(path.relative_to(root).parts[:-1], path.name):
            continue
        if any(sample in path.parents for sample in samples):
            left_out["files of the made-up sample data"] += 1
            continue
        if path.suffix.lower() == ".zip":
            try:
                archive = zipfile.ZipFile(path)
            except zipfile.BadZipFile:
                yield str(path), None
                continue
            opened.append(archive)
            for member in sorted(archive.namelist()):
                if not member.endswith("/") and kept(member.split("/")[:-1], member.split("/")[-1]):
                    yield f"{path}/{member}", Source(member, archive)
        else:
            yield str(path), Source(path)


AGAIN = re.compile(r"(?:\s*\(\d{1,2}\)|[ _-]copy(?: \d{1,2})?|[ -]\d)(?=\.[a-z]+$)")


def first_name(base):
    """A file's name without what a browser adds when the folder already has one: "positions (1).csv", "positions-2.csv"."""
    return AGAIN.sub("", base)


# What is read as JSON, in the HTML version of a download: Instagram, Facebook, Telegram and Google make that one, for looking
# at, unless I choose JSON (readers.ts has the same).
HTML_PAGE = re.compile(r"(?i)(?:^|[/\\])(?:message_\d+|messages\d*|your_posts[^/\\]*|posts_\d+|stories|post_comments[^/\\]*|reels_comments|comments|chat_history"
                       r"|watch-history|search-history|my ?activity)\.html?$")
HTML = "pages in HTML (Selfkeeper reads the JSON version of a download)"


def build(root, me):
    opened = []
    try:
        return read_all(root, me, opened)
    finally:
        for archive in opened:
            archive.close()


def read_all(root, me, opened):
    life = Life(me)
    files = {name: read for name, read in entries(root, opened, life.skipped)}
    whatsapp_files, threads, photos, databases = [], [], [], []
    snaps, friends = [], []
    for name, read in files.items():
        life.copies.next_file()
        lower = name.lower()
        suffix = Path(lower).suffix
        base = first_name(Path(lower).name)
        if read is None:
            life.skipped["damaged zip files"] += 1
            continue
        try:
            if suffix in PHOTO_TYPES:
                photos.append((name, read))  # read last: the exports' JSON can date them (Instagram, Facebook)
            elif suffix == ".txt" and ("whatsapp" in lower or base == "_chat.txt"):
                whatsapp_files.append((name, read().decode("utf-8", "replace")))
            elif pages.JOURNAL_PAGE.search(name):
                journal_entry(life, name, read().decode("utf-8", "replace"))
            elif HTML_PAGE.search(name):
                life.skipped[HTML] += 1
            elif base == "my_events.csv":
                my_events(life, read().decode("utf-8-sig", "replace"))
            elif base == "my_homes.csv":
                life.copies.things("told homes", [(f"{home[0]} {home[1]}", tuple(home), home[2], 0) for home in places.read_homes(read().decode("utf-8-sig", "replace"))],
                                   life.told_homes.append)
            elif base == "my_trips.csv":
                life.copies.things("told trips", [(f"{trip[0]} {trip[1]}", tuple(trip), trip[2], 0) for trip in places.read_trips(read().decode("utf-8-sig", "replace"))],
                                   life.told_trips.append)
            elif base in ("viewingactivity.csv", "netflixviewinghistory.csv"):
                netflix(life, read().decode("utf-8-sig", "replace"))
            elif base == "goodreads_library_export.csv":
                goodreads(life, read().decode("utf-8-sig", "replace"))
            elif base == "positions.csv":
                linkedin_positions(life, read().decode("utf-8-sig", "replace"))
            elif base in ("tweets.js", "tweet.js"):
                twitter(life, read().decode("utf-8", "replace"))
            elif base == "main.jsonl":
                signal(life, read().decode("utf-8", "replace"))
            elif suffix == ".ics":
                calendar_events(life, read().decode("utf-8", "replace"))
            elif suffix == ".csv":  # told apart by their first line
                text = read().decode("utf-8-sig", "replace")
                columns = {column.strip().strip('"').lower() for column in text.split("\n", 1)[0].split(",")}
                if {"activity type", "duration", "from"} <= columns:
                    time_tracker(life, text)
                elif "mood" in columns and columns & {"full_date", "date"}:
                    mood_diary(life, text)
                elif {"date", "step count"} <= columns:
                    daily_activity(life, text)
                elif {"letterboxd uri", "watched date"} <= columns:
                    letterboxd(life, text)
                elif {"read status", "authors"} <= columns:
                    storygraph(life, text)
            elif suffix == ".xml" and b"<smses" in read()[:2000]:
                text_messages(life, read())
            elif suffix == ".xml" and b"<HealthData" in read()[:4000]:
                apple_health(life, read().decode("utf-8", "replace"))
            elif base in ("sms.db", "chat.db", "chatstorage.sqlite", "callhistory.storedata") or (base.startswith("addressbook") and suffix in (".sqlitedb", ".abcddb")):
                databases.append((name, read))  # read after the loop: contacts first, so messages get names
            elif suffix == ".mbox":
                if Path(name).is_file():
                    sent_mail(life, name)
                else:
                    life.skipped["mailboxes inside zips (unzip them first)"] += 1
            elif suffix == ".json":
                data = json.loads(read().decode("utf-8", "replace"))
                if base in ("chat_history.json", "friends.json") and isinstance(data, dict):  # Snapchat's
                    (snaps if base == "chat_history.json" else friends).append(data)
                    continue
                first = data[0] if isinstance(data, list) and data and isinstance(data[0], dict) else {}
                if isinstance(data, dict) and ("photoTakenTime" in data or "geoData" in data):
                    continue  # a photo's own .json, read with the photo
                telegram_export = isinstance(data, dict) and (isinstance(data.get("chats"), dict) or (data.get("messages") and "type" in data))
                if not telegram_export:  # Telegram's photos carry their dates in their names; Meta's are dated in their JSON
                    media_dates(data, life.media)
                if isinstance(data, dict) and isinstance(data.get("ig_stories"), list):
                    instagram_stories(life, data["ig_stories"])
                    continue
                more = next((data[key] for key in ("ig_reels_media", "ig_igtv_media") if isinstance(data.get(key), list)), None) if isinstance(data, dict) else None
                if more is not None:  # reels and long videos
                    instagram_posts(life, more)
                    continue
                if isinstance(data, dict) and isinstance(data.get("comments_reels_comments"), list):
                    instagram_comments(life, data["comments_reels_comments"])
                    continue
                if isinstance(data, dict) and isinstance(data.get("comments_v2"), list):
                    facebook_comments(life, data["comments_v2"])
                    continue
                if isinstance(data, dict) and isinstance((data.get("operationalData") or {}).get("cycles"), list):
                    flo(life, data)
                    continue
                if "string_map_data" in first and "Comment" in (first.get("string_map_data") or {}):
                    instagram_comments(life, data)
                    continue
                if isinstance(data, dict) and "participants" in data and isinstance(data.get("messages"), list):
                    threads.append((name, data))
                elif isinstance(data, dict) and (isinstance(data.get("chats"), dict) or (data.get("messages") and "type" in data)):
                    telegram(life, data)
                elif isinstance(data, dict) and ("timelineObjects" in data or "semanticSegments" in data):
                    location_history(life, data)
                elif isinstance(data, dict) and "createdTimestampUsec" in data:
                    keep_note(life, data)
                elif isinstance(data, dict) and isinstance(data.get("entries"), list) and data["entries"] and "creationDate" in data["entries"][0]:
                    day_one(life, data)
                elif isinstance(data, dict) and "date_journal" in data and "text" in data:
                    journey_entry(life, data)
                elif isinstance(data, dict) and re.match(r"user_data.*\.json$", Path(lower).name):
                    tiktok(life, data)
                elif "timestamp" in first and "data" in first:
                    facebook_posts(life, data)
                elif "media" in first:
                    instagram_posts(life, data)
                elif "ms_played" in first or "msPlayed" in first:
                    spotify(life, data)
                elif "header" in first and "time" in first:
                    youtube(life, data)
                elif "mapping" in first and "create_time" in first:
                    ai_chats(life, data)
                elif "chat_messages" in first and "uuid" in first:
                    claude_chats(life, data)
        except (ValueError, OSError, zipfile.BadZipFile, KeyError, SyntaxError):
            life.skipped[f"unreadable {suffix or 'files'}"] += 1
    contacts, seen = {}, set()
    for name, read in sorted(databases, key=lambda item: not Path(item[0].lower()).name.startswith("addressbook")):
        base = first_name(Path(name.lower()).name)
        try:
            with database_file(name, read) as path:
                if base.startswith("addressbook"):
                    apple_contacts(path, contacts)
                elif base == "chatstorage.sqlite":
                    apple_whatsapp(life, path, contacts, seen)
                elif base == "callhistory.storedata":
                    apple_calls(life, path, contacts, seen)
                else:
                    apple_messages(life, path, contacts, seen)
        except (sqlite3.Error, OSError, zipfile.BadZipFile, ValueError):
            life.skipped["unreadable databases"] += 1
    whatsapp(life, whatsapp_files)
    meta_threads(life, threads)
    snapchat(life, snaps, friends)
    life.copies.settle()
    if goes_on(life):
        life.skipped[SECOND_FILE] = len(goes_on(life))
    dated_after_all(life)
    if life.replies:
        life.read["replies I wrote"] = len(life.replies)
    videos = 0
    for month in sorted(life.videos, reverse=True):
        life.videos[month] = list(dict.fromkeys(life.videos[month]))
        videos += len(life.videos[month])
        if videos > VIDEOS_KEPT:
            del life.videos[month]
    life.readers = {photo_key(root, name): read for name, read in photos}
    seen_photos = defaultdict(list)  # (file name, size, day) → the photos already counted
    for name, read in photos:
        key = photo_key(root, name)
        try:
            sidecar = None
            for candidate in (name + ".json", name + ".supplemental-metadata.json", re.sub(r"\.[^.]+$", ".json", name)):
                if candidate in files and candidate != name:
                    try:
                        sidecar = json.loads(files[candidate]())
                    except ValueError:
                        pass
                    break
            dated = bool(sidecar and (sidecar.get("photoTakenTime") or {}).get("timestamp"))
            known = None if dated else (media_day(name, life.media) or tweet_media_day(name))  # dated by its export's JSON or post number
            day, lat, lon = (known, None, None) if known else photo_info(name, read() if Image is not None and not dated else None, sidecar)
            year = None if day else year_in_name(name[len(str(Path(root))):])
            if (day or year) and same_photo(seen_photos[(Path(name).name.lower(), read.size(), day or year)], read):
                continue  # the same photo in a newer copy, or in an album next to its year's folder
            if day:
                life.photo(day, lat, lon)
                life.photo_files[key] = day
                life.read["photos"] += 1
            elif year:  # a scanned album: "1977 wedding.jpg", a folder called "1985"
                life.photos_year[year] += 1
                life.photo_files[key] = year
                life.read["photos"] += 1
            else:
                life.skipped["photos without a date"] += 1
        except (ValueError, OSError, zipfile.BadZipFile, KeyError, SyntaxError):
            life.skipped["unreadable photos"] += 1
    people_in_photos(life, root)
    notes = sorted((day, title) for items in life.notes.values() for day, title, _ in items)
    life.trips = places.trips(life.located, life.told_homes, notes, life.told_trips, places.meant(life.spots)) if life.located else []
    life.read["trips"] = len(life.trips)
    return life


def same_photo(known, read):
    """Whether one of these photos, of the same name, size and day, is this one: they begin with the same bytes."""
    if known and any(one.start() == read.start() for one in known):
        return True
    known.append(read)
    return False


def photo_key(root, name):
    """A photo's path inside the exports folder, with "/" on every system, so the faces file works on Windows and Mac."""
    return name[len(str(Path(root))):].replace("\\", "/").lstrip("/")


def faces_file(root):
    """Where the faces add-on keeps what it found and the names you gave: next to the exports folder, never inside it."""
    return Path(root).resolve().parent / "lifekeeper-faces.sqlite3"


def people_in_photos(life, root):
    """Who is in which photos, if you've run the faces add-on and named people. Plain sqlite3: no add-on needed to read it."""
    path = faces_file(root)
    if not path.is_file():
        return
    import sqlite3
    from contextlib import closing
    try:
        with closing(sqlite3.connect(path)) as connection:
            group_names = {}
            for person, name, _ in connection.execute(
                    "SELECT f.person, n.name, count(*) FROM faces f JOIN names n ON n.face_id = f.id "
                    "GROUP BY f.person, n.name ORDER BY 3"):
                group_names[person] = name  # the most-voted name wins (last, in ascending order)
            seen = set()
            for photo, person in connection.execute("SELECT photo, person FROM faces WHERE person IS NOT NULL"):
                name, day = group_names.get(person), life.photo_files.get(photo)
                if name and day and len(day) >= 7 and (photo, name) not in seen:
                    seen.add((photo, name))
                    life.photo_people[day[:7]][name] += 1
    except sqlite3.Error:
        life.skipped["unreadable faces file"] += 1


# ---------- the page ----------

ORDER = ["photos", "Telegram chats", "WhatsApp chats", "Messenger chats", "Instagram chats", "Signal chats", "Snapchat chats", "TikTok chats", "text messages", "calls", "emails I sent",
         "location history files", "Facebook posts", "Instagram posts", "X posts", "TikTok posts", "retweets left out", "Instagram stories", "comments I wrote", "calendar events",
         "songs played (Spotify)", "YouTube videos watched", "Netflix titles watched", "films in my Letterboxd diary", "books read", STORYGRAPH, "books read without a date", "shows watched without a date", "Keep notes",
         "searches", "searches on TikTok", "AI chats", "chats with Claude", "chats with Gemini", "time tracker entries", "Journal entries", "Day One entries", "Journey entries",
         "mood diary days", "nights of sleep", "days of steps", "periods (Flo)", "LinkedIn positions", "notes of my own"]


SAID = {"Netflix titles watched": ("episode or film watched on Netflix", "episodes and films watched on Netflix"),  # each line of the file is one viewing, not one show
        "searches on TikTok": ("search on TikTok", "searches on TikTok"), "Journal entries": ("Journal entry", "Journal entries"), "Day One entries": ("Day One entry", "Day One entries"),
        "Journey entries": ("Journey entry", "Journey entries")}


def counted(counter):
    """"252 photos, 1 WhatsApp chat": what was read, in a fixed order, singular when there's one."""
    items = sorted((item for item in counter.items() if item[1]), key=lambda item: ORDER.index(item[0]) if item[0] in ORDER else len(ORDER))
    words = lambda what, count: SAID[what][count != 1] if what in SAID else re.sub(r"\b(\w+?)s\b", r"\1", what, count=1) if count == 1 else what  # noqa: E731
    return ", ".join(f"{count:,} {words(what, count)}" for what, count in items)


def when(day):
    """"Mar 14, 2019", "Mar 2019" or "2019"."""
    parts = day.split("-")
    if len(parts) == 3:
        return f"{SHORT[int(parts[1]) - 1]} {int(parts[2])}, {parts[0]}"
    if len(parts) == 2:
        return f"{SHORT[int(parts[1]) - 1]} {parts[0]}"
    return day


def listed(counter, limit, unit):
    items = [f"{html.escape(name)} <span class=n>({count:,} {unit}{'' if count == 1 else 's'})</span>" for name, count in counter.most_common(limit)]
    return ", ".join(items)


def names(counter, limit):
    top = [html.escape(name) for name, _ in counter.most_common(limit)]
    return top[0] if len(top) == 1 else ", ".join(top[:-1]) + " and " + top[-1] if top else ""


def span(start, end):
    """"Aug 13–21, 2021", "Aug 28 – Sep 3, 2021", "Dec 30, 2021 – Jan 2, 2022", or one day."""
    a, b = datetime.fromisoformat(start), datetime.fromisoformat(end)
    if a == b:
        return when(start)
    if a.year != b.year:
        return f"{when(start)} – {when(end)}"
    if a.month != b.month:
        return f"{SHORT[a.month - 1]} {a.day} – {SHORT[b.month - 1]} {b.day}, {a.year}"
    return f"{SHORT[a.month - 1]} {a.day}–{b.day}, {a.year}"


def trip_text(trip):
    where = html.escape(", ".join(trip["places"][:5]) + (" and more" if len(trip["places"]) > 5 else ""))
    country = html.escape(", ".join(trip["countries"][:3]))
    note = f" · {html.escape(trip['note'])}" if trip["note"] else ""
    photos = f", {trip['photos']:,} photo{'' if trip['photos'] == 1 else 's'}" if trip["photos"] else ""
    return (f"{where}{f' <span class=n>({country})</span>' if country else ''}{note} "
            f"<span class=n>{span(trip['start'], trip['end'])}, {trip['days']} day{'' if trip['days'] == 1 else 's'}{photos}</span>")


def mood_line(days):
    """"3.8 on average (23 days)" for moods kept as numbers, "mostly good (23 days)" for moods kept as words."""
    values = [mood for _, mood in days]
    count = f"{len(values)} day{'' if len(values) == 1 else 's'}"
    try:
        numbers = [float(value.replace(",", ".")) for value in values]
    except ValueError:
        return f"mostly {html.escape(Counter(values).most_common(1)[0][0])} <span class=n>({count})</span>"
    return f"{sum(numbers) / len(numbers):.1f} on average <span class=n>({count})</span>"


MOOD_PLAIN = {"rad": "very good", "meh": "okay"}  # the mood app's words, said plainly


def mood_words(days):
    """A month's mood, said only as far as the days go, in plain words: "mostly good" when more than half the days were;
    "most often good" when it leads with less; "as often very good as okay" when two are the same; "very good, good and
    okay, 4 days each" when more are; "3.8 on average" for moods kept as numbers."""
    count = f" <span class=n>({len(days)} day{'' if len(days) == 1 else 's'})</span>"
    if "on average" in mood_line(days):
        return mood_line(days)
    times = Counter(MOOD_PLAIN.get(mood.lower(), mood) for _, mood in days)
    ranked = times.most_common()
    top = [html.escape(mood) for mood, n in ranked if n == ranked[0][1]]
    if len(top) == 1:
        return f"{'mostly' if ranked[0][1] * 2 > len(days) else 'most often'} {top[0]}{count}"
    if len(top) == 2:
        return f"as often {top[0]} as {top[1]}{count}"
    return f"{', '.join(top[:-1])} and {top[-1]}, {ranked[0][1]} day{'' if ranked[0][1] == 1 else 's'} each{count}"


def newest_month(life):
    """The newest month here with anything that has happened: a home with no end runs to it, not only to the last photo."""
    every = (life.sent, life.talk, life.posts, life.steps, life.sleep, life.moods, life.music, life.diary, life.asked, life.photos)
    return max((month for each in every for month in each if re.fullmatch(r"\d{4}-\d{2}", month)), default="")


def where_lines(in_year, homes, trips):
    """Where a year was, in one or two sentences: the towns I lived in, in order, and its trips, the longest first ("At
    home in Berlin. A trip to Tokyo and Kyoto, 14 days."). Never by counting photos: two weeks away with a camera are
    more photos than a year at home."""
    lived = list(dict.fromkeys(homes[month] for month in in_year if month in homes))
    line = []
    if lived:
        line.append(f"At home in {', then '.join(html.escape(town) for town in lived[:3])}{' and more' if len(lived) > 3 else ''}.")
    went = sorted((trip for trip in trips if trip["start"][:7] in in_year), key=lambda trip: -trip["days"])
    if len(went) == 1:
        days = went[0]["days"]
        line.append(f"A trip to {names(Counter(went[0]['places'][:2]), 2)}, {days:,} day{'' if days == 1 else 's'}.")
    elif went:
        line.append(f"Trips to {names(Counter(list(dict.fromkeys(trip['places'][0] for trip in went))), 3)}.")
    return line


def sleep_line(nights):
    """"7 h 12 min a night on average (28 nights)": whole minutes, rounded down."""
    each = sum(nights.values()) // len(nights)
    return f"{each // 60} h {each % 60} min a night on average ({len(nights)} night{'' if len(nights) == 1 else 's'})"


def steps_line(days):
    """"8,450 steps a day on average (30 days)": whole steps, rounded down."""
    return f"{sum(days.values()) // len(days):,} steps a day on average ({len(days)} day{'' if len(days) == 1 else 's'})"


def next_steps(life):
    """The three sources that would add most to this page, judged by what's missing from it."""
    has = lambda *keys: any(life.read.get(key) for key in keys)
    ideas = [
        (not life.notes, "<b>Your own notes.</b> Write <i>my_events.csv</i> with the 10–20 turning points of your life (moves, jobs, "
                         "people, births, losses). They are shown first in each month."),
        (not has("photos"), "<b>Your phone's photos.</b> Copy them as they are: they show where you were, month by month."),
        (not has("Telegram chats", "WhatsApp chats", "Messenger chats", "Instagram chats", "text messages"),
         "<b>Your chats.</b> Export WhatsApp or Telegram: they show who you talked to, and when."),
        (has("photos") and not life.places and not life.visits,
         "<b>Places.</b> Your photos have no locations: add Google Takeout's location history, or copy photos straight from the phone."),
        (not has("Facebook posts", "Instagram posts", "X posts", "Keep notes"), "<b>What you wrote.</b> Download your Facebook, "
                                                                                "Instagram or X posts, or your Google Keep notes."),
        (not life.music, "<b>Music.</b> Spotify's extended streaming history shows what you listened to each month."),
        (not life.calendar, "<b>Your calendar</b> (.ics): trips, birthdays and appointments."),
    ]
    return [text for missing, text in ideas if missing][:3]


def hour_words(time):
    """"7:30 PM"."""
    hour = int(time[:2])
    return f"{hour % 12 or 12}:{time[3:]} {'AM' if hour < 12 else 'PM'}"


def events_in(life, month):
    """A month's events, a repeating one once: its first day in that month, its hour, its title and how many days it has there."""
    if life.repeating is None:
        life.repeating = defaultdict(list)
        for rows in life.calendar.values():
            for day, event, *more in rows:
                here = defaultdict(list, {day[:7]: [day]})
                for later in more[1].split() if len(more) > 1 else ():
                    here[later[:7]].append(later)
                for its, days in here.items():
                    life.repeating[its].append((days[0], more[0] if more else "", event, len(days)))
    return sorted(life.repeating.get(month, ()))


def folded(label, items, first=""):
    """A line that opens on click: long or personal lists stay closed until asked for, with a glimpse of the first one."""
    glimpse = f" <span class=n>· {html.escape(first[:70])}{'…' if len(first) > 70 else ''}</span>" if first else ""
    return f"<details><summary><span class=k>{label}</span> {len(items)}{glimpse}</summary><ul>{''.join(items)}</ul></details>"


def well_section(life):
    """What made me well (well.py): my good and hard months from my mood diary, set beside trips, sleep, steps, people,
    work and homes. Counts only."""
    try:  # imported here: well.py imports this file
        from . import well
    except ImportError:
        import well  # noqa: E402
    found = well.well(life)
    if not found:
        return []
    months = found["months"]
    named = lambda kind: ", ".join(when(month[0]) for month in months if month[3] == kind)  # noqa: E731
    parts = ["<section id='well'><h2>What made me well</h2><p class=n>My good and hard months, from my mood diary, set beside the rest of "
             "my life. A good month is in the top third of my own months, a hard one in the bottom third. This shows what went together, "
             "not what caused what, and it doesn't diagnose anything.</p>",
             f"<table class=people><tr><th>good months</th><td>{named('good')}</td></tr><tr><th>hard months</th><td>{named('hard')}</td></tr>"]
    for beside in found["sides"]:
        parts.append(f"<tr><th>{html.escape(beside['what'].lower())}</th><td>" + "<br>".join(html.escape(well.line(side)) for side in beside["sides"]) + "</td></tr>")
    return ["".join(parts) + "</table></section>"]


def thinking_section(life):
    """How I think (think.py): my big choices with what I wrote about why, and what matters to me, in my own words. Only
    quotes; what matters to me stays folded, as personal lists do."""
    try:  # imported here: think.py and ask.py import this file
        from . import think
    except ImportError:
        import think  # noqa: E402
    mind = think.thinking(think.ask.records(life))
    if not mind["choices"] and not mind["values"]:
        return []
    parts = ["<section id='think'><h2>How I think</h2><p class=n>My big choices and what matters to me, in my own words.</p>"]
    if mind["choices"]:
        rows = "".join(f"<tr><td>{when(choice['day'])}</td><td>{html.escape(choice['text'])}"
                       + "".join(f"<br><span class=n>“{html.escape(why['text'])}” {when(why['day'])}, {why['kind']}</span>"
                                 for why in choice["why"]) + "</td></tr>"
                       for choice in mind["choices"])
        parts.append("<table class=people><tr><th>when</th><th>my big choices</th></tr>" + rows + "</table>")
    if mind["values"]:
        parts.append(folded("what matters to me", [f"<li>“{html.escape(value['text'])}” <span class=n>{when(value['day'])}, "
                                                    f"{value['kind']}</span></li>" for value in mind["values"]]))
    return ["".join(parts) + "</section>"]


def render(life, title):
    months = sorted(set(life.photos) | set(life.places) | set(life.visits) | set(life.sent) | set(life.talk) | set(life.posts)
                    | set(life.notes) | set(life.work) | set(life.music) | set(life.watched) | set(life.books) | set(life.calendar) | set(life.did)
                    | set(life.kept) | set(life.searches) | set(life.asked) | set(life.hours) | set(life.moods) | set(life.diary) | set(life.stories) | set(life.comments)
                    | set(life.periods) | set(life.photo_people) | set(life.sleep) | set(life.steps))
    months = [month for month in months if re.fullmatch(r"\d{4}-\d{2}", month)]
    year_notes = {key: items for key, items in life.notes.items() if re.fullmatch(r"\d{4}", key)}  # "1977": known only by the year
    years = sorted({month[:4] for month in months} | set(year_notes) | set(life.photos_year))
    if not years:
        return None
    total_messages = sum(card["messages"] for card in life.people.values())
    summary = [f"{years[0]}–{years[-1]}" if len(years) > 1 else years[0]]
    photos = sum(life.photos.values()) + sum(life.photos_year.values())
    if photos:
        summary.append(f"{photos:,} photo{'s' if photos != 1 else ''}")
    if total_messages:
        groups = sum(1 for person in life.people if person.endswith(" (group)"))
        persons = len(life.people) - groups
        with_whom = ([f"with {persons:,} {'person' if persons == 1 else 'people'}"] if persons else []) + \
                    ([f"in {groups:,} group chat{'s' if groups != 1 else ''}"] if groups else [])
        summary.append(f"{total_messages:,} messages " + " and ".join(with_whom))
    posts = sum(len(items) for items in life.posts.values())
    if posts:
        summary.append(f"{posts:,} posts")
    notes = sum(len(items) for items in life.notes.values())
    if notes:
        summary.append(f"{notes:,} notes of my own")
    body = [f"<header><h1>{html.escape(title)}</h1><p class=sum>{' · '.join(summary)}</p>",
            "<nav>" + " ".join(f"<a href='#y{year}'>{year}</a>" for year in years) + (" <a href='#people'>people</a>" if life.people else "")
            + "</nav></header>"]
    homes = places.homes(life.located, life.told_homes, newest_month(life))
    for year in years:
        in_year = [month for month in months if month.startswith(year)]
        talk, music = Counter(), Counter()
        for month in in_year:
            talk.update(life.talk.get(month, Counter()))
            music.update(life.music.get(month, Counter()))
        line = where_lines(in_year, homes, life.trips)
        if talk:
            line.append(f"Talked most with {names(talk, 3)}.")
        if music:
            line.append(f"Listened most to {names(music, 3)}.")
        year_posts = sum(len(life.posts.get(month, [])) for month in in_year)
        if year_posts:
            line.append(f"{year_posts:,} post{'s' if year_posts != 1 else ''}.")
        missing = [MONTH_NAMES[number - 1] for number in range(1, 13) if f"{year}-{number:02d}" not in in_year]
        if 0 < len(missing) <= 3 and year not in (years[0], years[-1]):  # gaps matter in a full year; in a sparse one they're noise
            line.append(f"Nothing from {' and '.join(missing) if len(missing) <= 2 else ', '.join(missing[:-1]) + ' and ' + missing[-1]}.")
        body.append(f"<section id='y{year}'><h2>{year}</h2>" + (f"<p class=year>{' '.join(line)}</p>" if line else ""))
        for day, note_title, note in year_notes.get(year, []):  # what's known only by the year comes first
            body.append(f"<p class=note><b>{html.escape(note_title)}</b>{(': ' + html.escape(note)) if note else ''}</p>")
        if life.photos_year.get(year):
            count = life.photos_year[year]
            body.append(f"<p><span class=k>photos</span> {count:,} <span class=n>(dated only by the year in their name)</span></p>")
        if not in_year:
            body.append("</section>")
            continue
        body.append("<table>")
        for month in in_year:
            cells = []
            for day, note_title, note in sorted(life.notes.get(month, [])):
                cells.append(f"<p class=note><b>{html.escape(note_title)}</b>{(': ' + html.escape(note)) if note else ''} <span class=n>{when(day)}</span></p>")
            for trip in (trip for trip in life.trips if trip["start"][:7] == month):
                cells.append(f"<p class=trip><span class=k>trip</span> {trip_text(trip)}</p>")
            for day, text in sorted(life.work.get(month, [])):
                cells.append(f"<p><span class=k>work</span> {html.escape(text)} <span class=n>(LinkedIn)</span></p>")
            if life.places.get(month):
                cells.append(f"<p><span class=k>where</span> {listed(life.places[month], 4, 'photo')}</p>")
            elif life.photos.get(month):
                cells.append(f"<p><span class=k>photos</span> {life.photos[month]:,}</p>")
            if life.visits.get(month):
                cells.append(f"<p><span class=k>visited</span> {html.escape(', '.join(name for name, _ in life.visits[month].most_common(6)))}</p>")
            if life.talk.get(month):
                cells.append(f"<p><span class=k>with</span> {listed(life.talk[month], 3, 'message')}</p>")
            if life.photo_people.get(month):
                cells.append(f"<p><span class=k>in photos</span> {listed(life.photo_people[month], 4, 'photo')}</p>")
            if life.music.get(month):
                cells.append(f"<p><span class=k>listened</span> {names(life.music[month], 3)}</p>")
            if life.watched.get(month):
                cells.append(f"<p><span class=k>watched</span> {names(life.watched[month], 3)}</p>")
            for day, book, author in sorted(life.books.get(month, [])):
                cells.append(f"<p><span class=k>read</span> {html.escape(book)}{(' <span class=n>by ' + html.escape(author) + '</span>') if author else ''}</p>")
            if life.hours.get(month):
                spent = ", ".join(f"{html.escape(activity)} <span class=n>({hours:,.0f} h)</span>"
                                  for activity, hours in life.hours[month].most_common(4) if hours >= 0.5)
                if spent:
                    cells.append(f"<p><span class=k>time</span> {spent}</p>")
            if life.moods.get(month):
                cells.append(f"<p><span class=k>mood</span> {mood_words(life.moods[month])}</p>")
            if life.sleep.get(month):
                cells.append(f"<p><span class=k>sleep</span> {sleep_line(life.sleep[month])}</p>")
            if life.steps.get(month):
                cells.append(f"<p><span class=k>steps</span> {steps_line(life.steps[month])}</p>")
            if life.periods.get(month):
                cells.append(f"<p><span class=k>period</span> {', '.join(when(day) for day in sorted(life.periods[month]))}</p>")
            if life.diary.get(month):
                diary = sorted(life.diary[month])
                cells.append(folded("diary", [f"<li><span class=n>{when(day)}</span> {html.escape(text[:600])}</li>"
                                              for day, text in diary], diary[0][1]))
            events = events_in(life, month)
            if events:
                cells.append(folded("calendar", [f"<li><span class=n>{when(day)}{f' · {hour_words(time)}' if time else ''}{f' · {days} days this month' if days > 1 else ''}</span> "
                                                 f"{html.escape(event[:200])}</li>" for day, time, event, days in events], events[0][2]))
            if life.did.get(month):
                calls = sorted(life.did[month])
                cells.append(folded("calls", [f"<li><span class=n>{when(day)}</span> {html.escape(text)}</li>" for day, _, text in calls], calls[0][2]))
            if life.kept.get(month):
                kept = sorted(life.kept[month])
                cells.append(folded("kept notes", [f"<li><span class=n>{when(day)}</span> {html.escape(text[:300])}</li>"
                                                   for day, text in kept], kept[0][1]))
            if life.stories.get(month):
                stories = sorted(life.stories[month])
                captions = [f"<li><span class=n>{when(day)}</span> {html.escape(text[:300])}</li>" for day, text in stories if text]
                if captions:
                    first = next(text for _, text in stories if text)
                    cells.append(folded(f"stories ({len(stories)})", captions, first))
                else:
                    cells.append(f"<p><span class=k>stories</span> {len(stories)}</p>")
            if life.comments.get(month):
                comments = sorted(life.comments[month])
                cells.append(folded("comments", [f"<li><span class=n>{when(day)} · {html.escape(where)}</span> {html.escape(text[:400])}</li>"
                                                 for day, where, text in comments], comments[0][2]))
            if life.searches.get(month):
                searched = life.searches[month].most_common(40)
                cells.append(folded("searched", [f"<li>{html.escape(query)}{f' <span class=n>({count})</span>' if count > 1 else ''}</li>"
                                                 for query, count in searched], searched[0][0]))
            if life.asked.get(month):
                asked = sorted(life.asked[month])
                cells.append(folded("asked AI", [f"<li><span class=n>{when(day)}</span> {html.escape(title)}</li>"
                                                 for day, title in asked], asked[0][1]))
            if life.posts.get(month):
                posts = sorted(life.posts[month])
                cells.append(folded("posts", [f"<li><span class=n>{when(day)} · {where}</span> {html.escape(text[:600])}</li>"
                                              for day, where, text in posts], posts[0][2]))
            body.append(f"<tr><th>{MONTH_NAMES[int(month[5:]) - 1]}</th><td>{''.join(cells)}</td></tr>")
        body.append("</table></section>")
    if life.people:
        rows = []
        for person, card in sorted(life.people.items(), key=lambda item: -item[1]["messages"])[:60]:
            by_year = Counter()
            for month, counts in life.talk.items():
                if counts.get(person):
                    by_year[month[:4]] += counts[person]
            rows.append(f"<tr><td>{html.escape(person)}</td><td>{when(card['first'])}</td><td>{when(card['last'])}</td>"
                        f"<td class=r>{card['messages']:,}</td><td>{by_year.most_common(1)[0][0] if by_year else ''}</td></tr>")
        body.append("<section id='people'><h2>People</h2><table class=people><tr><th>who</th><th>first</th><th>last</th>"
                    "<th class=r>messages</th><th>busiest year</th></tr>" + "".join(rows) + "</table></section>")
    if life.trips:
        rows = "".join(f"<tr><td>{span(trip['start'], trip['end'])}</td><td>{html.escape(', '.join(trip['places'][:6]))}"
                       f"{(' <span class=n>· ' + html.escape(trip['note']) + '</span>') if trip['note'] else ''}</td>"
                       f"<td class=r>{trip['days']}</td><td class=r>{trip['photos']:,}</td></tr>"
                       for trip in reversed(life.trips))
        body.append("<section id='trips'><h2>Trips</h2><table class=people><tr><th>when</th><th>where</th><th class=r>days</th>"
                    "<th class=r>photos</th></tr>" + rows + "</table></section>")
    body.extend(thinking_section(life))
    body.extend(well_section(life))
    if life.undated_books:
        books = [f"<li>{html.escape(title)}{f' <span class=n>{html.escape(author)}</span>' if author else ''}</li>"
                 for title, author in sorted(life.undated_books, key=lambda book: book[0].casefold())]
        body.append(f"<section id='date-unknown'><h2>Date unknown</h2><p>Books I read, without the date.</p>"
                    f"<details><summary>{len(books):,} book{'' if len(books) == 1 else 's'}</summary><ul>{''.join(books)}</ul></details></section>")
    undated = life.skipped.get("photos without a date", 0)
    if undated:
        body.append(f"<section id='undated'><h2>Photos without a date</h2><p>{undated:,} photo{'s have' if undated != 1 else ' has'} no date "
                    "inside and none in the name. Scanned albums are often like this. Add the year to the file or folder name "
                    "(for example <i>1985 summer.jpg</i>, or a folder called <i>1985</i>) and make the page again.</p></section>")
    hints = next_steps(life)
    if hints:
        body.append("<section id='next'><h2>What to add next</h2><ul>" + "".join(f"<li>{hint}</li>" for hint in hints) + "</ul>"
                    "<p class=n>How to download each one: docs/download-your-data in the Selfkeeper repository.</p></section>")
    read, skipped = counted(life.read), counted(life.skipped)
    body.append(f"<footer><p>Read: {read or 'nothing yet'}.{(' Not read: ' + skipped + '.') if skipped else ''}</p>"
                "<p>Made with Selfkeeper. Nothing left this computer.</p></footer>")
    return PAGE.replace("{title}", html.escape(title)).replace("{body}", "\n".join(body))


PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<style>
/* the phone app's colors (mobile/src/ui/theme.ts) */
:root { --ink: #211c17; --soft: #6b6158; --line: #e6ded1; --bg: #f6f1e9; --card: #fffdf9; --accent: #b84a32; --edge: transparent; }
@media (prefers-color-scheme: dark) { :root { --ink: #f3ece2; --soft: #b0a597; --line: #2e2822; --bg: #14110e; --card: #1f1b17; --accent: #ee8a6c; --edge: #2e2822; } }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
main { max-width: 860px; margin: 0 auto; padding: 24px 16px 48px; }
h1 { font-size: 26px; margin: 0 0 4px; } h2 { font-size: 21px; margin: 0 0 4px; }
section { margin: 20px 0 0; padding: 18px 20px 12px; background: var(--card); border: 1px solid var(--edge); border-radius: 20px; box-shadow: 0 1px 2px rgba(33, 28, 23, .05), 0 4px 12px rgba(33, 28, 23, .05); }
.sum, .year, .n, footer { color: var(--soft); } .sum { margin: 0 0 12px; } .year { margin: 0 0 8px; }
nav a { color: var(--accent); margin-right: 10px; text-decoration: none; white-space: nowrap; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; vertical-align: top; padding: 8px 8px 8px 0; border-top: 1px solid var(--line); }
th { width: 120px; font-weight: 600; } td p { margin: 0 0 4px; }
.k { display: inline-block; min-width: 56px; color: var(--soft); font-size: 14px; }
.note b { color: var(--accent); } .r { text-align: right; } .people th { width: auto; }
details summary { cursor: pointer; } details ul { margin: 6px 0 0; padding-left: 18px; } details li { margin-bottom: 6px; }
footer { margin-top: 40px; font-size: 14px; border-top: 1px solid var(--line); padding-top: 12px; }
@media (max-width: 560px) { th { width: 84px; } section { padding: 16px 14px 10px; } }
</style></head><body><main>
{body}
</main></body></html>
"""


SNAPSHOT_VERSION = 1


def snapshot(life):
    """Everything the page knows, as one file the phone app opens (from Send to my phone, or Add files), so a life read on a computer can
    go to the phone. Every dict becomes a list of pairs, so the order things were found in survives JSON, and the phone
    works out trips and homes exactly as the page does. Photos are counts by month and place, not pictures. My latest
    replies go along, each with the message before it, for the twin on the phone; "their_days" says that a reply names
    the day they wrote when it wasn't the day I answered, which files made before didn't. "reply_times" and "said_times"
    are the minutes of the day those messages were written (minutes), which files made before don't have."""
    pairs = lambda d: [[key, value] for key, value in d.items()]  # noqa: E731
    nested = lambda d: [[key, pairs(value)] for key, value in d.items()]  # noqa: E731
    lists = lambda d: [[key, [list(item) if isinstance(item, tuple) else item for item in items]] for key, items in d.items()]  # noqa: E731
    towns, mine = {town for town in life.located}, places.meant(life.spots)
    replies, said = latest_replies(life.replies), latest_replies(life.said, SAID_KEPT)
    return {"lifekeeper": "snapshot", "version": SNAPSHOT_VERSION, "made": datetime.now().strftime("%Y-%m-%d"),
            "me": sorted(life.me), "visits": nested(life.visits), "sent": pairs(life.sent), "talk": nested(life.talk),
            "people": pairs(life.people), "posts": lists(life.posts), "notes": lists(life.notes), "work": lists(life.work),
            "music": nested(life.music), "watched": nested(life.watched), **({"videos": lists(life.videos)} if life.videos else {}), "books": lists(life.books), "calendar": lists(life.calendar),
            "kept": lists(life.kept), "searches": nested(life.searches), "asked": lists(life.asked), "hours": nested(life.hours),
            "moods": lists(life.moods), "diary": lists(life.diary), "stories": lists(life.stories), "comments": lists(life.comments),
            "periods": lists(life.periods), "sleep": nested(life.sleep), "steps": nested(life.steps), "replies": replies,
            **({"said": said} if said else {}), **minutes(replies, said),
            "their_days": True, **({"did": lists(life.did)} if life.did else {}),
            "undated_books": [list(book) for book in life.undated_books], "undated_shows": pairs(life.undated_shows),
            "held": [[what, card["first"], card["last"], pairs(card["months"]), [[person, *said] for person, said in card["people"].items()]]
                     for what, card in life.held.items()],
            "chats": [[*chat, person] for chat, person in life.chats.items() if person],
            **({"renamed": renamed} if (renamed := [[was, person] for was, person in life.renamed.items() if person]) else {}),
            "read": pairs(life.read), "skipped": pairs(life.skipped), "located": nested(life.located),
            "told_homes": [list(home) for home in life.told_homes], "told_trips": [list(trip) for trip in life.told_trips],
            "photo_months": [[month, life.photos[month], pairs(life.places.get(month, {}))] for month in sorted(life.photos)],
            "countries": sorted([town, places.country_of(town, mine)] for town in towns if places.country_of(town, mine)),
            **({"encrypted": life.encrypted} if life.encrypted else {})}


def main():
    parser = argparse.ArgumentParser(description="Turn your exports into one readable page about your life. Nothing leaves this computer, unless you send the file to your own phone with --phone.")
    parser.add_argument("exports", help="the folder with your exports (zips are read as they are)")
    parser.add_argument("--out", default="life.html", help="the page to write (default: life.html)")
    parser.add_argument("--json", help="also write what was found as JSON")
    parser.add_argument("--me", action="append", default=[], help="your name as it appears in chats (repeat for each spelling)")
    parser.add_argument("--title", default="My life at a glance")
    parser.add_argument("--snapshot", help="also write a file for the phone app (for example my-life.selfkeeper.json)")
    parser.add_argument("--phone", action="store_true", help="then send that file to your phone over the home Wi-Fi: scan the code with its camera")
    args = parser.parse_args()
    if not Path(args.exports).is_dir():
        sys.exit(f"Not a folder: {args.exports}")
    days_by_this_clock(args.exports)
    life = build(args.exports, args.me)
    page = render(life, args.title)
    if page is None:
        sys.exit("Nothing with a date was found. Check that the folder holds your exports (see docs/download-your-data).")
    Path(args.out).write_text(page, encoding="utf-8")
    if args.json:
        Path(args.json).write_text(json.dumps({
            "photos": life.photos, "places": life.places, "visits": life.visits, "messages_i_wrote": life.sent, "talk": life.talk, "people": life.people,
            "posts": life.posts, "notes": life.notes, "work": life.work, "music_minutes": life.music, "watched": life.watched, "books": life.books,
            "books_without_a_date": life.undated_books,
            "calendar": life.calendar, "calls": [[day, text] for items in life.did.values() for day, _, text in items], "kept": life.kept, "searches": life.searches, "asked_ai": life.asked,
            "hours": life.hours, "moods": life.moods, "diary": life.diary, "stories": life.stories, "comments": life.comments,
            "periods": life.periods, "read": life.read, "not_read": life.skipped}, ensure_ascii=False, indent=1), encoding="utf-8")
    phone_file = args.snapshot or (Path(args.out).with_name("my-life.selfkeeper.json") if args.phone else None)
    if phone_file:
        Path(phone_file).write_text(json.dumps(snapshot(life), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {args.out}. Read: {counted(life.read)}" + (f". Not read: {counted(life.skipped)}" if life.skipped else ""))
    if args.phone:
        try:
            from . import send
        except ImportError:
            import send
        print(f"The file for your phone stays on this computer: {phone_file}. It holds everything on the page, so delete it when you no longer need it.")
        send.offer_in_terminal(phone_file)


if __name__ == "__main__":
    main()
