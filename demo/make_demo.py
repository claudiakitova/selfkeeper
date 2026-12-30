#!/usr/bin/env python3
"""Makes demo/exports: the exports of Irene Brooks, a person who doesn't exist (Berlin, 2019–2026).

    python demo/make_demo.py

Everything is invented and the same on every run. The exports copy the real formats closely: a Telegram Desktop export,
a WhatsApp chat, the text messages of her phone, a Google Takeout zip (photos with their .json files, Semantic Location History), the newer phone
Timeline export, Facebook posts with Meta's broken text encoding, Instagram posts, and a my_events.csv of her own notes.
In her chats, what she answers fits what she was asked (TALK), so her twin has real replies to learn from, and comes
minutes or a few hours later, now and then the next morning (answered).
Her last year and a bit (NEW: September 2025 to November 2026) was added later, with dice of its own, so that everything
before it stayed as it was. The same goes for what "Looking back" and "Stories I tell" need (LOOKED_UP and after it): six
years of searches that turn from English to German, more AI chats every year, a cello that went quiet in May 2026, and
a canoe that got away from her and Anna in 2019. None of it is in her chats, so every count of her messages stays as it was.
"""
import base64
import json
import random
import zipfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from xml.etree import ElementTree

OUT = Path(__file__).resolve().parent / "exports"
RNG = random.Random(42)
ME, ME_ID = "Irene Brooks", "user1000001"
NEW = ("2025-09", "2026-11")  # the months added later
TINY_JPEG = base64.b64decode(  # a 1×1 picture: every demo photo is this one, so the demo is the same on every computer
    "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////"
    "wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=")
PLACES = {"Berlin": (52.52, 13.40), "Lisbon": (38.72, -9.14), "Istanbul": (41.01, 28.98), "Tokyo": (35.68, 139.69), "Krakow": (50.06, 19.94)}
NEW_TRIPS = [("2026-05-14", 5, "Krakow", 18)]
TRIPS = [("2019-10-11", 4, "Krakow", 10), ("2021-08-13", 9, "Lisbon", 22), ("2022-07-02", 6, "Lisbon", 12),
         ("2023-05-19", 5, "Istanbul", 18), ("2025-04-05", 14, "Tokyo", 26)]
LINES_ME = ["See you at 7?", "Running late, sorry!", "How did it go?", "That's wonderful news", "I miss you", "Call me tonight?",
            "Just got home", "Look at this view", "Thank you, really", "Let's do Sunday", "I'm so tired today", "Haha, exactly"]
LINES_THEM = ["Sure!", "On my way", "It went well, I think", "Can't wait", "Miss you too", "Yes, after 8", "Sleep well",
              "So beautiful!", "Any time", "Sunday works", "Rest a bit", "Right?"]
FIRST = ["how did it go?", "just got home", "look at this view", "thinking of you", "are you free this week?", "guess what",
         "thank you for today"]  # what she writes when she writes first
TALK = {  # what each person writes to her and what she answers; some only fit certain months (from, until)
    # No birthday wishes here: these are drawn at random, so one would land on many dates that are nobody's birthday.
    "Anna Berg": [("Coffee on Saturday?", "yes! the usual place at 11?"), ("Did you get home ok?", "just got in. thank you for tonight ✨"),
                  ("Are you coming to book club?", "yes, but I'm only halfway through the book"),
                  ("I can't decide what to wear", "the green one. always the green one"), ("How are you holding up?", "tired, but good tired"),
                  ("Did the bakery reopen?", "yes, and the bread is even better"), ("Can you talk?", "give me ten minutes"),
                  ("Look at this view", "wow. take me with you next time"), ("Are you free tonight?", "after 7, yes"),
                  ("I miss you", "miss you too. come over this week?"),
                  ("What are you reading?", "Station Eleven. I can't put it down", "2020-04", "2020-05"),
                  ("How was Krakow?", "he showed me the street he grew up on", "2026-05", "2026-06")],
    "Mom": [("Did you eat today?", "yes Mom, a real dinner even"), ("Call me when you can", "tonight after work, I promise"),
            ("How is work?", "busy, but I like it"), ("Are you coming on Sunday?", "yes, I'll bring dessert"),
            ("It's cold, wear a scarf", "I'm wearing two"), ("How is Grandpa's knee?", "better. he walked to the garden today"),
            ("Send me a photo", "sending one now"), ("Good night, my dear", "good night, Mom ❤️"),
            ("Did you get the package?", "it came today, thank you!"), ("When will I see you?", "next weekend, I'll take the early train"),
            ("How are you?", "all good, Mom. I'll call you tonight"), ("Sleep well", "sleep well, Mom ❤️")],
    "Leo Hart": [("See you at 7?", "yes! I'll bring wine"), ("What do you want for dinner?", "pasta. it's always pasta"),
                 ("Running late, sorry", "no rush, I'm still at the studio"), ("I miss you", "miss you more. home by 8"),
                 ("How was your day?", "long. tell you over dinner"), ("Movie tonight?", "yes, you pick this time"),
                 ("Good morning", "morning ✨ coffee is on"), ("Did you see my keys?", "on the shelf by the door, as always"),
                 ("Love you", "love you too"), ("Are you home?", "ten minutes away"),
                 ("Shall we go to Lisbon again?", "yes. tomorrow, if you ask me", "2021-09"),
                 ("Did you feed Pixel?", "twice. she says it was once", "2024-03"),
                 ("Did the pot survive the kiln?", "one of two. a personal best", "2025-10")],
    "Daniel Ross": [("Can you send the file?", "sending it in five minutes"), ("Is the poster ready?", "almost. one more round on the colors"),
                    ("Meeting moved to 3", "works for me, thanks"), ("Did the client answer?", "not yet. I'll write to them again tomorrow"),
                    ("Lunch?", "yes, give me ten minutes"), ("Nice work on the layout", "thank you! that one was fun"),
                    ("Are you in tomorrow?", "yes, from 9"), ("Can you look at this?", "sure, send it over")],
    "Grandpa": [("How are you, sweetheart?", "I'm good, Grandpa! How is the knee?"), ("The tomatoes are ripe", "Save me some! I'm coming on Sunday"),
                ("Come visit soon", "Next weekend, I promise"), ("Did you get home safely?", "Yes, just in. Thank you for the soup"),
                ("Love you, sweetheart", "Love you too, Grandpa"), ("All good, the knee is better", "That's wonderful news"),
                ("I found your old drawings", "Keep them for me! I want to see them"),
                ("Thank you for Krakow, sweetheart", "Thank you for showing me your street", "2026-05", "2026-07")],
    "Nina Vogel": [("The shop smells the same, you should come by", "I will. Saturday?"), ("Found a book you'd love", "hide it under the counter for me"),
                   ("It's been ages!", "too long. how are you?"), ("Still drawing?", "every day. it's my job now", "2020-12"),
                   ("Are you in Berlin next week?", "yes! come over"), ("We put your poster in the window", "you didn't! send me a picture", "2021-09")],
    "Sofia Lind": [("Coffee this week?", "yes! Thursday?"), ("Loved your story!", "thank you! it was such a good day"),
                   ("Are you going to the opening?", "yes, see you there"), ("How was Istanbul?", "the ferries! I want to go back", "2023-05", "2023-07"),
                   ("Pixel is so cute", "she knows it, too", "2024-03"),
                   ("Clay first or coffee first?", "clay first, always", "2025-10")],
}
TALK_DICE = random.Random(11)  # its own dice, so the rest of the made-up data stays as it was
HOURS = {  # the hours a message of theirs makes sense in; any other message can come at any hour of the day
    "Good morning": (7, 9), "Good night, my dear": (21, 23), "Sleep well": (21, 23), "Movie tonight?": (17, 20), "See you at 7?": (9, 18),
    "What do you want for dinner?": (15, 19), "Are you free tonight?": (12, 18), "Did you eat today?": (18, 21), "Running late, sorry": (16, 19),
    "Did you get home ok?": (21, 23), "Did you get home safely?": (19, 22), "Lunch?": (11, 13), "How was your day?": (17, 20),
    "Meeting moved to 3": (9, 13), "Are you in tomorrow?": (14, 18), "Call me when you can": (9, 16), "How are you?": (9, 17), "Are you home?": (16, 21),
}
CAN_WAIT = {  # messages it is natural to answer the next morning
    "Love you, sweetheart", "How are you, sweetheart?", "The tomatoes are ripe", "I found your old drawings", "Come visit soon", "How are you holding up?",
    "What are you reading?", "Did the bakery reopen?", "How is work?", "How is Grandpa's knee?", "Did you get the package?", "Nice work on the layout",
    "Coffee this week?", "Loved your story!", "How was Istanbul?", "How was Krakow?", "Thank you for Krakow, sweetheart",
}
NEXT_MORNING = {"2025-08-16"}  # messages of this day are answered the next morning, whatever the dice say
TIME_DICE = random.Random(5)


def months(first, last):
    year, month = map(int, first.split("-"))
    while f"{year}-{month:02d}" <= last:
        yield year, month
        month += 1
        if month == 13:
            year, month = year + 1, 1


def moment(year, month, dice=RNG):
    return datetime(year, month, dice.randint(1, 28), dice.randint(8, 23), dice.randint(0, 59), dice.randint(0, 59))


def converse(turns, name, hers=FIRST, theirs=LINES_THEM, dice=TALK_DICE):
    """What each message of a chat says. `turns` are (when, mine), oldest first. Where she answers a message the same day
    or the next, the two are one of TALK's exchanges; the rest is small talk."""
    said = []
    for n, (when, mine) in enumerate(turns):
        before = turns[n - 1] if n else None
        if mine and before and not before[1] and (when.date() - before[0].date()).days <= 1:
            month = f"{when:%Y-%m}"
            asked, answer = dice.choice([pair for pair in TALK[name] if "".join(pair[2:3]) <= month <= ("".join(pair[3:4]) or "9999")])[:2]
            said[-1] = asked
            said.append(answer)
        else:
            said.append(dice.choice(hers if mine else theirs))
    return said


def answered(turns, said, dice=TIME_DICE):
    """The chat's times again, so an answer comes when a person would answer: `turns` and `said` as in converse. Every
    message of theirs keeps its day. An answer that came the next day or hours later comes on their day, most often
    within minutes, and a few still come the next morning. The order never changes."""
    times = [when for when, _ in turns]
    talked = {pair[0] for each in TALK.values() for pair in each}
    apart = timedelta(minutes=11)  # more than the pause that ends a run of messages, so two runs never become one
    for n in range(1, len(turns)):
        if not turns[n][1] or turns[n - 1][1] or (turns[n][0].date() - turns[n - 1][0].date()).days > 1 or said[n - 1] not in talked:
            continue
        theirs, day = times[n - 1], times[n - 1].replace(hour=0, minute=0, second=0)
        late = turns[n][0].date() > theirs.date()
        if theirs.month != times[n].month:
            continue  # a message answered in the next month stays, so every month keeps its count
        morning = late and said[n - 1] in CAN_WAIT and (f"{day:%Y-%m-%d}" in NEXT_MORNING or dice.random() < 0.25)
        start, end = (21, 23) if morning else HOURS.get(said[n - 1], (theirs.hour, theirs.hour))
        first = max(day + timedelta(hours=start), times[n - 2] + apart if n > 1 else day)
        after = times[n + 1] - apart if n + 1 < len(turns) else day + timedelta(days=3)
        last = min(day + timedelta(hours=end), after - apart)
        if not start <= theirs.hour < max(end, start + 1) and first < last:
            theirs = first + timedelta(seconds=dice.randint(0, int((last - first).total_seconds())))
        if morning:
            wake = day + timedelta(days=1, hours=7, minutes=dice.randint(20, 170))
            if wake < after:
                times[n - 1], times[n] = theirs, wake
            continue
        if not late and theirs == times[n - 1] and times[n] - theirs <= timedelta(hours=3):
            continue  # already natural
        gap = dice.choices([dice.randint(60, 900), dice.randint(900, 5400), dice.randint(5400, 14400)], [65, 25, 10])[0]
        room = int((min(day + timedelta(hours=23, minutes=59), after) - theirs).total_seconds())
        if room < 60:
            continue
        times[n - 1], times[n] = theirs, theirs + timedelta(seconds=gap if gap < room else min(room, 600))
    return times


HOME_AGAIN = datetime(2026, 5, 19)  # the day after the trip to Krakow with Grandpa


def once_home(times, said):
    """Nobody asks how Krakow was before she is back: such a question and its answer change places with the first two that go
    together after the trip. Nothing else moves, so every count and every other message stays as it was."""
    said = list(said)
    pairs = {pair[:2] for each in TALK.values() for pair in each}
    of_trip = {pair for pair in pairs if "Krakow" in pair[0]}
    for n in range(len(said) - 1):
        if times[n] < HOME_AGAIN and (said[n], said[n + 1]) in of_trip:
            later = next(m for m in range(n + 2, len(said) - 1) if times[m] >= HOME_AGAIN and (said[m], said[m + 1]) in pairs - of_trip)
            said[n:n + 2], said[later:later + 2] = said[later:later + 2], said[n:n + 2]
    return said


def added(name, seed, low, high, hers=FIRST, theirs=LINES_THEM, share=0.5):
    """A chat in the months added later: (when, mine, text), oldest first."""
    dice = random.Random(seed)
    turns = sorted((moment(year, month, dice), dice.random() < share) for year, month in months(*NEW) for _ in range(dice.randint(low, high)))
    turns.append((datetime(2026, 11, 29, 19, 5 + seed % 40), False))  # the chats end with the last Sunday of November
    turns.append((datetime(2026, 11, 29, 19, 9 + seed % 40), True))
    said = converse(turns, name, hers, theirs, dice)
    times = answered(turns, said, dice)
    return [(when, mine, text) for when, (_, mine), text in zip(times, turns, once_home(times, said))]


# Nina from the bookshop writes for a few months, then not for half a year: (first month, last month) of each time
NOW_AND_THEN = [("2019-04", "2019-08"), ("2020-03", "2020-05"), ("2020-12", "2021-01"), ("2021-09", "2021-11"), ("2022-06", "2022-07"),
                ("2023-02", "2023-04"), ("2023-11", "2023-12"), ("2024-07", "2024-09"), ("2025-03", "2025-04"), ("2025-12", "2026-02"), ("2026-09", "2026-11")]


def now_and_then():
    """A friend who comes and goes, so that not everyone in Irene's life is equally sure to be there next year."""
    dice = random.Random(21)
    turns = sorted((moment(year, month, dice), dice.random() < 0.5) for first, last in NOW_AND_THEN for year, month in months(first, last)
                   for _ in range(dice.randint(2, 6)))
    said = converse(turns, "Nina Vogel", FIRST, LINES_THEM, dice)
    return [{"id": 200000 + n, "type": "message", "date": when.isoformat(), "date_unixtime": str(int(when.replace(tzinfo=timezone.utc).timestamp())),
             "from": ME if mine else "Nina Vogel", "from_id": ME_ID if mine else "user2000008", "text": text}
            for n, (when, (_, mine), text) in enumerate(zip(answered(turns, said, dice), turns, said))]


def telegram():
    people = [  # name, id, first month, last month, messages a month (low, high)
        ("Anna Berg", "user2000002", "2019-01", "2025-08", (8, 24)),
        ("Mom", "user2000003", "2019-01", "2025-08", (5, 14)),
        ("Leo Hart", "user2000004", "2021-03", "2025-08", (10, 18)),
        ("Daniel Ross", "user2000005", "2020-12", "2024-06", (2, 7)),
    ]
    chats, number = [], 1
    for name, user_id, first, last, (low, high) in people:
        messages = []
        for year, month in months(first, last):
            count = RNG.randint(low, high) * (3 if name == "Leo Hart" and f"{year}-{month:02d}" < "2022-04" else 1)  # new love talks more
            for _ in range(count):
                mine = RNG.random() < 0.5
                when = moment(year, month)
                if name == "Leo Hart" and (year, month) == (2021, 3):
                    when = when.replace(day=RNG.randint(14, 28))  # they met on March 14
                messages.append({"id": number, "type": "message", "date": when.isoformat(), "date_unixtime": str(int(when.replace(tzinfo=timezone.utc).timestamp())),
                                 "from": ME if mine else name, "from_id": ME_ID if mine else user_id,
                                 "text": RNG.choice(LINES_ME if mine else LINES_THEM)})
                number += 1
        messages.sort(key=lambda m: m["date"])
        turns = [(datetime.fromisoformat(m["date"]), m["from"] == ME) for m in messages]
        said = converse(turns, name)
        for message, text, when in zip(messages, said, answered(turns, said)):
            message.update(date=when.isoformat(), date_unixtime=str(int(when.replace(tzinfo=timezone.utc).timestamp())), text=text)
            if name == "Leo Hart" and "2021-08-13" <= message["date"][:10] <= "2021-08-21" and "at the studio" in text:
                message["text"] = "no rush, I'm by the river"  # she was in Lisbon
        if last == "2025-08":  # the months added later; their numbers follow all the others
            for when, mine, text in added(name, int(user_id[-1]), low, high):
                messages.append({"id": 50000 + int(user_id[-1]) * 10000 + len(messages), "type": "message", "date": when.isoformat(),
                                 "date_unixtime": str(int(when.replace(tzinfo=timezone.utc).timestamp())),
                                 "from": ME if mine else name, "from_id": ME_ID if mine else user_id, "text": text})
        if name == "Leo Hart":
            text_messages(name, messages)
            continue
        chats.append({"name": name, "type": "personal_chat", "id": int(user_id[4:]), "messages": messages})
    chats.append({"name": "Nina Vogel", "type": "personal_chat", "id": 2000008, "messages": now_and_then()})
    group = []
    for year, month in months("2019-06", "2023-12"):
        for _ in range(RNG.randint(3, 8)):
            who = RNG.choice([(ME, ME_ID), ("Anna Berg", "user2000002"), ("Kai", "user2000006"), ("Rosa", "user2000007")])
            when = moment(year, month)
            group.append({"id": number, "type": "message", "date": when.isoformat(), "date_unixtime": str(int(when.replace(tzinfo=timezone.utc).timestamp())),
                          "from": who[0], "from_id": who[1], "text": RNG.choice(["Chapter 5 tonight?", "Loved the ending", "Next book?"])})
            number += 1
    chats.append({"name": "Book club", "type": "private_group", "id": 3000001, "messages": sorted(group, key=lambda m: m["date"])})
    data = {"about": "Here is the data you requested.", "personal_information": {"user_id": 1000001, "first_name": "Irene", "last_name": "Brooks"},
            "chats": {"about": "This page lists all chats from this export.", "list": chats}}
    path = OUT / "telegram" / "DataExport_2026-12-01" / "result.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8", newline="\n")


def text_messages(name, messages):
    """Her chat with Leo is on her phone, in Messages: a file of the "SMS Backup & Restore" app. The number is one of those kept
    free for films and books in Berlin, and never reaches the page."""
    root = ElementTree.Element("smses", count=str(len(messages)))
    for message in messages:
        ElementTree.SubElement(root, "sms", address="+493023125014", date=message["date_unixtime"] + "000", type="2" if message["from"] == ME else "1",
                               body=message["text"], read="1", contact_name=name)
    path = OUT / "text-messages" / "sms-20261201000000.xml"
    path.parent.mkdir(parents=True, exist_ok=True)
    ElementTree.indent(root)
    path.write_bytes(ElementTree.tostring(root, encoding="utf-8", xml_declaration=True) + b"\n")


def whatsapp():
    hers = ["Hi Grandpa! How are you feeling?", "Sending you a photo of the garden", "Love you"]
    his = ["All good, the knee is better", "Lovely!", "Come visit soon", "Love you too, sweetheart"]
    turns = []
    for year, month in months("2020-03", "2025-08"):
        stamps = sorted(moment(year, month) for _ in range(RNG.randint(6, 18)))
        for when in stamps:
            mine = RNG.random() < 0.55
            RNG.choice(hers if mine else his)  # a draw kept, so the rest of the made-up data stays as it was
            turns.append((when, mine))
    said = converse(turns, "Grandpa", hers, his)
    lines = [f"{when:%d.%m.%Y, %H:%M} - {ME if mine else 'Grandpa'}: {text}"
             for when, (_, mine), text in zip(answered(turns, said), turns, said)]
    lines += [f"{when:%d.%m.%Y, %H:%M} - {ME if mine else 'Grandpa'}: {text}" for when, mine, text in added("Grandpa", 9, 6, 14, hers, his, 0.55)]
    path = OUT / "whatsapp" / "WhatsApp Chat with Grandpa.txt"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")


def put(archive, name, data):
    """A zip member with a fixed date, so the demo zip is the same on every run."""
    info = zipfile.ZipInfo(name, date_time=(2026, 12, 1, 0, 0, 0))
    info.create_system = 3  # the same on Windows, Mac and Linux
    info.external_attr = 0o644 << 16
    info.compress_type = zipfile.ZIP_STORED  # stored, not compressed: compression differs between computers
    archive.writestr(info, data)


def picture():
    for _ in range(3):  # three draws per photo, kept so the rest of the made-up data stays as it was
        RNG.randint(60, 220)
    return TINY_JPEG


def takeout():
    shots = []
    for year, month in months("2019-01", "2025-08"):
        for _ in range(RNG.randint(1, 3)):
            shots.append((moment(year, month), "Berlin"))
    for start, days, city, count in TRIPS:
        first = datetime.fromisoformat(start)
        shots += [(first + timedelta(days=RNG.randint(0, days - 1), hours=RNG.randint(9, 20), minutes=RNG.randint(0, 59)), city)
                  for _ in range(count)]
    # the photos added later, taken from other dice: the ones above keep theirs
    dice = random.Random(31)
    extra = [(moment(year, month, dice), "Berlin") for year, month in months(*NEW) for _ in range(dice.randint(1, 4))]
    for start, days, city, count in NEW_TRIPS:
        first = datetime.fromisoformat(start)
        extra += [(first + timedelta(days=n % days, hours=dice.randint(9, 20), minutes=dice.randint(0, 59)), city) for n in range(count)]
    path = OUT / "takeout-20261201T000000Z-001.zip"
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as archive:
        for when, city in sorted(shots):
            name = f"Takeout/Google Photos/Photos from {when.year}/IMG_{when:%Y%m%d_%H%M%S}.jpg"
            lat, lon = PLACES[city]
            put(archive, name, picture())
            put(archive, name + ".json", json.dumps({
                "title": name.rsplit("/", 1)[1], "photoTakenTime": {"timestamp": str(int(when.replace(tzinfo=timezone.utc).timestamp()))},
                "geoData": {"latitude": round(lat + RNG.uniform(-0.04, 0.04), 5), "longitude": round(lon + RNG.uniform(-0.04, 0.04), 5),
                            "altitude": 0.0}}, indent=1))
        for when, city in sorted(extra):
            name = f"Takeout/Google Photos/Photos from {when.year}/IMG_{when:%Y%m%d_%H%M%S}.jpg"
            lat, lon = PLACES[city]
            put(archive, name, TINY_JPEG)
            put(archive, name + ".json", json.dumps({
                "title": name.rsplit("/", 1)[1], "photoTakenTime": {"timestamp": str(int(when.replace(tzinfo=timezone.utc).timestamp()))},
                "geoData": {"latitude": round(lat + dice.uniform(-0.04, 0.04), 5), "longitude": round(lon + dice.uniform(-0.04, 0.04), 5),
                            "altitude": 0.0}}, indent=1))
        visits = {"2021/2021_AUGUST.json": [("2021-08-14T10:12:00Z", "Belém Tower", 38.6916, -9.2160), ("2021-08-15T19:40:00Z", "LX Factory", 38.7036, -9.1784),
                                             ("2021-08-17T11:05:00Z", "Sintra", 38.7979, -9.3906)],
                  "2022/2022_JULY.json": [("2022-07-03T12:30:00Z", "Time Out Market", 38.7071, -9.1458), ("2022-07-05T09:15:00Z", "Cascais", 38.6979, -9.4215)],
                  "2023/2023_MAY.json": [("2023-05-20T10:00:00Z", "Galata Tower", 41.0256, 28.9742), ("2023-05-21T13:20:00Z", "Kadıköy Market", 40.9910, 29.0270),
                                          ("2023-05-22T16:45:00Z", "Princes' Islands", 40.8740, 29.0890)]}
        for name, items in visits.items():
            put(archive, f"Takeout/Location History (Timeline)/Semantic Location History/{name}", json.dumps({"timelineObjects": [
                {"placeVisit": {"location": {"latitudeE7": int(lat * 1e7), "longitudeE7": int(lon * 1e7), "name": place},
                                "duration": {"startTimestamp": start}}} for start, place, lat, lon in items]}, ensure_ascii=False, indent=1))
        keep = [("2021-08-10", "Lisbon list", "Belém, LX Factory, Sintra, pastéis de nata everywhere"),
                ("2022-03-20", "Moving checklist", "boxes, internet, change address, plants last"),
                ("2025-03-28", "Japan", "rail pass, Kyoto day trip, the teahouse Anna recommended"),
                ("2026-05-09", "Krakow with Grandpa", "his pills, the good hat, the address of the old house")]
        for index, (day, title, text) in enumerate(keep):
            stamp = int(datetime.fromisoformat(day).replace(hour=19, tzinfo=timezone.utc).timestamp() * 1_000_000)
            put(archive, f"Takeout/Keep/note{index + 1}.json", json.dumps({"title": title, "textContent": text, "isTrashed": False,
                                                                                "createdTimestampUsec": stamp}, ensure_ascii=False))
    # the newer Timeline export comes from the phone itself, with coordinates and no place names
    segments = [{"startTime": f"2025-04-{day:02d}T10:00:00.000+09:00", "endTime": f"2025-04-{day:02d}T18:00:00.000+09:00",
                 "visit": {"topCandidate": {"placeLocation": {"latLng": f"{35.68 + RNG.uniform(-0.05, 0.05):.4f}°, {139.69 + RNG.uniform(-0.05, 0.05):.4f}°"}}}}
                for day in range(5, 18)]
    segments += [{"startTime": "2025-04-12T09:00:00.000+09:00", "visit": {"topCandidate": {"placeLocation": {"latLng": "34.9858°, 135.7588°"}}}}]  # a day in Kyoto
    (OUT / "Timeline.json").write_text(json.dumps({"semanticSegments": segments}, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")


def meta(text):
    """Meta's exports write UTF-8 as if it were Latin-1; the demo copies that, so the fix gets shown."""
    return text.encode("utf-8").decode("latin-1")


def social():
    posts = [("2019-03-02", "First day at the bookshop. Smells like paper and coffee."), ("2019-09-02", "Back to school: evening design course, twice a week. I want to make things, not just sell them."),
             ("2019-10-13", "Krakow in the fall is unreal."), ("2020-04-11", "Week four at home. Baking bread like everyone else."),
             ("2020-12-01", "I'm a designer now. Officially!"), ("2021-05-09", "Happy birthday, Mom! Thank you for everything."),
             ("2021-08-16", "Lisbon, you have my heart."), ("2022-04-02", "Boxes everywhere. We wanted a home with room for both our desks."),
             ("2023-06-18", "Grandpa turned 90 today. Four generations around one table."), ("2024-03-10", "Meet Pixel. She owns us now."),
             ("2025-04-15", "Two weeks in Japan, and I want to stay forever."),
             ("2025-12-24", "Nine people, one small kitchen, one very interested cat."),
             ("2026-05-16", "Grandpa found the street he grew up on. The door is still green."), *TOLD["Facebook"]]
    facebook = [{"timestamp": int(datetime.fromisoformat(day).replace(hour=12, tzinfo=timezone.utc).timestamp()), "data": [{"post": meta(text)}],
                 "title": meta("Irene Brooks updated her status.")} for day, text in sorted(posts)]
    path = OUT / "facebook-irene" / "your_activity_across_facebook" / "posts" / "your_posts__check_ins__photos_and_videos_1.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(facebook, indent=1), encoding="utf-8", newline="\n")  # ASCII escapes, as Meta writes them
    captions = [("2021-08-14", "Pastéis de nata, day one of many"), ("2022-07-04", "Same city, one year later"), ("2023-05-21", "Ferry to Kadıköy"),
                ("2024-03-12", "Pixel's first sunbeam"), ("2025-04-08", "Cherry blossoms, finally"), ("2025-04-12", "Kyoto mornings"),
                ("2025-11-17", "My first bowl that didn't crack"), ("2026-05-15", "Krakow with the best guide I know")]
    instagram = [{"media": [{"uri": f"media/posts/{day[:7].replace('-', '')}/{index}.jpg",
                             "creation_timestamp": int(datetime.fromisoformat(day).replace(hour=15, tzinfo=timezone.utc).timestamp()),
                             "title": meta(text)}]} for index, (day, text) in enumerate(captions)]
    path = OUT / "instagram-irene" / "your_instagram_activity" / "content" / "posts_1.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(instagram, indent=1), encoding="utf-8", newline="\n")


def notes():
    (OUT / "my_events.csv").write_text("date,title,note\n"
                                       "2019-03-01,Started at the bookshop,The one on the corner of my street.\n"
                                       "2019-09-02,Started an evening design course,Twice a week after work.\n"
                                       "2020-12-01,First design job,Junior designer at a small studio.\n"
                                       "2021-03-14,Met Leo,At Anna's birthday party.\n"
                                       "2022-04-01,Moved in with Leo,The apartment near the park.\n"
                                       "2023-06-18,Grandpa turned 90,The whole family came.\n"
                                       "2024-03-09,Adopted Pixel the cat,\n"
                                       "2025-04-05,Two weeks in Japan,Tokyo and a day in Kyoto.\n"
                                       "2025-10-06,Started a pottery class,\"Mondays after work, with Sofia.\"\n"
                                       "2026-05-14,Krakow with Grandpa,He showed me the street he grew up on.\n", encoding="utf-8", newline="\n")


def more():
    """Instagram messages, X, a calendar, Spotify, Netflix, Goodreads and LinkedIn."""
    messages, turns = [], []
    for year, month in months("2023-02", "2025-08"):
        for _ in range(RNG.randint(2, 6)):
            when = moment(year, month)
            mine = RNG.random() < 0.5
            RNG.choice(["Coffee this week?", "Loved your story!", "Yes! Thursday?", "Pixel says hi"])  # a draw kept, as above
            messages.append({"sender_name": meta(ME if mine else "Sofia Lind"), "timestamp_ms": int(when.replace(tzinfo=timezone.utc).timestamp() * 1000)})
            turns.append((when, mine, messages[-1]))
    turns.sort(key=lambda turn: turn[0])
    small = ["this made me think of you", "are you around this week?", "that looks so good"]
    talk = [turn[:2] for turn in turns]
    said = converse(talk, "Sofia Lind", small, ["Yes! Thursday?", "Pixel says hi", "So good!"])
    for (_, _, message), text, when in zip(turns, said, answered(talk, said)):
        message.update(content=meta(text), timestamp_ms=int(when.replace(tzinfo=timezone.utc).timestamp() * 1000))
    messages += [{"sender_name": meta(ME if mine else "Sofia Lind"), "timestamp_ms": int(when.replace(tzinfo=timezone.utc).timestamp() * 1000), "content": meta(text)}
                 for when, mine, text in added("Sofia Lind", 12, 2, 6, small, ["Yes! Thursday?", "Pixel says hi", "So good!"])]
    thread = {"participants": [{"name": meta("Sofia Lind")}, {"name": meta(ME)}], "messages": sorted(messages, key=lambda m: -m["timestamp_ms"]),
              "title": meta("Sofia Lind"), "thread_path": "inbox/sofialind_1029384756"}
    path = OUT / "instagram-irene" / "your_instagram_activity" / "messages" / "inbox" / "sofialind_1029384756" / "message_1.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(thread, indent=1), encoding="utf-8", newline="\n")

    tweets = [("2019-05-04", "Shelving poetry today. Best part of the job."), ("2019-11-20", "RT @designweekly: 10 posters that changed design"),
              ("2020-03-28", "Day 14 of staying home. Learned to make sourdough. Learned to fail at sourdough."),
              ("2021-01-15", "First real client feedback: \"we love it, change everything\". Welcome to design."),
              ("2022-09-03", "RT @berlinevents: Museum night this Saturday"), ("2023-05-22", "Istanbul ferries are the best commute in the world."),
              ("2024-06-11", "Senior designer! Still can't believe it.")]
    items = [{"tweet": {"created_at": datetime.fromisoformat(day).replace(hour=10, tzinfo=timezone.utc).strftime("%a %b %d %H:%M:%S +0000 %Y"),
                        "full_text": text, "id_str": str(1000 + index)}} for day, index, text in sorted((day, index, text) for index, (day, text) in enumerate(tweets + CELLO + TOLD["X"]))]
    path = OUT / "twitter-irene" / "data" / "tweets.js"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("window.YTD.tweets.part0 = " + json.dumps(items, indent=1), encoding="utf-8", newline="\n")

    # an event without an hour is of the whole day
    events = [("20190902T190000", "Design course: first evening"), ("20200115T084500", "Dentist"), ("20200313", "Anna's birthday"), ("20210313T180000", "Anna's birthday party"),
              ("20210813T094000", "Flight to Lisbon"), ("20220401", "Moving day"), ("20230519T112500", "Flight to Istanbul"), ("20230618T150000", "Grandpa's 90th"),
              ("20240309T110000", "Pick up Pixel from the shelter"), ("20240611T100000", "Review with the studio"), ("20250405T131000", "Flight to Tokyo"),
              ("20251006T190000", "Pottery class: first evening"), ("20251013T190000", "Pottery class"), ("20260313", "Anna's birthday"), ("20260514T083000", "Train to Krakow")]
    repeats = {"Pottery class": "FREQ=WEEKLY;UNTIL=20260629T220000Z"}  # Mondays, until the summer
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Demo//EN"]
    for index, (day, title) in enumerate(events):
        lines += ["BEGIN:VEVENT", f"UID:demo-{index}@example.com", "DTSTAMP:20261201T000000Z",
                  f"DTSTART;TZID=Europe/Berlin:{day}" if "T" in day else f"DTSTART;VALUE=DATE:{day}", *([f"RRULE:{repeats[title]}"] if title in repeats else []),
                  f"SUMMARY:{title.replace(',', chr(92) + ',')}", "END:VEVENT"]
    path = OUT / "calendar-irene" / "Irene Brooks.ics"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\r\n".join(lines + ["END:VCALENDAR"]) + "\r\n", encoding="utf-8", newline="\n")

    eras = [("2019-01", "2020-12", ["Radiohead", "Björk", "Portishead"]), ("2021-01", "2022-12", ["Fleetwood Mac", "Tame Impala", "Radiohead"]),
            ("2023-01", "2025-03", ["Khruangbin", "Fleetwood Mac", "Nils Frahm"]), ("2025-04", "2025-08", ["Ryuichi Sakamoto", "Khruangbin", "Nils Frahm"])]
    plays = []
    for first, last, artists in eras:
        for year, month in months(first, last):
            for _ in range(4):
                artist = RNG.choices(artists, weights=[5, 3, 2])[0]
                plays.append({"ts": moment(year, month).strftime("%Y-%m-%dT%H:%M:%SZ"), "master_metadata_album_artist_name": artist,
                              "master_metadata_track_name": "a song", "ms_played": RNG.randint(90_000, 300_000)})
    dice = random.Random(37)
    for year, month in months(*NEW):
        for _ in range(4):
            artist = dice.choices(["Arooj Aftab", "Ryuichi Sakamoto", "Khruangbin"], weights=[5, 3, 2])[0]
            plays.append({"ts": moment(year, month, dice).strftime("%Y-%m-%dT%H:%M:%SZ"), "master_metadata_album_artist_name": artist,
                          "master_metadata_track_name": "a song", "ms_played": dice.randint(90_000, 300_000)})
    path = OUT / "spotify-irene" / "Spotify Extended Streaming History" / "Streaming_History_Audio_2019-2026_0.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(plays, ensure_ascii=False), encoding="utf-8", newline="\n")

    path = OUT / "netflix-irene" / "CONTENT_INTERACTION" / "ViewingActivity.csv"
    path.parent.mkdir(parents=True, exist_ok=True)
    shows = [("2020-04-02", "Dark: Season 1: Secrets"), ("2020-04-03", "Dark: Season 1: Lies"), ("2020-04-09", "Dark: Season 2: Beginnings and Endings"),
             ("2021-06-12", "The Queen's Gambit: Limited Series: Openings"), ("2022-11-25", "Wednesday: Season 1: Wednesday's Child Is Full of Woe"),
             ("2024-01-20", "Shōgun: Season 1: Anjin"), ("2025-02-14", "Pachinko: Season 1: Chapter One"), ("2026-01-10", "Dark: Season 3: Deja-vu")]
    path.write_text("Profile Name,Start Time,Duration,Title\n" + "".join(f"Irene,{day} 21:00:00,00:48:00,\"{title}\"\n" for day, title in shows), encoding="utf-8", newline="\n")

    (OUT / "goodreads_library_export.csv").write_text(
        "Book Id,Title,Author,Date Read,Exclusive Shelf\n"
        "1,The Design of Everyday Things,Don Norman,2019/10/02,read\n"
        "2,Station Eleven,Emily St. John Mandel,2020/05/17,read\n"
        "3,Klara and the Sun,Kazuo Ishiguro,2021/04/11,read\n"
        "4,Pachinko,Min Jin Lee,2023/02/26,read\n"
        "5,Tomorrow and Tomorrow and Tomorrow,Gabrielle Zevin,2024/08/03,read\n"
        "6,Kitchen,Banana Yoshimoto,2025/04/16,read\n"
        "7,Some book for later,Someone,,to-read\n"
        "8,Momo,Michael Ende,,read\n"
        "9,The Little Prince,Antoine de Saint-Exupéry,,read\n"
        "10,Pippi Longstocking,Astrid Lindgren,,read\n"
        "11,Piranesi,Susanna Clarke,2026/01/18,read\n"
        "12,The Housekeeper and the Professor,Yoko Ogawa,2026/08/09,read\n", encoding="utf-8", newline="\n")

    path = OUT / "linkedin-irene" / "Positions.csv"  # her sales version: "Designer", where her own note says junior designer
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("Company Name,Title,Description,Location,Started On,Finished On\n"
                    "Lumen Studio,Senior Designer,,Berlin,Jun 2024,\n"
                    "Studio Kran,Designer,,Berlin,Dec 2020,May 2024\n"
                    "Corner Books,Bookseller,,Berlin,Mar 2019,Nov 2020\n", encoding="utf-8", newline="\n")


# ---------- what My story looks back on: slow changes, a theme that went quiet, a story told again and again ----------

CELLO = [("2024-07-14", "I rented a cello. The neighbors don't know yet."), ("2024-10-27", "Three months of cello, and the cat listens now."),
         ("2025-03-02", "First whole song on the cello. Slow, but whole."), ("2025-09-21", "Plans for today: the cello, soup, nothing else."),
         ("2026-03-22", "The cello and I got along today. Nobody upstairs complained."), ("2026-05-08", "The cello needs a new string. The shop by the canal has them."),
         ("2026-11-27", "First frost. Pixel watched it from the radiator.")]  # the last one has no cello in it: X goes on without it
TOLD = {"X": [("2019-07-21", "The canoe went down the river without Anna and me today. She says it was my knot."), ("2020-07-19", "One year since the canoe. I still look for it on every river."),
              ("2021-06-06", "Told Leo about the canoe. He wanted a map."), ("2023-10-08", "The canoe story has ducks in it now. Nobody knows who added them."),
              ("2024-07-21", "Five years, and the canoe is still out there."), ("2025-10-26", "Told Sofia about the canoe. She didn't believe the ducks."),
              ("2026-03-08", "Heard the canoe story from somebody who wasn't there. It's better now.")],
        "Facebook": [("2019-10-27", "Anna told the whole table about the canoe. In her version I was steering."), ("2022-06-26", "Saw a green canoe today and waved, just in case.")]}

GERMAN = {2021: 5, 2022: 12, 2023: 28, 2024: 50, 2025: 70, 2026: 87}  # of a hundred; some say nothing of a language, so the app counts 12, 47 and 84 in 2022, 2024 and 2026
LOOKED_UP = [  # what she looks up in English and in German; the months it is looked up in, when it has a season; "cat": since Pixel
    ("weather this week", "wetter diese woche"), ("train to potsdam", "zug nach potsdam"), ("train to leipzig schedule", "zug nach leipzig fahrplan"), ("library opening hours", "öffnungszeiten bibliothek"),
    ("flea market on sunday", "flohmarkt am sonntag"), ("how to repair a lamp", "lampe reparieren anleitung"), ("candle wax on a tablecloth", "kerzenwachs aus tischdecke entfernen"),
    ("how to hang a heavy mirror", "schweren spiegel aufhängen wie"), ("descale a kettle with vinegar", "wasserkocher entkalken mit essig"), ("bike tire keeps going flat", "fahrrad ständig platt warum"),
    ("used bookshelf near me", "gebrauchtes bücherregal in der nähe"), ("how to get a sticker off glass", "aufkleber von glas entfernen"), ("museums open on monday", "museum montag geöffnet"),
    ("how long do boiled eggs keep", "gekochte eier wie lange haltbar"), ("where to take old paint", "alte farbe wohin bringen"), ("is the post office open on saturday", "post samstag geöffnet"),
    ("how to fold a fitted sheet", "spannbettlaken falten wie"), ("quiet cafe to work in", "ruhiges café zum arbeiten"), ("print large posters", "große plakate drucken"),
    ("difference between offset and riso", "unterschied zwischen offset und riso"), ("good paper for posters", "gutes papier für plakate"), ("font for signs easy to read", "schrift für schilder gut lesbar"),
    ("shades of dark green names", "dunkelgrün welche farbtöne"), ("how to scan old slides", "alte dias einscannen wie"), ("rice and water ratio", "reis wie viel wasser"), ("easy lentil soup", "linsensuppe einfach"),
    ("potato salad without mayonnaise", "kartoffelsalat ohne mayonnaise"), ("pancakes without eggs", "pfannkuchen ohne ei"), ("what to make with chickpeas", "was kochen mit kichererbsen"),
    ("bakery open on sunday near me", "bäckerei sonntag geöffnet"), ("walk around the lake how long", "spaziergang um den see wie lange"), ("trains this weekend", "züge am wochenende"),
    ("day ticket for two", "tageskarte für zwei"), ("how to paint a shelf white", "regal weiß streichen wie"), ("squeaky door what helps", "tür quietscht was hilft"), ("draft from the window", "fenster zieht was hilft"),
    ("how to clean a wool sweater", "wollpullover waschen wie"), ("oven how to clean without chemicals", "backofen reinigen ohne chemie"), ("what goes in the yellow bin", "was kommt in die gelbe tonne"),
    ("how to keep basil alive", "basilikum gießen wie oft"), ("quiet dishwasher which one", "leise spülmaschine welche"), ("desk lamp warm light", "schreibtischlampe warmes licht"),
    ("balcony tomatoes when to plant", "tomaten auf dem balkon pflanzen wann", (3, 4, 5)), ("asparagus soup how to make", "spargelsuppe wie kochen", (4, 5, 6)), ("balcony flowers for shade", "balkonblumen für den schatten", (4, 5)),
    ("when do the clocks change", "wann ist zeitumstellung", (3, 10)), ("rhubarb crumble how long", "rhabarberkuchen wie lange backen", (4, 5, 6)), ("clear lake near berlin", "klarer see in der nähe", (6, 7, 8)),
    ("how to keep an apartment cool", "wohnung kühl halten wie", (6, 7, 8)), ("where to pick strawberries", "erdbeeren selbst pflücken wo", (6, 7)), ("ferry schedule wannsee", "fähre wannsee fahrplan", (5, 6, 7, 8, 9)),
    ("fruit flies what helps", "fruchtfliegen was hilft", (7, 8, 9)), ("outdoor movies tonight", "freiluftkino heute", (6, 7, 8)), ("pumpkin soup without cream", "kürbissuppe ohne sahne", (9, 10, 11)),
    ("where to find chestnuts", "kastanien sammeln wo", (9, 10)), ("plum cake how long in the oven", "pflaumenkuchen wie lange backen", (8, 9)), ("fall colors when", "wann färben sich die blätter", (9, 10)),
    ("quiet christmas market", "weihnachtsmarkt wo ist es ruhig", (11, 12)), ("how to dry wet boots", "nasse schuhe trocknen wie", (1, 2, 11, 12)), ("snow this week", "schnee diese woche", (1, 2, 12)),
    ("gingerbread how long does it keep", "lebkuchen wie lange haltbar", (11, 12)), ("wool socks which are warm", "warme wollsocken welche", (1, 2, 11, 12)), ("cat hair on the sofa", "katzenhaare vom sofa entfernen", "cat"),
    ("why does my cat sleep on the keyboard", "warum schläft die katze auf der tastatur", "cat"), ("cat grass how to grow", "katzengras selber ziehen", "cat"), ("how high should a scratching post be", "kratzbaum wie hoch", "cat"),
]
HOBBIES = [  # what she was into, and the months: the cello stopped in May 2026, half of the others came back a year later
    ([("2024-07", "2026-05")], [("cello for beginners", "cello für anfänger"), ("cello strings which last", "cello saiten welche"), ("easy cello pieces", "leichte cello stücke"), ("how to hold a cello bow", "cello bogen halten wie"),
                                ("rent or buy a cello", "cello mieten oder kaufen"), ("how often to tune a cello", "cello stimmen wie oft"), ("practice the cello quietly", "cello leise üben")]),
    ([("2023-04", "2024-08"), ("2025-09", "2026-01")], [("tennis for beginners", "tennis für anfänger"), ("tennis court near me", "tennis in der nähe"), ("tennis rules in short", "tennis regeln einfach"), ("tennis in the rain", "tennis bei regen")]),
    ([("2021-03", "2022-06"), ("2023-07", "2023-11")], ["easy ukulele chords", "ukulele strings which", "how to tune a ukulele", "ukulele songs for two", "ukulele used"]),
    ([("2021-01", "2022-02"), ("2023-04", "2023-08")], ["how often to feed sourdough starter", "sour sourdough why", "sourdough in a small oven", "sourdough crackers", "rye sourdough", "how to store sourdough"]),
    ([("2021-06", "2022-09"), ("2023-11", "2024-03")], ["chess openings for beginners", "play chess with friends online", "how to use a chess clock", "chess endings with a queen", "small travel chess set"]),
    ([("2022-01", "2022-11"), ("2023-12", "2024-05")], ["monstera turning yellow", "how often to water a monstera", "repotting when and how", "house plants for a dark corner", "monstera cuttings in water"]),
    ([("2021-05", "2022-07"), ("2023-09", "2024-01")], ["sewing a cushion cover", "used sewing machine", "sewing pattern for a skirt", "how to sew a button on a coat", "how to sew curtains"]),
    ([("2021-04", "2022-08"), ("2023-10", "2024-02")], ["calligraphy pens for beginners", "calligraphy alphabet", "hand lettering on a window", "which ink for calligraphy", "hand lettering for a menu"]),
    ([("2021-01", "2022-04")], ["knitting for beginners", "knitting a scarf how many stitches", "wool yarn near me", "how to fix a dropped stitch knitting", "yarn for a hat"]),
    ([("2021-01", "2022-01")], ["jigsaw 1000 pieces", "jigsaw mat to roll up", "how to frame a jigsaw", "jigsaw with a map"]),
    ([("2021-02", "2022-05")], ["used film camera", "how to load a film camera", "darkroom near me", "which camera lens for portraits", "photography books to borrow"]),
    ([("2021-06", "2022-08")], ["bouldering near me", "bouldering shoes which size", "bouldering for beginners", "climbing gym opening hours"]),
    ([("2021-02", "2022-03")], ["bird feeder for a balcony", "what to put in a bird feeder", "birdwatching with children", "bird feeder and pigeons"]),
]

AI_CHATS = {2023: 4, 2024: 14, 2025: 34, 2026: 76}  # started in a year, beside the ones in newer()
ASKED_AI = """
Explain kerning to a friend | Soup from what is in the fridge | Fix one German sentence | A walk for a rainy Sunday | Layout for a museum guide
Questions for a book club | Why bread sinks in the middle | Short bio for a design fair | Order of colors on a tram map | Dinner from chickpeas and lemon
A riddle for my grandfather | How to thank a client nicely | Which paper for screen printing | Games for eight people in one kitchen | Better words for "modern"
How ferries keep to the schedule | A polite no in German | Grid for a small poster | Names for a cat shelf | History of the postage stamp
Two trains or one bus | How long clay has to dry | Shorter text for a sign | A menu for four and one vegetarian | Explain glaze in simple words
Feedback on a logo in black and white | Weimar in the rain | A speech bubble that is easy to read | Titles for a photo wall | What makes a map readable
Compare two shades of brick red | Plan for a slow Saturday | Formal or informal in an email | Icons for a library | Checklist for a print shop
How to center a bowl on the wheel | A bedtime story about a lighthouse | Caption for a poster of a bridge | Why cats knead | Packing list for four days
Spelling of a street in German | Easy cake for a beginner | Questions for a printer | Reading order on a poster | A toast for a housewarming
Weather words in German | Old names of colors | How to fold a leaflet in three | Balcony plants that forgive | Translate a recipe
A crossword clue | Signs for a small bakery | How to number the pages | One headline, five ways | Warm grays
Explain a pun | A plan for the kitchen shelf | Why old posters fade | What a colophon is | Fonts that look like handwriting
Museum labels for children | How a kiln works | Alternatives to arrows | Rules of a card game | Dinner in twenty minutes
Three ideas for a window display | How to pack bowls | Is this comma right | Email about a late delivery | Names for a shade of blue
A quiz about rivers | What to see from the tram | Text for a thank-you card | Explain margins | How to clean brushes
A picnic without plates | Paper sizes compared | What rhymes with radiator | Order of a small exhibition | Agenda for a short meeting
Handles for a mug | Why the ink bleeds | Learn ten words about wood | A postcard in simple German | A better name for a folder
How to letter a shop window | A game for a long table | Paper planes that fly far | Label for a jar of honey | Explain the golden ratio
What to look at in an old atlas | Words for quiet | A list for a studio move | Sort these ideas into three | Bread for a picnic
A caption without a verb | How tram numbers are chosen | Two colors and one paper | Simple origami for a table | A map for eight guests
Ein Satz für die Einladung | Rezept für zwei statt vier | E-Mail an die Druckerei | Was heißt "Beschnitt" auf Englisch | Text für ein Schild im Hausflur
Brief an die Hausverwaltung | Ideen für ein Plakat zum Hoffest | Komma vor "und" | Kürzerer Titel für den Flyer | Suppe ohne Zwiebeln
Spiele für lange Zugfahrten | Schrift für ein Straßenschild | Rätsel für einen Opa | Farben für ein Kinderbuch | Ein Tag in Leipzig
Pflanzen für den Nordbalkon | Untertitel für die Ausstellung | Ein Reim auf Montag | Glasur in einfachen Worten | Packliste für ein Wochenende
Wie lange trocknet Ton | Kuchen vom Blech | Wörter aus dem Buchdruck | Höflich absagen | Karte für eine Kollegin
Was kommt auf ein Lesezeichen | Welche Linien fahren nachts | Ein Name für den Drucker | Regeln für ein Kartenspiel | Kurze Biografie auf Deutsch
Ein Spiel für acht Personen | Was macht eine gute Karte aus | Wörter für Regen | Ein Schild für den Hof | Teig ohne Hefe
Mitbringsel aus Berlin | Plan für einen langsamen Sonntag | Falzarten erklärt | Grautöne vergleichen | Beschriftung für Gläser
"""


def looked_up():
    """Six searches a month from 2021 on, and what she was into then; in English or in German as GERMAN says."""
    dice, german_dice = random.Random(51), random.Random(10)
    years, deck, waits = {}, [], {}
    for year, month in months("2021-01", "2026-11"):
        here, chosen = f"{year}-{month:02d}", []
        for hobby, (runs, words) in enumerate(HOBBIES):
            run = next((run for run in runs if run[0] <= here <= run[1]), None)
            if not run:
                continue
            # not every month, but never two empty ones in a row, and always the first and the last
            if here in run or waits.get(hobby) or dice.random() < 0.6:
                chosen.append(dice.choice(words))
                waits[hobby] = False
            else:
                waits[hobby] = True
        general = 0
        while general < 6:
            one = next((one for one in deck if len(one) == 2 or (here > "2024-03" if one[2] == "cat" else month in one[2])), None)
            if one is None:
                deck += dice.sample(LOOKED_UP, len(LOOKED_UP))  # all of them again, in another order
                continue
            deck.remove(one)
            if one not in chosen:
                chosen.append(one)
                general += 1
        years.setdefault(year, []).extend((here, one) for one in dice.sample(chosen, len(chosen)))
    out = []
    for year, chosen in years.items():
        both = [index for index, (_, words) in enumerate(chosen) if not isinstance(words, str)]
        german = set(german_dice.sample(both, round(GERMAN[year] * len(chosen) / 100)))
        number = {}
        for index, (here, words) in enumerate(chosen):
            query = words if isinstance(words, str) else words[index in german]
            number[here] = number.get(here, 0) + 1
            day = 2 * number[here] if number[here] <= 14 else 2 * number[here] - 29  # after the 28th, the odd days
            out.append({"header": "Search", "title": f"Searched for {query}", "titleUrl": "https://www.google.com/search?q=" + query.replace(" ", "+"),
                        "time": f"{here}-{day:02d}T18:{20 + number[here]:02d}:00.000Z", "products": ["Search"], "activityControls": ["Web & App Activity"]})
    return out


def asked_ai():
    """What she started to ask an AI: a few chats in 2023, more than one a week in 2026, the German ones since 2025."""
    dice = random.Random(52)
    titles = [title.strip() for line in ASKED_AI.strip().splitlines() for title in line.split(" | ")]
    first_german = titles.index("Ein Satz für die Einladung")
    english, german = titles[:first_german], titles[first_german:]
    out = []
    for year, many in AI_CHATS.items():
        for number in range(many):
            month = 6 + number % 6 if year == 2023 else 1 + number * 11 // many
            some = german if year == 2025 and number % 4 == 1 or year == 2026 and number % 5 in (1, 3) else english
            day = dice.randint(20 if (year, month) == (2026, 5) else 1, 28)  # the first weeks of May belong to Krakow
            out.append((f"{year}-{month:02d}-{day:02d}", some.pop(dice.randrange(len(some)))))
    return out



def newer():
    """Searches, AI chats, a time tracker and a mood diary. Their own dice, so the rest of the made-up data stays as it was."""
    dice = random.Random(7)
    searched = {"2021-03": ["birthday gift ideas for a friend", "how to stop overthinking a text"],
                "2021-08": ["flights berlin lisbon", "pastel de nata recipe", "lisbon tram 28 route", "flights berlin lisbon"],
                "2022-03": ["apartments near the park berlin", "how to split rent fairly", "moving checklist"],
                "2024-03": ["kitten first week", "is my cat allowed cheese", "cat names"],
                "2024-06": ["senior designer salary berlin", "how to give notice politely"],
                "2025-09": ["pottery class berlin beginners", "why does clay crack"],
                "2026-05": ["train berlin krakow", "quiet hotel krakow old town"]}
    activity = [{"header": "Search", "title": f"Searched for {query}", "titleUrl": "https://www.google.com/search?q=" + query.replace(" ", "+"),
                 "time": f"{month}-{3 + 4 * number:02d}T19:{10 + number:02d}:00.000Z", "products": ["Search"], "activityControls": ["Web & App Activity"]}
                for month, queries in searched.items() for number, query in enumerate(queries)]
    activity += looked_up()
    path = OUT / "takeout-my-activity" / "Takeout" / "My Activity" / "Search" / "MyActivity.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(activity, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")

    chats = [("2023-02-11", "Explain color contrast rules simply"), ("2023-06-10", "Toast for a grandfather's 90th birthday"),
             ("2024-03-12", "What a new kitten needs"), ("2024-05-20", "Rewrite my portfolio intro"),
             ("2025-01-08", "Plan a week in Japan on a budget"), ("2025-10-13", "Why my bowls crack when they dry"),
             ("2026-04-22", "Easy days in Krakow for a 92-year-old"), ("2026-09-10", "Names for a series of posters")]
    chats = sorted(chats + asked_ai())
    path = OUT / "chatgpt-irene" / "conversations.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps([{"title": title, "create_time": datetime.fromisoformat(day).replace(hour=18, tzinfo=timezone.utc).timestamp(),
                                 "mapping": {}} for day, title in chats], ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")

    rows = ["Activity type,Duration,From,To,Comment,Tags"]
    for year, month in months("2024-01", "2024-06"):
        for day in range(1, 29):
            for name, low, high in (("Work", 6, 9), ("Drawing", 0, 2), ("Reading", 0, 1)):
                hours = dice.randint(low, high) if (name != "Work" or day % 7 not in (6, 0)) else 0
                if hours:
                    rows.append(f"{name},{hours:02d}:{dice.choice((0, 15, 30, 45)):02d},{year}-{month:02d}-{day:02d} 09:00,{year}-{month:02d}-{day:02d} {9 + hours:02d}:00,,")
    (OUT / "timelogger-irene.csv").write_text("\n".join(rows) + "\n", encoding="utf-8", newline="\n")

    said = {"2024-03-09": "Brought Pixel home. She hid under the sofa for three hours.", "2024-04-03": "Long day. Drew for an hour and felt better.",
            "2024-05-27": "Last week at the studio. I want to lead projects of my own, and Lumen lets me. Cried a little, laughed more.", "2024-06-03": "First day at Lumen. Everyone was kind."}
    rows = ["full_date,date,weekday,time,mood,activities,note_title,note"]
    for year, month in months("2024-03", "2024-06"):
        for day in range(1, 29, 2):
            stamp = datetime(year, month, day)
            note = said.get(stamp.strftime("%Y-%m-%d"), "")
            mood = "rad" if note and "Cried" not in note else dice.choice(("good", "good", "good", "meh", "rad", "bad"))
            rows.append(f'{stamp:%Y-%m-%d},{stamp.day} {stamp:%B},{stamp:%A},21:30,{mood},,,"{note}"')
    # the rest of her diary, from 2023 to the summer of 2025, so there are enough months to set side by side (What made
    # me well). Its own dice, and after the rows above, so they stay as they were. Trips are good months, winters harder.
    later = random.Random(23)
    for year, month in [*months("2023-01", "2024-02"), *months("2024-07", "2025-08")]:
        away, dark = (year, month) in ((2023, 5), (2025, 4)), month in (11, 12, 1)
        moods = ("rad", "rad", "good", "good", "meh") if away else ("good", "meh", "meh", "bad", "bad", "awful") if dark else ("good", "good", "good", "meh", "rad", "bad")
        for day in range(1, 29, 2):
            stamp = datetime(year, month, day)
            rows.append(f'{stamp:%Y-%m-%d},{stamp.day} {stamp:%B},{stamp:%A},21:30,{later.choice(moods)},,,""')
    latest = random.Random(41)
    for year, month in months(*NEW):
        moods = ("rad", "rad", "good", "good", "meh") if (year, month) == (2026, 5) else ("good", "meh", "meh", "bad", "good", "awful") if month in (11, 12, 1) else ("good", "good", "good", "meh", "rad", "bad")
        for day in range(1, 29, 2):
            stamp = datetime(year, month, day)
            rows.append(f'{stamp:%Y-%m-%d},{stamp.day} {stamp:%B},{stamp:%A},21:30,{latest.choice(moods)},,,""')
    (OUT / "daylio_export_irene.csv").write_text("\n".join(rows) + "\n", encoding="utf-8", newline="\n")


def health():
    """Apple Health: steps from her phone and her watch, and sleep from the watch, from 2024 on. Its own dice, so the rest of
    the made-up data stays as it was. More steps on the trips to Japan and Krakow, shorter nights in her last weeks at Studio Kran."""
    dice = random.Random(11)
    rows, day = [], datetime(2024, 1, 1)
    record = '<Record type="{}" sourceName="{}" unit="{}" startDate="{} +0100" endDate="{} +0100" value="{}"/>'
    while day < datetime(2026, 12, 1):
        stamp = day.strftime("%Y-%m-%d")
        away = "2025-04-05" <= stamp <= "2025-04-18" or "2026-05-14" <= stamp <= "2026-05-18"
        steps = dice.randint(9000, 16000) if away else dice.randint(3500, 9500)
        rows.append(record.format("HKQuantityTypeIdentifierStepCount", "Irene's iPhone", "count", f"{stamp} 08:00:00", f"{stamp} 20:00:00", steps - dice.randint(200, 900)))
        rows.append(record.format("HKQuantityTypeIdentifierStepCount", "Irene's Watch", "count", f"{stamp} 07:30:00", f"{stamp} 22:00:00", steps))
        short = "2024-04-15" <= stamp <= "2024-05-31"
        asleep = dice.randint(300, 400) if short else dice.randint(380, 500)
        night = day - timedelta(days=1)
        start = night.replace(hour=23, minute=dice.randint(0, 50))
        end = start + timedelta(minutes=asleep)
        rows.append(record.format("HKCategoryTypeIdentifierSleepAnalysis", "Irene's Watch", "", start.strftime("%Y-%m-%d %H:%M:%S"),
                                  end.strftime("%Y-%m-%d %H:%M:%S"), "HKCategoryValueSleepAnalysisAsleepCore"))
        day += timedelta(days=1)
    path = OUT / "apple_health_export" / "export.xml"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text('<?xml version="1.0" encoding="UTF-8"?>\n<HealthData locale="en_US">\n' + "\n".join(rows) + "\n</HealthData>\n",
                    encoding="utf-8", newline="\n")


def marker():
    """A sign that this is made-up data: Selfkeeper leaves the folder out when someone opens a bigger folder around it
    (a whole downloaded copy of this project), so Irene's life never mixes into theirs. Opened on its own, it reads as usual."""
    (OUT / ".lifekeeper-sample").write_text("Made-up sample data (Irene Brooks doesn't exist). Selfkeeper skips this folder unless "
                                         "you open it directly.\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    telegram()
    whatsapp()
    takeout()
    social()
    notes()
    more()
    newer()
    health()
    marker()
    print(f"Wrote the demo exports to {OUT}")
