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
from bisect import bisect_left
from collections import Counter
from datetime import date, timedelta

LONG = 8               # letters: shorter messages ("ok") say little about which chat this is
RARE = 12              # letters: from here on the words alone can lead to the chat they were said in
QUARTER = 900          # seconds: clocks around the world differ by whole quarters of an hour
FARTHEST = 26 * 3600   # and never by more than this
ME, THEM = "\0me", "\0them"  # who wrote it, where a file says only that much
NOT_A_NAME = {"deleted account", "facebook user", "instagram user", "an unknown number", "an unknown address", "(unknown)"}


def real_name(name):
    """Whether this is what someone is called: not a phone number, nor what a service writes for someone who left."""
    return bool(name) and name.casefold() not in NOT_A_NAME and bool(re.search(r"[^\d\s+()\-.~]", name)) and name[0] != "\0"


def letters(text):
    return len(text)


class Things:
    """What can be changed after it was written. Each row is [its number or exact time, the thing, its words, its version]:
    the same number in another copy is the same thing, and the newer version of it is kept, but words never give way to
    none. `close` says whether two versions can be of one thing at all; `put` writes one into the life at the end."""

    def __init__(self, put, close=None):
        self.put, self.close = put, close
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
    """One chat, put together from its copies. A row is (its time in seconds, day, who wrote it, the words, its number)."""

    def __init__(self, key, kind):
        self.key, self.kind = key, kind    # kind: "one", "group", "channel", or None when only the people in it tell
        self.names = []                    # (where its copy ends, name, the people in it)
        self.at, self.day, self.who, self.said, self.uid, self.made = [], [], [], [], [], []
        self.mine = set()                  # who of them is me, where the file says so
        self.called = {}                   # who → name, where the two differ
        self.also = {}                     # a name in one copy → the same person's name here
        self.copies = 0
        self.unnamed = ""                  # what to call it when no copy has a name

    def __len__(self):
        return len(self.at)

    def when(self, n):
        return moment(self.at[n], self.day[n])

    def push(self, row, made, shift=0, who=None):
        self.at.append(row[0] if row[0] is None else row[0] + shift)
        self.day.append(row[1])
        self.who.append(who if who is not None else row[2])
        self.said.append(row[3])
        self.uid.append(row[4])
        self.made.append(made)

    def join(self, rows, made, step, sure="same number"):
        """Adds another copy of this chat. `step`: the file tells the time to the second (1), to the minute and on the
        clock of the phone it came from (60, WhatsApp), or exactly (None). `sure`: how I know it is this chat. By the
        service's own number for it ("same number") there is no doubt. By "name", it isn't when the two cover the same
        time and agree on less than half of it. By "words", it is only when they agree on half of it. When it isn't,
        nothing is added and the answer is False."""
        if not rows:
            return True
        ours, theirs = spread([self.when(n) for n in range(len(self))]), spread([moment(row[0], row[1]) for row in rows])
        found, shifts = [None] * len(rows), [0] * len(rows)
        if ours and theirs[0] <= ours[1] + FARTHEST and ours[0] <= theirs[1] + FARTHEST:
            found, shifts = self.match(rows, step, sure)
            if found is None:
                return False
        elif sure == "words":
            return False
        self.copies += 1
        for n, row in enumerate(rows):
            who = self.also.get(row[2], row[2])
            place = found[n]
            if place is None:
                self.push(row, made, shifts[n], who)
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
        evident = True
        if step == 60 or sure != "same number":
            moved = [moment(row[0], row[1]) + shifts[j] for j, row in enumerate(rows)]
            mine = [self.when(n) for n in range(len(self))]
            low, high = max(min(mine), min(moved)), min(max(mine), max(moved))
            here = sum(1 for at in mine if low <= at <= high)
            there = sum(1 for at in moved if low <= at <= high)
            both = sum(1 for place in found if place is not None)
            evident = both > 0 and 2 * both >= min(here, there)
            if not evident and (min(here, there) > 0 or sure == "words") and sure != "same number":
                return None, None
        known = set(self.who)
        for name, count in votes.items():
            if name not in known:
                self.also[name] = count.most_common(1)[0][0]
        if evident:  # the same minute and person, other words: it was edited, or one copy has the picture's name instead
            spots = {}
            for n in range(len(self)):
                if free[n]:
                    spots.setdefault((tick(self.when(n)), self.who[n]), []).append(n)
            for places in spots.values():
                places.reverse()
            for j, row in enumerate(rows):
                if found[j] is None:
                    places = spots.get((tick(moment(row[0], row[1]) + shifts[j]), self.also.get(row[2], row[2])))
                    found[j] = self.take(places, row[4])
        return found, shifts

    def take(self, places, uid):
        """The first of these places that can be the same message, and it is used up. Two different numbers are two messages."""
        for k in range(len(places or ()) - 1, -1, -1):
            if uid is None or self.uid[places[k]] is None:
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
    """The chats of one service. A copy of a chat finds its chat by the service's own number for it, or else by its name,
    or else (WhatsApp, where a file has only a name, and people get renamed) by what was said in it."""

    def __init__(self, put, step=None):
        self.put, self.step = put, step
        self.all, self.keys, self.names = [], {}, {}
        self.rare = {}  # words said once in all chats → (chat, when)

    def add(self, key, name, rows, kind=None, people=(), mine=(), called=None, made=None, look=True):
        """One copy of one chat; `rows` are oldest first. `look`: whether to look for it by name and words when its number
        is new or it has none."""
        ends = max((moment(row[0], row[1]) for row in rows), default=0)
        made = ends if made is None else made
        chat = self.keys.get(key) if key is not None else None
        if chat is not None:
            chat.join(rows, made, self.step)
        elif look:
            named = self.names.get(name.casefold(), ()) if real_name(name) else ()
            for sure, one in [*(("name" if key is None or one.key is None else "words", one) for one in named), *(("words", one) for one in self.by_words(rows))]:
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
            known = self.names.setdefault(name.casefold(), [])
            if chat not in known:
                known.append(chat)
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

    def by_words(self, rows):
        """The chat where two people said the same things at the same times, whatever it is called there."""
        votes = {}
        for row in rows if self.step == 60 else ():
            hit = self.rare.get(row[3]) if letters(row[3]) >= RARE else None
            if hit:
                shift = hit[1] // 60 * 60 - moment(row[0], row[1]) // 60 * 60
                if abs(shift) <= FARTHEST and shift % QUARTER == 0:
                    votes.setdefault(id(hit[0]), (hit[0], []))[1].append(row[2])
        return [chat for chat, who in sorted(votes.values(), key=lambda vote: -len(vote[1])) if len(set(who)) > 1]

    def settle(self):
        for chat in self.all:
            self.put(chat)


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

    def things(self, kind, rows, put, close=None):
        if kind not in self.kept:
            self.kept[kind] = Things(put, close)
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
