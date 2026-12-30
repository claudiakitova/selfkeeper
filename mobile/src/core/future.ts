// Questions about what hasn't happened yet: "What's coming in 2027?", "What's next?", "What will I be doing in 2030?", "What
// will I do tomorrow?", "Predict my February", in English and Russian. The answer is what my data already knows for certain:
// birthdays, how many years something will have been, plans and what is in my calendar (coming.ts). For a year too far for that it is
// what my life would be if everything stayed as it is now. "Predict my 2027" gets what happened before, counted (yearahead.ts). A
// guess from my own past (ahead.ts), with how often such a guess was right, comes only when I ask for one, or for something that can
// only be guessed: how many messages, who I'll still be writing to. No guess is ever offered. It never guesses about health, moods, money or love; those are told that nobody can know. Any
// other question goes on to the search as before.
//
// Phone only, like the dates and the guesses themselves.

import { tidy } from './again.ts';
import { aroundWords, called, COUNTED, fairWords, goingOn, guessWords, NEEDED, PHOTOS, WITHOUT_IT, yearAhead, type Ahead, type Fewer, type Guess, type What } from './ahead.ts';
import { messagesWith } from './answers.ts';
import { afterToday, careHidden, notUnasked, outOfTouch, type Entry, type Marks } from './ask.ts';
import { saidDates, type Sure } from './coming.ts';
import { addDays, joined, MONTH_NAMES, monthTitle, thousands, when } from './dates.ts';
import { joinedRu, myBirthYear, NOT_YET as NOT_YET_SAID } from './known.ts';
import { hurts } from './gentle.ts';
import { birthdaysOn } from './hadbirthday.ts';
import { isEx } from './kin.ts';
import type { LeadLife, Reply } from './lead.ts';
import type { Person } from './life.ts';
import { aboutWhat, backCount, saidThen, stayedThen, type LookedBack } from './lookback.ts';
import { namedPlainly } from './meant.ts';
import { mineKey, said } from './mine.ts';
import { bestAndLowest, moodSaid, moodsOf, type Moods } from './moods.ts';
import { aboutGoingThere } from './stayorgo.ts';
import { inCare, namesGone } from './thisday.ts';
import { addMonths, endWith, quiet, STALE } from './today.ts';
import { MIN_DAYS } from './well.ts';
import { keepsComing } from './willit.ts';
import * as ru from './words.ts';
import { forecast, forecastSaid, placeSaid } from './yearahead.ts';

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
type Answered = Extract<Reply, { kind: 'answer' | 'unknown' }>;

export const FUTURE = /\b(?:will|won't|gonna|going to|i'll|we'll)\b|(?<![а-яё])(?:буд(?:у|ет|ем|ут|ешь)|напиш(?:у|ет)|пройду|сниму|жд[её]т|стану|станет|поед(?:у|ем)|полечу|полетим|отправлюсь)(?![а-яё])/u;
const NEXT = /^(?:so |and )?what(?:'s| is| comes| happens| will happen) (?:next|ahead|coming(?: up)?)(?: (?:for me|in my life|year|for us|soon|next))?$|^(?:so |and )?(?:do i have |have i got |is |(?:is |are )?there )?(?:any|some)(?:thing| dates?) (?:coming(?: up)?|ahead)(?: (?:for me|for us|soon|next))?$|^what(?:'s| is) (?:my|the) future$|^(?:so |and )?what (?:do i have to|am i|can i|is there to) look(?:ing)? forward to(?: (?:next|soon|now))?$|^(?:а )?что (?:дальше|будет(?: дальше| потом)?|меня жд[её]т(?: дальше)?)$|^чего (?:мне )?(?:ждать|жду)(?: с нетерпением)?$/u;
const YEAR_LIKE = /\bwhat (?:will|is) (?:my )?(?:life|year|next year|20\d\d|21\d\d)\b.*\b(?:be|look|bring|like)\b|\bwhat (?:do you think )?(?:will (?:i|my)|i'll|i will) (?:do|be|become|have|look|see|expect|life|years?|future|days)\b|\bwhat (?:do you think )?will (?:happen|change)\b|\bwhat am i going to (?:do|be|become)\b|\bwhat's (?:going to happen|in store)\b|\blook(?:ing)? forward to (?:in|next)\b|(?:каким|какой) будет|что (?:будет|я буду|меня жд[её]т|произойд[её]т|случится)|(?:чем|как) я буду/u;
/** Asks for a guess in so many words. */
const A_GUESS = /\b(?:predict\w*|forecast\w*|foresee\w*|guess\w*|prophe\w*|fortune|destiny|probably|likely)\b|предска|прогноз|угада|догад|погада|судьб/u;
const PLANNED = /\b(?:planned|plans?|coming up|on my calendar)\b|(?<![а-яё])(?:планы?|планах|запланирован[оа]?)(?![а-яё])/u;
export const asksPlans = (q: string): boolean => PLANNED.test(q);
/** "Who's the sixth?", asked back after "5 of the 6 people I write with now": the same question, put shorter. */
const ORDINALS = ['third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
const ORDINALS_RU = ['трет', 'четв', 'пят', 'шест', 'седьм', 'восьм', 'девят', 'десят', 'одиннадцат', 'двенадцат'];
const WHOS_THE = new RegExp(`^(?:(?:so|and|but) )?who(?:['’]?s| is) the (${ORDINALS.join('|')}|\\d{1,2}(?:st|nd|rd|th))(?: (?:one|person))?\\W*$|^(?:(?:а|и|так) )?кто (?:же )?(?:этот |эта )?((?:${ORDINALS_RU.join('|')})[а-яё]+)(?: человек)?\\W*$`, 'u');
const WHO = /\bwho\b.*\b(?:writ|text|talk|messag|in touch|friends?|lose|los)|(?<![а-яё])кто(?![а-яё]).*напишет|(?<![а-яё])(?:кому|кем|кого)(?![а-яё]).*(?:пис|общ|обща|потеря|перепис|говор|болта)/u;
const TOUCH = /\b(?:writ\w*|text\w*|talk\w*|messag\w*|in touch|lose|losing|friends)\b|(?<![а-яё])(?:пис\w*|пис[а-яё]*|общат[а-яё]*|перепис[а-яё]*|дружить|на связи)/u;
/** Who I'm drifting away from now: the same guess, asked from the other side. */
const LOSING = /\bwho(?:m)? (?:will|might|could) (?:i|we) (?:lose (?:touch|contact)|stop (?:talking|writing|texting))\b|(?<![а-яё])с кем (?:я|мы) (?:потеряю|потеряем) связь|\b(?:am i|i'm|i am|are we|we're|who's|who is|(?:is|are) .+)\b.*\b(?:los(?:e|ing) (?:touch|contact)|drifting (?:apart|away)|growing apart|slipping away|fading away)\b|(?<![а-яё])(?:по)?теря(?:ю|ем)(?: ли)?(?: (?:я|мы))? (?:связь|контакт)|(?<![а-яё])(?:кто|мы).*отдаля(?:ется|ются|емся)(?![а-яё])/u;
const MOST = /\bmost\b|\bbest friend\b|больше всего|чаще всего/u;
const STILL = /\bstill\b|(?<![а-яё])ещ[её](?![а-яё])/u; // who stays, whatever month I name
const MANY = /\bhow (?:many|much|far)\b|(?<![а-яё])сколько(?![а-яё])/u;
/** How likely it is that we'll still write: a chance, with no "will" in the question. */
const ODDS = /\b(?:odds|chances?|likelihood|probability|how likely)\b|(?<![а-яё])(?:шанс|вероятн)/u;
/** Someone from long ago: "Who will be back in January?" */
const COMES_BACK = /\b(?:who|anyone|anybody|someone|somebody)\b.*\b(?:be|come|coming) back\b|\breconnect\b|(?<![а-яё])кто.*(?:верн[её]тся|вернутся|объявится|появится)(?![а-яё])/u;
/** "Any trips planned?": only a trip is an answer. */
const TRIPS_ONLY = /\b(?:trips?|flights?|vacations?|travels?)\b|(?<![а-яё])(?:поезд(?:ка|ки|ок|ку)|путешестви[еяй])(?![а-яё])/u;
/** Where I'll go, and what a plan of mine says when it is a trip. */
const TRAVEL = /\b(?:travel\w*|trips?|vacation|holidays?|fly)\b|\bwhere (?:will|am) i (?:go|going|be going|fly|visit)\b|(?<![а-яё])(?:поед(?:у|ем)|поездк|полеч|путешеств|отпуск)/u;
const A_TRIP = /\b(?:trip|flight|fly|flying|travel\w*|hotel|train to|vacation|holidays?|airport|visit\w*)\b|(?<![а-яё])(?:поезд|рейс|перел[её]т|вылет|отел|отпуск|путешеств|самол[её]т|аэропорт)/u;
/** "What is my next trip?", "Where am I going next?" ask what "Where will I travel?" asks. The next holiday is a day of the calendar. */
const NEXT_TRIP = [
  /^(?:(?:and|so) )?(?:(?:what|where|when|which)(?:'s| is| are| will)? |(?:what|how many) trips? |tell me about |do i (?:already )?have )?(?:(?:(?:my|our|the|a) )?(?:next|upcoming) (?:trips?|vacation|flight|journey)|(?:my|our) next (?:holidays?|travels?))(?: (?:be|going to be|to))?$|^where (?:am|are|do|will) (?:i|we) (?:going|go|travell?ing|travel|flying|fly|off)(?: to)? next$|^(?:how many|what|which|any|do i have any|are there any|have i got any) trips (?:are |do i have |have i )?(?:planned|coming up|ahead)$/u,
  /^(?:а )?(?:(?:какая|какое|какой|когда|куда|где)(?: будет)? )?(?:(?:у меня|у нас|моя|мое|мой|наша|наше|наш) )*(?:следующая поездка|ближайшая поездка|(?:следующее|ближайшее) путешествие|(?:следующий|ближайший) отпуск)$|^куда (?:я|мы) (?:еду|едем|лечу|летим) (?:дальше|в следующий раз)$|^(?:какие|сколько) (?:у меня |у нас )?(?:запланирован[оы] )?поезд(?:ки|ок)(?: запланирован[оы]| впереди)$/u,
];
/** Nobody can know these, and an app has no business guessing. */
export const NEVER =
  /\b(?:die|dying|death|dead|sick|ill|illness|disease|cancer|dementia|alzheimer\w*|healthy|health|forget|memory|pregnan\w*|baby|happy|happier|sad|depress\w*|anxious|lonely|alone|rich|poor|money|earn\w*|lottery|win|marry|married|wedding|divorc\w*|love|break up|(?:stay|be|live) together)\b|(?:умр|умер|смерт|боле(?:ть|ю|зн)|забол|рак(?:ом)?(?![а-яё])|деменц|альцгеймер|здоров|забуд|памят|берем|реб[её]н|счастлив|груст|депресс|одинок|богат|бедн|деньг|зарабат|лотере|замуж|жен(?:юсь|ат)|свадьб|разв[её]д|любов|любить|расста)/u;
const WHATS: [What, RegExp][] = [
  ['steps', /\bsteps?\b|\bwalk|(?<![а-яё])шаг|пройду|(?<![а-яё])(?:ходить|гулять)(?![а-яё])/u],
  ['photos', /\bphotos?\b|\bpictures?\b|фото|снимк/u],
  ['stories', /\bstor(?:y|ies)\b|истори|сторис/u],
  ['comments', /\bcomments?\b|комментари/u],
  ['posts', /\bposts?\b|(?<![а-яё])пост/u],
  ['asked', /\bai\b|chatgpt|claude|gemini|(?<![а-яё])ии(?![а-яё])|нейросет/u],
  ['sent', /\bmessages?\b|\btexts?\b|\bwrite\b|сообщени/u],
];
const WHATS_RU: Record<What, string> = { sent: 'сообщений', photos: 'фото', stories: 'сторис', posts: 'постов', comments: 'комментариев', asked: 'разговоров с ИИ', steps: 'шагов в день' };

const PLAN_KINDS = new Set(['my note', 'my line', 'Keep note', 'calendar', 'my answer']);

/** What nothing here can tell, and what is known of the time ahead: "What will I read next year?" */
const NOT_THAT = (russian: boolean): Answered => ({ kind: 'unknown', why: russian ? 'Этого пока не узнать. О том, что впереди, я знаю дни рождения, годовщины и свои планы.' : "I can't know that yet. What I know about the time ahead is its birthdays, anniversaries and my plans.", rest: [], sure: true });
const WHAT_ELSE = /^(?:(?:and|so|but|ok)\s+)*what (?:(?:books?|shows?|movies?|films?|music|songs?) )?(?:will|am|do you think) i(?:'ll| will)? (?:be |going to )?(?:read|watch|eat|cook|buy|learn|study|listen|play|wear|draw|paint|write about|dream)/u;
const NOT_YET = (russian: boolean): Answered => ({ kind: 'unknown', why: NOT_YET_SAID[russian ? 'ru' : 'en'], rest: [], sure: true });

// ---------- the whole time ahead ----------

/** An order to look ahead: "Predict my steps", "Предскажи, кому я буду писать". */
const PREDICTS = /^(?:(?:please|now|hey|ok|so|and|can you|could you|will you|would you|try to)\s+)*(?:predict|forecast|foresee)\b|^(?:(?:пожалуйста|ну|а|можешь|попробуй)\s+)*(?:предскаж|предсказать|спрогнозируй)/u;
/** What names the time ahead without a year. */
const AHEAD_NAMED = /\b(?:future|next year|year ahead|coming year|ahead|in store|destiny|fortune|predict(?:ions?|ing)?|foresee|forecasts?)\b|будущ|следующ[а-я]* год|впереди|грядущ|предска|прогноз|погадай|судьб/u;
/** "Guess what" asks nothing; "Guess something about me" does. */
const GUESS_ME = /\bguess(?:es)?\b.*\b(?:me|my|life|year)\b|^(?:what|show|tell|give|list).*\b(?:your|my|the|any) guess(?:es)?$|\b(?:make|give|tell) (?:me )?(?:a|an|one|some|another) (?:\w+ )?guess|(?:угада|догадк).*(?:мо[яйеию]|меня|мне|год|жизн)/u;
/** All the words a question about the whole time ahead is made of, "ё" as "е". With any other word in it ("my goals for
 * 2027", "what did Leo predict") it asks something else, and goes on to the search. */
const ONLY_AHEAD = new Set(
  `a about ahead all am an and another any anything are as at be big bring brings can change changes come comes coming could describe destiny do does doing else everything
expect for forecast forecasts foresee fortune from future give go goes going gonna guess guesses happen happening happens have hey hold holds how i imagine important in
is it know left let lie lies life like likely ll look looking looks m make may me might more my myself new next now of ok on one our out outlook please predict predicting
prediction predictions probably re rest s see shall shape should same show so some something special stay still store surprise tell that the thing things think this to turn up us we what where
whether will with would year years yet you your
а бы будем будет будешь буду будут будущая будущего будущее будущей будущем в видишь во впереди вообще все выглядеть выглядит где год года годом году годы
грядущем грядущий дай дальше для догадка догадки догадку другое думаешь еще ждать ждет ждут же жизни жизнь жизнью за знаешь и изменится к как какая какие каким какими каков какова
каково какое какой лет ли меня мне мной мое моего моей моем моих может можешь можно мой мою моя мы на нам нас наш нибудь новом новый ну о об обо ожидает ожидать
опиши от погадай покажи потом предскажи одно предсказание предсказания предсказать принесет про прогноз прогнозы произойдет пройдет расскажи с сделай скажи следующая
следующего следующем следующий случится со спрогнозируй станет судьба судьбу судьбы так там то ты у угадай угадать чего чем чему что это этого этом я конца осталось до`.split(/\s+/),
);

/** Whether a question is about the whole time ahead and nothing in particular: "Predict my 2027", "2027", "What does my
 * future look like?", "Make a prediction", «Чего ждать от 2027?». */
export function asksAhead(q: string, year: number | null, today: string): boolean {
  const said = q.replace(/ё/gu, 'е');
  const now = Number(today.slice(0, 4));
  if (year !== null && (year < now || (year === now && !FUTURE.test(q) && !A_GUESS.test(q) && !/\b(?:coming|to come|ahead|left|happens|expect|in store)\b|впереди|(?<![а-яё])жд[её]т(?![а-яё])|ждать|осталось/u.test(q)))) return false; // "my 2026" is what it was
  if (ONLY_A_MONTH.test(q) || /\bmay (?:the )?\d{1,2}(?:st|nd|rd|th)?\b|\b\d{1,2}(?:st|nd|rd|th)?(?: of)? may\b/u.test(q)) return false; // "may" is a word of a guess too
  if (year === null && !AHEAD_NAMED.test(said) && !GUESS_ME.test(said) && !(FUTURE.test(q) && /\b(?:year|life|happen|things|everything|anything)\b|(?<![а-я])(?:год|жизн)/u.test(said))) return false;
  if (/\b(?:should|could|can) (?:i|we)\b(?! expect)/u.test(said)) return false; // "what should I do in 2027" is mine to decide
  return (said.match(/[\p{L}\p{N}]+/gu) ?? []).every((word) => ONLY_AHEAD.has(word) || /^\p{N}+$/u.test(word));
}

/** A month with its year and nothing asked of it: "January 2027", "Tell me about May 2026", «Расскажи про февраль 2027». */
const ONLY_A_MONTH = new RegExp(`^(?:(?:and|so|what about|how about|tell me(?: more)? about|describe|show me|а|и|расскажи(?:те)?(?: мне)? (?:про|об?)) )*(?:${[...MONTH_NAMES.map((month) => month.toLowerCase()), ...ru.MONTHS, ...ru.IN_MONTHS].join('|')}),? (?:of )?(?:19|20)\\d\\d(?: года?)?$`, 'u');
const plainly = (question: string) => question.toLowerCase().replace(/[’‘]/g, "'").replace(/\b(who|what|where|when|how|it|that|there)'ll\b/gu, '$1 will').replace(/[?!.…]+\s*$/u, '').trim();

/** How good the guesses are, and which came true. The whole question is made of these words. */
const YOU = "(?:you|you guys|it|they|the app|selfkeeper|my digital self|(?:your|my|the|these|those|its) (?:guess(?:es)?|predictions?|forecasts?))";
const HOW_RIGHT = new RegExp(
  `^(?:how (?:good|accurate|reliable|right|precise|correct|sure|trustworthy) (?:are|is|were|was) ${YOU}(?: so far| usually| about (?:this|that|it))?|how (?:often|many times) (?:are|is|were|was|have|has|do|does|did) ${YOU}(?: ever| usually)?(?: been| come| came| get| guess| turn out)?(?: it)? ?(?:right|wrong|true|correct|correctly)?(?: so far| before)?|(?:are|is|were|was) ${YOU}(?: ever| usually| always| any| really| often)* (?:right|good|accurate|true|reliable|correct|wrong)(?: so far)?|(?:can|should|do) i (?:trust|believe|rely on) ${YOU}|how (?:do|does|did|can) ${YOU} (?:guess|predict|know)(?: (?:this|that|it|the future|what comes next|what will happen|what's next|my future))?|(?:насколько|как) (?:точны|верны|хороши|надежны) (?:твои |эти |мои )?(?:догадки|прогнозы|предсказания)|(?:насколько|как) (?:точно|часто|хорошо) ты (?:угадываешь|предсказываешь|прав|права|ошибаешься)|(?:часто )?ли? ?ты (?:часто )?(?:угадываешь|ошибаешься)|(?:можно|стоит) ли (?:тебе|этому|догадкам|этим догадкам) верить|как ты (?:угадываешь|предсказываешь)(?: будущее)?|откуда ты знаешь(?: будущее| что будет)?)$`,
  'u',
);
const CAME_TRUE = /^(?:(?:how many|which|what)(?: ones| of (?:them|those|these))? (?:came|have come|did come) true(?: so far)?|did any(?: of (?:them|those|these))? come true|(?:сколько|что|какие)(?: из (?:них|этого))?(?: уже)? сбылось|какие(?: из них)?(?: уже)? сбылись|(?:which|what|how many|did|have|do|are)(?: of| any| any of)? ?(?:your |my |the |these |those )?(?:guess(?:es)?|predictions?|forecasts?)(?: i kept| that| you made| have| has| did| ever)* ?(?:came|come|coming|were|was|are|turned out|been|got|get)(?: to be| out)? (?:true|right|correct|wrong)|what (?:did|have) you (?:get|got|gotten|guess|guessed|predict|predicted)(?: right| wrong| correctly)?|did (?:it|they|anything)(?: you (?:guessed|predicted|said))? come true|(?:какие|сколько|что из)(?: из)? ?(?:твоих |моих |этих )?(?:догад[а-я]+|предсказани[а-я]+|прогноз[а-я]+)? ?(?:уже )?(?:сбыл[а-я]+|верн[а-я]+|угадан[а-я]+)|что (?:уже )?сбылось|(?:догадки|предсказания|прогнозы) (?:уже )?сбылись)(?: so far| yet| already| this year| in 20\d\d)?$/u;
/** "Would you have been right about 2025?", "What would you have said about last month?" */
const THAT_TIME = `(?:(?:my |the )?(?:last month|last year|year|month|(?:${MONTH_NAMES.join('|').toLowerCase()})(?: (?:19|20)\\d\\d)?|(?:19|20)\\d\\d)|it|that|this|me|right)`;
const BEFOREHAND = new RegExp(
  `^(?:(?:would|could) ${YOU} have (?:been right|guessed|known|predicted|seen it coming|got|gotten)(?: ${THAT_TIME})*(?: (?:about|for|in) ${THAT_TIME})?|what would ${YOU} have (?:said|guessed|predicted|told me)(?: (?:about|for|of) ${THAT_TIME})?(?: a year ago| last year| before)?|(?:что бы ты (?:сказал|предсказал)а?|(?:ты )?(?:угадал|предсказал)а? бы(?: ты)?|ты бы (?:угадал|предсказал)а?)(?: (?:про|о|об|мой|прошлый|прошлом|год|году|месяц|месяце|(?:19|20)\\d\\d|${[...ru.MONTHS, ...ru.IN_MONTHS].join('|')}))*)$`,
  'u',
);
/** More steps today than yesterday, or this week than last. */
const STEPS_NOW = /\b(?:walk|steps?)\b|(?<![а-яё])(?:шаг|пройду)/u;
const NOW_OR_WEEK = /\b(?:today|tonight|this week)\b|(?<![а-яё])(?:сегодня|эт[а-яё]+ недел)/u;
/** "When will I write my 3,000th message?" */
const WHEN_ROUND = /(?:\bwhen\b|(?<![а-яё])когда(?![а-яё])).*?(?<!\d)(\d{1,3}(?:[ ,.]\d{3})+|\d+)(?:th|st|nd|rd)?(?![\d%])/u;

/** "Will 2027 be a good year?": nobody can know. */
const HOW_GOOD = /\b(?:20\d\d|year|month|week|weekend|tomorrow|life|future|it|things|everything)\b.*\b(?:good|great|bad|better|worse|hard|easy|fun|lucky|best|worst)\b|\b(?:good|great|bad|better|worse|hard|easy|fun|lucky)\b.*\b(?:20\d\d|year|month|week|weekend)\b|(?:хорош|лучш|плох|худш|легк|л[её]гк|тяж[её]л|трудн|удачн|счастлив).*(?:20\d\d|год|жизн)|(?:20\d\d|год|жизн).*(?:хорош|лучш|плох|худш|легк|л[её]гк|тяж[её]л|трудн|удачн|счастлив)/u;
const GOOD_MONTH = new RegExp(`\\b(?:${MONTH_NAMES.join('|').toLowerCase()})\\b.*\\b(?:good|great|bad|better|worse|hard|easy|fun|lucky|best|worst)\\b|(?:${[...ru.MONTHS, 'месяц', 'недел[яи]', 'завтра', 'выходные'].join('|')}).*(?:хорош|лучш|плох|худш|легк|л[её]гк|тяж[её]л|трудн|удачн|счастлив)|(?:хорош|лучш|плох|худш|легк|л[её]гк|тяж[её]л|трудн|удачн|счастлив).*(?:${[...ru.MONTHS, 'месяц', 'недел[яи]'].join('|')})`, 'u');
/** Where I'll be, live or work: my life as it is now says it. */
const WHERE = /\bwhere\b.*\b(?:be|live|living|work|working|end up)\b|(?<![а-яё])где(?![а-яё]).*(?:буд(?:у|ем)|жить|работать)/u;
const MY_AGE_THEN = /\b(?:how old|what age) (?:will|am|would) i (?:be|going to be|turn)\b|\bwhen (?:will|do|am) i (?:going to )?(?:turn|be) (\d{1,3})\b|(?<![а-яё])сколько (?:мне (?:лет )?|лет мне )(?:будет|исполнится)(?![а-яё])|(?<![а-яё])сколько (?:лет )?(?:будет|исполнится) мне(?![а-яё])|(?<![а-яё])когда мне (?:будет|исполнится) (\d{1,3})(?!\d)/u;
/** A question about me and what hasn't happened: "Who will I meet in 2027?" A past day can't answer it. */
const OF_MINE = /^(?:(?:and|so|but|ok)\s+)*(?:what|which|who|whom|where|when|why|how)\b.*?\bwill (?:be )?(?:i|we|my|there)\b|^(?:(?:а|и|ну)\s+)*(?:что|кто|кого|с кем|где|когда|куда|как|какой|какая|какие|сколько)(?![а-яё]).*(?<![а-яё])буд(?:у|ем)(?![а-яё])/u;

// ---------- a day, a week or a month ahead ----------

/** `month` is the month a guess can be about, and `part` says the time asked about is longer than that. `eve`: New Year's Eve
 * and January 1, which have guesses of their own. `days`: a week, a weekend or a month, still a time ahead on its last day. */
export type Soon = { from: string; until: string; en: string; ru: string; month: string | null; part?: true; eve?: true; days?: true };
const MONTH_IN = new RegExp(`\\b(?:in|for|this|next|of) (${MONTH_NAMES.join('|').toLowerCase()})\\b|(?<![а-яё])(?:в|на|за) (${ru.IN_MONTHS.join('|')}|${ru.MONTHS.join('|')})(?![а-яё])`, 'u');
const nextMonth = (month: string) => (month.endsWith('-12') ? `${Number(month.slice(0, 4)) + 1}-01` : `${month.slice(0, 5)}${String(Number(month.slice(5)) + 1).padStart(2, '0')}`);

/** "What's on tomorrow?", «Что у меня на следующей неделе?»: every word is one of these, so nothing else is asked. */
const ON_THEN = new Set(
  `a after agenda am any anything are at be big calendar coming days weeks few couple several two three four five six seven ten following dates day do does doing for going happening happens have how i important in is like look looking looks my next now of on our plan planned plans s schedule
something special the there this to tomorrow up we week weekend what month ${MONTH_NAMES.join(' ').toLowerCase()}
ближайшие ближайшую ближайших дни дней недели недель две три четыре пять шесть семь десять пару несколько будет в выглядит выходные выходных день есть завтра и как какая какие какой месяц месяце мои моих мой моя мы на неделе неделю неделя нас планах планы по послезавтра следующая следующей следующем
следующие следующих следующую следующий у меня что эта этих эти это этом этой эту ${ru.IN_MONTHS.join(' ')} ${ru.MONTHS.join(' ')}`.split(/\s+/),
);
/** "What dates are coming up?", "When is the next anniversary?", «Какие даты впереди?»: the ones that come every year. */
const DATES = /\b(?:dates|anniversar(?:y|ies))\b.*\b(?:coming|upcoming|next|ahead|soon|(?:in|of|for) (?:my )?20\d\d)\b|\b(?:coming|upcoming|next)\b.*\b(?:dates|anniversar(?:y|ies))\b|(?<![а-яё])(?:дат[аы]?|годовщин[аы]?)(?![а-яё]).*(?:скоро|впереди|ближайш|следующ)|(?:скоро|впереди|ближайш|следующ).*(?<![а-яё])(?:дат[аы]?|годовщин[аы]?)(?![а-яё])/u;
/** New Year's Eve, not the whole new year. */
const NEW_YEAR = /\bnew year(?:'?s\b|s? (?:eve|day|night|party)\b)|\b(?:on|celebrat\w+|ring in|see in) (?:the )?new year\b|(?<![а-яё])(?:на|под|встре[а-яё]+|отме[а-яё]+|праздн[а-яё]+) (?:этот )?нов[а-яё]+ год|новогодн/u;
/** A season: how it is asked for, its name after "for" in both languages, and its first month. */
const SEASONS: [RegExp, string, string, number][] = [
  [/\bspring\b|(?<![а-яё])весн/u, 'spring', 'весну', 3],
  [/\bsummer\b|(?<![а-яё])лет(?:о|ом|а|у)(?![а-яё])/u, 'summer', 'лето', 6],
  [/\bautumn\b|\b(?:in|this|next|the|my|will|does) fall\b(?! (?:in|out|for|off|asleep|apart|behind|down|ill)\b)|(?<![а-яё])осен/u, 'the fall', 'осень', 9],
  [/\bwinter\b|(?<![а-яё])зим/u, 'winter', 'зиму', 12],
];
const MONTHS_AHEAD = /\b(?:next|coming) (?:(few|couple of|two|three|four|six|\d) )?months\b|(?<![а-яё])(?:ближайш|следующ)[а-яё]+ (?:(два|три|четыре|шесть|\d) )?месяц(?:а|ы|ев)(?![а-яё])/u;
const HALF = /\b(first|second) half of (?:(?:the|this|my|next) year|(20\d\d))\b|(?<![а-яё])(перв|втор)[а-яё]+ половин[а-яё]* (?:года|(20\d\d))/u;
const REST = /\b(?:rest|end|remainder) of (?:(?:the|this|my) year|(?:my )?(20\d\d))\b|до конца года|конец года/u;

/** A month on its own, when only words about the time ahead are around it: "What will January be like?", «Чего ждать от февраля?».
 * "May" counts only where a month stands: "what may happen" isn't about it. */
const MONTH_ALONE = new RegExp(`\\b(${MONTH_NAMES.filter((month) => month !== 'May').join('|').toLowerCase()}|(?<=\\b(?:will|my|about|does|is|predict|guess|expect|and|or) )may(?! (?:i|my|we|it|the|next)\\b))\\b|(?<![а-яё])(${[...ru.MONTHS, ...ru.IN_MONTHS, ...ru.OF_MONTHS].join('|')})(?![а-яё])`, 'u');
const TIME_ONLY = new Set([
  ...ONLY_AHEAD, ...ON_THEN, ...ru.OF_MONTHS,
  ...`today tonight spring summer autumn fall winter eve day days night months weeks few couple two three four six first second half rest end remainder
сегодня весна весной весны весну лето летом лета лету осень осенью осени зима зимой зимы зиму новогодняя новогоднюю ночь месяцев месяца месяцы ближайшие ближайших три половина половину года конца конец`.split(/\s+/),
]);
const onlyTime = (q: string) => (q.match(/[\p{L}\p{N}]+/gu) ?? []).every((word) => TIME_ONLY.has(word) || TIME_ONLY.has(word.replace(/ё/gu, 'е')) || /^\p{N}+$/u.test(word));
/** Whether a question asks what a day, a week or a month ahead will be like, and nothing else: "What will January be like?",
 * "How will next week go?", "Predict my February", «Каким будет следующий месяц?». */
const asksTime = (q: string) => onlyTime(q) && (FUTURE.test(q) || PREDICTS.test(q) || GUESS_ME.test(q) || /\b(?:next|tomorrow|coming|ahead|expect|predict\w*|forecast\w*|guess\w*)\b|предска|прогноз|догадк|\bdoes\b.*\blook\b|следующ|выглядит|(?<![а-яё])завтра|(?<![а-яё])(?:жд[её]т|ждать|ожидать)(?![а-яё])/u.test(q));

const onThen = (q: string) => /\b(?:what|any|anything|something|do i|is there|how(?:'s| is| does) my)\b|(?<![а-яё])(?:что|как|какая|какие|какой|есть)(?![а-яё])/u.test(q) && (q.match(/[\p{L}\p{N}]+/gu) ?? []).every((word) => ON_THEN.has(word) || /^\p{N}+$/u.test(word));

/** Some whole months from `first` on, told by the first of them that hasn't begun. Null when they are over. */
function monthsFrom(first: string, n: number, today: string, en: string, russian: string): Soon | null {
  const all = [first];
  while (all.length < n) all.push(nextMonth(all[all.length - 1]));
  const until = addDays(`${nextMonth(all[n - 1])}-01`, -1);
  if (until < today) return null;
  return { from: `${first}-01` > today ? `${first}-01` : today, until, en, ru: russian, month: all.find((month) => month > today.slice(0, 7)) ?? all[n - 1], part: true, days: true };
}

/** The time ahead a question names when it is longer than a month and shorter than a year: a season, the next few months, half
 * a year, the rest of this one. */
function longerAsked(q: string, today: string): Soon | null {
  const year = Number(today.slice(0, 4));
  const some = MONTHS_AHEAD.exec(q);
  if (some) {
    const said = some[1] ?? some[2] ?? '';
    const n = { 'couple of': 2, two: 2, four: 4, six: 6, два: 2, четыре: 4, шесть: 6 }[said] ?? (Number(said) || 3);
    return monthsFrom(nextMonth(today.slice(0, 7)), n, today, `the next ${some[1] ?? 'few'} months`, 'ближайшие месяцы');
  }
  const half = HALF.exec(q);
  if (half) {
    const of = Number(half[2] ?? half[4] ?? (/\bthis year\b/u.test(q) ? year : yearAhead(today)));
    const second = half[1] === 'second' || half[3] === 'втор';
    return monthsFrom(`${of}-${second ? '07' : '01'}`, 6, today, `the ${second ? 'second' : 'first'} half of ${of}`, `${second ? 'вторую' : 'первую'} половину ${of} года`);
  }
  const rest = REST.exec(q);
  if (rest && (!rest[1] || Number(rest[1]) === year)) return monthsFrom(today.slice(0, 7), 13 - Number(today.slice(5, 7)), today, `the rest of ${year}`, 'остаток года');
  const season = /\blast\b|прошл/u.test(q) ? undefined : SEASONS.find(([said]) => said.test(q));
  if (!season) return null;
  const [, en, russian, first] = season;
  const written = /(?<!\d)2\d{3}(?!\d)/.exec(q)?.[0];
  // it is the first one that isn't over; winter begins in one year and ends in the next, and "next winter" isn't the one now
  for (const of of [year - 1, year, year + 1, ...(Number(written) > year + 1 ? [Number(written)] : [])]) {
    const time = first === 12 ? `${of}–${of + 1}` : String(of);
    const one = monthsFrom(`${of}-${String(first).padStart(2, '0')}`, 3, today, first === 9 ? `the fall of ${of}` : `${en} ${time}`, `${russian} ${time}`);
    if (one && (!written || one.until.startsWith(written) || one.from.startsWith(written)) && !(one.from === today && /\bnext\b|следующ/u.test(q))) return one;
  }
  return null;
}

const SOME_DAYS: Record<string, number> = { couple: 2, 'couple of': 2, few: 4, several: 5, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10, две: 2, два: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, десять: 10, пару: 2, несколько: 4 };
/** The day, week or month ahead a question names, with how a sentence says it, or null: "tomorrow", "this weekend", "next
 * month", "in January". A month of no year is the next one to come. */
export function soonAsked(q: string, today: string): Soon | null {
  const day = (n: number, en: string, russian: string): Soon => ({ from: addDays(today, n), until: addDays(today, n), en, ru: russian, month: null });
  if (/\bday after tomorrow\b|послезавтра/u.test(q)) return day(2, 'the day after tomorrow', 'послезавтра');
  if (/\btomorrow\b|(?<![а-яё])завтра(?![а-яё])/u.test(q)) return day(1, 'tomorrow', 'завтра');
  if (/\b(?:today|tonight)\b|(?<![а-яё])сегодня(?![а-яё])/u.test(q)) return day(0, 'today', 'сегодня');
  const weekday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7; // Monday is 0
  if (/\bweekend\b|выходн/u.test(q)) {
    const later = /\bnext weekend\b|следующ/u.test(q);
    const saturday = 5 - weekday + (later ? 7 : 0);
    return { from: addDays(today, Math.max(0, saturday)), until: addDays(today, saturday + 1), en: later ? 'next weekend' : 'this weekend', ru: later ? 'следующие выходные' : 'выходные', month: null, days: true };
  }
  if (/\bnext week\b|следующ[а-яё]* недел/u.test(q)) return { from: addDays(today, 7 - weekday), until: addDays(today, 13 - weekday), en: 'next week', ru: 'следующую неделю', month: null, days: true };
  // "the next 7 days", "the next few days", «в ближайшие дни», «на ближайшие две недели»
  const some = /\b(?:next|coming|upcoming|following) (?:(few|couple of|couple|several|\d{1,2}|two|three|four|five|six|seven|ten) )?(days|weeks)\b/u.exec(q) ?? /ближайш[а-яё]+ (?:(\d{1,2}|две|два|три|четыре|пять|шесть|семь|десять|пару|несколько) )?(дн[а-яё]+|недел[а-яё]+)/u.exec(q);
  if (some) {
    const weeks = /^(?:weeks|недел)/u.test(some[2]);
    const n = Number(some[1]) || SOME_DAYS[some[1] ?? ''] || (weeks ? 2 : 4);
    const [en, russian] = [some[1] ? `the next ${some[1]} ${some[2]}` : `the coming ${some[2]}`, some[1] ? `ближайшие ${some[1]} ${some[2]}` : weeks ? 'ближайшие недели' : 'ближайшие дни'];
    if (n * (weeks ? 7 : 1) <= 60) return { from: today, until: addDays(today, n * (weeks ? 7 : 1)), en, ru: russian, month: null, days: true };
  }
  // an English week begins on Sunday: asked that day, "this week" is the one ahead
  if (/\b(?:this|my) week\b|(?:эт[а-яё]*|мо[а-яё]*|у меня) недел/u.test(q)) return { from: today, until: addDays(today, weekday === 6 && !/недел/u.test(q) ? 6 : 6 - weekday), en: 'this week', ru: 'эту неделю', month: null, days: true };
  const now = today.slice(0, 7);
  const whole = (month: string): Soon => ({ from: month === now ? today : `${month}-01`, until: addDays(`${nextMonth(month)}-01`, -1), en: monthTitle(month), ru: `${ru.MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`, month, days: true });
  if (NEW_YEAR.test(q)) return { from: `${today.slice(0, 4)}-12-31`, until: `${Number(today.slice(0, 4)) + 1}-01-01`, en: "New Year's Eve", ru: 'Новый год', month: null, eve: true };
  const longer = longerAsked(q, today);
  if (longer) return longer;
  if (/\bnext month\b|следующ[а-яё]* месяц/u.test(q)) return whole(nextMonth(now));
  if (/\b(?:this|my) month\b|(?:эт|мо)[а-яё]* месяц/u.test(q)) return whole(now);
  const named = MONTH_IN.exec(q) ?? (onlyTime(q) ? MONTH_ALONE.exec(q) : null);
  if (!named) return null;
  const n = named[1] ? MONTH_NAMES.findIndex((month) => month.toLowerCase() === named[1]) : Math.max(...[ru.IN_MONTHS, ru.MONTHS, ru.OF_MONTHS].map((months) => months.indexOf(named[2])));
  const written = /(?<!\d)(2\d{3})(?!\d)/.exec(q)?.[1];
  const of = (year: string) => `${year}-${String(n + 1).padStart(2, '0')}`;
  const month = written ? of(written) : of(today.slice(0, 4)) >= now ? of(today.slice(0, 4)) : of(String(Number(today.slice(0, 4)) + 1));
  return month < now ? null : whole(month);
}

/** "Next year", "in the new year", «в новом году». */
const NEXT_YEAR = /\bnext year\b|\b(?:in|for|of|over|during) (?:the|this) (?:new|coming) year\b(?! (?:eve|day))|следующ[а-яё]* год|(?<![а-яё])в(?: этом)? новом году(?![а-яё])/u;
/** The year going on: "What is coming up this year?", asked on January 1 and on June 15, is about what is left of it. */
const THIS_YEAR = /\bthis (?:whole |entire )?year\b|\b(?:by|before|until|till) (?:the )?end of the year\b|\brest of (?:the|this|my) year\b|(?<![а-яё])(?:в этом году|на этот год|за этот год|этого года|до конца года)(?![а-яё])/u;
/** The year a question is about: written out, "this year", "next year", or "in 5 years". Null when it names none. */
export function yearAsked(q: string, today: string): number | null {
  const now = Number(today.slice(0, 4));
  const written = /(?<!\d)(2\d{3})(?!\d)/.exec(q);
  if (written) return Number(written[1]);
  if (NEXT_YEAR.test(q)) return now + 1;
  if (THIS_YEAR.test(q)) return now;
  const years = /\bin (\d{1,2}|a|one|two|three|five|ten|twenty) years?\b|через (\d{1,2})?\s?(?:год|года|лет)(?![а-яё])/u.exec(q);
  if (!years) return null;
  const NUMBERS: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, five: 5, ten: 10, twenty: 20 };
  const n = years[1] ?? years[2] ?? 'a';
  return now + (NUMBERS[n] ?? Number(n));
}

/** The year a question about what comes next means. In January and February "next year" is the one that has just begun, as
 * "my year" is still the one before (answers.ts: whole_time). */
export function yearMeant(q: string, today: string): number | null {
  const year = yearAsked(q, today);
  const named = /(?<!\d)2\d{3}(?!\d)/.test(q) || !NEXT_YEAR.test(q);
  return year !== null && !named && Number(today.slice(5, 7)) <= 2 ? year - 1 : year;
}

/** Whether a line is a plan, and not a note kept today that may tell what happened. */
export const surely = (e: Entry, today: string): boolean => !!e.plan || e.day !== today || e.kind !== 'my note';
/** What I wrote down for later, the soonest first: never a time I handle with care, nor a line that names someone who has died. */
export const planned = (life: LeadLife, year: number | null, soon: Soon | null = null): Entry[] => ahead(life, year, soon).slice(0, 3);
/** From my list, quiet until that day: it is told for a day or a week, and for "What are my plans?", but it is no answer to a month or a year. */
export const fromMyList = (e: Entry): boolean => !PLAN_KINDS.has(e.kind) || e.text.startsWith('On my list: ');
const forDays = (soon: Soon | null) => !!soon && soon.until <= addDays(soon.from, 7);
/** All of it. */
export function ahead(life: LeadLife, year: number | null = null, soon: Soon | null = null): Entry[] {
  const within = (day: string) => (soon ? day >= soon.from.slice(0, day.length) && day <= soon.until.slice(0, day.length) && (day.length === 10 || soon.month !== null) : year === null || day.startsWith(String(year)));
  // today belongs to this week, this month and this year
  const [now, only] = [soon ? soon.from <= life.today && life.today <= soon.until : year === Number(life.today.slice(0, 4)), soon?.from === life.today && soon.until === life.today && !soon.days];
  const all = life.found
    .filter((e) => (PLAN_KINDS.has(e.kind) || e.plan) && (e.plan || afterToday(e.day, life.today) || (now && e.day === life.today)) && within(e.day))
    .filter((e) => !inCare(life.mine, e.day) && !namesGone(life.mine, e.text) && (!fromMyList(e) || (soon ? forDays(soon) : year === null)));
  // a note kept today for today may be a plan or what happened. Asked for today alone it is told when nothing is surely a plan: "I haven't
  // written anything down for today" would be wrong. This week and this month have it too, unless it hurts
  const sure = all.filter((e) => surely(e, life.today));
  return (only ? (sure.length ? sure : all) : now ? all.filter((e) => surely(e, life.today) || !hurts(e.text)) : sure)
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}

const tripsAhead = (life: LeadLife, year: number | null, soon: Soon | null): Entry[] => ahead(life, year, soon).filter((e) => surely(e, life.today) && A_TRIP.test(e.text.toLowerCase())).slice(0, 3);

const best = <G extends Guess>(guesses: G[]): G | undefined => [...guesses].sort((a, b) => b.score.right / b.score.of - a.score.right / a.score.of)[0];

/** A counted guess in Russian: «Догадка на январь 2027: не меньше 20 сообщений.» */
function countedRu(guess: Extract<Guess, { kind: 'least' | 'year' }>): string {
  const time = guess.kind === 'year' ? guess.at : `${ru.MONTHS[Number(guess.at.slice(5, 7)) - 1]} ${guess.at.slice(0, 4)}`;
  return `Догадка на ${time}: не меньше ${ru.thousandsRu(guess.n)} ${WHATS_RU[guess.what]}.`;
}
const fairRu = ({ right, of }: { right: number; of: number }) => {
  const n = Math.round((right / of) * 10);
  return n === 10 ? 'верно почти всегда' : `верно примерно ${n} из 10 раз`;
};

/** Which guesses are worth telling first: what I couldn't have said myself, before how many messages I'll write. */
const TELLING: Guess['kind'][] = ['back', 'round', 'first', 'eveWith', 'eve', 'than'];

/** A guess as the answer to "what will my year be like": what happens and when, in one sentence. Null for a kind that
 * says nothing without the page around it. */
function told(guess: Guess, people: LeadLife['people'], russian: boolean): string | null {
  const month = Number(guess.at.slice(0, 4)) * 12 + Number(guess.at.slice(5, 7)) - 1;
  if (guess.kind === 'round') {
    const who = guess.who && guess.who !== PHOTOS ? guess.who : null;
    const n = russian ? ru.thousandsRu(guess.n) : thousands(guess.n);
    if (russian) return `Примерно ${ru.during(month, month)} будет ${who ? `сообщение номер ${n} в переписке${ru.declines(who) ? ` с ${ru.personRu(who, 2)}` : `: ${who}`}` : guess.who ? `фото номер ${n}` : `моё сообщение номер ${n}`}.`;
    const around = aroundWords(guess.at, guess.at.slice(0, 4));
    return who ? `${around}, ${called(who, people as never)} and I will probably reach message number ${n}.` : `${around} I'll probably ${guess.who ? 'take my' : 'write my'} ${n}th ${guess.who ? 'photo' : 'message'}.`;
  }
  if (russian) {
    if (guess.kind === 'back') return `${capital(ru.during(month, month))}, скорее всего, появится кто-то, с кем не было переписки полгода.`;
    if (guess.kind === 'first') return `${capital(ru.during(month, month))} среди двух людей, с кем я пишу больше всего, скорее всего, будет ${ru.personRu(guess.who[0])}.`;
    return null;
  }
  if (guess.kind === 'back') return `In ${MONTH_NAMES[month % 12]}, someone I haven't written with for half a year will probably be back.`;
  if (guess.kind === 'two' || guess.kind === 'least' || guess.kind === 'year') return null;
  // on the year's page this stands under the month's name; alone it has to say the month itself
  if (guess.kind === 'than') return `In ${MONTH_NAMES[month % 12]} ${guess.at.slice(0, 4)} I'll probably ${guessWords(guess, people as never).replace(/^I'll /, '')}`;
  return guessWords(guess, people as never).replace(/\bwill (?!probably)|\bI'll (?!probably)/, (word) => `${word}probably `);
}

/** How often guesses were right, all of these together. */
const fairOf = (guesses: Guess[], russian: boolean): string => {
  const score = { right: guesses.reduce((sum, g) => sum + g.score.right, 0), of: guesses.reduce((sum, g) => sum + g.score.of, 0) };
  return russian ? fairRu(score) : fairWords(score).toLowerCase();
};

/** New Year's Eve and January 1: how many people will hear from me, and who for certain. Null when there is no guess. */
function aboutEve(guesses: Guess[], life: LeadLife, russian: boolean): { say: string; fair: string } | null {
  const some = guesses.find((g): g is Extract<Guess, { kind: 'eve' }> => g.kind === 'eve');
  const one = guesses.find((g): g is Extract<Guess, { kind: 'eveWith' }> => g.kind === 'eveWith');
  if (!some && !one) return null;
  const who = one ? (russian ? ru.personRu(one.who[0]) : called(one.who[0], life.people as never)) : '';
  const say = russian
    ? `В новогоднюю ночь или 1 января ${some ? `я, скорее всего, напишу не меньше чем ${some.n} людям${who ? `, и среди них, скорее всего, будет ${who}` : ''}` : `среди тех, кому я напишу, скорее всего, будет ${who}`}.`
    : some ? `At least ${some.n} people will probably hear from me on New Year's Eve or January 1${who ? `, and ${who} will probably be one of them` : ''}.` : `${who} will probably hear from me on New Year's Eve or January 1.`;
  const { right, of } = [some, one].flatMap((g) => g?.score ?? []).sort((a, b) => a.right / a.of - b.right / b.of)[0];
  return { say, fair: russian ? `верно в ${right} из последних ${of} лет` : fairWords({ right, of }, true).toLowerCase() };
}

/** The dates of a time ahead that I already know, in sentences, "" when there are none. */
function known(life: LeadLife, from: string, until: string, russian: boolean): string {
  const dates = life.coming?.(from, until) ?? [];
  if (dates.length && from === life.today && until === from && dates.every(({ kind }) => kind === 'birthday')) return birthdaysOn(dates, russian);
  return saidDates(dates, russian, { near: 2 });
}
const WRITTEN = (russian: boolean, soon: Soon | null = null) => (russian ? (soon ? `Вот что записано на ${soon.ru}.` : 'Вот что впереди.') : `This is what I wrote down for ${soon ? soon.en : 'later'}.`);
/** What I wrote down for later, and first what is for today or for this month: "Today: “The exhibition with Mom”." */
function writtenAhead(lines: Entry[], today: string, russian: boolean, soon: Soon | null = null): string {
  if (soon) return WRITTEN(russian, soon);
  const named = (day: string) => lines.filter((e) => e.day === day).map(({ text }) => (russian ? `«${bareLine(text)}»` : `“${bareLine(text)}”`));
  const [now, month] = [named(today), named(today.slice(0, 7))];
  const said = [now.length ? `${russian ? 'Сегодня' : 'Today'}: ${russian ? ru.inWords(now) : joined(now)}.` : '', month.length ? `${russian ? 'В этом месяце' : 'This month'}: ${russian ? ru.inWords(month) : joined(month)}.` : ''].filter(Boolean);
  if (!said.length) return WRITTEN(russian);
  return [...said, ...(lines.length > now.length + month.length ? [russian ? 'А вот что впереди.' : 'And this is what I wrote down for later.'] : [])].join(' ');
}
const bareLine = (text: string) => text.trim().replace(/[.…]+$/u, '');

/** Asks what comes, not what my life will be like. */
const COMING = /\b(?:coming|ahead|in store|dates?)\b|впереди|(?<![а-яё])дат[аы]?(?![а-яё])/u;
/** What I already know about the year asked about or, when none is named, about the twelve months to come: its dates, and what
 * I wrote down for it. Asked what is `next`, the nearest dates; of this year the two nearest are said too. */
function knownAhead(life: LeadLife, year: number | null, next: boolean, russian: boolean): Answered {
  const now = Number(life.today.slice(0, 4));
  const later = addDays(life.today, 365);
  const dates: Sure[] = life.coming?.(year === null || year === now ? life.today : `${year}-01-01`, year === null ? later : `${year}-12-31`) ?? [];
  // what my calendar has is among the dates; what I wrote down stands under them
  const has = new Set(dates.map(({ day, text }) => `${day} ${text.toLowerCase()}`));
  const lines = ahead(life, year).filter(({ day, kind, text }) => kind !== 'calendar' || !has.has(`${day} ${text.toLowerCase()}`)).slice(0, 3);
  const n = dates.length;
  const answered = (say: string, from: 'data' | 'mine'): Answered => ({ kind: 'answer', say, from, lines, rest: [], sure: true, apart: true, open: 'ahead' });
  if (!n && lines.length) return answered(WRITTEN(russian), 'mine');
  if (!n) {
    // the year is nearly over: what comes after it
    const after = year === now ? saidDates(life.coming?.(`${now + 1}-01-01`, later) ?? [], russian, { most: 2, next: true, more: false }) : '';
    if (after) return answered(`${russian ? `В ${now} году дат больше нет. Следующие уже в ${now + 1}.` : `No more dates in ${now}. The next ones are in ${now + 1}.`} ${after}`, 'data');
    const time = year === null ? '' : russian ? ` на ${year} год` : ` for ${year}`;
    const why = russian ? `Дат${time} здесь пока нет: ни дней рождения, ни годовщин, ни планов.` : `No date${time} is here yet: no birthday, no anniversary and no plan.`;
    return { kind: 'unknown', why, rest: [], sure: true, plan: year === null || year === now ? addDays(life.today, 1) : String(year), more: true };
  }
  const said = `${next || n < 3 ? '' : `${howMany(n, year, now, russian)} `}${saidDates(dates, russian, { next, near: year === now ? 2 : 0 })}`;
  return answered(lines.length ? `${said} ${russian ? 'И вот что записано.' : 'And this is what I wrote down.'}` : said, 'data');
}
/** "I already know 12 dates in my 2027." */
function howMany(n: number, year: number | null, now: number, russian: boolean): string {
  if (russian) return `${year === null ? 'На ближайшие двенадцать месяцев' : year === now ? `До конца ${year} года` : `В моём ${year}`} я уже знаю ${n} ${ru.plural(n, 'дату', 'даты', 'дат')}.`;
  return `I already know ${n} dates ${year === null ? 'in the next twelve months' : year === now ? `in the rest of ${year}` : `in my ${year}`}.`;
}

const FEELS = /\b(?:moods?|feel(?:ing)?|happy|happier|sad|sadder|good|great|bad|better|worse|hard|harder|difficult|tough|rough|easy|easier|fun|lucky)\b|настроени[а-яё]*|(?<![а-яё])(?:чувств|счастлив|груст|хорош|лучш|плох|худш|л[её]гк|тяж[её]л|трудн|удачн)[а-яё]*/gu;
const WHICH_HARD = /\b(?:which|what) month\b.*\b(hardest|worst|saddest|lowest|toughest|best|happiest|easiest)\b|(?<![а-яё])какой месяц.*(?<![а-яё])(?:(хорош|лучш|счастлив|л[её]гк)|плох|худш|тяж[её]л|трудн|груст)/u;
/** "Will January be hard for me?", "What month will be the hardest?": nobody can know, but my mood diary has the Januaries before it, and
 * the best or lowest month of each year (the one rule for that: moods.ts). Null when it asks something else too, or the diary has none.
 * Nothing of a time I handle with care. */
function moodsBefore(q: string, soon: Soon | null, life: LeadLife, marks: Marks, russian: boolean, question: string): Answered | null {
  const without = q.replace(FEELS, ' ');
  const which = WHICH_HARD.exec(q);
  if ((without === q && !which) || NEVER.test(without)) return null; // being sick is not a mood
  const hide = careHidden(marks, question, life.today);
  const all = life.found.filter((entry) => entry.kind === 'mood' && entry.day.length === 7 && entry.day <= life.today && !hide?.(entry)).flatMap((entry): [Entry, Moods][] => {
    const moods = moodsOf(entry);
    return moods && moods.average !== null ? [[entry, moods]] : [];
  });
  const say = (lines: Entry[], text: string): Answered => ({ kind: 'answer', from: 'counted', say: text, lines: [...lines].reverse(), rest: [], sure: true });
  if (which) {
    const best = /^(?:best|happiest|easiest)$/u.test(which[1] ?? '') || !!which[2];
    const years = [...new Set(all.map(([{ day }]) => day.slice(0, 4)))];
    const one = years.flatMap((year) => bestAndLowest(all.filter(([{ day }]) => day.startsWith(year)))[best ? 'best' : 'lowest'].slice(0, 1)).slice(-3);
    if (!one.length) return null;
    const month = ({ day }: Entry) => Number(day.slice(5)) - 1;
    return say(one, russian ? `Этого никто не знает. ${best ? 'Лучший' : 'Самый трудный'} месяц по дневнику настроения: ${ru.inWords(one.map((entry) => `${ru.MONTHS[month(entry)]} ${entry.day.slice(0, 4)}`))}.`
      : `I can't know that. In my mood diary the ${best ? 'best' : 'lowest'} month was ${joined(one.map((entry) => `${MONTH_NAMES[month(entry)]} in ${entry.day.slice(0, 4)}`))}.`);
  }
  const named = (names: readonly string[], sign: (name: string) => string) => names.findIndex((name) => new RegExp(sign(name.toLowerCase()), 'u').test(q)) + 1;
  const month = (soon?.month && !soon.part ? Number(soon.month.slice(5)) : 0) || named(MONTH_NAMES, (name) => `\\b(?:will|in|this|next) ${name}\\b`) || (russian ? named(ru.MONTHS, (name) => `(?<![а-яё])${name}(?![а-яё])`) : 0);
  const before = all.filter(([{ day }, moods]) => month && Number(day.slice(5)) === month && moods.days >= MIN_DAYS).slice(-3);
  if (!before.length) return null;
  const said = before.map(([{ day }, moods]) => `${moodSaid(moods, russian)} ${russian ? 'в' : 'in'} ${day.slice(0, 4)}`);
  return say(before.map(([entry]) => entry), russian ? `Как мне будет, никто не знает. По дневнику настроения ${ru.MONTHS[month - 1]}: ${said.join(', ')}.`
    : `I can't know how I'll feel. In my mood diary ${MONTH_NAMES[month - 1]} was ${joined(said)}.`);
}

/** "Who will I talk to tomorrow?": a day or a week is too short to guess, so it says whom I wrote with most in the latest month here. */
function lately(life: LeadLife, marks: Marks, russian: boolean): Answered | null {
  const groups = new Set(life.people.filter((one) => one.group).map((one) => one.name));
  const named = (entry: Entry) => messagesWith(entry.text).map(([name]) => name).filter((name) => !notUnasked(marks, name) && !groups.has(name) && !life.parted?.(name)).slice(0, 2);
  // the newest month with someone to name: one with only a group chat in it says nothing here
  const latest = life.found.filter((entry) => entry.kind === 'messages' && entry.day.slice(0, 7) <= life.today.slice(0, 7)).sort((a, b) => (a.day < b.day ? 1 : -1)).find((entry) => named(entry).length);
  if (!latest) return null;
  const people = named(latest);
  const month = Number(latest.day.slice(5, 7)) - 1;
  const say = russian
    ? `${NOT_KNOWN(true)} Больше всего сообщений в ${ru.IN_MONTHS[month]} ${latest.day.slice(0, 4)}: ${ru.inWords(people.map((name) => ru.personRu(name)))}.`
    : `${NOT_KNOWN(false)} In ${monthTitle(latest.day.slice(0, 7))} I wrote most with ${joined(people.map((name) => called(name, life.people as never)))}.`;
  return { kind: 'answer', say, from: 'counted', lines: [], rest: [], sure: true };
}

/** What a month will probably be like: one thing I couldn't have said myself, then at least how much of each kind. Null when
 * there is no guess about it. */
function aboutMonth(guesses: Guess[], life: LeadLife, russian: boolean): { say: string; fair: string } | null {
  const first = TELLING.flatMap((kind) => best(guesses.filter((g) => g.kind === kind)) ?? []).find((g) => told(g, life.people, russian));
  const counted = (['sent', 'steps', 'photos'] as const).flatMap((what) => guesses.find((g): g is Extract<Guess, { kind: 'least' }> => g.kind === 'least' && g.what === what && !(first?.kind === 'than' && first.what === what)) ?? []).slice(0, first ? 2 : 3);
  const all = [...(first ? [first] : []), ...counted];
  if (!all.length) return null;
  const at = Number(all[0].at.slice(5, 7)) - 1;
  const parts = first ? [told(first, life.people, russian)!] : [];
  if (counted.length && russian) {
    const each = counted.map((g) => `${ru.thousandsRu(g.n)} ${WHATS_RU[g.what]}`);
    parts.push(`${first ? 'Ещё не меньше' : `Догадка на ${ru.MONTHS[at]} ${all[0].at.slice(0, 4)}: не меньше`} ${each.length > 1 ? `${each.slice(0, -1).join(', ')} и ${each[each.length - 1]}` : each[0]}.`);
  } else if (counted.length) {
    const each = counted.map((g) => guessWords(g, life.people as never).replace(/^I'll /, '').replace(/ in [A-Z]\p{L}+\.$/u, ''));
    parts.push(first ? `I'll ${joined(each)}.` : `In ${MONTH_NAMES[at]} I'll ${joined(each)}.`);
  }
  return { say: parts.join(' '), fair: fairOf(all, russian) };
}

/** "We wrote in 4 of the last 12 months. The year before it was all 12." */
function fewerSaid({ now, before }: Fewer, russian: boolean): string {
  if (now === 12) {
    if (russian) return `Переписка была во всех последних 12 месяцах${before === 12 ? ', как и за год до этого' : `, а за год до этого в ${before}`}.`;
    return `We wrote in every one of the last 12 months${before === 12 ? ', and of the 12 before' : `. The year before it was ${before}`}.`;
  }
  if (russian) return `За последние 12 месяцев ${now ? `переписка была в ${now}` : 'переписки не было'}, а за год до этого ${before === 12 ? 'во всех 12' : `в ${before}`}.`;
  return `${now ? `We wrote in ${now} of the last 12 months.` : "We haven't written in the last 12 months."} The year before it was ${before === 12 ? 'all 12' : before}.`;
}
/** The same for one or two of them, each by name: "Maybe Zoe. We wrote in 4 of the last 12 months." */
const fewerWords = (fewer: Fewer[], people: LeadLife['people'], russian: boolean): string =>
  fewer.map((one, i) => `${russian ? `${i ? 'Ещё, возможно' : 'Возможно'}: ${ru.personRu(one.name)}` : `${i ? 'And maybe' : 'Maybe'} ${called(one.name, people as never)}`}. ${fewerSaid(one, russian)}`).join(' ');

/** When someone and I last wrote. In an old copy of a chat it is only the last message here. */
function lastWrote(name: string, life: LeadLife, russian: boolean): string {
  const people = life.people as Person[];
  const month = people.find((person) => person.name === name)!.last.slice(0, 7);
  const fresh = endWith(people, life.ends ?? null)(name) >= addMonths(life.today, -STALE);
  if (russian) return `${fresh ? 'Последнее сообщение' : 'Последнее сообщение здесь'}: ${ru.date(when(month))}.`;
  return fresh ? `We last wrote in ${monthTitle(month)}.` : `The last message I have is from ${monthTitle(month)}.`;
}
/** What nobody can know, before what can be counted. */
const NOT_KNOWN = (russian: boolean): string => (russian ? 'Этого пока никто не знает.' : "I can't know that yet.");
const SILENT = 36; // months: someone who went quiet longer ago isn't being lost now

/** "I took a trip in 6 of the last 8 years, the latest to Kraków in May 2026." Empty when I took none. */
export function tripsBefore(life: LeadLife, russian: boolean): string {
  const trips = [...(life.months?.values() ?? [])].flatMap((month) => month.trips)
    .filter(({ places, start, end }) => places.length && start <= life.today && !inCare(life.mine, start) && !inCare(life.mine, end))
    .sort((a, b) => (a.start < b.start ? -1 : 1));
  const last = trips[trips.length - 1];
  if (!last) return '';
  const years = new Set(trips.map(({ start }) => start.slice(0, 4))).size;
  // a year that has just begun is none without a trip
  const now = Number(life.today.slice(0, 4));
  const begun = Number(life.today.slice(5, 7)) <= 3 && !last.start.startsWith(String(now)) && Number(trips[0].start.slice(0, 4)) < now;
  const of = now - Number(trips[0].start.slice(0, 4)) + (begun ? 0 : 1);
  const [place, month] = [last.places[0], last.start.slice(0, 7)];
  if (russian) return `${of > 1 ? `Из последних ${of} лет поездки были в ${years}, последняя` : 'Последняя поездка'}: ${ru.placeRu(place)}, ${ru.date(when(month))}.`;
  return `${of > 1 ? `I took a trip in ${years === of ? `every one of the last ${of} years` : `${years} of the last ${of} years`}, the latest` : 'The latest was'} to ${place} in ${monthTitle(month)}.`;
}

/** There is too little of my past here for a guess: what it takes, and a button to add more. */
const TOO_LITTLE = (russian: boolean, why?: string): Answered => ({
  kind: 'unknown',
  why: why ?? (russian
    ? 'Для догадки здесь пока мало моего прошлого. Для первых догадок обычно хватает чуть больше двух лет фото, переписок или шагов, а чтобы угадать, с кем я останусь на связи, нужно три-четыре года переписок.'
    : `My digital self guesses from my own past, and there isn’t enough of it here yet. ${NEEDED}`),
  rest: [],
  sure: true,
  more: true,
});

/** My chats that may go on in Facebook's second file, which isn't here (ahead.ts: goingOn), in either language. */
export function elsewhere({ ends = null }: LeadLife, russian: boolean, guessed: Ahead['stay'] = null): string {
  const said = goingOn(ends, guessed);
  const n = parseInt(said, 10);
  return said && russian
    ? `Возможно, ${n} ${ru.plural(n, 'переписка', 'переписки', 'переписок')} из Messenger ${n % 10 === 1 && n % 100 !== 11 ? 'продолжается' : 'продолжаются'} ${ends?.again ? 'в новом втором файле' : 'во втором файле'} Facebook, а его здесь пока нет.`
    : said;
}

/** Too little for a guess about who I write with. When my chats go on in that file, more years wouldn't help, and it would. */
const notKnown = (life: LeadLife, russian: boolean): Answered =>
  TOO_LITTLE(russian, elsewhere(life, russian) ? `${elsewhere(life, russian)} ${russian ? 'Без него не видно, с кем я сейчас переписываюсь.' : WITHOUT_IT}` : undefined);

/** What my life would be in a year too far to guess, if everything stayed as it is now. */
function asNow(life: LeadLife, ahead: Ahead, year: number, russian: boolean): string {
  const lines = life.me?.lines ?? [];
  const first = (pattern: RegExp) => lines.map((line) => pattern.exec(line)?.[1]).find(Boolean);
  const home = first(/^I live in ([^.]+?)(?:, as of \p{L}+ \d{4})?\.$/u);
  // a job my list last knew within the year is told as my home is
  const [, worked, of, job] = lines.map((line) => /^(?:LinkedIn|My list of jobs) says that in (\p{L}+) (\d{4}) I worked at ([^.]+?)(?: as an? [^.]+)?\.$/u.exec(line)).find(Boolean) ?? [];
  const lately = job && (Number(life.today.slice(0, 4)) - Number(of)) * 12 + Number(life.today.slice(5, 7)) - 1 - MONTH_NAMES.indexOf(worked) <= 12;
  const work = first(/^(?:(?:LinkedIn|My list of jobs) says )?I work at ([^.]+?)(?: as an? [^.]+)?\.$/u) ?? (lately ? job : undefined);
  // where my data ends before today, it is my life of that month
  const [, name = lately ? worked : undefined, last = of] = lines.map((line) => /^I live in [^.]+, as of (\p{L}+) (\d{4})\.$/u.exec(line)).find(Boolean) ?? [];
  const now = name ? (russian ? `на ${ru.monthLabel(Number(last) * 12 + MONTH_NAMES.indexOf(name))} года` : `as of ${name} ${last}`) : russian ? 'сегодня' : 'today';
  const friend = ahead.stay?.people.find(({ chance }) => chance >= 0.65)?.name;
  const since = friend ? life.people.find((p) => p.name === friend)?.first.slice(0, 4) : undefined;
  const years = since ? year - Number(since) : 0;
  const born = /^\d{4}$/.test(life.me?.born ?? '') ? year - Number(life.me?.born) : null;
  if (russian) {
    const parts = [
      ...(born && born < 100 ? [`мне ${born} ${ru.plural(born, 'год', 'года', 'лет')}`] : []),
      ...(home ? [`дом: ${ru.placeRu(home)}`] : []),
      ...(work ? [`работа: ${work}`] : []),
      ...(friend && years > 0 ? [`${ru.personRu(friend)} и я на связи ${years} ${ru.plural(years, 'год', 'года', 'лет')}`] : []),
    ];
    if (!parts.length) return `${year} год слишком далеко для догадки.`;
    return `Если всё останется как сейчас, в ${year} году: ${parts.join(', ')}. Это моя жизнь ${now}, а не догадка.`;
  }
  const parts = [
    ...(born && born < 100 ? [`I'd turn ${born}`] : []),
    ...(home && work ? [`I'd live in ${home} and work at ${work}`] : home ? [`I'd live in ${home}`] : work ? [`I'd work at ${work}`] : []),
    ...(friend && years > 0 ? [`${called(friend, life.people as never)} and I would have written for ${years} ${years === 1 ? 'year' : 'years'}`] : []),
  ];
  if (!parts.length) return `${year} is too far to guess.`;
  return `If everything stays as it is now, in ${year} ${parts.length === 2 ? parts.join(', and ') : joined(parts)}. That is my life ${now}, not a guess.`;
}

/** How good my guesses are: how often the ones here were right when tried on my past. Null when the question is another one. */
function howRight(q: string, life: LeadLife, russian: boolean): Answered | null {
  const which = CAME_TRUE.test(q);
  const beforehand = BEFOREHAND.test(q);
  if (!which && !beforehand && !HOW_RIGHT.test(q)) return null;
  const say = (words: string): Answered => ({ kind: 'answer', say: words, from: 'app', lines: [], rest: [], sure: true });
  const looked = life.back?.() ?? null;
  if (beforehand) {
    if (!looked) return TOO_LITTLE(russian);
    if (russian) return say(heldAgainst(looked, true));
    const [year] = /(?:19|20)\d\d|last year/.exec(q) ?? [''];
    const about = year === 'last year' ? String(Number(life.today.slice(0, 4)) - 1) : year || (/month/.test(q) ? (looked.parts.find((part) => part.about.length > 4)?.about ?? '') : '');
    return say(/^what would/.test(q) ? saidThen(looked, life.people as never, about) : [heldAgainst(looked, false), stayedThen(looked)].filter(Boolean).join(' '));
  }
  const held = looked ? heldAgainst(looked, russian) : '';
  if (which) return say([russian ? 'Догадки я не храню, поэтому сосчитать сбывшиеся нельзя.' : "I don't keep my guesses, so there are none to count.", held].filter(Boolean).join(' '));
  const ahead = life.guessed?.();
  const of = (ahead?.guesses ?? []).reduce((all, { score }) => all + score.of, 0);
  if (!ahead || !of) return TOO_LITTLE(russian);
  const n = Math.round((ahead.guesses.reduce((all, { score }) => all + score.right, 0) / of) * 10);
  const tried = russian
    ? `Если проверить их на моём прошлом, догадки были верны примерно ${n} из 10 раз. Те, что редко были верны, я не говорю.`
    : `When tried on my own past, my guesses were right about ${n} times in 10. One that was seldom right I don't tell.`;
  return say([tried, held].filter(Boolean).join(' '));
}

/** One plain example of how good they are: "Asked beforehand about October 2026 and 2025, 5 of 8 would have come true." */
function heldAgainst({ parts }: LookedBack, russian: boolean): string {
  const { right, of } = backCount(parts);
  return russian
    ? `Если спросить заранее, про ${joinedRu(parts.map(({ about }) => (about.length > 4 ? ru.monthLabel(Number(about.slice(0, 4)) * 12 + Number(about.slice(5)) - 1) : `${about} год`)))} сбылось бы ${right} из ${of}.`
    : `Asked beforehand about ${aboutWhat(parts)}, ${right} of ${of} would have come true.`;
}

/** "Will I walk more today than yesterday?": the day or the week isn't over, so what there is to compare: so far, and before. */
function stepsSoFar({ months, today }: LeadLife, week: boolean, russian: boolean): Answered {
  const on = (day: string) => months?.get(day.slice(0, 7))?.steps.get(day) ?? 0;
  const first = week ? addDays(today, -((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7)) : today; // Monday
  const mean = (from: string, n: number) => {
    const all = Array.from({ length: n }, (_, i) => on(addDays(from, i))).filter((steps) => steps > 0);
    return all.length ? Math.round(all.reduce((sum, steps) => sum + steps, 0) / all.length) : 0;
  };
  const before = week ? mean(addDays(first, -7), 7) : on(addDays(today, -1));
  const sofar = mean(first, 7);
  if (!before) {
    const why = russian ? `Шагов за ${week ? 'прошлую неделю' : 'вчера'} здесь нет, поэтому сравнить не с чем.` : `There are no steps here from ${week ? 'last week' : 'yesterday'}, so there is nothing to compare.`;
    return { kind: 'unknown', why, rest: [], sure: true, more: true };
  }
  const [was, now] = russian ? [ru.thousandsRu(before), ru.thousandsRu(sofar)] : [thousands(before), thousands(sofar)];
  const say = russian
    ? week ? `На прошлой неделе было ${was} шагов в день.${sofar ? ` На этой пока ${now} в день.` : ''}` : `Вчера было ${was} шагов.${sofar ? ` Сегодня пока ${now}.` : ' Сегодня ещё не закончилось.'}`
    : week ? `Last week I walked ${was} steps a day.${sofar ? ` This week it's ${now} a day so far.` : ''}` : `Yesterday I walked ${was} steps.${sofar ? ` Today it's ${now} so far.` : " Today isn't over yet."}`;
  return { kind: 'answer', say, from: 'counted', lines: [], rest: [], sure: true };
}

/** Steps of a month or a year still to come: "I can't know that yet. In January 2026 I walked 6,457 steps a day." */
function stepsBefore({ months, today }: LeadLife, month: string | null, russian: boolean): Answered {
  const mean = (from: string, until: string) => {
    const days = [...(months ?? [])].filter(([at]) => at >= from.slice(0, 7) && at <= until.slice(0, 7)).flatMap(([, view]) => [...view.steps]).filter(([day, steps]) => day >= from && day <= until && steps > 0);
    return days.length >= 10 ? Math.round(days.reduce((sum, [, steps]) => sum + steps, 0) / days.length) : 0;
  };
  const then = month ? `${Number(today.slice(0, 7) < month ? month.slice(0, 4) : today.slice(0, 4)) - 1}${month.slice(4)}` : null;
  const inMonth = then ? mean(`${then}-01`, `${then}-31`) : 0;
  const lately = inMonth || mean(addDays(today, -365), today);
  if (!lately) return { kind: 'unknown', why: russian ? 'Шагов здесь пока нет.' : 'There are no steps here yet.', rest: [], sure: true, more: true };
  const say = russian
    ? `${inMonth ? `В ${ru.IN_MONTHS[Number(then!.slice(5)) - 1]} ${then!.slice(0, 4)}` : 'За последние двенадцать месяцев'} было в среднем ${ru.thousandsRu(lately)} шагов в день.`
    : `In ${inMonth ? monthTitle(then!) : 'the last 12 months'} I walked ${thousands(lately)} steps a day.`;
  return { kind: 'answer', say: `${NOT_KNOWN(russian)} ${say}`, from: 'counted', lines: [], rest: [], sure: true };
}

/** The question without the name of someone called Will, so it isn't read as the word: "What did Will write to me?" */
const A_WILL = /(?<=\b(?:did|does|do|has|have|had|was|were|is|are|to|with|from|for|about|of|and|or|by|than|last|first|when|dear)\s)will\b(?!\s+(?:i|we|my|it|there|you)\b)|\bwill(?='s\b)|^will(?= (?:and|or|wrote|said|was|is|has|had|did|told|sent)\b)/gu;
const withoutWill = (q: string, people: LeadLife['people']) => (/\bwill\b/u.test(q) && people.some(({ name }) => /^will\b/iu.test(name)) ? q.replace(A_WILL, 'someone') : q);

/** The question without the books and shows of mine it names, when they are three words or more: "Tomorrow and Tomorrow and
 * Tomorrow" is no day, and "The Summer I Turned Pretty" no season. */
function withoutTitles(q: string, { titles }: LeadLife): string {
  for (const { title } of [...(titles?.dated ?? []), ...(titles?.undated ?? [])]) {
    const name = plainly(title);
    if (name.split(' ').length > 2 && q.includes(name)) return q.replace(name, 'it');
  }
  return q;
}

/** The next trip: what I wrote down for later, or that none is and how often I went before. */
export function nextTrip(question: string, life: LeadLife, marks: Marks): Reply | null {
  const russian = ru.isCyrillic(question);
  return NEXT_TRIP[+russian].test(tidy(question)) ? aboutFuture(russian ? 'Я поеду путешествовать?' : 'Will I travel?', life, marks) : null; // when, and not where: what is written down comes first
}

/** The answer to a question about the future, or null when it isn't one, or is one for the search. `named` finds a
 * person written another way («Нине»), only when it's needed. `before` says what a time of the year was like in other years. */
export function aboutFuture(question: string, life: LeadLife, marks: Marks, named: () => string | null = () => null, before: (soon: Soon) => Reply | null = () => null): Answered | null {
  if (!life.guessed) return null;
  const q = withoutTitles(withoutWill(plainly(question), life.people), life);
  const russian = ru.isCyrillic(q);
  const nth = WHOS_THE.exec(q);
  if (nth) {
    const said = nth[1] ?? nth[2];
    const n = /^\d/.test(said) ? Number.parseInt(said, 10) : (russian ? ORDINALS_RU : ORDINALS).findIndex((word) => said.startsWith(word)) + 3;
    const people = (life.guessed().stay?.people ?? []).filter(({ name }) => !outOfTouch(marks, name));
    if (people.length >= 3 && n === people.length) return aboutFuture(russian ? 'Кому я ещё буду писать?' : 'Who will I still be writing to?', life, marks, named);
  }
  const next = NEXT.test(q);
  // "What's coming up in 2027?" is about the whole year, and "What's coming up in March?" about what is written down for it
  const whole = asksAhead(q, yearMeant(q, life.today), life.today);
  const plans = PLANNED.test(q) && !next && !whole && !TRIPS_ONLY.test(q);
  const losing = LOSING.test(q);
  const now = Number(life.today.slice(0, 4));
  const year = plans ? yearAsked(q, life.today) : yearMeant(q, life.today);
  const predicts = PREDICTS.test(q);
  const soon = soonAsked(q, life.today);
  const on = soon !== null && (soon.until > life.today || !!soon.days) && onThen(q); // on a Sunday "this week" is only today, and still ahead
  const like = soon !== null && (asksTime(q) || (ONLY_A_MONTH.test(q) && soon.month !== null && soon.month > life.today.slice(0, 7))) && !/\bi (?:be )?do(?:ing)?\b|(?<![а-яё])дел(?:аю|ать)(?![а-яё])/u.test(q); // what that time will be like; what I'll do in it is a plan of mine first
  const comesBack = COMES_BACK.test(q) && (FUTURE.test(q) || russian);
  const dates = DATES.test(q);
  const right = howRight(q.replace(/ё/gu, 'е'), life, russian);
  if (right) return right;
  const trips = PLANNED.test(q) && TRIPS_ONLY.test(q);
  if (!FUTURE.test(q) && !next && !plans && !trips && !dates && !losing && !whole && !predicts && !on && !like && !(ODDS.test(q) && TOUCH.test(q)) && !comesBack && !(year !== null && year > now && TRAVEL.test(q))) return null;
  if (year !== null && year < now) return null; // "what will I ... in 2020" is about my past
  // with nothing but words about the time ahead in it, a word that is close to a name ("Make a prediction", with a Маке in my
  // chats) is no name
  const person = namedPlainly(question, life.people) ?? (whole || on || like ? null : named());
  const names = person !== null;
  if (!names && (FUTURE.test(q) || like)) {
    const felt = moodsBefore(q, soon, life, marks, russian, question);
    if (felt) return felt;
  }
  if (NEVER.test(q)) {
    if ((!FUTURE.test(q) && !predicts) || !/\b(?:i|me|my|we)\b|(?<![а-яё])(?:я|мне|меня|мы|мо[йяеи])(?![а-яё])/u.test(q)) return null;
    return NOT_YET(russian);
  }
  if (!names && FUTURE.test(q) && (HOW_GOOD.test(q) || GOOD_MONTH.test(q))) return NOT_YET(russian);
  const answer = (say: string, guess: string | null, lines: Entry[] = []): Answered => ({
    kind: 'answer', say, from: guess === null ? 'mine' : 'guess', lines, rest: [], sure: true, ...(guess ? { fair: guess } : {}),
  });

  const age = names ? null : MY_AGE_THEN.exec(q);
  if (age) {
    const born = Number(myBirthYear(life) ?? NaN);
    if (!born) return { kind: 'unknown', why: russian ? 'Год моего рождения здесь не записан.' : 'I haven’t said what year I was born.', rest: [], tell: 'born', sure: true };
    const turning = Number(age[1] ?? age[2] ?? NaN);
    const then = turning ? born + turning : (year ?? Number(yearAhead(life.today)));
    if (then < now) return null;
    const years = then - born;
    return { kind: 'answer', say: russian ? `В ${then} году мне исполнится ${years} ${ru.plural(years, 'год', 'года', 'лет')}.` : `I turn ${years} in ${then}.`, from: 'mine', lines: [], rest: [], sure: true };
  }

  const counted = (say: string): Answered => ({ kind: 'answer', say, from: 'counted', lines: [], rest: [], sure: true });

  if (dates && !names && !soon) {
    if (year !== null && year < now) return null;
    const some = life.coming?.(year === null || year === now ? life.today : `${year}-01-01`, year === null ? addDays(life.today, 365) : `${year}-12-31`) ?? [];
    const only = /anniversar|годовщин/u.test(q) ? some.filter(({ kind }) => kind !== 'birthday' && kind !== 'calendar') : some;
    if (only.length) return { kind: 'answer', say: saidDates(only, russian, { next: year === null, near: year === now ? 2 : 0 }), from: 'data', lines: [], rest: [], sure: true, apart: true, open: 'ahead' };
    const what = /anniversar|годовщин/u.test(q);
    return { kind: 'unknown', why: russian ? `${what ? 'Годовщин' : 'Дней рождения и годовщин'} нет ни в моём календаре, ни в заметках, ни в постах.` : `No ${what ? 'anniversary' : 'birthday or anniversary'} is written down in my calendar, notes or posts.`, rest: [], sure: true };
  }

  if (plans && !names) {
    const lines = planned(life, year, soon);
    const sure = soon ? known(life, soon.from, soon.until, russian) : ''; // Anna's birthday is no plan, but good to know
    if (!lines.length && soon) return { kind: 'unknown', why: `${russian ? `На ${soon.ru} пока ничего не записано.` : `I haven't written anything down for ${soon.en}.`}${sure && ` ${sure}`}`, rest: [], sure: true, plan: soon.month ?? soon.from };
    if (!soon && lines.every(fromMyList) && !/\bi\b|\bm[ey]\b|(?<![а-яё])(?:я|меня|мо[йяеи]|мне)(?![а-яё])/u.test(q)) return null;
    if (!soon && lines.every(fromMyList)) {
      const near = saidDates((year === null ? life.coming?.(life.today, addDays(life.today, 365)) : life.coming?.(`${year}-01-01`, `${year}-12-31`)) ?? [], russian, { most: 2, more: false });
      const later = year === null ? (russian ? 'На потом' : 'for later') : russian ? `На ${year} год` : `for ${year}`;
      if (lines.length) return answer([writtenAhead(lines, life.today, russian), near].filter(Boolean).join(' '), null, lines);
      const how = russian ? 'План можно записать заметкой с датой.' : 'A note with a date still to come is a plan.';
      return { kind: 'unknown', why: [russian ? `${later} пока ничего не записано.` : `I haven't written anything down ${later}.`, near, how].filter(Boolean).join(' '), rest: [], sure: true, plan: year !== null && year > now ? String(year) : addDays(life.today, 1) };
    }
    return answer(writtenAhead(lines, life.today, russian, soon), null, lines);
  }

  if (!names && FUTURE.test(q) && STEPS_NOW.test(q) && NOW_OR_WEEK.test(q)) return stepsSoFar(life, /\bweek\b|недел/u.test(q), russian);

  // a day, a week or a month: what I wrote down for it and the dates I know in it; a guess about it only when I ask for one.
  // The guesses are about the very month I ask about, or about New Year's Eve; a season is told by its first month
  const inTime = soon?.month ? (life.guessedAt?.(soon.month) ?? []) : soon?.eve ? life.guessed().guesses.filter((g) => g.at === soon.until) : [];
  const aMonthAtATime = soon?.part ? (russian ? 'Я угадываю по одному месяцу. ' : 'I guess a month at a time. ') : '';
  const wanted = A_GUESS.test(q);
  if (soon && !names && (on || next || like || YEAR_LIKE.test(q) || OF_MINE.test(q)) && !MANY.test(q) && (soon.eve || !WHO.test(q)) && !TRAVEL.test(q)) {
    const some = planned(life, null, soon);
    const lines = soon.eve && some.every(fromMyList) ? [] : some; // the page of that day tells it with how it was before (theday.ts)
    const sure = known(life, soon.from, soon.until, russian);
    const first = sure ? `${sure} ` : '';
    const guess = !wanted ? null : soon.eve ? aboutEve(inTime, life, russian) : aboutMonth(inTime, life, russian);
    if (guess) return answer(`${first}${aMonthAtATime}${guess.say}`, guess.fair, lines);
    // only a thing from my list: how that time usually goes is told after it
    const usually = lines.length && lines.every(fromMyList) && !sure ? before(soon) : null;
    if (lines.length) return answer(`${first}${WRITTEN(russian, soon)}${usually?.kind === 'answer' ? ` ${usually.say}` : ''}`, null, lines);
    if (sure) return { kind: 'answer', say: sure, from: 'data', lines: [], rest: [], sure: true, apart: true, plan: soon.month ?? soon.from };
    const none = russian ? `На ${soon.ru} пока ничего не записано${wanted ? ', и догадки у меня нет' : ''}.` : `I haven't written anything down for ${soon.en}${wanted ? ', and I have no guess for it' : ''}.`;
    const then = wanted ? null : before(soon); // what that time was like in other years
    if (then?.kind === 'answer') return { ...then, say: `${none} ${then.say}`, plan: soon.month ?? soon.from };
    return { kind: 'unknown', why: none, rest: [], sure: true, plan: soon.month ?? soon.from };
  }

  if (!names && WHAT_ELSE.test(q)) return NOT_THAT(russian);

  // someone I haven't written with for long: that there will be one, never who
  if (!names && comesBack) {
    const back = [...inTime, ...life.guessed().guesses].find((g) => g.kind === 'back');
    const say = back ? told(back, life.people, russian) : null;
    if (back && say) return answer(`${aMonthAtATime}${say} ${russian ? 'Кто это будет, я не угадываю.' : "Who it'll be I can't guess."}`, fairOf([back], russian));
    return { kind: 'unknown', why: russian ? 'Такой догадки у меня нет.' : 'I have no guess about that.', rest: [], sure: true };
  }

  const ahead = life.guessed();
  const far = year !== null && year > Number(ahead.year);
  const guessYear = Number(ahead.year);
  const further = far ? (russian ? ' Дальше я не угадываю.' : " I can't guess further than that.") : '';

  // the day of a round number: "When will I write my 3,000th message?"
  const round = WHEN_ROUND.exec(q);
  const counts = /\b(?:messages?|texts?)\b|сообщени/u.test(q) ? 'sent' : /\b(?:photos?|pictures?)\b|фото|снимк/u.test(q) ? 'photos' : null;
  if (round && counts) {
    const n = Number(round[1].replace(/\D/g, ''));
    const of = ahead.guesses.filter((g): g is Extract<Guess, { kind: 'round' }> => g.kind === 'round' && (counts === 'photos' ? g.who === PHOTOS : (g.who ?? null) === person));
    const guess = of.find((g) => g.n === n) ?? of[0];
    if (!guess) return { kind: 'unknown', why: russian ? 'Для этого числа у меня догадки нет.' : "I don't have a guess for that one.", rest: [], sure: true };
    const none = guess.n === n ? '' : russian ? 'Для этого числа догадки нет. ' : "I don't have a guess for that one. ";
    return answer(`${none}${told(guess, life.people, russian)}`, russian ? fairRu(guess.score) : fairWords(guess.score).toLowerCase());
  }

  // one person: nobody can know whether we'll still write, and a number about someone says less than how it went (Dec 25, 2026)
  if (person && (losing || TOUCH.test(q)) && !MANY.test(q)) {
    // someone I said has died: no "not yet", only that our words are here
    if (marks.gone.has(person)) {
      const say = russian ? (ru.declines(person) ? `Наша переписка с ${ru.personRu(person, 2)} остаётся здесь.` : `Наша переписка остаётся здесь: ${person}.`) : `What ${called(person, life.people as never)} and I wrote is still here.`;
      return { kind: 'answer', say, from: 'chats', lines: [], rest: [], sure: true };
    }
    if (marks.quiet.has(person)) return null;
    // the guess about that very month, or about New Year's Eve, when it names them
    const then = MOST.test(q) || wanted ? inTime.find((g) => (g.kind === 'first' || g.kind === 'eveWith') && g.who[0] === person) : undefined;
    if (then && !losing) return answer(`${aMonthAtATime}${told(then, life.people, russian)}`, fairOf([then], russian));
    const last = life.people.find((p) => p.name === person)?.last;
    const often = ahead.often?.find(({ name }) => name === person);
    const moved = !!life.ends?.goOn?.has(person); // our chat may go on in a file that isn't here
    // "Will Anna write to me tomorrow?": how often we write, or whom I wrote with that night in other years
    if (!losing) {
      const night = soon?.eve ? before(soon) : null;
      const short = russian ? ru.personRu(person) : called(person, life.people as never);
      if (night?.kind === 'answer' && night.say.includes(short)) return { ...night, say: `${NOT_KNOWN(russian)} ${night.say}` };
      if (often && !moved) return counted(`${NOT_KNOWN(russian)} ${fewerSaid(often, russian)}`);
    }
    const less = losing ? ahead.fewer?.find(({ name }) => name === person) : undefined;
    if (less) return counted(`${russian ? 'Возможно' : 'Maybe'}. ${fewerSaid(less, russian)}`);
    if (losing && often) return counted(`${often.now < 9 && often.now < often.before ? (russian ? 'Возможно, немного' : 'Maybe a little') : russian ? 'Не похоже' : "It doesn't look like it"}. ${fewerSaid(often, russian)}`);
    if (!last) return null;
    if (moved) {
      return TOO_LITTLE(russian, russian ? `${ru.declines(person) ? `Наша переписка с ${ru.personRu(person, 2)}` : `${person}: наша переписка`}, возможно, продолжается во втором файле Facebook, а его здесь пока нет, поэтому сказать нельзя.`
        : `My chat with ${called(person, life.people as never)} may go on in Facebook's second file, and it isn't here yet, so I can't tell.`);
    }
    return counted(losing ? lastWrote(person, life, russian) : `${NOT_KNOWN(russian)} ${lastWrote(person, life, russian)}`);
  }
  if (names) return null; // anything else about a person is for my plans and the search

  if (losing) {
    // what can be counted, and no chance: who I write with in far fewer months than a year before, then who went quiet last
    const fewer = (ahead.fewer ?? []).filter(({ name }) => !outOfTouch(marks, name)).slice(0, 2);
    if (fewer.length) return counted(fewerWords(fewer, life.people, russian));
    if (!ahead.stay && life.ends?.goOn?.size) return notKnown(life, russian);
    const silent = quiet(life.people as Person[], life.ends ?? null)
      .filter(({ name, last }) => !outOfTouch(marks, name) && !life.parted?.(name) && !inCare(life.mine, last) && last >= addMonths(life.today, -SILENT) && !isEx(said(life.mine, mineKey.personIs(name)) ?? ''))
      .sort((a, b) => (a.last < b.last ? 1 : -1)).slice(0, 2);
    if (silent.length) return counted(silent.map(({ name }, i) => `${i ? '' : russian ? 'Возможно: ' : 'Maybe '}${russian ? ru.personRu(name) : called(name, life.people as never)}. ${lastWrote(name, life, russian)}`).join(' '));
    const often = (ahead.often ?? []).filter(({ name }) => !outOfTouch(marks, name));
    if (!often.length) return notKnown(life, russian);
    const same = often.filter(({ now, before }) => now >= Math.min(before, 11)).slice(0, 3).map(({ name }) => (russian ? ru.personRu(name) : called(name, life.people as never)));
    const nobody = russian ? 'Похоже, что ни с кем.' : 'Nobody, as far as I can see.';
    return counted(same.length ? `${nobody} ${russian ? `Не реже, чем год назад, в переписке: ${ru.inWords(same)}.` : `I write with ${joined(same)} at least as often as a year ago.`}` : nobody);
  }

  // who will write to me that night: who did in the years before (asked.ts goes on with theday.ts)
  if (WHO.test(q) && soon?.eve && !wanted) return { kind: 'unknown', why: russian ? `На ${soon.ru} пока ничего не записано.` : `I haven't written anything down for ${soon.en}.`, rest: [], sure: true, plan: soon.from };
  if (WHO.test(q) && soon && !soon.month && !soon.eve) {
    const near = lately(life, marks, russian);
    if (near) return near;
  }
  if (WHO.test(q)) {
    const stays = STILL.test(q);
    if (stays && !ahead.stay && life.ends?.goOn?.size) return notKnown(life, russian);
    const second = elsewhere(life, russian, ahead.stay);
    const near = stays || (!soon && year === null && !wanted && !MOST.test(q)) ? lately(life, marks, russian) : null;
    if (near) return stays && near.kind === 'answer' && second ? { ...near, say: `${near.say} ${second}` } : near;
    const first = stays ? undefined : inTime.find((g) => g.kind === 'first') ?? (MOST.test(q) ? best(ahead.guesses.filter((g) => g.kind === 'first')) : undefined);
    const said = first ? told(first, life.people, russian) : null;
    if (first && said) return answer(`${first.at === soon?.month ? aMonthAtATime : ''}${said}${further}`, fairOf([first], russian));
    return (second ? null : lately(life, marks, russian)) ?? notKnown(life, russian);
  }

  // steps still to come aren't guessed: what they were in that month a year before, or in the last twelve months
  if (!names && (MANY.test(q) || predicts || FUTURE.test(q)) && WHATS[0][1].test(q)) return stepsBefore(life, soon?.month ?? null, russian);

  const counted_ = MANY.test(q) || predicts ? WHATS.find(([, pattern]) => pattern.test(q))?.[0] : undefined;
  if (MANY.test(q) && !counted_ && OF_MINE.test(q) && !TRAVEL.test(q)) {
    return { kind: 'unknown', why: NOT_KNOWN(russian), rest: [], sure: true };
  }
  if (counted_) {
    const what = counted_;
    const of = ahead.guesses.filter((g): g is Extract<Guess, { kind: 'least' | 'year' }> => (g.kind === 'least' || g.kind === 'year') && g.what === what);
    const aMonth = /\b(?:month|january|february|march|april|may|june|july|august|september|october|november|december)\b|месяц|январ|феврал|март|апрел|мае|июн|июл|август|сентябр|октябр|ноябр|декабр/u.test(q);
    const guess = inTime.find((g): g is Extract<Guess, { kind: 'least' }> => g.kind === 'least' && g.what === what) ?? of.find((g) => g.kind === (aMonth || what === 'steps' ? 'least' : 'year')) ?? of[0];
    if (!guess) {
      return { kind: 'unknown', why: russian ? 'Для такой догадки моих данных пока мало.' : `I don't have enough of my own past to guess my ${COUNTED[what]} yet.`, rest: [], sure: true, more: true };
    }
    // asked about February when the guess is about January, or about a day: said first, so the number isn't taken for it
    const other = guess.kind === 'least' && guess.at === soon?.month ? aMonthAtATime : soon ? (russian ? `На ${soon.ru} у меня догадки нет. ` : `I have no guess for ${soon.en}. `) : '';
    return answer(`${other}${russian ? countedRu(guess) : guessWords(guess, life.people as never)}${further}`, russian ? fairRu(guess.score) : fairWords(guess.score).toLowerCase());
  }

  // "Will I walk more in 2027?": more or fewer than in the same month a year before
  if (FUTURE.test(q) && !names && /\b(?:more|less|fewer)\b|(?<![а-яё])(?:больше|меньше)(?![а-яё])/u.test(q)) {
    const what = WHATS.find(([, pattern]) => pattern.test(q))?.[0];
    const guess = [...inTime, ...ahead.guesses].find((g): g is Extract<Guess, { kind: 'than' }> => g.kind === 'than' && g.what === what);
    if (guess) {
      const at = Number(guess.at.slice(5, 7)) - 1;
      const say = russian
        ? `Догадка на ${ru.MONTHS[at]} ${guess.at.slice(0, 4)}: ${guess.more ? 'больше' : 'меньше'} ${WHATS_RU[guess.what]}, чем за тот же месяц год назад (${ru.thousandsRu(guess.before)}).`
        : told(guess, life.people, false);
      if (say) return answer(`${guess.at === soon?.month ? aMonthAtATime : ''}${say}${further}`, fairOf([guess], russian));
    }
    // no guess whether it's more, but how much at least, and how much it was
    const least = ahead.guesses.find((g): g is Extract<Guess, { kind: 'year' }> => g.kind === 'year' && g.what === what);
    if (least && !soon) {
      return answer(
        (russian ? `Больше ли, я не угадываю. ${countedRu(least)} За последние двенадцать месяцев: ${ru.thousandsRu(least.past)}.`
          : `I can't guess whether it'll be more. ${guessWords(least, life.people as never)} In my last twelve months it was ${thousands(least.past)}.`) + further,
        fairOf([least], russian),
      );
    }
  }

  // where I'll go: what I wrote down, or how often I went before. Trips were never guessed better than by chance (tried Dec 23, 2026)
  if (TRAVEL.test(q)) {
    const there = names ? null : aboutGoingThere(question, life);
    if (there) return there;
    const lines = tripsAhead(life, year, soon);
    if (lines.length) return answer(russian ? 'Вот что впереди.' : 'This is what I wrote down for later.', null, lines);
    const time = soon ? (russian ? ` на ${soon.ru}` : ` for ${soon.en}`) : year === null ? '' : russian ? ` на ${year} год` : ` for ${year}`;
    const none = russian ? `Поездка${time} пока не записана.` : `No trip is written down${time} yet.`;
    const plan = soon ? (soon.month ?? soon.from) : year !== null ? String(year) : addDays(life.today, 1);
    const before = tripsBefore(life, russian);
    // "Where will I go next?", with no month and no year: the place that keeps coming up, and its page says how often I went to one
    const [place] = (!soon && year === null && life.pages?.places()) || [];
    // asked where, it is the same prediction as in "Predict my 2027" (yearahead.ts), and never a second answer beside it
    const likely = !soon && (year === null || year === guessYear) && /\bwhere\b|(?<!\p{L})(?:куда|где)(?!\p{L})/u.test(q) ? placeSaid(life, russian) : null;
    if (likely) return { kind: 'answer', say: `${likely} ${none}`, from: 'guess', lines: [], rest: [], sure: true, apart: true, plan, open: 'wanted' };
    if (place) return { kind: 'answer', say: [none, before, keepsComing(place, russian)].filter(Boolean).join(' '), from: 'data', lines: [], rest: [], sure: true, plan, open: 'wanted' };
    return before ? { kind: 'answer', say: `${none} ${before}`, from: 'trips', lines: [], rest: [], sure: true, plan } : { kind: 'unknown', why: none, rest: [], sure: true, plan };
  }

  if (!names && WHERE.test(q)) return { kind: 'answer', say: asNow(life, ahead, year ?? guessYear, russian), from: 'data', lines: [], rest: [], sure: true };
  if (!next && !whole && OF_MINE.test(q) && !YEAR_LIKE.test(q) && !far) return NOT_YET(russian);
  if (!next && !whole && !YEAR_LIKE.test(q) && !(far && /\b(?:where|what|how)\b|(?<![а-яё])(?:где|что|как|чем)(?![а-яё])/u.test(q))) return null;
  // "What is coming up in 2028?": all the dates its page has, and not one of them with my life as it is now
  if (far && COMING.test(q) && (life.coming?.(`${year}-01-01`, `${year}-12-31`) ?? []).length > 1) return knownAhead(life, year, next, russian);
  if (far) {
    // what would be if nothing changed is my data as it is, not a guess
    const round = saidDates((life.coming?.(`${year}-01-01`, `${year}-12-31`) ?? []).filter(({ birthday }) => !birthday), russian, { most: 1, more: false });
    return { kind: 'answer', say: [round, asNow(life, ahead, year, russian)].filter(Boolean).join(' '), from: 'data', lines: planned(life, year), rest: [], sure: true, apart: true };
  }
  const known_ = knownAhead(life, year, next, russian);
  if (!wanted || (year !== null && year < guessYear)) return known_;
  // what happened before, counted, then the dates that are sure (yearahead.ts); with nothing to count the dates are the answer
  const told_ = forecast(life, guessYear, russian);
  if (told_) return { kind: 'answer', say: forecastSaid(told_), from: 'guess', lines: [], rest: [], sure: true, forecast: told_ };
  if (known_.kind === 'answer') return known_;
  const many = howManyThen(ahead, life, russian);
  return many ? answer(many, '') : notKnown(life, russian);
}

/** With no date and nothing that happened before: how many photos or posts the year will have, and what would say more. Never my
 * messages: how many I'll write is nothing anybody asks for. */
function howManyThen(ahead: Ahead, life: LeadLife, russian: boolean): string | null {
  const some = ahead.guesses.filter((g): g is Extract<Guess, { kind: 'least' | 'year' }> => (g.kind === 'year' || g.kind === 'least') && g.what !== 'sent');
  const guess = best(some.filter(({ kind }) => kind === 'year')) ?? best(some);
  if (!guess) return null;
  return russian ? `${countedRu(guess)} Переписки рассказали бы больше.` : `${guessWords(guess, life.people as never)} Chats would tell more.`;
}

/** Whether a question gets what my own past says about the year (yearahead.ts), which takes a while to count. */
export function asksForecast(question: string, today: string): boolean {
  const q = plainly(question);
  return A_GUESS.test(q) && asksAhead(q, yearMeant(q, today), today);
}

/** What the questions to offer are made from: the dates of the year that comes (coming.ts: sureDates, with my plans), and
 * whether a month of mine stands out from the others (surprise.ts). */
export type ToCome = { year: string; dates: Sure[]; unusual: boolean };

/** The questions about what comes next that my data already answers for certain, the whole year first, and one about my most
 * unusual month. Nothing that can only be guessed is offered. */
export function futureQuestions({ year, dates, unusual }: ToCome, russian = false): string[] {
  return [
    ...(dates.length > 1 ? [russian ? `Что впереди в ${year} году?` : `What's coming in ${year}?`] : []),
    ...(unusual ? [russian ? 'Какой месяц был самым необычным?' : 'What was my most unusual month?'] : []),
    ...(dates.some(({ kind, who }) => kind === 'birthday' && who !== 'me') ? [russian ? 'Чей день рождения следующий?' : 'Whose birthday is next?'] : []),
    ...(dates.some(({ kind }) => kind === 'plan') ? [russian ? `Какие у меня планы на ${year} год?` : `What are my plans for ${year}?`] : []),
  ];
}

/** What to ask after a guess, two at most, in the question's language: the questions about what comes next that I haven't asked
 * yet. After what my past says about the year (`whole`) only one, about a thing that isn't in it. */
export function afterGuess(question: string, ahead: ToCome, asked: string[], whole = false): string[] {
  const done = new Set(asked.map(plainly));
  const move = ru.isCyrillic(question) ? 'Перееду ли я?' : 'Will I move?';
  if (whole && !done.has(plainly(move))) return [move];
  const others = futureQuestions(ahead, ru.isCyrillic(question)).filter((each) => !done.has(plainly(each)));
  return others.slice(0, 2);
}

/** One of them to offer under the field: another each time I open the app (`turn`). */
export function futureQuestion(ahead: ToCome, turn = 0): string | null {
  const all = futureQuestions(ahead);
  return all.length ? all[turn % all.length] : null;
}
