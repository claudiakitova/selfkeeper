// How people say that someone died or that it is over between two of them without the word for it: "Mom didn't wake up", «Маму не
// спасли», "Leo is my ex now", «Я ушла от Лео». Read by over.ts, for my own lines only. What is said to the person themselves is in
// quarrel.ts. The sentences they were made from, and the ordinary ones beside them, are in tests/lostwords.test.ts.
//
// Phone only.

const L = '\\p{L}';
const any = (...list: string[]) => `(?:${list.join('|')})`;
/** The sentence ends, or goes on after a comma. */
const END = '(?=[.,!;:…)]|$)';
const STOP = '(?=[.!;…]|$)';

/** A long text only around the places that matter: these expressions are slow on a phone. A piece cut off in the middle ends in " _", so that it isn't taken for the end of a sentence. */
function around(text: string, places: RegExp): string[] {
  if (text.length <= 200) return [text];
  const spans: [number, number][] = [];
  for (const { index } of text.matchAll(places)) {
    const last = spans[spans.length - 1];
    const until = text.indexOf(' ', index + 90);
    const to = until < 0 ? text.length : until;
    if (last && index - 70 <= last[1]) last[1] = to;
    else spans.push([index <= 70 ? 0 : text.lastIndexOf(' ', index - 70) + 1, to]);
  }
  return spans.map(([from, to]) => `${text.slice(from, to)}${to < text.length ? ' _' : ''}`);
}
const RUSSIAN = /[а-яё]/i;
/** One expression of a list, with a beginning that many of them have looked for once. */
function byStart(list: string[], ...starts: string[]): string {
  let left = list;
  const ways = starts.flatMap((start) => {
    const some = left.filter((one) => one.startsWith(start));
    left = left.filter((one) => !one.startsWith(start));
    return some.length ? [`${start}(?:${some.map((one) => one.slice(start.length)).join('|')})`] : [];
  });
  return [...ways, ...left].join('|');
}

// ---------- someone died: "@" stands where their name was, "@'s" for what is theirs, "%" for «мамин», «папино» ----------

/** Not "Anna's mom", "her dad", «Катин папа», «у Кати мама». */
const WHO = `@(?<!(?:${L}'s|(?<!${L})(?:his|her|their|your|whose|а|an|another|someone|его|ее|их|тво${L}+|ваш${L}*|чья|чей|чью)|${L}{2,}(?:ин|ина|ину|иной|иного)) (?:${L}+ )?@)(?<!(?<!${L})у (?!меня|нас|@)${L}+ (?:${L}+ ){0,2}@)(?<!(?<!${L})у @)`;
const JUST = '(?: (?:has|had|just|finally|suddenly|peacefully|quietly|also|really|sadly|actually))*';
const JUST_RU = '(?: (?:так|и|уже|больше|сегодня|вчера|позавчера|утром|ночью|вечером|этой|внезапно|вдруг|тихо|тоже|просто|все-таки|наконец|недавно|скоропостижно|мирно|спокойно|врачи))*';
const ILLNESS = `(?:the |a |his |her |long )*(?:cancer|leuk(?:a)?emia|lymphoma|covid|disease|illness|tumor|als|alzheimer${L}*|depression|addiction|sepsis|pneumonia)`;
const THE_BAD = '(?:the |her |his |that )*(?:surgery|operation|coma|stroke|accident|crash|night|heart attack|fall|fire|icu|anesthesia|birth)';
const SAVED_RU = any('не спасли', 'не откачали', 'не довезли', 'не (?:удалось|смогли|успели) спасти', 'спасти (?:уже )?не (?:удалось|смогли|успели)');
const HEART_RU = any('остановилось', 'не выдержало', 'отказало', 'перестало биться');
const DAYS_RU = `(?:вчера|сегодня|навсегда|в прошл${L}+|в этом|этой|этим|в \\d{4}|(?:${L}+ )?(?:год|года|лет|месяц${L}*|недел${L}+|полгода) назад|полгода назад|год назад|от рака)`;

const ORPHAN = "(?<!\\p{L})(?:(?:i|we)(?:'m| am|'re| are|'ve become| became)(?: (?:now|an|officially|really|both|all))* orphans?|(?:я|мы)(?: (?:теперь|и|уже|кругл\\p{L}+))* сирот[аы]|(?:(?:я|мы) )?осиротел[аи]?)(?!\\p{L})(?! (?:until|till|for|до|на)(?!\\p{L}))";
const ONE_BY_ONE = '(?<!\\p{L})(?:first|then|now|since|after|сначала|потом|теперь|после|вслед за) (?:(?:my|also|и) )*@';
const MACHINES = '(?:machines|life support|ventilator|respirator)';
const FROM_THEM = `от (?:аппарат${L}*(?: (?:ивл|жизнеобеспечения))?|жизнеобеспечения|ивл)${STOP}`;

const DIED = [
  `${WHO}${JUST} (?:never|didn't|did not) (?:wake|woke) up(?:${STOP}|(?=,(?! (?:so|and|but|then|until)))| (?:again|any ?more|this morning(?! (?:for|to|until|in time))|(?:from|after) ${THE_BAD}))`,
  `${WHO}${JUST} (?:didn't|did not) (?:make it|survive|pull through)(?:${END}| (?:through )?${THE_BAD}| out alive)`,
  `@'s heart(?: (?:has|had|just|finally|suddenly|simply))* (?:gave (?:out|up)|failed|stopped(?! (?:for a|when|at the)))`, `${WHO}'s body gave (?:out|up)`,
  `${WHO}${JUST} (?:slipped away${END}|slipped away (?:this|last|in|at|on|during|yesterday|today|with)|succumbed|perished|(?:was|got) killed|was murdered|was shot dead|drowned(?! (?:in (?:work|paperwork|emails|debt)|the|his|her|it|out))|overdosed|killed (?:him|her)self|took (?:his|her) own life|hanged (?:him|her)self|(?:took|drew|breathed) (?:his|her) last(?: breath)?${END}|(?:took|drew|breathed) (?:his|her) last(?: breath)? (?:at|in|this|last|on|with)|stopped breathing|left this world)`,
  `${WHO}${JUST} left us(?:${END}| (?:today|yesterday|last|this|forever|too soon|peacefully|in (?:his|her) sleep))`, `${WHO}${JUST} lost (?:his|her|the) (?:long |brave |short )*(?:battle|fight) (?:with|against|to) ${ILLNESS}`, `${WHO}${JUST} (?:went (?:peacefully|quietly|in (?:his|her) sleep|to heaven|to be with (?:god|the lord|jesus|dad|mom))|closed (?:his|her) eyes (?:forever|for good|for the last time)|was laid to rest)`,
  `${WHO}(?: is|'s)(?: now)? (?:with (?:the angels|god|jesus|the lord)|(?:at|in) a better place|no more${END}|brain dead)`, `${WHO} (?:isn't|is not|wasn't|no longer) (?:alive|(?:here )?with us any ?more|among us)`, `${WHO} was pronounced dead`,
  `can't believe (?:my )?@(?: is|'s) (?:really |actually )?(?:gone|dead)${END}`, `${WHO}(?: is|'s)(?: really| now)* (?:dead${STOP}|gone(?:${STOP}| forever| from us))`, `@'s (?:ashes|coffin|eulogy|obituary)(?!${L})`,
  `(?:couldn't|could not|didn't|failed to|unable to|weren't able to|not able to) (?:save|revive|resuscitate) (?:my |our )?@${END}`, `(?:cancer|covid|the (?:war|fire|flood|virus|disease|stroke)|a (?:heart attack|stroke|drunk driver|car|truck)) (?:took|killed|has taken) (?:my |our )?@(?:${END}| from (?:us|me)| (?:last|this|today|yesterday|in))`, `laid (?:my |our )?@ to rest`,
  `(?:@ and ${L}+|${L}+ and @) are both (?:gone|dead)(?:${END}| now)`,
  `(?:am|are|was|were|been|'m|'re) left without (?:my |our )?@${STOP}`, `(?:have|got) no @ (?:any ?more|now|left)${END}`, `(?:don't|do not) have (?:a |my |our )?@ any ?more${END}`,
  `(?:(?:turned|switched|shut) off (?:(?:the|his|her|all) )*${MACHINES}|${MACHINES} (?:was|were) (?:turned|switched|shut) off)[^@]{0,30} @ (?:was|is) gone`, `took @ off (?:the )?(?:life support|machines)${STOP}`, `@ (?:was|is) taken off (?:the )?life support${STOP}`,
];
const DIED_IN_RUSSIAN = [
  `(?<!${L})(?:остал(?:ась|ся|ись)|(?:я|мы) теперь) (?:теперь |совсем )?без (?:моей |моего |нашей |нашего )?@(?:${STOP}| навсегда)`, `(?<!${L})больше нет (?:моей |моего |нашей |нашего )?@${END}`,
  `${WHO} отключили ${FROM_THEM}`, `(?<!${L})отключили @ ${FROM_THEM}`, `(?:отключили (?:все )?аппарат${L}*|аппарат${L}* отключили)[^@]{0,30} @ уш(?:ла|ел)`,
  `${WHO}${JUST_RU} не проснул(?:ась|ся|ись)(?:${STOP}|(?=,(?! (?:и|а|но|пока|так|поэтому|пришлось)))| (?:больше|(?:после|от|из) (?:операц|нарко|инсульт|инфаркт|авари|ком[ыа])${L}*))`, `(?<!${L})не проснул(?:ась|ся) @${END}`,
  `(?:сердце @|@ сердце|% сердце|сердце у @|у @ сердце)${JUST_RU} ${HEART_RU}(?! (?:от (?:счасть|радост|восторг)|на (?:секунд|миг|мгнов))${L}*)`, `(?:у @${JUST_RU} ${HEART_RU} сердце|${HEART_RU} (?:сердце @|% сердце|сердце у @))`,
  `${WHO}${JUST_RU} уш(?:ла|ел|ли)${JUST_RU} (?:от нас${END}|из жизни|навсегда|в мир иной|в лучший мир|на небеса|к богу|вслед за|во сне)`, `${WHO}${JUST_RU} уш(?:ла|ел)(?: ${L}+)?[.,!…]+ (?:(?:очень|так|совсем) )?(?:тихо(?=,? (?:во сне|без|и |спокойно|как))|во сне|(?:спокойно|мирно|легко|навсегда)${END}|без (?:боли|мучений)|(?:ей|ему) было \\d|(?:ее|его) больше|больше (?:ее|его)|царств|светлая|вечная|не верю|не могу поверить)`,
  `(?<!${L})${SAVED_RU} (?:мою |моего |нашу |нашего )?@${END}`, `${WHO}${JUST_RU} ${SAVED_RU}(?! (?:от|из|до) )`,
  `${WHO}${JUST_RU} (?:(?:больше )?нет (?:больше )?(?:в живых|на (?:этом )?свете)|нет больше с нами)`, `${WHO} (?:уже )?больше (?:нет с нами|с нами нет|нет${END})`, `(?<!${L})нет больше (?:моей |моего |нашей |нашего )?@${END}`, `(?<!${L})(?<!(?<!${L})у (?!меня|нас)${L}+ )не стало (?:моей |моего |нашей |нашего )?@`, `${WHO}${JUST_RU} не стало(?! (?:лучше|хуже|легче))`,
  `${WHO}${JUST_RU} (?:(?:отмучил|упокоил|преставил|повесил|застрелил)(?:ся|ась)|отош(?:ла|ел) в (?:мир иной|лучший мир)|покинул[аи]? (?:нас|этот мир)|покончил[аи]? с (?:собой|жизнью)|перестал[аи]? дышать|сгорел[аи]? от|разбил(?:ся|ась|ись) (?:насмерть|в (?:авари|авиакат|дтп)${L}*)|утонул[аи]?(?! в (?:работ|дел|бумаг|книг|диван|подушк|кресл)${L}*)|проиграл[аи]? (?:битву |борьбу )?(?:с |со )?рак${L}*|не выжил[аи]?|не пережил[аи]? (?:операц|инсульт|инфаркт|авари|эту ночь|ночь)${L}*|(?:сделал|испустил)[аи]? последний вздох|убит[аы]?(?! горем)|убили)`,
  `(?<!${L})убили (?:мою |моего )?@`, `(?<!${L})(?:рак|болезнь|инсульт|инфаркт|ковид|война|вирус) (?:забрал[аи]?|унес(?:ла|ли)?|убил[аи]?) (?:у (?:меня|нас) )?(?:мою |моего |нашу |нашего )?@`, `(?<!${L})потерял[аи]? (?:мою |моего |нашу |нашего |свою |своего )?@(?:${STOP}| ${DAYS_RU})`, `@ в последний путь`,
];
const [DIED_EN, DIED_RU] = [DIED, DIED_IN_RUSSIAN].map((list) => new RegExp(byStart(list, WHO, `(?<!${L})`), 'u'));
const ORPHANED = new RegExp(`${ORPHAN}[^.!?]{0,40}?${ONE_BY_ONE}|${ONE_BY_ONE}[^.!?]{0,30}[.!,;] (?:and |so |now |и |а |теперь )*${ORPHAN}`, 'u');
/** The cheap look before it. */
const MAY_DIE = /gone|ashes|coffin|eulogy|obituary|orphan|both|without|have|got|support|machines|ventilator|respirator|сирот|без|отключ|wake|woke|make it|survive|pull through|heart|gave|slipped|succumb|perish|killed|murder|shot|drown|overdos|own life|hanged|last|breath|left|lost|peacefully|quietly|sleep|heaven|to be with|to rest|angels|god|jesus|lord|better place|no more|dead|alive|with us|among us|save|revive|resusc|took|taken|просн|сердц|уш[ел]|спас|откач|довез|живых|свете|нет|стало|мучил|коил|ставил|весил|стрелил|мир|покинул|покончил|дышать|сгорел|разбил|утонул|рак|выжил|пережил|вздох|уби|забрал|унес|потерял|путь/;
/** It wasn't so, wasn't meant so, or was on a screen. */
const NOT_SO = new RegExp(`(?<!${L})(?:if|would|could have|almost|nearly|as if|pretend${L}*|imagin${L}*|afraid|scared|fear${L}*|dream${L}*|nightmares?|films?|movies?|books?|novel|episode|season|series|character|game|если|бы|чуть|едва|словно|будто|боюсь|боял${L}*|представ${L}+|приснил${L}*|снил${L}*|сон|фильм${L}*|сериал${L}*|книг${L}*|кино|сери[ияю]|роман${L}*|игр[аеыу]|персонаж${L}*|геро${L}+)(?!${L})`, 'u');
/** Who doesn't make it to dinner is late. */
const LATE = /(?<!\p{L})(?:train|flight|plane|bus|traffic|party|dinner|lunch|brunch|meeting|deadline|exam|game|concert|cut|finals?|interview|late|work|show|tickets?|wedding|practice|class|snow)(?!\p{L})/u;
/** "We lost Mom, found her at the cheese." */
export const WAS_FOUND = /(?<!\p{L})(?:(?:found|spotted|met) (?:him|her|them)|there (?:he|she) was|наш(?:[её]л|ла|ли) (?:е[её]|его|их)|наш(?:[её]л|л[аи])с[яь]|потом наш[её]?л\p{L}*)(?!\p{L})/iu;

/** Whether a line says it of whoever the "@" in it stands for. Small letters, «ё» as «е». */
export function diedSo(line: string): boolean {
  if (!line.includes('@') && !line.includes('%')) return false;
  if (!MAY_DIE.test(line) || !around(line, /[@%]/g).some((part) => (/[a-z]/.test(part) && DIED_EN.test(part)) || (RUSSIAN.test(part) && DIED_RU.test(part)) || (/orphan|сирот/.test(part) && ORPHANED.test(part))) || NOT_SO.test(line)) return false;
  if (/(?:make it|survive|pull through)/.test(line) && LATE.test(line)) return false;
  return !(/lost|потерял/.test(line) && WAS_FOUND.test(line));
}

// ---------- it is over between someone and me ----------

const NAME = `(?<!${L}|['’-])(${L}[${L}-]+)(?![${L}-])(?: (\\p{Lu}[${L}-]+)(?![${L}-]))?`;
const NOW = "(?:(?:'s|'ve|'re)?(?: (?:has|have|is|are|was|were|just|finally|now|officially|really|already|both|наконец|вчера|сегодня|уже|теперь|вс[её]-таки|окончательно|вроде|больше))*)";
const WHEN = `(?:${END}| (?:for good|today|yesterday|tonight|last|this|because|навсегда|насовсем|вчера|сегодня|окончательно|на прошлой|в прошл${L}+|год назад|месяц назад|неделю назад)(?!${L}))`;
const EX = `ex(?:-?(?:husband|wife|boyfriend|girlfriend|partner|fianc[eé]e?))?(?!${L}|-)`;
const NOT_US = any("(?:are|were) (?:not|no longer)", "aren't", "weren't", "haven't been");
const THEIR_THINGS = '(?:all )?(?:his|her) (?:things|stuff|clothes|bags|belongings)';
/** What a guest does too: leaving at eight, or late. */
const AS_A_GUEST = `(?! (?:в (?:\\d|час|два|три|четыре|пять|шесть|семь|восемь|девять|десять|один|пол)|поздно|рано|домой|около|под|утром|вечером|ночью|только|довольн)${L}*)`;
const ANOTHER = `друг(?:ой|ому|им)(?:${END}| (?:женщин|девушк|мужчин|парн)${L}*)`;
/** "Leo slammed the door and": what they did before it, with nobody else named. */
const AND_THEN = '(?:(?!and |и |\\p{Lu})[^\\s.,!?;:]+ ){1,6}(?:and|и)(?: (?:then|just|finally|he|she|потом|просто))*';

/** Said of us in so many words: whoever it names is the one. */
const SURE = [
  `${NAME}${NOW} my ${EX}`, `(?<!${L})[Mm]y ${EX},? (\\p{Lu}[${L}-]+)`,
  `${NAME} and (?:I|i|me)${NOW} (?:called it (?:quits|a day${END})|parted ways|went our separate ways|(?:over|history|through|finished|done)${WHEN}|(?:ended (?:it|things|our (?:relationship|marriage|engagement))|broke (?:it|things) off)(?! (?:with|by|on|at)(?!${L}))|decided to (?:split up|separate|part|divorce|get divorced|break up|end (?:it|things))|(?:not|no longer) (?:together|a couple|an item|married|seeing each other|dating|living together)${WHEN})`,
  `${NAME} and (?:I|i|me) ${NOT_US} (?:together|a couple|an item|married|seeing each other|dating|living together)(?:${WHEN}| any ?more)`,
  `(?<!${L})(?:I|i)(?:'ve|'m| have| am)?(?: (?:just|finally|really|actually))* (?:left|leaving) ${NAME}${WHEN}`, `(?<!${L})(?:I|i)(?:'ve| have)?(?: (?:just|finally))* told ${NAME} (?:that )?(?:it(?:'s| is| was)|we(?:'re| are| were)) (?:all )?(?:over|done|through|finished)${END}`,
  `(?<!${L})(?:(?:[Ee]nded|[Bb]roke off) (?:it|things) with|[Dd]umped|(?:[Ii]t's|[Ii]t is|[Ii]'m) (?:all )?(?:over|done|through|finished) with) ${NAME}${WHEN}`,
  `${NAME}${NOW} (?:left me for|broke up with me|walked out on me|leaving me|done with me${END})`, `${NAME} (?:doesn't|does not|didn't) (?:love me|want to be with me|want me)(?: any ?more)?${WHEN}`, `${NAME}${NOW} stopped loving me`,
  `${NAME} and (?:I|i|me)${NOW} (?:no more${END}|a thing of the past)`, `(?<!${L})(?:I|i)(?:'ve| have)?(?: (?:just|finally))* (?:ran away|escaped|fled|got away)(?: from)? ${NAME}(?:${WHEN}|,? with (?:one|a|my|our|the|only|just|nothing|two)(?!${L}))`, `(?<!${L})(?:[Ff]iled|[Ff]iling) for (?:a )?divorce (?:from|against) ${NAME}`,
  `(?<!${L})end of (?:me and ${NAME}|${NAME} and me)${END}`,
];
const SURE_IN_RUSSIAN = [
  `(?<!${L})(?:[Сс]бежал|[Уу]бежал)[аи]? от ${NAME}(?:${WHEN}| ночью|,? с (?:одной|одним|детьми|кошк|котом|собак))`, `(?<!${L})(?:[Пп]одал[аи]?|[Пп]одаю) на развод со? ${NAME}`,
  `(?<!${L})[Уу]ш(?:ла|[её]л) от ${NAME}(?: (?:ночью|вчера|сегодня|утром|вечером))*,? (?:с (?:кошк|кот|собак|реб|дет|сын|доч|малыш|вещ|чемодан|сумк|одн)|в ч[её]м (?:был|сто)|к маме|и (?:больше )?не вернусь)`,
  `(?<!${L})[Мм]ы (?:со?|и) ${NAME}${NOW} (?:не (?:вместе|пара|муж|жив[её]м вместе|встречаемся)${WHEN}|разбежались|разъехались|решили (?:разойтись|расстаться|разъехаться|развестись|разбежаться|пожить отдельно))`, `${NAME} и я${NOW} (?:не (?:вместе|пара)${WHEN}|разбежались|разъехались|расстались)`,
  `(?<!${L})(?:[Уу] (?:нас|меня) со?|[Мм]ежду мной и) ${NAME}${NOW} вс[её]${NOW} (?:кончено|закончено|закончилось|кончилось)`, `(?<!${L})[Сс]о? ${NAME}${NOW} (?:покончено|вс[её] (?:кончено|закончено|закончилось))`,
  `${NAME}${NOW} меня${NOW} (?:бросил[аи]?|разлюбил[аи]?|не любит(?! ${L}+ть)|выгнал[аи]?)(?! (?:в|на|из|со?) (?:вод|снег|бассейн|магазин)${L}*)`, `${NAME}${NOW} (?:бросил[аи]? меня|разлюбил[аи]? меня|не любит меня(?! ${L}+ть)|уш(?:[её]л|ла) от меня${AS_A_GUEST}|уходит от меня|от меня${NOW} уш(?:[её]л|ла) к ${ANOTHER})`, `${NAME} (?:сказал[аи]?|призна(?:лся|лась)|говорит),? что${NOW} (?:меня${NOW} не любит|не любит меня)`,
  `${NAME},?(?: \\p{Pd})?${NOW} (?:мой|моя) бывш(?:ий|ая)(?:${WHEN}| (?:муж|парень|жена|девушка))`, `(?<!${L})[Мм]о(?:й|я|его|ей|им|ю) бывш(?:ий|ая|его|ей|им|ую)(?: (?:муж|жен|парн|парень|девушк)${L}*)?,? (\\p{Lu}[${L}-]+)`,
  `(?<!${L})(?:[Пп]орвал[аи]?|[Рр]азбежал(?:ась|ся|ись)|[Рр]азъехал(?:ась|ся|ись)) со? ${NAME}`,
];
/** "Leo took the dog and left me". */
const AFTER_ALL = [`${NAME} ${AND_THEN} (?:walked out on me|broke up with me|left me${WHEN}|бросил[аи]? меня|меня бросил[аи]?|уш(?:[её]л|ла) (?:от меня${AS_A_GUEST}|к ${ANOTHER}))`];
/** "Leo packed while I was at work. He is not coming back." */
const NOT_BACK = [`${NAME}(?!'s)[^.!?;]{0,70}[.!?;,]+ (?:(?:[Hh]e|[Ss]he)(?:(?:'s| is) (?:not|never) coming back| isn't coming back)|(?:[Оо]н|[Оо]на) (?:уже |больше )*не верн[её]тся)${END}`];
/** What a guest, a friend or a son does too: only of the one I live with, or of someone close who went silent then. */
const LIKELY = [
  `${NAME}${NOW} (?:(?:ended (?:it|things)|broke (?:it|things) off)(?:${WHEN}| (?:with me|between us|over the phone|by text))|walked out${WHEN}|left for (?:another|someone|somebody) ${L}+|(?:met|found|seeing) (?:someone|somebody) else|filed for divorce|packed (?:his|her) (?:bags|things|stuff)(?: and (?:left|walked out|moved out|went))?${END}|wants (?:a divorce|out${END}|to (?:break up|split up|separate|end it)|(?:us )?to (?:just )?be (?:just )?friends))`,
  `(?<!${L})(?:kicked|threw) ${NAME} out${WHEN}`,
  `${NAME}${NOW} (?:took|got|packed|moved|collected|picked up|came (?:for|to (?:get|collect|pick up))) ${THEIR_THINGS}(?: (?:out|away|back|today|yesterday|and left))*[.,!;]+ (?:(?:[Aa]nd|[Ss]o|[Nn]ow) )?(?:[Ww]e(?:'re| are)|[Ii]t(?:'s| is)) (?:all |now |finally )?(?:over|done|finished|through)${STOP}`,
  `(?:(?<!${L})(?:[Ii]|[Ww]e)(?:'ve| have)?(?: (?:just|finally|already))* (?:asked|told)|(?<!${L})(?:Asked|Told)) ${NAME} to (?:leave|move out|get out|pack (?:up|${THEIR_THINGS}))(?:${END}| and (?:he|she)(?:'s gone| is gone| did| left| went))`, `${NAME} and (?:I|i|me)[.,:]* [Tt]hat(?:'s| is| was) it${END}`,
  `${NAME}${NOW} (?:(?:lives|living|sleeps|sleeping|moved in|ran off|run off|went off|gone off|left|in love) )?with (?:someone else|somebody else|another (?:woman|man|girl|guy))(?:${END}| now)`,
];
const LIKELY_IN_RUSSIAN = [
  `(?<!${L})(?:[Мм]ы|[Уу] (?:нас|меня)) со? ${NAME}(?:,| \\p{Pd})? вс[её](?:${STOP}|,? (?:конец|хватит|точка)(?!${L}))`, `(?<!${L})Со? ${NAME}(?: \\p{Pd})? вс[её]${STOP}`,
  `${NAME}${NOW} (?:забрал|вывез|собрал)[аи]? (?:все )?(?:свои )?(?:вещи|одежду|чемодан${L}*)(?:,? и (?:уш(?:[её]л|ла)|съехал[аи]?))?[.,!;]+ (?:(?:[Мм]ежду нами|[Уу] нас) )?(?:[Вв]с[её](?: кончено|${STOP})|[Ээ]то (?:был )?конец|[Кк]онец|[Мм]ы расстались)`, `${NAME}${NOW} (?:забрал|вывез)[аи]? (?:все )?(?:свои )?(?:вещи|одежду|чемодан${L}*),? и (?:уш(?:[её]л|ла)|съехал[аи]?)${END}`,
  `(?<!${L})(?<!\\p{Lu}${L}+ )(?:[Пп]опросил|[Вв]елел)[аи]? ${NAME} (?:уйти|съехать|собрать (?:свои )?вещи)(?:${END}| и (?:он|она|уйти|съехать)(?!${L}))`, `(?<!${L})(?<!\\p{Lu}${L}+ )[Вв]ыставил[аи]? ${NAME}(?:${END}| за дверь| вон| из (?:дома|квартиры))`,
  `${NAME}${NOW} от меня${NOW} (?:уш(?:[её]л|ла)|съехал[аи]?)${WHEN}`, `(?<!${L})[Оо]т меня${NOW} (?:уш(?:[её]л|ла)|съехал[аи]?) ${NAME}${WHEN}`, `${NAME}${NOW} (?:жив[её]т |спит )?с ${ANOTHER}`,
  `(?<!${L})(?:[Уу]шла|[Уу]ш[её]л|[Уу]хожу) от ${NAME}${WHEN}`, `(?<!${L})[Бб]росил[аи]? ${NAME}${WHEN}`, `(?<!${L})[Вв]ыгнал[аи]? ${NAME}(?:${WHEN}| из (?:дома|квартиры))`,
  `${NAME}${NOW} (?:уш(?:[её]л|ла) (?:к друг(?:ой|ому)|из семьи|насовсем|навсегда)|собрал[аи]? (?:свои )?(?:вещи|чемодан${L}*)(?:,? и уш(?:[её]л|ла))?${END}|съехал[аи]?${WHEN}|подал[аи]? на развод|встретил[аи]? друг(?:ую|ого)${END}|наш(?:[её]л|ла) (?:себе )?друг(?:ую|ого)${END}|хочет (?:развода|развестись|расстаться|разойтись)|предложил[аи]? (?:расстаться|разойтись|остаться друзьями))`,
];
/** "Anna and I don't talk anymore": a quarrel, as a rule, that is over by next week. It says something only of whoever went silent then, and no
 * longer when they write again. */
const NO_TALK = `(?:not|don't|do not|aren't|are not|haven't|no longer|stopped)(?: really)? (?:talk(?:ing|ed)?|speak(?:ing)?|spoken|in touch|on speaking terms)(?: to each other| at all)?(?: any ?more)?${WHEN}`;
const SILENT = [
  `${NAME} and (?:I|i|me)${NOW} ${NO_TALK}`, `${NAME}${NOW} (?:doesn't talk to me|doesn't speak to me|stopped (?:talking|speaking) to me|not (?:talking|speaking) to me)(?: any ?more)?${WHEN}`, `(?<!${L})[Ii](?:'ve)? (?:don't (?:talk|speak) to ${NAME} any ?more|stopped (?:talking|speaking) to ${NAME})${WHEN}`,
];
const SILENT_IN_RUSSIAN = [
  `(?<!${L})(?:[Мм]ы|[Яя]) (?:со?|и) ${NAME}${NOW} (?:не (?:общаемся|разговариваем|общаюсь|разговариваю)|перестал[аи]? (?:общаться|разговаривать))${WHEN}`, `(?<!${L})[Яя]${NOW} (?:не (?:общаюсь|разговариваю)|перестала? (?:общаться|разговаривать)) со? ${NAME}${WHEN}`,
  `${NAME}${NOW} (?:со мной${NOW} не (?:общается|разговаривает)|не (?:общается|разговаривает) со мной|перестала? (?:со мной (?:общаться|разговаривать)|(?:общаться|разговаривать) со мной))${WHEN}`,
];
/** «Лео ушёл.» and nothing more: to the store, as a rule. */
const MAYBE_IN_RUSSIAN = [`${NAME}${NOW} уш(?:[её]л|ла)${STOP}`];
const [SURE_EN, AFTER_ALL_RE, NOT_BACK_RE, LIKELY_EN, SILENT_EN, SURE_RU, LIKELY_RU, SILENT_RU, MAYBE_RU] = [SURE, AFTER_ALL, NOT_BACK, LIKELY, SILENT, SURE_IN_RUSSIAN, LIKELY_IN_RUSSIAN, SILENT_IN_RUSSIAN, MAYBE_IN_RUSSIAN].map((list) => new RegExp(byStart(list, `${NAME}${NOW}`, NAME, `(?<!${L})`), 'gu'));
/** The words they are made of, for a long text. */
const PLACES = /(?:^|[^a-zа-яё])(?:(?:called it|ways|over|history|through|finished|done|ended|broke|decided|together|a couple|an item|married|seeing|dating|living|left|leaving|dumped|walked|love me|loving me|want|kicked|threw|filed|packed|someone|somebody|another|things|stuff|clothes|asked|told|no more|the past|end of|that's it|talk|talking|speak|speaking|spoken|in touch|ran away|fled|escaped|got away|coming back)(?![a-z])|ex(?![a-z])|вместе|пара |муж|жив[её]м|встреча|встретил|разбежал|разъехал|решили|расста|разойтись|конч|бросил|любит|любил|выгнал|уш[её]л|ушла|ухо[дж]|бывш|порвал|собрал|съехал|развод|нашел|нашёл|нашла|друг|вс[её](?![а-яё])|забрал|вывез|попросил|велел|выставил|общ[ае]|разговар|сбежал|убежал|верн[её]тся)/gi;

export type PartedFrom = [first: string, last?: string];
const named = (parts: string[], words: RegExp): PartedFrom[] => parts.flatMap((text) => [...text.matchAll(words)].map((found) => found.slice(1).filter((one) => one !== undefined) as PartedFrom));
/** Whom a line says I parted from. `likely` when others are said to do the same, `silent` when we only
 * don't talk, `maybe` when it is only said that they left. */
export function partedSo(text: string): { sure: PartedFrom[]; likely: PartedFrom[]; silent: PartedFrom[]; maybe: PartedFrom[] } {
  const parts = around(text, PLACES);
  const [inEnglish, inRussian] = [/[a-z]{2}/i, RUSSIAN].map((letters) => parts.filter((part) => letters.test(part))); // hardly ever both
  const having = (words: RegExp, some = parts) => some.filter((part) => words.test(part)); // each only where it can be: they are slow
  const quiet = having(/talk|spe?ok|speak|touch|общ|разговар/i);
  return {
    sure: [...named(inEnglish, SURE_EN), ...named(inRussian, SURE_RU), ...named(having(/ and [^.!?]*(?:on|with|left) me| и [^.!?]*(?:меня|к друг)/), AFTER_ALL_RE)],
    likely: [
      ...named(having(/ended|broke|walked|left (?:for|with)|else|filed|packed|wants|kicked|threw|things|stuff|clothes|bags|belongings|[Aa]sked|[Tt]old|[Tt]hat|another/, inEnglish), LIKELY_EN),
      ...named(having(/[Вв]с[её](?!\p{L})|забрал|вывез|собрал|[Пп]опросил|[Вв]елел|[Вв]ыставил|[Уу]ш[её]л|[Уу]шла|[Уу]хожу|ъехал|друг|[Бб]росил|[Вв]ыгнал|развод|развести|хочет|предложил/u, inRussian), LIKELY_RU),
      ...named(having(/coming back|не верн[её]тся/), NOT_BACK_RE),
    ],
    silent: quiet.length ? [...named(quiet, SILENT_EN), ...named(quiet, SILENT_RU)] : [],
    maybe: named(having(/уш[её]л|ушла/, inRussian), MAYBE_RU),
  };
}
