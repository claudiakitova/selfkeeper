// Whether an answer of a rule is one to the whole question. A rule knows its questions by a few words ("who is allergic", "when did I start")
// and passed over the rest, and the rest often is what was asked: "who is allergic to nuts" was told by my own pollen, "what did I wear to
// the wedding" by the day of it, "how long was I sick" by the day I fell ill. A rule's answer is shown as it is, with no other look at it,
// so the question is read once more before it is told:
//   1. a word that the rule doesn't know has to be in what it tells (unread);
//   2. what is asked for has to be there: clothes for "what did I wear", a length of time for "how long" (WANTS);
//   3. what I only want or plan was never done (WISHED).
// And a question about now is told how old the newest line of it is (withAge).
// An answer that fails steps back, and the next rule or the search goes on.
//
// In English and Russian. Phone-only.

import { words as stemsOf, type Marks } from './ask.ts';
import { asWords, EMPTY, type Thing } from './closest.ts';
import { dayNumber } from './dates.ts';
import { unheard } from './holds.ts';
import type { LeadLife, Reply } from './lead.ts';
import { timeAskedOf } from './nearest.ts';
import * as ru from './words.ts';

type Answered = Extract<Reply, { kind: 'answer' }>;
const whole = (body: string, flags = 'iu') => new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, flags);

/** The words of a question that are neither in an answer nor known to the rule that gave it (`knows`). */
export function unread(question: string, reply: Answered, life: LeadLife, marks: Marks, knows: (word: string) => boolean): Thing[] {
  const more = [...reply.lines.slice(1), ...reply.rest.slice(0, 2)].map(({ text }) => text).join(' ');
  const left = unheard(question, reply, life, marks, more);
  if (!left.length) return left;
  const words = asWords(question).split(' ');
  const asking = stemsOf(WAYS.exec(asWords(question))?.[0] ?? '');
  // «в прошлом году», "last winter": when it was is read by the rule, and stands in the day of the line
  const timed = timeAskedOf(question, life.today) !== null;
  return left.filter(({ stem }) => !(timed && OF_TIME.test(stem)) && !ASKED_BY.test(stem) && !LIGHT.has(stem) && !asking.includes(stem) && !knows(stem) && !words.some((word) => stemsOf(word)[0] === stem && (knows(word) || mistyped(word))));
}
/** Words that change nothing of what is asked: "when did I finally come home from the hospital". Never one that asks for something of its own:
 * start, stop, wear, say, feel, cost. */
const LIGHT = new Set(stemsOf('come came comes coming take took taken taking bring brought give gave given giving put keep kept use used using after during through since away around roughly approximately supposed currently recently officially actually finally usually always own current whole total exact exactly please '
  + 'прийти пришел пришла пришли придет взять взял взяла брать дать дал дала давать после обычно всегда официально вообще наконец точно именно примерно приблизительно пожалуйста нынешний текущий'));
const OF_TIME = /^(?:прошл|минувш|нынешн|зим|весн|весен|лет|осен|winter|spring|summer|fall$|autumn|januar|februar|march|april|may$|june|jul|august|septemb|octob|novemb|decemb|январ|феврал|март|апрел|ма[йея]$|июн|июл|август|сентябр|октябр|ноябр|декабр|недел|месяц|week|month|year)/u;
/** «От чего», «у кого», "what kind of". */
const ASKED_BY = /^(?:чег\p{L}?|чему?|кого?|кому|сколь\p{L}*|скок\p{L}?|всег\p{L}?|итог\p{L}?|вместе взят\p{L}*|kind|sort|exactly|altogeth\p{L}*|именно|точно)$/u;
/** Ways of asking for a day or a length, in words that ask for something of their own anywhere else: "my first date". */
const WAYS = /(?<!\p{L})(?:(?:what|which) date|how much time(?=.* (?:spend|spent)(?!\p{L}))|сколько времени)(?!\p{L})/u;
/** "Hoow much", «чег»: a word of asking with a letter too many, too few or wrong asks for nothing more. */
const mistyped = (word: string): boolean => word.length > 2 && !ru.isReal(word) && [...EMPTY].some((one) => one[0] === word[0] && one.length > 2 && oneOff(one, word));
function oneOff(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

const DATES = whole(String.raw`(?:(?:on|in) )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}* (?:\d{1,2}, )?(?:19|20)\d\d|(?<!(?<!\p{L})со? (?:\d{1,2} )?)(?:\d{1,2} )?(?:январ|феврал|март|апрел|ма[йяе]|июн|июл|август|сентябр|октябр|ноябр|декабр)\p{L}* (?:19|20)\d\d`, 'giu');
const SPAN = whole(String.raw`(?:\d+(?:[.,]\d+)?|(?<!(?:once|twice|times|pills?|tablets?|mg|cups?) )an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\p{L}+teen|twenty|thirty|forty|fifty|sixty|ninety|half an?|couple(?: of)?|few|several|many|один|одну|одного|одной|два|две|двух|три|тр[её]х|четыре|четыр[её]х|пят[ьи]|шест[ьи]|сем[ьи]|восьми|восемь|девят[ьи]|десят[ьи]|\p{L}+надцат[ьи]|двадцат[ьи]|тридцат[ьи]|сорока?|\p{L}+десят|девяносто|сто|пару|нескольк(?:о|их)|много|пол|весь|всю|все) ?(?:and a half )?(?:\p{L}+ )?(?:h|hrs?|hours?|min\p{L}*|days?|nights?|weeks?|wks?|months?|years?|yrs?|час\p{L}*|минут\p{L}*|дн\p{L}+|день|ноч\p{L}*|недел\p{L}*|месяц\p{L}*|год\p{L}*|лет)|(?:час\p{L}*|минут\p{L}*|дн\p{L}+|недел\p{L}*|месяц\p{L}*|год\p{L}*|лет) (?:\d+|два|две|три|четыре|пять|шесть|семь|восемь|десять|\p{L}+надцать|двадцать|тридцать|сорок|полтора)|\d+(?:[.,]\d+)? ?(?:cm|mm|km|miles?|feet|foot|ft|inch(?:es)?|pages?|см|км|метр\p{L}*|страниц\p{L}*)|полгода|полутора \p{L}+|полтора \p{L}+|сутки|недел[юи]|месяц|hours|ages|overnight|all night|until|till?|since|the same day|со? (?:\d{1,2} )?(?:январ|феврал|март|апрел|ма[яй]|июн|июл|август|сентябр|октябр|ноябр|декабр|весн|зим|лет|осен|утр|детств|рожден|понедельник|вторник|сред|четверг|пятниц|суббот|воскресен)\p{L}*|со? (?:19|20)\d\d|до (?:\d+|утра|вечера|ночи|обеда|закрытия|конца|весны|лета|осени|зимы)|в тот же день|с тех пор|(?:all|whole) (?:day|week|month|year|summer|winter)|forever|навсегда|\p{L}*(?:летн|месячн|недельн|дневн)\p{L}+`);
const CLOTHES = whole(String.raw`w(?:ear|ears|earing|ore|orn)|dress(?:es|ed)?|suits?|tux\p{L}*|gowns?|jeans|pants|skirts?|shirts?|t-?shirts?|blouse|sweaters?|jackets?|coats?|shoes?|boots?|heels|sneakers|hats?|scar(?:f|ves)|ties?|outfits?|costumes?|jumpsuit|sari|kimono|veil|плать\p{L}+|костюм\p{L}*|юбк\p{L}+|джинс\p{L}*|брюк\p{L}*|рубашк\p{L}+|блузк\p{L}+|свитер\p{L}*|куртк\p{L}+|пальто|туфл\p{L}+|ботинк\p{L}+|кроссовк\p{L}+|сапог\p{L}*|шляп\p{L}+|шарф\p{L}*|галстук\p{L}*|фат\p{L}|комбинезон\p{L}*|(?:на|о)де(?:л|та|т|ну)\p{L}*|(?:на|об)у(?:л|та|т)\p{L}*|нос(?:ил|ить|ит)\p{L}*|наряд\p{L}*`);
/** What a question asks for, and what an answer to it has to have. `begins`: a line may tell it without the word,
 * "500 twice a day from today", so it is held only against a rule that looks for the word. */
const WANTS: [asks: RegExp, has: RegExp, begins?: true][] = [
  // "what did I wear to the wedding", «в чем я была на свадьбе», «во что я была одета»
  [/^(?:and |so |а |и )?(?:what|which \p{L}+) (?:did|do|does|was|were|am|is|will|should) (?:\p{L}+ ){1,3}(?:wear|wearing|dressed in|have on)(?!\p{L})|^(?:а |и )?(?:в чем|во что) (?:\p{L}+ ){0,2}(?:хожу|ходил|пош[её]?л|пойд|пойти|идти|ехал|приш(?:[её]л|л[аи])(?!\p{L})|оде|наря)|^(?:а |и )?(?:в чем|во что) (?:(?:я|мы|ты|он|она|они|мама|папа|сестра|брат|бабушка|дедушка|жена|муж|невеста|жених) был[аи]?|был[аи]? (?:я|мы|ты|он|она|они|мама|папа|сестра|брат|бабушка|дедушка|жена|муж|невеста|жених))(?= (?:на|в|во|у|когда|тогда|вчера|сегодня|одет\p{L}*)(?!\p{L})|$)|^(?:а |и )?что (?:\p{L}+ ){0,2}(?:надел|надеть|надевал|носил)/u, CLOTHES],
  // "how long was I sick", «сколько я пила таблетки»: the day it began is no length; "how long has Grandma been gone" is told by the day
  [/^(?:and |so |for )?how long (?!ago|until|till|before|(?:has|have|is) (?:\p{L}+ ){1,3}(?:gone|dead)(?!\p{L}))|^(?:а |и )?(?:как долго|сколько (?:времени|(?:дней|недель|месяцев)(?!.* остал)|лет(?= (?:\p{L}+ )?(?:я|мы|он|она|они)(?!\p{L})))) (?!назад|осталось|до )|^(?:а |и )?сколько (?:я |мы )(?:\p{L}+ )?(?:болел|лежал|пил\p{L}* (?:\p{L}+ )?(?:таблет|лекарств|анти|витамин|гормон)|сидел|жил|ждал|лечил|проболел)/u, SPAN],
  // "when did I get fired" by the last day of a job I left
  [/(?<!\p{L})(?:get|got|gets|was|were|been) (?:fired|laid off|let go|sacked)(?!\p{L})|(?<!\p{L})(?:меня|кого|его|ее|их|нас) (?:\p{L}+ )?(?:уволили|сократили)(?!\p{L})/u, whole(String.raw`fired|firing|lay ?offs?|laid (?:\p{L}+ )?off|let (?:me|him|her|them|us|\p{L}+) go|sacked|уволили|сократили|сокращени\p{L}*|увольнени\p{L}*`)],
  // "when did I start drinking coffee", «когда я бросила курить»: by a line that says it began or was over
  [/^(?:and |so |а |и )?(?:when|what (?:day|month|year)) did (?:i|we) (?:start|begin)(?!\p{L})|^(?:а |и )?(?:когда|в каком (?:году|месяце)) (?:я |мы )?начал/u, whole(String.raw`start\p{L}*|beg[aiu]n\p{L}*|first|since|from|joined|signed|enrolled|took|taking up|new|back|hired|got|became|learn\p{L}*|начал\p{L}*|начинаю|стал[аи]?|перв\p{L}+|впервые|теперь|с тех пор|пошл[аи]|пош[её]л|записал\p{L}*|устроил\p{L}*|взяли|купил\p{L}*|уч\p{L}+|нов\p{L}+|(?:снова|опять)|день \d+|с`), true],
  [/^(?:and |so |а |и )?(?:when|what (?:day|month|year)) did (?:i|we) (?:stop|quit|give up)(?!\p{L})|^(?:а |и )?(?:когда|в каком (?:году|месяце)) (?:я |мы )?(?:бросил|перестал|завязал)/u, whole(String.raw`stop\p{L}*|quit\p{L}*|g(?:a|i)ve(?:n)? up|no (?:more|longer)|last|left|leaving|notice|resign\p{L}*|without|free|sober|clean|off|laid off|fired|over|done with|(?:don'?t|doesn'?t|haven'?t|didn'?t) (?:\p{L}+ )?any ?more|бросил\p{L}*|перестал\p{L}*|завязал\p{L}*|больше не|последн\p{L}+|не (?:пью|курю|ем|хожу|пил\p{L}*|курил\p{L}*|ел\p{L}?)|без|уш(?:ла|[её]л)|уволил\p{L}*`), true],
  // "who did I go to the lake with": somebody beside me, or a line of a chat, and not a note that only has a name and a lake in it
  [/^(?:and |so )?whom? did (?:i|we) (?:\p{L}+ ){1,8}with(?!\p{L})|^(?:а |и )?с кем (?:я |мы )?(?:\p{L}+ )?(?:е[зх]д|ездил|летал|был|ходил|отмечал|праздновал|встречал|гулял|путешествовал|провел)/u, whole(String.raw`with|we|us|our|and i|i and|me and|and me|roommates?|flatmates?|together|both|(?<!i )wrote|wrote to|answered|со?|мы|нас|нам|нами|наш(?!л|[её]л)\p{L}*|вместе|вдво[её]м|втро[её]м|мой ответ|мои слова (?=\()`)],
  // "which arm did I break"
  [/(?<!\p{L})(?:which|what|как(?:ую|ой|ая|ое|им)) (?:arm|leg|hand|foot|knee|ankle|wrist|shoulder|eye|ear|side|рук\p{L}|ног\p{L}|колен\p{L}+|лодыжк\p{L}|запясть\p{L}|плечо|глаз\p{L}?|ухо|уха|бок)(?!\p{L})(?! (?!(?:did|do|does|was|is|were|are|has|have|had|hurts?|i|we|he|she|they|it|my|got|of the bed)(?!\p{L}))[a-z])/u, whole(String.raw`left|right|both|лев\p{L}+|прав\p{L}+|об[ае]|обе\p{L}+`)],
];

/** A list of what is to be done: nothing in it was done yet. */
const WISHED = /^(?:(?:19|20)\d\d )?(?:my )?(?:(?:19|20)\d\d )?(?:goals?|resolutions?|to-?dos?|to do|bucket list|wish ?list|plans? for|things to|цели|планы?|список дел|хотелки|мечты)(?!\p{L})/iu;
const WAS_DONE = /^(?:and |so |а |и )?(?:when|where|how|what (?:day|year|month)|в каком (?:году|месяце)|когда|где|как) (?:did|have|was|were|я|мы)(?!\p{L})/u;

/** Whether a line that was found has nothing of what the question asks for: "what did I wear to the wedding" and the day of it. */
export function lacks(question: string, reply: Reply, begins = false): boolean {
  if (reply.kind !== 'answer') return false;
  const q = asWords(question);
  const asked = WANTS.filter(([asks, , only]) => (begins || !only) && asks.test(q));
  if (!asked.length) return false;
  const said = [reply.say, ...reply.lines.slice(1).map(({ text }) => text)].join(' ').replace(DATES, ' ');
  return asked.some(([, has]) => !has.test(said));
}
/** Whether a rule's answer steps back, for it tells something else than the whole question asks. `knows`: the words the rule has read by
 * itself, for a rule that doesn't hold every word against its line already. `begins`: it knows no beginning or end but by the word for it. */
export function stepsBack(question: string, reply: Reply, life: LeadLife, marks: Marks, knows?: (word: string) => boolean, begins = false): boolean {
  if (reply.kind !== 'answer') return false;
  const q = asWords(question);
  if (lacks(question, reply, begins)) return true;
  if (WAS_DONE.test(q) && reply.lines[0] && WISHED.test(reply.lines[0].text)) return true;
  return !!knows && unread(question, reply, life, marks, knows).length > 0;
}

const OF_NOW = /^(?=.*(?<!\p{L})(?:i|we|my|our)(?!\p{L}))(?:and |so )?(?:(?:who(?:'s| is|s| do i)|what(?:'s| is|s)|where do (?:i|we)|(?:what|which) \p{L}+ do (?:i|we)|how (?:much|many|tall|long) (?:is|are|do|am))(?!\p{L}))|^(?:а |и )?(?:кто|как(?:ой|ая|ое|ие) у меня|сколько я|где я|как зовут|на сколько|с кем я)(?!\p{L})/u;
const OF_THEN = /(?<!\p{L})(?:did|was|were|had|used|first|last|before|old|ago|been|(?:19|20)\d\d|\p{L}{2,}(?:л|ла|ли|ло|лся|лась|лись)|перв\p{L}+|последн\p{L}+|раньше|тогда|прошл\p{L}+)(?!\p{L})/u;
/** Told by a line as it is, and not worked out: "Three years here, since May". */
const A_LINE = /^(?:(?:On|In) |\d{1,2} \p{L}+ (?:19|20)\d\d|\p{L}+ (?:19|20)\d\d,)/u;
const YEAR = 365;
/** "Who is my landlord", "what phone do I have" ask of now, and the newest line of it may be years old: then that is said before it. */
export function withAge(question: string, reply: Reply, life: LeadLife, until?: string): Reply {
  const [line] = reply.kind === 'answer' ? reply.lines : [];
  if (reply.kind !== 'answer' || reply.from === 'counted' || reply.from === 'calendar' || !line || line.day.length !== 10) return reply;
  const q = asWords(question);
  const last = until && until.length === 10 && until > line.day ? until : line.day;
  const days = dayNumber(life.today) - dayNumber(last);
  if (days < 1.5 * YEAR || !OF_NOW.test(q) || OF_THEN.test(q) || (!until && !A_LINE.test(reply.say))) return reply;
  const n = Math.max(2, Math.round(days / YEAR));
  return { ...reply, say: `${ru.isCyrillic(question) ? `Последнее об этом здесь написано ${n} ${ru.plural(n, 'год', 'года', 'лет')} назад.` : `The last I have about it is ${n} years old.`} ${reply.say}` };
}
