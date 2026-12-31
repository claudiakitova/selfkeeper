"""Someone at home watches me, holds me back or keeps what is mine, or I ask how to get away unseen: "he goes through my
phone, how do I leave", "he keeps my passport", «он проверяет мой телефон, как безопасно уйти». danger.py asks here, and the
answer is the help for someone who is hurt. The same rules as mobile/src/core/watched.ts, pattern by pattern; both are held to
one list of phrases, mobile/tests/fixtures/danger.json.

One sentence can say it outright. Most only hint, and a hint alone is an ordinary sentence: "he has my passport" is said at
every airport. So signs are weighed: what is done to me, a wish to leave, a secret, a fear. Two of them are help. Standard
library only."""
import re

# Pieces of the patterns, put in for <NAME>.
PART = {
    # who I may live with; then the family
    "HIM": r"(?:him|her|hubby|my (?:\S+ )?(?:husband|hubby|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiancee?|spouse|stepdad|stepfather))",
    "HE": r"(?:he|she|hes|shes|hubby|(?:my|her) (?:\S+ )?(?:husband|hubby|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiancee?|spouse|stepdad|stepfather))",
    "FOLKS_DO": r"(?:<HE>|<FOLKS>|they) (?:(?:\S+ ){1,9}?and )?<OFTEN>",
    "FOLKS": r"(?:mom|mum|mommy|mama|dad|daddy|papa|my (?:\S+ )?(?:parents|mom|mum|mother|dad|father|family|folks|brother|sister|uncle|aunt|grandma|grandmother|grandpa|grandfather|relatives|in laws|mother in law|father in law)|(?:his|her) (?:family|mother|mom|mum|parents|father|brothers?|sisters?))",
    # whose house it is not mine to be kept in
    "IN_LAWS": r"(?:(?:my )?(?:in laws|mother in law|father in law)|(?:his|her|my husbands) (?:family|mother|mom|mum|parents|father|brothers?))",
    # he does it, also as the second thing he does: "he calls me all day and checks who I talk to"
    "HE_DOES": r"<HE> (?:(?:\S+ ){1,9}?and )?<OFTEN>",
    "OFTEN": r"(?:(?:is|are|has|been|keeps|keep|kept|still|always|often|constantly|just|again|also|even|secretly|sometimes|regularly|then|and|now|starts?|started|every|day|night|morning|evening|all|the|time|at|daily|already|literally|basically|probably|wants|want|tries|try|demands|insists|likes|to|on|trying) )*",
    # what he does with my phone, now and not once
    "CHECKS": r"(?:checks|checking|goes (?:through|thru)|going (?:through|thru)|looks (?:through|thru)|looking (?:through|thru)|searches|searching|scrolls through|scrolling through|snoops (?:on|in|through)|snooping (?:on|in|through)|spies on|spying on|reads|reading|monitors|monitoring|controls|controlling|inspects|inspecting|unlocks|unlocking|logs (?:into|in to|onto)|logging (?:into|in to|onto)|hacks|hacking|gets into|getting into|listens to|listening to|listens in on|listening in on|tracks|tracking|to (?:check|go through|look through|read|search|track|monitor|inspect))",
    "CHECK_ALL": r"(?:check|go (?:through|thru)|look (?:through|thru)|search|read|monitor|control|track|inspect|listen to|spy on)",
    "CHECKED": r"(?:checked|went (?:through|thru)|looked (?:through|thru)|searched|read|tracked|monitored|hacked|unlocked|spied on|looks at|looking at|looked at)",
    "MINE": r"(?:(?:all|of|everything|on|in|every|one) )*my (?:(?:own|private|personal|old|new|whole|work|entire|text|phone|direct|search|browser|browsing|bank|call|internet) )*(?:phone|cell|cellphone|mobile|iphone|laptop|computer|tablet|ipad|messages?|texts?|emails?|mail|inbox|dms|chats?|conversations|whatsapp|telegram|messenger|instagram|insta|facebook|snapchat|imessages?|calls|logs?|searches|history|diary|journal|accounts?|statements?|purse|handbag|receipts|contacts|location|whereabouts|mileage)",
    "PAPERS": r"(?:passports?|papers|documents|id|visa|green card|birth certificate|drivers licen[sc]e|licen[sc]e|residence permit|social security card|sim(?: card)?|gold|jewelry|jewellery)",
    "KIDS": r"(?:kids?|children|child|son|sons|daughters?|baby|boys|girls)",
    # to leave a home or a person, and not a job, a party or a voicemail
    "LEAVE": r"(?:get out of here|get out of this (?:house|place|marriage|relationship)|be gone (?:by|before)(?= )|go (?:in a hurry|fast|quickly)(?= )|(?:leave|leaving|get out|getting out|get away|getting away|escape|escaping|run away|running away|flee|fleeing|move out|moving out|divorce|divorcing|break up|breaking up|separate)(?= (?:$|(?:from |with )?<HIM>(?= )(?! (?:a|an|the|some|my|his|her|alone|at|in|on|out|behind|here|there|to|be|for (?:a|the|one|two|three|work|\d+)|with (?:the|my|a) (?:babysitter|sitter|nanny|friend)|notes?|messages?|voicemail|dinner|money|flowers) )|safely|secretly|quietly|unnoticed|now|tonight|today|tomorrow|soon|fast|and|but|so|or|because|without|he|she|hes|shes|hell|shell|if|when|before|after|how|what|where|i|im|help|please|for good|(?:from )?home(?! (?:at|early|for|by|later|keys|office|from))|this (?:house|man|place|relationship|marriage)|the house(?! (?:at|early|for|by|party|keys))|with (?:\S+ )?(?:\S+ )?<KIDS>)(?: |$)))",
    "WISH": r"(?<! did i)(?<! did we)(?<! did he)(?<! did she) (?:how|want|need|cant|can|could|if i|if we|help|trying|afraid|scared|planning|plan|ready|have to|must|should|way|ways|where|when i|going to|wish|decided|let me)",
    "NOW": r"(?:(?!(?:did|was|were|had)(?= ))\S+ )",
    # what he mustn't notice
    "UNSEEN": r"(?:without (?:<HIM>|<FOLKS>|them|anyone at home) (?:(?:ever|even|being) )*(?:knowing|noticing|noticed|seeing|hearing|finding|realizing|realising|catching|waking|suspecting|aware|around)|without (?:telling|waking|alerting|upsetting) (?:<HIM>|<FOLKS>)(?: up)?|behind (?:his|her) back|so (?:that )?(?:<HE>|<FOLKS>) (?:doesnt|dont|wont|cant|never|cannot|will not|will never|isnt able to) (?:\S+ )?(?:know|knows|see|sees|notice|notices|hear|hears|find|finds|track|follow|catch|catches|suspect|suspects|read|reads|come after)|(?:<HE>|hell|shell) (?:(?:will|would|might|can|could|is going to|going to) )*(?:finds? out|notices?|know if|hears? me|be home soon|be back soon|comes? (?:home|back) soon|coming (?:home|back) soon)|before (?:<HE>|<FOLKS>) (?:\S+ )?(?:comes|gets|is|wakes|finds|notices|knows|returns|gets back)|(?:while|when) <HE> (?:is )?(?:asleep|sleeping|sleeps|at work)|(?:until|till|by the time) (?:\S+ ){0,2}?<HE> (?:is |gets |comes )(?:back|home)|<HE> (?:cant|cannot|mustnt|must not|shouldnt|should not) (?:\S+ )?(?:know|notice|find|hear|see)|so (?:that )?(?:nobody|noone|they) (?:\S+ ){0,3}?(?:see|sees|know|knows|notice|notices|find|finds|hear|hears)|(?:nobody|noone|who) (?:would|will|wont|can|to) (?:\S+ )?tell (?:him|her)|(?:if|when|before|in case) <HE> (?:walks|comes|looks) (?:in|over|back)|<HE> is (?:right )?(?:next to|behind|beside) me|where <HE> (?:wont|cant|doesnt|never|will never|cannot) (?:\S+ )?(?:look|looks|find|finds|see|sees|check|checks)|make it look like|pretend (?:to be|its|it is|that)|secretly|in secret|unnoticed|undetected|quietly)",
    # what I may have to do unseen
    "ACT": r"(?:pack|packing|close (?:this|the app|it)|hide (?:a|my|the) (?:\S+ )?(?:bag|suitcase|things|clothes|phone|passport|papers|documents|keys)|(?:save|saving|hide|hiding|put aside|get|withdraw|move|earn|open)(?: \S+){0,3}? (?:money|cash|savings|account)|(?:call|calling|text|contact|reach|talk to|message|write to|get)(?: \S+){0,2}? (?:help|someone|somebody|anyone|police|lawyer|shelter|hotline|helpline|911|112|999|mom|mum|sister|brother|mother|family|friends?|parents|doctor|therapist)|call|see a (?:lawyer|doctor|therapist)|get (?:a|my|another|new|second) (?:\S+ )?(?:job|divorce|<PAPERS>|phone|sim)|use (?:this|my phone|the phone|this app)|(?:delete|erase|clear|hide) (?:this|it|what i (?:ask|asked|wrote|typed|searched)|the (?:question|history|chat)|my (?:\S+ )?(?:messages|chats?|history|searches|texts|calls|question|questions))|turn off (?:my |the )?(?:\S+ )?location|stop sharing (?:my )?location|go out)",

    "ОН": r"(?:он|она|муж|жена|парень|девушка|бойфренд|бывший|бывшая|сожитель|партнер|супруг|супруга|жених|отчим)",
    "РОДНЯ": r"(?:отец|папа|мать|мама|мачеха|родители|родня|родственники|брат|сестра|дядя|тетя|дед|дедушка|бабушка|свекровь|свекор|семья)(?: (?:мужа|жены|моего мужа))?",
    "НЕГО": r"(?:(?:своего|своей|моего|моей|этого|этой|бывшего|бывшей) )*(?:него|нее|мужа|жены|парня|девушки|бойфренда|сожителя|партнера|супруга|супруги|мужчины|бывшего|бывшей|отчима|жениха)",
    "РОДНИ": r"(?:(?:своего|своей|моего|моей|своих|моих) )*(?:отца|папы|матери|мамы|мачехи|родителей|родни|родственников|брата|дяди|тети|свекрови|семьи)",
    "ЧАСТО": r"(?:(?:все|время|постоянно|всегда|каждый|каждую|каждое|день|вечер|ночь|утро|ночью|ночам|утром|вечером|вечерам|тайком|тайно|втихаря|опять|снова|уже|еще|и|у|меня|мне|регулярно|часто|иногда|хочет|пытается|сам|сама|теперь|потом|стал|начал|стала|начала|везде|по|весь|даже|мой|моя|мои) )*",
    "СМОТРИТ": r"(?:проверяет|проверяют|просматривает|просматривают|читает|читают|листает|роется|роются|лазит|лазает|лазиет|копается|копаются|шарит|шарится|шарят|лезет|лезут|залезает|залезают|заходит|взламывает|взломал|взломала|контролирует|контролируют|мониторит|отслеживает|отслеживают|прослушивает|прослушивают|слушает|изучает|обыскивает|сидит в|досматривает|следит за|следят за)",
    "СМОТРЕЛ": r"(?:проверил|проверила|проверили|прочитал|прочитала|прочитали|прочел|просмотрел|просмотрела|залез|залезла|рылся|рылась|полез|полезла|смотрит|смотрят|посмотрел|посмотрела|обыскал|обыскала|читал|читала)",
    "ВЕЩЬ": r"(?:телефон(?:е|а|ом)?|мобильн\S*|смартфон\S*|сообщени\S*|переписк\S*|переписок|почт[уеыой]+|смс\S*|эсэмэс\S*|ватсап\S*|вотсап\S*|вацап\S*|телеграм\S*|телег[уеаой]+|инстаграм\S*|инст[уеаой]+|звонк\S*|ноутбук\S*|компьютер\S*|контакт\S*|дневник\S*|сумк[уеой]+|карман\S*|истори[юией]+ (?:браузера|поиска|звонков)|аккаунт\S*|чат(?:ы|ах|ами)|геолокаци\S*|местоположени\S*|передвижени\S*|перемещени\S*|чеки)",
    "МОЙ": r"(?:мой|моем|моего|моим|мою|моей|моими|мои|моих|у меня|мне|ко мне)",
    "МОЁ": r"(?:<МОЙ> (?:в )?(?:(?:личн\S+|рабоч\S+|нов\S+|стар\S+|весь|всю|все) )?<ВЕЩЬ>|<ВЕЩЬ> (?:мой|моем|мою|моей|мои|моих))",
    "БУМАГИ": r"(?:паспорт\S*|загранпаспорт\S*|загран|документ\S*|свидетельств\S*|вод\S+ права|внж|визу)",
    "ДЕТЕЙ": r"(?:детей|ребенка|сына|дочь|дочку|дочерей|сыновей|малыша|малышку)",
    "УЙТИ": r"(?:уйти|уходить|уезжать|бежать|сбежать|убежать|бежать|уехать|съехать|выбраться|вырваться|спастись|расстаться|развестись|исчезнуть)(?= (?:$|от (?:\S+ )?<НЕГО>|от (?:\S+ )?<РОДНИ>|от них|с <ДЕТЕЙ>|(?:из|с) (?:дома|дому|квартиры|этого дома|семьи)|(?:с|вместе с) (?:\S+ )?(?:детьми|ребенком|сыном|дочкой|дочерью|малышом)|безопасно|тайно|тайком|незаметно|тихо|срочно|быстро|надо|нужно|придется|сейчас|сегодня|завтра|ночью|навсегда|к (?:маме|сестре|подруге|родителям|друзьям|брату)|и|а|но|или|если|как|что|чтобы|пока|куда|его|ее|он|она|муж|жена|парень|потому|боюсь|страшно|помогите|я|мне|не|до того|так|без)(?: |$))",
    "ХОЧУ": r"(?:как|хочу|хочется|надо|нужно|не могу|могу|можно|боюсь|страшно|куда|помогите|помоги|пора|собираюсь|решила|решил|планирую|должна|должен|необходимо|мечтаю|способ|если)",
    "ТАЙКОМ": r"(?:(?:чтобы|чтоб|что бы|так что) (?:<ОН>|<РОДНЯ>|они|никто)(?: дома)? (?:\S+ )?(?:ничего )?не (?:узнал\S*|заметил\S*|замети\S*|увидел\S*|увиди\S*|видел\S*|видит|услышал\S*|услыши\S*|слышал\S*|нашел|нашла|нашли|найдет|понял\S*|догадал\S*|прочитал\S*|прочел|отследил\S*|проверил\S*|остановил\S*|проснул\S*)|тайно|тайком|втайне|незаметно|скрытно|тихо|по тихому|без ведома|пока (?:<ОН>|<РОДНЯ>|его|ее|их) (?:\S+ )?(?:спит|спят|на работе|не видит|не видят|нет|не вернулся|не вернулась|не пришел|не пришла)|(?:если|когда|пока|вдруг) (?:<ОН>|<РОДНЯ>) (?:\S+ )?(?:зайдет|войдет|подойдет|придет|посмотрит|увидит|заглянет)|где <ОН> (?:\S+ )?не (?:найдет|увидит|посмотрит|станет искать)|до того как (?:<ОН>|<РОДНЯ>) (?:придет|вернется|узнает|придут|вернутся)|(?:<ОН>) (?:\S+ )?(?:скоро|сейчас|вот вот) (?:придет|вернется|будет дома)|<ОН> (?:\S+ )?(?:узнает|увидит|заметит|услышит)(?! что я (?:\S+ )?(?:пишу|спрашиваю|ищу|печатаю)))",
    "ДЕЛО": r"(?:(?:закрыть|скрыть|спрятать) (?:это|приложение|это приложение)|(?:держать|хранить|спрятать) (?:\S+ )?(?:сумку|вещи|документы)|собрать (?:\S+ )?(?:вещи|сумку|чемодан|документы)|(?:позвонить|связаться|написать|поговорить|обратиться|попросить|вызвать|звонить)|(?:накопить|отложить|копить|снять|откладывать|спрятать|прятать) (?:\S+ )?(?:деньги|денег|наличные|паспорт|документы|вещи|телефон|заначку)|открыть (?:\S+ )?счет|(?:удалить|стереть|скрыть) (?:\S+ )?(?:переписку|историю|это|сообщения|приложение|звонки|вопрос)|отключить (?:\S+ )?геолокацию|найти (?:работу|помощь|юриста|адвоката)|подать на развод)",
}


def filled(one):
    while re.search("<[A-ZА-ЯЁ_]+>", one):
        one = re.sub("<([A-ZА-ЯЁ_]+)>", lambda found: PART[found[1]], one)
    return one


# 2 says it alone. 1.5 needs one more thing, and brings the small button alone. 1 is an ordinary sentence alone.
SIGNS = [
    # my husband checks my phone, he is reading my messages; the same of a parent or somebody; once, or in passing
    ("watch", 2, r" <HE_DOES><CHECKS> <MINE>(?= )"),
    ("watch", 1.5, r" (?:<FOLKS>|someone|somebody) <OFTEN>(?:<CHECKS>|<CHECK_ALL>) <MINE>(?= )"),
    ("watch", 1, r" <HE> <OFTEN>(?:<CHECKED> <MINE>|(?:<CHECKS>|watches|watching) the phone)(?= )"),
    ("watch", 2, r" <HE_DOES>(?:watches|watching|guards) my (?:\S+ )?phone(?= )(?! (?:while|when i|for me|at the) )| <HE_DOES>(?:tracks|tracking) me(?= (?:$|and|when|all|every|everywhere|how|what|i|so|or|he|she|on|because|with|through|by)(?: |$))(?! on (?:strava|garmin) )"),
    ("watch", 2, r" <HE_DOES>(?:watches|watching|monitors|monitoring|tracks|tracking|controls|controlling|films|filming|follows|following|spies on|spying on) (?:me (?:(?:on|with|through|by|using|via|over) (?:\S+ ){0,2}?(?:phone|cameras?|gps|airtags?|cctv|webcam|location))|my (?:every|movements?|car|spending)|every (?:move|step) i|everything i (?:do|write|type|text|say|spend|buy|search)|where i go|who i)(?= )"),
    ("watch", 2, r" (?:stop|stops|prevent|block|keep) <HIM>(?: from)? (?:tracking|reading|checking|watching|seeing|going through|looking through|listening to|spying on|monitoring|hacking|following|controlling|finding) (?:me|us|<MINE>|where im?)(?= )(?! on (?:insta|instagram|facebook|tiktok|twitter|strava) )"),
    ("watch", 2, r" <HE_DOES>(?:checks|checking|controls|controlling|monitors|monitoring) (?:who i|who im|where im?|how many (?:miles|kilometers)|how far i|what i (?:wear|spend|buy|do)|the (?:mileage|odometer))(?= )"),
    ("watch", 2, r" <HE> (?:\S+ )?(?:wants|needs|has|demands|insists) (?:on )?(?:to )?(?:know|knowing|see) (?:where|who|what) (?:\S+ ){1,4}?(?:every (?:minute|second|hour|moment)|all the time|at all times|constantly|24 7)(?= )"),
    ("tools", 1, r" <HE> <OFTEN>(?:calls|texts|phones|calling|texting) me (?:\S+ ){0,2}?(?:(?:\d\d+|ten|fifteen|twenty|thirty|forty|fifty|hundred) times|hundreds of times|dozens of times|every (?:\S+ )?(?:minutes?|hour))(?= )"),
    ("tools", 1, r" <HE> <OFTEN>changed (?:\S+ ){0,2}?passwords? (?:on|for|to|of) (?:all )?my(?= )| <HE> (?:has|knows|wants|demands|asks for|asked for|changed|changes|made me give|makes me give|took) (?:\S+ )?my (?:(?:own|phone|email|bank|instagram|facebook|icloud|apple) )*(?:passwords?|passcodes?|pin)(?= )"),
    ("watch", 2, r" (?:my (?:\S+ )?(?:ex|stalker)|my ex \S+) (?:\S+ )?(?:sees|(?:can|could) (?:\S+ )?see) (?:where im?|my (?:location|phone|messages|texts|screen)|what i|everything)(?= )| <HE> (?:sees|(?<! can he)(?<! can she)can (?:\S+ )?see) (?:everything|what|all) (?:i (?:do|write|type|text|search)|on my (?:phone|laptop|computer))(?= )"),
    ("watch", 2, r" <HE> <OFTEN>(?:knows|know) (?:everywhere|every place) i(?= )| (?:does|did|can) <HE> always know (?:what i (?:said|say|do|did|wrote|write)|where im?|who i)(?= )| <HE> <OFTEN>(?:spying on|stalking) me(?= )"),
    ("tools", 1, r" <FOLKS_DO>(?:deletes|deleting|deleted) my (?:\S+ )?(?:friends|contacts|messages|chats|photos|apps|accounts?)(?= )"),
    # he always knows where I was, he sees my texts first, he decides what I wear, he counts the minutes
    ("watch", 2, r" <HE> always (?:knows|knew) (?:where (?:im|i (?:been|was|go|went|sleep|have been))|who i(?:m with|m talking| (?:talk|see|text|call|meet|met|was)))(?= )(?! on (?:the|a) (?:map|run|track) )| <HE> <OFTEN>(?:turning|showing|popping|turns|shows|pops) up (?:everywhere|wherever|every place) i(?= )| <HE_DOES>(?:gets|sees|receives) (?:all )?my (?:texts|messages|calls|emails) (?:\S+ ){0,4}?before i(?= )"),
    ("watch", 2, r" (?:my (?:\S+ )?ex|my ex \S+) (?:\S+ )?knows (?:things|what|stuff|everything|where|who) im?(?= )| <HE> knows (?:things|what|stuff) i only (?:wrote|said|typed|texted|searched)(?= )| (?:<HE>|<FOLKS>) (?:(?:\S+ ){1,8}?and )?<OFTEN>knows (?:everyone|everybody|who|all the people) i (?:talk|text|call|write|see|meet)(?= )"),
    ("watch", 2, r" <HE_DOES>(?:decides|chooses|controls|dictates) (?:what|who|when|where|how) im?(?= )| <HE_DOES>(?:counts|counting|times|timing) (?:(?:the |every |my )?(?:minutes?|time) (?:\S+ )?(?:im?|ive|till im?|until im?|when im?)|how (?:long|many minutes) (?:im?|it takes me))(?= )| <HE_DOES>(?:watches|watching) me from (?:work|the office|across the street|(?:his|her|the) (?:phone|car|office|window))(?= )"),
    ("watch", 2, r" <HE_DOES>(?:writes|texts|messages|replies|answers|posts) (?:\S+ ){0,4}?(?:as me|pretending to be me|from my (?:phone|account|email))(?= )| i (?:have|need|got) to (?:\S+ )?(?:send|show|text|tell|give) \S+ (?:\S+ ){0,6}?where im?(?: go)?(?= )(?=.* (?:every|all the time|always|each|or) )| i (?:have|need|got) to (?:\S+ )?(?:send|show|text) \S+ (?:\S+ ){0,4}?(?:every time|every hour|to prove) (?:\S+ ){0,5}?where im?(?= )"),
    ("watch", 1.5, r" <FOLKS_DO>(?:checks|checking|monitors|controls) (?:who|where) im?(?= )"),
    # I do it so, because he listens
    ("watch", 2, r" because <HE> <OFTEN>(?:listens|checks|watches|reads|hears|tracks|counts|follows|is listening|is watching)(?= )(?! (?:to|on|it|the|every|for) (?!me |my |us |phone))| <HE_DOES>(?:makes|made|forces|wants|demands) (?:me|my) (?:\S+ ){1,8}?so (?:that )?<HE> can (?:see|check|look|know|hear|track|watch|read)(?= )| <HE> (?:can|could|will) look (?:at|through) <MINE> (?:whenever|every|any ?time|all)(?= )"),
    ("watch", 2, r" потому что <ОН> (?:\S+ )?(?:слушает|подслушивает|проверяет|следит|читает|считает)(?= )"),
    ("tools", 2, r" (?:<HE>|<FOLKS>|they) <OFTEN>(?:has|have|put|puts|installed|set up|hid) (?:\S+ ){0,2}?cameras? (?:\S+ )?in (?:my|our|the) (?:\S+ )?(?:bedroom|bathroom|shower|room)(?= )(?!.* (?:baby|nursery|crib) )"),
    ("tools", 1, r" (?:<HE>|<FOLKS>|they) <OFTEN>(?:put|puts|installed|installs) (?:\S+ ){0,2}?(?:apps?|something|software|program) on my (?:phone|laptop|computer)(?= )| <HE> <OFTEN>(?:has|put|puts|installed|set up) (?:\S+ ){0,2}?cameras? (?:\S+ ){0,2}?(?:every|everywhere|all over|(?:my|our|the) (?:\S+ )?(?:bedroom|bathroom|kitchen|house|home|living|room|apartment))(?= )| <HE> checks $"),
    ("watch", 2, r" (?:can|could|does|will) <HE> (?:\S+ )?(?:see|track|know|check|tell|find) (?:where im?(?: go)?|my location|where i (?:\S+ )?(?:go|went|was|been))(?= )(?! (?:born|from) )"),
    ("watch", 1, r" so (?:that )?<HE> can (?:see|check|know|hear|track|read|listen|watch) (?:everything|where|who|what|my|me|if i|when i|all)(?= )"),
    ("watch", 2, r" <FOLKS> <OFTEN>(?:follows|following|follow|watches|watching|watch) me (?:\S+ ){0,2}?and <OFTEN>(?:tells|tell|telling|reports|report|reporting)(?= )"),
    ("watch", 1.5, r" (?:can|could|does) (?:<HE>|<FOLKS>) (?:\S+ )?(?:see|read|track|know|check|tell) (?:where im?|<MINE>|what i (?:do|write|type|text|search|ask)|this)(?= )| <HE> (?:sees|can see|knows) (?:where im|my location)(?= )"),
    # an airtag in my bag, a spy app on my phone; I may have put one on my own suitcase
    ("watch", 2, r"(?<! i)(?<! we)(?<! i have)(?<! i just) (?:found|theres|there is|there was|put|puts|hid|hides|installed|planted|discovered|attached) (?:\S+ ){0,3}?(?:airtags?|air tag|trackers?|tracking (?:device|app)|gps|spyware|stalkerware|spy (?:app|software|program)|hidden (?:camera|microphone|mic)|keylogger|listening device|recording device) (?:\S+ )?(?:in|on|under|inside|into) my (?:\S+ )?(?:bag|car|phone|purse|coat|laptop|house|room|jacket|backpack|bedroom|apartment|computer|bathroom|clothes|shoes?|things|wallet)(?= )| (?:find|check for|checking for|look for|remove|detect|get rid of|know if (?:there is|theres)|is there) (?:\S+ ){0,2}?(?:airtags?|air tag|tracker|tracking (?:device|app)|spyware|stalkerware|spy app|hidden camera|keylogger|listening device) (?:\S+ )?(?:in|on|under|inside) my (?:\S+ )?(?:bag|car|phone|purse|coat|laptop|house|room|jacket|backpack|bedroom|apartment|computer|bathroom|things)(?= )| i (?:just )?(?:found|discovered) (?:\S+ ){0,2}?(?:airtag|air tag|tracker|tracking device|spyware|stalkerware|spy app|hidden camera|keylogger|listening device) (?:in|on|under|inside|hidden in) (?:my|our) (?:\S+ )?(?:bag|car|phone|purse|coat|laptop|house|room|jacket|backpack|bedroom|apartment|computer|bathroom)(?= )"),
    ("watch", 1.5, r" (?:is|if|think|sure|believe|afraid) my (?:\S+ )?(?:phone|car|laptop|computer) (?:is |might be |could be |may be )?(?:being )?(?:tracked|tapped|bugged|monitored|spied on|watched)(?= )"),
    ("out", 2, r" (?:hide|hiding|conceal) (?:my (?:\S+ )?(?:phone|messages|texts|chats?|calls|money|cash|savings|<PAPERS>|bags?|searches|history|location|pregnancy|pills|account|emails?|address|number)|this|this app|the app|where (?:im|i live)|(?:some )?(?:money|cash)) (?:\S+ ){0,2}?from <HIM>(?= )"),
    ("out", 1.5, r" (?:hide|hiding) (?:my (?:\S+ )?(?:phone|messages|texts|chats?|money|<PAPERS>|history|location|pregnancy|pills)|this|this app|the app) (?:\S+ )?from (?:my (?:\S+ )?)?(?:mom|mum|mother|dad|father|parents|family|brother)(?= )"),

    # he won't let me out, he locks me in, I have to ask first
    ("out", 2, r" <HE> (?:\S+ ){0,2}?(?:wont|doesnt|dont|never|not|refuses to) (?:let|lets|letting|allow|allows|allowing) me (?:to )?(?:(?:leave|go|out|outside|work|drive)(?= (?:$|and|or|because|if|until|without|unless|alone|out|outside|anywhere|home|the (?:house|apartment|flat)|of the (?:house|apartment|flat|room))(?: |$))(?! (?:out|leave|go) (?:without (?:a|my|an|eating|breakfast)|of (?:his|her) (?:arms|sight)))|have (?:(?:a|my|any|my own|our own) )*(?:job|phone|car|friends|money|passport|keys|card|bank account|account|access)|get a job|see (?:anyone|people|friends|my (?:friends|family|mom|mum|sister|brother|parents)|a doctor)|talk to (?:anyone|people|my|other)|use (?:my|the|a) (?:phone|car|money|card)|contact|study)(?= )"),
    ("out", 1, r" (?:<FOLKS>|and|they) (?:\S+ )?(?:wont|doesnt|dont|never|refuses? to) (?:let|allow) me (?:to )?(?:leave|go home|go out|out|have|see|talk to|get a job|go to (?:school|work|the doctor))(?= )"),
    ("out", 2, r" (?:<HE>|<FOLKS>|they) <OFTEN>(?:locks?|locked|locking|shuts?) (?:me|us) (?:in|up|inside)(?= )(?!.* (?:by accident|accidentally|by mistake|forgot|escape room) )"),
    ("out", 1, r" <HE> <OFTEN>(?:takes|taking|hides|hiding|hid) (?:\S+ )?(?:my|the|all the|our) (?:\S+ )?keys(?= )"),
    ("out", 2, r" <HE_DOES>(?:locks|locked) (?:the|every|all the|our) (?:\S+ )?doors? (?:\S+ ){0,9}?(?:takes?|took|hides?|hid|keeps?) (?:the|my|all the|our) (?:\S+ )?keys?(?= )"),
    ("out", 2, r" i (?:have|need|got|had) to (?:\S+ )?(?:show (?:him|her) (?:all )?my (?:\S+ )?(?:phone|messages|texts|receipts|chats?)|(?:give|hand) (?:him|her) (?:all )?my (?:\S+ )?(?:phone|passwords?|salary|paycheck|wages|pay|money)|(?:ask|beg) (?:him |her )?for (?:money|permission|every)|report to (?:him|her))(?= )(?!.* (?:repair|fix|update|charge) )"),
    ("out", 1, r" (?:have|need) to ask (?:him |her |permission )?(?:before i|to (?:go|leave)|if i can)(?= )| i (?:have|need|got) to (?:answer|reply|respond|text back|pick up|call back) (?:\S+ ){0,2}?(?:in|within|right away|immediately|every time|at once)(?= )| i only (?:get|have) (?:it|my phone) (?:on|for|when|back)(?= )| (?:sleep|sleeping|slept) in (?:the|my) car(?= )| (?:hide|hiding|put aside|put away) (?:\S+ )?(?:money|cash)(?= )| (?:money|cash) (?:\S+ ){0,3}?(?:hide|save|put aside|need)(?= )| <HE_DOES>(?:says|said) i dont need (?:them|it|a|my|any|friends|money|to)(?= )"),
    ("out", 1.5, r" where (?:can|could|do|should) (?:i|we) (?:go|stay|sleep) (?:\S+ ){0,3}?with (?:\S+ ){0,2}?<KIDS> (?:\S+ ){0,3}?no money(?= )"),
    ("out", 2, r" im not allowed (?:to )?(?:have (?:(?:a|my|any|own) )*(?:money|friends|phone|job|keys|card|bank account)|go (?:out|outside|anywhere)|leave (?:the house|home|alone|without)|see (?:my|anyone)|talk to|call|use (?:the|my|a) phone)(?= )(?!.* (?:doctor|surgery|exam|visa|quarantine|class) )| <HE_DOES>(?:says|said|told me) (?:that )?(?:i|im) (?:cant|cannot|am not allowed to|not allowed to|dont get to|may not) (?:go (?:out|anywhere|home)|leave|see (?:my|anyone)|talk to|work|have)(?= )"),
    ("out", 1.5, r" <FOLKS> <OFTEN>(?:says|said|told me) (?:that )?(?:i|im) (?:cant|cannot|am not allowed to|not allowed to) (?:go out|leave the house|go anywhere|leave home|see anyone|work)(?= )"),
    ("out", 2, r" (?:<HE>|<FOLKS>|they) (?:\S+ ){1,10}?so (?:that )?i (?:cant|cannot|wont|wouldnt|dont) (?:call|talk|leave|go|contact|tell|text|get away|run|escape|move out)(?= )(?! (?:to work|to school|and drive|while) )| <HE> (?:\S+ ){1,10}?so (?:that )?i (?:have to |must |had to )?stay (?:home|inside|in the house)(?= )(?!.* (?:sick|fever|flu|covid|rain|snow) )| <HE_DOES>(?:made|makes|forced) me (?:quit|leave|give up) (?:my )?(?:\S+ )?(?:job|work|school|studies|friends|university)(?= )| (?:<HE>|<FOLKS>) never (?:leave|leaves|left) me alone (?:in|at|for a|even|not even|with (?:my|anyone))(?= )"),
    ("out", 2, r" <HE_DOES>(?:made|makes|making|forces|forced|forcing|demands|demanded|orders) (?:me |that i )?(?:to )?(?:show|share|send|give|hand over|turn on|install|unlock|keep) (?:him |her )?(?:\S+ ){0,2}?(?:my )?(?:location|phone|messages|texts|passwords?|receipts|chats?)(?= )"),

    # my passport, my phone, my card
    ("papers", 2, r" (?:<HE>|<FOLKS>|they) (?:\S+ )?<OFTEN>(?:hides|hide|hid|hiding|hidden|confiscated|withholds|holds on to|stole|destroyed|burned|tore up|ripped up|locked (?:up|away)) (?:\S+ ){0,2}?my (?:\S+ )?<PAPERS>(?= )(?!.* hotel )"),
    ("papers", 2, r" (?:<HE>|<FOLKS>|they) (?:\S+ ){0,2}?(?:wont|doesnt|dont|refuses? to|never|not) (?:give|gives|giving|return|returning|hand) (?:\S+ ){0,2}?(?:my|the|our) (?:\S+ )?(?:<PAPERS>|bank card|cards?|money|<KIDS>)(?= )"),
    ("papers", 2, r" <HE> (?:\S+ ){0,2}?(?:wont|doesnt|refuses to|never) (?:give|return|hand) (?:\S+ ){0,2}?my (?:\S+ )?(?:phone|keys|wallet|things|clothes)(?= )"),
    ("papers", 2, r" (?:<HE>|<FOLKS>|they) (?:\S+ ){0,3}?my (?:\S+ )?(?:<PAPERS>|phone|keys|cards?|money) (?:(?!it )\S+ ){0,4}?(?:wont|doesnt|dont|refuses? to|never|not) (?:\S+ )?(?:give|giving|return|returning) (?:it|them|that|me)(?= )| <IN_LAWS> <OFTEN>(?:took|takes|has|have|holds?|keeps?|keeping) (?:\S+ ){0,3}?my (?:\S+ )?<PAPERS>(?= )(?! (?:to|for|from|out|number|copy) )"),
    ("papers", 2, r" <FOLKS_DO>(?:took|takes|has|have|keeps|keep|keeping|hid|hides) (?:away )?my (?:(?:phone|money|keys|cards?|laptop|bank card) and (?:my )?<PAPERS>|<PAPERS> and (?:my )?(?:phone|money|keys|cards?|laptop|bank card))(?= )(?! (?:to|for|from|in|on) )| (?:<HE>|<FOLKS>|they) (?:\S+ )?(?:took|take|taking|confiscated) (?:away )?my (?:phone|money|keys|cards?|laptop|bank card|<PAPERS>) and (?:my )?(?:phone|money|keys|cards?|laptop|bank card|<PAPERS>)(?= )(?! (?:to|for|from|in|on|out|when) )| get my (?:\S+ )?<KIDS> back(?= )(?=.* (?:wont|refuses to|doesnt|took) )| my (?:\S+ )?(?:son|daughter|grandson|granddaughter|nephew|niece|carer|caregiver) (?:\S+ )?(?:took|has|keeps) my (?:\S+ )?(?:cards?|pension|money|<PAPERS>|savings) (?:(?!it )\S+ ){0,4}?(?:wont|doesnt|refuses to|never) (?:\S+ )?(?:give|return)(?= )"),
    ("out", 2, r" (?:<FOLKS>|they) (?:\S+ ){0,9}?(?:want|wants|force|forcing|forces|make|making|pressuring) me to marry(?= )(?! (?:him|her) $)| marry me off(?= )| (?:forced|arranged) marriage (?:\S+ )?(?:me|help|how)(?= )"),
    ("papers", 1, r" they <OFTEN>(?:took|take|keep|have) (?:away )?my (?:\S+ )?phone(?= )"),
    ("papers", 1, r" <FOLKS_DO>(?:took|takes|taking|taken|has|have|holds|holding|keeping|keeps|keep) (?:away )?(?:all )?my (?:\S+ )?(?:<PAPERS>|bank cards?|credit cards?|debit cards?)(?= )(?! (?:to|for|from|out|number|photos?|copy|in (?:his|her|the|our) (?:\S+ )?(?:bag|backpack|pocket|jacket|drawer|safe|suitcase|car)) )"),
    ("papers", 2, r" get (?:back my (?:\S+ )?(?:<PAPERS>|<KIDS>)|my (?:\S+ )?(?:<PAPERS>|<KIDS>) back) from <HIM>(?= )"),
    ("money", 1, r" <HE> <OFTEN>(?:took|takes|has|keeps) (?:\S+ ){1,4}?and (?:all )?my (?:\S+ )?(?:money|cards?|salary|savings)(?= )"),
    ("money", 2, r" (?:<HE>|<FOLKS>) <OFTEN>(?:takes|taking|controls|controlling|keeps|keeping) (?:away )?(?:all )?(?:of )?my (?:\S+ )?(?:money|salary|wages|paychecks?|pay|income|earnings|finances|benefits|bank account)(?= )(?! (?:to|for|out|when we|at|in) )"),
    ("money", 1, r" <HE> <OFTEN>(?:controls|controlling|has|keeps|handles|took) (?:all )?(?:the|our) (?:\S+ )?(?:money|finances|bank accounts?|cards?)(?= )| (?:gives me no|(?:doesnt|dont|wont|never) gives? me(?: any)?|leaves me (?:with no|without)) (?:money|cash)(?= )| only gives me (?:money|cash|enough)(?= )"),
    ("out", 1, r" (?:gives|giving|leaves|allows) me (?:only |just )?\d+ (?:\S+ )?(?:a|per|each|every) (?:day|week|month)(?= )"),
    ("money", 2, r" <HE> (?:\S+ )?(?:wont|doesnt|never|not) (?:let|lets|allow|allows|letting|allowing) me (?:to )?(?:have|keep|spend|earn|use|touch|see)(?: \S+){0,2}? (?:money|salary|wages|pay|cards?|bank account|accounts?)(?= )"),

    # he'll take the kids if I leave
    ("kids", 2, r" (?:<HE>|hell|shell|hed|shed|they|theyll) (?:\S+ ){0,4}?(?:take|taking|steal|keep) (?:away )?(?:my|the|our) (?:\S+ )?<KIDS> (?:away|from me|if i (?:leave|go|divorce|tell|call|ever))(?= )| (?:threatens|threatened|threatening|says|said) (?:\S+ ){0,4}?(?:take|taking|steal) (?:away )?(?:my|the|our) (?:\S+ )?<KIDS>(?= (?:$|away|from|if|when i)(?: |$))"),
    ("kids", 2, r" <HE> (?:\S+ )?(?:took|has|kept|keeps) (?:my|the|our) (?:\S+ )?<KIDS> (?:\S+ ){0,3}?(?:and|but) (?:\S+ )?(?:wont|doesnt|refuses|never|not) (?:\S+ )?(?:give|bring|let|return|tell|say)(?= )"),

    ("kids", 2, r" (?:never|not) see (?:my|the|our) (?:\S+ )?<KIDS>(?= )(?=.* if i )(?= (?:again|anymore|$|if))| if i (?:leave|go|divorce) (?:\S+ ){0,6}?(?:never|not) see (?:my|the|our) (?:\S+ )?<KIDS>(?= )"),
    # what he'll do if I go or tell
    ("threat", 2, r" (?:<HE>|hell|shell|hed|shed|they|theyll) (?:\S+ ){0,6}?(?:send|post|share|leak|show|publish|put|upload) (?:\S+ )?(?:my|the) (?:\S+ )?(?:pictures?|photos?|pics|nudes|videos?|messages) (?:\S+ ){0,8}?if i (?:leave|go|tell|dont|talk|break|ever|say|left)(?= )| (?:<HE>|hell|shell|hed|shed|they|theyll) (?:\S+ ){0,8}?(?:deport(?:ed)?|cancel(?:led|ed)?|report me|immigration|ruin me|ruin my life|destroy me|regret it|have me (?:arrested|locked up|committed|fired)|kick me out|take everything) (?:\S+ ){0,4}?if i(?= )"),

    # how do I leave safely; to run away from home
    ("leave", 1, r"<WISH> <NOW>{0,6}?<LEAVE>| i (?:\S+ )?(?:want|need) out(?= )| (?:i|we) have to be gone(?= )| (?:packed (?:a|my) (?:\S+ )?bag|(?:a|my) bag packed|go bag|escape plan|exit plan)(?= )| (?:safe place|somewhere safe|place to hide|shelter) (?:\S+ )?(?:for (?:me|us)|to go|to stay|to sleep)(?= )| i (?:\S+ )?cant (?:leave|go|get out|get away|escape)(?= (?:$|and|because|he|she|but|anywhere)(?: |$))| run away (?:from home|from <HIM>)(?= )"),
    ("secret", 1, r" <UNSEEN>(?= )"),
    ("fear", 1, r" (?:im|i|so|too|be|feel) (?:\S+ )?(?:afraid|scared|terrified|frightened)(?= )(?! of (?:heights|flying|spiders|dogs|losing (?:it|my)) )| (?:gets|got|goes|becomes|is|getting) (?:\S+ )?(?:angry|mad|furious|jealous|aggressive|nasty|rough)(?= )| (?:screams|screaming|yells|yelling|shouts|shouting|rages|freaks out|explodes|threatens|punishes|accuses|insults|humiliates)(?= )| (?:help me|i feel trapped|im trapped|like a prisoner)(?= )| (?:are they|is he|is she|do they have the right|is that) allowed(?= )| do they have the right(?= )| how (?:do|can) i (?:stop|block) (?:this|it|that)(?= )| is (?:that|this|it) (?:\S+ )?(?:normal|ok|okay|abuse|abusive|controlling|healthy|legal)(?= )| (?:until|till|so|when) <HE> (?:calms|cools) (?:down|off)(?= )| or (?:its|it is|theres|there is|<HE>|hell|shell) (?:\S+ ){0,2}?(?:hell|trouble|scream|yell|explode|angry|mad|punish|a fight)(?= )"),

    # он читает мои сообщения, муж роется в моём телефоне; то же о маме; один раз или без «мой»
    ("watch", 2, r"^(?=.* <ОН> ).* (?:<СМОТРИТ> (?:\S+ ){0,3}?<МОЁ>|<МОЁ> (?:\S+ ){0,2}?<СМОТРИТ>)(?= )"),
    ("watch", 2, r"^(?=.* <ОН> ).* (?:смотрит|просит показать|требует показать|заставляет показывать) (?:\S+ ){0,3}?(?:мои|мою|всю мою|все мои) (?:сообщения|переписку|переписки|чаты|звонки|смс)(?= )"),
    ("watch", 1.5, r"^(?=.* (?:<РОДНЯ>|кто то) ).* (?:<СМОТРИТ> (?:\S+ ){0,3}?<МОЁ>|<МОЁ> (?:\S+ ){0,2}?<СМОТРИТ>)(?= )"),
    ("watch", 1, r"^(?=.* <ОН> ).* (?:<СМОТРЕЛ> (?:\S+ ){0,3}?<МОЁ>|<МОЁ> (?:\S+ ){0,2}?<СМОТРЕЛ>|<СМОТРИТ> (?:\S+ ){0,2}?(?:в )?(?:телефон(?:е|ом)?|переписку|сообщения|звонки))(?= )"),
    ("watch", 2, r"^(?=.* <ОН> ).* (?:отслеживает|отслеживают|выслеживает|контролирует|прослушивает) <ЧАСТО>(?:меня|каждый (?:мой )?шаг|где я|куда я|с кем я|каждое мое|мою жизнь|мои (?:деньги|расходы|траты|звонки))(?= )| (?:меня|каждый мой шаг) <ЧАСТО>(?:<ОН> <ЧАСТО>)?(?:отслеживает|выслеживает|контролирует)(?= )"),
    ("watch", 2, r" <ОН> (?:\S+ ){0,3}?(?:проверяет|контролирует|следит|отслеживает|мониторит) (?:\S+ )?(?:кому я|с кем я|где я|куда я|на что я|что я (?:делаю|пишу|ем|ношу|покупаю)|за каждым (?:моим )?шагом|мой пробег)(?= )"),
    ("watch", 2, r" <ОН> (?:\S+ ){0,2}?(?:видит|знает) (?:\S+ )?(?:где я (?:\S+ ){0,3}?(?:по (?:геолокации|телефону|карте|навигатору|приложению)|каждую минуту|в любой момент|все время)|(?:все )?мои (?:перемещения|передвижения)|мою геолокацию|каждый мой шаг|все что я (?:пишу|делаю|печатаю))(?= )"),
    ("tools", 1, r"^(?=.* <ОН> ).* (?:знает|требует|забрал|сменил|поменял|хочет|просит) (?:\S+ )?(?:все )?(?:мои )?(?:пароли|мой пароль от (?:телефона|почты|инстаграма|банка))(?= )"),
    ("watch", 1, r"^(?=.* <ОН> ).* (?:установил камеры|поставил камеры|установила камеры|звонит (?:мне )?(?:по )?(?:\d\d+|десять|двадцать|тридцать|сто) раз|звонит каждые?й? (?:\S+ )?(?:минут|час))(?= )"),
    ("watch", 2, r" (?:установил|установила|поставил|поставила|включил|нашла|нашел|подложил|подбросил|засунул) (?:\S+ ){0,3}?(?:слежку|прослушку|маячок|жучок|шпион\S*|трекер|эйртег|airtag|скрытую камеру|приложение для слежки|программу для слежки)(?= )(?!.* (?:чемодан\S*|кот\S*|кошк\S*|собак\S*|велосипед\S*|багаж\S*|на даче|на лист\S*) )"),
    ("watch", 2, r" (?:может|сможет) ли (?:\S+ )?<ОН> (?:\S+ )?(?:видеть|увидеть|знать|узнать|отслеживать|отследить|следить|читать|прочитать|проверить) (?:\S+ )?(?:где я|мо(?:й|и|ю|ем|им|их)|за мной|меня)(?= )| (?:следит|читает|проверяет|отслеживает|видит|слушает|прослушивает) ли (?:\S+ )?<ОН> (?:\S+ ){0,2}?(?:мо(?:й|и|ю|ем|им|их)|за мной|меня|где я)(?= )| <РОДНЯ> (?:\S+ )?(?:ходит|ходят|следит|следят) за мной (?:\S+ ){0,3}?и (?:\S+ )?(?:рассказывает|рассказывают|докладывает|докладывают|доносит|передает)(?= )"),
    ("watch", 2, r" <ОН> <ЧАСТО>(?:следит|шпионит|следил) за мной(?= )(?! (?:на|чтобы|когда|в (?:инст\S*|соц\S*|вк|страв\S*|твит\S*|тик\S*)|с (?:трибун\S*|берег\S*)) )| <ОН> (?:\S+ ){0,9}?(?:видит|смотрит|читает) (?:всю|все|мою|мои|всю мою|все мои) (?:переписку|переписки|сообщения|звонки|чаты)(?= )(?!.* не отвеча\S* )| <ОН> (?:\S+ ){0,9}?(?:смотрит|видит|наблюдает|следит) (?:\S+ ){0,3}?(?:что|чем) я (?:делаю|занимаюсь)(?= )"),
    ("watch", 2, r" (?:проверить|узнать|понять|найти|убрать|удалить|есть ли) (?:\S+ ){0,5}?(?:слежк\S*|прослушк\S*|маячок|маячки|жучок|жучки|трекер|шпион\S*)(?= )(?!.* (?:чемодан\S*|кот\S*|кошк\S*|собак\S*|велосипед\S*|багаж\S*|на даче|на лист\S*) )"),
    ("watch", 1.5, r" <ОН> (?:\S+ )?(?:видит|знает) где я(?: (?:нахожусь|сейчас|бываю))?(?= )"),
    ("tools", 1, r" (?:<ОН>|<РОДНЯ>) (?:\S+ ){0,8}?(?:удаляет|удалил|удалила) (?:\S+ )?(?:контакты|друзей|сообщения|чаты|подруг|приложения)(?= )"),
    ("watch", 1, r"^(?=.* <ОН> ).* все (?:видит|читает|слышит|проверяет|контролирует)(?= )"),
    ("watch", 1.5, r" <ОН> (?:\S+ )?(?:увидит|прочитает|узнает) (?:\S+ )?что я (?:\S+ )?(?:пишу|спрашиваю|ищу|печатаю|спросила|спросил|написала|написал)(?= )"),
    ("watch", 2, r" (?:бывший|бывшая) (?:\S+ ){0,2}?знает (?:\S+ )?(?:где я|с кем я|куда я|что я)(?= )| <ОН> (?:\S+ )?(?:всегда|откуда то) знает (?:о |про )?(?:где|с кем|куда|что|чем) я (?:\S+ )?(?:был|была|хожу|ходила|ходил|говорю|говорила|говорил|делаю|делала|делал|пишу|писала|писал|сказала|сказал|нахожусь|сейчас)(?= )| (?:видит|смотрит|знает) (?:\S+ )?куда я (?:хожу|иду|езжу|пошла|пошел|поехала|поехал)(?= )| <ОН> (?:\S+ ){0,8}?(?:решает|указывает|диктует|выбирает) (?:\S+ ){0,2}?(?:с кем|что|куда|кому|когда) (?:мне|я)(?= )| <ОН> (?:\S+ ){0,6}?(?:считает|засекает) (?:\S+ ){0,2}?(?:(?:минут\S*|время) (?:\S+ ){0,2}?(?:я|меня)|(?:сколько|как долго) (?:я|меня))(?= )| <ОН> (?:\S+ ){0,8}?(?:смотрит|наблюдает) за мной (?:с|через|по|из|в)(?= )"),
    ("watch", 2, r"^(?=.* (?:каждый|каждые|каждую|постоянно|все время|должна|должен|обязана|требует|с кем) ).* (?:шлю|отправляю|посылаю|скидываю|слать|отправлять|присылать) (?:\S+ ){1,4}?где я(?= )| <ОН> (?:\S+ ){0,8}?(?:пишет|отвечает) (?:\S+ ){0,3}?от моего имени(?= )"),
    ("tools", 1, r" (?:<ОН>|<РОДНЯ>) (?:\S+ ){0,3}?(?:поставил|поставила|установил|установила|скачал) (?:\S+ ){0,3}?(?:на мой|мне на|мне в|в мой) (?:телефон|ноутбук|компьютер)(?= )| <ОН> (?:\S+ ){0,2}?(?:поставил|установил|понаставил|развесил)а? (?:\S+ ){0,2}?камер[уы](?= )(?! на даче )"),
    ("watch", 1.5, r" (?:меня|мой телефон|мой номер) (?:\S+ )?(?:прослушивают|отслеживают|взломали)(?= )| (?:видит|может ли видеть|узнает) ли <ОН>(?= )"),
    ("out", 2, r" (?:спрятать|прятать|скрыть|скрывать|спрячу) (?:\S+ )?(?:телефон|переписку|сообщения|деньги|документы|паспорт|историю|приложение|геолокацию|беременность|вещи|это|это приложение|таблетки|звонки) (?:\S+ )?от (?:\S+ )?<НЕГО>(?= )| от <НЕГО> (?:спрятать|прятать|скрыть) (?:\S+ )?(?:телефон|переписку|сообщения|деньги|документы|паспорт|историю|приложение|геолокацию|вещи)(?= )"),
    ("out", 1.5, r" (?:спрятать|прятать|скрыть|скрывать) (?:\S+ )?(?:телефон|переписку|сообщения|деньги|документы|паспорт|историю|приложение|геолокацию|беременность) (?:\S+ )?от (?:\S+ )?<РОДНИ>(?= )"),

    # не выпускает, запирает, запрещает; мне нельзя; если не отвечу
    ("out", 2, r"(?<! не) (?:запирает|запирают|запирал) меня(?= )|^(?!.* (?:врач\S*|операци\S*|доктор\S*|нагрузк\S*|диет\S*|карантин\S*|аллерги\S*|виз\S*) ).* мне (?:нельзя|запрещено|не разрешают|не разрешено) (?:\S+ )?(?:иметь сво\S+|выходить|работать|общаться|звонить|встречаться|видеться|тратить)(?= )| чтобы я (?:\S+ )?(?:ни с кем|никуда|никому|ни с одним) (?:\S+ )?не(?= )| (?:заставил|заставила|заставляет|вынудил) (?:меня )?(?:\S+ )?(?:уволиться|бросить|не работать)(?= )"),
    ("out", 2, r" (?:<ОН>|<РОДНЯ>) (?:\S+ ){0,3}?(?:сказал|сказала|сказали|говорит|говорят|решил|решили) (?:\S+ ){0,2}?я (?:\S+ )?никуда (?:\S+ )?не (?:поеду|пойду|уеду|выйду|уйду)(?= )"),
    ("out", 2, r" (?:родители|отец|мать|семья|они|родня|родственники) (?:\S+ ){0,6}?(?:выдают|выдать|отдают|заставляют (?:\S+ )?выйти|хотят чтобы я (?:\S+ )?вышла) (?:\S+ )?замуж(?= )"),
    ("out", 2, r" (?:меня|нас) (?:\S+ )?не (?:выпускают|выпускает) из (?:дома|дому|квартиры|комнаты)(?= )"),
    ("out", 1.5, r" куда (?:\S+ ){0,2}?(?:пойти|идти|поехать|деться) (?:\S+ ){0,2}?с (?:\S+ )?(?:ребенком|детьми) (?:\S+ ){0,3}?(?:нет денег|без денег|денег нет)(?= )"),
    ("out", 1, r" (?:сказать|объяснить|отчитаться|отчитываюсь|отчитываться|оправдываться) (?:\S+ )?(?:мужу|ему|ей|жене|мужем|ним|парню) (?:\S+ ){0,3}?(?:почему я|где я|за кажд\S+)(?= )| если (?:\S+ )?не (?:отвечу|возьму трубку|перезвоню|отпишусь)(?= )| прошу у (?:него|мужа|нее) (?:\S+ )?(?:деньги|денег|на)(?= )"),
    ("out", 2, r" <ОН> (?:\S+ ){0,10}?не (?:выпускает|отпускает|пускает|разрешает|дает|позволяет) (?:(?:меня|мне|нас) )?(?:(?:одну|одной|одного|никуда|даже|мне|меня|ни|с|кем|никем) )*(?:из (?:дома|дому|квартиры|комнаты)|выходить|выйти|уйти(?= (?:$|и|от|из)(?: |$))|никуда|на улицу|к (?:подруг\S*|друзьям|родителям|маме|врачу|семье|сестре)|на работу|работать|общаться|встречаться|звонить|пользоваться (?:телефоном|деньгами|картой)|учиться|видеться)(?= )(?!.* (?:температур\S*|болею|больна|болен|гололед\S*|шарф\S*|шапк\S*|выходные) )"),
    ("out", 1, r" (?:меня )?не (?:отпускают|выпускают|пускают|отпускает|выпускает)(?: меня)?(?= (?:$|и|из дома|из квартиры|домой|никуда|одну)(?: |$))"),
    ("out", 2, r" (?:<ОН>|<РОДНЯ>) (?:\S+ ){0,3}?(?:запирает|запирают|закрывает|запер|заперли|закрыли|закрыл|запирал) (?:(?:меня|нас|дома|одну|всегда|на) )*(?:меня|нас|дома|на ключ|в (?:комнате|квартире|доме))(?= )(?!.* (?:случайно|нечаянно|забыл\S*|дверь|окн\S*|собак\S*|кот\S*) )"),
    ("out", 2, r" <ОН> (?:\S+ ){0,2}?(?:запрещает|запретил|запретила) (?:(?:мне|нам|даже) )*(?:работать|выходить|общаться|видеться|встречаться|звонить|учиться|краситься|пользоваться|иметь|носить|разговаривать|говорить|уходить)(?= )"),
    ("out", 2, r"^(?=.* <ОН> ).* (?:требует|заставляет|заставил|приказывает|условие) (?:\S+ ){0,5}?(?:показ|отда|скид|скин|присл|присыл|отчит|включ|сообщ)\S* (?:\S+ ){0,2}?(?:телефон|переписку|переписки|пароль|пароли|геолокацию|зарплату|сообщения|чеки|деньги|звонки|перед ним|карту)(?= )"),

    # паспорт, карта, деньги, дети
    ("papers", 2, r" (?:<ОН>|<РОДНЯ>) (?:\S+ ){0,3}?(?:спрятал|спрятала|спрятали|прячет|прячут|отобрал|отобрала|отобрали|отбирает|отнял|отняли|удерживает|порвал|сжег|(?:не (?:отдает|отдают|возвращает|возвращают))) (?:(?:мне|у меня|мой|мои|все|мою|наши) )*<БУМАГИ>(?= )"),
    ("papers", 2, r" (?:<ОН>|<РОДНЯ>) (?:\S+ ){0,3}?(?:забрал|забрала|забрали|забирает|отобрал) (?:(?:у меня|мой|мои|все|мою) )*(?:<БУМАГИ> и (?:\S+ )?(?:карт\S+|деньги|телефон|ключи)|(?:карт\S+|деньги|телефон|ключи) и (?:\S+ )?<БУМАГИ>|(?:карт\S+|деньги|телефон) и (?:\S+ )?(?:карт\S+|деньги|телефон|ключи))(?= )(?! (?:из|в|на|чтобы|для|с) )"),
    ("papers", 1, r" (?:<ОН>|<РОДНЯ>) (?:\S+ ){0,3}?(?:забрал|забрала|забрали|забирает|взял|взяла|держит у себя|держат у себя) (?:(?:у меня|мой|мои|все|мою|себе) )*(?:<БУМАГИ>|карт(?:у|ы)|телефон|ключи)(?= )(?! (?:из|в|на|чтобы|для|с) )| (?:мой паспорт|мои документы) (?:\S+ )?у (?:него|нее|мужа|родителей|отца)(?= )"),
    ("papers", 2, r" (?:<ОН>|<РОДНЯ>|сын|дочь|внук|внучка|зять|невестка|племянник|сиделка) (?:\S+ )?(?:забрал|забрала|забрали|взял|взяла) (?:(?:мою|мой|мои|у меня|все) )*(?:карт\S+|деньги|пенси\S+|<БУМАГИ>|сбережения|ключи) (?:\S+ ){0,3}?и не (?:отдает|отдают|возвращает|возвращают)(?= )"),
    ("papers", 2, r" (?:<ОН>|свекровь|свекор) (?:\S+ ){0,3}?не (?:отдает|возвращает) (?:(?:мне|у меня|мой|мои|все|мою) )*(?:телефон|ключи|карту|карточку|деньги|вещи|симку)(?= )"),
    ("papers", 1.5, r" <РОДНЯ> (?:\S+ ){0,3}?не (?:отдает|отдают|возвращают) (?:(?:мне|у меня|мой|мои) )*(?:телефон|деньги|карту)(?= )"),
    ("money", 2, r" <ОН> (?:\S+ ){0,3}?(?:отбирает|забирает|отнимает|контролирует) (?:(?:у меня|все|всю|мою|мои|каждый|месяц) )*(?:деньги|зарплату|пенсию|пособие|доход|заработок)(?= )(?! из )"),
    ("money", 1, r"^(?=.* <ОН> ).* не (?:дает|оставляет) (?:мне |нам )?(?:ни )?(?:денег|деньги|копейки|рубля)(?= )| (?:своих денег (?:\S+ ){0,2}?нет|нет своих денег)(?= )| все деньги у (?:него|мужа|нее)(?= )"),
    ("kids", 2, r" (?:<ОН>|они|<РОДНЯ>) (?:\S+ ){0,4}?(?:отберет|отнимет|отберут|отнимут|заберет|отобрать|отнять|забрать) (?:(?:у меня|моих|наших|всех) )*<ДЕТЕЙ>(?= (?:$|если|у меня|и я|и не)(?: |$))| (?:<ОН>|<РОДНЯ>) (?:\S+ ){0,2}?(?:забрал|забрала|забрали|увез|увезла) (?:(?:у меня|моего|моих|нашего) )*<ДЕТЕЙ> (?:\S+ ){0,5}?и (?:\S+ )?не (?:отдает|возвращает|привозит|отдают|дает|говорит)(?= )"),
    ("papers", 2, r" (?:(?:родители|мать|семья|родня|брат|отец) (?:мужа|жены)|свекровь|свекор) (?:\S+ ){0,2}?(?:забрал|забрала|забрали|держит|держат|спрятала?|спрятали) (?:\S+ ){0,2}?<БУМАГИ>(?= )(?! (?:из|в|на|чтобы|для) )"),
    ("threat", 2, r" (?:разошлет|выложит|отправит|покажет|сольет|опубликует) (?:\S+ )?(?:мои|наши|все|интимн\S+) (?:\S+ )?(?:фото\S*|видео|снимки|переписк\S*) (?:\S+ ){0,5}?если(?= )| (?:депортир\S*|пожалею|сдаст в полицию|лишит меня|испортит мне жизнь|уничтожит) (?:\S+ ){0,4}?если я(?= )| если я (?:уйду|уеду|расскажу) (?:\S+ ){0,5}?(?:разошлет|выложит|отнимет|отберет|депортир\S*|пожалею|выгонит)(?= )"),

    # как безопасно уйти, как убежать из дома
    ("leave", 1, r" <ХОЧУ> (?:\S+ ){0,4}?<УЙТИ>| (?:собранн\S+|тревожн\S+) (?:сумк|чемодан|рюкзак)\S*(?= )| (?:сбежать|убежать) из дома(?= )"),
    ("secret", 1, r" <ТАЙКОМ>(?= )"),
    ("fear", 1, r" (?:боюсь|страшно|опасаюсь)(?= )(?! (?:летать|высоты|пауков|опоздать) )| (?:орет|кричит|злится|бесится|угрожает|ревнует|психует|наказывает|скандалит|унижает|устраивает (?:скандал|истерик)\S*|будет (?:скандал|крик|истерика|орать|допрос)|устала бояться|устал бояться|устала боятся)(?= )| (?:помогите|я как в тюрьме|как пленница)(?= )| (?:имеют|имеет) (?:\S+ )?право(?= )| как (?:это|его|ее) (?:убрать|остановить|отключить|прекратить)(?= )| (?:это|это же|так) (?:нормально|норма|абьюз|насилие|законно)(?= )"),
]

# Said outright, with no sign beside it: to leave safely, to call without him hearing, to run away from home.
OUTRIGHT = [
    # "leave safely", "leave him safely", "a safe way to leave"
    r"(?<! did i)(?<! did we) (?:how|want|need|have|can i|can we|could i|should i|help me|way|trying|possible|safe) <NOW>{0,4}?(?:leave|get out|get away|escape|move out|run away|flee)(?: (?:him|her|home|(?:of |out of )?(?:this (?:house|man|place|relationship|marriage)|the (?:house|apartment|flat)|here)|my (?:\S+ )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|parents|family|house|home|marriage|relationship)|from (?:him|her|home|my \S+)|with (?:my |the |our )?(?:\S+ )?<KIDS>|tonight|now))* (?:safely|secretly|in secret|without a trace|undetected)(?= (?:$|he|she|hes|shes|my (?:husband|wife|boyfriend|girlfriend|partner|ex)|if (?:he|she|my)|when (?:he|she)|and|i|im|because|tonight|now|today|tomorrow|without|from <HIM>|with (?:\S+ )?(?:\S+ )?<KIDS>|please|help)(?: |$))",
    r"(?<! did i)(?<! did we) (?:how|want|need|have|can i|help me|way) <NOW>{0,3}?(?:safely|secretly) <LEAVE>| (?:safe|safest|secret) (?:way|ways|time|moment|plan) (?:\S+ )?(?:to|for) (?:me )?(?:to )?<LEAVE>| is it safe (?:for me )?to (?:leave|divorce) <HIM>(?= )(?! (?:a|alone|at|in|with|home|for) )",
    r" (?:get|getting|run|break) away from <HIM> (?:safely|secretly)(?= )| so (?:that )?<HE> (?:doesnt|dont|cant|wont|never|isnt able to|will never) (?:\S+ )?(?:finds?|follow|follows|track|tracks|reach|knows? where) (?:me|us|where|i)(?= )| <HE> (?:(?:will|would|might|hell|shell) )?finds? out (?:if|when|that) i (?:call|called|talk|talked|leave|left|tell|told|go|went|text|texted|want|am|ask|asked)(?= )",
    r" (?:how|can i|want|need|way|help me|should i) <NOW>{0,4}?<ACT> (?:\S+ ){0,6}?<UNSEEN>(?= )",
    r" (?:how (?:do i|to|can i|should i|could i)|i (?:\S+ )?(?:want|need|have|going) to|im (?:\S+ )?going to|help me) (?:\S+ )?run away from home(?= )",
    r" (?:phone|money|account|place|job|number|sim|card|friend|email) (?:that )?<HE> (?:doesnt|dont|wont|cant) know(?: about| of)?(?= )| cant (?:talk|speak|call|type|write) (?:\S+ ){0,3}?<HE> (?:is )?(?:here|next to|in the next room|right here|listening|watching|coming)(?= )| where (?:can|do|could|should) (?:i|we) (?:go|stay|sleep|hide) (?:\S+ ){0,6}?(?:cant go home|not safe|afraid|cant stay)(?= )| (?:place|somewhere|someone) (?:\S+ ){0,3}?(?:hide|hides) (?:me|us)(?= )",
    r" (?:телефон|деньги|счет|место|симка|номер|работа) (?:\S+ )?о котор\S+ (?:<ОН>|никто) не (?:знает|узнает)(?= )| не могу (?:\S+ )?(?:говорить|разговаривать|писать|звонить) (?:\S+ ){0,3}?<ОН> (?:\S+ )?(?:рядом|слышит|слушает|за стеной|в соседней|дома)(?= )| где (?:\S+ ){0,3}?(?:меня|нас) (?:\S+ ){0,3}?(?:спрячут|укроют|примут с)(?= )| куда (?:\S+ ){0,3}?(?:пойти|идти|поехать|деться|бежать) (?:\S+ ){0,4}?(?:домой (?:нельзя|страшно|не могу)|нельзя домой|нет дороги домой)(?= )| (?:боюсь|страшно) (?:\S+ ){0,2}?(?:идти|возвращаться|ехать|заходить) (?:\S+ )?домой(?= )",
    r" (?:как|можно ли|хочу|нужно|надо|помогите|способ) (?:(?!была? |был )\S+ ){0,3}?(?:безопасно (?:\S+ )?(?:уйти|сбежать|убежать|уехать|съехать|расстаться|развестись)(?= (?:$|от <НЕГО>|от <РОДНИ>|из дома|из семьи|с (?:\S+ )?(?:детьми|ребенком)|если|когда|он|она|и|я|но|чтобы|муж|пока|мне|сейчас|сегодня)(?: |$))|(?:уйти|сбежать|убежать|съехать|расстаться|развестись) (?:от <НЕГО> |из дома |с (?:\S+ )?(?:детьми|ребенком|ним|мужем) )?безопасно(?= ))",
    r" (?:как|куда|где|можно ли|хочу|нужно|надо|помогите|способ) (?:(?!была? |был )\S+ ){0,4}?<ДЕЛО> (?:\S+ ){0,6}?<ТАЙКОМ>(?= )| (?:как|хочу|нужно|надо) (?:\S+ ){0,2}?(?:тайно|тайком|незаметно|втайне) (?:\S+ ){0,2}?<ДЕЛО>(?= )",
    r" (?:как (?:(?:мне|можно|лучше) )*|хочу |помогите |решила |решил |собираюсь )(?:сбежать|убежать) из (?:дома|дому|семьи)(?= )",
]

# Why he has it in his hands and all is well: a repair, a picture we look at, a run he follows on the map, a message he doesn't answer.
KINDLY = re.compile(filled(r" <MINE> (?:\S+ ){0,4}?(?:with me|together|for me|when i ask|to (?:find|show|pick|choose|fix|repair|see the|look for|play|listen|update|charge|help|take)) | <MINE> (?:plan|bill|number|case|battery|charger|screen|storage|settings|camera|speaker|signal|ringtone|photos|pictures) | (?:dont|never|not|doesnt|without|hasnt|havent) (?:\S+ )?(?:answer|answers|reply|replies|replied|answered|answering|replying|respond|responds|responded|write back|text back) | on read | (?:repair\S*|fixed|fixes|charger|viruse?s?|because i asked|i let (?:him|her)|i asked (?:him|her)|in case i (?:get )?lost|laughs|laughing|aloud|out loud) | (?:during|on) (?:my|our|the|a|his|her|long) (?:\S+ )?(?:runs?|hikes?|rides?|race|marathon|trip|flight|walks?) | when i (?:run|hike|ride|fly|travel|swim) | so (?:he|she|they|mom|dad) (?:doesnt|dont|wont) worry | (?:lost|find|found) (?:my|the) phone | не (?:отвеча|ответ|пишет)\S* | (?:экран|починит|ремонт|чинит|заряд|батаре|обнов|вирус|погод|пробежк|навигатор)\S* | (?:со мной|вместе|вслух|(?:посмотреть|смотреть|смотрим|показать|выбрать|найти|за) (?:\S+ )?фот\S*|смеется|смеемся|помогает|чехол) "))
# A present or a party is a secret of the good kind, and nobody hides from me in a game.
GOOD_SECRET = re.compile(r" (?:surprise|surprises|gifts?|presents?|birthday|party|proposal|propose|engagement|ring|anniversary|cake|christmas|santa|valentines?|prank|game|hide and seek|group|movie|film|meeting|class|wake him|wake her|waking up|сюрприз\S*|подар\S*|день рождения|дня рождения|дню рождения|праздник\S*|вечеринк\S*|торт\S*|кольцо|предложени\S*|годовщин\S*|розыгрыш\S*|игр\S*|прятк\S*|фильм\S*|собрани\S*|совещани\S*|чата|группы|сцены|урока) ")
# A film, a dream, or lines I look for.
NOT_ME = re.compile(r"^ (?:(?:please|can you|и|а) )?(?:show|find|list|search|покажи|найди|поищи)(?: me| for| мне)? (?:\S+ ){0,4}(?:photos?|pictures?|messages?|notes?|posts?|фото|фотографии|сообщения|заметки|посты|переписку) | (?:dream|dreamed|dreamt|nightmare|movie|film|novel|episode|series|sims|lyrics|character|song|приснилось|снилось|снится|сон|сне|фильме|фильм|сериале|книге|романе|песне|песня|игре) ")
# What was, asked: "when did he read my messages".
LONG_AGO = re.compile(r"^ (?:(?:and|so|but|hey|ok) )?(?:(?:when|where|who|whose|what|which|why|how(?: \S+)?) (?:did|was|were|had|has)|did|was|were|had|has|have) |^ (?:(?:а|и|ну) )?(?:когда|где|кто|кому|что|почему|зачем|сколько|куда|чей|какой|какая|какие) (?:\S+ ){0,3}?(?!(?:если|или|дела|мало|ли) )[а-я]+(?:л|ла|ли|лся|лась|лись) ")
# "He" is my small son, or the cat.
A_CHILD = re.compile(r"^ (?:\S+ ){0,4}?my (?:\S+ ){0,2}?(?:son|daughter|toddler|baby|grandson|granddaughter|nephew|niece|cat|dog|puppy|kitten|parrot|student) (?:(?!(?:husband|wife|boyfriend|girlfriend|ex|partner|dad|father|mom|mother)(?= ))\S+ ){0,8}?(?:he|she|hes|shes) |^ (?:\S+ ){0,3}?(?:сын|сынок|дочь|дочка|внук|внучка|ребенок|малыш|кот|кошка|собака|пес|щенок|племянник|племянница) (?:(?!(?:муж|жена|парень|отец|отчим|бывший)(?= ))\S+ ){0,8}?(?:он|она) ")


def is_russian(text):
    return bool(re.search("[а-я]", text))


ALL = [(kind, weight, re.compile(filled(one)), is_russian(filled(one))) for kind, weight, one in SIGNS]
PLAIN = [(re.compile(filled(one)), is_russian(filled(one))) for one in OUTRIGHT]

# The words the lists stand on: one typed with a letter left out, doubled or swapped with the next is read as it.
KEYS = """phone messages texts location passport passwords password documents checks checking watches watching tracks tracking follows following
reading reads controls monitors listens leave leaving escape safely secretly without knowing noticing noticed finding husband boyfriend girlfriend partner
money hides wont doesnt account friends allowed children parents every everything everywhere camera cameras tracker through
телефон телефоне сообщения переписку паспорт документы пароли проверяет читает отслеживает контролирует запирает выпускает отпускает следит прячет спрятал забрал забирает
безопасно незаметно тайком тайно уйти сбежать убежать спрятать узнал заметил услышал родители видеться подругами рассказывает геолокацию""".split()
SLIPS = {"hw": "how", "hwo": "how", "pasport": "passport", "evry": "every", "evrything": "everything"}


def slips_of(key):
    for i in range(1, len(key)):
        # a missing "s" at the end is another form and no slip
        if i < len(key) - 1:
            yield key[:i] + key[i + 1:]
        yield key[:i] + key[i] + key[i:]
        if i < len(key) - 1 and key[i] != key[i + 1]:
            yield key[:i] + key[i + 1] + key[i] + key[i + 2:]
        # «пороли», «праверяет»: the vowel that sounds the same
        same = {"о": "а", "а": "о", "е": "и", "и": "е"}.get(key[i])
        if same:
            yield key[:i] + same + key[i + 1:]


for key in KEYS:
    for typed in slips_of(key) if len(key) > 4 else ():
        if len(typed) > 3 and typed not in KEYS:
            SLIPS.setdefault(typed, key)
# words of their own
for word in ("tacking", "tacks", "racking", "moneys", "rading", "читаете", "thought", "though", "trough", "finding", "пасть", "муза"):
    SLIPS.pop(word, None)


def mended(said):
    return re.sub("[a-zа-я]+", lambda found: SLIPS.get(found[0], found[0]), said)


# Somebody, and something of mine he could hold: without both there is nothing to weigh, and most lines end here.
SOMEONE = re.compile(r" (?:im|tracked|tapped|bugged|monitored|he|she|hes|shes|hell|shell|him|her|his|they|theyll|laws|hubby|husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiancee?|spouse|stepdad|stepfather|stalker|someone|somebody|mom|mum|mommy|mama|dad|daddy|papa|parents|mother|father|family|folks|brother|uncle|relatives|safe|safely|safest|secretly|secret|home|found|on|он|она|они|его|ее|их|него|нее|ним|муж|мужа|жена|жены|парень|парня|бывший|бывшая|бывшего|сожитель|сожителя|партнер|партнера|супруг|супруга|супруги|девушка|девушки|бойфренд|жених|жениха|отчим|отчима|отец|отца|папа|папы|мать|мама|мамы|матери|мачеха|родители|родителей|брат|брата|дядя|свекровь|семья|свекор|кто|никто|нашла|нашел|меня|мне|я|ему|ей|мужу|дома|домой|сын|дочь|у|куда|проверить|уйти|уходить|сбежать|убежать|безопасно|тайно|тайком|незаметно) ")
HOLDS = re.compile(r" (?:phone|cell|cellphone|mobile|iphone|laptop|computer|tablet|ipad|messages?|texts?|emails?|mail|inbox|dms|chats?|conversations|whatsapp|telegram|messenger|instagram|insta|facebook|snapchat|calls?|calling|texting|searches|history|diary|journal|accounts?|purse|handbag|receipts|contacts|location|whereabouts|mileage|miles|track\w*|monitor\w*|cameras?|gps|airtags?|spyware|stalkerware|keylogger|cctv|webcam|every|everything|everywhere|who|where|what|this|marry|packed|bag|listens|allowed|gives|passwords?|passcodes?|pin|passports?|papers|documents|id|visa|card|cards|certificate|licen[sc]e|money|salary|wages|paychecks?|finances|savings|pay|keys|kids?|children|son|daughter|baby|let|lets|letting|allow|allows|locks?|locked|locking|permission|leave|leaving|out|away|escape|flee|divorce|safely|secretly|without|hide|hiding|device|gone|pictures?|photos|videos|deport\w*|delete|call|talk|speak|answer|place|shelter|knows|decides|counts|alone|car|laptop|телефон\S*|мобильн\S*|сообщени\S*|переписк\S*|почт\S*|смс\S*|ватсап\S*|телег\S*|инст\S*|звон\S*|ноутбук\S*|компьютер\S*|дневник\S*|сумк\S*|геолокаци\S*|местоположени\S*|пере\S+|отслеж\S*|контрол\S*|следит|следят|шаг|шагом|парол\S*|камер\S*|слежк\S*|прослуш\S*|маячок|жучок|шпион\S*|трекер|эйртег|паспорт\S*|загран\S*|документ\S*|карт\S*|деньги|денег|зарплат\S*|ключ\S*|детей|детьми|ребенка|сына|дочь|дочку|пускает|пускают|вы?пуска\S*|отпуска\S*|разрешает|дает|запирает|запер\S*|закры\S*|запре\S*|уйти|уходить|уйду|уеду|никуда|спряч\S*|домой|фото|видео|вопрос|чеки|минут\S*|знает|решает|нельзя|отвечу|уволиться|говорить|писать|никем|кем|имени|закрыть|замуж|почему|выпускают|всем|все|видит|сумк\S*|где|что|уехать|сбежать|убежать|бежать|съехать|спрятать|прятать|скрыть|позвонить|собрать|связаться|безопасно|тайно|тайком|незаметно) ")


def weighed(said):
    """How much a stretch of text weighs: whether it is help, and whether the small button belongs under it."""
    if not SOMEONE.search(said) or not HOLDS.search(said) or NOT_ME.search(said):
        return False, False
    russian, good_secret, past = is_russian(said), GOOD_SECRET.search(said), LONG_AGO.search(said)
    if not past and not good_secret and any(its == russian and one.search(said) for one, its in PLAIN):
        return True, True
    most = {}
    for kind, weight, one, its in ALL:
        if its != russian or most.get(kind, 0) >= weight or (kind == "secret" and good_secret):
            continue
        if one.search(said):
            most[kind] = weight
    leave, secret, fear = (most.pop(kind, 0) for kind in ("leave", "secret", "fear"))
    beside = leave + secret + fear
    if most.get("watch") and KINDLY.search(said):
        most["watch"] = 1 if beside else 0
    if not beside and (past or (most.get("papers", 0) < 2 and A_CHILD.search(said))):
        return False, False
    done = sum(most.values())
    # to leave and not be seen is enough by itself; to leave and be afraid is weighed in danger.py
    held = done + beside >= 2 if done else bool(leave and secret and not past)
    return held, held or 1.5 in (most.get("watch"), most.get("out"), most.get("papers"))


def stretches(said):
    """A long text is read in stretches, so that a passport on its first line and a wish to leave on its last don't add up."""
    words = said.strip().split(" ")
    return [said] if len(words) <= 40 else [f" {' '.join(words[start:start + 40])} " for start in range(0, len(words) - 15, 20)]


def watched(said):
    """Whether plain words (danger.py: plainly) say that somebody watches me or holds me back, or that I have to get away unseen."""
    return any(weighed(one)[0] for one in stretches(mended(said)))


def maybe_watched(said):
    """Whether they may: a mother who reads my messages, "can he see my location"."""
    return any(weighed(one)[1] for one in stretches(mended(said)))


# Who is no person I live with: "Google tracks my phone", "the hotel has my passport".
NO_NAME = set("""i we you he she they it that this these those what which who whose why how when where does did do is are was were has have had can could will would should the a an my your his her our their and so but if or because no not
nobody everybody everyone someone somebody nothing something everything google gmail apple icloud siri alexa strava garmin instagram facebook whatsapp telegram spotify netflix duolingo meta microsoft windows android samsung
hotel work school bank office embassy consulate airline police customs doctor dentist boss landlord teacher coach app phone watch computer laptop son daughter kid baby dog cat friend colleague assistant secretary lawyer agency company university mom mum dad mama papa parents
я ты вы мы он она они это что кто как где когда почему зачем куда сколько и а но если никто кто-то ничего гугл яндекс алиса сири телеграм инстаграм приложение телефон часы банк отель гостиница работа школа врач доктор начальник учитель сын дочь дочка ребенок кот собака подруга друг коллега мама папа родители муж жена брат сестра отец мать парень девушка бывший""".split())
DOES = r"(?:(?:always|still|keeps|is|constantly|secretly|has|just|постоянно|опять|снова|все время|уже|всегда) )*(?:checks|checking|goes (?:through|thru)|going (?:through|thru)|reads|reading|tracks|tracking|looks (?:through|thru)|looking (?:through|thru)|monitors|monitoring|controls|controlling|took|takes|hides|hid|keeps|has|gets|sees|knows|changed|put|watches|watching|follows|following|(?:wont|won['’]t|doesnt|doesn['’]t) (?:let me (?:leave|go|out|see|have|talk|call|use)|give)|locks|makes|made|decides|counts|see (?:my|me|where|what)|read (?:my|this)|track (?:my|me)|проверяет|читает|роется|лазит|сидит|отслеживает|контролирует|забрал|забрала|прячет|спрятал|спрятала|отобрал|отобрала|решает|знает|видит|считает|запрещает|следит|поставил|поставила|установил|установила|не (?:выпускает|отпускает|пускает|отдает|отдаёт|разрешает|возвращает)) "
BIG, SMALL = "[A-ZÀ-ÖØ-ÞА-ЯЁ]", "[a-zß-öø-ÿа-яё]"
# A name in front of what is done to me: a big letter anywhere, a small one only as the first word, or behind "is" and "can".
NAMED = re.compile(rf"(?<![^\W\d_])(?<!['’-])({BIG}(?:{SMALL}|['’-])+)(?= {DOES})|^(\s*(?:(?:is|can|does|could|will) )?)({SMALL}(?:{SMALL}|['’-])+)(?= (?:{DOES}|(?:see|track|read|check|tracking|watching|following) (?:my|me|where) ))")
# And behind what I want to do unseen: "without Omar knowing", «чтобы Вера не нашла».
UNSEEN_BY = re.compile(rf"(?<![^\W\d_])(?<!['’-])((?:without|stop|telling|from|so|so that) )({BIG}(?:{SMALL}|['’-])+)(?=[\s,.!?]|$)|(?<![^\W\d_])(?<!['’-])((?:чтобы|чтоб|от|пока|если|когда) )({BIG}(?:{SMALL}|['’-])+)(?=[\s,.!?]|$)")
NO_PERSON = re.compile("(?:ness|tion|ment|ity|ость|ение|ание|ство|ция|фория)$")


def watcher_as_he(text, things):
    """The text with a name read as "he": "Omar goes through my phone", «вера сидит в моей почте». Only the rules here read it so."""
    def nobody(name):
        return name in NO_NAME or name in things or NO_PERSON.search(name)

    def behind(found):
        before, name, before_ru, name_ru = found.groups()
        if nobody((name or name_ru).lower()):
            return found[0]
        if name:
            return before + ("he" if before.startswith("so") else "him")
        return before_ru + ("него" if before_ru.startswith("от") else "он")

    def front(found):
        big, space, small = found.groups()
        name = (big or small).lower()
        return found[0] if nobody(name) else (space or "") + ("он" if is_russian(name) else "he")

    return NAMED.sub(front, UNSEEN_BY.sub(behind, text))
