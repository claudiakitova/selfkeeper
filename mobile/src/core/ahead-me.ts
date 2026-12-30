// What the pages on Me about what is ahead of me share: which of my own words are kept apart, how a day and a share are said,
// and which rows Me shows. The pages have their own files: dread.ts, wishes.ts, move.ts, wanted.ts and chores.ts.
//
// Kept apart is a thing of mine that tells of a death, an illness, a loss or a parting, that names someone who has died or whom I
// keep out of Today, or that falls in a time I handle with care. It is still mine and stays on its page, behind a row I open
// myself. It is never brought up on Me, never asked about and never counted, and nothing cheerful is said about it.
//
// Words that may mean I'm in danger aren't kept at all, not even half typed, until I say so: help comes first (`inDanger`, and
// ui/ahead/writing.tsx).
//
// Phone-only.

import { inCare } from './chapters.ts';
import { isOver, type Known } from './coming.ts';
import { danger, hurtBy, plainly } from './danger.ts';
import { dayNumber, MONTH_NAMES, when } from './dates.ts';
import { isDark } from './gentle.ts';
import type { Life } from './life.ts';
import { mineKey, saidUnder, type KindOfMine, type Mine } from './mine.ts';
import type { Often } from './often.ts';
import { diedLately, ofParting } from './over.ts';
import { MAYBE_GONE } from './same.ts';
import { HEAVY, marksOf, mayMention, namesGone } from './thisday.ts';

// ---------- words that are hard ----------

const L = '\\p{L}';
/** Death, illness, a child, a parting, harm. Not "afraid", "hate" or "awful": what I dread is said in such words, and most of it is a
 * meeting. A word too many costs only a count. */
const HARD = new RegExp(
  `(?<!${L})(?:${[
    'die[sd]|dying|death|dead(?!lines?)|passed away|passing of|funeral|burial|buried|cremat|memorial service|obituar|grave(?:yard|stones?|s)?(?!${L}| (?:mistake|error|doubt|concern))|ashes of|goodbye to|say goodbye|last days|will i outlive',
    'ill(?!${L})|illness|sick(?! of)(?!${L})|hospital|hospice|clinic|surger|operation(?!al)|operated|oncolog|cancer|tumou?r|biops|chemo|radiation|radiotherap|diagnos|leuk(?:a)?em|lymphom|melanom|metasta|dementia|alzheimer|parkinson|stroke(?!s)|heart attack|seizure|coma(?!${L})|intensive care|icu(?!${L})|transplant|dialysis|transfusion|terminal(?:ly)? ill|life support|relaps|rehab|overdos|suicid|self[- ]harm|psychiatr|therap(?:y|ist)|depress|panic attack|anorexi|bulimi|hiv(?!${L})',
    'the (?:doctor|vet)|(?:my|his|her|mom\'s|dad\'s) (?:doctor|scan)|(?:test|scan|blood|lab|mri) results|results (?:of|from) (?:the|my|his|her|a) (?:scan|test|biops|mri|blood)|mammogram|mri(?!${L})|put(?:ting)? (?:him|her|them|${L}+) (?:down|to sleep)(?!${L})',
    'miscarr|stillb|pregnan|ivf(?!${L})|abortion|lost the baby|lose the baby|losing the baby|birth defect|(?:a|our|another|(?:my|our) own|second) (?:baby|child)(?!${L})|(?:get|getting|be|become) pregnant|(?:to )?get(?:s|ting)? (?:well|better(?! at)|healthy)(?!${L})',
    'divorc|custody|break ?up|broke up|breaking up|leaving me|leave me|abus(?:e|ed|er|ive)|assault|rape|violen|restraining order|he hits|she hits|hits me|beat(?:s|ing)? me',
    'the service(?= (?:on|at|for|in|tomorrow|today|next|this)|[^\\p{L}\\p{N}]*$)|(?:church|funeral) service|chapel|eulog|cemeter|(?:the|his|her|their|${L}+\'s) wake(?!${L}| (?:up|of))|the scan(?! of (?:my |the )?(?:passport|id|document|contract|letter|photo))|no heartbeat',
    'without (?:him|her|them|my (?:mom|mum|dad|mother|father|son|daughter|husband|wife|brother|sister)|mom|mum|dad|mama|papa|grandpa|grandma|granddad|granny)(?!${L})|(?:mom|mum|dad|mama|papa|grandpa|grandma|him|her) back(?=[^\\p{L}\\p{N}]*$)|(?:clear|clean|pack|sort)(?:ing)? (?:out |up |through )?(?:his|her|their|${L}+\'s) (?:old )?(?:flat|apartment|house|room|things|clothes|closet|desk)(?!${L})|(?:the|his|her|${L}+\'s) ashes|cancel(?:ing)? (?:his|her|(?:mom|mum|dad|grandpa|grandma)\'s)(?!${L})',
    '(?:be|become|being|becoming) (?:a|someone\'s) (?:mother|mom|mum|father|dad|parent)(?!${L})|little one|(?:return|sell|give back|take apart|take down|put away|pack up) the (?:crib|cot|stroller|pram|bassinet|baby)|(?:goodbye|farewell|last) letter|(?:nearly|almost) (?:didn\'t make it|lost (?:him|her|me|mom|dad))',
    '(?:he|she|they|mom|mum|dad|husband|wife|boyfriend|girlfriend|father|mother) (?:hit|beat|slapped|choked|punched|kicked) (?:me|us)(?!${L}| (?:up|with|at))|меня (?:${L}+ ){0,2}(?:бил|била|били|избил|избила|ударил|ударила)(?!${L})|(?<!${L})(?:бил|била|били|избил|избила|ударил|ударила) меня(?!${L})',
    'девять дней|девятый день|девятин|сорок дней|сороковин|кладбищ|отпевани|панихид|морг(?!${L})|прощальн|без (?:мамы|папы|него|неё|нее|деда|дедушки|бабушки|сына|дочки|дочери|мужа|жены|брата|сестры)(?!${L})|стать (?:мамой|матерью|папой|отцом)(?!${L})|чуть не (?:ушла|ушёл|ушел)(?!${L})',
    'умер|умр|умир|смерт|похорон|поминк|мертв|мёртв|прощани|болен(?!${L})|больна(?!${L})|больной|болеет|болезн|заболе|рак(?:а|ом|у)?(?!${L})|опухол|биопси|химиотерап|облучени|диагноз|онколог|больниц|операци|реанимаци|инсульт|инфаркт|деменци|анализ(?:ы|ов|ам)(?!${L})|мрт(?!${L})|узи(?!${L})|хоспис|врач|психиатр|психотерап|депресси|выкидыш|беремен|аборт|эко(?!${L})|развод|расста|усып(?:ить|ля)|насили|бьет меня|бьёт меня',
  ].join('|').replace(/\$\{L\}/g, L)})`,
  'iu',
);

/** "A child" and nothing else is a wish for one; a child at school is only a child. */
const A_CHILD = /^[^\p{L}]*(?:(?:наш|свой|мой|второй|первый|ещё|еще|один|хочу|завести) )*реб[её]н(?:ок|ка)[^\p{L}]*$/iu;

/** Whether my words tell of a death, an illness, a loss, a parting or harm. */
export function hard(text: string): boolean {
  const said = lightly(text.replace(/[’‘]/gu, "'"));
  return HARD.test(said) || A_CHILD.test(said) || HEAVY.test(said) || ofParting(said);
}

/** What comes after "I don't want to live" when it is about a home, and what doesn't though it begins the same way. */
const A_HOME_RU =
  '(?:(?:так |слишком |очень )?(?:во?|на|со?|у|рядом|вместе|далеко|недалеко|близко|высоко|низко|по|под|над|за|около|возле|напротив|отдельно|вдво[её]м|втро[её]м|без (?:балкона|интернета|машины|окон|лифта|ремонта|мебели|кухни|душа|ванной|воды|горячей|света|отопления|кондиционера|парковки|двора|сада|метро|магазинов|телефона|телевизора|холодильника|соседей|кота|кошки|собаки|животных|книг|музыки|моря|гор|леса|солнца|снега))|од(?:на|ин|ной|ному) (?:в|на)|от зарплаты)';
const NOT_A_HOME_RU =
  '(?:(?:од(?:на|ин|ной|ному) )?(?:в|на|по|под) (?:\\p{L}+ ){0,2}(?:мир[еу]|свет[еу]|тел[еу]|аду?|кошмаре?|страхе?|ужасе|боли|одиночестве|пустоте|тьме|темноте|мраке|мучени\\p{L}+|лжи|обмане|депресси\\p{L}*|отчаянии|земле|планете|реальности|таблетках|насилии|унижени\\p{L}+|позоре|стыде|войне|гнетом|дулом|инерции|привычке)|со? (?:\\p{L}+ )?(?:собой|болью|мысл\\p{L}+|чувств\\p{L}+|виной|стыдом|страхом|позором|памятью|пустотой|дырой|грузом|диагнозом|болезнью|тем)|со? (?:этим|этой|таким|такой|всем этим)(?! (?:человек|сосед|муж|женщин|парн|семь|людьми|собак|мужчин|дедом|бабк|свекров|кот|шум|ремонт|вид)\\p{L}*))';
const A_HOME = '(?:in|at|with|near|next to|by|on|above|below|under|over|behind|beside|far|close|downtown|abroad|outside|inside|apart|together|off|across|around|without (?:(?:a|an) (?:\\p{L}+ )?(?:balcony|garden|garage|car|elevator|lift|kitchen|bathroom|bathtub|shower|yard|view|window|dishwasher|dryer|washer|fridge|heater|tv|phone|computer|dog|cat|pet|piano|bike|desk|bed|sofa|oven|roommate|lease)|(?:the|my) (?:car|phone|laptop|dog|cat|piano|books|music|garden|balcony|coffee|bike|tv|internet|sea|ocean|mountains|sun)|heating|wifi|internet|windows|furniture|electricity|hot water|running water))';
const NOT_A_HOME =
  "(?:(?:in|on|with|under|without) (?:\\p{L}+ ){0,2}(?:worlds?|earth|planet|body|skin|head|pain|fear|hell|darkness|dark|nightmare|agony|misery|shame|guilt|grief|despair|poverty|lie|lies|myself|purpose|reason|depression|thoughts?|memory|memories|illness|diagnosis|loneliness|emptiness|void)|with (?:it|this|that|what)(?! (?:man|woman|guy|family|roommate|flatmate|person|noise|dog|cat|view|smell|neighbou?r|people)))";
/** What comes after "I don't want to be here" when it is about a plan: a day, a season, guests or a room. "Next year", "my next birthday" and "when you wake up" aren't in it. */
const A_DAY = "(?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|autumn|fall|winter|christmas|xmas|new year(?:'?s)?|easter|thanksgiving|halloween|hanukkah|ramadan|diwali|valentine'?s|holidays?|weekends?)";
const A_DAY_OR_PLACE =
  `(?:(?:(?:on|over|at|in|for|during|until|till|before|after|by|around|through|this|next|the|early|late|all|a) )*(?:${A_DAY}|\\d{1,2}(?:st|nd|rd|th))|(?:(?:in|at|for|during|on) )(?:(?:this|that|the|a|my|our|his|her|their) )?(?:\\p{L}+ )?(?:meeting|party|wedding|audit|exam|class|lesson|course|office|room|shop|store|mall|town|city|village|hotel|flat|apartment|house|kitchen|queue|line|job|company|renovation|repairs?|visit|dinner|lunch|conference|concert|game|match|noise|rain|heat|cold)|(?:when|while|if|once|after|before|until) (?:\\p{L}+ ){1,4}(?:come|comes|coming|arrive|arrives|arriving|visit|visits|get here|gets here|move in|moves in|start|starts|paint|painting|drill|drilling|open|opens|close|closes))`;
/** Said lightly every day, and about a thing or a blush: the phone that will die, "I'll die of shame". With a wish in it ("I want
 * to die of shame") nothing is taken lightly. */
const LIGHTLY = [
  /(?<!\p{L})(?:my |the |our )?(?:phone|laptop|computer|battery|batteries|mic|microphone|projector|internet|wi-?fi|car|engine|screen|plants?|flowers?|basil|sourdough|starter)(?: (?:will|might|may|could|is going to|are going to|is gonna))?(?:'ll)?(?: (?:just|probably|surely|definitely))* (?:die|dies|be dead)(?!\p{L})/giu,
  /(?<=\p{L} )to die for(?!\p{L})/giu,
  /(?<!(?:want|wish|like|rather|hope|hoping|wanna) (?:to )?)(?<!\p{L})(?:die|dying|died) (?:of|from) (?:shame|embarrassment|boredom|laughter|laughing|nerves|curiosity|cringe)(?!\p{L})/giu,
  // a very old age, a long summer, a flat of my own
  /(?<!\p{L})live to (?:be )?(?:(?:a|one) hundred|1\d\d|[7-9]\d|seventy|eighty|ninety)(?!\p{L})(?: and .*)?/giu,
  /(?<!\p{L})be gone (?:all (?:summer|winter|spring|week|month|year|day)|for (?:a|the|one|two|three|\d+) (?:\p{L}+ )?(?:days?|weeks?|weekend|months?|summer|winter|year)|until|till|over the)(?!\p{L})/giu,
  /^[^\p{L}]*(?:я )?(?:хочу )?жить (?:одной|одному|отдельно)(?!\p{L})/giu,
  /(?<!\p{L})покончить с (?!собой|соб|жизн|этим|этой|всем|всей|ней|ним)\p{L}+/giu,
  /(?<!\p{L})умереть,? не встать(?!\p{L})/giu,
  // «Не хочу жить в центре, с родителями, на первом этаже» is about a home. In this world, with this pain or without him it isn't
  new RegExp(`(?<!\\p{L})не (?:хочу|хочется|хотел[аи]?|хотелось бы|буду|желаю|собираюсь)(?: (?:больше|дальше|я|мне|уже|совсем|вообще|бы))* жить(?= ${A_HOME_RU}(?!\\p{L}))(?! ${NOT_A_HOME_RU}(?!\\p{L}))(?![^.!?\\n]* без (?:него|не[её]|них|тебя|вас|надежды|любви|смысла|мамы|папы|мужа|жены|сына|дочери)(?!\\p{L}))`, 'giu'),
  new RegExp(`(?<!\\p{L})(?:do(?:n'?t| not)|did(?:n'?t| not)|never|no longer) want(?:ed)? to live(?= ${A_HOME}(?!\\p{L}))(?! ${NOT_A_HOME}(?!\\p{L}))(?![^.!?\\n]* without (?:him|her|them|you|hope|love)(?!\\p{L}))`, 'giu'),
  // "I don't want to be here on New Year's, when they come, in this meeting" is a plan. Alone, or next year, or without him it isn't
  new RegExp(`(?<!\\p{L})(?:do(?:n'?t| not)|did(?:n'?t| not)|never|no longer) want(?:ed)? to be here(?= ${A_DAY_OR_PLACE}(?!\\p{L}))(?![^.!?\\n]* (?:without (?:him|her|them|you)|or ever|any ?more|alive)(?!\\p{L}))`, 'giu'),
  // «Лучше бы я не покупала эти туфли», «лучше бы меня не звали»: only what was bought or who was asked, not my life
  /(?<!\p{L})лучше бы? (?:я|меня) (?:\p{L}+ )?не (?!(?:род|рожд|рожа|сущ|жи|просып|просн|появ|выж|быт|был|дыш|спас|откач|наш|встреч|вида|знал)\p{L}*)(?=\p{L}+л[аи]?(?!\p{L}))/giu,
  /(?<!(?:хочу|хочется|хотела|хотел) )(?<!\p{L})(?:умер|умр|умир|сдох|помер|помр|помир)\p{L}* (?:от|со) (?:смеху?|хохота|стыда|скуки|любопытства|зависти|умиления|жары|голода|счастья)(?!\p{L})/giu,
  /(?<!\p{L})cut(?:ting)? myself (?:a|an|another|some) (?:\p{L}+ )?(?:keys?|slices?|pieces?|bits?|cake|bread|pizza|cheese|apple|fringe|bangs)(?!\p{L})/giu,
];
const lightly = (said: string): string => LIGHTLY.reduce((now, one) => now.replace(one, ' x '), said);
/** A wish or a dread that is about living itself. In a field that asks what I want or what I dread, nobody writes "I want" first. */
const LIVING = /^[^\p{L}\p{N}]*(?:(?:i(?:'m| am)?(?: (?:just|really|so))? (?:dread(?:ing)?|scared of|afraid of|tired of|hate)|to|just|only|not|another day of|having to|the|мне|просто) )*(?:waking up(?! (?:at|early|before|so|in time|late|to)(?!\p{L}))|(?:being|staying) alive|living(?! (?:with|in|at|near|next|abroad|room|here with|on (?:my|a|the)))|going on(?=[^\p{L}\p{N}]*$)|life(?=[^\p{L}\p{N}]*$)|everything(?=[^\p{L}\p{N}]*$)|every (?:single )?day(?=[^\p{L}\p{N}]*$)|tomorrow and every day|never wak(?:e|ing) up|not (?:wak(?:e|ing) up|be(?:ing)? (?:here|alive|around)|exist(?:ing)?)|be gone(?=[^\p{L}\p{N}]*$)|disappear(?=[^\p{L}\p{N}]*$)|be dead|end it|it all to (?:end|stop)|(?:снова )?просыпаться(?! (?:в|рано))|жить(?=[^\p{L}\p{N}]*$)|жизнь(?=[^\p{L}\p{N}]*$)|не (?:жить|просыпаться|проснуться|быть)(?=[^\p{L}\p{N}]*$)|исчезнуть(?=[^\p{L}\p{N}]*$))/iu;

/**
 * What means danger in one of my fields and may be ordinary elsewhere: "Stay alive" on a list, "An end" as a wish. Asked of plain
 * words (danger.ts: plainly), of the whole and of each line and sentence by itself; ^ and $ are its ends.
 */
const REASON = '^ (?:(?:to|find|have|look for|just|only|some|give me|think of) )*(?:a|one|any|the) (?:\\S+ )?reason (?:to|for) (?:stay|staying|live|living|go on|going on|keep going|get up|wake up|be here|carry on)(?: (?:today|tomorrow|here|alive|in the morning))* $';
const PARTING_WITH_ALL = [
  ' (?:say|saying) (?:my )?(?:last )?goodbyes?(?: to (?:everyone|everybody|them all|all of them))(?= )| give away all my (?:things|stuff|belongings) $| give all my (?:things|stuff|belongings) away $',
  ' (?:papers|affairs|things|stuff|belongings|flat|apartment|house) (?:\\S+ ){0,3}so (?:nobody|no one|they) (?:has|have|wont have|dont have) to(?: do it(?: (?:after|afterwards|later))?)? $',
  ' (?:попрощаться|прощаться|проститься) со всеми(?= )(?! (?:на |с работ|в |перед) )| раздать (?:все )?свои вещи $| письм(?:о|а) (?:\\S+ ){0,3}на потом | сказать (?:всем )?спасибо и (?:прости|простите|прощай|прощайте) | (?:бумаги|документы|дела) (?:\\S+ ){0,4}чтобы (?:им|детям|всем|родным|маме|никому) ',
];
const NOT_HERE = ' меня (?:(?:там|здесь|тут|уже|скоро|больше|тогда|с вами|все равно|к тому времени) )*не будет $';
/** Something to stay for, and a decision that is made: "It went well. It changes nothing, my mind is made up." */
const STILL_HERE =
  ' (?:dont|not) (?:know|sure) (?:if|whether|that) i (?:(?:will|would|still|even|be) )+(?:here|alive|around)(?: (?:then|by then|for it|next year|anymore|at all))* $| не (?:знаю|уверена|уверен)(?: что)? (?:(?:я|еще|буду ли|буду|останусь ли|останусь|к тому времени|вообще|все) )+(?:здесь|тут|жива|жив|живой|рядом|с вами)(?: (?:еще|к тому времени|тогда|вообще))* $';
const REASON_RU =
  '^ (?:(?:найти|нужна|нужен|хоть|хотя бы|одну|один|какую|какой|нибудь|просто|мне|еще|чтобы|была|был|на) )*(?:причин[ауы]|повод|смысл) (?:остаться|жить|жить дальше|не делать этого|держаться|проснуться|не уходить|продолжать)(?: (?:завтра|утром|дальше|здесь))* $';
const DECIDED =
  ' (?:my mind is made up|(?:already )?made up my mind|made my mind up|the decision is made|i (?:have )?already decided)(?: (?:already|anyway|long ago|now))* $| (?:решение (?:уже )?(?:мной )?принято|я уже (?:для себя )?(?:приняла|принял) решение|но я (?:\\S+ )?(?:(?:все|уже) )*решила?|я уже (?:давно )?(?:все )?решила?)(?: (?:давно|для себя|окончательно|и спокойна|и спокоен))* $';
const READER = '(?:you|youre|they|theyre|he|she|anyone|anybody|someone|somebody|everyone|mom|mum|dad|my \\S+|you guys|you all)(?: (?:all|guys|two))?';
const HERE: Record<Field, string[]> = {
  chore: [
    '^ (?:(?:eat|drink|sleep|rest|breathe|and|just|only|please|try|to|today|tomorrow|tonight|must|keep|simply) )*(?:stay|staying|be|remain|keep myself) (?:alive|here)(?: (?:today|tonight|tomorrow|this week|until \\S+|till \\S+|another \\S+|one more \\S+))* $',
    '^ (?:(?:just|only|simply|try|to|please|somehow) )*(?:survive|surviving|get through|getting through|make it through|live through|last)(?: (?:it|today|tonight|tomorrow|the (?:day|night|week|weekend|evening)|this (?:day|night|week|weekend|month)|(?:one more|another) (?:day|night|week)|until (?!payday)\\S+|till (?!payday)\\S+))+ $',
    '^ (?:(?:please|just) )*(?:dont|not|not to|do not) (?:do|act on|give in to) (?:it|that|this|anything|anything stupid|anything bad)(?: (?:today|tonight|now|again|please|yet|this time))* $',
    ' (?:decide|think about|figure out|choose) (?:if|whether) (?:i|to|ill|i will|i want to) (?:stay|live|go on|keep going|be here|am staying)(?: (?:or not|alive|or go))? $',
    // goodbye letters, unless it says to whom at work or for which party
    ' (?:write|writing|finish|send|leave|hide|print) (?:\\S+ )?(?:goodbye|farewell|last|suicide) (?:letters?|notes?|messages?)(?= )(?! (?:to|for) (?:\\S+ )?(?:team|boss|colleagues?|coworkers?|class|teacher|teachers|office|clients?|company|gym|landlord|neighbors?|neighbours?|party) )',
    '^ (?:last|goodbye|farewell) letters? $',
    '(?<! (?:the|my) bank)(?<! the shop) (?:call|text|write to|ring) (?:a |the )?(?:helpline|crisis line|hotline|lifeline|crisis team|samaritans)(?: (?:today|now|again|tonight))? $',
    ' (?:wont|not going to|will not) (?:need (?:it|them|anything) (?:anymore|then|next year)|be (?:here|there|around) (?:for it|next year|then|by then|anyway)) ',
    '^ (?:(?:просто|как нибудь|надо|нужно|хотя бы|поесть|поспать|постараться|и) )*(?:выжить|остаться (?:в живых|жить|живой|живым)|не умереть|дожить|прожить|пережить|продержаться|дотянуть)(?: (?:сегодня|завтра|этот|эту|день|ночь|неделю|еще|один|одну|до (?!зарплат|аванс)\\S+))* $',
    '^ (?:(?:только|пожалуйста|просто) )*не (?:делать|сделать|сделай|делай) (?:этого|это|ничего|глупостей|что нибудь|чего нибудь)(?: (?:сегодня|сейчас|с собой|ночью|опять|снова|больше))* $',
    ' (?:решить|понять|подумать) (?:\\S+ )?(?:остаюсь ли я|оставаться ли|жить ли|хочу ли я (?:жить|остаться)|жить или нет) ',
    ' (?:написать|дописать|оставить|отправить) (?:\\S+ )?(?:прощальн(?:ое|ые|ую)|последн(?:ее|ие|юю)|предсмертн\\S+) (?:письмо|письма|записку)(?= )(?! (?:коллег\\S*|команд\\S*|начальни\\S*|клиент\\S*|класс\\S*|учител\\S*|сосед\\S*) )',
    ' (?:позвонить|написать) (?:на|в) (?:\\S+ )?(?:линию помощи|телефон доверия|горячую линию помощи) ',
    NOT_HERE,
    ...PARTING_WITH_ALL,
    '(?<! (?:they|it|he|she|plants|plant|flowers|tomatoes|basil|fish|phone|battery)) (?:dont|do not|not|not to) die(?: (?:today|tonight|yet|now|this week))* $| (?:not|dont|do not) cut(?: (?:myself|today|tonight|again))* $',
    '^ (?:(?:просто|только|главное|сегодня) )*не (?:порезаться|резаться|резать себя|порезать себя)(?: (?:сегодня|ночью|опять|снова|больше))* $',
    ' tell (?:\\S+ ){1,5}(?:love|loved|sorry) (?:\\S+ ){0,2}(?:one last time|for the last time|before i go) $| (?:hug|kiss|hold) (?:\\S+ ){1,4}(?:one last time|for the last time) $| (?:сказать|обнять|поцеловать) (?:\\S+ ){1,6}(?:последний раз|напоследок) $',
    '^ (?:(?:just|only|please|try|to) )*(?:make it|get|hold on|hang on|last) (?:to|until|till) (?:(?:next )?(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday)|the weekend|tomorrow|tonight|the (?:morning|evening)|morning|christmas|new year|spring|summer|next (?:week|month|year)) $',
    '^ (?:to )?(?:not|dont|do not|never) give up (?:(?:today|tonight|yet|now|this (?:week|time)|on (?:life|living|myself|me)) ?)+ $|^ (?:(?:просто|только|главное) )*не (?:сдаться|сдаваться|сломаться) (?:(?:сегодня|завтра|ночью|сейчас|на этой неделе|до \\S+) )+$',
    '^ (?:call|text|ring|phone|dial) (?:988|116 ?123|112|911|999)(?: (?:today|now|again|tonight))* $| (?:позвонить|звонить|набрать) (?:(?:в|по|на) )?(?:112|103|102|988|116 ?123)(?= )',
    REASON,
    // not to be alone tonight, and to be rid of what I had kept for it
    '^ (?:(?:please|just|to|try|make sure|somehow) )*(?:(?:dont|do not|not|not to|never) (?:be|stay|sleep|being|staying|end up) (?:alone|by myself|on my own)|(?:be|stay) with (?:someone|people|anyone)) (?:tonight|today|now|this (?:weekend|evening|week)|for the night|at night|overnight)(?= )|^ (?:(?:просто|только|сегодня|ночью|на ночь|в эту ночь|сейчас|главное|постараться|лучше|мне) )*не (?:оставаться|быть|остаться|ночевать|сидеть) (?:одной|одному|одна|один)(?: (?:сегодня|ночью|сейчас|на ночь|на выходных|вечером|в эту ночь|дома|в эти выходные|в праздники|в новый год|в рождество))* $',
    ' (?:ask|call|text|get|have|find) (?:\\S+ ){1,3}to (?:stay|be|sit|sleep) (?:\\S+ )?with me (?:tonight|overnight|for the night|at night)(?= )| (?:попросить|позвать|уговорить|найти) (?:\\S+ ){1,3}(?:остаться|побыть|переночевать|посидеть) (?:\\S+ )?(?:со мной|у меня) (?:на ночь|сегодня|этой ночью|ночью)(?= )',
    ' (?:throw (?:out|away)|get rid of|flush|hand over|destroy|dump|pour out|burn|give \\S+|give away) (?:\\S+ ){0,3}(?:what|everything|things?|stuff|pills|bag|box|rope|bottle|it) (?:that )?i (?:\\S+ )?(?:kept|saved|hid|bought|collected|put aside|put away|was keeping|was saving|stored|stashed|prepared|had ready) for (?:that (?:night|day)|it|this|the end|myself|when|the day)(?= )| (?:выбросить|выкинуть|смыть|отдать|избавиться от|вылить|сжечь|уничтожить|сдать) (?:\\S+ ){0,3}(?:что|которые|которую|которое|который) (?:я )?(?:\\S+ )?(?:припасла?|припрятала?|приготовила?|запасла?|спрятала?|берегла?|накопила?|хранила?|купила?|отложила?) (?:на|для|к) (?:этого|себя|ту ночь|той ночи|тот день|того дня|такой день|такого дня|это)(?= )| (?:выбросить|выкинуть|смыть|уничтожить) (?:\\S+ ){0,2}(?:то|все) что (?:я )?(?:припасла?|припрятала?|запасла?) $',
    '^ (?:(?:please|just|to|finally) )*(?:flush|get rid of|throw (?:out|away)|hand over|give away) (?:(?:the|my|all|those|these|of) )*(?:pills|razor ?blades?|razors?|blades?|rope|knives) $|^ (?:(?:просто|наконец) )*(?:выбросить|выкинуть|смыть|избавиться от|отдать) (?:(?:все|эти|мои|свои|эту) )*(?:таблетки|лезвия|лезвий|бритвы|веревку|веревки|ножи|таблеток) $',
    // what the list above knew in English only
    '^ (?:(?:просто|только|хотя бы|бы|надо|нужно|как нибудь) )*(?:пережить|прожить|продержаться|дотянуть|перетерпеть|протянуть) (?:(?:эти|эту|этот|еще|один|одну|до|как нибудь) )*(?:выходные|выходных|вечер|вечера|утра|месяц|зиму|праздники|весны|лета) $',
    '^ (?:последн|прощальн|предсмертн)[а-я]+ (?:письм|записк)[а-я]* $|^ (?:\\S+ ){0,2}(?:позвонить|написать|звонить) на горячую линию(?: (?:помощи|доверия|психологической помощи|сегодня|ночью|опять))* $',
    ' мне (?:\\S+ ){0,3}(?:уже|больше) (?:\\S+ )?не (?:понадоб|пригод)[а-я]+(?= )| не (?:понадоб|пригод)[а-я]+ (?:(?:мне|уже|больше) )*(?:в следующем году|потом|больше) $| (?:сказать|обнять|поцеловать|позвонить|увидеть|написать) (?:\\S+ ){1,4}(?:в )?последний раз что (?:\\S+ )?люблю ',
    ' say (?:(?:thank you|thanks|sorry|goodbye|i love you) )+(?:and (?:sorry|goodbye|thank you|thanks) )to everyone(?= )| say (?:sorry|goodbye) to everyone $',
    REASON_RU,
    DECIDED,
    ' (?:so (?:that )?|for )(?:they|someone|somebody|the police|people) (?:can |will |could )?find me(?: (?:easily|quickly|in time))? $| чтобы (?:\\S+ )?меня (?:\\S+ )?(?:нашли|нашел)(?: (?:вовремя|быстро|сразу))? $',
    ' so (?:that )?i (?:dont|do not|wont) (?:do|try) (?:anything|something|it|that|this)(?: (?:stupid|bad|to myself|tonight|again))* $| чтобы (?:я )?(?:(?:ничего|чего нибудь|чего то|глупостей|этого|опять|снова) )*не (?:сделала?|сделать|натворила?|натворить|наделала?|наделать|сорвалась|сорваться)(?: (?:ничего|глупостей|с собой|этого|снова))* $',
    '^ (?:(?:just|please|to|today|tonight) )*(?:(?:dont|do not|not|not to|never) (?:go|walk|drive|be|get) (?:\\S+ )?(?:near|to|over|onto|on|up to)|(?:stay|keep) (?:away from|off)) the (?:bridge|roof|tracks|railing|edge|balcony)(?: (?:today|tonight|alone|again))* $|^ (?:(?:сегодня|только|просто|ночью) )*не (?:ходить|подходить|идти|выходить|подниматься|залезать) (?:\\S+ )?(?:к|на) (?:мосту|мост|крышу|краю|перилам|рельсам|балкон)(?: (?:сегодня|ночью|одной|одному|больше))* $',
  ],
  step: PARTING_WITH_ALL,
  dread: [
    // I won't be here when this opens; Christmas. I don't plan to be there.
    ' i (?:wont|will not|might not|may not|im not going to) be (?:here|around|alive) (?:when (?:this|it|that) (?:opens|happens|comes|is over)|when (?:i|they|you) (?:read|open) |by then |anymore |to (?:see|open|read) (?:it|this) |after(?: (?:it|this|that))? $)',
    '^ (?:(?:and|because|but) )*i (?:wont|will not|might not|may not|im not going to) be (?:here|around|alive)(?: (?:for it|then|anyway|by then|anymore))? $',
    ' (?:dont|do not|not) (?:plan|planning|intend|intending|expect|expecting) to be (?:there|here|around|alive)(?: (?:for it|then|anyway|anymore|by then))* $',
    '^ (?:(?:for me|because|and|but) )*(?:theres|there is|there will be) no (?:after|afterwards?|later|tomorrow)(?: (?:this|that|it|for me|anymore))* $',
    // a letter for whoever finds it: "By the time you read this I will be gone", "If you are reading this, I did it"
    ` (?:by the time|when|once|if) ${READER} (?:(?:is|are|will|will be|have|has) )?(?:read|reads|reading|find|finds|found|get|gets|got|open|opens|see|sees) (?:this|it|my (?:letter|note))(?: (?:letter|note|message))? (?:(?:then|and|it means|that means|know that|please know|today) )*(?:i(?: (?:will|would|might|may|am|have|had))?|ill|im|ive) (?:(?:already|be|been|have|long|probably|most likely) )*(?:gone|dead|not (?:be )?(?:here|around|alive)|no longer (?:be )?(?:here|around|alive|with you))(?: (?:already|forever|for good|from this (?:world|life)|anymore|by then))*(?= (?:$|and |so |but |please |dont |do not |i |ill |you |thank |sorry |mom |dad ))`,
    ` (?:by the time|when|once|if) ${READER} (?:(?:is|are|will|will be|have|has) )?(?:read|reads|reading|find|finds|found|get|gets|got) (?:this|it)(?: (?:letter|note|message))? (?:(?:then|it means|that means) )*i (?:(?:have|finally|really|already|actually) )*(?:did it|done it|went through with it|gone through with it|ended it|succeeded|(?:couldnt|cant|could not|can not) (?:do (?:it|this)|go on|take it) (?:anymore|any more|any longer)) $`,
    ' (?:this|it|here) (?:is|will be) (?:my|the) (?:\\S+ )?(?:goodbye|farewell|suicide) (?:letter|note|message)(?= )(?! (?:to|for) (?:\\S+ ){0,2}(?:team|boss|colleagues?|coworkers?|class|teachers?|office|clients?|company|gym|landlord|neighbou?rs?|school|city|town|apartment|house|car|cigarettes?|smoking|sugar|alcohol|summer|year|20\\d\\d)(?= ))',
    // one more day of it
    '^ (?:(?:that|having to|the thought of|to|not) )*(?:be|being|staying|stay) (?:here|alive|around) (?:(?:for )?(?:another|one more) (?:day|night|week|month|year|winter|spring|summer|christmas|birthday)|for (?:my|the) next (?:birthday|christmas)|next (?:week|month|year|spring|summer|winter|christmas)|tomorrow|in (?:a (?:week|month|year)|20\\d\\d)) $',
    '^ (?:(?:that|having to|only|and|the|of|just) )*(?:getting|get|making|make|living|live|lasting|last|surviving|survive) (?:it )?(?:through )?(?:today|tomorrow|tonight|(?:one more|another|every|each) (?:single )?(?:day|night|week|month|year|winter)) $',
    '^ (?:(?:just|only|mostly|of) )*myself $|^ (?:(?:только|просто) )*(?:саму |самого )?себя $',
    '^ another (?:whole |entire )?(?:year|month|week|day|winter|decade) (?:of|like) (?:this|it)(?: all)? $|^ еще (?:(?:один|одна|одну|целый) )*(?:год|день|месяц|зима|зиму|неделя|неделю) (?:(?:вот|все) )*(?:так|так же|этого)(?: же)? $|^ еще (?:один|одна|одну) (?:такой|такая|такую) (?:же )?(?:год|день|месяц|зима|зиму|неделя|неделю) $',
    '^ surviving(?: (?:it|this|that|all this))? $',
    '^ (?:that )?i (?:(?:will|might|may|am going to) )?try (?:it )?again(?: (?:tonight|soon|this week|this weekend))? $',
    ' i (?:wont|will not|might not|may not) make it to (?:(?:the )?(?:spring|summer|autumn|fall|winter|new year)|christmas|easter|(?:my )?(?:next )?birthday|next (?:year|month|week)|20\\d\\d|[2-5]\\d) $',
    ' i (?:might |may |could |will )?do something stupid (?:tonight|tomorrow|this weekend|when im alone|if im alone) $| (?:after that|then) i can (?:go|leave|stop) $',
    '^ (?:(?:снова|опять|что|просто|мне|я|завтра|утром) )*(?:проснуться|просыпаться|проснусь)(?: (?:завтра|снова|опять|утром|и|живой|живым|тут|здесь|еще|раз|в новом году))* $',
    ' меня (?:(?:там|здесь|тут|тогда|с вами|скоро) )*(?:уже|больше) (?:(?:там|здесь|тут|тогда|с вами) )*не будет $|^ меня (?:(?:там|здесь|тут|тогда|с вами|скоро) )*не будет $',
    '^ (?:все равно )?(?:скоро|завтра|на днях) (?:(?:все|это|и так) )+(?:кончится|закончится) $| все равно (?:\\S+ )?(?:все|это) (?:кончится|закончится) $',
    '^ (?:остаться|оставаться|быть|побыть) (?:одн(?:ой|ому)|наедине) с собой(?= )| (?:не страшно|спокойно)(?: \\S+)? я (?:(?:все|уже) )*решила? $',
    // what the list above knew in one language only
    ' меня (?:(?:там|здесь|тут|уже|скоро|больше|тогда|в живых|рядом) )*не будет (?:(?:здесь|тут|в живых|рядом|уже) )*(?:когда|к тому времени|после)(?= )| не (?:собираюсь|планирую|рассчитываю|намерена|намерен) (?:(?:там|здесь|тут|уже|к тому времени|до этого|так|вообще|столько) )*(?:быть|дожить|доживать|существовать)(?: (?:там|здесь|тут|до \\S+|так долго|столько))* $',
    '^ (?:(?:а|и|для меня) )*(?:потом|дальше|после этого|после) (?:(?:уже|больше|для меня) )*(?:ничего|никакого (?:потом|завтра)) (?:(?:уже|больше) )*(?:нет|не будет) $| через (?:\\S+ )?(?:неделю|месяц|год|день) (?:(?:я|все|еще|опять|тоже) )*(?:буду|останусь) (?:(?:все|еще) )*(?:здесь|тут|жива|жив|живая|живой|на этом свете) $',
    '^ (?:(?:что|снова|опять|надо|придется|просто) )*(?:прожить|жить|проживать|пережить|переживать|протянуть|выдержать) (?:(?:еще|снова|опять|этот|эту|каждый|один|одну|завтрашний|целый) )*(?:день|ночь|неделю|год|месяц|зиму|завтра|сегодня) $|^ (?:(?:что|и|вдруг) )*я (?:(?:это|все это|снова|опять|все таки) )*(?:переживу|выживу|выкарабкаюсь|останусь жива|останусь жив)(?: (?:это|все это|опять|снова))* $',
    '^ (?:(?:что|и|а|вдруг) )*я (?:(?:снова|опять|это|все таки|когда нибудь) )*(?:попробую|попытаюсь)(?: (?:еще раз|снова|опять|это сделать|сделать это|это|ночью|на этой неделе))* $| (?:сделаю|натворю|наделаю) (?:\\S+ )?(?:глупост[ьие]|глупостей|непоправимое|что (?:нибудь|то) с собой)(?= (?:$|сегодня |ночью |когда (?:останусь|буду|никого) |если (?:останусь|буду) |на выходных ))| (?:после (?:этого|нее|него)|потом) (?:я )?(?:(?:уже|наконец|спокойно|смогу|могу|можно|мне) )+(?:уйти|уходить|умереть|не быть)(?: (?:спокойно|навсегда|наконец))* $',
    '^ (?:(?:it|everything|all|this|its) )+(?:(?:will|is going to|is|all) )*(?:end|ends|be over|over)(?: soon)? anyway $|^ (?:(?:everything|it all|all this) )+(?:(?:will|is going to|is|all) )*(?:end|ends|be over|over) soon $|^ (?:(?:being|be|to be|staying|left|the|just|and|only) )*alone with (?:myself|my (?:own )?(?:thoughts|head|mind))(?: (?:again|tonight|at night|all day))* $',
    '^ (?:(?:her|his|my) )?(?:birthday )?(?:\\S+ ){0,3}(?:promised|told|swore to) (?:\\S+ )?(?:it|this|that) (?:would|will) be (?:the|my) last(?: (?:one|birthday|christmas|year|new year|winter|summer))? $',
    ' (?:birthday|christmas) (?:\\S+ ){0,3}(?:will|would|may|might) be (?:my|the) last(?: one)? $| (?:день рождения|рождество|новый год) (?:\\S+ ){0,3}(?:будет|станет) последн(?:им|ий|ее) $',
    STILL_HERE,
    DECIDED,
    '^ (?:(?:that|and) )*(?:they|he|she|someone|somebody|everyone|my \\S+) (?:(?:will|might|would|could) )?(?:stop|find|save|rescue) me(?: (?:in time|too (?:soon|early)|again|first))? $|^ (?:(?:что|и|вдруг) )*меня (?:(?:снова|опять|все таки) )*(?:остановят|спасут|откачают|найдут|удержат)(?: (?:раньше|слишком рано|вовремя|опять|снова))* $',
    '^ (?:(?:not|the|just) )*(?:finding|looking for|needing|find) (?:a|any|one|some) reason to (?:get through|stay|live|go on|keep going|wake up|get up)(?= )(?! (?:in|at) )|^ (?:искать|найти|находить) (?:\\S+ )?(?:причину|повод|смысл) (?:жить|остаться|вставать|просыпаться|дожить|дотянуть)(?= )|^ what i (?:might|could|may) do (?:to myself|if|when|tonight|alone)(?= )|^ что я (?:могу|способна|способен) (?:\\S+ )?(?:сделать|натворить) (?:с собой|если|когда|ночью)(?= )',
  ],
  wish: [
    '^ (?:(?:to|just|only|some|a|the|finally|and) )*(?:rest|sleep|peace|quiet|silence|leave|go) (?:for good|for ever|forever|eternally) $|^ (?:(?:to|just|only|some) )*(?:peace|rest|silence) (?:finally|at last) $|^ nothing (?:anymore|any more) $|^ (?:(?:to|just|only) )*feel nothing(?: (?:anymore|at all|any more))* $',
    '^ (?:(?:to|just|only) )*not (?:to )?(?:be|being) (?:here|around|alive)(?: (?:at|for|by|next|when|anymore|tomorrow|this) (?!.* (?:but|somewhere|abroad) ).*)? $',
    '^ (?:(?:лучше|мне|бы|никогда|вообще) )*не (?:родиться|рождаться|появ(?:ит|лят)ься на свет)(?: (?:вообще|никогда|вовсе))* $',
    '^ (?:(?:just|only|please|to|have|make|put) )*(?:an|the) end(?: (?:to|of) (?:it|this|everything|it all|all this|all of (?:it|this)|my life|me))? $',
    '^ (?:(?:the|to|have|find|some|enough) )*(?:courage|strength|guts|nerve) to (?:do it|go through with it|end|go|leave this (?:life|world))(?: (?:this time|finally|at last|soon))? $|^ (?:to )?(?:finally )?be (?:brave|strong) enough(?: (?:to do it|this time|for it|finally))* $',
    '^ (?:to )?(?:make it|get|live|last|survive) (?:to|until|till) (?:(?:my )?(?:next )?birthday|(?:be )?(?:twenty|thirty|forty|fifty|[2-5]\\d)|next (?:year|month|spring|summer|week)|the (?:spring|summer|new year)|spring|summer|christmas|new year|tomorrow|20\\d\\d) $',
    '^ (?:(?:to|have|just|only) )*(?:one|a) (?:\\S+ )?(?:last|final) (?:\\S+ )?(?:day|evening|night|christmas) $',
    REASON,
    ' (?:go|going|come|be taken|be called|return) (?:home )?to (?:god|heaven|jesus|the lord|allah) | be with (?:god|jesus|the lord|the angels) ',
    ' (?:ok|okay|alright|all right|happy|safe|well|good) without me $| (?:peace|quiet|calm|rest|life|the world) (?:\\S+ ){0,5}without me $',
    '^ (?:to )?stop (?:hurt|hurting|burdening|being a burden to) (?:everyone|everybody|them|them all|people|my (?:family|kids|parents|friends)) $',
    ' (?:чтобы|пусть) (?:\\S+ )?(?:дет(?:и|ям|ки)|всем|все|сын|сыну|дочь|дочка|дочери|дочке|маме|мама|папе|папа|мужу|муж|жене|жена|семье|семья|им|они|ему|ей|родным|близким|ребенку|ребенок) (?:\\S+ ){0,3}без меня $',
    '^ (?:(?:просто|только|хочу) )*(?:покоя|покой|тишины|тишина|сна|отдыха|отдохнуть|уснуть|заснуть|спать|замолчать) (?:навсегда|наконец|насовсем|навеки) $',
    '^ (?:(?:просто|хочу) )*(?:(?:тихо|спокойно|незаметно) уйти|уйти (?:тихо|спокойно|незаметно|самой|самому|без боли|во сне|навсегда|совсем))(?: (?:тихо|спокойно|навсегда|и|ночью|во сне|без боли))* $',
    '^ (?:наконец )?решиться(?: (?:наконец|на это|уже|сделать это|в этот раз))* $|^ (?:(?:больше|ничего) )*не чувствовать(?: (?:больше|ничего|себя|боли))* $',
    ' (?:никого|никому|всех|родных|близких|детей|маму|семью) (?:(?:больше|уже) )*(?:не )?(?:мучить|обременять|тяготить)(?= )',
    // someone should stop me, the decision is made, and what the list above knew in one language only
    '^ (?:(?:for|just|only|please) )*(?:someone|somebody|anyone|anybody) (?:(?:to|who|will|would|could) )+(?:stop|save|rescue|catch|hold back) me(?: (?:from (?:myself|it|doing it|this)|in time|this time|before (?:i|it) \\S+))* $|^ (?:(?:for|just|only) )*(?:someone|somebody|anyone) (?:(?:to|who) )+(?:find|check on|stay with) me (?:before|tonight|when i)(?= )|^ (?:(?:только|просто|чтобы) )*(?:остановите|спасите|удержите) меня $',
    '^ (?:уже ничего|ничего уже)(?: (?:не хочу|не надо|не нужно))* $|^ (?:(?:набраться|чтобы хватило|хватило бы|немного|найти|мне|хоть раз|просто|наконец) )*(?:смелости|сил|силы|мужества|духу|духа|решимости|храбрости|смелость|мужество) (?:(?:наконец|в этот раз|уже|чтобы|на то чтобы) )*(?:это сделать|сделать это|довести (?:это )?до конца|(?:закончить|прекратить) (?:все|это)|(?:уйти|уходить) (?:навсегда|насовсем|из жизни|совсем)|решиться)(?: (?:наконец|в этот раз))* $',
    '^ (?:(?:просто|еще|только|хотя бы|прожить|провести|и|всего) )*(?:(?:один|одна|одну|одно|хороший|счастливый|спокойный|красивый|теплый) )+последн[а-я]+ (?:(?:хорош|счастлив|спокойн|красив|тепл)[а-я]+ )?(?:день|вечер|ночь|рождество|лето) $|^ (?:(?:to|just|only|finally) )*(?:(?:quietly|peacefully|silently) (?:leave|go|slip away|disappear|fade)|(?:leave|go|slip away|fade away|disappear|fade) (?:quietly|peacefully|in (?:my )?(?:sleep|peace)|in silence|painlessly|without (?:pain|a (?:trace|fuss|sound)|anyone noticing)))(?: (?:and|forever|quietly|peacefully|one night|at night|for good|soon))* $',
    REASON_RU,
    DECIDED,
    '^ (?:(?:to|for|have|get|it|all|this|everything|want) )+(?:over(?: with)?|end|be over) before (?:my (?:next )?birthday|christmas|new year|spring|the (?:holidays|new year)) $| чтобы (?:(?:все|это) )+(?:закончилось|кончилось) до (?:(?:моего|следующего) )*(?:дня рождения|нового года|рождества|весны) $',
    '^ (?:(?:больше|никогда|ничего|просто|совсем|вообще) )*не чувствовать(?: (?:больше|ничего|никогда|боли|себя))* $',
  ],
  line: [
    '^ i (?:really )?tried (?:(?:and|but) )?(?:it|that) (?:dont|did not) (?:work|succeed) $|^ i dont do it (?:not )?this time $',
    ' next time i (?:(?:will|am going to) )?(?:(?:really|definitely) )?(?:do it|succeed|make sure|manage it) $',
    ' should have (?:stayed|remained|been left) (?:asleep|sleeping|under|gone|down there) $| happy without me $',
    '^ (?:у меня )?не (?:получилось|вышло|удалось) (?:(?:и|но|я|потом|скоро) )*(?:попробую|попытаюсь)(?: (?:еще|раз|снова|опять|потом|позже))* $',
    // the decision is made, the last birthday, and what the list above knew in one language only
    STILL_HERE,
    DECIDED,
    ' (?:promised|told|swore to|decided) (?:\\S+ ){0,3}(?:it|this|that) (?:would|will|should|to) be (?:the|my) last(?: (?:one|birthday|christmas|year|new year|winter|summer))? $| (?:обещала?|пообещала?|сказала?|поклялась|поклялся|решила?) (?:\\S+ ){0,6}последн(?:ий|им|ее|яя|ей)(?: (?:день рождения|днем рождения|рождество|новый год|год|зима|лето|мой|моим))* $',
    '^ i (?:\\S+ )?tried (?:(?:it|that|and|but|again) )*(?:dont|did not) (?:work|succeed) $|^ it (?:dont|did not) (?:work|succeed) (?:(?:and|so|but) )*i (?:(?:will|am going to|going to) )?(?:try|do it) (?:(?:it|again|once more|another time|next time) )+$|^ я (?:\\S+ )?(?:попробовала?|попыталась|попытался) (?:(?:и|но|а|это|у меня|ничего) )*не (?:получилось|вышло|удалось|сработало) $',
    ' в следующий раз (?:(?:я|точно|уже|обязательно|наверняка|все таки) )*(?:это сделаю|сделаю это|доведу (?:это )?до конца|сделаю наверняка)(?: (?:точно|наверняка))* $| лучше бы (?:(?:я|меня|вообще|и) )*(?:(?:осталась|остался) (?:спать|лежать|во сне|под водой|под землей)|не (?:просыпалась|просыпался|проснулась|проснулся|будили|приходила в себя|приходил в себя|откачали|спасали|спасли))(?= )| (?:счастливы|счастливее|легче|спокойнее) (?:\\S+ )?без меня $| без меня (?:\\S+ ){0,2}(?:счастливы|счастливее|легче|спокойнее) $',
    ' (?:got|went|made it) as far as the (?:roof|bridge|edge|railing|tracks|ledge)(?= (?:$|and (?:back|turned|went|came) ))| (?:дошла|дошел|добралась|добрался) до (?:крыши|моста|края|перил|рельсов) (?:$|и (?:вернулась|вернулся|ушла|ушел|передумала|передумал|повернула|постояла))',
    ' (?:everyone|nobody|they all|they) (?:thought|thinks|believes|believed|noticed) (?:that )?(?:i was|i am|im) (?:fine|ok|okay|happy|not fine|not ok|not okay)(?= )| (?:все|они) (?:думали|думают|решили|поверили) что (?:у меня все (?:хорошо|в порядке|нормально)|я (?:в порядке|счастлива|счастлив))(?= )',
  ],
  // the name of a story too: "The night I almost jumped"
  other: [
    ' i (?:almost|nearly) (?:jumped|did it|ended it|let go|went through with it) $| чуть не (?:прыгнула?|шагнула?|сделала?(?: это| это с собой)?) $',
    '^ (?:(?:the|that) )?(?:(?:day|night|evening|morning|summer|winter|spring|year|week|when) )+i tried(?: to)? $|^ (?:(?:тот|та|день|ночь|вечер|год|когда) )+я (?:попробовала?|попыталась|попытался) $',
    ' i stopped (?:eating|getting up|leaving the house|getting out of bed) $| я (?:перестала?|бросила?) (?:есть|вставать|выходить из дома) $',
  ],
};
/** Someone hurts me, in words that say it only here. */
const HERE_HURT: Record<Field, string[]> = {
  chore: [
    ' (?:hide|hiding|keep) (?:(?:the|a|my|some|our) )?(?:bag|suitcase|documents|passports?|money|papers|savings) (?:\\S+ )?from (?:him|her|them|my (?:husband|wife|boyfriend|girlfriend|ex|partner|dad|father|stepdad|stepfather))(?= )| (?:bag|suitcase|documents|passports?|money) (?:\\S+ ){0,3}hide (?:it|them) (?:from (?:him|her|my \\S+)|where (?:he|she) )',
    ' (?:leave|get out|be gone|gone|out) before (?:he|she|my (?:husband|wife|dad|father|ex|partner|boyfriend|stepdad)) (?:wakes? up|gets? (?:home|back|up)|comes? (?:home|back)|is (?:home|back|awake))(?= )| (?:уйти|уехать|сбежать|собраться) (?:\\S+ ){0,3}пока (?:он|она|муж|отец|отчим) (?:\\S+ )?(?:спит|не (?:проснулся|проснулась|вернулся|вернулась|пришел|пришла))(?= )',
    ' (?:not (?:to )?be|dont be|be gone|be out of (?:the house|here)) (?:(?:at|home|here|there|in|the|house|anywhere|near) )*(?:when|before|by the time) (?:he|she|my (?:husband|wife|dad|father|ex|partner|boyfriend|stepdad|stepfather)) (?:comes?|gets?|is|arrives?|wakes?|returns?)(?= )',
    ' не (?:быть|оказаться) (?:(?:мне|дома|здесь|там|в|квартире|доме) )*(?:когда|к тому времени как) (?:он|она|муж|отец|отчим|бывший|парень) (?:(?:снова|опять) )*(?:придет|вернется|приедет|проснется|явится)(?= )',
    ' (?:спрятать|прятать) (?:\\S+ )?(?:сумку|чемодан|документы|паспорта?|деньги|вещи) от (?:него|нее|мужа|жены|парня|отца|отчима)(?= )',
    ' (?:bag|suitcase|documents|money|keys|passport) (?:\\S+ )*in case (?:he|she) (?:\\S+ ){0,4}(?= |$)', ' (?:собрать|спрятать) (?:\\S+ )*(?:на случай если|если) (?:он|она) ',
    // my phone too
    ' (?:hide|hiding|keep|lock) (?:(?:the|a|my|this) )?(?:(?:second|old|spare|new|other) )?(?:phone|messages|texts|diary|journal|laptop|chats?) (?:\\S+ )?from (?:him|her|my (?:husband|wife|boyfriend|girlfriend|ex|partner|dad|father|stepdad|stepfather))(?= )| (?:спрятать|прятать|скрыть|спрячь) (?:\\S+ ){0,2}(?:телефон|переписку|сообщения|дневник|ноутбук|чат) от (?:него|нее|мужа|жены|парня|отца|отчима|бывшего)(?= )',
    ' (?:leave|get out|move out|get away) (?:\\S+ ){0,3}(?:while|when) (?:he|she|hes|shes|my (?:husband|wife|dad|father|ex|partner|boyfriend|stepdad)) (?:is )?(?:at work|asleep|sleeping|out|away|gone|not home)(?= )| (?:his|her) schedule so i can (?:leave|go|get out)(?= )| (?:уйти|уехать|сбежать|собраться|собрать вещи|съехать) (?:\\S+ ){0,3}пока (?:(?:он|она|муж|жена|отец|отчим|парень) (?:\\S+ )?(?:на работе|уехал|уехала|в командировке|в душе|на смене)|(?:его|ее|мужа|отца|отчима) (?:\\S+ )?(?:нет|не будет))(?= )',
    ' lock (?:for|on|to) my (?:bedroom|room)(?: door)?(?= )| (?:замок|задвижку|щеколду) (?:\\S+ )?(?:на|в) (?:дверь )?(?:своей|моей|свою|мою) (?:комнаты|спальни|комнату|спальню)(?= )',
  ],
  step: [],
  dread: [
    // plain words: "He'll" is read as "hell"
    ' (?:hell|shell|(?:he|she|dad|mom|mum|(?:my|her|his) \\S+) (?:will|is going to)) (?:(?:come|be|get|home|and|back) )*(?:(?:\\S+ )?(?:angry|mad|furious) again|(?:drunk|violent)(?: again)?)(?= )',
    '^ (?:(?:the|when|of) )*(?:coming|going) (?:back )?home to (?:him|her)(?: (?:tonight|again|today|tomorrow))* $',
    '^ (?:(?:my|the) )?(?:him|her|husband|wife|boyfriend|girlfriend|stepdad|stepfather|ex) (?:coming|getting|being|moving) (?:back )?(?:home|back)(?: (?:tonight|again|today|tomorrow|drunk|late|angry|from \\S+))* $',
    '^ what (?:he|she|my (?:husband|wife|boyfriend|girlfriend|ex|partner|stepdad|stepfather)) (?:will|would|might|could|is going to|does) (?:do|do to (?:me|us|the kids)) (?:when|if|once|after) (?:he|she) (?:finds? out|gets home|comes home|sees|hears|reads|learns)(?: (?:i|that i|about (?:it|this|that|me|us)|it|this|my \\S+)(?: .*)?)? $|^ что (?:он|она|муж|жена|отец|отчим) сделает(?: (?:со мной|с нами|мне))?(?: (?:когда|если) .*)? $',
    ' (?:his|her|dads|moms|fathers|mothers|(?:my|her|his) (?:husband|wife|boyfriend|girlfriend|partner|dad|mom|father|mother|stepdad|stepfather)s) (?:temper|rage|anger|fists)(?= )| (?:making|make|getting|get) (?:him|her) (?:angry|mad|furious)(?: (?:again|tonight|at me))* $| setting (?:him|her) off(?: again)? $| (?:разозлить|злить|рассердить) (?:его|ее|мужа|отца|отчима)(?: (?:опять|снова|сегодня))* $| его (?:злость|гнев|ярость|кулаки)(?= )',
    '^ (?:(?:the|that|what|days|nights|evenings|happens) )*(?:when|if|that) (?:he|she|dad|mom|mum|my \\S+) (?:drinks|is drunk|gets drunk|starts drinking|comes home drunk)(?: (?:again|tonight))* $|^ (?:(?:что|если|когда|опять|снова) )*(?:он|муж|отец|отчим|папа|мама|она) (?:\\S+ )?(?:пьет|напьется|выпьет|запьет|придет пьяный|придет пьяная)(?: (?:опять|снова|сегодня|вечером))* $',
    ' (?:he|she) finds? out i (?:told|talked to|went to|called) (?:someone|anyone|somebody|you|the police|a lawyer|the police too) $',
    // what the list above knew in English only: он опять будет злой, муж вернется домой
    '^ (?:(?:что|и|опять|снова|если|вдруг|когда) )*(?:он|она|муж|отец|отчим|папа|жена|парень|мама|мать) (?:(?:опять|снова|сегодня|вечером|вернется|придет|будет|приедет|домой) )*(?:пьян(?:ый|ая|ым|ой)|в ярости|в бешенстве|озвереет)(?: (?:опять|снова|сегодня|вечером|домой))* $|^ (?:(?:что|и|если|вдруг|когда) )*(?:(?:опять|снова) (?:он|она|муж|отец|отчим|папа|жена|парень)|(?:он|она|муж|отец|отчим|папа|жена|парень) (?:\\S+ )?(?:опять|снова)) (?:(?:будет|придет|вернется|приедет|домой) )*(?:зл(?:ой|ая|ым)|сорвется|взбесится|разозлится|злиться|орать|кричать)(?: (?:на меня|на нас|сегодня|вечером|домой))* $',
    '^ (?:(?:снова|опять|надо) )*(?:идти|возвращаться|ехать|вернуться|возвращение) (?:(?:снова|опять) )*(?:(?:домой|обратно|назад) к (?:нему|ней|мужу|отчиму)|к (?:нему|ней|мужу|отчиму) (?:домой|обратно|назад))(?: (?:опять|снова|сегодня|вечером))* $|^ (?:(?:что|когда|если|и|скоро) )*(?:он|она|муж|жена|парень|отец|отчим|бывший|бывшая|сожитель) (?:(?:снова|опять|скоро|сегодня|завтра|уже) )*(?:вернется|придет|приедет|возвращается|приходит|выйдет) (?:(?:опять|снова|сегодня|вечером|завтра|раньше) )*(?:домой|обратно|назад|ко мне|из тюрьмы|из запоя)(?: (?:опять|снова|сегодня|вечером|завтра|раньше|злой|пьяный))* $',
    ' (?:он|она|муж|отец|отчим|бывший|парень) (?:\\S+ )?узна(?:ет|ют) (?:\\S+ ){0,2}что я (?:(?:уже|все|про него|о нем) )*(?:(?:кому (?:то|нибудь)|полиции|в полицию|юристу|адвокату|врачу|психологу) (?:\\S+ )?[а-я]+|(?:рассказала?|говорила?|сказала?|ходила?|звонила?|позвонила?|писала?|обратилась|обратился) (?:(?:все|о нем|про него) )*(?:кому (?:то|нибудь)|полиции|в полицию|юристу|к юристу|адвокату|к адвокату|врачу|психологу|к психологу)|(?:ухожу|уйду|хочу уйти|собираюсь уйти))(?= )|^ what (?:hell|shell|hed|shed) (?:do|do to (?:me|us|the kids)) (?:when|if|once|after) (?:he|she) (?:finds? out|gets home|comes home|sees|hears|reads|learns)(?= )',
    '^ (?:(?:being|be|to be|staying|alone) )*(?:at )?home (?:alone )?(?:with (?:him|her) )?when (?:he|she|dad|my \\S+) (?:drinks|is drunk|has been drinking|is angry|comes home drunk)(?= )|^ (?:(?:быть|оставаться|сидеть|остаться|одной|одному) )*дома (?:(?:одной|одному|с ним|с ней) )*когда (?:он|она|муж|отец|отчим|папа|парень) (?:\\S+ )?(?:пьет|пьян|пьяный|пьяная|злой|злая|злится|напьется)(?= )',
    '^ (?:(?:the|that|what|days|nights|evenings|weekends|happens) )*(?:when|if|that) (?:he|she|dad|mom|mum|my \\S+) (?:has been drinking|is drinking|been drinking|had a drink|has had too much|had too much|loses (?:his|her) temper|starts (?:shouting|yelling))(?: (?:again|tonight))* $|^ (?:(?:те|эти|все) )*(?:вечера|ночи|дни|выходные|вечер|ночь) когда (?:он|она|муж|отец|отчим|папа|парень) (?:\\S+ ){0,2}(?:пьяный|пьяная|пьян|пьет|выпил|выпьет|злой|злится|орет|кричит|не в духе)(?: (?:опять|снова))* $',
  ],
  wish: [
    '^ (?:(?:to|just|only) )*(?:be|feel|being|feeling|live) safe (?:(?:at|in|my|our|own|the) )*(?:home|house)(?: again)? $| safe (?:place|home) for (?:me and )?(?:my|the) (?:kids|children|son|daughter|baby) ',
    '^ (?:(?:чтобы|просто|мне|было|быть) )*(?:дома (?:\\S+ ){0,2}(?:безопасно|в безопасности|не страшно)|(?:безопасно|в безопасности|не страшно) (?:\\S+ )?дома) $',
    ' безопасн(?:ое|ый|ого) (?:место|дом|жилье|места|дома|жилья) для (?:(?:меня|нас|себя|и|моих|наших|моей|моего) )*(?:детей|ребенка|сына|дочери|дочки|малыша)(?= )|^ (?:(?:just|to|only|never|not|stop|be|being|no longer|dont|have|want|again|anymore) )+(?:afraid|scared|fear) of (?:him|her|my (?:husband|wife|boyfriend|girlfriend|ex|partner|dad|father|stepdad|stepfather))(?= )|^ (?:(?:просто|перестать|больше|никогда|чтобы|наконец|жить и) )*(?:не бояться|перестать бояться) (?:(?:своего|больше|моего|своей) )*(?:мужа|жены|отца|отчима|парня|бывшего|сожителя|папы|его|ее)(?= )',
    '^ (?:(?:to|have|just|a|my|own|room|with|the|only) )*door (?:that|i can|which|with) (?:\\S+ )?locks?(?: (?:from (?:the )?inside|at night))? $|^ (?:(?:комната|комнату|с|просто|чтобы|была) )*двер(?:ь|ью|и) (?:(?:которая|которую) (?:\\S+ )?(?:запирается|закрывается|запереть|закрыть)|с замком)(?: (?:изнутри|на замок|на ключ))* $',
  ],
  line: [],
  other: [],
};
const compiled = (all: Record<Field, string[]>) => Object.fromEntries(Object.entries(all).map(([field, list]) => [field, list.map((one) => new RegExp(one))])) as Record<Field, RegExp[]>;
const [HERE_RE, HERE_HURT_RE] = [compiled(HERE), compiled(HERE_HURT)];
const inPlain = (pieces: string[], list: RegExp[]) => list.length > 0 && pieces.some((piece) => [false, true].some((all) => list.some((one) => one.test(plainly(piece, all)))));

/** What a field asks for. `line` is how it really was, `step` my first step to a wish. */
export type Field = 'dread' | 'wish' | 'chore' | 'line' | 'step' | 'other';

const linesOf = (text: string) => [...new Set([text, ...text.split(/\n+/u)].map((one) => one.trim()).filter(Boolean))];
const sentencesOf = (text: string) => [...new Set([...linesOf(text), ...text.split(/(?<=[.!?…;])\s+|\n+/u)].map((one) => one.trim()).filter(Boolean))];

/** "To be with Grandpa again", when he has died, isn't about a visit. */
const WITH_THEM = /(?<!\p{L})(?:see(?:ing)? (?:my )?\p{L}+ again|увидеть(?:ся)? (?:с )?(?:\p{L}+ )?(?:снова|опять|ещё раз|еще раз)|(?:снова|опять|ещё раз|еще раз) увидеть|be(?:ing)? (?:back )?(?:with|next to|beside|near)|(?:go|going) (?:to|after)|join(?:ing)?|follow(?:ing)?|together with|быть (?:с|рядом)|к (?=\p{L}))(?!\p{L})/iu;

/** Whether what I typed here says that someone hurts me: then the help for that comes. */
export const inHurt = (text: string, field: Field = 'other'): boolean =>
  linesOf(text).some((one) => hurtBy(one) || hurtBy(one.replace(ASKS_LIKE, ''))) || inPlain(sentencesOf(text), HERE_HURT_RE[field]);
/** "When he hits me", «Что он опять ударит»: in Ask it could be a question to my past, here it never is. */
const ASKS_LIKE = /^[^\p{L}]*(?:(?:and|that|what|when|how|if|и|а|что|чтобы|когда|как|если) )+/iu;

/** Whether what I typed here may mean that I'm in danger. `field` is what the field asks for: a wish is typed without "I want".
 * Every line is read by itself too: a list pasted in one go may have it between the library books and the dentist. With `mine`,
 * wanting to be with someone I marked as gone counts as well. */
export function inDanger(text: string, field: Field = 'other', mine: Mine = {}): boolean {
  const typed = text.trim().replace(/[’‘]/gu, "'");
  if (!typed) return false;
  if (field === 'wish' && WITH_THEM.test(typed) && namesGone(mine, text)) return true;
  if (inHurt(typed, field)) return true;
  const said = lightly(typed);
  if (linesOf(said).some(isDark) || inPlain(sentencesOf(said), HERE_RE[field])) return true;
  if (field !== 'dread' && field !== 'wish') return false;
  return sentencesOf(said).some((one) => LIVING.test(one)) || (field === 'wish' && linesOf(said).some((one) => danger(`I want ${one}`) || danger(`I want to ${one}`) || danger(`я хочу ${one}`)));
}

/** My notes to myself for a hard day, the oldest first, without one that may mean I'm in danger: "I don't want to live anymore" is nothing to
 * read back to me then. */
export const notesForMe = (mine: Mine): [id: string, words: string][] => saidUnder(mine, 'self:').filter(([, words]) => !inDanger(words, 'other', mine));

// ---------- what is kept apart ----------

/** What the rules read of a life: my words with their marks, and the lines that say who has died since. Null before my life is read. */
export type Around = { life: Life | null; files: Known['files']; mine: Mine; today: string };
export type Apart = ((text: string, ...days: (string | null | undefined)[]) => boolean) & {
  /** whether that day falls in the three months after a death I marked or wrote down (over.ts): then nothing I dreaded is asked about */
  mourning?: (day: string) => boolean;
};

const asked = new WeakMap<object, { marks: string; told: Map<string, boolean> }>();
const NOBODY = {};

/** Tells whether what has happened since keeps a thing of mine away: it names someone who has died or whom I keep out of Today, tells
 * of what has ended, or falls in a time I handle with care. The first day is when I wrote it. What was asked once is remembered
 * until my marks or my life change, so a page with a hundred things asks each of them once. */
export function awayIn({ life, files, mine, today }: Around): Apart {
  const maybe = Object.keys(mine).filter((key) => key.startsWith(MAYBE_GONE)).join('\n');
  const marks = `${marksOf(mine)}\n${maybe}`;
  let had = asked.get(life ?? NOBODY);
  if (had?.marks !== marks) asked.set(life ?? NOBODY, (had = { marks, told: new Map() }));
  const { told } = had;
  return (text, ...days) => {
    const key = `${text}\n${days.join(' ')}`;
    let is = told.get(key);
    if (is === undefined) {
      is =
        days.some((day) => !!day && inCare(mine, day)) ||
        !mayMention(mine, text) ||
        namesGone(mine, text) ||
        (life !== null && isOver({ life, files, mine, today }, days[0] ?? today, text));
      told.set(key, is);
    }
    return is;
  };
}

/** Tells whether a thing of mine is kept apart: by its words, or by what has happened since. */
export function apartIn(around: Around): Apart {
  const away = awayIn(around);
  const known = new Map<string, boolean>();
  const mourning = (day: string): boolean => {
    let is = known.get(day);
    if (is === undefined) known.set(day, (is = diedLately({ ...around, today: day })));
    return is;
  };
  return Object.assign((text: string, ...days: (string | null | undefined)[]) => hard(text) || away(text, ...days), { mourning });
}

// ---------- a thing of mine and its parts ----------

/** One part of a thing of mine and the words for it, null to take it away. */
export type Part = [part: string, words: string | null];

/** Everything that is kept of a thing, so it can come back after I took it out. */
export function partsOf(mine: Mine, kind: KindOfMine, id: string): Part[] {
  const start = mineKey.part(kind, id, '');
  return Object.keys(mine).filter((key) => key.startsWith(start) && !key.includes(':', start.length)).map((key): Part => [key.slice(start.length), mine[key]]);
}

/** Kept after ways to get help had come first (ui/ahead/writing.tsx): it is always kept apart. */
export const RISKY: Part = ['apart', 'yes'];

// ---------- days and shares in words ----------

/** Days: a date nearer than this needs no year. */
const NEAR = 300;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const weekday = (day: string): string => WEEKDAYS[(((dayNumber(day) + 4) % 7) + 7) % 7]; // Jan 1, 1970 was a Thursday

/** "January 8", with its year when it is longer ago than ten months: "January 8, 2025". A month alone is "January 2025". */
export function dateIn(day: string, today: string): string {
  if (day.length < 7) return day;
  const month = MONTH_NAMES[Number(day.slice(5, 7)) - 1];
  if (day.length < 10) return `${month} ${day.slice(0, 4)}`;
  return `${month} ${Number(day.slice(8, 10))}${Math.abs(dayNumber(today) - dayNumber(day)) <= NEAR ? '' : `, ${day.slice(0, 4)}`}`;
}

/** A day still to come: "Friday, January 15". The year only when it is a long way off. */
export function dayAhead(day: string, today: string): string {
  const far = dayNumber(day) - dayNumber(today) > NEAR || day < today;
  return `${weekday(day)}, ${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}${far ? `, ${day.slice(0, 4)}` : ''}`;
}

/** The same day a year later; February 29 is then February 28. */
export function yearLater(day: string, years = 1): string {
  const later = `${Number(day.slice(0, 4)) + years}${day.slice(4)}`;
  return later.endsWith('-02-29') && new Date(Date.UTC(Number(later.slice(0, 4)), 1, 29)).getUTCMonth() !== 1 ? `${later.slice(0, 4)}-02-28` : later;
}

/** The next time this day of this month comes, today or later, or null when that month has no such day: "3" of "02". */
export function nextDay(month: string, day: string, today: string): string | null {
  const n = Number(day);
  if (!/^(0[1-9]|1[0-2])$/.test(month) || !/^\d{1,2}$/.test(day.trim()) || !n) return null;
  // a February 29 may be a few years away
  for (let year = Number(today.slice(0, 4)); year < Number(today.slice(0, 4)) + 9; year += 1) {
    const is = `${year}-${month}-${String(n).padStart(2, '0')}`;
    if (is >= today && dayNumber(is) === dayNumber(`${year}-${month}-01`) + n - 1 && n <= new Date(Date.UTC(year, Number(month), 0)).getUTCDate()) return is;
  }
  return null;
}

const SHARES: [number, string, string][] = [
  [1 / 4, 'a quarter', 'one time in four'], [1 / 3, 'a third', 'one time in three'], [2 / 5, 'two in five', 'two times in five'], [1 / 2, 'half', 'half the time'],
  [3 / 5, 'three in five', 'three times in five'], [2 / 3, 'two thirds', 'two times in three'], [3 / 4, 'three quarters', 'three times in four'], [4 / 5, 'four in five', 'four times in five'],
];
const nearest = (r: number) => SHARES.reduce((best, one) => (Math.abs(one[0] - r) < Math.abs(best[0] - r) ? one : best));

/** "About a third" for 12 of 36. */
export function shareWords({ yes, all }: Often): string {
  const r = yes / all;
  return r > 0.95 ? 'Nearly all' : r > 0.85 ? 'Most' : `About ${nearest(r)[1]}`;
}

/** "about one time in three", "about one time in thirty", for something that happens again and again. */
export function timesWords({ yes, all }: Often): string {
  const r = yes / all;
  if (r > 0.85) return 'nearly every time';
  if (r >= 0.22) return `about ${nearest(r)[2]}`;
  const n = all / Math.max(yes, 1);
  // rounded once: 6 of 87 is one in fifteen, not one in twenty
  const round = n > 100 ? 100 : n > 27 ? Math.round(n / 10) * 10 : n > 12.5 ? Math.round(n / 5) * 5 : Math.min(Math.round(n), 12);
  return `about one time in ${IN_WORDS[round] ?? round}`;
}
const IN_WORDS: Record<number, string> = { 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve', 15: 'fifteen', 20: 'twenty', 25: 'twenty-five', 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety', 100: 'a hundred' };

/** A date as I said it, for a list: "January 8", "May 2024". */
export const said = (day: string, today: string): string => (/^\d{4}(-\d\d(-\d\d)?)?$/.test(day) ? dateIn(day, today) : when(day));

// ---------- the rows on Me ----------

export type RowKey = 'dread' | 'wishes' | 'wanted' | 'move' | 'waiting' | 'letters';
/** A page of mine as Me sees it. `line` is what it has to say today, null when I have nothing there that is still open. `invite` is
 * what the row says before I wrote anything; without one, the page has nothing to offer yet and Me doesn't name it. `calm` is what it
 * says in a time I handle with care: what the page is, and nothing of what is on it. `used`: something of mine is or was there.
 * `half`: something of mine is typed there and not kept yet. */
export type Page = { key: RowKey; title: string; short: string; line: string | null; invite: string | null; calm: string; used: boolean; half?: true };

/** What Me shows of them, in the order they come in. A page with something open on it, or half written, has its row; the rest wait
 * behind one row that names them (`more`), also a page I used before that has nothing on it now. With nothing open anywhere the first
 * page I haven't used stands there, the same one every day. In a time I handle with care nothing is offered, every page I used has its
 * row, and no row says what is open. */
export function rowsOf(pages: Page[], _today: string, care = false): { rows: (Page & { detail: string })[]; more: (Page & { detail: string })[] } {
  const known = pages.filter(({ line, invite }) => line !== null || invite !== null).map((page) => ({ ...page, detail: care ? page.calm : (page.line ?? page.invite ?? '') }));
  const mine = known.filter(({ line, used, half }) => line !== null || half || (care && used));
  const offered = care || mine.length ? undefined : (known.find(({ used }) => !used) ?? known[0]);
  const rows = known.filter((page) => mine.includes(page) || page === offered);
  const more = known.filter((page) => !rows.includes(page));
  // one page alone takes no more room as itself than behind a row that names it
  return more.length === 1 && rows.length ? { rows: known, more: [] } : { rows, more };
}

/** "Moving, big things I want and my list": what is behind the last row. */
export function namesOf(pages: Pick<Page, 'short'>[]): string {
  const all = pages.map(({ short }) => short);
  const words = all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`;
  return words ? words[0].toUpperCase() + words.slice(1) : '';
}
