"""Copies of the same service that overlap, counted once.

I download my data again every year or so, and the new copy holds most of the old one. The old one can't simply go: the
service has deleted things since, and some copies hold only a part. So every copy is read, and this file finds what two
of them say about the same thing:

  - What is in one file counts as often as the file says it. Two songs in one minute, or "ok" twice, are two.
  - Something in another file is the same thing when its own number is the same, or its exact time and its words. Each
    thing is matched once, so the number that counts is the one from the copy that has it most often.
  - What only one copy has stays, whichever copy that is.

Three shapes of this: `fresh` for things that never change (a song played, a search), `things` for what can be edited
later (a post, an event), and `Chats` for messages, where a chat is put together from its copies before anything is
counted, so my replies come out right too. mobile/src/core/copies.ts is the same in TypeScript; the two must agree.
"""
import re
import unicodedata
from bisect import bisect_left
from collections import Counter
from datetime import date, timedelta

LONG = 8               # letters: shorter messages ("ok") say little about which chat this is
RARE = 12              # letters: from here on the words alone can lead to the chat they were said in
ENOUGH = 5             # so many different long messages, at the same minutes, before two names can be one chat
MANY = 20              # and so many from each side when all of mine are short ("ok")
QUARTER = 900          # seconds: clocks around the world differ by whole quarters of an hour
FARTHEST = 26 * 3600   # and never by more than this
RENAMED = ("other name", "other name, short answers")
WORDS = ("words", *RENAMED)
ME, THEM = "\0me", "\0them"  # who wrote it, where a file says only that much
NOT_A_NAME = {"deleted account", "facebook user", "instagram user", "an unknown number", "an unknown address", "(unknown)"}


def real_name(name):
    """Whether this is what someone is called: not a phone number, nor what a service writes for someone who left."""
    return bool(name) and name.casefold() not in NOT_A_NAME and not NUMBER.fullmatch(name) and name[0] != "\0"


# digits and what is written between them; WhatsApp puts marks for the direction of writing around a number
NUMBER = re.compile(r"[0-9\s+()\-.~\u2010-\u2015\u200e\u200f\u202a-\u202e\u2066-\u2069]*")


def known_as(name):
    """What a chat is looked for by: the name, or for someone who isn't in my contacts the digits of the number. None when
    it is neither."""
    if real_name(name):
        return name.casefold()
    digits = re.sub(r"[^0-9]", "", name) if name and NUMBER.fullmatch(name) else ""
    return f"+{digits}" if len(digits) >= 5 else None


def letters(text):
    return len(text)


class Things:
    """What can be changed after it was written. Each row is [its number or exact time, the thing, its words, its version]:
    the same number in another copy is the same thing, and the newer version of it is kept, but words never give way to
    none. `close` says whether two versions can be of one thing at all; `blend` makes one of the words I have and a newer
    version without any; `put` writes one into the life at the end."""

    def __init__(self, put, close=None, blend=None):
        self.put, self.close, self.blend = put, close, blend
        self.rows = []
        self.places = {}  # number → where in rows

    def add(self, coming):
        taken, changed = set(), []
        for one in coming:
            place = next((n for n in self.places.get(one[0], ()) if n not in taken and self.rows[n][1] == one[1]), None)
            if place is None:
                changed.append(one)
                continue
            taken.add(place)
            if one[3] > self.rows[place][3]:
                self.rows[place][3] = one[3]
        for one in changed:
            place = next((n for n in self.places.get(one[0], ()) if n not in taken and (not self.close or self.close(self.rows[n][1], one[1]))), None)
            if place is None:
                place = len(self.rows)
                self.places.setdefault(one[0], []).append(place)
                self.rows.append(list(one))
            elif better(one[2], one[3], self.rows[place][2], self.rows[place][3]):
                self.rows[place] = list(one)
            elif self.blend and one[3] > self.rows[place][3]:
                self.rows[place][1], self.rows[place][3] = self.blend(self.rows[place][1], one[1]), one[3]
            taken.add(place)

    def settle(self):
        for row in self.rows:
            self.put(row[1])


def better(words, version, was, before):
    """Whether these words take the place of the ones I have: newer ones do, and longer ones when neither is newer."""
    if not words or not was:
        return bool(words) or (not was and version > before)
    return version > before or (version == before and letters(words) > letters(was))


class Chat:
    """One chat, put together from its copies. A row is (its time in seconds, day, who wrote it, the words, its number, and
    the minute of that day where it is known)."""

    def __init__(self, key, kind):
        self.key, self.kind = key, kind    # kind: "one", "group", "channel", or None when only the people in it tell
        self.names = []                    # (where its copy ends, name, the people in it)
        self.at, self.day, self.who, self.said, self.uid, self.made = [], [], [], [], [], []
        self.minute = []                   # of its day (selfkeeper.py: minutes), or None when it isn't known
        self.mine = set()                  # who of them is me, where the file says so
        self.called = {}                   # who → name, where the two differ
        self.also = {}                     # a name in one copy → the same person's name here
        self.copies = 0
        self.unnamed = ""                  # what to call it when no copy has a name

    def __len__(self):
        return len(self.at)

    def when(self, n):
        return moment(self.at[n], self.day[n])

    def push(self, row, made, shift=0, who=None, day_then=None):
        self.at.append(row[0] if row[0] is None else row[0] + shift)
        self.day.append(day_then(row[0] + shift) if day_then and shift and row[0] is not None else row[1])
        self.who.append(who if who is not None else row[2])
        self.said.append(row[3])
        self.uid.append(row[4])
        minute = row[5] if len(row) > 5 else None
        if minute is not None and shift:
            minute = (minute + round(shift / 60)) % 1440 if day_then else None  # on this chat's clock, or not known
        self.minute.append(minute)
        self.made.append(made)

    def clock_of_days(self):
        """How this chat's times tell its days: as they are written, or on this computer's own clock (day_here). None when neither
        does, and when both do: then each message keeps the day its own file gives."""
        def fits(day_of):
            return all(at is None or day_of(at) == day for at, day in zip(self.at, self.day))
        if day_here is None:
            return day_at if fits(day_at) else None
        written, here = fits(day_at), fits(day_here)
        return None if written == here else day_at if written else day_here

    def join(self, rows, made, step, sure="same number"):
        """Adds another copy of this chat. `step`: the file tells the time to the second (1), to the minute and on the
        clock of the phone it came from (60, WhatsApp), or exactly (None). `sure`: how I know it is this chat. By the
        service's own number for it ("same number") there is no doubt. By "name", it isn't when the two cover the same
        time and agree on less than half of it. By "words", it is only when they agree on half of it. Under an "other
        name", it is only when they agree on nearly all of it, whoever wrote: two people counted as one is worse than one
        person counted twice. When it isn't, nothing is added and the answer is False."""
        if not rows:
            return True
        ours, theirs = spread([self.when(n) for n in range(len(self))]), spread([moment(row[0], row[1]) for row in rows])
        found, shifts = [None] * len(rows), [0] * len(rows)
        if ours and theirs[0] <= ours[1] + FARTHEST and ours[0] <= theirs[1] + FARTHEST:
            found, shifts = self.match(rows, step, sure)
            if found is None:
                return False
        elif sure in WORDS:
            return False
        self.copies += 1
        # on this chat's clock a message can be on another day; a phone's database has the exact time and the day beside it
        day_then = self.clock_of_days() if any(shifts) else None
        for n, row in enumerate(rows):
            who = self.also.get(row[2], row[2])
            place = found[n]
            if place is None:
                self.push(row, made, shifts[n], who, day_then)
                continue
            if row[3] != self.said[place] and better(row[3], made, self.said[place], self.made[place]):
                self.said[place] = row[3]
            self.made[place] = max(self.made[place], made)
            if self.uid[place] is None:
                self.uid[place] = row[4]
        return True

    def match(self, rows, step, sure):
        """(for each row, the place of the same message here or None, the seconds to add to its time), or (None, None)."""
        tick = (lambda at: at // step) if step else (lambda at: at)
        shifts, others = self.shifts(rows) if step == 60 else ([0] * len(rows), None)
        found, free = [None] * len(rows), [True] * len(self)
        numbers, spots = {}, {}
        for n in range(len(self)):
            if self.uid[n] is not None:
                numbers[self.uid[n]] = n
        for j, row in enumerate(rows):  # by the message's own number
            n = numbers.get(row[4]) if row[4] is not None else None
            if n is not None and free[n]:
                found[j], free[n] = n, False
        for n in range(len(self)):
            if free[n]:
                spots.setdefault((tick(self.when(n)), self.said[n]), []).append(n)
        for places in spots.values():
            places.reverse()
        for tried in (shifts, others or ()):  # by its time and words
            for j, shift in enumerate(tried):
                row = rows[j]
                if found[j] is None:
                    found[j] = self.take(spots.get((tick(moment(row[0], row[1]) + shift), row[3])), row[4])
                    if found[j] is not None:
                        free[found[j]], shifts[j] = False, shift
        votes = {}  # who wrote it here, for who wrote it there
        for j, row in enumerate(rows):
            if found[j] is not None and (row[3] or row[4] is not None):
                votes.setdefault(row[2], Counter())[self.who[found[j]]] += 1
        evident, inside = True, None
        if step == 60 or sure != "same number":
            moved = [moment(row[0], row[1]) + shifts[j] for j, row in enumerate(rows)]
            mine = [self.when(n) for n in range(len(self))]
            low, high = max(min(mine), min(moved)), min(max(mine), max(moved))
            here = sum(1 for at in mine if low <= at <= high)
            there = sum(1 for at in moved if low <= at <= high)
            both = sum(1 for place in found if place is not None)
            evident = both > 0 and 2 * both >= min(here, there)
            inside = (moved, low, high)
            if not evident and (min(here, there) > 0 or sure in WORDS) and sure != "same number":
                return None, None
        known, also = set(self.who), dict(self.also)
        for name, count in votes.items():
            if name not in known:
                also[name] = count.most_common(1)[0][0]
        if evident:  # the same minute and person, other words: it was edited, or one copy has the picture's name instead
            spots = {}
            for n in range(len(self)):
                if free[n]:
                    spots.setdefault((tick(self.when(n)), self.who[n]), []).append(n)
            for places in spots.values():
                places.reverse()
            for j, row in enumerate(rows):
                if found[j] is None:
                    places = spots.get((tick(moment(row[0], row[1]) + shifts[j]), also.get(row[2], row[2])))
                    found[j] = self.take(places, row[4], row[3] if step == 60 else None)
        if sure in RENAMED and not self.agree(rows, found, *inside, sure):
            return None, None
        self.also = also
        return found, shifts

    def agree(self, rows, found, moved, low, high, sure):
        """Whether nearly every message of the time both copies cover is in both, from each who wrote."""
        same = set(found)
        here = Counter(n in same for n in range(len(self)) if low <= self.when(n) <= high)
        there = {}
        for row, place, at in zip(rows, found, moved):
            if low <= at <= high:
                there.setdefault(row[2], Counter())[place is not None] += 1
        if any(one[False] > max(1, (one[True] + one[False]) // 10) for one in (here, *there.values())):
            return False
        return sure != "other name, short answers" or sum(one[True] >= MANY for one in there.values()) > 1

    def take(self, places, uid, said=None):
        """The first of these places that can be the same message, and it is used up. Two different numbers are two messages,
        and so are two different texts in one minute: `said` is given where only the minute is known."""
        for k in range(len(places or ()) - 1, -1, -1):
            if (uid is None or self.uid[places[k]] is None) and (said is None or edited(self.said[places[k]], said)):
                return places.pop(k)
        return None

    def shifts(self, rows):
        """How many seconds to add to each row's time to get this chat's clock. A phone that moved to another time zone
        writes every message in the new one, summer time included, so the difference can change along the chat: it is
        taken from the nearest message whose words are in both copies once. The second list has the next nearest, on the
        other side: right after the clocks change, that is the one."""
        for least in (LONG, 1):
            here, there = single(zip(self.said, range(len(self))), least), single(((row[3], n) for n, row in enumerate(rows)), least)
            anchors = []
            for said, n in there.items():
                place = here.get(said)
                if n is None or place is None:
                    continue
                at = moment(rows[n][0], rows[n][1])
                shift = self.when(place) // 60 * 60 - at // 60 * 60
                if abs(shift) <= FARTHEST and shift % QUARTER == 0:
                    anchors.append((at, shift))
            if len(anchors) >= 2:
                break
        votes = Counter(shift for _, shift in anchors)
        most = max(votes.values(), default=0)
        least = 2 if most == 1 and len(votes) > 1 else max(min(2, most), most * 0.1)  # one message alone, among others that disagree, says nothing
        anchors = sorted(one for one in anchors if one[1] == 0 or votes[one[1]] >= least)
        if not anchors:
            return [0] * len(rows), None
        times, out, others = [at for at, _ in anchors], [], []
        for row in rows:
            at = moment(row[0], row[1])
            n = bisect_left(times, at)
            before, after = anchors[max(n - 1, 0)], anchors[min(n, len(anchors) - 1)]
            if at - before[0] > after[0] - at:
                before, after = after, before
            out.append(before[1])
            others.append(after[1])
        return out, others

    def called_by(self, life_me):
        """Who of the people in it is me."""
        return {who: who in self.mine or who == ME or self.called.get(who, who).casefold() in life_me for who in dict.fromkeys(self.who)}

    def name(self):
        """(name, people): the oldest copy's, so what I wrote about someone stays with them after they change their name.
        What a service writes for someone who has left is a name only when no copy has another."""
        best = None
        for one in self.names:
            if best is None or (not real_name(one[1]), one[0]) < (not real_name(best[1]), best[0]):
                best = one
        return (best[1], best[2]) if best else (None, [])

    def order(self):
        """The places of its messages, oldest first; a chat with one copy keeps the order of its file."""
        places = list(range(len(self)))
        if self.copies > 1:
            places.sort(key=self.when)
        return places


def moment(at, day):
    """A message's time in seconds; when the file gives only the day, that day's start."""
    if at is not None:
        return at
    year, month, number = map(int, day.split("-"))
    return (date(year, month, number).toordinal() - 719163) * 86400


day_here = None  # the day of a moment on this computer's clock, once days go by it (selfkeeper.py: days_by_this_clock)


def day_at(at):
    """The day of a time in seconds, on the clock it was written by."""
    return date.fromordinal(719163 + int(at // 86400)).isoformat()


def edited(was, now):
    """Whether one can be the other after a change: more than half of the shorter one stands at the two ends of both. A
    message without words can be a picture that the other copy has a name for."""
    if not was or not now:
        return True
    short, start, end = min(len(was), len(now)), 0, 0
    while start < short and was[start] == now[start]:
        start += 1
    while end < short - start and was[-1 - end] == now[-1 - end]:
        end += 1
    return 2 * (start + end) > short


def one_note(was, now):
    """Whether two notes of one minute in a mood diary can be the same one: one was changed a little, or isn't there."""
    return not was or not now or edited(was, now)


def spread(times):
    return (min(times), max(times)) if times else None


def single(rows, least):
    """words → where they are, or None when they are there more than once."""
    found = {}
    for said, n in rows:
        if letters(said) >= least:
            found[said] = None if said in found else n
    return found


class Chats:
    """The chats of one service. A copy of a chat finds its chat by the service's own number for it, or else by its name
    or the phone number that stands for it, or else (WhatsApp, where a file has only a name, and people get renamed) by
    what was said in it."""

    def __init__(self, put, step=None):
        self.put, self.step = put, step
        self.all, self.keys, self.names = [], {}, {}
        self.rare = {}  # words said once in all chats → (chat, when)

    def add(self, key, name, rows, kind=None, people=(), mine=(), called=None, made=None, look=True):
        """One copy of one chat; `rows` are oldest first. `look`: whether to look for it by name and words when its number
        is new or it has none."""
        ends = max((moment(row[0], row[1]) for row in rows), default=0)
        made = ends if made is None else made
        known = known_as(name)
        chat = self.keys.get(key) if key is not None else None
        if chat is not None:
            chat.join(rows, made, self.step)
        elif look:
            by_name = "name" if real_name(name) else "same number"
            named = self.names.get(known, ()) if known else ()
            for sure, one in [*((by_name if key is None or one.key is None else "words", one) for one in named), *self.by_words(rows, known)]:
                if one.join(rows, made, self.step, sure):
                    chat = one
                    break
        if chat is None:
            chat = Chat(key, kind)
            chat.join(rows, made, self.step)
            self.all.append(chat)
        if key is not None:
            self.keys.setdefault(key, chat)
        if name:
            chat.names.append((ends, name, list(people)))
        if known and chat not in self.names.setdefault(known, []):
            self.names[known].append(chat)
        chat.mine.update(chat.also.get(who, who) for who in mine)
        for who, called_so in (called or {}).items():
            chat.called.setdefault(chat.also.get(who, who), called_so)
        if self.step == 60:
            for row in rows:
                if letters(row[3]) >= RARE:
                    was = self.rare.setdefault(row[3], (chat, moment(row[0], row[1])))
                    if was and was[0] is not chat:
                        self.rare[row[3]] = None  # said in two chats: it leads nowhere
        return chat

    def by_words(self, rows, known):
        """The chats where the same things were said at the same times under another name, and how sure that makes me. Both
        sides have to have said something long there more than once: what only I wrote can be one message to many, and what
        only they wrote can be a text passed on. A group needs three who write, since two can post the same in two groups."""
        votes = {}
        for row in rows if self.step == 60 else ():
            hit = self.rare.get(row[3]) if letters(row[3]) >= RARE else None
            if hit:
                shift = hit[1] // 60 * 60 - moment(row[0], row[1]) // 60 * 60
                if abs(shift) <= FARTHEST and shift % QUARTER == 0:
                    votes.setdefault(id(hit[0]), (hit[0], {}))[1].setdefault(row[2], set()).add(row[3])
        them = {who for who in {row[2] for row in rows} if who == THEM or (known and known_as(who) == known)} if votes else ()
        found = []
        for chat, said in sorted(votes.values(), key=lambda vote: -sum(map(len, vote[1].values()))):
            total = sum(map(len, said.values()))
            if them:
                theirs = sum(len(those) for who, those in said.items() if who in them)
                sides = (theirs, total - theirs)
            else:
                sides = sorted(map(len, said.values()))
                if known and len(sides) < 3:
                    continue
            if total >= ENOUGH and len(sides) > 1 and (min(sides) > 1 or len(sides) > 2):
                found.append(("other name", chat))
            elif them and theirs >= MANY:
                found.append(("other name, short answers", chat))
        return found

    def settle(self):
        for chat in self.all:
            self.put(chat)


def bare(name):
    """A name as it is compared: a file's name loses the signs a folder can't have, and an iPhone writes "ë" as two letters."""
    return "".join(sign for sign in unicodedata.normalize("NFKC", name).casefold() if sign.isalnum()) or name.casefold()


def find_me_by_title(me, chats):
    """Adds my name to `me` when nobody in any of these chats is known as me: two people write in a chat that is called
    after one of them, so the other one is me. So one chat is enough, and so is a service that calls me by another name
    than the rest. Someone a chat of mine is called after is never me."""
    in_it = [chat.called_by(me) for chat in chats.all]
    if any(any(who.values()) for who in in_it):
        return
    titles = [bare(chat.name()[0] or "") for chat in chats.all]
    others = Counter()
    for chat, names, title in zip(chats.all, in_it, titles):
        who = [chat.called.get(name) or name for name in names if name[:1] != "\0"]
        rest = [name for name in who if bare(name) != title]
        if len(who) == 2 and len(rest) == 1 and bare(rest[0]) not in titles:
            others[rest[0]] += 1
    if others:
        me.add(others.most_common(1)[0][0].casefold())


def find_me(me, stores, people=lambda chat: dict.fromkeys(chat.who)):
    """Adds my names to `me`. When none is known, whoever is in most chats is me. A name I had in another copy is
    mine as well: the same messages carry it there."""
    same = {}
    for chat in (chat for store in stores for chat in store.all):
        for name, here in chat.also.items():
            if here == ME:
                me.add(chat.called.get(name, name).casefold())
            elif real_name(name) and real_name(here):
                same.setdefault(name, here)

    def root(name):
        seen = set()
        while name in same and name not in seen:
            seen.add(name)
            name = same[name]
        return name

    if not me:
        presence, chats = Counter(), 0
        for chat in (chat for store in stores for chat in store.all):
            named = list(dict.fromkeys(root(name) for name in people(chat) if name[:1] != "\0"))
            presence.update(named)
            chats += bool(named)
        if chats > 1:
            me.add(presence.most_common(1)[0][0].casefold())
    mine = {root(name) for pair in same.items() for name in pair if name.casefold() in me}
    me.update(name.casefold() for pair in same.items() for name in pair if root(name) in mine)


class NearDays:
    """What one of a service's files tells with the day only, and another with the time in another time zone (Netflix: the
    list on the website, and the copy I can ask for). The day can be one off, so these wait until both have been read."""

    def __init__(self, put):
        self.put = put
        self.timed = Counter()  # thing and day, in the file that has the time
        self.rows = []

    def settle(self):
        for thing, day in self.rows:
            near = next((one for one in (day, *beside(day)) if self.timed[(thing, one)] > 0), None)
            if near:
                self.timed[(thing, near)] -= 1
            else:
                self.put(thing, day)


def beside(day):
    try:
        here = date.fromisoformat(day)
        return [(here - timedelta(days=1)).isoformat(), (here + timedelta(days=1)).isoformat()]
    except (ValueError, OverflowError):
        return []


class Copies:
    """What all the copies read so far hold, each thing once."""

    def __init__(self):
        self.known = {}  # kind → {thing: how many times the fullest copy has it}
        self.here = {}   # the same for the file being read
        self.kept = {}   # what waits until every file is read: Things and Chats, in the order they came
        self.diaries = []  # the mood diaries so far, each as (the first lines of its files, {when: mood})

    def next_file(self):
        self.here = {}

    def fresh(self, kind, key):
        """Whether this is one more than the other files have of the same thing."""
        here, known = self.here.setdefault(kind, {}), self.known.setdefault(kind, {})
        here[key] = count = here.get(key, 0) + 1
        if count <= known.get(key, 0):
            return False
        known[key] = count
        return True

    def diary(self, head, days):
        """Which mood diary this file is of. Two apps can both have a line for one day, so it goes by the file's first line,
        or, since an app adds a column now and then, by saying the same as before about half of the days or more. `days`:
        when → (mood, note)."""
        for n, (heads, known) in enumerate(self.diaries):
            both = [when for when in days if when in known]
            if head in heads or (both and 2 * sum(days[when][0] == known[when][0] and one_note(known[when][1], days[when][1]) for when in both) >= len(both)):
                heads.add(head)
                known.update(days)
                return n
        self.diaries.append(({head}, dict(days)))
        return len(self.diaries) - 1

    def things(self, kind, rows, put, close=None, blend=None):
        if kind not in self.kept:
            self.kept[kind] = Things(put, close, blend)
        self.kept[kind].add(rows)

    def chats(self, kind, put, step=None):
        if kind not in self.kept:
            self.kept[kind] = Chats(put, step)
        return self.kept[kind]

    def near_days(self, kind, put):
        if kind not in self.kept:
            self.kept[kind] = NearDays(put)
        return self.kept[kind]

    def settle(self):
        """Every file has been read: what waited is written down."""
        kept, self.kept = self.kept, {}
        for one in kept.values():
            one.settle()
        self.known, self.here = {}, {}
