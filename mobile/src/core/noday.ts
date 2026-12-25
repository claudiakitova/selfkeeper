// Plans two people said and never gave a day: "Let's have coffee sometime." "Yes, let's!" The message itself shows, with
// its date, and one evening I choose. A plan too few is fine, a wrong one is not, so a line only counts when somebody asks
// the other to do something together, the other says yes, neither names a day or a condition, and nothing after it says that
// it happened, that we met, that it was a joke or that we fell out. The sentences of both kinds are in tests/noday.test.ts.
//
// Phone only, so there is no Python twin.

import { inCare } from './chapters.ts';
import { fine, type Ahead } from './coming.ts';
import { addDays, dayNumber, MONTH_NAMES } from './dates.ts';
import { isDark } from './gentle.ts';
import type { Life } from './life.ts';
import { thingsOf } from './mine.ts';
import { nobody, stillInTouch } from './people.ts';
import { shortName } from './person.ts';
import type { RawEvent } from './phone.ts';
import { quarrel } from './quarrel.ts';
import { business, kept, type Know, type Turn } from './silence.ts';
import { addMonths, endWith, type ChatEnds } from './today.ts';

// ---------- what we could do ----------

const L = '\\p{L}';
const re = (list: string) => new RegExp(`(?<!${L})(?:${list})(?!${L})`, 'iu');
type Doing = {
  is: RegExp;
  /** as a plan's name: "The museum with Kai" */
  title: string;
  /** my words before the day: "The museum on Tuesday?", «В музей во вторник?» */
  en: string;
  ru: string;
  /** said of tonight as often as of some day: only with "sometime", "soon" */
  vague?: true;
};
const DOING = {
  coffee: { is: re(`coffees?|cappuccino|кофе|кофейку`), title: 'Coffee', en: 'Coffee', ru: 'Кофе' },
  tea: { is: re('tea|чай|чаю|чайку'), title: 'Tea', en: 'Tea', ru: 'Чай', vague: true },
  breakfast: { is: re(`breakfast|brunch|завтрак${L}*|позавтрака${L}*`), title: 'Breakfast', en: 'Breakfast', ru: 'Позавтракаем', vague: true },
  lunch: { is: re(`lunch|обед${L}*|пообеда${L}*`), title: 'Lunch', en: 'Lunch', ru: 'Пообедаем', vague: true },
  dinner: { is: re(`dinner|ужин${L}*|поужина${L}*`), title: 'Dinner', en: 'Dinner', ru: 'Поужинаем', vague: true },
  museum: { is: re(`museums?|музе${L}*`), title: 'The museum', en: 'The museum', ru: 'В музей' },
  exhibition: { is: re(`exhibitions?|exhibits?|gallery|galleries|выставк${L}*|галере${L}*`), title: 'The exhibition', en: 'The exhibition', ru: 'На выставку' },
  movie: { is: re('movies?|cinema|кино'), title: 'A movie', en: 'A movie', ru: 'В кино' },
  theater: { is: re(`theat(?:er|re)|musical|театр${L}*|спектакл${L}*`), title: 'The theater', en: 'The theater', ru: 'В театр' },
  opera: { is: re(`opera|ballet|опер(?:а|у|ы|е)|балет${L}*`), title: 'The opera', en: 'The opera', ru: 'В оперу' },
  concert: { is: re(`concerts?|gigs?|концерт${L}*`), title: 'A concert', en: 'A concert', ru: 'На концерт' },
  hike: { is: re(`hik(?:e|es|ing)|поход${L}*`), title: 'The hike', en: 'The hike', ru: 'В поход' },
  picnic: { is: re(`picnics?|пикник${L}*`), title: 'A picnic', en: 'A picnic', ru: 'На пикник' },
  zoo: { is: re(`zoo|aquarium|зоопарк${L}*|океанариум${L}*`), title: 'The zoo', en: 'The zoo', ru: 'В зоопарк' },
  games: { is: re(`board games?|game night|настолк${L}*`), title: 'Board games', en: 'Board games', ru: 'Настолки' },
  walk: { is: re(`walk|stroll|погулять|погуляем|прогуля${L}*|прогулк${L}*`), title: 'A walk', en: 'A walk', ru: 'Погуляем', vague: true },
  catchup: { is: re("catch(?:ing)? up(?! (?:on|to|with (?!you|each)))"), title: 'Catching up', en: 'Are you free', ru: 'Увидимся', vague: true },
  meet: { is: re(`meet(?:ing)?(?: up)?|met|see each other|get together|hang(?:ing)? out|see you|встретиться|встретимся|встречу|встретились|увидеться|увидимся|увиделись|повидаться|повидаемся|пересечься|пересеч[её]мся|собер[её]мся|посидеть|посидим`), title: 'Meeting up', en: 'Are you free', ru: 'Увидимся', vague: true },
} satisfies Record<string, Doing>;
type What = keyof typeof DOING;
const WHATS = Object.keys(DOING) as What[];
const doing = (what: What): Doing => DOING[what];
/** Any of them, asked first: most lines of a life have none. */
const ANY = new RegExp(WHATS.map((what) => DOING[what].is.source).join('|'), 'iu');

// ---------- a line that is a plan ----------

/** How a line asks for it. "We should" and «надо» are of no day by themselves; "let's" and «давай» mostly mean now, so they
 * need a "sometime" beside them. Then what we do, and after it nothing that makes it something else: "coffee filters",
 * "coffee in bed", "meet the landlord" are no plans of ours. */
const HOW = '(?:(?:really|finally|definitely|totally|still|also|just|all|both|actually|so) )*';
const SHOULD = `we(?:'ve got to| ${HOW}(?:should|must|need to|have to|gotta|got to|ought to)) ${HOW}`;
const COME = `you ${HOW}(?:should|must|have to|need to) ${HOW}come (?:over|by|round) for `;
const LETS = `(?:let(?:'s| us|s)|we could|shall we|why don't we|(?:do you )?want to|wanna|would you like to|can we|(?:how about|what do you say) we|i(?:'d| would) (?:love|like) to|it(?:'d| would) be (?:nice|great|lovely|good) to|(?:do you )?fancy to) ${HOW}`;
/** "Fancy a coffee sometime?", "Are you up for a walk one of these days?" */
const UP_FOR = '(?:(?:how|what) about|(?:do you |you )?fancy|(?:are you |you )?up for|(?:do you |you )?feel like) (?:(?:going (?:to|for|on)|getting|grabbing|having|seeing) )?';
const GO = '(?:go (?=hiking)|(?:(?:go|come) (?:to|for|on|out for|see|to see|and see|have|get|grab)|get|grab|have|do|see|visit|catch|take) )';
const THE = `(?:(?:an?|the|some|that|our|another|one more|this|your) )?(?:(?:nice|long|good|proper|real|quiet|new|old|big|little|quick|small|modern|art|science|classical) ){0,2}`;
const END = `(?:\\s+(?:together|some ?time|some ?day|soon|again|one day|one of these days|finally|at some point|eventually|with you|you and me|too|где-нибудь|(?:где-то )?в кафе|вместе|как-нибудь|когда-нибудь|скоро|снова|опять|наконец|ещ[её] раз|с тобой|на днях|бы)(?!${L}))*(?=\\s*(?:$|[^\\p{L}\\p{N}\\s'"(-]))`;
const DO_RU = `(?:сходи(?:ть|м)|выбраться|выбер[её]мся|сгонять|сгоняем|заглянуть|заглянем|пойти|пойд[её]м|попить|попь[её]м|выпить|выпьем|посидеть|посидим|съездить|съездим|поиграть|поиграем|устроить|устроим)`;

/** «Сходим как-нибудь в театр?», «В театр как-нибудь сходим?»: we will, with no «давай» before it. */
const WE_RU = '(?:сходим|выбер[её]мся|сгоняем|заглянем|пойд[её]м|попь[её]м|выпьем|посидим|съездим|поиграем|устроим)';
const OURS_RU = '(?:погуляем|прогуляемся|пообедаем|поужинаем|позавтракаем|встретимся|увидимся|повидаемся|пересеч[её]мся|собер[её]мся|посидим)';
const LEAD_RU = '^[^\\p{L}]*(?:(?:а|и|ну|так|что|слушай(?:те)?|привет|эй|кстати)[^\\p{L}]+)*';
const NO_DAY = '(?:как-нибудь|когда-нибудь|на днях)';

type Way = { should: RegExp; /** "I owe you a dinner": of no day by itself */ owed: RegExp; any: RegExp; we: RegExp; bare: RegExp; it: RegExp; again: RegExp };
const waysOf = new Map<What, Way>();
/** The ways to ask for one of them, made once. */
function ways(what: What): Way {
  let way = waysOf.get(what);
  if (way) return way;
  const act = DOING[what].is.source; // with nothing of a word before or after it
  const [en, ru] = what === 'meet' || what === 'catchup' || what === 'walk'
    ? [what === 'walk' ? `(?:${GO}${THE})${act}` : act, `(?:${act}|${DO_RU} на ${act})`]
    : [`${GO}${THE}${act}`, `(?:${DO_RU} (?:(?!за )\\p{L}+(?:-\\p{L}+)? )?(?:(?:в|во|на) )?${act}|(?:(?:в|во|на) )?${act} (?:\\p{L}+(?:-\\p{L}+)? )?${DO_RU}|(?<!(?:ть|ти|чь|ться|тись) (?:[\\p{L}-]+ ){0,3})${act.replace('кофе|', '')})`];
  const make = (source: string) => new RegExp(`(?<!${L})(?:${source})`, 'iu');
  const between = `(?:[\\p{L}-]+ ){0,4}?`;
  way = {
    should: make(`${SHOULD}${en}${END}|${COME}${THE}${act}${END}|(?:надо|нужно)(?! было)(?: бы)? ${between}${ru}${END}`),
    owed: make(`i (?:still )?owe you ${THE}${act}${END}|с меня ${between}${act}${END}|я (?:вс[её] ещ[её] )?(?:(?:тебе|вам) )?долж(?:ен|на) (?:(?:тебе|вам) )?${between}${act}${END}`),
    any: make(`${LETS}${en}${END}|${UP_FOR}${THE}${act}${END}|come (?:over|by|round) for ${THE}${act}${END}|(?:давай(?:те)?|может(?: быть)?,?|пора|стоит|вот бы|нам бы|хочу с тобой|хочу(?= [^.!?]*с тобой)|хочется|хотелось бы|было бы (?:здорово|хорошо|неплохо|классно|круто|чудесно)|(?:здорово|хорошо|неплохо)(?: было)? бы|хочешь|хотите|можно) ${between}${ru}${END}|` +
      `(?:заходи|приходи|приезжай|забегай|заглядывай)(?:те)? ${between}на ${act}${END}`),
    we: new RegExp(`${LEAD_RU}(?:(?:${NO_DAY} )?(?:мы )?${WE_RU} ${between}(?:(?:в|во|на) )?${act}${END}|${NO_DAY} (?:(?:в|во|на) )?${act} ${between}${WE_RU}${END}|(?:в|во|на) ${act} ${between}${WE_RU}${END}|(?:кофе|чаю?|кофейку) ${between}${WE_RU}${END}|(?:${NO_DAY} )?(?=${OURS_RU}(?!${L}))${act}${END}|${DO_RU} бы ${between}(?:(?:в|во|на) )?${act}${END}|(?:(?:в|во|на) )?${act} бы ${between}${DO_RU}${END})`, 'iu'),
    bare: new RegExp(`^\\W*${THE}${act}\\s+(?:sometime|soon|one of these days|some ?day|как-нибудь|когда-нибудь)[^\\p{L}\\p{N}]*$`, 'iu'),
    // "There is a new exhibition. We should see it together"
    it: make(`(?:${SHOULD}|${LETS})(?:go )?(?:see|visit|go to) (?:it|that) (?:together|some ?time|soon|one day|one of these days)(?!${L})`),
    // «Сто лет не были в кино, давай сходим»
    again: make(`(?:давай(?:те)?|надо|нужно|может),? ${between}(?:сход(?:им|ить)|съезд(?:им|ить)|выбер[её]мся|выбраться|пойд[её]м)(?: (?:туда|вместе|снова|опять|уже))*${END}`),
  };
  waysOf.set(what, way);
  return way;
}
/** «Давно не виделись», "I haven't been in ages": it has a "not" in it and says that we want to. */
const AGES = /(?<!\p{L})(?:(?:мы |я )?(?:(?:так|уже|очень|как|и) )*(?:давно|давненько|(?:сто|тысячу|тыщу) лет|(?:целую )?вечность)(?: (?:уже|мы|я|там|с тобой|друг друга|тебя|вас|нигде|никуда|так))* не \p{L}+(?: (?:там|туда|друг друга|с тобой|тебя|вас|вместе|нигде|никуда))*|long time,? no see|(?:(?:we|i) )?(?:haven't|have not) (?:seen (?:each other|you)|been(?: (?:there|to one|out|to the \p{L}+))?|met|done that|gone) (?:in|for) (?:ages|years|forever|so long|a long time|a while|too long))(?!\p{L})/giu;
/** Ways of asking that have a "not" in them: "Why don't we", «Не хочешь как-нибудь». And of saying yes: «Почему бы и нет», "can't wait". */
const ASKS_WITH_NOT: [RegExp, string][] = [[/why don't we/giu, 'shall we'], [/(?<!\p{L})не (хочешь|хотите|хочется)(?= )(?=[^.!]*\?)/giu, '$1'], [/(?<!\p{L})(?:а )?почему бы (?:нам )?не (?=\p{L}+ть)/giu, 'давай '], [/(?<!\p{L})(?:а )?не (\p{L}+(?:ть|ти)) ли (?:нам )?/giu, 'давай $1 ']];
const YES_WITH_NOT = /(?<!\p{L})(?:почему бы (?:и )?нет|why not|can't wait|cannot wait|wouldn't miss it)(?!\p{L})/giu;
/** "sometime", "again", «как-нибудь»: no day is meant. */
const SOMETIME = re('some ?time|some ?day|one day|one of these days|soon|again|finally|at some point|eventually|still|как-нибудь|когда-нибудь|как-то|скоро|наконец(?:-то)?|снова|опять|ещ[её] раз|на днях|бы');

// ---------- and one that isn't ----------

/** A day, an hour, a part of a day or a year. */
const TIMED = new RegExp(
  `${re(
    `today|tonight|tomorrow|tmrw|now|${['mon', 'tues', 'wednes', 'thurs', 'fri', 'satur', 'sun'].map((day) => `${day}days?`).join('|')}|weekends?|weekdays?|(?:this|next|last|coming|every) (?:week|month|year|time)|mornings?|afternoons?|evenings?|nights?|noon|midnight|o'clock|(?:after|before) (?:work|school|class)|in (?:an?|\\d+|two|three|half|a few) (?:half )?(?:hours?|minutes?|mins?|days?|weeks?|months?)|holidays?|christmas|easter|new year${L}*|birthday|spring|summer|autumn|winter|january|february|april|june|july|august|september|october|november|december|in (?:march|may)|` +
      `сегодня|завтра|послезавтра|сейчас|вечер${L}*|утром|дн[её]м|ночью|понедельник${L}*|вторник${L}*|сред[ауы]|четверг${L}*|пятниц${L}*|суббот${L}*|воскресень${L}*|выходн${L}*|недел${L}*|месяц${L}*|час(?:а|ов|ик)?|числа|январ${L}*|феврал${L}*|март(?:а|е)|апрел${L}*|ма[ея]|июн${L}*|июл${L}*|август${L}*|сентябр${L}*|октябр${L}*|ноябр${L}*|декабр${L}*|весной|летом|осенью|зимой|праздник${L}*|нов(?:ый|ого) год${L}*`,
  ).source}|(?<!\\d)\\d{1,2}(?::\\d\\d| ?(?:am|pm|st|nd|rd|th|числа)(?!${L}))|(?<!${L})(?:at|around|by|on the|в|к) \\d`,
  'iu',
);
/** It waits for something, it wasn't meant, it is about somebody else, or it is over. */
const WAITS = re('if|when|once|after|before|until|till|unless|whenever|as soon as|если|когда(?!-)|как только|после|пока|до того');
const NOT = re("no|none|not|never|can't|cannot|won't|don't|dont|didn't|doesn't|couldn't|wouldn't|shouldn't|isn't|aren't|any ?more|less|without|instead|sadly|unfortunately|sorry|too bad|не|нет|никогда|нельзя|без|жаль|увы|вместо|извини\\p{L}*|прости\\p{L}*");
const OVER = re("(?:should|could|would|must)(?:'ve| have| of) (?:gone|had|been|seen|done|met|taken|got\\p{L}*)|went|had|used to|надо было|нужно было|сходили|ходил[аи]?|был[аи]? в|break|at home|buy|bought|out of");
const OTHERS = /(?<!\p{L})(?:with (?!you(?!r)|me(?!\p{L})|us(?!\p{L})|each)|without|(?:said|says|told|asked|asks|suggested|сказал\p{L}*|говорит|спросил\p{L}*|предложил\p{L}*)(?!\p{L})|с (?!тобой|вами|мной|меня|удовольств|радост|огромн|больш))/iu;
const JOKE = /(?<!\p{L})(?:(?:ha){2,}\p{L}*|(?:he){2,}|lo+l|lmao|rofl|jk|kidding|joking|moon|mars|in (?:another|a different|my next) life|hundred years|a?(?:ха){2,}\p{L}*|ах(?:ах)+а?|хе(?:хе)+|лол|шучу|шутка|ржу|лет через|(?:другой|следующей) жизни|на луне|на марсе?|щас)(?!\p{L})|[😂🤣😜🤪🙃]/iu;
/** Something that has to be done, or is wanted right now. */
const ERRAND = re("urgent\\p{L}*|important|serious\\p{L}*|report|teacher|boss|clients?|papers|contract|sign|left|starving|hungry|важно|срочно|серь[её]зн\\p{L}*|документ\\p{L}*|подписать|голод\\p{L}*");
const HARDLY = re("maybe|perhaps|we'll see|we will see|we shall see|depends|might|not sure|as if|yeah right|может(?: быть)?|посмотрим|наверн\\p{L}*|видно будет|подума\\p{L}*|как же|вряд ли");
/** Yes, at the beginning of an answer. */
const YES = new RegExp(
  `^[^\\p{L}👍❤😍🥰🤗]*(?:(?:oh|ah|aw+|ooh+|omg|hey|о|ой|ох) ?[,!]* ?)?(?:(?:${[
    'yes', 'yeah', 'yep', 'yup', 'ye+s+', 'for sure', 'me too', 'same', 'sure', 'of course', 'absolutely', 'definitely', 'gladly', 'totally', 'agreed', 'deal', 'great', 'good idea', 'love that', 'lovely', 'perfect', "i'd love", 'would love', "i'd like", 'we (?:really )?(?:should|do|must|have to)', 'you do', "let's", 'please', 'count me in', "i'm in", 'with pleasure', 'ok(?:ay)?', 'sounds (?:good|great|lovely|perfect)', 'any ?time',
    'why not', "can't wait", 'cannot wait', "wouldn't miss it", '(?:that|it|this)(?: would|\'d) be', 'would be', "i'm up for", 'long overdue', 'it\'s been too long', 'too long',
    'да', 'и я', 'я тоже', 'и мне', 'мне тоже', 'приеду', 'приду', 'зайду', 'заеду', 'давай(?:те)?', 'почему бы (?:и )?нет', 'с (?:огромным|большим|большой|превеликим) (?:удовольствием|радостью)', 'давно пора', 'давно хочу', 'давно хотел[аи]?', 'пора', 'мечтаю', 'легко', 'ещ[её] бы', 'ид[её]т', 'я?(?: )?только за', 'двумя руками', 'обеими руками', 'очень (?:хочу|хочется|надо)', 'хочется', '(?:буду |очень )?рад[аы]?', '(?:это )?(?:было бы )?(?:здорово|классно|чудесно|прекрасно|замечательно|шикарно)', 'класс', '(?:отличная|хорошая|прекрасная|классная|чудесная) (?:идея|мысль)', 'сходим', 'пойд[её]м', 'встретимся', 'увидимся', 'само собой', 'безусловно', 'разумеется', 'естественно', 'зам[её]тано', 'поддерживаю', 'всегда за', 'конечно', 'обязательно', 'с (?:удовольствием|радостью)', 'хочу', 'ага', 'угу', `соглас(?:ен|н${L}*)`, 'точно', 'хорошо', 'ок(?:ей)?', 'договорились', 'отлично', 'супер', 'ура', 'непременно', 'надо', 'я за',
  ].join('|')})(?!${L})|[👍❤😍🥰🤗])`,
  'iu',
);
/** We were together, or on the way to it. */
const MET = new RegExp(
  `(?<!${L})(?:(?:good|great|nice|lovely|wonderful|fun|happy) (?:to see|seeing|to meet|meeting|catching up)|(?:thanks|thank you)(?: so much)? for (?:today|yesterday|last night|coming|having me|the (?:coffee|tea|walk|evening|company|visit|day|lunch|dinner))|i'?m (?:here|outside|downstairs|on my way|running late|leaving)|leaving|getting (?:ready|dressed)|where are you|on my way|be (?:right )?there|coming (?:down|over|up)|running late|(?:got|get) home|home safe\\p{L}*|(?:yesterday|last night|today) was|see you (?:at|there|in|on|then|later)|in \\d+ ?min\\p{L}*|` +
    `(?:рад${L}*|приятно|здорово)[^.!?]{0,24}(?:видеть${L}*|увиде${L}*|встретит${L}*)|спасибо за (?:вчера${L}*|сегодня${L}*|вечер|встречу|компанию|прогулку|обед|ужин|кофе)|я (?:тут|здесь|на месте|внизу|подъезжаю|выхожу|опаздываю)|где ты|буду через|уже (?:еду|иду|выхожу)|доехал${L}*)(?!${L})`,
  'iu',
);
const LONG = 220; // letters: a plan is said in a line, not in a letter

const plain = (text: string): string => text.replace(/[’‘]/gu, "'");

const WERE_THERE = re(`(?:давно|давненько|лет|вечность) (?:${L}+ ){0,2}не (?:был[аи]?|ходил[аи]?|выбирал${L}+)`);
const NO_DAYS = re('как-нибудь|когда-нибудь|на днях');

/** Whether a line asks the other to do something together, someday. */
function planIn(text: string): What | null {
  if (text.length > LONG || !ANY.test(text)) return null;
  const said = plain(text).replace(/\s+/gu, ' ').trim();
  let line = said.replace(AGES, ' ').replace(/\s+/gu, ' ').trim();
  const ages = line !== said;
  for (const [ask, as] of ASKS_WITH_NOT) line = line.replace(ask, as);
  if (TIMED.test(line) || NOT.test(line) || WAITS.test(line) || OVER.test(line) || ERRAND.test(line) || OTHERS.test(line) || JOKE.test(line) || MET.test(line)) return null;
  const someday = ages || SOMETIME.test(line);
  const noDay = NO_DAYS.test(line);
  return WHATS.find((what) => {
    if (!DOING[what].is.test(line)) return false;
    const { should, owed, any, we, bare, it, again } = ways(what);
    const alone = (what !== 'meet' && what !== 'catchup') || line.includes('?'); // «Увидимся как-нибудь», "See you soon" are goodbyes
    return (should.test(line) && (someday || !doing(what).vague)) || owed.test(line) || (someday && (any.test(line) || (alone && bare.test(line)))) || ((noDay || / бы(?!\p{L})/iu.test(line)) && alone && we.test(line)) || (SHOWN_ONCE.has(what) && (it.test(line) || (WERE_THERE.test(said) && again.test(line))));
  }) ?? null;
}
/** What can be "it": there to be seen. */
const SHOWN_ONCE: ReadonlySet<What> = new Set(['museum', 'exhibition', 'movie', 'theater', 'opera', 'concert']);

const isYes = (text: string): boolean => {
  const line = plain(text).replace(AGES, ' ');
  return YES.test(line) && !NOT.test(line.replace(YES_WITH_NOT, ' ')) && !TIMED.test(line) && !JOKE.test(line) && !HARDLY.test(line) && !WAITS.test(line) && !MET.test(line);
};

// ---------- the plans ----------

/** `offered`: the day I offered, still waiting for an answer; `agreed`: the day we do it; `back`: I put it back on the list, so it
 * stays there beside newer ones. */
export type NoDay = { id: string; name: string; what: What; day: string; text: string; mine: boolean; title: string; russian: boolean; offered: string | null; agreed: string | null; back: boolean };

const MONTHS = 4; // how far back
const FRESH = 31; // days: an older copy can't say that nothing came of it
const SINCE = 3; // days that must have gone by for a day to be named
const SHOWN = 3;

const idOf = (day: string, what: What, name: string): string => `${day}:${what}:${name}`;
/** What a plan's id says: its day, what it is and with whom. */
export function planOf(id: string): { day: string; what: What; name: string } | null {
  const found = /^(\d{4}-\d\d-\d\d):([a-z]+):(.+)$/su.exec(id);
  return found && Object.hasOwn(DOING, found[2]) ? { day: found[1], what: found[2] as What, name: found[3] } : null;
}

/** The turns after a line. My own line that began a talk stands after the answers I gave that day, wherever it was said, so
 * those are taken as after it too. */
function after(turns: readonly Turn[], at: number): Turn[] {
  const line = turns[at];
  const before = line.first ? turns.slice(0, at).filter((turn) => turn.day === line.day && !turn.first) : [];
  return [...before, ...turns.slice(at + 1)];
}

/** Whether the other said yes, and nothing after that gave it a day, says it happened or that we fell out. */
function open(turns: readonly Turn[], at: number, what: What): boolean {
  const line = turns[at];
  if (turns.slice(Math.max(0, at - 4), at + 1).some((turn) => turn.day >= addDays(line.day, -SINCE) && quarrel(turn.text))) return false;
  const next = after(turns, at);
  const theirs = next.filter((turn) => turn.mine !== line.mine && turn.day <= addDays(line.day, SINCE)).slice(0, 2);
  const yes = theirs.find(({ text }) => isYes(text));
  if (!yes) return false;
  const soon = next.slice(0, 4).filter(({ day }) => day <= addDays(line.day, SINCE));
  if (soon.some(({ text }) => TIMED.test(plain(text)))) return false;
  return !next.some((turn) => MET.test(plain(turn.text)) || quarrel(turn.text) || (turn !== yes && DOING[what].is.test(turn.text)));
}

/** Whether a note or a calendar line of mine from that day on is about it. */
function written({ life, events = [] }: Knows, day: string, what: What, name: string): boolean {
  const first = shortName({ name, group: false }, []).toLocaleLowerCase();
  const about = (text: string) => DOING[what].is.test(text) && text.toLocaleLowerCase().includes(first);
  if (events.some(([, title]) => about(title))) return true;
  for (const month of life.months.values()) {
    if (month.month < day.slice(0, 7)) continue;
    if (month.notes.some((note) => note.date >= day && about(`${note.title} ${note.note}`)) || month.calendar.some(([on, title]) => on >= day && about(title))) return true;
  }
  return false;
}

/** `events`: what the phone's calendar has ahead (usePhone: ahead). */
export type Knows = Know & { events?: readonly Ahead[] };

type Found = { name: string; what: What; turn: Turn };
type Asked = { life: Know['life']; files: Know['files']; ends: ChatEnds; today: string; out: Found[] };
let lastTime: Asked | null = null;

/** The plans in my chats with one person at a time, by what was written alone: read once, however often I mark something. */
function inChats({ life, files, ends = null }: Know, today: string): Found[] {
  if (lastTime && lastTime.life === life && lastTime.files === files && lastTime.ends === ends && lastTime.today === today) return lastTime.out;
  const { turns } = kept(files);
  const from = addMonths(today, -MONTHS);
  const end = endWith(life.people, ends);
  const goOn = ends && typeof ends !== 'string' ? (ends as ReadonlyMap<string, string> & { goOn?: ReadonlySet<string> }).goOn : undefined;
  const out: Found[] = [];
  for (const { name, group, last } of life.people) {
    const until = end(name);
    const all = group || last < from || until < addDays(today, -FRESH) || goOn?.has(name) ? undefined : turns.get(name);
    if (!all) continue;
    const seen = new Set<What>();
    for (let at = all.length - 1; at >= 0 && all[at].day >= from; at -= 1) {
      const what = all[at].day <= addDays(until, -SINCE) ? planIn(all[at].text) : null;
      if (!what || seen.has(what) || !open(all, at, what)) continue;
      seen.add(what);
      out.push({ name, what, turn: all[at] });
    }
  }
  lastTime = { life, files, ends, today, out };
  return out;
}

/** The plans with no day yet, the newest first, three at most; and the ones I offered a day for or that have one. `now`: the
 * day my chats are read from, when it isn't today (the made-up life). */
export function plansWithoutDay(know: Knows, today: string, now = today): NoDay[] {
  const found = plansIn(know, today, now, false);
  let left = SHOWN;
  return found.filter((one) => one.offered || one.agreed || one.back || (left -= 1) >= 0);
}
/** The ones I took off the list that would be on it otherwise, the newest first. */
export const takenOff = (know: Knows, today: string, now = today): NoDay[] => plansIn(know, today, now, true);

function plansIn(know: Knows, today: string, now: string, gone: boolean): NoDay[] {
  const { life, files, mine } = know;
  const { turns } = kept(files);
  const marks = new Map(thingsOf(mine, 'noday').map(({ id, parts }) => [id, parts]));
  const found: NoDay[] = [];
  for (const { name, what, turn } of stillInTouch(inChats(know, now), (one) => one.name, mine)) {
    const { day, text } = turn;
    if (inCare(mine, day) || nobody(mine, name) || business(mine, name, turns.get(name)) || !fine(mine, text) || isDark(text) || written(know, day, what, name)) continue;
    const parts = marks.get(idOf(day, what, name));
    const one = !!parts?.gone === gone ? made(life.people, { day, what, name }, turn, parts, today) : null;
    if (one) found.push(one);
  }
  // what I offered or agreed stays until its day, also when a newer copy of the chat has my offer in it
  for (const [id, parts] of marks) {
    const told = planOf(id);
    if (!told || found.some((one) => one.id === id) || !(parts.offered || parts.day) || !!parts.gone !== gone || !stillInTouch([told], (one) => one.name, mine).length) continue;
    const one = made(life.people, told, turns.get(told.name)?.find(({ day, text }) => day === told.day && planIn(text) === told.what), parts, today);
    if (one) found.push(one);
  }
  return found.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
}

/** One plan with what I marked about it; null when the day I offered or agreed on is over: we may
 * have met, so it isn't open again. */
function made(people: Life['people'], told: { day: string; what: What; name: string }, turn: Turn | undefined, parts: Record<string, string> = {}, today: string): NoDay | null {
  if ([parts.offered, parts.day].some((day) => day && day < today)) return null;
  const text = turn?.text ?? '';
  return {
    id: idOf(told.day, told.what, told.name),
    ...told,
    text,
    mine: turn?.mine ?? false,
    title: `${DOING[told.what].title} with ${shortName({ name: told.name, group: false }, people)}`,
    russian: /\p{Script=Cyrillic}/u.test(text),
    offered: parts.day ? null : (parts.offered ?? null),
    agreed: parts.day ?? null,
    back: !!parts.back,
  };
}

/** Those with nothing offered yet. */
export const openPlans = (plans: readonly NoDay[]): NoDay[] => plans.filter((one) => !one.offered && !one.agreed);

const monthDay = (day: string): string => `${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}`;
/** "November 20", with the year once it is another one. */
export const saidWhen = (day: string, today: string): string => (day.slice(0, 4) === today.slice(0, 4) ? monthDay(day) : `${monthDay(day)}, ${day.slice(0, 4)}`);

// ---------- which evening ----------

const FROM = 17; // 5 PM
const UNTIL = 23; // 11 PM
const AHEAD = 21; // days looked through
/** Evenings nobody offers a coffee on, whatever the calendar says. I can still pick them myself. */
const FEAST = /-(?:12-(?:24|25|31)|01-01)$/;

/** The next `n` days after today. */
export const nextDays = (today: string, n: number): string[] => Array.from({ length: n }, (_, i) => addDays(today, i + 1));
const clock = (day: string, hour: number): number => new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)), hour).getTime();

/** The next evenings after today with nothing in my calendar that has a time between 5 and 11 PM, and that aren't `taken`
 * by a plan of my own. */
export function eveningsFree(events: readonly Pick<RawEvent, 'from' | 'until' | 'allDay'>[], today: string, { most = 4, taken = [] as readonly string[] } = {}): string[] {
  return nextDays(today, AHEAD)
    .filter((day) => !taken.includes(day) && !FEAST.test(day) && !events.some(({ from, until, allDay }) => !allDay && from < clock(day, UNTIL) && Math.max(until, from + 1) > clock(day, FROM)))
    .slice(0, most);
}

/** The days that have a plan of mine already: a note for a day to come, or a day I offered somebody or agreed on. */
export function daysTaken(notes: readonly { date: string }[], plans: readonly NoDay[], today: string): string[] {
  return [...notes.map(({ date }) => date).filter((date) => date.length === 10 && date > today), ...plans.flatMap(({ offered, agreed }) => offered ?? agreed ?? [])];
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_RU = ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу'];
const MONTHS_RU = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const weekday = (day: string): number => new Date(`${day}T00:00:00Z`).getUTCDay();
export const weekdayName = (day: string): string => WEEKDAYS[weekday(day)];

/** "Coffee on Tuesday?", in the language we wrote in: the date too when it is a week away or more. */
export function offerWords({ what, russian }: Pick<NoDay, 'what' | 'russian'>, day: string, today: string): string {
  const far = dayNumber(day) - dayNumber(today);
  const { en, ru } = doing(what);
  if (russian) return `${ru} ${far === 1 ? 'завтра' : WEEKDAYS_RU[weekday(day)]}${far > 6 ? `, ${Number(day.slice(8, 10))} ${MONTHS_RU[Number(day.slice(5, 7)) - 1]}` : ''}?`;
  return `${en} ${far === 1 ? 'tomorrow' : `on ${weekdayName(day)}`}${far > 6 ? `, ${monthDay(day)}` : ''}?`;
}
