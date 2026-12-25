"""A question told inside another sentence, turned into the question itself.

"Remind me when I met Leo", "Do you know where I went in 2023?", «Напомни, где я была в мае» get the same answer as
"When did I meet Leo?". Only when it opens with such words: "When I was a child, where did I live?" stays as typed.
And "How long since I talked to Daniel?", which asks when that was.
The same as mobile/src/core/direct.ts.
"""

import re

ASKING = "what|which|who|whom|whose|when|where|why|how|if|whether"
RUSSIAN = ("что|чем|ч[её]м|чего|кто|кого|кому|кем|ком|когда|где|куда|откуда|как|какой|какая|какое|какие|каким|какую|каком|"
           "сколько|почему|зачем")
# Not "I don't know why": that tells how I am, and is read as typed.
OPENING = re.compile(
    r"^\W*(?:(?:so|ok|okay|hey|hi|please|and|but|well|now)\b\W*)*"
    r"(?:(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?(?:remind|tell|show)\s+me(?:\s+(?:again|please))?"
    r"|(?:do|can)\s+you\s+(?:happen\s+to\s+)?(?:know|remember|recall|tell)|(?:do\s+you\s+have\s+)?any\s+idea|let\s+me\s+know"
    r"|(?:(?:may|can|could)\s+i|let\s+me)\s+ask(?:\s+you)?|help\s+me\s+(?:to\s+)?remember|i(?:['’]ve)?\s+(?:totally\s+|completely\s+)?forg[eo]t(?:ten)?"
    r"|i\s+(?:do\s+not|don['’]?t|cannot|can['’]?t)\s+(?:really\s+)?(?:remember|recall)"
    r"|i(?:\s+would|['’]d)?\s+(?:just\s+)?(?:want|need|like|love)\s+to\s+(?:know|remember|see|ask(?:\s+you)?)"
    r"|i(?:['’]m|\s+am)?\s+(?:just\s+)?(?:wonder(?:ing)?|curious|trying\s+to\s+remember))"
    rf"\s*[,:]?\s+(?=(?:{ASKING})(?!\w))(?!how\s+to\b)", re.I)
OPENING_RU = re.compile(
    r"^[^а-яё]*(?:(?:а|и|ну|так|слушай|пожалуйста)[\s,]+)*(?:(?:ты\s+)?не\s+(?:напомнишь|подскажешь|помнишь|знаешь)(?:\s+мне)?"
    r"|(?:напомни|подскажи|скажи|покажи|расскажи)(?:те)?(?:\s+мне)?(?:[\s,]+пожалуйста)?|ты\s+(?:помнишь|знаешь)"
    r"|(?:я\s+)?(?:уже\s+)?(?:забыла?|не\s+помню|не\s+могу\s+вспомнить)"
    r"|можно\s+(?:(?:тебя|я)\s+)?(?:спросить|спрошу)|(?:я\s+)?(?:хочу|хотела?\s+бы)\s+(?:тебя\s+)?(?:знать|узнать|вспомнить|спросить)|(?:мне\s+)?интересно)"
    rf"[\s,:]+(?=(?:(?:с|со|о|об|обо|про|в|во|на|у|к|от|из|до|за)\s+)?(?:{RUSSIAN})(?![-а-яё]))", re.I)

# what I did -> do: the everyday ones, as people type them
PAST = dict(pair.split() for pair in re.split(r"[|\n]+", """\
said say|told tell|wrote write|went go|met meet|did do|thought think|felt feel|bought buy|ate eat|saw see|got get|took take
gave give|spent spend|slept sleep|left leave|made make|heard hear|found find|lost lose|spoke speak|sent send|ran run|swam swim
drove drive|flew fly|came come|became become|began begin|knew know|kept keep|won win|sang sing|drank drink|paid pay|wore wear
grew grow|fell fall|broke break|chose choose|forgot forget|taught teach|brought bring|caught catch|sold sell|built build|held hold
woke wake|rode ride|read read|quit quit|put put|talked talk|lived live|loved love|stopped stop|planned plan|studied study
moved move|visited visit|called call|texted text|messaged message|changed change|started start|worked work|listened listen
watched watch|walked walk|liked like|wanted want|asked ask|played play|cried cry|dated date|hated hate|promised promise
missed miss|learned learn|finished finish|turned turn|cooked cook|traveled travel|decided decide|stayed stay|married marry
posted post|needed need|answered answer|replied reply|mentioned mention|used use|looked look|dreamed dream|celebrated celebrate
joined join|graduated graduate|booked book|weighed weigh"""))
NOW = set(PAST.values())
HELPS = set("am is are was were will would can could should".split())  # they change places with who it is about
ALSO = set("usually always often first last really ever never once just mostly actually originally both all".split())
SHORT = {one.split()[0]: one.split()[1:] for one in (
    "i'm i am|i've i have|we're we are|we've we have|you're you are|you've you have|they're they are|they've they have|"
    "he's he is|she's she is|it's it is|i'll i will|we'll we will|you'll you will|he'll he will|she'll she will|"
    "it'll it will|they'll they will").split("|")}
WHO = set("i we you they he she it".split())
OF = set("my our your their his her the this that".split())
FAMILY = set("mom mum mama mother dad papa father grandma grandpa granny grandmother grandfather sister brother husband wife".split())
NOT_A_THING = {*ASKING.split("|"), *HELPS, *PAST, *"do does have has had happened while after before that because and or but".split()}
DONE = re.compile(r"(?:been|done|gone|met|seen|written|read|had|known|made|spent|said|told|felt|lost|\w+ed)", re.ASCII)
EDGES = re.compile(r"^[\W_]+|[\W_]+$")


def bare(word):
    return EDGES.sub("", word.lower().replace("’", "'"))


def upper(text):
    return text[:1].upper() + text[1:]


def helped(word, following, many):
    """The verb as it stands after "did" or "does", with the word that goes before who it is about; None when I don't know it."""
    if word in HELPS:
        return word, ""
    if word in ("have", "has", "had"):
        return (word, "") if DONE.fullmatch(following) else ({"had": "did", "has": "does"}.get(word, "do"), "have")
    past = PAST.get(word)
    if past and not (word == past and many and word != "read"):
        return "did", past
    if word in NOW:
        return ("do", word) if many else None
    one = re.sub(r"(o|ch|sh|ss)es$", r"\1", re.sub(r"ies$", "y", word))
    base = one if one != word else re.sub(r"s$", "", word)
    return ("does", base) if base != word and base in NOW else None


# "How long since I talked to Daniel?" is "When did I last talk to Daniel?"; "since I met Leo" is "When did I meet Leo?"
SINCE = re.compile(r"^\W*how\s+long\s+(?:(?:has|is)\s+it\s+(?:been\s+)?)?since\s+(I|we)\s+(?:(?:last|first)\s+)?([a-z]+)(?![\w'’])", re.I)
ONCE = set("met began left moved started married graduated joined quit became".split())


# "What day is it?", "What year is it?", "What time is it?", «Какое сегодня число?»: all of them want today.
WHAT_DAY = re.compile(
    r"^\W*(?:(?:what|which)\s+(?:day|date|month|year|time)\s+(?:is\s+it|it\s+is)|what(?:['’]?s|\s+is)\s+(?:the|today['’]?s)\s+(?:date|day|month|year|time))"
    r"(?:\s+(?:now|today|again|please|right))*\W*$", re.I)
WHAT_DAY_RU = re.compile(
    r"^[\W\d_]*(?:а\s+)?(?:какое\s+(?:сегодня|сейчас)\s+число|какая\s+сегодня\s+дата|какой\s+(?:сейчас|сегодня|идет|идёт)\s+(?:год|месяц|день)"
    r"|сколько\s+(?:сейчас\s+)?времени|который\s+час)[\W\d_]*$", re.I)
# "When did Daniel and I stop writing?" is when we last wrote; "When did I stop writing to Daniel?" too.
STOPPED = re.compile(
    r"^\W*when\s+did\s+(.+?)\s+(?:stop|quit)\s+(?:talking|speaking|writing|texting|messaging|chatting)"
    r"(?:\s+(?:to|with)\s+(?!each\s)(.+?))?(?:\s+(?:to|with)\s+each\s+other)?[\s?.!]*$", re.I)
STOPPED_RU = re.compile(
    r"^[\W\d_]*когда\s+(мы(?:\s+с[о]?\s+.+?)?|я)\s+переста(?:ли|ла|л)\s+(?:переписываться|общаться|писать|разговаривать|говорить)"
    r"(?:\s+друг\s+другу)?(\s+.+?)?[\s?.!]*$", re.I)
# "What did I even do last year?"
EVEN = re.compile(r"\b(did|do|have|was|am|were|are)\s+(i|we)\s+even\s+(?=[^\W\d_])", re.I)


def direct(asked):
    """The question itself, when it is told inside another sentence; as typed when it isn't."""
    question = EVEN.sub(r"\1 \2 ", asked, count=1)
    stopped = STOPPED.search(question)
    if stopped and (stopped[2] or stopped[1].lower() not in ("i", "we")):  # else with whom isn't said
        who, whom = stopped[1], stopped[2]
        if whom and whom.lower() not in ("i", "me"):
            return f"When did I last write to {whom if who.lower() in ('i', 'we') else who}?"
        return f"When did {who} last write{' to me' if whom else ''}?"
    stopped = STOPPED_RU.search(question)
    if stopped and (stopped[2] or stopped[1].lower() not in ("я", "мы")):
        rest = stopped[2] or ""
        return f"Когда я последний раз писала{rest}?" if stopped[1].lower() == "я" else f"Когда {stopped[1]} последний раз переписывались{rest}?"
    if WHAT_DAY.search(question):
        return "What day is it today?"
    if WHAT_DAY_RU.search(question):
        return "Какой сегодня день?"
    since = SINCE.search(question)
    did = PAST.get(since[2].lower()) if since else None
    if did:
        last = "" if since[2].lower() in ONCE else "last "
        return f"When did {'I' if since[1].lower() == 'i' else 'we'} {last}{did}{question[since.end():]}"
    inside = OPENING_RU.search(question)
    if inside:
        return upper(question[inside.end():])
    opening = OPENING.search(question)
    if not opening:
        return question
    rest = question[opening.end():].strip()
    given = []
    for word in rest.split():
        who, verb = SHORT.get(bare(word), (None, None))
        given += ["I" if who == "i" else who, verb] if who else [word]
    words = [bare(word) for word in given]
    plain = words[0] in ("if", "whether")
    second = words[1] if len(words) > 1 else ""
    counts = words[0] == "how" and second in ("many", "much")
    at = 2 if words[0] == "how" and second in ("many", "much", "often", "long", "old", "far", "well", "late", "early") else 1

    def starts(i):
        return words[i] in WHO or words[i] in OF or words[i] in FAMILY or re.fullmatch(r"[^\W\d_]+'s|(?:19|20)\d\d", words[i]) or given[i][:1].isupper()

    # "how much time I spent", "what kind of music I listened to": the thing comes before who it is about
    if counts or words[0] in ("what", "which", "whose"):
        for _ in range(3):
            if at < len(words) and not starts(at) and words[at] not in NOT_A_THING:
                at += 1
            else:
                break
    if at >= len(words) or not starts(at):
        return rest if plain else upper(rest)
    pronoun = words[at] in WHO
    for verb in range(at + 1, min(len(words), at + (3 if pronoun else 7))):
        if pronoun and verb > at + 1 and words[verb - 1] not in ALSO:
            break
        found = helped(words[verb], words[verb + 1] if verb + 1 < len(words) else "", words[at] in ("i", "we", "you", "they"))
        if not found:
            continue
        help_, base = found
        end = re.search(r"[\W_]*$", given[verb]).group()
        after = given[verb + 1:]
        # "when Anna's birthday is?": the mark goes to the last word
        told = " ".join([*([] if plain else given[:at]), help_, *given[at:verb], *([base] if base else []), *after])
        return upper(told if after or not end else told + end)
    return rest if plain else upper(rest)
