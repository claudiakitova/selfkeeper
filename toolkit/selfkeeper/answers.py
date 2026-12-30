"""Answers from my numbers: one or two plain sentences that count, add up or compare what the records already say, with
the records behind them. No model is used and nothing is guessed. A question that isn't one of the shapes below, or
whose numbers the records don't hold, gets no summary, and Ask shows the matching records as before.

    who I wrote with most or least           when I was happiest, and how many months were good or bad
    my first, last, longest or shortest trip  whether I sleep or walk less than before
    how many trips, countries, books, posts   which year had the most photos, trips, posts or messages
    how many messages with someone            two times side by side ("this year with last year")
    when I first or last wrote with someone   what a year, a season or a month was like

ask.summary reads the question (its times, its people, its words) and calls summarize here; this module only does the
arithmetic, so it doesn't need the search. A question asked in Russian gets its sentence in Russian, from the same
shapes said in Russian words (SHAPES_RU). The phone's port is mobile/src/core/answers.ts. Standard library only.
"""
import re
from datetime import date, timedelta

try:  # installed with pip: part of the selfkeeper package
    from . import words as ru
    from .moods import best_and_lowest, days_by_mood, mood_said, moods_of, moods_within, together
except ImportError:  # run as a script from this folder
    import words as ru
    from moods import best_and_lowest, days_by_mood, mood_said, moods_of, moods_within, together

MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
SHORT = [name[:3] for name in MONTH_NAMES]
TOP_PEOPLE = 6  # a monthly "messages" line names at most this many people (ask.records: top(people, 6))
WORD = re.compile(r"[^\W_]+")

PERSON = re.compile(r"^(.*): first message (.+?), last message (.+?), ([\d,]+) messages$")
ITEM = re.compile(r"(.+?) \(([\d,]+)\)(?:, |$)")
TRIP = re.compile(r"^Trip to (.*?), ((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d.*?\d{4}), (\d+) days, ([\d,]+) photos(?:: .*)?$")
COUNTRIES = re.compile(r"^(.*) \(([^()]*)\)$")
PHOTOS = re.compile(r"^([\d,]+) photos?(?:, taken in .*)?$")
PHOTOS_YEAR = re.compile(r"^([\d,]+) photos? dated only by the year in their name$")
SLEEP = re.compile(r"^Slept (\d+) h (\d+) min a night on average \(\d+ nights?\)$")
STEPS = re.compile(r"^([\d,]+) steps a day on average \(\d+ days?\)$")
WHEN = re.compile(r"^(?:(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (?:\d+, )?)?(\d{4})$")
POSTS = ("Facebook post", "Instagram post", "X post")

# Words a question may have besides the ones a shape looks for, and still be that shape: "which year did I take the most
# photos" has "year" and "take". Any other word ("how many books about Japan") means it asks something more particular.
SAD = r"\b(?:unhappy|sad|sadder|saddest|sadness|depressed|anxious|anxiety|stressed|stress|lonely|angry|upset|hardest|worst)\b"
FILLER = set("""take took taken make made get got go went gone year years month months time times overall total number
count altogether people person anyone send sent receive received exchange exchanged""".split())


# ---------- small helpers ----------

def number(text):
    return int(text.replace(",", ""))


def month_number(day):
    return int(day[:4]) * 12 + int(day[5:7]) - 1


def months_of(day):
    """The first and last month a record's day covers: a year covers twelve."""
    if len(day) >= 7:
        return month_number(day), month_number(day)
    return int(day[:4]) * 12, int(day[:4]) * 12 + 11


def when(day):
    """"Mar 14, 2019", "Mar 2019" or "2019", as the records write a day."""
    parts = day.split("-")
    if len(parts) == 3:
        return f"{SHORT[int(parts[1]) - 1]} {int(parts[2])}, {parts[0]}"
    if len(parts) == 2:
        return f"{SHORT[int(parts[1]) - 1]} {parts[0]}"
    return day


def month_of(number_):
    """A month number as the records write that month: "Apr 2025"."""
    return f"{SHORT[number_ % 12]} {number_ // 12}"


def in_words(items):
    """"A", "A and B", "A, B and C"."""
    return "".join(items) if len(items) < 2 else ", ".join(items[:-1]) + " and " + items[-1]


def count(n, word, many=None):
    """"1 trip", "5 trips", "1,240 messages"."""
    return f"{n:,} {word if n == 1 else many or word + 's'}"


def during(label):
    """"in 2023", "in March 2021", "from June to August 2026", "before 2023"."""
    return label if label.startswith("before ") else f"from {label}" if " to " in label else f"in {label}"


def for_time(label):
    """"for 2022", "from before 2022": what I have none of."""
    return f"{'from' if label.startswith('before ') else 'for'} {label}"


def capital(text):
    return text[:1].upper() + text[1:]


def inside(record, first, last):
    a, b = months_of(record["day"])
    return first <= a and b <= last


def overlaps(record, first, last):
    a, b = months_of(record["day"])
    return a <= last and b >= first


def month_from(text):
    """The month a date written as the records write it falls in ("Aug 28, 2025" or "Aug 2025"); a year alone is its
    last month, so a person's last message in "2025" counts as possible all year."""
    found = WHEN.match(text)
    if not found:
        return None
    year = int(found.group(2))
    return year * 12 + (SHORT.index(found.group(1)) if found.group(1) else 11)


def leftover(reading, allowed=(), names=()):
    """The question's own words that a shape doesn't account for: not filler, not `allowed`, not a word of `names`, and
    not a word that names a person ("Аня" for Anna Berg)."""
    name_words = {word.casefold() for name in names for word in WORD.findall(name)} | set(reading.get("named", ()))
    return [word for word in reading["own"] if word not in FILLER and word not in allowed and word not in name_words]


# "How did my sleep change from 2024 to 2025?", "what's the difference between 2019 and 2023?", "как изменился мой сон".
CHANGED = re.compile(r"\b(?:chang(?:e|ed|es|ing)|differ\w*)\b|(?<!\w)(?:измени|поменя|отлич|разниц)")
CHANGED_WORDS = {"change", "changed", "changes", "changing", "differ", "differs", "different", "difference", "differences"}


def only_changed(reading):
    """Whether a question asks only how something changed: "how has my mood changed", not "how did I feel when I changed
    jobs"."""
    return bool(CHANGED.search(reading["text"])) and not [word for word in leftover(reading, CHANGED_WORDS | {"how", "как"})
                                                          if not CHANGED.match(word)]


# ---------- what the records say ----------

def people(found):
    """Each person's record: name, messages in all, the months of the first and last message, the record."""
    out = []
    for record in found:
        if record["kind"] == "person":
            said = PERSON.match(record["text"])
            if said:
                first = month_from(said.group(2))
                out.append({"name": said.group(1), "messages": number(said.group(4)), "record": record,
                            "first": first if first is not None else months_of(record["day"])[0],
                            "last": month_from(said.group(3))})
    return out


def is_person(name):
    """A group chat or an unknown number isn't a person to name in "who"."""
    return not name.endswith(" (group)") and not name.startswith("an unknown ")


def items(text):
    """"Messages with Anna Berg (11), Book club (group) (7)" → [("Anna Berg", 11), ("Book club (group)", 7)]."""
    rest = text[len("Messages with "):]
    out = [(found.group(1), number(found.group(2))) for found in ITEM.finditer(rest)]
    return out if ", ".join(f"{name} ({n:,})" for name, n in out) == rest else None


def messages_between(found, first, last):
    """Messages from month `first` to month `last`, as the monthly lines state them (low) and the most each name could
    have had (high), and the lines. A line names only the TOP_PEOPLE people written with most that month, so a person
    it leaves out who was writing then (between their first and last message) had at most as many as the last name in
    it; a month with no line had no messages. None when a line can't be read."""
    everyone = people(found)
    low = {person["name"]: 0 for person in everyone}
    more = {}
    lines = []
    for record in found:
        if record["kind"] != "messages" or not inside(record, first, last):
            continue
        said = items(record["text"])
        if said is None:
            return None
        lines.append(record)
        for name, n in said:
            low[name] = low.get(name, 0) + n
        if len(said) >= TOP_PEOPLE:
            month = months_of(record["day"])[0]
            named = {name for name, _ in said}
            least = min(n for _, n in said)
            for person in everyone:
                if person["name"] not in named and person["first"] <= month and (person["last"] is None or month <= person["last"]):
                    more[person["name"]] = more.get(person["name"], 0) + least
    high = {name: n + more.get(name, 0) for name, n in low.items()}
    return low, high, lines


def sure(order, low, high, most=True, limit=3):
    """The first names of `order` (most first, or least first) whose place and number are certain: their number is
    exact, and no one after them could have had as many (or as few)."""
    out = []
    for place, name in enumerate(order):
        others = order[place + 1:]
        if low[name] != high[name]:
            break
        if most and any(high[other] >= low[name] for other in others):
            break
        if not most and any(low[other] <= high[name] for other in others):
            break
        out.append(name)
        if len(out) == limit:
            break
    return out


def trips(found):
    """Each trip record read back: places, countries, dates, days, start month."""
    out = []
    for record in found:
        if record["kind"] != "trip":
            continue
        said = TRIP.match(record["text"])
        if not said:
            continue
        where, countries = said.group(1), ""
        split = COUNTRIES.match(where)
        if split:
            where, countries = split.group(1), split.group(2)
        out.append({"record": record, "places": where.split(", "), "countries": countries.split(", ") if countries else [],
                    "dates": said.group(2).replace(" – ", " to ").replace("–", " to "), "span": said.group(2), "days": int(said.group(3))})
    return out


def last_day(trip):
    """The last day of a trip: one from April 30 to May 6 is where I was in May too."""
    start = trip["record"]["day"]
    return (date.fromisoformat(start) + timedelta(days=trip["days"] - 1)).isoformat() if len(start) == 10 else start


def trip_said(trip):
    """"to Tokyo and Kyoto (Japan), Apr 5 to 18, 2025, 14 days"."""
    countries = f" ({in_words(trip['countries'])})" if trip["countries"] else ""
    return f"to {in_words(trip['places'])}{countries}, {trip['dates']}, {count(trip['days'], 'day')}"


def in_time(reading, found):
    """The one time the question names, as (label, first, last), or None when it names none; False when it names more
    than one, or a month of no year in particular, or a time no record falls in (the search already says so)."""
    if reading["vague"] or len(reading["times"]) > 1:
        return False
    if not reading["times"]:
        return None
    label, first, last = reading["times"][0]
    return (label, first, last) if any(overlaps(record, first, last) for record in found) else False


# ---------- the shapes ----------

def counts_of_people(found, time):
    """Messages with each person, overall from each person's record or in a time from the monthly lines, as (low, high,
    the records behind some names); None when a line can't be read."""
    if time is None:
        everyone = {person["name"]: person for person in people(found)}
        low = {name: person["messages"] for name, person in everyone.items()}
        return low, low, lambda names: [everyone[name]["record"] for name in names]
    counted = messages_between(found, time[1], time[2])
    if counted is None:
        return None
    low, high, lines = counted
    return low, high, lambda names: lines


def groups_left_out(low, chosen, most):
    """Whether a group chat would have been named among `chosen` had groups counted."""
    edge = low[chosen[-1]]
    return any(not is_person(name) and low[name] and (low[name] > edge if most else low[name] < edge) for name in low)


def in_order(low, high, chosen, most):
    """The people of a most or least answer, `chosen` first, then everyone else in the same order (group chats left out)."""
    rest = [name for name in low if is_person(name) and name not in chosen and (most or high[name] > 0)]
    rest.sort(key=lambda name: (-low[name], name) if most else (high[name], name))
    return chosen + rest


def chosen_people(low, high, most):
    """The people written with most (or least) whose place is sure, up to three; none when the first wrote nothing."""
    names = [name for name in low if is_person(name) and (most or high[name] > 0)]
    order = sorted(names, key=lambda name: -low[name]) if most else sorted(names, key=lambda name: high[name])
    chosen = sure(order, low, high, most)
    return chosen if chosen and low[chosen[0]] else []


def who(found, reading):
    """Who I wrote with most or least: overall from each person's record, in a time from the monthly lines."""
    text = reading["text"]
    asked = re.search(r"\b(most|least|fewest|closest)\b", text)
    if not re.search(r"\bwho(?:m)?\b", text) or not asked or reading["people"] or set(reading["kinds"]) - {"person", "messages"} \
            or leftover(reading, {"text", "texted", "message", "messages", "chat", "chatted", "talk", "talked", "spoke", "speak", "closest"}):
        return None
    most = asked.group(1) in ("most", "closest")
    time = in_time(reading, found)
    if time is False:
        return None
    counted = counts_of_people(found, time)
    if counted is None:
        return None
    low, high, backing = counted
    chosen = chosen_people(low, high, most)
    if not chosen:
        return None
    said = f"I wrote {'most' if most else 'least'} with {chosen[0]}: {count(low[chosen[0]], 'message')}."
    if time:
        said = f"{capital(during(time[0]))} {said}"
    if len(chosen) > 1:
        said += " Then " + in_words([f"{name} ({low[name]:,})" for name in chosen[1:]]) + "."
    if groups_left_out(low, chosen, most):
        said += " Group chats are left out."
    return said, backing(in_order(low, high, chosen, most))


ONE_SIDE = re.compile(r"\bfrom\b|\bsen[dt]\b|\bgot\b|\breceiv\w*|\b(?:wrote|write|written)\s+(?:to|me)\b|\bto\s+me\b")
ONE_SIDE_RU = re.compile(r"(?<!\w)(?:от|мне|получил\w*|отправил\w*|прислал\w*)(?!\w)|(?<!\w)я\s+(?:на)?писал\w*")
BOTH_SIDES = re.compile(r"\beach\s+other\b|\bbetween\b|(?<!\w)(?:друг\s+друг\w*|между)(?!\w)")


def sides(reading):
    """What to add when a question asks for one side ("from Mom", "I wrote to Mom"): my records count the messages of a
    chat, not who wrote them, so the sentence says the number is both of us together."""
    text = reading["text"]
    if BOTH_SIDES.search(text) or not (ONE_SIDE_RU if reading.get("russian") else ONE_SIDE).search(text):
        return ""
    return "; по моим данным не видно, кто сколько написал" if reading.get("russian") else "; my data doesn't say who wrote how many"


def with_person(found, reading):
    """How many messages I had with one person, overall or in a time."""
    text = reading["text"]
    if not re.search(r"\bhow\s+many\b|\bnumber\s+of\b", text) or not re.search(r"\b(?:messages?|texts?|texted)\b", text) \
            or len(reading["people"]) != 1 or set(reading["kinds"]) - {"person", "messages"}:
        return None
    name = reading["people"][0]
    if leftover(reading, {"text", "texted", "message", "messages", "write", "wrote"}, [name]):
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    if time is None:
        person = next((person for person in people(found) if person["name"] == name), None)
        if person is None:
            return None
        return f"{name} and I wrote {count(person['messages'], 'message')} to each other{sides(reading)}.", [person["record"]]
    counted = messages_between(found, time[1], time[2])
    if counted is None or name not in counted[0]:
        return None
    low, high, lines = counted
    if not high[name]:
        return none_with(found, name, [time], [during(time[0])], False)
    if not low[name]:
        return None  # a month names only the people I wrote with most: "at least 0" says nothing
    least = "" if low[name] == high[name] else "at least "
    theirs = [record for record in lines if any(said == name for said, _ in items(record["text"]))]
    return f"{capital(during(time[0]))} {name} and I wrote {least}{count(low[name], 'message')} to each other{sides(reading)}.", theirs


def first_or_last(found, reading):
    """When I first or last wrote with one person, from their record."""
    text = reading["text"]
    asked = re.search(r"\b(first|last|latest|most\s+recently|start(?:ed)?|began|begin)\b", text)
    if not asked or not re.search(r"\b(?:talk\w*|text\w*|messag\w*|chat\w*|wr[io]te|writ\w*|spoke|speak\w*|heard?|contact\w*)\b", text) \
            or len(reading["people"]) != 1 or reading["times"] or reading["vague"] or set(reading["kinds"]) - {"person", "messages"}:
        return None
    name = reading["people"][0]
    if leftover(reading, {"text", "texted", "message", "messages", "contact", "contacted", "hear", "heard", "spoke", "speak", "start", "started", "began",
                          "begin", "texting", "talking", "writing", "chatting"}, [name]):
        return None
    person = next((person for person in people(found) if person["name"] == name), None)
    if person is None:
        return None
    said = PERSON.match(person["record"]["text"])
    first = asked.group(1) not in ("last", "latest") and not asked.group(1).startswith("most")  # "when did we start texting": the first
    return (f"The {'first' if first else 'last'} message between {name} and me was on {said.group(2 if first else 3)}.",
            [person["record"]])


def place_words(names):
    """The words of names of places as people type them: "krakow" for Kraków."""
    return {ru.plain(word.casefold()) for name in names for word in WORD.findall(name)}


def trips_to(every, rest):
    """The trips to what is left of a question, and the names of it as the records write them: "trip to krakow" is the ones to
    Kraków, not one whose note has the word. None when no trip has all of these words in its places and countries."""
    asked = {ru.plain(word) for word in rest}
    there = [trip for trip in every if asked <= place_words(trip["places"] + trip["countries"])]
    named = list(dict.fromkeys(name for trip in there for name in trip["places"] + trip["countries"] if place_words([name]) & asked))
    towns = [name for name in named if any(name in trip["places"] for trip in there)]  # "Reykjavik, Iceland" is one place
    return (there, towns or named) if named else None


TIME_IN = re.compile(r"\b(?:first|last|latest)\s+time\s+(?:(?:i|we)\s+(?:was|were|had\s+been)\s+)?in\b|\bwas\s+i\s+first\s+in\b")


def trip_shape(found, reading):
    """My first, last, longest or shortest trip, how many trips, and the countries of my trips."""
    text = reading["text"]
    countries = re.search(r"\bcountr(?:y|ies)\b", text)
    been = TIME_IN.search(text)  # "my first time in Lisbon" is told by my trips
    if not countries and "trip" not in reading["kinds"] and not been and not re.search(r"\b(?:trips?|journeys?|cities\s+did\s+i\s+visit)\b", text):
        return None
    if set(reading["kinds"]) - {"trip"} or reading["people"]:
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    label = f" {during(time[0])}" if time else ""
    every = [trip for trip in trips(found) if not time or inside(trip["record"], time[1], time[2])]
    if countries:
        if leftover(reading, {"country", "countries", "visit", "visited", "been"}):
            return None
        names = list(dict.fromkeys(country for trip in every for country in trip["countries"]))
        if not names:
            return None
        more = "at least " if any(len(trip["countries"]) >= 3 for trip in every) else ""  # a trip's record names three at most
        said = f"I went to {more}{count(len(names), 'country', 'countries')} on my trips{label}: {in_words(names)}."
        return said, [trip["record"] for trip in every if trip["countries"]]
    if re.search(r"\b(?:cities|towns|places)\b", text) and re.search(r"\bhow\s+many\b|\b(?:which|what)\b", text):
        if leftover(reading, {"cities", "towns", "places", "visit", "visited", "been"}):
            return None
        names = list(dict.fromkeys(place for trip in every for place in trip["places"]))
        if not names:
            return None
        more = "at least " if any(len(trip["places"]) >= 6 for trip in every) else ""  # a trip's record names six at most
        said = f"I went to {more}{count(len(names), 'place')} on my trips{label}: {in_words(names[:12])}{', and more' if len(names) > 12 else ''}."
        return said, [trip["record"] for trip in every]
    # what's left of the question has to be in the trip: "my last trip to Lisbon" (not "my last trip with Leo")
    rest = leftover(reading, {"trip", "trips", "journey", "journeys", "visit", "visited"})
    to = trips_to(every, rest) if rest else None
    if been and not to:  # "the first time in years"
        return None
    if to:
        every = to[0]
    if re.search(r"\bhow\s+many\b|\bnumber\s+of\b", text):
        if rest:
            return None
        if not every:
            return f"My records have no trips{label}.", []
        said = f"I went on {count(len(every), 'trip')}{label}"
        said += f": {trip_said(every[0])}." if len(every) == 1 else f". The latest was {trip_said(every[-1])}."
        return capital(said), [trip["record"] for trip in reversed(every)]
    if not every or (rest and not to):
        return None
    if to:
        label = f" to {in_words(to[1])}{label}"
    for pattern, pick, word in ((r"\blongest\b", max, "longest"), (r"\bshortest\b", min, "shortest")):
        if re.search(pattern, text):
            days = pick(trip["days"] for trip in every)
            tied = [trip for trip in every if trip["days"] == days]
            if len(tied) == 1:
                return f"My {word} trip{label} was {trip_said(tied[0])}.", [tied[0]["record"]]
            places = [f"{in_words(trip['places'])} ({month_of(months_of(trip['record']['day'])[0])})" for trip in tied]
            return f"My {word} trips{label}, {count(days, 'day')} each, were to {in_words(places)}.", [trip["record"] for trip in tied]
    if re.search(r"\b(?:first|earliest)\b", text):
        return f"My first trip{label} was {trip_said(every[0])}.", [every[0]["record"]]
    if re.search(r"\b(?:last|latest|recent|most\s+recent)\b", text):
        return f"My last trip{label} was {trip_said(every[-1])}.", [every[-1]["record"]]
    return None


# What "how many" can count: records that are one thing each, named by the words a question uses for them, with how a
# sentence says the count, and whether to name them.
THINGS = (
    (r"\bbooks?\b", ("book read",), "I read", "book", "books read", True),
    (r"\b(?:posts?|posted|tweets?)\b", POSTS, "I wrote", "post", "posts", False),
    (r"\bnotes?\b", ("my note", "Keep note"), "I wrote", "note", "notes", True),
    (r"\b(?:calendar|events?|appointments?)\b", ("calendar",), "My calendar has", "event", "calendar events", True),
    (r"\b(?:phone\s+)?calls?\b", ("call",), "My call history has", "call", "calls", False),
    (r"\b(?:ai|chatgpt|gpt)\b", ("AI chat",), "I started", "AI chat", "AI chats", True),
)
# Which calls "how many calls did I make" asks about: the words, how the sentence starts, what they are called when there
# are none, and how such a call's line begins (or doesn't).
CALL_SIDES = (
    (r"\b(?:make|made)\b", "I made", "calls I made", lambda text: text.startswith("Called ")),
    (r"\b(?:get|got|receive|received)\b", "I got", "calls I got", lambda text: not text.startswith("Called ")),
    (r"\bmiss(?:ed)?\b", "I missed", "missed calls", lambda text: text.startswith("Missed ")),
)
CALL_WORDS = {"make", "made", "get", "got", "receive", "received", "miss", "missed"}
PLATFORMS = {"facebook": "Facebook post", "instagram": "Instagram post", "twitter": "X post", "x": "X post"}


def how_many(found, reading):
    """How many books, posts, notes, calendar events, calls or AI chats (counted one by one), or photos or messages (added
    up from the monthly lines, when they state the number)."""
    text = reading["text"]
    if not re.search(r"\bhow\s+many\b|\bnumber\s+of\b", text) or reading["people"]:
        return None
    asked = [thing for thing in THINGS if re.search(thing[0], text)]
    photos = re.search(r"\b(?:photos?|pictures?)\b", text)
    messages = re.search(r"\b(?:messages?|texts?)\b", text)
    if len(asked) + bool(photos) + bool(messages) != 1:
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    label = f" {during(time[0])}" if time else ""
    within = [record for record in found if not time or inside(record, time[1], time[2])]
    allowed = {word for word in reading["own"] if re.fullmatch(r"posts?|tweets?|notes?|events?|appointments?|phone|calls?|ai|chatgpt|gpt|chats?|"
                                                                r"photos?|pictures?|messages?|texts?|calendar|" + "|".join(PLATFORMS), word)}
    if asked and asked[0][1] == ("call",):
        allowed |= CALL_WORDS
    if leftover(reading, allowed | {"write", "wrote", "written", "start", "started", "keep", "kept", "have", "has"}):
        return None
    if photos:
        if time and any(PHOTOS_YEAR.match(record["text"]) and overlaps(record, time[1], time[2]) and not inside(record, time[1], time[2])
                        for record in found if record["kind"] == "photos"):
            return None  # photos dated only by a year that is partly in the time: how many fall in it isn't known
        counted = [record for record in within if record["kind"] == "photos" and (PHOTOS.match(record["text"]) or PHOTOS_YEAR.match(record["text"]))]
        total = sum(number((PHOTOS.match(record["text"]) or PHOTOS_YEAR.match(record["text"])).group(1)) for record in counted)
        return capital(f"I took {count(total, 'photo')}{label}."), counted
    if messages:
        if time is None:
            everyone = people(found)
            return f"There were {count(sum(person['messages'] for person in everyone), 'message')} in my chats.", [p["record"] for p in everyone]
        counted = messages_between(found, time[1], time[2])
        if counted is None or counted[0] != counted[1]:
            return None  # some month's line leaves people out, so the whole month isn't known
        return f"{capital(during(time[0]))} there were {count(sum(counted[0].values()), 'message')} in my chats.", counted[2]
    _, kinds, verb, noun, nouns, named = asked[0]
    platforms = {PLATFORMS[word] for word in reading["own"] if word in PLATFORMS}
    if kinds == POSTS and platforms:
        kinds = tuple(kind for kind in POSTS if kind in platforms)
        if len(kinds) == 1:  # "how many Facebook posts"
            noun, nouns = kinds[0], kinds[0] + "s"
    side = next((side for side in CALL_SIDES if re.search(side[0], text)), None) if kinds == ("call",) else None
    if side:
        verb, nouns = side[1], side[2]
    counted = [record for record in within if record["kind"] in kinds and (not side or side[3](record["text"]))]
    if not counted:
        return f"My records have no {nouns}{label}.", []
    names = [record["text"].split(": ")[0] if record["kind"] in ("my note", "Keep note") else record["text"] for record in counted]
    said = f"{verb} {count(len(counted), noun)}{label}"
    if named and len(counted) <= 3:
        said += ": " + in_words(names)
    elif named:
        said += f". The latest was {names[-1]}"
    return said + ".", list(reversed(counted))


def mood(found, reading):
    """The days I marked my mood in a time, by mood, and my best and lowest months of it by the average of their days
    (moods.py). "When was I happiest" with no time looks at every month."""
    text = reading["text"]
    if "mood" not in reading["kinds"] or set(reading["kinds"]) - {"mood", "diary"} or reading["people"] \
            or leftover(reading, CHANGED_WORDS | {"how"}):
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    if time is None and not re.search(r"\bwhen\s+was\s+i\b|\bhappiest\b|\bsaddest\b|\b(?:best|worst|hardest|changed?)\b", text):
        return None
    months = mood_months(found, time[1], time[2]) if time else mood_months(found)
    if not months:
        return None
    return mood_sentence(months, time, reading, bool(re.search(SAD, text)))


def mood_sentence(months, time, reading, sad):
    """The sentence of mood and mood_ru: the days I marked my mood in a time, how many of each, and my best and lowest
    months by their average."""
    russian = reading.get("russian")
    every = together([moods for _, moods in months])
    best, lowest = best_and_lowest(months)
    others = [record for record, _ in months if not any(record is one for one in best + lowest)]
    order = lowest + best + others if sad else best + lowest + others
    first, last = month_number(months[0][0]["day"]), month_number(months[-1][0]["day"])
    one = len(months) == 1 or len(every["times"]) == 1 or every["good"] is None
    named = [(group, n) for n, group in enumerate((best, lowest)) if group]
    if sad:
        named.reverse()
    if russian:
        head = capital(said_during(time) if time else f"{ru.during(first, last)} года")
        verb = past(reading, "я отметила настроение", "я отметил настроение") or "настроение отмечено"
        names = (("лучший месяц", "лучшие месяцы"), ("месяц с самым низким настроением", "месяцы с самым низким настроением"))
        parts_ = [f"{names[n][len(group) > 1]}: {ru.in_words([ru.date(when(record['day'])) for record in group])}" for group, n in named]
        said = f", {mood_said(every, True)}" if one else f": {days_by_mood(every, True)}"
        return f"{head} {verb} {many(every['days'], 'день', 'дня', 'дней')}{said}." + (f" {capital('; '.join(parts_))}." if parts_ else ""), order
    head = capital(during(time[0])) if time else f"From {month_said(first)} to {month_said(last)}"
    parts_ = []
    for n, (group, which) in enumerate(named):
        noun = ("month was" if len(group) == 1 else "months were") if n == 0 else ("was" if len(group) == 1 else "were")
        parts_.append(f"my {'lowest' if which else 'best'} {noun} {in_words([when(record['day']) for record in group])}")
    said = f", {mood_said(every)}" if one else f": {days_by_mood(every)}"
    return f"{head} I marked my mood on {count(every['days'], 'day')}{said}." + (f" {capital(', and '.join(parts_))}." if parts_ else ""), order


def trend(found, reading):
    """Whether I sleep or walk more or less than before: the latest three months with a record against all the months
    with a record before them, each as the average of its monthly averages."""
    text = reading["text"]
    kinds = set(reading["kinds"])
    if kinds not in ({"sleep"}, {"steps"}) or reading["times"] or reading["vague"] or reading["people"]:
        return None
    if not re.search(r"\b(?:worse|better|less|more|fewer|than|used\s+to|before|anymore|nowadays|compared?|chang(?:e|ed|es|ing))\b", text):
        return None
    if leftover(reading, CHANGED_WORDS | {"worse", "better", "less", "fewer", "used", "before", "now", "nowadays", "anymore", "these", "days", "much", "getting"}):
        return None
    sleep = kinds == {"sleep"}
    pattern = SLEEP if sleep else STEPS
    months = [record for record in found if record["kind"] == ("sleep" if sleep else "steps") and len(record["day"]) == 7]
    values = []
    for record in months:
        said = pattern.match(record["text"])
        if not said:
            return None
        values.append(int(said.group(1)) * 60 + int(said.group(2)) if sleep else number(said.group(1)))
    if len(values) < 4:
        return None
    recent, earlier = sum(values[-3:]) / 3, sum(values[:-3]) / len(values[:-3])
    show = (lambda x: f"{int(x) // 60} h {int(x) % 60} min") if sleep else (lambda x: f"{int(x):,} steps")  # noqa: E731
    near = 10 if sleep else 300
    verdict = "about the same as" if abs(recent - earlier) <= near else "more than" if recent > earlier else "less than"
    doing, unit, kind = ("slept", "a night", "sleep") if sleep else ("walked", "a day", "steps")
    said = (f"In my latest 3 months with a {kind} record, {when(months[-3]['day'])} to {when(months[-1]['day'])}, I {doing} "
            f"{show(recent)} {unit} on average. In the {count(len(values) - 3, 'month')} with a record before that, "
            f"{when(months[0]['day'])} to {when(months[-4]['day'])}, I {doing} {show(earlier)}. That is {verdict} before.")
    return said, list(reversed(months))


def which_year(found, reading):
    """The year with the most photos, trips, posts or messages, from what the records state for each year."""
    text = reading["text"]
    if re.search(r"\b(?:which|what)\s+year\b", text) and re.search(r"\b(?:least|fewest)\b", text):
        return fewest_trips(found, reading)
    trips_when = re.search(r"\bwhen\b", text) and re.search(r"\btravel(?:l?ed)?\b|\btrips\b", text) and re.search(r"\bmost\b(?!\s+recent)", text)
    if not trips_when and (not re.search(r"\b(?:which|what)\s+year\b|\bbusiest\s+year\b", text) or not re.search(r"\b(?:most|more|busiest)\b", text)):
        return None
    if reading["times"] or reading["vague"] or reading["people"]:
        return None
    asked = {"photos": bool(re.search(r"\b(?:photos?|pictures?)\b", text)), "trips": bool(re.search(r"\b(?:trips?|travel\w*)\b", text)),
             "posts": bool(re.search(r"\b(?:posts?|posted)\b", text)), "messages": bool(re.search(r"\b(?:messages?|texts?|texted)\b", text))}
    if sum(asked.values()) != 1 or leftover(reading, {"photo", "photos", "picture", "pictures", "trip", "trips", "post", "posts",
                                                      "posted", "message", "messages", "text", "texts", "texted", "busiest"}):
        return None
    what = next(name for name, yes in asked.items() if yes)
    counted = per_year(found, what)
    if counted is None:
        return None
    low, high, records, order, tied, chosen = counted
    top = low[order[0]]
    doing = {"photos": "I took the most photos", "trips": "I went on the most trips", "posts": "I wrote the most posts",
             "messages": "My chats had the most messages"}[what]
    if len(tied) > 1:
        return f"{doing} in {in_words(tied)}: {top:,} each.", [record for year in tied for record in records[year]]
    said = f"{doing} in {chosen[0]}: {top:,}."
    if len(chosen) > 1:
        said += " Then " + in_words([f"{year} ({low[year]:,})" for year in chosen[1:]]) + "."
    return said, year_backing(what, records, chosen)


def fewest_trips(found, reading):
    """"Which year did I travel the least?": the years my photos cover without a trip, or with the fewest."""
    russian = reading.get("russian")
    if set(reading["kinds"]) != {"trip"} or reading["times"] or reading["vague"] or reading["people"] or \
            (leftover_ru(reading, TRIP_WORDS_RU + ("меньше", "реже")) if russian else leftover(reading, {"fewest", "trip", "trips", "travel", "traveled"})):
        return None
    span = kind_span(found, "photos")
    if not span:
        return None
    first, last = (span[0] + 11) // 12, (min(span[1], reading["today"]) + 1) // 12 - 1  # whole years only
    years = {year: [trip["record"] for trip in trips(found) if inside(trip["record"], year * 12, year * 12 + 11)] for year in range(first, last + 1)}
    if len(years) < 2:
        return None
    least = min(len(mine) for mine in years.values())
    few = [year for year, mine in years.items() if len(mine) == least]
    if len(few) == len(years) or len(few) > 5:
        return None
    records = [record for year in few for record in years[year]] or [record for mine in years.values() for record in mine]
    if russian:
        then = f"в {ru.in_words([str(year) for year in few])} {'году' if len(few) == 1 else 'годах'}"
        return f"Меньше всего поездок {then}: {'ни одной' if not least else ('по ' if len(few) > 1 else '') + ru.thousands_ru(least)}.", records
    return f"I went on the fewest trips in {in_words([str(year) for year in few])}: {'none' if not least else f'{least:,} each' if len(few) > 1 else f'{least:,}'}.", records


def per_year(found, what):
    """The photos, trips, posts or messages of each year (`what`), as (low, high, records by year, the years most first,
    the years tied first, the first years whose place is sure); None when the first place isn't sure."""
    low, records = {}, {}

    def add(year, n, record):
        low[year] = low.get(year, 0) + n
        records.setdefault(year, []).append(record)

    for record in found:
        year = record["day"][:4]
        if what == "photos" and record["kind"] == "photos":
            said = PHOTOS.match(record["text"]) or PHOTOS_YEAR.match(record["text"])
            if said:
                add(year, number(said.group(1)), record)
        elif what == "trips" and record["kind"] == "trip":
            add(year, 1, record)
        elif what == "posts" and record["kind"] in POSTS:
            add(year, 1, record)
    high = dict(low)
    if what == "messages":
        for year in sorted({record["day"][:4] for record in found if record["kind"] == "messages"}):
            counted = messages_between(found, int(year) * 12, int(year) * 12 + 11)
            if counted is None:
                return None
            low[year], high[year], records[year] = sum(counted[0].values()), sum(counted[1].values()), counted[2]
    order = sorted(low, key=lambda year: (-low[year], year))
    if not order or low[order[0]] == 0:
        return None
    top = low[order[0]]
    tied = [year for year in order if low[year] == top]
    if any(low[year] != high[year] for year in tied) or any(high[year] >= top for year in order if year not in tied):
        return None
    return low, high, records, order, tied, sure(order, low, high)


def year_backing(what, records, chosen):
    """The records behind the first year: for photos, the months with the most photos first."""
    if what == "photos":
        return sorted(records[chosen[0]], key=lambda record: -number((PHOTOS.match(record["text"]) or PHOTOS_YEAR.match(record["text"])).group(1)))
    return records[chosen[0]]


def compare(found, reading):
    """Two times side by side: the trips, notes and posts of each, and the messages when the monthly lines state them
    all. A time with no records at all says so."""
    text = reading["text"]
    if len(reading["times"]) != 2 or reading["vague"] or reading["people"]:
        return None
    if not re.search(r"\b(?:compar\w*|versus|vs|differ\w*|chang(?:e|ed|es))\b", text):
        return None
    if set(reading["kinds"]) - {"trip", "my note", "Keep note", "person", "messages"} \
            or leftover(reading, CHANGED_WORDS | {"how", "does", "do", "between"}):
        return None
    said, backing = [], []
    for label, first, last in sorted(reading["times"], key=lambda time: time[1]):
        within = [record for record in found if inside(record, first, last)]
        if not any(overlaps(record, first, last) for record in found):
            said.append(f"{capital(label)} has nothing{' yet' if last >= reading['today'] else ''}.")
            continue
        counted = [("trip", "trips", [r for r in within if r["kind"] == "trip"]),
                   ("note", "notes", [r for r in within if r["kind"] in ("my note", "Keep note")]),
                   ("post", "posts", [r for r in within if r["kind"] in POSTS])]
        parts = [count(len(records), noun) if records else f"no {nouns}" for noun, nouns, records in counted]
        for _, _, records in counted:
            backing += records
        messages = messages_between(found, first, last)
        if messages and messages[2] and messages[0] == messages[1]:
            parts.append(count(sum(messages[0].values()), "message"))
            backing += messages[2]
        said.append(f"{capital(during(label))} my records have {in_words(parts)}.")
    return " ".join(said), backing


# ---------- shapes said in either language ----------
#
# Each reads a question in English or in Russian (reading["russian"]) and says its sentence in that language.

MONTHS_FULL_RU = ru.MONTHS
HOME = re.compile(r"^Home in (.+), ((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}) to ((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4})$")
TAKEN = re.compile(r"(.+?) \(([\d,]+)\)(?:, |$)")
LISTENED = re.compile(r"(.+?) \(([\d,]+) (min|h)\)(?:, |$)")
SOURCE = {"calendar": ("my calendar", "моего календаря"), "my note": ("my notes", "моих заметок"), "Keep note": ("my notes", "моих заметок"),
          "diary": ("my diary", "моего дневника"), "Facebook post": ("my Facebook post", "моего поста в Facebook"),
          "Instagram post": ("my Instagram post", "моего поста в Instagram"), "chat": ("my chats", "моих чатов"), "X post": ("my X post", "моего поста в X")}


def month_said(number_, russian=False):
    """A month counted from year 0 in a sentence's words: "January 2024"; in Russian "январь 2024"."""
    return ru.month_label(number_) if russian else f"{MONTH_NAMES[number_ % 12]} {number_ // 12}"


def day_said(month, day, russian=False):
    """"March 13"; in Russian "13 марта"."""
    return f"{day} {ru.OF_MONTHS[month - 1]}" if russian else f"{MONTH_NAMES[month - 1]} {day}"


def day_of(reading):
    """Today as "YYYY-MM-DD", as the question was read."""
    return reading.get("day") or f"{reading['today'] // 12:04d}-{reading['today'] % 12 + 1:02d}-01"


def after_today(day, today):
    """True when a record is dated after today: a plan, not where my data ends ("2030" is after "2026-12-13")."""
    return day > today[:len(day)]


def data_end(found, today):
    """The last month any record up to today covers."""
    return max((months_of(record["day"])[1] for record in found if not after_today(record["day"], today)), default=None)


def end_day(found, today):
    """The last day my data has up to today, as "YYYY-MM-DD": the latest dated record or last message."""
    days = [record["day"] for record in found if len(record["day"]) == 10 and not after_today(record["day"], today)]
    for person in found:
        if person["kind"] == "person":
            said = PERSON.match(person["text"])
            found_ = said and re.fullmatch(r"(\w{3}) (\d+), (\d{4})", said.group(3))
            if found_:
                days.append(f"{found_.group(3)}-{SHORT.index(found_.group(1)) + 1:02d}-{int(found_.group(2)):02d}")
    return max(days, default=None)


def newest(found, reading):
    """The newest records, when that is all a question asks (ask.newest): where my data ends."""
    if not reading.get("newest"):
        return None
    day = end_day(found, day_of(reading))
    if not day:
        return None
    if reading.get("russian"):
        return f"Мои данные заканчиваются {ru.day_label(day)}: вот самое новое, что у меня есть.", []
    return f"My data ends on {when(day)}: these are the newest things I have.", []


# ---------- birthdays ----------

# Whose birthday a line of my life tells: one rule for Ask here and for Ask, a person's page and Today's Coming up on the
# phone (mobile/src/core/birthdays.ts). My calendar's "Anna's birthday" or "Anna's birthday party" («День рождения Маши»,
# «др Маши»); a note or post that wishes a named person ("Happy birthday, Mom.", «С днём рождения, мама!»); "Grandpa
# turned 90" when the one who turned is a person I talk to or a family word; my own greeting in a chat, "Happy birthday,
# Leo!" to Leo at once, "Happy birthday!" or "happy bday bro" when it comes on the same day in two years. Never a greeting
# somebody sent me, and my own birthday never guessed: only a line that says "my birthday" is mine, "My 34th birthday" and
# "Turned 34 today" too. A line without one of BIRTHDAY_WORDS, or the first words of my own, is passed over at once.

FAMILY = {}
for _canon, _words in (("Mom", "mom mum mommy mother мама мамочка мамуля мам мамы маме мамин"),
                       ("Dad", "dad daddy father папа папочка пап папы папе"),
                       ("Grandma", "grandma granny grandmother бабушка бабуля бабушки бабушке"),
                       ("Grandpa", "grandpa grandfather дедушка деда дедуля дедушки дедушке"),
                       ("Sister", "sis sister сестра сестрёнка сестренка сестры сестре"),
                       ("Brother", "bro brother брат брата брату")):
    for _word in _words.split():
        FAMILY[_word] = _canon
NOT_A_NAME = {"me", "to", "you", "everyone", "all", "guys", "dear", "my", "love", "darling", "friend", "friends", "мне", "тебя", "всех",
              "дорогой", "дорогая"}
BIRTHDAY_WORDS = ("birthday", "bday", "b-day", "hbd", "turned", "was born", "родил", "рожден", "юбиле", "др", "д.р", "д. р", "д/р", "днюх", "исполн", "🎂")
_LETTERS = r"[^\W\d_](?:[^\W\d_]|-)*"  # a word of letters and hyphens, as \p{L}[\p{L}-]* on the phone
_NAME = r"(" + _LETTERS + r"(?:\s+" + _LETTERS + r")?)"
_WHOLE_NAME = r"((?:[od]['’])?" + _LETTERS + r"\.?(?:\s+(?:[od]['’])?" + _LETTERS + r"\.?){0,2})"  # "Simon B.", "Mary Ann O'Neil"
NAMED_BIRTHDAY = re.compile(r"^\s*" + _WHOLE_NAME + r"['’]s\s+(?:birthday|bday)(?!\w)", re.IGNORECASE)
# my own, said as mine: "My birthday", "My 34th birthday", «Мой 34-й день рождения», «Моё 34-летие». Not a line about it on another
# day: "My birthday wish list", "My birthday is in two weeks". "Mom's 60th birthday" is Mom's.
_AGE_TH = (r"(?:\d{1,3}(?:st|nd|rd|th)|(?:six|eigh)teenth|(?:twen|thir|for|fif|six|seven|eigh|nine)tieth"
           r"|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[\s-][^\W\d_]+)")
MY_BIRTHDAY = re.compile(r"^\s*(?:(?:today\s+(?:is|was)\s+)?my\s+(?:" + _AGE_TH + r"\s+)?(?:birthday|bday)"
                         r"|(?:сегодня\s+)?(?:мой\s+(?:\d{1,3}(?:\s*-?\s*(?:ый|ой|ий|й))?\s+)?(?:день\s+рождения|др)|мо[её]\s+\d{1,3}\s*-?\s*летие))(?!\w)", re.IGNORECASE)
_DAYS_EN = r"(?:mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)"
ANOTHER_DAY = re.compile(r"\s+(?:(?:party|dinner|trip|cake|подарок|подарки)\s+)?(?:wish|list|gift|present|plan|idea|invit|menu|budget|to-?do|shopping|soon|next|last|coming"
                         r"|tomorrow|yesterday|will|(?:is|was)\s+(?:in|on|coming|next|last|soon|tomorrow|yesterday|" + _DAYS_EN + r"|\d)"
                         r"|in\s+(?:\d|an?\s|" + _DAYS_EN + r"|[^\W\d_]+\s+(?:days|weeks|months))|on\s+(?:the\s+)?(?:" + _DAYS_EN + r"|\d)"
                         r"|скоро|через|завтра|вчера|был\s+вчера|будет|\d|в\s+(?:понедельник|вторник|сред|четверг|пятниц|суббот|воскресень|январ|феврал|март|апрел"
                         r"|ма[ейя]|июн|июл|август|сентябр|октябр|ноябр|декабр)|план|список|идеи)", re.IGNORECASE)
# "My 40th", "My 30th!" with nothing else, in my calendar, a note or my diary: the ages people name that way
MY_ROUND = re.compile(r"^\s*my\s+(?:16th|18th|21st|[3-9]0th)\s*(?:$|[!.:]+(?!.*\b(?:run|race|marathon|parkrun|day|flight|book|country|concert|game|match)\b))", re.IGNORECASE)
# "Turned 34 today", "I'm 34 today", «Мне сегодня 34»
TURNED_TODAY = re.compile(r"^\s*(?:(?:i\s+|i['’]ve\s+)?(?:just\s+|finally\s+|officially\s+)?turned\s+\d{1,3}\s+today|i(?:['’]m|\s+am)\s+\d{2}\s+(?:years\s+old\s+)?today"
                          r"|(?:сегодня\s+мне|мне\s+сегодня)\s+(?:исполнилось\s+)?\d{1,3}(?=\s*(?:$|[^\s\w]|лет|год)))(?!\w)", re.IGNORECASE)
# the first words of such lines, for those with none of BIRTHDAY_WORDS
MY_FIRST_WORDS = re.compile(r"\s*(?:my \d|i(?:['’]m| am) \d|сегодня мне|мне сегодня|мо[её] \d)", re.IGNORECASE)
NAMED_BIRTHDAY_RU = re.compile(r"(?<!\w)(?:[Дд](?:ень|ня|нём|нем)\s+[Рр]ождения|[Дд][Рр])\s+(?:у\s+)?(" + _LETTERS + r")(?:\s+((?=[^\W\d_])" + _LETTERS + "))?")
# as a calendar titles it, with the name beside it: "Birthday: Leo Hart", «День рождения — Саша», "Leo Hart (birthday)", «Саша: др»
_TITLE = r"(?:birthday|b-?day|день\s+рождения|др)"
TITLED_BIRTHDAY = (re.compile(r"^[\W\d_]*" + _TITLE + r"\s*[:—–-]\s*" + _WHOLE_NAME + r"\s*(?:$|[(,])", re.IGNORECASE),
                   re.compile(r"^[\W\d_]*" + _WHOLE_NAME + r"\s*(?:[:—–,]|\s-|\()\s*" + _TITLE + r"\)?[\W\d_]*$", re.IGNORECASE))
# the other ways a calendar writes it: «Д.р. Насти», «д/р», «Днюха Насти». «Юбилей Насти» counts for someone I know, not for a theater
SHORT_FOR_BIRTHDAY = re.compile(r"(?<![^\W\d_])(?:д\.\s?р\.?|д/р\.?|днюх[аи])(?![^\W\d_])", re.IGNORECASE)
JUBILEE = re.compile(r"^[\W\d_]*юбилей\s+(?:у\s+)?(" + _LETTERS + r")(?:\s+(" + _LETTERS + r"))?[\W\d_]*$", re.IGNORECASE)
# the name first, with nothing between: «Настя ДР», «у Насти день рождения», «Настин день рождения», "Leo Hart birthday"; or a cake and a name
NAME_FIRST = re.compile(r"^[\W\d_]*(?:у\s+)?" + _WHOLE_NAME + r"\s+" + _TITLE + r"[\W\d_]*$", re.IGNORECASE)
CAKE = re.compile(r"^\s*(?:🎂\s*" + _WHOLE_NAME + r"|" + _WHOLE_NAME + r"\s*🎂)\s*$", re.IGNORECASE)
TURNED = re.compile(r"^\s*" + _NAME + r"\s+turned\s+\d+(?!\w)", re.IGNORECASE)
TURNED_RU = re.compile(r"^\s*(" + _LETTERS + r")\s+исполнил(?:ось|ся|ась)\s+\d+", re.IGNORECASE)
NTH = re.compile(r"^\s*" + _NAME + r"['’]s\s+\d+(?:st|nd|rd|th)(?!\w)", re.IGNORECASE)
_WISH = r"(?:happy\s+(?:birthday|b-?day)|hbd|(?:поздравляю\s+(?:(?:тебя|вас)\s+)?)?с\s+(?:дн[её]м\s+рождения|др|днюхой))(?!\w)"
GREETING = re.compile(r"^\s*" + _WISH + r"(?:,?\s+(to\s+)?(?:my\s+)?(" + _LETTERS + "))?", re.IGNORECASE)
GREETING_ANYWHERE = re.compile(r"(?:^|[.!?\n]\s*)(" + _WISH + r"[^.!?\n]*)", re.IGNORECASE)
# in a chat a comma, an emoji or a hello may stand before it too: "Leo, happy birthday!!", "omg happy bday". Never a quotation mark
GREETING_IN_CHAT = re.compile(r"(?:^|[^\w\s\"'“”‘’«»]\s*|(?<!\w)(?:hey+|hi+|hello|omg|yo|wow|aw+|привет|ура|эй|ой|ну)\s+)(" + _WISH + r"[^.!?\n]*)", re.IGNORECASE)
# what I call the one I greet instead of their name, and how such a sentence goes on: "happy bday bro", "happy birthday and have fun"
SWEET = set("""you u ya dear love darling friend buddy bud pal bro bruh brother sis sister girl girlie man dude mate babe baby bae honey hon hun sweetie
sweetheart beautiful gorgeous handsome queen king cutie boss legend champ old young bestie lady sir sunshine angel princess sweet from and hope have
wish wishing enjoy again
тебя тебе вас дорогой дорогая солнышко солнце любимый любимая милый милая родной родная дружище друг подруга подружка зайка зайчик котик красотка
красавица красавчик бро брат братан братишка сестра сестрёнка сестренка малыш малышка чувак старик старина всего желаю пусть и от""".split())
BIRTHDAY_KINDS = ("calendar", "my note", "Keep note", "diary") + POSTS


def family(word):
    """The family word a word is, or None: "mom" and «маме» are "Mom"."""
    folded = word.casefold()
    return FAMILY.get(folded.replace("ё", "е")) or FAMILY.get(folded)


def capitalized(name):
    """A name as a line writes it: each word starts with a capital letter. "toString" and "__proto__" are not names."""
    return all(word[:1].isupper() for word in name.split())


def greeted(text):
    """Who a greeting is for, when the words say it: (name, bare). "Happy birthday, Mom." is Mom; a bare "Happy
    birthday!!" is (None, True); "Happy birthday to me" is None."""
    lines = [found.group(1) for found in GREETING_ANYWHERE.finditer(text)]
    if not lines:
        return None
    bare = False
    for line in lines:
        found = GREETING.match(line)
        if not found:
            continue
        word = found.group(2)
        if not word:
            bare = True
            continue
        if family(word):
            return family(word), False
        if word.casefold() in NOT_A_NAME:
            return None
        if capitalized(word):
            return word, False
    return (None, True) if bare else None


def my_words_in(record):
    """My own words in a chat line, a reply or what I wrote first, and to whom: (person, words); None for what they wrote."""
    reply = CHAT.match(record["text"])
    if reply:
        return reply.group(1), reply.group(3)
    alone = ALONE.match(record["text"])
    if not alone or not alone.group(1):
        return None
    return alone.group(2) + (" (group)" if alone.group(1) == "in" else ""), alone.group(5)


def calls(word, person):
    """Whether a word is this person's first name, or how it is cut short: "Leo", "Dan" and "Daniel Ross"."""
    low, first = word.casefold(), (person.casefold().split() or [""])[0]
    return first == low or len(low) > 2 and first.startswith(low)


def wished(text, person, known):
    """Whom my own greeting in a chat is for, as (who, how), or None. To one person it is for them, whatever I call them;
    with their name in it once is enough, else who is None and it counts when it comes back (birthdays_in). "Happy birthday,
    Grandpa!" is Grandpa's and "Happy birthday to Anna!" is Anna's, whoever I wrote it to. In a group only someone I talk to
    or a family word counts."""
    alone = bool(re.search(r"[^\W\d_]", person)) and is_person(person)
    bare = False
    for line in GREETING_IN_CHAT.finditer(text):
        found = GREETING.match(line.group(1))
        if not found:
            continue
        to, word = found.group(1), found.group(2)
        low = (word or "").casefold()
        if not word or (low in ("you", "the", "this") if to else low in SWEET):
            bare = bare or alone
            continue
        if alone and not to and calls(word, person):
            return person, "wished"
        if family(word):
            return family(word), "wished"
        if low in NOT_A_NAME:
            return None
        if not capitalized(word):
            continue
        if alone and not to:
            bare = True  # a pet name
        elif known(word):
            return word, "wished"
    return (None, "wished") if bare else None


def greetings(chats):
    """My own lines in chats that may greet someone, as [(record, person, my words)]."""
    out = []
    for record in chats:
        text = record["text"].lower()
        mine = my_words_in(record) if any(word in text for word in BIRTHDAY_WORDS) else None
        if mine and len(record["day"]) == 10 and any(word in mine[1].lower() for word in BIRTHDAY_WORDS):
            out.append((record, *mine))
    return out


# "I was born", "Today I turned 34", «Мне исполнилось 34»: my own day.
MY_DAY = re.compile(r"\s*(?:(?:i|today i|я)\s+(?:turned\s+\d+|(?:was\s+born|родил(?:ась|ся))(?=\s*(?:$|[^\w\s]|\d|(?:today|tonight|here|on|at|in|this|exactly|сегодня|в|во|на|здесь|ровно)(?!\w))))|мне\s+исполнилось\s+\d+)(?!\w)", re.I)


def maybe_birthday(text):
    """True when the line has one of the words a birthday needs, or begins as my own does: the cheap test before any pattern."""
    low = text.lower()
    return any(word in low for word in BIRTHDAY_WORDS) or MY_FIRST_WORDS.match(text) is not None


# Men's names as «день рождения Антона» has them. A name that is also a woman's there («Александра», «Валерия») stays as written.
OF_MEN = set("""антона ивана романа степана артёма артема максима олега виктора владимира михаила дениса руслана тимура егора марка глеба бориса кирилла даниила
данила константина вадима богдана фёдора федора эдуарда станислава ярослава вячеслава владислава святослава ростислава мстислава германа арсена
рустама альберта роберта артура игната семёна семена родиона филиппа захара макара назара платона давида леонида всеволода мурата мурада марата
ильдара азата айдара эльдара мирона демьяна лукьяна трофима ефима клима савелия николая сергея андрея алексея матвея тимофея дмитрия юрия виталия
анатолия василия григория геннадия аркадия георгия игоря лазаря""".split())
OF_OTHERS = {"петра": "Пётр", "павла": "Павел", "льва": "Лев", "любови": "Любовь"}
AS_WRITTEN = set("софи мари наоми лили генри энди анри мэри бэтси али рави нури кэти джули".split())  # names that never change


def nominative(name):
    """Whose birthday «День рождения Кати» is: «Катя». «День рождения Катя» stays as it is."""
    low = name.lower()
    if low in AS_WRITTEN:
        return name
    if low in OF_OTHERS:
        return OF_OTHERS[low]
    if low in OF_MEN:
        return name[:-1] + ("й" if low[-2:] in ("ея", "ёя", "ая", "ия") else "ь" if low[-1] == "я" else "")
    if len(low) < 3:
        return name
    if low[-1] == "ы" or (low[-1] == "и" and low[-2] in "кгхшжчщ"):
        return name[:-1] + "а"
    return name[:-1] + "я" if low[-1] == "и" else name


def last_names(written):
    """What a last name in «День рождения Саши Заречнова» may be by itself: Заречнов, Заречнова, as it is written."""
    ends = (("а", ""), ("ой", "а"), ("ой", "ая"), ("ого", "ий"), ("я", "ь"))
    return [written] + [written.removesuffix(old) + new if written.endswith(old) else written for old, new in ends] + [nominative(written)]


def title_name(said, known):
    """Who a name in a title is, when I know them: «Настя», «Насти», «Насти Лисицыной», «Настин»."""
    first, *rest = said.split()
    relation = family(said) or (None if rest else family(first))
    if relation:
        return relation
    if not capitalized(said):
        return None
    if known(said):
        return said
    own = re.match(r"([^\W\d_]{2,})ин$", first)  # «Настин» is Настя's, «Машин» is Маша's
    firsts = [own.group(1) + "я", own.group(1) + "а"] if own and not rest else [nominative(first)]
    names = [f"{one} {last}" for one in firsts for last in last_names(" ".join(rest))] if rest else firsts
    return next(filter(known, names), None)


def birthday_in(record, known):
    """Whose birthday one line tells, as (who, how), or None. `known(name)` says whether a name is a person I talk to:
    "X turned 90" is a birthday only for them or a family word. how is "named", "wished", "turned" or "mine"."""
    text = record["text"]
    if record["kind"] not in BIRTHDAY_KINDS or len(record["day"]) != 10 or not maybe_birthday(text):
        return None
    titled_kind = trust(record["kind"]) == 0
    if titled_kind:
        text = SHORT_FOR_BIRTHDAY.sub("ДР", text)
    mine = MY_BIRTHDAY.match(text)
    if mine:
        return None if ANOTHER_DAY.match(text[mine.end():]) else ("me", "mine")
    if trust(record["kind"]) == 0 and MY_ROUND.match(text):
        return "me", "mine"
    if TURNED_TODAY.match(text):
        return "me", "turned"
    named = NAMED_BIRTHDAY.match(text)
    if named:
        name = " ".join(named.group(1).split())
        if family(name):
            return family(name), "named"
        if capitalized(name):
            return name, "named"
    for pattern in TITLED_BIRTHDAY if titled_kind else ():
        titled = pattern.match(text)
        if titled:
            name = " ".join(titled.group(1).split())
            if family(name):
                return family(name), "named"
            if capitalized(name) and known(name):
                return name, "named"
    if titled_kind:
        first, cake, jubilee = NAME_FIRST.match(text), CAKE.match(text), JUBILEE.match(text)
        said = (first.group(1) if first else cake.group(1) or cake.group(2) if cake
                else " ".join(filter(None, [jubilee.group(1), jubilee.group(2) if jubilee.group(2) and jubilee.group(2)[0].isupper() else None])) if jubilee else None)
        who = title_name(said, known) if said else None
        if who:
            return who, "named"
    if MY_DAY.match(text):
        return "me", "turned"
    said = NAMED_BIRTHDAY_RU.search(text)
    if said:
        if family(said.group(1)):
            return family(said.group(1)), "named"
        if capitalized(said.group(1)):
            first, last = nominative(said.group(1)), said.group(2)
            # «День рождения Саши Заречнова»: of several Sashas, the one with that last name
            whole = [f"{first} {one}" for one in last_names(last)] if last and last[0].isupper() else []
            return next(filter(known, whole), first), "named"
    to = greeted(text)
    if to and to[0]:
        return to[0], "wished"
    for pattern in (TURNED, NTH, TURNED_RU):
        said = pattern.match(text)
        if said:
            name = " ".join(said.group(1).split())
            if family(name):
                return family(name), "turned"
            if capitalized(name) and known(name):
                return name, "turned"
    return None


def trust(kind):
    """How much a kind of line is trusted for a birthday: my calendar and notes most, then a post, then a chat."""
    return 0 if kind in ("calendar", "my note", "Keep note", "diary") else 2 if kind == "chat" else 1


def by_trust(each):
    """The order birthdays of one person are trusted in: the more trusted kind first, then the newer line."""
    return trust(each["record"]["kind"]), tuple(-ord(c) for c in each["record"]["day"])


_BIRTHDAYS = {}  # id of a list of records → (the list, its length, its birthdays): read once per list


def birthdays(found, chats=()):
    """The birthdays my calendar, notes, posts and my own greetings in chats tell, as [{"who", "month", "day", "record",
    "how"}], by birthday_in and wished. "who" is "me" for my own."""
    had = _BIRTHDAYS.get(id(found))
    if had and had[0] is found and had[1] == len(found):
        return had[2]
    names = set()
    for person in people(found):
        if is_person(person["name"]):
            names.add(person["name"].casefold())
            names.add(person["name"].split(" ")[0].casefold())
    out = []

    def add(who, how, record):
        out.append({"who": who, "how": how, "month": int(record["day"][5:7]), "day": int(record["day"][8:10]), "record": record})

    for record in found:
        told = birthday_in(record, lambda name: name.casefold() in names)
        if told:
            add(told[0], told[1], record)
    bare = {}  # person and day of the year → the years I greeted them with no name in it
    for record, person, words in greetings(chats):
        told = wished(words, person, lambda name: name.casefold() in names)
        if told and told[0]:
            add(told[0], told[1], record)
        elif told:
            years = bare.setdefault((person, record["day"][5:]), set())
            years.add(record["day"][:4])
            if len(years) == 2:
                add(person, told[1], record)
    _BIRTHDAYS.clear()
    _BIRTHDAYS[id(found)] = (found, len(found), out)
    return out


def who_is(who):
    """The names a birthday's "who" may stand for: itself and, for a short or family word, its full names ("мама" is
    "Mom")."""
    names = {who.casefold()}
    for shorts, fulls in ru.NAMES:
        if any(ru.fold(short.rstrip("*")) == ru.fold(who) for short in shorts):
            names.update(full.rstrip("*").casefold() for full in fulls)
    return names


def whole_names(found):
    """First names in my chats that only one person has, with that person's whole name: "anna" → "anna berg"."""
    out, twice = {}, set()
    for person in people(found):
        if is_person(person["name"]):
            first = person["name"].split(" ")[0].casefold()
            if first in out:
                twice.add(first)
            out[first] = person["name"].casefold()
    return {first: name for first, name in out.items() if first not in twice}


def wished_once(chats, name):
    """The day I wished someone a happy birthday just once, or on another day each time: maybe their birthday. The newest."""
    theirs = [(record, person) for record, person, words in greetings(chats)
              if (person == name or person.split(" ")[0].casefold() == name.casefold()) and wished(words, person, lambda _: False) == (None, "wished")]
    return max(theirs, key=lambda one: one[0]["day"], default=None)


def birthday_of(found, name, chats=()):
    """The birthdays told of a person, the calendar's first. ё and е are one letter here: «Лёва» and «Лева» are the same boy."""
    own = ru.without_whose(name)  # «Катя мама Лёвы» isn't my mom
    words_ = {ru.fold(word) for word in WORD.findall(name if own is None else own)}
    words_.add(ru.fold(name))
    full = {ru.fold(one) for word in words_ for one in who_is(word)}  # «Мама» of my chats is the "Mom" my calendar's «День рождения мамы» is read as
    mine = [each for each in birthdays(found, chats)
            if (name == "me" and each["who"] == "me") or (name != "me" and each["who"] != "me" and (ru.fold(each["who"]) in full or {ru.fold(one) for one in who_is(each["who"])} & words_))]
    return sorted(mine, key=by_trust)


def who_said(who):
    """A family word's name in an English sentence: "Sister" is "my sister"; any other name as it is."""
    return f"my {who.lower()}" if who in ("Sister", "Brother", "Daughter", "Son", "Wife", "Husband", "Granddaughter", "Grandson", "Niece", "Nephew",
                                      "Cousin", "Partner", "Boyfriend", "Girlfriend") else who


NOBODY = {"who", "whose", "what", "it", "that", "this", "today", "everyone", "everybody", "someone", "somebody", "one"}
ASKED_BIRTHDAY = re.compile(r"(?<!\w)(" + _LETTERS + r")['’]s\s+(?:birthday|bday)(?!\w)")


def asked_about(reading):
    """Whose birthday a question asks about when it names nobody in my chats: a family word ("grandma", «бабушки») or a
    name before "'s birthday" ("Pixel's birthday"); None when it names none."""
    asked = reading.get("asked") or reading["text"]
    for word in WORD.findall(asked):
        if family(word):
            return family(word)
    said = ASKED_BIRTHDAY.search(asked)
    return capital(said.group(1)) if said and said.group(1) not in NOBODY else None


def only_there(found, reading):
    """Someone who is in my calendar and not in my chats: «когда день рождения Антона», with «День рождения Антона» there."""
    said = re.search(r"рождения\s+(?:у\s+)?(" + _LETTERS + r")|(?<!\w)у\s+(" + _LETTERS + r")\s+(?:(?:скоро|будет)\s+)?день\s+рождения", reading.get("asked") or reading["text"], re.IGNORECASE)
    who = ru.fold(nominative(capital(said.group(1) or said.group(2)))) if said else None
    return next((each["who"] for each in birthdays(found, reading.get("chats") or ()) if ru.fold(each["who"]) == who), None) if who else None


def month_named(asked, russian):
    """The month of the year a question names, whatever year: 2 for March; None when it names none."""
    said = (MONTH_ASKED_RU if russian else MONTH_ASKED_EN).search(asked)
    if not said:
        return None
    if russian:
        return next(n for n, start in enumerate(MONTH_STARTS_RU) if said.group(1).startswith(start))
    return [name.lower() for name in MONTH_NAMES].index(said.group(1))


BIRTHDAY_FILLER = set("""whose who has have born coming come comes next upcoming soon ahead up this week weekend month today tomorrow birthday
birthdays january february march april may june july august september october november december""".split())
BIRTHDAY_FILLER_RU = ("чьи", "чей", "чья", "кто", "кого", "есть", "день", "дня", "дни", "дней", "рожд", "родил", "следующ", "ближайш", "эт", "текущ",
                      "недел", "месяц", "скоро", "впереди", "будет", "будут", "сегодня", "завтра", "выходн")


def birthday(found, reading):
    """When someone's birthday is, from my calendar, notes or posts, whose birthdays come next, and whose are in a month:
    "whose birthday is in March?", "any birthdays next month?"."""
    text, russian = reading["text"], reading.get("russian")
    if not (re.search(r"\bbirthdays?\b|\bwho\s+(?:was|were|is)\s+born\b", text) or re.search(B + r"(?:день|дня|дне|дни|дней)\s+рождени|" + B + r"кто\s+родил", text)):
        return None
    if len(reading["people"]) > 1:
        return None
    mine = re.search(r"\bmy\s+birthday\b|\bwas\s+i\s+born\b", text) or re.search(B + r"(?:мой\s+день\s+рождени|у\s+меня\s+день\s+рождени|я\s+родил)", text)
    coming = re.search(r"\b(?:coming|next|upcoming|soon|ahead)\b", text) or re.search(B + r"(?:скоро|ближайш|следующ|впереди|будет)", text)
    asked_when = re.search(r"\bwhen\b|\bwhat\s+(?:day|date)\b|\bwhich\s+day\b", text) or re.search(B + r"(?:когда|какого\s+числа)", text)
    in_law = re.search(r"(?<!\w)((?:mother|father|sister|brother|son|daughter|mom|dad)[- ]in[- ]law)", reading.get("asked") or text)
    if in_law:
        whose = in_law.group(1).replace(" ", "-").replace("mom-", "mother-").replace("dad-", "father-")
        if any(record["kind"] in BIRTHDAY_KINDS and len(record["day"]) == 10 and whose in record["text"].casefold().replace(" ", "-")
               and maybe_birthday(record["text"]) for record in found):
            return None
        return f"My {whose}'s birthday isn't in my data.", [], True
    name = reading["people"][0] if reading["people"] else "me" if mine else asked_about(reading) or (only_there(found, reading) if russian else None)
    # "annas birthday" asks when it is
    bare = not (leftover_ru(reading, ("день", "дня", "рожден"), [name]) if russian else leftover(reading, {"birthday", "birthdays", "bday"}, [name])) \
        if name and not reading["times"] and not reading["vague"] else False
    bare = bare and not re.search(r"\b(?:what|how|where|who|which|did|do|was|were|had)\b|(?<!\w)(?:что|как|где|кто|чем|какой)(?!\w)", text)
    if name and (asked_when or bare):
        told = birthday_of(found, name, reading.get("chats") or ())
        if not told:
            if name == "me":
                return ("Моего дня рождения нет в моих данных." if russian else "My own birthday isn't in my data."), [], True
            maybe = wished_once(reading.get("chats") or (), name)
            if maybe:
                record, person = maybe
                month, day, year = int(record["day"][5:7]), int(record["day"][8:10]), record["day"][:4]
                return (f"Может быть, {day_said(month, day, True)}: в этот день в {year} году в чате «{person}» есть моё поздравление." if russian
                        else f"Maybe on {day_said(month, day)}: I wished {person} a happy birthday that day in {year}."), [record]
            return (((f"Дня рождения {ru.person_ru(name, 1)} нет в моих данных." if ru.declines(name) else f"{name}: дня рождения нет в моих данных.") if russian else f"{capital(who_said(name))}'s birthday isn't in my data."), [], True)
        first = told[0]
        where = SOURCE.get(first["record"]["kind"], ("my records", "моих записей"))
        if name == "me":
            said = (f"Мой день рождения {day_said(first['month'], first['day'], True)}, это из {where[1]}." if russian
                    else f"My birthday is on {day_said(first['month'], first['day'])}, from {where[0]}.")
            return said, [first["record"]]
        elif russian:
            whose = f"У {ru.person_ru(name, 1)}" if ru.declines(name) else f"{name}:"
            said = f"{whose} день рождения {day_said(first['month'], first['day'], True)}, это из {where[1]}."
        else:
            said = f"{capital(who_said(first['who']))}'s birthday is on {day_said(first['month'], first['day'])}, from {where[0]}."
        return said, [each["record"] for each in told]
    asked = reading.get("asked") or text
    after = re.search(r"\bnext\s+month\b", asked) or re.search(B + r"следующ\w*\s+месяц", asked)
    month = None if name else month_named(asked, russian)
    if month is None and not name and (after or re.search(r"\bthis\s+month\b", asked) or re.search(B + r"(?:этом|текущем)\s+месяц", asked)):
        month = (reading["today"] + (1 if after else 0)) % 12
    near = not name and (re.search(r"\b(?:this|next)\s+week(?:end)?\b|\b(?:today|tomorrow)\b", asked)
                         or re.search(B + r"(?:сегодня|завтра|(?:эт|следующ)\w+\s+(?:недел|выходн))", asked))
    if reading["people"] or mine or not (coming or month is not None or near):
        return None
    if (month is not None or near) and leftover_ru(reading, BIRTHDAY_FILLER_RU) if russian else leftover(reading, BIRTHDAY_FILLER):
        return None
    day = reading.get("day") or f"{reading['today'] // 12:04d}-{reading['today'] % 12 + 1:02d}-01"
    now = (int(day[5:7]), int(day[8:10]))
    each_one, full = {}, whole_names(found)
    for told in birthdays(found, reading.get("chats") or ()):
        if told["who"] != "me":
            key = full.get(told["who"].casefold()) or sorted(who_is(told["who"]))[0]  # "Anna" of my calendar is Anna Berg of my chats
            if key not in each_one or by_trust(told) < by_trust(each_one[key]):
                each_one[key] = told
    if not each_one:
        return None
    every = sorted(each_one.values(), key=lambda told: ((told["month"], told["day"]) < now, told["month"], told["day"]))

    def listed(some):
        if not russian:
            return in_words([f"{capital(who_said(told['who']))}'s on {day_said(told['month'], told['day'])}" for told in some])
        # a name whose cases aren't known makes the whole list plain names: «мама 9 мая и Лена 3 июня»
        at = (lambda who: f"у {ru.person_ru(who, 1)}") if all(ru.declines(told["who"]) for told in some) else ru.person_ru
        return ru.in_words([f"{at(told['who'])} {day_said(told['month'], told['day'], True)}" for told in some])

    if month is not None:
        those = sorted((told for told in every if told["month"] == month + 1), key=lambda told: told["day"])
        at = f"в {ru.IN_MONTHS[month]}" if russian else f"in {MONTH_NAMES[month]}"
        if not those:
            return (f"{capital(at)} дней рождения нет. Ближайший: {listed(every[:1])}." if russian
                    else f"No birthday comes up {at}. The next one is {listed(every[:1])}."), [every[0]["record"]]
        several = len(those) > 1
        return (f"{'Дни' if several else 'День'} рождения {at}: {listed(those)}." if russian
                else f"The {'birthdays' if several else 'birthday'} {at} {'are' if several else 'is'} {listed(those)}."), [told["record"] for told in those]
    order = every[:3]
    several = len(order) > 1
    return (f"{'Ближайшие дни рождения' if several else 'Ближайший день рождения'}: {listed(order)}." if russian
            else f"The next {'birthdays are' if several else 'birthday is'} {listed(order)}."), [told["record"] for told in order]


def where_from(found, reading):
    """Where someone is from, or was born: my records never say, and the answer says so instead of showing counts."""
    text, russian = reading["text"], reading.get("russian")
    asked = re.search(r"\bwhere\b.*\b(?:from|born)\b", text) or re.search(B + r"(?:откуда|где\s+(?:\w+\s+)?родил)", text)
    if not asked or len(reading["people"]) != 1:
        return None
    if leftover(reading, {"born", "come", "comes", "grew", "originally", "from"}, reading["people"]) and not russian:
        return None
    name = reading["people"][0]
    if russian:
        return f"В моих данных нет, откуда {ru.person_ru(name)}.", [], True
    return f"My data doesn't say where {name} is from.", [], True


# ---------- people I lost touch with ----------

def lost_touch(found, reading):
    """The people whose last message is oldest: who I haven't written with for longest. Group chats are left out, and
    the sentence says so when one would have been named."""
    text, russian = reading["text"], reading.get("russian")
    if russian:
        if not re.search(B + r"(?:давно\s+не|потерял\w*\s+связь|перестал\w*\s+(?:общ|перепис|писа))", text) or not re.search(B + r"(?:кто|кем|кому|кого)(?!\w)", text):
            return None
    elif not re.search(r"\bwho(?:m)?\b", text) or not re.search(
            r"\b(?:haven['’]?t|have\s+not|hasn['’]?t|not)\b.*\b(?:while|long|lately|recently)\b|\blos[et]\s+touch\b|\bout\s+of\s+touch\b|\bdrift\w*\s+apart\b"
            r"|\bstopp?e?d?\s+(?:talking|texting|writing)\b", text):
        return None
    if reading["people"] or reading["times"]:
        return None
    everyone = [person for person in people(found) if person["last"] is not None]
    if not everyone:
        return None
    end = max(person["last"] for person in everyone)  # where my chats end: photos and notes go on without them
    order = sorted(everyone, key=lambda person: (person["last"], person["name"]))
    stale = [person for person in order if is_person(person["name"]) and person["last"] < end - 2][:3]
    groups_out = any(not is_person(person["name"]) and person["last"] < end - 2 for person in order)
    backing = [person["record"] for person in order if is_person(person["name"])]
    if not stale:
        said = ("Со всеми из моих чатов я переписывалась в последние три месяца, которые есть в чатах." if reading.get("gender") == "f" else
                "Со всеми из моих чатов есть переписка за последние три месяца, которые есть в чатах.") if russian else \
            "I wrote with everyone in my chats in the last three months they cover."
        return said, backing
    last = lambda person: PERSON.match(person["record"]["text"]).group(3)  # noqa: E731
    if russian:
        with_whom = all(ru.declines(person["name"]) for person in stale)
        said = f"Дольше всего у меня нет переписки с {ru.person_ru(stale[0]['name'], 2)}: последнее сообщение {ru.date(last(stale[0]))}." if with_whom \
            else f"Дольше всего нет переписки: {ru.person_ru(stale[0]['name'])}, последнее сообщение {ru.date(last(stale[0]))}."
        if len(stale) > 1:
            said += " Дальше " + ru.in_words([f"{ru.person_ru(person['name'], 2 if with_whom else 0)} ({ru.date(last(person))})" for person in stale[1:]]) + "."
        if groups_out:
            said += " Групповые чаты не учитываются."
    else:
        said = f"I haven't written with {stale[0]['name']} since {last(stale[0])}"
        said += "".join(f", or with {person['name']} since {last(person)}" for person in stale[1:]) + "."
        if groups_out:
            said += " Group chats are left out."
    return said, [person["record"] for person in stale]


# ---------- homes ----------

def homes(found, reading):
    """Where I lived, from the homes worked out from my photos (or told in my_homes.csv): overall or in a time."""
    text, russian = reading["text"], reading.get("russian")
    # "when did I live in Berlin?", "since what year do I live there": the home that is named, and nothing when it never was one
    when_there = re.search(B + r"(?:когда|с\s+какого\s+(?:года|времени|месяца)|с\s+каких\s+пор|в\s+как(?:ом\s+году|их\s+годах|ие\s+годы))\s+(?:\w+\s+)?(?:я|мы)\s+(?:\w+\s+)?(?:жил[аи]?|живу|жив[её]м)\s+(?:во?|на)(?!\w)" if russian else
                           r"\b(?:when|since\s+what\s+year|(?:what|which)\s+(?:years?|months?))\s+(?:did|do|have|was|were|am|are)\s+(?:i|we)\s+(?:\w+\s+)?(?:live|lived|living)\s+in\b", text)
    if when_there:
        pass  # read below, for one place
    elif russian:
        if not re.search(B + r"где\s+(?:\w+\s+){0,2}(?:жил|живу|живет|дом)", text):
            return None
    elif not re.search(r"\bwhere\b|\b(?:what|which)\s+(?:city|town)\b", text) or not re.search(r"\b(?:live|lived|living|home|homes)\b", text):
        return None
    if reading["people"] or reading["vague"] or len(reading["times"]) > 1:
        return None
    runs = []
    for record in found:
        said = record["kind"] == "home" and HOME.match(record["text"])
        if said:
            runs.append((said.group(1), month_from(said.group(2)), month_from(said.group(3)), record))
    if when_there:
        asked = ru.plain(text)
        runs = [run for run in runs if ru.plain(run[0].casefold()) in asked
                or (russian and any(ru.plain((ru.place_in(name) or name).casefold()) in asked for name in ru.town_spellings(run[0])))]
    if not runs:
        return None
    end = data_end(found, day_of(reading))
    time = reading["times"][0] if reading["times"] else None
    if time:
        runs = [run for run in runs if run[1] <= time[2] and run[2] >= time[1]]
        if not runs:
            return None
        places = in_words(list(dict.fromkeys(run[0] for run in runs)))
        if russian:
            where = ru.in_words([ru.place_in(run[0]) or f"в {run[0]}" for run in runs])
            verb = past(reading, "я жила", "я жил")
            return opening(time, f"{verb} {where}." if verb else f"мой дом был {where}."), [run[3] for run in runs]
        return f"{capital(during(time[0]))} I lived in {places}.", [run[3] for run in runs]
    # "Where do I live?" asks for one home, the one I have now; "Where have I lived?" for all of them
    if not when_there and (re.search(B + r"живу", text) if russian else re.search(r"\bdo\s+(?:i|we)\s+live\b", text)):
        runs = runs[-1:]
    stale = end < reading["today"] - 1  # "since" reads as "to now": only when my data reaches the month before this one
    parts_ = []
    for place, first, last, _ in runs:
        if russian:
            where = ru.place_in(place) or f"в {place}"
            parts_.append(f"с {ru.OF_MONTHS[first % 12]} {first // 12} года я живу {where}" if last >= end and not stale else
                          f"{ru.during(first, last)} мой дом был {where}" + ("; на этом мои данные заканчиваются" if last >= end else ""))
        elif last >= end and stale:
            parts_.append(f"in {place} from {month_said(first)} to {month_said(last)}, where my data ends")
        else:
            parts_.append(f"in {place} since {month_said(first)}" if last >= end else f"in {place} from {month_said(first)} to {month_said(last)}")
    if russian:
        return capital("; ".join(parts_)) + ".", [run[3] for run in runs]
    current = runs[-1][2] >= end
    if len(parts_) == 1 and current and stale:
        place, first, last, record = runs[0]
        return f"From {month_said(first)} to {month_said(last)}, where my data ends, I lived in {place}.", [record]
    if len(parts_) == 1:
        return (f"I've lived {parts_[0]}." if current and not stale else f"I lived {parts_[0]}."), [runs[0][3]]
    return f"I lived {', then '.join(parts_)}.", [run[3] for run in reversed(runs)]


# ---------- how someone is ----------

HOW_IS = re.compile(r"^\s*how(?:['’]?s|\s+is|\s+are|\s+was)\b")
HOW_IS_RU = re.compile(r"(?<!\w)как\s+(?:дела|поживает|себя\s+чувствует|там|сейчас|у)(?!\w)")
HOW_IS_WORDS = {"how", "is", "s", "are", "doing", "now", "lately", "these", "days", "today", "going", "feeling", "my"}
HOW_IS_WORDS_RU = ("как", "дела", "поживает", "чувству", "себя", "там", "сейчас", "у", "мо")


def accusative_ru(name):
    """A name after «про»: «маму», «дедушку»; any other name as it is written."""
    said = ru.person_ru(name)
    return said[:-1] + "у" if said != name and said.endswith("а") else ru.person_ru(name, 1) if said != name else name


def how_is(found, reading):
    """"How is Grandpa doing?": the newest things I have about them, newest first: our last messages, then the last note
    or post of mine that names them, and when the last one is from. My data can't know how anyone is today."""
    text, russian = reading["text"], reading.get("russian")
    if len(reading["people"]) != 1 or reading["times"] or not (HOW_IS_RU if russian else HOW_IS).search(text):
        return None
    name = reading["people"][0]
    if (leftover_ru(reading, HOW_IS_WORDS_RU, [name]) if russian else leftover(reading, HOW_IS_WORDS, [name])):
        return None
    person = next((person for person in people(found) if person["name"] == name), None)
    if person is None:
        return None
    last_message = PERSON.match(person["record"]["text"]).group(3)
    chats = sorted((record for record in reading.get("chats") or () if record["text"].startswith(name + ": ")),
                   key=lambda record: record["day"], reverse=True)[:2]
    words_ = {word.casefold() for word in WORD.findall(name)} | {form for form in ru.FAMILY_RU.get(name.casefold(), ())}
    if name.casefold() in ru.FAMILY_RU:
        words_.add(accusative_ru(name))
    mine = [record for record in found if record["kind"] in MY_WORDS and len(record["day"]) >= 7
            and words_ & {word.casefold() for word in WORD.findall(record["text"])}]
    note = max(mine, key=lambda record: record["day"], default=None)
    records = chats + ([note] if note else []) + [person["record"]]
    if russian:
        how = f"Как сейчас дела у {ru.person_ru(name, 1)}, отсюда не видно." if ru.declines(name) else f"{name}: как сейчас дела, отсюда не видно."
        said = f"{how} Самое новое: наше последнее сообщение {ru.date(last_message)}"
        if note:
            what = "моя последняя заметка" if note["kind"] in ("my note", "Keep note") else "мой последний пост" if note["kind"] in POSTS else "моя последняя запись"
            said += f" и {what}{' про ' + accusative_ru(name) if ru.declines(name) else ''} от {ru.date(when(note['day']))}"
        return said + ".", records
    said = f"I can't know how {name} is today. The newest I have is our last message, on {last_message}"
    if note:
        what = "note" if note["kind"] in ("my note", "Keep note") else "post" if note["kind"] in POSTS else "diary line" if note["kind"] == "diary" else "words"
        said += f", and my last {what} about {name}, from {when(note['day'])}"
    return said + ".", records


# ---------- why I moved ----------

MY_WORDS = ("my note", "Keep note", "diary", "Instagram story", "comment") + POSTS  # lines in my own words
WHY_ASKED = r"\b(?:why|how\s+come|what\s+made\s+me)\b"
WHY_ASKED_RU = r"(?<!\w)(?:почему|зачем|отчего)"
MOVED = r"\b(?:move|moved|moving|relocat\w*)\b"
MOVED_RU = r"(?<!\w)(?:переех|переезж|переезд)"


def why_moved(found, reading):
    """"Why did I move to Berlin?" when nothing in my own words is from around the move: said plainly, with my first
    lines from there, never a month's photo count. None when my own words are near the move: the search shows them."""
    text, russian = reading["text"], reading.get("russian")
    if not (re.search(WHY_ASKED_RU, text) and re.search(MOVED_RU, text) if russian else re.search(WHY_ASKED, text) and re.search(MOVED, text)):
        return None
    own = set(reading["own"])
    home = None
    for record in found:
        said = record["kind"] == "home" and HOME.match(record["text"])
        if said and all(word.casefold() in own for word in WORD.findall(said.group(1))):
            home = (said.group(1), month_from(said.group(2)), month_from(said.group(3)), record)
            break
    if home is None:
        return None
    place, first, last, record = home
    if any(other["kind"] in MY_WORDS and abs(months_of(other["day"])[0] - first) <= 1 for other in found):
        return None
    start = min(months_of(other["day"])[0] for other in found)
    lines = sorted((other for other in found if other["kind"] in MY_WORDS and first <= months_of(other["day"])[0] <= last),
                   key=lambda other: other["day"])[:3]
    if russian:
        where = ru.place_in(place) or f"в {place}"
        said = (f"Мои данные начинаются {ru.in_month(first)}, когда мой дом уже был {where}, поэтому о причинах переезда в них ничего нет."
                if first <= start else f"Мои данные не говорят о причинах переезда: рядом с ним, {ru.in_month(first)}, моих записей нет.")
        return f"{said} Вот первые записи моей жизни {where}.", [record] + lines
    said = (f"My data starts in {month_said(first)}, when I already lived in {place}, so it doesn't say why I moved there."
            if first <= start else f"My data doesn't say why I moved to {place}: I wrote nothing of my own around {month_said(first)}, when I moved.")
    return f"{said} These are my first lines from {place}.", [record] + lines


# ---------- a kind of record and the time asked ----------

COVERAGE = {
    "steps": ("My step counts start in {first} and end in {last}, so I have none {time}.",
              "Мои шаги записаны с {first} по {last}, {time} записей нет."),
    "sleep": ("My sleep records start in {first} and end in {last}, so I have none {time}.",
              "Мой сон записан с {first} по {last}, {time} записей нет."),
    "mood": ("My mood diary starts in {first} and ends in {last}, so I have none {time}.",
             "Мой дневник настроения ведётся с {first} по {last}, {time} записей нет."),
    "messages": ("My chats here start in {first} and end in {last}, so I have none {time}.",
                 "Мои чаты здесь с {first} по {last}, {time} сообщений нет."),
    "photos": ("My photos here start in {first} and end in {last}, so I have none {time}.",
               "Мои фото здесь с {first} по {last}, {time} фотографий нет."),
}


def one_kind(reading):
    """The one kind of daily record a question is about: sleep, steps or mood (a mood question may hint at the diary too)."""
    kinds = set(reading["kinds"])
    if kinds in ({"sleep"}, {"steps"}):
        return kinds.pop()
    if "mood" in kinds and kinds <= {"mood", "diary"}:
        return "mood"
    return None


def kind_span(found, kind):
    """The first and last month of a kind's records, and the records."""
    mine = [record for record in found if record["kind"] == kind and len(record["day"]) == 7]
    if not mine:
        return None
    return month_number(mine[0]["day"]), month_number(mine[-1]["day"]), mine


def coverage(found, reading):
    """A question about sleep, steps or mood in a time my records of that kind don't reach: when they start and end."""
    kind = one_kind(reading)
    if not kind or reading["people"] or reading["vague"] or not reading["times"]:
        return None
    span = kind_span(found, kind)
    if not span:
        return None
    first, last, mine = span
    outside_ = [time for time in reading["times"] if time[2] < first or time[1] > last]
    if len(outside_) != len(reading["times"]) or len(reading["times"]) > 1:
        return None  # two times, one of them covered: the comparison says it
    time = outside_[0]
    nearest = min(mine, key=lambda record: min(abs(month_number(record["day"]) - time[1]), abs(month_number(record["day"]) - time[2])))
    if reading.get("russian"):
        said = COVERAGE[kind][1].format(first=f"{ru.OF_MONTHS[first % 12]} {first // 12}", last=f"{ru.MONTHS[last % 12]} {last // 12} года",
                                        time=ru.for_time(time[1], time[2]))
    else:
        said = COVERAGE[kind][0].format(first=month_said(first), last=month_said(last), time=for_time(time[0]))
    earlier = latest_season(found, reading, kind, time, first, last)
    if earlier:
        return f"{said} {earlier[0]}", earlier[1] + [record for record in [nearest] if not any(record is told for told in earlier[1])]
    return said, [nearest]


SEASON_OF = {2: ("spring", "Последняя весна"), 5: ("summer", "Последнее лето"), 8: ("fall", "Последняя осень"), 11: ("winter", "Последняя зима")}


def latest_season(found, reading, kind, time, first, last):
    """For a season my records of one kind don't reach ("how did I sleep last summer" after they end): the latest same
    season they have, said as that kind's own answer, so the fallback is per kind of record, not per whole life. None
    when the time is no season or that kind has none of it."""
    start, end = time[1], time[2]
    if end - start != 2 or start % 12 not in SEASON_OF:
        return None
    season, season_ru = SEASON_OF[start % 12]
    back = 1
    while end - 12 * back >= first:
        one, two = start - 12 * back, end - 12 * back
        if one <= last:
            low, high = max(one, first), min(two, last)
            if low == high:
                label = month_said(low)
            elif low // 12 == high // 12:
                label = f"{MONTH_NAMES[low % 12]} to {month_said(high)}"
            else:
                label = f"{month_said(low)} to {month_said(high)}"
            shifted = dict(reading, times=[(label, low, high)])
            shape = averages if kind != "mood" else mood_ru if reading.get("russian") else mood
            told = shape(found, shifted)
            if not told:
                return None
            year = str(one // 12) if one // 12 == two // 12 else f"{one // 12}–{two // 12}"
            if reading.get("russian"):
                return f"{season_ru} в этих записях: {year}. {told[0]}", list(told[1])
            return f"The latest {season} I have for this is {year}. {told[0]}", list(told[1])
        back += 1
    return None


def latest_of_kind(found, reading):
    """"Am I happy now", "how do I sleep these days": the latest month of that kind, said to be the latest, not now."""
    text, russian = reading["text"], reading.get("russian")
    if not (re.search(r"\b(?:now|currently|nowadays|these\s+days|lately)\b", text) or re.search(B + r"(?:сейчас|теперь|нынче|в\s+последнее\s+время)", text)):
        return None
    kind = one_kind(reading)
    if not kind or reading["people"] or reading["times"] or reading["vague"]:
        return None
    if re.search(r"\b(?:worse|better|less|more|than|before|used\s+to)\b", text) or re.search(B + r"(?:хуже|лучше|меньше|больше|раньше|чем)(?!\w)", text):
        return None  # a comparison with before: trend says it
    span = kind_span(found, kind)
    if not span:
        return None
    record = span[2][-1]
    month = month_number(record["day"])
    said = record["text"]
    if kind == "mood":
        moods = moods_of(record)
        if not moods:
            return None
        days = moods["days"]
        if russian:
            return (f"Последний месяц в моём дневнике настроения: {ru.month_label(month)}, {many(days, 'день', 'дня', 'дней')}, "
                    f"{mood_said(moods, True)}. Новее у меня ничего нет."), [record]
        return (f"The latest month in my mood diary is {month_said(month)}: I marked my mood on {count(days, 'day')}, {mood_said(moods)}. "
                f"I have nothing newer."), [record]
    if kind == "sleep":
        found_ = SLEEP.match(said)
        if not found_:
            return None
        h, m = found_.group(1), found_.group(2)
        if russian:
            return f"Мои последние записи сна за {ru.month_label(month)}: в среднем {h} ч {m} мин за ночь. Новее у меня ничего нет.", [record]
        return f"My latest sleep records are from {month_said(month)}: {h} h {m} min a night on average. I have nothing newer.", [record]
    found_ = STEPS.match(said)
    if not found_:
        return None
    steps = number(found_.group(1))
    if russian:
        return f"Мои последние записи шагов за {ru.month_label(month)}: в среднем {many(steps, 'шаг', 'шага', 'шагов')} в день. Новее у меня ничего нет.", [record]
    return f"My latest step counts are from {month_said(month)}: {steps:,} steps a day on average. I have nothing newer.", [record]


def what_said(record, russian=False):
    """A record named in a sentence: my note “First design job”, my trip to Lisbon."""
    kind, text = record["kind"], record["text"]
    if kind in ("my note", "calendar", "Keep note"):
        title = text.split(": ")[0]
        return (f"заметка «{title}»" if kind != "calendar" else f"«{title}» в календаре") if russian else \
            (f"my note “{title}”" if kind != "calendar" else f"“{title}” in my calendar")
    if kind == "trip":
        found_ = TRIP.match(text)
        where = COUNTRIES.match(found_.group(1)).group(1) if found_ and COUNTRIES.match(found_.group(1)) else (found_.group(1) if found_ else text)
        return f"поездка {ru.in_words([place_to(name) for name in where.split(', ')])}" if russian else f"my trip to {in_words(where.split(', '))}"
    if kind == "LinkedIn":
        return f"«{text}»" if russian else f"“{text}”"
    if len(text) > 45:
        text = text[:40].rsplit(" ", 1)[0].rstrip(".,:;!?–- ") + "…"
    return f"запись «{text}»" if russian else f"my {kind} “{text}”"


MAKES_ME = re.compile(r"\bwhat\s+(?:makes?|usually\s+makes?)\s+me\b|(?<!\w)(?:что\s+(?:обычно\s+)?(?:делает\s+меня|меня\s+(?:радует|огорчает|расстраивает))|от\s+чего\s+мне)(?!\w)")


def what_makes_me(found, reading):
    """"What makes me happy?": my mood diary knows when and not why, so its best months (or the lowest), and behind them what I
    wrote in them."""
    asked, russian = reading.get("asked") or reading["text"], reading.get("russian")
    if reading["people"] or reading["times"] or reading["vague"] or "mood" not in reading["kinds"] and not re.search(r"(?<!\w)(?:радует|огорчает|расстраивает)", asked):
        return None
    if leftover_ru(reading, ("дела", "радует", "огорчает", "расстраивает", "обычно", "чего", "счастлив", "груст", "меня")) if russian else leftover(reading, {"makes", "make", "usually", "feel"}):
        return None
    months = mood_months(found)
    if not months:
        return None
    low = bool(re.search(SAD, asked)) or bool(re.search(r"(?<!\w)(?:огорчает|расстраивает|груст|плох|тревож)", asked))
    group = best_and_lowest(months)[1 if low else 0]
    if not group:
        return None
    named = [when(record["day"]) for record in group]
    days = {record["day"] for record in group}
    mine = [record for record in found if (record["kind"] in MY_WORDS or record["kind"] == "trip") and record["day"][:7] in days][-3:]
    if russian:
        which = ("самый тяжёлый месяц" if low else "лучший месяц") if len(named) == 1 else ("самые тяжёлые месяцы" if low else "лучшие месяцы")
        return f"Мой дневник настроения знает когда, а не почему: {which} {ru.in_words([ru.date(one) for one in named])}.", mine + group
    return f"My mood diary knows when, not why: my {'lowest' if low else 'best'} {'month was' if len(named) == 1 else 'months were'} {in_words(named)}.", mine + group


def mood_at(found, reading):
    """How I felt around something I wrote about ("was I happy at my first design job?"): the mood of the months around
    that record (reading["anchor"], found by ask.summary), or that my mood diary doesn't reach back to then."""
    anchor = reading.get("anchor")
    if MAKES_ME.search(reading.get("asked") or reading["text"]):
        return what_makes_me(found, reading)
    if not anchor or "mood" not in reading["kinds"] or reading["times"] or reading["people"] \
            or only_changed(reading) and anchor["kind"] != "LinkedIn":
        return None
    span = kind_span(found, "mood")
    if not span:
        return None
    first, last, moods = span
    month = months_of(anchor["day"])[0]
    russian = reading.get("russian")
    what = what_said(anchor, russian)
    on = ru.date(when(anchor["day"])) if russian else when(anchor["day"])
    trip = TRIP.match(anchor["text"]) if anchor["kind"] == "trip" else None
    if trip:  # a trip is its days
        on = ru.date(trip.group(2)) if russian else trip.group(2).replace(" – ", " to ").replace("–", " to ")
    near = sorted((record for record in moods if abs(month_number(record["day"]) - month) <= 1),
                  key=lambda record: abs(month_number(record["day"]) - month))
    if not near:
        if russian:
            side = f"начинается {ru.in_month(first)}" if month < first else f"заканчивается {ru.in_month(last)}"
            return f"{capital(what)}: {on}, а мой дневник настроения {side}, так что он не говорит, каким было настроение тогда.", [anchor]
        side = f"starts in {month_said(first)}" if month < first else f"ends in {month_said(last)}"
        return f"{capital(what)} is from {on}, and my mood diary {side}, so it doesn't say how I felt then.", [anchor]
    told = moods_of(near[0])
    if not told:
        return None
    days = told["days"]
    if trip and "moods" in near[0]:  # a trip is its own days, not its month
        end = (date.fromisoformat(anchor["day"]) + timedelta(days=int(trip.group(3)) - 1)).isoformat()
        then = moods_within(moods, anchor["day"], end)
        month_ = month_number(near[0]["day"])
        if russian:
            if then:
                there = f"За эти дни в дневнике настроения: {many(then['days'], 'день', 'дня', 'дней')}, {mood_said(then, True)}."
            else:
                there = (f"За сами эти дни записей о настроении нет. {capital(ru.month_label(month_))} в дневнике настроения: "
                         f"{many(days, 'день', 'дня', 'дней')}, {mood_said(told, True)}.")
            return f"{capital(what)}: {on}. {there}", [anchor] + near
        if then:
            return f"On {what} ({on}) I marked my mood on {count(then['days'], 'day')}, {mood_said(then)}.", [anchor] + near
        return (f"My mood diary has no day from {what} ({on}). In {month_said(month_)} I marked my mood on {count(days, 'day')}, "
                f"{mood_said(told)}."), [anchor] + near
    moon = month_number(near[0]["day"])
    if russian:
        return (f"{capital(what)}: {on}. В {ru.IN_MONTHS[moon % 12]} {moon // 12} я отмечала настроение {many(days, 'день', 'дня', 'дней')}, "
                f"{mood_said(told, True)}." if reading.get("gender") == "f" else
                f"{capital(what)}: {on}. {ru.month_label(moon).capitalize()} в дневнике настроения: {many(days, 'день', 'дня', 'дней')}, "
                f"{mood_said(told, True)}."), [anchor] + near
    return f"Around {what} ({on}), my mood was {mood_said(told)}: I marked it on {count(days, 'day')} in {month_said(moon)}.", [anchor] + near


# ---------- music ----------

def minutes_of(text):
    """"Listened most to Nils Frahm (7 min), Khruangbin (2 h)" → [("Nils Frahm", 7), ("Khruangbin", 120)]."""
    if not text.startswith("Listened most to "):
        return []
    return [(found_.group(1), number(found_.group(2)) * (60 if found_.group(3) == "h" else 1))
            for found_ in LISTENED.finditer(text[len("Listened most to "):])]


def music(found, reading):
    """Who I listened to most, overall or in a time, from the monthly music lines; and that they name artists, not songs."""
    text, russian = reading["text"], reading.get("russian")
    who_ = {"person", "messages"} if re.search(r"\bfavou?rite\b", reading.get("asked") or text) else set()  # "who is my favorite band"
    if set(reading["kinds"]) - who_ != {"music"} or reading["people"] or len(reading["times"]) > 1 or reading["vague"]:
        return None
    if russian:
        if leftover_ru(reading, ("любим", "нрав", "люби", "слуша", "больш", "част", "исполнител", "групп", "артист", "трек")):
            return None
    elif leftover(reading, {"favorite", "like", "liked", "love", "loved", "artist", "artists", "listen", "listened", "top", "into"}):
        return None
    time = reading["times"][0] if reading["times"] else None
    lines = [record for record in found if record["kind"] == "music" and (not time or inside(record, time[1], time[2]))]
    low, months = {}, {}
    for record in lines:
        for name, minutes in minutes_of(record["text"]):
            low[name] = low.get(name, 0) + minutes
            months.setdefault(name, []).append((minutes, record))
    if not low:
        return None
    order = sorted(low, key=lambda name: (-low[name], name))
    high = dict(low)
    for record in lines:
        said = minutes_of(record["text"])
        if len(said) >= 4:
            named = {name for name, _ in said}
            for name in high:
                if name not in named:
                    high[name] += min(minutes for _, minutes in said)
    top_ = order[0]
    sure_ = all(high[name] < low[top_] for name in order[1:])
    songs = re.search(r"\b(?:songs?|tracks?|tunes?)\b", text) or re.search(B + r"(?:песн|трек)", text)
    backing = [record for _, record in sorted(months[top_], key=lambda item: -item[0])][:5]
    if russian:
        said = f"Больше всего в моей музыке {top_}" + (f" {said_during(time)}" if time else "") + "."
        if not sure_:
            said = f"Чаще всех в моих месячных списках {top_}" + (f" {said_during(time)}" if time else "") + "."
        if songs:
            said = "В моей истории музыки есть исполнители, а не песни. " + said
    else:
        said = (f"{capital(during(time[0]))} I listened most to {top_}." if time else f"{top_} is who I listened to most.") if sure_ else \
            (f"{capital(during(time[0]))} {top_} leads my monthly top lists." if time else f"{top_} leads my monthly top lists.")
        if songs:
            said = "My music history names artists, not songs. " + said
    return said, backing


# ---------- photos in a place ----------

def photos_in_place(found, reading):
    """How many photos I took in a place, from the towns the monthly photo lines name: a town, or a country through
    the towns of my trips there."""
    text, russian = reading["text"], reading.get("russian")
    counting = re.search(r"\bhow\s+many\b|\bnumber\s+of\b", text) or re.search(B + r"сколько", text)
    photos_ = re.search(r"\b(?:photos?|pictures?)\b", text) or re.search(B + r"(?:фото|фотк|снимк|снимок)", text)
    if not counting or not photos_ or reading["people"] or reading["times"] or reading["vague"]:
        return None
    rest = {ru.plain(word) for word in (leftover(reading, {"photo", "photos", "picture", "pictures", "take", "took", "have", "has"}) if not russian else
                                        leftover_ru(reading, COUNTED_RU))}
    if not rest:
        return None
    named, label = set(), None
    for trip in trips(found):
        for country in trip["countries"]:
            if place_words([country]) <= rest:
                named.update(trip["places"])
                label = label or country
    lines, counts = [], {}
    for record in found:
        said = record["kind"] == "photos" and PHOTOS.match(record["text"]) and ", taken in " in record["text"]
        if not said:
            continue
        for found_ in TAKEN.finditer(record["text"].split(", taken in ", 1)[1]):
            town = found_.group(1)
            if town in named or place_words([town]) <= rest:
                if label is None:
                    label = town
                counts[town] = counts.get(town, 0) + number(found_.group(2))
                if record not in lines:
                    lines.append(record)
    if not counts or label is None:
        return None
    total = sum(counts.values())
    towns = sorted(counts, key=lambda town: -counts[town])
    lines.sort(key=lambda record: -sum(number(n) for town, n in TAKEN.findall(record["text"].split(", taken in ", 1)[1]) if town in counts))
    if russian:
        where = ru.place_in(label) or f"в {ru.place_ru(label)}"
        said = f"{capital(where)} у меня {many(total, 'фотография', 'фотографии', 'фотографий')}"
        if towns != [label]:
            said += (f", все {ru.place_in(towns[0]) or 'в ' + ru.place_ru(towns[0])}" if len(towns) == 1 else
                     ": " + ru.in_words([f"{counts[town]} {ru.place_in(town) or 'в ' + ru.place_ru(town)}" for town in towns]))
        return said + ".", lines
    said = f"I took {count(total, 'photo')} in {label}"
    if towns != [label]:
        said += f", all in {towns[0]}" if len(towns) == 1 else ": " + in_words([f"{counts[town]:,} in {town}" for town in towns])
    return said + ".", lines


# ---------- sleep, steps and mood over a time, and two times side by side ----------

SLEEP_NIGHTS = re.compile(r"^Slept (\d+) h (\d+) min a night on average \((\d+) nights?\)$")
STEPS_DAYS = re.compile(r"^([\d,]+) steps a day on average \((\d+) days?\)$")
COMPARING = re.compile(r"\b(?:worse|better|less|more|fewer|than|used\s+to|before|anymore|compared?|or|vs|versus|happier|sadder)\b")
THAN_RU = r"(?<!^)(?<!\bо\s)(?<!\bв\s)(?<!\bс\s)чем"  # "о чем мы говорили" and "чем я занималась" hold nothing against anything
COMPARING_RU = re.compile(r"(?<!\w)(?:хуже|лучше|меньше|больше|раньше|" + THAN_RU + r"|или|сравн\w*|против|счастливее|грустнее)(?!\w)")


def daily(found, kind, first=None, last=None):
    """The monthly sleep or steps records of a time, as [(record, value, weight)]: minutes a night and nights, or steps a
    day and days. None when a line can't be read."""
    out = []
    for record in found:
        if record["kind"] != kind or len(record["day"]) != 7 or first is not None and not first <= month_number(record["day"]) <= last:
            continue
        said = (SLEEP_NIGHTS if kind == "sleep" else STEPS_DAYS).match(record["text"])
        if not said:
            return None
        if kind == "sleep":
            out.append((record, int(said.group(1)) * 60 + int(said.group(2)), int(said.group(3))))
        else:
            out.append((record, number(said.group(1)), int(said.group(2))))
    return out


def per_day(values):
    """The average a night or a day over months of records, each month counting by its nights or days."""
    weight = sum(each[2] for each in values)
    return int(sum(each[1] * each[2] for each in values) / weight) if weight else 0


def amount(kind, value, russian=False):
    """"7 h 10 min" a night, or "6,514" steps a day; in Russian "7 ч 10 мин", "6 514"."""
    if kind == "sleep":
        return f"{value // 60} ч {value % 60} мин" if russian else f"{value // 60} h {value % 60} min"
    return ru.thousands_ru(value) if russian else f"{value:,}"


def averages(found, reading):
    """How I slept or walked over a time, or over all my records: the average a night or a day, and the best and
    worst month."""
    text, russian = reading["text"], reading.get("russian")
    kind = one_kind(reading)
    if kind not in ("sleep", "steps") or reading["people"] or reading["vague"] or len(reading["times"]) > 1:
        return None
    if (COMPARING_RU if russian else COMPARING).search(text) or re.search(r"\b(?:now|currently|nowadays|these\s+days|lately)\b", text) \
            or re.search(B + r"(?:сейчас|теперь|нынче)", text) or not reading["times"] and only_changed(reading):
        return None
    time = reading["times"][0] if reading["times"] else None
    values = daily(found, kind, time[1] if time else None, time[2] if time else None)
    if not values:
        return None
    average = per_day(values)
    best_, worst = max(values, key=lambda each: each[1]), min(values, key=lambda each: each[1])
    first, last = month_number(values[0][0]["day"]), month_number(values[-1][0]["day"])
    if russian:
        when_ = said_during(time) if time else ru.during(first, last)
        if kind == "sleep":
            verb = past(reading, "я спала", "я спал")
            said = f"{when_} {verb} в среднем {amount(kind, average, True)} за ночь." if verb else f"{when_} сон в среднем {amount(kind, average, True)} за ночь."
            more = (f" Лучший месяц: {ru.month_label(month_number(best_[0]['day']))} ({amount(kind, best_[1], True)}), "
                    f"худший: {ru.month_label(month_number(worst[0]['day']))} ({amount(kind, worst[1], True)}).")
        else:
            verb = past(reading, "я проходила", "я проходил")
            steps = many(average, "шаг", "шага", "шагов")
            said = f"{when_} {verb} в среднем {steps} в день." if verb else f"{when_} в среднем {steps} в день."
            more = (f" Самый активный месяц: {ru.month_label(month_number(best_[0]['day']))} ({amount(kind, best_[1], True)}), "
                    f"самый спокойный: {ru.month_label(month_number(worst[0]['day']))} ({amount(kind, worst[1], True)}).")
        said = capital(said)
    else:
        when_ = capital(during(time[0])) if time else f"From {month_said(first)} to {month_said(last)}"
        if kind == "sleep":
            said = f"{when_} I slept {amount(kind, average)} a night on average."
            more = (f" My best month was {when(best_[0]['day'])} ({amount(kind, best_[1])}), and my worst was "
                    f"{when(worst[0]['day'])} ({amount(kind, worst[1])}).")
        else:
            said = f"{when_} I walked {amount(kind, average)} steps a day on average."
            more = (f" My most active month was {when(best_[0]['day'])} ({amount(kind, best_[1])} steps), and my least active was "
                    f"{when(worst[0]['day'])} ({amount(kind, worst[1])}).")
    if len(values) > 1 and best_[1] != worst[1]:
        said += more
    return said, [each[0] for each in sorted(values, key=lambda each: -each[1])]


def mood_months(found, first=None, last=None):
    """The mood diary's months of a time, as [(record, moods)]; None when a line can't be read."""
    out = []
    for record in found:
        if record["kind"] != "mood" or first is not None and not inside(record, first, last):
            continue
        moods = moods_of(record)
        if not moods:
            return None
        out.append((record, moods))
    return out


SAME_SHARE = 0.05  # two times are about the same when their shares of good days are this close
NEAR = {"sleep": 10, "steps": 300}  # and their averages this close: minutes a night, steps a day
AGAINST_NOW = re.compile(r"\b(?:than|compared\s+(?:to|with))\b(?!.*\b(?:before|usual|now|ever|used)\b)")
AGAINST_NOW_RU = re.compile(r"(?<!\w)(?:" + THAN_RU + r"|по\s+сравнению\s+с)(?!\w)(?!.*(?<!\w)(?:раньше|обычно|сейчас|теперь)(?!\w))")


def two_times(reading):
    """The two times a question holds against each other, the earlier first. "Do I sleep less than last year?" names one:
    the other is the one going on, this year beside a year and this month beside a month. None when there aren't two."""
    times, now = reading["times"], reading["today"]
    if reading["vague"] or len(times) not in (1, 2):
        return None
    if len(times) == 2:
        return sorted(times, key=lambda time: time[1])
    _, first, last = times[0]
    if last >= now or not (AGAINST_NOW_RU if reading.get("russian") else AGAINST_NOW).search(reading.get("asked") or reading["text"]):
        return None
    if first % 12 == 0 and last == first + 11:
        return [times[0], (str(now // 12), now // 12 * 12, now // 12 * 12 + 11)]
    return [times[0], (month_said(now), now, now)] if first == last else None


def comparable(found, kind, times, gone, span):
    """When one of two years asked about has no records of a kind: the year my records of that kind have that is
    nearest to it, beside the other one, so the answer can end with what it can compare instead. None for times that
    aren't whole years, or when there's no such year."""
    if any(time[1] % 12 or time[2] != time[1] + 11 for time in times):
        return None
    missing, other = times[gone][1] // 12, times[1 - gone][1] // 12
    for year in sorted(range(span[0] // 12, span[1] // 12 + 1), key=lambda year: (abs(year - missing), year)):
        if year == other:
            continue
        got = mood_months(found, year * 12, year * 12 + 11) if kind == "mood" else daily(found, kind, year * 12, year * 12 + 11)
        if got:
            return tuple(sorted((year, other)))
    return None


def compare_kind(found, reading):
    """Two times side by side for one kind: mood ("was I happier in 2022 or 2024"), sleep, steps, photos, messages or
    trips. A time my records of that kind don't reach says so (coverage)."""
    text, russian = reading["text"], reading.get("russian")
    times = two_times(reading)
    if times is None or reading["people"]:
        return None
    if not (COMPARING_RU if russian else COMPARING).search(text) and not CHANGED.search(text):
        return None
    kind = one_kind(reading)
    if kind is None:
        if re.search(r"\b(?:photos?|pictures?)\b", text) or re.search(B + r"(?:фото|фотк|снимк|снимок)", text):
            kind = "photos"
        elif re.search(r"\b(?:messages?|texts?|texted)\b", text) or re.search(B + r"(?:сообщ|перепис)", text):
            kind = "messages"
        elif "trip" in reading["kinds"] and set(reading["kinds"]) <= {"trip"}:
            kind = "trips"
        elif BETTER.search(text) and not reading["kinds"] and not (leftover_ru(reading, GOOD_RU) if russian else leftover(reading, GOOD)):
            kind = "mood"  # "was 2025 better than 2024"
        else:
            return None
    labels = [ru.during(first, last) if russian else during(label) for label, first, last in times]
    if kind in ("mood", "sleep", "steps"):
        span = kind_span(found, kind)
        if not span:
            return None
        got = [mood_months(found, time[1], time[2]) if kind == "mood" else daily(found, kind, time[1], time[2]) for time in times]
        if any(each is None for each in got):
            return None
        gone = [n for n, each in enumerate(got) if not each]
        if len(gone) == 2:
            return None
        said, backing = [], []
        if gone:
            missing = times[gone[0]]
            first, last = span[0], span[1]
            if russian:
                said.append(COVERAGE[kind][1].format(first=f"{ru.OF_MONTHS[first % 12]} {first // 12}", last=f"{ru.MONTHS[last % 12]} {last // 12} года",
                                                     time=ru.for_time(missing[1], missing[2])))
            else:
                said.append(COVERAGE[kind][0].format(first=month_said(first), last=month_said(last), time=for_time(missing[0])))
        shown = [n for n in range(2) if got[n]]
        for n in shown:
            backing += [each[0] for each in got[n]]
        if kind == "mood":
            parts_ = []
            for n in shown:
                every = together([moods for _, moods in got[n]])
                if every["good"] is None:
                    return None  # moods as numbers: what a good day is isn't known
                parts_.append((every["good"] / every["days"], every["good"], every["days"], n))
            days_ru = lambda n: ru.plural(n, "дня", "дней", "дней")  # noqa: E731
            if len(parts_) == 1:
                part = parts_[0]
                said.append(f"{capital(labels[part[3]])} «хорошо» или лучше было {part[1]} из {part[2]} отмеченных {days_ru(part[2])}." if russian else
                            f"{capital(labels[part[3]])}, {part[1]} of the {part[2]} days I marked were good or better.")
            elif abs(parts_[0][0] - parts_[1][0]) < SAME_SHARE:
                a, b = parts_
                said.append(f"Примерно одинаково: {labels[a[3]]} «хорошо» или лучше было {a[1]} из {a[2]} отмеченных {days_ru(a[2])}, "
                            f"{labels[b[3]]} {b[1]} из {b[2]}." if russian else
                            f"About the same: {a[1]} of the {a[2]} days I marked were good or better {labels[a[3]]}, and {b[1]} of {b[2]} {labels[b[3]]}.")
            else:
                high, low = sorted(parts_, key=lambda part: -part[0])
                if russian:
                    said.append(f"Настроение было лучше {labels[high[3]]}: «хорошо» или лучше было {high[1]} из {high[2]} отмеченных "
                                f"{days_ru(high[2])}, а {labels[low[3]]} {low[1]} из {low[2]}.")
                else:
                    said.append(f"I was happier {labels[high[3]]}: {high[1]} of the {high[2]} days I marked were good or better, against "
                                f"{low[1]} of {low[2]} {labels[low[3]]}.")
        else:
            values = [(per_day(got[n]), labels[n]) for n in shown]
            a, b = values[0], values[-1]
            verb, unit = ("slept", "a night") if kind == "sleep" else ("walked", "steps a day")
            noun, each = ("сна", "за ночь") if kind == "sleep" else ("шагов", "в день")
            first_ = f"{amount(kind, a[0], True)} {noun}" if kind == "sleep" else many(a[0], "шаг", "шага", "шагов")
            if len(values) == 1:
                said.append(f"{capital(a[1])} в среднем {first_} {each}." if russian else
                            f"{capital(a[1])} I {verb} {amount(kind, a[0])} {unit} on average.")
            elif abs(a[0] - b[0]) < NEAR[kind]:
                said.append(f"Примерно одинаково: {a[1]} в среднем {first_} {each}, {b[1]} {amount(kind, b[0], True)}." if russian else
                            f"About the same: {amount(kind, a[0])} {unit} on average {a[1]}, and {amount(kind, b[0])} {b[1]}.")
            else:
                lead, other = (b, a) if len(reading["times"]) == 1 or b[0] > a[0] else (a, b)  # "less than last year" is about this year
                more = lead[0] > other[0]
                said.append(f"{'Больше' if more else 'Меньше'} {noun} {lead[1]}: в среднем {amount(kind, lead[0], True)} {each}, а {other[1]} {amount(kind, other[0], True)}." if russian else
                            f"I {verb} {'more' if more else 'less'} {lead[1]}: {amount(kind, lead[0])} {unit} on average, against {amount(kind, other[0])} {other[1]}.")
        if gone:
            instead_ = comparable(found, kind, times, gone[0], span)
            if instead_:
                said.append(f"Могу сравнить {instead_[0]} и {instead_[1]} годы." if russian else f"I can compare {instead_[0]} and {instead_[1]}.")
        return " ".join(said), backing
    counted, backing = [], []
    for label, first, last in times:
        if kind == "photos":
            if any(PHOTOS_YEAR.match(record["text"]) and overlaps(record, first, last) and not inside(record, first, last)
                   for record in found if record["kind"] == "photos"):
                return None
            lines = [record for record in found if record["kind"] == "photos" and inside(record, first, last) and PHOTOS.match(record["text"])]
            counted.append(sum(number(PHOTOS.match(record["text"]).group(1)) for record in lines))
        elif kind == "messages":
            between = messages_between(found, first, last)
            if between is None or between[0] != between[1]:
                return None
            lines = between[2]
            counted.append(sum(between[0].values()))
        else:
            lines = [trip["record"] for trip in trips(found) if inside(trip["record"], first, last)]
            counted.append(len(lines))
        backing += lines
    noun, doing, forms, none_ru = {
        "photos": ("photo", "I took", ("фотография", "фотографии", "фотографий"), "ни одной"),
        "messages": ("message", "my chats had", ("сообщение", "сообщения", "сообщений"), "ни одного"),
        "trips": ("trip", "I went on", ("поездка", "поездки", "поездок"), "ни одной")}[kind]
    base = "messages" if kind == "messages" else "photos"  # trips are read from my photos
    out_of = beyond(found, base, times)
    if out_of:  # one of the two times has none because my records don't reach it
        n, said = out_of
        if not counted[1 - n]:
            return None
        if russian:
            return f"{said[1]} {capital(labels[1 - n])} {many(counted[1 - n], *forms)}.", backing
        return f"{said[0]} {capital(labels[1 - n])} {doing} {count(counted[1 - n], noun)}.", backing
    now = [time[2] >= reading["today"] for time in times]  # not over yet
    ends = cut_short(found, base, times[1], reading)
    if counted[0] == counted[1]:
        if not counted[0]:  # my records reach both times, and have none
            if not kind_span(found, base):
                return None
            if russian:
                return f"{capital(forms[2])} нет ни {labels[0]}, ни {labels[1]}.{ends}", backing
            return f"No {noun}s {labels[0]}, and none {labels[1]}{' so far' if now[1] else ''}.{ends}", backing
        if russian:
            return f"{capital(labels[0])} и {labels[1]}{' пока' if now[1] else ''} поровну: по {ru.thousands_ru(counted[0])}.{ends}", backing
        return f"As many {noun}s {labels[0]} as {labels[1]}{' so far' if now[1] else ''}: {counted[0]:,} each.{ends}", backing
    lead = 1 if len(reading["times"]) == 1 else 0 if counted[0] > counted[1] else 1  # "more than last year" is about this year
    other = 1 - lead
    more = counted[lead] > counted[other]
    if russian:
        first = f"{('уже ' if more else 'пока ') if now[lead] else ''}{ru.thousands_ru(counted[lead]) if counted[lead] else none_ru}"
        second = f"{'пока ' if now[other] else ''}{ru.thousands_ru(counted[other]) if counted[other] else none_ru}"
        return f"{'Больше' if more else 'Меньше'} {forms[2]} {labels[lead]}: {first}, а {labels[other]} {second}.{ends}", backing
    first = f"{f'{counted[lead]:,}' if counted[lead] else 'none'}{' so far' if now[lead] else ''}"
    second = f"{counted[other]:,}" if counted[other] else "none"
    return f"{capital(doing)} {'more' if more else 'fewer'} {noun}s {labels[lead]}: {first}, against {second} {labels[other]}{' so far' if now[other] else ''}.{ends}", backing


def beyond(found, kind, times):
    """The one of two times my chats or photos don't reach, as (its place, (the sentence that says so, in Russian)); None
    when they reach both, or neither."""
    span = kind_span(found, kind)
    if not span:
        return None
    gone = [n for n, (_, first, last) in enumerate(times) if last < span[0] or first > span[1]]
    if len(gone) != 1:
        return None
    label, start, end = times[gone[0]]
    english, russian = COVERAGE[kind]
    return gone[0], (english.format(first=month_said(span[0]), last=month_said(span[1]), time=for_time(label or during_months(start, end))),
                     russian.format(first=f"{ru.OF_MONTHS[span[0] % 12]} {span[0] // 12}", last=f"{ru.MONTHS[span[1] % 12]} {span[1] // 12} года", time=ru.for_time(start, end)))


def during_months(first, last):
    return f"{month_said(first)} to {month_said(last)}"


def cut_short(found, kind, time, reading):
    """" My chats here end in August 2025.", when they stop before the later of two times is over: a smaller number may
    only be a shorter time. "" when they go on, give or take a month."""
    span = kind_span(found, kind)
    if not span or span[1] >= min(time[2], reading["today"]) - 1:
        return ""
    if reading.get("russian"):
        return f" Мои {'чаты' if kind == 'messages' else 'фото'} здесь заканчиваются {ru.during(span[1], span[1])}."
    return f" My {'chats' if kind == 'messages' else 'photos'} here end in {month_said(span[1])}."


GOOD = {"better", "worse", "harder", "easier", "good", "bad", "great", "hard", "tough", "happy", "sad", "rough", "easy", "nice", "terrible", "awful"}
GOOD_RU = ("был", "чем", "лучше", "хуже", "легче", "тяжел", "труд", "хорош", "плох", "удачн", "счастлив", "ужасн", "легк")
BETTER = re.compile(r"\b(?:better|worse|harder|easier)\b|(?<!\w)(?:лучше|хуже|легче|тяжелее|труднее)(?!\w)")
TIME_SAID = r"(?:year|month|week|summer|winter|spring|fall|autumn|time)"
GOOD_TIME = re.compile(r"\b(?:good|bad|great|hard|tough|happy|sad|rough|easy|nice|terrible|awful)\s+" + TIME_SAID + r"\b")
GOOD_TIME_RU = re.compile(r"(?<!\w)(?:хорош|плох|удачн|счастлив|тяжел|трудн|ужасн|легк)\w*\s+(?:год|месяц|лет|зим|весн|осен|врем)")


def good_time(found, reading):
    """"Was 2025 a good year?": the moods I marked then."""
    asked, russian = reading.get("asked") or reading["text"], reading.get("russian")
    if not (GOOD_TIME_RU if russian else GOOD_TIME).search(asked) or reading["people"] or set(reading["kinds"]) - {"mood", "diary"} \
            or (leftover_ru(reading, GOOD_RU) if russian else leftover(reading, GOOD)):
        return None
    if not reading["times"] and not reading["vague"] and re.search(r"\bthis\b|(?<!\w)эт[оа]т?(?!\w)", asked):
        year = reading["today"] // 12  # "has this been a good year"
        reading = {**reading, "times": [(str(year), year * 12, year * 12 + 11)]}
    time = in_time(reading, found)
    if not time:
        return None
    months = mood_months(found, time[1], time[2])
    return mood_sentence(months, time, reading, False) if months else None


# ---------- one person in two times, two people, and the years side by side ----------

TALKED = {"text", "texted", "message", "messages", "messaging", "write", "wrote", "written", "chat", "chatted", "contact", "speak", "spoke", "spoken",
          "less", "often", "used", "anymore", "now", "nowadays", "these", "days", "lately", "than", "before", "or", "much", "still", "ever", "lot", "regularly"}
TALKED_RU = ("чаще", "реже", "больше", "меньше", "раньше", "сейчас", "теперь", "стал", "чем", "или", "прежде", "мы", "друг", "общени", "общаюсь", "общаемся",
             "пишу", "пишем", "говорю", "говорим", "часто", "много", "когда-нибудь")
MORE_OR_LESS = re.compile(r"\b(?:more|less|fewer|than|used\s+to|anymore)\b")
MORE_OR_LESS_RU = re.compile(r"(?<!\w)(?:больше|меньше|чаще|реже|" + THAN_RU + r")(?!\w)")


def talked_only(reading):
    """Whether a question is only about how much I write with the people it names."""
    if set(reading["kinds"]) - {"person", "messages"}:
        return False
    names = reading["people"]
    return not (leftover_ru(reading, TALK_RU + TALKED_RU, names) if reading.get("russian") else leftover(reading, CHANGED_WORDS | TALKED, names))


def we_ru(name, say):
    """A sentence on the two of us, with {we} in it: "Мы с мамой написали…", or "Катя Орлова: мы написали…" for a name that doesn't decline."""
    if ru.declines(name):
        return capital(say.replace("{we}", f"мы с {ru.person_ru(name, 2)}"))
    return f"{name}: " + say.replace("{we}", "мы").replace(": ", ", ", 1)


def by_month(found, name):
    """The messages one person and I wrote in each month, as {month: (at least, at most, the record)}: a line names only the
    TOP_PEOPLE I wrote with most (messages_between). None when a line can't be read or nobody has the name."""
    person = next((person for person in people(found) if person["name"] == name), None)
    if person is None:
        return None
    out = {}
    for record in found:
        if record["kind"] != "messages":
            continue
        said = items(record["text"])
        if said is None:
            return None
        month, theirs = months_of(record["day"])[0], [n for one, n in said if one == name]
        if theirs:
            out[month] = (theirs[0], theirs[0], record)
        elif len(said) >= TOP_PEOPLE and person["first"] <= month and (person["last"] is None or month <= person["last"]):
            out[month] = (0, min(n for _, n in said), record)
    return out


def compare_person(found, reading):
    """"Did I talk to Anna more in 2024 or 2025?", "Do I write to Mom less than last year?", "Do I talk to Leo less?": how
    much one person and I wrote in two times. With no time in the question, the last 12 months beside the 12 before."""
    text, russian = reading["text"], reading.get("russian")
    if len(reading["people"]) != 1 or reading["vague"] or not talked_only(reading):
        return None
    now = reading["today"]
    if reading["times"]:
        if not (COMPARING_RU if russian else COMPARING).search(text) and not CHANGED.search(text):
            return None
        times = two_times(reading)
        if times is None:
            return None
        labels = [ru.during(first, last) if russian else during(label) for label, first, last in times]
    elif (MORE_OR_LESS_RU if russian else MORE_OR_LESS).search(text) or CHANGED.search(text):
        span = kind_span(found, "messages")
        end = span[1] if span and span[1] < now - 1 else now  # the last ones my chats have
        times = [("", end - 23, end - 12), ("", end - 11, end)]
        labels = ["за 12 месяцев до этого", "за последние 12 месяцев"] if russian else ["in the 12 months before", "in the last 12 months"]
        if end != now:
            labels = ["за 12 месяцев до этого", ru.during(end - 11, end)] if russian else ["in the 12 months before that", f"from {month_said(end - 11)} to {month_said(end)}"]
    else:
        return None
    name = reading["people"][0]
    months = by_month(found, name)
    if months is None:
        return None
    within = [[each for month, each in months.items() if first <= month <= last] for _, first, last in times]
    low, high = [sum(each[0] for each in one) for one in within], [sum(each[1] for each in one) for one in within]
    if not any(high):
        return none_with(found, name, times, labels, russian) if reading["times"] else None
    lines = [each[2] for one in within for each in one if each[0]]
    out_of = beyond(found, "messages", times)
    if out_of:  # my chats don't reach one of the two times
        n, said = out_of
        if russian:
            return f"{said[1]} " + we_ru(name, f"{labels[1 - n]} {{we}} написали друг другу {bounded_ru(low[1 - n], high[1 - n])}."), lines
        return f"{said[0]} {capital(labels[1 - n])} {name} and I wrote {bounded(low[1 - n], high[1 - n])} to each other.", lines
    ends = cut_short(found, "messages", times[1], reading)
    ongoing = [bool(reading["times"]) and time[2] >= now for time in times]
    if low == high and low[0] == low[1]:
        if russian:
            return we_ru(name, f"{{we}} писали друг другу поровну {labels[0]} и {labels[1]}: по {many(low[0], 'сообщению', 'сообщения', 'сообщений')}.") + ends, lines
        return f"As many messages with {name} {labels[0]} as {labels[1]}: {low[0]:,} each.{ends}", lines
    most = 0 if low[0] > high[1] else 1 if low[1] > high[0] else None
    if most is None:  # a month names only the people I wrote with most, so neither number is sure
        a, b = (0, 1) if len(reading["times"]) == 2 else (1, 0)  # "do I talk to Leo less" is about now
        if russian:
            return we_ru(name, f"{labels[a]} {{we}} написали друг другу {bounded_ru(low[a], high[a])}, {labels[b]} {bounded_ru(low[b], high[b], noun=False)}.") + ends, lines
        return f"{capital(labels[a])} {name} and I wrote {bounded(low[a], high[a])} to each other, and {labels[b]} {bounded(low[b], high[b], noun=False)}.{ends}", lines
    lead = most if len(reading["times"]) == 2 else 1  # "do I talk to Leo less" is about now
    other, more = 1 - lead, lead == most
    if russian:
        first = f"{('уже ' if more else 'пока ') if ongoing[lead] else ''}{bounded_ru(low[lead], high[lead], more)}"
        second = f"{'пока ' if ongoing[other] else ''}{bounded_ru(low[other], high[other], not more, not high[lead])}"
        return we_ru(name, f"{{we}} {'больше' if more else 'меньше'} писали друг другу {labels[lead]}: {first}, а {labels[other]} {second}.") + ends, lines
    first = f"{bounded(low[lead], high[lead], more)}{' so far' if ongoing[lead] else ''}"
    second = bounded(low[other], high[other], not more, not high[lead])
    return f"{name} and I wrote {'more' if more else 'less'} {labels[lead]}: {first}, against {second} {labels[other]}{' so far' if ongoing[other] else ''}.{ends}", lines


KNOWN_FOR = re.compile(r"\bhow\s+long\b.*\b(?:known|know|friends|together|talking|texting|writing|talked|dating)\b")
KNOWN_FOR_RU = re.compile(r"(?<!\w)(?:сколько\s+(?:лет|времени|мы)|как\s+(?:давно|долго))(?!\w).*(?<!\w)(?:зна[юе]|знаком|дружим|друзья|вместе|общаемся|переписываемся|встречаемся)")


def known_for(found, reading):
    """"How long have I known Leo?": my records know our first message, and how long ago it was."""
    asked, russian = reading.get("asked") or reading["text"], reading.get("russian")
    if len(reading["people"]) != 1 or reading["times"] or reading["vague"] or not (KNOWN_FOR_RU if russian else KNOWN_FOR).search(asked) \
            or set(reading["kinds"]) - {"person", "messages"}:
        return None
    name = reading["people"][0]
    if leftover_ru(reading, TALK_RU + TALKED_RU + ("зна", "знаком", "друж", "друзья", "вместе", "давно", "долго", "лет", "времен", "переписыва", "встреча"), [name]) if russian \
            else leftover(reading, {"long", "known", "know", "friends", "together", "talking", "texting", "writing", "dating"} | TALKED, [name]):
        return None
    person = next((one for one in people(found) if one["name"] == name), None)
    if person is None:
        return None
    first_day = PERSON.match(person["record"]["text"]).group(2)
    months = reading["today"] - person["first"]
    if months < 1:
        return None
    years, rest = divmod(months, 12)
    if russian:
        parts_ = ([many(years, "год", "года", "лет")] if years else []) + ([many(rest, "месяц", "месяца", "месяцев")] if rest else [])
        head = f"Наше первое сообщение с {ru.person_ru(name, 2)} здесь" if ru.declines(name) else f"{name}: первое сообщение здесь"
        return f"{head} от {ru.date(first_day)}, это {' и '.join(parts_)} назад.", [person["record"]]
    parts_ = ([count(years, "year")] if years else []) + ([count(rest, "month")] if rest else [])
    return f"The first message between {name} and me here is from {first_day}, {' and '.join(parts_)} ago.", [person["record"]]


OFTEN = re.compile(r"\b(?:often|regularly|still)\b|\ba\s+lot\b|\bhow\s+much\b|(?<!\w)(?:часто|много)(?!\w)")
WHETHER = re.compile(r"^\W*(?:and\s+|so\s+)?(?:did|have|had|has)\b")
NOT_WHETHER_RU = re.compile(r"(?<!\w)(?:что|чем|чём|кто|кого|когда|где|почему|зачем|сколько|как\w*)(?!\w)")
ONE_DAY = re.compile(r"(?<!\w)(?:yesterday|today|tonight|week|weekend|morning|evening|night|(?:mon|tues|wednes|thurs|fri|satur|sun)day|вчера|сегодня|недел\w*|утром|вечером|ночью"
                     r"|понедельник|вторник|сред[уы]|четверг|пятниц\w|суббот\w|воскресенье)(?!\w)"
                     r"|(?<!\w)(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?!\d)|(?<!\d)\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?"
                     r"(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|январ|феврал|март|апрел|ма[йя]|июн|июл|август|сентябр|октябр|ноябр|декабр)")


def rate(n, months, russian=False):
    """", about 9 a month", or a day when it is a lot, in whole numbers; "" when it is less than one or two a month, or for one month."""
    if months < 2:
        return ""
    monthly, daily_ = (2 * n + months) // (2 * months), (24 * n + 365 * months) // (730 * months)
    if n >= 45 * months:
        return f", примерно {ru.thousands_ru(daily_)} в день" if russian else f", about {daily_:,} a day"
    if 2 * n >= 3 * months:
        return f", примерно {monthly} в месяц" if russian else f", about {monthly} a month"
    return ""


def talked_in(found, reading):
    """"Did I talk to Leo in 2022?": yes and how much, or that there is nothing. "How often do I write to Mom?": how many messages
    in a time, or in the last 12 months my chats have, and about how many a month. A question about one day is not for this: the
    monthly lines don't know days."""
    asked, russian, now = reading.get("asked") or reading["text"], reading.get("russian"), reading["today"]
    if len(reading["people"]) != 1 or reading["vague"] or len(reading["times"]) > 1 or ONE_DAY.search(asked) or not talked_only(reading):
        return None
    often = bool(OFTEN.search(asked))
    if not often and (NOT_WHETHER_RU.search(asked) if russian else not WHETHER.search(asked)):
        return None
    name = reading["people"][0]
    person, months, span = next((one for one in people(found) if one["name"] == name), None), by_month(found, name), kind_span(found, "messages")
    if person is None or person["last"] is None or not months or not span:
        return None
    if reading["times"]:
        time = reading["times"][0]
        if time[2] < span[0] or time[1] > span[1]:  # my chats don't reach it
            said = COVERAGE["messages"][1 if russian else 0]
            if russian:
                return said.format(first=f"{ru.OF_MONTHS[span[0] % 12]} {span[0] // 12}", last=f"{ru.MONTHS[span[1] % 12]} {span[1] // 12} года",
                                   time=ru.for_time(time[1], time[2])), [person["record"]]
            return said.format(first=month_said(span[0]), last=month_said(span[1]), time=for_time(time[0])), [person["record"]]
        then = ru.during(time[1], time[2]) if russian else during(time[0])
    elif often and (re.search(r"\bdid\b", asked) or re.search(r"(?<!\w)(?:общал|писал|переписывал|говорил|разговаривал)", asked)):
        time = ("", person["first"], person["last"])  # "how often did I talk to": all of it
        then = ru.during(time[1], time[2]) if russian else f"from {month_said(time[1])} to {month_said(time[2])}"
    elif often:
        end = span[1] if span[1] < now - 1 else now  # the last ones my chats have
        time = ("", end - 11, end)
        if end == now:
            then = "за последние 12 месяцев" if russian else "in the last 12 months"
        else:
            then = ru.during(end - 11, end) if russian else f"from {month_said(end - 11)} to {month_said(end)}"
    elif re.search(r"\bever\b|(?<!\w)(?:когда-нибудь|когда-либо)(?!\w)", asked):
        time = ("", person["first"], person["last"])
        then = ru.during(time[1], time[2]) if russian else f"from {month_said(time[1])} to {month_said(time[2])}"
    else:
        return None
    within = [each for month, each in months.items() if time[1] <= month <= time[2]]
    low, high = sum(each[0] for each in within), sum(each[1] for each in within)
    if time[1] == person["first"] and time[2] == person["last"]:
        low = high = person["messages"]  # all of it: their own line has the number
    if not high:
        return none_with(found, name, [time], [then], russian)
    if not low:
        return None  # a month names only the people I wrote with most
    lines = [each[2] for each in within if each[0]]
    begin, end = max(time[1], person["first"]), min(time[2], span[1], now)
    each_ = rate(low, end - begin + 1, russian) if often and low == high and (begin == time[1] or not reading["times"]) else ""
    if often and not reading["times"] and begin > time[1]:  # we began to write within those months
        then = f"с {ru.OF_MONTHS[begin % 12]} {begin // 12} года" if russian else f"since {month_said(begin)}"
    if russian:
        said = we_ru(name, f"{{we}} написали друг другу {bounded_ru(low, high)} {then}{each_}{sides(reading)}.")
        return (said if often else f"Да, м{said[1:]}" if ru.declines(name) else f"Да. {said}"), lines
    said = f"{name} and I wrote {bounded(low, high)} {then}{each_}{sides(reading)}."
    return (said if often else f"Yes, {said}"), lines


def none_with(found, name, times, labels, russian):
    """No messages with someone in the times a question names: said, with our last one before them or our first one after."""
    person = next(one for one in people(found) if one["name"] == name)
    first_day, last_day = PERSON.match(person["record"]["text"]).group(2, 3)
    before = person["last"] is not None and person["last"] < min(first for _, first, _ in times)
    after = person["first"] > max(last for _, _, last in times)
    if russian:
        then = f"нет ни {', ни '.join(labels)}" if len(labels) > 1 else f"{labels[0]} нет"
        said = f"Сообщений с {ru.person_ru(name, 2)} {then}." if ru.declines(name) else f"{name}: сообщений {then}."
        tail = f" Последнее здесь от {ru.date(last_day)}." if before else f" Первое здесь от {ru.date(first_day)}." if after else ""
    else:
        said = f"No messages with {name} {', and none '.join(labels)}."
        tail = f" Our last one here is from {last_day}." if before else f" Our first one here is from {first_day}." if after else ""
    return said + tail, [person["record"]]


def bounded(low, high, most=True, noun=True):
    """"94 messages", or "at least 94 messages" (for the smaller of two, "at most") when the months don't say it all;
    without the noun when it was just said."""
    if not high:
        return "none"
    n = low if most or low == high else high
    said = count(n, "message") if noun else f"{n:,}"
    return said if low == high else f"at {'least' if most else 'most'} {said}"


def bounded_ru(low, high, most=True, noun=True):
    if not high:
        return "ни одного"
    n = low if most or low == high else high
    if low == high:
        return many(n, "сообщение", "сообщения", "сообщений") if noun else ru.thousands_ru(n)
    return f"не {'меньше' if most else 'больше'} {many(n, 'сообщения', 'сообщений', 'сообщений') if noun else ru.thousands_ru(n)}"


def two_people(found, reading):
    """"Did I talk to Anna or Leo more?": which of two people I wrote with more, overall or in one time."""
    text, russian = reading["text"], reading.get("russian")
    if len(reading["people"]) != 2 or not talked_only(reading):
        return None
    if not re.search(r"(?<!\w)(?:больше|меньше|чаще|реже)(?!\w)" if russian else r"\b(?:more|less|most|least)\b", text):
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    counted = counts_of_people(found, time)
    if counted is None or any(name not in counted[0] for name in reading["people"]):
        return None
    low, high, backing = counted
    more, less = sorted(reading["people"], key=lambda name: (-low[name], name))
    if not low[more] or low[more] <= high[less] and not (low[more] == high[more] == low[less] == high[less]):
        return None
    records = backing([more, less])
    if time:
        records = [record for record in records if any(said in (more, less) for said, _ in items(record["text"]))]
    same = low[more] == high[less]
    if russian:
        both = ru.declines(more) and ru.declines(less)
        if same:
            said = f"{'с ' + ru.person_ru(more, 2) + ' и с ' + ru.person_ru(less, 2) if both else more + ' и ' + less} поровну: по {many(low[more], 'сообщению', 'сообщения', 'сообщений')}"
        elif both:
            said = f"больше сообщений с {ru.person_ru(more, 2)}: {ru.thousands_ru(low[more])}, а с {ru.person_ru(less, 2)} {ru.thousands_ru(high[less])}"
        else:
            said = f"больше сообщений там, где {more}: {ru.thousands_ru(low[more])}, а {less}: {ru.thousands_ru(high[less])}"
        return f"{opening(time, said)}.", records
    when_ = f"{capital(during(time[0]))} " if time else ""
    if same:
        return f"{when_ + 'as' if time else 'As'} many messages with {more} as with {less}: {low[more]:,} each.", records
    bound = "" if low[more] == high[more] else "at least "
    other = "none" if not high[less] else ("" if low[less] == high[less] else "at most ") + f"{high[less]:,}"
    return f"{when_}I wrote more with {more}: {bound}{count(low[more], 'message')}, against {other} with {less}.", records


ENOUGH = {"sleep": 60, "steps": 60, "mood": 30}  # nights or days of a year that make it one to hold against others
YEAR_ASKED = re.compile(r"\b(?:which|what)\s+year\b|\b(?:best|happiest|worst|hardest|saddest|lowest|toughest)\s+year\b")
YEAR_ASKED_RU = re.compile(r"(?<!\w)как\w*\s+год|(?<!\w)(?:лучш|худш|счастлив|тяжел|трудн|грустн)\w*\s+(?:\w+\s+)?год")
RANKED = re.compile(r"\b(?:most|more|best|better|longest|happiest|least|less|fewest|worst|shortest|saddest|hardest|lowest|toughest|unhappiest)\b")
RANKED_RU = re.compile(r"(?<!\w)(?:больше|чаще|лучш|сам|меньше|реже|худш|хуже|счастлив|тяжел|трудн|грустн)")
RANKED_LOW = re.compile(r"\b(?:least|less|fewest|worst|shortest|saddest|hardest|lowest|toughest|unhappiest)\b|(?<!\w)(?:меньше|реже|худш|хуже|тяжел|трудн|грустн|несчаст)")


def best_year(found, reading):
    """"Which year did I sleep the most?", "What was my happiest year?", "Which year did I talk to Anna most?": the years
    side by side, for sleep, steps, mood or one person, and for "when did I talk to Anna most" the months. None with fewer
    than two years to hold against each other."""
    asked, russian = reading.get("asked") or reading["text"], reading.get("russian")
    by_year = bool((YEAR_ASKED_RU if russian else YEAR_ASKED).search(asked))
    if not by_year and not (reading["people"] and re.search(r"(?<!\w)(?:when|which\s+month|what\s+month|когда|в\s+каком\s+месяце)(?!\w)", asked)) \
            or not (RANKED_RU if russian else RANKED).search(asked) or reading["times"] or reading["vague"] or len(reading["people"]) > 1:
        return None
    least = bool(RANKED_LOW.search(asked))
    if reading["people"]:
        name = reading["people"][0]
        months = None if least or not talked_only(reading) else by_month(found, name)
        if months is None:
            return None
        low, high, lines = {}, {}, {}
        for month, (at_least, at_most, record) in months.items():
            time = month // 12 if by_year else month
            low[time], high[time] = low.get(time, 0) + at_least, high.get(time, 0) + at_most
            lines.setdefault(time, []).extend([record] if at_least else [])
        order = sorted(low, key=lambda time: (-low[time], time))
        tied = [time for time in order if low[time] == low[order[0]]] if order and low[order[0]] else []
        if len(tied) > 1 and all(low[time] == high[time] for time in tied) and all(high[time] < low[tied[0]] for time in order if time not in tied):
            n = low[tied[0]]
            records = [record for time in reversed(sorted(tied)) for record in lines[time]]
            if len(tied) > 4:
                latest = max(tied)
                if russian:
                    each = many(len(tied), "год", "года", "лет") if by_year else many(len(tied), "месяц", "месяца", "месяцев")
                    return (we_ru(name, f"больше всего {{we}} писали друг другу по {many(n, 'сообщению', 'сообщения', 'сообщений')}, и так было {each}.") +
                            f" Последний раз {f'в {latest} году' if by_year else ru.during(latest, latest)}."), records
                return (f"{name} and I wrote most in {count(len(tied), 'year' if by_year else 'month')}, {count(n, 'message')} each. "
                        f"The latest was {latest if by_year else month_said(latest)}."), records
            if russian:
                then = f"в {ru.in_words([str(time) for time in tied])} годах" if by_year else ru.in_words([ru.during(time, time) for time in tied])
                return we_ru(name, f"больше всего {{we}} писали друг другу {then}: по {many(n, 'сообщению', 'сообщения', 'сообщений')}."), records
            return f"{name} and I wrote most in {in_words([str(time) if by_year else month_said(time) for time in tied])}: {count(n, 'message')} each.", records
        chosen = [time for time in sure(order, low, high) if low[time]]
        if not chosen:
            return None
        if russian:
            then = f"в {chosen[0]} году" if by_year else ru.during(chosen[0], chosen[0])
            said = we_ru(name, f"больше всего {{we}} писали друг другу {then}: {many(low[chosen[0]], 'сообщение', 'сообщения', 'сообщений')}.")
            rest = [f"{time if by_year else ru.month_label(time)} ({ru.thousands_ru(low[time])})" for time in chosen[1:]]
        else:
            said = f"{name} and I wrote most in {chosen[0] if by_year else month_said(chosen[0])}: {count(low[chosen[0]], 'message')}."
            rest = [f"{time if by_year else month_said(time)} ({low[time]:,})" for time in chosen[1:]]
        records = lines[chosen[0]]
    else:
        kind = one_kind(reading)
        spare = ("актив", "сам") + GOOD_RU + ("лучш", "худш", "грустн", "несчаст")
        if (leftover_ru(reading, spare) if russian else leftover(reading, GOOD | {"happiest", "saddest", "hardest", "toughest", "lowest", "unhappiest", "less"})):
            return None
        if kind is None and not reading["kinds"]:
            kind = "mood"  # "what was my best year"
        if kind is None:
            return None
        by = {}
        if kind == "mood":
            for record, moods in mood_months(found) or []:
                by.setdefault(record["day"][:4], []).append((record, moods))
            all_ = {year: together([moods for _, moods in mine]) for year, mine in by.items()}
            all_ = {year: every for year, every in all_.items() if every["good"] is not None and every["days"] >= ENOUGH[kind]}
            values = {year: every["good"] / every["days"] for year, every in all_.items()}
        else:
            for each in daily(found, kind) or []:
                by.setdefault(each[0]["day"][:4], []).append(each)
            values = {year: per_day(mine) for year, mine in by.items() if sum(each[2] for each in mine) >= ENOUGH[kind]}
        if len(values) < 2:
            return None
        order = sorted(values, key=lambda year: (values[year] if least else -values[year], year))[:3]
        top = order[0]
        near = [year for year in order[1:] if abs(values[year] - values[top]) < NEAR.get(kind, SAME_SHARE)]  # they barely differ
        records = [each[0] for each in by[top]]
        if kind == "mood":
            good, days = all_[top]["good"], all_[top]["days"]
            if russian:
                said = (f"По дневнику настроения {'самый тяжёлый' if least else 'лучший'} год {top}: «хорошо» или лучше было {good} из {days} отмеченных "
                        f"{ru.plural(days, 'дня', 'дней', 'дней')}")
            else:
                said = f"By my mood diary my {'lowest' if least else 'best'} year was {top}: {good} of the {days} days I marked were good or better"
            rest = {year: f"{year} ({all_[year]['good']} {'из' if russian else 'of'} {all_[year]['days']})" for year in order[1:]}
        else:
            noun, each_ = ("сна", "за ночь") if kind == "sleep" else ("шагов", "в день")
            verb, unit = ("slept", "a night") if kind == "sleep" else ("walked", "steps a day")
            if russian:
                said = f"{'Меньше' if least else 'Больше'} всего {noun} в {top} году: в среднем {amount(kind, values[top], True)} {each_}"
            else:
                said = f"I {verb} the {'least' if least else 'most'} in {top}: {amount(kind, values[top])} {unit} on average"
            rest = {year: f"{year} ({amount(kind, values[year], russian)})" for year in order[1:]}
        if near:
            close = [rest[year] for year in near]
            said += f", и почти столько же в {ru.in_words(close)}" if russian else f", and nearly the same in {in_words(close)}"
        said, rest = said + ".", [rest[year] for year in order[1:] if year not in near]
    if rest:
        said += f" Дальше {ru.in_words(rest)}." if russian else f" Then {in_words(rest)}."
    return said, records


# ---------- a place: how many times, how many days, when ----------

PLACE_TALK = {"trip", "trips", "visit", "visited", "days", "day", "go", "went", "been", "stay", "stayed", "spend", "spent", "there",
              "travel", "traveled", "fly", "flew", "long"}
PLACE_TALK_RU = ("стран", "поездк", "поездок", "путешеств", "отпуск", "ездил", "съездил", "посетил", "побывал", "был", "летал", "отдыхал",
                 "дн", "день", "раз", "провел", "провёл", "долг")


YEAR_TALK = {"what", "which", "year", "years", "month", "months", "date", "dates", "каком", "какие", "каких", "году", "годы", "годах", "месяце"}


def place_to(name):
    """"to" a place in Russian: "Lisbon" → "в Лиссабон", "Japan" → "в Японию", "Tokyo" → "в Токио"."""
    said = ru.place_ru(name)
    at = re.match(r"(?:во|на)(?= )", ru.place_in(name) or "")  # «на Бали», «во Францию»
    at = at.group() if at else "в"
    if not ru.is_cyrillic(said) or said.isupper():
        return f"{at} {said}"
    start, dash, end = ("", "", said) if " " in said else said.rpartition("-")  # of «Коста-Рика» only the end changes
    return f"{at} {start}{dash}" + " ".join(
        word if word in ("Папуа", "Самоа", "Никарагуа", "Антигуа", "Тонга") else word[:-2] + "ую" if word.endswith("ая")
        else word[:-1] + "у" if word.endswith("а") else word[:-1] + "ю" if word.endswith("я") else word for word in end.split(" "))


def times_said(n):
    """"once", "twice", "3 times"."""
    return "once" if n == 1 else "twice" if n == 2 else f"{n:,} times"


def at_place(found, reading):
    """My trips to one place: how many times I went, how many days I was there, and when."""
    text, russian = reading["text"], reading.get("russian")
    if reading["people"] or reading["vague"]:
        return None
    if russian:
        days = re.search(B + r"(?:сколько\s+(?:\w+\s+)?дн|как\s+долго)", text)
        counting = not days and re.search(B + r"сколько", text)
        which_year = not days and not counting and re.search(B + r"(?:каком\s+(?:году|месяце)|какие\s+годы|каких\s+годах)", text)
        asked_when = which_year or re.search(B + r"когда", text)
        rest = leftover_ru(reading, PLACE_TALK_RU)
    else:
        days = re.search(r"\bhow\s+many\s+days\b|\bhow\s+long\b", text)
        counting = not days and re.search(r"\bhow\s+many\b", text)
        which_year = not days and not counting and re.search(r"\b(?:what|which)\s+(?:years?|months?|dates?)\b", text)
        asked_when = which_year or re.search(r"\bwhen\b", text)
        rest = leftover(reading, PLACE_TALK)
    if which_year:  # "what year were we in Lisbon" asks when, in other words; its "year" is no part of the place
        rest = [word for word in rest if word not in YEAR_TALK]
    if not (days or counting or asked_when) or not rest or set(reading["kinds"]) - {"trip"}:
        return None
    if counting and "trip" not in reading["kinds"] and not re.search(r"\b(?:trips?|visit\w*)\b", text):
        return None
    if re.search(r"\b(?:first|last|latest|longest|shortest)\b", text) or re.search(B + r"(?:перв|впервые|последн|длинн|коротк)", text):
        return None  # trip_shape says those
    time = reading["times"][0] if len(reading["times"]) == 1 else None
    if len(reading["times"]) > 1:
        return None
    to = trips_to([trip for trip in trips(found) if not time or inside(trip["record"], time[1], time[2])], rest)
    if not to:
        return None
    every, named = to
    label = in_words(named)
    records = [trip["record"] for trip in every]
    months = [months_of(trip["record"]["day"])[0] for trip in every]
    if russian:
        where_in = ru.in_words([ru.place_in(name) or f"в {ru.place_ru(name)}" for name in named])
        where_to = ru.in_words([place_to(name) for name in named])
        spans = ru.in_words([ru.date(trip["span"]) for trip in every])
        if days:
            total = sum(trip["days"] for trip in every)
            verb = past(reading, "я провела", "я провёл")
            head = f"{capital(where_in)} {verb} {many(total, 'день', 'дня', 'дней')}" if verb else \
                f"{capital(where_in)} у меня {many(total, 'день', 'дня', 'дней')}"
            if len(every) > 1:
                head += f" за {many(len(every), 'поездку', 'поездки', 'поездок')}"
            return f"{head}: {spans}.", records
        if counting:
            verb = past(reading, "я ездила", "я ездил")
            months_ = ru.in_words([ru.during(month, month) for month in months])
            if verb:
                return f"{capital(verb)} {where_to} {many(len(every), 'раз', 'раза', 'раз')}: {months_}.", records
            return f"Поездок {where_to} у меня {len(every)}: {months_}.", records
        verb = past(reading, "я была", "я был")
        if len(every) == 1:
            return (f"{capital(verb)} {where_in} {spans}." if verb else f"Поездка {where_to}: {spans}."), records
        return (f"{capital(verb)} {where_in} {many(len(every), 'раз', 'раза', 'раз')}: {spans}." if verb else
                f"Поездки {where_to}: {spans}."), records
    if days:
        total = sum(trip["days"] for trip in every)
        said = f"I was in {label} for {count(total, 'day')}"
        if len(every) > 1:
            said += f" on {count(len(every), 'trip')}"
        return f"{said}: {in_words([trip['dates'] for trip in every])}.", records
    if counting:
        return f"I went to {label} {times_said(len(every))}: {in_words([month_of(month) for month in months])}.", records
    if len(every) == 1:
        return f"I was in {label} from {every[0]['dates']}.", records
    return f"I was in {label} {times_said(len(every))}: {in_words([trip['dates'] for trip in every])}.", records


def where_trips(found, reading):
    """Where I was in a time ("where was I in summer 2021", "где я была летом 2021"): my trips then, or my home when I
    took none."""
    text, russian = reading.get("asked", reading["text"]), reading.get("russian")
    if not (re.search(B + r"(?:где|куда)(?!\w)", text) if russian else re.search(r"\bwhere\b", text)):
        return None
    if "trip" not in reading["kinds"] or set(reading["kinds"]) - {"trip"} or reading["people"] or len(reading["times"]) != 1:
        return None
    if leftover_ru(reading, PLACE_TALK_RU) if russian else leftover(reading, PLACE_TALK):
        return None
    time = in_time(reading, found)
    if not time:
        return None
    every = [trip for trip in trips(found) if overlaps(trip["record"], time[1], time[2]) or overlaps({"day": last_day(trip)}, time[1], time[2])]
    if every:
        if russian:
            what = "поездка" if len(every) == 1 else "поездки"
            return opening(time, f"у меня {'была' if len(every) == 1 else 'были'} {what}: {'; '.join(trip_said_ru(trip) for trip in every)}."), \
                [trip["record"] for trip in every]
        return f"{capital(during(time[0]))} I went {in_words([trip_said(trip) for trip in every])}.", [trip["record"] for trip in every]
    homes_ = []
    for record in found:
        said = record["kind"] == "home" and HOME.match(record["text"])
        if said and month_from(said.group(2)) <= time[2] and month_from(said.group(3)) >= time[1]:
            homes_.append((said.group(1), record))
    if not homes_:
        return None
    # with no photo and no place from then, nothing says that I didn't travel
    if not any(record["kind"] in ("photos", "location history") and time[1] <= months_of(record["day"])[0] <= time[2] for record in found):
        every_home = list(dict.fromkeys(place for place, _ in homes_))
        return (opening(time, f"здесь нет ничего о том, где я была или был. Дом: {', '.join(ru.place_ru(place) for place in every_home)}.") if russian
                else f"Nothing here says where I was {during(time[0])}. Home was {in_words(every_home)}."), [record for _, record in homes_]
    if russian:
        where = ru.in_words([ru.place_in(place) or f"в {place}" for place, _ in homes_])
        return opening(time, f"поездок не было, мой дом был {where}."), [record for _, record in homes_]
    return f"{capital(during(time[0]))} I took no trips; home was {in_words([place for place, _ in homes_])}.", [record for _, record in homes_]


# ---------- how many people ----------

def how_many_people(found, reading):
    """How many people I wrote with, overall or in a time, and the three I wrote with most. "Who did I talk to in 2021?" asks
    for all of them, and gets the same answer; for the most, the last or the first of them it is another question. Group
    chats aren't people."""
    text, russian = reading["text"], reading.get("russian")
    if russian:
        asks = re.search(B + r"(?:сколько|скольк)", text) and re.search(B + r"(?:люд|человек|друз|контакт)", text)
        everyone = re.search(B + r"(?:кем|кому)(?!\w)", text) and re.search(B + "(?:" + "|".join(TALK_RU) + ")", text) \
            and not re.search(B + r"(?:больше|чаще|меньше|реже|дольше|последн|перв|впервые|давно|перестал|не(?!\w))", text)
    else:
        asks = re.search(r"\bhow\s+many\b|\bnumber\s+of\b", text) and re.search(r"\b(?:people|persons?|friends|contacts)\b", text)
        everyone = re.search(r"\bwhom?\s+(?:did|do|have|had|was|were|am)\s+i\s+(?:been\s+)?(?:text|messag|chat|talk|writ|wrote|spoke|speak)", text) \
            and not re.search(r"\b(?:most|least|fewest|first|last|latest|longest|often|more|less|not|never)\b", text)
    if not asks and not everyone:
        return None
    if reading["people"] or set(reading["kinds"]) - {"person", "messages"} or reading["vague"] or len(reading["times"]) > 1:
        return None
    if (leftover_ru(reading, TALK_RU + ("друз", "контакт", "жизн", "кем", "кому")) if russian else
            leftover(reading, {"text", "texted", "texting", "message", "messages", "messaged", "messaging", "chat", "chatted", "chatting", "talk", "talked",
                               "talking", "write", "wrote", "writing", "written", "speak", "spoke", "speaking", "spoken", "friends", "contacts", "life"})):
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    counted = counts_of_people(found, time)
    if counted is None:
        return None
    low, high, backing = counted
    wrote = [name for name in low if is_person(name) and low[name] > 0]
    unsure = any(is_person(name) and low[name] == 0 and high[name] > 0 for name in low)
    if not wrote:
        return None
    order = sorted(wrote, key=lambda name: (-low[name], name))
    top_, all_named = order[:3], len(order) <= 3
    if russian:
        number_ = ("не меньше чем с " if unsure else "с ") + many(len(wrote), "человеком", "людьми", "людьми")
        verb = past(reading, "я переписывалась", "я переписывался")
        said = opening(time, f"{verb} {number_}" if verb else f"у меня переписка {number_}")
        with_whom = all(ru.declines(name) for name in top_)
        said += ": " if all_named else ". Больше всего с " if with_whom else ". Больше всего сообщений: "
        said += ru.in_words([f"{ru.person_ru(name, 2 if with_whom else 0)} "
                             f"({ru.thousands_ru(low[name]) if n else many(low[name], 'сообщение', 'сообщения', 'сообщений')})" for n, name in enumerate(top_)]) + "."
    else:
        said = f"I wrote with {'at least ' if unsure else ''}{count(len(wrote), 'person', 'people')}"
        said = f"{capital(during(time[0]))} {said}" if time else f"{said} in my chats"
        said += ": " if all_named else ". The most were "
        said += in_words([f"{name} ({f'{low[name]:,}' if n else count(low[name], 'message')})" for n, name in enumerate(top_)]) + "."
    return said, backing(order)


# ---------- when, from my own note ----------

def when_moved(found, reading):
    """"When did I move to Lisbon?": the months my homes there begin."""
    text, russian = reading["text"], reading.get("russian")
    if russian:
        if not re.search(B + r"когда(?!\w)(?:.*\s)?(?:переехал[аи]?|переезжал[аи]?|перебрал(?:ась|ся|ись))\s+(?:обратно\s+|снова\s+)?(?:во?|на)(?!\w)", text):
            return None
    elif not re.search(r"\bwhen\b", text) or not re.search(r"\b(?:i|we)\s+(?:first\s+)?(?:move|moved)\s+(?:back\s+)?to\b", text):
        return None
    runs = []
    for record in found:
        said = record["kind"] == "home" and HOME.match(record["text"])
        if said:
            runs.append((month_from(said.group(2)), said.group(1), record))
    runs.sort(key=lambda run: run[0])
    asked = ru.plain(text)
    there = [run for run in runs if ru.plain(run[1].casefold()) in asked
             or (russian and any(ru.plain(place_to(name).casefold()) in asked for name in ru.town_spellings(run[1])))]
    if not there:
        return None
    first, place, record = there[0]
    if russian:
        months, every = [ru.in_month(run[0]) for run in there], [run[2] for run in there]
        if there[0] is runs[0]:
            begins = f"Мои данные начинаются {months[0]}, и мой дом уже был {ru.place_in(place) or f'в {place}'}."
            return begins + (f" И снова {ru.in_words(months[1:])}." if months[1:] else ""), every
        verb = past(reading, "Я переехала", "Я переехал")
        said = f"{verb} {place_to(place)} {months[0]}" if verb else f"Мой переезд {place_to(place)}: {months[0]}"
        return said + (f", и снова {ru.in_words(months[1:])}" if months[1:] else "") + ".", every
    later = in_words([month_said(run[0]) for run in there[1:]])
    every = [run[2] for run in there]
    if there[0] is runs[0]:
        if not later:
            return f"My data begins in {month_said(first)}, when {place} was already my home.", [record]
        return f"I moved back to {place} in {later}. It was my home already when my data begins, in {month_said(first)}.", every
    return f"I moved to {place} in {month_said(first)}{f', and again in {later}' if later else ''}.", every


def when_note(found, reading):
    """"When did I meet Leo?": the date of the note that says it, as a sentence (reading["top"], the best match ask.py
    found, when it is a note of mine with the question's words)."""
    text, russian = reading["text"], reading.get("russian")
    top_ = reading.get("top")
    if not top_ or top_["kind"] != "my note" or reading["times"] or reading["vague"]:
        return None
    if not (re.search(B + r"когда(?!\w)", text) if russian else re.search(r"\bwhen\b", text)):
        return None
    note = top_["text"]
    # "When did I move?" is not "Leo moved": a note that starts with somebody's name tells of them
    if (re.search(B + r"я(?!\w)", text) if russian else re.search(r"\bi\b", text)) \
            and any(is_person(person["name"]) and note.startswith(f"{person['name'].split(' ')[0]} ") for person in people(found)):
        return None
    if russian:
        return f"{capital(ru.date(when(top_['day'])))}, из моей заметки: «{note.rstrip('.')}».", [top_]
    return f"{'On' if len(top_['day']) == 10 else 'In'} {when(top_['day'])}, my note says: “{note if note[-1:] in '.!?' else note + '.'}”", [top_]


# ---------- what a person would answer (round 8): only I can tell, the last time I saw someone, my best friend, my
# work, my best month, a month I felt bad in, this day in other years ----------

# The questions only I can answer (the phone's question card asks them too): where I was born, where I grew up, my
# parents. Each with how it's asked, in English and Russian, and how a line in my own words says it: a note ("Born in
# Brno", "Место рождения: Брно") or, on the phone, my answer to the card ("Where was I born? Brno").
TOLD = (
    ("born",
     r"\bwhere\s+(?:was|were)\s+i\s+born\b|\bwhere\s+i\s+was\s+born\b|\bwhere\s+am\s+i\s+from\b|\bmy\s+(?:birth\s*place|home\s*town)\b",
     r"(?<!\w)(?:где\s+я\s+родил|место\s+(?:моего\s+)?рождения|откуда\s+я(?!\w))",
     re.compile(r"^(?:Where was I born\? |Born in |I was born in |Место рождения:? |(?:Я )?[Рр]одил(?:ась|ся) (?:в|во) )([^:]+?)\.?(?::.*)?$")),
    ("grew-up",
     r"\bwhere\s+did\s+i\s+grow\s+up\b|\bwhere\s+i\s+grew\s+up\b",
     r"(?<!\w)(?:где\s+я\s+(?:вырос|росл|рос(?!\w))|где\s+прошло\s+(?:мо[её]\s+)?детство)",
     re.compile(r"^(?:Where did I grow up\? |Grew up in |I grew up in |Город детства:? |(?:Я )?[Вв]ырос(?:ла)? (?:в|во) )([^:]+?)\.?(?::.*)?$")),
    ("parents",
     r"\bwho\s+(?:are|were)\s+my\s+parents\b|\bmy\s+parents['’]?\s+names?\b|\bmy\s+(?:mom|mother|mum|dad|father)['’]?s\s+(?:name|first\s+name|maiden\s+name)\b"
     r"|\bwhat\s+(?:is|was)\s+my\s+(?:mom|mother|mum|dad|father)\s+called\b",
     r"(?<!\w)(?:кто\s+мои\s+родители|как\s+зовут\s+(?:мою\s+|моего\s+)?(?:маму|мать|папу|отца)|имена?\s+(?:моих\s+)?родителей)",
     re.compile(r"^(?:What do I want to remember about my parents\? |О моих родителях:? )(.+)$")),
)
WHERE_RU = re.compile(r"^(?:Я )?(?:родил(?:ась|ся)|вырос(?:ла)?) (?:в|во) ", re.IGNORECASE)
TOLD_KINDS = ("my answer", "my note", "Keep note", "diary", "my line")
TOLD_UNKNOWN = {
    "born": ("My data doesn't say where I was born.", "В моих данных нет места моего рождения."),
    "grew-up": ("My data doesn't say where I grew up.", "В моих данных не сказано, где прошло моё детство."),
    "parents": ("My data doesn't say who my parents are.", "В моих данных нет имён моих родителей."),
}


def told_only(found, reading):
    """"Where was I born?": what I wrote in a note, else that my data doesn't know."""
    asked, russian = reading.get("asked") or reading["text"], reading.get("russian")
    one = next((each for each in TOLD if re.search(each[2] if russian else each[1], asked)), None)
    if not one or len(reading["people"]) > (1 if one[0] == "parents" else 0):
        return None
    told = None
    for record in found:
        if record["kind"] not in TOLD_KINDS:
            continue
        said = one[3].match(record["text"])
        if said and (told is None or record["kind"] == "my answer" or record["day"] > told[0]["day"]):
            told = (record, said.group(1).strip())
    if told is None:
        return TOLD_UNKNOWN[one[0]][1 if russian else 0], [], True
    record, words_ = told
    year = record["day"] if re.fullmatch(r"\d{4}", record["day"]) and record["day"] not in words_ else ""
    bare = re.sub(r"[.!?…]+$", "", words_)
    if WHERE_RU.match(record["text"]):
        # «Вырос в Саратове» has the place in its case, so my sentence is said whole
        mine = re.sub(r"[.!?…]+$", "", record["text"].split(": ")[0])
        return (f"Мои слова: «{mine}»{', ' + year if year else ''}." if russian else f"In my words: “{mine}”{', ' + year if year else ''}."), [record]
    if one[0] == "born":
        if russian:
            return f"Место рождения: {bare}{', ' + year if year else ''}.", [record]
        return f"I was born in {bare}{' in ' + year if year else ''}.", [record]
    if one[0] == "grew-up":
        return (f"Город детства: {bare}." if russian else f"I grew up in {bare}."), [record]
    return (f"О моих родителях, мои слова: «{bare}»." if russian else f"About my parents, in my words: “{bare}.”"), [record]


# a later line of mine with their name that tells of an end: then I don't live with them any more
ENDED_WITH = re.compile(
    r"(?<!\w)(?:died|dead|death|passed\s+away|funeral|buried|cremat\w*|broke\s+up|split\s+up|breakup|left\s+me|moved\s+out|divorc\w*|separat\w*|умер\w*|похорон\w*|не\s+стало"
    r"|погиб\w*|скончал\w*|расстал\w*|разошл\w*|развел\w*|уш(?:ел|ёл|ла)\s+от\s+меня|съехал[аи]?(?!\w))(?!\w)",
    re.IGNORECASE,
)
LIVE_WITH = re.compile(r"(?<!\w)(?:moved\s+in\s+with|live\s+with|living\s+with|съехал\w*|переехал\w*\s+к|живу\s+с|живём\s+с|живем\s+с)(?!\w)", re.IGNORECASE)
SAW_EN = r"\bwhen\b.*\blast\b.*\b(?:see|saw|seen|visit|visited)\b|\blast\s+time\s+i\s+(?:saw|visited)\b|\bwhen\s+did\s+i\s+(?:last\s+)?(?:see|visit)\b"
SAW_RU = r"(?<!\w)(?:когда\s+я\s+(?:в\s+)?последний\s+раз\s+(?:видел|виделась|виделся|был[аи]?\s+у|навещал)|когда\s+я\s+видел\w*\s+\w+\s+последний)"


def names_in(text, name):
    """Whether a line names this person by a word of their name."""
    said = {word.casefold() for word in WORD.findall(text)}
    return any(word.casefold() in said for word in WORD.findall(name) if len(word) > 1)


def last_saw(found, reading):
    """"When did I last see Leo?": that we live together, when a note of mine says I moved in with them, else that my
    data doesn't know and when we last wrote."""
    asked, russian = reading.get("asked") or reading["text"], reading.get("russian")
    if len(reading["people"]) != 1 or not re.search(SAW_RU if russian else SAW_EN, asked):
        return None
    name = reading["people"][0]
    person = next((one for one in people(found) if one["name"] == name), None)
    if not person:
        return None
    notes = [record for record in found if record["kind"] in MY_WORDS and names_in(record["text"], name)]
    home = [record for record in notes if LIVE_WITH.search(record["text"]) and not ENDED_WITH.search(record["text"])]
    if home and not any(ENDED_WITH.search(record["text"]) for record in notes[notes.index(home[-1]) + 1:]):
        day = when(home[-1]["day"])
        if russian:
            said = f"Я живу с {ru.person_ru(name, 2)}: мы съехались {ru.date(day)}." if ru.declines(name) else f"{name}: мы живём вместе, съехались {ru.date(day)}."
            return said, [home[-1], person["record"]]
        return f"I live with {name}: we moved in together on {day}.", [home[-1], person["record"]]
    last = PERSON.match(person["record"]["text"]).group(3)
    others = [record for record in notes if not LIVE_WITH.search(record["text"])]  # "Moved in with Leo" is no answer to it
    records = others[-1:] + [person["record"]]
    if russian:
        said = f"В моих данных нет нашей последней встречи с {ru.person_ru(name, 2)}." if ru.declines(name) else f"{name}: нашей последней встречи в моих данных нет."
        return f"{said} Последнее сообщение: {ru.date(last)}.", records
    return f"My data doesn't say when I last saw {name}. We last wrote on {last}.", records


BEST_FRIEND = re.compile(r"(?<!\w)(?:best\s*friend|bestie|bff|closest\s+friend|лучш\w*\s+(?:друг|подруг)\w*)", re.IGNORECASE)
WHO_TO_ME = re.compile(r"^Who (.+?) (?:is|was) to me: (.+)$")


def best_friend(found, reading):
    """"Who is my best friend?": who I said it is (on the phone), else that I haven't said, and who I wrote with most."""
    asked, russian = reading.get("asked") or reading["text"], reading.get("russian")
    if not BEST_FRIEND.search(asked) or reading["people"] or not re.search(r"(?<!\w)(?:кто|как)" if russian else r"\bwho\b|\bmy\b", asked):
        return None
    for record in found:
        said = WHO_TO_ME.match(record["text"]) if record["kind"] == "my words" else None
        if said and BEST_FRIEND.search(said.group(2)):
            if russian:
                return f"По моим словам, {said.group(1)}: «{said.group(2)}».", [record]
            return f"In my own words, {said.group(1)} is “{said.group(2)}.”", [record]
    everyone = sorted((one for one in people(found) if is_person(one["name"])), key=lambda one: -one["messages"])
    if not everyone:
        return None
    most = everyone[0]
    if russian:
        whom = f" с {ru.person_ru(most['name'], 2)}:" if ru.declines(most["name"]) else f": {most['name']},"
        return (f"Здесь пока не сказано, кто мой лучший друг. Больше всего сообщений{whom} "
                f"{ru.thousands_ru(most['messages'])}."), [most["record"]]
    return f"I haven't said who my best friend is. I wrote most with {most['name']}: {most['messages']:,} messages.", [most["record"]]


STARTED = re.compile(r"^Started as (.+?) at (.+)$")
LEFT = re.compile(r"^Left (.+)$")


def names_work(asked, at):
    """Whether a question names this place of work, in any form: «в Северной верфи» for «Северная верфь»."""
    words = lambda text: re.findall(r"[^\W_]+", ru.plain(text.casefold()))  # noqa: E731
    typed = words(asked)
    like = lambda one, word: one == word or ru.is_cyrillic(word) and len(word) >= 4 and len(word) - 1 <= len(one) <= len(word) + 2 and one.startswith(word[:-2])  # noqa: E731
    named = [word for word in words(at) if len(word) > 2]
    return bool(named) and all(any(like(one, word) for one in typed) for word in named)


def work(found, reading):
    """"Where do I work?": my latest job that LinkedIn doesn't say I left, said as LinkedIn's (I may have left and never
    closed it there), and the ones before it, newest first."""
    asked, russian = reading.get("asked") or reading["text"], reading.get("russian")
    if russian:
        asks = re.search(r"(?<!\w)(?:где\s+я\s+работа|кем\s+я\s+работа|мо(?:я|и)\s+работ|как(?:ая|ой)\s+у\s+меня\s+работ"
                         r"|(?:расскажи\w*(?:\s+мне)?|что\s+(?:ты\s+|вы\s+)?зна\w+|что\s+известно)\s+(?:об?|про)\s+мо\w+\s+работ\w*\W*$)", asked)
        moved = re.search(r"(?<!\w)(?:сменил|поменял|менял)[аи]?\s+работу", asked) and not re.search(r"(?<!\w)(?:почему|зачем)|\w{3}.*(?<!\w)когда(?!\w)", asked)
    else:
        asks = re.search(r"\bwhere\s+(?:do|did)\s+i\s+work\b|\bwhere\s+(?:am|was)\s+i\s+working\b|\bwhat(?:['’]?s|\s+is|\s+was)\s+my\s+(?:current\s+)?(?:job|work)\b|\bmy\s+jobs\b"
                         r"|^\W*(?:tell\s+me|what|how|and|what\s+do\s+you\s+know)\s+about\s+my\s+(?:current\s+)?(?:job|work)\W*$"
                         r"|\bwhat\s+do\s+i\s+do\s+for\s+(?:a\s+)?(?:living|work)\b", asked)
        # "when did I change jobs": since when I have this one. "Was I happy when I changed jobs" is about my mood
        moved = re.search(r"\b(?:did|have|had)\s+i\s+(?:(?:ever|last|first|just|really|actually)\s+)*(?:(?:change|changed|switch|switched)\s+(?:my\s+)?jobs?"
                          r"|(?:start|started|get|got|begin|began)\s+(?:my|this|the|a)\s+(?:new|current)\s+job)\b", asked) \
            and not re.search(r"\bwhy\b", asked)
    # "when did I leave my job": the newest one LinkedIn says I left
    gone = re.search(r"(?<!\w)(?:уволил(?:ся|ась)|уш(?:ел|ла)\s+с\s+(?:(?:последней|прошлой|старой)\s+)?работы)(?!\w)" if russian else
                     r"\b(?:did|have|had)\s+i\s+(?:(?:ever|last|just|really|actually)\s+)*(?:leave|left|quit)\s+(?:my|the|that)\s+(?:(?:last|old|previous)\s+)?job\b",
                     ru.fold(asked)) and not re.search(r"\bwhy\b|(?<!\w)(?:почему|зачем)|\w{3}.*(?<!\w)когда(?!\w)", asked)
    # "when did I work at Studio Kran?", «кем я работал в Северной верфи»: the job there, and never another one
    there = re.search(r"(?<!\w)(?:(?:когда|с\s+какого\s+года|в\s+как(?:ом\s+году|их\s+годах)|кем)\s+(?:я\s+)?работа(?:л|ла|ю)|как(?:ая|ой)\s+у\s+меня\s+(?:была\s+)?(?:работа|должность))\s+(?:во?|на)\s+(?!\d)" if russian else
                      r"\b(?:when|(?:what|which)\s+years?)\s+(?:did|have)\s+i\s+(?:work|worked)\s+(?:at|for)\b|\bwhat(?:['’]?s|\s+is|\s+was)\s+my\s+(?:job|role|position|title)\s+at\b", asked)
    if not (there or asks and not reading["times"] or moved or gone) or reading["people"]:
        return None
    lines = [record for record in found if record["kind"] == "LinkedIn" and (STARTED.match(record["text"]) or LEFT.match(record["text"]))]
    jobs = []
    for record in lines:
        started = STARTED.match(record["text"])
        if started:
            jobs.append({"role": started.group(1), "at": started.group(2), "record": record, "left": None})
        else:
            at = LEFT.match(record["text"]).group(1)
            job = next((one for one in reversed(jobs) if one["at"] == at and not one["left"]), None)
            if job:
                job["left"] = record
    if not jobs:
        return None
    if there:
        some = [one for one in jobs if names_work(asked, one["at"])]
        if not some:
            return None
        said_ = []
        for one in some:
            day, left = one["record"]["day"], one["left"]
            if russian:
                month = month_number(day)
                said_.append(f"{one['role']}, " + (ru.during(month, month_number(left["day"])) if left else f"с {ru.OF_MONTHS[month % 12]} {day[:4]} года"))
            else:
                said_.append(f"as {one['role']} " + (f"from {when(day)} to {when(left['day'])}" if left else f"since {when(day)}"))
        shown = [record for one in some for record in ([one["record"]] + ([one["left"]] if one["left"] else []))][::-1]
        if russian:
            return f"По LinkedIn, {some[0]['at']}: {'; '.join(said_)}.", shown
        worked = "I worked" if some[-1]["left"] else "I've worked"
        return f"LinkedIn says {worked} at {some[0]['at']} {', then '.join(said_)}.", shown
    if gone:
        old = next((one for one in reversed(jobs) if one["left"]), None)
        if old is None:
            return None
        new = next((one for one in jobs if one["record"]["day"] >= old["left"]["day"]), None)
        shown = [old["left"]] + ([new["record"]] if new else [])
        shown += [record for record in reversed(lines) if not any(record is one for one in shown)]
        if russian:
            month = lambda record: ru.during(*[month_number(record["day"])] * 2)  # noqa: E731
            return f"По LinkedIn, работа в {old['at']} закончилась {month(old['left'])}" \
                + (f", а {month(new['record'])} началась в {new['at']}." if new else "."), shown
        return f"LinkedIn says I left {old['at']} in {when(old['left']['day'])}" \
            + (f", and started at {new['at']} in {when(new['record']['day'])}." if new else "."), shown
    now = next((one for one in reversed(jobs) if not one["left"]), None)
    before = [one["at"] for one in reversed(jobs) if one is not now]
    records = list(reversed(lines))
    if now is None:
        last = jobs[-1]
        until = when(last["left"]["day"])
        if russian:
            return f"Моя последняя работа: {last['at']}, {last['role']}, до {until[-4:]} года.", records
        return f"My last job was {last['role']} at {last['at']}, until {until}.", records
    since = when(now["record"]["day"])
    if russian:
        return f"По LinkedIn, сейчас моя работа: {now['at']}, {now['role']}, с {since[-4:]} года." + (f" До этого: {ru.in_words(before)}." if before else ""), records
    return f"LinkedIn says I work at {now['at']} as {now['role']}, since {since}." + (f" Before that: {in_words(before)}." if before else ""), records


MONTH_OR_WHEN = re.compile(r"\b(?:(?:which|what)\s+month|when)\b")
MONTH_OR_WHEN_RU = re.compile(r"(?<!\w)(?:как(?:ой|ом)\s+месяц|когда)")


def which_month(found, reading):
    """"Which month did I take the most photos?", "When did I take the most photos in 2025?": the month whose photos line says
    the most."""
    asked, russian = reading.get("asked") or reading["text"], reading.get("russian")
    if russian:
        asks = MONTH_OR_WHEN_RU.search(asked) and re.search(r"(?<!\w)(?:больше\s+всего|чаще\s+всего)", asked) and re.search(r"(?<!\w)(?:фот|снимк)", asked)
    else:
        asks = MONTH_OR_WHEN.search(asked) and re.search(r"\bmost\b", asked) and re.search(r"\b(?:photos?|pictures?|pics)\b", asked)
    if not asks or reading["people"] or set(reading["kinds"]) - {"photos"}:
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    months = [record for record in found if record["kind"] == "photos" and len(record["day"]) == 7 and PHOTOS.match(record["text"])
              and (time is None or inside(record, time[1], time[2]))]
    if not months:
        return None

    def many_(record):
        return number(PHOTOS.match(record["text"]).group(1))

    order = sorted(sorted(months, key=lambda record: record["day"], reverse=True), key=lambda record: -many_(record))
    top = order[0]
    n = month_number(top["day"])
    if russian:
        return f"Больше всего фото {ru.in_month(n)}: {ru.thousands_ru(many_(top))}.", order[:3]
    return f"I took the most photos in {month_said(n)}: {many_(top):,}.", order[:3]


MOST_OR_LEAST = re.compile(r"\b(?:most|best|longest|least|worst|shortest|fewest)\b(?!\s+recent)")
MOST_OR_LEAST_RU = re.compile(r"(?<!\w)(?:больше|меньше|лучше|хуже|дольше|чаще|реже)\s+всего(?!\w)")
LEAST = re.compile(r"\b(?:least|worst|shortest|fewest)\b|(?<!\w)(?:меньше|хуже|реже)(?!\w)")


def month_of_kind(found, reading):
    """"Which month did I walk the most?", "When did I sleep worst?": the months of my sleep or steps with the highest average, or
    the lowest. A month with fewer than 7 nights or days of them is not held against the others."""
    asked, russian, kind = reading.get("asked") or reading["text"], reading.get("russian"), one_kind(reading)
    if kind not in ("sleep", "steps") or reading["people"] or len(reading["times"]) > 1 or reading["vague"]:
        return None
    if not (MONTH_OR_WHEN_RU if russian else MONTH_OR_WHEN).search(asked) or not (MOST_OR_LEAST_RU if russian else MOST_OR_LEAST).search(asked):
        return None
    if leftover_ru(reading, ("месяц", "лучш", "хуже", "меньше", "дольше", "реже")) if russian else leftover(reading, {"month", "longest", "shortest", "fewest"}):
        return None
    time = reading["times"][0] if reading["times"] else None
    values = [each for each in daily(found, kind, time[1] if time else None, time[2] if time else None) or [] if each[2] >= 7]
    if len(values) < 2:
        return None
    least = bool(LEAST.search(asked))
    order = sorted(values, key=lambda each: (each[1] if least else -each[1], each[0]["day"]))[:3]
    if order[0][1] == order[-1][1]:
        return None
    named = [month_number(each[0]["day"]) for each in order]
    verb, unit = ("slept", "a night") if kind == "sleep" else ("walked", "steps a day")
    if russian:
        noun, each_ = ("сна", "за ночь") if kind == "sleep" else ("шагов", "в день")
        rest = ru.in_words([f"{ru.month_label(n)} ({amount(kind, each[1], True)})" for n, each in zip(named[1:], order[1:])])
        return f"{'Меньше' if least else 'Больше'} всего {noun} {ru.during(named[0], named[0])}: в среднем {amount(kind, order[0][1], True)} {each_}. Дальше {rest}.", \
            [each[0] for each in order]
    rest = in_words([f"{month_said(n)} ({amount(kind, each[1])})" for n, each in zip(named[1:], order[1:])])
    return f"I {verb} the {'least' if least else 'most'} in {month_said(named[0])}: {amount(kind, order[0][1])} {unit} on average. Then {rest}.", [each[0] for each in order]


BEST_MONTH_EN = r"\b(?:best|happiest|worst|hardest|saddest|lowest)\s+months?\b|\b(?:which|what)\s+month\s+was\s+(?:my\s+|the\s+)?(?:best|happiest|worst|hardest|saddest|lowest)\b"
BEST_MONTH_RU = (r"(?<!\w)(?:лучш|счастлив|худш|тяжел|тяжёл|грустн)\w*\s+(?:\w+\s+)?месяц|"
                 r"(?<!\w)как\w*\s+месяц\s+(?:был\s+)?(?:сам\w+\s+)?(?:лучш|счастлив|худш|тяжел|тяжёл|грустн)")
LOW_MONTH = re.compile(r"(?<!\w)(?:worst|hardest|saddest|lowest|худш|тяжел|тяжёл|грустн)", re.IGNORECASE)


def best_month(found, reading):
    """"What was my best month?": the months of my mood diary with the best average, or the lowest (moods.py)."""
    asked, russian = reading.get("asked") or reading["text"], reading.get("russian")
    if not re.search(BEST_MONTH_RU if russian else BEST_MONTH_EN, asked) or reading["people"] or set(reading["kinds"]) - {"mood", "diary"}:
        return None
    time = in_time(reading, found) if reading["times"] else None
    if time is False:
        return None
    months = mood_months(found, time[1], time[2]) if time else mood_months(found)
    if not months:
        return None
    low = bool(LOW_MONTH.search(asked))
    group = best_and_lowest(months)[1 if low else 0]
    if not group:
        if russian:
            return f"Мой дневник настроения пока не говорит, какой месяц был {'самым тяжёлым' if low else 'лучшим'}.", []
        return f"My mood diary doesn't say yet which month was my {'lowest' if low else 'best'}.", []
    named = [when(record["day"]) for record in group]
    # "my best month" is one, and the next after it are said as next
    single = not re.search(r"(?<!\w)месяц(?:ы|ев|ами|ах)(?!\w)" if russian else r"\bmonths\b", asked)
    after = named[1:] if single else []
    shown = named[:1] if after else named
    if russian:
        if low:
            head = "Мой самый тяжёлый месяц" if len(shown) == 1 else "Мои самые тяжёлые месяцы"
        else:
            head = "Мой лучший месяц" if len(shown) == 1 else "Мои лучшие месяцы"
        return f"{head}: {ru.in_words([ru.date(one) for one in shown])}." + (f" Дальше {ru.in_words([ru.date(one) for one in after])}." if after else ""), group
    head = f"My {'lowest' if low else 'best'} {'month was' if len(shown) == 1 else 'months were'}"
    return f"{head} {in_words(shown)}." + (f" Next {'comes' if len(after) == 1 else 'come'} {in_words(after)}." if after else ""), group


MONTH_ASKED_EN = re.compile(r"(?<!\w)(january|february|march|april|may|june|july|august|september|october|november|december)(?!\w)")
MONTH_ASKED_RU = re.compile(r"(?<!\w)(январ|феврал|март|апрел|ма[йяе](?![^\W\d_])|июн|июл|август|сентябр|октябр|ноябр|декабр)")
MONTH_STARTS_RU = ("январ", "феврал", "март", "апрел", "ма", "июн", "июл", "август", "сентябр", "октябр", "ноябр", "декабр")
FELT_BAD = re.compile(r"(?<!\w)(?:bad|low|down|sad|sadder|unhappy|awful|terrible|lonely|depressed|anxious|stressed|upset|плох|грустн|тяжел|тяжёл|одинок|тревож|ужасн)",
                      re.IGNORECASE)
FELT_GOOD = re.compile(r"(?<!\w)(?:good|great|happy|happier|glad|wonderful|хорош|счастлив|радост|отличн)", re.IGNORECASE)


def mood_in_month(found, reading):
    """"Why did I feel so bad in November?" with no year: the November my mood diary marks lowest (or best), with the
    lines of my own from that month."""
    asked, russian = reading.get("asked") or reading["text"], reading.get("russian")
    if reading["times"] or reading["people"]:
        return None
    m = month_named(asked, russian)
    if m is None:
        return None
    bad = bool(FELT_BAD.search(asked))
    if bad == bool(FELT_GOOD.search(asked)):
        return None
    months = [(record, moods) for record, moods in mood_months(found) or [] if len(record["day"]) == 7 and int(record["day"][5:7]) == m + 1
              and moods["average"] is not None]
    if not months:
        return None
    months.sort(key=lambda item: item[0]["day"], reverse=True)
    top, moods = sorted(months, key=lambda item: item[1]["average"] if bad else -item[1]["average"])[0]
    mine = [record for record in found if record["kind"] in MY_WORDS and record["day"].startswith(top["day"])][-3:]
    n = month_number(top["day"])
    if russian:
        return (f"Самый {'тяжёлый' if bad else 'хороший'} {ru.MONTHS[m]} в моём дневнике настроения: {ru.month_label(n)}, "
                f"{mood_said(moods, True)}."), [top] + mine
    return f"My {'lowest' if bad else 'best'} {MONTH_NAMES[m]} was {month_said(n)}: {mood_said(moods)}.", [top] + mine


THIS_DAY_EN = r"\bon\s+this\s+day\b|\bthis\s+(?:day|date)\s+in\s+(?:other|past|earlier|previous)\s+years\b"
THIS_DAY_RU = r"(?<!\w)в\s+этот\s+(?:же\s+)?день"
CHAT = re.compile(r"^(.+?): “(.*)” Me: “(.*)”$")
ALONE = re.compile(r"^(?:Me (to|in) (.+?)|(.+?)(?: in (.+?))?): “(.*)”$")  # a message in no reply of mine (ask.py: said_line)


def on_this_day(found, reading):
    """"What did I do on this day?": the lines from this same day in other years, my own words first, the newest first.
    A message is of the day they wrote it, my answer of the day I answered."""
    asked, russian = reading.get("asked") or reading["text"], reading.get("russian")
    if not re.search(THIS_DAY_RU if russian else THIS_DAY_EN, asked) or reading["people"]:
        return None
    day = reading.get("day") or ""
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day):
        return None
    md = day[4:]

    def rank(record):  # an exchange says more than a message by itself
        return 0 if record["kind"] in MY_WORDS else 3 if record["kind"] != "chat" else 1 if CHAT.match(record["text"]) else 2

    def that_day(record):
        """The day of this record that is this one, or None: the day I answered, else the day they wrote."""
        return next((each for each in (record["day"], record.get("wrote") or "") if len(each) == 10 and each[4:] == md and each < day), None)

    lines = [record for record in list(found) + list(reading.get("chats") or ()) if that_day(record)]
    lines = sorted(sorted(lines, key=that_day, reverse=True), key=rank)
    named = f"{int(day[8:10])} {ru.OF_MONTHS[int(day[5:7]) - 1]}" if russian else f"{MONTH_NAMES[int(day[5:7]) - 1]} {int(day[8:10])}"
    if not lines:
        return (f"В моих данных нет ничего за {named} прошлых лет." if russian else f"Nothing in my data is from {named} in other years."), [], True
    top = lines[0]
    year = that_day(top)[:4]
    chat = CHAT.match(top["text"]) if top["kind"] == "chat" else None
    if chat and that_day(top) != top["day"]:  # only their words are from this day
        return (f"В этот день в {year} году, {chat.group(1)}: «{chat.group(2)}»." if russian
                else f"On this day in {year} {chat.group(1)} wrote to me: “{chat.group(2)}”"), lines[:5]
    alone = ALONE.match(top["text"]) if top["kind"] == "chat" and not chat else None
    if alone:
        how, whom, by, group, said = alone.groups()
        if russian:
            return f"В этот день в {year} году, {by or 'мои слова'}{f' ({whom or group})' if whom or group else ''}: «{said}».", lines[:5]
        where = f" {how} {whom}" if how else f" in {group}" if group else " to me"
        return f"On this day in {year} {by or 'I'} wrote{where}: “{said}”", lines[:5]
    if russian:
        return (f"В этот день в {year} году, мой ответ {chat.group(1)}: «{chat.group(3)}»." if chat else f"В этот день в {year} году: {top['text']}"), lines[:5]
    return (f"On this day in {year} I wrote to {chat.group(1)}: “{chat.group(3)}”" if chat else f"On this day in {year}: {top['text']}"), lines[:5]


# ---------- a whole time: what a year, a season or a month was like ----------

# Words a question about a whole time may have besides the time.
WHOLE = {"look", "looks", "looked", "sum", "summed", "summary", "summarize", "summarise", "recap", "review", "overview", "wrap", "wrapped",
         "life", "describe", "remind", "know", "story", "whole", "far", "turn", "turned", "treat", "treated", "please"}
WHOLE_RU = ("прош", "проход", "расскаж", "покаж", "опиш", "напомн", "итог", "сводк", "подвед", "обзор", "жизн", "сложил", "весь", "цел")
WHOLE_ASKED = re.compile(r"\bwhat(?:['’]?s|\s+(?:is|was|were|did|does|do|has|had|will))\b.*\blike\b|"
                         r"\bhow(?:['’]?s|\s+(?:is|was|were|did|does|has|had))\b(?!\s+i\b)|"
                         r"\b(?:tell|show|give|remind)\s+me\b|\bdescribe\b|"
                         r"\b(?:sum(?:med)?\s+up|summary|summari[sz]e|recap|review|overview|wrap\s+up|wrapped)\b")
WHOLE_ASKED_RU = re.compile(r"(?<!\w)(?:как(?:им|ой|ая|ое|ими)\s+(?:\w+\s+)?(?:был[аои]?|оказал\w*)|каков\w*|как\s+(?:\w+\s+)?(?:прош|проход|сложил)|"
                            r"расскаж|покаж|опиш|напомн|итог|сводк|подвед|обзор)")
# A question with none of these is only a time: "2026", "my 2026", "summer 2022", "мой 2019 год".
SAYS_MORE = re.compile(r"\b(?:what|how|who|whom|whose|when|where|why|which|did|do|does|was|were|am|is|are|have|has|had|will|would|can|could|"
                       r"should|i|we|you|he|she|they)\b")
SAYS_MORE_RU = re.compile(r"(?<!\w)(?:что|кто|кого|кому|кем|где|куда|когда|почему|зачем|сколько|как\w*|был[аои]?|буд\w+|я|мы|ты|вы|он|она|они|ли)(?!\w)")
MY_YEAR = re.compile(r"\b(?:my|the|this)\s+(?:past\s+|whole\s+)?year\b|(?<!\w)год(?:а|у|ом)?(?!\w)")
MONTH_OR_SEASON = re.compile(r"\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|"
                             r"nov(?:ember)?|dec(?:ember)?|winter|spring|summer|fall|autumn|months?)\b|"
                             r"(?<!\w)(?:январ|феврал|март|апрел|ма[йея](?!\w)|июн|июл|август|сентябр|октябр|ноябр|декабр|зим|весн|лет[оаеу]м?(?!\w)|осен|месяц)")
A_DAY = re.compile(r"\b\d{1,2}(?:st|nd|rd|th)?\b|\b(?:days?|weeks?|weekend|morning|evening|night)\b|(?<!\w)(?:дн|день|недел|выходн|утр|вечер|ноч)")


DID = re.compile(r"\bwhat\s+(?:did|have)\s+i\s+(?:do|done|been\s+doing)\b|\bwhat\s+was\s+i\s+doing\b|\bwhat\s+happened\b")
DID_RU = re.compile(r"(?<!\w)(?:что\s+(?:я\s+)?делал[аи]?|чем\s+(?:я\s+)?занимал(?:ась|ся)|что\s+(?:было|происходило|случилось))(?!\w)")
DOINGS = ("trip", "calendar", "LinkedIn", "book read", "watched")


def whole_time(found, reading):
    """What a year, a season or a month was like ("what was my 2026 like", "how was last summer", "my year in review",
    "2019"): where I lived, my trips, and who I wrote with most, or how many photos I took when I wrote with no one. My
    own lines from then come first behind it. "My year" is this one, and in January and February the one before."""
    asked, russian = reading.get("asked", reading["text"]), reading.get("russian")
    if reading["people"] or set(reading["kinds"]) - {"trip"}:
        return None
    if reading["kinds"] and (re.search(r"\b(?:trips?|travel\w*|vacations?|holidays?|visit\w*|fl[ey]w?|flights?|abroad)\b", asked) or russian):
        return None  # "how did 2026 go" is about the year, "how was my trip in 2025" isn't
    good = bool((GOOD_TIME_RU if russian else GOOD_TIME).search(asked))  # "was 2025 a good year", without a mood diary
    if leftover_ru(reading, WHOLE_RU + GOOD_RU if good else WHOLE_RU) if russian else leftover(reading, WHOLE | GOOD if good else WHOLE):
        return None
    # "what did I do last fall" is answered by my own lines, and by this when there are none
    did_ = bool((DID_RU if russian else DID).search(asked)) and len(reading["times"]) == 1 and reading["times"][0][2] > reading["times"][0][1] \
        and not any((record["kind"] in MY_WORDS or record["kind"] in DOINGS) and inside(record, reading["times"][0][1], reading["times"][0][2]) for record in found)
    if russian:
        if not good and not did_ and not WHOLE_ASKED_RU.search(asked) and SAYS_MORE_RU.search(asked):
            return None
    elif not good and not did_ and not WHOLE_ASKED.search(asked) and SAYS_MORE.search(asked):
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    if time is None:
        # "what was my best year" asks which one: this one is no answer to that
        if not MY_YEAR.search(asked) or ((YEAR_ASKED_RU if russian else YEAR_ASKED).search(asked) and (RANKED_RU if russian else RANKED).search(asked)):
            return None
        year = reading["today"] // 12 - (reading["today"] % 12 < 2)
        time = (str(year), year * 12, year * 12 + 11)
    label, first, last = time
    whole_years = first % 12 == 0 and last % 12 == 11
    if not whole_years and (A_DAY.search(asked) or not MONTH_OR_SEASON.search(asked)):
        return None  # a day, a week or a holiday
    lived = []
    for record in found:
        said = record["kind"] == "home" and HOME.match(record["text"])
        if said and month_from(said.group(2)) <= last and month_from(said.group(3)) >= first:
            lived.append((said.group(1), record))
    went = [trip for trip in trips(found) if inside(trip["record"], first, last)]
    counted = counts_of_people(found, time)
    chosen, wrote = [], []
    if counted:
        low, high, backing = counted
        chosen = chosen_people(low, high, True)
        wrote = backing(chosen) if chosen else []
    taken = [record for record in found if record["kind"] == "photos" and overlaps(record, first, last)]
    photos = 0 if any(not inside(record, first, last) for record in taken) else \
        sum(number(said.group(1)) for said in (PHOTOS.match(record["text"]) or PHOTOS_YEAR.match(record["text"]) for record in taken) if said)
    if not (went or chosen or photos):
        return None
    mine = [record for record in found if inside(record, first, last) and record["kind"] in MY_WORDS + ("my line",)]
    mine = [record for record in mine if record["kind"] in ("my note", "my line", "diary")] or mine
    mine.sort(key=lambda record: record["day"])
    if len(mine) > 3:  # one from the beginning, the middle and the end
        mine = [mine[0], mine[len(mine) // 2], mine[-1]]
    records = mine + [trip["record"] for trip in went] + [record for _, record in lived] + (wrote or taken)
    homes_ = list(dict.fromkeys(place for place, _ in lived))
    longest = max(went, key=lambda trip: trip["days"]) if len(went) > 3 else None
    its_year = lambda trip: f" {trip['record']['day'][:4]}" if last - first > 11 else ""  # noqa: E731  months of more than one year
    month = lambda trip, names: names[months_of(trip["record"]["day"])[0] % 12] + its_year(trip)  # noqa: E731
    if russian:
        parts_ = []
        if homes_:
            parts_.append(f"мой дом был {ru.in_words([ru.place_in(place) or f'в {ru.place_ru(place)}' for place in homes_])}")
        said_ru = lambda trip: ru.in_words([ru.place_ru(place) for place in trip["places"]]) + (  # noqa: E731
            "" if first == last else f" ({month(trip, ru.MONTHS)})")
        if longest:
            parts_.append(f"{many(len(went), 'поездка', 'поездки', 'поездок')}, самая долгая: {said_ru(longest)}")
        elif went:
            parts_.append(f"{'поездка' if len(went) == 1 else 'поездки'}: {ru.in_words([said_ru(trip) for trip in went])}")
        if chosen:
            with_whom = all(ru.declines(name) for name in chosen)
            parts_.append(f"больше всего {'переписки с ' if with_whom else 'сообщений: '}"
                          f"{ru.in_words([ru.person_ru(name, 2 if with_whom else 0) for name in chosen])}")
        elif photos:
            parts_.append(many(photos, "фотография", "фотографии", "фотографий"))
        return " ".join([opening(time, parts_[0]) + "."] + [f"{capital(part)}." for part in parts_[1:]]), records
    did = [f"lived in {in_words(homes_)}"] if homes_ else []
    if photos and not chosen:
        did.append(f"took {count(photos, 'photo')}")
    said_en = lambda trip: f"to {in_words(trip['places'])}" + ("" if first == last else f" in {month(trip, MONTH_NAMES)}")  # noqa: E731
    if longest:
        did.append(f"went on {count(len(went), 'trip')}, the longest {said_en(longest)}")
    elif went:
        did.append(f"went {in_words([said_en(trip) for trip in went])}")
    so_far = " so far" if last > reading["today"] else ""
    said = [f"{capital(during(label))}{so_far} I {in_words(did)}."] if did else []
    if chosen:
        said.append(f"{'' if did else capital(during(label)) + so_far + ' '}I wrote most with {in_words(chosen)}.")
    return " ".join(said), records


EITHER = (told_only, last_saw, best_friend, work, which_month, month_of_kind, best_month, best_year, good_time, known_for, compare_person, talked_in, two_people, mood_in_month, on_this_day, newest, birthday, where_from, lost_touch, why_moved, how_is, homes, coverage, latest_of_kind, mood_at, music, photos_in_place,
          compare_kind, averages, where_trips, at_place, how_many_people, whole_time)


SHAPES = EITHER + (compare, which_year, who, with_person, first_or_last, trip_shape, how_many, mood, trend, when_moved, when_note)


# ---------- the shapes in Russian ----------
#
# The same shapes and the same arithmetic, asked and said in Russian: the question's words are matched by their start,
# so every case form counts ("поездок", "поездки"), and the sentence is in plain Russian, in the first person, with the
# past tense of a woman or a man when the question shows which (reading["gender"]), and without a past tense otherwise.
# Names of people and places stay as the records write them. Numbers have a space between thousands ("1 240").

B = r"(?<!\w)"  # a word starts here
FILLER_RU = ("всего", "раз", "было", "есть", "вообще", "итого", "целом", "общем", "число", "количеств", "люд", "человек",
             "мои", "моих", "мой", "моя", "мое", "моем", "мне")
SAD_RU = B + r"(?:грустн|печал|тревож|тяжел|трудн|худш|плох|одинок|стресс|устал|несчаст|депресс)"
TALK_RU = ("общал", "общат", "перепис", "писал", "написал", "говорил", "поговорил", "заговорил", "разговарив", "болтал", "сообщ", "отправил", "получил", "связ",
           "слышал", "звонил")


def has_ru(pattern, text):
    return re.search(pattern, text) is not None


def leftover_ru(reading, allowed=(), names=()):
    """leftover for a Russian question: its words that start with none of the filler or `allowed` beginnings, so every
    case form of an allowed word is allowed."""
    name_words = {word.casefold() for name in names for word in WORD.findall(name)} | set(reading.get("named", ()))
    return [word for word in reading["own"] if word not in name_words and not word.startswith(FILLER_RU + tuple(allowed))]


def many(n, one, few, many_):
    """"1 поездка", "3 поездки", "1 240 сообщений"."""
    return f"{ru.thousands_ru(n)} {ru.plural(n, one, few, many_)}"


def said_during(time):
    return ru.during(time[1], time[2]) if time else ""


def opening(time, rest):
    """A sentence that starts with its time, when it has one: "В 2024 году " + rest, else rest with a capital."""
    return capital(f"{said_during(time)} {rest}" if time else rest)


def past(reading, woman, man):
    """The verb in the past tense of whoever asks, or None when the question doesn't show it."""
    return {"f": woman, "m": man}.get(reading.get("gender"))


def who_ru(found, reading):
    text = reading["text"]
    asked = re.search(B + r"(больше|чаще|меньше|реже)(?!\w)", text)
    if not re.search(B + r"(?:кто|кем|кому|кого)(?!\w)", text) or not asked or reading["people"] \
            or set(reading["kinds"]) - {"person", "messages"} or leftover_ru(reading, TALK_RU + ("обща", "пиш", "говор", "болта", "кем", "кому", "кого")):
        return None
    most = asked.group(1) in ("больше", "чаще")
    time = in_time(reading, found)
    if time is False:
        return None
    counted = counts_of_people(found, time)
    if counted is None:
        return None
    low, high, backing = counted
    chosen = chosen_people(low, high, most)
    if not chosen:
        return None
    verb = past(reading, "переписывалась", "переписывался")
    which = "Больше всего" if most else "Меньше всего"
    if not ru.declines(chosen[0]):
        said = f"{which} переписки: {chosen[0]}, {many(low[chosen[0]], 'сообщение', 'сообщения', 'сообщений')}."
    elif verb:
        said = f"{which} я {verb} с {ru.person_ru(chosen[0], 2)}: {many(low[chosen[0]], 'сообщение', 'сообщения', 'сообщений')}."
    else:
        said = f"{which} переписки у меня с {ru.person_ru(chosen[0], 2)}: {many(low[chosen[0]], 'сообщение', 'сообщения', 'сообщений')}."
    if time:
        said = f"{capital(said_during(time))} {said[0].lower()}{said[1:]}"
    if len(chosen) > 1:
        said += " Дальше " + ru.in_words([f"{ru.person_ru(name)} ({ru.thousands_ru(low[name])})" for name in chosen[1:]]) + "."
    if groups_left_out(low, chosen, most):
        said += " Групповые чаты не учитываются."
    return said, backing(in_order(low, high, chosen, most))


def with_person_ru(found, reading):
    text = reading["text"]
    if not re.search(B + r"сколько", text) or not re.search(B + r"(?:сообщ|перепис)", text) or len(reading["people"]) != 1 \
            or set(reading["kinds"]) - {"person", "messages"}:
        return None
    name = reading["people"][0]
    if leftover_ru(reading, TALK_RU + ("мы", "друг"), [name]):
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    if time is None:
        person = next((person for person in people(found) if person["name"] == name), None)
        if person is None:
            return None
        return we_ru(name, f"{{we}} написали друг другу {many(person['messages'], 'сообщение', 'сообщения', 'сообщений')}{sides(reading)}."), [person["record"]]
    counted = messages_between(found, time[1], time[2])
    if counted is None or name not in counted[0]:
        return None
    low, high, lines = counted
    if not high[name]:
        return none_with(found, name, [time], [said_during(time)], True)
    if not low[name]:
        return None  # "не меньше 0" says nothing
    number_ = many(low[name], "сообщение", "сообщения", "сообщений") if low[name] == high[name] \
        else "не меньше " + many(low[name], "сообщения", "сообщений", "сообщений")
    theirs = [record for record in lines if any(said == name for said, _ in items(record["text"]))]
    return we_ru(name, f"{said_during(time)} {{we}} написали друг другу {number_}{sides(reading)}."), theirs


def first_or_last_ru(found, reading):
    text = reading["text"]
    asked = re.search(B + r"(перв|впервые|последн|начал)", text)
    if not asked or not re.search(B + "(?:" + "|".join(TALK_RU) + ")", text) or len(reading["people"]) != 1 \
            or reading["times"] or reading["vague"] or set(reading["kinds"]) - {"person", "messages"}:
        return None
    name = reading["people"][0]
    if leftover_ru(reading, TALK_RU + ("начал",), [name]):
        return None
    person = next((person for person in people(found) if person["name"] == name), None)
    if person is None:
        return None
    said = PERSON.match(person["record"]["text"])
    first = asked.group(1) != "последн"
    which = "Первое" if first else "Последнее"
    between = f"{which} сообщение между мной и {ru.person_ru(name, 2)}" if ru.declines(name) else f"{name}, {which.lower()} сообщение"
    return f"{between}: {ru.date(said.group(2 if first else 3))}.", [person["record"]]


def trip_said_ru(trip):
    """"Токио и Киото (Япония), 5–18 апреля 2025, 14 дней": the places in Russian when the place table has them."""
    countries = f" ({ru.in_words([ru.place_ru(name) for name in trip['countries']])})" if trip["countries"] else ""
    return f"{ru.in_words([ru.place_ru(name) for name in trip['places']])}{countries}, {ru.date(trip['span'])}, {many(trip['days'], 'день', 'дня', 'дней')}"


TRIP_WORDS_RU = ("стран", "поездк", "поездок", "путешеств", "отпуск", "ездил", "съездил", "посетил", "побывал", "был", "летал",
                 "отдыхал")


TIME_IN_RU = re.compile(B + r"(?:перв\w*|последн\w*)\s+раз\s+(?:(?:я|мы)\s+)?(?:был\w*\s+)?(?:в|во|на)\s")


def trip_ru(found, reading):
    text = reading["text"]
    countries = re.search(B + r"стран", text)
    if not countries and "trip" not in reading["kinds"] and not re.search(B + r"(?:поездк|поездок|путешеств|отпуск|скольк\w*\s+(?:город|мест))", text) \
            and not TIME_IN_RU.search(text):
        return None
    if set(reading["kinds"]) - {"trip"} or reading["people"]:
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    every = [trip for trip in trips(found) if not time or inside(trip["record"], time[1], time[2])]
    if countries:
        if leftover_ru(reading, TRIP_WORDS_RU):
            return None
        names = list(dict.fromkeys(country for trip in every for country in trip["countries"]))
        if not names:
            return None
        if any(len(trip["countries"]) >= 3 for trip in every):  # a trip's record names three at most
            number_ = "не меньше " + many(len(names), "страны", "стран", "стран")
        else:
            number_ = many(len(names), "страна", "страны", "стран")
        return opening(time, f"в моих поездках {number_}: {ru.in_words([ru.place_ru(name) for name in names])}."), \
            [trip["record"] for trip in every if trip["countries"]]
    if re.search(B + r"(?:город|мест)", text) and re.search(B + r"(?:скольк|как\w*)", text):
        if leftover_ru(reading, TRIP_WORDS_RU + ("город", "мест")):
            return None
        names = list(dict.fromkeys(place for trip in every for place in trip["places"]))
        if not names:
            return None
        number_ = "не меньше " + many(len(names), "места", "мест", "мест") if any(len(trip["places"]) >= 6 for trip in every) else many(len(names), "место", "места", "мест")
        return opening(time, f"в моих поездках {number_}: {ru.in_words([ru.place_ru(name) for name in names[:12]])}{' и другие' if len(names) > 12 else ''}."), \
            [trip["record"] for trip in every]
    rest = leftover_ru(reading, TRIP_WORDS_RU)
    to = trips_to(every, rest) if rest else None  # "моя последняя поездка в Лиссабон" (read as "lisbon")
    if to:
        every = to[0]
    if re.search(B + r"сколько", text):
        if rest:
            return None
        if not every:
            return opening(time, "в моих записях нет поездок."), []
        if len(every) == 1:
            return opening(time, f"у меня 1 поездка: {trip_said_ru(every[0])}."), [every[0]["record"]]
        return opening(time, f"у меня {many(len(every), 'поездка', 'поездки', 'поездок')}. Последняя: {trip_said_ru(every[-1])}."), \
            [trip["record"] for trip in reversed(every)]
    if not every or (rest and not to):
        return None
    label = f" {ru.in_words([place_to(name) for name in to[1]])}" if to else ""
    if time:
        label += f" {said_during(time)}"
    for pattern, pick, one, several in ((r"(?:длинн|долг|продолжительн)", max, "Моя самая долгая поездка", "Мои самые долгие поездки"),
                                        (r"(?:коротк)", min, "Моя самая короткая поездка", "Мои самые короткие поездки")):
        if re.search(B + pattern, text):
            days = pick(trip["days"] for trip in every)
            tied = [trip for trip in every if trip["days"] == days]
            if len(tied) == 1:
                return f"{one}{label}: {trip_said_ru(tied[0])}.", [tied[0]["record"]]
            places = [f"{ru.in_words([ru.place_ru(name) for name in trip['places']])} ({ru.month_label(months_of(trip['record']['day'])[0])})"
                      for trip in tied]
            return f"{several}{label} длились {many(days, 'день', 'дня', 'дней')} каждая: {ru.in_words(places)}.", \
                [trip["record"] for trip in tied]
    if re.search(B + r"(?:перв|впервые|ранн)", text):
        return f"Моя первая поездка{label}: {trip_said_ru(every[0])}.", [every[0]["record"]]
    if re.search(B + r"последн", text):
        return f"Моя последняя поездка{label}: {trip_said_ru(every[-1])}.", [every[-1]["record"]]
    return None


# What "сколько" can count, as in THINGS: the words for them, the kinds, the noun in its three forms, the word for "the
# latest" that agrees with it, and whether to name them.
THINGS_RU = (
    (r"(?:книг|книж)", ("book read",), ("прочитанная книга", "прочитанные книги", "прочитанных книг"), "Последняя", True),
    (r"(?:пост|публикац|твит)", POSTS, ("пост", "поста", "постов"), "Последний", False),
    (r"(?:заметк|заметок)", ("my note", "Keep note"), ("заметка", "заметки", "заметок"), "Последняя", True),
    (r"(?:календар|событи|встреч)", ("calendar",), ("событие в календаре", "события в календаре", "событий в календаре"), "Последнее", True),
    (r"(?:ии|ai|chatgpt|gpt|чатгпт|нейросет)(?!\w)", ("AI chat",), ("чат с ИИ", "чата с ИИ", "чатов с ИИ"), "Последний", True),
)
PLATFORMS_RU = {"facebook": ("фейсбук", "facebook"), "instagram": ("инстаграм", "instagram"), "twitter": ("твиттер", "twitter")}
COUNTED_RU = ("книг", "книж", "пост", "публикац", "твит", "заметк", "заметок", "календар", "событи", "встреч", "ии", "ai",
              "chatgpt", "gpt", "чатгпт", "нейросет", "чат", "фото", "фотк", "снимк", "снимок", "сообщ", "фейсбук", "facebook",
              "инстаграм", "instagram", "твиттер", "twitter", "прочитал", "прочел", "читал", "написал", "писал", "опубликовал",
              "выложил", "сделал", "снял", "отправил", "получил", "начал", "завел", "календар", "у")


def how_many_ru(found, reading):
    text = reading["text"]
    if not re.search(B + r"сколько", text) or reading["people"]:
        return None
    asked = [thing for thing in THINGS_RU if re.search(B + thing[0], text)]
    photos = re.search(B + r"(?:фото|фотк|снимк|снимок)", text)
    messages = re.search(B + r"сообщ", text)
    if len(asked) + bool(photos) + bool(messages) != 1:
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    within = [record for record in found if not time or inside(record, time[1], time[2])]
    if leftover_ru(reading, COUNTED_RU):
        return None
    if photos:
        if time and any(PHOTOS_YEAR.match(record["text"]) and overlaps(record, time[1], time[2]) and not inside(record, time[1], time[2])
                        for record in found if record["kind"] == "photos"):
            return None
        counted = [record for record in within if record["kind"] == "photos" and (PHOTOS.match(record["text"]) or PHOTOS_YEAR.match(record["text"]))]
        total = sum(number((PHOTOS.match(record["text"]) or PHOTOS_YEAR.match(record["text"])).group(1)) for record in counted)
        return opening(time, f"у меня {many(total, 'фотография', 'фотографии', 'фотографий')}."), counted
    if messages:
        if time is None:
            everyone = people(found)
            total = sum(person["messages"] for person in everyone)
            return f"В моих чатах {many(total, 'сообщение', 'сообщения', 'сообщений')}.", [person["record"] for person in everyone]
        counted = messages_between(found, time[1], time[2])
        if counted is None or counted[0] != counted[1]:
            return None
        return opening(time, f"в моих чатах {many(sum(counted[0].values()), 'сообщение', 'сообщения', 'сообщений')}."), counted[2]
    _, kinds, forms, latest, named = asked[0]
    platforms = {kind for kind, said in zip(("Facebook post", "Instagram post", "X post"), PLATFORMS_RU.values())
                 if re.search(B + "(?:" + "|".join(said) + ")", text)}
    if kinds == POSTS and platforms:
        kinds = tuple(kind for kind in POSTS if kind in platforms)
        if len(kinds) == 1:  # "сколько постов в Facebook"
            where = kinds[0].split()[0]
            forms = tuple(f"{form} в {where}" for form in forms)
    counted = [record for record in within if record["kind"] in kinds]
    if not counted:
        return opening(time, f"в моих записях нет {forms[2]}."), []
    names = [record["text"].split(": ")[0] if record["kind"] in ("my note", "Keep note") else record["text"] for record in counted]
    said = opening(time, f"у меня {many(len(counted), *forms)}")
    if named and len(counted) <= 3:
        said += ": " + ru.in_words(names)
    elif named:
        said += f". {latest}: {names[-1]}"
    return said + ".", list(reversed(counted))


def mood_ru(found, reading):
    text = reading["text"]
    if "mood" not in reading["kinds"] or set(reading["kinds"]) - {"mood", "diary"} or reading["people"] \
            or leftover_ru(reading, ("настроен", "чувств", "счастлив", "грустн", "лучш", "худш", "трудн", "тяжел", "плох", "хорош", "измени", "поменя")):
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    if time is None and not re.search(B + r"(?:когда|счастлив\w*\s+всего|сам[аыо]|лучш|худш|трудн|тяжел|грустн|измени|поменя)", text):
        return None
    months = mood_months(found, time[1], time[2]) if time else mood_months(found)
    if not months:
        return None
    return mood_sentence(months, time, reading, bool(re.search(SAD_RU, text)))


def trend_ru(found, reading):
    text = reading["text"]
    kinds = set(reading["kinds"])
    if kinds not in ({"sleep"}, {"steps"}) or reading["times"] or reading["vague"] or reading["people"]:
        return None
    if not re.search(B + r"(?:(?:хуже|лучше|меньше|больше|раньше|прежде|теперь|сейчас|стал|чем)(?!\w)|измени|поменя)", text):
        return None
    if leftover_ru(reading, ("хуже", "лучше", "меньше", "больше", "раньше", "прежде", "теперь", "сейчас", "стал", "чем", "сплю",
                             "спать", "хожу", "гуляю", "шаг", "нынче", "измени", "поменя")):
        return None
    sleep = kinds == {"sleep"}
    pattern = SLEEP if sleep else STEPS
    months = [record for record in found if record["kind"] == ("sleep" if sleep else "steps") and len(record["day"]) == 7]
    values = []
    for record in months:
        said = pattern.match(record["text"])
        if not said:
            return None
        values.append(int(said.group(1)) * 60 + int(said.group(2)) if sleep else number(said.group(1)))
    if len(values) < 4:
        return None
    recent, earlier = sum(values[-3:]) / 3, sum(values[:-3]) / len(values[:-3])
    if sleep:
        show = lambda x: f"{int(x) // 60} ч {int(x) % 60} мин"  # noqa: E731
        unit, record_of, verb = "за ночь", "сна", past(reading, "я спала", "я спал")
    else:
        show = lambda x: many(int(x), "шаг", "шага", "шагов")  # noqa: E731
        unit, record_of, verb = "в день", "шагов", past(reading, "я проходила", "я проходил")
    near = 10 if sleep else 300
    verdict = "примерно столько же, сколько раньше" if abs(recent - earlier) <= near else "больше, чем раньше" if recent > earlier \
        else "меньше, чем раньше"
    span = lambda a, b: f"{ru.date(when(months[a]['day']))} – {ru.date(when(months[b]['day']))}"  # noqa: E731
    doing = f"{verb} в среднем" if verb else ("сон в среднем" if sleep else "в среднем")
    said = (f"За последние 3 месяца с записями {record_of}, {span(-3, -1)}, {doing} {show(recent)} {unit}. "
            f"За {many(len(values) - 3, 'месяц', 'месяца', 'месяцев')} с записями до этого, {span(0, -4)}, в среднем {show(earlier)}. "
            f"Это {verdict}.")
    return said, list(reversed(months))


def which_year_ru(found, reading):
    text = reading["text"]
    if re.search(B + r"как\w*\s+год", text) and re.search(B + r"(?:меньше|реже)(?!\w)", text):
        return fewest_trips(found, reading)
    if not re.search(B + r"как\w*\s+год", text) or not re.search(B + r"(?:больше|чаще|сам)", text):
        return None
    if reading["times"] or reading["vague"] or reading["people"]:
        return None
    asked = {"photos": has_ru(B + r"(?:фото|фотк|снимк|снимок)", text), "trips": has_ru(B + r"(?:поездк|поездок|путешеств|ездил|летал)", text),
             "posts": has_ru(B + r"(?:пост|публикац)", text), "messages": has_ru(B + r"(?:сообщ|перепис|писал)", text)}
    if sum(asked.values()) != 1 or leftover_ru(reading, ("фото", "фотк", "снимк", "снимок", "поездк", "поездок", "путешеств", "ездил",
                                                          "летал", "пост", "публикац", "сообщ", "перепис", "писал", "сделал", "снял",
                                                          "выложил", "опубликовал", "написал", "был")):
        return None
    what = next(name for name, yes in asked.items() if yes)
    counted = per_year(found, what)
    if counted is None:
        return None
    low, high, records, order, tied, chosen = counted
    top = low[order[0]]
    noun = {"photos": "фотографий", "trips": "поездок", "posts": "постов", "messages": "сообщений в моих чатах"}[what]
    if len(tied) > 1:
        return f"Больше всего {noun} в {ru.in_words(tied)} годах, по {ru.thousands_ru(top)} в каждом.", \
            [record for year in tied for record in records[year]]
    said = f"Больше всего {noun} в {chosen[0]} году: {ru.thousands_ru(top)}."
    if len(chosen) > 1:
        said += " Дальше " + ru.in_words([f"{year} ({ru.thousands_ru(low[year])})" for year in chosen[1:]]) + "."
    return said, year_backing(what, records, chosen)


def compare_ru(found, reading):
    text = reading["text"]
    if len(reading["times"]) != 2 or reading["vague"] or reading["people"]:
        return None
    if not re.search(B + r"(?:сравн|отлича|разниц|против|измени|поменя)", text):
        return None
    if set(reading["kinds"]) - {"trip", "my note", "Keep note", "person", "messages"} \
            or leftover_ru(reading, ("сравн", "отлича", "разниц", "против", "как", "чем", "измени", "поменя", "межд")):
        return None
    said, backing = [], []
    for _, first, last in sorted(reading["times"], key=lambda time: time[1]):
        within = [record for record in found if inside(record, first, last)]
        if not any(overlaps(record, first, last) for record in found):
            said.append(f"{capital(ru.during(first, last))} {'пока ' if last >= reading['today'] else ''}ничего нет.")
            continue
        counted = [(("поездка", "поездки", "поездок"), [r for r in within if r["kind"] == "trip"]),
                   (("заметка", "заметки", "заметок"), [r for r in within if r["kind"] in ("my note", "Keep note")]),
                   (("пост", "поста", "постов"), [r for r in within if r["kind"] in POSTS])]
        present = [many(len(records), *forms) for forms, records in counted if records]
        absent = [forms[2] for forms, records in counted if not records]
        for _, records in counted:
            backing += records
        messages = messages_between(found, first, last)
        if messages and messages[2] and messages[0] == messages[1]:
            present.append(many(sum(messages[0].values()), "сообщение", "сообщения", "сообщений"))
            backing += messages[2]
        head = f"{capital(ru.during(first, last))} в моих записях"
        if not present:
            said.append(f"{head} нет {ru.in_words(absent)}.")
        else:
            said.append(f"{head} {ru.in_words(present)}" + (f", {ru.in_words(absent)} нет." if absent else "."))
    return " ".join(said), backing


SHAPES_RU = EITHER + (compare_ru, which_year_ru, who_ru, with_person_ru, first_or_last_ru, trip_ru, how_many_ru, mood_ru, trend_ru,
                     when_moved, when_note)


def summarize(found, reading):
    """The summary of the first shape that fits, as {"text", "records"}, or None. `found` are the records without chat
    lines; `reading` is how ask.summary read the question:

        text     the question casefolded, short forms written out, typos corrected, its everyday times taken out
        own      its words that are its own (not stop words, kind hints, months or selecting words like "most")
        kinds    the kinds of record its everyday words point to
        times    each time it names, as (label, first month, last month)
        vague    whether it names a month or season of no year in particular
        people   the people (names from the person records) it names
        named    its own words that name those people ("ане" for Anna Berg)
        russian  whether it is asked in Russian: then the Russian shapes read it and say the sentence
        gender   "f" or "m" when a Russian question's past tense shows who asks, else None
        today    this month, as a month number
        day      today, as "YYYY-MM-DD"
        newest   whether it asks only for the newest records (ask.newest)
        anchor   for a question about how I felt around something: the record it is about (ask.summary), or None
        top      for a question that asks when: the record the search puts first, or None
        asked    the whole question casefolded, short forms written out, with its times and kind phrases still in it

    "alone" in the answer says the sentence stands alone: it says the records don't know, and none are shown under it.

    "How many trips did I take in 2021 and 2022?" gets a sentence for each time, when every one of them has one.
    """
    russian = reading.get("russian")
    if not russian and re.search(r"[а-яё]", reading["text"]):
        return None  # an English question with Russian words in it: no shape reads it

    def first_shape(reading):
        for shape in SHAPES_RU if russian else SHAPES:
            found_ = shape(found, reading)
            if found_:
                text, records, *alone = found_
                return {"text": text, "records": records, "alone": bool(alone and alone[0])}
        return None

    said = first_shape(reading)
    if said or reading["vague"] or len(reading["times"]) not in (2, 3) \
            or (COMPARING_RU if russian else COMPARING).search(reading["text"]) or CHANGED.search(reading["text"]):
        return said
    each = [first_shape({**reading, "times": [time]}) for time in sorted(reading["times"], key=lambda time: time[1])]
    if not all(each) or any(one["alone"] for one in each):
        return None
    texts = [one["text"] for one in each]
    ending = re.search(r"; [^;.]+\.$", texts[0])  # "my data doesn't say who wrote how many" is said once, at the end
    if ending and all(text.endswith(ending.group()) for text in texts):
        texts = [text[:-len(ending.group())] + "." for text in texts[:-1]] + texts[-1:]
    records = {id(record): record for one in each for record in one["records"]}
    return {"text": " ".join(texts), "records": list(records.values()), "alone": False}
