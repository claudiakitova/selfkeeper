// What I type in a hurry, said the way the rest of Ask reads it: "beginning of 2020" is from January to March 2020, "last year what did
// I do" is "What did I do last year?", "I miss Lisbon when was I last there" asks when I was last in Lisbon, "top artist" is who I
// listened to most. Only the question is said another way here; the answer stays with the rule that gives it.
//
// Phone-only.

import { MONTH_NAMES } from './dates.ts';
import { slipsRu } from './hasty.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(text, 'iu');
const all = (text: string) => new RegExp(text, 'giu');
const YEAR = '(?<year>(?:19|20)\\d\\d)';

/** A part of a year as its months: "at the beginning of 2020", "in late 2023", «в начале 2020 года». */
const PARTS: [RegExp, string][] = [
  [all(`(?<!\\p{L})(?:(?:in|at|around|during|from|since) )?(?:the )?(?:(?:beginning|start) of|early(?: in)?) ${YEAR}(?!\\d)`), 'from January to March $<year>'],
  [all(`(?<!\\p{L})(?:(?:in|at|around|during|by|towards?) )?(?:the )?(?:end of|late(?: in)?) ${YEAR}(?!\\d)`), 'from October to December $<year>'],
  [all(`(?<!\\p{L})(?:(?:in|at|around|during) )?(?:the )?(?:middle of|mid[- ]?) ?${YEAR}(?!\\d)`), 'from May to August $<year>'],
  [all(`(?<!\\p{L})(?:(?:in|during) )?(?:the )?first half of ${YEAR}(?!\\d)`), 'from January to June $<year>'],
  [all(`(?<!\\p{L})(?:(?:in|during) )?(?:the )?(?:second|last) half of ${YEAR}(?!\\d)`), 'from July to December $<year>'],
  [all('(?<!\\p{L})(?:during|in) (?:the )?(?:covid(?:[- ]?19)?|corona(?:virus)?|pandemic|quarantine|(?:first )?lockdown)(?: times?)?(?!\\p{L})'), 'from March to May 2020'],
];
const PARTS_RU: [RegExp, string][] = [
  [all(`(?<!\\p{L})(?:в |на )?(?:сам\\p{L}+ )?начал[еао] ${YEAR}(?:[- ]?(?:го|й))?(?: года?)?(?!\\p{L})`), 'с января по март $<year>'],
  [all(`(?<!\\p{L})(?:в |на |под )?(?:сам\\p{L}+ )?кон(?:це|ец) ${YEAR}(?:[- ]?(?:го|й))?(?: года?)?(?!\\p{L})`), 'с октября по декабрь $<year>'],
  [all(`(?<!\\p{L})(?:в )?середин[еау] ${YEAR}(?:[- ]?(?:го|й))?(?: года?)?(?!\\p{L})`), 'с мая по август $<year>'],
  [all(`(?<!\\p{L})(?:в )?перв(?:ой|ая|ую) половин[еау] ${YEAR}(?: года?)?(?!\\p{L})`), 'с января по июнь $<year>'],
  [all(`(?<!\\p{L})(?:в(?:о)? )?втор(?:ой|ая|ую) половин[еау] ${YEAR}(?: года?)?(?!\\p{L})`), 'с июля по декабрь $<year>'],
  [all('(?<!\\p{L})(?:в|во время|на) (?:карантин\\p{L}*|локдаун\\p{L}*|пандеми\\p{L}+|ковид\\p{L}*)(?!\\p{L})'), 'с марта по май 2020'],
];
/** «В 21 году» is 2021, "in '21" too. */
const SHORT_YEAR_RU = /(?<=(?:^|\s)(?:в|за|с|до|после|летом|зимой|весной|осенью|\p{L}{3,}[еья]) )['’]?(\d\d)(?:[- ]?(?:м|й|го))?(?= (?:году|год|года)(?!\p{L}))/giu;
const SHORT_YEAR = /(?<=(?:^|\s)(?:in|since|during|of|summer|winter|spring|fall|autumn|january|february|march|april|may|june|july|august|september|october|november|december) )['’](\d\d)(?!\d|\p{L})/giu;

const TIMES = "(?:(?:in |on |during |over )?(?:the )?(?:last|this|past) (?:year|month|week|weekend|summer|winter|spring|fall|autumn|christmas|night)|yesterday|today|(?:in|during|since) (?:the (?:summer|winter|spring|fall|autumn) of )?(?:\\p{L}+ )?(?:19|20)\\d\\d|(?:19|20)\\d\\d|in (?:january|february|march|april|may|june|july|august|september|october|november|december))";
const TIMES_RU = '(?:(?:в |за |на )?(?:прошл|эт|последн)\\p{L}+ (?:году?|месяце?|недел\\p{L}+|лет\\p{L}+|зим\\p{L}+|весн\\p{L}+|осен\\p{L}+|выходны\\p{L}+)|вчера|сегодня|(?:летом|зимой|весной|осенью)(?: (?:19|20)\\d\\d(?: года)?)?|в (?:\\p{L}+ )?(?:19|20)\\d\\d(?: году?)?|в (?:январе|феврале|марте|апреле|мае|июне|июле|августе|сентябре|октябре|ноябре|декабре))';
const ASKS = "(?!what (?:do|should|can|could|am|shall) (?:i|we) (?:do|supposed)(?!\\p{L}))(?:what|where|who|whom|when|how (?:many|much|often|long)|which)(?:'s)? ?(?:\\p{L}+ ){0,3}(?:did|was|were|have|had|do|is|are) (?:i|we|my|it|that|the)(?!\\p{L})";
const ASKS_RU = '(?:что|где|куда|кто|кого|кому|с кем|когда|сколько|как часто|как[а-яё]{2,3})(?!\\p{L}).*';

/** The other way round: "last year what did I do", «в прошлом году куда я ездила», «керамика когда у меня». */
const TIME_FIRST = re(`^(?<time>${TIMES}),? (?<asks>${ASKS}.*?)[\\s?.!]*$`);
const TIME_FIRST_RU = re(`^(?<time>${TIMES_RU}),? (?<asks>${ASKS_RU}?)[\\s?.!]*$`);
/** "I miss Lisbon when was I last there": what is told first names the place. */
const TOLD_FIRST = re(`^(?:(?:i|we) (?:(?:really|so|still|just) )*(?:miss|love|loved|want to go back to|want to see|think about|thought about|was thinking about)|thinking (?:about|of)|i(?:'| a)?m thinking (?:about|of)) (?<where>[\\p{L}' -]+?),? (?:so much,? |a lot,? |again,? )?(?<asks>${ASKS}.*?)[\\s?.!]*$`);

const LISBON = "(?<where>[\\p{L}'’.-]+(?: [\\p{L}'’.-]+){0,2})";
/** One question for another. */
const AS: [RegExp, string][] = [
  [re('^(?<start>(?:tell me|show me|what do i know)) (?:everything|all|all there is) about (?<what>.+)$'), '$<start> about $<what>'],
  [re("^(?:what|which) (?:data|information|info|stuff|things) (?:of mine |about me )?(?:do you|does this app|does selfkeeper) (?:have|know|keep)(?: (?:about me|of mine|here|on me))*$|^what (?:data|information) is (?:here|in here)(?: about me)?$"), 'What do you know about me?'],
  [re('^(?:(?:the|my) )?(?:last|latest) (?:thing|show|movie|film|series) (?:(?:that )?i )?(?:watched|saw|binged)$'), 'What did I watch last?'],
  [re('^(?:(?:the|my) )?(?:last|latest) (?:thing|book) (?:(?:that )?i )?(?:read|finished)$'), 'What did I read last?'],
  [re('^(?:(?:the|my) )?(?:last|latest) (?:thing|place) (?:(?:that )?i )?(?:visited|went to|traveled to|travelled to)$'), 'Where did I go last?'],
  // the next one of a kind
  [re(`^(?:what(?:['’]?s| is) )?(?:(?:my|the) )?next (?!(?:for|with|to|in|on|after|big|year|month|week|weekend|time|step|steps|day|days|summer|winter|spring|fall|autumn|monday|tuesday|wednesday|thursday|friday|saturday|sunday|trip|birthday|birthdays|thing|one|up)(?!\\p{L}))(?<what>[\\p{L}' -]{3,30})$`), 'When is my next $<what>?'],
  [re(`^(?:do|did) (?:i|we) have (?:a|an|any|my|another) (?<what>[\\p{L}' -]{3,30}?) (?:appointment|appt|visit|check-?up)s?(?: (?:coming up|soon|scheduled|booked|planned|ahead|left))*$`), 'When is my next $<what> appointment?'],
  // a count without its verb: "how many times lisbon"
  [re(`^how (?:many times|often)(?: in| to)? (?!(?:did|do|does|have|has|was|were|am|is|are|i|we|my|in|on|a|per|the|this|last)(?!\\p{L}))${LISBON}$`), 'How many times was I in $<where>?'],
  // who I listen to
  [re("^(?:(?:who|what|which)(?:'s| is| are| was| were)? )?(?:(?:the|my) )?(?:top|favou?rite|most (?:played|listened(?: to)?)) (?:artists?|bands?|musicians?|singers?)(?<when> (?:in|of|this|last|from) .+)?$"), 'Which artist did I listen to most$<when>?'],
  [re('^(?:who|what|which (?:artist|band|music)) (?:do|did|have|am) i (?:usually |mostly )?listen(?:ed|ing)?(?: to)? (?:the )?(?:most|more|a lot)(?<when> (?:in|this|last|from) .+)?$'), 'Which artist did I listen to most$<when>?'],
  [re('^(?:what|which) (?:music|bands?|artists?) (?:do|did) i (?:like|love|listen to|play)(?<when> (?:in|this|last|from) .+)?$'), 'Which artist did I listen to most$<when>?'],
  // the big things I want
  [re("^(?:(?:what(?:'s| is) )?(?:on )?(?:my|the) )?(?:bucket[- ]?list|wish ?list|life goals?|big goals?|dreams?)$"), 'My wishes'],
  [re("^(?:show me |what(?:'s| is) on )(?:my|the) (?:bucket[- ]?list|wish ?list)$"), 'My wishes'],
  [re('^what (?:do i|would i|did i) (?:(?:still|always|really) )+want to (?:do|try|see|be|achieve|become)(?: (?:in (?:my )?life|one day|someday|before i die))?$'), 'My wishes'],
  [re('^what (?:do i|would i) want to (?:do|try|see|be|achieve|become) (?:in (?:my )?life|one day|someday|before i die)$'), 'My wishes'],
  // how a season is for me, and work
  [re('^(?:do|does|did) (?:i|my mood) (?:(?:usually|always|often) )?(?:get|feel|become|am) (?:more |so |very )?(?:sad|down|depressed|low|blue|worse|unhappy|bad) (?:in|during|every) (?:the )?(?<season>winter|summer|spring|fall|autumn)(?: ?time)?$'), 'Am I sadder in $<season>?'],
  [re('^(?:do|does|did) (?:i|my mood) (?:(?:usually|always|often) )?(?:get|feel|become) (?:more )?(?:happy|better|good|happier) (?:in|during|every) (?:the )?(?<season>winter|summer|spring|fall|autumn)(?: ?time)?$'), 'Am I happier in $<season>?'],
  [re("^(?:how(?:'s| is| are)|what's new (?:at|with)|how are things (?:at|with)) (?:(?:things|everything) (?:at|with) )?(?:my )?(?:work|job|the job|new job)(?: (?:going|doing|lately|now|these days))*$"), 'Where do I work now?'],
  // jobs
  [re('^(?:(?:list|show(?: me)?|tell me|name) )?(?:(?:all|the|every) )*(?:my )?(?:jobs?(?: history)?|work history|career|cv|resume)(?: (?:i (?:have |\'ve )?had|so far))?$'), 'My jobs'],
  // travels
  [re(`^(?:did|have) (?:i|we) (?:go anywhere|been anywhere|travel(?:l?ed)?(?: anywhere| abroad| much| a lot)?|go (?:abroad|away|on (?:a |any )?(?:trips?|vacations?|holidays?))|take (?:a|any) (?:trips?|vacations?|holidays?)|have (?:a|any) (?:vacations?|holidays?))(?<when> (?:in|during|this|last|from|over) .+)$`), 'Where did I go$<when>?'],
  [re(`^(?:was i|were we) (?:abroad|away|on (?:a )?(?:vacation|holiday|trip))(?<when> (?:in|during|this|last|from) .+)$`), 'Where did I go$<when>?'],
  [re(`^(?:any )?(?:trips?|travels?|vacations?|holidays?)(?<when> (?:in |during |this |last |from )?(?:.*(?:19|20)\\d\\d|(?:this|last) \\p{L}+))$`), 'Where did I go$<when>?'],
  // how a time was
  [re(`^(?:was|were) (?<when>(?:the )?(?:\\p{L}+ )?(?:(?:19|20)\\d\\d|(?:this|last) (?:year|month|week|summer|winter|spring|fall|autumn))) (?:a |an )?(?:really |very |so )?(?:good|bad|okay|ok|great|hard|happy|sad|rough|tough|difficult|easy)(?: (?:year|month|week|time|one|summer|winter|spring|fall|autumn))?(?: (?:for me|to me))?$`), 'How were my moods in $<when>?'],
  [re(`^why (?:did i|was i|am i|do i) sleep(?:ing)? (?:so |this |that )?(?:badly|bad|poorly|little|less|worse|well|much|more|long)(?<when> (?:in|during|this|last|on|from|over) .+)$`), 'How did I sleep$<when>?'],
  [re("^what(?:'s| is| was)? the most (?:steps )?(?:i'?(?:ve| have)|i) (?:ever )?(?:walked|done|taken)(?: (?:in|on) (?:one|a|a single) day)?$"), 'Which day did I walk the most?'],
  // what I do by habit
  [re('^do i (?:still )(?:read|read books)(?: (?:books|at all|any ?more|much|a lot))*$'), 'What did I read last?'],
  [re('^do i (?:still )(?:watch (?:tv|shows|movies|series|netflix|films))(?: (?:at all|any ?more|much|a lot))*$'), 'What did I watch last?'],
  // where my data begins
  [re("^(?:how far back (?:does|do|did|goes) (?:my|the|this) (?:data|memor(?:y|ies)|records?|stuff|life|app|archive)(?: here)?(?: go(?:es)?(?: back)?)?|when (?:does|do|did) (?:my|the) (?:data|records?|archive|memories)(?: here)? (?:start|begin)|(?:what(?:'s| is) )?(?:the |my )?(?:earliest|oldest|first) (?:thing|memory|record|entry|data)(?: (?:here|you have|i have|in here|in my data|about me))*)$"), "What's the oldest thing here?"],
];
const AS_RU: [RegExp, string][] = [
  [re('^(?<start>расскажи|покажи)(?: мне)? (?:все|всё) (?<what>(?:про|о|об|обо) .+)$'), '$<start> $<what>'],
  // how long
  [re('^(?:давно(?: ли)?|сколько(?: лет| времени)?|как долго) (?:я|мы) (?:уже )?(?:знаю|знаем|знаком[аы]? с) (?<who>\\p{L}+(?: \\p{L}+)?)$'), 'Как давно я знаю $<who>?'],
  [re('^(?:давно(?: ли)?|сколько(?: времени)?) (?:я|мы) (?:уже )?(?<does>живу|живем|живём|работаю) (?<where>(?:в|на) .+)$'), 'Как давно я $<does> $<where>?'],
  [re('^сколько (?:я|мы) (?:про|по)?был[аи]? (?<where>(?:в|на) \\p{Lu}?\\p{L}+)$'), 'Сколько дней я была $<where>?'],
  [re('^сколько (?:мне )?(?:лет )?(?:мне )?(?:будет|исполнится)(?: мне)? в (?<year>20\\d\\d)(?: году)?$'), 'Сколько мне будет в $<year>?'],
  [re('^сколько (?<who>(?!мне|нам|это|тебе|вам|ещё|еще|раз|все|всё)\\p{L}{3,}[уеюи]) (?:будет|исполнится|исполняется|стукнет)$'), 'Сколько лет исполнится $<who>?'],
  [re('^сколько (?:исполнится|исполняется|стукнет) (?<who>(?!мне|нам|это|тебе|вам)\\p{L}{3,}[уеюи])$'), 'Сколько лет исполнится $<who>?'],
  [re('^(?:мне|я|у меня)(?: бывает| становится| всегда| обычно)* (?:грустно|плохо|тоскливо|тяжело|хуже) (?<season>зимой|летом|весной|осенью)$'), 'Мне грустнее $<season>?'],
  [re('^(?:мне|я|у меня)(?: бывает| становится| всегда| обычно)* (?:хорошо|весело|лучше) (?<season>зимой|летом|весной|осенью)$'), 'Мне лучше $<season>?'],
  [re('^(?:как|что нового)(?: (?:дела|там|у меня))* (?:на |с )?(?:(?:моей )?работ[аеыоу]\\p{L}*)$'), 'Где я работаю?'],
  [re('^(?:где|кем) я сейчас работаю$|^где я работаю сейчас$'), 'Где я работаю?'],
  // who writes to me
  [re('^кто (?:мне )?(?:чаще|больше) (?:всех|всего) (?:мне )?пишет(?: мне)?$|^кто (?:мне )?пишет(?: мне)? (?:чаще|больше) (?:всех|всего)$'), 'Кто мне больше всего пишет?'],
  // what is here
  [re('^(?:какие|что за) (?:(?:мои|все) )?(?:данные|сведения|записи) (?:(?:обо мне|о мне|про меня|здесь|тут|у тебя|у вас|мои|есть|хранятся|собраны) ?)+$'), 'Что ты обо мне знаешь?'],
  // a birthday told by its number
  [re('^(?:что было|что я делала|что я делал|что мы делали|как прошло|как прошел|как прошёл|как отметили) (?:на )?(?<age>\\d{2,3})(?:-?летие|-?летии| лет)(?: у)? (?<who>дед[а-я]*|баб[а-я]*|мам[а-я]*|пап[а-я]*)$'), 'Что было, когда $<who> исполнилось $<age>?'],
  [re('^(?:(?:мои|мой|какие у меня|покажи|покажи мои) )?(?:любим\\p{L}+|топ|главн\\p{L}+) (?:исполнител\\p{L}+|артист\\p{L}*|групп\\p{L}+|певец|певица|музыкант\\p{L}*)$'), 'Какого исполнителя я слушала больше всего?'],
  [re('^(?:кого|что|какую музыку|какую группу) я (?:(?:чаще|больше) (?:всего|всех) )?слушаю(?: (?:чаще|больше) (?:всего|всех))?$'), 'Какого исполнителя я слушала больше всего?'],
  [re('^(?:(?:мой|покажи|что в) )?(?:список желаний|вишлист|виш лист|бакет лист|мечты|мои мечты)$'), 'Мои желания'],
  [re('^(?:что|чего) я (?:(?:еще|ещё|всегда|очень) )*хочу(?: (?:сделать|попробовать|успеть|увидеть|достичь))?(?: (?:в жизни|от жизни|когда нибудь|когда-нибудь))$'), 'Мои желания'],
  [re('^(?:(?:список|покажи|все|мой|мои) )*(?:дел|дела|список дел|туду|to ?do|задачи|задач)$'), 'Какие у меня дела?'],
  [re('^что (?:мне|я) (?:(?:еще|ещё|сегодня|ещё не|еще не) )*(?:надо|нужно|должна|должен|забыл[аи]?|осталось|не) (?:было )?(?:сделать|доделать|сделал[аи]?)$'), 'Какие у меня дела?'],
  [re('^с какого (?:года|времени|момента|месяца) (?:здесь |у меня |тут )?(?:(?:есть|начинаются|идут) )?(?:(?:мои|все) )?(?:данные|записи)(?: (?:здесь|начинаются|есть))*$'), 'Что здесь самое старое?'],
  [re('^(?:что (?:здесь |тут )?сам\\p{L}+ (?:старое|раннее|первое)|сам\\p{L}+ (?:стар|ранн|перв)\\p{L}+ (?:запись|воспоминание))(?: (?:здесь|тут|у меня|в моих данных))*$'), 'Что здесь самое старое?'],
];

/** The question as the rest of Ask reads it, or as I typed it. */
export function shorthand(question: string, today: string): string {
  const russian = ru.isCyrillic(question);
  let said = (russian ? slipsRu(question) : question).replace(/[’‘`´]/gu, "'");
  // a part of a year still to come is read by what is ahead (future.ts)
  if (Number(/(?<!\d)(20\d\d)(?!\d)/u.exec(said)?.[1] ?? 0) <= Number(today.slice(0, 4))) for (const [part, months] of russian ? PARTS_RU : PARTS) said = said.replace(part, months);
  said = russian ? said.replace(SHORT_YEAR_RU, (_, year: string) => `20${year}`) : said.replace(SHORT_YEAR, (_, year: string) => `20${year}`);
  if (/(?<!\p{L})(?:half a year|six months|полгода|пол года|полгодика) (?:ago|назад)(?!\p{L})/iu.test(said)) {
    const month = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1 - 6;
    said = said.replace(/(?<!\p{L})(?:half a year|six months|полгода|пол года|полгодика) (?:ago|назад)(?!\p{L})/iu, russian ? ru.inMonth(month) : `in ${MONTH_NAMES[month % 12]} ${Math.floor(month / 12)}`);
  }
  // «ходила к зубному» is a visit, and not my steps
  if (russian && !/(?<!\p{L})(?:шаг\p{L}*|пешком|сколько(?! раз)|много|мало|больше|меньше|километр\p{L}*|км|далеко|гуля\p{L}+)(?!\p{L})/iu.test(said)) said = said.replace(/(?<!\p{L})(?:с|по|за)?ходил([аи]?)(?= (?:\p{L}+ )?(?:к|ко|на|в|во) \p{L})/iu, 'был$1').replace(/(?<=(?<!\p{L})был[аи]?(?: \p{L}+)?) ко? (?=\p{L})/iu, ' у ');
  const plain = said.replace(/^(?:(?:so|and|but|well|ok|okay|hey|please|а|и|ну),? )+/iu, '').replace(/[\s?.!…]+$/u, '').replace(/\s+/gu, ' ').trim();
  const first = (russian ? TIME_FIRST_RU : TIME_FIRST).exec(plain)?.groups;
  if (first) return `${first.asks} ${/^(?:19|20)\d\d$/u.test(first.time) ? `in ${first.time}` : first.time}?`;
  const told = russian ? null : TOLD_FIRST.exec(plain)?.groups;
  if (told && /(?<!\p{L})there(?!\p{L})/iu.test(told.asks)) return `${told.asks.replace(/(?<!\p{L})there(?!\p{L})/iu, `in ${told.where}`)}?`;
  for (const [asked, same] of russian ? AS_RU : AS) {
    const found = asked.exec(plain);
    if (found) return same.replace(/\$<(\w+)>/gu, (_, name: string) => found.groups?.[name] ?? '');
  }
  return said === question.replace(/[’‘`´]/gu, "'") ? question : said;
}
