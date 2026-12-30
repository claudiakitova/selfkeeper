#!/usr/bin/env python3
"""Ask: answer a question about your life from your own records, and show the records it used.

    python ask.py EXPORTS "When did I meet Leo?"                   # shows the matching records: no AI, nothing leaves this computer
    python ask.py EXPORTS "When did I meet Leo?" --ollama gemma3   # a written answer from a model running on this computer
    python ask.py EXPORTS "When did I meet Leo?" --gemini          # a written answer from Google Gemini (key in GEMINI_API_KEY)
    python ask.py EXPORTS --gemini                                 # keep asking, one question per line

It reads the same exports as Selfkeeper, and my chats: each reply of mine with the message before it, and the
messages that got no reply or began the talk.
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

try:  # installed with pip: part of the selfkeeper package
    from . import danger, direct, selfkeeper, moods as diary_moods, words as ru
except ImportError:  # run as a script from this folder
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import danger  # noqa: E402
    import direct  # noqa: E402
    import selfkeeper  # noqa: E402
    import moods as diary_moods  # noqa: E402
    import words as ru  # noqa: E402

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
KINDS = ["my note", "diary", "Facebook post", "Instagram post", "X post", "Instagram story", "comment", "trip", "home", "calendar", "LinkedIn", "book read",
         "Keep note", "call", "chat", "person", "messages", "photos", "location history", "period", "mood", "time", "AI chat", "searches", "music", "watched",
         "sleep", "steps"]


# ---------- records ----------

def top(counter, limit, unit=""):
    return ", ".join(f"{name} ({count:,}{unit})" for name, count in counter.most_common(limit))


def listened(minutes):
    """Time spent listening, as a monthly music line says it: "40 min", or "12 h" from an hour on."""
    return f"{minutes:,.0f} min" if minutes < 60 else f"{minutes / 60:,.0f} h"


def home_runs(by_month):
    """Where home was, as runs of months: [("Berlin", "2019-01", "2025-08")]."""
    runs = []
    for month in sorted(by_month):
        if runs and runs[-1][0] == by_month[month]:
            runs[-1][2] = month
        else:
            runs.append([by_month[month], month, month])
    return [tuple(run) for run in runs]


def said_line(day, chat, by, text):
    """A message no reply of mine goes with, as a line: "Paul Reed: “…”", "Me to Paul Reed: “…”", "Paul Reed in Choir: “…”",
    "Me in Choir: “…”" (said.ts: saidLine)."""
    group = chat.endswith(" (group)")
    where = f" in {chat[:-len(' (group)')]}" if group else "" if by else f" to {chat}"
    return f"{by or 'Me'}{where}: “{text}”"


# Between two messages somebody sent one right after the other, which a reply or a message keeps as one (selfkeeper.py: BURST).
# For the eye and for a rule that looks for words it is a space, a little wider than the others (ask.ts: NEXT).
NEXT = "\u2002"


def in_row(text):
    """What was written in a row, as a line has it."""
    return NEXT.join(filter(None, (" ".join(part.split()) for part in text.split("\n"))))


def records(life, chats=True):
    """Everything Selfkeeper found, as dated one-line records: {"day", "kind", "text"}. With `chats`, my chats too, as
    records of the kind "chat": each reply of mine with the message before it (its day is the day I answered; "wrote" is
    the day they wrote, when it was another), and the messages that got no reply or began the talk."""
    out = []

    def add(day, kind, text, wrote=None):
        text = NEXT.join(" ".join(part.split()) for part in text.split(NEXT)) if kind == "chat" else " ".join(str(text).split())
        if day and text:
            out.append({"day": day, "kind": kind, "text": text, **({"wrote": wrote} if wrote else {})})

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
        for day, title, *_ in items:
            add(day, "calendar", title)
    for items in life.did.values():
        for day, kind, text in items:
            add(day, kind, text)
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
        for day, person, said, reply, *wrote in life.replies:
            add(day, "chat", f"{person}: “{in_row(said)}” Me: “{in_row(reply)}”", wrote[0] if wrote else None)
        for day, chat, by, words_ in life.said:
            add(day, "chat", said_line(day, chat, by, in_row(words_)))
    for month, queries in life.searches.items():
        add(month, "searches", "Searched for " + "; ".join(query for query, _ in queries.most_common(12)))
    for month, activities in life.hours.items():
        add(month, "time", "Time spent: " + ", ".join(f"{name} ({hours:,.0f} h)" for name, hours in activities.most_common(6) if hours >= 0.5))
    for month, days in life.moods.items():
        if month and days:  # its days go with it, so an answer can count them (moods.py)
            told = diary_moods.mood_said(diary_moods.add_up([mood for _, mood in days]))
            out.append({"day": month, "kind": "mood", "text": " ".join(f"Mood {told} ({len(days)} day{'' if len(days) == 1 else 's'})".split()),
                        "moods": days})
    for month, nights in life.sleep.items():
        if nights:
            add(month, "sleep", "Slept " + selfkeeper.sleep_line(nights))
    for month, days in life.steps.items():
        if days:
            add(month, "steps", selfkeeper.steps_line(days))
    for person, card in life.people.items():
        add(card["first"], "person", f"{person}: first message {selfkeeper.when(card['first'])}, last message "
                                     f"{selfkeeper.when(card['last'])}, {card['messages']:,} messages")
    for month, people in life.talk.items():
        add(month, "messages", "Messages with " + top(people, 6))
    if life.located:
        for place, start, end in home_runs(selfkeeper.places.homes(life.located, life.told_homes, selfkeeper.newest_month(life))):
            add(start, "home", f"Home in {place}, {selfkeeper.when(start)} to {selfkeeper.when(end)}")
    for trip in life.trips:
        add(trip["start"], "trip", f"Trip to {', '.join(trip['places'][:6])}"
            + (f" ({', '.join(trip['countries'][:3])})" if trip["countries"] else "")
            + f", {selfkeeper.span(trip['start'], trip['end'])}, {trip['days']} days, {trip['photos']:,} photos"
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
        add(month, "music", "Listened most to " + ", ".join(f"{name} ({listened(minutes)})" for name, minutes in artists.most_common(4)))
    for month, shows in life.watched.items():
        add(month, "watched", "Watched " + ", ".join(name for name, _ in shows.most_common(5)))
    out.sort(key=lambda record: (record["day"], KINDS.index(record["kind"]) if record["kind"] in KINDS else len(KINDS)))
    return out


def line(record):
    return f"{selfkeeper.when(record['day'])} · {record['kind']} · {text_of(record)}"


def text_of(record):
    """A record's words as they are shown: a message written the day before my answer says its own day ("Mom, Jul 2, 2025:
    “Good night” Me: “Good night!”")."""
    if not record.get("wrote"):
        return record["text"]
    who, rest = record["text"].split(": “", 1)
    return f"{who}, {selfkeeper.when(record['wrote'])}: “{rest}"


# ---------- search ----------

WORD = re.compile(r"[^\W_]+")
STOP = set("""a an the and or but of in on at to for with by from as is are was were be been am do did does have has had i me my
mine you your we our us it its this that these those what when where who whom whose which how why about any ever there then than
so not no yes if into over out up down all some more most much many can could would should will shall doing now currently
nowadays
я мне меня мой моя моё мои ты вы он она оно мы они что когда где кто как почему зачем и или но в во на с со по о об к ко у за из
от до для это этот эта эти был была было были ли же не да бы то куда себя какой какая какое какие каком какую каких какого
сейчас теперь год году года годы годах годом лет делала делал делали делать делаю сделала сделал
каким какими каков какова каково каковы про""".split())
SAME = {"met": "meet", "went": "go", "gone": "go", "bought": "buy", "began": "begin", "got": "get", "left": "leave", "saw": "see",
        "seen": "see", "took": "take", "wrote": "write", "read": "read", "ate": "eat", "ran": "run", "flew": "fly", "made": "make"}
MONTHS = {name: number for number, names in enumerate(
    ["january jan январь января январе", "february feb февраль февраля феврале", "march mar март марта марте",
     "april apr апрель апреля апреле", "may май мая мае", "june jun июнь июня июне", "july jul июль июля июле",
     "august aug август августа августе", "september sep sept сентябрь сентября сентябре", "october oct октябрь октября октябре",
     "november nov ноябрь ноября ноябре", "december dec декабрь декабря декабре"], 1) for name in names.split()}


# Everyday short forms, read as the words they stand for, in a question and in the records alike (words). The family
# words are read as one another, so "mum" finds the person "Mom" and "grandfather" in a record is found by "grandpa".
SHORT_FORMS = {
    "bday": "birthday", "b-day": "birthday",
    "pics": "photos", "pix": "photos",
    "fav": "favorite", "fave": "favorite",
    "msg": "message", "msgs": "messages",
    "convo": "conversation", "convos": "conversations",
    "mum": "mom", "mama": "mom",
    "papa": "dad",
    "moms": "mom's", "mums": "mom's", "dads": "dad's", "grandmas": "grandma's", "grandpas": "grandpa's",
    "granddad": "grandpa", "grandfather": "grandpa",
    "granny": "grandma", "grandmother": "grandma",
    "bf": "boyfriend", "gf": "girlfriend",
    "xmas": "christmas",
    "nye": "new year's eve",
    "др": "день рождения", "днюха": "день рождения",
    "ppl": "people", "wat": "what", "rn": "now", "wheres": "where is", "whats": "what is", "lol": "",
}
SHORT_FORM = re.compile(r"(?<!\w)(" + "|".join(sorted(map(re.escape, SHORT_FORMS), key=len, reverse=True)) + r")(?!\w)")
ONE_WORD = {short: long for short, long in SHORT_FORMS.items() if " " not in long and "-" not in short}


# "my cats name", "annas birthday": what someone has, typed with no apostrophe.
NO_APOSTROPHE = re.compile(r"(?<![\w'’])(?!(?:his|this|its|whos|yours|ours|hers|theirs|has|was)\s)([^\W\d_]{2,})s\s+(birthday|bday|b-day|name|age)(?!\w)")


def in_full(lowered):
    """A casefolded question with its short forms written out: "my bday pics" → "my birthday photos"."""
    return SHORT_FORM.sub(lambda match: SHORT_FORMS[match.group()], NO_APOSTROPHE.sub(r"\1's \2", lowered))


def stem(word):
    """A rough base form, so "moved", "moves" and "moving" find "move", and the case forms of a Russian word share one
    ("озеру" and "озером" find "озеро": words.stem_ru). `word` is casefolded."""
    word = SAME.get(word, word)
    if not word.isascii():
        if ru.is_cyrillic(word):
            return ru.stem_ru(word)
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
     "visited visiting abroad fly flew flight flights отпуск путешествие путешествия путешествовала путешествовал "
     "путешествовать поездка поездок ездила ездил ездили съездила съездил съездили летала летал посетила посетил побывала побывал "
     "отдыхала отдыхал", ("trip",)),
    ("who кто кем кому кого talk talked talking chat chatted text texted message messages messaged wrote write friend friends "
     "общалась общался переписывалась переписывался переписка писала писал написала написал сообщение сообщений "
     "болтала болтал разговаривала разговаривал друзья подруга", ("person", "messages")),
    ("listen listened listening music song songs band bands слушала слушал музыка песня песни", ("music",)),
    ("watch watched watching show shows series film films movie movies смотрела смотрел посмотрела посмотрел фильм "
     "сериал кино", ("watched",)),
    ("read book books читала читал прочитала прочитал книга книжка", ("book read",)),
    ("sleep slept sleeping asleep insomnia tired woke awake спала спал сплю сон высыпалась высыпался выспалась "
     "бессонница", ("sleep",)),
    ("walk walked walking steps step active activity exercise ходила ходил хожу шаги шаг шагов прохожу проходила проходил гуляла "
     "гулял", ("steps",)),
    ("period periods месячные месячных цикл", ("period",)),
    ("mood moods feel felt feeling feelings happy happier happiest happiness unhappy sad sadder saddest sadness depressed "
     "anxious anxiety stressed stress lonely angry upset calm настроение чувствовала чувствовал чувство счастлива счастлив "
     "счастье счастливая счастливый грустно грусть грустная грустный тревожно тревога стресс одиноко устала устал "
     "радость спокойно", ("mood", "diary")),
    ("work worked working job jobs hours busy работала работал работать работа", ("LinkedIn", "time")),
    ("уволился уволилась уволиться уволили", ("LinkedIn",)),
    ("photo photos picture pictures фото фотография фотографии фотка снимок снимки", ("photos",)),
    ("note notes заметка заметок записала записал", ("my note", "Keep note")),
    ("diary journal дневник дневнике дневника", ("diary",)),
    ("search searched google googled искала искал гуглила гуглил", ("searches",)),
) for word in group.split()}
# such a word that my own lines say too: «Уволили из "Лазури"» answers «Когда меня уволили?» better than a list of jobs
SAID_TOO = {stem("уволили")}
# Left out on purpose, though they often say how someone felt: "down", "low", "well", "fine", "okay" and "doing" are
# too common in other senses ("wrote down", "did the trip go well", "okay, when did I...", "what was I doing in 2021"),
# "rested" becomes "rest" ("the rest of the year"), and "cycle" becomes "cycl", which "cycling" shares.

# A few phrases say a kind better than their words, or say none: "where was I" is about trips, "wrote down" about notes
# (not messages), and neither the "show" of "show me" nor the "going" of "what was going on" is about films or trips.
# They are read first and taken out of the question.
# "What happened", "what's new" and "what have I been up to" ask for nothing in particular: they are taken out too, and
# such a question is answered with the latest records (latest).
HINT_PHRASES = [(re.compile(pattern), kinds) for pattern, kinds in (
    (r"\bwhere\s+(?:was|were)\s+i\b|\bwas\s+i\s+in\b(?!\s+(?:the\s+|early\s+|late\s+)?(?:(?:19|20)\d{2}|january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|fall|autumn|winter)\b)"
     r"|\bbeen\s+to\b", ("trip",)),
    (r"\b(?:wrote|write|written|jotted)\s+down\b", ("my note", "Keep note")),
    (r"\bfavou?rite\s+(?:band|singer|musician|artist)s?\b|(?<!\w)любим\w*\s+(?:групп\w*|исполнител\w*|певец|певиц\w*|музыкант\w*)", ("music",)),
    (r"\b(?:show|tell|give)\s+me\b|\bgoing\s+on\b", ()),
    (r"\bwhat\s*(?:['’]?s|\s+is)\s+new\b|\banything\s+new\b|\bwhat\s+happened\b|\bup\s+to\b|(?<!\w)что\s+нового(?!\w)", ()),
    (r"(?<!\w)где\s+(?:же\s+)?(?:я\s+)?был[аи]?(?:\s+я)?(?!\w)|(?<!\w)был[аи]?\s+(?:ли\s+)?(?:я\s+)?в(?!\w)(?!\s+(?:19|20)\d{2}(?!\d))", ("trip",)),
    (r"(?<!\w)что\s+(?:случилось|произошло)(?!\w)|(?<!\w)чем\s+я\s+занимал(?:ась|ся)(?!\w)", ()),
)]
# "How many times" and "how often" count: the word "times" isn't searched (it would find the time tracker's months).
HOW_MANY_TIMES = re.compile(r"\bhow\s+(?:many\s+times|often)\b")
HOW_MANY_TIMES_RU = re.compile(r"(?<!\w)(?:сколько\s+раз|как\s+часто)(?!\w)")
RIGHT_NOW = re.compile(r"\bright\s+now\b")
# "What was 2019 like", "what did it look like": "like" only asks how something was, so it isn't searched, or it would find
# any line with the word in it. "What does Leo like" keeps it.
WHAT_LIKE = re.compile(r"\b(what(?:['’]?s|\s+(?:is|was|were|are))\b(?:(?!\blike\b).)*?|"
                       r"what\s+(?:did|does|do|will|would)\b(?:(?!\blike\b).)*?(?=\s+(?:look|be)\s+like\b))"
                       r"(?:\s+(?:look|looked|looking|be|been))?\s+like\b")
HINT_ALONE = 1.0  # a record of a hinted kind with none of the question's words: as much as a record that only has its date
HINT_LIFT = 2.0   # a record of a hinted kind that has the question's words counts twice
ECHO = 0.5        # a record whose whole text is one of the question's words counts half

# Words that choose or count among the records ("my last trip", "who did I text the most") rather than say what to look
# for: searched, "last" would find every "last message". Only inside quotation marks are they searched as words.
SELECTORS = {stem(word) for word in "last latest newest first most least longest shortest many much total average top best worst year years год "
                                    "compare compared comparison сколько больше меньше всего чаще реже первый первая первое "
                                    "первую впервые последний последняя последнее последнюю самый самая самое самую самые "
                                    "длинная долгая короткая лучший худший сравни сравнить сравнение".split()}

# Feeling words with a side: "when was I sad" is answered by the months with the lowest average mood and by the diary lines that say "sad", not by the earliest diary line.
SAD = {stem(word) for word in "unhappy sad sadder saddest sadness depressed anxious anxiety stressed stress lonely angry upset "
                              "грустно грусть грустная грустный тревожно тревога стресс одиноко устала устал".split()}
HAPPY = {stem(word) for word in "happy happier happiest happiness calm счастлива счастлив счастье счастливая счастливый "
                                "радость спокойно".split()}

# The person's own words, and the monthly digests of what they searched, heard and watched: when both have the
# question's words, the person's own come first ("when did I get my cat": the note, then the searches about cats).
MINE = ("my note", "diary", "Facebook post", "Instagram post", "X post", "Instagram story", "comment", "Keep note")
DIGESTS = ("searches", "music", "watched")


_STEMS = {}  # a word as found in a record → its stem: a life of 45,000 records says the same words again and again


def words(text):
    """The words of a text as the search counts them: casefolded, stemmed, without stop words and numbers."""
    out = []
    for found in WORD.findall(text):
        stemmed = _STEMS.get(found)
        if stemmed is None:
            word = found.casefold()
            stemmed = "" if word in STOP or word.isdigit() else stem(ONE_WORD.get(word, word))
            if len(_STEMS) > 200000:
                _STEMS.clear()
            _STEMS[found] = stemmed
        if stemmed:
            out.append(stemmed)
    return out


def hints(text):
    """The kinds of record a question's everyday words point to, and the question without the phrases that said so.
    "Where did I go on vacation" points to trips, "who did I talk to" to people and messages (HINTS, HINT_PHRASES)."""
    kinds = set()
    text = RIGHT_NOW.sub(" now ", HOW_MANY_TIMES_RU.sub(" сколько ", HOW_MANY_TIMES.sub(" how many ", WHAT_LIKE.sub(r"\1", text))))
    for pattern, said in HINT_PHRASES:
        if pattern.search(text):
            kinds.update(said)
            text = pattern.sub(" ", text)
    for word in WORD.findall(text):
        kinds.update(HINTS.get(stem(word), ()))
    return kinds, text


WHY = re.compile(r"\b(?:why|how come|what made me|reasons?|почему|зачем|отчего|причин\w*)\b", re.IGNORECASE)
WHY_NOTE = "This question asks why: give only the reasons the records state."
# the person's own words and feelings: where the reasons for a change are written down. The title of an AI chat isn't one of
# them: the AI called it so, after what I asked it, and it gives no reason of mine
OWN = ("my note", "diary", "Facebook post", "Instagram post", "X post", "Instagram story", "comment", "Keep note", "mood", "searches")


def month_number(day):
    return int(day[:4]) * 12 + int(day[5:7]) - 1


EVENTS = MINE + ("trip", "home", "calendar", "LinkedIn")  # kinds that tell of a step in a life, not a month's digest


def around(found, scored, anchors=1, each=8, events=()):
    """For a "why" question: what the person wrote from the month before to the month after the best match (notes,
    diary, posts, searches, moods), even with none of the question's words. Each ranks under the match it's around, the
    nearest month first. `scored` items are (-score, kind, day, n, record), best first. When the question points to a
    kind of step in a life (`events`: "why did I change jobs" points to LinkedIn), the best match of that kind is what
    the reasons are around: the new job, not a post with the word "change"."""
    best = {id(item[4]): item for item in scored}
    count = len(scored)
    dated = [item for item in scored if len(item[4]["day"]) >= 7]
    pointed = [item for item in dated if item[4]["kind"] in events and item[4]["kind"] in EVENTS]
    # the newest of steps that fit as well as each other: "why did I leave my job" is about the last one
    pointed.sort(key=lambda item: (item[0], -month_number(item[4]["day"])))
    months = [month_number(anchor[4]["day"]) for anchor in (pointed or dated)[:anchors]]
    for anchor in (pointed or dated)[:anchors]:
        month = month_number(anchor[4]["day"])
        near = [record for record in found
                if record["kind"] in OWN and len(record["day"]) >= 7 and abs(month_number(record["day"]) - month) <= 1]
        if pointed:  # my own words first, the nearest first, right under the step they explain
            near.sort(key=lambda record: (record["kind"] not in MINE, OWN.index(record["kind"]), abs(month_number(record["day"]) - month), record["day"]))
        else:
            near.sort(key=lambda record: (abs(month_number(record["day"]) - month), OWN.index(record["kind"]), record["day"]))
        for k, record in enumerate(near[:each]):
            score = anchor[0] if pointed else anchor[0] * 0.5 / (1 + abs(month_number(record["day"]) - month))
            old = best.get(id(record))
            if old is None or score < old[0] or pointed and score == old[0] and anchor[1] < old[1]:
                kind = anchor[1] + 1e-3 * (k + 1) if pointed else KINDS.index(record["kind"]) if record["kind"] in KINDS else len(KINDS)
                best[id(record)] = (score, kind, record["day"], old[3] if old else count, record)
                count += 0 if old else 1

    def last(item):
        """A count of a month never leads a why, nor the title an AI gave a chat; nor, when the question points to a step, a line far from it: a 2021
        post with the word "change" doesn't explain a job change in 2024."""
        record = item[4]
        far = bool(pointed) and (len(record["day"]) < 7 or all(abs(month_number(record["day"]) - month) > 1 for month in months))
        return (record["kind"] in COUNTS or record["kind"] == "AI chat") * 2 + far
    # behind everything else, even after the chat lines are put among them (best sorts by score again)
    out = [(item[0] + BEHIND * last(item), *item[1:]) if last(item) else item for item in best.values()]
    return sorted(out, key=lambda item: item[:4])


# Kinds of record that count a month (photos, messages, music, steps, sleep): never the reason for anything.
COUNTS = ("photos", "messages", "music", "steps", "sleep", "location history")
BEHIND = 1000.0  # added to the score of a line that must come after the rest of a why


# Seasons by the month they start in: winter is December to February, spring March to May, summer June to August, fall
# September to November.
SEASONS = {"winter": 12, "spring": 3, "summer": 6, "fall": 9, "autumn": 9}
SEASONS_RU = {"зим": 12, "весн": 3, "лет": 6, "осен": 9}
NUMBERS = {"a": 1, "an": 1, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
           "один": 1, "одну": 1, "два": 2, "две": 2, "пару": 2, "три": 3, "четыре": 4, "пять": 5, "шесть": 6, "семь": 7,
           "восемь": 8, "девять": 9, "десять": 10}
SEASONS_SAID = r"winter|spring|summer|fall|autumn"
SEASON = "(" + SEASONS_SAID + ")"
COUNT = r"([0-9]{1,2}|(?:a\s+)?couple(?:\s+of)?|an?|one|two|three|four|five|six|seven|eight|nine|ten)"
COUNT_RU = r"([0-9]{1,2}|один|одну|два|две|пару|три|четыре|пять|шесть|семь|восемь|девять|десять)"
# Each pattern with the kind of time it names. They are read in this order and taken out of the question, so a longer
# phrase ("the summer before last") goes before a shorter one inside it ("in the summer").
HOLIDAYS_SAID = r"christmas\s+eve|christmas|new\s+year['’]?s\s+eve|new\s+year(?:['’]?s)?(?:\s+day)?|easter|halloween|thanksgiving"
HOLIDAY = "(" + HOLIDAYS_SAID + ")"
HOLIDAY_RU = r"(рождеств\w*|нов(?:ый|ым|ого)\s+год\w*)"
MONTHS_SAID = (r"january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|"
               r"november|nov|december|dec")
MONTHS_SAID_RU = (r"(?:январ|феврал|апрел|июн|июл|сентябр|октябр|ноябр|декабр)(?:ь|я|е|ю|ем|ём)|ма(?:й|я|е|ю|ем)|"
                  r"(?:март|август)(?:а|е|у|ом)?")
OF_MONTHS_RU = r"(?:январ|феврал|апрел|ма|июн|июл|сентябр|октябр|ноябр|декабр)я|(?:март|август)а"
YEAR = r"((?:19|20)[0-9]{2})"
LAST_NIGHT = r"(?<!the )(?<!our )(?<!my )last\s+night(?!\s+(?:of|before)\b)"  # a day, and not "the last night of the trip"
YEAR_RU = YEAR + r"(?:\s+(?:годом|года|году|год|г\.?))?"
ON_DAY = r"\s+(?:the\s+)?[0-9]{1,2}(?:st|nd|rd|th)?"
# Where a stretch of time starts or ends: "April 2024", "April" or "2024". A day is read as its month.
TURN = r"(?:(" + MONTHS_SAID + r")(?:" + ON_DAY + r")?(?:,?\s+(?:of\s+)?" + YEAR + r")?|" + YEAR + r")"
TURN_RU = r"(?:(?:[0-9]{1,2}\s+)?(" + MONTHS_SAID_RU + r")(?:\s+" + YEAR_RU + r")?|" + YEAR_RU + r")"
EVERYDAY_DATES = [(kind, re.compile(pattern)) for kind, pattern in (
    ("stretch", r"\b(?:(from|between)\s+)?" + TURN + r"(?:\s*[-–—]\s*|\s+(to|till|until|through|and)\s+)(?:" + TURN
     + r"|(now|today|(?:the\s+)?present))\b"),                                               # from 2019 to 2021, April-June 2025
    ("stretch", r"(?<!\w)(?:(с|со|от|между)\s+)?" + TURN_RU + r"(?:\s*[-–—]\s*|\s+(по|до|и)\s+)(?:" + TURN_RU
     + r"|(сейчас|сегодня))(?:\s+(?:годы|годах|годов|годами|гг\.?))?(?!\w)"),                # с апреля по июнь 2025
    ("since month", r"\bsince\s+(?:(?:early|late|mid)\s+)?(" + MONTHS_SAID + r")(?:" + ON_DAY + r")?(?:,?\s+(?:of\s+)?"
     + YEAR + r")?\b"),                                                                       # since May 2023
    ("since month", r"(?<!\w)с\s+(?:(?:начала|середины|конца)\s+)?(" + OF_MONTHS_RU + r")(?:\s+" + YEAR_RU
     + r")?(?!\w)(?!\s+(?:по|до)\s)"),                                                       # с мая 2023 года
    ("since last", r"\bsince\s+(?:the\s+)?last\s+(year|month|week|" + SEASONS_SAID + "|" + MONTHS_SAID + r")\b"),  # since last summer
    ("since last", r"(?<!\w)с\s+прошл(?:ого|ой)\s+(год(?=а)|месяц(?=а)|недел(?=и)|зим(?=ы)|весн(?=ы)|лет(?=а)|осен(?=и)|"
     + OF_MONTHS_RU + r")\w?(?!\w)"),                                                         # с прошлого лета
    ("after", r"\bafter\s+" + YEAR + r"\b"),                                                  # after 2022: from 2023 on
    ("after", r"(?<!\w)после\s+" + YEAR_RU + r"(?!\w)"),
    ("year before", r"\b(?:in\s+)?(?:the\s+)?year\s+before\s+" + YEAR + r"\b"),                # the year before 2023
    ("before", r"\b(?:before|until|till|prior\s+to)\s+(?:(" + MONTHS_SAID + r"),?\s+(?:of\s+)?)?" + YEAR + r"\b"),  # before 2023: up to 2022
    ("before", r"(?<!\w)до\s+(?:(" + OF_MONTHS_RU + r")\s+)?" + YEAR_RU + r"(?!\w)"),         # до мая 2023 года
    ("decade", r"\b(?:in\s+)?(?:the\s+)?((?:19|20)[0-9]0)['’]?s\b"),                          # in the 2010s
    ("decade", r"(?<!\w)(?:в\s+)?((?:19|20)[0-9]0)-?(?:е|х|ые|ых)(?:\s+год(?:ы|ах|ов))?(?!\w)"),  # в 2010-х
    ("holiday year", r"\b" + HOLIDAY + r"\s+(?:of\s+)?((?:19|20)[0-9]{2})\b"),                 # Christmas 2023
    ("last holiday", r"\b(last|this)\s+" + HOLIDAY + r"\b"),                                    # last Christmas
    ("any holiday", r"\b" + HOLIDAY + r"\b"),                                                   # at Christmas: any year's
    ("last holiday", r"(?<!\w)(?:в\s+|на\s+)?(прошл\w*|эт\w*)\s+" + HOLIDAY_RU + r"(?!\w)"),  # в прошлое Рождество
    ("any holiday", r"(?<!\w)(?:на|под|в)\s+" + HOLIDAY_RU + r"(?!\w)"),                       # на Новый год
    ("seasons ago", r"\b" + COUNT + r"\s+(winter|spring|summer|fall|autumn)s?\s+ago\b"),        # two summers ago
    ("season before last", r"\b(?:in\s+)?(?:the\s+)?" + SEASON + r"\s+before\s+last\b"),      # the summer before last
    ("before last", r"\b(?:in\s+)?(?:the\s+)?(year|month)\s+before\s+last\b"),                # the year before last
    ("past", r"\b(?:the\s+)?(?:last|past)\s+" + COUNT + r"\s+(years?|months?)\b"),             # in the last 3 years
    ("past", r"\b(?:the\s+)?past\s+()(year|month)\b"),                                         # over the past year
    ("since", r"\bsince\s+((?:19|20)[0-9]{2})\b"),                                             # since 2023
    ("recently", r"\b(?:recently|lately)\b"),
    ("week", r"\b(last|this)\s+week\b"),                                                       # last week, this week
    ("day", r"\b(yesterday|today|" + LAST_NIGHT + r")\b"),
    ("season year", r"\b(?:in\s+)?(?:the\s+)?" + SEASON + r"\s+(?:of\s+)?((?:19|20)[0-9]{2})\b"),  # in the summer of 2023
    ("season year", r"\b(?:in\s+)?(?:the\s+)?" + SEASON + r"\s+(?:of\s+)?['’]?([0-9]{2})\b"),    # summer 22, summer '22
    ("season year", r"\b(?:in\s+(?:the\s+)?|the\s+)" + SEASON + r"\s+in\s+" + YEAR + r"\b"),    # in summer in 2023
    ("last season", r"\b(?:in\s+)?(last|this)\s+" + SEASON + r"\b"),                          # last summer, this winter
    ("last year", r"\b(?:in\s+)?(last|this)\s+(year|month)\b"),                                # last year, this month
    ("ago", r"\b" + COUNT + r"\s+(years?|months?)\s+ago\b"),                                   # 3 years ago, a couple of years ago
    ("season before last", r"(?<!\w)позапрошл\w*\s+(зим|весн|лет|осен)\w*"),                   # позапрошлым летом
    ("before last", r"(?<!\w)(?:в\s+)?позапрошл\w*\s+(год|месяц)\w*"),                        # в позапрошлом году
    ("since", r"(?<!\w)с\s+((?:19|20)[0-9]{2})(?:\s+(?:года|г\.?))?(?!\w)(?!\s+(?:по|до)\s)"),  # с 2023 года
    ("recently", r"(?<!\w)(?:недавно|в\s+последнее\s+время)(?!\w)"),
    ("week", r"(?<!\w)(?:на\s+)?(прошл\w*|эт\w*)\s+недел\w*"),                                 # на прошлой неделе
    ("day", r"(?<!\w)(вчера|сегодня|(?:прошлой|этой)\s+ночью)(?!\w)"),
    ("last season", r"(?<!\w)(прошл\w*|эт\w*)\s+(зим|весн|лет|осен)\w*(?!\w)(?!\s+(?:19|20)\d\d)"),  # прошлым летом, этой зимой; «прошло лето 2025» is that year's
    ("last year", r"(?<!\w)(?:в\s+)?(прошл\w*|эт\w*)\s+(год|месяц)\w*"),                       # в прошлом году, в этом месяце
    ("ago", r"(?<!\w)(?:" + COUNT_RU + r"\s+)?(год|года|лет|месяц|месяца|месяцев)\s+назад(?!\w)"),  # 3 года назад, год назад
    ("season year", r"(?<!\w)(зим|весн|лет|осен)\w*\s+((?:19|20)?[0-9]{2})(?:\s+(?:года|г\.?))?(?!\w)"),  # весной 2024, летом 22
    ("any year", r"\b(?:in\s+(?:the\s+)?)" + SEASON + r"\b|(?<!\w)(летом|зимой|весной|осенью)(?!\w)"),  # in summer, летом
)]


# Two times held against each other are no stretch: "how did my sleep change from 2024 to 2025".
AGAINST = re.compile(r"\b(?:chang(?:e|ed|es|ing)|compar\w*|differ\w*|versus|vs)\b|(?<!\w)(?:измен|помен|сравн|отлич|разниц|против)")
MONTH_STEMS_RU = ("январ", "феврал", "март", "апрел", "ма", "июн", "июл", "август", "сентябр", "октябр", "ноябр", "декабр")


def month_named(word):
    """The number of a month in any of its forms: "sept" is 9, "апрелем" is 4."""
    return MONTHS.get(word) or next(n for n, start in enumerate(MONTH_STEMS_RU, 1) if word.startswith(start))


# A month, a season or a holiday beside its year said as of today: "in April last year", "Christmas two years ago", "last
# year in summer".
NAMED = r"(" + MONTHS_SAID + "|" + SEASONS_SAID + "|" + HOLIDAYS_SAID + r")"
NAMED_RU = r"(" + MONTHS_SAID_RU + r"|зим(?:а|ы|е|у|ой)|весн(?:а|ы|е|у|ой)|лет(?:о|а|у|ом|е)|осен(?:ь|и|ью))"
YEAR_BACK = r"(?:(last|this)\s+year|(?:the\s+)?year\s+(before)\s+last|" + COUNT + r"\s+years?\s+ago)"
YEAR_BACK_RU = r"(?:(?:в\s+)?(прошл|позапрошл|эт)\w*\s+год[ау]|(?:" + COUNT_RU + r"\s+)?(?:год|года|лет)\s+назад)"
NAMED_THEN_BACK = re.compile(
    r"\b((?:in|the|of|on|at|around|during|over|for|since|until|till|before|after|from|to|and|or|between|early|late|mid|was|my)\s+)?"
    + NAMED + r"(" + ON_DAY + r")?,?\s+(?:(?:of|in)\s+)?" + YEAR_BACK + r"\b")
BACK_THEN_NAMED = re.compile(
    r"\b(?:in\s+)?" + YEAR_BACK + r",?\s+((?:in|on|at|around|during|over|for|since|from|between)\s+(?:(?:the|early|late|mid)\s+)*)"
    + NAMED + r"(" + ON_DAY + r")?\b")
NAMED_THEN_BACK_RU = re.compile(r"(?<!\w)" + NAMED_RU + r"\s+" + YEAR_BACK_RU + r"(?!\w)")
BACK_THEN_NAMED_RU = re.compile(
    r"(?<!\w)" + YEAR_BACK_RU + r",?\s+((?:(?:в|во|на|с|до|после|начале|середине|конце)\s+)*)" + NAMED_RU + r"(?!\w)")


def years_written(lowered, year):
    """A casefolded question with the year written out beside a month, a season or a holiday, `year` being this one: "in april
    last year" becomes "in april 2025", "last year in summer" becomes "in summer 2025"."""
    def back(which, before, count):
        if which:
            return year - {"last": 1, "прошл": 1, "позапрошл": 2}.get(which, 0)
        return year - (2 if before else how_many(count or ""))

    def named_first(match):
        opener, name, day, which, before, count = match.groups()
        if name in ("may", "fall") and not opener:
            return match.group()  # "did I fall last year": the verb
        return f"{opener or ''}{name}{day or ''} {back(which, before, count)}"

    lowered = NAMED_THEN_BACK.sub(named_first, lowered)
    lowered = BACK_THEN_NAMED.sub(lambda m: f"{m[4]}{m[5]}{m[6] or ''} {back(m[1], m[2], m[3])}", lowered)
    lowered = NAMED_THEN_BACK_RU.sub(lambda m: f"{m[1]} {back(m[2], None, m[3])}", lowered)
    return BACK_THEN_NAMED_RU.sub(lambda m: f"{m[3]}{m[4]} {back(m[1], None, m[2])}", lowered)


def easter(year):
    """Western Easter Sunday of a year (the Gregorian computus, as in the "anonymous" algorithm of 1876)."""
    a, b, c = year % 19, year // 100, year % 100
    d, e = divmod(b, 4)
    g = (8 * b + 13) // 25
    h = (19 * a + b - d - g + 15) % 30
    i, k = divmod(c, 4)
    l = (32 + 2 * e + 2 * i - h - k) % 7  # noqa: E741
    m = (a + 11 * h + 19 * l) // 433
    month = (h + l - 7 * m + 90) // 25
    return date(year, month, (h + l - 7 * m + 33 * month + 19) % 32)


def holiday(name, year):
    """The day a holiday falls on in a year. Thanksgiving is the American one, the fourth Thursday of November; in
    Russian, Рождество is the Orthodox Christmas on January 7, and Новый год is January 1."""
    name = " ".join(name.split())
    if name.startswith("christmas eve"):
        return date(year, 12, 24)
    if name.startswith("christmas"):
        return date(year, 12, 25)
    if name.startswith("new year") and name.endswith("eve"):
        return date(year, 12, 31)
    if name.startswith(("new year", "нов")):
        return date(year, 1, 1)
    if name == "easter":
        return easter(year)
    if name == "halloween":
        return date(year, 10, 31)
    if name == "thanksgiving":
        first = date(year, 11, 1)
        return first + timedelta(days=(3 - first.weekday()) % 7 + 21)
    return date(year, 1, 7)  # рождество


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
    "recently" (the last 3 months) run up to this month; "last week", "yesterday" and "today" are the month they fall in.
    "From April to June 2025" is one span, and "from April to June" the months between of no year in particular."""
    day = str(today or date.today())[:10]
    now = int(day[:4]) * 12 + int(day[5:7]) - 1
    spans, months = [], set()
    lowered = years_written(lowered, now // 12)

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

    def since(month, year):
        """From a month up to now: the latest one that has begun when no year is named."""
        begun = (int(year) if year else now // 12) * 12 + month - 1
        return min(begun if year or begun <= now else begun - 12, now), now

    def stretch(month, year, until, end):
        """From one month and year to another. A month or a year left out: from January, to December, and "November to
        February 2025" starts the year before."""
        if year and end and int(year) * 12 + (month or 1) > int(end) * 12 + (until or 12):
            month, year, until, end = until, end, month, year  # "from 2021 to 2019"
        month, until = month or 1, until or 12
        length = (until - month) % 12
        if not end:
            return int(year) * 12 + month - 1, int(year) * 12 + month - 1 + length
        close = int(end) * 12 + until - 1
        return int(year) * 12 + month - 1 if year else close - length, close

    def found(match, kind):
        groups = match.groups()
        last = bool(groups) and (groups[0] or "").startswith(("last", "прошл"))
        if kind == "stretch":
            opener, month, year, alone, joined_by, until, end, end_alone, up_to_now = groups
            if joined_by and (AGAINST.search(lowered) or joined_by in ("and", "и") and opener not in ("between", "между")):
                return match.group()  # "April and June": two times, each on its own
            month, until = month and month_named(month), until and month_named(until)
            year, end = year or alone, end or end_alone
            if up_to_now:
                spans.append(since(month or 1, year))
            elif year or end:
                spans.append(stretch(month, year, until, end))
            else:
                months.update((month - 1 + step) % 12 + 1 for step in range((until - month) % 12 + 1))
        elif kind == "since month":
            spans.append(since(month_named(groups[0]), groups[1]))
        elif kind == "since last":
            start = SEASONS.get(groups[0]) or SEASONS_RU.get(groups[0])
            if start:
                spans.append((season(start, True)[0], now))
            elif groups[0] in ("year", "год"):
                spans.append((now // 12 * 12 - 12, now))
            elif groups[0] in ("month", "месяц"):
                spans.append((now - 1, now))
            else:
                spans.append((month_of(7), now) if groups[0] in ("week", "недел") else since(month_named(groups[0]), None))
        elif kind == "after":
            if int(groups[0]) >= now // 12:
                return match.group()
            spans.append((int(groups[0]) * 12 + 12, now))
        elif kind == "year before":
            spans.append((int(groups[0]) * 12 - 12, int(groups[0]) * 12 - 1))
        elif kind == "before":
            end = int(groups[1]) * 12 + (month_named(groups[0]) if groups[0] else 1) - 2
            if end > now:
                return match.group()
            spans.append((ru.BEGINNING, end))
        elif kind == "decade":
            spans.append((int(groups[0]) * 12, int(groups[0]) * 12 + 119))
        elif kind == "holiday year":
            when = holiday(groups[0], int(groups[1]))
            spans.append((when.year * 12 + when.month - 1,) * 2)
        elif kind == "last holiday":
            when = holiday(groups[1], int(day[:4]))
            if last and when >= date.fromisoformat(day):
                when = holiday(groups[1], int(day[:4]) - 1)  # "last" is the latest one before today
            spans.append((when.year * 12 + when.month - 1,) * 2)
        elif kind == "any holiday":
            if groups[0] == "easter":
                return match.group()  # its month changes from year to year: no time, only the word
            months.add(holiday(groups[0], 2001).month)
        elif kind == "season year":
            start = SEASONS.get(groups[0]) or SEASONS_RU[groups[0]]
            year = int(groups[1]) if len(groups[1]) == 4 else 2000 + int(groups[1])
            if year > now // 12:
                year -= 100  # summer 99 is 1999
            first = year * 12 + start - 1 - (12 if start == 12 else 0)  # the winter of 2023 is Dec 2022 to Feb 2023
            spans.append((first, first + 2))
        elif kind == "last season":
            first, end = season(SEASONS.get(groups[1]) or SEASONS_RU[groups[1]], last)
            if last and re.search(r"(?<!\w)(?:this\s+(?:past\s+)?|эт\w*\s+)" + groups[1], lowered) and season(SEASONS.get(groups[1]) or SEASONS_RU[groups[1]], False)[0] == first:
                first, end = first - 12, end - 12  # "this summer or last summer"
            spans.append((first, end))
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
            count = how_many(groups[0] or "")
            if count == 1 and groups[1].startswith(("year", "год")):
                spans.append((now - 12, now - 12))  # "a year ago" is this month a year ago
            elif groups[1].startswith(("year", "год", "лет")):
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
            month = month_of(0 if groups[0] in ("today", "сегодня") else 1)
            spans.append((month, month))
        else:
            start = SEASONS[groups[0]] if groups[0] else {"зимой": 12, "весной": 3, "летом": 6, "осенью": 9}[groups[1]]
            months.update((start - 1 + step) % 12 + 1 for step in range(3))
        return " "

    for kind, pattern in EVERYDAY_DATES:
        lowered = pattern.sub(lambda match: found(match, kind), lowered)
    as_text = lambda number: f"{number // 12:04d}-{number % 12 + 1:02d}"  # noqa: E731
    return [(as_text(first), as_text(last)) for first, last in spans], months, lowered


# The kinds of everyday time that name a season or a holiday as of today: when nothing is from then, the same season or
# holiday a year or more earlier can be shown instead (instead).
CYCLIC = ("last season", "seasons ago", "season before last", "last holiday")


def cyclic(question):
    """The season or holiday a question names as of today ("last summer", "two winters ago", "last Christmas",
    "прошлым летом"), as ("season", the month it starts in) or ("holiday", its name as the question says it); None when
    it names none."""
    lowered = in_full(question.casefold())
    for kind, pattern in EVERYDAY_DATES:
        match = pattern.search(lowered)
        if match is None:
            continue
        if kind in CYCLIC:
            groups = match.groups()
            if kind == "last holiday":
                return "holiday", " ".join(groups[1].split())
            return "season", SEASONS.get(groups[-1]) or SEASONS_RU[groups[-1]]
        lowered = pattern.sub(" ", lowered)
    return None


NAMED_DAY = re.compile(r"\b(yesterday|today|" + LAST_NIGHT + r")\b|(?<!\w)(вчера|сегодня|(?:прошлой|этой)\s+ночью)(?!\w)")


def named_day(question, today=None):
    """The day a question names as "yesterday", "last night" or "today" ("вчера", "прошлой ночью", "сегодня"), as "YYYY-MM-DD"; None
    otherwise."""
    match = NAMED_DAY.search(question.casefold())
    if not match:
        return None
    day = date.fromisoformat(str(today or date.today())[:10])
    return str(day - timedelta(days=0 if (match.group(1) or match.group(2)) in ("today", "сегодня") else 1))


# "May" is a month only where a month stands: "in May", "May 2025", "May 5", "April and May", "how was May". Elsewhere it is
# the verb or someone's name ("what may I ask", "who is May").
AND_MONTH = r"(?:\s*[,&/]\s*|\s+(?:and|or|than|to|with|vs\.?|versus)\s+)(?:in\s+)?"
MAY = re.compile(
    r"\b(?:in|of|last|this|next|since|until|till|before|after|during|each|every|early|late|mid|my)\s+may\b"
    r"|(?<!what )\bmay,?\s+(?:of\s+)?(?:19|20)[0-9]{2}\b|\bmay\s+(?:19|20)[0-9]{2}\s+(?:was|were|looked|felt)\b"
    r"|\bmay\s+[0-9]{1,2}(?:st|nd|rd|th)?\b|\b[0-9]{1,2}(?:st|nd|rd|th)?\s+may\b"
    r"|\b(?:" + MONTHS_SAID + r")(?:\s+(?:19|20)[0-9]{2})?" + AND_MONTH + r"may\b|\bmay" + AND_MONTH + r"(?:" + MONTHS_SAID + r")\b"
    r"|\bhow\s+was\s+may\b|\bwhat\s+was\s+may\s+like\b")
MONTH_AND_YEAR = re.compile(r"(?<!\w)(" + MONTHS_SAID + "|" + MONTHS_SAID_RU + r")(?:" + ON_DAY + r")?,?\s+(?:of\s+)?" + YEAR + r"(?!\w)")


def dates_in(question, today=None):
    """The years, months and spans of months a question names: "in 2021", "in March", "last summer" (as of `today`)."""
    spans, months, lowered = everyday_dates(in_full(question.casefold()), today)
    years = set(re.findall(r"\b(?:19|20)\d{2}\b", lowered))
    months |= {MONTHS[word] for word in WORD.findall(lowered) if word in MONTHS and word != "may"}
    if MAY.search(lowered):
        months.add(5)
    if len(years) > 1 and len(months) > 1:
        # "December 2025 and January 2026": each month in its own year
        named = {(month_named(month), year) for month, year in MONTH_AND_YEAR.findall(lowered)}
        if {month for month, _ in named} == months and {year for _, year in named} == years:
            spans += [(f"{year}-{month:02d}", f"{year}-{month:02d}") for year, month in sorted((year, month) for month, year in named)]
            years, months = set(), set()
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


def record_on_time(record, years, months, spans):
    """on_time for a record: a chat counts on the day they wrote too, when I answered on another."""
    return on_time(record["day"], years, months, spans) or bool(record.get("wrote")) and on_time(record["wrote"], years, months, spans)


MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]


def in_words(items):
    """"A", "A and B", "A, B and C"."""
    return items[0] if len(items) == 1 else ", ".join(items[:-1]) + " and " + items[-1]


def times_in(question, today=None):
    """Each time a question names, as (label, first month, last month) with months counted as in month_number, and
    whether it also names a month or a season of no year in particular ("in March", "in summer"), which is no one time.
    "How does this year compare with last year?" names two: ("2026", ...) and ("2025", ...)."""
    years, months, spans = dates_in(question, today)
    month = lambda number: f"{MONTH_NAMES[number % 12]} {number // 12}"  # noqa: E731
    times = []
    for first, last in ((month_number(start), month_number(end)) for start, end in spans):
        if first == ru.BEGINNING:
            label = f"before {month(last + 1) if (last + 1) % 12 else (last + 1) // 12}"
        elif first % 12 == 0 and last % 12 == 11:  # whole years
            label = str(first // 12) if first // 12 == last // 12 else f"{first // 12} to {last // 12}"
        elif first == last:
            label = month(first)
        elif first // 12 == last // 12:
            label = f"{MONTH_NAMES[first % 12]} to {month(last)}"
        else:
            label = f"{month(first)} to {month(last)}"
        times.append((label, first, last))
    if years and months:
        times += [(f"{MONTH_NAMES[number - 1]} {year}", int(year) * 12 + number - 1, int(year) * 12 + number - 1)
                  for year in sorted(years) for number in sorted(months)]
    elif years:
        times += [(year, int(year) * 12, int(year) * 12 + 11) for year in sorted(years)]
    return times, bool(months) and not years


ASKS_IN_RUSSIAN = re.compile(r"\W*(?:(?:а|и|ну|о|об|с|в|у|от|к)\s+)?(?:кто|кого|кому|кем|ком|что|чего|чему|чем|чём|где|куда|откуда|когда|как|как(?:ой|ая|ое|ие|ого|ом|ую|их|ими?)|сколько|почему|зачем|чей|чья|чьё|чье|чьи)(?!\w)", re.I)


def in_russian(question):
    """Whether a question is asked in Russian: it has more Cyrillic letters than Latin ones, or begins with a Russian question word ("что за Lumen")."""
    if ASKS_IN_RUSSIAN.match(question):
        return True
    cyrillic = sum(1 for letter in question if ru.CYRILLIC.match(letter))
    return cyrillic > sum(1 for letter in question if letter.isascii() and letter.isalpha())


# Words that end like a past tense and aren't one, so they don't say whether a man or a woman asks: "дела", "стол".
NOT_PAST = set("""дела села сила скала школа пчела стрела игла метла акула мила кола лола гала юла стол пол вол зал бал мол
тыл пыл ил сериал журнал канал финал вокзал футбол баскетбол волейбол идеал материал павел михаил даниил нил непал
сенегал
стамбул сеул кабул барнаул измаил тагил урал байкал ямал каракол упсала ангола гватемала кампала самуил рафаил
гавриил абдул расул камал джамал билал равил рамил камил наил камила людмила анжела памела наила ангел сигнал
терминал портал квартал скандал карнавал интервал оригинал персонал капитал генерал адмирал ритуал филиал мемориал
минерал подвал перевал причал бокал пенал стул отгул караул мул крокодил отдел раздел предел пепел котел козел орел
узел выстрел прицел символ протокол глагол гандбол бейсбол гол укол чехол посол рассол престол парацетамол валидол
корвалол ментол могила кобыла чернила правила перила смола зола шкала кабала похвала сначала""".split())


# What was or changed by itself, not who asks: "с кем была переписка", "как изменился мой сон". With "я" it is about me:
# "как я изменилась".
BY_ITSELF = re.compile(r"был|была|(?:изменил|поменял|улучшил|ухудшил)(?:ся|ась)")


def gender(question):
    """"f" when a Russian question's past tense is a woman's ("общалась", "ездила"), "m" when it is a man's ("общался",
    "ездил"), None when it shows neither, or both."""
    said = set()
    asked = [ru.fold(found) for found in WORD.findall(question)]
    for word in asked:
        if word in NOT_PAST or word[:-1] in NOT_PAST and word[-1] == "а" or "я" not in asked and BY_ITSELF.fullmatch(word):
            continue
        if re.fullmatch(r"[а-я]+[аеиоуыя]л(?:а|ась)", word):
            said.add("f")
        elif re.fullmatch(r"[а-я]+[аеиоуыя]л(?:ся)?", word) and "кто" not in asked:  # "кто мне писал": the verb is theirs
            said.add("m")
    return said.pop() if len(said) == 1 else None


def asked_time(question, today=None):
    """The time a question names, in the words a person would say it, or None: "June to August 2026" for "last summer"
    (as of `today`), "2025", "March 2021", "December 2026", "2024 to 2026". In Russian for a question in Russian:
    "июнь–август 2026", "2025 год", "декабрь 2025"."""
    times, vague = times_in(question, today)
    russian = in_russian(question)
    day = named_day(question, today) if len(times) == 1 else None
    if day:  # "yesterday" is a day, not its month
        return f"{int(day[8:10])} {ru.OF_MONTHS[int(day[5:7]) - 1]} {day[:4]}" if russian else \
            f"{MONTH_NAMES[int(day[5:7]) - 1]} {int(day[8:10])}, {day[:4]}"
    said = [ru.time_label(first, last) if russian else label for label, first, last in times]
    if vague:
        months_ = sorted(dates_in(question, today)[1])
        said.append(ru.in_words([ru.MONTHS[number - 1] for number in months_]) if russian
                    else in_words([MONTH_NAMES[number - 1] for number in months_]))
    return (ru.in_words(said) if russian else in_words(said)) if said else None


def after_today(day, today):
    """True when a record is dated after today: a plan, not where my data ends. "2030" is after "2026-12-13"; "2026-12"
    is not."""
    return day > today[:len(day)]


def data_end(found, today=None):
    """The last month any record up to today covers, chat lines aside, as a month number; None with no records."""
    day = str(today or date.today())[:10]
    dated = [record["day"] for record in found if record["kind"] != "chat" and not after_today(record["day"], day)]
    return max(months_of(day_)[1] for day_ in dated) if dated else None


def data_ends(found, question, today=None):
    """Where the records end ("August 2025"), when every time the question names comes after that: "what have I been
    up to recently" in December 2026, when the last record is from August 2025. None otherwise."""
    times, vague = times_in(question, today)
    end = data_end(found, today)
    if not times or vague or end is None:
        return None
    if all(first > end for _, first, _ in times):
        return ru.month_label(end) if in_russian(question) else f"{MONTH_NAMES[end % 12]} {end // 12}"
    return None


def outside(chosen, question, today=None):
    """The time the question names (asked_time), when none of the `chosen` records falls in it: they are only the
    closest in time. None when the question names no time, or some record is from then."""
    label = asked_time(question, today)
    if not label or not chosen:
        return None
    years, months, spans = dates_in(question, today)
    spans = [(month_number(first), month_number(last)) for first, last in spans]
    return None if any(record_on_time(record, years, months, spans) for record in chosen) else label


_COVERED = {}


def covered(found):
    """The months some record covers, chat lines aside, kept for a list of records."""
    def make(found):
        out = set()
        for record in found:
            if record["kind"] != "chat":
                first, last = months_of(record["day"])
                out.update(range(first, last + 1))
        return out
    return kept(_COVERED, found, make)


def instead(found, question, today=None):
    """For a question about a season or a holiday as of today ("what did I do last summer", "where was I last
    Christmas") when no record is from then: the same season or holiday a year or more earlier that has records, as
    (the day to read the question as of, the times it names then). None otherwise."""
    if not cyclic(question):
        return None
    times, vague = times_in(question, today)
    have = covered(found)
    if not times or vague or not have or any(month in have for _, first, last in times for month in range(first, last + 1)):
        return None
    day = str(today or date.today())[:10]
    for back in range(1, int(day[:4]) - min(have) // 12 + 1):
        then = f"{int(day[:4]) - back:04d}{day[4:]}".replace("-02-29", "-02-28")
        shifted, _ = times_in(question, then)
        if any(month in have for _, first, last in shifted for month in range(first, last + 1)):
            return then, shifted
    return None


SEASON_NAMES = {12: "winter", 3: "spring", 6: "summer", 9: "fall"}
SEASON_NAMES_RU = {12: "последняя зима, которая", 3: "последняя весна, которая", 6: "последнее лето, которое", 9: "последняя осень, которая"}
HOLIDAY_NAMES = (("christmas eve", "Christmas Eve"), ("christmas", "Christmas"), ("new year's eve", "New Year's Eve"),
                 ("new years eve", "New Year's Eve"), ("new year", "New Year"), ("easter", "Easter"), ("halloween", "Halloween"),
                 ("thanksgiving", "Thanksgiving"), ("рождеств", "последнее Рождество, которое"), ("нов", "последний Новый год, который"))

# What Ask says above the records when nothing is from the time asked, in English and in Russian.
NOTICE = {
    "en": {"title": "Nothing from {time}", "ends": "My data ends in {month}.", "latest": "These are the latest.",
           "instead": "These are from the latest {what} I have, {time}.", "closest": "My life has nothing dated then. These are the closest in time."},
    "ru": {"title": "Ничего нет {time}", "ends": "Мои данные заканчиваются {month}.", "latest": "Вот самые последние записи.",
           "instead": "Вот {what} у меня есть: {time}.", "closest": "В это время у меня ничего не записано. Вот самое близкое по времени."},
}


def notice(found, question, today=None, shifted=None):
    """What to say above the records when nothing is from the time a question names: a title ("Nothing from June to
    August 2026") and a line: where my data ends, when that time comes after it, and what the records below are: the
    latest, the same season or holiday earlier (`shifted`, from instead), or the closest in time. In Russian for a
    question in Russian: «Ничего нет за июнь–август 2026 года», «Мои данные заканчиваются в августе 2025 года.»"""
    russian = in_russian(question)
    say = NOTICE["ru" if russian else "en"]
    times, _ = times_in(question, today)
    day = named_day(question, today) if len(times) == 1 else None
    if russian and times:
        time = "за " + ru.day_label(day) if day else ru.in_words([ru.for_time(first, last) for _, first, last in times])
    else:
        time = asked_time(question, today)
    end = data_end(found, today)
    ends = end is not None and times and all(first > end for _, first, _ in times)
    line = []
    if ends:
        line.append(say["ends"].format(month=ru.in_month(end) if russian else f"{MONTH_NAMES[end % 12]} {end // 12}"))
    if shifted:
        kind, which = cyclic(question)
        if kind == "season":
            what = (SEASON_NAMES_RU if russian else SEASON_NAMES)[which]
        else:
            what = next((said for start, said in HOLIDAY_NAMES if which.startswith(start) and ru.is_cyrillic(start) == russian),
                        "последний такой праздник, который" if russian else which)
        label = ru.in_words([ru.span_label(first, last) for _, first, last in shifted[1]]) if russian else \
            in_words([label for label, _, _ in shifted[1]])
        line.append(say["instead"].format(what=what, time=label))
    elif ends:
        line.append(say["latest"])
    else:
        line.append(say["closest"])
    return say["title"].format(time=time), " ".join(line)


CALENDAR = set(MONTHS) | set("""monday tuesday wednesday thursday friday saturday sunday понедельник вторник среда среду
четверг пятница пятницу суббота субботу воскресенье""".split())
QUOTED = re.compile(r'"([^"]+)"|“([^”]+)”|«([^»]+)»')


def capitals(question):
    """The words a question writes with a capital letter, other than at its start or a sentence's start, casefolded:
    the names it may hold. "When did I meet Leo?" → {"leo"}."""
    out = set()
    for match in WORD.finditer(question):
        word, before = match.group(), question[:match.start()].rstrip()
        if word[0].isupper() and word != "I" and before and before[-1] not in ".!?":
            out.add(word.casefold())
    return out


def specific(question):
    """What a question names that is its own: the names in it (a word with a capital letter that doesn't start the
    question or a sentence, other than "I", a month or a weekday), in their base form, and any phrase in quotation
    marks. "Did I ever go to Mars?" names Mars."""
    phrases = [" ".join(ru.fold("".join(groups)).split()) for groups in QUOTED.findall(question)]
    names = []
    for match in WORD.finditer(question):
        word, before = match.group(), question[:match.start()].rstrip()
        if not word[0].isupper() or word == "I" or not before or before[-1] in ".!?":
            continue
        word = word.casefold()
        if word not in CALENDAR and word not in STOP and not word.isdigit():
            names.append(stem(ONE_WORD.get(word, word)))
    return names, [phrase for phrase in phrases if phrase]


# the service a computer's file puts before a name ("Instagram · Leo Hart"), and what it says after one (" · message request")
SERVICE = re.compile(r"^(Facebook(?: Marketplace)?|Messenger|Instagram|LinkedIn|Threads|Telegram|WhatsApp|X) · (?=\S)")


def called(name):
    """A person's name without what stands after the @ of an address: "coming" is nobody at gmail.com. "Instagram · Leo
    Hart" is Leo Hart."""
    if " · " in name:
        name = SERVICE.sub("", name)
        name = re.sub(r"(?<=\S) · message request$", "", name)
    return re.sub(r"(?<=\w)@[\w.-]+", "", name)


def person_names(found, texts):
    """The words of each person's name, from the records of the kind "person" ("Anna Berg: first message ..."), as
    word → the names it's in. Group chats and unknown numbers aren't people."""
    out = {}
    for record, text in zip(found, texts):
        if record["kind"] == "person":
            name = record["text"].split(": first message")[0]
            if not name.endswith(" (group)") and not name.startswith("an unknown ") and not re.search(r"\S@\S", name):
                for word in words(called(name)):
                    out.setdefault(word, set()).add(name)
    return out


def messages_of(found):
    """How many messages each person's record says we wrote."""
    out = {}
    for record in found:
        n = re.search(r" ([\d,]+) messages$", record["text"]) if record["kind"] == "person" else None
        if n:
            out[record["text"].split(": first message")[0]] = int(n[1].replace(",", ""))
    return out


FAR_MORE = 10  # times the messages: an old chat called just "Leo" gives way to the Leo I wrote so much more with
MORE = 3  # times the messages of anyone else with the same name: the one a first name means


def who_is_named(names, messages, typed):
    """Of the people each word of a question could name, those it means. "Tom" is the Tom whose chat is called just that,
    not "Instagram · Tom" or Tom Berg: every word of the name is in the question, and no longer name is; unless there is
    a Tom I wrote far more with (never for a family word: "Mom" isn't "Mom of Anna"). Else, when several are left, the
    one I wrote with much more than with each of the others. With neither, all of them stay."""
    times = Counter(name for each in names for name in each)  # how many of the question's words name each person
    # "Mom" is neither «Катя мама Лёвы» nor "Leo's mom", unless the question says more of the name
    names = [{name for name in each if times[name] > 1 or ru.without_whose(name) is None} if ru.is_family(word) else each for each, word in zip(names, typed)]
    if not any(len(each) > 1 for each in names):
        return names

    def size(name):
        return sum(not word.isdigit() for word in WORD.findall(called(name)))

    def first(name):
        return next(iter(WORD.findall(called(name))), "").casefold()

    out = []
    for each, word in zip(names, typed):
        if len(each) > 1:
            whole = {name for name in each if size(name) <= times[name]}
            longest = max(map(size, whole), default=0)
            # with no whole name in the question, those with most of its words: "Vera Stone" is "Vera Stone (yoga)"
            most_words = max(times[name] for name in each)
            left = {name for name in whole if size(name) == longest} or {name for name in each if times[name] == most_words}
            if len(left) > 1:  # "Tom" next to "Instagram · Tom": the one of the service the question names, else the plain one
                of = {name: SERVICE.match(name) for name in left}
                asked = {name for name in left if of[name] and of[name][1].split()[0].casefold() in typed}
                plain = {called(name).casefold() for name in left if not of[name]}
                left = asked or {name for name in left if not of[name] or called(name).casefold() not in plain}
            if longest == 1:
                had = max(1, *(messages.get(name, 0) for name in left))
                far = {name for name in each - left if first(name) in set(map(first, left)) and not ru.is_family(first(name))
                       and messages.get(name, 0) >= FAR_MORE * had}
                left = far or left
            written = {name for name in left if first(name) == word}  # "Anna" is an Anna before she is an Аня
            if written:
                had = max(1, *(messages.get(name, 0) for name in written))
                left = {name for name in left if name in written or messages.get(name, 0) >= FAR_MORE * had}
            each = left
        if len(each) > 1:
            most, second = sorted((messages.get(name, 0) for name in each), reverse=True)[:2]
            if most >= MORE * max(1, second):
                each = {name for name in each if messages.get(name, 0) == most}
        out.append(each)
    return out


def person_keys(people):
    """Each word of the people's names with its keys for a name in the other alphabet (words.name_keys) and the names
    it's in, made the first time a question looks for one."""
    out = []
    for name in sorted({name for names in people.values() for name in names}):
        for word in (found.casefold() for found in WORD.findall(called(name))):
            if word not in STOP and not word.isdigit():
                out.append((word, ru.name_keys(word), stem(ONE_WORD.get(word, word)), name))
    return out


_READY = {}  # id of a list of records → (the list, its length, what prepared made of it)


def kept(cache, found, make):
    """What `make` made of this list of records the last time, or makes it now. The list itself is kept with it, so
    its id can't be reused by another list, and a list that has grown since is read again."""
    hit = cache.get(id(found))
    if hit and hit[0] is found and hit[1] == len(found):
        return hit[2]
    made = make(found)
    if len(cache) >= 8:
        cache.pop(next(iter(cache)))
    cache[id(found)] = (found, len(found), made)
    return made


def prepared(found):
    """The words of every record, counted once for a list of records: a question runs the search several times, and a
    long life has tens of thousands of records."""
    def make(found):
        texts = [words(f"{record['kind']} {record['text']}") for record in found]
        counts = [Counter(text) for text in texts]
        return {"texts": texts, "counts": counts, "in_how_many": Counter(word for each in counts for word in each),
                "average": (sum(map(len, texts)) / len(texts)) if texts else 1, "people": person_names(found, texts),
                "messages": messages_of(found),
                "by_length": None, "keys": None}
    return kept(_READY, found, make)


_PARTS = {}


def parts(found):
    """The records apart from the chat lines, and the chat lines, kept for a list of records: each is searched on its own."""
    return kept(_PARTS, found, lambda found: ([record for record in found if record["kind"] != "chat"],
                                              [record for record in found if record["kind"] == "chat"]))


def put_under(group, above):
    """Scales the records of `group` down, keeping their order, so that each comes after every record of `above` that
    has the question's words."""
    lowest = min((item[0] for item in above if item[5]), default=0.0)
    if group and lowest > 0:
        highest = max(item[0] for item in group)
        if highest >= lowest:
            for item in group:
                item[0] = item[0] * (lowest * 0.5 / highest)


# ---------- names and places in two languages ----------

def ru_forms(word):
    """The stems of a Russian name's common case forms, made from the name as a dictionary writes it, so a place is found
    whatever case a question puts it in: "краков" → "крак" (Краков) and "краков" (в Кракове)."""
    bases = [word]
    if word[-1:] in ("а", "я", "й", "ь"):
        bases.append(word[:-1])  # Япония → Япони-и, Казань → Казан-и
    elif word[-1:] in ru.VOWELS:
        return {stem(word)}  # Токио, Сочи, Батуми: the same in every case
    return {stem(base + ending) for base in bases for ending in ("", "а", "у", "е", "и", "ы", "ю", "я", "ом", "ем", "ой", "ей", "ах")}


def _name_words(name):
    return [word for word in (found.casefold() for found in WORD.findall(name)) if word not in STOP]


def _places():
    """The place table (words.PLACES) as a lookup: the stems a name's first word can have → each way of writing the
    name, as a stem set per word, whether it needs a capital letter, and the place: every stem of every name it has,
    and its first English name, as the records write it."""
    start = {}
    for russian, english in ru.PLACES:
        place = {"stems": set(), "english": english[0]}
        ways = []
        for name in russian:
            words_ = _name_words(ru.fold(name.rstrip("*")))
            ways.append(([ru_forms(word) for word in words_], name.endswith("*")))
        for name in english:
            ways.append(([{stem(word)} for word in _name_words(name)], False))
        for each, capital in ways:
            if each:
                place["stems"].update(stem_ for stems in each for stem_ in stems)
                for first in each[0]:
                    start.setdefault(first, []).append((each, capital, place))
    for found in start.values():
        found.sort(key=lambda way: -len(way[0]))  # the longest name first: "Новая Зеландия" before a word of it
    return start


def _short_names():
    """The short-name table (words.NAMES) as lookups by stem: a short name → the full names, and a Russian full name →
    its short names, each with whether it needs a capital letter."""
    full, short = {}, {}
    for shorts, fulls in ru.NAMES:
        for name in shorts:
            word = ru.fold(name.rstrip("*"))
            full.setdefault(stem(word), ([], name.endswith("*")))[0].extend(each.rstrip("*") for each in fulls)
            for each in fulls:
                if ru.is_cyrillic(each):
                    short.setdefault(stem(ru.fold(each.rstrip("*"))), ([], each.endswith("*")))[0].append(word)
    return full, short


PLACE_START = _places()
FULL_NAMES, SHORT_NAMES = _short_names()


def other_alphabet(word):
    """The stem of a casefolded word written in the other alphabet: "лео" → "leo", "leo" → "ле"."""
    if ru.is_cyrillic(word):
        return stem(ru.latin(ru.fold(word)))
    return stem(ru.cyrillic(word))


def across(own, typed, capital):
    """What each of a question's own words also stands for, as stems searched with it: a place in the other language
    ("японии" also finds "Japan", and "Japan" finds «Япония»), the full names of a short one ("Аня" finds "Анна" and
    "Anna"), a Russian name's short ones ("Анны" finds "Аня"), and a capitalized name in the
    other alphabet ("Лео" finds "Leo"). A short or full name that is a word too ("Слава", "Надежда") counts as a name
    only with a capital letter (`capital`). Also each word's full names (for people's names) and the place it is part of."""
    alts = [{word} for word in own]
    fulls = [[] for _ in own]
    places = [None] * len(own)
    n = 0
    while n < len(own):
        # an everyday word is never the start of a place unless it is capitalized: «как дела» is not Delhi
        for each, needs_capital, place in () if typed[n] in ru.COMMON and not capital[n] else PLACE_START.get(own[n], ()):
            size = len(each)
            if n + size <= len(own) and all(own[n + k] in each[k] for k in range(size)) and (not needs_capital or capital[n]):
                for k in range(n, n + size):
                    alts[k] |= place["stems"]
                    places[k] = place
                n += size - 1
                break
        n += 1
    for n, (word, said) in enumerate(zip(own, typed)):
        if places[n]:
            continue
        names, needs_capital = FULL_NAMES.get(word, ((), False))
        if names and (capital[n] or not needs_capital):
            fulls[n] = list(names)
            for name in names:
                for part in _name_words(ru.fold(name)):
                    alts[n].add(stem(part))
                    if ru.is_cyrillic(part):
                        alts[n].add(other_alphabet(part))
        shorts, needs_capital = SHORT_NAMES.get(word, ((), False))
        if shorts and (capital[n] or not needs_capital):
            alts[n].update(stem(short) for short in shorts)
        if capital[n]:
            alts[n].add(other_alphabet(said))
        alts[n].update(stem(english) for english in ru.meanings(said))  # «познакомилась» also finds "Met"
        if said in ru.FAMILY_RU:  # "mom" also finds «Мама» of my contacts, as «мама» finds "Mom"
            alts[n].add(stem(ru.FAMILY_RU[said][0]))
    return alts, fulls, places


def word_of_name(name, typed, reading, n):
    """Which word of a person's name an everyday word or a place of the question is, or -1. An English word has to be
    written the same, not only share a stem: "time" is not Tim."""
    if reading["places"][n] or ru.is_cyrillic(typed):
        own = [word in reading["alts"][n] for word in words(called(name))]
    else:
        own = [ONE_WORD.get(word, word) == typed for word in _name_words(called(name))]
    return own.index(True) if True in own else -1


def people_in(reading, ready):
    """The people each of a question's own words names, and what it also stands for then (across, with them): their
    name's word (stem), and that word in the other alphabet. A word names a person by a word of their name ("Leo"),
    through a short name ("Аня" names "Anna Berg" through "Анна"), or as the same name in the other alphabet ("Лео" names
    "Leo Hart"; words.same_name). An everyday word in small letters names somebody only when it is their first name
    ("hope" for Hope Miller), when the whole name is in the question ("new world") or when another of its words names them
    too ("anna school"): "whose birthday is next" is not about Birthday Cakes by Kim. So does a place that isn't the first
    word of the name ("Berlin" is not Kate Berlin), and "in Florence" is never Florence herself."""
    people = ready["people"]
    if ready["keys"] is None:
        ready["keys"] = person_keys(people)
    asked = {alt for each in reading["alts"] for alt in each}
    names, alts, alone, maybe = [], [], [], []
    for n, typed in enumerate(reading["typed"]):
        place = reading["places"][n]
        everyday = not place and typed not in reading["inside"] and typed not in ru.SOMEONE and (typed in ru.COMMON or typed in ru.ORDINARY)
        alone.append(set())
        maybe.append(set())
        for name in {name for alt in reading["alts"][n] for name in people.get(alt, ())}:
            at = word_of_name(name, typed, reading, n) if everyday or place else 0
            only_with = place and n in reading["after_in"] or everyday and "@" in name
            if at == 0 and not only_with and (not everyday or typed in ru.FIRST_NAMES):
                alone[n].add(name)
            elif at >= 0:
                (alone if not only_with and set(words(called(name))) <= asked else maybe)[n].add(name)
    for n, word in enumerate(reading["own"]):
        typed, more = reading["typed"][n], set(reading["alts"][n])
        others = [each for m, each in enumerate(alone) if reading["own"][m] != word]
        found = alone[n] | {name for name in maybe[n] if any(name in each for each in others)}
        if found:
            more.add(other_alphabet(typed))
        if ready["keys"] and not reading["places"][n]:
            # an everyday word in small letters is no name in the other alphabet: «где я рос» is not about Ross
            everyday = typed not in reading["upper"] and (typed in ru.COMMON or typed in ru.ORDINARY or ru.looks_like_past(typed))
            asked = [] if everyday else [(typed, ru.is_cyrillic(typed), ru.name_keys(typed))]
            asked += [(full, ru.is_cyrillic(full), ru.name_keys(full)) for full in reading["fulls"][n]]
            for part, keys, part_stem, name in ready["keys"]:
                cyrillic = ru.is_cyrillic(part)
                if any(is_cyr != cyrillic and ru.keys_match(asked_keys, keys) for _, is_cyr, asked_keys in asked):
                    found.add(name)
                    more.add(part_stem)
        names.append(found)
        alts.append(more)
    return who_is_named(names, ready["messages"], reading["typed"]), alts


# What an apostrophe leaves of a short form is no word: "Why don't I" is not about Don, nor "we'll" about anyone.
NOT_WORDS = re.compile(r"(?<!\w)[^\W\d_]*n['’]t(?!\w)|['’](?:ll|ve|re|d|m|s)(?!\w)")
AFTER_IN = re.compile(r"(?<!\w)(?:in|near|around|в|во)\s+$")


def read(question, today=None):
    """How the search reads a question: the times it names, the kinds of record its everyday words point to, and its own
    words, as the records' words are stemmed (`own`) and as typed (`typed`, casefolded, short forms written out). A
    word that only selects or counts ("last", "most") is its own word only inside quotation marks. `side` is "sad" or
    "happy" when its feeling words lean one way, and `feelings` are those words. `alts`, `fulls` and `places` say what
    each own word also stands for in the other language or alphabet (across)."""
    years, months, spans = dates_in(question, today)
    kinds, rest = hints(everyday_dates(in_full(question.casefold()), today)[2])
    quoted = " ".join("".join(groups) for groups in QUOTED.findall(rest))
    named = capitals(question)
    own, typed, feelings, after_in = [], [], set(), set()
    rest_ = NOT_WORDS.sub(" ", QUOTED.sub(" ", rest))
    for match in WORD.finditer(rest_):
        word = match.group().casefold()
        if word.isdigit() or word in STOP and not (word in named and stem(word) in FULL_NAMES):  # "Will" may be a name
            continue
        word = ONE_WORD.get(word, word)
        stemmed = stem(word)
        if stemmed in SAD or stemmed in HAPPY:
            feelings.add(stemmed)
        if stemmed not in MONTH_WORDS and (stemmed not in HINTS or stemmed in SAID_TOO) and stemmed not in SELECTORS and len(stemmed) > 1:
            if AFTER_IN.search(rest_[:match.start()]):
                after_in.add(len(own))
            own.append(stemmed)
            typed.append(word)
    for word in (found.casefold() for found in WORD.findall(quoted)):
        if word not in STOP and not word.isdigit():
            word = ONE_WORD.get(word, word)
            if stem(word) not in MONTH_WORDS and (stem(word) not in HINTS or stem(word) in SAID_TOO):
                own.append(stem(word))
                typed.append(word)
    upper = {found.casefold() for found in WORD.findall(question) if found[0].isupper()}  # a name may start the question
    alts, fulls, places = across(own, typed, [word in upper for word in typed])
    side = "sad" if feelings & SAD and not feelings & HAPPY else "happy" if feelings & HAPPY and not feelings & SAD else None
    return {"years": years, "months": months, "spans": spans, "kinds": kinds, "rest": rest, "own": own, "typed": typed,
            "side": side, "feelings": feelings, "alts": alts, "fulls": fulls, "places": places, "upper": upper, "inside": named,
            "after_in": after_in}


# Words a question uses for what it asks, which a typo can't be: corrected, "grandma" would become "grandpa" when only
# Grandpa is in the records, and "countries" whatever is one letter away.
NEVER_CORRECTED = {stem(word) for word in """country countries year years month months week weeks day days times often
people person birthday favorite photo photos picture pictures message messages text texts conversation chat chats post
posts note notes book books trip trips journey journeys event events appointment appointments calendar busiest hardest
christmas easter halloween thanksgiving mom dad grandpa grandma boyfriend girlfriend worse better страна страны стран
месяц месяца месяцев неделя день дни раз часто люди человек рождения рождение фото сообщения чат пост поста постов заметка
книга поездка событие календарь мама папа бабушка дедушка хуже лучше""".split()}


def one_edit(typed, known):
    """Whether two different words are one letter apart: one inserted, left out, changed, or two neighbors swapped."""
    if typed == known or abs(len(typed) - len(known)) > 1:
        return False
    if len(typed) == len(known):
        differ = [n for n in range(len(typed)) if typed[n] != known[n]]
        return len(differ) == 1 or (len(differ) == 2 and differ[1] == differ[0] + 1
                                    and typed[differ[0]] == known[differ[1]] and typed[differ[1]] == known[differ[0]])
    short, long = (typed, known) if len(typed) < len(known) else (known, typed)
    n = 0
    while n < len(short) and short[n] == long[n]:
        n += 1
    return short[n:] == long[n + 1:]


def swapped(typed, known):
    """Whether two words differ only by two neighboring letters in the other order."""
    return len(typed) == len(known) and typed != known and one_edit(typed, known) and sum(a != b for a, b in zip(typed, known)) == 2


def spelled(typed, target):
    """The word as typed with the one change that makes its base form `target`: "lisbn" → "lisbon", "mvoe" → "move".
    The base form itself when no such change is found."""
    letters = sorted(set(target + typed))
    edits = [typed[:n] + typed[n + 1:] for n in range(len(typed))]
    edits += [typed[:n] + typed[n + 1] + typed[n] + typed[n + 2:] for n in range(len(typed) - 1)]
    edits += [typed[:n] + letter + typed[n + 1:] for n in range(len(typed)) for letter in letters]
    edits += [typed[:n] + letter + typed[n:] for n in range(len(typed) + 1) for letter in letters]
    return next((edit for edit in edits if stem(ONE_WORD.get(edit, edit)) == target), target)


def _typo_targets():
    """What a typo may be read as besides the words of the records, by length: every form of every name in the place
    table, with the place it names ("лиссабон" for "лисабоне", "japan" for "japn"), and the longer stop words, which the
    search then leaves out ("кагда" is "когда")."""
    out = {}
    for ways in PLACE_START.values():
        for _, _, place in ways:
            for word in place["stems"]:
                if len(word) >= 4:  # "jan" of "Jan Mayen" is no place of its own
                    out.setdefault(len(word), {})[word] = place["english"]
    for word in STOP:
        if len(word) >= 4:
            out.setdefault(len(stem(word)), {}).setdefault(stem(word), "")
    return out


TYPO_TARGETS = _typo_targets()


# The words a question starts with: a typo in one is read as it.
ASKING = {stem(word) for word in "when where which what whose когда почему зачем сколько откуда".split()}


def stands_for_someone(question, typed):
    """The word stands where somebody's name does: "Marta's birthday", "when did I meet Marta", «день рождения Марты». A
    name nobody here has is then a name I haven't written yet, not Malta misspelled."""
    word = re.escape(typed)
    return re.search(
        r"(?<!\w)(?:meet|met|marry|married|date|dated|dating|know|call|called|hug|hugged|kiss|kissed|invite|invited|with|who(?:['’]?s| is| was)|(?:write|wrote|writing|written|talk|talked|talking|speak|spoke|spoken|said|say) (?:to|with)"
        r"|встретила?|познакомил\w*(?: со?)?|знаком\w* со?|зна[юел]\w*|писал\w*|(?:по)?звонил\w*|кто(?: так(?:ая|ой))?|д(?:ень|ня) рождения(?: у)?|др(?: у)?|со?|у) " + word + r"(?!\w)"
        r"|(?<!\w)" + word + r"(?:['’]s(?!\w)|s? (?:birthday|bday)| (?:день рождения|др)(?!\w))", question, re.IGNORECASE) is not None


def corrected(found, question, today=None):
    """The question with its typos corrected, and what was corrected, as [(typed, used)]. A word that is no word (in
    no record, not an everyday word, words.COMMON and ORDINARY) is read as the one name, place or title of my life one
    letter away from it, or a place of the place table, or a question word ("кагда"): a word of five letters or more (in
    its base form) by any one change, a word of four by any one change into a place ("japn"). Two swapped letters
    ("mvoe"), or one wrong letter inside a word of eight or more («велосипид»), are read as any word of the records.
    Several forms of one place are one word. A word that is in some record, an everyday word ("doing" is never "going"),
    or one a question uses for what it asks (NEVER_CORRECTED), is never changed."""
    if not ru.is_cyrillic(question):
        russian = transliterated(found, question, today)
        if russian:  # a Russian question typed in Latin letters, read in Cyrillic, then its typos as any other
            again, more = corrected(found, russian[0], today)
            return again, russian[1] + more
    known = [prepared(part) for part in parts(found)]
    meant = []
    reading = read(question, today)
    alts = people_in(reading, known[0])[1]
    for word, typed, look in zip(reading["own"], reading["typed"], alts):
        if word in NEVER_CORRECTED or TYPO_TARGETS.get(len(word), {}).get(word) or ru.is_real(typed) or ru.looks_like_past(typed) \
                or any(alt in ready["in_how_many"] for ready in known for alt in look) \
                or any(seen == typed for seen, _ in meant):
            continue
        sizes = (len(word) - 1, len(word), len(word) + 1)
        if len(word) >= 5 or len(typed) >= 5 and ru.is_cyrillic(typed):  # a Russian stem is shorter than the word
            # a short Russian word is only read as a place or a stop word: with no dictionary, "скоро" would become "скопо"
            near = set() if ru.is_cyrillic(typed) and len(typed) < 7 else \
                {other for size in sizes for other in by_length(known[0], parts(found)[0]).get(size, ()) if one_edit(word, other)}
            if not near:
                near = {other for ready in known for other in ready["in_how_many"] if abs(len(other) - len(word)) <= 1 and
                        (swapped(word, other) or len(word) >= 8 and other[-1] == word[-1] and one_edit(word, other))}
            extra = {other for size in sizes for other, place in TYPO_TARGETS.get(size, {}).items()
                     if (place or other in ASKING or swapped(word, other)) and one_edit(word, other)}
        elif len(typed) >= 4:
            near = {other for ready in known for other in ready["in_how_many"] if len(other) == len(word) and swapped(word, other)}
            extra = {other for size in sizes for other, place in TYPO_TARGETS.get(size, {}).items() if place and other[0] == word[0] and one_edit(word, other)}  # "rain" is not Main
        else:
            continue
        place_of = lambda other: TYPO_TARGETS.get(len(other), {}).get(other)  # noqa: E731
        found_ = near | extra
        if any(place_of(other) for other in found_) and stands_for_someone(question, typed):
            found_ = {other for other in found_ if not place_of(other)}
        meaning = {TYPO_TARGETS.get(len(other), {}).get(other) or other for other in found_}  # the forms of a place are one
        if len(meaning) == 1:
            target = min(found_, key=lambda other: (other not in near, len(other), other))
            meant.append((typed, spelled(typed, target)))
    for typed, used in meant:
        question = re.sub(r"(?<!\w)" + re.escape(typed) + r"(?!\w)", used, question, flags=re.IGNORECASE)
    return question, meant


def finds(found, question, today=None):
    """Whether a question finds anything at all: a word of it in some record (or naming someone), or a kind of record
    its everyday words point to."""
    reading = read(question, today)
    known = [prepared(part) for part in parts(found)]
    alts = people_in(reading, known[0])[1]
    return bool(reading["kinds"]) or any(alt in ready["in_how_many"] for ready in known for look in alts for alt in look)


def transliterated(found, question, today=None):
    """A Russian question typed in Latin letters ("skolko soobshenii ot dedushki"), read back in Cyrillic, as (the
    question, [(typed, used)]): only when at least half its words are Russian words of everyday questions (words.from_latin)
    and no English ones, the question as typed finds nothing, and in Cyrillic it finds something. None otherwise, so a
    question that already finds something is never changed."""
    typed = WORD.findall(question)
    if not typed:
        return None
    hits = [word for word in typed if ru.from_latin(word.casefold()) and word.casefold() not in STOP and word.casefold() not in ru.COMMON]
    if len(hits) * 2 < len(typed) or finds(found, question, today):
        return None
    meant = []
    for word in dict.fromkeys(word.casefold() for word in typed):
        used = ru.from_latin(word) or ru.cyrillic(word)
        if used != word:
            meant.append((word, used))
    russian = question
    for word, used in meant:
        russian = re.sub(r"(?<!\w)" + re.escape(word) + r"(?!\w)", used, russian, flags=re.IGNORECASE)
    return (russian, meant) if finds(found, russian, today) else None


# The kinds of record whose words are names, places and titles, and the words around the names in those records ("Trip
# to", "Listened most to"), which name nothing.
NAMED_IN = {"person", "trip", "home", "photos", "location history", "book read", "watched", "music", "LinkedIn"}
AROUND = {stem(word) for word in "trip days photos photo taken home visited listened watched messages message started left".split()}


def by_length(ready, found):
    """The words a typo may be read as, by their length: the names of people, the places and the titles in the records.
    Any other word would change what was asked: "cheered" is not "cheese"."""
    if ready["by_length"] is None:
        ready["by_length"] = {}
        names = {word for record in found if record["kind"] in NAMED_IN
                 for word in words(record["text"].split(": first message")[0] if record["kind"] == "person" else record["text"])}
        for word in sorted(names - AROUND - MONTH_WORDS):
            ready["by_length"].setdefault(len(word), []).append(word)
    return ready["by_length"]


def ranked(found, question, chat=False, today=None, matched=None):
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

    Feeling words that lean one way ("sad", "happy") rank the mood records by their average: for "sad" the lowest
    months first; and a diary line counts as hinted only when it has one of the
    question's feeling words, so "when was I sad" isn't answered by the earliest diary line.

    A question that names a person ("how did I end up being friends with Anna?") is about them: their record of the
    kind "person" comes first, after only the records that have more of the question's words than the name ("Met Leo"
    for "When did I meet Leo?"); then everything else that names them, my own notes and posts before the rest; then the
    records that don't name them; and the monthly counts of messages last, since a name is in dozens of those. When the
    question names a time too, those monthly lines are what it asks for, and the ranking stays as it is. In any question
    with a time, the month's messages line comes before a person's record on equal footing: the person's record is about
    the whole friendship, and its day is only the first message.

    My own words (MINE) come before the monthly digests (DIGESTS) that have the question's words too, in a question
    with no time: "Adopted Pixel the cat" before a month of searches about cats.

    A record whose whole text is one of the question's words (a note that reads just "Japan") tells nothing the
    question didn't, so it counts ECHO times as much, and a record with more to say (the trip to Japan) comes first.
    Short records otherwise win, as they should: "Left Studio Kran" is the answer to "When did I leave Studio Kran?".

    Each of the question's words also counts what it stands for in the other language or alphabet (across, people_in):
    "Японии" counts "Japan", "Лео" counts "Leo" and names Leo Hart. `matched` is people_in's answer when the caller has
    it already (the people are in the records that aren't chat lines)."""
    reading = read(question, today)
    years, months, spans, own = reading["years"], reading["months"], reading["spans"], reading["own"]
    kinds = set() if chat else reading["kinds"]
    side = None if chat else reading["side"]
    ready = prepared(found)
    texts, all_counts, in_how_many, average = ready["texts"], ready["counts"], ready["in_how_many"], ready["average"]
    names_of, alts = matched or (people_in(reading, ready) if not chat else ([set() for _ in own], reading["alts"]))
    # only the stems some record has: a place stands for dozens of forms, and each is looked up in every record
    looks = [tuple(word for word in alt if in_how_many[word]) or (own[n],) for n, alt in enumerate(alts)]
    once = {}  # each word's first place: a word asked twice counts once
    for n, word in enumerate(own):
        once.setdefault(word, n)
    rarity = []
    for look in looks:
        seen = min(len(found), sum(in_how_many[word] for word in look))
        rarity.append(math.log(1 + (len(found) - seen + 0.5) / (seen + 0.5)))
    whole = sum(rarity[n] for n in once.values())
    asked = {word for look in looks for word in look}
    kind_size = {}
    dated = bool(years or months or spans)
    spans = [(month_number(first), month_number(last)) for first, last in spans]
    near_to = spans + [(int(year) * 12, int(year) * 12 + 11) for year in years]  # the times a record can be near to
    named = {n for n in range(len(own)) if names_of[n]} if not dated and not chat else set()
    their_names = {name for n in named for name in names_of[n]}
    name_words = {n for n in range(len(own)) if names_of[n] & their_names}
    after_messages = KINDS.index("messages") + 0.5  # where a person's record goes in a question with a time
    short = bool(months) or bool(spans) and all(last - first < 11 for first, last in spans)  # a season or a month, not a year
    scored, alone = [], []
    for record, text, counts in zip(found, texts, all_counts):
        score = 0.0
        found_ = [counts[look[0]] if len(look) == 1 else sum(counts[word] for word in look) for look in looks]
        for n, times in enumerate(found_):
            if times:
                score += rarity[n] * times * 2.2 / (times + 1.2 * (0.25 + 0.75 * len(text) / average))
        if chat and (score <= 0 or sum(rarity[n] for n in once.values() if found_[n]) < CHAT_CLOSE * whole):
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
        lean = 1.0
        if hinted and side and record["kind"] == "mood":  # a feeling with a side: the months on that side first
            mood = (diary_moods.moods_of(record) or {"average": None})["average"]
            lean = 0.5 if mood is None else 0.5 + 0.625 * min(4, max(0, 5 - mood if side == "sad" else mood - 1))
        elif hinted and side and record["kind"] == "diary":  # and only the diary lines that say such a feeling
            hinted = any(counts[word] for word in reading["feelings"])
            lean = 3.0
        if hinted:
            score = score * HINT_LIFT if has_words else HINT_ALONE * lean
        on_date, far = False, 0.2
        if dated:
            on_date = record_on_time(record, years, months, spans)
            if near_to and not on_date:  # the further from the time asked, the lower
                first, last = months_of(record["day"])
                gap = min(max(0, start - last, first - end) for start, end in near_to)
                far = 0.2 / (1 + gap / 12)
        if score > 0:  # the question's words come first; a matching date lifts them, a wrong date sinks them
            score = score * (1.0 if not dated or on_date else far) + (5.0 if on_date else 0.0)
        elif on_date:  # only the date matches: these fill the rest, in a season or a month a trip first (it says most of what I did), then my own notes
            score = 1.5 if short and record["kind"] == "trip" else 1.0
        if score > 0:
            kind = KINDS.index(record["kind"]) if record["kind"] in KINDS else len(KINDS)
            if dated and record["kind"] == "person":
                kind = after_messages
            item = [score, kind, record["day"], len(scored) + len(alone), record, has_words]
            if hinted and not has_words and own:
                item[0] = score * (1 + months_of(record["day"])[1] * 1e-9)  # among equals, the latest first
                alone.append(item)
            elif named and has_words:
                hits = {n for n in range(len(own)) if found_[n]}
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
    elif not dated and not chat:  # my own words before the monthly digests that have the same words
        put_under([item for item in scored if item[5] and item[4]["kind"] in DIGESTS],
                  [item for item in scored if item[5] and item[4]["kind"] in MINE])
    names, phrases = specific(question) if alone else ([], [])
    unknown = any(word in names and not any(in_how_many[alt] for alt in looks[n]) for n, word in enumerate(own)) or any(
        not any(phrase in ru.fold(record["text"]) for record in found) for phrase in phrases)
    if alone and not unknown:  # found by the hint alone: under every record with the question's own words
        put_under(alone, scored)
        scored += alone
    scored = [(-score, kind, day, n, record) for score, kind, day, n, record, *_ in scored]
    scored.sort(key=lambda item: item[:4])
    return scored


# A yes-or-no question about ever: "did I ever go to Brazil?" is answered "nothing" when Brazil is in no record, in any
# case, though "go" alone points to every trip.
EVER = re.compile(r"\b(?:did|have|has|was|were)\s+i\s+ever\b|\bhave\s+i\s+(?:ever\s+)?been\b|(?<!\w)был[аи]?\s+ли\s+я\s+когда-?нибудь(?!\w)",
                  re.IGNORECASE)


def latest(found, question, limit=30, today=None):
    """For a question that asks for nothing in particular ("what happened?", "what have I been up to recently?", "what
    did I do last Christmas?" when nothing is from then): the records nearest the time it names, or the latest when it
    names none, from the year nearest that time: the nearest first, the newest of those first, and in each month the
    person's own words (MINE) first. Chat lines are other people's words and aren't shown."""
    found = [record for record in found if record["kind"] != "chat"]
    years, _, spans = dates_in(question, today)
    near_to = [(month_number(first), month_number(last)) for first, last in spans] + [(int(year) * 12, int(year) * 12 + 11) for year in years]
    if not near_to:  # the latest things I have are from today or before: a line dated after today is a plan
        day = str(today or date.today())[:10]
        found = [record for record in found if not after_today(record["day"], day)]
    if not found:
        return []
    if not near_to:
        end = max(months_of(record["day"])[1] for record in found)
        near_to = [(end, end)]
    gaps = []
    for record in found:
        first, last = months_of(record["day"])
        gaps.append(min(max(0, start - last, first - end) for start, end in near_to))
    nearest = min(gaps)
    chosen = [(gap, -months_of(record["day"])[1], record["kind"] not in MINE, KINDS.index(record["kind"]) if record["kind"] in KINDS else len(KINDS),
               n, record) for n, (record, gap) in enumerate(zip(found, gaps)) if gap <= nearest + 11]
    chosen.sort(key=lambda item: item[:5])
    return [item[-1] for item in chosen[:limit]]


# A question for the newest records ("what is the latest thing you know about me", "what's the newest"): it is answered
# with the latest records, when it asks for nothing more particular than a thing, something I know or what happened.
NEWEST = re.compile(r"\b(?:latest|newest|most\s+recent)\b|(?<!\w)(?:последн\w*|нове\w*|самое\s+новое)(?!\w)")
VAGUE = {stem(word) for word in """thing things stuff know knew record records data entry entries happen happened about news
вещь знаешь знаете знаю знает обо мне запись записи данные новост""".split()}


def newest(question, reading):
    """Whether a question only asks for the newest records (NEWEST)."""
    return bool(NEWEST.search(question.casefold())) and not reading["kinds"] and not reading["years"] and not reading["months"] \
        and not reading["spans"] and all(word in VAGUE for word in reading["own"])


def best(found, question, limit=30, today=None):
    """The records that best match the question, the closest first. Chat lines are searched on their own and take up to
    a third of the places, or more when little else matches; among the closest, a chat line has to match twice as well
    as a note (CHAT_WEIGHT). The same exchange is shown once. Typos are corrected first (corrected). A question that
    asks for nothing in particular, and finds nothing, gets the latest records instead (latest)."""
    question, _ = corrected(found, question, today)
    rest, chats = parts(found)
    reading = read(question, today)
    matched = people_in(reading, prepared(rest))
    if EVER.search(question) and any(not any(word in prepared(part)["in_how_many"] for part in (rest, chats) for word in look)
                                     for look in matched[1]):
        return []
    if newest(question, reading):
        return latest(rest, question, limit, today)
    main = ranked(rest, question, today=today, matched=matched)
    if WHY.search(question):  # "why" is answered by what the person wrote around the time it happened
        main = around(rest, main, events=reading["kinds"])
    side, seen = [], set()
    no_one = ([set() for _ in matched[0]], matched[1])  # chat lines count the same words, but name no one
    for item in ranked(chats, question, chat=True, today=today, matched=no_one) if chats else []:
        if item[4]["text"].casefold() not in seen:  # the same exchange, word for word, is shown once: the closest, then the earliest
            seen.add(item[4]["text"].casefold())
            side.append(item)
    share = min(len(side), limit, max(limit // CHAT_SHARE, limit - len(main)))
    chosen = main[:limit - share] + [(score * CHAT_WEIGHT, *item) for score, *item in side[:share]]
    if not chosen and not reading["own"] and not reading["kinds"]:
        return latest(rest, question, limit, today)
    chosen.sort(key=lambda item: item[:4])
    return [item[4] for item in chosen]


def search(found, question, limit=30, today=None):
    """The records that best match the question, oldest first. Everyday dates ("last summer") are read as of `today`."""
    return sorted(best(found, question, limit, today), key=lambda record: record["day"])


# Words of a "when" question that a note needn't have: "when did I get my cat" is answered by "Adopted Pixel the cat".
LIGHT = {stem(word) for word in """get go take make have happen come came do day time year date moment actually exactly ever really
получить взять случиться раз дата появился появилась появилось появились""".split()}


def told(record, reading, names, alts):
    """The best match, when it says what the question asks: it has every word of the question's own, and a person the
    question names is in the note's title, not only in what comes under it. "Met Leo: At Anna's birthday party" doesn't
    say when I met Anna, and "Started at the bookshop" doesn't say when I quit it. None otherwise."""
    if not record:
        return None
    every = set(words(record["text"]))
    title = set(words(record["text"].split(": ")[0])) if record["kind"] == "my note" else every
    for n, word in enumerate(reading["own"]):
        said = title if names[n] else every
        if word not in LIGHT and not ({word} | set(alts[n]) | set(reading["alts"][n])) & said:
            return None
    return record


def summary(found, question, today=None):
    """One or two sentences that answer the question from the numbers the records hold, with the records behind them,
    as {"text", "records"}; None when the question isn't one of the shapes answers.py knows or the numbers aren't there."""
    try:
        from . import answers
    except ImportError:
        import answers
    question, _ = corrected(found, question, today)
    rest, chats = parts(found)
    reading = read(question, today)
    times, vague = times_in(question, today)
    names, alts = people_in(reading, prepared(rest))
    day = str(today or date.today())[:10]
    russian = in_russian(question)
    own, done = [], set()
    for n, typed in enumerate(reading["typed"]):
        place = reading["places"][n]
        if russian and place:  # a place is said as the records write it: "лиссабоне" is "lisbon"
            if id(place) not in done:
                done.add(id(place))
                own += [word.casefold() for word in WORD.findall(place["english"])]
        else:
            own.append(ru.fold(typed))
    return answers.summarize(rest, {
        "text": ru.fold(" ".join(reading["rest"].split())), "own": own, "kinds": sorted(reading["kinds"]), "times": times,
        "vague": vague, "people": sorted({name for found_ in names for name in found_}),
        "named": sorted({ru.fold(typed) for typed, found_ in zip(reading["typed"], names) if found_}),
        "russian": russian, "gender": gender(question) if russian else None,
        "today": int(day[:4]) * 12 + int(day[5:7]) - 1, "day": day, "newest": newest(question, reading),
        "asked": ru.fold(" ".join(in_full(question.casefold()).split())),
        "anchor": anchor(rest, question, reading),
        "top": told(next(iter(best(found, question, 1, today)), None), reading, names, alts) if ASKS_WHEN.search(question.casefold()) else None,
        "chats": chats})


ASKS_WHEN = re.compile(r"\bwhen\b|(?<!\w)когда(?!\w)")


def anchor(found, question, reading):
    """For a question about how I felt around something ("was I happy at my first design job?"): the record that tells
    of that thing, a note, post, trip, job or calendar line, with the most of the question's words (its feeling words
    aside), my own words first among equals. None when the question names a time or nothing else."""
    if "mood" not in reading["kinds"] or not reading["kinds"] <= {"mood", "diary", "LinkedIn", "time", "trip", "my note", "Keep note"} \
            or reading["years"] or reading["months"] \
            or reading["spans"] or not reading["own"]:
        return None
    if "LinkedIn" in reading["kinds"] and "chang" in reading["own"]:  # "when I changed jobs": the newest job it says I started
        started = [record for record in found if record["kind"] == "LinkedIn" and record["text"].startswith("Started as ")]
        if started:
            return started[-1]
    asked = {word for word in set(words(question)) | {alt for look in reading["alts"] for alt in look}
             if HINTS.get(word) not in (("mood", "diary"),) and word not in SAD and word not in HAPPY}
    if not asked:
        return None
    ready = prepared(found)
    best_, most = None, 0
    place = any(reading["places"])
    for record, counts in zip(found, ready["counts"]):
        if record["kind"] in EVENTS:
            # "when Pixel came" is about Pixel, not about anyone who came; a place named: its trip
            hits = sum(0.5 if word in LIGHT else 1 for word in asked if counts[word]) + (0.5 if place and record["kind"] == "trip" else 0)
            if hits > most or hits == most and best_ is not None and KINDS.index(record["kind"]) < KINDS.index(best_["kind"]):
                best_, most = record, hits
    return best_


def next_questions(period, russian=False):
    """The questions to offer after an answer about a month ("2019-01") or a year ("2019"), in the language of the
    question: what else happened then, how I felt, and who I wrote with. In Russian without a past tense of my own, so
    they read the same for anyone: «Что ещё было в январе 2019?»."""
    month = int(period[:4]) * 12 + int(period[5:7]) - 1 if len(period) >= 7 else None
    if russian:
        when_ = ru.during(month, month) if month is not None else f"в {period[:4]} году"
        return [f"Что ещё было {when_}?", f"Какое у меня было настроение {when_}?", f"С кем была переписка {when_}?"]
    when_ = f"{MONTH_NAMES[month % 12]} {month // 12}" if month is not None else period[:4]
    return [f"What else happened in {when_}?", f"How did I feel in {when_}?", f"Who did I talk to in {when_}?"]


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


CLOUD_MODEL = "{} is one of Ollama's cloud models: my records would leave this computer. Choose a model that runs here, for example gemma3."


def runs_in_the_cloud(model, host):
    """Ollama can also pass what it's given to its own servers, for models it calls cloud models ("gpt-oss:120b-cloud").
    Their names say so, and so does what Ollama tells about a model (remote_host)."""
    if model.strip().lower().endswith("cloud"):
        return True
    request = urllib.request.Request(f"{host}/api/show", data=json.dumps({"model": model}).encode("utf-8"), headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            about = json.load(response)
        return isinstance(about, dict) and bool(about.get("remote_host") or about.get("remote_model"))
    except (urllib.error.URLError, ValueError):
        return False  # not running, or no such model: asking it says which


def ollama(system, prompt, model, host="http://localhost:11434"):
    if runs_in_the_cloud(model, host):
        raise RuntimeError(CLOUD_MODEL.format(model))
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


# What answer says around the records, in English and in Russian, for a question asked in either.
SAY = {
    "en": {"read": 'Read "{typed}" as "{used}".\n', "numbers": "From your numbers (no AI was used): {text}\n\n",
           "none": "Nothing in your records matches that question.", "match": "Records that match (no AI was used):",
           "shown": "(no AI was used)", "unsure": "Your records don't say. The closest ones:",
           "unchecked": "The model's answer couldn't be checked against your records, so it isn't shown. The records that match:",
           "sources": "From your records:"},
    "ru": {"read": "Читаю «{typed}» как «{used}».\n", "numbers": "По моим числам (без ИИ): {text}\n\n",
           "none": "В записях нет ничего по этому вопросу.", "match": "Подходящие записи (без ИИ):",
           "shown": "(без ИИ)", "unsure": "В записях об этом не сказано. Ближайшие:",
           "unchecked": "Ответ модели не удалось сверить с записями, поэтому он не показан. Подходящие записи:",
           "sources": "Из записей:"},
}


def related(found, question, said, records, today=None):
    """Under a sentence from my numbers, only what belongs with it: records of the kinds the sentence rests on, and
    records with the question's own words. "How many times did I go to Lisbon" shows trips and lines about Lisbon,
    not months of the time tracker."""
    if not said or not said["records"]:
        return records
    kinds = {record["kind"] for record in said["records"]}
    question, _ = corrected(found, question, today)
    stems = {word for look in people_in(read(question, today), prepared(parts(found)[0]))[1] for word in look}
    return [record for record in records if record["kind"] in kinds or stems & set(words(record["text"]))]


def answer(found, question, write=None, limit=30, note=None, today=None):
    """The answer as text. `write(system, prompt)` is the model; without one, the matching records are shown as they are.
    When the records' own numbers answer the question (summary), that sentence comes first, with the records behind it
    first in the list and only records that belong with it after them (related), and a model is given it as a fact it
    must not contradict. A sentence that says my records don't know stands alone. A corrected typo is said before all.
    When the question names a time and nothing shown is from then, a line says so (notice): "Nothing from June to August
    2026. My data ends in August 2025.", and for a season or holiday the same one earlier is shown instead (instead). A
    question in Russian is answered in Russian (SAY, NOTICE).
    Words that may mean someone is in danger ("I want to die", danger.py) come before all of it: how to reach a person
    now, with no search and no model. A question told inside another sentence ("Remind me when I met Leo") is read as
    the question itself (direct.py)."""
    if danger.danger(question):
        return danger.help_text(in_russian(question), hurt=danger.hurt_by(question), now=danger.urgent(question))
    question = direct.direct(question)
    say = SAY["ru" if in_russian(question) else "en"]
    said = summary(found, question, today)
    head = "".join(say["read"].format(typed=typed, used=used) for typed, used in corrected(found, question, today)[1])
    if said:
        head += say["numbers"].format(text=said["text"])
        if said["alone"]:
            return head.rstrip("\n")
    shift = instead(found, question, today)
    then = shift[0] if shift else today
    backing = said["records"] if said else []
    matching = related(found, question, said, search(found, question, limit, then), today)
    chosen = backing + [record for record in matching if not any(record is other for other in backing)]
    if not chosen:
        return head.rstrip("\n") if said else head + say["none"]
    listed = "\n".join(f"  {line(record)}" for record in chosen)
    away = not said and outside(chosen, question, today)  # nothing is from the time asked: say so, then show the closest in time
    told = ". ".join(notice(found, question, today, shift)) + "\n" if away else ""
    if write is None:
        return head + (told + say["shown"] if away else say["match"]) + f"\n{listed}"
    if note:
        note(len(chosen))
    prompt = "Records:\n" + "\n".join(f"[{number}] {line(record)}" for number, record in enumerate(chosen, 1)) + f"\n\nQuestion: {question}"
    if said:
        prompt += f"\n\nCounted from these records, and true: {said['text']} Do not contradict it."
    if WHY.search(question):
        prompt += f"\n\n{WHY_NOTE}"
    written = write(SYSTEM, prompt).strip()
    nearest = search(found, question, 10, then)
    closest = "\n".join(f"  {line(record)}" for record in nearest)
    told_near = ". ".join(notice(found, question, today, shift)) + "\n" if not said and outside(nearest, question, today) else ""
    if written.rstrip(".").casefold() == NO_ANSWER.rstrip(".").casefold():
        return head + told_near + say["unsure"] + f"\n{closest}"
    text, sources = checked(written, chosen)
    if not text:
        return head + told_near + f"{say['unchecked']}\n{closest}"
    return head + told + text + f"\n\n{say['sources']}\n" + \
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

    selfkeeper.days_by_this_clock(args.exports)
    found = records(selfkeeper.build(args.exports, args.me), chats=not args.gemini)  # other people's words stay on this computer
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
