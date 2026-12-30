#!/usr/bin/env python3
"""How I think, in my own words: my big choices, each with what I wrote around it about why, and the sentences where I
say what I want, need, love or believe.

    python think.py EXPORTS

Only quotes: nothing is summed up, scored or guessed. The words come from my notes, diary, posts, comments and Keep
notes, the way Ask reads them (ask.py: records). The phone does the same (mobile/src/core/think.ts). Standard library
only.
"""
import argparse
import re
import sys
from datetime import date
from pathlib import Path

try:  # installed with pip: part of the selfkeeper package
    from . import ask, selfkeeper
except ImportError:  # run as a script from this folder
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import ask  # noqa: E402
    import selfkeeper  # noqa: E402

# where I speak in my own voice (AI chats are left out: their titles are made by the AI)
VOICE = ("my note", "diary", "Facebook post", "Instagram post", "X post", "Instagram story", "comment", "Keep note")

# a note that starts with a step I took: "Started at the bookshop", "Moved in with Leo"
STEP = re.compile(r"^(?:(?:я|мы)\s+)?(?:started|moved|left|quit|adopted|married|bought|joined|signed|enrolled|graduated|начала|начал|переехала|"
                  r"переехал|переехали|начали|ушла|ушёл|ушел|ушли|уволилась|уволился|купила|купил|купили|поступила|поступил|вышла замуж|женился|поженились|развелась|развёлся|развелся|развелись|переезд (?:во?|на|из|к)|"
                  r"(?:взял[аи]?|зав[её]л|завел[аи]) (?:\w+ )?(?:кошк|кот|соба|щен|пс|попуга|ипотек)\w*)\b", re.IGNORECASE)

# "Moved a shelf", "Bought a kettle", "Left the keys at home", "Started reading": a step in words, and no big choice
SMALL = re.compile(r"^(?:(?:я|мы)\s+)?(?:moved\s+(?:a|an|the|my|our|some|two|three|all|around|furniture|things)\b(?!.*\b(?:life|office|abroad|city|country|town)\b)|"
                   r"bought\b(?!.*\b(?:first|house|flat|apartment|home|land|plot|car|van|boat|farm|studio|cottage|cabin|garden|business|shop|piano|cello|violin|guitar|ring|tickets?|dog|cat|puppy|kitten|horse|camera|bike|motorbike|motorcycle)\b)|"
                   r"left\s+(?:the|my|a|an|our)\s+(?:keys?|umbrella|phone|wallet|bag|hat|scarf|gloves|glasses|coat|charger|lights?|door|window|oven|package|parcel|note|message|tip)\b|started\s+(?:reading|watching|cleaning|cooking|raining|snowing|the (?:car|engine|washing|washing machine|dishwasher|oven))\b|signed\s+(?:for|the\s+(?:card|parcel))\b|"
                   r"купил[аи]?\b(?!.*\b(?:перв|дом|квартир|комнат|машин|участ|дач|студи|земл|лодк|пианино|виолончел|скрипк|гитар|кольц|билет|собак|щен|кошк|кот|камер|велосипед|мотоцикл)))", re.IGNORECASE)

# a sentence where I say I chose something: "I decided to stay", "я решила уйти"
CHOSE = re.compile(r"\b(?:i|we)\s+(?:(?:finally|just|have|had)\s+)?(?:decided|chose|quit|resigned|said yes|said no|accepted|"
                   r"turned down|gave up|handed in)\b"
                   r"|\b(?:я|мы)\s+(?:решил\w*|выбрал\w*|уволил\w*|согласил\w*|отказал\w*)", re.IGNORECASE)

# a job that was taken away is no choice of mine, whatever LinkedIn calls it
TAKEN = re.compile(r"\b(?:(?:lost|losing) my (?:job|work|position)|laid off|layoffs?|(?:was|were|got|been) (?:fired|let go|sacked|made redundant)|"
                   r"let me go|closed (?:the|our) (?:studio|office|company|shop|team)|уволили|сократили|потерял\w* работу|"
                   r"попал\w* под сокращени\w*)\b", re.IGNORECASE)

# a sentence where I say what matters to me: "I want to lead projects of my own", "для меня важно"
MATTERS = re.compile(r"\b(?:i|we)\s+(?:really\s+|still\s+|just\s+)?(?:want|need|love|believe|hope|care about|value|wish|miss)\w*"
                     r"|\b(?:matters?|important|proud)\b"
                     r"|\b(?:хочу|хотела|хотел|хотим|нужно|люблю|верю|надеюсь|ценю|важно|горжусь|мечтаю|скучаю)\b", re.IGNORECASE)

# a sentence that gives a reason
BECAUSE = re.compile(r"\b(?:because|so that)\b|\bпотому что\b|\bчтобы\b", re.IGNORECASE)

# what someone else said, quoted: "we love it, change everything" is the client's, not mine
QUOTED = re.compile(r'"[^"]*"|“[^”]*”|«[^»]*»')

MIN_VALUES = 2  # what matters to me shows only when I said it this many times: one line about a holiday isn't a value


def said(found):
    """Every sentence I wrote in my own voice, with the record it's from, oldest first."""
    return [(record, sentence) for record in found if record["kind"] in VOICE for sentence in ask.sentences(record["text"])]


def mine(sentence, pattern):
    """Whether my own words in the sentence, leaving out what I quote, match the pattern."""
    return bool(pattern.search(QUOTED.sub("", sentence)))


def quote(record, sentence):
    return {"day": record["day"], "kind": record["kind"], "text": sentence}


def days_apart(one, other):
    """How many days lie between two dated records. A date known only by its month counts from the middle of it."""
    number = lambda day: date(int(day[:4]), int(day[5:7]), int(day[8:10]) if len(day) >= 10 else 15).toordinal()  # noqa: E731
    return abs(number(one) - number(other))


def thinking(found):
    """{"choices": [{day, kind, text, why: [quotes]}], "values": [quotes]}, oldest first. A choice is a step in my notes,
    a job LinkedIn says I left (unless I wrote around then that I lost it), or a sentence where I say I chose; its "why" are
    my own sentences from the month before to the month after that say what I wanted or give a reason, the nearest first (three at most). A sentence explains the
    choice nearest to it in time, so a note I add in the same month doesn't borrow the reason I gave for another. A job
    LinkedIn says I left has no day, only a month, so it keeps every reason from around that month. Its title is a
    sentence in my voice: "I left Studio Kran", not "Left Studio Kran", which reads like a place's name."""
    own = said(found)
    # Each sentence is read once: whether it says what matters to me, and whether it can be a reason. The reasons are
    # kept by month, so a choice looks only at the three months around it: a long life has tens of thousands of
    # sentences and hundreds of choices.
    values, reasons = [], {}
    for n, (other, sentence) in enumerate(own):
        matters = mine(sentence, MATTERS)
        if matters:
            values.append(quote(other, sentence))
        if len(other["day"]) >= 7 and (matters or mine(sentence, BECAUSE)):
            reasons.setdefault(ask.month_number(other["day"]), []).append((n, other, sentence))
    taken = {ask.month_number(record["day"]) + off for record in found if record["kind"] in VOICE and len(record["day"]) >= 7
             and TAKEN.search(record["text"]) for off in (-1, 0, 1)}
    steps = []
    for record in found:
        step = ((record["kind"] == "my note" and STEP.search(record["text"]) and not SMALL.search(record["text"].split("\n")[0]))
                or (record["kind"] == "LinkedIn" and record["text"].startswith("Left ")
                    and not (len(record["day"]) >= 7 and ask.month_number(record["day"]) in taken))
                or (record["kind"] in VOICE and mine(record["text"], CHOSE)))
        if not step or len(record["day"]) < 7:
            continue
        month = ask.month_number(record["day"])
        near = [(abs(around - month), other["day"], n, other, sentence)
                for around in (month - 1, month, month + 1)
                for n, other, sentence in reasons.get(around, ())
                if other is not record]
        near.sort(key=lambda item: item[:3])
        steps.append((record, near))
    nearest = {}  # sentence → (days away, choice): the choice it explains
    for c, (record, near) in enumerate(steps):
        for _, _, n, other, _ in near:
            gap = (days_apart(record["day"], other["day"]), c)
            if n not in nearest or gap < nearest[n]:
                nearest[n] = gap
    choices = [{"day": record["day"], "kind": record["kind"], "text": in_my_voice(record),
                "why": [quote(other, sentence) for _, _, n, other, sentence in near
                        if nearest[n][1] == c or record["kind"] == "LinkedIn"][:3]}
               for c, (record, near) in enumerate(steps)]
    return {"choices": choices, "values": values}


def in_my_voice(record):
    """A choice's title as a sentence of mine: LinkedIn's "Left Studio Kran" is "I left Studio Kran"."""
    if record["kind"] == "LinkedIn" and record["text"].startswith("Left "):
        return "I left " + record["text"][5:]
    return record["text"]


def mattering(mind):
    """What matters to me, as the page shows it: the sentences not already shown with a choice, and none at all when
    fewer than 2 are left, since a single line (a holiday I loved) doesn't say how I want to live. The phone does the
    same (think.ts: mattering)."""
    shown = {(quote["day"], quote["text"].strip()) for choice in mind["choices"] for quote in [choice, *choice["why"]]}
    left = [quote for quote in mind["values"] if (quote["day"], quote["text"].strip()) not in shown]
    return left if len(left) >= MIN_VALUES else []


def main():
    parser = argparse.ArgumentParser(description="How I think, in my own words: my big choices and what matters to me.")
    parser.add_argument("exports", help="the folder with your exports (the same one Selfkeeper reads)")
    args = parser.parse_args()
    selfkeeper.days_by_this_clock(args.exports)
    found = ask.records(selfkeeper.build(args.exports, []))
    mind = thinking(found)
    if not mind["choices"] and not mind["values"]:
        print("Your notes, diary and posts don't say yet what you chose or what matters to you.")
        return
    print("My big choices:")
    for choice in mind["choices"]:
        print(f"  {selfkeeper.when(choice['day'])} · {choice['text']}")
        for why in choice["why"]:
            print(f"      \"{why['text']}\" ({selfkeeper.when(why['day'])}, {why['kind']})")
    values = mattering(mind)
    if values:
        print("\nWhat matters to me:")
    for value in values:
        print(f"  \"{value['text']}\" ({selfkeeper.when(value['day'])}, {value['kind']})")


if __name__ == "__main__":
    main()
