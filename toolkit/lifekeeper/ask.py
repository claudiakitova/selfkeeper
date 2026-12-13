#!/usr/bin/env python3
"""Ask: answer a question about your life from your own records, and show the records it used.

    python ask.py EXPORTS "When did I meet Leo?"                   # shows the matching records: no AI, nothing leaves this computer
    python ask.py EXPORTS "When did I meet Leo?" --ollama gemma3   # a written answer from a model running on this computer
    python ask.py EXPORTS "When did I meet Leo?" --gemini          # a written answer from Google Gemini (key in GEMINI_API_KEY)
    python ask.py EXPORTS --gemini                                 # keep asking, one question per line

It reads the same exports as Selfkeeper, and what I wrote in my chats: each reply of mine with the message before it.
Chat lines hold other people's words, so they are never sent to Gemini. The search is done here, on this computer. A model only writes the answer from
the records that were found, and every sentence has to point to a record: a sentence with no record behind it, or with a date
or number that its records don't contain, is left out. Standard library only.
"""
import argparse
import json
import math
import os
import re
import sys
import time
import urllib.error
import urllib.request
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

try:  # installed with pip: part of the lifekeeper package
    from . import lifekeeper
except ImportError:  # run as a script from this folder
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import lifekeeper  # noqa: E402

GEMINI_MODEL = "gemini-3.6-flash"
NO_ANSWER = "The records don't say."

SYSTEM = (
    "You answer a question about a person's life using only the numbered records below.\n"
    "- Use nothing that is not in the records.\n"
    "- End every sentence with the numbers of the records it relies on, in square brackets, like [3] or [2][5].\n"
    "- Copy dates and numbers exactly as the records give them. Do not calculate, count or estimate.\n"
    "- Records of the kind \"my note\" are the person's own account. They win when records disagree. "
    "LinkedIn is a sales version and loses to everything else. Records of the kinds \"mood\" and \"diary\" say how "
    "the person felt; \"messages\" give how many messages they exchanged with each person that month; \"chat\" "
    "gives what someone wrote to the person, then what the person answered (\"Me\").\n"
    f"- If the records do not answer the question, reply with exactly: {NO_ANSWER}\n"
    "- Address the person as \"you\". Be brief: one to four sentences. Answer in the language of the question."
)

# The person's own account comes first when records are otherwise equal.
KINDS = ["my note", "diary", "Facebook post", "Instagram post", "X post", "Instagram story", "comment", "trip", "calendar", "LinkedIn", "book read", "Keep note", "AI chat",
         "chat", "person", "messages", "photos", "location history", "period", "mood", "time", "searches", "music", "watched", "sleep", "steps"]


# ---------- records ----------

def top(counter, limit, unit=""):
    return ", ".join(f"{name} ({count:,}{unit})" for name, count in counter.most_common(limit))


def records(life, chats=True):
    """Everything Selfkeeper found, as dated one-line records: {"day", "kind", "text"}. With `chats`, what I wrote in
    my chats too: each reply of mine with the message before it, as a record of the kind "chat"."""
    out = []

    def add(day, kind, text):
        text = " ".join(str(text).split())
        if day and text:
            out.append({"day": day, "kind": kind, "text": text})

    for items in life.notes.values():
        for day, title, note in items:
            add(day, "my note", f"{title}: {note}" if note else title)
    for items in life.posts.values():
        for day, where, text in items:
            add(day, f"{where} post", text)
    for items in life.work.values():
        for day, text in items:
            add(day, "LinkedIn", text)
    for items in life.calendar.values():
        for day, title in items:
            add(day, "calendar", title)
    for items in life.kept.values():
        for day, text in items:
            add(day, "Keep note", text)
    for items in life.books.values():
        for day, title, author in items:
            add(day, "book read", f"{title} by {author}" if author else title)
    for items in life.diary.values():
        for day, text in items:
            add(day, "diary", text)
    for items in life.stories.values():
        for day, caption in items:
            if caption:
                add(day, "Instagram story", caption)
    for items in life.comments.values():
        for day, where, text in items:
            add(day, "comment", f"{where}: {text}")
    for items in life.periods.values():
        for day in items:
            add(day, "period", "Period started")
    for items in life.asked.values():
        for day, title in items:
            add(day, "AI chat", title)
    if chats:
        for day, person, said, reply in life.replies:
            add(day, "chat", f"{person}: “{said}” Me: “{reply}”")
    for month, queries in life.searches.items():
        add(month, "searches", "Searched for " + "; ".join(query for query, _ in queries.most_common(12)))
    for month, activities in life.hours.items():
        add(month, "time", "Time spent: " + ", ".join(f"{name} ({hours:,.0f} h)" for name, hours in activities.most_common(6) if hours >= 0.5))
    for month, days in life.moods.items():
        add(month, "mood", re.sub(r"<[^>]+>", "", "Mood " + lifekeeper.mood_line(days)))
    for month, nights in life.sleep.items():
        if nights:
            add(month, "sleep", "Slept " + lifekeeper.sleep_line(nights))
    for month, days in life.steps.items():
        if days:
            add(month, "steps", lifekeeper.steps_line(days))
    for person, card in life.people.items():
        add(card["first"], "person", f"{person}: first message {lifekeeper.when(card['first'])}, last message "
                                     f"{lifekeeper.when(card['last'])}, {card['messages']:,} messages")
    for month, people in life.talk.items():
        add(month, "messages", "Messages with " + top(people, 6))
    for trip in life.trips:
        add(trip["start"], "trip", f"Trip to {', '.join(trip['places'][:6])}"
            + (f" ({', '.join(trip['countries'][:3])})" if trip["countries"] else "")
            + f", {lifekeeper.span(trip['start'], trip['end'])}, {trip['days']} days, {trip['photos']:,} photos"
            + (f": {trip['note']}" if trip["note"] else ""))
    for month, people in life.photo_people.items():
        add(month, "photos", "In photos with " + top(people, 6))
    for month, count in life.photos.items():
        places = life.places.get(month)
        add(month, "photos", f"{count:,} photo{'' if count == 1 else 's'}" + (", taken in " + top(places, 5) if places else ""))
    for year, count in life.photos_year.items():
        add(str(year), "photos", f"{count:,} photo{'' if count == 1 else 's'} dated only by the year in their name")
    for month, places in life.visits.items():
        add(month, "location history", "Visited " + top(places, 8))
    for month, artists in life.music.items():
        add(month, "music", "Listened most to " + ", ".join(name for name, _ in artists.most_common(4)))
    for month, shows in life.watched.items():
        add(month, "watched", "Watched " + ", ".join(name for name, _ in shows.most_common(5)))
    out.sort(key=lambda record: (record["day"], KINDS.index(record["kind"]) if record["kind"] in KINDS else len(KINDS)))
    return out


def line(record):
    return f"{lifekeeper.when(record['day'])} · {record['kind']} · {record['text']}"


# ---------- search ----------

WORD = re.compile(r"[^\W_]+")
STOP = set("""a an the and or but of in on at to for with by from as is are was were be been am do did does have has had i me my
mine you your we our us it its this that these those what when where who whom whose which how why about any ever there then than
so not no yes if into over out up down all some more most much many can could would should will shall
я мне меня мой моя моё мои ты вы он она оно мы они что когда где кто как почему зачем и или но в во на с со по о об к ко у за из
от до для это этот эта эти был была было были ли же не да бы то куда""".split())
SAME = {"met": "meet", "went": "go", "gone": "go", "bought": "buy", "began": "begin", "got": "get", "left": "leave", "saw": "see",
        "seen": "see", "took": "take", "wrote": "write", "read": "read", "ate": "eat", "ran": "run", "flew": "fly", "made": "make"}
MONTHS = {name: number for number, names in enumerate(
    ["january jan январь января", "february feb февраль февраля", "march mar март марта", "april apr апрель апреля", "may май мая",
     "june jun июнь июня", "july jul июль июля", "august aug август августа", "september sep sept сентябрь сентября",
     "october oct октябрь октября", "november nov ноябрь ноября", "december dec декабрь декабря"], 1) for name in names.split()}


def stem(word):
    """A rough base form, so "moved", "moves" and "moving" find "move", and Russian endings matter less."""
    word = SAME.get(word, word)
    if not word.isascii():
        return word[:5] if len(word) > 5 else word
    if len(word) > 4:
        for ending in ("ing", "ed", "es"):
            if word.endswith(ending) and len(word) - len(ending) >= 3:
                word = word[:-len(ending)]
                break
        else:
            if word.endswith("s") and not word.endswith("ss"):
                word = word[:-1]
    if len(word) > 3 and word.endswith("e"):
        word = word[:-1]
    return word


HINTS = {stem(word): kinds for group, kinds in (  # everyday words that say which kind of record a question is about
    ("vacation vacations holiday holidays trip trips travel traveled travelled traveling travelling go went gone going visit "
     "visited visiting abroad fly flew flight flights отпуск отпуске отпуска путешествие путешествовала поездка поездке поездку "
     "ездила ездил летала", ("trip",)),
    ("who кто talk talked talking chat chatted text texted message messages messaged wrote write friend friends",
     ("person", "messages")),
    ("listen listened listening music song songs band bands", ("music",)),
    ("watch watched watching show shows series film films movie movies", ("watched",)),
    ("read book books", ("book read",)),
    ("sleep slept sleeping asleep insomnia tired woke awake спала спал сон высыпалась", ("sleep",)),
    ("walk walked walking steps step active activity exercise ходила шаги", ("steps",)),
    ("period месячные цикл", ("period",)),
    ("mood moods feel felt feeling feelings happy happier unhappy sad depressed anxious anxiety stressed stress lonely angry "
     "upset calm настроение чувствовала чувствовал чувство счастлива счастлив грустно тревожно устала устал", ("mood", "diary")),
    ("work worked working job jobs hours busy", ("LinkedIn", "time")),
    ("photo photos picture pictures", ("photos",)),
    ("note notes", ("my note", "Keep note")),
    ("search searched google googled", ("searches",)),
) for word in group.split()}
# Left out on purpose, though they often say how someone felt: "down", "low", "well", "fine", "okay" and "doing" are
# too common in other senses ("wrote down", "did the trip go well", "okay, when did I...", "what was I doing in 2021"),
# "rested" becomes "rest" ("the rest of the year"), and "cycle" becomes "cycl", which "cycling" shares.

# A few phrases say a kind better than their words, or say none: "where was I" is about trips, "wrote down" about notes
# (not messages), and neither the "show" of "show me" nor the "going" of "what was going on" is about films or trips.
# They are read first and taken out of the question.
HINT_PHRASES = [(re.compile(pattern), kinds) for pattern, kinds in (
    (r"\bwhere\s+(?:was|were)\s+i\b|\bwas\s+i\s+in\b|\bbeen\s+to\b", ("trip",)),
    (r"\b(?:wrote|write|written|jotted)\s+down\b", ("my note", "Keep note")),
    (r"\b(?:show|tell|give)\s+me\b|\bgoing\s+on\b", ()),
)]
HINT_ALONE = 1.0  # a record of a hinted kind with none of the question's words: as much as a record that only has its date
HINT_LIFT = 2.0   # a record of a hinted kind that has the question's words counts twice
ECHO = 0.5        # a record whose whole text is one of the question's words counts half


def words(text):
    return [stem(word) for word in (found.casefold() for found in WORD.findall(text)) if word not in STOP and not word.isdigit()]


def hints(text):
    """The kinds of record a question's everyday words point to, and the question without the phrases that said so.
    "Where did I go on vacation" points to trips, "who did I talk to" to people and messages (HINTS, HINT_PHRASES)."""
    kinds = set()
    for pattern, said in HINT_PHRASES:
        if pattern.search(text):
            kinds.update(said)
            text = pattern.sub(" ", text)
    for word in WORD.findall(text):
        kinds.update(HINTS.get(stem(word), ()))
    return kinds, text


WHY = re.compile(r"\b(?:why|how come|what made me|reasons?|почему|зачем|отчего|причин\w*)\b", re.IGNORECASE)
WHY_NOTE = "This question asks why: give only the reasons the records state."
# the person's own words and feelings: where the reasons for a change are written down
OWN = ("my note", "diary", "Facebook post", "Instagram post", "X post", "Instagram story", "comment", "Keep note", "AI chat",
       "mood", "searches")


def month_number(day):
    return int(day[:4]) * 12 + int(day[5:7]) - 1


def around(found, scored, anchors=1, each=8):
    """For a "why" question: what the person wrote from the month before to the month after the best match (notes,
    diary, posts, searches, moods), even with none of the question's words. Each ranks under the match it's around, the
    nearest month first. `scored` items are (-score, kind, day, n, record), best first."""
    best = {id(item[4]): item for item in scored}
    count = len(scored)
    for anchor in [item for item in scored if len(item[4]["day"]) >= 7][:anchors]:
        month = month_number(anchor[4]["day"])
        near = [record for record in found
                if record["kind"] in OWN and len(record["day"]) >= 7 and abs(month_number(record["day"]) - month) <= 1]
        near.sort(key=lambda record: (abs(month_number(record["day"]) - month), OWN.index(record["kind"]), record["day"]))
        for record in near[:each]:
            score = anchor[0] * 0.5 / (1 + abs(month_number(record["day"]) - month))
            old = best.get(id(record))
            if old is None or score < old[0]:
                kind = KINDS.index(record["kind"]) if record["kind"] in KINDS else len(KINDS)
                best[id(record)] = (score, kind, record["day"], old[3] if old else count, record)
                count += 0 if old else 1
    return sorted(best.values(), key=lambda item: item[:4])


# Seasons by the month they start in: winter is December to February, spring March to May, summer June to August, fall
# September to November.
SEASONS = {"winter": 12, "spring": 3, "summer": 6, "fall": 9, "autumn": 9}
SEASONS_RU = {"зим": 12, "весн": 3, "лет": 6, "осен": 9}
NUMBERS = {"a": 1, "an": 1, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
           "один": 1, "одну": 1, "два": 2, "две": 2, "пару": 2, "три": 3, "четыре": 4, "пять": 5, "шесть": 6, "семь": 7,
           "восемь": 8, "девять": 9, "десять": 10}
SEASON = r"(winter|spring|summer|fall|autumn)"
COUNT = r"([0-9]{1,2}|(?:a\s+)?couple(?:\s+of)?|an?|one|two|three|four|five|six|seven|eight|nine|ten)"
COUNT_RU = r"([0-9]{1,2}|один|одну|два|две|пару|три|четыре|пять|шесть|семь|восемь|девять|десять)"
# Each pattern with the kind of time it names. They are read in this order and taken out of the question, so a longer
# phrase ("the summer before last") goes before a shorter one inside it ("in the summer").
EVERYDAY_DATES = [(kind, re.compile(pattern)) for kind, pattern in (
    ("seasons ago", r"\b" + COUNT + r"\s+(winter|spring|summer|fall|autumn)s?\s+ago\b"),        # two summers ago
    ("season before last", r"\b(?:in\s+)?(?:the\s+)?" + SEASON + r"\s+before\s+last\b"),      # the summer before last
    ("before last", r"\b(?:in\s+)?(?:the\s+)?(year|month)\s+before\s+last\b"),                # the year before last
    ("past", r"\b(?:the\s+)?(?:last|past)\s+" + COUNT + r"\s+(years?|months?)\b"),             # in the last 3 years
    ("past", r"\b(?:the\s+)?past\s+()(year|month)\b"),                                         # over the past year
    ("since", r"\bsince\s+((?:19|20)[0-9]{2})\b"),                                             # since 2023
    ("recently", r"\b(?:recently|lately)\b"),
    ("week", r"\b(last|this)\s+week\b"),                                                       # last week, this week
    ("day", r"\b(yesterday|today)\b"),
    ("season year", r"\b(?:in\s+)?(?:the\s+)?" + SEASON + r"\s+(?:of\s+)?((?:19|20)[0-9]{2})\b"),  # in the summer of 2023
    ("last season", r"\b(?:in\s+)?(last|this)\s+" + SEASON + r"\b"),                          # last summer, this winter
    ("last year", r"\b(?:in\s+)?(last|this)\s+(year|month)\b"),                                # last year, this month
    ("ago", r"\b" + COUNT + r"\s+(years?|months?)\s+ago\b"),                                   # 3 years ago, a couple of years ago
    ("season before last", r"(?<!\w)позапрошл\w*\s+(зим|весн|лет|осен)\w*"),                   # позапрошлым летом
    ("before last", r"(?<!\w)(?:в\s+)?позапрошл\w*\s+(год|месяц)\w*"),                        # в позапрошлом году
    ("since", r"(?<!\w)с\s+((?:19|20)[0-9]{2})(?:\s+(?:года|г\.?))?(?!\w)"),                   # с 2023 года
    ("recently", r"(?<!\w)(?:недавно|в\s+последнее\s+время)(?!\w)"),
    ("week", r"(?<!\w)(?:на\s+)?(прошл\w*|эт\w*)\s+недел\w*"),                                 # на прошлой неделе
    ("day", r"(?<!\w)(вчера|сегодня)(?!\w)"),
    ("last season", r"(?<!\w)(прошл\w*|эт\w*)\s+(зим|весн|лет|осен)\w*"),                      # прошлым летом, этой зимой
    ("last year", r"(?<!\w)(?:в\s+)?(прошл\w*|эт\w*)\s+(год|месяц)\w*"),                       # в прошлом году, в этом месяце
    ("ago", r"(?<!\w)" + COUNT_RU + r"\s+(год|года|лет|месяц|месяца|месяцев)\s+назад(?!\w)"),  # 3 года назад, два года назад
    ("any year", r"\b(?:in\s+(?:the\s+)?)" + SEASON + r"\b|(?<!\w)(летом|зимой|весной|осенью)(?!\w)"),  # in summer, летом
)]


def how_many(said):
    """A count as a question says it: "3", "two", "a couple of", "два". Nothing said is one ("the past year")."""
    said = " ".join(said.split())
    if not said:
        return 1
    if said.isdigit():
        return int(said)
    return 2 if "couple" in said else NUMBERS[said]


def everyday_dates(lowered, today=None):
    """The times a question names in everyday words, relative to `today` (a date or "YYYY-MM-DD", the real date when
    left out), as spans of months ("2026-06", "2026-08"), plus the months of a season named without a year ("in summer"),
    and the question without them. "Last summer" is the latest summer that has ended, "two summers ago" the one before
    it; "this summer" is the one going on, or the latest one this year. "In the last 3 years", "since 2023" and
    "recently" (the last 3 months) run up to this month; "last week", "yesterday" and "today" are the month they fall in."""
    day = str(today or date.today())[:10]
    now = int(day[:4]) * 12 + int(day[5:7]) - 1
    spans, months = [], set()

    def season(start, last):
        begun = (now // 12) * 12 + start - 1  # this year's
        if begun > now:
            begun -= 12  # it hasn't started yet this year: the one before
        if last and begun + 2 >= now:
            begun -= 12  # still going on: "last" means the one before
        return begun, begun + 2

    def month_of(days_back):
        then = date.fromisoformat(day) - timedelta(days=days_back)
        return then.year * 12 + then.month - 1

    def found(match, kind):
        groups = match.groups()
        last = bool(groups) and (groups[0] or "").startswith(("last", "прошл"))
        if kind == "season year":
            start = SEASONS[groups[0]]
            first = int(groups[1]) * 12 + start - 1 - (12 if start == 12 else 0)  # the winter of 2023 is Dec 2022 to Feb 2023
            spans.append((first, first + 2))
        elif kind == "last season":
            spans.append(season(SEASONS.get(groups[1]) or SEASONS_RU[groups[1]], last))
        elif kind in ("seasons ago", "season before last"):
            back = how_many(groups[0]) if kind == "seasons ago" else 2  # one summer ago is last summer
            first, end = season(SEASONS.get(groups[-1]) or SEASONS_RU[groups[-1]], True)
            spans.append((first - 12 * (back - 1), end - 12 * (back - 1)))
        elif kind in ("last year", "before last"):
            back = 2 if kind == "before last" else 1 if last else 0
            unit = groups[-1]
            if unit in ("year", "год"):
                year = now // 12 - back
                spans.append((year * 12, year * 12 + 11))
            else:
                spans.append((now - back, now - back))
        elif kind == "ago":
            count = how_many(groups[0])
            if groups[1].startswith(("year", "год", "лет")):
                year = now // 12 - count
                spans.append((year * 12, year * 12 + 11))
            else:
                spans.append((now - count, now - count))
        elif kind == "past":
            count = how_many(groups[0])
            spans.append((now - count * (12 if groups[1].startswith("year") else 1) + 1, now))
        elif kind == "since":
            spans.append((min(int(groups[0]) * 12, now), now))
        elif kind == "recently":
            spans.append((now - 2, now))
        elif kind == "week":
            month = month_of(7 if last else 0)
            spans.append((month, month))
        elif kind == "day":
            month = month_of(1 if groups[0] in ("yesterday", "вчера") else 0)
            spans.append((month, month))
        else:
            start = SEASONS[groups[0]] if groups[0] else {"зимой": 12, "весной": 3, "летом": 6, "осенью": 9}[groups[1]]
            months.update((start - 1 + step) % 12 + 1 for step in range(3))
        return " "

    for kind, pattern in EVERYDAY_DATES:
        lowered = pattern.sub(lambda match: found(match, kind), lowered)
    as_text = lambda number: f"{number // 12:04d}-{number % 12 + 1:02d}"  # noqa: E731
    return [(as_text(first), as_text(last)) for first, last in spans], months, lowered


def dates_in(question, today=None):
    """The years, months and spans of months a question names: "in 2021", "in March", "last summer" (as of `today`)."""
    spans, months, lowered = everyday_dates(question.casefold(), today)
    years = set(re.findall(r"\b(?:19|20)\d{2}\b", lowered))
    months |= {MONTHS[word] for word in WORD.findall(lowered) if word in MONTHS and word != "may"}
    if re.search(r"\b(?:in|of|last|this|next|since|until|before|after)\s+may\b", lowered):
        months.add(5)
    return years, months, spans


CHAT_SHARE = 3    # chat lines take up to a third of the records found
CHAT_CLOSE = 0.5  # a chat line counts when it has this share of the question's words, rare words counting more
CHAT_WEIGHT = 0.5  # among the closest, a chat line has to match twice as well as a note


def no_chats(found):
    """The records without the chat lines: what may go to a model outside this computer."""
    return [record for record in found if record["kind"] != "chat"]


MONTH_WORDS = {stem(name) for name in MONTHS}


def months_of(day):
    """The first and last month a record's day covers, counted as in month_number: a year covers twelve."""
    if len(day) >= 7:
        return month_number(day), month_number(day)
    return int(day[:4]) * 12, int(day[:4]) * 12 + 11


def on_time(day, years, months, spans):
    """Whether a record's day falls in a time a question names: in one of its spans (as month numbers), or in its years
    and its months (dates_in)."""
    first, last = months_of(day)
    if any(first <= end and last >= start for start, end in spans):
        return True
    in_year = day[:4] in years
    in_month = len(day) >= 7 and int(day[5:7]) in months
    return bool(years or months) and (not years or in_year) and (not months or in_month)


MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]


def in_words(items):
    """"A", "A and B", "A, B and C"."""
    return items[0] if len(items) == 1 else ", ".join(items[:-1]) + " and " + items[-1]


def asked_time(question, today=None):
    """The time a question names, in the words a person would say it, or None: "June to August 2026" for "last summer"
    (as of `today`), "2025", "March 2021", "December 2026", "2024 to 2026"."""
    years, months, spans = dates_in(question, today)
    month = lambda number: f"{MONTH_NAMES[number % 12]} {number // 12}"  # noqa: E731
    said = []
    for first, last in ((month_number(start), month_number(end)) for start, end in spans):
        if first % 12 == 0 and last % 12 == 11:  # whole years
            said.append(str(first // 12) if first // 12 == last // 12 else f"{first // 12} to {last // 12}")
        elif first == last:
            said.append(month(first))
        elif first // 12 == last // 12:
            said.append(f"{MONTH_NAMES[first % 12]} to {month(last)}")
        else:
            said.append(f"{month(first)} to {month(last)}")
    if years and months:
        said += [f"{MONTH_NAMES[number - 1]} {year}" for year in sorted(years) for number in sorted(months)]
    elif years:
        said += sorted(years)
    elif months:
        said.append(in_words([MONTH_NAMES[number - 1] for number in sorted(months)]))
    return in_words(said) if said else None


def outside(chosen, question, today=None):
    """The time the question names (asked_time), when none of the `chosen` records falls in it: they are only the
    closest in time. None when the question names no time, or some record is from then."""
    label = asked_time(question, today)
    if not label or not chosen:
        return None
    years, months, spans = dates_in(question, today)
    spans = [(month_number(first), month_number(last)) for first, last in spans]
    return None if any(on_time(record["day"], years, months, spans) for record in chosen) else label


CALENDAR = set(MONTHS) | set("""monday tuesday wednesday thursday friday saturday sunday понедельник вторник среда среду
четверг пятница пятницу суббота субботу воскресенье""".split())
QUOTED = re.compile(r'"([^"]+)"|“([^”]+)”|«([^»]+)»')


def specific(question):
    """What a question names that is its own: the names in it (a word with a capital letter that doesn't start the
    question or a sentence, other than "I", a month or a weekday), in their base form, and any phrase in quotation
    marks. "Did I ever go to Mars?" names Mars."""
    phrases = [" ".join("".join(groups).casefold().split()) for groups in QUOTED.findall(question)]
    names = []
    for match in WORD.finditer(question):
        word, before = match.group(), question[:match.start()].rstrip()
        if not word[0].isupper() or word == "I" or not before or before[-1] in ".!?":
            continue
        word = word.casefold()
        if word not in CALENDAR and word not in STOP and not word.isdigit():
            names.append(stem(word))
    return names, [phrase for phrase in phrases if phrase]


def person_names(found, texts):
    """The words of each person's name, from the records of the kind "person" ("Anna Berg: first message ..."), as
    word → the names it's in. Group chats and unknown numbers aren't people."""
    out = {}
    for record, text in zip(found, texts):
        if record["kind"] == "person":
            name = record["text"].split(": first message")[0]
            if not name.endswith(" (group)") and not name.startswith("an unknown "):
                for word in words(name):
                    out.setdefault(word, set()).add(name)
    return out


def put_under(group, above):
    """Scales the records of `group` down, keeping their order, so that each comes after every record of `above` that
    has the question's words."""
    lowest = min((item[0] for item in above if item[5]), default=0.0)
    if group and lowest > 0:
        highest = max(item[0] for item in group)
        if highest >= lowest:
            for item in group:
                item[0] = item[0] * (lowest * 0.5 / highest)


def ranked(found, question, chat=False, today=None):
    """The records that match the question, best first, as (-score, kind, day, n, record): by its words, by the kinds of
    record its everyday words point to (HINTS), and by any time it names, as a year, a month or in everyday words
    ("last summer", as of `today`). Chat lines (`chat`) are many and short, so they match by words only, and only with
    enough of the question's words (CHAT_CLOSE).

    How a kind hint counts. A record of a hinted kind with the question's own words counts HINT_LIFT times as much, so
    "photos from Kraków" puts the photos taken there before a post that names the town. One with none of them still
    counts HINT_ALONE, so "where did I go on vacation" finds trips whose text has neither word. But a hint never beats
    the question's own words: records found by the hint alone rank under every record that has some of them, the
    latest first. When no record has any, they still answer "am I sleeping worse than I used to?" ("worse" and "used"
    are in no record, "sleeping" points to the sleep records), unless the question names something of its own that no
    record has, a name or a phrase in quotation marks (specific): "Did I ever go to Mars?" finds nothing at all.

    A question that names a person ("how did I end up being friends with Anna?") is about them: their record of the
    kind "person" comes first, after only the records that have more of the question's words than the name ("Met Leo"
    for "When did I meet Leo?"); then everything else that names them, my own notes and posts before the rest; then the
    records that don't name them; and the monthly counts of messages last, since a name is in dozens of those. When the
    question names a time too, those monthly lines are what it asks for, and the ranking stays as it is. In any question
    with a time, the month's messages line comes before a person's record on equal footing: the person's record is about
    the whole friendship, and its day is only the first message.

    A record whose whole text is one of the question's words (a note that reads just "Japan") tells nothing the
    question didn't, so it counts ECHO times as much, and a record with more to say (the trip to Japan) comes first.
    Short records otherwise win, as they should: "Left Studio Kran" is the answer to "When did I leave Studio Kran?"."""
    years, months, spans = dates_in(question, today)
    kinds, rest = hints(everyday_dates(question.casefold(), today)[2])
    own = [word for word in words(rest) if word not in MONTH_WORDS and word not in HINTS]
    if chat:
        kinds = set()
    texts = [words(f"{record['kind']} {record['text']}") for record in found]
    in_how_many = Counter(word for text in texts for word in set(text))
    average = (sum(map(len, texts)) / len(texts)) if texts else 1
    rarity = {word: math.log(1 + (len(found) - in_how_many[word] + 0.5) / (in_how_many[word] + 0.5)) for word in dict.fromkeys(own)}
    whole = sum(rarity.values())
    asked = set(own)
    kind_size = {}
    dated = bool(years or months or spans)
    spans = [(month_number(first), month_number(last)) for first, last in spans]
    near_to = spans + [(int(year) * 12, int(year) * 12 + 11) for year in years]  # the times a record can be near to
    people = person_names(found, texts) if not chat else {}
    named = {word for word in own if word in people} if not dated else set()
    their_names = {name for word in named for name in people[word]}
    name_words = {word for word in own if word in people and people[word] & their_names}
    after_messages = KINDS.index("messages") + 0.5  # where a person's record goes in a question with a time
    scored, alone = [], []
    for record, text in zip(found, texts):
        counts = Counter(text)
        score = 0.0
        for word in own:
            if counts[word]:
                score += rarity[word] * counts[word] * 2.2 / (counts[word] + 1.2 * (0.25 + 0.75 * len(text) / average))
        if chat and (score <= 0 or sum(rarity[word] for word in dict.fromkeys(own) if counts[word]) < CHAT_CLOSE * whole):
            continue
        has_words = score > 0
        if has_words:
            if record["kind"] not in kind_size:
                kind_size[record["kind"]] = len(words(record["kind"]))
            if len(text) <= kind_size[record["kind"]] + 1:  # short enough to be one word
                said = words(record["text"])
                if len(said) == 1 and said[0] in asked:
                    score *= ECHO
        hinted = record["kind"] in kinds
        if hinted:
            score = score * HINT_LIFT if has_words else HINT_ALONE
        on_date, far = False, 0.2
        if dated:
            on_date = on_time(record["day"], years, months, spans)
            if near_to and not on_date:  # the further from the time asked, the lower
                first, last = months_of(record["day"])
                gap = min(max(0, start - last, first - end) for start, end in near_to)
                far = 0.2 / (1 + gap / 12)
        if score > 0:  # the question's words come first; a matching date lifts them, a wrong date sinks them
            score = score * (1.0 if not dated or on_date else far) + (5.0 if on_date else 0.0)
        elif on_date:  # only the date matches: these fill the rest, the person's own notes first
            score = 1.0
        if score > 0:
            kind = KINDS.index(record["kind"]) if record["kind"] in KINDS else len(KINDS)
            if dated and record["kind"] == "person":
                kind = after_messages
            item = [score, kind, record["day"], len(scored) + len(alone), record, has_words]
            if hinted and not has_words and own:
                item[0] = score * (1 + months_of(record["day"])[1] * 1e-9)  # among equals, the latest first
                alone.append(item)
            elif named and has_words:
                hits = {word for word in own if counts[word]}
                item.append(0 if hits & name_words and hits - name_words and record["kind"] not in ("person", "messages")
                            else 1 if record["kind"] == "person" and record["text"].split(": first message")[0] in their_names
                            else 2 if hits & name_words and record["kind"] in OWN
                            else 3 if hits & name_words and record["kind"] != "messages"
                            else 5 if record["kind"] == "messages"
                            else 4)
                scored.append(item)
            else:
                scored.append(item)
    if named:  # the person first, then what names them, then the rest, and the monthly counts of messages last
        groups = [[item for item in scored if item[6:] == [place]] for place in range(6)]
        for place in range(1, 6):
            put_under(groups[place], [item for group in groups[:place] for item in group])
    names, phrases = specific(question) if alone else ([], [])
    unknown = any(name in asked and not in_how_many[name] for name in names) or any(
        not any(phrase in record["text"].casefold() for record in found) for phrase in phrases)
    if alone and not unknown:  # found by the hint alone: under every record with the question's own words
        put_under(alone, scored)
        scored += alone
    scored = [(-score, kind, day, n, record) for score, kind, day, n, record, *_ in scored]
    scored.sort(key=lambda item: item[:4])
    return scored


def best(found, question, limit=30, today=None):
    """The records that best match the question, the closest first. Chat lines are searched on their own and take up to
    a third of the places, or more when little else matches; among the closest, a chat line has to match twice as well
    as a note (CHAT_WEIGHT). The same exchange is shown once."""
    rest, chats = no_chats(found), [record for record in found if record["kind"] == "chat"]
    main = ranked(rest, question, today=today)
    if WHY.search(question):  # "why" is answered by what the person wrote around the time it happened
        main = around(rest, main)
    side, seen = [], set()
    for item in ranked(chats, question, chat=True, today=today) if chats else []:
        if item[4]["text"].casefold() not in seen:  # the same exchange, word for word, is shown once: the closest, then the earliest
            seen.add(item[4]["text"].casefold())
            side.append(item)
    share = min(len(side), limit, max(limit // CHAT_SHARE, limit - len(main)))
    chosen = main[:limit - share] + [(score * CHAT_WEIGHT, *item) for score, *item in side[:share]]
    chosen.sort(key=lambda item: item[:4])
    return [item[4] for item in chosen]


def search(found, question, limit=30, today=None):
    """The records that best match the question, oldest first. Everyday dates ("last summer") are read as of `today`."""
    return sorted(best(found, question, limit, today), key=lambda record: record["day"])


# ---------- models ----------

def gemini_request(system, prompt, key, model=GEMINI_MODEL):
    body = {"systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0, "seed": 1}}
    return urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                                  data=json.dumps(body).encode("utf-8"),
                                  headers={"Content-Type": "application/json", "x-goog-api-key": key})


def gemini(system, prompt, key, model=GEMINI_MODEL, waits=(3, 8)):
    for wait in (*waits, None):  # Google answers 500 or 503 when it's busy: try again a little later
        try:
            with urllib.request.urlopen(gemini_request(system, prompt, key, model), timeout=120) as response:
                data = json.load(response)
            break
        except urllib.error.HTTPError as error:
            if error.code in (500, 503) and wait is not None:
                time.sleep(wait)
                continue
            gemini_error(error, model)
        except urllib.error.URLError as error:
            raise RuntimeError(f"Couldn't reach Gemini: {error.reason}") from None
    candidates = data.get("candidates") or [{}]
    return "".join(part.get("text", "") for part in (candidates[0].get("content") or {}).get("parts", []))


def gemini_error(error, model):
    """Google's error, in plain words."""
    detail = error.read().decode("utf-8", "replace")
    if "API key not valid" in detail or "API_KEY_INVALID" in detail:
        raise RuntimeError("That Gemini API key didn't work. Check GEMINI_API_KEY.") from None
    if error.code == 429:
        raise RuntimeError("Gemini's limit was reached. Wait a minute and try again.") from None
    if error.code == 404:
        raise RuntimeError(f"Gemini doesn't know the model \"{model}\". Choose another with --gemini-model.") from None
    if error.code in (500, 503):
        raise RuntimeError("Gemini is busy right now. Try again in a minute.") from None
    raise RuntimeError(f"Gemini returned an error ({error.code}).") from None


def ollama(system, prompt, model, host="http://localhost:11434"):
    body = {"model": model, "stream": False, "options": {"temperature": 0, "seed": 1},
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": prompt}]}
    request = urllib.request.Request(f"{host}/api/chat", data=json.dumps(body).encode("utf-8"), headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=600) as response:
            return json.load(response).get("message", {}).get("content", "")
    except urllib.error.HTTPError as error:
        if error.code == 404:
            raise RuntimeError(f"Ollama doesn't have the model \"{model}\". Get it with: ollama pull {model}") from None
        try:
            detail = json.loads(error.read().decode("utf-8", "replace")).get("error", "")
        except ValueError:
            detail = ""
        raise RuntimeError(f"Ollama returned an error ({error.code})" + (f": {detail[:300]}" if detail else ".")) from None
    except urllib.error.URLError:
        raise RuntimeError("Ollama isn't running on this computer. Start it, or install it from ollama.com.") from None


# ---------- answers ----------

SHORT_WORDS = {"st", "mr", "mrs", "ms", "dr", "vs", "etc", "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec"}


def sentences(text):
    text = re.sub(r"([.!?])\s*((?:\[\d+\])+)", r" \2\1", " ".join(text.split()))  # "party. [2]" → "party [2]."
    out, start = [], 0
    for match in re.finditer(r"[.!?]\s+", text):
        before = text[start:match.start()]
        last = re.findall(r"[^\W\d_]+$", before)
        if last and (last[0].casefold() in SHORT_WORDS or len(last[0]) == 1):
            continue
        out.append(text[start:match.end()].strip())
        start = match.end()
    if text[start:].strip():
        out.append(text[start:].strip())
    return out


def numbers(text):
    return {int(found.replace(",", "")) for found in re.findall(r"\d[\d,]*", text) if found.replace(",", "")}


def checked(answer, chosen):
    """Keep only the sentences that cite records and whose dates and numbers are in those records.
    Returns the answer with its citations renumbered from 1, and the records it used, in that order."""
    kept, used = [], []
    for sentence in sentences(answer):
        cited = [int(number) for number in re.findall(r"\[(\d+)\]", sentence)]
        cited = [number for number in cited if 1 <= number <= len(chosen)]
        if not cited:
            continue
        evidence = " ".join(line(chosen[number - 1]) + " " + chosen[number - 1]["day"].replace("-", " ") for number in cited)
        if numbers(re.sub(r"\[\d+\]", "", sentence)) - numbers(evidence):
            continue
        for number in cited:
            if number not in used:
                used.append(number)
        kept.append(re.sub(r"\[(\d+)\]", lambda m: f"[{used.index(int(m.group(1))) + 1}]" if int(m.group(1)) in used else "", sentence))
    return " ".join(kept), [chosen[number - 1] for number in used]


def answer(found, question, write=None, limit=30, note=None, today=None):
    """The answer as text. `write(system, prompt)` is the model; without one, the matching records are shown as they are.
    When the question names a time and nothing shown is from then, the first line says so: "Nothing from June to August
    2026. The closest in time:"."""
    chosen = search(found, question, limit, today)
    if not chosen:
        return "Nothing in your records matches that question."
    listed = "\n".join(f"  {line(record)}" for record in chosen)
    away = outside(chosen, question, today)  # nothing is from the time asked: say so, then show the closest in time
    if write is None:
        return (f"Nothing from {away}. The closest in time (no AI was used):" if away else "Records that match (no AI was used):") + f"\n{listed}"
    if note:
        note(len(chosen))
    prompt = "Records:\n" + "\n".join(f"[{number}] {line(record)}" for number, record in enumerate(chosen, 1)) + f"\n\nQuestion: {question}"
    if WHY.search(question):
        prompt += f"\n\n{WHY_NOTE}"
    written = write(SYSTEM, prompt).strip()
    nearest = search(found, question, 10, today)
    closest = "\n".join(f"  {line(record)}" for record in nearest)
    away_near = outside(nearest, question, today)
    if written.rstrip(".").casefold() == NO_ANSWER.rstrip(".").casefold():
        return (f"Nothing from {away_near}. The closest in time:" if away_near else "Your records don't say. The closest ones:") + f"\n{closest}"
    text, sources = checked(written, chosen)
    if not text:
        return (f"Nothing from {away_near}. " if away_near else "") + \
            f"The model's answer couldn't be checked against your records, so it isn't shown. The records that match:\n{closest}"
    return (f"Nothing from {away}. The closest in time:\n" if away else "") + text + "\n\nFrom your records:\n" + \
        "\n".join(f"[{number}] {line(record)}" for number, record in enumerate(sources, 1))


def main():
    parser = argparse.ArgumentParser(description="Ask a question about your life and get an answer from your own records, with the records it used.")
    parser.add_argument("exports", help="the folder with your exports (the same one Selfkeeper reads)")
    parser.add_argument("question", nargs="?", help="your question; leave it out to ask several, one per line")
    parser.add_argument("--ollama", metavar="MODEL", help="write the answer with a model on this computer, through Ollama (nothing leaves the computer)")
    parser.add_argument("--gemini", action="store_true", help="write the answer with Google Gemini: the question and the matching records are sent to Google (chat lines never are)")
    parser.add_argument("--gemini-model", default=GEMINI_MODEL, help=f"which Gemini model (default: {GEMINI_MODEL})")
    parser.add_argument("--me", action="append", default=[], help="your name as it appears in chats (repeat for each spelling)")
    parser.add_argument("--records", type=int, default=30, help="how many records to search out for each question (default: 30)")
    args = parser.parse_args()
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    if not Path(args.exports).is_dir():
        sys.exit(f"Not a folder: {args.exports}")
    if args.ollama and args.gemini:
        sys.exit("Choose one: --ollama or --gemini.")

    write = note = None
    if args.gemini:
        key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not key:
            sys.exit("Put your Gemini API key in GEMINI_API_KEY first. A free key: https://aistudio.google.com/apikey")
        write = lambda system, prompt: gemini(system, prompt, key, args.gemini_model)  # noqa: E731
        note = lambda count: print(f"(Sending your question and {count} records to Google Gemini.)", file=sys.stderr)  # noqa: E731
    elif args.ollama:
        write = lambda system, prompt: ollama(system, prompt, args.ollama)  # noqa: E731

    found = records(lifekeeper.build(args.exports, args.me), chats=not args.gemini)  # other people's words stay on this computer
    if not found:
        sys.exit("Nothing with a date was found. Check that the folder holds your exports (see docs/download-your-data).")

    def reply(question):
        try:
            print(answer(found, question, write, args.records, note))
        except RuntimeError as error:
            print(error, file=sys.stderr)
            return False
        return True

    if args.question:
        sys.exit(0 if reply(args.question) else 1)
    print(f"{len(found):,} records read. Ask a question, or press Enter to stop.")
    while True:
        try:
            question = input("\nAsk: ").strip()
        except EOFError:
            break
        if not question:
            break
        reply(question)


if __name__ == "__main__":
    main()
