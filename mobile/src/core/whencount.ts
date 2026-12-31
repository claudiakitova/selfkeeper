// One family of questions Ask has rules of its own for (families.ts): when, how many and what is ahead. "When did Rosa move out?", "how many
// times did Theo break his arm", «сколько дней дедушка лежал в больнице», "when is Bea's wedding" when she only told it in a chat.
//
// What people ask about are events, and a line tells one in other words than the question has: "moved out" is told by "the keys are on the
// counter", «стала тётей» by «я родила». So each kind of event knows how it is asked and how it is told as done. The lines that tell one
// are put together, a few days of talk about one thing is one event, and from the events come the first, the last, how many there were, how
// long it was from one to the next, and how long ago. A wish, a question, a plan and a memory of long ago are no events. "Yesterday", "on
// the 20th", «в среду» mean a day counted from the day of the line, and the answer says that day.
//
// In English and Russian. Phone-only.

import { kinOf } from './kin.ts';
import { linesWith, wordsIn, words as stemsOf, type Entry, type Marks } from './ask.ts';
import { alike, asWords, isNamed, linesOfThings, NOT_DONE, saidIn, thingsIn, type Thing } from './closest.ts';
import { addDays, dayNumber, MONTH_NAMES } from './dates.ts';
import type { FromLines } from './families.ts';
import { anotherIn, orNearest } from './holds.ts';
import { eachOf, inStepsBy, linesByWord } from './insteps.ts';
import { kindsOf } from './kinds.ts';
import { dateOf, fromOf, OWN, phrase, quoted, type LeadLife, type Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { keptOut, timeAskedOf, toldOf } from './nearest.ts';
import { cases } from './pets.ts';
import { low, nameOnly, namesThem, whosIn, type Who } from './relatives.ts';
import { respelled } from './respell.ts';
import { aboutHowLong, howLong } from './since.ts';
import { aboutSearches } from './searched.ts';
import { aboutDay, dayAsked, easter, weekdayOf } from './theday.ts';
import { aboutWatchedMost } from './watchmost.ts';
import { dayIn } from './whowhat.ts';
import * as ru from './words.ts';

const w = (body: string) => new RegExp(`(?<!\\p{L})(?:${body})(?!\\p{L})`, 'u');

// ---------- the day a line means ----------

const MONTHS_EN = MONTH_NAMES.map((name) => name.toLowerCase());
const MONTH = `(?:${MONTHS_EN.map((name) => (name.length > 4 ? `${name}|${name.slice(0, 3)}` : name)).join('|')}|sept)`;
const DAYS_EN = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAYS_RU = [/^воскрес/u, /^понед/u, /^вторн/u, /^сред/u, /^четв/u, /^пятн/u, /^субб/u];
const COUNT: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, 'a couple of': 2, 'a couple': 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, один: 1, одну: 1, два: 2, две: 2, пару: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10, одиннадцать: 11, двенадцать: 12 };
const N = `(\\d{1,2}|${Object.keys(COUNT).sort((a, b) => b.length - a.length).join('|')})`;
const NEAR_DAY = w('(yesterday|last night|вчера|накануне)|(day before yesterday|позавчера)|(day after tomorrow|послезавтра)|(tomorrow|завтра)|(today|tonight|this morning|just now|сегодня|только что)');
const AGO = w(`(?:about |almost |like )?${N} (day|week|month|year)s? ago|(?:${N} )?(?<!(?:несколько|много|пару|скольк\\p{L}+) )(день|дня|дней|недел[юи]|недель|месяц|месяца|месяцев|год|года|лет) назад`);
const IN_SOME = w(`in ${N} (day|week|month)s?(?:'? time)?|через (?:${N} )?(день|дня|дней|недел[юи]|недель|месяц|месяца|месяцев)`);
const MONTH_DAY = w(`(${MONTH}) (\\d{1,2})(?:st|nd|rd|th)?(?!\\d)(?:,? ((?:19|20)\\d\\d))?|(\\d{1,2})(?:st|nd|rd|th)? (?:of )?(${MONTH})(?:,? ((?:19|20)\\d\\d))?|(\\d{1,2})(?:-?го)? (${ru.OF_MONTHS.join('|')})(?: ((?:19|20)\\d\\d))?`);
const NTH = w('(?:on |by |till |until )?the (\\d{1,2})(?:st|nd|rd|th)|(\\d{1,2})(?:-?го| числа)');
const WEEKDAY = w(`(next |last |this )?(${DAYS_EN.join('|')})|(?:(?:в|во|на) )?(следующ\\p{L}+ |прошл\\p{L}+ |эт\\p{L}+ )?(понедельник|вторник|среду|четверг|пятницу|субботу|воскресенье)`);
const IN_MONTH = w(`(?:in|this|next|last|by|end of|early|late|mid|since|till|until) (${MONTH})(?! \\d{1,2}(?!\\d))(?:,? ((?:19|20)\\d\\d))?|(${MONTHS_EN.filter((name) => name !== 'may' && name !== 'march').join('|')})(?! \\d{1,2}(?!\\d))(?:,? ((?:19|20)\\d\\d))?|(?:в|к|на) (${ru.IN_MONTHS.map(low).join('|')})(?: ((?:19|20)\\d\\d))?|на (${ru.MONTHS.map(low).join('|')})(?: ((?:19|20)\\d\\d))?`);
const NEXT_MONTH = w('(next month|в следующем месяце)|(next year|в следующем году)');
const IN_YEAR = w('(?:in|back in|since|в|с) ((?:19|20)\\d\\d)(?: году| года| г)?');

/** The day a line speaks of, or the month or the year: "2027-10-20", "2027-10", "2027", and the words it was said in. */
export type Told = { day: string; said: string; /** the day of the line itself */ same?: true };
const two = (n: number) => String(n).padStart(2, '0');
const amount = (said: string | undefined): number => (said === undefined ? 1 : COUNT[said] ?? Number(said));
const back = (day: string, n: number, unit: string): string => {
  if (/^(?:day|д)/u.test(unit)) return addDays(day, -n);
  if (/^(?:week|нед)/u.test(unit)) return addDays(day, -7 * n);
  const years = /^(?:year|год|лет)/u.test(unit);
  const months = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1 - n * (years ? 12 : 1);
  return years ? String(Math.floor(months / 12)) : `${Math.floor(months / 12)}-${two((months % 12) + 1)}`;
};
const monthOf = (word: string): number => (/^[a-z]/u.test(word) ? MONTHS_EN.findIndex((name) => name.startsWith(word.slice(0, 3))) : Math.max(ru.OF_MONTHS.indexOf(word), ru.IN_MONTHS.map(low).indexOf(word), ru.MONTHS.map(low).indexOf(word)));

/** Which day a piece of a line means, counted from the day it was written. `ahead`: it tells what is to be, so "on Friday" is the coming one. */
export function dayTold(text: string, day: string, ahead: boolean): Told | null {
  if (day.length !== 10) return null;
  const near = NEAR_DAY.exec(text);
  if (near) return near[1] ? { day: addDays(day, -1), said: near[0] } : near[2] ? { day: addDays(day, -2), said: near[0] } : near[3] ? { day: addDays(day, 2), said: near[0] } : near[4] ? { day: addDays(day, 1), said: near[0] } : { day, said: near[0], same: true };
  const ago = AGO.exec(text);
  if (ago) return { day: back(day, amount(ago[1] ?? ago[3]), ago[2] ?? ago[4]), said: ago[0] };
  const some = IN_SOME.exec(text);
  if (some) return { day: back(day, -amount(some[1] ?? some[3]), some[2] ?? some[4]), said: some[0] };
  const [y, m0] = [Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1];
  const date = MONTH_DAY.exec(text);
  if (date) {
    const m = monthOf(date[1] ?? date[5] ?? date[8]);
    const d = Number(date[2] ?? date[4] ?? date[7]);
    const year = date[3] ?? date[6] ?? date[9];
    if (m >= 0 && d > 0 && d < 32) {
      const of = (some_: number) => `${some_}-${two(m + 1)}-${two(d)}`;
      return { day: year ? of(Number(year)) : ahead ? (of(y) >= day ? of(y) : of(y + 1)) : of(y) <= day ? of(y) : of(y - 1), said: date[0] };
    }
  }
  const nth = NTH.exec(text);
  if (nth) {
    const d = Number(nth[1] ?? nth[2]);
    if (d > 0 && d < 32) {
      const here = `${day.slice(0, 8)}${two(d)}`;
      if (ahead ? here >= day : here <= day) return { day: here, said: nth[0] };
      const n = y * 12 + m0 + (ahead ? 1 : -1);
      return { day: `${Math.floor(n / 12)}-${two((n % 12) + 1)}-${two(d)}`, said: nth[0] };
    }
  }
  const month = IN_MONTH.exec(text);
  if (month) {
    const m = monthOf(month[1] ?? month[3] ?? month[5] ?? month[7]);
    const year = month[2] ?? month[4] ?? month[6] ?? month[8];
    if (m >= 0) return { day: `${year ?? (ahead ? (m >= m0 ? y : y + 1) : m <= m0 ? y : y - 1)}-${two(m + 1)}`, said: month[0] };
  }
  const on = WEEKDAY.exec(text);
  if (on) {
    const which = on[1] ?? on[3] ?? '';
    // "next Friday" said on a Monday may be either of two
    if (/^(?:next|следующ)/u.test(which)) return null;
    const n = on[2] ? DAYS_EN.indexOf(on[2]) : DAYS_RU.findIndex((one) => one.test(on[4]));
    const from = weekdayOf(day);
    return { day: ahead && !/^(?:last|прошл)/u.test(which) ? addDays(day, (n - from + 7) % 7 || 7) : addDays(day, -((from - n + 7) % 7 || 7)), said: on[0] };
  }
  const later = NEXT_MONTH.exec(text);
  if (later) return { day: later[1] ? back(day, -1, 'month') : String(y + 1), said: later[0] };
  const year = IN_YEAR.exec(text);
  return year ? { day: year[1], said: year[0] } : null;
}
/** "October 20, 2027", "October 2027", "2027"; «20 октября 2027 года», «октябрь 2027 года». */
const dayWords = (day: string, russian: boolean): string => {
  const m = Number(day.slice(5, 7)) - 1;
  if (day.length === 4) return russian ? `${day} год` : day;
  if (day.length === 7) return russian ? `${low(ru.MONTHS[m])} ${day.slice(0, 4)} года` : `${MONTH_NAMES[m]} ${day.slice(0, 4)}`;
  return russian ? `${Number(day.slice(8))} ${ru.OF_MONTHS[m]} ${day.slice(0, 4)} года` : `${MONTH_NAMES[m]} ${Number(day.slice(8))}, ${day.slice(0, 4)}`;
};

// ---------- the kinds of events ----------

type Act = {
  id: string;
  /** how it is asked */ asks: RegExp;
  /** how a line tells that it was done */ done: RegExp;
  /** how the words of such a line begin, to find it by the index */ stems: RegExp;
  /** lines so many days apart are still about the same one */ apart: number;
  /** once in a life, or once for each it is said of */ once?: true;
  /** says nothing without what it was done to: "broke" and the arm */ of?: true;
  /** somebody comes to me: they are the one who does it */ guest?: true;
  /** it takes two: with whom it was matters */ pair?: true;
  /** what ends it, for how long it was */ till?: string;
  /** what the line has to have besides */ needs?: RegExp;
  /** told so often that only a title or the calendar counts: "I met Rosa" */ titled?: true;
  /** `done` has every way it is told in: a line without one of them says nothing of it */
  full?: true;
  /** "into" stands before what it is done to: "got into the choir", «поступила в хор» */
  into?: true;
  /** being somewhere: my trips know when, and here is only what isn't it */ place?: true;
  /** it is done to somebody: «папу увезли», "they let Mom go home" */ to?: true;
};

const ACTS: Act[] = [
  {
    id: 'attack', full: true, apart: 30, to: true, asks: w('(?:have |had )?(?:an? |the )?(?:heart attack|stroke)|(?:(?:был|случился|перенес\\p{L}*) )?(?:инфаркт\\p{L}*|инсульт\\p{L}*)'), stems: /^(?:heart|strok|инфаркт|инсульт)/u, done: w('heart attack|(?:had|having|a) (?:a )?(?:\\p{L}+ )?stroke|инфаркт|инсульт'),
  },
  { id: 'pregnant', full: true, apart: 200, once: true, asks: w('(?:get |got |be |is |was )?pregnant|expecting|(?:за)?беременн?\\p{L}*|(?:за|о)беремене\\p{L}+'), stems: /^(?:pregnan|expect|береме|забереме)/u, done: w("(?:is|am|i'?m|she's|we're|got|be) (?:\\p{L}+ )?pregnant|(?:are|we're|is) expecting|беременн?(?:а|ая)|забеременел\\p{L}*") },
  { id: 'steal', full: true, apart: 20, of: true, to: true, asks: w('(?:get |got |was |were )?(?:st(?:eal|ole|olen)|robbed)|(?:у|с)крали|сперли|стащили|угнали|(?:об|о)крали|ограбили|с[пт]\\p{L}{1,2}[зж]д?или'), stems: /^(?:stol|steal|rob|укра|скра|спер|стащ|угна|обокра|огра|спи|сти)/u, done: w('stolen|stole|(?:got|was) robbed|(?:у|с)крали|сперли|стащили|угнали|обокрали|ограбили|с[пт]\\p{L}{1,2}[зж]д?или') },
  { id: 'finish', full: true, apart: 20, once: true, of: true, asks: w('finish(?:ed)?|complete(?:d)?|(?:за|о)кончил[аи]?|до(?:вяз|чит|пис|дел|смотр|шил|рисов|кле|стро|игр)\\p{L}*'), stems: /^(?:finish|complet|don$|законч|оконч|довяз|дочит|допис|додел|досмотр|дошил|дорис|докл|достро|доигр)/u, done: w('finished|completed|(?:is |am |all )?done(?: with)?|(?:за|о)кончил[аи]?|до(?:вяз|чит|пис|дел|смотр|шил|рисов|кле|стро|игр)\\p{L}*(?:л|ла|ли)') },
  { id: 'sign', full: true, apart: 20, once: true, of: true, asks: w('sign(?:ed)?|подписал\\p{L}*'), stems: /^(?:sign|подпис)/u, done: w('signed|подписал[аи]?') },
  { id: 'shave', full: true, apart: 60, asks: w('shave(?:d)?|налысо|побри\\p{L}+|обри\\p{L}+'), stems: /^(?:shav|bald|налыс|побри|обри|лыс)/u, done: w('shaved(?: off)?(?: (?:my|all my|his|her))? (?:head|hair)|(?:went|am|i\'m) bald|побрил\\p{L}* (?:голов\\p{L}+|налысо)|налысо|обрил\\p{L}*') },
  { id: 'cut hair', full: true, apart: 20, asks: w('(?:cut|chop(?:ped)?) (?:off )?(?:my |his |her )?hair|hair ?cut|(?:по|под)стри\\p{L}+|стриж\\p{L}+'), stems: /^(?:hair|cut|chop|стриж|постриг|подстриг)/u, done: w('(?:cut|chopped)(?: off)? (?:off |all )?(?:my|his|her) (?:own )?hair|(?:got|had) (?:a|my) hair ?cut|(?:по|под)стриг(?:л\\p{L}*|ся)|^hair ?cut|^стрижка') },
  { id: 'dye hair', full: true, apart: 20, asks: w('(?:dye|dyed|color|colored|bleach(?:ed)?) (?:my |his |her )?hair|(?:по|пере)красил\\p{L}* (?:волос\\p{L}+)?'), stems: /^(?:hair|dye|bleach|красил|покрас|перекрас|волос)/u, done: w('(?:dyed|dyeing|colored|bleached) (?:my|his|her) hair|(?:по|пере)красил\\p{L}* (?:\\p{L}+ )?волос\\p{L}*|(?:по|пере)красил(?:ась|ся) в|волосы (?:по|пере)красил\\p{L}*') },
  { id: 'quit', full: true, apart: 60, of: true, asks: w('(?:quit|stop(?:ped)?|g(?:i|a)ve up)(?= \\p{L}+ing(?!\\p{L}))|(?:quit|le(?:ave|ft)|g(?:i|a)ve up|delete(?:d)?)(?= (?:sugar|coffee|meat|alcohol|facebook|instagram|twitter|tiktok)(?!\\p{L}))|бросил\\p{L}*|перестал\\p{L}*'), stems: /^(?:quit|stop|gav$|delet|leav|бросил|перест|завяз)/u, done: w('quit|stopped|gave up|deleted|done with|left|бросил[аи]?|перестал[аи]?|завязал[аи]?') },
  { id: 'see', apart: 3, pair: true, titled: true, asks: w('see|saw|meet(?: up)?(?: with)?|met|встретил\\p{L}*|(?:по|у)?видел\\p{L}*|встречал\\p{L}*'), stems: /^(?:met|meet|saw|see|встрет|видел|увид|повид|встреч)/u, done: w('met|saw|got to see|встретил\\p{L}*|(?:по|у)?видел\\p{L}*|повидал\\p{L}*') },
  {
    id: 'be in', apart: 1, of: true, place: true, asks: w('^(?:i|we) (?:in|at)(?= )|(?:go|went|been|was|were|travel(?:ed)?|fly|flew|get|got) (?:i |we )?(?:to|in|at)(?= )|(?:съ|по|при)?езди(?:л|ла|ли)|(?:был|была|были|ездили|летал[аи]?|летел[аи]?)(?= (?:\\p{L}+ ){0,2}(?:в|на)(?!\\p{L}))'), stems: /^(?:went)$/u,
    done: w("(?:went|flew|got|came|drove|moved|travel(?:l?ed|ing)|arrived|landed|been|trip|days?|week|weekend|flight|flying|fly|visited|visiting|back|stayed|lived|walking|i'm|we're|we were|i was) (?:\\p{L}+ ){0,2}(?:to|in|at|from|around)?|приехал\\p{L}*|прилетел\\p{L}*|поехал\\p{L}*|съездил\\p{L}*|летал\\p{L}*|летим|летел\\p{L}*|был\\p{L}* (?:в|на)|мы (?:в|на)|я (?:в|на)|гулял\\p{L}*|поездк\\p{L}*|дней (?:в|на)|прожил\\p{L}*|жил\\p{L}*"),
  },
  { id: 'enroll', apart: 60, once: true, of: true, into: true, asks: w('(?:get|got|accepted) into|enroll(?:ed)?|поступи\\p{L}+|зачисл\\p{L}+'), stems: /^(?:enrol|accept|got|start|поступ|зачисл)/u, done: w('got into|enrolled|accepted (?:me|to|into)|started|поступил[аи]?|зачислили|приняли') },
  { id: 'publish', full: true, apart: 20, once: true, of: true, asks: w('publish(?:ed)?|опубликовал\\p{L}*|напечатал\\p{L}*'), stems: /^(?:publish|опублик|напечат|вышл|вышел)/u, done: w('published|(?:is|came) out|опубликовал\\p{L}*|напечатал\\p{L}*|вышл?(?:а|ел|и)') },
  { id: 'cry', full: true, apart: 2, asks: w('cr(?:y|ied|ying)|(?:за|по|рас)?плака\\p{L}+|реве(?:л|ла|ть)|рыда\\p{L}+'), stems: /^(?:cry|cri|tear|sob|плак|заплак|поплак|расплак|рев|рыда)/u, done: w("(?:i(?:'m| am|'ve been| was)?|just|still) (?:\\p{L}+ ){0,2}(?:cried|crying|sobbing)|^(?:cried|crying)|in tears|(?:за|по|рас)?плака(?:л|ла|ю)(?:сь)?|ревела?|рыда(?:ю|ла|л)") },
  { id: 'school', apart: 60, once: true, asks: w('(?:start(?:ed)?|begin|began) (?:school|first grade|kindergarten|1st grade)|go(?:ne|es)? to first grade|(?:пош(?:ел|ла|ли)|идти|пойдет) в (?:первый (?:раз в первый )?класс|школу|1 класс|садик|сад)'), stems: /^(?:school|grad$|kinder|класс|перв|школ|линейк|сад)/u, done: w("first day of (?:school|first grade|kindergarten)|start(?:s|ed) (?:school|first grade|kindergarten)|в первый класс|первоклас\\p{L}+|первый раз в первый|пош(?:ел|ла|ли) в (?:школу|садик|сад|1 класс)") },
  {
    id: 'move out', full: true, apart: 45, asks: w('mov(?:e|ed|ing) out|съех(?!ались)\\p{L}*|съезжа\\p{L}+|выех\\p{L}*'), stems: /^(?:mov|key|stuff|thing|box|съех|съезж|выех|вещ|ключ)/u,
    done: w('mov(?:ed|ing) out|move out(?= (?:day|today))|(?:got|took|picked up|came for) (?:his|her|their|my) (?:last )?(?:stuff|things|boxes)|(?:the )?keys? (?:are|is) (?:on|in|under|with)|left the keys|съехал(?!ись)\\p{L}*|съезжа\\p{L}+|выехал\\p{L}*|забрал\\p{L}* (?:свои |все |последние )*(?:вещи|коробки)'),
  },
  {
    id: 'move in', full: true, apart: 45, pair: true, asks: w('m(?:o?)v(?:e|ed|ing) in(?:to)? (?:together|with|w)|m(?:o?)v(?:e|ed|ing) in(?= |$)|(?:start(?:ed)? |begin |began )?living together|get(?:ting)? (?:a|one|our) (?:place|apartment) together|съехались|(?:стали|начали) жить вместе|жить вместе|живем вместе'), stems: /^(?:mov|liv|apart|together|съех|переех|жит$|жив|вмест)/u,
    done: w('moved in(?! (?:to|on|for))|moved into (?:our|my|his|her) (?:own |new |first )?(?:apartment|place|house|flat|home)|move in(?: day)?|one apartment|съехались|(?:теперь|с сегодняшнего дня) (?:мы )?живем вместе|переехал\\p{L}* (?:ко мне|к нему|к ней)'),
  },
  {
    id: 'move', apart: 10, asks: w('mov(?:e|ed|ing|es)|переех\\p{L}*|переезд\\p{L}*|переезжа\\p{L}+|перебрал\\p{L}+'), stems: /^(?:mov|key|clos|hous|переех|переезд|переезж|перебр|квартир|жив)/u,
    done: w("moved(?= (?:to|into|here|back|again|today|yesterday|houses?|apartments?|in|from)(?!\\p{L})|\\W*$)|moving(?= (?:to|today|tomorrow|in (?:august|june|july|may|september|october))(?!\\p{L}))|^move$|first night in (?:the|our|my) (?:new )?(?:apartment|place|house|home)|got the keys to|house closing|переехал\\p{L}*|переезжа(?:ем|ю|ет)|перебрал(?:ась|ся|ись)|^переезд"),
  },
  {
    id: 'visit', apart: 12, guest: true, till: 'leave',
    asks: w("(?:come|came|coming)(?: (?:to (?:see|visit|stay(?: with)?)|over|here|down|up|by))?(?: (?:me|us|my place))?|visit(?:ed|ing|s)?|(?:stay(?:ed)?|here) with (?:me|us)|(?:fl[ye]w?|get|got) (?:in|here)|(?:was|were) (?:here|over)|(?:here|over)$|stay(?:ed)?|приезж\\p{L}+|приех\\p{L}+|прилет\\p{L}+|гости(?:л|т)\\p{L}*|навещ\\p{L}+|в гостях|в гости|приезд\\p{L}*|заезжал\\p{L}*"),
    stems: /^(?:visit|cam$|com$|arriv|land|her$|town|stay|airport|приех|приезж|прилет|гост|встре|приезд)/u,
    done: w("(?:is|are|was|were|'s) (?:finally |here |both )*(?:here|visiting|in town|staying with (?:me|us)|at my place)|came(?= (?:to (?:visit|see|stay|\\p{L}+)|over|for (?:the|a|dinner|lunch|christmas|thanksgiving|my)|down|up|here|by|with)(?!\\p{L})|\\W*$)|arriv(?:ed|es)|land(?:ed|s)|got (?:here|in)(?!\\p{L}| (?:trouble|a|an|the|my|to|touch))|visit(?:ed|ing|s)?|stayed with (?:me|us)|приехал\\p{L}*|прилетел\\p{L}*|приезжал\\p{L}*|прилетал\\p{L}*|гостил\\p{L}*|гостит|гостят|в гостях|прилет(?= \\p{L})|приезд(?= \\p{L})|приезжа(?:ет|ют)|прилета(?:ет|ют)"),
  },
  {
    id: 'leave', apart: 12, guest: true, asks: w('(?:le(?:ave|ft)|go|went|fl[ye]w?) (?:home|back)|уезжал\\p{L}*|уехал\\p{L}*|улетел\\p{L}*'), stems: /^(?:leav|hom$|fl|airport|уех|улет|уезж|провод|обрат)/u,
    done: w("(?:flew|went|goes|flies|drove) (?:back )?home|flew back|left(?= (?:today|this morning|yesterday|for the airport)|\\W*$)|(?:dropped|took) .{2,20} (?:at|to) the (?:airport|station)|уехал\\p{L}*|улетел\\p{L}*|улетает|уезжает|проводил\\p{L}*|обратно"),
  },
  {
    id: 'together', apart: 400, once: true, pair: true, till: 'break up', asks: w("(?:first|1st) date|(?:start(?:ed)?|begin|began|been|were|be) (?:dating|seeing|going out)|(?:be|been|were|get|got|are) together|(?:перв\\p{L}+ )?свидани\\p{L}+|начал\\p{L}* встречаться|встречаемся|(?:уже )?вместе"), stems: /^(?:dat$|dating|girlfriend|boyfriend|offic|togeth|свидан|встреч|вмест|пар[ныа]|девуш)/u,
    done: w("(?:first|1st) date|(?:we're|we are|are|were) (?:officially |now |finally )*(?:dating|together(?! again)|official|a couple)|(?:be|being) (?:his|her|my) (?:girlfriend|boyfriend)|(?:he|she)(?:'s| is) my (?:girlfriend|boyfriend)|первое свидание|(?:мы )?(?:теперь |официально )*(?:встречаемся|вместе|пара)$|предложил\\p{L}* встречаться"),
  },
  {
    id: 'wed', full: true, apart: 200, once: true, pair: true, till: 'divorce', asks: w("(?:get|got|getting|be|been|was|were|are|is) married|marr(?:y|ied|iage)|weddings?|свадьб\\p{L}*|пожени\\p{L}+|жен(?:ился|ились|ится|ат|аты)|замуж\\p{L}*|расписал\\p{L}+|в браке|брак(?:а|е|у)?"), stems: /^(?:marr|wed|свадьб|пожен|жен|замуж|распис|невест|жених)/u,
    done: w("got married|(?:just|finally|are|we're|were|is|officially) married(?! (?:for|since|name))|married (?:me|him|her|today)|wedding(?! (?:expo\\p{L}*|fairs?|shows?|stand|booth|business|clients?|catering|dress\\p{L}*|rings?|plan\\p{L}*|cake|invit\\p{L}*|shower|season|photos?|pictures|gift|venue|stuff|band|date|video|toast|playlist|planner|shoes|menu))|поженил\\p{L}+|расписал(?:ись|ась|ся)|вышл\\p{L}+ замуж|женил(?:ся|ись)|свадьба|сегодня невеста"),
  },
  {
    id: 'divorce', full: true, apart: 200, once: true, asks: w('divorc\\p{L}*|разв(?:ел\\p{L}*|од\\p{L}*|ести\\p{L}*)'), stems: /^(?:divorc|разв)/u,
    done: w("divorce (?:is |was |went )?(?:final\\p{L}*|done|official|through)|(?:got|am|are|is|we're|i'm|im|officially) divorced|signed the (?:divorce )?papers|нас развели|развели(?:сь)?|развел(?:ась|ся|ись)|официально в разводе"),
  },
  {
    id: 'engaged', full: true, apart: 60, once: true, asks: w('(?:get|got|be|been|were|was) engaged|engage(?:d|ment)|propos(?:e|ed|al)|помолв\\p{L}*|(?:сделал\\p{L}* )?предложени[ея]'), stems: /^(?:engag|propo|помолв|предлож)/u,
    done: w("(?:is|are|we're|were|i'm|im|got|she's|he's) engaged|proposed|asked me to marry (?:him|her)|(?:she|he|i) said yes|помолвлен\\p{L}*|помолвк\\p{L}+|сделал\\p{L}* (?:мне |ей )?предложение|сказала да"),
  },
  {
    id: 'break up', full: true, apart: 30, once: true, pair: true, till: 'make up', asks: w('br(?:eak|oke|oken|eaking) ?up|split(?:ting)? up|расста\\p{L}+|разош\\p{L}+|разбежа\\p{L}+'), stems: /^(?:brok|break|split|расст|разош|разбеж|кончен|конч)/u,
    done: w("broke ?up|broken up|(?:we|us)(?:'re| are) (?:over|done|through)|it(?:'s| is|s) over(?! (?:there|here|the))|we split(?: up)?|split up|(?:he|she) left me|расстал(?:ись|ась|ся)|разошлись|разбежались|все кончено"),
  },
  {
    id: 'make up', apart: 12, pair: true, asks: w('ma(?:ke|de) (?:it )?up(?: with)?|(?:get|got|getting) back together|reconcil\\p{L}*|(?:start(?:ed)?|be) (?:talking|speaking) again|помир\\p{L}+|мири(?:лись|ться|мся)'), stems: /^(?:mak$|back|togeth|apolog|sorry|good|ok|talk|помир|мири|извин|прост|вмест|плов|мир)/u,
    done: w("made up(?! (?:my|his|her|our|your|their|a|an|the|for|of|that|some|this)(?!\\p{L}))|(?:we're|we are|were) (?:good|ok|okay|fine) (?:now|again)|(?:back|are) together again|got back together|(?:he|she|we|i) (?:both )?(?:apologi[sz]ed|said (?:he was |she was )?sorry)|(?:talking|speaking) again|помирил\\p{L}+|снова вместе|опять вместе|извинил(?:ся|ась|ись)|попросил\\p{L}* прощения"),
  },
  {
    id: 'fight', apart: 6, pair: true, till: 'make up', asks: w("(?:big |last |first |worst )?(?:fights?|fought|fighting|argu(?:e|ed|ment|ments|ing)|quarrel\\p{L}*)|f(?:all|ell|alling) out|(?:not|stop(?:ped)?) (?:talking|speaking)|в ссоре|(?:по|раз)?ссор\\p{L}*|(?:по|раз)руга\\p{L}+|руга(?:лись|емся|ться)|не разговарива\\p{L}+"), stems: /^(?:fight|fought|argu|quarrel|fall|fell|talk|speak|поссор|ссор|разруг|поруг|руг|разговар)/u,
    done: w("(?:had|having|got into|another) (?:a |an |another |our |the )?(?:big |huge |bad |first |stupid |real |ugly |massive |little )*(?:fight|argument|quarrel|falling out)|(?:we|i) (?:fought|argued)|(?:are|we're|were|is) (?:not|no longer) (?:talking|speaking)|(?:stopped|aren't|isn't|not) (?:talking|speaking) to (?:me|him|her|each other)|(?:по|раз)ссорил\\p{L}+|(?:по|раз)ругал\\p{L}+|в ссоре|не разговариваем"),
  },
  {
    id: 'born', to: true, apart: 60, once: true, asks: w("born|(?:his|her|the) birth|g(?:i|a)ve birth|(?:had|have|has|having) (?:the|a|her|his|their|my|our) (?:baby|son|daughter|kid|twins|child)|bec(?:ame|ome) an? (?:aunt|uncle|grand\\p{L}+|mom|dad|mother|father)|deliver(?:ed)?|родил\\p{L}*|рожден\\p{L}*|рожа\\p{L}+|рождени[ияе]|стал\\p{L}* (?:тет\\p{L}+|дяд\\p{L}+|бабушк\\p{L}+|дедушк\\p{L}+|мам\\p{L}+|пап\\p{L}+|отцом)"), stems: /^(?:born|birth|baby|her$|aunt|uncl|grand|boy|girl|lb|pound|родил|тет|дяд|дедуш|бабуш|роди|мальч|девоч)/u,
    done: w("(?:was|is|were) born|gave birth|(?:is|are) here(?= .{0,3}\\d+ ?(?:lbs?|pounds)|\\W+(?:\\d|he|she|mom|both))|(?:had|has) (?:the|a|her|their) baby|it'?s a (?:boy|girl)|(?:i'?m|you'?re|we'?re) (?:officially |now |an? )*(?:aunt|uncle|grandpa|grandma|grandfather|grandmother|grandparents)|(?:baby|she|he|boy|girl) (?:\\p{L}+ ){0,3}\\d+ ?(?:lbs?|pounds)|родил(?:а|ся|ась|ись)|я (?:теперь )?(?:тетя|дядя|бабушка|дедушка)"),
  },
  {
    id: 'covid', full: true, to: true, apart: 45, asks: w("(?:(?:have|had|get|got|catch|caught|sick with|боле\\p{L}+|переболе\\p{L}+) )?(?:the )?(?:covid\\p{L}*(?! (?:shots?|vaccin\\p{L}*|tests?|boosters?))|corona\\p{L}*|ковид\\p{L}*|корон(?:а|у|ой|ы|авирус\\p{L}*))(?: (?:пере)?боле\\p{L}+)?"), stems: /^(?:covid|corona|ковид|корон|posit|положит|полос)/u, needs: /covid|corona|ковид|корон/u,
    done: w("(?:got|get|have|had|has|having|caught|came down with|down with|sick with) (?:the )?(?:covid|corona)|covid (?:again|positive)|(?:tested )?positive(?! (?:it|that|vibes|side|thinking))|у (?:меня|нас|него|нее|\\p{L}+) (?:\\p{L}+ ){0,2}(?:ковид|корона)|(?:забол|бол|перебол)е(?:л\\p{L}*|ю|ем|ет) (?:\\p{L}+ )?(?:ковидом|короной|коронавирусом)|две полоски|тест положительный|(?<!(?<!\\p{L})у (?!меня |нас )\\p{L}+ (?:\\p{L}+ ){0,3})ковид подтвердил\\p{L}*|(?:это|был) ковид|больниц\\p{L}+ (?:\\p{L}+ ){0,2}ковид\\p{L}*|it(?:'s| is| was) covid|(?:hospital|er|icu) (?:with|for) (?:the )?covid"),
  },
  {
    id: 'sick', to: true, apart: 20, asks: w('(?:(?:have|had|get|got|catch|caught) (?:the |a )?(?:flu|cold|fever))|(?:get |got |be |been )?(?:sick|ill)|забол\\p{L}+|боле(?:л\\p{L}*|ю|ешь|ет)|простуд\\p{L}+|простыл\\p{L}*|грипп\\p{L}*|ангин\\p{L}+'), stems: /^(?:sick|flu|cold|fever|throw|bug|забол|боле|прост|темпер|грип|ангин|тошн|рв)/u,
    done: w("(?:i'?m|i am|i was|been|got|getting|feel|feeling|he's|she's|is|was|were) (?:so |really |super |pretty |home |still )*sick(?! (?:of|and tired|beat|move|tent|day))|(?:have|has|had|got|caught) (?:a |the )?(?:bad |nasty |terrible )?(?:cold|flu|fever|stomach (?:bug|flu)|pneumonia|strep)|throwing up|threw up|sick day|called in sick|забол(?:ел|ела|ели)|болею|болел\\p{L}*|болеет|простудил\\p{L}+|простыл\\p{L}*|температура (?:под )?\\d\\d|грипп|ангина|тошнит|рвало"),
  },
  {
    id: 'diagnosed', to: true, apart: 30, asks: w('diagnos\\p{L}*|диагно\\p{L}+'), stems: /^(?:diagno|dr|doctor|doc|result|typ$|диагн|врач|доктор|ендокр|кардиол|невролог)/u,
    done: w("diagnosed(?: (?:with|as))?|diagnosis(?: is)?|(?:dr|doctor|doc)(?: \\p{L}+)? (?:says?|said|thinks) (?:its?|it's|i have|i've got|i got|that i(?:'ve)?|my)|(?:he|she|they) (?:says?|said) (?:i have|i've got) (?:a |an |my )?\\p{L}+|results? (?:came|are|is) (?:back|in)|поставили диагноз|диагноз|врач сказал\\p{L}*|(?:эндокринолог|кардиолог|невролог|доктор) сказал\\p{L}*"),
  },
  {
    id: 'hospital', full: true, to: true, apart: 45, till: 'discharged', asks: w('(?:(?:stay|lie|be|been|was|is|were|end(?:ed)? up) )?(?:in|to|at) (?:the )?(?:hospital|er|icu)|hospitali[sz]ed|(?:\\p{L}*леж\\p{L}+ )?(?:в )?(?:больниц\\p{L}*|реанимаци\\p{L}+|стационар\\p{L}*)(?: \\p{L}*леж\\p{L}+)?|госпитали\\p{L}+'), stems: /^(?:hospit|er|icu|admit|ambul|больниц|реаним|скор|стацион)/u,
    done: w('(?:in|at|to) (?:the )?(?:hospital|er|icu)|admitted (?:him|her|me)?|(?:called an|in the|an) ambulance|hospitali[sz]ed|(?:забрали|увезли|положили|везут|повезли|лежит|попал\\p{L}*|легла|лег) (?:\\p{L}+ ){0,3}в (?:больниц\\p{L}+|реанимаци\\p{L}+|стационар\\p{L}*)|в (?:больнице|больницу|реанимации|реанимацию)|скорая (?:забрала|увезла|везет)'),
  },
  {
    id: 'discharged', to: true, apart: 20, asks: w('discharg\\p{L}+|(?:get |got |come |came )?(?:out of|home from) (?:the )?hospital|выпис\\p{L}+'), stems: /^(?:discharg|hospit|hom$|let|sent|выпис)/u,
    done: w('discharged|(?:home|back|out) (?:from|of) (?:the )?(?:hospital|er|icu)|(?:let|sent|sending|letting) (?:him|her|me|us) (?:go )?home|выписали|выписывают|выписал\\p{L}+'),
  },
  {
    id: 'surgery', full: true, to: true, apart: 30, asks: w("(?:have |had |get |got )?(?:the |my )?(?:surger(?:y|ies)|operat(?:ion|ed))|операци\\p{L}*|(?:про)?оперировал\\p{L}*"), stems: /^(?:surg|operat|операц|опери|проопер)/u,
    done: w("(?:had|having|has|needs?|got|did|after|in|into|my|his|her|our|\\p{L}+'?s) (?:(?!(?:for|money|before|until|about)(?!\\p{L}))\\p{L}+ ){0,3}(?:surgery|operation)(?! money)|^(?:\\p{L}+ )?surgery|surgery (?:today|went|is|was|over|done|drop|\\p{L}*day)|operated on|операци[яию]|прооперировал\\p{L}*"),
  },
  {
    id: 'job', apart: 45, once: true, till: 'job over', asks: w("(?:start(?:ed)?|began|begin|get|got) (?:to )?work(?:ing)?|(?:start(?:ed)?|began|begin) (?:at|in|as)(?= )|work(?:ed|ing|s)?(?: (?:at|in|for|as)(?= ))|(?:start(?:ed)?|get|got|begin|began|land(?:ed)?)(?= (?:the|this|that|my|a|his|her|our) (?:\\p{L}+ ){0,2}job)|first day(?: of work)?(?: (?:at|in))?|hired|(?:been|was|were) at|(?:начал\\p{L}*|стал\\p{L}*) работать|(?:про|от)?работа(?:ла|л|ю|ет|ли|ем)|устро\\p{L}+(?: на работу)?|выш\\p{L}+ на работу|перв\\p{L}+ (?:рабочий )?день"),
    stems: /^(?:first|start|job|hir$|day|week|shift|перв|устр|работ|взял|выш|нов|начал)/u,
    done: w("first (?:day|shift|week)(?! (?:of (?:spring|summer|fall|winter|school|vacation|the (?:month|year))|off|back))|(?:i |just |she |he )?start(?:ed|ing|s)?(?= (?:at|work\\p{L}*|as|today|tomorrow|on|monday|tuesday|wednesday|thursday|friday|my new job|the job|a new job)(?!\\p{L}))|(?:got|getting|landed) (?:the|a|my|this) (?:new )?(?:\\p{L}+ )?job|(?:hired|they want) me|took me on|взяли на работу|нов(?:ая|ую) (?:работ[ау]|школ[ау])|перв(?:ый|ая|ую) (?:рабоч(?:ий|ая) )?(?:день|неделя|смена)|устроил(?:ась|ся)|взяли (?:меня )?на работу|выш(?:ла|ел) на работу|начал[аи]? работать"),
  },
  {
    id: 'job over', full: true, apart: 30, once: true, asks: w("(?:quit|quitting|leave|left|leaving|resign\\p{L}*)(?: (?:the|my|his|her|that) (?:old |last |first )?job)?|last day(?: (?:at|in|of))?|(?:get|got|was|were) (?:fired|laid off|let go)|laid off|fired|уволил\\p{L}*|уш(?:ел|ла|ли) (?:из|с)|сократил\\p{L}*|последн\\p{L}+ (?:рабочий )?день"), stems: /^(?:last|quit|notic|laid|fir$|resign|leav|послед|уволи|сокр|уш|увол)/u,
    done: w("last (?:day|shift) (?:at|in|with|here|as)|last day(?! (?:of|to))|(?:i |just |finally |officially )+quit|^i left|gave (?:my |her |his |chef |them )*(?:two weeks|notice)|put in my (?:two weeks|notice)|laid (?:me |him |her )?off|(?:got |was |were |been )?(?:fired|laid off)(?! up)|let (?:me|him|her) go(?! home)|resigned|последний (?:рабочий )?день|уволил(?:ась|ся|и)|сократили|уш(?:ла|ел) (?:из|с) (?:работы|\\p{L}+)|проработал\\p{L}*"),
  },
  { id: 'retire', full: true, apart: 200, once: true, asks: w('retir\\p{L}+|(?:вышл?\\p{L}* )?на пенси\\p{L}+'), stems: /^(?:retir|пенси)/u, done: w("retired|retirement party|(?:i'm|im|he's|she's) retiring|выш(?:ла|ел) на пенсию") },
  {
    id: 'graduate', apart: 60, once: true, asks: w('graduat\\p{L}*|finish(?:ed)? (?:school|college|university|my degree)|диплом\\p{L}*|выпуск\\p{L}+|защи(?:тил|щал)\\p{L}*|(?:за|о)кончил\\p{L}* (?:школ\\p{L}+|универ\\p{L}*|институт\\p{L}*|курс\\p{L}*)'), stems: /^(?:graduat|degre|diplom|cap|защит|диплом|выпуск|законч|оконч)/u,
    done: w('graduat(?:ed|ion)|got my (?:degree|diploma)|защитил(?:ась|ся|а)?|получил\\p{L}* диплом|выпускной|(?:за|о)кончил\\p{L}* (?:школу|универ\\p{L}*|институт|курс\\p{L}*)'),
  },
  { id: 'pass', apart: 10, asks: w('pass(?:ed)?(?! (?:away|out|by|on)(?!\\p{L}))|сда(?:л|ла|ли|вал\\p{L}*)'), stems: /^(?:pass|сда)/u, done: w('passed(?! (?:away|out|by|on|the (?:salt|time)))|сдал[аи]?') },
  { id: 'win', apart: 5, asks: w('w[io]n(?:ning)?|be(?:come|came)? champions?|выигр\\p{L}+|победил\\p{L}*'), stems: /^(?:won|win|champ|first|gold|trophi|выигр|побед|чемпион|золот|мест)/u, done: w("(?:we|i|he|she|they|us) (?:actually |just |finally )?won|won(?= (?:the|it|first|a|by|our|my|again|today|tonight))|champ(?:s|ions)|(?:got|took|in) first(?: place)?|league trophy|выиграл[аи]?|победил[аи]?|чемпионы|перв(?:ое|ые) мест[оа]") },
  {
    id: 'crash', full: true, apart: 20, asks: w("crash(?:ed)?|(?:car )?accident|wreck(?:ed)?|total(?:l?ed)?|авари\\p{L}+|дтп|разбил\\p{L}* машин\\p{L}+|врезал\\p{L}+"), stems: /^(?:crash|accid|wreck|total|hit|slid|rear|авари|дтп|разби|вреза)/u,
    done: w("(?:crashed|wrecked|totall?ed)(?! (?:on|at|out|a party))|(?:was|were|been|got) in an? (?:car )?(?:accident|crash|wreck)|car accident|hit a (?:pole|tree|car|deer|mailbox|guard ?rail)|slid into|rear.?ended|попал[аи]? в (?:аварию|дтп)|авария|врезал(?:ся|ась|ись)|разбил[аи]? машину"),
  },
  { id: 'break', full: true, apart: 60, of: true, asks: w('br(?:eak|oke|oken|eaking)(?! (?:up|down|in|into))|fractur\\p{L}+|(?:с|по)?лома(?:л|н)\\p{L}*|перелом\\p{L}*'), stems: /^(?:brok|break|fractur|cast|слом|ломал|перелом|гипс|полом)/u, done: w('broke(?! (?:up|down|in|into))|broken|fractur(?:ed|e)|in a cast|cast on|сломал\\p{L}*|сломан\\p{L}*|перелом\\p{L}*|гипс') },
  { id: 'fall', apart: 20, of: true, asks: w('f(?:all|ell|allen)(?: (?:down|over|off))?|collapsed?|упа(?:л|ла|ли|ло|сть)|падал\\p{L}*|рухнул\\p{L}*'), stems: /^(?:fell|fall|collap|blew|упа|рухн)/u, done: w('fell|(?:is|are|came|went|blew|blown) (?:down|over)|collapsed|упал[аио]?|рухнул[аио]?') },
  { id: 'die', apart: 60, of: true, asks: w('br(?:eak|oke) down|stop(?:ped)? working'), stems: /^(?:die|dead|brok|work|слом|сдох)/u, done: w("(?:is |just |finally )?(?:died|dead|broken|kaput)|broke down|stopped working|won't start|сломал(?:ся|ась|ось)|сдох(?:ла|ло)?|перестал\\p{L}* работать") },
  {
    id: 'get', full: true, apart: 30, of: true, asks: w('(?:(?:get|got|gotten|getting)(?! (?:sick|ill|pregnant|better|used|lost|ready|home|back|over|into|to|\\p{L}{3,}ed)(?!\\p{L}))|buy|bought|buying|adopt(?:ed)?|pick(?:ed)? up|br(?:ing|ought) home|purchased?)|(?:по)?купил\\p{L}*|покупал\\p{L}*|зав[её]л\\p{L}*|взял[аи]?|появил\\p{L}*|подобрал\\p{L}*|приобрел\\p{L}*|получил\\p{L}*|одобрили|дали|выдали'), stems: /^(?:got|get|bought|buy|adopt|pick|brought|bring|meet|hom$|sign|order|new|купи|взял|взят|завел|завес|знаком|подобр|приобр|привез|появи|забра|пода|получ|дали|выда|одобр|approv|receiv|grant|заказ)/u,
    done: w("got|gotten|bought|adopted|received|approved|granted|получил[аи]?|дали|выдали|одобрили|заказал[аи]?|pick(?:ed|ing)? (?:him |her |it )?up|brought (?:him |her |it )?home|(?:he|she|it)(?:'s| is) (?:home|mine|ours)|meet|(?:по)?купил[аи]?|взял[аи]?|завел[аи]?|знакомьтесь|подобрал[аи]?|приобрел[аи]?|привезли|забрал[аи]?|теперь у (?:нас|меня)|у (?:нас|меня) нов(?:ый|ая|ое|ые)|my new|our new|у (?:нас|меня) теперь|появил(?:ся|ась|ись)"),
  },
  { id: 'sell', full: true, apart: 30, of: true, asks: w('s(?:ell|old)|прода(?:л|ла|ли|вал\\p{L}*)'), stems: /^(?:sold|sell|прода)/u, done: w('sold|продал[аи]?') },
  { id: 'lose', full: true, apart: 20, of: true, asks: w('los(?:e|t|ing)|потеря\\p{L}+|теря\\p{L}+'), stems: /^(?:lost|lose|los|потер)/u, done: w("lost|(?:can't|cant|cannot) find|потерял[аи]?|потерял(?:ся|ась|ись)") },
  { id: 'find', apart: 20, of: true, asks: w('f(?:ind|ound)|наш(?:ел|ла|ли|елся|лась|лись)'), stems: /^(?:found|find|наш|нашл)/u, done: w('found|нашел|нашла|нашли|нашелся|нашлась|нашлись') },
  { id: 'open', apart: 20, of: true, asks: w('open(?:ed)?|откры(?:л|ла|ли|ть)'), stems: /^(?:open|откры)/u, done: w('opened|открыл[аи]?') },
  { id: 'learn', full: true, apart: 60, of: true, once: true, asks: w('learn(?:ed|t)?(?: (?:how )?to)?|(?:на|вы)учил\\p{L}*'), stems: /^(?:learn|taught|teach|учил|научи|выучи|учит|изуч)/u, done: w("learn(?:ed|t)(?: (?:how )?to)?|(?:start(?:ed)?|began) (?:to learn|learning)|taught (?:me|myself)(?: (?:how )?to)?|научил(?:ась|ся|а|и)?|выучил[аи]?|начал[аи]? учить") },
  { id: 'start', full: true, apart: 30, of: true, once: true, into: true, asks: w('(?:start(?:ed)?|begin|began|begun|take up|took up|get into|got into)(?: (?:to )?(?:playing|play|doing|do|learning|learn|taking|take|going(?: to)?|singing in|sing in))?|начал\\p{L}*(?: (?:заниматься|ходить|учить|учиться|играть))?|пош(?:ел|ла|ли)|запис\\p{L}+|стал[аи]? (?:ходить|заниматься)'), stems: /^(?:start|began|first|begin|sign|join|начал|перв|запис|пош|пришл|линейк)/u, done: w("(?:start(?:ed|ing|s)?|began|begun|joined|(?:took|had|attended|went to) (?:my|a|the) first|signed up(?: for)?|first(?: \\p{L}+)?(?: (?:class|lesson|practice|day|time|night|rehearsal))?|начал[аи]?|перв(?:ый|ая|ое|ую)(?: раз| урок| занятие| репетиция| день)?|записал(?:ась|ся|ись|и|а)?|пош(?:ел|ла|ли)(?: в)?)") },
];
const ACT = new Map(ACTS.map((act) => [act.id, act]));

// ---------- a question taken apart ----------

type Op = 'when' | 'first' | 'last' | 'times' | 'long' | 'ago' | 'who' | 'until';
type Asked = {
  q: string; op: Op; russian: boolean; act: Act | null; things: Thing[]; others: Who[]; /** who or what it is of, when it is nobody I write with: "when was the cat's surgery" */ subj: Thing[];
  /** I am in it: "did I", "with me", «у нас» */ me: boolean; /** and somebody else too: "Rosa and I" */ both: boolean;
  /** it asks of what is still to come: "when is Rosa coming" */ toCome: boolean; /** the time asked for: "in 2024" */ then: ((day: string) => boolean) | null; hidden: (entry: Entry) => boolean; marks: Marks; life: LeadLife;
};

const TIMES = w('how many times|number of times|how often|(?:по )?сколько раз|как часто');
const LONG_AGO = w('how long ago|how many (?:years|months|weeks|days) ago|как давно|давно ли|сколько (?:уже )?(?:лет|месяцев|недель|дней|времени) (?:уже )?(?:назад|прошло)|сколько (?:уже )?прошло(?: (?:лет|месяцев|недель|дней|времени))?|how long (?:has it been|is it|its been) since|how long since');
const LONG = w('how long|how many (?:days|weeks|months|years|nights|hours)|как долго|сколько (?:уже |всего )?(?:дней|недель|месяцев|лет|ночей|часов|времени|по времени)|сколько(?: уже)?(?= (?:\\p{L}+ ){0,5}(?:женат|замужем|в браке|длил|продолжал|пробы|лежал|прожил|жив[уе]|гости|проработал|работа|отработал|вместе))|сколько (?:я |мы )?уже');
const NOT_LONG = w('until|till|til|before|old|до|назад|ago|лет (?:было|ему|ей|мне)|было лет');
const UNTIL = w('how (?:many (?:days|weeks|months)|long|soon)(?: \\p{L}+){0,3} (?:until|till|til|before)|(?:days|weeks) (?:until|till|til)|сколько (?:(?:дней|недель|месяцев|времени) )?(?:еще )?(?:осталось )?(?:(?:дней|недель|месяцев) )?до|через сколько(?: (?:дней|недель|месяцев))?');
/** It asks of a day still to come. */
const NOT_YET = w("(?:when|what day|what time|whens|when's) (?:is|are|am|does|do|will|s)|when's|whens|is (?:\\p{L}+ ){1,3}\\p{L}+ing|will|going to|приедет|приедут|прилетит|приезжает|приезжают|прилетает|летит|едет|вернется|возвращается|возвращаются|уезжает|улетает|будет|будут|буду|собира\\p{L}+|хочет|выходит|женится|женятся|начинается|начнется|рожает|рожать|родит");
const BEEN = w('did|was|were|had|has|have|last|first|\\p{L}{2,}(?:л|ла|ли|лся|лась|лись)');
/** It asks something else, and the time in it only says when: "what did Rosa say when I got the job". */
const OTHER = /^(?:(?:and|so|but|а|и|но|ну) )*(?:what(?! (?:day|date|year|month|time)(?!\p{L}))|whats|who|whos|whose|where|why|which(?! (?:day|year|month)(?!\p{L}))|how(?! (?:many times|many (?:days|weeks|months|years|nights|hours)|long|often|soon)(?!\p{L}))|is|did|does|do|was|were|am|are|can|что|кто|где|куда|откуда|почему|зачем|как(?! (?:давно|долго|часто)(?!\p{L}))|чем|чего|кому|кого|о чем|как(?:ой|ая|ое|ие|ую|им)(?! (?:день|числ\p{L}+|месяц|год)(?!\p{L}))|чь?[еяи]\p{L}?|почем|во сколько|сколько (?:стои\p{L}+|денег|людей|человек))(?!\p{L})/u;
const FIRST = w('(?:for )?(?:the |my |our )?(?:very )?first time|(?<=(?:did|have|has|was|had) (?:\\p{L}+ ){1,3})first|впервые|(?:в )?(?:самый )?первый раз');
const LAST = w('(?:the |my |our )?(?:very )?last time|(?<=(?:did|have|has|was|were|had) (?:\\p{L}+ ){1,3})last|most recent(?:ly)?|(?:в )?(?:самый )?последний раз');
const WHEN = w("(?:and )?(?:when|whens|when's|whn|wen|what (?:day|date|year|month|time)|which (?:day|year|month))(?: (?:was|is|were|are))?(?: (?:it|that))?|когда|какого числа|в как(?:ом|ой) (?:году|месяце|день)|(?:какая )?дат[ауы](?: когда)?");
const WHO = /^(?:who(?: all)?|кто)(?= (?:came|come|visited|visits|stayed|(?:к (?:нам|мне) )?(?:приезжал|приехал|прилетал|гостил|навещал|ко мне|был у))|$)/u;
/** What stands in a question and asks nothing: "officially", «насовсем». */
const SOFT = new Set('officially official finally exactly actually really already together ever precisely completely again back once other each both guys well for good my our the and you know date dates day time wasnt remember forgot like was were did had has have been do does is are a an of to at in on with w официально насовсем наконец точно именно вообще уже вместе снова опять совсем друг друга раз числа числе год году забыла забыл помнишь напомни скажи блин короче примерно всего тут здесь там домой встала встал встать попробовала попробовал попробовать try tried trying want wants wanted planning хочет хочу хотят хотел хотела собирается собираются сам сама сами'.split(' '));
const MINE = new Set("i i'm i've me my mine we us our we're we've я мне меня мной мы нас нам нами мой моя мое мою моей моего моему моем мои моих наш наша наше нашу нашей нашего наши наших".split(' '));

const THEY = new Set('he she they it him her them his their someone somebody everyone он она они оно его ее их им кто-то все'.split(' '));
const APPS = /^(?:facebook|instagram|telegram|whatsapp|youtube|netflix|linkedin|twitter|tiktok|spotify|фейсбук|инстаграм|телеграм|ютуб)/u;
const PLACES = new WeakMap<Entry[], Set<string>>();
const placeForms = (place: string): string[] => [place, ...cases(ru.placeRu(place)), ru.placeIn(place)?.replace(/^\p{L}+ /u, '') ?? place].map(low);
/** The towns I lived in and went to, as a question may have them. */
function myPlaces({ found, homes, trips }: LeadLife): Set<string> {
  let its = PLACES.get(found);
  if (!its) PLACES.set(found, (its = new Set([...new Set([...(homes?.values() ?? []), ...(trips ?? []).flatMap(({ places }) => places)])].flatMap(placeForms))));
  return its;
}

/** «Скока раз». */
const heardAs = (question: string): string => asWords(question).replace(/(?<!\p{L})скок[ао]?(?!\p{L})/gu, 'сколько')
  // "how many surgeries have I had", «сколько у меня было операций»
  .replace(/^how many (surgeries|operations|fights|car accidents|accidents|crashes|haircuts) (?:have|did) (i|we) (?:had|have|been in|get|gotten)$/u, 'how many times did $2 have $1').replace(/^сколько (у меня |мне |у нас )?(?:всего )?(?:было|делали|сделали) (операций|переездов|аварий|ссор)$/u, 'сколько раз $1было $2');

function take(question: string, life: LeadLife, marks: Marks, spell = true): Asked | null {
  const q = heardAs(question).replace(/(?<!\p{L})w\/? (?=\p{L}{2})/gu, 'with ').replace(/(?<!\p{L})(?:im|ive)(?!\p{L})/gu, 'i');
  const typed = q.split(' ');
  if (typed.length > 18) return null;
  const russian = ru.isCyrillic(q);
  const times = TIMES.exec(q);
  const ago = times ? null : LONG_AGO.exec(q);
  const until = times || ago ? null : UNTIL.exec(q);
  const long = times || ago || until || NOT_LONG.test(q) ? null : LONG.exec(q);
  const op: Op | null = until ? 'until' : times ? 'times' : ago ? 'ago' : long ? 'long' : FIRST.test(q) ? 'first' : LAST.test(q) ? 'last' : WHEN.test(q) ? 'when' : WHO.test(q) ? 'who' : null;
  if (!op || (op !== 'who' && OTHER.test(q) && !/ (?:when|когда|сколько раз|how long|how many times)$/u.test(q))) return null;
  let cut = q;
  const out = (found: RegExp) => { cut = cut.replace(found, ' ').replace(/\s+/gu, ' ').trim(); };
  for (const one of [UNTIL, TIMES, LONG_AGO, ...(long ? [LONG] : []), FIRST, LAST, WHEN, WHO]) out(one);
  const act = ACTS.find(({ asks }) => asks.test(cut)) ?? null;
  // "whn did i mve in w theo"
  if (!act && spell) {
    const right = respelled(question, life);
    const again = right && right !== question ? take(right, life, marks, false) : null;
    if (again?.act) return again;
  }
  // "my phone" is no contact called Phone, «Рим» may be a town of mine and a chat too, and «английский» a chat with a tutor
  const inAct = act ? act.asks.exec(cut)?.[0].split(' ') ?? [] : [];
  const others = whosIn(typed, life, marks).filter((who) => isNamed(who) && (!!who.kin || who.from !== who.to || !(/^(?:my|the|a|an|our|your|that|мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3}|эт\p{L}+|тот|ту)$/u.test(typed[who.from - 1] ?? '') || inAct.includes(who.said) || SOFT.has(who.said) || THEY.has(who.said) || myPlaces(life).has(who.said) || APPS.test(who.said) || /ск(?:ий|ая|ого|ому|им|ом|ую|ой)$/u.test(who.said))))
    // "dads knee"
    .map((who) => (who.kin && kinOf(who.said) === null && kinOf(who.said.replace(/'?s$/u, '')) !== null ? { ...who, said: who.said.replace(/'?s$/u, '') } : who));
  // "my" of "my sister" says nothing of me
  const me = typed.some((word, i) => MINE.has(word) && !others.some(({ from, to }) => i >= from - 1 && i < to && !/^(?:i|we|я|мы)$/u.test(word)));
  // "when did the cat have surgery": what stands before it, in English
  const before = act && !russian ? cut.slice(0, act.asks.exec(cut)!.index).replace(/^(?:(?:did|was|were|has|have|had|is|does|do|are|the|my|our|get|got|and)(?: |$))+/u, '').trim().split(' ').filter((word) => word && !SOFT.has(word) && !MINE.has(word) && !others.some(({ from, to }) => typed.slice(from, to + 1).includes(word))) : [];
  if (act) out(act.asks);
  const words = cut.split(' ').filter((word) => word && !SOFT.has(word) && !MINE.has(word));
  const split = (all: string[]) => { const some = all.filter((word) => !others.some(({ from, to }) => typed.slice(from, to + 1).includes(word))); return some.length ? thingsIn(some.join(' '), some, []).things : []; };
  const things = split(words);
  // "when did June call" is no month
  const unnamed = others.length ? typed.filter((_, i) => !others.some(({ from, to }) => i >= from && i <= to)).join(' ') : question;
  const subj = act && !act.of && !me && !others.length ? things : split(before);
  return {
    q, op, russian, act, things, others, subj, me, toCome: op === 'until' || ((NOT_YET.test(q) || /(?<!\p{L})(?:tomorrow|завтра)(?!\p{L})/u.test(q)) && !BEEN.test(q)), both: me && others.length > 0, then: timeAskedOf(unnamed, life.today), marks, life,
    hidden: keptOut(question, life, marks, new Set(others.map(({ name }) => name))),
  };
}

// ---------- the lines that tell it ----------

type Part = { entry: Entry; /** who says it: null when I do */ by: string | null; to: string | null; group: boolean; /** all they said, and one piece of it in small letters */ whole: string; text: string; /** the same words as they were written */ raw: string[]; asks: boolean; /** the title of a note, which says what it is about: "Mom's surgery: she …" */ title: boolean };
type Telling = { part: Part; day: string; /** the day is worked out from the words */ told: Told | null; /** still to come when it was said */ soon: boolean };

/** What I wrote under somebody's post is about them. */
const KINDS = kindsOf(['chat', 'calendar', ...[...OWN].filter((kind) => kind !== 'comment')]);
const NOTES = new Set(['my note', 'Keep note', 'my line']);
/** "Mom, we moved", «ну всё, развели»: whom it is said to, and what only begins it, is nobody who does it. */
const CALLS = /^(?:\s*(?:ну|все|мам\p{L}*|пап\p{L}*|мама|ма|ok|okay|omg|so|well|guys|hey|hi|yes|yeah|no|dude|babe|bro|sis|mom|mama|mami|ma|dad|chef|lol|да|нет|ой|блин|короче|в общем|представляешь|кстати)\s*(?:[,!:]|\s-)\s*)+/iu;
/** "Did the meeting get moved" is asked without a mark as often as with one. */
const ASKS = /^\P{L}*(?:did|does|do (?:you|we|i|they)|(?:is|are|was|were|has|have|can|could|would) (?:he|she|it|they|you|we|i|the|your|that|this|there|any\p{L}*)|when|whens|when's|where|who|whos|why|когда|где|куда|кто|почему|зачем|во сколько)(?!\p{L})/u;
const TITLE = /^([^:.!?\n]{3,90}): (?=\S)/u;
const titleOf = (entry: Entry): string => (NOTES.has(entry.kind) ? TITLE.exec(entry.text)?.[1] ?? '' : '');
function partsOf(entry: Entry): Part[] {
  const pieces = (whole: string, by: string | null, to: string | null, group: boolean): Part[] => {
    const all = [...whole.matchAll(/[^.!?…\n;]+[.!?…\n;]*/gu)].map(([piece]) => ({ words: piece.replace(CALLS, '').replace(/[’‘`]/gu, "'").replace(/[^\p{L}\p{N}'+:%-]+/gu, ' ').trim(), asks: /\?/u.test(piece) || ASKS.test(low(piece)) })).filter(({ words }) => words !== '');
    return all.map(({ words, asks }) => ({ entry, by, to, group, whole, text: low(words), raw: words.split(' '), asks, title: false }));
  };
  if (entry.kind !== 'chat') {
    const title = NOTES.has(entry.kind) ? TITLE.exec(entry.text) : null;
    if (!title) return pieces(entry.text, null, null, false);
    return [...pieces(title[1], null, null, false).map((one) => ({ ...one, whole: entry.text, title: true })), ...pieces(entry.text.slice(title[0].length), null, null, false).map((one) => ({ ...one, whole: entry.text }))];
  }
  const told = toldOf(entry);
  return told ? [...(told.words ? pieces(told.words, told.by, told.to, told.group !== null) : []), ...(told.mine ? pieces(told.mine, null, told.by ?? told.to, told.group !== null) : [])] : [];
}

const NOT_SO = /(?<!\p{L})(?:not|\p{L}+n't|cannot|(?:did|does|do|was|were|is|are|have|has|had|could|would|should|ca|wo|ai)nt|never|no one|nobody|whose|anyone|people who|almost|nearly|без|не|ни|нет|чуть|никогда|тех кто|у кого)(?!\p{L})(?! (?:only|just|только|верится|верю|могу поверить))(?: \p{L}+){0,2} ?$/u;
const CANT_BELIEVE = /(?:can'?t|cannot) believe|не верится|не могу поверить|не верю/u;
/** "I think I broke my toe" is not sure of it. */
const UNSURE = /(?<!\p{L})(?:maybe|either|probably|i think|think i|might|may have|could have|seems|looks like|как будто|будто|кажется|наверное|наверно|может|возможно|похоже|вдруг|думаю|решили что|думала|думал)(?!\p{L})/u;
/** "When I broke my arm": what was is only remembered here. */
const MEMORY = /(?<!\p{L})(?:when|after|before|since|until|once|if|whenever|every time|remember|used to|как(?:-| )?то|когда|после того как|с тех пор как|если|пока|помнишь|помню|раньше|каждый раз)(?!\p{L})(?:(?!(?:i|we|я|мы) (?:just|finally)).){0,40}$/u;
const TO_COME = /(?<!\p{L})(?:gonna|going to|will|\p{L}+'ll|soon|next|tomorrow|planning|plan to|supposed to|scheduled|due|moving|getting|starting|leaving|coming|arriv(?:e|ing)|start|move|завтра|послезавтра|скоро|будет|буду|будем|собира\p{L}+|планиру\p{L}+|переезжа\p{L}+|приезжа\p{L}+|уезжа\p{L}+|через)(?!\p{L})/u;

// who does it, in the words of whoever says it: "I" of a line of Rosa's is Rosa
const I_WORDS = new Set("i i'm im i've ive we we're we've my our я мы мой моя мое мои мою моего моей моем наш наша наше наши нашу нашего нашей".split(' '));
/** «Хочу к вам в мае»: the verb says who. */
const I_VERBS = /^(?:хо(?:чу|тим)|собира(?:юсь|емся)|планиру(?:ю|ем)|буд(?:у|ем)|смо(?:гу|жем)|при(?:еду|едем|лечу|летим|летаю|летаем|езжаю|езжаем)|еду|едем|лечу|летим|верн(?:усь|емся)|уезжа(?:ю|ем)|улета(?:ю|ем)|боле(?:ю|ем)|леж(?:у|им)|жив(?:у|ем)|работа(?:ю|ем)|плачу|рыдаю|реву)$/u;
const YOU_WORDS = new Set("you u you're ur your ты вы твой твоя твое твои твою ваш ваша".split(' '));
const THEY_WORDS = new Set("he she they hes shes theyre he's she's they're his her their someone somebody everyone everybody who он она они кто кто-то его ее их".split(' '));
/** Not the one who does it, but the one it is done to, when nobody else is named: «меня уволили», «у нас ковид». */
const TO_ME = new Set('мне меня нам нас мной нами me us'.split(' '));
const TO_YOU = new Set('тебе тебя вам вас'.split(' '));
const TO_THEM = new Set('ему ей им него нее них him them'.split(' '));
/** What may stand before "moved in" when I leave out that it's me. */
const FILLS = /^(?:(?:so|and|but|ok|okay|omg|lol|well|got|was|have|had|been|am|just|finally|officially|also|today|yesterday|actually|then|again|hey|oh|update|и|а|ну|все|уже|вчера|сегодня|наконец(?:-то)?|кстати|ура|только|что|сами|потом|снова|опять)(?: |$))*$/u;
/** Somebody named in a line; `asked` is whom the question is about. */
type Named = { from: number; to: number; asked: boolean };
/** `own`: nobody is named, so it is whoever says it. */
type Doer = 'own' | 'i' | 'you' | 'they' | 'thing' | Named;

/** The first names of people I write with, in all their cases, with whether that form is the first one. */
const FIRSTS = new WeakMap<LeadLife['people'], Map<string, boolean>>();
function firstsOf(people: LeadLife['people']): Map<string, boolean> {
  let its = FIRSTS.get(people);
  if (!its) {
    FIRSTS.set(people, (its = new Map()));
    for (const { name, group } of people) if (!group) { const first = low(firstOf(name)); if (first.length > 2) (ru.isCyrillic(first) ? cases(first) : [first, `${first}'s`]).forEach((form, i) => its!.set(low(form), i === 0 || its!.get(low(form)) === true)); }
  }
  return its;
}
const ROLE = /^(?:(?:son|daughter|kids?|child|children|husband|wife|friend|boss|neighbou?r|teacher|cousin|niece|nephew|aunt|uncle|grandson|granddaughter|coworker|roommate|landlord)(?:'s)?|сын(?:а|у|ом|овья)?|доч(?:ь|ери|ерью|ка|ки|ке|ку|кой)|муж(?:а|у|ем)?|жен(?:а|ы|е|у|ой)|дет(?:и|ей|ям|ьми)|реб[её]н(?:ок|ка|ку|ком)|друг(?:а|у|ом)?|друзья|подруг(?:а|и|е|у|ой)|начальни(?:к|ца)\p{L}*|сосед(?:ка|ки|а|у|ом|и)?|учительниц\p{L}+|учитель|двоюродн\p{L}+|племян\p{L}+|т[её]т(?:я|и|е|ю|ей|ка|ку)|дяд(?:я|и|е|ю|ей|ька)|внук(?:а|у|ом|и)?|внучк\p{L}+|свекр\p{L}+|т[её]щ[аиуе]|коллег(?:а|и|е|у|ой))$/u;
const isName = (word: string) => /^\p{Lu}[\p{Ll}'-]+$/u.test(word) && word.length > 2;
/** Who is named at a place of a line, if anybody. */
function namedAt(part: Part, tokens: string[], i: number, asked: Asked): Named | null {
  const { others, subj, life } = asked;
  const word = tokens[i].replace(/'s$/u, '');
  const from = i > 0 && /^(?:my|our|мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3})$/u.test(tokens[i - 1]) ? i - 1 : i;
  if (others.some((who) => namesThem(who, word)) || (subj.length > 0 && hasAll(subj.slice(-1), word, asked))) return { from, to: i, asked: true };
  if (I_WORDS.has(word) || YOU_WORDS.has(word) || THEY_WORDS.has(word)) return null;
  // "On Monday Theo came": a capital inside a sentence
  if (kinOf(word) !== null || ROLE.test(word) || (firstsOf(life.people).has(word) && !myPlaces(life).has(word)) || (i > 0 && isName(part.raw[i] ?? '') && !A_TIME.test(word) && !isName(part.raw[i - 1]) && !/^(?:in|at|on|near|в|во|на|из|до)$/u.test(tokens[i - 1]))) return { from, to: i, asked: false };
  return null;
}
const A_TIME = w(`${MONTH}|${DAYS_EN.join('|')}|covid|christmas|easter|thanksgiving|iphone|english|turkish`);
const NOUN = /^(?:прилет|приезд|переезд|операци|свадьб|инфаркт|инсульт|развод|помолвк)/u;
/** Who does what a piece of a line tells. */
function doer(part: Part, at: number, end: number, asked: Asked, act: Act | null): Doer {
  const tokens = part.text.split(' ');
  const from = part.text.slice(0, at).split(' ').filter(Boolean).length;
  const to = from + part.text.slice(at, end).split(' ').filter(Boolean).length;
  const russian = ru.isCyrillic(part.text);
  const own = (i: number): Doer | null => {
    const word = tokens[i];
    return I_WORDS.has(word) || I_VERBS.test(word) ? 'i' : YOU_WORDS.has(word) ? 'you' : THEY_WORDS.has(word) ? 'they' : namedAt(part, tokens, i, asked);
  };
  const other = (i: number): Doer | null => (TO_ME.has(tokens[i]) ? 'i' : TO_YOU.has(tokens[i]) ? 'you' : TO_THEM.has(tokens[i]) ? 'they' : null);
  // "she said yes", «у Глаши ковид»: in the words that tell it
  for (let i = from; i < to; i++) { const one = own(i) ?? (russian ? other(i) : null); if (one) return one; }
  let less: Doer | null = null;
  // «мы летали туда, нашли врача, и операция»: whose it was isn't told by a word so far away
  for (let i = from - 1; i >= Math.max(0, from - (act?.to ? 5 : 13)); i--) {
    const one = own(i);
    if (one && typeof one === 'object') {
      // "the shop of Rosa's", «тёте купила»: a name in another case than the first is not the one who does it
      const aside = russian ? firstsOf(asked.life.people).get(tokens[i]) === false || (firstsOf(asked.life.people).get(tokens[i]) === undefined && /[уеыиюйм]$/u.test(tokens[i])) : /'s$/u.test(tokens[i]) || /^(?:with|for|to|at|from|of|about|and)$/u.test(tokens[one.from - 1] ?? '');
      if (!aside) return one;
      less ??= one;
      i = one.from;
    } else if (one) return one;
    else less ??= other(i);
  }
  // «приехала мама», «сломал Егор ногу», and after a noun in the case of "whose": «операция мамы»
  if (russian) for (let i = to; i < Math.min(tokens.length, to + 3); i++) { const one = own(i); if (one === 'they' || one === 'i' || (one && typeof one === 'object' && (NOUN.test(tokens[to - 1]) || !/[уеыиюйм]$/u.test(tokens[i])))) return one; }
  if (less) return less;
  // "broke his arm"
  if (act?.of && tokens.slice(from, to + 3).some((word) => /^(?:his|her|their|его|ее|их)$/u.test(word))) return 'they';
  if (FILLS.test(tokens.slice(0, from).join(' '))) return 'own';
  // "Uncle Bo had a heart attack": a name at the beginning, that other lines have as one
  const [first] = tokens;
  if (from > 0 && isName(part.raw[0] ?? '') && !A_TIME.test(first) && nameOnly(first, asked.life)) return { from: 0, to: 0, asked: false };
  // so long a piece without anybody in it says nothing of who
  return act?.of && from < 9 ? 'own' : 'thing';
}

/** The piece of a line with what was said right before it, where "she" is somebody named. */
function nearby({ whole, text }: Part): string {
  if (whole.length < 200) return whole;
  const at = low(whole).indexOf(text.split(' ').slice(0, 2).join(' '));
  return at < 0 ? text : whole.slice(Math.max(0, at - 160), at + text.length);
}
const HERE = w('here|your|you|airport|тут|здесь|к (?:тебе|вам)|тво\\p{L}+|аэропорт\\p{L}*|встреча\\p{L}+');
const HE = w('he|his|him|он|его|ему');
const SHE = w('she|her|она|ее|ей');
/** "He is in the hospital" isn't Mom. */
const otherSex = ({ kin }: Who, text: string): boolean => !!kin && (/^(?:mom|sister|grandma|aunt|wife|daughter|niece)$/u.test(kin) ? HE.test(text) && !SHE.test(text) : /^(?:dad|brother|grandpa|uncle|husband|son|nephew)$/u.test(kin) && SHE.test(text) && !HE.test(text));
const WE = w('we|us|our|мы|нас|нам|наш(?!л|[её]л)\\p{L}*');
const CLOSE = new WeakMap<Marks, Set<string>>();
/** The names in my chats of those whose mom is my mom too, or my grandma: my sister, my parents. */
function closeOnes({ life, marks }: Asked): Set<string> {
  let its = CLOSE.get(marks);
  if (!its) CLOSE.set(marks, (its = new Set(['mom', 'dad', 'sister', 'brother', 'grandma', 'grandpa', 'aunt', 'uncle', 'cousin', 'son', 'daughter'].flatMap((kin) => whosIn([kin], life, marks)).map(({ name }) => name).filter((name): name is string => !!name))));
  return its;
}
const YOUR = w('your|ur|тво\\p{L}+|ваш\\p{L}*');
const sameFirst = (who: Who, name: string | null) => name !== null && (name === who.name || (!who.name && !!who.first && low(firstOf(name)) === low(who.first)));
/** Whether a piece of a line tells it of whom the question asks: null when it can't be told. */
function ofThem(asked: Asked, act: Act | null, part: Part, at: number, end: number): boolean | null {
  const { others, both, subj } = asked;
  const { text, by, to, group, whole, entry } = part;
  const mine = by === null;
  const who_ = doer(part, at, end, asked, act);
  const does = who_ === 'own' ? 'i' : who_;
  const named = typeof does === 'object' ? does : null;
  // "mom fell" of a friend's is their mom, and of my sister's ours
  const theirKin = (who: Who) => !mine && !!who.kin && !who.of && !sameFirst(who, by) && !(who.name && low(text).includes(low(firstOf(who.name)))) && !closeOnes(asked).has(by);
  const isHim = (who: Who): boolean | null => {
    if (theirKin(who)) return null;
    if (named) return named.asked && namesThem(who, text) ? true : !!act?.to && namesThem(who, text);
    // "I got Mom a phone" is no news of what Mom got, and doesn't say that she got none
    if (does === 'i') return sameFirst(who, by) || (namesThem(who, text) ? (act?.to ? true : null) : who_ === 'own' && !!act?.to && whole.length < 120 && namesThem(who, whole));
    if (does === 'you') return mine && !group && sameFirst(who, to);
    // "he's in surgery" written to Mom is of somebody else
    if (does === 'they') return namesThem(who, nearby(part)) ? !otherSex(who, text) : mine && !group && sameFirst(who, to) ? false : null;
    return namesThem(who, text) ? true : null;
  };
  if (subj.length && !others.length) {
    const its = hasAll(subj, text, asked) || (does === 'they' && hasAll(subj, whole, asked));
    // "my twins" aren't the ones Rosa tells of
    if (asked.me && !mine && does !== 'you' && !YOUR.test(text)) return its ? false : null;
    if (named) return named.asked || (!asked.me && !!act?.to && its);
    if (does === 'i' && !mine && hasAll(subj, low(firstOf(by)), asked)) return true;
    return its ? does !== 'you' && (does !== 'i' || asked.me || !!act?.to) : null;
  }
  if (act?.guest) {
    // they come to me: I tell of them, or they say they are here
    const [who] = others;
    // and "landed" of theirs may be anywhere
    if (!mine) return !!who && sameFirst(who, by) && !group && does === 'i' && (!/^(?:land|прилет|долет)/u.test(text.slice(at, end)) || HERE.test(text));
    // "a parcel arrived from Rosa"
    if (does === 'thing' && !part.title && entry.kind !== 'calendar') return null;
    if (who) return isHim(who);
    return named !== null;
  }
  if (both || (act?.pair && others.length && asked.me)) {
    const [who] = others;
    if (entry.kind !== 'chat') return namesThem(who, whole) ? true : null;
    if (mine) return namesThem(who, text) || (sameFirst(who, to) && !group && (does === 'i' || does === 'you')) ? true : null;
    return sameFirst(who, by) && !group && (does === 'i' || does === 'you');
  }
  if (others.length) return others.map(isHim).reduce((all, one) => (all === false || one === false ? false : all === null || one === null ? null : true), true as boolean | null);
  // "we" of a group may be all of us
  // «прооперировали» in a long post may be of anybody
  if (mine && who_ === 'own' && act?.to && !part.title && whole.length > 200) return null;
  if (!mine) return group && does !== 'you' && WE.test(asked.q) ? null : !group && does === 'you';
  if (does === 'i') return true;
  // «справка об операции» in a long post is anybody's
  return does === 'thing' ? (entry.kind !== 'chat' && (part.title || entry.kind === 'calendar' || text.split(' ').length < 7) && !text.split(' ').some((_, i, all) => namedAt(part, all, i, asked)) ? true : null) : false;
}

/** Whether a piece of a line has what is asked for: the same word, or in the other language another word for it. */
function hasAll(things: Thing[], text: string, asked: Asked): boolean {
  if (!things.length) return true;
  const stems = stemsOf(text);
  const least = ru.isCyrillic(text) === asked.russian ? 0.8 : 0.5;
  return things.every((thing) => (thing.number ? new RegExp(`(?<!\\d)${thing.number}(?!\\d)`, 'u').test(text) : stems.some((stem) => alike(thing.stem, thing.root, thing.groups, stem) >= least)));
}

/** The lines that may tell of a kind of event, by the index, once for a life. */
const linesOfAct = inStepsBy(function* (life: LeadLife, act: Act): Generator<void, Entry[]> {
  const some = yield* linesByWord(life.found, (stem) => act.stems.test(stem));
  return yield* eachOf(some, 20, (entry) => (KINDS.has(entry.kind) && act.done.test(low(entry.text)) ? [entry] : []));
});

/** What a year had, told at its end: none of it is of that day. */
const RECAP = /итоги (?:этого |прошлого )?(?:года|\d{4})|итоги года|looked back on (?:19|20)\d\d|year in review|(?:my|this) year in|за этот год/iu;
/** "2023 goals: buy a red bike" tells of nothing done. */
const TO_BE = /^(?:(?:19|20)\d\d )?(?:my )?(?:(?:19|20)\d\d )?(?:goals?|resolutions?|to ?do|things to|ideas?|wish ?list|bucket list|questions|plans?|цели|планы?|список|спросить|вопросы|идеи|хочу|мечты)(?!\p{L})/iu;
const DONE_AT_ALL = /(?<!\p{L})(?:did|was|were|went|had|got|made|today|tonight|just|\p{L}{2,}ed|\p{L}{2,}(?:л|ла|ли|ло|лся|лась|лись)|сегодня|вчера|первый|первая|first)(?!\p{L})/u;
const IS_PAST = /(?:ed|л|ла|ли|ло|лся|лась|лись)$|(?:got|went|came|broke|had|was|won|left|fell|sold|bought|found|lost)(?!\p{L})/u;
/** The piece of a line that tells the event asked for, and the day it means. */
function telling(entry: Entry, asked: Asked, act: Act | null): Telling | null {
  const { things } = asked;
  for (const part of partsOf(entry)) {
    if (part.asks || (act?.needs && !act.needs.test(low(part.whole)))) continue;
    const said = act ? act.done.exec(part.text) : null;
    if (act ? !said : !hasAll(things, part.text, asked) || (entry.kind === 'chat' && !DONE_AT_ALL.test(part.text))) continue;
    const [at, end] = said ? [said.index, said.index + said[0].length] : [0, part.text.length];
    const before = part.text.slice(0, at);
    // "We rented an apartment on Elm Street: … signed on Monday": the title says what it was, and the rest what was done
    const under = !!act && things.length > 0 && !part.title && hasAll(things, titleOf(entry), asked);
    if (act && things.length && !under && !hasAll(things, part.text, asked) && !(!act.of && (part.title || part.whole.length < 200) && hasAll(things, part.whole, asked))) continue;
    if (act?.of && !under && !rightBy(things, part, at, end, asked, act)) continue;
    if (act?.titled && !part.title && entry.kind !== 'calendar') continue;
    if ((NOT_SO.test(before) && !CANT_BELIEVE.test(before)) || (said ? NOT_DONE.test(before) || NOT_DONE.test(said[0]) : NOT_DONE.test(part.text) || NOT_SO.test(part.text.split(' ').slice(0, 6).join(' ')))) continue;
    if (UNSURE.test(before) || (!said && UNSURE.test(part.text))) continue;
    if (ofThem(asked, act, part, at, end) !== true) continue;
    const soon = !IS_PAST.test(said?.[0] ?? '') && entry.kind !== 'calendar' && TO_COME.test(part.text);
    // a note is of the day it is kept under
    const told = entry.kind === 'calendar' || titleOf(entry) ? null : dayTold(part.text, entry.day, soon);
    // "when I broke my arm", "we're moving soon" and no day with it
    if ((soon || MEMORY.test(before)) && !told) continue;
    // «и я ушла через пару месяцев» is a story, counted from some other day
    if (!soon && told && IN_SOME.test(told.said)) continue;
    if (entry.day > asked.life.today && entry.kind !== 'calendar') continue;
    if (told && told.day.length < 10 && !soon && entry.day.startsWith(told.day)) return { part, day: entry.day, told: null, soon: false };
    return { part, day: told?.day ?? entry.day, told: told && !told.same ? told : null, soon };
  }
  return null;
}
const IN_BETWEEN = /(?<!\p{L})(?:for|from|in|at|to|of|with|on|by|into|about|and|для|от|из|в|во|на|с|со|у|к|про|о|об|и|а|но|за|под|до|после)(?!\p{L})/u;
/** "My phone was stolen", "the bike I sold"; and not "he was out of work, lost". */
const PASSIVE = new Set('was were is are got get gets getting been being has have had just finally officially all also i we'.split(' '));
/** Whether what it is done to stands right by the word that tells it: "bought a phone" and not "bought a case for the phone". */
function rightBy(things: Thing[], part: Part, at: number, end: number, asked: Asked, act: Act): boolean {
  const tokens = part.text.split(' ');
  const from = part.text.slice(0, at).split(' ').filter(Boolean).length;
  const to = from + part.text.slice(at, end).split(' ').filter(Boolean).length;
  const of = things.filter((thing) => !asked.subj.includes(thing));
  const cyrillic = ru.isCyrillic(part.text);
  // «купили Глаше телефон», "bought a phone for Rosa": it isn't mine then
  const another = (word: string, i: number) => TO_THEM.has(word) || TO_YOU.has(word) || namedAt(part, tokens, i, asked)?.asked === false;
  const right = (i: number): boolean => {
    const [a, b] = i < from ? [i + 1, from] : [to, i];
    const between = tokens.slice(a, b);
    if (i < from ? (!cyrillic && !between.every((word) => PASSIVE.has(word))) || (cyrillic && IN_BETWEEN.test(tokens[i - 1] ?? '') && !act.into) : false) return false;
    if (IN_BETWEEN.test(between.join(' ').replace(act.into ? /^(?:в|во|на|to|into|in|at)(?!\p{L})/u : /^$/u, ''))) return false;
    return !between.some((word, k) => another(word, a + k)) && !(/^(?:for|для)$/u.test(tokens[i + 1] ?? '') && [2, 3].some((k) => tokens[i + k] !== undefined && another(tokens[i + k], i + k)));
  };
  return (of.length ? of : things).some((thing) => tokens.some((word, i) => i >= from - 4 && i < to + 4 && hasAll([thing], word, asked) && right(i)));
}
/** Every line that tells the event asked for, the oldest first. */
function tellings(asked: Asked, act: Act | null = asked.act): Telling[] {
  const { things, life, hidden, then } = asked;
  let lines: Entry[];
  if (things.length) {
    const at = linesOfThings(things, life.found).map((some) => new Set([...some].filter(([, how]) => how >= 0.5).map(([entry]) => entry)));
    const [least, ...others] = at.sort((a, b) => a.size - b.size);
    lines = [...least].filter((entry) => others.every((some) => some.has(entry)) && KINDS.has(entry.kind));
  } else lines = act && !act.of ? linesOfAct(life, act) : [];
  if (lines.length > 4000) return [];
  const out: Telling[] = [];
  for (const entry of lines) {
    if (entry.day.length < (act?.id === 'learn' ? 4 : 7) || entry.text.length > 6000) continue; // a childhood is remembered by the year
    const its = telling(entry, asked, act);
    if (its && !(RECAP.test(entry.text) && !its.told) && !(entry.kind !== 'chat' && TO_BE.test(entry.text)) && !(act?.id === 'hospital' && !things.length && anotherIn(entry.text)) && !hidden(entry) && (!then || then(its.day))) out.push(its);
  }
  return out.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.part.entry.day < b.part.entry.day ? -1 : 1));
}

const middle = (day: string) => dayNumber(day.length === 10 ? day : day.length === 7 ? `${day}-15` : `${day}-07-01`);
/** One event for all the lines that tell it. */
function events(lines: Telling[], apart: number): Telling[][] {
  const out: Telling[][] = [];
  for (const line of lines) {
    const last = out[out.length - 1];
    if (last && middle(line.day) - middle(last[last.length - 1].day) <= apart) last.push(line); else out.push([line]);
  }
  return out;
}
/** The line of an event that says it best: with a day, in my own words, and the first that said it. */
function best(event: Telling[]): Telling {
  const worth = ({ part, day, soon }: Telling) => (day.length === 10 ? 2 : 0) + (soon ? -2 : 0) + (part.title ? 1.5 : part.entry.kind !== 'chat' ? 1.2 : part.by !== null ? 0.8 : 1) - (!part.title && part.whole.length > 400 ? 0.5 : 0);
  return [...event].sort((a, b) => worth(b) - worth(a) || (a.day < b.day ? -1 : 1))[0];
}

// ---------- what is said ----------

const LINES = 18;
/** The words around the piece that tells it, where the whole is long. */
function piece(part: Part, most = LINES): string {
  const all = part.whole.trim().split(/\s+/u);
  if (all.length <= most) return part.whole.trim();
  const first = part.text.split(' ').slice(0, 3);
  const plain = all.map((word) => low(word).replace(/[^\p{L}\p{N}']+/gu, ''));
  const at = Math.max(0, plain.findIndex((word, i) => word === first[0] && (first.length < 2 || plain.slice(i + 1, i + 4).includes(first[1]))));
  const until = Math.min(all.length, at + most);
  return `${at > 0 ? '…' : ''}${all.slice(at, until).join(' ')}${until < all.length ? '…' : ''}`;
}
/** A line as a sentence, with the piece that tells it in it, and the day it means when that is another one. */
function sentence({ part, told }: Telling, russian: boolean): string {
  const { entry, by, to, group } = part;
  let say = phrase(entry, russian);
  if (part.whole.trim().split(/\s+/u).length > (entry.kind === 'chat' ? 10 : LINES)) {
    const said = quoted(piece(part), russian);
    const day = dateOf(entry.day, russian);
    const where = group ? toldOf(entry)?.group : by === null ? to : null;
    say = russian ? `${day}, ${by ?? 'мои слова'}${where ? ` (${where})` : ''}: ${said}` : `${entry.day.length === 10 ? 'On' : 'In'} ${day} ${by ?? 'I'} wrote${where ? ` ${group ? 'in' : 'to'} ${where}` : ''}: ${said}`;
  }
  if (!told) return say;
  return `${say.replace(/[.\s]+$/u, '')}${/[”»]$/u.test(say) && !russian ? ' ' : '. '}${russian ? 'Это' : 'That is'} ${dayWords(told.day, russian)}.`;
}
/** "Mar 18, 2023 (“Theo broke his arm”)", for a list of events. */
const inList = (event: Telling[], russian: boolean): string => { const its = best(event); return `${dateOf(its.day, russian)} (${quoted(piece(its.part, 12), russian)})`; };

const TIMES_EN = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times', 'ten times'];
const timesSaid = (n: number, russian: boolean) => (russian ? `${n} ${ru.plural(n, 'раз', 'раза', 'раз')}` : TIMES_EN[n] ?? `${n} times`);
const cap = (text: string) => text.replace(/^\p{L}/u, (letter) => letter.toUpperCase());

function answer(say: string, used: Telling[], more: Telling[] = [], from?: Extract<Reply, { kind: 'answer' }>['from']): FromLines {
  const lines = [...new Set(used.map(({ part }) => part.entry))];
  const rest = [...new Set(more.map(({ part }) => part.entry))].filter((entry) => !lines.includes(entry)).slice(0, 12);
  return { reply: { kind: 'answer', sure: true, from: from ?? (lines[0] ? fromOf(lines[0]) : 'counted'), say, lines: lines.slice(0, 3), rest: [...lines.slice(3), ...rest] }, uses: lines };
}

const FROM_A_LINE = new Set(['chats', 'note', 'mine', 'post', 'diary', 'calendar']);
/** Whether what was found may give way: a rule that counted or knew it for certain keeps its word. */
function open(found: Reply, op: Op): boolean {
  if (found.kind === 'unknown') return true;
  if (found.kind !== 'answer') return false;
  const quoting = FROM_A_LINE.has(found.from);
  return op === 'when' || op === 'last' || op === 'first' || op === 'who' ? quoting && !found.sure : quoting || op === 'long';
}

/** What was written down as it happened, a note, a post, the calendar, tells an event once; a chat tells it many times over, and much
 * that only sounds like it. So where there is any of the first, only that is counted. */
const written = (lines: Telling[]): Telling[] => { const own = lines.filter(({ part }) => part.title || part.entry.kind === 'calendar'); const some = own.length ? own : lines.filter(({ part }) => part.entry.kind !== 'chat'); return some.length ? some : lines; };

function counted({ russian }: Asked, all: Telling[][]): FromLines | null {
  const n = all.length;
  const used = all.map(best);
  const said = `${russian ? 'Как минимум' : 'At least'} ${timesSaid(n, russian)}`;
  if (n === 1) return answer(`${said}. ${sentence(used[0], russian)}`, used, all.flat());
  // so many in chats are more talk than events
  if (n > 5 && used.some(({ part }) => part.entry.kind === 'chat')) return null;
  if (n <= 5) { const list = all.map((event) => inList(event, russian)); return answer(`${said}: ${list.slice(0, -1).join(', ')} ${russian ? 'и' : 'and'} ${list[n - 1]}.`, used, all.flat(), 'counted'); }
  return answer(russian ? `${said}: первый здесь ${inList(all[0], true)}, последний ${inList(all[n - 1], true)}.` : `${said}: the first here on ${inList(all[0], false)}, the last on ${inList(all[n - 1], false)}.`, [used[0], used[n - 1]], all.flat(), 'counted');
}

/** How long it was: from the event to what ended it, or until today when it goes on. */
function lasted(asked: Asked, all: Telling[][], found: Reply): FromLines | null {
  const { act, russian, life, q } = asked;
  const goesOn = /(?<!\p{L})(?:have|has|am|is|are|уже|живем|живу|вместе|работаю|хожу)(?!\p{L})/u.test(q) && !/(?<!\p{L})(?:did|was|were|had|длил\p{L}+|был\p{L}*|прожил\p{L}*|жил[аи]?|проработал\p{L}*|пробыл\p{L}*)(?!\p{L})/u.test(q);
  const titled = all.filter((event) => event.some(({ part }) => part.title || part.entry.kind === 'calendar'));
  const begun = act?.once ? titled[0] ?? all[0] : all[all.length - 1];
  const from = best(begun);
  if (from.day.length !== 10) return null;
  // the rules before this one count from the first line there is about it: only an earlier one knows better
  if (found.kind === 'answer' && !FROM_A_LINE.has(found.from) && !found.lines.some(({ day }) => from.day < day) && !(act && from.part.title && found.lines.length && !(found.lines[0].kind === 'LinkedIn' || telling(found.lines[0], asked, act)))) return null;
  const end = act?.till ? tellings(asked, ACT.get(act.till)!).find(({ day }) => day.length === 10 && day > from.day && day <= life.today) : undefined;
  if (goesOn) return answer(`${cap(howLong(from.day, life.today, null, russian))}. ${sentence(from, russian)}`, [from], begun);
  if (end) return answer(`${cap(howLong(from.day, end.day, null, russian))}. ${sentence(from, russian)} ${sentence(end, russian)}`, [from, end], begun);
  return null;
}

// ---------- what is still to come ----------

const AROUND = w('shower|shopping|fitting|planning|rehearsal|gift|dress|cake|invit\\p{L}*|подар\\p{L}+|репетици\\p{L}+|примерка|платье');
/** "Mom wants to come in May", "getting married yall. october 2027": a day to come that is only told in a message, and in the calendar. */
function ahead(asked: Asked): FromLines | null {
  const { act, things, life, russian, hidden, others } = asked;
  const { today } = life;
  if (!act && !things.length) return null;
  const since = addDays(today, -400);
  let lines: Entry[];
  if (things.length) {
    const at = linesOfThings(things, life.found).map((some) => new Set([...some].filter(([, how]) => how >= 0.5).map(([entry]) => entry)));
    const [least, ...more] = at.sort((a, b) => a.size - b.size);
    lines = [...least].filter((entry) => more.every((some) => some.has(entry)));
  } else lines = [false, true].flatMap((chats) => linesWith(life.found, [...wordsIn(life.found, chats)].filter((stem) => act!.stems.test(stem)), chats));
  const out: Telling[] = [];
  for (const entry of lines) {
    if (entry.day < since || !KINDS.has(entry.kind) || entry.day.length !== 10 || entry.text.length > 3000 || hidden(entry)) continue;
    const parts = partsOf(entry);
    for (const [i, part] of parts.entries()) {
      const said = act ? act.asks.exec(part.text) : null;
      if ((act && !said) || !hasAll(things, part.text, asked)) continue;
      if (entry.kind === 'calendar') {
        // "when is my wedding" isn't Bea's, and a baby shower isn't the baby
        if (entry.day >= today && others.every((who) => namesThem(who, part.text)) && !(asked.me && !others.length && part.text.split(' ').some((_, k, all) => namedAt(part, all, k, asked))) && (!AROUND.test(part.text) || AROUND.test(asked.q))) out.push({ part, day: entry.day, told: null, soon: true });
        break;
      }
      if (!act || entry.day > today || part.asks) continue;
      const [at, end] = said ? [said.index, said.index + said[0].length] : [0, part.text.length];
      if (NOT_SO.test(part.text.slice(0, at)) || UNSURE.test(part.text) || ofThem(asked, act, part, at, end) !== true) continue;
      const beside = parts[i + 1]?.by === part.by && !parts[i + 1].asks ? parts[i + 1].text : '';
      const told = dayTold(part.text, entry.day, true) ?? (beside.split(' ').length <= 4 ? dayTold(beside, entry.day, true) : null);
      if (told && !told.same && told.day >= today.slice(0, told.day.length)) { out.push({ part, day: told.day, told, soon: true }); break; }
    }
  }
  if (!out.length) return null;
  const planned = out.filter(({ part }) => part.entry.kind === 'calendar').sort((a, b) => (a.day < b.day ? -1 : 1))[0];
  // the last word on it is the one that holds
  const its = planned ?? out.sort((a, b) => (a.part.entry.day > b.part.entry.day ? -1 : 1))[0];
  const left = its.day.length === 10 ? howLong(today, its.day, asked.op === 'until' && dayNumber(its.day) - dayNumber(today) < 120 ? 'day' : null, russian) : its.day.length === 7 && its.day > today.slice(0, 7) ? howLong(today.slice(0, 7), its.day, null, russian) : '';
  const say = sentence(its, russian);
  if (asked.op === 'until') return left ? answer(`${cap(left)}${its.day.length === 7 ? (russian ? ' примерно' : ' or so') : ''}. ${say}`, [its], out) : null;
  return answer(say, [its], out);
}

// ---------- without a kind of its own ----------

const FOR_FIRST = w("(?:for )?(?:the |my )?(?:very )?first(?: ever)? time|first ever|my (?:very )?first|впервые|(?:в )?(?:самый )?первый раз|мо\\p{L}{1,2} перв\\p{L}+");
const FIRST_DAY = w('first|1st|start\\p{L}*|began|перв\\p{L}+|начал\\p{L}*');
/** "The first time I tried surfing", "when did we sign the lease": told in the question's own words, in the title of a note, in the calendar
 * or in a few words of mine. */
function plainly_(asked: Asked, found: Reply): FromLines | null {
  const { things, others, op, russian, life } = asked;
  if (!things.length || (things.length + others.length < 2 && op !== 'first') || op === 'times' || op === 'long' || op === 'who') return null;
  const all = tellings(asked, null).filter(({ day, part }) => day <= life.today && (part.entry.kind !== 'chat' || part.by === null));
  if (op === 'first') {
    const its = all.find(({ part }) => FOR_FIRST.test(part.text));
    if (its) return answer(sentence(its, russian), [its], all);
    // the first line there is of it may be of the tenth time
    const lines = linesTold(found, life);
    return found.kind === 'answer' && !found.sure && lines.length && !lines.some(({ text }) => FOR_FIRST.test(low(text)) || FIRST_DAY.test(low(text))) ? nothing(found, lines, russian) : null;
  }
  if (found.kind === 'answer' && found.lines.some((entry) => all.some(({ part }) => part.entry === entry))) return null;
  const some = events(all.filter(({ part }) => part.title || part.entry.kind === 'calendar' || (part.entry.kind !== 'chat' && part.whole.length < 90)), 7);
  if (!some.length || (some.length > 3 && op !== 'last')) return null;
  if (op === 'when' && some.length > 1) return answer(`${russian ? 'Здесь есть' : 'Here I have'} ${some.map((one) => inList(one, russian)).join(russian ? ' и ' : ' and ')}.`, some.map(best), all);
  const its = best(some[some.length - 1]);
  if (op === 'ago') return its.day.length === 10 ? agoSaid(its, asked, all) : null;
  return answer(sentence(its, russian), [its], all);
}

// ---------- my birthday, by what people write to me ----------

const GREETS = /(?<!\p{L})(?:happy (?:\p{L}+ ){0,3}(?:birthday|bday|b-day)|hbd|feliz cumple\p{L}*|с (?:твоим |наступающим )?(?:днем рождения|др|днюхой|днем рожденья))(?!\p{L})(?! to me)/u;
type Birth = { on: string; /** "04-12" */ greeted: Entry[]; year: number | null; by: Entry | null };
const BIRTHS = new WeakMap<Entry[], Birth | null>();
/** The day itself, and the ones beside it: it is evening here when it is that day already where they are. */
const near = (on: string, day: string): boolean => Math.abs(Date.parse(`2024-${on}`) - Date.parse(`2024-${day}`)) <= 864e5;
/** The day of the year on which people wish me a happy birthday, when it is plainly one day, and the year I was born when a greeting or a
 * line of mine from that day says how old I am: "Feliz cumpleaños, 25 years". */
function myBirth(life: LeadLife): Birth | null {
  let its = BIRTHS.get(life.found);
  if (its !== undefined) return its;
  const known = life.birthday?.('me') ?? null;
  const stems = [...wordsIn(life.found, true)].filter((stem) => /^(?:happi|birthda|bday|hbd|cumple|рожд|днюх|др$)/u.test(stem));
  const greeted = linesWith(life.found, stems, true).filter((entry) => { const told = toldOf(entry); return entry.day.length === 10 && !!told?.words && GREETS.test(low(told.words)) && (told.group === null || /спасиб|thank|love|❤|🥰|😘/iu.test(told.mine ?? '')); });
  const by = new Map<string, Entry[]>();
  for (const entry of greeted) by.set(entry.day.slice(5), [...(by.get(entry.day.slice(5)) ?? []), entry]);
  const worth = (lines: Entry[]) => new Set(lines.map((line) => `${line.day} ${toldOf(line)?.by}`)).size;
  const [first, second] = [...by].map(([on, lines]) => ({ on, lines, n: worth(lines) })).sort((a, b) => b.n - a.n);
  const on = known ?? (first && first.n > 1 && first.n >= 2 * (second?.n ?? 0) && (new Set(first.lines.map(({ day }) => day.slice(0, 4))).size > 1 || first.n > 2) ? first.on : null);
  its = null;
  if (on) {
    const years = new Map<number, Entry[]>();
    const that = life.found.filter((entry) => entry.day.length === 10 && entry.day.slice(5) === on && (OWN.has(entry.kind) || (by.get(on) ?? []).includes(entry)));
    for (const entry of that) {
      const said = low(entry.kind === 'chat' ? toldOf(entry)?.words ?? '' : entry.text);
      const n = /(?<![\d.,:])([1-9]\d) (?:years|лет|года?)(?!\p{L})|^([1-9]\d)[.!)]/u.exec(said);
      if (n) { const year = Number(entry.day.slice(0, 4)) - Number(n[1] ?? n[2]); years.set(year, [...(years.get(year) ?? []), entry]); }
    }
    const [year] = [...years].sort((a, b) => b[1].length - a[1].length);
    its = { on, greeted: [...greeted.filter(({ day }) => near(day.slice(5), on))], year: year && (years.size === 1 || year[1].length > 1) ? year[0] : null, by: year ? year[1][0] : null };
  }
  BIRTHS.set(life.found, its);
  return its;
}
const MY_DAY = w("my (?:own |next |last |\\p{L}*\\d+\\p{L}* )?(?:birthday|bday|b-day)|(?:мой|моего|моем|мое|свой|своего|мо[йе]м) (?:\\p{L}+ )?(?:день рождени\\p{L}+|дн\\p{L} рождени\\p{L}+|др)|(?:д(?:ень|ня) рождения|др) (?:у меня|мой)|у меня (?:день рождения|др)");
const MY_AGE = /^(?:and )?(?:how old (?:am i|will i be|will i turn|do i turn)|сколько мне (?:сейчас |уже )?(?:лет|будет|исполнится|стукнет))(?!\p{L})/u;
/** "What did I get from Theo for my birthday" asks for one thing of that day. */
const OTHER_OF_IT = /^(?:who|where|whose|which|why|how(?! (?:did i (?:celebrate|spend)|was my))|кто|где|куда|почему)(?!\p{L})|(?<!\p{L})(?:get|got|give|gave|given|gift|present|wear|eat|ate|подар\p{L}+|дарил\p{L}*|надела)(?!\p{L})/u;
const WISHED = /^(?:who(?: all)?|how many people|кто|сколько (?:людей|человек)) (?:\p{L}+ )?(?:wished|congratulated|texted|said|wrote|remembered|поздрав\p{L}+)(?!\p{L}).*(?:birthday|bday|рождени|др)|^кто меня поздрав\p{L}+/u;
const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
function ofMyBirthday(question: string, found: Reply, life: LeadLife, hidden: (entry: Entry) => boolean): FromLines | null {
  const q = asWords(question);
  const wished = WISHED.test(q);
  if (!wished && !MY_AGE.test(q) && !MY_DAY.test(q)) return null;
  if (!wished && found.kind !== 'unknown') return null;
  const birth = myBirth(life);
  if (!birth || (!wished && !MY_AGE.test(q) && life.birthday?.('me'))) return null;
  const russian = ru.isCyrillic(q);
  const { today } = life;
  const now = Number(today.slice(0, 4));
  const greeted = birth.greeted.filter((entry) => !hidden(entry));
  if (!greeted.length) return null;
  const [m, d] = [Number(birth.on.slice(0, 2)) - 1, Number(birth.on.slice(3))];
  const date = russian ? `${d} ${ru.OF_MONTHS[m]}` : `${MONTH_NAMES[m]} ${d}`;
  const last = greeted[greeted.length - 1];
  const make = (say: string, uses: Entry[], from: 'counted' | ReturnType<typeof fromOf> = 'counted'): FromLines => ({ reply: { kind: 'answer', sure: true, from, say, lines: uses.slice(0, 3), rest: uses.slice(3, 15) }, uses });
  const past = birth.on <= today.slice(5) ? now : now - 1;
  const said = /(?:19|20)\d\d/u.exec(q)?.[0];
  const turned = /(\d{1,2})(?:st|nd|rd|th|-?\p{L}{1,2})? ?(?:birthday|bday|день|лет)/u.exec(q)?.[1];
  const year = said ? Number(said) : turned && birth.year ? birth.year + Number(turned) : /last year|прошл\p{L}+ год/u.test(q) ? now - 1 : past;
  if (wished) {
    const those = greeted.filter(({ day }) => day.startsWith(String(year)));
    const names = [...new Set(those.map((entry) => toldOf(entry)?.by).filter((name): name is string => !!name))];
    if (!names.length) return null;
    const list = names.slice(0, 8);
    if (names.length > 8) return make(russian ? `Как минимум ${names.length} ${ru.plural(names.length, 'человек', 'человека', 'человек')} в сообщениях ${date} ${year} года, среди них ${ru.inWords(list)}.` : `At least ${names.length} people, in messages of ${date}, ${year}: ${list.join(', ')} and others.`, those);
    const all = russian ? ru.inWords(list) : list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0];
    return make(russian ? `В сообщениях ${date} ${year} года: ${all}.` : `In messages of ${date}, ${year}: ${all}${/^how many/u.test(q) ? `, so at least ${names.length}` : ''}.`, those);
  }
  if (MY_AGE.test(q)) {
    if (!birth.year || !birth.by) return null;
    const next = /will|будет|исполн|стукнет/u.test(q);
    const age = past - birth.year + (next ? 1 : 0);
    const by = phrase(birth.by, russian);
    if (/next year|следующ\p{L}+ год/u.test(q)) return make(russian ? `В ${now + 1} году ${date} исполнится ${now + 1 - birth.year}. ${by}` : `I turn ${now + 1 - birth.year} on ${date}, ${now + 1}. ${by}`, [birth.by]);
    return make(next ? (russian ? `${date} ${past + 1} года исполнится ${age}. ${by}` : `I turn ${age} on ${date}, ${past + 1}. ${by}`) : russian ? `Мне ${age}, ${date} ${past + 1} года исполнится ${age + 1}. ${by}` : `I am ${age} and turn ${age + 1} on ${date}, ${past + 1}. ${by}`, [birth.by]);
  }
  if (/^(?:when|whens|when's|what day|what date|когда|какого числа)/u.test(q) && !/ (?:did|was|were) /u.test(q)) return make(russian ? `Мой день рождения ${date}, если судить по поздравлениям. ${phrase(last, true)}` : `My birthday is ${date}, going by the greetings I get. ${phrase(last, false)}`, [last]);
  if (OTHER_OF_IT.test(q) || !/(?:did|was|were|happen\p{L}*|делал\p{L}*|был\p{L}*|прош\p{L}+|отмечал\p{L}*|праздновал\p{L}*)(?!\p{L})/u.test(q)) return null;
  const day = `${year}-${birth.on}`;
  const mine = life.found.filter((entry) => entry.day === day && !hidden(entry) && (entry.kind === 'calendar' || (OWN.has(entry.kind) && entry.kind !== 'comment')));
  // of the messages, the ones about it: what I answered to a greeting in more words than thanks, a gift, a cake
  const talk = life.found.filter((entry) => { const told = entry.day === day && entry.kind === 'chat' && !hidden(entry) ? toldOf(entry) : null; return !!told?.mine && told.mine.split(' ').length > 3 && (GREETS.test(low(told.words ?? '')) || /(?<!\p{L})(?:birthday|bday|gift|present|cake|party|dinner|подар\p{L}+|торт\p{L}*|рождени\p{L}+|праздн\p{L}+|отмеча\p{L}+)/iu.test(told.mine)); });
  const use = [...mine, ...talk].slice(0, 2);
  if (!use.length) return null;
  const begin = russian ? `Мой день рождения ${date}, если судить по поздравлениям.` : `My ${turned ? `${nth(Number(turned))} ` : ''}birthday was ${date}, ${year}, going by the greetings.`;
  return make(`${begin} ${use.map((entry) => phrase(entry, russian).replace(/([^.!?…”»])$/u, '$1.')).join(' ')}`, use, fromOf(use[0]));
}

// ---------- the next holiday, and the most watched ----------

const NEXT_HOLIDAY = /^(?:(?:so|and|а|и) )?(?:(?:what|when)(?:'?s| is)? (?:the |our |my )?(?:next|closest|nearest) (?:public |bank |big )?holiday|как(?:ой|ие) (?:у нас |там )?(?:следующ\p{L}+|ближайш\p{L}+) праздник\p{L}*|когда (?:у нас )?(?:следующий|ближайший) праздник)(?: coming up| is it| у нас)?$/u;
const weekday = (year: number, month: number, day: number, n: number): string => { const first = `${year}-${two(month)}-01`; const days = [0, 1, 2, 3, 4].map((week) => addDays(first, ((day - weekdayOf(first) + 7) % 7) + 7 * week)).filter((one) => one.slice(5, 7) === two(month)); return n < 0 ? days[days.length - 1] : days[n - 1]; };
function nextHoliday(q: string, today: string): FromLines | null {
  if (!NEXT_HOLIDAY.test(q)) return null;
  const russian = ru.isCyrillic(q);
  const of = (y: number): [string, string][] => (russian
    ? [[`${y}-01-01`, 'Новый год'], [`${y}-01-07`, 'Рождество'], [`${y}-02-23`, '23 февраля'], [`${y}-03-08`, '8 Марта'], [easter(y, true), 'Пасха'], [`${y}-05-01`, '1 Мая'], [`${y}-05-09`, 'День Победы']]
    : [[`${y}-01-01`, 'New Year’s Day'], [`${y}-02-14`, 'Valentine’s Day'], [easter(y), 'Easter'], [weekday(y, 5, 1, -1), 'Memorial Day'], [`${y}-07-04`, 'the Fourth of July'], [weekday(y, 9, 1, 1), 'Labor Day'], [`${y}-10-31`, 'Halloween'], [weekday(y, 11, 4, 4), 'Thanksgiving'], [`${y}-12-25`, 'Christmas']]);
  const y = Number(today.slice(0, 4));
  const [day, name] = [...of(y), ...of(y + 1)].filter(([one]) => one >= today).sort(([a], [b]) => (a < b ? -1 : 1))[0];
  const n = dayNumber(day) - dayNumber(today);
  const left = n === 0 ? (russian ? 'сегодня' : 'today') : n === 1 ? (russian ? 'завтра' : 'tomorrow') : russian ? `через ${n} ${ru.plural(n, 'день', 'дня', 'дней')}` : `in ${n} days`;
  return { reply: { kind: 'answer', sure: true, from: 'app', say: russian ? `${name}: ${dayWords(day, true)}, ${left}.` : `${cap(name)}: ${dayWords(day, false)}, ${left}.`, lines: [], rest: [] }, uses: [] };
}

/** "What do I watch on YouTube the most" is "what do I watch most on youtube" (watchmost.ts), and "what did I search for when my dad was in
 * the hospital" is what I searched for in that month (searched.ts). */
function asAnother(question: string, q: string, life: LeadLife, marks: Marks): FromLines | null {
  const most = /^what (do|did|have) i (watch|watched) (on (?:youtube|netflix|tv) )?(?:(?:in |during )?((?:19|20)\d\d|this year|last year) )?(?:the )?most(?: often)?( on (?:youtube|netflix|tv))?(?: in ((?:19|20)\d\d))?$/u.exec(q);
  const all = (reply: Reply | null): FromLines | null => (reply?.kind === 'answer' ? { reply: { ...reply, sure: true }, uses: [...reply.lines] } : null);
  if (most) return all(aboutWatchedMost(`what ${most[1]} i ${most[2]} most${most[3] ? ` ${most[3].trim()}` : most[5] ?? ''}${most[4] ?? most[6] ? ` in ${most[4] ?? most[6]}` : ''}`.replace(/ in (this|last)/u, ' $1'), life));
  const search = /^(what (?:did|was) i (?:search(?:ing)?(?: for)?|google|googling|look(?:ing)? up)|что я (?:искал\p{L}*|гуглил\p{L}*)) (?:back )?(when|когда) (.+)$/u.exec(q);
  if (!search) return null;
  const asked = take(`${search[2]} ${search[2] === 'when' && !/^(?:i|we) /u.test(search[3]) ? '' : ''}${search[3]}`, life, marks);
  if (!asked?.act) return null;
  const event = events(tellings(asked).filter(({ day }) => day.length === 10 && day <= life.today), asked.act.apart).pop();
  if (!event) return null;
  const its = best(event);
  const [year, month] = [its.day.slice(0, 4), Number(its.day.slice(5, 7)) - 1];
  const reply = aboutSearches(asked.russian ? `что я искала в ${low(ru.IN_MONTHS[month])} ${year}` : `what did i search for in ${MONTH_NAMES[month]} ${year}`, life, marks);
  return reply?.kind === 'answer' ? { reply: { ...reply, sure: true, say: `${sentence(its, asked.russian)} ${reply.say}`, lines: [its.part.entry, ...reply.lines].slice(0, 3) }, uses: [its.part.entry, ...reply.lines] } : null;
}

// ---------- the rules ----------

/** The line an answer quotes. The lines that come with it are only near. */
function linesTold(found: Reply, life: LeadLife): Entry[] {
  if (found.kind !== 'answer' || !FROM_A_LINE.has(found.from)) return [];
  const day = found.day ?? dayIn(found.say);
  const its = day ? life.found.find((entry) => entry.day === day && saidIn(found.say, { ...entry, text: entry.text.replace(/\s+/gu, ' ') })) : undefined;
  return its ? [its] : found.lines;
}
/** Nothing says it, and what was found stays below as near. */
const nothing = (found: Reply, lines: Entry[], russian: boolean): FromLines => ({ reply: { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [...new Set([...lines, ...(found.kind === 'answer' ? [...found.lines, ...found.rest] : [])])] }, uses: [] });
/** "I broke my wrist yesterday", found by another rule: the day it means is said with it. */
function withItsDay(asked: Asked, found: Reply): FromLines | null {
  if (!asked.act || !['when', 'first', 'last'].includes(asked.op)) return null;
  const [its] = linesTold(found, asked.life);
  const told = its && its.day.length === 10 ? telling(its, asked, asked.act) : null;
  return told?.told && told.day <= asked.life.today ? answer(sentence(told, asked.russian), [told]) : null;
}

const A_NUMBER = /(?<!\p{L})(?:\d+(?:st|nd|rd|th|-?\p{L}{1,2})|\d+ (?:times|раза?)|once|twice|two|three|four|five|six|seven|eight|nine|ten|dozen\p{L}*|раз|дважды|трижды|дв[ае]|три|четыре|пять|шесть|семь|восемь|девять|десять|перв\p{L}+|втор\p{L}+|трет\p{L}+|\p{L}+ый раз)(?!\p{L})/u;
/** A line that isn't about it is no answer: "when did I break my arm" and a line of Theo's arm, "when did we break up" and a line that has
 * nothing of it. What was found stays below as near. */
function notIt(asked: Asked, found: Reply): FromLines | null {
  const { act, russian, life } = asked;
  const lines = act && !act.titled ? linesTold(found, life) : [];
  if (found.kind !== 'answer' || !act || !lines.length) return null;
  // «когда gleb broke arm»: my question in the words of my other language, and its own rules were asked already
  if (russian && /^[a-z' ]+$/u.test(act.asks.exec(asked.q)?.[0] ?? '')) return null;
  // "how many times" and a line that has no number
  if (asked.op === 'times' && !found.sure && !lines.some(({ text }) => A_NUMBER.test(low(text)))) return nothing(found, lines, russian);
  let told = false;
  // a word spelled wrong stands in no line
  const known = asked.things.filter((_, i) => linesOfThings(asked.things, life.found)[i].size > 0);
  for (const entry of lines) {
    for (const part of partsOf(entry)) {
      const said = act.done.exec(part.text);
      if (!said) continue;
      told = true;
      const before = part.text.slice(0, said.index);
      if (act.place && !hasAll(asked.things, part.text, asked)) continue;
      if (act.of && (act.full || !found.sure) && known.length && !hasAll(known, titleOf(entry), asked) && !rightBy(known, part, said.index, said.index + said[0].length, asked, act)) continue;
      if (part.asks || NOT_DONE.test(`${before}${said[0]}`) || (NOT_SO.test(before) && !CANT_BELIEVE.test(before))) continue;
      if (ofThem(asked, act, part, said.index, said.index + said[0].length) !== false) return null;
    }
  }
  // what is sure stays, unless the question has nothing but the event and the line has nothing of it
  if (!told && ((lines.some(({ kind }) => kind === 'calendar') && (asked.things.length > 0 || !act.full)) || (!act.full && (found.sure ? found.from !== 'chats' || asked.things.length > 0 : asked.things.length > 0 && lines.some((entry) => titleOf(entry) && hasAll(asked.things, titleOf(entry), asked)))))) return null;
  return nothing(found, lines, russian);
}

/** "When does Theo fly back" isn't told by a line of a day that is over. */
const TOMORROW = w('tomorrow|tonight|next|завтра|послезавтра|следующ\\p{L}+|ближайш\\p{L}+');
function tooLate({ q, act, life, russian }: Asked, found: Reply): FromLines | null {
  if ((!act && !TOMORROW.test(q)) || found.kind !== 'answer' || (found.sure && found.from !== 'trips')) return null;
  const lines = found.from === 'trips' ? found.lines : linesTold(found, life);
  // a trip told without its line, and all the years in it are over
  const years = found.from === 'trips' && !lines.length ? found.say.match(/(?:19|20)\d\d/gu) ?? [] : [];
  if (years.length && years.every((year) => year < life.today.slice(0, 4))) return nothing(found, [], russian);
  if (!lines.length || lines.some(({ day, text }) => day >= life.today || (dayTold(low(text), day, true)?.day ?? '') >= life.today.slice(0, 7))) return null;
  // "I'm gonna retire at 60" has no day, and is still what there is about it
  if (act?.once && lines.some((entry) => partsOf(entry).some(({ text }) => act.asks.test(text) && TO_COME.test(text) && !dayTold(text, entry.day, true)))) return null;
  return nothing(found, lines, russian);
}

const TALKED = w('text(?:ed)?|wr(?:ite|ote)(?: to)?|messag\\p{L}+|chat(?:ted)?(?: with)?|talk(?:ed)?(?: to| with)?|sp(?:eak|oke)(?: to| with)?|hear(?:d)? from|переписыва\\p{L}+|(?:на)?писал\\p{L}*|списыва\\p{L}+|общал\\p{L}+|разговарива\\p{L}+');
/** "When did we last text with Rosa": the last there is of our chat. */
function lastTalk({ q, op, others, life, hidden, russian, then }: Asked): FromLines | null {
  if (op !== 'last' || others.length !== 1 || !TALKED.test(q) || q.split(' ').length > 9 || /(?<!\p{L})(?:about|о|об|про)(?!\p{L})/u.test(q)) return null;
  // «с Глашей» may be Glasha in my chats; the one I write with most
  const { name = life.people.find((one) => !one.group && !!others[0].first && ru.sameName(firstOf(one.name), others[0].first))?.name } = others[0];
  if (!name) return null;
  // the last day of our chat is counted from all of it, and what they wrote and I never answered is no line of mine
  const about = then ? undefined : life.found.find(({ kind, text }) => kind === 'person' && text.startsWith(`${name}: `));
  const date = /last message (\p{L}{3})\p{L}* (\d{1,2}), (\d{4})/u.exec(about?.text ?? '');
  const day = date ? `${date[3]}-${two(monthOf(low(date[1])) + 1)}-${two(Number(date[2]))}` : '';
  const [last] = (life.talks?.(name) ?? []).filter(({ day: one }) => one <= life.today && (!then || then(one)));
  if (about && day > (last?.day ?? '')) return { reply: { kind: 'answer', sure: true, from: 'counted', say: russian ? `Последнее сообщение в нашей переписке: ${dateOf(day, true)}.` : `The last message between ${name} and me is from ${dateOf(day, false)}.`, lines: [about], rest: [] }, uses: [about] };
  if (!last) return null;
  const said = (mine: boolean) => last.lines.filter(({ by, text }) => (by === '') === mine && text).map(({ text }) => text).join(' ');
  const entry: Entry = { day: last.day, kind: 'chat', text: `${said(false) ? `${name}: “${said(false)}”` : ''}${said(false) && said(true) ? ' ' : ''}${said(true) ? (said(false) ? `Me: “${said(true)}”` : `Me to ${name}: “${said(true)}”`) : ''}` };
  if (hidden(entry)) return null;
  return { reply: { kind: 'answer', sure: true, from: 'chats', say: `${russian ? `Последнее в нашей переписке здесь: ${dateOf(entry.day, true)}.` : `The last of our chat here is from ${dateOf(entry.day, false)}.`} ${phrase(entry, russian)}`, lines: [], rest: [] }, uses: [entry] };
}
const LIVED = w('(?:did|have|has) (?:i|we) (?:been )?(?:live[d]?|living)|(?:я|мы) (?:\\p{L}+ )?(?:прожил|жил|жив)\\p{L}*|(?:прожил|жил|живу|живем)\\p{L}* (?:я|мы)');
/** «Сколько лет я прожила в Туле», by the months of my homes. */
function livedIn(q: string, op: Op | null, life: LeadLife): FromLines | null {
  if (op !== 'long' || !LIVED.test(q) || !life.homes) return null;
  const typed = new Set(q.split(' '));
  // a small town has no Russian name in the app: «в Орешкине» is in Oreshkino by its letters
  const place = [...new Set(life.homes.values())].find((one) => placeForms(one).some((form) => typed.has(form)) || (one.length > 4 && [...typed].some((word) => { const letters = ru.isCyrillic(word) ? ru.latin(word) : ''; return letters.slice(0, one.length - 1) === low(one).slice(0, -1) && letters.length < one.length + 3; })));
  if (!place) return null;
  const months = [...life.homes].filter(([, its]) => its === place).map(([month]) => month).sort();
  const runs: [string, string][] = [];
  for (const month of months) { const last = runs[runs.length - 1]; if (last && Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - Number(last[1].slice(0, 4)) * 12 - Number(last[1].slice(5)) === 1) last[1] = month; else runs.push([month, month]); }
  const russian = ru.isCyrillic(q);
  const of = (month: string) => (russian ? `${ru.OF_MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)} года` : dayWords(month, false));
  const ways = runs.map(([from, until]) => (russian ? `с ${of(from)} ${until >= life.today.slice(0, 7) ? 'и до сих пор' : `до ${of(until)}`}` : `${until >= life.today.slice(0, 7) ? 'since' : 'from'} ${of(from)}${until >= life.today.slice(0, 7) ? '' : ` to ${of(until)}`}`));
  const start = `${runs[0][0]}-01`;
  const n = Number(start.slice(0, 4)) * 12 + Number(start.slice(5, 7)) - 1 + months.length;
  const lines = life.found.filter(({ kind, text }) => kind === 'home' && text.includes(place));
  return { reply: { kind: 'answer', sure: true, from: 'counted', say: `${cap(howLong(start, `${Math.floor(n / 12)}-${two((n % 12) + 1)}-01`, null, russian))}${runs.length > 1 ? (russian ? ' в общей сложности' : ' in all') : ''}, ${ways.join(russian ? ' и ' : ' and ')}.`, lines: lines.slice(0, 3), rest: [] }, uses: lines };
}
const COMPANIES = new WeakMap<Entry[], Set<string>>();
/** «Сколько я проработала в кью-лаб» of a Q-Lab in LinkedIn: the name in its own letters, and then it is counted as in English. */
function workedAt(q: string, life: LeadLife, marks: Marks): FromLines | null {
  if (!ru.isCyrillic(q) || !LONG.test(q) || !/(?<!\p{L})\p{L}*работа\p{L}*(?!\p{L})/u.test(q)) return null;
  let names = COMPANIES.get(life.found);
  if (!names) COMPANIES.set(life.found, (names = new Set(life.found.filter(({ kind }) => kind === 'LinkedIn').flatMap(({ text }) => low(/ at (.+)$|^Left (.+)$|^([^:]+):/u.exec(text)?.slice(1).find(Boolean) ?? '').split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 2)))));
  const name = q.split(' ').find((word) => word.length > 2 && names!.has(ru.latin(word)));
  if (!name) return null;
  const reply = aboutHowLong(`сколько я работаю в ${ru.latin(name)}`, `сколько я работаю в ${ru.latin(name)}`, life, marks) ?? aboutHowLong(`сколько я проработала в ${ru.latin(name)}`, `сколько я проработала в ${ru.latin(name)}`, life, marks);
  return reply?.kind === 'answer' ? { reply: { ...reply, sure: true }, uses: reply.lines } : null;
}
/** "My first job": the first one LinkedIn has, or the last. */
const JOB_ASKED = /^(?:what|where|whats|что|где|как(?:ая|ое|ой|ую)|кем)(?!\p{L}).{0,24}(?<!\p{L})(first|last|перв\p{L}+|последн\p{L}+)(?!\p{L}).{0,20}(?<!\p{L})(?:job|work(?:ed)?|работ\p{L}+)$/u;
function jobAsked(q: string, found: Reply, life: LeadLife, hidden: (entry: Entry) => boolean): FromLines | null {
  const which = JOB_ASKED.exec(q);
  if (!which || (found.kind === 'answer' && !FROM_A_LINE.has(found.from))) return null;
  const begun = life.found.filter((entry) => entry.kind === 'LinkedIn' && /^Started as /u.test(entry.text) && !hidden(entry)).sort((a, b) => (a.day < b.day ? -1 : 1));
  const its = /^(?:first|перв)/u.test(which[1]) ? begun[0] : begun[begun.length - 1];
  if (!its) return null;
  return { reply: { kind: 'answer', sure: true, from: 'data', say: phrase(its, ru.isCyrillic(q)), lines: [its], rest: [] }, uses: [its] };
}
/** "What happened on my 41st birthday" and a note called "I turned 41": what else I wrote down that day tells more. */
function moreOfThatDay(q: string, found: Reply, life: LeadLife, hidden: (entry: Entry) => boolean): FromLines | null {
  const [its] = MY_DAY.test(q) && !OTHER_OF_IT.test(q) ? linesTold(found, life) : [];
  if (!its || !NOTES.has(its.kind) || !/^I turned \d+|^Мне исполнил/u.test(its.text)) return null;
  const more = life.found.filter((entry) => entry.day === its.day && entry !== its && NOTES.has(entry.kind) && !hidden(entry)).slice(0, 2);
  if (!more.length) return null;
  const russian = ru.isCyrillic(q);
  const use = [...more, its];
  return { reply: { kind: 'answer', sure: true, from: fromOf(use[0]), say: use.map((entry) => phrase(entry, russian).replace(/([^.!?…”»])$/u, '$1.')).join(' '), lines: use, rest: [] }, uses: use };
}
/** «Что я делала на день рождения в 2023» is of my own, though it doesn't say so. */
function myDay(q: string, found: Reply, life: LeadLife, marks: Marks): FromLines | null {
  if (found.kind === 'answer' && !FROM_A_LINE.has(found.from)) return null;
  const year = /^(?:что (?:я|мы) делал\p{L}*|как (?:я|мы) (?:провел\p{L}*|отметил\p{L}*|отмечал\p{L}*|праздновал\p{L}*)|what did (?:i|we) do) (?:на|в|on|for) (?:день рождения|др|the birthday|birthday) (?:(?:в|in) )?((?:19|20)\d\d)(?: году)?$/u.exec(q)?.[1];
  const reply = year ? aboutDay(ru.isCyrillic(q) ? `что я делала в мой день рождения в ${year}` : `what did i do on my birthday in ${year}`, life, marks) : null;
  return reply?.kind === 'answer' ? { reply, uses: reply.lines } : null;
}
/** "What did we watch on New Year's Eve" isn't told by how many shows that month had. */
function ofThatDay(question: string, q: string, found: Reply, life: LeadLife): FromLines | null {
  if (found.kind !== 'answer' || found.from !== 'counted' || !/^(?:in|за|в) (?:january|february|march|april|may|june|july|august|september|october|november|december|январ|феврал|март|апрел|ма[ейя]|июн|июл|август|сентябр|октябр|ноябр|декабр)/iu.test(found.say) || !/^(?:what|which|что|как(?:ой|ие))(?!\p{L})/u.test(q)) return null;
  const days = dayAsked(question, life.today)?.groups.flat() ?? [];
  return days.length > 0 && days.length < 3 && days[0].length === 10 ? nothing(found, [], ru.isCyrillic(q)) : null;
}

const SAID_NOTHING = /^(?:Nothing here says so(?: outright)?\.|Здесь об этом ничего не сказано\.|Прямо об этом здесь не сказано\.)$/u;
/** Where nothing says so the nearest line is told, when it fits (holds.ts), and here it is held against the event too: "a short
 * break and then I call you up" doesn't tell when we broke up. */
function nearestHeld(question: string, asked: Asked, found: Reply): FromLines | null {
  if (found.kind !== 'unknown' || found.settled || !SAID_NOTHING.test(found.why)) return null;
  const pick = orNearest(question, found, asked.life, asked.marks, /outright|Прямо/u.test(found.why));
  return notIt(asked, pick) ?? (pick.kind === 'answer' ? { reply: pick, uses: linesTold(pick, asked.life) } : null);
}

/** The rules of this family. */
export function byWhenCount(question: string, found: Reply, life: LeadLife, marks: Marks): FromLines | null {
  const q = heardAs(question);
  // «когда меня взяли в школу»: a job, and nothing I got
  if (/(?<!\p{L})(?:меня взяли|взяли меня)(?!\p{L})/u.test(q)) return null;
  // «когда я снова увижу дедушку» is no question about a day that was
  if (/(?<!\p{L})(?:увижу|увидим|увидимся|увидишь)(?!\p{L})/u.test(q)) return null;
  const other = nextHoliday(q, life.today) ?? ofMyBirthday(question, found, life, keptOut(question, life, marks, new Set())) ?? (found.kind === 'unknown' || FROM_A_LINE.has(found.kind === 'answer' ? found.from : '') ? asAnother(question, q, life, marks) : null);
  if (other) return other;
  const hidden = keptOut(question, life, marks, new Set());
  const aside = found.kind === 'answer' && !FROM_A_LINE.has(found.from) ? null : workedAt(q, life, marks) ?? jobAsked(q, found, life, hidden) ?? moreOfThatDay(q, found, life, hidden) ?? myDay(q, found, life, marks);
  if (aside) return aside;
  const lived = found.kind === 'answer' && !FROM_A_LINE.has(found.from) ? null : livedIn(q, LONG.test(q) ? 'long' : null, life);
  if (lived) return lived;
  const asked = take(question, life, marks);
  if (!asked) return ofThatDay(question, q, found, life);
  // a trip is no answer to "when did I run a marathon"
  if (!asked.act && found.kind === 'answer' && found.from === 'trips' && !asked.toCome && asked.things.some((thing) => ![found.say, ...found.lines.map(({ text }) => text)].some((text) => hasAll([thing], low(text), asked)))) return nothing(found, found.lines, asked.russian);
  // "when did I meet the writer" and the day I finished a book by them
  const aBook = asked.act?.id === 'see' && found.kind === 'answer' && found.from === 'data';
  if (!aBook && !open(found, asked.op)) {
    if (asked.toCome) return tooLate(asked, found);
    if (asked.op === 'long') return null;
    const its = better(asked, found) ?? withItsDay(asked, found) ?? notIt(asked, found) ?? got(asked, found);
    return its?.reply.kind === 'unknown' ? told(asked, its.reply, false) ?? its : its;
  }
  return told(asked, found, aBook) ?? (asked.act && !asked.act.place ? nearestHeld(question, asked, found) : null);
}
/** "When did I get Biscuit" was told by "Biscuit, vet" in the calendar: a line that has the event goes before one that hasn't. */
function got(asked: Asked, found: Reply): FromLines | null {
  const { act, op, things, life, russian } = asked;
  const lines = linesTold(found, life);
  if (op !== 'when' || !act?.of || !act.full || !things.length || !lines.length || lines.some(({ text }) => act.done.test(low(text)))) return null;
  const its = told(asked, nothing(found, lines, russian).reply, false);
  return its?.reply.kind === 'answer' ? its : null;
}
const agoSaid = (its: Telling, { russian, life }: Asked, all: Telling[]): FromLines => answer(`${cap(howLong(its.day, life.today, null, russian))}${russian ? ' назад' : ' ago'}. ${sentence(its, russian)}`, [its], all);
/** What another rule found for certain gives way only to a line that knows better: the note called "We got married" to a joke about May
 * weddings, and for the last time a later line of mine. */
function better(asked: Asked, found: Reply): FromLines | null {
  const { act, op, russian, life } = asked;
  const [its] = linesTold(found, life);
  // "how long ago did I dye my hair" is counted from the last time, and it may be told in my other language
  const since = op === 'ago' && act && !act.once && !act.place && found.kind === 'answer' && found.from === 'counted' ? dayIn(found.say) : null;
  if (since) {
    const later = tellings(asked).filter(({ day, part }) => day.length === 10 && day > since && day <= life.today && part.entry.kind !== 'chat').pop();
    return later ? agoSaid(later, asked, [later]) : null;
  }
  if (!act || act.place || (act.of && !asked.things.length) || !its || (op !== 'last' && !(op === 'when' && act.once))) return null;
  const all = tellings(asked).filter(({ day, part }) => day <= life.today && part.entry.kind !== 'chat');
  if (op === 'last') { const last = all[all.length - 1]; return last && last.day.length === 10 && last.day > its.day ? answer(sentence(last, russian), [last], all) : null; }
  const titled = all.filter(({ part }) => part.title || part.entry.kind === 'calendar');
  return its.kind === 'chat' && titled.length && events(titled, act.apart).length === 1 ? answer(sentence(best(titled), russian), [best(titled)], all) : null;
}
/** What my lines tell of the event. */
function told(asked: Asked, found: Reply, aBook: boolean): FromLines | null {
  const { act, op, russian, life } = asked;
  if (asked.toCome) return ahead(asked) ?? tooLate(asked, found);
  const talk = lastTalk(asked);
  if (talk) return talk;
  if (!act || act.place || (act.of && !asked.things.length)) return plainly_(asked, found) ?? (act?.place && asked.things.length && op !== 'times' && op !== 'long' ? notIt(asked, found) : null);
  // the move from town to town is known by my homes, and a line of a new apartment isn't all of it
  if (act.id === 'move' && !asked.things.length && !asked.others.length && (life.homes?.size ?? 0) > 1) return notIt(asked, found);
  const past = tellings(asked).filter(({ day }) => day <= life.today);
  const all = events(op === 'times' || op === 'who' ? written(past) : past, act.apart);
  if (!all.length) return plainly_(asked, found) ?? (aBook ? nothing(found, [], russian) : notIt(asked, found));
  // where the chats tell of more of them than what I wrote down, neither is the number
  if (op === 'times') return (events(past, act.apart).length === all.length ? counted(asked, all) : null) ?? notIt(asked, found);
  if (op === 'long') return lasted(asked, all, found) ?? notIt(asked, found);
  if (op === 'who') {
    if (!act.guest || all.length > 5) return notIt(asked, found);
    const list = all.map((event) => inList(event, russian));
    return all.length === 1 ? answer(sentence(best(all[0]), russian), [best(all[0])], past) : answer(russian ? `Вот что здесь есть: ${list.join(', ')}.` : `This is what I have here: ${list.join(', ')}.`, all.map(best), past);
  }
  // once in a life, and told of more than two times: some of them are something else
  const titled = all.filter((event) => event.some(({ part }) => part.title || part.entry.kind === 'calendar'));
  const some = act.once && all.length > 1 && titled.length ? titled : all;
  if (act.once && op === 'when' && some.length > 2) return notIt(asked, found);
  const event = op === 'last' || (op !== 'first' && !act.once) ? some[some.length - 1] : some[0];
  const its = best(event);
  // it was more than once: each of them, where they are few
  if (op === 'when' && !act.once && all.length > 1 && all.length < 4) return answer(`${russian ? 'Здесь есть' : 'Here I have'} ${all.map((one) => inList(one, russian)).join(russian ? ' и ' : ' and ')}.`, all.map(best), past);
  if (op === 'ago') return its.day.length === 10 ? agoSaid(its, asked, event) : null;
  return answer(sentence(its, russian), [its], past);
}

/** The lines of every event that is asked of with nothing beside it, one event at a time (readahead.ts). */
export function* readEvents(life: LeadLife): Generator<void, void> {
  for (const act of ACTS) if (!act.of) yield* linesOfAct.ahead(life, act);
}
