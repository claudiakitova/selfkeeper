#!/usr/bin/env python3
"""My twin: a reply to a message, written the way I write, from the replies I wrote before.

    python twin.py EXPORTS "See you at 7?"                     # how I answered messages like this: no AI
    python twin.py EXPORTS "See you at 7?" --from "Leo Hart"   # my replies to Leo come first
    python twin.py EXPORTS "See you at 7?" --ollama gemma3     # a reply drafted by a model running on this computer
    python twin.py EXPORTS --ollama gemma3                     # keep talking, one message per line

It reads the same exports as Selfkeeper. From my chats with one person at a time it takes every reply I wrote, with the
message before it (selfkeeper.py: Life.conversation). For a new message it finds the messages most like it and shows what
I answered. A model, when there is one, gets those replies, a few counted notes on how I write, and the records of my life
that match (ask.py), and drafts the next reply. A sentence with a date or a number it wasn't given is left out. Nothing
is trained and nothing leaves this computer: the only model is one that Ollama runs here. The phone does the same with its
own AI (mobile/src/core/twin.ts). Standard library only.
"""
import argparse
import math
import re
import sys
from collections import Counter
from pathlib import Path

try:  # installed with pip: part of the selfkeeper package
    from . import ask, danger, selfkeeper, words as ru
except ImportError:  # run as a script from this folder
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import ask  # noqa: E402
    import danger  # noqa: E402
    import selfkeeper  # noqa: E402
    import words as ru  # noqa: E402

SYSTEM = (
    "You write the next chat message for one person, in their own voice.\n"
    "- You get replies this person really wrote to messages like this one, and notes on how they write. Write like them: "
    "the same length, tone, language, punctuation and emoji.\n"
    "- Facts about their life come only from the numbered records, when there are any. Never make up a fact, a plan, a "
    "date, a name or a number. If the reply needs a fact you were not given, stay general or ask a question back.\n"
    "- Give only the reply itself: no quotation marks, no name in front, no explanation.\n"
    "- Reply in the language of the message."
)

EXAMPLES = 8  # how many of my past replies a model gets
CLOSE = 0.4   # a message is like this one when it has this share of its words, rare words counting more
RECORDS = 4   # how many records of my life
TURNS = 3     # how much of the talk so far


def pairs(life):
    """Every reply I wrote with the message before it, in the order found: {"day", "person", "said", "reply"}. `day` is
    the day I answered; "wrote" is there too when they wrote on another day."""
    return [{"day": day, "person": person, "said": said, "reply": reply, **({"wrote": wrote[0]} if wrote else {})}
            for day, person, said, reply, *wrote in life.replies]


# ---------- messages like this one ----------

# Everyday words and phrases of chat messages in Russian, read as their English words, so a message in one language
# finds the messages I answered in the other: "Кофе в субботу?" finds "Coffee on Saturday?", and "С днём рождения!!"
# finds "Happy birthday!!". One line each: the English, then the words that mean the same. A few English ones are here
# too ("job" is "work"). Each word is read in its base form (ask.stem), so "субботу" and "суббота" are one word.
SAME_WORDS = """
coffee = кофе, кофейку, кофейня
tea = чай, чаю
lunch = обед, обедать, пообедать, пообедаем
dinner = ужин, ужинать, поужинать, поужинаем
breakfast = завтрак
monday = понедельник
tuesday = вторник
wednesday = среда, среду
thursday = четверг
friday = пятница, пятницу
saturday = суббота, субботу
sunday = воскресенье
today = сегодня
tomorrow = завтра
yesterday = вчера
morning = утро, утром
evening = вечер, вечером
night = ночь, ночи
week = неделя, неделю, неделе
weekend = выходные, выходных
work = работа, работе, работу, job
home = дом, дома, домой
feed = кормить, покормить, покормила, покормил, кормила, кормил, fed
cat = кот, кошка
dog = собака, пес
miss = скучаю, скучать, соскучилась, соскучился
love = люблю, любовь
photo = фото, фотка, фотку, фотография, фотографию, picture, pic
movie = фильм, кино, film
book = книга, книгу
party = вечеринка, вечеринку, вечеринке
free = свободна, свободен, свободны
call = позвони, позвоню, звонить, позвонить, звонок
sorry = прости, извини
late = опаздываю, опоздаю
ready = готово, готов, готова
key = ключи, ключ
come = приходи, приезжай, придешь, приедешь
visit = навестить, навести, приехать
package = посылка, посылку
see = увидимся, увидеть, увижу, видела, видел
tired = устала, устал
day = день, дня
good = хорошо, хороший, хорошая
cold = холодно, холод
mom = мама, мам, маме, мамы, mum
dad = папа, пап
grandpa = дедушка, дедушке, деда, дед, дедуля
grandma = бабушка, бабуля
you = ты, тебя, тебе, тобой, вы, вас, вам
how = как
when = когда
where = где
what = что
who = кто
"""
SAME_PHRASES = """
happy birthday = с днем рождения, с др, с днюхой
birthday = день рождения, дня рождения, днем рождения, дне рождения, днюха, др
good night = спокойной ночи, доброй ночи
good morning = доброе утро, с добрым утром
good evening = добрый вечер
how is work = как дела на работе, как работа, как на работе
how are you = как дела, как ты, как вы, как поживаешь
how was your day = как прошел день, как твой день, как день
tonight = сегодня вечером
love you = люблю тебя, я тебя люблю
miss you = скучаю по тебе, я скучаю
"""


def base_forms(text):
    """Each word of a text in its base form (ask.stem), as a chat message's words are read."""
    return [ask.stem(word.casefold()) for word in ask.WORD.findall(text)]


def _same(text, phrases):
    out = {}
    for line in text.strip().splitlines():
        english, others = line.split(" = ")
        for other in others.split(", "):
            if phrases:
                said = tuple(base_forms(other))
                out.setdefault(said[0], []).append((said, base_forms(english)))
            else:
                out[ask.stem(other.casefold())] = ask.stem(english)
    for ways in out.values() if phrases else ():
        ways.sort(key=lambda way: -len(way[0]))  # the longest first: "с днем рождения" before "день рождения"
    return out


SAME_WORD = _same(SAME_WORDS, False)      # a word's base form → the English word's
PHRASE_START = _same(SAME_PHRASES, True)  # a phrase's first word → (its words, the English words), the longest first


def read(text):
    """A chat message's words as they are matched, each with the word as written (None for a phrase's English words):
    in their base form, with the everyday words and phrases of SAME_WORDS and SAME_PHRASES read as their English ones."""
    typed = [word.casefold() for word in ask.WORD.findall(text)]
    stems = [ask.stem(word) for word in typed]
    out, n = [], 0
    while n < len(stems):
        for said, english in PHRASE_START.get(stems[n], ()):
            if tuple(stems[n:n + len(said)]) == said:
                out.extend((word, None) for word in english)
                n += len(said)
                break
        else:
            out.append((SAME_WORD.get(stems[n], stems[n]), typed[n]))
            n += 1
    return out


def tokens(text):
    """Every word of a chat message in its base form, everyday Russian words read as their English ones (read). Short
    messages are mostly small words ("how are you"), so none is left out. A message without words (an emoji, "?") is its
    own token."""
    found = [word for word, _ in read(text)]
    return found or ([" ".join(text.split()).casefold()] if text.strip() else [])


def capitalized(text):
    """The words a message writes with a capital letter, other than at its start or a sentence's start, casefolded: the
    names it may hold. "Did you feed Pixel?" → ["pixel"]."""
    out = []
    for match in ask.WORD.finditer(text):
        word, before = match.group(), text[:match.start()].rstrip()
        if word[0].isupper() and word != "I" and before and before[-1] not in ".!?":
            out.append(word.casefold())
    return out


_READY = {}


def prepared(found):
    """The words of every message I answered, counted once for a list of replies (a talk asks again and again), and the
    names those messages hold, by their keys in loose Latin letters (words.name_keys), for each alphabet."""
    def make(found):
        texts = [tokens(pair["said"]) for pair in found]
        names = {True: {}, False: {}}  # is it Cyrillic → key → the name's word as matched
        for pair in found:
            for word in capitalized(pair["said"]):
                stem = SAME_WORD.get(ask.stem(word), ask.stem(word))
                whole, bare = ru.name_keys(word)
                keys = names[ru.is_cyrillic(word)]
                keys.setdefault(whole, stem)
                if len(bare) >= 4:
                    keys.setdefault(bare, stem)
        return {"texts": texts, "counts": [Counter(text) for text in texts], "in_how_many": Counter(word for text in texts for word in set(text)),
                "average": (sum(map(len, texts)) / len(texts)) if texts else 1, "names": names,
                "languages": [language(pair["said"]) for pair in found]}
    return ask.kept(_READY, found, make)


def asked_words(ready, message):
    """A message's words as matched against the messages I answered (tokens), and a name written in the other alphabet
    read as the one they wrote: "Пикселя" is "Pixel" when someone wrote me about Pixel."""
    out = []
    for word, typed in read(message):
        if typed and word not in ready["in_how_many"] and word not in ask.STOP:
            whole, bare = ru.name_keys(typed)
            keys = ready["names"][not ru.is_cyrillic(typed)]
            word = keys.get(whole) or (keys.get(bare) if len(bare) >= 4 else None) or word
        out.append(word)
    return out or tokens(message)


def similar(found, message, person=None, limit=EXAMPLES):
    """My replies to the messages most like this one, the closest first. A message is like this one when it shares
    enough of its words (CLOSE), a rare word counting more than a common one; a small word ("в", "the") or a greeting or
    a name for me ("дочка", FILLER) none of those messages has doesn't count, so a message in the other language isn't
    held back by its small words. Among equally
    close ones the latest comes first; replies to `person` count half again as much, and messages in this one's language
    half again as much too. The same answer is shown once."""
    ready = prepared(found)
    asked = asked_words(ready, message)
    own = language(message)
    texts, in_how_many, average = ready["texts"], ready["in_how_many"], ready["average"]
    rarity = {word: 0.0 if (word in ask.STOP or word in FILLER) and not in_how_many[word] else
              math.log(1 + (len(found) - in_how_many[word] + 0.5) / (in_how_many[word] + 0.5)) for word in dict.fromkeys(asked)}
    whole = sum(rarity.values())
    to = (person or "").casefold()
    scored = []
    for n, (pair, text) in enumerate(zip(found, texts)):
        counts = ready["counts"][n]
        score = 0.0
        for word in asked:
            if counts[word]:
                score += rarity[word] * counts[word] * 2.2 / (counts[word] + 1.2 * (0.25 + 0.75 * len(text) / average))
        if score > 0 and sum(weight for word, weight in rarity.items() if counts[word]) >= CLOSE * whole:
            score *= (1.5 if to and pair["person"].casefold() == to else 1.0) * (SAME_LANGUAGE if ready["languages"][n] == own else 1.0)
            scored.append((score, pair["day"], n, pair))
    scored.sort(key=lambda item: item[1:3], reverse=True)  # the latest first
    scored.sort(key=lambda item: -item[0])                 # then the closest; equally close ones keep that order
    out, seen = [], set()
    for _, _, _, pair in scored:
        key = pair["reply"].split("\n")[0].casefold()  # what I answered first
        if key not in seen:
            seen.add(key)
            out.append(pair)
            if len(out) == limit:
                break
    return out


SAME_LANGUAGE = 1.5  # a message in the same language as this one counts half again as much
LOOSE = 3  # how many of the closest replies, when none is close enough
# Greetings, filler and what people call me ("dear", "дочка") say nothing about what a message asks, so a reply isn't
# close because it shares one of them, and a message isn't far because it has one the others don't.
FILLER = {ask.stem(word) for word in """hey hi hello hiya yo heya ok okay oh ah aw lol haha hah hehe hmm yes yeah yep yup no
nope sure thanks thank please pls dear honey darling sweetheart sweetie привет приветик хай ок окей ага угу ну спасибо
пожалуйста дочка доча дочь доченька сынок милая милый дорогая дорогой солнышко зайка""".split()}


def loose(found, message, person=None, limit=LOOSE):
    """When no message I answered is like this one: my replies to the messages that share at least one word with it
    that means something (not a small word like "you", not a greeting like "hey"), the closest first. Replies to
    `person` come first, then the ones with the rarer shared words, then the latest. The same answer is shown once."""
    ready = prepared(found)
    meaningful = [word for word in dict.fromkeys(asked_words(ready, message)) if word not in ask.STOP and word not in FILLER
                  and ask.WORD.fullmatch(word) and not word.isdigit()]
    if not meaningful:
        return []
    texts = ready["counts"]
    in_how_many = {word: ready["in_how_many"][word] for word in meaningful}
    rarity = {word: math.log(1 + (len(found) - in_how_many[word] + 0.5) / (in_how_many[word] + 0.5)) for word in meaningful}
    to = (person or "").casefold()
    scored = []
    for n, (pair, text) in enumerate(zip(found, texts)):
        score = sum(rarity[word] for word in meaningful if word in text)
        if score > 0:
            scored.append((1 if to and pair["person"].casefold() == to else 0, score, pair["day"], n, pair))
    scored.sort(key=lambda item: item[:4], reverse=True)  # theirs first, then the closest, then the latest
    out, seen = [], set()
    for *_, pair in scored:
        key = pair["reply"].split("\n")[0].casefold()
        if key not in seen:
            seen.add(key)
            out.append(pair)
            if len(out) == limit:
                break
    return out


def latest(found, limit=5):
    """My latest replies, one of each: how I write, when I never answered a message like this one."""
    out, seen = [], set()
    for _, _, pair in sorted(((pair["day"], n, pair) for n, pair in enumerate(found)), key=lambda item: item[:2], reverse=True):
        key = pair["reply"].split("\n")[0].casefold()  # what I answered first
        if key not in seen:
            seen.add(key)
            out.append(pair)
            if len(out) == limit:
                break
    return out


# ---------- how I write ----------

EMOJI = re.compile("[\U0001F000-\U0001FAFF☀-➿]")


def voice(found):
    """How I write, counted from my replies, as plain lines: the usual length, capitals, periods, exclamation marks,
    emoji and whether I send several short messages in a row. Nothing is guessed; with fewer than 5 replies there's
    nothing to say."""
    replies = [pair["reply"] for pair in found]
    if len(replies) < 5:
        return []
    count = len(replies)
    lengths = sorted(len(reply.split()) for reply in replies)
    middle = lengths[count // 2]
    lines = [f"A usual reply is about {middle} word{'' if middle == 1 else 's'} long."]
    cased = [reply[0] for reply in replies if reply[0].lower() != reply[0].upper()]
    small = sum(1 for letter in cased if letter == letter.lower())
    if cased and small * 10 >= len(cased) * 6:
        lines.append("Replies usually start with a small letter, not a capital.")
    elif cased and small * 10 <= len(cased) * 2:
        lines.append("Replies start with a capital letter.")
    periods = sum(1 for reply in replies if reply.endswith(".") and not reply.endswith(".."))
    if periods * 10 >= count * 6:
        lines.append("Replies usually end with a period.")
    elif periods * 10 <= count * 2:
        lines.append("Replies rarely end with a period.")
    if sum(1 for reply in replies if "!" in reply) * 10 >= count * 3:
        lines.append("Exclamation marks are common.")
    with_emoji = sum(1 for reply in replies if EMOJI.search(reply))
    if with_emoji * 10 >= count:
        most = Counter(found for reply in replies for found in EMOJI.findall(reply)).most_common(3)
        lines.append(f"About 1 reply in {count // with_emoji} has an emoji, most often {' '.join(sign for sign, _ in most)}.")
    elif not with_emoji and count >= 20:
        lines.append("Replies have no emoji.")
    if sum(1 for reply in replies if "\n" in reply) * 10 >= count * 3:
        lines.append("Often several short messages in a row, not one long one.")
    return lines


# ---------- a model's reply ----------

def prompt(examples, notes, records, message, person=None, talk=()):
    """What a model is given after SYSTEM: how I write, what I answered before, records of my life, the talk so far,
    and the message to answer."""
    parts = []
    if notes:
        parts.append("How they write:\n" + "\n".join(f"- {note}" for note in notes))
    if examples:
        parts.append("Replies they wrote before:\n" + "\n\n".join(f"{pair['person']} wrote: {pair['said']}\nThey replied: {pair['reply']}"
                                                                    for pair in examples))
    if records:
        parts.append("Records about their life:\n" + "\n".join(f"[{number}] {ask.line(record)}" for number, record in enumerate(records, 1)))
    if talk:
        parts.append("This conversation so far:\n" + "\n\n".join(f"{person or 'Someone'} wrote: {said}\nThey replied: {reply}"
                                                                  for said, reply in talk))
    parts.append(f"{person or 'Someone'} wrote: {message}\nTheir reply:")
    return "\n\n".join(parts)


OPENING = re.compile(r"^(?:their reply|they replied|reply)\s*:\s*", re.IGNORECASE)
QUOTES = ('"', '"'), ("“", "”"), ("«", "»"), ("'", "'")


def checked(written, evidence):
    """A model's reply, cleaned and checked: a label or quotation marks around it are taken off, and a sentence with a
    date or a number that isn't in `evidence` (everything the model was given) is left out. Empty when nothing is left."""
    text = OPENING.sub("", written.strip()).strip()
    for first, last in QUOTES:
        if len(text) >= 2 and text.startswith(first) and text.endswith(last):
            text = text[1:-1].strip()
            break
    have = ask.numbers(evidence)
    kept = []
    for line in text.splitlines():
        good = [sentence for sentence in ask.sentences(line) if not ask.numbers(sentence) - have]
        if good:
            kept.append(" ".join(good))
    return "\n".join(kept)


def fitting(examples, notes, records, message, person, talk, chars):
    """As many records and past replies as fit in `chars` together with SYSTEM: records go first, then the least close
    replies, then the oldest of the talk so far."""
    examples, records, talk = list(examples), list(records), list(talk)
    while chars is not None and len(SYSTEM) + len(prompt(examples, notes, records, message, person, talk)) > chars:
        if records:
            records.pop()
        elif len(examples) > 1:
            examples.pop()
        elif talk:
            talk.pop(0)
        else:
            break
    return examples, records, talk


def draft(found, records, message, write=None, person=None, talk=(), chars=None):
    """A reply to `message`. `found` are my replies (pairs), `records` are ask.py's records of my life, `write(system,
    prompt)` is the model, `talk` is this conversation so far as (message, reply).

    {"kind": "danger"}: the message may mean that whoever wrote it is in danger (danger.py): no draft and no old reply.
    {"kind": "nothing"}: there are no replies of mine to learn from.
    {"kind": "found", "examples"}: no model, so what I answered to messages like this (maybe none).
    {"kind": "written", "text", "examples", "records"}: a model's reply, and what it was given.
    {"kind": "unchecked", "examples"}: the model's reply didn't pass the check, so only what I answered before.
    When no message I answered is close enough, the examples are the closest few that share a word with it (loose),
    and the result says so with "loose": True, so they can be shown as only the closest ones. When the closest message I
    answered is in another language, "language" says which ("en" or "ru")."""
    if danger.danger(message):
        return {"kind": "danger"}
    if not found:
        return {"kind": "nothing"}
    examples = similar(found, message, person)
    marked = {}
    if not examples:
        examples = loose(found, message, person)
        marked = {"loose": True} if examples else {}
    marked.update(other_language(examples, message))
    if write is None:
        return {"kind": "found", "examples": examples, **marked}
    more = [pair for pair in latest(found) if not any(pair is close for close in examples)]
    given = examples + more[:max(0, 5 - len(examples))]  # at least 5, to hear my voice
    given, facts, said = fitting(given, voice(found), ask.search(records, message, RECORDS) if records else [], message, person,
                                 list(talk)[-TURNS:], chars)
    asked = prompt(given, voice(found), facts, message, person, said)
    text = checked(write(SYSTEM, asked), asked)
    if not text:
        return {"kind": "unchecked", "examples": examples, **marked}
    return {"kind": "written", "text": text, "examples": examples, "records": facts, **marked}


# ---------- writing first ----------

FIRST_SYSTEM = (
    "You write a first chat message for one person, in their own voice, to someone they haven't written to in a while.\n"
    "- You get replies this person really wrote to that someone before, and notes on how they write. Write like them: "
    "the same length, tone, language, punctuation and emoji.\n"
    "- Never make up a fact, a plan, a date, a name or a number. Keep it general: a hello, a question about how they are, "
    "a wish to catch up.\n"
    "- Give only the message itself: no quotation marks, no name in front, no explanation.\n"
    "- Write in the language of their replies."
)
FIRST = 5  # how many of my last replies to them


def first_prompt(examples, notes, person):
    """What a model is given after FIRST_SYSTEM: how I write, my last replies to them, and what to write."""
    parts = []
    if notes:
        parts.append("How they write:\n" + "\n".join(f"- {note}" for note in notes))
    parts.append(f"Replies they wrote to {person} before, the latest first:\n" + "\n\n".join(
        f"{pair['person']} wrote: {pair['said']}\nThey replied: {pair['reply']}" for pair in examples))
    parts.append(f"They haven't written to {person} in a while. Their first message to {person}:")
    return "\n\n".join(parts)


def first(found, person, write=None, chars=None, limit=FIRST):
    """A first message to someone I haven't written to in a while. Selfkeeper keeps my replies to the messages people
    sent me (Life.conversation), not the messages I started a talk with, so how I opened a talk can't be shown. What
    can: how I wrote to them last, my latest replies to them, one of each. With a model, a first message drafted from
    those and from how I write, checked like a reply.

    {"kind": "nothing"}: I never replied to them.
    {"kind": "found", "examples"}: no model, so my last replies to them.
    {"kind": "written", "text", "examples"}: a model's first message, and my last replies to them.
    {"kind": "unchecked", "examples"}: the model's message didn't pass the check."""
    to = (person or "").casefold()
    theirs = [pair for pair in found if pair["person"].casefold() == to]
    if not theirs:
        return {"kind": "nothing"}
    examples = latest(theirs, limit)
    if write is None:
        return {"kind": "found", "examples": examples}
    notes, given = voice(found), list(examples)
    while chars is not None and len(given) > 1 and len(FIRST_SYSTEM) + len(first_prompt(given, notes, person)) > chars:
        given.pop()  # the oldest go first
    asked = first_prompt(given, notes, person)
    text = checked(write(FIRST_SYSTEM, asked), asked)
    return {"kind": "written", "text": text, "examples": examples} if text else {"kind": "unchecked", "examples": examples}


# ---------- how a match was found ----------

def language(text):
    """"ru" for a text with more Cyrillic letters than Latin ones (ask.in_russian), "en" otherwise."""
    return "ru" if ask.in_russian(text) else "en"


def other_language(examples, message):
    """{"language": ...} when the closest message I answered is in another language than this one: it was found through
    the words the two languages share (SAME_WORDS) or a name in the other alphabet. Empty otherwise."""
    if not examples:
        return {}
    theirs = language(examples[0]["said"])
    return {"language": theirs} if theirs != language(message) else {}


def shown(pair):
    said, reply = pair["said"].replace("\n", " / "), pair["reply"].replace("\n", " / ")
    if pair.get("wrote"):  # they wrote the day before: each side with its own day
        return f"  {selfkeeper.when(pair['wrote'])} · {pair['person']}: {said}\n      Me, {selfkeeper.when(pair['day'])}: {reply}"
    return f"  {selfkeeper.when(pair['day'])} · {pair['person']}: {said}\n      Me: {reply}"


def main():
    parser = argparse.ArgumentParser(description="A reply to a message, written the way you write, from the replies you wrote before.")
    parser.add_argument("exports", help="the folder with your exports (the same one Selfkeeper reads)")
    parser.add_argument("message", nargs="?", help="the message to answer; leave it out to keep talking, one message per line")
    parser.add_argument("--from", dest="person", metavar="NAME", help="who wrote the message: your replies to them come first")
    parser.add_argument("--first", action="store_true", help="I write first: with --from, how I wrote to them last, and a first message with --ollama")
    parser.add_argument("--ollama", metavar="MODEL", help="draft the reply with a model on this computer, through Ollama (nothing leaves the computer)")
    parser.add_argument("--me", action="append", default=[], help="your name as it appears in chats (repeat for each spelling)")
    args = parser.parse_args()
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    if not Path(args.exports).is_dir():
        sys.exit(f"Not a folder: {args.exports}")
    selfkeeper.days_by_this_clock(args.exports)
    life = selfkeeper.build(args.exports, args.me)
    found, records = pairs(life), ask.records(life, chats=False)  # my replies are already here, as examples
    if not found:
        sys.exit("No replies of yours were found. Your twin learns from chats with one person at a time: Telegram, WhatsApp, "
                 "Messenger, Instagram or text messages (see docs/download-your-data).")
    write = (lambda system, asked: ask.ollama(system, asked, args.ollama)) if args.ollama else None  # noqa: E731
    if args.first:
        if not args.person:
            sys.exit("Say who to write to with --from NAME.")
        try:
            result = first(found, args.person, write)
        except RuntimeError as error:
            sys.exit(str(error))
        if result["kind"] == "nothing":
            sys.exit(f"I never replied to {args.person} in the chats read.")
        if result["kind"] == "written":
            print(f"A first message to {args.person}:\n  {result['text']}\n")
        print(f"Selfkeeper keeps my replies, not the messages I started with. My last replies to {args.person}:\n"
              + "\n".join(shown(pair) for pair in result["examples"]))
        sys.exit(0)
    talk = []

    def reply(message):
        try:
            result = draft(found, records, message, write, args.person, talk)
        except RuntimeError as error:
            print(error, file=sys.stderr)
            return False
        if result["kind"] == "danger":
            print(danger.help_text(ask.in_russian(message), worried=True, hurt=danger.hurt_by(message), now=danger.urgent(message)))
            return True
        if result["kind"] == "written":
            talk.append((message, result["text"]))
            print(f"My twin's reply:\n  {result['text'].replace(chr(10), chr(10) + '  ')}\n")
        elif result["kind"] == "unchecked":
            print("The model's reply had a date or a number that isn't in your life, so it isn't shown.\n")
        other = {"en": ", in English", "ru": ", in Russian"}.get(result.get("language"), "")
        if result.get("loose"):
            print(f"I never answered a message quite like this one. The closest ones{other}:\n" + "\n".join(shown(pair) for pair in result["examples"]))
        elif result["examples"]:
            print(f"How I answered messages like this{other}:\n" + "\n".join(shown(pair) for pair in result["examples"]))
        else:
            print("I never answered a message like this one. I look for messages like this one that I answered before.")
        return True

    if args.message:
        sys.exit(0 if reply(args.message) else 1)
    print(f"{len(found):,} replies of yours read. Write a message, or press Enter to stop.")
    while True:
        try:
            message = input("\nMessage: ").strip()
        except EOFError:
            break
        if not message:
            break
        reply(message)


if __name__ == "__main__":
    main()
