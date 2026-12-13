"""Answers from my numbers: one or two plain sentences that count, add up or compare what the records already say, with
the records behind them. No model is used and nothing is guessed. A question that isn't one of the shapes below, or
whose numbers the records don't hold, gets no summary, and Ask shows the matching records as before.

    who I wrote with most or least           when I was happiest, and how many months were good or bad
    my first, last, longest or shortest trip  whether I sleep or walk less than before
    how many trips, countries, books, posts   which year had the most photos, trips, posts or messages
    how many messages with someone            two times side by side ("this year with last year")
    when I first or last wrote with someone

ask.summary reads the question (its times, its people, its words) and calls summarize here; this module only does the
arithmetic, so it doesn't need the search. The phone's port is mobile/src/core/answers.ts. Standard library only.
"""
import re

MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
SHORT = [name[:3] for name in MONTH_NAMES]
TOP_PEOPLE = 6  # a monthly "messages" line names at most this many people (ask.records: top(people, 6))
MOODS = ("rad", "good", "meh", "bad", "awful")  # the mood diary's own words, best first
WORD = re.compile(r"[^\W_]+")

PERSON = re.compile(r"^(.*): first message (.+?), last message (.+?), ([\d,]+) messages$")
ITEM = re.compile(r"(.+?) \(([\d,]+)\)(?:, |$)")
TRIP = re.compile(r"^Trip to (.*?), ((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d.*?\d{4}), (\d+) days, ([\d,]+) photos(?:: .*)?$")
COUNTRIES = re.compile(r"^(.*) \(([^()]*)\)$")
PHOTOS = re.compile(r"^([\d,]+) photos?(?:, taken in .*)?$")
PHOTOS_YEAR = re.compile(r"^([\d,]+) photos? dated only by the year in their name$")
MOOD = re.compile(r"^Mood mostly (.+) \(\d+ days?\)$")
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
    return items[0] if len(items) == 1 else ", ".join(items[:-1]) + " and " + items[-1]


def count(n, word, many=None):
    """"1 trip", "5 trips", "1,240 messages"."""
    return f"{n:,} {word if n == 1 else many or word + 's'}"


def during(label):
    """"in 2023", "in March 2021", "from June to August 2026"."""
    return f"from {label}" if " to " in label else f"in {label}"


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
    """The question's own words that a shape doesn't account for: not filler, not `allowed`, not a word of `names`."""
    name_words = {word.casefold() for name in names for word in WORD.findall(name)}
    return [word for word in reading["own"] if word not in FILLER and word not in allowed and word not in name_words]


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
                    "dates": said.group(2).replace(" – ", " to ").replace("–", " to "), "days": int(said.group(3))})
    return out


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

def who(found, reading):
    """Who I wrote with most or least: overall from each person's record, in a time from the monthly lines."""
    text = reading["text"]
    asked = re.search(r"\b(most|least|fewest)\b", text)
    if not re.search(r"\bwho(?:m)?\b", text) or not asked or reading["people"] or set(reading["kinds"]) - {"person", "messages"} \
            or leftover(reading, {"text", "texted", "message", "messages", "chat", "chatted", "talk", "talked", "spoke", "speak"}):
        return None
    most = asked.group(1) == "most"
    time = in_time(reading, found)
    if time is False:
        return None
    if time is None:
        everyone = {person["name"]: person for person in people(found)}
        low = high = {name: person["messages"] for name, person in everyone.items()}
        backing = lambda names: [everyone[name]["record"] for name in names]  # noqa: E731
    else:
        counted = messages_between(found, time[1], time[2])
        if counted is None:
            return None
        low, high, lines = counted
        backing = lambda names: lines  # noqa: E731
    names = [name for name in low if is_person(name) and (most or high[name] > 0)]
    order = sorted(names, key=lambda name: -low[name]) if most else sorted(names, key=lambda name: high[name])
    chosen = sure(order, low, high, most)
    if not chosen or low[chosen[0]] == 0:
        return None
    said = f"I wrote {'most' if most else 'least'} with {chosen[0]}: {count(low[chosen[0]], 'message')}."
    if time:
        said = f"{capital(during(time[0]))} {said}"
    if len(chosen) > 1:
        said += " Then " + in_words([f"{name} ({low[name]:,})" for name in chosen[1:]]) + "."
    return said, backing(chosen)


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
        return f"{name} and I wrote {count(person['messages'], 'message')} to each other.", [person["record"]]
    counted = messages_between(found, time[1], time[2])
    if counted is None or name not in counted[0]:
        return None
    low, high, lines = counted
    least = "" if low[name] == high[name] else "at least "
    theirs = [record for record in lines if any(said == name for said, _ in items(record["text"]))]
    return f"{capital(during(time[0]))} {name} and I wrote {least}{count(low[name], 'message')} to each other.", theirs


def first_or_last(found, reading):
    """When I first or last wrote with one person, from their record."""
    text = reading["text"]
    asked = re.search(r"\b(first|last|latest|most\s+recently)\b", text)
    if not asked or not re.search(r"\b(?:talk\w*|text\w*|messag\w*|chat\w*|wr[io]te|writ\w*|spoke|speak\w*|heard?|contact\w*)\b", text) \
            or len(reading["people"]) != 1 or reading["times"] or reading["vague"] or set(reading["kinds"]) - {"person", "messages"}:
        return None
    name = reading["people"][0]
    if leftover(reading, {"text", "texted", "message", "messages", "contact", "contacted", "hear", "heard", "spoke", "speak"}, [name]):
        return None
    person = next((person for person in people(found) if person["name"] == name), None)
    if person is None:
        return None
    said = PERSON.match(person["record"]["text"])
    first = asked.group(1) == "first"
    return (f"The {'first' if first else 'last'} message between {name} and me was on {said.group(2 if first else 3)}.",
            [person["record"]])


def trip_shape(found, reading):
    """My first, last, longest or shortest trip, how many trips, and the countries of my trips."""
    text = reading["text"]
    countries = re.search(r"\bcountr(?:y|ies)\b", text)
    if not countries and "trip" not in reading["kinds"] and not re.search(r"\b(?:trips?|journeys?)\b", text):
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
    # what's left of the question has to be in the trip: "my last trip to Lisbon" (not "my last trip with Leo")
    rest = leftover(reading, {"trip", "trips", "journey", "journeys", "visit", "visited"})
    if rest:
        every = [trip for trip in every if set(rest) <= {word.casefold() for word in WORD.findall(trip["record"]["text"])}]
    if re.search(r"\bhow\s+many\b|\bnumber\s+of\b", text):
        if rest:
            return None
        if not every:
            return f"My records have no trips{label}.", []
        said = f"I went on {count(len(every), 'trip')}{label}"
        said += f": {trip_said(every[0])}." if len(every) == 1 else f". The latest was {trip_said(every[-1])}."
        return capital(said), [trip["record"] for trip in reversed(every)]
    if not every:
        return None
    if rest:  # "my last trip to Lisbon": the places and countries the question names, as the records write them
        named = [name for trip in every for name in trip["places"] + trip["countries"]
                 if {word.casefold() for word in WORD.findall(name)} & set(rest)]
        label = f" to {in_words(list(dict.fromkeys(named)))}{label}"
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
    (r"\b(?:ai|chatgpt|gpt)\b", ("AI chat",), "I started", "AI chat", "AI chats", True),
)
PLATFORMS = {"facebook": "Facebook post", "instagram": "Instagram post", "twitter": "X post", "x": "X post"}


def how_many(found, reading):
    """How many books, posts, notes, calendar events or AI chats (counted one by one), or photos or messages (added up
    from the monthly lines, when they state the number)."""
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
    allowed = {word for word in reading["own"] if re.fullmatch(r"posts?|tweets?|notes?|events?|appointments?|ai|chatgpt|gpt|chats?|"
                                                                r"photos?|pictures?|messages?|texts?|calendar|" + "|".join(PLATFORMS), word)}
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
    counted = [record for record in within if record["kind"] in kinds]
    if not counted:
        return f"My records have no {nouns}{label}.", []
    names = [record["text"].split(": ")[0] if record["kind"] == "my note" else record["text"] for record in counted]
    said = f"{verb} {count(len(counted), noun)}{label}"
    if named and len(counted) <= 3:
        said += ": " + in_words(names)
    elif named:
        said += f". The latest was {names[-1]}"
    return said + ".", list(reversed(counted))


def mood(found, reading):
    """How many months of a time were mostly good, bad and so on, and the best and the hardest of them, from the mood
    diary's own words (MOODS). "When was I happiest" with no time looks at every month."""
    text = reading["text"]
    if "mood" not in reading["kinds"] or set(reading["kinds"]) - {"mood", "diary"} or reading["people"] or leftover(reading, {"how"}):
        return None
    time = in_time(reading, found)
    if time is False:
        return None
    if time is None and not re.search(r"\bwhen\s+was\s+i\b|\bhappiest\b|\bsaddest\b|\b(?:best|worst|hardest)\b", text):
        return None
    months = [record for record in found if record["kind"] == "mood" and (not time or inside(record, time[1], time[2]))]
    said = [MOOD.match(record["text"]) for record in months]
    if not months or not all(found_ and found_.group(1) in MOODS for found_ in said):
        return None
    word = {id(record): found_.group(1) for record, found_ in zip(months, said)}
    counts = {mood_: sum(1 for record in months if word[id(record)] == mood_) for mood_ in MOODS}
    head = f"{capital(during(time[0]))} my" if time else "My"
    kept = [mood_ for mood_ in MOODS if counts[mood_]]
    if len(kept) == 1:
        all_ = "all " if len(months) > 1 else ""
        return f"{head} mood diary covers {count(len(months), 'month')}, {all_}mostly {kept[0]}.", months
    sentence = f"{head} mood diary covers {count(len(months), 'month')}: " + in_words([f"{counts[m]} mostly {m}" for m in kept]) + "."
    best = [record for record in months if word[id(record)] == kept[0]]
    hardest = [record for record in months if word[id(record)] == kept[-1]]

    def which(group, name):
        if len(group) > 3:
            return f"{name} were {count(len(group), 'month')}"
        return f"{name} {'month was' if len(group) == 1 else 'months were'} {in_words([when(record['day']) for record in group])}"

    others = [record for record in months if record not in best and record not in hardest]
    if re.search(SAD, text):  # asked about the hard times: those first
        return sentence + f" {which(hardest, 'The hardest')} (mostly {kept[-1]}), and {which(best, 'the best')} (mostly {kept[0]}).", \
            hardest + best + others
    return sentence + f" {which(best, 'The best')} (mostly {kept[0]}), and {which(hardest, 'the hardest')} (mostly {kept[-1]}).", best + hardest + others


def trend(found, reading):
    """Whether I sleep or walk more or less than before: the latest three months with a record against all the months
    with a record before them, each as the average of its monthly averages."""
    text = reading["text"]
    kinds = set(reading["kinds"])
    if kinds not in ({"sleep"}, {"steps"}) or reading["times"] or reading["vague"] or reading["people"]:
        return None
    if not re.search(r"\b(?:worse|better|less|more|fewer|than|used\s+to|before|anymore|nowadays|compared?)\b", text):
        return None
    if leftover(reading, {"worse", "better", "less", "fewer", "used", "before", "now", "nowadays", "anymore", "these", "days", "much"}):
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
    if not re.search(r"\b(?:which|what)\s+year\b|\bbusiest\s+year\b", text) or not re.search(r"\b(?:most|more|busiest)\b", text):
        return None
    if reading["times"] or reading["vague"] or reading["people"]:
        return None
    asked = {"photos": bool(re.search(r"\b(?:photos?|pictures?)\b", text)), "trips": bool(re.search(r"\b(?:trips?|travel\w*)\b", text)),
             "posts": bool(re.search(r"\b(?:posts?|posted)\b", text)), "messages": bool(re.search(r"\b(?:messages?|texts?|texted)\b", text))}
    if sum(asked.values()) != 1 or leftover(reading, {"photo", "photos", "picture", "pictures", "trip", "trips", "post", "posts",
                                                      "posted", "message", "messages", "text", "texts", "texted", "busiest"}):
        return None
    what = next(name for name, yes in asked.items() if yes)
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
    doing = {"photos": "I took the most photos", "trips": "I went on the most trips", "posts": "I wrote the most posts",
             "messages": "My chats had the most messages"}[what]
    if len(tied) > 1:
        return f"{doing} in {in_words(tied)}: {top:,} each.", [record for year in tied for record in records[year]]
    chosen = sure(order, low, high)
    said = f"{doing} in {chosen[0]}: {top:,}."
    if len(chosen) > 1:
        said += " Then " + in_words([f"{year} ({low[year]:,})" for year in chosen[1:]]) + "."
    if what == "photos":  # the months with the most photos first
        return said, sorted(records[chosen[0]], key=lambda record: -number((PHOTOS.match(record["text"]) or PHOTOS_YEAR.match(record["text"])).group(1)))
    return said, records[chosen[0]]


def compare(found, reading):
    """Two times side by side: the trips, notes and posts of each, and the messages when the monthly lines state them
    all. A time with no records at all says so."""
    text = reading["text"]
    if len(reading["times"]) != 2 or reading["vague"] or reading["people"]:
        return None
    if not re.search(r"\b(?:compar\w*|versus|vs|difference|differ)\b", text):
        return None
    if set(reading["kinds"]) - {"trip", "my note", "Keep note", "person", "messages"} or leftover(reading, {"how", "does", "do"}):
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


SHAPES = (compare, which_year, who, with_person, first_or_last, trip_shape, how_many, mood, trend)


def summarize(found, reading):
    """The summary of the first shape that fits, as {"text", "records"}, or None. `found` are the records without chat
    lines; `reading` is how ask.summary read the question:

        text     the question casefolded, short forms written out, typos corrected, its everyday times taken out
        own      its words that are its own (not stop words, kind hints, months or selecting words like "most")
        kinds    the kinds of record its everyday words point to
        times    each time it names, as (label, first month, last month)
        vague    whether it names a month or season of no year in particular
        people   the people (names from the person records) it names
        today    this month, as a month number
    """
    if re.search(r"[а-яё]", reading["text"]):
        return None  # the sentences are English; a question in Russian is answered with the records alone
    for shape in SHAPES:
        found_ = shape(found, reading)
        if found_:
            text, records = found_
            return {"text": text, "records": records}
    return None
