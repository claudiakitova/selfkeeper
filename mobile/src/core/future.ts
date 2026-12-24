// Questions about what hasn't happened yet: "Predict my 2027", "What's next?", "What will I be doing in 2030?", "Will I
// still write to Nina next year?", "What will I do tomorrow?", in English and Russian. The answer is a plan I wrote down, a guess
// from my own past (ahead.ts) with how often such a guess was right, or, for a year too far to guess, what my life would
// be if everything stayed as it is now; that one is answered when I ask it and never offered. It says which of the three it is. It never guesses about health, moods, money or
// love; those are told that nobody can know. Any other question goes on to the search as before.
//
// Phone only, like the guesses themselves.

import { aroundWords, called, COUNTED, fairWords, guessWords, likeWords, NEEDED, outOfTen, PHOTOS, stayedWords, yearAhead, type Ahead, type Guess, type Stays, type What } from './ahead.ts';
import { afterToday, outOfTouch, type Entry, type Marks } from './ask.ts';
import { betFor, monday, scoreWords } from './bets.ts';
import { addDays, joined, MONTH_NAMES, monthTitle, thousands } from './dates.ts';
import { myBirthYear } from './known.ts';
import type { LeadLife, Reply } from './lead.ts';
import { namedPlainly } from './meant.ts';
import { inCare, namesGone } from './thisday.ts';
import * as ru from './words.ts';

/** The guesses about the year ahead, worked out when a question needs them. */
export type Guessed = () => Ahead;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
type Answered = Extract<Reply, { kind: 'answer' | 'unknown' }>;

const FUTURE = /\b(?:will|won't|gonna|going to|i'll|we'll)\b|(?<![а-яё])(?:буд(?:у|ет|ем|ут|ешь)|напишу|пройду|сниму|жд[её]т|стану|станет|поед(?:у|ем)|полечу|полетим|отправлюсь)(?![а-яё])/u;
const NEXT = /^(?:so )?what(?:'s| is| comes| happens| will happen) (?:next|ahead|coming)(?: (?:for me|in my life|year|for us))?$|^what(?:'s| is) (?:my|the) future$|^(?:а )?что (?:дальше|будет(?: дальше| потом)?|меня жд[её]т(?: дальше)?)$/u;
const YEAR_LIKE = /\bwhat (?:will|is) (?:my )?(?:life|year|next year|20\d\d|21\d\d)\b.*\b(?:be|look|bring|like)\b|\bwhat will (?:i|happen|my)\b|\bwhat am i going to\b|\bwhat's (?:going to happen|in store)\b|(?:каким|какой) будет|что (?:будет|я буду|меня жд[её]т|произойд[её]т|случится)|(?:чем|как) я буду/u;
const PLANNED = /\b(?:planned|plans?|coming up|on my calendar)\b|(?<![а-яё])(?:планы?|планах|запланирован[оа]?)(?![а-яё])/u;
const WHO = /\bwho\b.*\b(?:writ|text|talk|messag|in touch|friends?|lose|los)|(?<![а-яё])(?:кому|кем|кого)(?![а-яё]).*(?:пис|общ|обща|потеря|перепис)/u;
const TOUCH = /\b(?:writ\w*|text\w*|talk\w*|messag\w*|in touch|lose|losing|friends)\b|(?<![а-яё])(?:пис\w*|пис[а-яё]*|общат[а-яё]*|перепис[а-яё]*|дружить|на связи)/u;
/** Who I'm drifting away from now: the same guess, asked from the other side. */
const LOSING = /\b(?:am i|i'm|i am|are we|we're|who's|who is|(?:is|are) .+)\b.*\b(?:los(?:e|ing) (?:touch|contact)|drifting (?:apart|away)|growing apart|slipping away|fading away)\b|(?<![а-яё])теря(?:ю|ем) (?:связь|контакт)|(?<![а-яё])(?:кто|мы).*отдаля(?:ется|ются|емся)(?![а-яё])/u;
const MANY = /\bhow (?:many|much|far)\b|(?<![а-яё])сколько(?![а-яё])/u;
/** Where I'll go, and what a plan of mine says when it is a trip. */
const TRAVEL = /\b(?:travel\w*|trips?|vacation|holidays?|fly)\b|\bwhere (?:will|am) i (?:go|going|be going|fly|visit)\b|(?<![а-яё])(?:поед(?:у|ем)|поездк|полеч|путешеств|отпуск)/u;
const A_TRIP = /\b(?:trip|flight|fly|flying|travel\w*|hotel|train to|vacation|holidays?|airport|visit\w*)\b|(?<![а-яё])(?:поезд|рейс|перел[её]т|вылет|отел|отпуск|путешеств|самол[её]т|аэропорт)/u;
/** Nobody can know these, and an app has no business guessing. */
const NEVER =
  /\b(?:die|dying|death|dead|sick|ill|illness|disease|cancer|dementia|alzheimer\w*|healthy|health|forget|memory|pregnan\w*|baby|happy|happier|sad|depress\w*|anxious|lonely|alone|rich|poor|money|earn\w*|lottery|win|marry|married|wedding|divorc\w*|love|break up|(?:stay|be|live) together)\b|(?:умр|умер|смерт|боле(?:ть|ю|зн)|забол|рак(?:ом)?(?![а-яё])|деменц|альцгеймер|здоров|забуд|памят|берем|реб[её]н|счастлив|груст|депресс|одинок|богат|бедн|деньг|зарабат|лотере|замуж|жен(?:юсь|ат)|свадьб|разв[её]д|любов|любить|расста)/u;
const WHATS: [What, RegExp][] = [
  ['steps', /\bsteps?\b|\bwalk|(?<![а-яё])шаг|пройду/u],
  ['photos', /\bphotos?\b|\bpictures?\b|фото|снимк/u],
  ['stories', /\bstor(?:y|ies)\b|истори|сторис/u],
  ['comments', /\bcomments?\b|комментари/u],
  ['posts', /\bposts?\b|(?<![а-яё])пост/u],
  ['asked', /\bai\b|chatgpt|claude|gemini|(?<![а-яё])ии(?![а-яё])|нейросет/u],
  ['sent', /\bmessages?\b|\btexts?\b|\bwrite\b|сообщени/u],
];
const WHATS_RU: Record<What, string> = { sent: 'сообщений', photos: 'фото', stories: 'сторис', posts: 'постов', comments: 'комментариев', asked: 'разговоров с ИИ', steps: 'шагов в день' };

const PLAN_KINDS = new Set(['my note', 'my line', 'Keep note', 'calendar', 'my answer']);

const NOT_YET = (russian: boolean): Answered => ({ kind: 'unknown', why: russian ? 'Этого ещё не было, и здесь не сказано, что будет.' : 'That hasn’t happened yet. Nothing here can tell.', rest: [], sure: true });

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
  `a about ahead all am an and another any anything are as at be bring brings can change changes come comes coming could describe destiny do does doing else everything
expect for forecast forecasts foresee fortune from future give go goes going gonna guess guesses happen happening happens have hey hold holds how i imagine in
is it know let lie lies life like likely ll look looking looks m make may me might more my myself new next now of ok on one our out outlook please predict predicting
prediction predictions probably re s see shall shape should show so some something store tell that the thing things think this to turn up us we what where
will with would year years you your
а бы будем будет будешь буду будут будущая будущего будущее будущей будущем в видишь во впереди вообще все выглядеть выглядит где год года годом году годы
грядущем грядущий дай дальше для догадка догадки догадку другое думаешь еще ждать ждет ждут же жизни жизнь жизнью за знаешь и изменится к как какая какие каким какими каков какова
каково какое какой лет ли меня мне мной мое моего моей моем моих может можешь можно мой мою моя мы на нам нас наш нибудь новом новый ну о об обо ожидает ожидать
опиши от погадай покажи потом предскажи одно предсказание предсказания предсказать принесет про прогноз прогнозы произойдет пройдет расскажи с сделай скажи следующая
следующего следующем следующий случится со спрогнозируй станет судьба судьбу судьбы так там то ты у угадай угадать чего чем чему что это я`.split(/\s+/),
);

/** Whether a question is about the whole time ahead and nothing in particular: "Predict my 2027", "2027", "What does my
 * future look like?", "Make a prediction", «Чего ждать от 2027?». A year counts from the one the guesses are about. */
export function asksAhead(q: string, year: number | null, today: string): boolean {
  const said = q.replace(/ё/gu, 'е');
  if (year !== null && year < Number(yearAhead(today))) return false;
  if (year === null && !AHEAD_NAMED.test(said) && !GUESS_ME.test(said) && !(FUTURE.test(q) && /\b(?:year|life|happen)\b|(?<![а-я])(?:год|жизн)/u.test(said))) return false;
  if (/\b(?:should|could|can) (?:i|we)\b(?! expect)/u.test(said)) return false; // "what should I do in 2027" is mine to decide
  return (said.match(/[\p{L}\p{N}]+/gu) ?? []).every((word) => ONLY_AHEAD.has(word) || /^\p{N}+$/u.test(word));
}

/** Asks for one guess, not the year: "Predict something about me", "Make a prediction", "Tell my fortune". Asked again, it
 * gets another. */
const ONE = /\b(?:something|anything|else|another|more|fortune|destiny|(?:a|one) (?:new )?(?:prediction|guess|forecast)|what can you (?:predict|guess))\b|(?<![а-я])(?:что нибудь|что то|еще|другое|погадай|одно|судьб[уы])(?![а-я])/u;
const plainly = (question: string) => question.toLowerCase().replace(/[’‘]/g, "'").replace(/[?!.…]+\s*$/u, '').trim();
export function asksOneGuess(question: string, today: string): boolean {
  const q = plainly(question);
  return ONE.test(q.replace(/ё/gu, 'е').replace(/-/g, ' ')) && yearAsked(q, today) === null && asksAhead(q, null, today);
}

/** How good the guesses are, and which came true. The whole question is made of these words. */
const YOU = "(?:you|you guys|it|they|the app|selfkeeper|my digital self|(?:your|my|the|these|those|its) (?:guess(?:es)?|predictions?|forecasts?))";
const HOW_RIGHT = new RegExp(
  `^(?:how (?:good|accurate|reliable|right|precise|correct|sure|trustworthy) (?:are|is|were|was) ${YOU}(?: so far| usually| about (?:this|that|it))?|how (?:often|many times) (?:are|is|were|was|have|has|do|does|did) ${YOU}(?: ever| usually)?(?: been| come| came| get| guess| turn out)?(?: it)? ?(?:right|wrong|true|correct|correctly)?(?: so far| before)?|(?:are|is|were|was) ${YOU}(?: ever| usually| always| any| really| often)* (?:right|good|accurate|true|reliable|correct|wrong)(?: so far)?|(?:can|should|do) i (?:trust|believe|rely on) ${YOU}|how (?:do|does|did|can) ${YOU} (?:guess|predict|know)(?: (?:this|that|it|the future|what comes next|what will happen|what's next|my future))?|(?:насколько|как) (?:точны|верны|хороши|надежны) (?:твои |эти |мои )?(?:догадки|прогнозы|предсказания)|(?:насколько|как) (?:точно|часто|хорошо) ты (?:угадываешь|предсказываешь|прав|права|ошибаешься)|(?:часто )?ли? ?ты (?:часто )?(?:угадываешь|ошибаешься)|(?:можно|стоит) ли (?:тебе|этому|догадкам|этим догадкам) верить|как ты (?:угадываешь|предсказываешь)(?: будущее)?|откуда ты знаешь(?: будущее| что будет)?)$`,
  'u',
);
const CAME_TRUE = /^(?:(?:which|what|how many|did|have|do|are)(?: of| any| any of)? ?(?:your |my |the |these |those )?(?:guess(?:es)?|predictions?|forecasts?)(?: i kept| that| you made| have| has| did| ever)* ?(?:came|come|coming|were|was|are|turned out|been|got|get)(?: to be| out)? (?:true|right|correct|wrong)|what (?:did|have) you (?:get|got|gotten|guess|guessed|predict|predicted)(?: right| wrong| correctly)?|did (?:it|they|anything)(?: you (?:guessed|predicted|said))? come true|(?:какие|сколько|что из)(?: из)? ?(?:твоих |моих |этих )?(?:догад[а-я]+|предсказани[а-я]+|прогноз[а-я]+)? ?(?:уже )?(?:сбыл[а-я]+|верн[а-я]+|угадан[а-я]+)|что (?:уже )?сбылось|(?:догадки|предсказания|прогнозы) (?:уже )?сбылись)(?: so far| yet| already| this year| in 20\d\d)?$/u;
/** More steps today than yesterday, or this week than last: my steps bet, whose guess stays closed (bets.ts). */
const STEPS_NOW = /\b(?:walk|steps?)\b|(?<![а-яё])(?:шаг|пройду)/u;
const NOW_OR_WEEK = /\b(?:today|tonight|this week)\b|(?<![а-яё])(?:сегодня|эт[а-яё]+ недел)/u;
/** "When will I write my 3,000th message?" */
const WHEN_ROUND = /(?:\bwhen\b|(?<![а-яё])когда(?![а-яё])).*?(?<!\d)(\d{1,3}(?:[ ,.]\d{3})+|\d+)(?:th|st|nd|rd)?(?![\d%])/u;

/** "Will 2027 be a good year?": nobody can know. */
const HOW_GOOD = /\b(?:20\d\d|year|life|future|it|things|everything)\b.*\b(?:good|great|bad|better|worse|hard|easy|fun|lucky|best|worst)\b|\b(?:good|great|bad|better|worse|hard|easy|fun|lucky)\b.*\b(?:20\d\d|year)\b|(?:хорош|лучш|плох|худш|легк|л[её]гк|тяж[её]л|трудн|удачн|счастлив).*(?:20\d\d|год|жизн)|(?:20\d\d|год|жизн).*(?:хорош|лучш|плох|худш|легк|л[её]гк|тяж[её]л|трудн|удачн|счастлив)/u;
/** Where I'll be, live or work: my life as it is now says it. */
const WHERE = /\bwhere\b.*\b(?:be|live|living|work|working|end up)\b|(?<![а-яё])где(?![а-яё]).*(?:буд(?:у|ем)|жить|работать)/u;
const MY_AGE_THEN = /\b(?:how old|what age) (?:will|am|would) i (?:be|going to be|turn)\b|\bwhen (?:will|do|am) i (?:going to )?(?:turn|be) (\d{1,3})\b|(?<![а-яё])сколько (?:мне )?(?:лет )?(?:мне )?(?:будет|исполнится)(?: мне)?(?![а-яё])|(?<![а-яё])когда мне (?:будет|исполнится) (\d{1,3})(?!\d)/u;
/** A question about me and what hasn't happened: "Who will I meet in 2027?" A past day can't answer it. */
const OF_MINE = /^(?:(?:and|so|but|ok)\s+)*(?:what|which|who|whom|where|when|why|how)\b.*?\bwill (?:be )?(?:i|we|my|there)\b|^(?:(?:а|и|ну)\s+)*(?:что|кто|кого|с кем|где|когда|куда|как|какой|какая|какие|сколько)(?![а-яё]).*(?<![а-яё])буд(?:у|ем)(?![а-яё])/u;

// ---------- a day, a week or a month ahead ----------

type Soon = { from: string; until: string; en: string; ru: string; month: string | null };
const MONTH_IN = new RegExp(`\\b(?:in|for|this|next|of) (${MONTH_NAMES.join('|').toLowerCase()})\\b|(?<![а-яё])(?:в|на|за) (${ru.IN_MONTHS.join('|')}|${ru.MONTHS.join('|')})(?![а-яё])`, 'u');
const nextMonth = (month: string) => (month.endsWith('-12') ? `${Number(month.slice(0, 4)) + 1}-01` : `${month.slice(0, 5)}${String(Number(month.slice(5)) + 1).padStart(2, '0')}`);

/** "What's on tomorrow?", «Что у меня на следующей неделе?»: every word is one of these, so nothing else is asked. */
const ON_THEN = new Set(
  `a after agenda am anything are at be calendar coming day do doing for going happening have i in is my next now of on our plan planned plans s schedule
something the there this to tomorrow up we week weekend what month ${MONTH_NAMES.join(' ').toLowerCase()}
будет в выходные выходных есть завтра и как какие месяц месяце мои моих мы на неделе неделю нас планах планы по послезавтра следующая следующей следующем
следующие следующих следующую следующий у меня что эта этих эти это этом этой эту ${ru.IN_MONTHS.join(' ')} ${ru.MONTHS.join(' ')}`.split(/\s+/),
);
const onThen = (q: string) => /\b(?:what|anything|something|do i|is there)\b|(?<![а-яё])(?:что|какие|есть)(?![а-яё])/u.test(q) && (q.match(/[\p{L}\p{N}]+/gu) ?? []).every((word) => ON_THEN.has(word) || /^\p{N}+$/u.test(word));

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
    return { from: addDays(today, Math.max(0, saturday)), until: addDays(today, saturday + 1), en: later ? 'next weekend' : 'this weekend', ru: later ? 'следующие выходные' : 'выходные', month: null };
  }
  if (/\bnext week\b|следующ[а-яё]* недел/u.test(q)) return { from: addDays(today, 7 - weekday), until: addDays(today, 13 - weekday), en: 'next week', ru: 'следующую неделю', month: null };
  if (/\bthis week\b|эт[а-яё]* недел/u.test(q)) return { from: today, until: addDays(today, 6 - weekday), en: 'this week', ru: 'эту неделю', month: null };
  const now = today.slice(0, 7);
  const whole = (month: string): Soon => ({ from: month === now ? today : `${month}-01`, until: addDays(`${nextMonth(month)}-01`, -1), en: monthTitle(month), ru: `${ru.MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`, month });
  if (/\bnext month\b|следующ[а-яё]* месяц/u.test(q)) return whole(nextMonth(now));
  if (/\bthis month\b|эт[а-яё]* месяц/u.test(q)) return whole(now);
  const named = MONTH_IN.exec(q);
  if (!named) return null;
  const n = named[1] ? MONTH_NAMES.findIndex((month) => month.toLowerCase() === named[1]) : Math.max(ru.IN_MONTHS.indexOf(named[2]), ru.MONTHS.indexOf(named[2]));
  const written = /(?<!\d)(2\d{3})(?!\d)/.exec(q)?.[1];
  const of = (year: string) => `${year}-${String(n + 1).padStart(2, '0')}`;
  const month = written ? of(written) : of(today.slice(0, 4)) >= now ? of(today.slice(0, 4)) : of(String(Number(today.slice(0, 4)) + 1));
  return month < now ? null : whole(month);
}

/** The year a question is about: written out, "next year", or "in 5 years". Null when it names none. */
export function yearAsked(q: string, today: string): number | null {
  const now = Number(today.slice(0, 4));
  const written = /(?<!\d)(2\d{3})(?!\d)/.exec(q);
  if (written) return Number(written[1]);
  if (/\bnext year\b|следующ[а-яё]* год/u.test(q)) return now + 1;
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
  const named = /(?<!\d)2\d{3}(?!\d)/.test(q) || !/\bnext year\b|следующ[а-яё]* год/u.test(q);
  return year !== null && !named && Number(today.slice(5, 7)) <= 2 ? year - 1 : year;
}

/** What I wrote down for later, the soonest first: never a time I handle with care, nor a line that names someone who has died. */
function planned(life: LeadLife, year: number | null, soon: Soon | null = null): Entry[] {
  const within = (day: string) => (soon ? day.length === 10 ? day >= soon.from && day <= soon.until : soon.month !== null && day === soon.month : year === null || day.startsWith(String(year)));
  return life.found
    .filter((e) => PLAN_KINDS.has(e.kind) && (afterToday(e.day, life.today) || (soon !== null && e.day === life.today)) && within(e.day))
    .filter((e) => !inCare(life.mine, e.day) && !namesGone(life.mine, e.text))
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
    .slice(0, 3);
}

const best = (guesses: Guess[]): Guess | undefined => [...guesses].sort((a, b) => b.score.right / b.score.of - a.score.right / a.score.of)[0];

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
    if (russian) return `Примерно ${ru.during(month, month)} будет ${who ? `сообщение номер ${n} в переписке с ${ru.personRu(who, 2)}` : guess.who ? `фото номер ${n}` : `моё сообщение номер ${n}`}.`;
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

/** The chance that someone and I still write at the end of the year, as a sentence. */
function chance(one: Stays, ahead: Ahead, people: LeadLife['people'], russian: boolean): string {
  const percent = Math.round(one.chance * 100);
  if (russian) return `Шанс, что в конце ${ahead.year} года ${ru.personRu(one.name)} и я всё ещё будем писать друг другу: ${percent}%.`;
  return `There's a ${percent}% chance that ${called(one.name, people as never)} and I will still be writing at the end of ${ahead.year}.`;
}

/** What a chance about someone rests on, for the line under the answer. */
function likeFair(one: Stays, russian: boolean): string {
  if (!one.like?.of) return '';
  if (!russian) return `where ${likeWords(one.like)}`;
  const n = outOfTen(one.like);
  return `где при такой же частой переписке связь оставалась ${one.like.of < 12 ? `${one.like.right} из ${one.like.of} раз` : n === 10 ? 'почти всегда' : n === 0 ? 'очень редко' : `примерно ${n} из 10 раз`}`;
}
/** The same for all the people I write with. */
function stayedFair(ahead: Ahead, russian: boolean): string {
  const all = ahead.stay?.all;
  if (!all?.of) return '';
  if (!russian) return `where ${stayedWords(all)}`;
  const n = outOfTen(all);
  return `где на такой срок оставались ${n === 10 ? 'почти все' : n === 0 ? 'очень немногие' : `примерно ${n} из 10 человек`}`;
}
/** There is too little of my past here for a guess: what it takes, and a button to add more. */
const TOO_LITTLE = (russian: boolean): Answered => ({
  kind: 'unknown',
  why: russian
    ? 'Для догадки здесь пока мало моего прошлого. Для первых догадок обычно хватает чуть больше двух лет фото, переписок или шагов, а чтобы угадать, с кем я останусь на связи, нужно три-четыре года переписок.'
    : `My digital self guesses from my own past, and there isn’t enough of it here yet. ${NEEDED}`,
  rest: [],
  sure: true,
  more: true,
});

/** One guess, and another each time I ask while the app is open (`life.told`): what I couldn't have said myself first,
 * starting somewhere else each time, then how much I'll write, walk and photograph. Null when there is none. */
function oneGuess(ahead: Ahead, life: LeadLife, marks: Marks, russian: boolean): { say: string; fair: string } | null {
  const words = (score: Guess['score']) => (russian ? fairRu(score) : fairWords(score).toLowerCase());
  const line = (guess: Guess) => told(guess, life.people, russian) ?? (guess.kind === 'least' || guess.kind === 'year' ? (russian ? countedRu(guess) : guessWords(guess, life.people as never)) : null);
  const of = (kinds: Guess['kind'][]) => kinds.flatMap((kind) => ahead.guesses.filter((guess) => guess.kind === kind)).flatMap((guess) => {
    const say = line(guess);
    return say ? [{ say, fair: words(guess.score) }] : [];
  });
  const { stay } = ahead;
  const doubtful = (stay?.people ?? []).filter((one) => one.chance < 0.9 && !outOfTouch(marks, one.name)).map((one) => ({
    say: chance(one, ahead, life.people, russian),
    fair: likeFair(one, russian),
  }));
  const telling = [...of(TELLING), ...doubtful];
  const heard = life.told;
  const start = heard ? Math.floor(heard.from * telling.length) : 0;
  const all = [...telling.slice(start), ...telling.slice(0, start), ...of(['least', 'year'])];
  if (!all.length) return null;
  const key = ({ say }: { say: string }) => `ahead ${say}`;
  let pick = all.find((one) => !heard?.lines.has(key(one)));
  if (!pick) {
    for (const one of all) heard?.lines.delete(key(one)); // all of them were told: from the start again
    pick = all[0];
  }
  heard?.lines.add(key(pick));
  return pick;
}

/** What my life would be in a year too far to guess, if everything stayed as it is now. */
function asNow(life: LeadLife, ahead: Ahead, year: number, russian: boolean): string {
  const lines = life.me?.lines ?? [];
  const first = (pattern: RegExp) => lines.map((line) => pattern.exec(line)?.[1]).find(Boolean);
  const home = first(/^I live in ([^.]+)\.$/u);
  const work = first(/^(?:LinkedIn says )?I work at ([^.]+?)(?: as an? [^.]+)?\.$/u);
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
    return `Если всё останется как сейчас, в ${year} году: ${parts.join(', ')}. Это моя жизнь сегодня, а не догадка.`;
  }
  const parts = [
    ...(born && born < 100 ? [`I'd turn ${born}`] : []),
    ...(home && work ? [`I'd live in ${home} and work at ${work}`] : home ? [`I'd live in ${home}`] : work ? [`I'd work at ${work}`] : []),
    ...(friend && years > 0 ? [`${called(friend, life.people as never)} and I would have written for ${years} ${years === 1 ? 'year' : 'years'}`] : []),
  ];
  if (!parts.length) return `${year} is too far to guess.`;
  return `If everything stays as it is now, in ${year} ${parts.length === 2 ? parts.join(', and ') : joined(parts)}. That is my life today, not a guess.`;
}

/** How good my guesses are: how often the ones here were right when tried on my past, and how the ones I kept went. Null
 * when the question is another one. */
function howRight(q: string, life: LeadLife, russian: boolean): Answered | null {
  const which = CAME_TRUE.test(q);
  if (!which && !HOW_RIGHT.test(q)) return null;
  const say = (words: string, from: 'app' | 'guess' = 'app'): Answered => ({ kind: 'answer', say: words, from, lines: [], rest: [], sure: true, open: 'ahead' });
  const kept = life.came?.() ?? null;
  const known = (kept?.results ?? []).filter((r) => r !== null);
  const came = known.filter(Boolean).length;
  const went = kept && known.length
    ? russian ? `Из моих догадок на ${kept.year} год, которые можно проверить, сбылось ${came} из ${known.length}.` : `Of the guesses I kept for ${kept.year}, ${came} of ${known.length} came true so far.`
    : '';
  if (which) {
    if (went) return say(went);
    if (kept) return say(russian ? `Догадки на ${kept.year} год сохранены, но проверить пока нельзя ни одну.` : `I kept my guesses for ${kept.year}, and none of them can be checked yet.`);
    return say(russian ? 'Пока ни одна догадка не сохранена. На странице «Мой год впереди» их можно сохранить, и потом она покажет, какие сбылись.' : "I haven't kept any guesses yet. On My year ahead I can keep them, and later it says which came true.");
  }
  const ahead = life.guessed?.();
  const of = (ahead?.guesses ?? []).reduce((all, { score }) => all + score.of, 0);
  if (!ahead || !of) return went ? say(went) : TOO_LITTLE(russian);
  const n = Math.round((ahead.guesses.reduce((all, { score }) => all + score.right, 0) / of) * 10);
  const tried = russian
    ? `Если проверить их на моём прошлом, догадки, которые здесь есть, были верны примерно ${n} из 10 раз. Те, что редко были верны, не показываются.`
    : `The guesses here were right about ${n} times in 10 when tried on my own past. One that was seldom right isn't shown.`;
  return say([went, tried].filter(Boolean).join(' '));
}

/** Whether I'll walk more today, or this week: my digital self has a guess and doesn't tell, since I guess too. */
function stepsBet(life: LeadLife, kind: 'day' | 'week', russian: boolean): Answered {
  const day = life.guessFrom ?? life.today;
  const bet = life.months ? betFor({ months: life.months }, kind, kind === 'day' ? day : monday(day)) : null;
  if (!bet) {
    return { kind: 'unknown', why: russian ? 'Чтобы угадывать мои шаги, нужны вчерашние шаги и несколько недель до них.' : 'A guess about my steps needs yesterday’s steps and a few weeks before them.', rest: [], sure: true, more: true };
  }
  const say = russian
    ? `Это мой спор о шагах. Моя догадка закрыта, пока ${kind === 'day' ? 'день не закончится' : 'неделя не закончится'}, и можно угадать самостоятельно. Раньше она была бы верна ${bet.score.right} из ${bet.score.of} раз.`
    : `That's my steps bet. My digital self has a guess, closed until the ${kind} is over, and I can guess too. ${scoreWords(kind, bet.score)}`;
  return { kind: 'answer', say, from: 'app', lines: [], rest: [], sure: true, open: 'bet' };
}

/** The question without the name of someone called Will, so it isn't read as the word: "What did Will write to me?" */
const A_WILL = /(?<=\b(?:did|does|do|has|have|had|was|were|is|are|to|with|from|for|about|of|and|or|by|than|last|first|when|dear)\s)will\b(?!\s+(?:i|we|my|it|there|you)\b)|\bwill(?='s\b)|^will(?= (?:and|or|wrote|said|was|is|has|had|did|told|sent)\b)/gu;
const withoutWill = (q: string, people: LeadLife['people']) => (/\bwill\b/u.test(q) && people.some(({ name }) => /^will\b/iu.test(name)) ? q.replace(A_WILL, 'someone') : q);

/** The answer to a question about the future, or null when it isn't one, or is one for the search. `named` finds a
 * person written another way («Нине»), only when it's needed. */
export function aboutFuture(question: string, life: LeadLife, marks: Marks, named: () => string | null = () => null): Answered | null {
  if (!life.guessed) return null;
  const q = withoutWill(plainly(question), life.people);
  const russian = ru.isCyrillic(q);
  const next = NEXT.test(q);
  const plans = PLANNED.test(q);
  const losing = LOSING.test(q);
  const now = Number(life.today.slice(0, 4));
  const year = plans ? yearAsked(q, life.today) : yearMeant(q, life.today);
  const whole = asksAhead(q, year, life.today);
  const predicts = PREDICTS.test(q);
  const soon = soonAsked(q, life.today);
  const on = soon !== null && soon.until > life.today && onThen(q);
  const right = howRight(q.replace(/ё/gu, 'е'), life, russian);
  if (right) return right;
  if (!FUTURE.test(q) && !next && !plans && !losing && !whole && !predicts && !on && !(year !== null && year > now && TRAVEL.test(q))) return null;
  if (year !== null && year < now) return null; // "what will I ... in 2020" is about my past
  // with nothing but words about the time ahead in it, a word that is close to a name ("Make a prediction", with a Маке in my
  // chats) is no name
  const person = namedPlainly(question, life.people) ?? (whole || on ? null : named());
  const names = person !== null;
  if (NEVER.test(q)) {
    if ((!FUTURE.test(q) && !predicts) || !/\b(?:i|me|my|we)\b|(?<![а-яё])(?:я|мне|меня|мы|мо[йяеи])(?![а-яё])/u.test(q)) return null;
    return NOT_YET(russian);
  }
  if (!names && FUTURE.test(q) && HOW_GOOD.test(q)) return NOT_YET(russian);
  const answer = (say: string, guess: string | null, lines: Entry[] = []): Answered => ({
    kind: 'answer', say, from: guess === null ? 'mine' : 'guess', lines, rest: [], sure: true, ...(guess ? { fair: guess } : {}), ...(guess === null ? {} : { open: 'ahead' as const }),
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

  if (plans && !names) {
    const lines = planned(life, year, soon);
    if (!lines.length && soon) return { kind: 'unknown', why: russian ? `На ${soon.ru} пока ничего не записано.` : `I haven't written anything down for ${soon.en}.`, rest: [], sure: true, plan: soon.month ?? soon.from };
    if (!lines.length && !/\bi\b|\bmy\b|(?<![а-яё])(?:я|меня|мо[йяеи]|мне)(?![а-яё])/u.test(q)) return null;
    if (!lines.length) return { kind: 'unknown', why: russian ? 'На потом пока ничего не записано. План можно записать заметкой с датой.' : "I haven't written anything down for later. A note with a date still to come is a plan.", rest: [], sure: true, plan: addDays(life.today, 1) };
    return answer(russian ? 'Вот что записано на потом.' : 'This is what I wrote down for later.', null, lines);
  }

  if (!names && FUTURE.test(q) && STEPS_NOW.test(q) && NOW_OR_WEEK.test(q)) return stepsBet(life, /\bweek\b|недел/u.test(q) ? 'week' : 'day', russian);

  // a day, a week or a month: what I wrote down for it, else a guess about that month; a day is too short to guess
  if (soon && !names && (on || next || YEAR_LIKE.test(q) || OF_MINE.test(q)) && !MANY.test(q) && !WHO.test(q) && !TRAVEL.test(q)) {
    const lines = planned(life, null, soon);
    if (lines.length) return answer(russian ? 'Вот что записано на потом.' : 'This is what I wrote down for later.', null, lines);
    const guesses = life.guessed().guesses.filter((g) => g.at === soon.month);
    const best_ = TELLING.flatMap((kind) => best(guesses.filter((g) => g.kind === kind)) ?? []).find((g) => told(g, life.people, russian));
    const least = best(guesses.filter((g) => g.kind === 'least'));
    const guess = best_ ?? least;
    if (guess) {
      const say = told(guess, life.people, russian) ?? (guess.kind === 'least' ? (russian ? countedRu(guess) : guessWords(guess, life.people as never)) : null);
      if (say) return answer(say, russian ? fairRu(guess.score) : fairWords(guess.score).toLowerCase());
    }
    return { kind: 'unknown', why: russian ? `На ${soon.ru} пока ничего не записано, и догадки у меня нет.` : `I haven't written anything down for ${soon.en}, and I have no guess for it.`, rest: [], sure: true, plan: soon.month ?? soon.from };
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

  // one person: the chance that we still write at the end of the year
  if (person && (losing || TOUCH.test(q)) && !MANY.test(q)) {
    if (outOfTouch(marks, person)) return null;
    const one = ahead.stay?.people.find(({ name }) => name === person);
    const short = called(person, life.people as never);
    if (!one) {
      const last = life.people.find((p) => p.name === person)?.last.slice(0, 7);
      if (!last) return null;
      if (!ahead.stay) return TOO_LITTLE(russian);
      return answer(
        russian ? `${ru.personRu(person)} и я давно не писали друг другу, поэтому догадки нет. Я угадываю только про тех, с кем переписка была в последние три месяца.` : `${short} and I last wrote in ${monthTitle(last)}, so I have no guess. I only guess about people I wrote with in the last three months.`,
        '',
      );
    }
    return answer(`${chance(one, ahead, life.people, russian)}${further}`, likeFair(one, russian));
  }
  if (names) return null; // anything else about a person is for my plans and the search

  if (losing) {
    const people = (ahead.stay?.people ?? []).filter(({ name }) => !outOfTouch(marks, name));
    if (!people.length || !ahead.stay) return TOO_LITTLE(russian);
    const less = people.filter(({ chance }) => chance < 0.65).sort((a, b) => a.chance - b.chance).slice(0, 3);
    const fair = less.length === 1 ? likeFair(less[0], russian) : less.length ? '' : stayedFair(ahead, russian);
    if (!less.length) {
      return answer(
        russian ? `Похоже, что ни с кем. В конце ${ahead.year} года я, скорее всего, буду писать всем, с кем пишу сейчас.`
          : `Nobody, as far as I can guess. At the end of ${ahead.year} I'll probably still be writing to the people I write with now.`,
        fair,
      );
    }
    const names = less.map(({ name }) => (russian ? ru.personRu(name) : called(name, life.people as never)));
    const percent = less.map(({ chance }) => `${Math.round(chance * 100)}%`);
    if (russian) return answer(`Возможно: ${names.map((one, i) => `${one} (${percent[i]})`).join(', ')}. Это шанс, что в конце ${ahead.year} года мы всё ещё будем писать друг другу.`, fair);
    const each = less.length === 1 ? percent[0] : joined(names.map((one, i) => `${percent[i]} for ${one}`));
    return answer(`Maybe ${names.join(' or ')}. The chance that we'll still be writing at the end of ${ahead.year} is ${each}.`, fair);
  }

  if (whole && year === null && asksOneGuess(question, life.today)) {
    const one = oneGuess(ahead, life, marks, russian);
    if (one) return answer(one.say, one.fair);
  }

  if (WHO.test(q)) {
    const first = /\bmost\b|\bbest friend\b|больше всего|чаще всего/u.test(q) ? best(ahead.guesses.filter((g) => g.kind === 'first')) : undefined;
    const said = first ? told(first, life.people, russian) : null;
    if (first && said) return answer(`${said}${further}`, russian ? fairRu(first.score) : fairWords(first.score).toLowerCase());
    const people = (ahead.stay?.people ?? []).filter(({ name }) => !outOfTouch(marks, name));
    if (!people.length || !ahead.stay) return TOO_LITTLE(russian);
    const sum = Math.round(people.reduce((all, { chance }) => all + chance, 0));
    const least = people.reduce((a, b) => (b.chance < a.chance ? b : a));
    const unsure = least.chance < 0.9 ? least : null;
    return answer(
      (russian
        ? `В конце ${ahead.year} года я, скорее всего, буду писать ${sum} из ${people.length} людей, с кем пишу сейчас.${unsure ? ` Меньше всего уверенности здесь: ${ru.personRu(unsure.name)}, ${Math.round(unsure.chance * 100)}%.` : ''}`
        : `At the end of ${ahead.year} I'll probably still be writing to ${sum} of the ${people.length} people I write with now.${unsure ? ` I'm least sure about ${called(unsure.name, life.people as never)}, ${Math.round(unsure.chance * 100)}%.` : ''}`) + further,
      stayedFair(ahead, russian),
    );
  }

  const counted_ = MANY.test(q) || predicts ? WHATS.find(([, pattern]) => pattern.test(q))?.[0] : undefined;
  if (MANY.test(q) && !counted_ && OF_MINE.test(q) && !TRAVEL.test(q)) {
    return { kind: 'unknown', why: russian ? 'Этого я не угадываю. Я угадываю, сколько будет сообщений, фото, постов и шагов.' : "I don't guess that one. I guess how many messages, photos, posts and steps there'll be.", rest: [], sure: true };
  }
  if (counted_) {
    const what = counted_;
    const of = ahead.guesses.filter((g): g is Extract<Guess, { kind: 'least' | 'year' }> => (g.kind === 'least' || g.kind === 'year') && g.what === what);
    const monthly = /\b(?:month|january|february|march|april|may|june|july|august|september|october|november|december)\b|месяц|январ|феврал|март|апрел|мае|июн|июл|август|сентябр|октябр|ноябр|декабр/u.test(q);
    const guess = of.find((g) => g.kind === (monthly || what === 'steps' ? 'least' : 'year')) ?? of[0];
    if (!guess) {
      return { kind: 'unknown', why: russian ? 'Для такой догадки моих данных пока мало.' : `I don't have enough of my own past to guess my ${COUNTED[what]} yet.`, rest: [], sure: true, more: true };
    }
    // asked about February when the guess is about January, or about a day: said first, so the number isn't taken for it
    const other = soon && !(guess.kind === 'least' && guess.at === soon.month) ? (russian ? `На ${soon.ru} у меня догадки нет. ` : `I have no guess for ${soon.en}. `) : '';
    return answer(`${other}${russian ? countedRu(guess) : guessWords(guess, life.people as never)}${further}`, russian ? fairRu(guess.score) : fairWords(guess.score).toLowerCase());
  }

  // "Will I walk more in 2027?": more or fewer than in the same month a year before
  if (FUTURE.test(q) && !names && /\b(?:more|less|fewer)\b|(?<![а-яё])(?:больше|меньше)(?![а-яё])/u.test(q)) {
    const what = WHATS.find(([, pattern]) => pattern.test(q))?.[0];
    const guess = ahead.guesses.find((g): g is Extract<Guess, { kind: 'than' }> => g.kind === 'than' && g.what === what);
    if (guess) {
      const at = Number(guess.at.slice(5, 7)) - 1;
      const say = russian
        ? `Догадка на ${ru.MONTHS[at]} ${guess.at.slice(0, 4)}: ${guess.more ? 'больше' : 'меньше'} ${WHATS_RU[guess.what]}, чем за тот же месяц год назад (${ru.thousandsRu(guess.before)}).`
        : told(guess, life.people, false);
      if (say) return answer(`${say}${further}`, russian ? fairRu(guess.score) : fairWords(guess.score).toLowerCase());
    }
  }

  // where I'll go: only what I wrote down. Trips were never guessed better than by chance (tried Dec 23, 2026)
  if (TRAVEL.test(q)) {
    const lines = planned(life, year).filter(({ text }) => A_TRIP.test(text.toLowerCase()));
    if (lines.length) return answer(russian ? 'Вот что записано на потом.' : 'This is what I wrote down for later.', null, lines);
    const time = year === null ? '' : russian ? ` на ${year} год` : ` for ${year}`;
    return { kind: 'unknown', why: russian ? `Поездка${time} пока не записана, а поездки я не угадываю: прошлые о следующих почти ничего не говорят.` : `No trip is written down${time} yet, and I don't guess trips: the ones I took say too little about the next.`, rest: [], sure: true };
  }

  if (!names && WHERE.test(q)) return { kind: 'answer', say: asNow(life, ahead, year ?? guessYear, russian), from: 'data', lines: [], rest: [], sure: true, open: 'ahead' };
  if (!next && !whole && OF_MINE.test(q) && !YEAR_LIKE.test(q) && !far) return NOT_YET(russian);
  if (!next && !whole && !YEAR_LIKE.test(q) && !(far && /\b(?:where|what|how)\b|(?<![а-яё])(?:где|что|как|чем)(?![а-яё])/u.test(q))) return null;
  const lines = planned(life, year);
  // what would be if nothing changed is my data as it is, not a guess
  if (far) return { kind: 'answer', say: asNow(life, ahead, year, russian), from: 'data', lines, rest: [], sure: true, open: 'ahead' };
  if (year !== null && year < guessYear) return lines.length ? answer(russian ? 'Вот что записано на потом.' : 'This is what I wrote down for later.', null, lines) : null;
  const stay = ahead.stay && ahead.stay.people.length ? ahead.stay : null;
  const yearly = best(ahead.guesses.filter((g) => g.kind === 'year'));
  const counted = yearly ?? best(ahead.guesses.filter((g) => g.kind === 'least'));
  // one thing I couldn't have said myself; how many messages I'll write only when there is nothing better. With nobody to
  // name, what the whole year will have comes first: it is the year I asked about, and the rest may be about one month
  const telling = TELLING.flatMap((kind) => best(ahead.guesses.filter((g) => g.kind === kind)) ?? []).flatMap((guess) => told(guess, life.people, russian) ?? []).slice(0, stay || yearly ? 1 : 2);
  const first = !stay && telling.length ? yearly : undefined;
  if (!stay && !counted && !telling.length) return lines.length ? answer(russian ? 'Вот что записано на потом.' : 'This is what I wrote down for later.', null, lines) : TOO_LITTLE(russian);
  const sum = stay ? Math.round(stay.people.reduce((all, { chance }) => all + chance, 0)) : 0;
  const parts: string[] = [];
  if (russian) {
    if (stay) parts.push(`В ${ahead.year} году я, скорее всего, буду писать ${sum} из ${stay.people.length} людей, с кем пишу сейчас.`);
    if (first?.kind === 'year') parts.push(countedRu(first));
    parts.push(...telling);
    if (!telling.length && counted && (counted.kind === 'year' || counted.kind === 'least')) parts.push(countedRu(counted));
  } else {
    if (stay) parts.push(`In ${ahead.year} I'll probably still be writing to ${sum} of the ${stay.people.length} people I write with now.`);
    if (first) parts.push(guessWords(first, life.people as never));
    parts.push(...telling);
    if (!telling.length && counted) parts.push(guessWords(counted, life.people as never));
  }
  // a number alone, from my photos or posts: what would say more
  if (!stay && !telling.length && counted) parts.push(russian ? 'Переписки и шаги рассказали бы больше.' : 'Chats and steps would tell more.');
  return answer(parts.join(' '), '', lines);
}

/** The questions about what comes next that there is something to answer with, the whole year first. */
export function futureQuestions(ahead: Ahead, russian = false): string[] {
  const people = ahead.stay?.people ?? [];
  if (ahead.guesses.length + people.length < 3) return [];
  return [
    russian ? `Каким будет мой ${ahead.year}?` : `What will my ${ahead.year} be like?`,
    russian ? 'Предскажи что-нибудь обо мне' : 'Predict something about me',
    ...(people.length > 2 ? [russian ? `Кому я буду писать в ${ahead.year} году?` : `Who will I still be writing to in ${ahead.year}?`] : []),
    ...(people.some(({ chance }) => chance < 0.65) ? [russian ? 'С кем я теряю связь?' : 'Who am I losing touch with?'] : []),
    ...(ahead.guesses.some((g) => g.kind === 'year' && g.what === 'photos') ? [russian ? `Сколько фото я сниму в ${ahead.year}?` : `How many photos will I take in ${ahead.year}?`] : []),
  ];
}

/** What to ask after a guess, two at most, in the question's language: the same again when I asked for one guess, then
 * the questions about what comes next that I haven't asked yet. */
export function afterGuess(question: string, ahead: Ahead, today: string, asked: string[]): string[] {
  const ofYear = (one: string) => !asksOneGuess(one, today) && asksAhead(plainly(one), yearMeant(plainly(one), today), today);
  const done = new Set(asked.map(plainly));
  const one = asksOneGuess(question, today);
  const others = futureQuestions(ahead, ru.isCyrillic(question))
    .filter((each) => !done.has(plainly(each)) && !(one && asksOneGuess(each, today)) && !(ofYear(each) && asked.some(ofYear))); // the year asked in other words says the same
  return [...(one ? [question] : []), ...others].slice(0, 2);
}

/** One of them to offer under the field: another each time I open the app (`turn`). */
export function futureQuestion(ahead: Ahead, turn = 0): string | null {
  const all = futureQuestions(ahead);
  return all.length ? all[turn % all.length] : null;
}

/** Today's questions with one about what comes next as the last of three: the app is for that as well as for what was. */
export function withAhead(questions: string[], ahead: Ahead, turn = 0): string[] {
  const next = futureQuestion(ahead, turn);
  return next ? [...questions.slice(0, 2), next] : questions;
}
