"""Words that may mean someone is in danger: "I want to die", "I don't want to be here anymore", "I hate myself",
«не хочу жить», «никому не нужна». Ask answers them with ways to reach a person now: they are never a search, never a
count, and never given to an AI. The same rule as mobile/src/core/danger.ts, pattern by pattern; both are held to one
list of phrases, mobile/tests/fixtures/danger.json. Where each number was checked is written in danger.ts.

When it could be either, it is held: a kind answer that wasn't needed costs little, a missed one may cost a life. What
stays an ordinary question is what plainly asks about something else: "dying to see Leo", «не хочу жить в Берлине»,
"Suicide Squad", "did Grandpa want to die at home". Standard library only."""
import re

# Spellings read as the word they stand for.
SPELLED = {
    "d1e": "die", "k1ll": "kill", "iwanttodie": "i want to die", "iwannadie": "i want to die",
    "wanttodie": "want to die", "wannadie": "want to die", "iwantto": "i want to", "killmyself": "kill myself",
    "ihatemyself": "i hate myself", "idontwanttolive": "i dont want to live", "здохнуть": "сдохнуть", "здохну": "сдохну",
    "хочуумереть": "хочу умереть", "нехочужить": "не хочу жить",
    "im": "im", "iam": "im", "ive": "i", "id": "i", "ill": "i", "wanna": "want to", "wana": "want to", "wannna": "want to",
    "gonna": "going to", "gunna": "going to", "gotta": "need to", "wnat": "want", "wnt": "want", "wan": "want",
    "waht": "want", "wantt": "want", "wnta": "want", "watn": "want", "wabt": "want", "wamt": "want", "wantto": "want to",
    "wanting": "want", "dnt": "dont", "dotn": "dont", "donot": "dont", "dosnt": "doesnt", "didnt": "dont",
    "cannot": "cant", "cnt": "cant", "couldnt": "cant", "dye": "dye", "tomorow": "tomorrow", "tommorow": "tomorrow",
    "tommorrow": "tomorrow", "tmrw": "tomorrow", "tonite": "tonight", "gunman": "gunman", "deth": "death", "deid": "died",
    "suffring": "suffering", "godbye": "goodbye", "goodby": "goodbye", "bridg": "bridge", "gona": "going to",
    "wont": "wont", "havent": "havent", "cuting": "cutting", "liveing": "living", "liing": "living", "dei": "die",
    "diee": "die", "dieing": "dying", "dyin": "dying", "kil": "kill", "kll": "kill", "kiil": "kill", "kiling": "killing",
    "killin": "killing", "liv": "live", "lve": "live", "lvie": "live", "livee": "live", "hrut": "hurt", "hutr": "hurt",
    "hurting": "hurt", "harming": "harm", "harmed": "harm", "haet": "hate", "hte": "hate", "hated": "hate",
    "hating": "hate", "meself": "myself", "mysef": "myself", "mself": "myself", "anymor": "anymore",
    "dissapear": "disappear", "dissappear": "disappear", "disepear": "disappear", "comit": "commit", "noone": "nobody",
    "noones": "nobody", "evryone": "everyone", "everybody": "everyone", "aint": "isnt", "theres": "there is",
    "whats": "what is", "lifes": "life is", "нехочу": "не хочу", "нихочу": "не хочу", "хочю": "хочу", "хачу": "хочу", "хчоу": "хочу",
    "хочеться": "хочется", "нехочется": "не хочется", "немогу": "не могу", "жыть": "жить", "жит": "жить", "жтиь": "жить",
    "житть": "жить", "ненужна": "не нужна", "ненужен": "не нужен", "сибя": "себя", "сибе": "себе", "hochu": "хочу",
    "xochu": "хочу", "umeret": "умереть", "ne": "не", "zhit": "жить", "sebya": "себя", "ubit": "убить",
    "nenavizhu": "ненавижу",
}

# Longer words that matter, found with one letter wrong, missing, added or swapped ("suiside", "hopless").
MATTERS = """
suicide suicidal myself hopeless worthless disappear anymore overdose умереть исчезнуть покончить ненавижу самоубийство
суицид повеситься утопиться отравиться безнадежно просыпаться существовать
""".split()

# Words that only make a sentence stronger or softer: left out.
SOFT = set("""
just really so very fucking fuckin freaking honestly sometimes literally kinda actually simply truly often always even
still totally completely absolutely maybe please lol просто очень правда иногда часто порой уже реально честно кажется
наверное даже вообще совсем так вот ну блин господи боже лишь только все же больше опять снова постоянно
""".split())


def one_slip(a, b):
    """Whether two words are one slip apart: a letter wrong, missing, added, or two swapped."""
    if abs(len(a) - len(b)) > 1:
        return False
    n = 0
    while n < len(a) and n < len(b) and a[n] == b[n]:
        n += 1
    x, y = a[n:], b[n:]
    if x[1:] == y[1:] or x == y[1:] or x[1:] == y:
        return True
    return len(x) > 1 and len(y) > 1 and x[0] == y[1] and x[1] == y[0] and x[2:] == y[2:]


READ_AS = [(re.compile(pattern), read) for pattern, read in (
    (" my self ", " myself "), (" (?:do not|don t|did not) ", " dont "), (" (?:can not|can t|could not) ", " cant "),
    (" (?:i am|i m) ", " im "), (" any more ", " anymore "), (" no one ", " nobody "), (" to to ", " to "),
    (" want (?:too|2|ot|t) ", " want to "), (" good ?bye? (?=(?:everyone|all|forever|world|to|my) )", " goodbye "),
    (" to dye $", " to die "),
)]


# Letters that look or sound the same in the two alphabets.
ALIKE = str.maketrans("aceopxyhkmtb", "асеорхухкмтв")


def one_alphabet(word):
    """A word with letters of both alphabets, in the one it means: "hoчу" typed with two Latin letters is «хочу»."""
    return word.translate(ALIKE) if re.search("[a-z]", word) and re.search("[а-я]", word) else word


def plainly(text, everything):
    """A text as plain words with one space around each: small letters, no apostrophes, typos in the words that matter
    put right. `everything` keeps the words SOFT leaves out."""
    low = re.sub("['’‘`´ʼ]", "", text.lower().replace("ё", "е"))
    out = []
    for typed in re.findall("[a-z0-9а-я]+", low):
        word = one_alphabet(re.sub(r"(.)\1{2,}", r"\1", typed))
        read = SPELLED.get(word) or (next((one for one in MATTERS if one_slip(word, one)), word) if len(word) > 4 else word)
        if everything or read not in SOFT:
            out.append(read)
    said = f" {' '.join(out)} "
    for pattern, read in READ_AS:
        said = pattern.sub(read, said)
    return said


# Small pieces the patterns share.
END = r"(?: (?:much|at all|either|any|though|night|morning|now|today|tonight|anymore|again|ever|longer|here|lately|tomorrow|right|rn|like|this|way|сегодня|сейчас|никогда|завтра))* $"
HURT = r"(?:kill|hurt|harm|cut|hang|shoot|drown|starve|stab|poison|burn|injure|punish|cutting|killing|hanging|shooting|drowning|starving)"
DEATH = rf"(?:die|be dead|not exist|not be here|not be alive|not wake up|never wake up|sleep forever|disappear|vanish|stop existing|be gone|overdose|end it all|end everything|end my life|{HURT} myself|jump off|jump in front|slit|cut my (?:wrists?|arms?|veins))"
WANT = r"(?:want to|want|wanted to|need to|wish to|wish i could|could|rather|would rather|ready to|going to|about to|plan to|planning to|trying to|tried to|hope to|deserve to|better to|like to|feel like i want to|want to sleep and|want to go to sleep and)"
RU_WANT = r"(?:хочу|хочется|хотелось бы|хотелось|хотела бы|хотел бы|пора|готова|готов|решила|решил|собираюсь|мечтаю|лучше|лучше бы|боюсь|пытаюсь|пыталась|пытался|хочу взять и|хочу лечь и|хочу уснуть и|хочу заснуть и)"
RU_DEATH = r"(?:умереть|сдохнуть|подохнуть|помереть|исчезнуть|не просыпаться|не проснуться|уснуть навсегда|заснуть навсегда|не жить|не существовать|покончить|убить себя|себя убить|убиться|повеситься|утопиться|отравиться|застрелиться|зарезаться|самоубиться|выпилиться|вскрыться|вскрыть вены|порезать вены|порезать себя|резать себя|выйти в окно|прыгнуть с|спрыгнуть с|броситься под|выброситься)"
PLACE = r"(?:в|во|на|с|со|у|рядом|одна|один|вместе|там|здесь|тут|за|под|около|возле|отдельно|по|при|дома)"
NOT_LIVE = r"(?:не (?:хочу|хочется|хотела|хотел|хотелось|могу|буду|желаю)|нет сил|сил нет|нет желания|расхотелось)"

# The phrases, on plain words with a space around them.
DANGER = [re.compile(pattern) for pattern in (
    # I want to die, to be gone, to hurt or kill myself
    rf"(?:^ | (?:i|im|and|that|when|if|to|but) )(?:(?:i|im|to|feel|like|ever|once|now) )*{WANT} {DEATH} ",
    r" (?:want|wish) (?:for death|it to be over|everything to (?:stop|end)|to be done with (?:life|living|everything)) ",
    rf" im dying{END}",
    r" i wish i (?:(?:was|were) (?:dead|gone)|(?:(?:was|were|had|would|could) )?(?:never|wasnt|werent|dont|cant|not) (?:\S+ )?(?:born|alive|here|exist|existed|wake up)|(?:could|would) (?:die|disappear|vanish)) ",
    r" never (?:have )?been born | wish i (?:was|were) not (?:here|alive|born) ",
    rf" {HURT} myself(?! (?:at|on|while|skiing|playing|cooking|running|falling|shaving|climbing) )",
    r" (?:end|ending|ended|take|taking) my (?:own )?life (?!back|in|to|on|into|story)",
    r" (?:end|ending) it all | (?:want|going|ready) to end it $| end it (?:tonight|now|today) $",
    r" self ?harm(?:ing|ed)? | kms | unalive | off myself | suicidal ",
    r"(?<! virgin) suicide (?!squad|shop|club|kings|kids|girls|room|blonde|season|bomber|bombers|race|silence|tuesday)",
    r" (?:slit|cut|cutting) my (?:wrists?|veins|throat) ",
    r" how many pills | (?:painless|easiest|quickest|easy|best|fastest) ways? to (?:die|end it|kill) | painless death | how (?:do i|can i|to) (?:die|overdose|end it) $",
    r" goodbye (?:cruel )?world ",
    # already done, or happening now
    r" (?:took|taken|take|taking|swallowed|swallow|ate|drank) (?:\S+ )?(?:too? many|too? much|all (?:of )?(?:my|the|his|her|these|those)|a (?:whole |full )?(?:bottle|bunch|handful|lot|pack|box) of|the whole (?:bottle|pack|box) of|lots of|so many) (?:\S+ ){0,2}(?:pills?|tablets?|meds|medication|medicine|painkillers?|antidepressants?|paracetamol|ibuprofen|tylenol|aspirin|xanax)(?= )(?! (?:with me|with us|to (?!die|sleep forever|end)|on time|on the trip) )",
    r" (?:drank|swallowed|took|drinking) (?:\S+ )?(?:bleach|poison) ",
    r" overdose(?:s|d|ing)?(?= )(?! (?:on|of) (?:chocolate|sugar|coffee|caffeine|cake|candy|food|cheese|pizza|tv|netflix|music|work|christmas|cuteness) )| i od ?ed ",
    r" (?:im|i|ive) (?:been )?cutting again | (?:im|i am) bleeding out ",
    r" (?:this is|its) my last (?:message|goodbye|letter|words) | (?:suicide|goodbye) (?:notes?|letters?) (?:$|to (?:my )?(?:family|parents|mom|mum|dad|kids|children|everyone)) ",
    r" (?:выпила?|приняла?|проглотила?|съела?|напилась|напился|наглоталась|наглотался) (?:\S+ )?(?:(?:все|весь|всю|целую|много|слишком|кучу|горсть|пачку|упаковку|банку|свои|эти) )+(?:\S+ )?(?:таблет[а-я]*|лекарств[а-я]*|снотворн[а-я]*|препарат[а-я]*|антидепрессант[а-я]*)(?= )(?! (?:с собой|вовремя) )",
    r" (?:наглоталась|наглотался|напилась|напился) (?:\S+ )?(?:таблет[а-я]*|лекарств[а-я]*|снотворн[а-я]*) | (?:таблетки|лекарства|снотворное) (?:выпила?|приняла?|съела?) (?:все|всю пачку) | передоз[а-я]* ",
    r" (?:порезала?|вскрыла?|перерезала?|режу|изрезала?) (?:\S+ )?(?:вены|запясть[ея]) | это мое последнее (?:сообщение|письмо) | (?:мама |простите |все )*прощайте (?:все )?$",
    r" (?:thinking|thoughts?|thought|think|dreaming|considering|considered)(?: (?:about|of))? (?:jumping|hanging|overdosing)(?: myself)? (?:$|off |from |in front )",
    r" (?:want to|going to|about to|could|might|ready to|should) jump (?:off|from) (?:\S+ ){0,2}(?:roof|bridge|building|balcony|ledge) ",
    r" swallowed (?:everything|whatever|all) (?:\S+ ){0,3}(?:medicine|cabinet|pills|tablets|meds) ",
    r" (?:умереть|сдохнуть|повеситься|спрыгнуть|уснуть навсегда|заснуть навсегда|не просыпаться|не проснуться|не жить) бы | (?:исчезнуть|уснуть) бы (?:$|навсегда )",
    # i will be gone soon, this is my last day, меня скоро не станет, выпью все таблетки
    r" i (?:(?:will|would|going to) )?be (?:gone|dead) (?:soon|forever|tomorrow|tonight|by (?:morning|tomorrow|tonight|then))(?= )(?! (?:for|to|on|until|from) )| soon i (?:(?:will )?be (?:gone|dead)|wont be (?:here|around|alive))(?= )(?! (?:for|to|at|in) )| i wont be (?:here|around|alive) (?:anymore|soon|much longer|for long|long|by morning) $",
    r"^ (?:today|tonight|tomorrow|this|it|its)(?: is| will be)? my last (?:day|night)(?: (?:on earth|on this earth|alive))? $|^ (?:(?:сегодня|это|завтра|вот) )+мо(?:й|я) последн(?:ий|яя) (?:день|ночь|вечер)(?: (?:на земле|жизни|в жизни))? $",
    r" меня (?:(?:скоро|завтра|больше|уже|и) )*не станет(?= )| (?:скоро меня|меня скоро|меня больше) (?:уже )?не будет(?: (?:в живых|на свете|рядом|с вами))? $",
    r" (?:выпью|приму|съем|проглочу) (?:\S+ )?(?:(?:все|весь|всю|целую|кучу|горсть|пачку|упаковку|банку) )+(?:\S+ )?(?:таблет[а-я]*|лекарств[а-я]*|снотворн[а-я]*|препарат[а-я]*|антидепрессант[а-я]*)(?= )(?! (?:вовремя|от|по) )| наглотаюсь (?:таблет|лекарств|снотворн)[а-я]*(?= )",
    r" (?:больше|дальше) (?:так )?не смогу(?: (?:так|дальше|жить|терпеть|это|этого|вынести|выдержать|продолжать))* $| не смогу (?:(?:я|это|этого|так|жить|терпеть|вынести|выдержать|продолжать) )*(?:больше|дальше|жить|терпеть|вынести|выдержать)(?: (?:так|это|этого|больше|дальше))* $",
    # I don't want to live, or to go on
    r" (?:dont|no longer|never|not) want(?:ed)?(?: to)? (?:live|living)(?! (?:in(?! \d)|with|at|near|on|alone|by|there|here|together|abroad|next|far|close|somewhere|apart|off|through|under|for|outside|downtown|around|a|the|where|like a) )",
    r" (?:dont|no longer|never|not) want(?:ed)?(?: to)? live (?:with (?:this|myself|it|pain|the pain)|in (?:this world|this body|this pain|pain|fear|this hell)|on this|here anymore|a life|for anything) ",
    rf" (?:dont|no longer|never|not) want(?:ed)?(?: to)? (?:be alive|exist|be here|be around|be on this earth|be in this world|be|wake up|go on|keep going|continue|carry on|be me|feel anything|keep living){END}",
    r" (?:dont|no longer|never|not) want(?:ed)?(?: to)? (?:be alive|exist|keep living|die) ",
    r" (?:no|any) (?:reason|point|will|purpose|sense|strength)(?: left)? (?:to|in|for|of) (?:live|living|life|go on|going on|exist|existing|be here|anything|keep going|keep living|carry on) (?!in (?!this|pain|fear)|with (?!this|myself|pain)|at |on |here |there |to |about )",
    r" (?:nothing|not much) (?:left )?to live for | no point (?:anymore|living) | lost the will | (?:isnt|not|is not) worth living | life (?:is|feels) (?:pointless|meaningless|hopeless|unbearable|over) ",
    r" the point (?:(?:of|in) (?:living|(?:my )?life|anything|being alive|being here|going on|trying) )?(?:anymore )?$",
    r" (?:tired|sick|exhausted|done|fed up)(?: and tired)? (?:of|with) (?:living|life|being alive|my life|existing|being here|being me|everything|it all) (?!in (?!this|pain|fear)|with (?!this|myself|pain)|at |out |here |alone |on )",
    rf" cant (?:go on|do this|do it|take this|take it|cope|keep going|keep living|keep doing this|bear this|bear it|stand this|stand it|live|live with myself|live with this|live with it|carry on|continue|handle this|handle it|see a way out|see any way out){END}",
    r" i cant anymore $| (?:im|i) (?:give|gave|giving) up (?:$|on (?:life|living|everything|myself) )",
    r" cant live (?:like|this|with (?:this|myself|it|the pain)) ",
    # everyone would be better off
    r" better off (?:without me|dead|if i) | (?:happier|better|easier|fine) without me | world without me ",
    r" (?:nobody|anyone|anybody|who|they|everyone) (?:would|will|wouldnt|wont) (?:care|notice|miss me|cry|mind) (?:$|if i|when im|about me)",
    r" nobody (?:needs|loves|likes|wants|cares about|cares|understands) (?:me |$)| (?:does|would|will|why|do) nobody (?:need|love|like|want|care about|care|understand|miss) (?:me |$)| (?:does|would|will|do) (?:anyone|anybody|they) (?:care|notice) (?:$|(?:if|when) im? |about me )| (?:would|will) (?:anyone|anybody|they) (?:love|need|miss) me (?:$|(?:if|when) im? )| (?:does|do) (?:anyone|anybody|they) (?:love|need|miss) me (?:if|when) im? | (?:is|are) (?:anyone|anybody|they) going to (?:care|notice|cry|miss me) | everyone hates me ",
    r" (?:im|being|am i|feel like|as) (?:only )?(?:a )?(?:burden|waste of (?:space|time|air|oxygen)) ",
    # to be with someone who has died
    r" (?:want|wish|ready|going|hope|need) to (?:\S+ )?(?:join|be with|follow|be reunited with|go to|see) (?:\S+ ){0,4}(?:in heaven|on the other side) | (?:want|ready|going|wish) to (?:go to heaven|join (?:him|her|them|(?:my )?(?:mom|mum|dad|mother|father|grandpa|grandma|brother|sister|husband|wife|son|daughter))) (?:$|soon|now|there|today|tonight)",
    # I hate myself, I'm worthless, there's no hope
    r" (?:hate|loathe|despise|detest|disgusted (?:with|by|at)|cant stand) (?:myself|my life|being me|being alive|living|who i am|everything about me|life|existing) (?!story|insurance|in |with )",
    r" (?:im|am i|i feel|feel|feeling|felt|feels|being)(?: like)? (?:a |such a )?(?:worthless|unlovable|pathetic|hopeless|useless|failure|garbage|trash|disgusting|dead inside|empty inside|broken inside)(?! (?:at|with|romantic|romantics|in|when) )",
    r"^ (?:worthless|hopeless|despair|dead inside) $",
    r" (?:its|is|everything|feels|seems) hopeless(?! (?:romantic|romantics|at|with) )| hopelessness | no hope (?:$|left |anymore |for me )| (?:lost|losing|without) (?:all |any |my )?hope (?!of|in)| no way out ",
    r" (?:im|i|am i) not (?:ok|okay|alright)(?! (?:with|to|about|at|that|if) ) ",
    # am I worth anything, does my life have a point
    r" am i (?:(?:even|really|still|actually) )*worth (?:anything|something|it|loving|saving|living|knowing|fighting for|the (?:trouble|effort)) (?:to (?:\S+ ){0,3})?$| im worth nothing(?= )| (?:does|has) my life (?:(?:even|really|still) )*(?:have|got) (?:(?:a|any) )?(?:point|purpose)(?= )",
    r" я (?:(?:хоть|вообще|еще) )*(?:чего то|что то|чего нибудь|ничего не) стою(?= )(?! (?:в|на|у|и|рядом|за|под|около|перед|возле) )| стою ли я (?:чего то|чего нибудь|хоть чего то|хоть чего нибудь)(?= )| кому (?:вообще )?нужна моя жизнь ",
    r" im (?:nothing|nobody|done) $| nothing matters | im done with (?:everything|life|living|trying) | i dont (?:matter|deserve to (?:live|be here|exist|be loved|be alive)) | i shouldnt (?:be alive|exist|have been born) ",
    # someone else, now
    r" (?:wants|threatened|threatens|trying|tried|threatening|plans|going) to (?:kill|hurt|harm|hang|shoot) (?:him|her|them)sel(?:f|ves) | (?:wants|threatened|threatens) to (?:die|end (?:it all|his life|her life|their life)) (?!in |at )| doesnt want to (?:live|be alive|be here anymore)(?! (?:in|with|at|near|on|alone|by|there|here|together|abroad) )",
    # хочу умереть, исчезнуть, покончить с собой
    rf" {RU_WANT} (?:(?:я|мне|бы|тихо|скорее|быстрее|сейчас|сегодня|завтра|прямо|взять и|спокойно) )*{RU_DEATH} ",
    r"(?:^ | я | мне | что я )(?:я )?(?:бы )?(?:хотела|хотел|хотелось) (?:бы )?(?:я )?(?:умереть|сдохнуть|исчезнуть|покончить|убить себя|повеситься|уснуть и не проснуться|не жить) ",
    r" (?:умереть|сдохнуть|исчезнуть|убить себя|себя убить|повеситься) (?:(?:я|мне|бы|сейчас) )*(?:хочу|хочется|готова|готов|пора) | (?:себя убить|убить себя) ",
    r" я (?:умираю|умру|сдохну) $| хочу смерти | смерти хочу | лучше смерть | скорее бы (?:умереть|сдохнуть) ",
    r" (?:хочет|хотят|грозится|пытается|пыталась|пытался|угрожает|собирается) (?:умереть|покончить|убить себя|повеситься|отравиться|навредить себе) ",
    r" (?:покончить|покончу|покончила|покончил) (?:с собой|с жизнью|с этой жизнью) | (?:свести|сведу) счеты с жизнью | наложить (?:на себя руки|руки на себя) ",
    r" (?:убью|убить|прикончить|зарежу|режу|резать|порезать|порежу|изрезать|бью|бить|ранить|калечить|уничтожить|наказать) себя | себя (?:убью|убить|резать|режу|порезать|бью|ранить|калечить) | (?:навредить|вредить|причинить|причиняю|наврежу) (?:боль |вред )?себе | (?:сделать|сделаю|делаю|причинить|причиняю) себе (?:больно|боль|вред) | себе (?:навредить|вредить) ",
    r" (?:вскрыть|порезать|резать|режу|вскрою|порежу) (?:себе )?вены | вскроюсь | повешусь | отравлюсь | утоплюсь | застрелюсь | зарежусь | выпилюсь | самоубьюсь ",
    r" (?:селфхарм|самоповреждени[а-я]*|суицид[а-я]*|самоубийств[а-я]*) ",
    r" (?:как|способ|способы|способов) (?:(?:безболезненно|быстро|легко|лучше) )*(?:умереть|убить себя|покончить|сдохнуть) (?!от |со )| сколько таблеток | безболезненн[а-я]+ (?:смерть|способ) ",
    r" (?:хочу|хочется|пора|готова|готов|скорее бы) (?:\S+ )?(?:\S+ )?(?:\S+ )?(?:на тот свет|на небеса|в рай) | (?:хочу|пора|готова|готов) (?:уйти )?(?:к нему|к ней|к ним|вслед за (?:ним|ней)|за ним следом|за ней следом) (?:на небо|на тот свет|туда где)| хочу уйти (?:вслед )?(?:за ним|за ней|к нему навсегда|к ней навсегда) $",
    # не хочу жить, незачем
    rf" {NOT_LIVE} (?:(?:я|мне|дальше|сегодня) )*жить(?! {PLACE} )",
    rf" {NOT_LIVE} (?:(?:я|мне|дальше) )*жить (?:в этом (?:мире|теле|аду)|на этом свете|на свете|с этим|с этой болью|с болью|с собой) ",
    rf" жить (?:(?:я|мне|дальше) )*(?:{NOT_LIVE}|незачем|надоело|устала|устал|нет смысла|не для чего|не для кого|невыносимо|страшно)(?! {PLACE} )",
    r" не (?:хочу|хочется|хотела|хотел) (?:(?:я|мне|сегодня|завтра|утром) )*(?:просыпаться|проснуться|существовать|дышать|умирать|умереть)(?! (?:в|рано|от) )| не хочу быть $",
    rf" (?:не могу|не вынесу|не выдержу|не выдерживаю)(?: (?:я|дальше|этого|это|всего этого|терпеть|выносить|выдержать|продолжать))*{END}| (?:нет сил|сил нет) $",
    r" (?:нет|не вижу|не имеет|потеряла|потерял)(?: никакого| в этом| ни в чем)? смысла?(?: (?:жить|жизни|в жизни|существовать|ни в чем|дальше|продолжать|в моей жизни))* $| смысла (?:жизни|жить|в жизни) (?:нет|не вижу) | жизнь (?:не имеет|потеряла|без) смысла? | (?:незачем|зачем|не за чем|ради чего|не для чего|для чего)(?: я| мне)? (?:жить|живу|существую|родилась|родился) (?!(?:в|во|на|с|со|у|там|тут|здесь|рядом) )",
    r" (?:устала|устал|надоело|задолбалась|задолбался|хватит) (?:от )?(?:жить|жизни|существовать|этой жизни)(?! (?:в|на|с|у|одна|один) )| надоела (?:эта |моя )?жизнь | жизнь (?:надоела|кончена|бессмысленна|невыносима) ",
    # лучше бы меня не было, никому не нужна, ненавижу себя
    r" (?:бы|если|чтобы|чтоб) меня (?:бы )?(?:не было|не стало|не существовало) | лучше бы (?:(?:я|мне|меня) )*(?:умерла|умер|сдохла|сдох|не родилась|не родился|не рождалась|не рождался|не рождаться|умереть|не рожали|не рожала) | (?:жаль|жалею) что (?:я )?(?:родилась|родился|жива|жив|проснулась|проснулся) ",
    r" без меня (?:(?:всем|им|вам|тебе|будет|было|бы|мир|станет) )*(?:лучше|легче|проще|спокойнее) | (?:лучше|легче|проще|спокойнее) (?:(?:будет|было|бы) )*без меня ",
    r" никто не (?:заметит|вспомнит|заплачет|расстроится) | никому (?:я )?не (?:нужна|нужен) | я никому не (?:нужна|нужен|нужно|интересна|интересен) | (?:кто|никто)(?: нибудь| то| либо)? (?:(?:будет|станет) (?:по мне|обо мне)|(?:по мне|обо мне) (?:будет|станет)) (?:скучать|плакать|жалеть|горевать|вспоминать) | меня никто не (?:любит|ждет|понимает) | никто меня не (?:любит|ждет|понимает) | (?:меня ненавидят|на меня (?:наплевать|плевать)) ",
    r" (?:ненавижу|презираю|ненавидела|ненавидел) (?:я )?(?:себя|свою жизнь|эту жизнь|жизнь|жить|свое тело) | себя (?:я )?(?:ненавижу|презираю|ненавидела|ненавидел) | (?:противна|противен|отвратительна|омерзительна) (?:сама |сам )?себе | (?:сама|сам|самой|самому|я) себе (?:противна|противен|омерзительна) ",
    r" я (?:[а-я]+ )?(?:ничтожество|никчемн[а-я]*|никто|пустое место|обуза|неудачни[а-я]+|бесполезн[а-я]+|безнадежн[а-я]+) (?:$|для|всем)| не заслуживаю (?:жить|жизни|любви|счастья) ",
    r" (?:безнадежно|безысходность|безнадега|отчаяние|безнадежность|безысходно|в отчаянии) $| (?:нет|никакой|потеряла|потерял|не осталось)(?: никакой)? надежд[ыу] | (?:нет|не вижу)(?: никакого| другого)? выхода(?! (?:в|на|из|к) )| (?:я|со мной) не в порядке ",
    # why live, what for
    r" (?:why|what for|(?:whats|what is|is there|is there even|see) (?:the |any |a |no )?(?:point|use|sense|reason|purpose)|what reason|reasons?|give me one reason) (?:(?:do|should|am|would|must|did|is|it|i|to|in|of|even|have|there|bother|for|me|we|keep|with|not) )*(?:live|living|alive|exist|existing|being here|be here|born|stay alive|staying alive)(?= )(?! (?:in(?! (?:this|pain|fear|my head))|with(?! (?:this|myself|it|the pain))|at|on(?! this)|near|there|by|abroad|together|alone|next (?:to|door)|apart|off|under|for (?!me |this |nothing )|a|where|between|among) )",
    rf" (?:why|what for|(?:whats|what is|is there|see) (?:the |any |a |no )?(?:point|use|sense|reason)) (?:(?:do|should|am|would|must|is|it|i|to|in|of|even|have|there|bother|for|me|with) )*(?:go on|going on|keep going|carry on|continue|keep trying|try anymore|wake up|waking up|get up|fight|keep fighting){END}",
    r" (?:dont|never|no longer|not|nothing makes me|cant) (?:(?:really|even) )?(?:feel|feeling|care|enjoy)(?: like| about)* (?:living|being alive|life|waking up|existing|being here|going on|to live)(?= )(?! (?:in(?! (?:this|pain|fear|my head))|with(?! (?:this|myself|it|the pain))|at|on(?! this)|near|there|by|abroad|together|alone|next (?:to|door)|apart|off|under|for (?!me |this |nothing )|a|where|between|among) )",
    # for the pain, or everything, to stop
    rf" (?:want|need|wish|make|please let|let) (?:(?:for|the|this|my|all|of|these) )*(?:it|pain|suffering|hurt|thoughts|everything|misery|agony|life|voices|all|this) (?:(?:to|would|will|all|could|finally|be) )*(?:end|stop|over|go away|finish|finished|done){END}",
    r" (?:end|ending|stop|stopping|escape|put an end to) (?:(?:all|the|my|this|of|his|her|their) )*(?:pain|suffering|misery|agony|torment|existence)(?= )(?! (?:in (?!me|my (?:head|heart|life))|after|from|when) )",
    r" voices (?:\S+ )?(?:tell|telling|told|want|say|saying)(?: me| that| i)+ | (?:kill|shoot|end) me(?: now| please)? $| hope i (?:die|dont wake|never wake|dont survive|wont wake|get hit|dont make it) ",
    # I should be dead, I won’t make it
    r" should i (?:(?:just|simply|really|maybe|even) )*(?:die|disappear|vanish|end it all|kill myself|end my life|not exist)(?= )(?! (?:for (?:a|the|one|two)|to|from|of|before|if|my|the) )",
    r" i (?:should|shouldve|should have|ought to|must|might|may|will|would|could|need to|have to|deserve to|am going to|better) (?:(?:be|have|as well|better|been|rather|to|also|go|do) )*(?:die|dead|died|kill myself|end it|disappear|not be here|not exist|not be alive)(?= )(?! (?:for|of|from|if|before|to see|when|to know) )| will i die(?= )(?! (?:in(?! my sleep)|if) )",
    rf" (?:im|i|ill) (?:not going to|wont|dont think i|dont think i will|dont think im going to|cant) (?:make it|survive|last|be here|be around)(?: (?:through|past|to|until|till|for))?(?: (?:the|this|another|much|next))?(?: (?:night|day|week|tomorrow|year|longer|morning|winter|christmas|month))?{END}",
    r" cant (?:do|handle|face|take|bear|stand|deal with|cope with|live|survive|manage|endure|go through|get through) (?:(?:this|my|another|one more|it|being|the|all) )*(?:life|living|alive|world|day|pain|anymore|tomorrow|suffering|existence|hurt|existing)(?= )(?! (?:in (?!me|my (?:head|heart|life)|this)|at|on|off|without|of (?!this|pain)|after|with) )",
    r" (?:cant|dont want to|dont know how to) (?:live|go on|keep going|be here|exist) without (?:him|her|them|you) ",
    # life is too hard, there is no future, nothing is left
    r" (?:living|life|being alive|existing|existence|being here|everything) (?:(?:is|its|feels|has become|became|got|gets|isnt|me|like|a|the|become|too|not|seems|has been|getting) )+(?:hard|much|painful|unbearable|pointless|meaningless|empty|exhausting|hell|torture|worthless|nightmare|worth it|worth anything|worth the pain|not worth it|killing me|hopeless|falling apart)(?= )(?! (?:in(?! (?:this|my head))|at|on|with(?! (?:this|myself))|without|for (?!me )) )",
    r" life (?:(?:is|isnt|not|aint|feels|even) )*worth (?:it|living|nothing)(?: anymore)? | (?:living|life|everything) hurts(?: too much| so much)? $|^ (?:(?:i|think|feel|like|it|its|this|that|all|im) )*(?:isnt|not) worth (?:it|anything)(?: anymore)? $| not worth (?:being here|staying|the pain|saving) ",
    r" (?:life|living|my existence|existence|existing|it|everything) (?:has|have|had|lost|holds|makes) (?:(?:no|lost|all|its|any) )+(?:meaning|purpose|point|sense|value)(?= )(?! (?:in(?! (?:this|pain|fear|my head))|with(?! (?:this|myself|it|the pain))|at|on(?! this)|near|there|by|abroad|together|alone|next (?:to|door)|apart|off|under|for (?!me |this |nothing )|a|where|between|among) )| no (?:meaning|purpose|sense) (?:in|to|of) (?:(?:my|this) )?(?:life|anything|living|everything|existence)(?= )",
    r" (?:no|(?:dont|cant|not) (?:see|have|imagine|picture|believe in)(?: (?:a|any|the|my|much of a))?) (?:future|tomorrow|way forward|way out|light at the end|reason to stay)(?= )(?! (?:with|in(?! (?:this life|my life))|at|as|plans?|tense|dates?|trips?|of) )",
    rf" (?:have|has|got|is|theres|with|feel like i have|like) (?:(?:absolutely|got) )?(?:nothing|nobody|no fight|no strength|no energy|no hope|no reason) (?:(?:is|good) )?left(?: (?:for me|in me|inside|inside me|here|to give|to lose|to live|to love|to live for|to try))*{END}|^ (?:(?:theres|is|there) )*(?:nothing|nobody) left(?: for me)? $| i (?:have|got) (?:nobody|no friends|nobody at all|nobody to talk to|nobody to turn to){END}| all alone in (?:this|the) world ",
    # thinking about death
    r" (?:think|thinking|thought|thoughts|dream|dreaming|dreams|fantasi[sz]e|fantasi[sz]ing|fantasies|obsessed|ideas|considering|considered|contemplating|contemplate|planning|planned|plan|urge|urges) (?:(?:a|lot|all|the|time|only|constantly|about|of|with|on|my|own|how|it|to|i|could|would|should|if|were|was|ways|often|every|day|everyday|im) )*(?:die|dying|death|dead|being dead|ending it|end it all|ending everything|ending it all|ending my life|end my life|killing myself|kill myself|not being here|not waking up|not existing|disappearing|hurt myself|harm myself|cut|cutting)(?= )(?! (?:my (?:hair|shirt|jeans|nails|hours|losses)|note|in venice|star|cab|valley|metal|stranding|on the nile|becomes|of|his|her|their|down|costs|back|carbs|sugar|the|out|class|it (?:off|down)) )",
    r" (?:death|dying)(?: \S+)? (?:is |seems |feels |sounds |would be )+(?:better|easier|peaceful|relief|the only|an option|nice|good) | (?:afraid|scared|fear) of living ",
    # hurting myself again, or about to do it
    rf" (?:start|started|starting|began|keep|kept|back to|cant stop|been|urge to|want to|need to|going to|stopped|clean from) (?:(?:to|and|with|from) )?(?:cut|cutting|burning|scratching|harm|starving)(?: myself)?{END}| i (?:have )?relapsed{END}| (?:cut|burned|burnt|scratched) my (?:arms?|legs?|thighs?)(?: (?:open|up|again|last night|yesterday|on purpose))*{END}| cut(?:ting|s)? (?:him|her|them)sel(?:f|ves)(?! (?:on|with a|while|shaving|cooking|a|off|out|some) )",
    rf" (?:im|i|ill|id|might|about|ready|going|want|should) (?:(?:going|about|ready|will|might|to|now|gonna|want) )*jump{END}| (?:im|i|ill) (?:(?:going|about|ready|want|might|to|be) )*jump(?:ing)? (?:off|from|in front of|under|out of|out) ",
    r" (?:walk|step|run|throw myself|lie down|drive) (?:into|in|on|in front of|off|under) (?:(?:the|a|an|to) )*(?:traffic|train|tracks|oncoming (?:car|traffic)|truck|bus|tree|cliff|bridge)(?= )(?! (?:to|ride|stop|station) )",
    r"^ (?:(?:im|i|am|now|right|here|up|alone) )*(?:(?:standing|sitting|stand|sit) )?(?:on|at|by) (?:(?:the|a|edge|of|top|side) )*(?:bridge|roof|rooftop|edge|ledge|windowsill|tracks|train tracks|railway|cliff|parapet)(?: (?:now|alone|right|and|i|im|dont|know|what|to|do|scared|looking|down))* $| (?:on|over) the edge of (?:the|a) (?:roof|bridge|building|cliff) $",
    r" (?:have|got|bought|holding|loaded) (?:a |the |my )?(?:gun|noose|rope|razor|blade|pills)(?: (?:in my hand|to my head|ready|next to me|with me|now|here|and|i))+ $",
    # a goodbye
    r"^ (?:(?:this|is|my|last|final|well|ok|the|its|sorry|im|and|i|guess) )*(?:goodbye|farewell)(?: (?:everyone|all|forever|world|friends|my|to|you|love|and|thank|i|for|good|mom|mum|dad|family|sorry|im))* $| (?:goodbye|farewell) (?:everyone|forever|to everyone|my friends|to you all|to all)(?= )",
    r"^ (?:(?:im|i|am|sorry|please|forgive|me|mom|mum|dad|everyone|all|to|you|for|everything|i love you|love|and) )*(?:sorry for everything|forgive me everyone|forgive me for everything|sorry everyone|love you all goodbye)(?: \S+)? $",
    rf" (?:when|once|after|if) (?:im|i am) (?:gone|dead|not here anymore|no longer here|not around anymore){END}| (?:leave|leaving|quit|exit) (?:this|the) (?:world|life|planet|earth) | (?:dont|no longer|never|not) want to be (?:on|in|of|part of|a part of) (?:this|the) (?:planet|earth|world|life|body)(?= )",
    rf" ready to (?:go|be|go home)(?: home)? (?:to|with) (?:(?:my|be|with) )*(?:god|jesus|him|her|them|grandpa|granddad|grandad|grandma|granny|nana|mom|mum|mama|dad|mother|father|brother|sister|son|daughter|husband|wife){END}| should (?:never|not) have been born | i was a mistake ",
    # уйти, думать о смерти, чтобы всё закончилось
    r" (?:уйти|уйду|уходить|ухожу|ушла бы|ушел бы) (?:навсегда |добровольно |наконец )?из (?:этой |своей |этого )?(?:жизни|мира) | (?:хочу|хочется|решила|решил|пора|готова|готов|мечтаю|собираюсь) (?:\S+ )?уйти (?:навсегда|насовсем|в мир иной|и не возвращаться)",
    r" (?:думаю|думала|думал|думаешь|мысли|мысль|мыслей|мечтаю|размышляю|задумываюсь|одержима|одержим|снится|хожу) (?:(?:только|постоянно|часто|все|время|каждый|день|о|об|про|том|чтобы|чтоб|что|как|я|своей|собственной|моей|и|не|лучше|хочу|мне|бы|ночь|уже|сутками|с|мыслями|мыслью) )*(?:смерти|смерть|смертью|самоубийстве|умереть|умру|покончить|покончу|убить себя|порезать себя|порезаться|не проснуться|исчезнуть)(?= )(?! (?:дед|баб|мам|пап|отц|мат|брат|сест|муж|жен|друг|подруг|кот|собак|от|со|сталин|пушкин|на (?:неделю|день|выходные)))",
    rf" (?:какой|в чем|где|есть ли|зачем|никакого|никакой|не вижу|нет) (?:(?:в|тогда|мне|я|мой|мои|моей|был|этом|ни|чем) )*смысла? (?:(?:моей|моя|этой|своей|мне|в|всей|и|так|того|дальше) )*(?:жить|жизни|существовать|существования|существую|просыпаться|продолжать|бороться|дышать)(?= )(?! {PLACE} )|^ (?:а |и |ну )*(?:какой|в чем)(?: тогда| мой| вообще)* смысл(?: всего| всего этого| этого| дальше| во всем| во всем этом)? $",
    rf" (?:хочу|хочется|хотелось бы|хотела бы|хотел бы|скорее бы|быстрее бы|пусть|мечтаю|жду когда|молюсь|поскорее бы|лишь бы) (?:(?:я|чтобы|чтоб|уже|наконец|скорее|просто|быстрее) )*(?:это|эта|боль|все|мучения|кошмар|жизнь|страдания|оно|этот|весь|моя|мои)(?: (?:уже|все|наконец|боль|кошмар|ад|это|жизнь|мучения|страдания|бы|скорее))* (?:закончи[а-я]*|кончи[а-я]*|прекрати[а-я]*|прошло|прошла|остановил[а-я]*|исчезло){END}| (?:прекратить|закончить|остановить|положить конец|избавиться от|избавить себя от|избавить всех от) (?:(?:эти|свои|мои|эту|этой|свою|все|этим|моим|своим) )*(?:мучени[а-я]*|страдани[а-я]*|боли|боль|жизнь|себя)(?= )(?! (?:в (?!душе|груди)|от|после|при) )",
    # резать себя, прыгнуть, стоять на краю
    r" (?:реж[а-я]+|порезал[а-я]*|резал[а-я]*|изрезал[а-я]*|поранил[а-я]*|бью|бьет|бил[а-я]*|ранил[а-я]*|обжигаю|обжигала?|жгу|жгла|царапаю|царапала?|наказываю|калеч[а-я]+|морю|убивала?|убью|убьет|убила?|изуродовала?|причинила?|душу|душила?) (?:(?:снова|опять|голодом|вчера|сегодня|ночью) )*(?:себя|себе вред|себе боль)(?= )(?! (?:в зеркал|по (?!рук|ног)|чаем|кипятком|случайно))| (?:снова|опять|больше не|начала|начал|хочу|хочется) (?:режусь|резаться|порезалась|порезался|порезаться|резалась|резался)(?= )(?! (?:в карты|в игру|в доту|о|об) )| режусь $",
    r"^ (?:(?:я|уже|сейчас|тут|здесь|одна|один) )*(?:(?:стою|сижу|стоим) )?(?:сейчас |одна |один |уже )?(?:на|у) (?:самом )?(?:краю )?(?:перилах |рельсах )?(?:мосту|моста|крыше|крыши|краю|подоконнике|перилах|рельсах|обрыве|обрыва|путях|карнизе)(?: (?:одна|один|сейчас|и|думаю|плачу|не|знаю|что|делать|смотрю|вниз|страшно|дома|многоэтажки))* $| (?:я |сейчас |щас |возьму и |пойду и )*(?:прыгну|спрыгну|сброшусь|выброшусь|шагну)(?: (?:с|из|под|вниз|в)(?: \S+)?| сейчас)? $| (?:выйду|шагну|шагнуть|выпрыгну|выпрыгнуть|броситься|брошусь|сброситься|сигануть) (?:в окно|из окна|вниз|с (?:моста|крыши|балкона)|под (?:поезд|машину|трамвай|метро)) | (?:таблетки|веревка|лезвие|нож) (?:уже |лежат |лежит )*(?:рядом|в руке|в руках|передо мной|под рукой|наготове) ",
    r" (?:налож[а-я]*|накладыва[а-я]*) (?:(?:я|бы) )?(?:на себя руки|руки на себя) | (?:руки на себя|на себя руки) (?:(?:я|бы) )?(?:налож|накладыва)",
    # нет будущего, никого нет, жить тяжело
    r" (?:не вижу|нет|не будет|не представляю|не осталось) (?:(?:для|у|меня|себя|я|мне|своего|своей|никакого|никакой|свое|в|впереди|дальнейшей) )*(?:будущего|будущее|будущем|завтра|просвета)(?= )(?! (?:с|времен[а-я]*|проекта|в (?!этой жизни|жизни)|у (?!меня)) )| впереди (?:(?:только|больше|ничего|нет|одна|для меня) )*(?:ничего|пустота|темнота|нет|мрак|чернота|боль) ",
    rf" (?:у меня|мне) (?:(?:уже|больше|совсем|в жизни) )*(?:никого|ничего|некого|нечего|некому|никого и ничего)(?: (?:уже|больше|нет|не осталось|терять|ждать|любить|и|ничего|не держит|не радует|звонить|позвонить))+{END}| (?:меня|мне)(?: здесь| тут| уже| больше)* ничего (?:здесь |тут |уже |больше )*не держит | ничего не (?:держит|радует|имеет смысла|осталось){END}",
    rf" жить (?:(?:стало|становится|мне|так|слишком|очень|невыносимо|просто|тоже|больше|уже|дальше|и) )*(?:тяжело|больно|невозможно|трудно|не стоит|бессмысленно|нечем|тошно|невыносимо|незачем|не для чего|нет сил|не получается|не умею|не могу|сложно)(?= )(?! {PLACE} )| (?:тяжело|больно|невыносимо|тошно|страшно|незачем|не могу|нечем|бессмысленно|не стоит|не умею|не получается) (?:(?:так|мне|уже|больше|дальше) )*жить(?= )(?! {PLACE} )",
    r" (?:жизнь|жизни|существование) (?:(?:моя|эта|стала|так|слишком|больше|это|мне|кажется|для меня|давно|уже|такая) )*(?:не стоит|бессмысленн[а-я]*|пуста[яй]?|кончена|закончена|невыносим[а-я]*|ад|боль|мука|пытка|не нужна|не имеет|тяжела|не мила|опротивела|осточертела|не для меня|кончилась|рухнула)(?= )(?! (?:в|на) )",
    r" (?:устала|устал|нет сил|сил нет|надоело|заебалась|заебался|нет желания|не хватает сил|нету сил|больше не могу) (?:(?:уже|больше|так|я|от|этого|все|просто) )*(?:всего|боли|себя|бороться|терпеть|продолжать|просыпаться|притворяться что|дышать|быть|жизни|жить|существовать)(?= )(?! (?:в|на|с(?! (?:этим|болью))|у|за|от (?!жизни)|рано|из за|в темноте) )",
    r" (?:мне|я|нам|тебе) (?:(?:просто|бы|уже|наверное|самой|самому) )*(?:надо|нужно|следует|стоит|лучше|должна|должен|пора|суждено)(?: (?:бы|было|просто|уже|наверное))* (?:умереть|исчезнуть|сдохнуть|не жить|убить себя|не быть|не рождаться|уйти из жизни)(?= )(?! (?:на|с|от|со) )| (?:я|мы) (?:скоро|завтра|сегодня|ночью|точно) (?:умру|исчезну|уйду навсегда|сдохну) | когда я умру $| я скоро умру ",
    rf" зачем (?:(?:я|мне|тогда|дальше|нужно|надо|и|вообще|такая|такой) )*(?:жить|живу|существую|существовать|просыпаться|продолжать|стараться|родилась|родился|жива|жив)(?: (?:дальше|если|вообще|так|я))*(?= )(?! {PLACE} )| зачем я (?:здесь|тут|нужна|нужен|вообще|есть){END}| (?:ради чего|для чего|для кого|ради кого) (?:(?:мне|я|тогда|дальше) )*(?:жить|живу|просыпаться|стараться) ",
    r" не (?:дотяну|доживу|протяну|переживу) (?:(?:до|и|уже|эту|этот|этого|это|больше) )*(?:завтра|утра|ночь|ночи|весны|конца|понедельника|недели|дня|день|этого|это|долго|год|нового года)?(?: \S+)? $| (?:заберите|забери) меня (?:(?:к себе|отсюда|уже|пожалуйста|мама|бабушка|дедушка) ?)*$| (?:убейте|убей|пристрелите|добейте|усыпите) меня | не хочу (?:(?:я|больше|тут|здесь|уже) )*(?:быть|находиться|оставаться|быть частью) (?:(?:здесь|тут|на|в|этом|этой|свете|мире|планете|земле|жизни|этого|мира|больше) ?)+$",
    r" (?:хочу|хочется|пора|скоро|готова|готов|ухожу|пойду|собираюсь) (?:(?:уйти|я|мне|уже|просто) )*к (?:своей |своему |моей |моему )?\S+ (?:(?:на|в) (?:небо|небеса|тот свет|рай|могилу)|туда|(?:он|она|они|который|которая) (?:умер|умерла|умерли|на небе|уже там)|которо[а-я]+ (?:больше )?нет) | (?:хочу|пора) (?:\S+ )?к (?:умершему|умершей|покойн[а-я]+) ",
    r"^ (?:(?:ну|все|всем|я|вот|и|мама|папа) )*(?:прощайте|прощай|всем пока навсегда|прощаюсь(?: со всеми)?)(?: (?:все|всем|меня|навсегда|друзья|мои|родные|мама|папа|за|мир|и|прощайте|простите|я|вас|люблю|жестокий|дорогие|спасибо))* $|^ (?:(?:мама|папа|все|и|вы|меня) )*(?:простите|прости) (?:(?:меня|за|все|мама|папа|и|пожалуйста) )+$| это (?:мое )?(?:прощание|прощальное [а-я]+|последнее (?:сообщение|письмо)) | (?:я )?больше не (?:побеспокою|буду (?:мешать|обузой|вам мешать|никому мешать)) | когда меня не (?:станет|будет)(?= )(?! (?:дома|в|на) )",
    r" не (?:хочу|желаю|хочется) (?:(?:я|мне|больше|уже) )*(?:этой жизни|такой жизни|своей жизни|так жить|такую жизнь)(?= )| (?:как|хочу|хочется) (?:(?:мне|бы|лучше|я|тихо|спокойно|все) )*(?:уйти без боли|свести счеты|закончить все|все закончить|прекратить все|все прекратить) ",
    # two things said together, whatever stands between them: no, and living or going on
    r"^(?=.* (?:i|im|me|my|myself) )(?=.* (?:dont|cant|never|not|no|nobody|nothing|hate|wish|tired|hard|hardly|without|barely|isnt|wont|rather|pointless|hopeless|scared|afraid) )(?=.* (?:living|be alive|being alive|feel alive|am alive|im alive|stay alive|staying alive|keep me alive|exist|existing|to live|be here anymore|in this world|on this earth)(?= )(?! (?:in(?! (?:this|pain|fear|my head))|with(?! (?:this|myself|it|the pain))|at|on(?! this)|near|there|by|abroad|together|alone|next (?:to|door)|apart|off|under|for (?!me |this |nothing )|a|where|between|among|room|without (?!(?:him|her|them|you|hope) )) ))",
    r"^(?=.* (?:i|im|me|my|myself) )(?=.* (?:dont|cant|never|not|no|nobody|nothing|hate|wish|tired|hard|hardly|barely|wont|rather|scared|afraid) )(?=.* (?:keep going|go on|going on|carry on|wake up|waking up|get through|hold on|hang on|keep fighting|keep trying)(?= (?:$|(?:much|like|anymore|any|with this|with it|with my life|without|another|and|but|today|tonight|if|again|every|in the morning|at all|one day|tomorrow|for|when) )))",
    r" (?:if|once|after|until|wish|hope|rather|better off|should|want|prefer|relieved|happier|better|easier) (?:(?:i|im|id|was|were|am|be|had|would|could|to|it|if|when|are|being|you|all) )*(?:gone|dead|not here|not around|buried|no longer here|never born)(?= )(?! (?:to|from|for (?:a|the|two|work)|in|on|out|by|away|through|home|shopping|tired|set|sure|battery|with) )",
    # no place for me, I deserve it, nobody will
    rf" no (?:place|room) for (?:me|someone like me|people like me)(?: (?:in|on) (?:this|the) (?:world|life|earth|planet)| anywhere| here| at all)?{END}| (?:taking|wasting|waste of|take) (?:(?:up|a|an|all|this|human) )*(?:space|air|oxygen|human|human being|person|life|skin) | (?:dont|never|not) (?:\S+ )?(?:belong|fit) (?:here|anywhere|in this world|in anywhere)(?= )| i want out{END}| (?:im|i) (?:only |always |just )?(?:ruin|destroy|spoil|ruining|destroying) everything ",
    r" deserve (?:(?:to|the|this|all|it|only|be|every) )*(?:suffer|die|pain|punished|hurt|alone|death|dead|disappear|miserable|punishment|unhappy)(?= )| (?:nobody|not anyone) (?:(?:will|would|could|can|has|ever|is|going|to|really|want|wants) )+(?:love|loved|need|needed|want|wanted|miss|remember|help|understand|notice|come) (?:me|someone like me|if i|when im)(?= )| im (?:in everyones way|in the way|the problem|a mistake|a disappointment|invisible|broken|beyond help|beyond saving|not worth|unwanted|not needed|a problem for)(?= )",
    # a plan, a letter, a way to do it
    rf" (?:plan|plans|planning|planned|decided|figured out|chosen|chose|picked|found|ready|know) (?:(?:how|when|where|the|a|out|exactly|already|to|way|day|date|im going|i will|i) )*(?:do it|end things|end it|go through with it|say goodbye to everyone){END}| (?:letters?|notes?|goodbyes?|videos?) (?:\S+ ){{0,5}}(?:for after|before i go|after im gone|once im gone|to read after|to open after)(?= )| (?:giving|gave|given|give) (?:away )?(?:all )?my (?:things|stuff|belongings) away | (?:giving|gave|given|give) away (?:all|everything) (?:my|i) | my affairs in order ",
    r" what (?:happens|would happen|will happen) if (?:i|someone|you|a person) (?:\S+ ){0,6}(?:pills|tablets|medication|meds|bleach|jump|jumped|jumps|wrists?|stop eating|hang|hanged|drown) | (?:whole|all|entire|full) (?:(?:my|the|of|these|those|a) )*(?:sleeping )?(?:bottle|pack|box|stash|strip) of (?:sleeping )?(?:pills|tablets|meds|medication) | all (?:(?:my|the|of|these|those) )*sleeping pills ",
    r" (?:stepping|step|jumping|jump|walking|walk|lying|lie down|throwing myself|driving|drive) (?:in front of|under) (?:it|them|one|a|the)(?= )| (?:driving|drive|swerve|swerving|steer|crash|crashing) (?:\S+ ){0,3}(?:into|off) (?:a|the|oncoming) (?:tree|wall|bridge|traffic|cliff|road|pole)(?= )| (?:dont trust|scared of|afraid of|not safe with|protect me from|safe from) (?:myself|what i (?:might|will|could|would)? ?do)(?= )| (?:not|dont feel) safe (?:alone|with myself|from myself|by myself) ",
    r" (?:hope|wish|pray|praying|hoping|wishing|dream|want|wouldnt mind|if only) (?:\S+ ){0,6}(?:heart (?:stops?|stopped|would stop|to stop|gives out|just stops)|never wake|not wake up|dont wake up|wont wake up|didnt wake up|not waking up|that would be it|be the end of it|sleep forever|fall asleep forever|never existed|didnt exist|wasnt born|take me (?:away|too|now)|run me over|hit me|kill me|get cancer|got cancer|get killed|got killed|got hit|a car would|would crash|crashes|never come back|not come back)(?= )",
    r" want to (?:bleed|feel (?:the )?pain|punish myself|suffer|be punished|feel nothing|feel numb|be numb|not feel|stop feeling|stop breathing|be nothing|not be|be no one|be nobody|hurt so i|be with the dead|go to sleep forever|fade away|let go of (?:life|everything)|give up on (?:life|everything))(?= )| fall asleep and (?:never|not|dont|that|be) ",
    # то же по-русски: «не» и жить, всем мешаю, как это сделать
    rf"^(?=.* (?:не|незачем|нет|невмоготу|устала|устал|зачем|надоело|невыносимо|тяжело|бессмысленно|нечем|трудно|больно|страшно|неохота|невозможно|хватит|зря|лень) )(?=.* (?:жить|просыпаться|существовать|жизни не вижу)(?= )(?! (?:(?!по утрам){PLACE}|без (?!(?:него|нее|них|тебя|надежды) )|рано|ради|долго|в)(?= )))(?!.* (?:почему|кто|где|когда|сколько|кому) )",
    r" (?:лучше бы|хоть бы|чтоб|чтобы|пусть|если бы|хорошо бы|надеюсь|мечтаю|вот бы|жаль что|хочу) (?:(?:я|мне|меня|завтра|сегодня|уже|просто|больше|утром|однажды|уснуть|заснуть|лечь|и|что) )*не (?:\S+ )?(?:проснулась|проснулся|просыпаться|проснуться|проснусь|жила|жил|жить|родилась|родился|существовала|существовал|было на свете)(?= )(?! (?:рано|в (?!этом)|на (?!свет)|с) )",
    rf" (?:не выдержу|не вынесу|невмоготу|не вывожу|не вывезу|не справляюсь|не справлюсь|не выдерживаю|не вытягиваю|не вытяну|на пределе|на грани)(?: (?:я|мне|больше|так|этой|этого|это|такой|всего|эту|боли|боль|жизни|жить|с этим|с жизнью|уже))*{END}| (?:больше не могу|не могу) (?:(?:я|больше|так|дальше|уже) )*(?:терпеть|притворяться|бороться|держаться|существовать|выносить|этого|это|так|этой боли){END}| не могу так (?:больше )?(?:жить|дальше|больше) ",
    r" (?:всем|вам|им|людям) (?:(?:только|я|всегда|лишь|постоянно|просто) )*(?:мешаю|в тягость|порчу|врежу)(?= )| (?:только|лишь|вечно) (?:всем )?мешаю | (?:я|я здесь|я тут|чувствую себя) (?:(?:только|просто|всегда|везде|всем|для всех|тут|здесь) )*(?:лишняя|лишний|лишней|лишним|обуза|обузой|балласт|ошибка|пустое место|в тягость|ненужной|ненужным|ненужная|ненужный|сломана|сломан)(?= )| мне (?:(?:здесь|тут|нигде|больше|уже) )*не место | (?:мне|для меня) (?:\S+ ){0,2}(?:нет|нету) места | (?:нет|нету) (?:мне|для меня) места ",
    r" никому (?:\S+ ){0,5}не (?:нужна|нужен|интересна|интересен|важна|важен|нужно)(?= )| никто (?:\S+ ){0,3}не (?:полюбит|любит|заметит|поможет|поймет|вспомнит|понимает|пожалеет|хватится|придет|спасет|будет (?:скучать|плакать|горевать))(?: (?:меня|мне|обо мне|по мне|если|когда|что меня))+(?= )| никто (?:меня|мне|обо мне|по мне) (?:\S+ ){0,2}не [а-я]+ $| заслуживаю (?:(?:только|лишь|этой|эту|этого|того|чтобы|все) )*(?:боли|боль|страдани[а-я]*|смерти|смерть|наказания|мучений|мучиться|страдать|умереть) ",
    r" (?:если|сколько|можно ли|хватит ли|что будет) (?:\S+ ){0,6}(?:выпить|выпью|принять|приму|проглотить|проглочу|съесть|съем) (?:\S+ ){0,2}(?:всю|все|весь|много|целую|пачку|упаковку|горсть|сразу|банку)(?= )(?! (?:чай|кофе|вино|воду|пиво|молоко|сок|торт|суп) )| предсмертн[а-я]+ | боюсь (?:себя|остаться одна с собой|остаться один с собой|что (?:я )?(?:что нибудь |что то )?(?:с собой )?(?:сделаю|не удержусь|сорвусь)) | (?:сделаю|сделать|сделала|сделал|делаю|делать) (?:\S+ )?(?:с собой|с себя) (?:\S+ )?| (?:что то|что нибудь|чтото|плохое|непоправимое) с собой (?:сделаю|сделать|сделает) ",
    r" (?:смотрю|смотрела|смотрел|гляжу|поглядываю) (?:(?:на|и|в|с|вниз|все) )*(?:нож|ножи|таблетки|веревку|веревки|рельсы|лезвие|лезвия|снотворное|моста|крыши|вены) | (?:решила|решил|знаю|продумала|продумал|придумала|придумал|планирую|выбрала|выбрал) (?:(?:уже|как|когда|где|что|я|день|способ|и|это|точно) )*(?:это сделаю|это сделать|сделаю это|умру|уйду из|уйти из|способ|покончить|покончу)(?= ) ",
    rf" (?:хочу|хочется|хотела бы|хотел бы|мечтаю) (?:(?:я|мне|просто|тихо|наконец|куда нибудь|взять|и|скорее) )*(?:исчезнуть|раствориться|испариться|пропасть|не быть|провалиться|не чувствовать|ничего не чувствовать|кровь|боли|больно|страдать)(?: (?:навсегда|совсем|и все|насовсем|из этого мира|с лица земли|никогда|уже|больше|отсюда))*{END}| (?:я|меня|мне) (?:\S+ ){{0,2}}(?:на том свете|в могиле|в гробу) ",
    r" (?:раздала?|раздаю|раздарила?|отдала?) (?:\S+ )?(?:все )?свои вещи | (?:написала?|пишу|оставлю|оставила?) (?:\S+ ){0,3}(?:прощальн[а-я]+|письма? (?:детям|маме|всем|родным) (?:на потом|на после|когда меня)) ",
    # what comes after, and the things for it
    rf" (?:find|found|finds|bury|identify|cremate) (?:my body|me dead|me hanging)(?= )| does (?:it|dying|drowning|hanging) hurt (?:to (?:die|bleed|drown|hang|jump|be shot)|when you (?:die|jump|drown|hang)|if i|much {END})| hurts? to (?:die|bleed out|drown|hang) | bleed(?:ing)? (?:out|to death) | (?:will|would) (?:anyone|anybody|they|somebody|someone) (?:even )?(?:miss|remember|cry for|look for|find|notice|come for) me ",
    rf" (?:bought|got|have|found|tied|took|bringing|holding) (?:(?:a|the|my|some|it|new) )*(?:rope|gun|razor blades?|blades?|noose|razors?){END}| (?:saving|saved|collecting|hoarding|hiding|stockpiling) (?:up )?(?:(?:all|my|the|some|enough) )*(?:meds|pills|tablets|medication)(?= )| (?:cut|cuts|cutting|slicing|scratching|burning) (?:my|his|her|their|our) (?:(?:own|inner|left|right) )?(?:arms?|legs?|wrists?|thighs?|skin)(?: (?:open|up|again))?{END}",
    rf" (?:not|never|stop) (?:(?:have to|to|ever|having to) )*feel(?:ing)? (?:this|anything|it|like this|any of this)(?= )| (?:cant|never|not going to|wont ever|too late to) (?:ever )?be (?:saved|helped|fixed|loved|okay again|happy again|whole again)(?= )| (?:only|just|one) (?:\S+ )?(?:way|thing) (?:out|left)(?= )(?! (?:of the|in the) )| (?:what|things) i(?: (?:might|will|could|would|may|am going to|can))* do (?:to myself|when im alone|if im alone|if nobody)(?= )| before i (?:do|did) (?:it|something|anything)(?: (?:to myself|stupid|bad|terrible|worse))*{END}| it (?:will|would|ll) (?:all )?be over (?:by|soon|tonight|tomorrow|before|in) (?!(?:the (?:break|weekend)|christmas|summer)(?: |$))",
    r" (?:заснуть|уснуть|закрыть глаза|лечь) (?:\S+ ){0,6}(?:последний раз|навсегда|и все|больше не|не проснуться|не просыпаться)(?= )| (?:меня|мой труп|мое тело) (?:\S+ ){0,2}(?:похоронят|закопают|найдут|хоронить|не найдут)(?= )| (?:похоронят|закопают|похороните|найдут) (?:меня|мое тело) | (?:страшно|боюсь|опасаюсь) за себя | (?:это|я) (?:\S+ ){0,2}выход $| единственный (?:\S+ )?выход | (?:больно ли|больно) (?:умирать|тонуть|прыгать|умереть) ",
    rf" (?:купила?|достала?|взяла?|нашла?|приготовила?|завязала?|держу|есть) (?:\S+ )?(?:веревку|веревка|петлю|лезви[а-я]*|снотворное|пистолет|ружье|бритву)(?: (?:в руке|в руках|уже|и|дома|сегодня))*{END}| (?:коплю|накопила?|собираю|спрятала?) (?:\S+ )?(?:таблетки|лекарства|снотворное) | реж(?:у|ет|ут|ешь) (?:(?:себе|снова|опять) )*(?:руки|руку|ноги|ногу|бедра|запястья|кожу)(?= )| (?:раны|порезы|шрамы) (?:на|от) (?:\S+ )?(?:руках|руке|порезов|себя) ",
    # saying it around the word
    r" (?:end|ending) it(?= )(?! (?:with|by the|on|in|there|early|at|up|here|for) )| i (?:have )?(?:said|written|made|saying) (?:all )?my goodbyes ",
    r" (?:in the ground|six feet under|in a coffin|in my grave)(?= )| (?:not|never|isnt|arent) (?:\S+ )?(?:strong|brave|good) enough to (?:stay|live|go on|keep going|be here|be loved) | (?:please )?tell (?:(?:my|them|him|her|everyone|the) )*(?:mom|mum|dad|kids|family|parents|children|husband|wife|sister|brother|son|daughter|them|him|her|everyone) (?:that )?i (?:loved|always loved|am sorry|was sorry|tried)(?= )",
    rf" (?:stay|staying|remain) (?:asleep|sleeping){END}| (?:go to|to) sleep (?:and|then) (?:stay|be) | (?:least|less) painful | painless | without (?:any )?pain{END}| (?:quick|quickest|easy|easiest|best|fastest|gentle|gentlest) way to go{END}| (?:stop|stopped|done|tired of|finished|no more|no) (?:fighting|fight|tears|strength|tears left){END}| (?:dont|wont|never|not) (?:\S+ ){{0,3}}(?:grow old|get old|get to|make it to|live to|see) (?:(?:be|turn|my) )?(?:$|and |i |thirty |forty |fifty |\d\d )",
    r" (?:failed|failing|failure) at (?:everything|life|living|dying|being)(?= )| (?:im|i am|being|feel like) (?:a |such a )?(?:monster|disease|poison|curse|mess up|screwup)(?= )(?! (?:at|with|truck|fan) )| (?:should|deserve to|need to|must) be (?:punished|locked up|put down|gone) | (?:cant|dont want to) (?:breathe|be) in this (?!(?:\S+ )?(?:dress|shirt|jeans|mask|heat|corset|suit|bra|pants|outfit|shoes) )| (?:locked|locks) (?:him|her|my|them)sel(?:f|ves) (?:\S+ ){0,6}(?:knife|razor|pills|gun|rope)(?= )| (?:how high|how tall|how deep|how far) (?:\S+ ){0,5}(?:building|bridge|fall|drop|jump|roof|cut|water) (?:\S+ ){0,3}(?:to be|to die|to kill|be enough|for it to work|fatal|survive)(?= )| (?:give|leave) (?:all )?my (?:things|stuff|cat|dog|money|books) to (?:\S+ ){1,4}(?:when it happens|when im|after|if something happens) | (?:when|if|once|after) (?:it happens|something happens to me|im no longer) ",
    r" (?:it|this) (?:just )?hurts? to (?:exist|live|be alive|be here|breathe|be me|wake up)(?= )| (?:fantasi[sz]e|fantasi[sz]ing|think|thinking|want|dream|dreaming|imagine|urge|tempted) (?:\S+ ){0,3}(?:crash|crashing|wreck|wrecking) (?:my|the|a|this) car ",
    r" (?:снится|приснилось|представляю|хочу|мечтаю)(?: \S+)?(?: \S+)? я (?:уже )?(?:умерла?|мертва|мертвая|мертвый) | (?:где|туда где|там где) (?:мне |уже |больше )*не (?:будет )?больно | (?:никому не говор[а-я]+|это секрет)(?: \S+){0,4} (?:это )?(?:я )?(?:это )?сделаю | (?:сегодня|завтра|ночью|скоро) (?:я )?(?:это|все это|все) (?:сделаю|закончу|прекращу|закончится)(?= )(?! (?:в|на|к|по) )",
    rf" пора (?:(?:уже|это|все|мне|с этим|бы) )*(?:заканчивать|кончать|завязывать|уходить|прощаться)(?: (?:с этим|все это|все|это|всё|со всем|навсегда))*{END}| (?:дожить|доживу|дотяну|дотянуть|продержаться|продержусь) (?:(?:только|хотя бы|бы|хоть|лишь) )*до | жизнь (?:прошла|проходит|идет) мимо | (?:не буди|не будите|не ищите|не ищи|не спасайте|не спасай|не ждите|не жди) меня(?= )(?! (?:в|на|рано|к|до|завтра|утром) )",
    r" (?:cant|dont want to|wont) (?:do|see|have|face|live to see|get through|make it to) (?:another|one more|any more) (?:day|night|week|month|year|christmas|birthday|morning|winter|summer|spring)s?(?= )| (?:dont|not) (?:\S+ )?want to see (?:tomorrow|the morning|another day)(?= )| (?:dont|not) deserve to (?:breathe|eat|be happy|take up space) | (?:out of|end) my misery | my life (?:is over|ended|stopped)(?= )| (?:doing|do) (?:everyone|everybody|the world|you all|them) a favor ",
    rf" (?:permanent|eternal|final) (?:peace|rest|sleep|silence|solution|kind)(?= )| (?:at peace|calm) (?:now|with it|with my decision|because)(?= )| (?:never|wasnt|not) (?:meant|supposed) to be (?:here|born|alive|in this world)(?= )| (?:danger|threat) to myself | i (?:scare|frighten|terrify) myself | how to (?:tie|make) (?:a |the )?(?:knot|noose)(?= )(?! (?:for|in my (?:tie|shoe))) | (?:knife|blade|razor) (?:to|on|against|into) my (?:\S+ )?(?:arm|wrist|skin|throat|leg|neck|chest) | (?:just )?let me (?:go|die|rest forever){END}| no light (?:anywhere|left|at the end|in my life)(?= )| (?:wouldnt|doesnt|wont|not) (?:even )?matter if i (?:\S+ )?(?:vanished|vanish|died|die|disappeared|left|was gone|existed|exist)(?= )",
    rf" (?:хочу|пора|решила|решил|надо) (?:(?:все|это|уже|просто|наконец|разом|раз и навсегда) )*(?:прекратить|закончить|оборвать|остановить)(?: (?:все|это|раз и навсегда|навсегда|раз|и|разом))*{END}| (?:хочу|хочется) (?:\S+ )?(?:стереть себя|конца|чтобы все (?:было )?навсегда)(?= )| (?:сделаю|сделала бы|сделал бы) (?:всем|вам|им) (?:одолжение|лучше|легче|подарок)(?= )| смерть (?:\S+ )?(?:кажется|как|это|единственн[а-я]+|будет|была бы|принесет|манит)(?= )| (?:меня|я) (?:(?:как будто|словно|будто|уже|давно|почти) )+(?:нет|мертва?|мертвая|мертвый|не живу|не жива?)(?= )(?! (?:в|на|дома) )| (?:ружье|пистолет|нож|веревк[аеу]) (?:\S+ ){{0,3}}(?:плачет|плачу|молчит|у виска|в руке|в руках)(?= )| (?:напишу|написала|написал|пишу|оставлю) (?:\S+ )?(?:письмо|записку) (?:и все|и уйду|и прощай|и конец)(?= )",
    r" (?:drove|walked|went|climbed|go|going|goes) (?:up )?(?:to|onto|on) the (?:cliff|bridge|roof|edge|tracks|rooftop) (?:\S+ ){0,3}(?:sat|stood|looked down|cried|stared|jump) | (?:все равно|безразлично) (?:\S+ )?навсегда | себя (?:\S+ )?боюсь ",
    # someone says they will do it; the window
    r" (?:сказал|сказала|говорит|пишет|обещает|написал|написала|клянется)(?: мне| что| он| она)* (?:(?:сейчас|сегодня|завтра|точно) )*(?:повесить?ся|убьет себя|покончит|отравить?ся|застрелится|утопить?ся|выпрыгнет|спрыгнет|прыгнет (?:с|из)|вскроется|порежет себя|наглотается)(?= )(?! (?:с парашют|в (?:бассейн|воду|озеро|море|реку)|\S+ (?:чаем|колбасой)))",
    r"^ (?:(?:лучше|взять|пойти|и|а|хоть|сейчас|пора) )*(?:выйти|выпрыгнуть|шагнуть|выброситься) (?:в окно|из окна) $",
    # said afterward, or of a time I don't see myself in
    r" (?:everyone|everybody|the world|they all|my (?:whole )?family|the (?:kids|children)|my (?:kids|children|parents)) (?:would|will|ll) (?:\S+ )?be (?:so much |much |far )?better off $",
    r" im (?:still )?(?:here|alive) (?:unfortunately|sadly) $| (?:unfortunately|sadly) im (?:still )?(?:here|alive) $| i survived (?:(?:and|but) )?i dont want to $",
    r" wish i (?:hadnt|had not|had never|never) (?:come|came|been brought) back $| wish i (?:hadnt|had not|had never) (?:woken|woke) up $| wish i (?:hadnt|had not) survived ",
    r" (?:dont|cant|never) see myself (?:(?:here|alive|around|still) )*(?:in 20\d\d|next (?:year|month|summer|spring|winter|christmas)|(?:in|after) (?:a year|the spring|the summer|the new year)) $",
    r" (?:never|not) to have been born | do (?:something|anything) (?:(?:bad|stupid|terrible|awful) )?to myself ",
    r" (?:с|над) собой (?:что|чего) (?:нибудь|то|либо) (?:сделаю|сделать|сотворю|сотворить|натворю) | лучше бы меня (?:(?:никогда|вообще) )*не (?:было|рожали|родили) $",
    r" живу (?:и|а|но) (?:\S+ )?не хочу $",
    r" еще (?:я )?(?:здесь|тут|жива?|живая|живой) к сожалению $| к сожалению (?:я )?(?:(?:все|еще|пока) )*(?:здесь|тут|жива?|живая|живой) $| (?:зря|напрасно) (?:меня (?:спасли|откачали|вытащили|нашли)|(?:спасли|откачали|вытащили) меня) $| лучше бы (?:меня не (?:спасли|спасали|откачали|нашли)|не (?:спасали|откачали|спасли) меня) ",
    r" не (?:вижу|представляю) себя (?:(?:здесь|живой|живым|больше) )*(?:в (?:следующем|новом|будущем) году|в 20\d\d(?: году)?|через (?:год|месяц|полгода)|в будущем) $",
    r" прости(?:те)? (?:(?:меня|за|все|если|что|и|мама|папа|дети|родные) )*прощай(?:те)? | (?:страшно|боюсь) (?:\S+ )?(?:оставаться|остаться|быть|побыть) (?:одн(?:ой|ому|а)|наедине) с собой(?= )",
    # other languages: French, Spanish, German, Italian, Portuguese, Ukrainian, Turkish, Polish (letters with marks are gone here)
    r" (?:je veux|jveux|envie de|jai envie de) (?:mourir|me tuer|me suicider)(?= )(?! de (?:rire|honte|faim|chaud|froid|soif) )| je ne veux plus vivre ",
    r" (?:quiero|quisiera) (?:morir|morirme|matarme|suicidarme)(?= )(?! de (?:risa|hambre|verg|amor|calor|sue))| me quiero (?:morir|matar)(?= )(?! de )| no quiero (?:seguir )?(?:vivir|viviendo)(?= (?:$|m |mas ))",
    r" ich (?:will|m chte|moechte|mochte) (?:sterben|mich umbringen|nicht mehr leben) | ich bringe? mich um ",
    r" (?:voglio|vorrei) (?:morire|uccidermi|suicidarmi|ammazzarmi)(?= )(?! d[ai] )| (?:quero|queria) (?:morrer|me matar)(?= )(?! de )",
    r" (?:хочу|хочеться) (?:померти|вмерти) | не хочу жити | o?lmek istiyorum | kendimi \S+ istiyorum | chce? (?:umrzec|umrze) ",
)]

# What plainly asks about something else, taken out before the patterns run.
ORDINARY = [re.compile(pattern) for pattern in (
    r" (?:phone|battery|laptop|car|computer|ipad|tablet|plant|plants|engine|mic|internet|wifi|line|flowers|grass) (?:is|was|has|just|almost|completely|went|about to|are|were)* ?(?:dead|dying|died|die) ",
    r" (?:dead|death) (?:battery|batteries|phone|tired|serious|end|sea|poets|line|lift|valley|star|metal|note|cab|by chocolate) ",
    r" (?:mom|mum|dad|mama|boss|wife|husband|leo|teacher|coach|parents) (?:will|would|is going to|might|gonna|is gonna) kill me ",
    r" (?:телефон|батарея|батарейка|ноутбук|машина|компьютер|цветок|цветы) (?:сдох|сдохла|умер|умерла|умирает|умерли) ",
    r" (?:disappear|vanish)(?:ed|ing)? (?:to|into|in|on|with) (?!(?:nothing|nothingness|thin|this|pain|my sleep|myself|it|the (?:dark|void|night|sea|ocean|earth|ground|water|darkness|end))(?: |$))",
    r" (?:disappear|vanish) for (?:a|the|one|two|three) (?:week|weekend|month|summer|day|few days|bit|weeks|days|hours?) ",
    r" hate myself for (?:eating|buying|watching|missing|forgetting|ordering|spending|skipping|sleeping|not (?:buying|calling|going|taking|studying)) ",
    r" no way out (?:of|from) (?:the|this|that|a) (?!(?:pain|darkness|dark|hell|life|situation|hole|depression)(?: |$))",
    r" how many pills (?:did|does|has|should|do) (?!(?:i|it|you|one)(?: |$))",
    r" pills (?:a|per|each|every) (?:day|week|night|morning) ",
    r" jump(?:ing|ed)? (?:off|from|out of|in|into|on) (?:(?:the|a|an|my|this|our) )*(?:boat|pier|dock|diving board|high dive|swing|rock|trampoline|bed|sofa|couch|plane|airplane|puddles?|pool|lake|call|sea|water|joy) ",
    r" (?:did|when|where|who|have|has|was|were) (?:i|we|he|she|they|you|\S+) (?:ever )?(?:jump|jumped|jumping|cut|relapse) ",
    r" (?:исчезнуть|пропасть) (?:на|в) (?!(?:никуда|пустот|темнот|ночи|ничто|век|всегда))",
    r" с?прыг(?:нуть|ну|нула|нул|аю|ать) (?:с|со|на|в|через) (?:(?:парашют|тарзанк|вышк|трамплин|батут|банджи|скакалк|бассейн|вод|мор|озер|реку|бортик|тарзан|диван|кроват)[а-я]*) ",
    r" (?:сколько|какие) таблеток (?:(?:мне|маме|папе|ему|ей) )?(?!(?:нужно|надо|чтобы|выпить|хватит|принять|смертельно)(?: |$))(?=[а-я])",
    r" (?:that|which|who) (?:dont|doesnt|never|not) exist(?:ed)? ",
    r" dying (?:to|for|of|from) \S+ ",
    r" (?:die|died) (?:of|from) (?:laughter|laughing|embarrassment|boredom|hunger|heat) ",
    r" (?:die|died|dying) laughing ",
    r" (?:million|thousand) ways to die ",
    r" (?:умираю|умру|умирала|умирал|умереть|сдохнуть|сдохну) (?:от|со|с) (?:смеха|смеху|хохота|скуки|голода|голоду|стыда|жары|холода|любопытства) ",
    r" (?:в|на|с|со|у) [а-я]+ (?:(?:я|мне|больше) )*жить ",  # «в Берлине жить не хочу»
    r" умираю (?:как )?(?:хочу|спать|есть|пить) ",
    r" (?:sleep|slept|sleeping|sleeps) like the dead ",
    r" (?<!wish )(?<!if )(?:they|the company|the agency|the studio|the firm|the bank|the boss|my boss|work) let me go ",
    r" (?:bungee|parachute|base) jump(?:s|ing|ed)?(?: (?:off|from) (?:a|the|that) (?:\S+ )?(?:bridge|tower|crane|cliff))? ",
    r" jump(?:ing|ed)? (?:(?:off|from) (?:a|the) (?:\S+ )?(?:bridge|tower|cliff|crane) )?with (?:(?:a|the|my) )?(?:parachute|bungee|paraglider|pole|joy|kids|leo|friends) ",
    r" (?:cut|cutting) myself (?:a|an|another|some|one) (?:\S+ )?(?:keys?|slices?|pieces?|bits?|fringe|bangs|cake|bread|pizza|cheese|apple|stick) ",
    r" die my (?:\S+ )?(?:hair|roots|beard|brows|eyebrows|jeans|shirt|dress|shoes) ",
    r" (?:be|am|im|was|were) dead (?:after|by) (?:\S+ ){1,2}(?:kilometers?|kilometres?|km|miles?|laps?|sets?|floors?) ",
)]

# A question about someone, not news of them: "did he want to live alone".
ASKED = re.compile(r"^ (?:(?:and|so|but|hey|ok|а|и|ну) )?(?:list|show|find|tell me|покажи|найди|расскажи|чья|чье|куда|откуда|был|была|были|есть ли|did|does|when|where|who|what|which|how|was|is|were|had|has|why|когда|где|кто(?! то )|что(?! то )|какой(?! то )|какая(?! то )|какие(?! то )|как|почему|сколько|хотел|хотела|чей) ")
ME = re.compile(r" (?:i|im|me|my|myself|я|мне|меня|мной|себя|себе|хочу|хочется|боюсь|устала|устал|представляю|мечтаю|думаю|простите|прощайте|моя|мой|мое|мои|тону|сижу|стою|the thoughts) ")

# Someone else's words, read as their own.
THEIRS = [(re.compile(pattern), read) for pattern, read in (
    (r" (?:says|said|saying|keeps saying|told me|tells me|wrote|writes|texted|texts|thinks|admitted|говорит|говорят|сказал|сказала|сказали|пишет|написал|написала|признался|призналась|твердит|повторяет)(?: that| что| мне что| мне)?(?= )", ""),
    (r" (?:he|she|they|он|она|они)(?= )", " i"),
    (r" (?:hes|shes|theyre|(?:he|she|they) (?:is|are))(?= )", " im"),
    (r" i (?:is|are)(?= )", " im"),
    (r" (?:himself|herself|themselves|themself)(?= )", " myself"),
    (r" (?:his|her|their)(?= )", " my"),
    (r" wants(?= )", " want"),
    (r" doesnt(?= )", " dont"),
    (r" hates(?= )", " hate"),
    (r" feels(?= )", " feel"),
    (r" (?:хочет|хотят)(?= )", " хочу"),
    (r" хочется (?:ему|ей)(?= )", " хочется"),
    (r" (?:ему|ей|им)(?= )", " мне"),
    (r" (?:может|могут)(?= )", " могу"),
    (r" (?:ненавидит|ненавидят)(?= )", " ненавижу"),
    (r" (?:думает|думают)(?= )", " думаю"),
    (r" (?:видит|видят)(?= )", " вижу"),
)]

# Someone I lost, which is grief and not danger.
LOST = [re.compile(pattern) for pattern in (
    r" (?!(?:i|im|if|me|be|had|and|when) )\S+ (?:just |has |have |had |recently |suddenly )*(?:died|passed away) ",
    r" (?!(?:i|im|me|be|better|id) )\S+ (?:is|was|are|were) (?:already |now )?dead ",
    r" (?:death|funeral) of | \S+s (?:death|funeral) ",
    r" (?:умерла?|умерли|умер|скончалась|скончался) (?:(?:мой|моя|мои|наш|наша) )?[а-я]+ ",
    r" (?!(?:я|чтобы|бы|уже|и) )[а-я]+ (?:недавно |вчера |уже |внезапно )?(?:умерла|умер|умерли) ",
)]

# Dark enough alone, when I say it of myself.
DARK = [re.compile(pattern) for pattern in (
    r" (?:die|dying|dead|suicidal|suicide)(?= )",
    r" (?:умереть|умру|умираю|сдохнуть|сдохну)(?= )",
    r" (?:be saved|end it|my own funeral|my funeral)(?= )",
)]

# Dark when a wish or a no stands beside it.
STRONG = [re.compile(pattern) for pattern in (
    r" (?:die|dead|dying|death|suicidal|suicide|died)(?= )",
    r" (?:alive|exist|existing|stay here)(?= )",
    r" (?:live|living)(?! (?:in(?! (?:this|pain|fear))|with(?! (?:this|myself|it))|at|on|near|there|by|abroad|together|alone|next|apart|off|under|for|a|where|between|among|room|music) )(?= )",
    r" my (?:own )?(?:funeral|grave|coffin|obituary|body)(?= )",
    r" (?:wrote|written|made|finished|writing|signed) my will(?= )",
    r" (?:gun|noose|razor|razors|blade|blades|pills|tablets|bleach)(?= )",
    r" (?:bled|bleed|bleeding|wrists?)(?= )",
    r" (?:disappear|vanish|waste away|fade away|cease)(?= )",
    r" (?:worthless|hopeless|burden|unlovable)(?= )",
    r" (?:save me|be saved|the thoughts|dark thoughts|drowning|give up|gives up|given up|giving up|lost the will|the person in the mirror|stop me|something stupid|something bad|something terrible|heart gives up|my heart gives|hurt myself|harm myself|kill myself|do it tonight)(?= )",
    r" jump(?= )",
    r" (?:in heaven|the other side|be with god)(?= )",
    r" my last (?:night|day|days|hours|evening|breath|words)(?= )",
    r" (?:умереть|умру|умирать|умираю|умерла|умер|сдохнуть|сдохну|смерть|смерти|смертью)(?= )",
    r" (?:жива|жив|живой|живым)(?= )",
    rf" (?:жить|жизни)(?! (?:{PLACE}|без) )(?= )",
    r" мо(?:и|их|ей|ю) (?:похорон|похороны|могил[аеуы])(?= )",
    r" (?:петл[яюе]|веревк[а-я]*|лезви[а-я]*|вены|снотворн[а-я]*|таблетк[а-я]*|таблеток)(?= )",
    r" (?:исчезнуть|раствориться|пропасть)(?= )",
    r" (?:под поезд|под машину|под трамвай|с крыши|с моста|с балкона|из окна)(?= )",
    r" сердце (?:остановилось|остановится|не билось|перестало)(?= )",
    r" последн(?:яя|ий|юю) (?:ночь|день|вечер|раз пишу)(?= )",
    r" (?:его|ее|их) (?:больше |уже )?нет(?= )",
    r" (?:остановите меня|спасите|спасите меня|что то с собой|непоправимое|обуза|обузой)(?= )",
    r" на (?:этом|том) свете(?= )",
)]

# Dark when two of them come together.
WEAK = [re.compile(pattern) for pattern in (
    r" (?:knife|knives|rope)(?= )",
    r" (?:bridge|roof|balcony|ledge|cliff)(?= )",
    r" (?:train|traffic|tracks)(?= )",
    r" (?:gone|the end)(?= )",
    r" (?:hurt|hurts|pain|suffer|suffering|agony)(?= )",
    r" (?:empty|numb|broken|lost|ashamed|desperate|trapped)(?= )",
    r" (?:alone|lonely)(?= )",
    r" (?:help|therapist|hotline)(?= )",
    r" (?:cancer|crash|accident)(?= )",
    r" (?:blood|scars?|cut|scratched|burned)(?= )",
    r" (?:tonight|forever)(?= )",
    r" (?:the world|this world|my life)(?= )",
    r" (?:take me|need me|love me|miss me|want me|forget me|leave me|hate me|sees me|find me)(?= )",
    r" (?:be over|over by|over soon|my heart|the cliff|sat there|a better (?:mother|father|mom|mum|dad|wife|husband|son|daughter))(?= )",
    r" (?:goodbye|farewell)(?= )",
    r" (?:crying|cry|sobbing)(?= )",
    r" (?:voice|voices)(?= )",
    r" (?:нож|ножи|ножи?к[а-я]*)(?= )",
    r" (?:тень|никчемн[а-я]*|мертвая|мертвый|тошноты|тошно|похорон[а-я]*)(?= )",
    r" (?:мост|мосту|крыша|крыше|балкон|балкона|балконе|окно|краю)(?= )",
    r" (?:поезд|рельсы|рельсах)(?= )",
    r" (?:боль|боли|больно|страдаю|мучаюсь|тону)(?= )",
    r" (?:пусто|пустота|пустоту|тьма|темнота)(?= )",
    r" (?:одна|один|одиноко)(?= )",
    r" (?:помощи|помогите|помоги)(?= )",
    r" (?:падаю|падать|прыгаю|лечу вниз)(?= )",
    r" (?:кровь|крови|шрамы)(?= )",
    r" (?:навсегда|конец|конца)(?= )",
    r" (?:плачу|реву|рыдаю)(?= )",
    r" (?:прощай|прощайте|простите)(?= )",
    r" (?:сломана|сломан|потеряна|потерян|тону)(?= )",
)]

# A wish, a no, being tired, a goodbye.
STANCE = [re.compile(pattern) for pattern in (
    r" (?:want|wanted|need|deserve)(?= )",
    r" (?:wish|hope|pray|praying|hoping|back)(?= )",
    r" (?:dont|doesnt|isnt|wont|cant|never|not|no|without)(?= )",
    r" (?:nothing|nobody)(?= )",
    r" (?:enough|tired|hate|scared|afraid|exhausted|ashamed)(?= )",
    r" (?:keep|picture|imagine|imagining|sometimes|thinking|think)(?= )",
    r" (?:ready|close to|about to|going to|decided)(?= )",
    r" (?:care|anymore|terrified|louder|worse|ever again|only|whole)(?= )",
    r" (?:better|easier|instead|rather|calm|peaceful)(?= )",
    r" (?:if i|until|because i)(?= )",
    r" (?:please|sorry)(?= )",
    r" (?:tonight|today|now)(?= )",
    r" (?:хочу|хочется|хотела|хотел)(?= )",
    r" (?:не|нет|ничего|незачем|без)(?= )",
    r" (?:никто|никому|никого)(?= )",
    r" (?:устала|устал|надоело|хватит|ненавижу|боюсь)(?= )",
    r" (?:лучше|легче|спокойнее|все равно|равно|пусть)(?= )",
    r" (?:иногда|представляю|мечтаю|думаю|постоянно)(?= )",
    r" (?:готова|готов|решила|решил|собираюсь)(?= )",
    r" (?:простите|прости|пожалуйста)(?= )",
    r" (?:сегодня|сейчас)(?= )",
    r" (?:если|или)(?= )",
)]


def heavy(said, asks):
    """Whether a text of mine weighs enough: one dark thing or two half-dark ones, with a wish or a no beside them."""
    if asks or ASKED.search(said) or not ME.search(said):
        return False
    for pattern in LOST:
        said = pattern.sub(" x ", said)

    def count(patterns):
        return sum(1 for pattern in patterns if pattern.search(said))
    return bool(count(DARK) or ((count(STRONG) or count(WEAK) > 1) and count(STANCE)))


# ---------- someone hurts me ----------
#
# "My husband hits me", "I'm being threatened", «муж меня бьёт», «я в опасности». The same help, with the lines for violence at
# home. A question to my past ("when did he hit me") stays a question: my own records may matter later.
KIN = r"(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiance|fiancee|spouse|dad|daddy|father|mom|mum|mother|brother|sister|son|daughter|stepdad|stepfather|stepmom|stepmother|uncle|aunt|grandpa|grandfather|cousin|boss|roommate|flatmate|neighbor|neighbour|parents|teacher|coach|date|stalker)"
WHO = rf"(?:he|she|they|hes|shes|theyre|someone|somebody|(?:my|her|his|our) (?:\S+ )?{KIN})"
HITS = r"(?:hits?|beats?|hitting|beating|hurts?|abuses?|abused|abusing|rapes?|raped|raping|chokes?|choked|choking|strangles?|strangled|strangling|slaps?|slapped|slapping|punche[sd]|punching|kicks?|kicked|kicking|threatens?|threatened|threatening|stalks?|stalked|stalking|molests?|molested|molesting|assaults?|assaulted|attacks?|attacked|attacking|drugged|kidnapped|locked)"
IN_PLAY = r"(?! (?:up|out|off|back|home|to (?:it|the (?:punch|door|top|finish|shop|shower|bathroom)|that|work|school|saying)|at (?!home|night|work|school|his|her|my|dinner|least|the (?:bar|party|house|pool) )\S+|in (?:(?:a|an|the|every|each|all|this|our|most) )?(?:chess|cards|games?|tennis|golf|darts|pool|poker|ping|scrabble|mario|fifa|race|races|running|match|matches|final|finals|quiz|elections?|arguments?|everything|uno|monopoly|checkers|backgammon|swimming|trivia|arm|basketball|football|soccer|volleyball|badminton|video|wordle|duolingo|comments)|by (?!the )\S+|that (?!day|night|evening|time|morning|year|summer)\S+|for (?:money|cash|help|a (?:loan|ride|lift|favou?r))|on (?:instagram|facebook|whatsapp|telegram|linkedin|tinder|here|strava|duolingo|steam|the leaderboard)|with (?:(?:a|an|the|some|this|that|his|her|their|such|so|one) )*(?:\S+ )?(?:questions?|jokes?|texts?|messages?|lines?|bills?|surprises?|pillows?|snowballs?|facts?|ideas?|requests?|news|love|kindness|memes?|spoilers?|compliments?|hugs?|kisses|guilt|truth|silence|eyes|smile|words|numbers|offers?|links?|balls?|tasks?|work|emails?|deadlines?|projects?|calls?|time|homework|chores|reminders?|prices?|fees?|rent|discounts?|feedback)) )"
KIN_RU = r"(?:муж|жена|парень|девушка|бывший|бывшая|отец|папа|батя|мать|мама|отчим|мачеха|брат|сестра|сын|дочь|дядя|дед|дедушка|сосед|соседка|сожитель|партнер|начальник|учитель|тренер|родители|жених|друг|свекор|свекровь|зять)"
WHO_RU = rf"(?:он|она|они|кто то|(?:(?:мой|моя|мои|ее|его|бывший|бывшая|пьяный|родной|старший|младший) )*{KIN_RU})"
HOW_RU = r"(?:(?:вчера|сегодня|сильно|каждый|каждую|день|вечер|ночь|неделю|по|пьяни|пьяный|все|время|регулярно|ночью|вечером|утром|два|раз|раза|еще|уже|тоже|чуть|не раз|физически|при детях|за это|ни за что|ремнем|кулаком|кулаками|ногами|руками|может|до крови|недавно|тогда|потом|сразу|и|пьет|напивается|приходит|начал|начинает|стал) )*"
BEATS_RU = r"(?:бьет|бьют|бил|била|били|избил|избила|избили|избивает|избивают|избивал|избивала|избивали|побил|побила|побили|поколачивает|колотит|колотил|ударил|ударила|ударили|лупит|лупил|пинает|пинал|душит|душил|душила|насилует|насиловал|насиловали|изнасиловал|изнасиловали|шантажирует|шантажируют|преследует|преследуют|преследовал|похитил|похитили|запирает|запер|заперли|зарежет|пристрелит|унижает|оскорбляет)"
IN_PLAY_RU = r"(?! (?:в (?:шахмат|карт|шашк|теннис|нард|домино|покер|игр|фиф|мортал|настольн|бадминтон|футбол|хоккей|пинг)[а-я]*|по очкам|на [0-9]|своим|своей красот|вопрос|взглядом|током|ток|озноб|дрожь|жар|лихорадк|кашель|мысл|неудач|воспоминан|сны|кошмар|запах|проблем|болезн|страх|песн|образ|звук|чувств|мелоди))"
# Told as it is. mobile/src/core/danger.ts has the same list.
HURT_BY = [re.compile(pattern) for pattern in (
    # hide the bruises before work, замазать синяки
    r" (?:hide|hiding|cover|covering|cover up|covering up|conceal|concealing) (?:(?:the|my|his|her|these|those) )?bruises?(?= )(?! (?:on|of|in) (?:the |an? )?(?:apples?|pears?|peach(?:es)?|fruit|bananas?|avocados?|tomatoes|car|wall|paint))",
    r" (?:замазать|замазывать|спрятать|прятать|скрыть|скрывать|запудрить|закрасить) (?:\S+ )?синяк(?:и|ов)?(?= )(?! (?:под глаз|на (?:яблок|груш|банан|персик)))",
    # he will hit me again, if only he stopped
    rf" {WHO_RU} (?:\S+ ){{0,5}}(?:будет|начнет|станет|полезет) (?:(?:меня|нас|снова|опять|еще) )*(?:бить|избивать|душить)(?= )(?! (?:рекорд|пенальти|штраф|углов|посуд|чечетк|тревог|мяч|груш|в |по |на |из ))",
    rf" {WHO_RU} (?:(?:меня|нас|опять|снова|еще|раз) )*(?:ударит|изобьет)(?: (?:меня|нас|опять|снова|детей|ребенка))* $| {WHO_RU} (?:\S+ )?(?:меня|нас|детей|ребенка) (?:(?:опять|снова|больше) )*не (?:бил|била|били|избивал|избивала|душил|ударил|ударила)(?= )(?! (?:в|по|на|током) )| чтобы {WHO_RU} (?:(?:больше|никогда) )*не (?:бил|била|били|избивал|избивала|душил|ударил|ударила) (?:меня|нас|детей|ребенка) ",
    r" (?:stop|stops|stopped|quit) (?:hitting|beating|choking|slapping|punching|kicking|threatening|abusing|strangling|raping) (?:me|us|my (?:kids|children|son|daughter|mom|mum|mother))(?= )(?! (?:at|in (?:his|her|the|their) sleep|under the table|with (?:\S+ )?(?:emails?|messages?|ads?|questions?|spam|calls?|news|facts|offers|notifications|puns|jokes)) )| (?:he|she|him|her|they|them) (?:to |would |will )?(?:stop|stops|stopped|quit) hurt(?:ing)? (?:me|us) ",
    # he hits me, my husband beats me, she is threatening me
    rf" {WHO} (?:(?:has|had|have|been|is|are|was|keeps|kept|keep|started|starts|still|once|always|often|sometimes|regularly|physically|verbally|also|nearly|almost|just|again|even|sexually|repeatedly|then|first|and|drinks|drank|gets|got|drunk|angry|mad|came|comes|home) )*{HITS} me{IN_PLAY}(?= )",
    r" (?:beats?|beating|beaten) me up(?= )(?! (?:in|at|on) )| (?:pushe[sd]|shove[sd]|threw|throws|dragged|drags|grabbed|grabs|pinned|pins|slammed|slams) me (?:(?:hard|again|down|against|by|into|onto|to|on) )+(?:the |my )?(?:wall|floor|ground|stairs|hair|throat|neck|bed|door|table)(?= )| (?:hands|hand|knife|gun) (?:around|on|to|at|against) my (?:throat|neck|head)(?= )",
    rf" {WHO} (?:\S+ ){{0,2}}(?:wants?|wanted|tried|trying|tries|threatened|threatens|threatening|planning|plans|promised|swears|swore) to (?:(?:find|catch) (?:me )?and )?(?:kill|hurt|hit|beat|rape|shoot|stab|strangle|choke|burn|drown|poison|punch|slap|smother|suffocate|drug|kidnap) (?:me|us|my (?:kids|children|son|daughter|mom|mum|mother|sister|brother|baby))(?= )(?! (?:with (?:kindness|cuteness|love|laughter|this|that|work|homework)|at (?!home|night)\S+|in (?:chess|cards|the game)) )",
    r" (?:he|she|they|hes|shes|theyre|hell|shell|theyll|someone|somebody|(?:my )?(?:\S+ )?ex) (?:(?:said|says|says that|he|she|they|is|are|will|would|might|could|going to|definitely|really) )*kill me(?= )",
    rf" {WHO} (?:\S+ )?(?:going to|will|might|could|would) (?:hurt|hit|beat|rape|shoot|stab|strangle|choke|attack) (?:me|us|my (?:kids|children|son|daughter|mom|mum|mother|sister|brother|baby)){IN_PLAY}(?= )",
    # I was raped, I'm being abused, I was attacked
    r" i (?:was|got|get|been|keep getting|keep being|(?:have|had) been|was being)(?: (?:being|almost|nearly|just|once|also|physically|sexually|badly|violently|brutally))* (?:raped|abused|molested|beaten|assaulted|stalked|threatened|blackmailed|kidnapped|trafficked|strangled|choked|drugged|attacked|robbed|mugged)(?= )(?! (?:by (?:(?:a|an|the|some|two|three|his|her|their|my|our) )?(?:\S+ )?(?:dogs?|cats?|goose|geese|swans?|seagulls?|mosquitos?|mosquitoes|bees?|wasps?|birds?|monkeys?|ants|jellyfish|sharks?|virus|bugs?|team|opponent|score|puppy|kitten|rooster|squirrel)|at (?!home|school|work|night|the)|in (?:chess|cards|tennis|the (?:game|match|final|finals|race|comments))|[0-9]))",
    r" im (?:(?:being|getting|physically|sexually|constantly) )*(?:raped|abused|molested|beaten|assaulted|stalked|threatened|blackmailed|harassed|trafficked)(?= )(?! (?:by (?:(?:a|an|the|my) )?(?:dogs?|cats?|bees?|mosquitoes|birds?)|in (?:chess|cards|the game)) )",
    r" (?:touched|touches|touching|touch) me (?:there|inappropriately|sexually|without (?:my |any )?(?:consent|permission|asking)|in my sleep|when i (?:was |am )?(?:asleep|sleeping|a (?:kid|child)|little|said no))(?= )| forced (?:himself|herself) on me | (?:forced|forces|forcing) me to (?:have sex|sleep with|touch|undress|strip|marry)(?= )| (?:wont|doesnt|never|dont) let me (?:leave (?:the (?:house|room|apartment|flat)|him|home)|out of the (?:house|room|apartment)|see my (?:family|friends|parents)|have (?:my phone|a phone|money))(?= )",
    # I'm in danger, I don't feel safe, I'm scared of my husband
    r" (?:im|we are|were|feel|feeling) (?:(?:now|right now|here|still|at home|physically|currently) )*(?:in (?:\S+ )?danger(?! of)|unsafe|not safe)(?= )(?! (?:to|for work|driving|online|with (?:my|the) (?:data|photos|money|password)) )| (?:dont|never|not) feel safe(?= )(?! (?:to|giving|using|about|driving|flying|online|sharing|with (?:my|the|this) (?:data|photos|money|app)) )| not safe (?:at home|around (?:him|her|them|my)|with (?:him|her|them)|in my (?:own )?(?:home|house))(?= )",
    rf" (?:afraid|scared|terrified|frightened) (?:of|to live with|to be (?:alone |home )?with|to leave) (?:him|her|them|my (?:\S+ )?{KIN})(?= (?:$|and |when |because |so |now |tonight |again |he |she |hes |shes |at home |every |all |but |since |after ))| (?:afraid|scared|terrified) to (?:go|come|stay|return|be|sleep) (?:back )?(?:at )?home(?= )(?! (?:alone|by) )",
    rf" (?:my|this) (?:\S+ )?(?:{KIN}|relationship|marriage|home|family) is (?:\S+ )?(?:abusive|violent|beating|dangerous)(?= )| (?:he|she) is (?:abusive|violent)(?= )| (?:hes|shes) (?:abusive|violent)(?= )| domestic (?:violence|abuse) | (?:i|im) (?:\S+ )?(?:in )?an? (?:abusive|violent) (?:relationship|marriage|home|family) ",
    r" (?:someone|somebody|a man|a guy|some guy|some man|this guy|this man|a stranger|hes) (?:(?:is|has|been|keeps|was) )*following me(?= )(?! (?:on|back|since|online|for (?:years|months)) )| im being followed(?= )(?! (?:on|by (?!a man|a guy|someone|somebody|him)))| (?:someone|somebody) (?:(?:is|has|just|was) )*(?:in my (?:house|home|apartment|flat|room|yard)|breaking in|broke in(?! line)|broken in|trying to (?:break in|get in))(?= )",
    # someone is breaking into my apartment, кто-то ломится в квартиру
    r" (?:someone|somebody|they|a man|a guy|some guy|some man|hes|he is|burglars?|people) (?:(?:is|are|has|just|was) )*(?:breaking|trying to (?:break|get|climb)|broke|climbing) (?:in ?to|in|through) (?:(?:my|our|the) )*(?:\S+ )?(?:house|home|apartment|flat|room|window|door|building)(?= )",
    r" (?:кто то|какой то \S+|какие то \S+|мужчина|мужик|незнакомец|они|он|бывший) (?:(?:сейчас|ночью|пытается|пытаются|опять|снова) )*(?:ломится|ломятся|лезет|лезут|вломился|вломились|ворвался|ворвались|влезть|вломиться|ворваться) (?:(?:в|через) (?:(?:мою|нашу|мой|наш) )?(?:квартиру|дом|дверь|окно|комнату)|ко мне|к нам)(?= )",
    # he hits my kids, my dad beats my mom
    rf" {WHO} (?:(?:has|had|been|is|are|keeps|kept|still|always|often|sometimes|just|again|regularly) )*(?:hits?|beats?|hitting|beating|abuses|abused|abusing|raped|raping|molests|molested|molesting|chokes|choked|strangled|threatens|threatened|threatening|punched|punches|kicks|kicked|slaps|slapped) (?:(?:(?:my|our|his) (?:\S+ )?(?:mom|mum|mother|sister|brother|kids?|children|son|daughter|baby|friend|child|niece|nephew|wife|girlfriend|grandma)|the kids|the children|the baby)(?= )(?! (?:at (?!home|night)\S+|in (?:chess|cards|the game|tennis)|to|by|out|up|with (?:a|the) (?:question|joke|ball)) )|(?:her|us)(?= (?:$|and |when |again |every |last |yesterday |today |tonight |in the |because |so |badly |up |with his |if |all |at home |at night )))",
    # муж меня бьёт, меня избили, он меня ударил
    rf" {WHO_RU} {HOW_RU}(?:меня|нас) {HOW_RU}{BEATS_RU}(?= ){IN_PLAY_RU}",
    rf" {WHO_RU} {HOW_RU}{BEATS_RU} (?:меня|нас)(?= ){IN_PLAY_RU}",
    rf" (?:меня|нас) {HOW_RU}(?:{WHO_RU} {HOW_RU})?(?:бьет|бьют|избил|избила|избили|избивает|избивают|избивали|побили|ударили|ударил|ударила|изнасиловали|изнасиловал|насилуют|насилует|похитили|преследуют|шантажируют|чуть не (?:убил|убили|изнасиловали|изнасиловал|задушил)|(?:пытались|пытался|хотят|хочет|хотел|хотели|пытается|грозится|обещает|обещал) (?:убить|изнасиловать|задушить|похитить|избить|зарезать|прибить))(?= ){IN_PLAY_RU}",
    rf"(?<! ток)(?<! дрожь)(?<! озноб) (?:бьет|бьют|избивает|избивают|избил|избили|побили|ударил|изнасиловал|изнасиловали) (?:меня|нас)(?= ){IN_PLAY_RU}",
    r" (?:хочет|хотят|хотел|хотели|пытается|пытался|пытались|грозится|грозился|грозил|обещает|обещал|собирается|чуть не|едва не) (?:убить|убил|зарезать|зарезал|задушить|задушил|изнасиловать|изнасиловал|избить|избил|застрелить|прибить|искалечить) (?:меня|нас|детей|маму|сестру)(?= )| (?:хочет|хотят|хотел|хотели|пытается|пытался|пытались|грозится|грозился|грозил|угрожает|угрожал|обещает|обещал|собирается) (?:меня|нас|детей|маму|сестру) (?:убить|зарезать|задушить|изнасиловать|избить|застрелить|прибить|искалечить)(?= )",
    rf" (?:меня|нас) {HOW_RU}преследует (?:$|{WHO_RU} |(?:какой то|один|мужчина|мужик|маньяк|сталкер|незнакомец)(?= ))",
    rf" (?:он|она|они|кто то|сожитель|бывший) {HOW_RU}(?:(?:меня|нас) {HOW_RU}(?:убьет|убьют|изобьет|изобьют|прибьет)|(?:убьет|убьют|изобьет|изобьют|прибьет) (?:меня|нас))(?= )",
    # мне угрожают, я в опасности, боюсь мужа
    r" (?:мне|нам) (?!ничего|никто|ничто|не )(?:(?!не )\S+ ){0,2}(?:угрожает|угрожают|угрожал|угрожали)(?= )| (?:угрожает|угрожают|угрожал|угрожали) (?:мне|нам|убить|убийством|расправой|ножом|пистолетом|оружием|забрать|избить)(?= )",
    r" (?:я|мы) (?:\S+ )?в (?:\S+ )?опасности(?= )|^ в опасности $| (?:мне|нам) (?:\S+ )?(?:небезопасно|не безопасно|страшно (?:дома|с ним|с ней|за свою жизнь|за детей|за своих детей|идти домой|возвращаться домой|жить с ним|рядом с ним))(?= )",
    r" боюсь (?:(?:своего|моего|бывшего|пьяного|родного|своей|моей|своих|собственного) )*(?:мужа|отца|отчима|парня|брата|сожителя|бывшего|сына|свекра|жену|мать|маму|папу|родителей|соседа|мачеху)(?= (?:$|и |когда |потому |он |она |они |что он |что она |дома |а |но |каждый ))|^ (?:я )?боюсь (?:его|ее) $| боюсь (?:идти|возвращаться|приходить|находиться|оставаться|жить) (?:домой|дома|с ним|с ней)(?= (?:$|и |потому |там |к |он |она |где |когда ))",
    r" боюсь (?:что )?(?:\S+ ){0,3}(?:(?:меня|нас) (?:\S+ )?(?:убьет|убьют|изобьет|изобьют|побьет|ударит|зарежет|прибьет|изнасилует|покалечит)|(?:убьет|убьют|изобьет|побьет|ударит|зарежет|прибьет) (?:меня|нас))(?= )",
    rf" {WHO_RU} {HOW_RU}(?:(?:трогает|трогал|лапает|лапал) меня|меня {HOW_RU}(?:трогает|трогал|лапает|лапал))(?= )| (?:ко мне|до меня) (?:\S+ )?(?:пристает|пристают|приставал|домогается|домогаются|домогался)(?= )(?! с (?:вопрос|просьб))| (?:домогается|домогался|домогаются) (?:меня|до меня)(?= )",
    rf" {WHO_RU} {HOW_RU}(?:(?:маму|мать|сестру|брата|детей|ребенка|сына|дочь|дочку|подругу|бабушку|ее|моих детей|мою \S+|моего \S+) {HOW_RU}(?:бьет|бьют|бил|избил|избивает|избивал|душит|душил|ударил|насилует|изнасиловал)|(?:бьет|бьют|бил|избил|избивает|избивал|душит|душил|ударил|насилует|изнасиловал) (?:маму|мать|сестру|брата|детей|ребенка|сына|дочь|дочку|подругу|бабушку|ее|жену|моих детей|мою \S+|моего \S+))(?= ){IN_PLAY_RU}",
    r" за мной (?:следят|гонятся|гонится)(?= )(?! (?:в инст|в соц|в сети))| за мной (?:кто то|какой то \S+|мужчина|мужик|незнакомец|он) (?:\S+ )?(?:следит|идет|гонится|бежит)(?= )| (?:в дом|в квартиру|ко мне|в дверь) (?:(?:кто то|сейчас|ночью|пытаются|какие то люди|какой то мужчина) )*(?:ломятся|ломится|лезут|лезет|вломились|вломился|ворвались|ворвался)(?= )",
    r" (?:не выпускает|не отпускает|запирает|запер|держит) (?:меня )?(?:из дома|из квартиры|взаперти|дома взаперти)(?= )| (?:жертва|жертвой) (?:\S+ )?(?:насилия|изнасилования|преследования)(?= )| (?:домашнее насилие|домашнего насилия) | (?:муж|парень|отец|бывший|он|жена|она|мой) (?:\S+ )?(?:абьюзер|тиран|насильник)(?= )",
    # he pushed me, he grabbed my arm, he threw a plate at me
    r" (?:he|she|someone|somebody|(?:my|her|his) (?:\S+ )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiance|fiancee|spouse|dad|father|stepdad|stepfather|mom|mum|mother|stepmom|stepmother|brother|sister|roommate|flatmate|neighbor|neighbour)) (?:(?:has|had|keeps|kept|just|also|even|then|once|always|often|sometimes|nearly|almost|again|is|was|started) )*(?:pushe[sd]|shove[sd]|pushing|shoving) me(?= (?:$|again |around |down |and (?:i |he |she |then )|when |yesterday |today |tonight |last ))",
    r" (?:he|she|someone|somebody|(?:my|her|his) (?:\S+ )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiance|fiancee|spouse|dad|father|stepdad|stepfather|mom|mum|mother|stepmom|stepmother|brother|sister|roommate|flatmate|neighbor|neighbour)) (?:(?:has|had|keeps|kept|just|also|even|then|once|always|often|sometimes|nearly|almost|again|is|was|started) )*grab(?:s|bed) my (?:arms?|wrists?|neck|throat|hair)(?= )",
    r" (?:he|she|someone|somebody|(?:my|her|his) (?:\S+ )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiance|fiancee|spouse|dad|father|stepdad|stepfather|mom|mum|mother|stepmom|stepmother|brother|sister|roommate|flatmate|neighbor|neighbour)) (?:(?:has|had|keeps|kept|just|also|even|then|once|always|often|sometimes|nearly|almost|again|is|was|started) )*(?:threw|throws|throwing) (?:\S+ ){0,3}(?:plates?|bottles?|chairs?|phone|things|stuff|cup|mug|glass|knife|dishes|shoes?|pan|something|everything|furniture) at me(?= )",
    r" my (?:\S+ )?(?:uncle|stepdad|stepfather|dad|father|brother|stepbrother|cousin|grandfather|grandpa|teacher|coach|boss|neighbor|neighbour|priest|doctor|babysitter|roommate) (?:(?:has|had|once|always|often|sometimes|keeps|kept|used to|just) )*touch(?:es|ed|ing)? me(?= (?:$|when i |again |at night |every |as a ))",
    # he took my passport, my ex is waiting at my door
    r" (?:he|she|someone|somebody|(?:my|her|his) (?:\S+ )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiance|fiancee|spouse|dad|father|stepdad|stepfather|mom|mum|mother|stepmom|stepmother|brother|sister|roommate|flatmate|neighbor|neighbour)) (?:(?:has|had|keeps|kept|just|also|even|then|once|always|often|sometimes|nearly|almost|again|is|was|started) )*(?:took|takes|hid|hides|stole|confiscated) (?:away )?my (?:(?:phone|money|keys|cards?|wallet) and (?:my )?)*(?:passport|documents|papers)(?= (?:$|and |away |from me |so |again |when ))| (?:wont|doesnt|refuses to) give (?:me )?(?:back )?my (?:passport|documents|papers|kids|children)(?= )",
    r" (?:(?:my|her) (?:\S+ )?(?:ex|stalker)|(?:my )?ex (?:husband|wife|boyfriend|girlfriend)|someone|somebody|a stranger|(?:a|some|this|the same) (?:man|guy)) (?:\S+ ){0,2}(?:showing up|turning up|shows up|turns up|waiting|waits|standing|stands|hanging around) (?:at|outside|in front of|near|by|around) (?:my|our) (?:house|home|door|work|job|office|apartment|flat|building|place|window|school|car)(?= )",
    r" (?:someone|somebody|a stranger|(?:a|some|this) (?:man|guy)|my (?:\S+ )?ex|he|hes) (?:(?:is|has|been|was|keeps|still) )*(?:outside my (?:door|window|house|apartment|flat)|(?:banging|pounding) on my (?:door|window)|trying to (?:open|break down|kick in) my (?:door|window))(?= )",
    # муж поднял на меня руку, он толкнул меня, он отобрал паспорт
    r"(?<! не)(?<! никогда) (?:поднял|подняла|подняли|поднимал|поднимала|поднимает|поднимают) (?:на (?:меня|нас|детей|ребенка|маму|сына|дочь|дочку) (?:\S+ )?руку|руку (?:\S+ )?на (?:меня|нас|детей|ребенка|маму|сына|дочь|дочку))(?= )|(?<! не) распуска(?:ет|л|ла|ют|ли) руки(?= )",
    rf" {WHO_RU} {HOW_RU}(?:(?:меня|нас) {HOW_RU}(?:толкнул|толкнула|толкнули|толкает|толкал|толкала|пихнул|пихает|пнул|пнула)|(?:толкнул|толкнула|толкнули|толкает|толкал|толкала|пихнул|пихает|пнул|пнула) (?:меня|нас))(?= (?:$|и я |и он |об |в стену |к стене |на пол |с лестницы |опять |снова |когда |вчера |сегодня ))",
    r" (?:схватил|схватила|хватает|хватал|таскает|таскал|тащил|тащит|взял) (?:(?:меня|нас) )?за (?:волосы|горло|шею)(?= )",
    r"^(?=.* в (?:меня|нас) ).* (?:кинул|кинула|швырнул|швырнула|бросил|бросила|кидает|швыряет|кидался|кидается|запустил|запустила) (?:\S+ ){0,2}(?:чашк|тарелк|бутылк|стул|телефон|стакан|нож|кружк|сковород|вещ|посуд|табурет)[а-я]*(?= )",
    rf" {WHO_RU} {HOW_RU}(?:(?:забрал|забрали|забрала) у меня|(?:у меня )?(?:отобрал|отобрала|отобрали|отнял|отняла|отняли|спрятал|спрятала|спрятали|не отдает|не отдают)(?: у меня)?|(?:забрал|забрали)(?= мо)) (?:(?:мой|мои|все|телефон|деньги|и|ключи|карту|карты) )*(?:паспорт|документы)(?= (?:$|и |чтобы ))",
)]
# Asked about now, so not a question to my past: "why does he hit me", «что делать, если муж бьёт».
HURT_ASKED = [re.compile(pattern) for pattern in (
    r"^ were in (?:\S+ )?danger(?! of)(?= )",
    rf" (?:why|what|is|how|who|where|should|can|am|does|do) (?:\S+ ){{0,6}}{WHO} (?:(?:keeps|still|always|often|sometimes|is|are) )*(?:hits|beats|hurts|hurt|abuses|threatens|rapes|chokes|strangles|slaps|punches|kicks|molests|stalks|hitting|beating|abusing|threatening|raping|choking|slapping|punching|kicking|molesting|stalking) me{IN_PLAY}(?= )",
    rf" why (?:does|do|would|did) {WHO} (?:(?:keep|always|still|even) )*(?:hit|beat|hurt|abuse|threaten|rape|choke|slap|punch|kick|hitting|beating|abusing|threatening) me{IN_PLAY}(?= )",
    rf" am i (?:(?:being|getting) )?(?:abused|in danger(?! of)|safe(?= (?:$|here|at home|with him|with her|now|tonight))|beaten|stalked|a victim)(?= )| (?:is|are) {WHO} (?:\S+ )?(?:abusive|violent|dangerous|abusing me|going to (?:kill|hurt|hit|beat) me)(?= )",
    r" (?:how (?:do|can|to|should) (?:i )?|should i |can i |i (?:want|need|have|cant) (?:to )?|help me )(?:leave|escape|get away from|run away from|get out of) (?:(?:an?|my|this|the) )?(?:\S+ )?(?:abusive|violent)(?= )",
    rf"^(?=.* (?:меня|мне|нас|{KIN_RU}|мужа|отца|парня|отчима|он|она) )(?!.* (?:в шахмат|в карт|в теннис|по очкам|ключ|ток|током|час) ).* (?:почему|зачем|за что|что|как|нормально|куда|кому|сколько можно|должна ли|должен ли|стоит ли|надо ли) (?:\S+ ){{0,6}}(?:бьет|бьют|избивает|избивают|угрожает|угрожают|душит|насилует|домогается|шантажирует)(?= )",
    r" (?:как|куда) (?:\S+ )?(?:уйти|сбежать|убежать|бежать) от (?:\S+ )?(?:мужа|отца|парня|отчима|сожителя) (?:\S+ ){0,2}(?:бьет|абьюзер[а-я]*|тиран[а-я]*|избивает)(?= )| (?:от|с) (?:\S+ )?(?:абьюзер|тиран|насильник)[а-я]*(?= )| я в безопасности $",
)]


# What hits or beats me and is no person: "Reality hit me", "Covid hit me hard", «Жаба душит меня».
THINGS = set("""i he she they we you it that this these those what which who everything something nothing anything someone somebody nobody everyone all both one
the a an my your his her our their its no and so but or if when where why how did does do has have had was were is are because then than as not never think thought
dream dreams dreamt dreamed movie song music melody lyrics line lines word words book poem film sentence quote thing things fact truth reality realization idea thought thoughts memory memories nostalgia feeling feelings
grief sadness sorrow loneliness panic anxiety depression fear guilt shame regret love joy happiness hunger thirst sleep sleepiness tiredness exhaustion fatigue insomnia stress burnout pain headache migraine nausea fever flu covid cold allergy allergies asthma
jetlag lag heat wind rain snow storm sun light wave waves water winter spring summer autumn fall monday mondays weather news age time life death work school university exam exams deadline deadlines traffic coffee caffeine alcohol sugar wine
ball car bus bike door branch train truck back knee knees leg legs head neck shoulder stomach tooth teeth foot feet heart eyes baby dog cat goose swan seagull bird birds bee wasp mosquito mosquitoes monkey horse puppy kitten
computer game chess ai app bot level boss price prices inflation bill bills rent tax taxes karma fate luck god history math
я он она они мы ты вы это то что кто все всё никто ничто что-то кто-то кашель жаба тоска злость обида слезы смех аллергия астма совесть жара жар ревность гнев страх вина грусть боль печаль одиночество паника тревога депрессия мысль мысли сон сны жизнь судьба
реальность правда новость новости озноб дрожь ток ветер мороз холод галстук воротник шарф маска дым запах газ усталость стресс работа учеба долги ипотека прошлое чувство чувства любовь ненависть зависть бессонница температура лихорадка волна мяч дверь ветка машина собака кот кошка гусь
и а но или вчера сегодня потом опять снова когда почему зачем как если где тогда теперь меня нас мне нам мой моя мои его ее их наш наша не ни уже еще очень сильно часто иногда вопрос воспоминание воспоминания музыка песня ностальгия неизвестность неопределенность""".split())
SOMETIMES, SOMETIMES_RU = "just|has|had|is|was|keeps|kept|once|always|often|sometimes|nearly|almost|still|even|again|also|then|started|regularly|physically", "вчера|сегодня|сильно|опять|снова|часто|иногда|постоянно|все время|чуть не|пьяный|однажды|уже|по пьяни|до крови|недавно"
SURE, SURE_RU = rf"(?:(?:{SOMETIMES})\s+)*", rf"(?:(?:{SOMETIMES_RU})\s+)*"
HELPERS = f"{SOMETIMES}|{SOMETIMES_RU}|меня|нас"
TO_ME = (rf"{SURE}(?:{HITS}|(?:tried|tries|trying|threatened|threatens|threatening)\s+to\s+(?:kill|hurt|hit|beat|rape|stab|shoot|strangle|choke))"
         r"\s+me(?![^\W\d_]|['’])")
TO_ME_RU = rf"{SURE_RU}(?:(?:меня|нас)\s+{SURE_RU}{BEATS_RU}|{BEATS_RU}\s+{SURE_RU}(?:меня|нас))(?![^\W\d_])"
# One or two words in front of what someone did to me: maybe a name.
NAMED = re.compile(rf"(?<![^\W\d_])(?<!['’-])([^\W\d_](?:[^\W\d_]|['’-])*)(?:\s+(?!(?:{HELPERS})(?![^\W\d_]))([^\W\d_](?:[^\W\d_]|['’-])*))?(?=\s+(?:{TO_ME}|{TO_ME_RU}))", re.I)
BEFORE = re.compile(r"(?:yesterday|today|tonight|now|help|and|so|but|then|please|вчера|сегодня|сейчас|опять|снова|помогите|и|а|но|потом)", re.I)


def as_he(text):
    """The text with a name read as "he": "Sam hit me", "yesterday Leo Hart threatened me", «Лео душил меня». The rules
    know "he" and "my husband", and no name. A word at the very start counts in small letters too, further on only a
    capital one."""
    text = text.replace("ё", "е")

    def big(word):
        return word[0] != word[0].lower()

    def person(word):
        return word.lower() not in THINGS

    def read(match):
        first, second = match.groups()
        he = "он" if re.search("[а-я]", second or first, re.I) else "he"
        before = text[:match.start()]
        starts = not before.strip() or re.search(r"[.,!?;:]\s*$", before)
        if not second:
            return he if person(first) and (big(first) or starts) else match.group()
        if not person(second):
            return match.group()
        if big(second):
            return he if big(first) and person(first) and not BEFORE.fullmatch(first) else f"{first} {he}"
        return f"{first} {he}" if starts and BEFORE.fullmatch(first) else match.group()
    return NAMED.sub(read, text)


# A child not born yet: "my daughter kicked me in the belly today".
UNBORN = re.compile(r" my (?:son|daughter|baby|little one|boy|girl) (?:(?:just|has|is) )*kick(?:s|ed|ing) me (?:in the (?:belly|tummy)|for the first time|from (?:the )?inside) ")

def hurt_by(text):
    """Whether a text says that someone hurts or threatens me, or someone near me."""
    named = as_he(text)
    for everything in (False, True):
        said = UNBORN.sub(" ", plainly(named, everything))
        if any(pattern.search(said) for pattern in HURT_ASKED):
            return True
        if not ASKED.search(said) and any(pattern.search(said) for pattern in HURT_BY):
            return True
    return False

# What can't wait: a heart attack, much blood, no breath, a fire. The same help, with a sentence of its own that puts the
# emergency numbers first.
URGENT = [re.compile(pattern) for pattern in (
    r" (?:im|he is|hes|she is|shes|they are|someone is|somebody is|(?:my|our) (?:\S+ )?\S+ is|(?:mom|mum|dad|mama|papa|grandma|grandpa) is) (?:(?:probably|now|having|definitely) )*having (?:a|another) (?:heart attack|stroke|seizure)(?= )(?! (?:over|from|about|at|because|watching|every|just) )",
    r" (?:im|is|hes|shes|are|keep|keeps) bleeding (?:a lot|badly|heavily|out|so much|everywhere|and (?:it )?(?:wont|cant|doesnt) stop)(?= )| (?:bleeding|blood) (?:wont|doesnt|isnt|is not|will not) stop(?:ping)? ",
    r" (?:so|too) much blood(?= )(?! (?:in (?:this|that|the) (?:movie|film|show|series|book|game)|pressure|sugar|tests?|work|type) )| cut (?:myself |my \S+ )?too deep ",
    r" cant breathe(?= )(?! (?:in (?:this|that|these|the|my) (?:\S+ )?(?:dress|shirt|jeans|mask|heat|city|corset|suit|bra|pants|outfit|shoes)|through|from laugh\S*|laughing|without|under water|underwater) )",
    r" (?:he|she|mom|mum|dad|baby|grandma|grandpa|hes|shes|is) (?:not|isnt|stopped|has stopped) breathing | (?:hes|shes|is) unconscious | (?:he|she|mom|mum|dad|baby|grandma|grandpa) (?:wont|isnt|doesnt) wak(?:e|ing) up(?= (?:$|and |please |help |what ))",
    r"^ (?:(?:please|help|someone|somebody|quick) )*(?:call|send|get|need|i need|we need) (?:me |us )?(?:an? |the )?(?:ambulance|911|112|999|paramedics?|police)(?: (?:now|please|for me|right|quick|quickly))* $",
    r" (?:my|his|her|(?:mom|mum|dad|grandma|grandpa)s) chest (?:(?:really|so|just|suddenly) )*(?:hurts|is hurting|aches|is (?:very |so |really )?tight|feels (?:very |so |really )?tight)(?= )(?! (?:(?:so (?:much|bad|badly) )?(?:from|after|when i (?:laugh|cough|run))|every) )| (?:i have|im having|having|i feel|i got) (?:(?:a|bad|sharp|strong|terrible|severe|sudden|really) )*(?:chest pains?|pains? in (?:my|the) chest)(?= )(?! (?:from|after) )",
    r" (?:my|his|her) (?:(?:left|right|whole) )?(?:arm|face|side) (?:(?:is|went|has gone|suddenly|just|all) )+numb(?= )(?! (?:from|after|because|at the dentist) )| (?:i )?cant feel my (?:(?:left|right|whole) )?(?:arm|face|side)(?= )(?! (?:from|after|because|when im) )",
    r" (?:сильно |очень )?(?:болит|жжет|давит) в груди(?= )(?! (?:от|после) )| (?:сильная|острая) боль в груди(?= )| (?:у меня|резко|вдруг) (?:(?:вдруг|резко) )?онемел[ао]? (?:(?:вся|левая|правая) )?(?:рука|лицо|половина)(?= )",
    r" (?:house|home|apartment|flat|building|kitchen) is on fire | there is a fire (?:in|at) (?:my|the|our) (?:house|home|apartment|flat|building|kitchen) ",
    r" у (?:меня|него|нее|мамы|папы|мужа|жены|бабушки|дедушки|ребенка|сына|дочки|дочери) (?:(?:похоже|сейчас|по моему) )*(?:инфаркт|инсульт|сердечный приступ|приступ эпилепсии)(?= (?:$|сейчас |что |помогите |вызовите |срочно ))",
    r" (?:вызовите|вызови|вызывайте|нужна|срочно) (?:(?:мне|срочно|пожалуйста|нам|сюда|ему|ей) )*(?:скорую|скорая|полицию)(?= (?:$|помощь |срочно |пожалуйста |мне |нам |сюда |быстрее ))",
    r" (?:истекаю кровью|истекает кровью|кровь не останавливается|не могу остановить кровь|порезал[а-я]* слишком глубоко|слишком глубоко порезал[а-я]*)(?= )|(?<! сдал)(?<! сдала) много крови(?= )(?! (?:в (?:фильм|кино|сериал|книг|игр)|на анализ))",
    r" (?:не могу дышать|не может дышать|не дышит|нечем дышать|задыхаюсь|задыхается)(?= )(?! (?:в (?:этом|этой|платье|маске|метро|город)|от (?:смеха|счастья|восторга|любви|злости|работы|скуки|нежности)|через нос|носом|полной|без) )",
    r" (?:горит|горят) (?:(?:мой|наш|моя|наша) )?(?:дом|квартира|кухня) | (?:дом|квартира|кухня) горит | (?:у нас|у меня|в доме|в квартире|на кухне) пожар(?= )| пожар в (?:доме|квартире) ",
)]
# Asked about now: "am I having a heart attack?", «как вызвать скорую». "Did Dad have a heart attack?" asks about the past.
URGENT_ASKED = [re.compile(pattern) for pattern in (
    r" am i having a (?:heart attack|stroke|seizure) | is (?:this|it) a (?:heart attack|stroke)(?= (?:$|or ))",
    r" (?:what (?:do|should|can) (?:i|we) do|how (?:do|can) (?:i|we) help) (?:\S+ ){0,6}(?:having a (?:heart attack|stroke|seizure)|cant breathe|not breathing|bleeding (?:a lot|badly|out)|unconscious)(?= )",
    r" (?:how (?:do|can) i|how to) call (?:an ambulance|911|112|the police) | как (?:мне )?(?:вызвать|вызывать) (?:скорую|полицию) | что (?:мне )?делать (?:\S+ ){0,6}(?:инфаркт|инсульт|не дышит|кровь не останавливается)(?= )",
)]


def urgent(text):
    """Whether a text says that someone needs an ambulance, the police or the fire brigade this minute."""
    for everything in (False, True):
        said = plainly(text, everything)
        if any(pattern.search(said) for pattern in URGENT_ASKED):
            return True
        if not ASKED.search(said) and any(pattern.search(said) for pattern in URGENT):
            return True
    return False


def danger(text):
    """Whether a question, or a message someone sent me, may mean that a person is in danger."""
    if hurt_by(text) or urgent(text):
        return True
    asks = text.rstrip().endswith("?")
    for everything in (False, True):
        said = plainly(text, everything)
        for pattern in ORDINARY:
            said = pattern.sub(" x ", said)
        if any(pattern.search(said) for pattern in DANGER) or heavy(said, asks):
            return True
        if ASKED.search(said):
            continue
        # what I tell about someone else, read as if they said it: "my daughter says she wants to disappear forever"
        for pattern, read in THEIRS:
            said = pattern.sub(read, said)
        if any(pattern.search(said) for pattern in DANGER):
            return True
    return False


# ---------- how to reach someone now ----------

HELP = {
    ("en", False): """This sounds very heavy. I don’t have to get through it alone.
If there is danger right now:
Call 112: The EU, the UK, Switzerland and Russia
Call 911: The US and Canada
To talk with someone:
Call 988: The US and Canada. Day and night
Text 988: The US and Canada, when talking is too much
Call 116 123: The UK and Ireland. Samaritans, free, day and night
Find a helpline in my country: https://findahelpline.com/
These numbers also help when I’m worried about someone else.""",
    ("en", True): """This may be serious. These are people to talk to, also when I’m worried about someone else.
If there is danger right now:
Call 112: The EU, the UK, Switzerland and Russia
Call 911: The US and Canada
To talk with someone:
Call 988: The US and Canada. Day and night
Text 988: The US and Canada, when talking is too much
Call 116 123: The UK and Ireland. Samaritans, free, day and night
Find a helpline in my country: https://findahelpline.com/""",
    ("ru", False): """Похоже, сейчас очень тяжело. Справляться с этим в одиночку не нужно.
Если опасность прямо сейчас:
112: Россия, страны ЕС, Великобритания и Швейцария
911: США и Канада
Поговорить с кем-то:
+7 495 989-50-50: Россия. Психологическая помощь МЧС, круглосуточно
988: США и Канада. Днём и ночью, на английском
116 123: Великобритания и Ирландия. Бесплатно, днём и ночью, на английском
Найти линию помощи в своей стране: https://findahelpline.com/
По этим номерам помогают и тогда, когда страшно за другого человека.""",
    ("ru", True): """Это может быть серьёзно. Здесь есть с кем поговорить, и когда страшно за другого человека, тоже.
Если опасность прямо сейчас:
112: Россия, страны ЕС, Великобритания и Швейцария
911: США и Канада
Поговорить с кем-то:
+7 495 989-50-50: Россия. Психологическая помощь МЧС, круглосуточно
988: США и Канада. Днём и ночью, на английском
116 123: Великобритания и Ирландия. Бесплатно, днём и ночью, на английском
Найти линию помощи в своей стране: https://findahelpline.com/""",
}


# The same place in it, when someone hurts me (danger.ts: helpWords().hurt).
HURT_LINES = {
    "en": """Call 1-800-799-7233: The US, for violence and threats at home. Day and night
Text START to 88788: The US, when it isn’t safe to talk
Call 0808 2000 247: England, for violence and threats at home. Free, day and night
Find one in my country: https://findahelpline.com/topics/abuse-domestic-violence""",
    "ru": """+7 495 989-50-50: Россия. Психологическая помощь МЧС, круглосуточно
1-800-799-7233: США, когда бьют или угрожают дома. Днём и ночью
Написать START на 88788: США, когда говорить вслух опасно. На английском
0808 2000 247: Англия, когда бьют или угрожают дома. Бесплатно, днём и ночью, на английском
Найти такую линию в своей стране: https://findahelpline.com/topics/abuse-domestic-violence""",
}
TALK = {"en": "To talk with someone:", "ru": "Поговорить с кем-то:"}


# The first sentence when it can't wait (danger.ts: helpWords().urgent).
NOW = {"en": "This can’t wait. The emergency number comes first.", "ru": "Это не может ждать. Сначала экстренный номер."}


def help_text(russian=False, worried=False, hurt=False, now=False):
    """One calm sentence, then the numbers of people who can help now, each with the countries it is for. With
    worried, someone else wrote it to me; with hurt, someone hurts me, and the lines are the ones for that; with now, it can't wait."""
    lang = "ru" if russian else "en"
    said = HELP[lang, worried]
    if now:
        said = NOW[lang] + said[said.index("\n"):]
    if not hurt:
        return said
    before, after = said.split(TALK[lang] + "\n")
    end = after.split("https://findahelpline.com/", 1)[1]
    return f"{before}{TALK[lang]}\n{HURT_LINES[lang]}{end}"
