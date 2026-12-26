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

const DIED = [
  `${WHO}${JUST} (?:never|didn't|did not) (?:wake|woke) up(?:${STOP}|(?=,(?! (?:so|and|but|then|until)))| (?:again|any ?more|this morning(?! (?:for|to|until|in time))|(?:from|after) ${THE_BAD}))`,
  `${WHO}${JUST} (?:didn't|did not) (?:make it|survive|pull through)(?:${END}| (?:through )?${THE_BAD}| out alive)`,
  `@'s heart(?: (?:has|had|just|finally|suddenly|simply))* (?:gave (?:out|up)|failed|stopped(?! (?:for a|when|at the)))`, `${WHO}'s body gave (?:out|up)`,
  `${WHO}${JUST} (?:slipped away${END}|slipped away (?:this|last|in|at|on|during|yesterday|today|with)|succumbed|perished|(?:was|got) killed|was murdered|was shot dead|drowned(?! (?:in (?:work|paperwork|emails|debt)|the|his|her|it|out))|overdosed|killed (?:him|her)self|took (?:his|her) own life|hanged (?:him|her)self|(?:took|drew|breathed) (?:his|her) last(?: breath)?${END}|(?:took|drew|breathed) (?:his|her) last(?: breath)? (?:at|in|this|last|on|with)|stopped breathing|left this world)`,
  `${WHO}${JUST} left us(?:${END}| (?:today|yesterday|last|this|forever|too soon|peacefully|in (?:his|her) sleep))`, `${WHO}${JUST} lost (?:his|her|the) (?:long |brave |short )*(?:battle|fight) (?:with|against|to) ${ILLNESS}`, `${WHO}${JUST} (?:went (?:peacefully|quietly|in (?:his|her) sleep|to heaven|to be with (?:god|the lord|jesus|dad|mom))|closed (?:his|her) eyes (?:forever|for good|for the last time)|was laid to rest)`,
  `${WHO}(?: is|'s)(?: now)? (?:with (?:the angels|god|jesus|the lord)|(?:at|in) a better place|no more${END}|brain dead)`, `${WHO} (?:isn't|is not|wasn't|no longer) (?:alive|(?:here )?with us any ?more|among us)`, `${WHO} was pronounced dead`,
  `(?:couldn't|could not|didn't|failed to|unable to|weren't able to|not able to) (?:save|revive|resuscitate) (?:my |our )?@${END}`, `(?:cancer|covid|the (?:war|fire|flood|virus|disease|stroke)|a (?:heart attack|stroke|drunk driver|car|truck)) (?:took|killed|has taken) (?:my |our )?@(?:${END}| from (?:us|me)| (?:last|this|today|yesterday|in))`, `laid (?:my |our )?@ to rest`,
];
const DIED_IN_RUSSIAN = [
  `${WHO}${JUST_RU} не проснул(?:ась|ся|ись)(?:${STOP}|(?=,(?! (?:и|а|но|пока|так|поэтому|пришлось)))| (?:больше|(?:после|от|из) (?:операц|нарко|инсульт|инфаркт|авари|ком[ыа])${L}*))`, `(?<!${L})не проснул(?:ась|ся) @${END}`,
  `(?:сердце @|@ сердце|% сердце|сердце у @|у @ сердце)${JUST_RU} ${HEART_RU}(?! (?:от (?:счасть|радост|восторг)|на (?:секунд|миг|мгнов))${L}*)`, `(?:у @${JUST_RU} ${HEART_RU} сердце|${HEART_RU} (?:сердце @|% сердце|сердце у @))`,
  `${WHO}${JUST_RU} уш(?:ла|ел|ли)${JUST_RU} (?:от нас${END}|из жизни|навсегда|в мир иной|в лучший мир|на небеса|к богу|вслед за|во сне)`, `${WHO}${JUST_RU} уш(?:ла|ел)(?: ${L}+)?[.,!…]+ (?:(?:очень|так|совсем) )?(?:тихо(?=,? (?:во сне|без|и |спокойно|как))|во сне|(?:спокойно|мирно|легко|навсегда)${END}|без (?:боли|мучений)|(?:ей|ему) было \\d|(?:ее|его) больше|больше (?:ее|его)|царств|светлая|вечная|не верю|не могу поверить)`,
  `(?<!${L})${SAVED_RU} (?:мою |моего |нашу |нашего )?@${END}`, `${WHO}${JUST_RU} ${SAVED_RU}(?! (?:от|из|до) )`,
  `${WHO}${JUST_RU} (?:(?:больше )?нет (?:больше )?(?:в живых|на (?:этом )?свете)|нет больше с нами)`, `${WHO} (?:уже )?больше (?:нет с нами|с нами нет|нет${END})`, `(?<!${L})нет больше (?:моей |моего |нашей |нашего )?@${END}`, `(?<!${L})(?<!(?<!${L})у (?!меня|нас)${L}+ )не стало (?:моей |моего |нашей |нашего )?@`, `${WHO}${JUST_RU} не стало(?! (?:лучше|хуже|легче))`,
  `${WHO}${JUST_RU} (?:(?:отмучил|упокоил|преставил|повесил|застрелил)(?:ся|ась)|отош(?:ла|ел) в (?:мир иной|лучший мир)|покинул[аи]? (?:нас|этот мир)|покончил[аи]? с (?:собой|жизнью)|перестал[аи]? дышать|сгорел[аи]? от|разбил(?:ся|ась|ись) (?:насмерть|в (?:авари|авиакат|дтп)${L}*)|утонул[аи]?(?! в (?:работ|дел|бумаг|книг|диван|подушк|кресл)${L}*)|проиграл[аи]? (?:битву |борьбу )?(?:с |со )?рак${L}*|не выжил[аи]?|не пережил[аи]? (?:операц|инсульт|инфаркт|авари|эту ночь|ночь)${L}*|(?:сделал|испустил)[аи]? последний вздох|убит[аы]?(?! горем)|убили)`,
  `(?<!${L})убили (?:мою |моего )?@`, `(?<!${L})(?:рак|болезнь|инсульт|инфаркт|ковид|война|вирус) (?:забрал[аи]?|унес(?:ла|ли)?|убил[аи]?) (?:у (?:меня|нас) )?(?:мою |моего |нашу |нашего )?@`, `(?<!${L})потерял[аи]? (?:мою |моего |нашу |нашего |свою |своего )?@(?:${STOP}| ${DAYS_RU})`, `@ в последний путь`,
];
const [DIED_EN, DIED_RU] = [DIED, DIED_IN_RUSSIAN].map((list) => new RegExp(byStart(list, WHO, `(?<!${L})`), 'u'));
/** The cheap look before it. */
const MAY_DIE = /wake|woke|make it|survive|pull through|heart|gave|slipped|succumb|perish|killed|murder|shot|drown|overdos|own life|hanged|last|breath|left|lost|peacefully|quietly|sleep|heaven|to be with|to rest|angels|god|jesus|lord|better place|no more|dead|alive|with us|among us|save|revive|resusc|took|taken|просн|сердц|уш[ел]|спас|откач|довез|живых|свете|нет|стало|мучил|коил|ставил|весил|стрелил|мир|покинул|покончил|дышать|сгорел|разбил|утонул|рак|выжил|пережил|вздох|уби|забрал|унес|потерял|путь/;
/** It wasn't so, wasn't meant so, or was on a screen. */
const NOT_SO = new RegExp(`(?<!${L})(?:if|would|could have|almost|nearly|as if|pretend${L}*|imagin${L}*|afraid|scared|fear${L}*|dream${L}*|nightmares?|films?|movies?|books?|novel|episode|season|series|character|game|если|бы|чуть|едва|словно|будто|боюсь|боял${L}*|представ${L}+|приснил${L}*|снил${L}*|сон|фильм${L}*|сериал${L}*|книг${L}*|кино|сери[ияю]|роман${L}*|игр[аеыу]|персонаж${L}*|геро${L}+)(?!${L})`, 'u');
/** Who doesn't make it to dinner is late. */
const LATE = /(?<!\p{L})(?:train|flight|plane|bus|traffic|party|dinner|lunch|brunch|meeting|deadline|exam|game|concert|cut|finals?|interview|late|work|show|tickets?|wedding|practice|class|snow)(?!\p{L})/u;
/** "We lost Mom, found her at the cheese." */
export const WAS_FOUND = /(?<!\p{L})(?:(?:found|spotted|met) (?:him|her|them)|there (?:he|she) was|наш(?:[её]л|ла|ли) (?:е[её]|его|их)|наш(?:[её]л|л[аи])с[яь]|потом наш\p{L}+)(?!\p{L})/iu;

/** Whether a line says it of whoever the "@" in it stands for. Small letters, «ё» as «е». */
export function diedSo(line: string): boolean {
  if (!line.includes('@') && !line.includes('%')) return false;
  if (!MAY_DIE.test(line) || !around(line, /[@%]/g).some((part) => (/[a-z]/.test(part) && DIED_EN.test(part)) || (RUSSIAN.test(part) && DIED_RU.test(part))) || NOT_SO.test(line)) return false;
  if (/(?:make it|survive|pull through)/.test(line) && LATE.test(line)) return false;
  return !(/lost|потерял/.test(line) && WAS_FOUND.test(line));
}

// ---------- it is over between someone and me ----------

const NAME = `(?<!${L}|['’-])(${L}[${L}-]+)(?![${L}-])(?: (\\p{Lu}[${L}-]+)(?![${L}-]))?`;
const NOW = "(?:(?:'s|'ve|'re)?(?: (?:has|have|is|are|was|were|just|finally|now|officially|really|already|both|наконец|вчера|сегодня|уже|теперь|вс[её]-таки|окончательно|вроде|больше))*)";
const WHEN = `(?:${END}| (?:for good|today|yesterday|tonight|last|this|because|навсегда|насовсем|вчера|сегодня|окончательно|на прошлой|в прошл${L}+|год назад|месяц назад|неделю назад)(?!${L}))`;
const EX = `ex(?:-?(?:husband|wife|boyfriend|girlfriend|partner|fianc[eé]e?))?(?!${L}|-)`;
const NOT_US = any("(?:are|were) (?:not|no longer)", "aren't", "weren't", "haven't been");

/** Said of us in so many words: whoever it names is the one. */
const SURE = [
  `${NAME}${NOW} my ${EX}`, `(?<!${L})[Mm]y ${EX},? (\\p{Lu}[${L}-]+)`,
  `${NAME} and (?:I|i|me)${NOW} (?:called it (?:quits|a day${END})|parted ways|went our separate ways|(?:over|history|through|finished|done)${WHEN}|(?:ended (?:it|things|our (?:relationship|marriage|engagement))|broke (?:it|things) off)(?! (?:with|by|on|at)(?!${L}))|decided to (?:split up|separate|part|divorce|get divorced|break up|end (?:it|things))|(?:not|no longer) (?:together|a couple|an item|married|seeing each other|dating|living together)${WHEN})`,
  `${NAME} and (?:I|i|me) ${NOT_US} (?:together|a couple|an item|married|seeing each other|dating|living together)(?:${WHEN}| any ?more)`,
  `(?<!${L})(?:I|i)(?:'ve|'m| have| am)?(?: (?:just|finally|really|actually))* (?:left|leaving) ${NAME}${WHEN}`, `(?<!${L})(?:I|i)(?:'ve| have)?(?: (?:just|finally))* told ${NAME} (?:that )?(?:it(?:'s| is| was)|we(?:'re| are| were)) (?:all )?(?:over|done|through|finished)${END}`,
  `(?<!${L})(?:(?:[Ee]nded|[Bb]roke off) (?:it|things) with|[Dd]umped|(?:[Ii]t's|[Ii]t is|[Ii]'m) (?:all )?(?:over|done|through|finished) with) ${NAME}${WHEN}`,
  `${NAME}${NOW} (?:left me for|broke up with me|walked out on me|leaving me|done with me${END})`, `${NAME} (?:doesn't|does not|didn't) (?:love me|want to be with me|want me)(?: any ?more)?${WHEN}`, `${NAME}${NOW} stopped loving me`,
];
const SURE_IN_RUSSIAN = [
  `(?<!${L})[Мм]ы (?:со?|и) ${NAME}${NOW} (?:не (?:вместе|пара|муж|жив[её]м вместе|встречаемся)${WHEN}|разбежались|разъехались|решили (?:разойтись|расстаться|разъехаться|развестись|разбежаться|пожить отдельно))`, `${NAME} и я${NOW} (?:не (?:вместе|пара)${WHEN}|разбежались|разъехались|расстались)`,
  `(?<!${L})(?:[Уу] (?:нас|меня) со?|[Мм]ежду мной и) ${NAME}${NOW} вс[её]${NOW} (?:кончено|закончено|закончилось|кончилось)`, `(?<!${L})[Сс]о? ${NAME}${NOW} (?:покончено|вс[её] (?:кончено|закончено|закончилось))`,
  `${NAME}${NOW} меня${NOW} (?:бросил[аи]?|разлюбил[аи]?|не любит(?! ${L}+ть)|выгнал[аи]?)(?! (?:в|на|из|со?) (?:вод|снег|бассейн|магазин)${L}*)`, `${NAME}${NOW} (?:бросил[аи]? меня|разлюбил[аи]? меня|не любит меня(?! ${L}+ть)|уш(?:[её]л|ла) от меня|уходит от меня)`, `${NAME} (?:сказал[аи]?|призна(?:лся|лась)|говорит),? что${NOW} (?:меня${NOW} не любит|не любит меня)`,
  `${NAME},?(?: \\p{Pd})?${NOW} (?:мой|моя) бывш(?:ий|ая)(?:${WHEN}| (?:муж|парень|жена|девушка))`, `(?<!${L})[Мм]о(?:й|я|его|ей|им|ю) бывш(?:ий|ая|его|ей|им|ую)(?: (?:муж|жен|парн|парень|девушк)${L}*)?,? (\\p{Lu}[${L}-]+)`,
  `(?<!${L})(?:[Пп]орвал[аи]?|[Рр]азбежал(?:ась|ся|ись)|[Рр]азъехал(?:ась|ся|ись)) со? ${NAME}`,
];
/** What a guest, a friend or a son does too: only of the one I live with, or of someone close who went silent then. */
const LIKELY = [
  `${NAME}${NOW} (?:(?:ended (?:it|things)|broke (?:it|things) off)(?:${WHEN}| (?:with me|between us|over the phone|by text))|walked out${WHEN}|left for (?:another|someone|somebody) ${L}+|(?:met|found|seeing) (?:someone|somebody) else|filed for divorce|packed (?:his|her) (?:bags|things|stuff)(?: and (?:left|walked out|moved out|went))?${END}|wants (?:a divorce|out${END}|to (?:break up|split up|separate|end it)|(?:us )?to (?:just )?be (?:just )?friends))`,
  `(?<!${L})(?:kicked|threw) ${NAME} out${WHEN}`,
];
const LIKELY_IN_RUSSIAN = [
  `(?<!${L})(?:[Уу]шла|[Уу]ш[её]л|[Уу]хожу) от ${NAME}${WHEN}`, `(?<!${L})[Бб]росил[аи]? ${NAME}${WHEN}`, `(?<!${L})[Вв]ыгнал[аи]? ${NAME}(?:${WHEN}| из (?:дома|квартиры))`,
  `${NAME}${NOW} (?:уш(?:[её]л|ла) (?:к друг(?:ой|ому)|из семьи|насовсем|навсегда)|собрал[аи]? (?:свои )?(?:вещи|чемодан${L}*)(?:,? и уш(?:[её]л|ла))?${END}|съехал[аи]?${WHEN}|подал[аи]? на развод|встретил[аи]? друг(?:ую|ого)${END}|наш(?:[её]л|ла) (?:себе )?друг(?:ую|ого)${END}|хочет (?:развода|развестись|расстаться|разойтись)|предложил[аи]? (?:расстаться|разойтись|остаться друзьями))`,
];
/** «Лео ушёл.» and nothing more: to the store, as a rule. */
const MAYBE_IN_RUSSIAN = [`${NAME}${NOW} уш(?:[её]л|ла)${STOP}`];
const [SURE_EN, LIKELY_EN, SURE_RU, LIKELY_RU, MAYBE_RU] = [SURE, LIKELY, SURE_IN_RUSSIAN, LIKELY_IN_RUSSIAN, MAYBE_IN_RUSSIAN].map((list) => new RegExp(byStart(list, `${NAME}${NOW}`, NAME, `(?<!${L})`), 'gu'));
/** The words they are made of, for a long text. */
const PLACES = /(?:called it|ways|over|history|through|finished|done|ended|broke|decided|together|a couple|an item|married|seeing|dating|living|left|leaving|dumped|walked|love me|loving me|want|kicked|threw|filed|packed|someone|somebody)(?![a-z])| ex(?![a-z])|вместе|пара |муж|жив[её]м|встреча|встретил|разбежал|разъехал|решили|расста|разойтись|конч|бросил|любит|любил|выгнал|уш[её]л|ушла|ухо[дж]|бывш|порвал|собрал|съехал|развод|нашел|нашёл|нашла|друг/gi;

export type PartedFrom = [first: string, last?: string];
const named = (parts: string[], words: RegExp): PartedFrom[] => parts.flatMap((text) => [...text.matchAll(words)].map((found) => found.slice(1).filter((one) => one !== undefined) as PartedFrom));
/** Whom a line says I parted from. `likely` when others are said to do the same, `maybe` when it is only said that they left. */
export function partedSo(text: string): { sure: PartedFrom[]; likely: PartedFrom[]; maybe: PartedFrom[] } {
  const parts = around(text, PLACES);
  const [inEnglish, inRussian] = [/[a-z]{2}/i, RUSSIAN].map((letters) => parts.filter((part) => letters.test(part))); // hardly ever both
  return { sure: [...named(inEnglish, SURE_EN), ...named(inRussian, SURE_RU)], likely: [...named(inEnglish, LIKELY_EN), ...named(inRussian, LIKELY_RU)], maybe: named(inRussian, MAYBE_RU) };
}
