#!/usr/bin/env python3
"""What made me well: my good and hard months, from my mood diary, set beside the rest of my life.

    python well.py EXPORTS

A month counts when the diary has 5 or more days with a mood in it. A good month is one in the top third of my own
months, a hard month one in the bottom third: it's my own range, not a scale. Then the months are set side by side:
with a trip and without, when I slept or walked more and less than I usually do, who I wrote to most, where I worked and
where I lived. Each line only counts ("Months with a trip: 2 of 3 were good"). It shows what went together, not what
caused what, and it doesn't diagnose or predict anything. With fewer than 6 months of moods there is nothing to say.
The phone does the same (mobile/src/core/well.ts). Standard library only.
"""
import argparse
import sys
from collections import Counter
from pathlib import Path

try:  # installed with pip: part of the lifekeeper package
    from . import lifekeeper, places
except ImportError:  # run as a script from this folder
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import lifekeeper  # noqa: E402
    import places  # noqa: E402

WORDS = {"rad": 5, "great": 5, "good": 4, "meh": 3, "okay": 3, "ok": 3, "bad": 2, "awful": 1, "terrible": 1}  # Daylio's words, and a few like them
MIN_DAYS = 5     # a month counts with this many days of moods, or nights of sleep, or days of steps
MIN_MONTHS = 6   # fewer months than this say nothing
MIN_SIDE = 2     # two things are set side by side only when each has this many months
MOST = 3         # how many people, jobs or homes are set side by side


def mood_number(mood):
    """A mood as a number: the number it is, or Daylio's word for it. None for a word I don't know."""
    text = str(mood).strip().replace(",", ".")
    try:
        return float(text)
    except ValueError:
        return WORDS.get(text.casefold())


def scored(moods):
    """month → (average mood, days), for the months with enough days."""
    out = {}
    for month, days in moods.items():
        numbers = [number for number in (mood_number(mood) for _, mood in days) if number is not None]
        if len(numbers) >= MIN_DAYS:
            out[month] = (sum(numbers) / len(numbers), len(numbers))
    return out


def jobs(work):
    """company → (first month, last month) from LinkedIn's lines ("Started as Designer at Studio Kran", "Left Studio Kran")."""
    spans = {}
    for month in sorted(work):
        for _, text in work[month]:
            if text.startswith("Left "):
                company = text[5:]
                spans[company] = (spans.get(company, (month, ""))[0], month)
            elif text.startswith("Started") and " at " in text:
                company = text.split(" at ", 1)[1]
                spans.setdefault(company, (month, "9999-12"))
    return spans


def averages(by_month, months):
    """month → the average a day (whole, rounded down), for the months with enough days."""
    return {month: sum(by_month[month].values()) // len(by_month[month]) for month in months if len(by_month.get(month, ())) >= MIN_DAYS}


def well(life):
    """{"months": [[month, average mood, days, "good" | "hard" | ""]], "sides": [{"what", "sides": [[label, months,
    good, hard]]}]}, or None when the mood diary has fewer than 6 months. `life` is what lifekeeper.build read."""
    months = scored(life.moods)
    if len(months) < MIN_MONTHS:
        return None
    order = sorted(months, key=lambda month: (months[month][0], month))
    third = len(order) // 3
    hard, good = set(order[:third]), set(order[-third:])
    each = sorted(months)

    def side(label, some):
        return [label, len(some), sum(1 for month in some if month in good), sum(1 for month in some if month in hard)]

    sides = []

    def beside(what, groups):
        """One comparison, when at least two of its groups have enough months."""
        groups = [(label, some) for label, some in groups if len(some) >= MIN_SIDE]
        if len(groups) >= 2:
            sides.append({"what": what, "sides": [side(label, some) for label, some in groups]})

    away = [month for month in each if any(trip["start"][:7] <= month <= trip["end"][:7] for trip in life.trips)]
    beside("Trips", [("Months with a trip", away), ("Months without one", [month for month in each if month not in away])])

    for what, by_month, more, less in (("Sleep", life.sleep, "Months I slept more", "Months I slept less"),
                                       ("Steps", life.steps, "Months I walked more", "Months I walked less")):
        usual = averages(by_month, each)
        ranked = sorted(usual, key=lambda month: (usual[month], month))
        half = len(ranked) // 2
        beside(what, [(more, sorted(ranked[half:])), (less, sorted(ranked[:half]))])

    most = {}  # the person I wrote with most that month, group chats apart
    for month in each:
        people = Counter({person: count for person, count in life.talk.get(month, {}).items() if not person.endswith(" (group)")})
        if people:
            most.setdefault(people.most_common(1)[0][0], []).append(month)
    beside("People", [(f"Months I wrote most with {person}", some) for person, some in sorted(most.items(), key=lambda item: -len(item[1]))[:MOST]])

    spans = jobs(life.work)
    at = {}
    for month in each:
        held = [company for company, (first, last) in spans.items() if first <= month <= last]
        if held:
            at.setdefault(max(held, key=lambda company: spans[company][0]), []).append(month)  # the job I started last
    beside("Work", [(f"Months at {company}", some) for company, some in sorted(at.items(), key=lambda item: -len(item[1]))[:MOST]])

    home = places.homes(life.located, life.told_homes) if life.located else {}
    lived = {}
    for month in each:
        if home.get(month):
            lived.setdefault(home[month], []).append(month)
    beside("Homes", [(f"Months in {town}", some) for town, some in sorted(lived.items(), key=lambda item: -len(item[1]))[:MOST]])

    return {"months": [[month, months[month][0], months[month][1], "good" if month in good else "hard" if month in hard else ""] for month in each],
            "sides": sides}


def line(side):
    """"Months with a trip: 2 of 3 were good, 0 hard"."""
    label, count, good, hard = side
    return f"{label}: {good} of {count} were good, {hard} hard"


CLEAR_MONTHS = 5  # a side is named only with this many months
CLEAR_GAP = 2     # and with this many more good than hard months, or hard than good
NOTHING = "Nothing stood out between my good and hard months yet."
HAD = {"Months with a trip": "a trip", "Months without one": "no trip", "Months I slept more": "more sleep",
       "Months I slept less": "less sleep", "Months I walked more": "more walking", "Months I walked less": "less walking"}


def had(label):
    """What a side's months had, in a few words: "a trip", "less walking", "my job at Studio Kran"."""
    if label in HAD:
        return HAD[label]
    for start, words in (("Months I wrote most with ", "the most messages with "), ("Months at ", "my job at "), ("Months in ", "my home in ")):
        if label.startswith(start):
            return words + label[len(start):]
    return label


def listed(parts):
    return parts[0] if len(parts) < 2 else f"{', '.join(parts[:-1])} and {parts[-1]}"


def plainly(sides):
    """One or two plain sentences from the counts. Good and hard months are the same number (a third each), so a side
    leans one way when it has more of one than the other. It's named only when that's clear: at least 5 months on that
    side, and at least 2 more good than hard months (or hard than good) and at least a third of its months more. It says
    what went together, never "because", and diagnoses nothing. The phone does the same (well.ts: plainly)."""
    good, hard = [], []
    for beside in sides:
        for label, months, g, h in beside["sides"]:
            gap = abs(g - h)
            if months < CLEAR_MONTHS or gap < CLEAR_GAP or gap * 3 < months:
                continue
            (good if g > h else hard).append(had(label))
    out = []
    if good:
        out.append(f"My good months more often had {listed(good)}.")
    if hard:
        out.append(f"My hard months more often had {listed(hard)}.")
    return out or [NOTHING]


def main():
    parser = argparse.ArgumentParser(description="What made me well: my good and hard months, set beside the rest of my life.")
    parser.add_argument("exports", help="the folder with your exports (the same one Selfkeeper reads)")
    args = parser.parse_args()
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    found = well(lifekeeper.build(args.exports, []))
    if not found:
        print(f"This needs a mood diary with {MIN_MONTHS} months or more, each with {MIN_DAYS} days or more.")
        return
    months = found["months"]
    print(" ".join(plainly(found["sides"])) + "\n")
    print(f"{len(months)} months in my mood diary: {sum(1 for month in months if month[3] == 'good')} good, "
          f"{sum(1 for month in months if month[3] == 'hard')} hard (the top and the bottom third of my own months).")
    for kind in ("good", "hard"):
        print(f"  {kind.capitalize()}: {', '.join(lifekeeper.when(month[0]) for month in months if month[3] == kind)}")
    for beside in found["sides"]:
        print(f"\n{beside['what']}")
        for side in beside["sides"]:
            print(f"  {line(side)}")
    print("\nThis shows what went together, not what caused what, and it doesn't diagnose anything.")


if __name__ == "__main__":
    main()
