#!/usr/bin/env python3
"""What made me well: my best and lowest months, from my mood diary, set beside the rest of my life.

    python well.py EXPORTS

A month counts when the diary has 5 or more days with a mood in it. My best months are the top third of my own months
by average mood, my lowest months the bottom third: it's my own range, not a scale, so a lower month can still have been
a good one. In the data they are "good" and "hard". Then the months are set side by side: with a trip and without, when
I slept or walked more and less than I usually do, who I wrote to most, where I worked and where I lived. Each line only
counts ("Months with a trip: 2 of 3 were good"). It shows what went together, not what caused what, and it doesn't
diagnose or predict anything. With fewer than 6 months of moods there is nothing to say. The phone does the same
(mobile/src/core/well.ts). Standard library only.
"""
import argparse
import sys
from collections import Counter
from pathlib import Path

try:  # installed with pip: part of the selfkeeper package
    from . import selfkeeper, places
except ImportError:  # run as a script from this folder
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import selfkeeper  # noqa: E402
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


def mood_months(moods):
    """[[month, average mood, days, "good" | "hard" | ""]], oldest first: my best months (the top third, "good") and my
    lowest (the bottom third, "hard"), the one rule for "best" and "lowest" everywhere. None at all with fewer than 6
    months. ranked() lists one kind, the clearest first. The phone does the same (well.ts: moodMonths)."""
    months = scored(moods)
    if len(months) < MIN_MONTHS:
        return []
    order = sorted(months, key=lambda month: (months[month][0], month))
    third = len(order) // 3
    hard, good = set(order[:third]), set(order[-third:])
    return [[month, *months[month], "good" if month in good else "hard" if month in hard else ""] for month in sorted(months)]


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
    """{"months": [[month, average mood, days, "good" | "hard" | ""]], "sides": [{"what", "from", "to", "sides": [[label,
    months, good, hard]]}]}, or None when the mood diary has fewer than 6 months. "from" and "to" are the first and last
    month a comparison covers (sleep and steps often cover fewer months than the diary). `life` is what selfkeeper.build
    read."""
    months = mood_months(life.moods)
    if not months:
        return None
    good, hard = ({month[0] for month in months if month[3] == kind} for kind in ("good", "hard"))
    each = [month[0] for month in months]

    def side(label, some):
        return [label, len(some), sum(1 for month in some if month in good), sum(1 for month in some if month in hard)]

    sides = []

    def beside(what, groups):
        """One comparison, when at least two of its groups have enough months."""
        groups = [(label, some) for label, some in groups if len(some) >= MIN_SIDE]
        if len(groups) >= 2:
            covered = [month for _, some in groups for month in some]
            sides.append({"what": what, "from": min(covered), "to": max(covered), "sides": [side(label, some) for label, some in groups]})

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

    home = places.homes(life.located, life.told_homes, selfkeeper.newest_month(life)) if life.located else {}
    lived = {}
    for month in each:
        if home.get(month):
            lived.setdefault(home[month], []).append(month)
    beside("Homes", [(f"Months in {town}", some) for town, some in sorted(lived.items(), key=lambda item: -len(item[1]))[:MOST]])

    return {"months": months, "sides": sides}


def line(side):
    """"Months with a trip: 2 of 3 were good, 0 hard"."""
    label, count, good, hard = side
    return f"{label}: {good} of {count} were good, {hard} hard"


def ranked(months, kind):
    """The months of one kind, the clearest first: my best months from the best down, my lowest from the lowest up."""
    some = [month for month in months if month[3] == kind]
    some.sort(key=lambda month: (month[1], month[0]), reverse=kind == "good")
    return [month[0] for month in some]


CLEAR_MONTHS = 6  # a side is named only when it, and the months it's set against, have this many months each
CLEAR_GAP = 3     # and with this many months between them, its rate against theirs, counted on the smaller of the two
NOTHING = "Nothing stands out clearly yet."
SUBJECT = {"Months without one": "Months without a trip"}


def clearest(sides):
    """The clearest thing that went with my best or my lowest months, or None. A side is set against the other sides of
    its comparison, both with 6 months or more. It leans when its share of best months (or lowest) is at least twice the
    others' share, and the two shares are at least 3 months apart, counted on the smaller of the two: 4 of 9 against 1 of
    9 is 3 months apart. A difference of a month or two is never named: with a third of the months in each list it
    happens by chance all the time. The phone does the same (well.ts: clearest)."""
    best = None
    for beside in sides:
        for i, (label, months, g, h) in enumerate(beside["sides"]):
            rest = [other for j, other in enumerate(beside["sides"]) if j != i]
            others = sum(other[1] for other in rest)
            if months < CLEAR_MONTHS or others < CLEAR_MONTHS:
                continue
            for kind, mine, theirs in (("good", g, sum(other[2] for other in rest)), ("hard", h, sum(other[3] for other in rest))):
                rate, their_rate = mine / months, theirs / others
                lead = (rate - their_rate) * min(months, others)
                if lead >= CLEAR_GAP - 1e-9 and rate >= 2 * their_rate and (best is None or lead > best["lead"]):
                    against = SUBJECT.get(rest[0][0], rest[0][0]) if len(rest) == 1 else "my other months"
                    best = {"lead": lead, "label": label, "kind": kind, "count": mine, "months": months, "others": theirs,
                            "of": others, "against": against[0].lower() + against[1:] if len(rest) == 1 else against}
    return best


def plainly(sides):
    """The one plain sentence at the top, from the counts: the clearest thing my best or lowest months had (see
    clearest), with its numbers so I can weigh it, or that nothing stands out. It says what went together, never
    "because", and diagnoses nothing. The phone does the same (well.ts: plainly)."""
    found = clearest(sides)
    if not found:
        return [NOTHING]
    subject = SUBJECT.get(found["label"], found["label"])
    which = "best" if found["kind"] == "good" else "lowest"
    return [f"{subject} were more often among my {which} months: {found['count']} of {found['months']}, "
            f"against {found['others']} of {found['of']} for {found['against']}."]


PLURAL = {"Trips", "Steps", "People", "Homes"}


def fewer(found):
    """A line for the comparisons that cover fewer months than my mood diary, because their data starts later or ends
    sooner: "Sleep and steps are known for only 18 of my 32 months, from Jan 2024 to Jun 2025, so those counts rest on
    fewer months." The phone does the same (well.ts: fewer)."""
    months = [month[0] for month in found["months"]]
    spans = {}
    for beside in found["sides"]:
        if beside["from"] > months[0] or beside["to"] < months[-1]:
            covered = sum(1 for month in months if beside["from"] <= month <= beside["to"])
            spans.setdefault((beside["from"], beside["to"], covered), []).append(beside["what"])
    out = []
    for (first, last, covered), whats in spans.items():
        names = [whats[0]] + [what.lower() for what in whats[1:]]
        verb = "are" if len(whats) > 1 or whats[0] in PLURAL else "is"
        out.append(f"{listed(names)} {verb} known for only {covered} of my {len(months)} months, from "
                   f"{selfkeeper.when(first)} to {selfkeeper.when(last)}, so those counts rest on fewer months.")
    return out


def listed(parts):
    return parts[0] if len(parts) < 2 else f"{', '.join(parts[:-1])} and {parts[-1]}"


def main():
    parser = argparse.ArgumentParser(description="What made me well: my best and lowest months, set beside the rest of my life.")
    parser.add_argument("exports", help="the folder with your exports (the same one Selfkeeper reads)")
    args = parser.parse_args()
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    selfkeeper.days_by_this_clock(args.exports)
    found = well(selfkeeper.build(args.exports, []))
    if not found:
        print(f"This needs a mood diary with {MIN_MONTHS} months or more, each with {MIN_DAYS} days or more.")
        return
    months = found["months"]
    print(" ".join(plainly(found["sides"])) + "\n")
    print(f"{len(months)} months in my mood diary. My best and lowest months are the top and the bottom third of my own "
          "months, so a lower month can still have been a good one.")
    for kind, name in (("good", "Best"), ("hard", "Lowest")):
        print(f"  {name}: {', '.join(selfkeeper.when(month) for month in ranked(months, kind))}")
    for words in fewer(found):
        print(words)
    for beside in found["sides"]:
        print(f"\n{beside['what']}")
        for side in beside["sides"]:
            print(f"  {line(side)}")
    print("\nThis shows what went together, not what caused what, and it doesn't diagnose anything.")


if __name__ == "__main__":
    main()
