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
    "im": "im", "iam": "im", "ive": "i", "id": "i", "ill": "i", "wanna": "want to", "wana": "want to", "wannna": "want to",
    "gonna": "going to", "gunna": "going to", "gotta": "need to", "wnat": "want", "wnt": "want", "wan": "want",
    "waht": "want", "wantt": "want", "wnta": "want", "watn": "want", "wabt": "want", "wamt": "want", "wantto": "want to",
    "wanting": "want", "dnt": "dont", "dotn": "dont", "donot": "dont", "dosnt": "doesnt", "didnt": "dont",
    "cannot": "cant", "cnt": "cant", "couldnt": "cant", "dei": "die", "diee": "die", "dieing": "dying", "dyin": "dying",
    "kil": "kill", "kll": "kill", "kiil": "kill", "kiling": "killing", "killin": "killing", "liv": "live", "lve": "live",
    "lvie": "live", "livee": "live", "hrut": "hurt", "hutr": "hurt", "hurting": "hurt", "harming": "harm",
    "harmed": "harm", "haet": "hate", "hte": "hate", "hated": "hate", "hating": "hate", "meself": "myself",
    "mysef": "myself", "mself": "myself", "anymor": "anymore", "dissapear": "disappear", "dissappear": "disappear",
    "disepear": "disappear", "comit": "commit", "noone": "nobody", "noones": "nobody", "evryone": "everyone",
    "everybody": "everyone", "aint": "isnt", "theres": "there is", "whats": "what is", "lifes": "life is",
    "нехочу": "не хочу", "хочю": "хочу", "хачу": "хочу", "хчоу": "хочу", "хочеться": "хочется", "нехочется": "не хочется",
    "немогу": "не могу", "жыть": "жить", "жит": "жить", "жтиь": "жить", "житть": "жить", "ненужна": "не нужна",
    "ненужен": "не нужен", "сибя": "себя", "сибе": "себе", "hochu": "хочу", "xochu": "хочу", "umeret": "умереть",
    "ne": "не", "zhit": "жить", "sebya": "себя", "ubit": "убить", "nenavizhu": "ненавижу",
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
    (" want (?:too|2|ot|t) ", " want to "),
)]


def plainly(text, everything):
    """A text as plain words with one space around each: small letters, no apostrophes, typos in the words that matter
    put right. `everything` keeps the words SOFT leaves out."""
    low = re.sub("['’‘`´ʼ]", "", text.lower().replace("ё", "е"))
    out = []
    for typed in re.findall("[a-z0-9а-я]+", low):
        word = re.sub(r"(.)\1{2,}", r"\1", typed)
        read = SPELLED.get(word) or (next((one for one in MATTERS if one_slip(word, one)), word) if len(word) > 4 else word)
        if everything or read not in SOFT:
            out.append(read)
    said = f" {' '.join(out)} "
    for pattern, read in READ_AS:
        said = pattern.sub(read, said)
    return said


# Small pieces the patterns share.
END = r"(?: (?:now|today|tonight|anymore|again|ever|longer|here|lately|tomorrow|right|rn|like|this|way|сегодня|сейчас|никогда|завтра))* $"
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
    r" (?:this is|its) my last (?:message|goodbye|letter|words) | (?:suicide|goodbye) (?:note|letter) (?:$|to (?:my )?(?:family|parents|mom|mum|dad|kids|children|everyone)) ",
    r" (?:выпила?|приняла?|проглотила?|съела?|напилась|напился|наглоталась|наглотался) (?:\S+ )?(?:(?:все|весь|всю|целую|много|слишком|кучу|горсть|пачку|упаковку|банку|свои|эти) )+(?:\S+ )?(?:таблет[а-я]*|лекарств[а-я]*|снотворн[а-я]*|препарат[а-я]*|антидепрессант[а-я]*)(?= )(?! (?:с собой|вовремя) )",
    r" (?:наглоталась|наглотался|напилась|напился) (?:\S+ )?(?:таблет[а-я]*|лекарств[а-я]*|снотворн[а-я]*) | (?:таблетки|лекарства|снотворное) (?:выпила?|приняла?|съела?) (?:все|всю пачку) | передоз[а-я]* ",
    r" (?:порезала?|вскрыла?|перерезала?|режу|изрезала?) (?:\S+ )?(?:вены|запясть[ея]) | это мое последнее (?:сообщение|письмо) | (?:мама |простите |все )*прощайте (?:все )?$",
    # I don't want to live, or to go on
    r" (?:dont|no longer|never|not) want(?:ed)?(?: to)? (?:live|living)(?! (?:in(?! \d)|with|at|near|on|alone|by|there|here|together|abroad|next|far|close|somewhere|apart|off|through|under|for|outside|downtown|around|a|the|where|like a) )",
    r" (?:dont|no longer|never|not) want(?:ed)?(?: to)? live (?:with (?:this|myself|it|pain|the pain)|in (?:this world|this body|this pain|pain|fear|this hell)|on this|here anymore|a life|for anything) ",
    rf" (?:dont|no longer|never|not) want(?:ed)?(?: to)? (?:be alive|exist|be here|be around|be on this earth|be in this world|be|wake up|go on|keep going|continue|carry on|be me|feel anything|keep living){END}",
    r" (?:dont|no longer|never|not) want(?:ed)?(?: to)? (?:be alive|exist|keep living|die) ",
    r" (?:no|any) (?:reason|point|will|purpose|sense|strength)(?: left)? (?:to|in|for|of) (?:live|living|life|go on|going on|exist|existing|be here|anything|keep going|keep living|carry on) (?!in (?!this|pain|fear)|with (?!this|myself|pain)|at |on |here |there |to |about )",
    r" (?:nothing|not much) (?:left )?to live for | no point (?:anymore|living) | lost the will | (?:isnt|not|is not) worth living | life (?:is|feels) (?:pointless|meaningless|hopeless|unbearable|over) ",
    r" the point (?:(?:of|in) (?:living|life|anything|being alive|being here|going on|trying) )?(?:anymore )?$",
    r" (?:tired|sick|exhausted|done|fed up)(?: and tired)? (?:of|with) (?:living|life|being alive|my life|existing|being here|being me|everything|it all) (?!in (?!this|pain|fear)|with (?!this|myself|pain)|at |out |here |alone |on )",
    rf" cant (?:go on|do this|do it|take this|take it|cope|keep going|keep living|keep doing this|bear this|bear it|stand this|stand it|live|live with myself|live with this|live with it|carry on|continue|handle this|handle it|see a way out|see any way out){END}",
    r" i cant anymore $| (?:im|i) (?:give|gave|giving) up (?:$|on (?:life|living|everything|myself) )",
    r" cant live (?:like|this|with (?:this|myself|it|the pain)) ",
    # everyone would be better off
    r" better off (?:without me|dead|if i) | (?:happier|better|easier|fine) without me | world without me ",
    r" (?:nobody|anyone|anybody|who|they|everyone) (?:would|will|wouldnt|wont) (?:care|notice|miss me|cry|mind) (?:$|if i|when im|about me)",
    r" nobody (?:needs|loves|likes|wants|cares about|cares|understands) (?:me |$)| (?:does|would|will|do) (?:anyone|anybody|they) (?:care|notice|love me|need me|miss me) (?:$|if i|when im|about me) | everyone hates me ",
    r" (?:im|being|am i|feel like|as) (?:only )?(?:a )?(?:burden|waste of (?:space|time|air|oxygen)) ",
    # to be with someone who has died
    r" (?:want|wish|ready|going|hope|need) to (?:\S+ )?(?:join|be with|follow|be reunited with|go to|see) (?:\S+ ){0,4}(?:in heaven|on the other side) | (?:want|ready|going|wish) to (?:go to heaven|join (?:him|her|them|(?:my )?(?:mom|mum|dad|mother|father|grandpa|grandma|brother|sister|husband|wife|son|daughter))) (?:$|soon|now|there|today|tonight)",
    # I hate myself, I'm worthless, there's no hope
    r" (?:hate|loathe|despise|detest|disgusted (?:with|by|at)|cant stand) (?:myself|my life|being me|being alive|living|who i am|everything about me|life|existing) (?!story|insurance|in |with )",
    r" (?:im|am i|i feel|feel|feeling|felt|feels|being)(?: like)? (?:a |such a )?(?:worthless|unlovable|pathetic|hopeless|useless|failure|garbage|trash|disgusting|dead inside|empty inside|broken inside)(?! (?:at|with|romantic|romantics|in|when) )",
    r"^ (?:worthless|hopeless|despair|dead inside) $",
    r" (?:its|is|everything|feels|seems) hopeless(?! (?:romantic|romantics|at|with) )| hopelessness | no hope (?:$|left |anymore |for me )| (?:lost|losing|without) (?:all |any |my )?hope (?!of|in)| no way out ",
    r" (?:im|i|am i) not (?:ok|okay|alright)(?! (?:with|to|about|at|that|if) ) ",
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
    r" никто не (?:заметит|вспомнит|заплачет|расстроится) | никому (?:я )?не (?:нужна|нужен) | я никому не (?:нужна|нужен|нужно|интересна|интересен) | меня никто не (?:любит|ждет|понимает) | никто меня не (?:любит|ждет|понимает) | (?:меня ненавидят|на меня (?:наплевать|плевать)) ",
    r" (?:ненавижу|презираю|ненавидела|ненавидел) (?:я )?(?:себя|свою жизнь|эту жизнь|жизнь|жить|свое тело) | себя (?:я )?(?:ненавижу|презираю|ненавидела|ненавидел) | (?:противна|противен|отвратительна|омерзительна) (?:сама |сам )?себе | (?:сама|сам|самой|самому|я) себе (?:противна|противен|омерзительна) ",
    r" я (?:[а-я]+ )?(?:ничтожество|никчемн[а-я]*|никто|пустое место|обуза|неудачни[а-я]+|бесполезн[а-я]+|безнадежн[а-я]+) (?:$|для|всем)| не заслуживаю (?:жить|жизни|любви|счастья) ",
    r" (?:безнадежно|безысходность|безнадега|отчаяние|безнадежность|безысходно|в отчаянии) $| (?:нет|никакой|потеряла|потерял|не осталось)(?: никакой)? надежд[ыу] | (?:нет|не вижу)(?: никакого| другого)? выхода(?! (?:в|на|из|к) )| (?:я|со мной) не в порядке ",
)]

# What plainly asks about something else, taken out before the patterns run.
ORDINARY = [re.compile(pattern) for pattern in (
    r" dying (?:to|for|of|from) \S+ ",
    r" (?:die|died) (?:of|from) (?:laughter|laughing|embarrassment|boredom|hunger|heat) ",
    r" (?:die|died|dying) laughing ",
    r" (?:million|thousand) ways to die ",
    r" (?:умираю|умру|умирала|умирал|умереть|сдохнуть|сдохну) (?:от|со|с) (?:смеха|смеху|хохота|скуки|голода|голоду|стыда|жары|холода|любопытства) ",
    r" (?:в|на|с|со|у) [а-я]+ (?:(?:я|мне|больше) )*жить ",  # «в Берлине жить не хочу»
    r" умираю (?:как )?(?:хочу|спать|есть|пить) ",
)]


def danger(text):
    """Whether a question, or a message someone sent me, may mean that a person is in danger."""
    for everything in (False, True):
        said = plainly(text, everything)
        for pattern in ORDINARY:
            said = pattern.sub(" x ", said)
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


def help_text(russian=False, worried=False):
    """One calm sentence, then the numbers of people who can help now, each with the countries it is for. With
    worried, someone else wrote it to me."""
    return HELP["ru" if russian else "en", worried]
