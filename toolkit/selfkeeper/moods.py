"""A month of my mood diary, as Ask reads it: how many days, how many of each mood, their average, and the month's mood in
words that are true. The same as mobile/src/core/moods.ts. "Mostly" is said only for more than half the days; a tie names
both. My best and lowest months go by the average of the days I marked, by the same rule as What made me
well (well.py).

Ask's record for a month carries its days ("moods"), so an answer can count the days of one trip, not the whole month. A
record without them (made by hand) is read from its words. Moods added up are {"days", "times", "average", "good"}: how
many days, [(mood, days)] with the most first, the average (5 the best; None when no mood is a number or a word I know),
and how many days were good or better (None when moods are numbers on a scale I don't know). Standard library only."""
import re
from collections import Counter

try:  # installed with pip: part of the selfkeeper package
    from . import words as ru
    from .well import mood_months, ranked
except ImportError:  # run as a script from this folder
    import words as ru
    from well import mood_months, ranked

# Mood words with their numbers, as What made me well has them (well.py: WORDS).
WORDS = {"rad": 5, "great": 5, "good": 4, "meh": 3, "okay": 3, "ok": 3, "bad": 2, "awful": 1, "terrible": 1}
PLAIN = {"rad": "very good", "meh": "okay", "ok": "okay"}  # the mood app's own words said plainly
RUSSIAN = {"very good": "очень хорошо", "great": "отлично", "good": "хорошо", "okay": "так себе", "bad": "плохо", "awful": "ужасно",
           "terrible": "ужасно"}


def plain_mood(mood):
    return PLAIN.get(mood.strip().casefold(), mood.strip())


def mood_ru(mood):
    return RUSSIAN.get(mood.casefold(), mood)


def mood_number(mood):
    text = mood.strip().replace(",", ".")
    if re.fullmatch(r"[+-]?(\d+(\.\d*)?|\.\d+)", text):
        return float(text)
    return WORDS.get(text.casefold(), 5 if text.casefold() == "very good" else None)


def add_up(moods):
    """The moods of some days, added up."""
    rated = [number for number in map(mood_number, moods) if number is not None]
    numbers = any(re.match(r"[+-]?[\d.]", mood.strip()) for mood in moods)
    return {"days": len(moods), "times": Counter(map(plain_mood, moods)).most_common(), "average": sum(rated) / len(rated) if rated else None,
            "good": None if numbers or len(rated) < len(moods) else sum(1 for number in rated if number >= 4)}


TOLD = re.compile(r"^Mood (?:mostly|most often) (.+) \((\d+) days?\)$")
TIED = re.compile(r"^Mood as often (.+) as (.+) \((\d+) days?\)$")


def moods_of(record):
    """The moods of a month's record, or None when it can't be read."""
    if "moods" in record:
        return add_up([mood for _, mood in record["moods"]]) if record["moods"] else None
    told = TOLD.match(record["text"])
    if told:
        return add_up([told.group(1)] * int(told.group(2)))
    tied = TIED.match(record["text"])
    return add_up([tied.group(1 + n % 2) for n in range(int(tied.group(3)))]) if tied else None


def moods_within(records, first, last):
    """The moods of the days from `first` to `last`, of all the months given; None when no such day is marked."""
    days = [mood for record in records for day, mood in record.get("moods", ()) if first <= day <= last]
    return add_up(days) if days else None


def together(every):
    """All of them together."""
    times, total, rated = Counter(), 0, 0
    for one in every:
        for mood, n in one["times"]:
            times[mood] += n
        if one["average"] is not None:
            total += one["average"] * one["days"]
            rated += one["days"]
    return {"days": sum(one["days"] for one in every), "times": times.most_common(), "average": total / rated if rated else None,
            "good": None if any(one["good"] is None for one in every) else sum(one["good"] for one in every)}


def listed(items, word):
    return "".join(items) if len(items) < 2 else f"{', '.join(items[:-1])} {word} {items[-1]}"


def mood_said(moods, russian=False):
    """The moods said only as far as the days go: "mostly good" for more than half of them, "most often good" for the
    first place with less, "as often very good as okay" for a tie (selfkeeper.py: mood_words)."""
    if moods["good"] is None and all(re.fullmatch(r"[+-]?[\d.,]+", mood) for mood, _ in moods["times"]):
        average = f"{moods['average'] or 0:.1f}"
        return f"в среднем {average.replace('.', ',')}" if russian else f"{average} on average"
    most = moods["times"][0][1]
    top = [f"«{mood_ru(mood)}»" if russian else mood for mood, n in moods["times"] if n == most]
    if len(top) == 1:
        if most * 2 > moods["days"]:
            return f"{'в основном' if russian else 'mostly'} {top[0]}"
        return f"{'чаще всего' if russian else 'most often'} {top[0]}"
    if len(top) == 2:
        return f"одинаково часто {top[0]} и {top[1]}" if russian else f"as often {top[0]} as {top[1]}"
    if russian:
        return f"по {most} {ru.plural(most, 'дню', 'дня', 'дней')}: {listed(top, 'и')}"
    return f"{listed(top, 'and')}, {most} day{'' if most == 1 else 's'} each"


def days_by_mood(moods, russian=False):
    """"98 were very good, 190 good and 8 awful": the days by mood, the best first."""
    order = sorted(moods["times"], key=lambda item: (-(mood_number(item[0]) or 0), -item[1]))
    if russian:
        return listed([f"«{mood_ru(mood)}» {n}" for mood, n in order], "и")
    return listed([f"{n} {mood}" if i else f"{n} {'was' if n == 1 else 'were'} {mood}" for i, (mood, n) in enumerate(order)], "and")


def best_and_lowest(months):
    """My best and lowest months of some [(record, moods)], by the one rule What made me well has (well.py: mood_months,
    ranked), the clearest first, three at most. None when too few months have enough days, or every month's average is the
    same."""
    records = {record["day"]: record for record, _ in months if len(record["day"]) == 7}
    days = {record["day"]: [(record["day"], number if (number := mood_number(mood)) is not None else mood) for mood, n in moods["times"] for _ in range(n)]
            for record, moods in months if record["day"] in records}
    rated = mood_months(days)
    if len({month[1] for month in rated}) < 2:
        return [], []
    best, lowest = ([records[month] for month in ranked(rated, kind)[:3]] for kind in ("good", "hard"))
    return best, lowest
