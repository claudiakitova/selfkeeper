// One family of questions Ask has rules of its own for (families.ts): work, money and homes. A job, a pay, a rent, a debt and a home each
// begin, last and end, and are told in passing: "17 an hour, not bad" to my father, "look at your bank" from a friend, "ground floor, with a garden" on
// the day of a move. The question has none of these words. So the lines that tell of such a thing are found once for a life, in their order,
// and a question picks the one of its time: the newest for now, the last before it for a year, the one before for "before that".
//
// Every answer is such a line with its day. A line of somebody else's pay, rent or move is none of mine, and an old one isn't told as how it
// is now when a newer job or home is known. In English and Russian. Phone-only.

import { placeAsked } from './again.ts';
import { linesWith, monthNumber, timesIn, words as stemsOf, type Entry, type Marks } from './ask.ts';
import { alike, asWords, contentOf, isNamed, linesOfThings, ofAnother, thingsIn } from './closest.ts';
import { addDays, dayNumber } from './dates.ts';
import type { FromLines } from './families.ts';
import { jobsTold } from './jobwords.ts';
import { atOnce, eachOf, inSteps, linesByWord } from './insteps.ts';
import { clip, fromOf, OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { everyMatch } from './matches.ts';
import { firstOf, SERVICE } from './names.ts';
import { toldOf } from './nearest.ts';
import { low, nameOnly, namesThem, whosIn, type Who } from './relatives.ts';
import { full, howLong } from './since.ts';
import { stepsBack } from './wholeasked.ts';
import * as ru from './words.ts';

const S = '(?<!\\p{L})';
const E = '(?!\\p{L})';
const re = (body: string, flags = 'iu') => new RegExp(`${S}(?:${body})${E}`, flags);
const NO_ONE: Marks = { gone: new Map(), quiet: new Set(), care: new Set() };

// ---------- the lines ----------

/** A line with who says what in it. `own`: a note, a post or my calendar, all mine. */
type Line = { entry: Entry; day: string; mine: string; theirs: string; by: string | null; to: string | null; group: string | null; own: boolean };
const lineOf = (entry: Entry): Line | null => {
  const told = toldOf(entry);
  if (told) return { entry, day: entry.day, mine: told.mine, theirs: told.words, by: told.by, to: told.to, group: told.group, own: false };
  return OWN.has(entry.kind) || entry.kind === 'calendar' ? { entry, day: entry.day, mine: entry.text, theirs: '', by: null, to: null, group: null, own: true } : null;
};
const byDay = (a: Line, b: Line) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0);
/** The lines that have a word beginning so, by the index, the oldest first. */
function* linesOnSteps(life: LeadLife, starts: RegExp): Generator<void, readonly Line[]> {
  const had = ON.get(life.found) ?? new Map<string, Line[]>();
  ON.set(life.found, had);
  let its = had.get(starts.source);
  if (!its) {
    const some = yield* linesByWord(life.found, (stem) => starts.test(stem));
    its = (yield* eachOf(some, 100, (entry) => { const line = lineOf(entry); return line ? [line] : []; })).sort(byDay);
    had.set(starts.source, its);
  }
  return its;
}
const linesOn = (life: LeadLife, starts: RegExp): readonly Line[] => atOnce(linesOnSteps(life, starts));
const ON = new WeakMap<Entry[], Map<string, Line[]>>();
const chatOf = ({ group, by, to }: Line): string | null => group ?? by ?? to;
/** My lines with somebody, the group chats aside. */
const talkWith = (life: LeadLife, name: string): Line[] => linesWith(life.found, stemsOf(name), true).map(lineOf).filter((line): line is Line => !!line && !line.group && (line.by === name || line.to === name) && line.day <= life.today);
/** "2005" and "2005-06" as a day. */
const whole = (day: string): string => (day.length === 4 ? `${day}-01-01` : day.length === 7 ? `${day}-01` : day);
const daysFrom = (a: string, b: string): number => dayNumber(whole(b)) - dayNumber(whole(a));
/** A note of mine about somebody else: "Leo moved to Bonn". */
const notOfMe = (line: Line, life: LeadLife): boolean => line.own && (line.entry.kind === 'comment' || ofAnother(line.entry.text, life, NO_ONE));
/** "Leo signed for 3,500 a month": a sentence that begins with somebody else. */
const OF_NO_ONE = /^(?:\p{L}{1,2}|мне|меня|мой|моя|мое|мои|моей|моего|нам|нас|нами|наш(?!л|[её]л)\p{L}*|вам|вас|ты|там|тут|здесь|это|как|так|что|для|уже|мы|но|я|now|the|here|there|this|that|winter|spring|summer|fall|autumn|зим\p{L}+|весн\p{L}+|лет(?:а|о|ом)|осен\p{L}+|квартир\p{L}*|работ\p{L}+|дом\p{L}{0,2})$/u;
const tellsOfOther = (text: string, life: LeadLife): boolean => { const words = low(text).match(/\p{L}+/gu)?.slice(0, 4) ?? []; return !OF_ME.test(words[0] ?? '') && whosIn(words, life, NO_ONE).some((who) => isNamed(who) && !OF_NO_ONE.test(who.said)); };
const SENTENCE = /(?<=[.!?…])\s+|\n+/u;
const sentences = (text: string): string[] => text.split(SENTENCE).filter(Boolean);
/** Whether a text has a word of this stem, or one that means the same. */
const hasStem = (text: string, stem: string): boolean => stemsOf(text).some((one) => alike(stem, stem, [], one) >= 0.8);

// ---------- sums ----------

const NUM = '(?<![\\d.,:/#-])(?:\\d{1,3}(?:[ ,\\u00a0]\\d{3})+|\\d+(?:[.,]\\d{1,2})?)(?![\\d:/%]|[.,]\\d|-\\d|\\s?%)';
const THOUSANDS = '\\s?(?:k|grand|к|тыс(?:яч\\p{L}*)?|тыщ\\p{L}*|штук\\p{L}*|million|mil|млн|миллион\\p{L}*)(?!\\p{L})(?!\\s(?:race|run|steps|followers|шагов))';
const BEFORE = '[$€£₽₾₺]\\s?';
const AFTER = '\\s?(?:[$€£₽₾₺]|(?:usd|eur|gbp|dollars?|bucks|euros?|pounds|quid|pesos|руб\\p{L}*|р|лари|лар|лир\\p{L}*|долл\\p{L}*|бакс\\p{L}*|евро|тенге|грн|гривен|гривн\\p{L}*|tl)(?!\\p{L}))';
/** "forty dollars", «двести тысяч рублей». */
const IN_WORDS = `${S}(?:(?:a|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|grand|half|двадцать|тридцать|сорок|пятьдесят|шестьдесят|семьдесят|восемьдесят|девяносто|сто|двести|триста|четыреста|пятьсот|шестьсот|семьсот|восемьсот|девятьсот|полторы|полтора|две|два|три|четыре|пять|шесть|семь|восемь|девять|десять|пятнадцать|тысяч[аиу]?)[ -]){1,5}(?:dollars|bucks|euros|pounds|quid|grand|рубл\\p{L}+|евро|долларов|баксов|лари|лир)${E}`;
/** A sum that says it is one: "$27", "31 grand", «70 лари», «15 (пятнадцать) рублей». */
const MONEY = `(?:${BEFORE}${NUM}(?:${THOUSANDS})?|${NUM}(?:${THOUSANDS})?(?: \\(\\p{L}[^)\\n]{2,40}\\))?${AFTER}|${NUM}${THOUSANDS}|${IN_WORDS})`;
const NO_YEAR = '(?!(?:19|20)\\d\\d(?!\\d))';
/** Any number that may be one: no year, no hour, no count of days or people. */
const SUM = `(?:${MONEY}|${NO_YEAR}${NUM}(?!\\s?(?:am|pm|th|st|nd|rd|years?|yrs?|days?|weeks?|months?|hours?|hrs?|min\\p{L}*|times?|people|miles?|km|lbs?|kg|floor|лет|год\\p{L}*|дн\\p{L}+|день|недел\\p{L}+|месяц\\p{L}*|час\\p{L}*|мин\\p{L}*|раз|человек|км|кг|этаж\\p{L}*)(?!\\p{L})))`;
const HAS_MONEY = new RegExp(MONEY, 'iu');
const HAS_SUM = new RegExp(SUM, 'iu');
const BIG = new RegExp(`${NO_YEAR}${NUM}`, 'giu');
/** Looked for before any pattern of a sum, for it costs little. */
const MAY_SUM = /\d|dollar|buck|euro|pound|quid|grand|рубл|доллар|бакс|евро|лари|лир/iu;
/** Three digits at least: "saved 3000", and not "saved 2 seats". */
const bigIn = (text: string): boolean => [...text.matchAll(BIG)].some(([one]) => one.replace(/\D/gu, '').length > 2);

/** Wanted, planned or asked, and not so. */
const WISHED = re("want(?:ed)?|wanna|wish|hope|should|would|could|if|goal|ask(?:ed|ing)? for|worth|dream|i'd(?! (?:earn|make|be making))|how much|хочу|хотел\\p{L}*|хотелось|надо|нужно|бы|если|цель|сколько|мечта\\p{L}*|попрос\\p{L}+");
/** Of somebody else: "he makes 30 an hour", «ему платят 100 тысяч». */
const OTHERS = re("(?:he|she|they|his|her|their)(?:'s|'re|s)? (?:now |only |still )?(?:mak\\p{L}+|earn\\p{L}*|gets?|got|paid|pays?|pay|rent|salary|wage|raise|sav\\p{L}+|rais\\p{L}+)|\\p{L}+['’]s (?:new )?(?:salary|pay|wage|raise|rent)|(?:его|её|ее|их|ему|ей|им|у него|у неё|у нее|у них) (?:\\p{L}+ ){0,2}(?:зарплат\\p{L}*|плат\\p{L}+|получа\\p{L}+|аренд\\p{L}*|зарабат\\p{L}+)|(?:он|она|они) (?:\\p{L}+ ){0,2}(?:получа\\p{L}+|зарабат\\p{L}+|снима\\p{L}+|плат\\p{L}+|накоп\\p{L}+)");
const OF_ME = re("i|i'm|im|me|my|we|our|us|я|мне|меня|мой|моя|мо[ёе]|мою|моей|мы|нам|нас|наш(?!л|[её]л)\\p{L}*");
const OF_YOU = re("you|your|you're|ur|u|ты|тебе|тебя|тво\\p{L}+|вы|вам|вас|ваш\\p{L}*");

// ---------- how it is told ----------

/** The words around what a line is told for: a long note is cut to its first ones, and the sum may stand in its last. */
function near(text: string, piece: string, most: number): string {
  const parts = text.trim().split(/\s+/u);
  const start = text.indexOf(piece);
  if (parts.length <= most || start < 0) return text;
  const at = text.slice(0, start).trim().split(/\s+/u).filter(Boolean).length;
  const long = piece.trim().split(/\s+/u).length;
  if (at + long <= most) return text;
  let from = Math.max(0, Math.min(at + long + 4, parts.length) - most);
  for (let i = from; i <= at; i++) if (i > 0 && /[.!?:]$/u.test(parts[i - 1])) { from = i; break; }
  const until = Math.min(parts.length, from + most);
  return `${from > 0 ? '…' : ''}${parts.slice(from, until).join(' ')}${until < parts.length ? '…' : ''}`;
}
/** What an answer quotes, without its day and who wrote it. */
const quoteIn = (say: string): string => say.replace(/^[^“«:]{0,60}?: ?|^[^“«]{0,90}?(?=[“«])/u, '');
/** A line as a sentence, with the words it is told for in it. */
function quoted(line: Line, russian: boolean, piece?: string): string {
  const { entry, mine, theirs } = line;
  if (!piece) return phrase(entry, russian);
  if (line.own) return phrase({ ...entry, text: near(entry.text, piece, 18) }, russian);
  const cut = (text: string) => (text.includes(piece) ? near(text, piece, mine && theirs ? 10 : 18) : clip(text, 10));
  const text = mine && theirs ? entry.text.replace(`: “${theirs}” Me: “${mine}”`, () => `: “${cut(theirs)}” Me: “${cut(mine)}”`) : entry.text.replace(`“${theirs || mine}”`, () => `“${cut(theirs || mine)}”`);
  return phrase({ ...entry, text }, russian);
}
const stop = (text: string) => (/[.!?…]$/u.test(text) ? text : `${text}.`);
const cap = (text: string) => text.replace(/^\p{L}/u, (letter) => letter.toUpperCase());
const answer = (say: string, line: Entry, lines: Entry[]): FromLines => ({ reply: { kind: 'answer', say, from: fromOf(line), lines: lines.slice(0, 3), rest: [], sure: true }, uses: lines });
/** An answer by a line, with what is worked out before or after it. */
function by(line: Line, russian: boolean, { piece, before = '', after = '', also = [] }: { piece?: string; before?: string; after?: string; also?: (Entry | null | undefined)[] } = {}): FromLines {
  const said = quoted(line, russian, piece);
  return answer(`${before}${after ? `${stop(said)} ${after}` : said}`, line.entry, [...new Set([line.entry, ...also.filter((one): one is Entry => !!one)])].slice(0, 3));
}
const nothing = (russian: boolean, rest: (Entry | undefined)[] = []): FromLines => ({ reply: { kind: 'unknown', why: russian ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: rest.filter((one): one is Entry => !!one), sure: true }, uses: [] });

// ---------- the time a question names ----------

type Months = [first: number, last: number];
/** The months a question names, first and last, or null. */
function monthsAsked(question: string, today: string): Months | null {
  const { times, vague } = timesIn(question, today);
  return times.length && !vague ? [Math.min(...times.map(([, first]) => first)), Math.max(...times.map(([, , last]) => last))] : null;
}
const monthAt = (day: string) => monthNumber(whole(day));
/** The newest, or of those up to the time asked the one from it or not long before it. */
function atTime<T extends { line: Line }>(all: T[], months: Months | null, reach = 24): T | null {
  if (!months) return all[all.length - 1] ?? null;
  const last = all.findLast(({ line }) => monthAt(line.day) <= months[1]);
  return last && monthAt(last.line.day) >= months[0] - reach ? last : null;
}

// ---------- jobs ----------

/** A job with its days and the lines they are from. `list`: from LinkedIn or my list of jobs. */
type Work = { name: string; as: string | null; from: string; until: string | null; line: Entry; end: Entry | null; words: string[]; list: boolean };
const LISTED = /^(.+?): (.+), from (?:(\p{L}{3}) )?(\d{4})(?: to (?:(\p{L}{3}) )?(\d{4}))?$/u;
const STARTED = /^Started (?:as (.+?) )?at (.+)$/u;
const monthOf = (name: string | undefined, year: string | undefined): string | null => (year ? (name ? `${year}-${String('JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(name) / 3 + 1).padStart(2, '0')}` : year) : null);
const LAST_DAY = re('(?:last day (?:of work )?(?:at|in)|последний (?:рабочий )?день (?:работы )?(?:в|на)) (?:the |my |our )?(?<name>\\p{L}+(?: \\p{Lu}\\p{L}+)?)');
const TAKEN_ON = re('меня (?:\\p{L}+ )?(?:взяли|берут|приняли) (?:на работу )?(?:в|на)(?! (?:руки|кино|море|слабо|понт))|(?:берут|взяли|приняли) (?:меня )?на работу|устроил(?:ась|ся) (?:на работу )?(?:в|на)|i got hired (?:at|by)');
const NO_JOB = /^(?:school|class|college|university|vacation|camp|town|home|work|bed|hospital|country|school|школ\p{L}*|универ\p{L}*|институт\p{L}*|садик\p{L}*|мор\p{L}+|отпуск\p{L}*|год\p{L}*|работ\p{L}+|город\p{L}*|больниц\p{L}+|москв\p{L}+|этом|эт\p{L}+|мо\p{L}+|наш(?!л|[её]л)\p{L}+)$/iu;
const jobsOf = inSteps(function* (life: LeadLife): Generator<void, Work[]> {
  const out: Work[] = [];
  for (const line of life.found) {
    if (line.kind !== 'LinkedIn') continue;
    const listed = LISTED.exec(line.text);
    const began = STARTED.exec(line.text);
    if (listed) out.push({ name: listed[1], as: listed[2], from: monthOf(listed[3], listed[4]) as string, until: monthOf(listed[5], listed[6]), line, end: listed[6] ? line : null, words: stemsOf(`${listed[1]} ${listed[2]}`), list: true });
    else if (began) out.push({ name: began[2], as: began[1] ?? null, from: line.day, until: null, line, end: null, words: stemsOf(`${began[2]} ${began[1] ?? ''}`), list: true });
    else if (line.text.startsWith('Left ')) { const its = out.findLast(({ name, until }) => name === line.text.slice(5) && until === null); if (its) Object.assign(its, { until: line.day, end: line }); }
  }
  yield;
  if (!out.length) for (const { name, from, until, words } of jobsTold(life)) out.push({ name, as: null, from: from.day, until: until?.day ?? null, line: from, end: until, words: [...words], list: false });
  yield;
  if (!out.some(({ list }) => list)) for (const line of yield* linesOnSteps(life, /^(?:взял|берут|принял|устро|hired)/u)) {
    const told = line.day.length === 10 && line.day <= life.today && !line.group && line.mine.split(/\s+/u).length < 25 && !/\?\s*$/u.test(line.mine) ? TAKEN_ON.exec(line.mine) : null;
    if (told && !out.some(({ from }) => Math.abs(daysFrom(from, line.day)) < 60)) out.push({ name: told[0], as: null, from: line.day, until: null, line: line.entry, end: null, words: stemsOf(line.mine), list: false });
  }
  // "last day at the mill" of a job nothing here began
  yield;
  if (!out.some(({ list }) => list)) for (const line of yield* linesOnSteps(life, /^(?:last|последн)/u)) {
    const name = line.day.length === 10 && line.day <= life.today && !line.group && !notOfMe(line, life) ? LAST_DAY.exec(line.mine)?.groups?.name : undefined;
    if (name && !NO_JOB.test(name) && !out.some((job) => stemsOf(name).some((stem) => job.words.includes(stem)) || (job.until && Math.abs(daysFrom(job.until, line.day)) < 30))) out.push({ name, as: null, from: line.day, until: line.day, line: line.entry, end: line.entry, words: stemsOf(name), list: false });
  }
  return out.sort((a, b) => (a.from < b.from ? -1 : 1));
});
const SMALL = new Set(stemsOf('job work place company office boss last old new first current present still now working workplace работа работу место компания прежний старый новый первый сейчас'));
/** The job some words name: "the hotel", «гимназия». */
function jobNamed(words: string, jobs: Work[]): Work | null {
  const asked = stemsOf(words).filter((stem) => !SMALL.has(stem));
  if (!asked.length) return null;
  // «магазин Лэмп» on LinkedIn is "Lamp"
  const has = (all: string[]) => asked.every((stem) => all.some((one) => alike(stem, stem, [], one) >= 0.8 || (ru.isCyrillic(stem) && !ru.isCyrillic(one) && one.length > 2 && ru.latin(stem) === one)));
  return jobs.findLast(({ name }) => has(stemsOf(name))) ?? jobs.findLast((job) => has(job.words)) ?? null;
}
const NOW_JOB = /^(?:(?:my |this |the )?(?:(?:current|present|new) )?(?:job|work|one|place)|this|that|it|now|here|(?:эт\p{L}+|нынешн\p{L}+|нов\p{L}+|мо\p{L}+|тепереш\p{L}+)(?: работ\p{L}+| мест\p{L}+)?|сейчас|работы|работе)$/u;
/** A job as an answer says it: LinkedIn's in words, one of my own lines quoted. */
function workSaid(job: Work, russian: boolean): FromLines {
  const line = job.list ? null : lineOf(job.line);
  if (line) return by(line, russian, { after: job.until && job.end !== job.line ? (russian ? `Последний день: ${full(job.until, true)}.` : `The last day there was ${full(job.until, false)}.`) : '', also: [job.end] });
  const span = job.until ? (russian ? `${full(job.from, true)} – ${full(job.until, true)}` : `${full(job.from, false)} to ${full(job.until, false)}`) : russian ? `с ${full(job.from, true, true)}` : `since ${full(job.from, false)}`;
  return answer(`${job.name}${job.as ? `, ${job.as}` : ''}, ${span}.`, job.line, [...new Set([job.line, ...(job.end ? [job.end] : [])])]);
}

const BEFORE_JOB = /^(?:where|who|what|for whom) (?:did|was|were) i (?:last )?(?:do(?:ing)?(?: for (?:work|a living|money))?|work(?:ing)?(?: for| at)?|employed) (?:right |just )?(?<way>before|after) (?:i (?:got|started|joined|worked|began|had|went)(?: (?:at|for|to|in|with))? )?(?<at>.+)$|^(?:what|where) (?:was|is) my (?:job|work) (?<way2>before|after) (?<at2>.+)$|^(?:what|where|who) (?:was|is) my (?<old>last|previous|old|former|prior) (?:job|work|workplace|employer)(?: before (?<at3>.+))?$|^where did i (?<used>use to|used to) work$/u;
const BEFORE_JOB_RU = /^(?:где|кем|в какой компании) (?:я )?(?:раньше )?(?:работал[аи]?|трудил\p{L}+) (?:я )?(?<way>до|перед|после) (?<at>.+)$|^(?:где|кем) (?:я )?(?<used>раньше|прежде|до этого|перед этим) (?:я )?(?:работал[аи]?)$|^(?<way2>до|перед|после) (?<at4>.+?) (?:где|кем) (?:я )?работал[аи]?$|^(?:(?:где|какая|какой|кем) )?(?:был[ао]? )?(?:моя )?(?<old>прошл|предыдущ|прежн|стар)\p{L}+ (?:работа|место работы)(?: (?:где|какая|какой))?$/u;
/** "Where did I work before the hotel?": the job before it, or before the one I have now. */
function jobBefore(q: string, life: LeadLife, russian: boolean): FromLines | null {
  const said = (russian ? BEFORE_JOB_RU : BEFORE_JOB).exec(q)?.groups;
  if (!said) return null;
  const jobs = jobsOf(life).filter(({ from }) => from <= life.today);
  const last = jobs[jobs.length - 1];
  const at = said.at ?? said.at2 ?? said.at3 ?? said.at4;
  // the last one, when I have none now
  if (last && (!at || NOW_JOB.test(at)) && last.until && whole(last.until) < addDays(life.today, -20)) return workSaid(last, russian);
  if (jobs.length < 2) return null;
  const its = !at || NOW_JOB.test(at) ? last : jobNamed(at, jobs);
  if (!its) return null;
  const n = jobs.indexOf(its);
  const other = /^(?:after|после)$/u.test(said.way ?? said.way2 ?? '') ? jobs.slice(n + 1).find(({ name }) => name !== its.name) : jobs.slice(0, n).findLast(({ name }) => name !== its.name);
  return other ? workSaid(other, russian) : null;
}

const ARRIVED = re("(?:made it|moved|moving|got|back|here|live|living|settled) (?:here )?(?:in|to) (?<en>\\p{L}+(?: \\p{L}+)?)|(?:im|i'm|i am|we're) (?:already |finally )?in (?<en2>\\p{L}+(?: \\p{L}+)?)|(?:переехал\\p{L}*|приехал\\p{L}*|живу|живём|живем) (?:жить )?(?:в|на) (?<ru>\\p{L}+(?: \\p{L}+)?)");
const FIRST_JOB = /^(?:what|where) (?:was|is) my (?:very )?first (?:ever )?(?:real )?job (?:in|at) (?<town>.+)$|^where did i (?:first work|work first) in (?<town2>.+)$|^(?:(?:где|какая|какой) )?(?:был[ао]? )?(?:у меня )?(?:моя )?перв\p{L}+ (?:работа|место работы) (?:был[ао]? )?в (?<town3>.+)$|^где я (?:сначала|сперва) работал[аи]? в (?<town4>.+)$/u;
/** "My first job in Leeds": the first one that began while I lived there. */
function firstJobIn(q: string, life: LeadLife, russian: boolean): FromLines | null {
  const said = FIRST_JOB.exec(q)?.groups;
  const town = said && (said.town ?? said.town2 ?? said.town3 ?? said.town4);
  if (!town) return null;
  const place = placeAsked(cap(town));
  const stems = stemsOf(town);
  const isIt = (words: string) => place.is(cap(words)) || (stems.length > 0 && stems.every((stem) => stemsOf(words).includes(stem)));
  const came = linesOn(life, /^(?:mov|made|make|live|back|here|got|get|settl|переех|приех|жив)/u).filter(({ mine }) => { const found = ARRIVED.exec(mine)?.groups; const where = found && (found.en ?? found.en2 ?? found.ru); return !!where && (isIt(where) || isIt(where.split(' ')[0])); });
  const its = jobsOf(life).find(({ from, until, line }) => {
    const homes = [from, addDays(whole(from), 40)].map((day) => life.homes?.get(whole(day).slice(0, 7))).filter((home) => home !== undefined);
    if (homes.some((home) => isIt(home as string))) return true;
    return isIt(lineOf(line)?.mine ?? '') || came.some(({ day }) => daysFrom(day, from) >= -60 && day <= (until ?? life.today) && daysFrom(day, from) < 400);
  });
  return its ? workSaid(its, russian) : null;
}

const ASKS_FIRST_JOB = /^(?:(?:so )?(?:what|where|whats|what's|wheres|where's)(?: (?:is|was|were))? )?(?:the |my )?(?:very )?first (?:ever |real )?(?:job|workplace|place (?:that )?i(?: ever|'ve ever| have ever)? worked(?: at| in)?)(?: i (?:ever )?had)?(?: ever)?$|^where did i (?:first (?:ever )?work|work first|start my career)$|^(?:а )?(?:(?:где|кем|какая|какой|что) )?(?:был[ао]? )?(?:у меня )?(?:моя |мое )?(?:сам\p{L}+ )?перв\p{L}+ (?:работа|место работы)(?: была?)?$|^(?:где|кем) я (?:впервые|сначала|в первый раз) (?:работал[аи]?|устроил\p{L}+)$/u;
const MY_FIRST_JOB = re('my (?:very )?first (?:ever |real |proper )?job|first (?:real |ever )?job (?:of mine|i (?:ever )?had)|моя (?:сам\\p{L}+ )?первая (?:настоящая )?работа|моей первой работ\\p{L}+|мое первое место работы');
/** "What was my first job?": the line that says so, or the first one of those here. */
function firstJob(q: string, life: LeadLife, russian: boolean): FromLines | null {
  if (!ASKS_FIRST_JOB.test(q)) return null;
  const jobs = jobsOf(life);
  const said = linesOn(life, /^(?:first|перв)/u).filter((line) => line.mine && !line.group && line.day <= life.today && MY_FIRST_JOB.test(line.mine) && !/\?\s*$/u.test(line.mine) && !notOfMe(line, life));
  const line = said.find(({ day }) => jobs.some(({ from, until }) => day >= from.slice(0, day.length) && day <= (until ?? life.today))) ?? said[0];
  // "my first job was in a print shop", told years later; "my first job interview" tells of none
  if (line && !re('first job (?:interview|application|offer|fair)').test(line.mine)) return by(line, russian, { also: [line.own ? null : jobs[0]?.line] });
  const [first] = jobs;
  if (!first) return null;
  const its = workSaid(first, russian);
  return its.reply.kind === 'answer' ? { ...its, reply: { ...its.reply, say: `${russian ? 'Самая ранняя здесь: ' : 'The earliest one here: '}${its.reply.say}` } } : its;
}

const WHY_LEFT = /^(?:so )?(?:why|how come|what made me) (?:did )?i (?:end up )?(?:quit(?:ting)?|leave|left|leaving|resign\p{L}*|stop(?:ped)? working)(?: (?:at|from|working at|my job at|my job))*(?: (?<at>.+))?$|^why (?:was|did|got) i (?:get )?(?:fired|laid off|let go)(?: (?:from|by|at) (?<at2>.+))?$|^(?:а )?(?:почему|из за чего|отчего) (?:я )?(?:уволил\p{L}+|ушл?[аеё]л?|увольнял\p{L}+)(?: я)?(?: (?:из|с|со) (?<at3>.+))?$/u;
const FELT_LEFT = /^how did i feel (?:after|when|about) (?:i )?(?:quit(?:ting)?|left|leaving|resigning from|losing(?: my job at)?|getting (?:fired|laid off) (?:from|by)|being laid off (?:from|by)) (?<at>.+)$|^(?:что|как) я (?:почувствовал[аи]?|чувствовал[аи]?)(?: себя)? (?:после увольнения|когда (?:уволил\p{L}+|ушла|ушел)) (?:из|с|со) (?<at2>.+)$/u;
const LEAVES = re('quit(?:ting)?|left|leav(?:e|ing)|resign\\p{L}*|laid off|let (?:me )?go|got fired|fired me|last day|two weeks|notice|уволил\\p{L}*|увольн\\p{L}+|уш[её]л|ушла|ухожу|сократили|последний (?:рабочий )?день');
const AFTER_LEFT = re('(?:after|since|when|before|until|once) (?:i|we) (?:\\p{L}+ )?(?:left|quit|resigned)|(?:когда|после того как|с тех пор как) я (?:уволил\\p{L}*|ушла|ушел)');
const SURELY_LEFT = re('i (?:\\p{L}+ )?(?:quit|resigned)|i (?:was|got) (?:laid off|fired)|let me go|laid me off|(?:я )?(?:уволилась|уволился|увольняюсь)|меня (?:\\p{L}+ )?(?:сократили|уволили)|last day (?:at|of) work|последний рабочий день');
const OTHER_ONE = re('he|she|they|his|her|он|она|они|его|ее|её|их');
const REASON = re("i want(?:ed)? to|lets me|because|cause|the reason|reasons?|due to|sick of|tired of|burn(?:ed|t) out|couldn'?t|hated|(?:i was |so )bored|better (?:pay|offer|job|hours)|new (?:job|offer|place)|decided it|sanction\\p{L}*|no (?:growth|raise|future)|offered me|closing|shut(?:ting)? down|потому|из-за|из за|так как|причин\\p{L}*|решающ\\p{L}*|устал\\p{L}*|надоел\\p{L}*|выгор\\p{L}*|скучно|санкци\\p{L}*|нов\\p{L}+ работ\\p{L}*|закрыва\\p{L}+|сокращ\\p{L}+|переезжа\\p{L}+");
const FELT = re('happier|happy|relie(?:f|ved)|sad|scared|afraid|free|cried|crying|proud|terrified|empty|felt|счастлив\\p{L}*|рада?|страшно|грустно|легко|облегчени\\p{L}+|плакал\\p{L}*|свобод\\p{L}+|горжусь');
/** "Why did I leave the mill?": what I wrote around the last day there, with the reason in it. */
function whyILeft(q: string, life: LeadLife, found: Reply, russian: boolean): FromLines | null {
  const felt = FELT_LEFT.exec(q)?.groups;
  const why = felt ? undefined : WHY_LEFT.exec(q)?.groups;
  if (!felt && !why) return null;
  if (why && !(why.at ?? why.at2 ?? why.at3) && !/(?<!\p{L})(?:quit\p{L}*|resign\p{L}*|job|work|working|fired|laid|уволил\p{L}*|увольнял\p{L}*)(?!\p{L})/u.test(q)) return null; // "why did I leave?" may be about a party
  const at = (felt ? felt.at ?? felt.at2 : why?.at ?? why?.at2 ?? why?.at3)?.replace(/ (?:job|work|работы)$/u, '');
  const jobs = jobsOf(life);
  const job = at && !NOW_JOB.test(at) ? jobNamed(at, jobs) : jobs.findLast(({ until }) => until !== null) ?? null;
  const looks = felt ? FELT : REASON;
  const none = () => (found.kind === 'answer' && (at === undefined || !!job) && !looks.test(quoteIn(found.say)) ? nothing(russian, found.lines) : null);
  if (!job?.until) return none();
  const end = whole(job.until);
  const names = stemsOf(job.name).filter((stem) => stem.length > 2 && !SMALL.has(stem));
  const told = linesOn(life, /^(?:quit|left|leav|resign|laid|fire|notic|увол|увольн|ушл|уш[её]|ухо|сократ|последн)/u).flatMap((line) => {
    const gap = daysFrom(line.day, end);
    if (line.day.length !== 10 || gap > 130 || gap < -160 || line.group || line.entry.kind === 'calendar' || line.entry.kind === 'comment' || !looks.test(line.mine) || !LEAVES.test(line.mine)) return [];
    const about = names.some((stem) => hasStem(line.entry.text, stem));
    const all = sentences(line.mine);
    // the sentence that says I left, of me and of that job, and the reason in it or beside it
    const at = all.findIndex((one) => LEAVES.test(one) && !AFTER_LEFT.test(one) && (names.some((stem) => hasStem(one, stem)) || ((about || Math.abs(gap) < 45) && SURELY_LEFT.test(one) && !OTHER_ONE.test(one))));
    const piece = at < 0 ? undefined : [at, at + 1, at + 2, at - 1].map((i) => looks.exec(all[i] ?? '')?.[0]).find((one) => !!one);
    return piece && !tellsOfOther(all[at], life) && !notOfMe(line, life) ? [{ line, piece, worth: (about ? 2 : 0) + (/(?<!\p{L})(?:reason|because|потому|причин\p{L}*|из-за)(?!\p{L})/iu.test(line.mine) ? 1 : 0) }] : [];
  }).sort((a, b) => b.worth - a.worth || Math.abs(daysFrom(a.line.day, end)) - Math.abs(daysFrom(b.line.day, end)));
  const [first] = told;
  return first ? by(first.line, russian, { piece: first.piece, also: told.slice(1).map(({ line }) => line.entry) }) : none();
}

const WORD_N: Record<string, number> = Object.fromEntries('два:2 три:3 четыре:4 пять:5 шесть:6 семь:7 восемь:8 девять:9 десять:10 одиннадцать:11 двенадцать:12 тринадцать:13 четырнадцать:14 пятнадцать:15 шестнадцать:16 семнадцать:17 восемнадцать:18 девятнадцать:19 двадцать:20 тридцать:30 two:2 three:3 four:4 five:5 six:6 seven:7 eight:8 nine:9 ten:10 eleven:11 twelve:12 thirteen:13 fifteen:15 twenty:20'.split(' ').map((one) => { const [word, n] = one.split(':'); return [word, Number(n)]; }));
const WHEN_HIRED = /^(?:when|what (?:day|month|year)|in what year) did i (?:finally )?(?:get|land|score|find) (?:my |the |this |that |a )?(?:(?<what>[\p{L} ]+?) )?(?:job|position|gig)(?: (?:at|in|with|as) (?<at>.+))?$|^(?:когда|в каком году) (?:я )?(?:наш(?:ла|ел)|получил[аи]?|устроил(?:ась|ся) на) (?:я )?(?:эту |свою |мою |нынешнюю )?(?:(?<what2>\p{L}+) )?работу(?: (?<at2>.+))?$|^(?:когда|в каком году) (?:меня (?:взяли|приняли) (?:на работу )?|(?:я )?(?:устроил(?:ась|ся)|вышла на работу|вышел на работу|пошла работать|пошел работать) (?:работать |на работу )?)(?:в|на) (?<at3>.+)$/u;
const HIRED = re("(?:got|landed|have|start(?:ed)?) (?:my |the |a |an )?(?:\\p{L}+ ){0,2}(?:job|position|offer)|(?:i was|i got|got|i'm|im) hired|hired me|(?:меня )?(?:взяли|приняли|берут) (?:меня )?(?:на|в)(?! (?:руки|кино))|получил\\p{L}? (?:работу|оффер)|нашла работу|наш[её]л работу|устроил(?:ась|ся)");
/** "When did I land my dream job?": the day I told of it, or the day that job began. */
function whenHired(q: string, life: LeadLife, russian: boolean): FromLines | null {
  const said = WHEN_HIRED.exec(q)?.groups;
  if (!said) return null;
  const at = said.at ?? said.at2 ?? said.at3;
  const what = said.what ?? said.what2;
  const kind = stemsOf(what ?? '').filter((stem) => !SMALL.has(stem));
  const jobs = jobsOf(life).filter(({ from }) => from <= life.today);
  if (what && /(?<!\p{L})(?:first|перв\p{L}+)(?!\p{L})/u.test(what)) {
    // "my first office job" isn't the first job of all
    const of = what.split(' ').filter((word) => !/^(?:my|the|very|first|real|ever|proper|adult|перв\p{L}+|сво\p{L}+|мо\p{L}+|настоящ\p{L}+)$/u.test(word));
    const those = of.length ? jobs.filter(({ line }) => of.every((word) => stemsOf(word).some((stem) => hasStem(line.text, stem)))) : jobs;
    return at || !those.length ? null : workSaid(those[0], russian);
  }
  const job = at ? jobNamed(at, jobs) : kind.length ? jobNamed(what as string, jobs) : jobs[jobs.length - 1] ?? null;
  if (at && !job) return null;
  const told = linesOn(life, /^(?:job|offer|hire|posit|работ|взял|принял|берут|оффер|устро)/u).filter((line) => line.mine && !line.group && line.day.length === 10 && line.day <= life.today && HIRED.test(line.mine) && !/\?\s*$/u.test(line.mine)
    && (job ? Math.abs(daysFrom(line.day, job.from)) < 75 : kind.length > 0) && kind.every((stem) => hasStem(line.entry.text, stem)) && !tellsOfOther(line.mine, life) && !notOfMe(line, life));
  const its = told.find(({ own }) => own) ?? told[0];
  if (its && (kind.length > 0 || !job?.list)) return by(its, russian, { piece: HIRED.exec(its.mine)?.[0], also: [job?.line] });
  return job ? workSaid(job, russian) : null;
}
const YEARS = new RegExp(`(?<![\\p{L}\\d])(?<n>\\d{1,2}|${Object.keys(WORD_N).join('|')}) (?:good |long |whole |долгих |целых )?(?:years?|yrs?|лет|года?)${E}`, 'iu');
const AT_WORK = re("job|work\\p{L}*|office|badge|pin|promot\\p{L}+|supervisor|manager|boss|retir\\p{L}+|company|union|shift|(?:one|same) (?:place|school|company|job|office)|работ\\p{L}*|школ\\p{L}+|гимназ\\p{L}+|завод\\p{L}*|компани\\p{L}+|пенси\\p{L}+|(?:одн\\p{L}+|том же) месте|стаж\\p{L}*");
const COLLEAGUE = re('work|coworker|colleague|office|работ\\p{L}*|коллег\\p{L}*');
const HOW_LONG_WORKED = /^(?:how (?:long|many years)) (?:have i|did i|i have|i|was i|have i been) (?:been )?(?:work(?:ed|ing)?|employed|at my job)(?: (?:there|here))?(?: (?:at|for|in|with|as) (?<at>.+))?$|^(?:сколько|как долго) (?:лет |времени |месяцев )?(?:я |мы )?(?:уже |всего )?(?:про|от)?работ(?:ал[аи]?|аю)(?: я)?(?: (?:в|на|у) (?<at2>.+)| (?:там|здесь|тут))?$/u;
const WHEN_BEGAN = /^(?:when|what year|in what year) did i (?:start|begin|join)(?: work(?:ing)?)?(?: (?:at|for|with|in))? (?<at>.+)$/u;
/** "How long have I worked for the city?": from its first day, or from "20 years already, congratulations", counted on to today. */
function workedLong(q: string, life: LeadLife, russian: boolean): FromLines | null {
  const long = HOW_LONG_WORKED.exec(q)?.groups;
  const began = long ? undefined : WHEN_BEGAN.exec(q)?.groups;
  if (!long && !began) return null;
  const at = (long?.at ?? long?.at2 ?? began?.at ?? '').trim();
  // "how long have I been working" is more than the job I have now
  if (long && !at && /^how (?:long|many years) (?:have i|i have) been working$/u.test(q)) return null;
  const jobs = jobsOf(life);
  const its = !at || NOW_JOB.test(at) ? jobs[jobs.length - 1] ?? null : jobNamed(at, jobs);
  if (began && its) return null; // the day it began has its own rule
  const still = /^how (?:long|many years) (?:have i|i have)(?!\p{L})|(?:^|\s)(?:уже|работаю)(?:\s|$)/u.test(q);
  const asked = stemsOf(at).filter((stem) => !SMALL.has(stem));
  const told = its?.list ? [] : linesOn(life, /^(?:year|yr|one|same|school|work|job|pin|badg|supervis|retir|школ|гимназ|работ|одн|завод|компан|стаж)/u).flatMap((line) => {
    if (line.day > life.today || line.group || !YEARS.test(`${line.theirs} ${line.mine}`) || notOfMe(line, life)) return [];
    const from = YEARS.test(line.mine) && !re('ago|old|next|until|till|than|in|назад|с тех пор|через|чем').test(line.mine.slice(0, (YEARS.exec(line.mine)?.index ?? 0) + 40).slice(-60)) ? line.mine : line.theirs && YEARS.test(line.theirs) && !OF_ME.test(line.theirs) && !re('ago|old|next|назад|через').test(line.theirs) && (OF_YOU.test(line.theirs) || COLLEAGUE.test(line.by ?? '')) ? line.theirs : '';
    const found = YEARS.exec(from);
    const n = found ? Number(found.groups?.n) || WORD_N[low(found.groups?.n ?? '')] : 0;
    const about = asked.length > 0 && asked.some((stem) => hasStem(from, stem));
    return found && n && (about || AT_WORK.test(`${line.theirs} ${line.mine}`) || COLLEAGUE.test(line.by ?? '')) ? [{ line, n, piece: found[0], about }] : [];
  });
  if (its) {
    const end = its.until;
    // "eleven years at one mill", told on the last day, and as many as there were
    const sum = end ? told.find(({ line, n, about }) => Math.abs(daysFrom(line.day, end)) < (about ? 60 : 8) && (its.from === its.until || Math.abs(daysFrom(its.from, end) / 365.25 - n) < 1.2)) : undefined;
    if (sum) return by(sum.line, russian, { piece: sum.piece, also: [its.end, its.line] });
    const say = workSaid(its, russian);
    if (its.from.length === 4 || say.reply.kind !== 'answer') return say;
    return { ...say, reply: { ...say.reply, say: `${cap(howLong(whole(its.from), whole(its.until ?? life.today), null, russian))}. ${say.reply.say}` } };
  }
  const last = told[told.length - 1];
  // "when did I start painting" is no question about the years at the mill, unless the line has the word
  if (!last || (!still && !began) || (began && !NOW_JOB.test(at) && !last.about) || (jobs.length > 0 && at && !NOW_JOB.test(at))) return null;
  const yearOf = ({ line, n }: { line: Line; n: number }) => Number(line.day.slice(0, 4)) - n;
  const same = told.filter((one) => one !== last && Math.abs(yearOf(one) - yearOf(last)) < 2);
  if (told.length > 1 && !same.length) return null; // the counts don't agree
  const now = last.n + Math.floor(daysFrom(last.line.day, life.today) / 365.25);
  return by(last.line, russian, { piece: last.piece, after: began ? (russian ? `Значит, это началось около ${yearOf(last)} года.` : `So it began around ${yearOf(last)}.`) : russian ? `Значит, сейчас около ${now}.` : `So it is about ${now} years by now.`, also: same.reverse().map(({ line }) => line.entry) });
}

// ---------- what I earn ----------

const RATE = (unit: string) => new RegExp(`(?:${BEFORE})?${NUM}(?:${THOUSANDS})?(?:${AFTER})?\\s?(?:\\/\\s?|(?:an?|per|в|за) )(?:${unit})${E}(?! (?:or so )?ago)`, 'iu');
const HOURLY = RATE('h|hr|hour|час|смену');
const MONTHLY = RATE('month|mo|year|yr|week|месяц|мес|год|неделю');
const WAGE = 'salar(?:y|ies)|wages?|base pay|pay rate|raised?|зарплат\\p{L}*|оклад\\p{L}*';
const SALARY = new RegExp(`${S}(?:${WAGE}|offer)${E}[^.!?\\n]{0,45}?(?<sum>${MONEY})|${S}(?:${WAGE})${E}[^.!?\\n]{0,25}?(?<sum2>${NO_YEAR}\\d[\\d ,.]*\\d(?![\\d%]))|(?<sum3>${MONEY})[^.!?\\n]{0,30}?${S}(?:${WAGE}|offer|starting)${E}`, 'iu');
/** "I make 31 grand", «получаю 90 тысяч»: how it is, and not one sale or one good day ("I made $20"). */
const EARNS = new RegExp(`${S}(?:(?:i|we)(?:'m| am|m|'d|'ll| will| would)? (?:now |only |still |be )*(?:make|making|earn|earning)|(?:я |мы )?(?:получаю|зарабатываю|получал[аи]?|зарабатывал[аи]?)|(?:мне )?(?:платят|платили)(?: мне)?|pays? me) (?:about |around |like |где то |около |примерно |по )?(?<sum>${MONEY}|${NO_YEAR}\\d{3,}(?![\\d%]))`, 'iu');
const OF_JOB = re('salar\\p{L}+|wages?|raise|pay|paid|money|hourly|tips|jobs?|position|offer|shift|работ\\p{L}*|ваканси\\p{L}*|зарплат\\p{L}*|плат\\p{L}+|оклад\\p{L}*|смен\\p{L}+');
/** A price for an hour of something, a guess, or what others get. */
const NOT_PAY = re('rent|lease|apartment|tuition|insurance|subscription|mortgage|session|lessons?|class|expect\\p{L}*|minimum|average|range|between|up to|for (?:him|her|them|you)|аренд\\p{L}*|квартир\\p{L}*|подписк\\p{L}+|страховк\\p{L}+|алимент\\p{L}*|кредит\\p{L}*|ожида\\p{L}+|минимум|максимум|средн\\p{L}+|стоит|сто[ия]\\p{L}*|занят\\p{L}+|урок\\p{L}*|сеанс\\p{L}*|массаж\\p{L}*|сегодня|за день|today');
/** The sum of a pay in a text, as it stands there, and the sentence it stands in, or null. */
function payIn(text: string, day: string, talk = text): { piece: string; said: string } | null {
  let year = '';
  for (const said of text.split(/(?<=[!?…\n])\s*|(?<=\.)\s+/u)) {
    const before = year;
    const years = said.match(/(?<!\d)(?:19|20)\d\d(?!\d)/gu);
    year = years?.at(-1) ?? '';
    if (!/\d/u.test(said) || WISHED.test(said) || NOT_PAY.test(said)) continue;
    const found = EARNS.exec(said) ?? SALARY.exec(said);
    const piece = (OF_JOB.test(talk) ? HOURLY.exec(said)?.[0] : null) ?? found?.groups?.sum ?? found?.groups?.sum2 ?? found?.groups?.sum3 ?? (HAS_MONEY.test(said) && re('salar\\p{L}+|wages?|jobs?|position|зарплат\\p{L}*|работ\\p{L}*').test(said) ? MONTHLY.exec(said)?.[0] : null);
    if (!piece) continue;
    // "it is 1999, and I get 700", written ten years later
    const then = /(?<!\d)(?:19|20)\d\d(?!\d)/u.exec(said.slice(0, said.indexOf(piece)))?.[0] ?? before;
    if (!then || day.startsWith(then)) return { piece: piece.trim(), said };
  }
  return null;
}
type Paid = { line: Line; piece: string; /** whose it is, when it isn't mine */ of: string | null };
const TO_ME = re("(?:offer|give|pay|start|bump) (?:you|u)|(?:you|u) (?:earned|deserve)|your (?:new )?(?:salary|pay|raise|rate|offer)|approved|предлага\\p{L}+ (?:вам|тебе)|ваш\\p{L}* (?:оклад|зарплат)\\p{L}*");
const GLAD = re("yes|yeah|ok(?:ay)?|sure|great|thanks?|thank you|love|deal|да|спасибо|отлично|хорошо|согласн\\p{L}+|супер|ура");
/** Every line that tells a pay: mine by my own words or by an offer I took, and a friend's by theirs. */
const pays = inSteps(function* (life: LeadLife): Generator<void, Paid[]> { return yield* eachOf(yield* linesOnSteps(life, /^(?:hour|hr|salar|wage|pay|paid|rais|earn|mak|made|offer|posit|job|зарплат|оклад|получ|зараб|плат|час|смен|работ)/u), 10, (line): Paid[] => {
  if (!/\d/u.test(line.mine) && !/\d/u.test(line.theirs) || SERVICE.test(line.by ?? line.to ?? '')) return [];
  const theirs = line.theirs && !line.group && !OTHERS.test(line.theirs) ? payIn(line.theirs, line.day) : null;
  if (theirs && !TO_ME.test(line.theirs)) return OF_ME.test(theirs.said) && !OF_YOU.test(theirs.said) ? [{ line, piece: theirs.piece, of: line.by }] : [];
  if (theirs) return GLAD.test(line.mine) ? [{ line, piece: theirs.piece, of: null }] : [];
  const mine = line.mine && !/\?\s*$/u.test(line.mine) ? payIn(line.mine, line.day, `${line.theirs}. ${line.mine}`) : null;
  if (!mine || (notOfMe(line, life) && line.entry.kind !== 'calendar') || OTHERS.test(mine.said) || (OF_YOU.test(mine.said) && !OF_ME.test(mine.said))) return [];
  // "Leo got the job! Starts Monday, salary 2700": of whom the sentence before it tells
  const of = OF_ME.test(mine.said) ? !tellsOfOther(mine.said, life) : line.mine.split(/\s+/u).length < 20 && !tellsOfOther(line.mine, life);
  return of ? [{ line, piece: mine.piece, of: null }] : [];
}); });
/** "What did I make in 2023?" is about money, "What did I make for dinner?" isn't. */
const THEN = "(?=$| (?:an hour|per hour|hourly|a (?:month|year|week)|per (?:month|year|week)|now|currently|then|back then|before|in (?:my|the|\\d|january|february|march|april|may|june|july|august|september|october|november|december)|at|when|last (?:year|spring|summer|fall|winter)|this year|working|as an?)(?!\\p{L}))";
const ASKS_PAY = new RegExp(`^(?:how much (?:money )?(?:do|did|am|was|were|have) (?:i|we) (?:currently |now |actually )?(?:mak(?:e|ing)|made|earn(?:ed|ing)?|get(?:ting)?(?: paid|(?= (?:at|from) ))|be(?:ing)? paid)|how much (?:do|did) (?:they|the job|my job) pay(?: me)?|what (?:do|did) i (?:make|earn)|what (?:was|am) i (?:making|earning|paid))${THEN}|^(?:(?:what|how much)(?: is|'s|s| was| were)? )?my (?:\\p{L}+ )?(?:salary|pay|wages?|hourly rate|paycheck|income|earnings)(?!\\p{L})(?! (?:day|slip|stub))`, 'u');
const THEN_RU = "(?=$| (?:в|на|у|сейчас|теперь|тогда|раньше|до|после|когда|летом|зимой|весной|осенью|за (?:месяц|год|час|смену))(?!\\p{L}))";
const ASKS_PAY_RU = new RegExp(`^(?:а )?(?:сколько|скольки) (?:денег )?(?:я |мы |мне )?(?:сейчас |теперь |тогда )?(?:получа(?:ю|ем|л[аи]?)|зарабатыва(?:ю|ем|л[аи]?)|платят|платили)${THEN_RU}|^(?:а )?(?:какая|какой|какую|сколько) (?:у меня )?(?:был[аи]? )?(?:моя |мой |мою )?(?:сейчас |теперь )?(?:был[аи]? )?(?:перв\\p{L}+ |последн\\p{L}+ )?(?:зарплат|оклад|ставк|получк|доход)\\p{L}*|^(?:моя |мой )?(?:зарплата|оклад|ставка)(?!\\p{L})`, 'u');
const THEIR_PAY = /^(?:how much (?:does|did|is|was) (?!i |we ).+ (?:make|making|earn|earning|get paid)|what (?:does|did) (?!i |we ).+ (?:make|earn)(?: (?:an hour|a year|a month|now))?|what(?: is|'s|s| was) .+ (?:salary|pay|wage))(?!\p{L})(?! (?:for|with|out|of|a|the|my)(?!\p{L}))|^(?:а )?(?:сколько .*(?:получает|зарабатывает|получал[аи]?|зарабатывал[аи]?)|какая .*зарплата)(?!\p{L})/u;
/** "How much do I make?": the newest line that tells my pay; for a year, the newest until then; for a job, one from its time. */
function whatIEarn(q: string, question: string, life: LeadLife, others: Who[], found: Reply, russian: boolean): FromLines | null {
  const months = monthsAsked(question, life.today);
  if (others.length === 1 && THEIR_PAY.test(q)) {
    const its = pays(life).filter(({ line, of }) => line.day <= life.today && of !== null && of === others[0].name);
    const last = atTime(its, months);
    return last ? by(last.line, russian, { piece: last.piece, also: its.filter((one) => one !== last).reverse().map(({ line }) => line.entry) }) : nothing(russian);
  }
  if (others.length || !(russian ? ASKS_PAY_RU : ASKS_PAY).test(q)) return null;
  const all = pays(life).filter(({ line, of }) => of === null && line.day <= life.today);
  if (!all.length) return found.kind === 'answer' && found.from !== 'counted' ? nothing(russian) : null;
  const jobs = jobsOf(life);
  const at = /(?<!\p{L})(?:at|for|with|в|на|у) (?:my |the |a |мо\p{L}+ )?(?<at>\p{L}[\p{L}\d' ]*)$/u.exec(q.replace(/ (?:now|currently|сейчас|теперь)$/u, ''))?.groups?.at;
  const first = /(?<!\p{L})(?:first|перв\p{L}+|start\p{L}*)(?!\p{L})/u.test(q);
  if (at && !months && !NOW_JOB.test(at)) {
    const job = first && /job|работ/u.test(at) ? jobs[0] ?? null : jobNamed(at, jobs);
    const next = job && jobs.find(({ from, name }) => from > job.from && name !== job.name);
    const named = stemsOf(at).filter((stem) => !SMALL.has(stem));
    const place = placeAsked(cap(at));
    const its = all.filter(({ line }) => (job && line.day >= addDays(whole(job.from), -60) && line.day <= addDays(whole(job.until ?? life.today), 15) && (!next || line.day < addDays(whole(next.from), -45))) || (!job && place.known.length > 0 && inTown(line, place, life)) || (named.length > 0 && named.every((stem) => hasStem(line.entry.text, stem))));
    const began = /(?<!\p{L})(?:start\p{L}*|began|устро\p{L}+|начал\p{L}*|пришла|пришел)(?!\p{L})/u.test(q);
    const last = began && job ? its.find(({ line }) => Math.abs(daysFrom(line.day, job.from)) < 100) : first ? its[0] : its.findLast(({ line }) => named.length > 0 && named.every((stem) => hasStem(line.entry.text, stem))) ?? its[its.length - 1];
    return last ? by(last.line, russian, { piece: last.piece, also: its.filter((one) => one !== last).reverse().map(({ line }) => line.entry) }) : nothing(russian);
  }
  const its = months ? atTime(all, months) : first ? all[0] : all[all.length - 1];
  if (!its) return nothing(russian);
  // a pay of a job that was over before the year asked isn't that year's
  const from = months ? jobs.findLast((one) => whole(one.from) <= addDays(its.line.day, 75)) : undefined;
  if (months && monthAt(its.line.day) < months[0] && (from ? from.until !== null && monthAt(from.until) < months[0] : monthAt(its.line.day) < months[0] - 12)) return nothing(russian, [its.line.entry]);
  // a pay from before the job I have now isn't what I make
  if (!months && !first && jobs.some(({ from }) => whole(from) > addDays(its.line.day, 75))) return nothing(russian, [its.line.entry]);
  return by(its.line, russian, { piece: its.piece, also: all.filter((one) => one !== its && one.line.day <= its.line.day).reverse().map(({ line }) => line.entry) });
}

const ASKS_RAISE = /^(?:when (?:did i (?:last )?get|was) (?:a|my|the) (?:last |first |latest )?(?:pay )?raise|how much was (?:my|the) (?:last |first )?raise|did i (?:ever )?get (?:a|my|that) raise)(?!\p{L})|^(?:а )?(?:когда|на сколько) (?:мне |у меня )?(?:последний раз )?(?:подняли|повысили|выросла|прибавили) (?:мне )?(?:зарплату|зарплата|оклад|ставку)$/u;
const RAISED = re("(?:got|gave me|getting|given|have) (?:a|my|the) (?:\\p{L}+ )?raise|my (?:salary|pay) (?:went up|was raised|is up|got raised)|raised my (?:pay|salary)|(?:подняли|повысили|прибавили) (?:мне )?(?:зарплату|оклад|ставку)|(?:зарплату|оклад|ставку) (?:мне )?(?:подняли|повысили)|(?:зарплата|оклад) (?:у меня )?(?:выросла|вырос|поднялась)");
/** "When did I get a raise?": the newest line that says I did. */
function myRaise(q: string, question: string, life: LeadLife, russian: boolean): FromLines | null {
  if (!ASKS_RAISE.test(q)) return null;
  const all = linesOn(life, /^(?:rais|salar|pay|зарплат|оклад|ставк)/u).filter((line) => line.mine && line.day <= life.today && !line.group && RAISED.test(line.mine) && !/\?\s*$/u.test(line.mine) && !WISHED.test(line.mine.slice(0, RAISED.exec(line.mine)?.index).split(SENTENCE).pop() ?? '') && !re("no|not|never|didn't|won't|не").test(line.mine.slice(0, RAISED.exec(line.mine)?.index).split(SENTENCE).pop() ?? '') && !notOfMe(line, life));
  const its = /(?<!\p{L})(?:first|перв\p{L}+)(?!\p{L})/u.test(q) ? all[0] : atTime(all.map((line) => ({ line })), monthsAsked(question, life.today))?.line;
  return its ? by(its, russian, { piece: RAISED.exec(its.mine)?.[0], also: all.filter((line) => line !== its).reverse().map(({ entry }) => entry) }) : null;
}

const JOB_THEN = /^(?:what|which) (?:(?:was|were) my (?:jobs?|work|position)|(?:jobs?|position) did i have|did i (?:do for work|work as)|was i working as) (?:back )?(?:in|during) (?!my|the)|^(?:who|whom|where|what company) (?:was i working (?:for|at)|did i work for)(?: back)? (?:in|during) (?!my|the)/u;
/** "What was my job in 2019?": the ones of that year. */
function jobThen(q: string, question: string, life: LeadLife): FromLines | null {
  const months = JOB_THEN.test(q) ? monthsAsked(question, life.today) : null;
  if (!months) return null;
  const jobs = jobsOf(life).filter(({ from, until }) => monthAt(from) <= months[1] && (until === null || monthAt(until) >= months[0]));
  if (!jobs.length || jobs.length > 3) return jobsOf(life).length ? nothing(false) : null;
  const said = jobs.map((job) => workSaid(job, false));
  return { reply: { kind: 'answer', from: 'data', say: said.map(({ reply }) => (reply.kind === 'answer' ? stop(reply.say) : '')).join(' '), lines: jobs.map(({ line }) => line), rest: [], sure: true }, uses: said.flatMap(({ uses }) => uses) };
}

// ---------- what I saved, the rent ----------

const SAVED = new RegExp(`${S}(?:savings|(?:i|we|i've|we've|have) (?:already )?saved(?: up)?|put (?:away|aside)|set aside|накопил\\p{L}*|скопил\\p{L}*|отложил\\p{L}*|накоплени\\p{L}+|сбережени\\p{L}+)${E}[^.!?\\n]{0,30}?(?<sum>${SUM})`, 'iu');
const ASKS_SAVED = /^(?:how much (?:money )?(?:(?:have|did|do) (?:i|we) (?:have )?(?:already )?(?:saved?|put (?:away|aside))|(?:is|do i have|have i got) in (?:my )?savings|savings (?:do|did) (?:i|we) have|(?:are|is|were) my savings)|(?:what(?:'s| is|s| are) )?(?:in )?my savings)(?!\p{L})|^(?:сколько (?:денег )?(?:я |мы |у меня |у нас )?(?:уже |сейчас )?(?:накоп\p{L}+|скоп\p{L}+|отлож\p{L}+|сбережени\p{L}+)|(?:какие |мои )?(?:у меня )?(?:мои )?(?:сбережения|накопления))(?!\p{L})/u;
/** "How much have I saved?": the newest line with my savings, and never the goal. */
function whatISaved(q: string, question: string, life: LeadLife, found: Reply, russian: boolean): FromLines | null {
  if (!ASKS_SAVED.test(q)) return null;
  const what = stemsOf(/(?<!\p{L})(?:for|на) (?:the |a |my |our )?(?<what>\p{L}[\p{L} ]*)$/u.exec(q)?.groups?.what ?? '');
  const all = linesOn(life, /^(?:sav|put|set|asid|накоп|скоп|отлож|сбереж)/u).flatMap((line) => {
    const told = line.day <= life.today && line.mine && MAY_SUM.test(line.mine) && !OTHERS.test(line.mine) ? SAVED.exec(line.mine) : null;
    const sum = told?.groups?.sum ?? '';
    if (!told || !(HAS_MONEY.test(sum) || bigIn(sum)) || WISHED.test(`${line.mine.slice(0, told.index).split(SENTENCE).pop() ?? ''} ${line.mine.slice(told.index + told[0].length).split(' ').slice(0, 2).join(' ')}`) || re('goal|need|want|on|цель|надо|хочу|на').test(told[0]) || notOfMe(line, life)) return [];
    return what.every((stem) => hasStem(line.entry.text, stem)) ? [{ line, piece: told[0] }] : [];
  });
  const its = atTime(all, monthsAsked(question, life.today));
  if (!its) return found.kind === 'answer' ? nothing(russian, found.lines) : null;
  return by(its.line, russian, { piece: its.piece, also: all.filter((one) => one !== its).reverse().map(({ line }) => line.entry) });
}

const LANDLORD = re('landlord|landlady|хозя(?:ин|йка)(?: квартиры)?|арендодател\\p{L}+');
const RENT = new RegExp(`${S}(?:rent|mortgage|аренда|квартплата|(?:за )?(?:аренду|квартплату|квартиру|комнату|жилье|жильё|дом)|ипотек[аую]|снима\\p{L}+ (?:\\p{L}+ ){0,2}(?:квартир|комнат|дом|студи)\\p{L}*)(?: (?:for|of|on) (?:the|our|my|this) (?:\\p{L}+ ){0,2}(?:place|apartment|flat|room|house|studio))?(?:(?:[:,=-]|\\s)*(?:is|was|now|only|still|stays?|about|around|went up to|goes up to|be|will|at|for|за|сейчас|теперь|уже|около|где-то|всего|плачу|платим|платила|платил|платили|отдаю|отда[её]м|стоит|выходит|в месяц|по|это|будет)){0,4}(?:[:,-]|\\s)*(?<sum>${SUM})|${S}(?:rent(?:ed|ing)|apartment|flat|room|place|studio|house|lease|квартир\\p{L}*|комнат\\p{L}*|студи\\p{L}*)${E}[^.!?\\n]{0,90}?(?<sum2>(?:${MONEY}|${NUM})\\)? ?(?:a|per|\\/|в) ?(?:month|mo|месяц|мес))`, 'iu');
const ELSEWHERE = /(?<!\p{L})(?:[Ii]n|[Aa]t|[Вв]|[Нн]а) \p{Lu}\p{L}+/u;
/** Of a thing for a day, and not of a home. */
const RENTS_THING = re('car|van|truck|bike|boat|scooter|suit|dress|movie|storage|hall|прокат\\p{L}*|машин\\p{L}*|велосипед\\p{L}*');
const ASKS_RENT = /^(?:how much (?:is|was|are|were|did|do) (?:(?:my|our|the|i|we) )*(?:pay(?:ing)? )?(?:for |in )?(?:the |my |our )?(?:rent|mortgage)|how much (?:do|did) (?:i|we) pay (?:for (?:the |my |our )?(?:apartment|flat|place|room|house|studio)|a month)|(?:what(?: is|'s|s| was) )?(?:my|our) (?:rent|mortgage))(?!\p{L})|^(?:сколько (?:я |мы |у нас |у меня )?(?:сейчас |теперь |тогда )?(?:плат\p{L}+|стоит|стоила|отда\p{L}+) (?:я |мы )?(?:наша |за )?(?:наш(?!л|[её]л)\p{L}+ |аренд\p{L}+ )?(?:квартир\p{L}+|аренд\p{L}+|жиль\p{L}+|комнат\p{L}+|съемн\p{L}+)|(?:какая |какой )?(?:у нас |у меня )?(?:была )?(?:аренда|квартплата)|за сколько (?:мы |я )?снима\p{L}+)(?!\p{L})/u;
/** "How much was the apartment in Leeds?", «почем квартира в Туле»: a rent, unless one was bought. */
const ASKS_FLAT = /^how much (?:(?:is|was|were) (?:the|our|my)|(?:do|did) (?:i|we) pay for (?:the|our|my)|did (?:the|our|my)) (?:\p{L}+ ){0,2}(?:apartment|flat|place|room|studio|airbnb)(?: cost)?(?: (?:in|on|at|by) .+)?$|^(?:а )?(?:сколько|почем) (?:мы |я )?(?:стоил[аи]?|стоит|платил[аи]?|плачу|платим)? ?(?:была )?(?:у нас |наша |за )?(?:аренда )?(?:квартир\p{L}+|комнат\p{L}+|студи\p{L}+)(?: (?:в|на|у) .+)?$/u;
const HOME_WORD = /^(?:rent|mortgag|apartment|flat|plac|room|studi|hous|airbnb|cost|pay|paid|much|month|now|current|new|old|live|аренд|квартир|квартплат|комнат|студи|жиль|дом|плат|плач|стоил|стоит|почем|скольк|сейчас|тепер|месяц|наш|нов|стар|снима)/u;
/** "How much is my rent?": the newest line of mine with it, from the home I live in now. */
function whatRent(q: string, question: string, life: LeadLife, others: Who[], reply: Reply, russian: boolean): FromLines | null {
  const flat = !ASKS_RENT.test(q);
  if ((flat && !ASKS_FLAT.test(q)) || others.length) return null;
  const all = linesOn(life, /^(?:rent|mortgag|leas|apartment|flat|room|studio|аренд|квартир|квартплат|комнат|ипотек|сним|снял|снять)/u).flatMap((line) => {
    if (line.day > life.today || !MAY_SUM.test(line.entry.text) || (line.own && line.entry.kind === 'comment')) return [];
    const mine = line.mine && !OTHERS.test(line.mine) && !(OF_YOU.test(line.mine) && !OF_ME.test(line.mine)) ? RENT.exec(line.mine) : null;
    const found = mine ?? (!line.group && line.by && LANDLORD.test(line.by) ? RENT.exec(line.theirs) : null);
    const sum = found && (found.groups?.sum ?? found.groups?.sum2 ?? found.groups?.sum3);
    return found && sum && (HAS_MONEY.test(sum) || bigIn(sum)) && !RENTS_THING.test(found[0]) && !WISHED.test(found[0]) && !/https?:/u.test(found[0]) && !/(?:оплат|перев|deposit|raised? the rent by|зачет|счет)/iu.test(found[0]) && !notOfMe(line, life) ? [{ line, piece: found[0] }] : [];
  });
  if (!all.length) return !flat && reply.kind === 'answer' && reply.from !== 'counted' ? nothing(russian) : null;
  const months = monthsAsked(question, life.today);
  const place = placeAsked(question);
  // "the Elm Street apartment": the words of the question that no town has are in the line, and its sentence with the sum isn't of another place
  const kind = months ? [] : stemsOf(q).filter((stem) => !place.stems.has(stem) && !HOME_WORD.test(stem));
  const some = all.filter(({ line, piece }) => (!place.known.length || inTown(line, place, life)) && kind.every((stem) => hasStem(line.entry.text, stem))
    && (!(kind.length || place.known.length) || sentences(line.mine || line.theirs).every((one) => !one.includes(piece) || !ELSEWHERE.test(one) || [...kind, ...place.stems].some((stem) => hasStem(one, stem)))));
  const its = atTime(some, months);
  if (!its && flat) return null;
  if (!its) return nothing(russian, [all[all.length - 1].line.entry]);
  const past = months || place.known.length || /(?<!\p{L})(?:was|did|were|была?|платил[аи]?|стоила)(?!\p{L})/u.test(q);
  const last = homesTold(life).findLast(({ line }) => line.day <= life.today);
  if (!past && last && daysFrom(its.line.day, last.line.day) > 75) return nothing(russian, [its.line.entry]);
  return by(its.line, russian, { piece: its.piece, also: some.filter((one) => one !== its).reverse().map(({ line }) => line.entry) });
}
/** Whether a line is from a town, by where I lived then or by its own words. */
function inTown(line: Line, place: ReturnType<typeof placeAsked>, life: LeadLife): boolean {
  const home = life.homes?.get(whole(line.day).slice(0, 7));
  return home !== undefined ? place.is(home) : stemsOf(line.mine).some((stem) => place.stems.has(stem));
}

// ---------- the landlord, the boss ----------

const either = (words: string) => words.replace(/(^|[|(:])(\p{L})/gu, (all, before: string, letter: string) => (before === ':' ? all : `${before}[${letter}${letter.toUpperCase()}]`));
/** "landlady is Birgit", "my new boss Edda", «начальник: Глеб». */
function roleIs(words: string): RegExp {
  const role = either(words);
  const name = "(?:(?:[Mm]r|[Mm]rs|[Mm]s|[Dd]r)\\.? )?\\p{L}[\\p{L}'’-]+(?: \\p{Lu}\\p{L}+)?";
  return new RegExp(`${S}(?:(?:${role})(?:'s name)?(?: now)?(?: is(?: now| called)?|s name is|:| =| зовут|, его зовут|, её зовут)(?: now)? (?<a>${name})|(?:[Mm]y|[Oo]ur|[Nn]ew|[Мм]о\\p{L}{1,2}|[Нн]аш\\p{L}?|[Нн]ов\\p{L}{2}) (?:new |нов\\p{L}{2} )?(?:${role}),? (?<b>\\p{Lu}\\p{L}+)|(?<c>\\p{L}+) is (?:my|our|the) (?:new )?(?:${role}))${E}`, 'u');
}
const ROLES: { asked: RegExp; called: RegExp; named: RegExp; home: boolean }[] = [
  { asked: re('landlord|landlady|own(?:s|er) (?:my|our|the) (?:apartment|place|building|house|flat)|хозя(?:ин|йка|ина|йку)|арендодатель'), called: LANDLORD, named: roleIs('landlord|landlady|хозяин|хозяйка'), home: true },
  { asked: re('boss|manager|supervisor|chef|начальни\\p{L}+|босс|руководител\\p{L}+|директор|шеф'), called: re('boss|manager|supervisor|chef|начальни\\p{L}+|босс|руководител\\p{L}+|директор|шеф\\p{L}*'), named: roleIs('boss|manager|supervisor|chef|начальник|начальница|босс|руководитель|директор|шеф'), home: false },
  { asked: re('super|superintendent|doorman|консьерж\\p{L}*'), called: re('super|superintendent|doorman|консьерж\\p{L}*'), named: roleIs('super|superintendent|doorman|консьерж|консьержка'), home: true },
];
/** Whether my own words in this line name who my landlord or my boss is: "Birgit is our landlady now", "landlord is now Mr Okafor". Only a name
 * counts here, and not every large letter: "my boss Monday mood" names nobody. "Omar is my boss" may be a joke, so it has to say "now" or "new"
 * (asked.ts: onlyWho). */
export function namesRole(question: string, entry: Entry, life: LeadLife): boolean {
  const role = ROLES.find(({ asked }) => asked.test(question));
  const mine = role && entry.kind !== 'comment' ? lineOf(entry)?.mine : null;
  if (!role || !mine) return false;
  const known = (first: string) => nameOnly(low(first), life) !== null || ru.FIRST_NAMES.has(low(first)) || life.people.some((one) => !one.group && low(firstOf(one.name)) === low(first));
  // the title of a note is read by itself too: "Landlord: landlord is now Mr Okafor"
  return [mine, ...mine.split(/: /u).slice(1)].some((text) => everyMatch(new RegExp(role.named.source, 'gu'), text).some(({ 0: said, index, groups }) => {
    const name = groups?.a ?? groups?.b ?? groups?.c ?? '';
    const first = name.replace(/^(?:mr|mrs|ms|dr)\.? /iu, '').split(' ')[0];
    if (!/^\p{Lu}\p{Ll}/u.test(first)) return false;
    if (!groups?.c) return first !== name.split(' ')[0] || known(first);
    const now = /^ now(?!\p{L})/u.test(text.slice(index + said.length));
    return /(?:^|[.!?,;:(]\s*)$/u.test(text.slice(0, index)) && (now || (/ new /u.test(said) && known(first)));
  }));
}
const ASKS_ROLE = /^(?:who (?:is|was|s|are|were)|who's|whos|what(?:'s| is|s| was) (?:the name of )?|(?:а )?кто(?: у (?:меня|нас))?(?: был[аи]?)?|как зовут) /u;
/** "Who is my landlord now?": who is called so in my notes or in my chats, the newest for now. */
function whoIsIt(q: string, question: string, life: LeadLife, marks: Marks, reply: Reply, russian: boolean): FromLines | null {
  const role = ASKS_ROLE.test(q) ? ROLES.find(({ asked }) => asked.test(q)) : undefined;
  if (!role || !(re('my|our|мо\\p{L}+|наш(?!л|[её]л)\\p{L}*|у меня|у нас').test(q) || (/(?<!\p{L})the (?:landlord|landlady|super|boss)(?!\p{L})/u.test(q))) || /(?<!\p{L})(?:landlord|landlady|boss|manager|supervisor|chef|director|super) of(?!\p{L})/u.test(q) || re("(?:my|our|the) \\p{L}+(?:'s|s') \\p{L}+|say|said|call\\p{L}*|write|wrote|сказал\\p{L}*").test(q)) return null;
  type Is = { line: Line; last: string; name: string; chat: boolean };
  const held = ({ line, last }: Is, job: Work) => daysFrom(line.day > whole(job.from) ? line.day : job.from, last < whole(job.until ?? life.today) ? last : job.until ?? life.today);
  const isName = (name: string) => { const [first] = name.replace(/^(?:mr|mrs|ms|dr)\.? /iu, '').split(' '); return nameOnly(low(first), life) !== null || life.people.some((one) => !one.group && low(firstOf(one.name)) === low(first)) || ru.FIRST_NAMES.has(low(first)) || /^(?:mr|mrs|ms|dr)\.? /iu.test(name); };
  const namedToo = (name: string) => !/[.()·]/u.test(name) && name.split(' ').some((word) => !role.called.test(word) && (isName(word) || /^\p{Lu}\p{Ll}+$/u.test(word)));
  const lines = linesOn(life, /^(?:landlord|landlad|boss|manag|supervis|chef|super|doorman|хозя|начальн|босс|руководит|директор|шеф|консьерж)/u).filter(({ day }) => day <= life.today);
  const told = lines.flatMap((line): Is[] => {
    const found = line.mine && line.entry.kind !== 'comment' ? role.named.exec(line.mine)?.groups : null;
    const name = found && (found.a ?? found.b ?? found.c);
    // "landlady is birgit" in a note of mine, where nobody else here is called so
    const typed = !!name && !!line.own && name.length > 2 && !name.includes(' ') && !ru.isReal(low(name)) && !/(?:ing|ed|ly|ful|ous|ish|ive|able|[иыо]й|ая|ые|ие|л[аи]?|[еи]т)$/u.test(low(name));
    return name && (isName(name) || typed || /^\p{Lu}\p{Ll}/u.test(name)) ? [{ line, last: line.day, name, chat: false }] : [];
  });
  // "Bosse Landlord" in my phone, "Chef Lotte" in a group chat of ours
  const theirs = new Map<string, Line[]>();
  for (const { name, group } of life.people) if (!group && role.called.test(name) && namedToo(name)) { const talk = talkWith(life, name); if (talk.length) theirs.set(name, talk); }
  for (const line of lines) if (line.group && line.by && role.called.test(line.by) && namedToo(line.by)) { const had = theirs.get(line.by); if (!had) theirs.set(line.by, [line]); else if (!had.includes(line)) had.push(line); }
  const chats = [...theirs].filter(([name]) => !marks.quiet.has(name) && !marks.gone.has(name)).map(([name, some]): Is => { const sorted = [...some].sort(byDay); return { line: sorted[0], last: sorted[sorted.length - 1].day, name, chat: true }; });
  let all = [...told, ...chats].sort((a, b) => byDay(a.line, b.line));
  const jobs = jobsOf(life);
  const at = /(?<!\p{L})(?:at|in|when i (?:worked|lived) (?:at|in)|в|на) (?:the |my )?(?<at>\p{L}[^?]*)$/u.exec(q)?.groups?.at;
  const months = monthsAsked(question, life.today);
  const job = at && !months && !role.home ? jobNamed(at, jobs) : null;
  // "Tor Chef Harbor", who wrote to me in my last weeks at the hotel, is of the next job, the Harbor
  const ofOther = (name: string) => jobs.some((other) => other.name !== job?.name && stemsOf(other.name).some((stem) => stem.length > 3 && !SMALL.has(stem) && stemsOf(name).includes(stem)));
  if (job) all = all.filter(({ name, line, last }) => !ofOther(name) && last >= whole(job.from) && line.day >= addDays(whole(job.from), -60) && line.day <= whole(job.until ?? life.today)).sort((a, b) => held(a, job) - held(b, job));
  else if (at && !months && !NOW_JOB.test(at) && at !== 'the moment') all = all.filter(({ line, name }) => stemsOf(at).every((stem) => stemsOf(`${line.entry.text} ${name}`).includes(stem)) || (placeAsked(cap(at)).known.length > 0 && placeAsked(cap(at)).is(life.homes?.get(line.day.slice(0, 7)) ?? '')));
  if (months) all = all.filter(({ line, last }) => monthAt(line.day) <= months[1] && monthAt(last) >= months[0]);
  if (!all.length) return reply.kind === 'answer' && reply.from === 'counted' ? nothing(russian) : null; // how much we wrote is no name
  const past = /(?<!\p{L})(?:was|were|before|first|old|был[аио]?|раньше|прежн\p{L}+)(?!\p{L})/u.test(q);
  const newest = all[all.length - 1];
  const other = all.findLast(({ name }) => low(firstOf(name)) !== low(firstOf(newest.name)));
  const its = /(?<!\p{L})(?:first|перв\p{L}+)(?!\p{L})/u.test(q) ? [...all].sort((a, b) => byDay(a.line, b.line))[0] : past && !job && !months && !at ? other ?? newest : newest;
  // the one of an old job or of an old home isn't mine now: a landlord of years who fell silent when I moved is the old one
  if (!past && !job && !months && !at && daysFrom(its.last, life.today) > 200 && (role.home ? homesTold(life).some(({ line }) => line.day <= life.today && (daysFrom(its.last, line.day) > 60 || (daysFrom(its.line.day, line.day) > 90 && daysFrom(its.last, line.day) > -30))) : jobs.some(({ from }) => whole(from) > its.last && from <= life.today))) return nothing(russian, [its.line.entry]);
  return { ...by(its.line, russian, { before: its.chat ? `${its.name}. ` : '', also: [...all].reverse().filter((one) => one !== its).map(({ line }) => line.entry) }), until: its.last };
}

const ASKS_WITH_WHOM = /^(?:who (?:did|do|was|were|all did) (?:i|we) (?:all )?work(?:ing)? with|who (?:are|were|is|was) my (?:coworkers?|colleagues?|co workers?|work friends?))(?: (?:at|in|on) (?<at>.+?)| (?:now|there|here))?$|^(?:а )?(?:с кем (?:я )?работ(?:ал[аи]?|аю)(?: я)?|кто (?:мои |были мои |был[аи]? моими? |был моими? )?коллег\p{L}*)(?: (?:в|на) (?<at2>.+?)| (?:сейчас|там|тогда))?$/u;
/** A word of a chat's name that is no name of a job: "Senior year", "Real friends". */
const COMMON_WORD = new Set(stemsOf('real start tuesday monday team data senior junior lead manager teacher assistant today tomorrow guess finally going love week city the first day'));
/** "Who did I work with at the hotel?": who wrote in the chats of that job, and whom I have as "from work". */
function whomIWorkedWith(q: string, life: LeadLife, marks: Marks, russian: boolean): FromLines | null {
  const said = ASKS_WITH_WHOM.exec(q);
  if (!said) return null;
  const at = said.groups?.at ?? said.groups?.at2;
  const jobs = jobsOf(life);
  const its = at && !NOW_JOB.test(at) ? jobNamed(at, jobs) : jobs[jobs.length - 1] ?? null;
  if (at && !its) return null;
  const keys = new Set([...(its ? stemsOf(its.name) : []), ...(its && !its.list ? its.words : []), ...stemsOf(at ?? '')].filter((stem) => stem.length > 3 && !SMALL.has(stem) && !COMMON_WORD.has(stem)));
  // "who do I work with": those who still write, and not the ones of the job before
  const now = !at && !/(?<!\p{L})(?:did|was|were|работал\p{L}?|был\p{L}?)(?!\p{L})/u.test(q) && !its?.until;
  const during = (day: string) => day <= life.today && (!now || daysFrom(day, life.today) < 400) && (!its || (day >= addDays(whole(its.from), -45) && day <= addDays(whole(its.until ?? life.today), 30)));
  const works = re('work|job|office|staff|coworkers?|работ\\p{L}*|коллег\\p{L}*|офис\\p{L}*');
  const isAt = (name: string) => works.test(name) || stemsOf(name).some((stem) => keys.has(stem));
  const seen = new Map<string, Line[]>();
  const add = (name: string, line: Line) => {
    if (marks.quiet.has(name) || marks.gone.has(name)) return;
    const key = [...seen.keys()].find((one) => one.startsWith(name) || name.startsWith(one)) ?? name;
    seen.set(key, [...(seen.get(key) ?? []), line]);
  };
  let chat = '';
  for (const { name, group } of life.people) {
    if (!isAt(name)) continue;
    if (!group) { const line = talkWith(life, name).find((one) => one.by === name && during(one.day)); if (line) add(name, line); continue; }
    const bare = name.replace(/ \(group\)$/u, '');
    for (const line of linesWith(life.found, stemsOf(bare).slice(0, 1), true).map(lineOf)) if (line?.group === bare && line.by && during(line.day)) { add(line.by, line); chat = bare; }
  }
  for (const line of linesOn(life, /^(?:work|работ)/u)) if (line.by && !line.group && during(line.day) && /(?<!\p{L})(?:its|it's|this is|это) \p{L}+(?: \p{L}+)? (?:from|с) (?:work|работы)(?!\p{L})/iu.test(line.theirs)) add(line.by, line);
  if (!seen.size) return null;
  const names = [...seen].sort((a, b) => b[1].length - a[1].length).map(([name]) => name).slice(0, 6);
  const lines = names.map((name) => (seen.get(name) as Line[])[0]);
  const list = russian ? ru.inWords(names) : names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  const from = chat ? (russian ? `Из чата «${chat}».` : `They wrote in the chat “${chat}”.`) : stop(quoted(lines[0], russian));
  return { reply: { kind: 'answer', say: `${list}. ${from}`, from: 'chats', lines: lines.slice(0, 3).map(({ entry }) => entry), rest: [], sure: true }, uses: lines.map(({ entry }) => entry) };
}

// ---------- who owes whom ----------

type Due = { line: Line; /** whom I have it with: the chat, or null when a line names them in `text` */ who: string | null; text: string; kind: 'lent' | 'owes' | 'asked' | 'paid' | 'forgiven'; /** I am the one who owes */ mine: boolean; piece: string };
const CASH = `(?:${SUM}|money|cash|денег|деньг\\p{L}*|долг\\p{L}*|half|deposit|rent)`;
const HAS_CASH = new RegExp(`${S}${CASH}|\\d{2,}`, 'iu');
const WANTS = re('(?:lend|spot|loan|front) (?:me|us)|(?:can|could|may) i borrow|need to borrow|займи|одолжи|займ[её]шь|одолжишь|(?:можешь|можно|сможешь|мог\\p{L}*) (?:\\p{L}+ ){0,2}(?:одолжить|занять)|выручи(?:шь|те)?|(?:дай|дашь|дать|взять|занять) (?:мне |у тебя )?(?:\\p{L}+ |\\d+ ){0,3}(?:в долг|взаймы|до \\p{L}+)|(?:денег|деньгами) (?:в долг|занять|одолжить)');
const AGREED = /^(?:\p{L}+[ ,]){0,2}?(?:ok(?:ay)?|k|sure|yes+|yeah|yep|ya|fine|no (?:problem|worries)|of course|sending|sent|just sent|done|here|ill|i'll|ок|окей|да|конечно|хорошо|ладно|перев\p{L}+|скин\p{L}+|отправ\p{L}+|держи|лови|давай|щас|сейчас)(?!\p{L})/iu;
const REFUSED = /^(?:no|nope|nah|not|нет|не)(?! (?:problem|worries|проблема|вопрос)(?!\p{L}))(?!\p{L})/iu;
const LENDS = re("(?:i(?:'| wi)?ll|ill|i can|let me|gonna) (?:lend|spot|loan|front) (?:you|u)|(?:lent|loaned|spotted) (?:you|u)|(?:займу|одолжу|одолжил\\p{L}?) тебе");
const DUE_BACK = re("(?:you|u) (?:still )?owe me|(?:send|pay|venmo|zelle|give) me (?:my|the|back|half)|(?:the|my) \\d{2,} (?:please|pls|back)|where'?s my (?:money|\\d+)|when (?:are|will|can|r) (?:you|u) (?:gonna |going to )?pay(?:ing)?|pay me back|(?:когда (?:ты |вы )?(?:верн[её]шь|отдашь|верн[её]те)|верни|отдай) (?:мне )?(?:\\p{L}+ )?(?:деньги|долг|\\d{2,})|(?:ты|вы) (?:мне |еще |ещё |все |всё )*долж(?:ен|на|ны) (?:мне )?(?=\\d|денег)");
const SAYS_OWES = re('i (?:still )?owe (?:you|u)|я (?:тебе |еще |ещё |все |всё |вам )*долж(?:ен|на)(?: тебе| вам)?|долж(?:ен|на) тебе');
const PAID_BACK = re("(?:paid|payed|paying) (?:you|u) back|check (?:ur|your|the) (?:zelle|venmo|paypal|cash ?app|bank|account)|(?:venmo|zelle|cashapp|paypal)(?:e?d|'d) (?:you|u)|we(?:'re|re| are)? (?:square|even)(?=\\s*(?:now|[.,!]|$))|(?:вернул[аи]?|отдал[аи]?|возвраща[юе]\\p{L}*) (?:тебе |вам )?(?:\\p{L}+ )?долг\\p{L}*|(?:вернул[аи]?|отдал[аи]?) (?:тебе|вам) (?:деньги|\\d{2,})|держи долг|долг (?:тебе )?(?:вернул[аи]?|отдал[аи]?|перев[её]л[аи]?)");
/** Money that came, which pays a debt back only when there is one. */
const SENT_SUM = re("(?:just )?sent (?:you |u |it )?(?:the |your )?(?:money|cash|\\$?\\d{2,})|(?:перев[её]л[аи]?|скинул[аи]?|отправил[аи]?) (?:тебе )?(?:деньги|\\d{2,})|деньги (?:тебе )?(?:перев[её]л[аи]?|скинул[аи]?|отправил[аи]?)");
const LET_GO = re("(?:forget|keep) (?:about )?(?:it|the rest|the money|the change)|(?:you|u) don'?t owe me|no need to pay|don'?t worry about (?:it|paying)|не (?:надо|нужно) (?:возвращать|отдавать)|можешь не (?:возвращать|отдавать)|оставь себе|считай(?: это)? подар\\p{L}+");
const SENT = re("sent|paid|venmo'?d|venmoed|zelled|перевел\\p{L}?|перевёл|отправил\\p{L}?|скинул\\p{L}?|оплатил\\p{L}?");
/** In a note, or told to a third: "Pavel still owes me 250", «Коля вернул долг». */
const THIRD: [RegExp, Due['kind'], boolean][] = [
  [re('(?<who>\\p{L}+(?: \\p{Lu}\\p{L}+)?) (?:still |мне |еще |ещё |все |всё )*(?:owes?|долж(?:ен|на|ны)) (?:me|us|мне|нам|(?=\\d))'), 'owes', false],
  [re(`(?:lent|loaned|spotted|одолжил\\p{L}?|дал\\p{L}? в долг) (?<who>\\p{L}+)(?= (?:my |the |a )?(?:\\p{L}+ )?${CASH})`), 'lent', false],
  [re('(?<who>\\p{L}+(?: \\p{Lu}\\p{L}+)?) (?:finally |just |мне |наконец )*(?:paid me back|paid (?:it )?back|вернул\\p{L}? (?:мне )?(?:долг|деньги|\\d+))'), 'paid', false],
  [re(`(?:i (?:still )?owe|я (?:еще |ещё )?долж(?:ен|на)) (?<who>\\p{L}+(?: \\p{Lu}\\p{L}+)?)(?= ${CASH}| \\p{L}+ ${CASH})`), 'owes', true],
  [re('(?:borrowed|занял\\p{L}?) .{0,25}(?:from|у) (?<who>\\p{L}+)'), 'lent', true],
  [re('paid (?<who>\\p{L}+) back|(?:вернул\\p{L}?|отдал\\p{L}?) долг (?<who2>\\p{L}+)'), 'paid', true],
];
/** Looked for first, for it costs little. */
const OF_DEBT = /owe|lent|loan|spotted|back|borrow|долж|одолж|дал|вернул|отдал|занял/iu;
const NOBODY = /^(?:мне|нам|тебе|вам|что|все|всё|кому|ничего|никому|еще|ещё|тоже|now|still|that|nobody|money|he|she|they|it|who|nobody|you|u|i|we|somebody|everyone|on|to|over|back|и|а|он|она|они|кто|никто|я|ты|мы|ему|ей|им|вы|это|деньги|денег)$/iu;
/** What was lent, asked back, paid back or let go, in its order. */
const dues = inSteps(function* (life: LeadLife): Generator<void, Due[]> {
  const out: Due[] = [];
  const all = (yield* linesOnSteps(life, /^(?:owe|lend|lent|loan|spot|borrow|venmo|zelle|zell|paypal|cashapp|squar|paid|pay|sent|send|forget|долг|долж|одолж|займ|занят|занял|верн|возвращ|перев|скин|отда|взайм|выруч|pleas|пожалуйст)/u)).filter(({ day }) => day.length === 10);
  let n = 0;
  for (const line of all) {
    if (++n % 10 === 0) yield;
    const put = (kind: Due['kind'], mine: boolean, who: string | null, piece: string, text = '') => { out.push({ line, who, text, kind, mine, piece }); };
    const other = line.group ? null : line.by ?? line.to;
    // the same both ways: they of me, and I of them
    if (other) for (const [asks, answers, mine] of [[line.theirs, line.mine, false], [line.mine, line.theirs, true]] as const) {
      if (!asks) continue;
      const wants = WANTS.exec(asks)?.[0];
      if (wants) {
        if (!HAS_CASH.test(asks)) continue;
        const yes = answers || daysOf(talksOf(life, other), line.day, addDays(line.day, 1)).flatMap((next) => (next.entry !== line.entry ? [mine ? next.theirs : next.mine] : [])).find((said) => AGREED.test(said) || REFUSED.test(said)) || '';
        if (AGREED.test(yes) && !REFUSED.test(yes)) put('lent', mine, other, wants);
        continue;
      }
      const open = out.findLast((one) => one.who === other && one.mine === mine);
      const paid = PAID_BACK.exec(asks)?.[0] ?? (open && open.kind !== 'paid' && open.kind !== 'forgiven' && daysFrom(open.line.day, line.day) < 400 ? SENT_SUM.exec(asks)?.[0] : undefined);
      const owes = SAYS_OWES.exec(asks);
      const lends = LENDS.exec(asks)?.[0];
      const due = DUE_BACK.exec(asks)?.[0];
      if (paid && !/\?\s*$|(?<!\p{L})(?:i(?:'ll| will)?|gonna|can i) pay/iu.test(asks)) put(LET_GO.test(answers) ? 'forgiven' : 'paid', mine, other, paid);
      else if (owes && HAS_SUM.test(asks.slice(owes.index))) put('owes', mine, other, owes[0]);
      else if (lends && HAS_CASH.test(asks)) put('lent', !mine, other, lends);
      else if (due && HAS_CASH.test(asks)) put('asked', !mine, other, due);
      else if (LET_GO.test(asks) && out.some((one) => one.who === other && one.mine !== mine && one.kind !== 'paid' && daysFrom(one.line.day, line.day) < 90)) put('forgiven', !mine, other, (LET_GO.exec(asks) as RegExpExecArray)[0]);
    }
    if (line.mine && line.entry.kind !== 'comment' && OF_DEBT.test(line.mine) && HAS_CASH.test(line.mine)) for (const [is, kind, mine] of THIRD) {
      const found = is.exec(line.mine);
      const name = found?.groups?.who ?? found?.groups?.who2;
      if (found && name && !NOBODY.test(name.split(' ')[0])) { put(kind, mine, null, found[0], name); break; }
    }
  }
  return out;
});

const PAY_BACK = /^(?:did|has|have) .+? (?:ever |already |finally |actually )*(?:pa(?:y|id) (?:me |us )?back|pa(?:y|id) (?:me|us)(?! for(?!\p{L}))|(?:send|sent|give|gave|return\p{L}*) (?:me |us )?(?:back )?(?:the |my )?(?:money|half|\d+)(?: back)?|settle\p{L}* up)(?!\p{L})|(?<!\p{L})(?:вернул\p{L}?|отдал\p{L}?) (?:ли )?(?:(?!я )\p{L}+ )?(?:мне |нам |ли )*(?:долг|деньги|\d+)|(?<!\p{L})(?:долг|деньги) (?:мне )?(?:вернул\p{L}?|отдал\p{L}?)/u;
const OWES_ME = /^(?:do|does) .+? (?:still )?owe (?:me|us)|^(?!.*(?<!\p{L})я(?!\p{L})).+? (?:(?:мне|нам|еще|все|до сих пор|ли) )*долж(?:ен|на|ны)(?: (?:ли|мне|нам|денег|деньги|что то|еще))*$/u;
const HOW_MUCH_OWES = /^how much (?:money )?(?:(?:does|did|do) .+? (?:still )?(?:owe (?:me|us)|borrow(?:ed)?(?: from me)?)|did i (?:lend|loan|spot)(?: to)? .+)|^сколько (?:денег )?(?:я (?:одолжил\p{L}?|дал\p{L}? в долг) .+|(?!я ).+? (?:(?:мне|нам|еще) )*(?:долж(?:ен|на|ны)|занял\p{L}?|занимал\p{L}?|одолжил\p{L}?)|мне долж(?:ен|на|ны) .+)/u;
const WHEN_PAID = /^when did (?!i ).+? (?:finally )?(?:pay me back|pay (?:it |the \d+ )?back|give me back|return)|^когда (?!я ).+? (?:мне )?(?:вернул\p{L}?|отдал\p{L}?) (?:мне )?(?:долг|деньги|\d+)/u;
const WHO_OWES = /^(?:who (?:still )?owes me|does any(?:body|one) (?:still )?owe me|(?:а )?кто (?:мне|нам) (?:еще |до сих пор )?долж(?:ен|на|ны)|мне (?:кто нибудь|кто то) долж(?:ен|ны))(?!\p{L})/u;
const I_OWE = /^(?:how much )?do i (?:still )?owe (?!any).+|^did i (?:ever |already |finally )?pay .+? back|^(?:сколько )?(?:я )?(?:еще )?долж(?:ен|на) (?:я )?(?!кому).+$|^(?:я )?(?:вернул\p{L}?|отдал\p{L}?) (?:ли )?(?:я )?(?:долг|деньги) .+$/u;
const WHOM_I_OWE = /^(?:(?:who|whom) do i (?:still )?owe|do i (?:still )?owe any(?:body|one)|(?:а )?кому (?:я )?долж(?:ен|на)|(?:я )?(?:кому нибудь|кому то) долж(?:ен|на)|(?:я )?долж(?:ен|на) (?:ли )?(?:я )?(?:кому нибудь|кому то))(?!\p{L})/u;
const WHEN_LEFT = /^(?:when|what (?:month|year)|in what year) did i (?:quit|leave|resign from|stop working (?:at|for))(?: my job)?(?: (?:at|from|with))? (?<at>.+)$|^(?:а )?(?:когда|в каком (?:году|месяце)) (?:я )?(?:уволил(?:ась|ся)|ушла|ушел) (?:я )?(?:из|с|со|от) (?<at2>.+)$/u;
/** "When did I leave the mill?": worked out from the days of that job, and not from any line where I say I left something. */
function whenLeft(q: string, life: LeadLife, found: Reply, russian: boolean): FromLines | null {
  const said = WHEN_LEFT.exec(q)?.groups;
  const job = said ? jobNamed(said.at ?? said.at2, jobsOf(life)) : null;
  return job?.until && job.list && !(found.kind === 'answer' && (found.from === 'data' || found.from === 'counted')) ? workSaid(job, russian) : null;
}

const WHEN_KEYS = /^when did (?:i|we) (?:get|pick up|receive) (?:the |our |my )?keys(?! to (?:the |my |our )?(?:car|truck))|^(?:а )?когда (?:мы |я |нам |мне )?(?:отдали|дали|вручили|получили|получил[аи]?|забрали|забрал[аи]?) (?:мы |я |нам |мне )?ключи(?! от (?:машин|авто|гараж))/u;
const KEYS = re("(?:got|get|picked up|received|have) (?:the |our |my )?keys(?! to (?:the |my |our )?(?:car|truck))|(?:получили|получил[аи]?|забрали|забрал[аи]?|отдали|дали|вручили) (?:нам |мне )?ключи(?! от (?:машин|авто|гараж))");
/** "When did we get the keys?": the newest line that says so, of the town or the home asked. */
function gotKeys(q: string, question: string, life: LeadLife, russian: boolean): FromLines | null {
  if (!WHEN_KEYS.test(q)) return null;
  const place = placeAsked(question);
  const all = linesOn(life, /^(?:key|ключ)/u).filter((line) => line.mine && line.day <= life.today && !line.group && KEYS.test(line.mine) && re('apartment|flat|house|home|place|studio|move\\p{L}*|lease|квартир\\p{L}*|дом\\p{L}?|жиль\\p{L}+|переезд\\p{L}*').test(line.mine) && !/\?\s*$/u.test(line.mine) && !WISHED.test(line.mine.slice(0, KEYS.exec(line.mine)?.index).split(SENTENCE).pop() ?? '') && !notOfMe(line, life) && (!place.known.length || inTown(line, place, life)));
  const its = atTime(all.map((line) => ({ line })), monthsAsked(question, life.today))?.line;
  return its ? by(its, russian, { piece: KEYS.exec(its.mine)?.[0], also: all.filter((line) => line !== its).reverse().map(({ entry }) => entry) }) : null;
}

const DEBT_FREE = /^(?:when|what year|did) (?:did )?(?:i|we) (?:finally |ever )?(?:pay off|clear|close) (?:all )?(?:my |our |the )?(?:debts?|loans?|mortgage|credit cards?|student loans?|car)$|^(?:а )?(?:когда|в каком году) (?:я |мы )?(?:выплатил[аи]?|закрыл[аи]?|погасил[аи]?|отдал[аи]?) (?:я |мы )?(?:все )?(?:свои |наш(?!л|[её]л)\p{L}* )?(?:долг\p{L}*|кредит\p{L}*|ипотек\p{L}*)$/u;
const PAID_OFF = re('(?:paid|payed) off (?:all )?(?:my |our |the )?(?:\\p{L}+ )?(?:debts?|loans?|mortgage|credit cards?|car)|debt free|(?:выплатил[аи]?|закрыл[аи]?|погасил[аи]?) (?:все )?(?:свои |наш(?!л|[её]л)\\p{L}* )?(?:долг\\p{L}*|кредит\\p{L}*|ипотек\\p{L}*)');
/** "When did I pay off my debts?": the line that says they were paid, and not one that says there were any. */
function debtFree(q: string, life: LeadLife, found: Reply, russian: boolean): FromLines | null {
  if (!DEBT_FREE.test(q)) return null;
  const what = stemsOf(q).filter((stem) => /^(?:loan|mortgag|card|car|student|ипотек|кредит)/u.test(stem));
  const all = linesOn(life, /^(?:debt|loan|mortgag|paid|payed|долг|кредит|ипотек)/u).filter((line) => line.mine && line.day <= life.today && !line.group && PAID_OFF.test(line.mine) && !/\?\s*$/u.test(line.mine) && !WISHED.test(line.mine.slice(0, PAID_OFF.exec(line.mine)?.index).split(SENTENCE).pop() ?? '') && what.every((stem) => hasStem(line.mine, stem)) && !notOfMe(line, life));
  const its = all[all.length - 1];
  if (!its) return found.kind === 'answer' && !PAID_OFF.test(quoteIn(found.say)) ? nothing(russian, found.lines) : null;
  return by(its, russian, { piece: PAID_OFF.exec(its.mine)?.[0], also: all.slice(0, -1).reverse().map(({ entry }) => entry) });
}

const ASKS_SUM = /^(?:how much (?:money )?(?:did|do|have) (?:i|we) (?:ever )?(?:send|sent|give|given|gave|pay|paid|lend|lent|transfer|owe|spend|spent)|сколько (?:денег )?(?:я |мы )?(?:плачу|платим|платил[аи]?|отправил[аи]?|отправля\p{L}+|перевел[аи]?|перевож\p{L}+|заплатил[аи]?|отдал[аи]?|дал[аи]?|потратил[аи]?|трачу|тратим) )/u;

const PAID_FOR = /^did i (?:ever |already )?pay .+? for (?<what>.+)$|^(?:я )?(?:заплатил\p{L}?|отдал\p{L}?|перевел\p{L}?) (?:ли )?(?:я )?\p{L}+ за (?<what2>.+)$/u;
/** "Did Tor ever pay me back?": the last thing said of it, paid or not, and what it began with. */
function whoOwes(q: string, life: LeadLife, marks: Marks, others: Who[], russian: boolean): FromLines | null {
  const bought = PAID_FOR.exec(q)?.groups;
  if (bought && others[0]?.name) return iPaid(bought.what ?? bought.what2, others[0].name, life, russian);
  const [whom, all] = [WHOM_I_OWE.test(q), WHO_OWES.test(q)];
  const every = () => dues(life).filter(({ line }) => line.day <= life.today);
  if (whom || all) {
    const people = new Map<string, Due>();
    for (const one of every()) if (one.mine === whom && !(one.who && (marks.quiet.has(one.who) || marks.gone.has(one.who)))) people.set(low(firstOf(one.who ?? one.text)), one);
    const open = [...people.values()].filter(({ kind, line }) => kind !== 'paid' && kind !== 'forgiven' && (HAS_MONEY.test(line.entry.text) || bigIn(line.entry.text)) && daysFrom(line.day, life.today) < 5 * 365).reverse();
    return open.length ? by(open[0].line, russian, { piece: open[0].piece, before: russian ? 'Последнее об этом здесь: ' : 'The last I have about that: ', also: open.slice(1).map(({ line }) => line.entry) }) : null;
  }
  const mine = I_OWE.test(q);
  const much = !mine && HOW_MUCH_OWES.test(q);
  const when = !mine && WHEN_PAID.test(q);
  if (!mine && !much && !when && !PAY_BACK.test(q) && !OWES_ME.test(q)) return null;
  const [who] = others;
  // a name that only a note of mine has: "Pavel still owes me 250"
  const its = every().filter((one) => one.mine === mine && (who ? (one.who ? one.who === who.name : namesThem(who, one.text)) : !one.who && low(one.text).split(' ').some((word) => word.length > 2 && q.split(' ').includes(word))));
  if (!its.length) return null;
  const last = its[its.length - 1];
  const closed = last.kind === 'paid' || last.kind === 'forgiven';
  const open = its.filter(({ kind }) => kind !== 'paid' && kind !== 'forgiven').reverse();
  const hasSum = (text: string) => HAS_MONEY.test(text) || bigIn(text);
  const began = open.find(({ line }) => hasSum(line.entry.text));
  const also = [...its].reverse().map(({ line }) => line.entry);
  if (much || /^(?:how much|сколько)/u.test(q)) {
    const lent = (/borrow|lend|loan|spot|занял|занимал|одолжил|дал/u.test(q) ? open.find(({ kind, line }) => kind === 'lent' && hasSum(line.entry.text)) : undefined) ?? began;
    return lent ? by(lent.line, russian, { piece: lent.piece, after: closed && last.line !== lent.line ? stop(quoted(last.line, russian, last.piece)) : '', also: closed ? also : [] }) : null;
  }
  if (closed) {
    if (when && last.kind !== 'paid') return null;
    const lent = began && began.line !== last.line && daysFrom(began.line.day, last.line.day) < 1100 ? began : null;
    return by(last.line, russian, { piece: last.piece, before: !when && lent ? `${stop(quoted(lent.line, russian, lent.piece))} ${russian ? 'Потом: ' : 'Then: '}` : '', also: [lent?.line.entry, ...also] });
  }
  if (when) return nothing(russian, [last.line.entry]);
  return by(last.line, russian, { piece: last.piece, before: russian ? 'О возврате здесь ничего нет. Последнее об этом: ' : 'Nothing here says it was paid back. The last about it: ', also });
}
/** "Did I pay Anna for the hall?": what she asked for, and my "sent" after it. */
function iPaid(what: string, name: string, life: LeadLife, russian: boolean): FromLines | null {
  const its = stemsOf(what);
  const talk = talkWith(life, name).sort(byDay);
  const asked = its.length ? talk.findLast((line) => HAS_CASH.test(line.theirs) && its.every((stem) => hasStem(line.theirs, stem))) : undefined;
  const paid = asked && talk.find((line) => line.day >= asked.day && daysFrom(asked.day, line.day) < 21 && SENT.test(line.mine) && !/\?/u.test(line.mine));
  if (!asked || !paid) return null;
  return paid === asked ? by(paid, russian) : by(paid, russian, { before: `${stop(quoted(asked, russian))} ${russian ? 'Потом: ' : 'Then: '}`, also: [asked.entry] });
}

// ---------- what something cost ----------

const OF_PRICE = new Set(stemsOf('cost costs price paid pay charge charged spend spent money much run set buy bought dollars total they get got took taking want ouch finally стоило стоил стоит стоимость цена почем встали заплатила заплатил плата отдала отдал обошлась обошелся обошлось потратила потратил вышло вышла купила купил денег деньги become becoming get need learn'));
const ASKS_PRICE = /^(?:how much (?:money )?(?:is|was|were|are) (?!i |we |he |she |they |you |it$|it now|left)|how much (?:money )?(?:did|do|does|have) (?:(?:i|we|it|they) )?(?:cost|pay|paid|spend|spent|charge|give|gave)(?: (?:me|us|for|on))*|how much (?:did|does|do) .+ (?:cost|run|set me back)|what (?:did|does) .+ cost|what did (?:i|we) pay for|(?:what(?: was|'s| is|s) )?the price of|(?:сколько|скока) (?:денег )?(?:(?:я|мы|мне|нам) )?(?:стоил\p{L}*|стоит|обош\p{L}+|вышл\p{L}*|заплатил\p{L}*|отдал\p{L}*|потратил\p{L}*)|(?:во сколько|за сколько) (?:(?:я|мы|мне|нам) )?(?:обош\p{L}+|купил\p{L}*|продал\p{L}*|взял\p{L}*)|(?:почем|цена) |во сколько (?:мне |нам )?встал\p{L}* |.+ (?:сколько стоил\p{L}*|во сколько обош\p{L}+)$)/u;
/** A sum said as a price: it says so itself, or stands after a word for it. */
const SAID_PRICE = new RegExp(`${MONEY}|(?<lead>${S}(?:cost\\p{L}*|paid|pay|price|bill|came to|ran me|charg\\p{L}+|quoted?|стоил\\p{L}*|стоит|обош\\p{L}+|вышл\\p{L}*|заплатил\\p{L}*|отдал\\p{L}*|цена|взяли) (?:me |us |about |around |like |only |мне |нам |нас |около |где-то )*)(?=\\d{2})${SUM}|(?<lead2>${S}(?:for|total|за|всего) )(?=\\d{3})${SUM}`, 'giu');
const HOW_MUCH = /(?<!\p{L})(?:how much|what did (?:it|they|that) (?:cost|charge)|сколько|почем|почём|цена)(?!\p{L})/iu;
/** "All fixed. 1250. Never again": a number that is all of a sentence. */
const ALONE = new RegExp(`(?:^|[.!?…]\\s+)(?<sum>${NO_YEAR}(?:\\d{1,3}(?:[ ,]\\d{3})+|\\d{3,6}))(?=\\s*(?:[.!?…]|$))`, 'u');
type Price = { line: Line; piece: string; /** it answers "how much" */ asked: boolean };
/** A price I told with no thing beside it, in a talk about one: "what did they take?" "1250". */
function priceIn(line: Line): Price | null {
  const mine = line.mine && !/\?\s*$/u.test(line.mine) ? line.mine : '';
  const asks = mine ? sentences(line.theirs).find((one) => HOW_MUCH.test(one)) : undefined;
  // "how much was the car?" is about the car
  const asked = asks !== undefined && contentOf(asks).every((stem) => OF_PRICE.has(stem));
  const piece = asked ? new RegExp(SUM, 'iu').exec(mine)?.[0] : mine.split(/\s+/u).length < 10 && !asks ? ALONE.exec(mine)?.groups?.sum ?? HAS_MONEY.exec(mine)?.[0] : undefined;
  return piece && /\d{2}/u.test(piece) ? { line, piece, asked } : null;
}
/** Between a thing and its sum: "the tent was about", «палатка обошлась мне в», "a pen and a phone for a total of". */
const THEN_SUM = /(?:^|[\s:(–\u2014=-])(?:costs?|costing|was|is|were|are|for|at|worth|total(?:s|ed|led)?|c[ao]mes? to|ran|set|paid|priced?|стоит|стоят|стоил\p{L}*|за|по|цена|обош\p{L}+|вышл\p{L}*|встал\p{L}*)(?: (?:me|us|back|about|around|like|only|just|a|an|total|of|exactly|almost|nearly|over|under|to|is|was|мне|нам|всего|ровно|где-то|около|примерно|почти|лишь|только|в|за|на|аж|целых))*[\s~≈:]*$/iu;
/** Between a sum and its thing: "300 for the tent", «40 тысяч вышло за все двери», "a $300 tent". */
const SUM_THEN = /^\s*(?:\([^)]{1,40}\)\s*)?(?:(?:total|altogether|вышло|вышла|ушло|отдал\p{L}*|заплатил\p{L}*|стоил\p{L}*|взяли) )*(?<by>for|за|on|на|to)(?: (?:\d|\p{L}[\p{L}\d'’-]*)){0,4}[\s"«“]+$|^[\s-]$/iu;
const SPENT = /(?<!\p{L})(?:spent|spend|paid|gave|потрат\p{L}+|ушло|заплатил\p{L}*|отдал\p{L}*)(?!\p{L})/iu;
/** "paid 300 for the repair": the sum of another thing. */
const FOR_OTHER = /^\s*(?:\([^)]*\)\s*)?(?:for|за|на) (?!(?:it|this|that|them|both|all|each|two|three|one|a|an|the (?:whole|night|week|month|day|pair|set|two)|everything|me|us|him|her|н[её]\p{L}{0,2}|них|вс[её]|двоих|троих|одн\p{L}+|сутки|ночь|месяц|день|час|неделю|штуку|раз|год)(?!\p{L}))/iu;
const IT = /^(?:it|it's|its|they|that|that's|this|which|he|she|он|она|оно|они|это|котор\p{L}+|мне|нам|me|us|i|we|я|мы)$/iu;
/** The words between a thing and its sum tell of nothing else that may have cost it: "the doors are done, the parking was 40". */
function onlyIt(between: string, bought = false): boolean {
  // "Bought a bike: Green, 120 euros"
  if (bought && between.length < 40 && !/\d|(?<!\p{L})(?:and|with|for|и|с|за)(?!\p{L})/iu.test(between)) return true;
  if (/\d|(?<!\p{L})(?:not|никак|не)(?!\p{L})/iu.test(between) || !THEN_SUM.test(between)) return false;
  const parts = between.replace(THEN_SUM, '').split(/[,;]|(?<=\s)(?:and|but|so|и|а|но|зато)(?=\s)/iu);
  const rest = (parts[parts.length - 1].match(/[\p{L}'’-]+/gu) ?? []).filter((word) => !IT.test(word));
  return parts.length > 1 ? !rest.length : rest.length < 5;
}
/** The price that stands by a thing in a text: "the tent was 300", "300 for the tent", or "It was 300" right after it. */
function priceBy(text: string, isIt: ((word: string) => boolean)[], paid: boolean): string | null {
  const all = sentences(text);
  for (const [i, one] of all.entries()) {
    if (/\?\s*$/u.test(one)) continue;
    const at = isIt.map((is) => [...one.matchAll(/\p{L}+/gu)].filter(([word]) => is(word)));
    if (at.some((some) => !some.length)) continue;
    const names = at.flat().filter(({ index }) => !/(?<!\p{L})(?:without|instead of|besides|без|вместо|кроме)(?: \p{L}+)?\s$/iu.test(one.slice(0, index)));
    let best: { piece: string; far: number } | null = null;
    for (const found of everyMatch(SAID_PRICE, one)) {
      const lead = (found.groups?.lead ?? found.groups?.lead2 ?? '').length;
      const from = found.index + lead;
      const until = found.index + found[0].length;
      for (const name of names) {
        const start = name.index;
        const end = start + name[0].length;
        const first = start < from;
        const far = first ? from - end : start - until;
        if (far < 0 || far > 110 || (best && best.far <= far)) continue;
        const between = first ? one.slice(end, from) : one.slice(until, start);
        const before = one.slice(0, Math.min(start, from));
        const by = first ? null : SUM_THEN.exec(between);
        // "paid the plumber 300", "Tent: 300"
        const beside = first && /^[\s:(–\u2014=~-]*$/u.test(between) && (/[:(–\u2014=-]/u.test(between) || one.length < 60 || /(?:paid|gave|sent|заплатил\p{L}*|отдал\p{L}*)(?: \p{L}+){0,2} $/iu.test(before));
        const fits = first ? beside || (onlyIt(between, /(?<!\p{L})(?:bought|купил\p{L}?|куплен\p{L}?)(?!\p{L})/iu.test(before)) && !FOR_OTHER.test(one.slice(until))) : !!by && (!/^(?:on|на|to)$/iu.test(by.groups?.by ?? '') || SPENT.test(before.slice(-40)));
        // asked what I paid, "tickets cost 200 these days" tells of no ticket of mine
        if (!fits || (paid && /(?<!\p{L})(?:costs?|стоит|стоят)(?!\p{L})/iu.test(`${between} ${found[0].slice(0, lead)}`))) continue;
        best = { piece: found[0], far };
      }
    }
    if (best) return best.piece;
    const next = all[i + 1];
    if (!next || next.split(/\s+/u).length > 9 || !names.length) continue;
    const said = ALONE.exec(next)?.groups?.sum ?? everyMatch(SAID_PRICE, next).find((found) => onlyIt(` ${next.slice(0, found.index + (found.groups?.lead ?? found.groups?.lead2 ?? '').length)}`) && !FOR_OTHER.test(next.slice(found.index + found[0].length)))?.[0];
    if (said && (next.match(/[\p{L}'’-]+/gu) ?? []).filter((word) => !IT.test(word)).length < 6) return said;
  }
  return null;
}
const PAID_SELF = /(?<!\p{L})(?:(?:i|we) (?:pay|paid|spen[dt]|give|gave)|заплатил\p{L}*|потратил\p{L}*|отдал\p{L}*|купил\p{L}*)(?!\p{L})/u;
/** "he paid 300 for his tent" */
const BY_OTHER = re('(?:he|she|they|он|она|они) (?:\\p{L}+ )?(?:paid|bought|got|spent|купил\\p{L}?|заплатил\\p{L}?|отдал\\p{L}?|взял\\p{L}?|потратил\\p{L}?)');
/** What the question asks the price of, the lines about it, and the ones with a price, the best first. */
function costs(q: string, question: string, life: LeadLife, others: Who[]): { best: { price: Price; about: Line; tier: number }[]; about: Line[] } | null {
  const words = q.split(' ');
  const its = thingsIn(q, words, others).things.filter(({ stem, number }) => !number && !OF_PRICE.has(stem));
  if (!its.length || its.length > 4) return null;
  // "the C4 permit", "the X5": a name with a number in it is asked for as it is
  const exact = words.filter((word) => /\d/u.test(word) && /\p{L}/u.test(word) && !/^\d+(?:st|nd|rd|th|s|k|й|го|м|е|х)$/u.test(word));
  const months = monthsAsked(question, life.today);
  const at = linesOfThings(its, life.found);
  const about: { line: Line; how: number }[] = [];
  for (const [entry, first] of at[0]) {
    if (entry.day > life.today || (months && (monthAt(entry.day) < months[0] || monthAt(entry.day) > months[1]))) continue;
    const how = Math.min(first, ...at.slice(1).map((lines) => lines.get(entry) ?? 0));
    const line = how > 0 ? lineOf(entry) : null;
    if (line && exact.every((word) => entry.text.toLowerCase().replace(/(?<=\p{L})-(?=\d)/gu, '').includes(word)) && !(line.group && !line.mine) && others.every((who) => who.name === line.by || who.name === line.to || namesThem(who, entry.text))) about.push({ line, how });
  }
  if (about.length > 900) about.splice(0, about.length, ...about.filter(({ how }) => how >= 0.8));
  if (!about.length || about.length > 900) return null;
  const known = new Map<string, boolean>();
  const isIt = its.map((thing, i) => (word: string) => { const key = `${i} ${word}`; let is = known.get(key); if (is === undefined) known.set(key, (is = stemsOf(word).some((stem) => alike(thing.stem, thing.root, thing.groups, stem) >= 0.8))); return is; });
  const best: { price: Price; about: Line; tier: number }[] = [];
  const paid = PAID_SELF.test(q);
  for (const { line, how } of about) {
    if (how < 0.8 || !line.mine || !MAY_SUM.test(line.mine)) continue;
    const piece = priceBy(line.mine, isIt, paid);
    if (piece && (others.length > 0 || !(BY_OTHER.test(line.mine) || notOfMe(line, life)))) { best.push({ price: { line, piece, asked: false }, about: line, tier: 4 }); continue; }
    // "how much was the tent?" "about 300"
    const asks = sentences(line.theirs).find((one) => HOW_MUCH.test(one) && isIt.every((is) => (one.match(/\p{L}+/gu) ?? []).some(is)));
    const sum = asks && ([...line.mine.matchAll(SAID_PRICE)][0]?.[0] ?? HAS_SUM.exec(line.mine)?.[0]);
    if (sum && /\d{2}/u.test(sum)) best.push({ price: { line, piece: sum, asked: true }, about: line, tier: 4.1 });
  }
  // what was said right after it to the same person, when that talk was short
  if (!best.length) for (const { line, how } of about) {
    if (line.own || line.group || line.day.length !== 10) continue;
    const talk = talksOf(life, chatOf(line) as string);
    const some = daysOf(talk, line.day, addDays(line.day, 3));
    if (some.length > 14) continue;
    for (const [n, next] of some.entries()) {
      const price = next.entry === line.entry ? null : priceIn(next);
      const gap = daysFrom(line.day, next.day);
      const offered = /(?<!\p{L})(?:offer|предлож\p{L}+)(?!\p{L})/iu.test(line.mine) && /(?<!\p{L})(?:took it|accepted|said yes|согласил\p{L}+|приняли)(?!\p{L})/iu.test(next.mine);
      if (price && (offered || (gap === 0 && (price.asked ? n < 9 : n < 4)) || (price.asked && gap < 2))) best.push({ price, about: line, tier: (price.asked ? 3 : 2) - gap * 0.3 + (how >= 0.8 ? 0.2 : 0) });
    }
  }
  best.sort((a, b) => b.tier - a.tier || byDay(b.price.line, a.price.line));
  return { best, about: about.map(({ line }) => line) };
}
/** The talk with somebody in its order, once for each. */
const TALKS = new WeakMap<Entry[], Map<string, Line[]>>();
function talksOf(life: LeadLife, name: string): Line[] {
  let had = TALKS.get(life.found);
  if (!had) TALKS.set(life.found, (had = new Map()));
  let its = had.get(name);
  if (!its) had.set(name, (its = talkWith(life, name).sort(byDay)));
  return its;
}
/** The lines of a talk from one day to another. A talk of years has too many to go through for each line. */
function daysOf(talk: Line[], from: string, until: string): Line[] {
  let [first, high] = [0, talk.length];
  while (first < high) { const middle = (first + high) >> 1; if (talk[middle].day < from) first = middle + 1; else high = middle; }
  let end = first;
  while (end < talk.length && talk[end].day <= until) end += 1;
  return talk.slice(first, end);
}
const OF_COST = /(?<!\p{L})(?:cost|price|pay|paid|spen[dt]|charge|set me back|стоил\p{L}*|стоит|обош\p{L}+|заплат\p{L}+|отдал\p{L}*|потрат\p{L}+|почем|цена|за сколько|во сколько)(?!\p{L})/u;
/** "How much was the roof?": the line that has it and a sum, or the sum in the same talk, "And the price?" "9200". */
function whatItCost(q: string, question: string, life: LeadLife, others: Who[], found: Reply, russian: boolean): FromLines | null {
  if (!ASKS_PRICE.test(q)) return null;
  const all = costs(q, question, life, others);
  const [first] = all?.best ?? [];
  if (first) return by(first.price.line, russian, { piece: first.price.piece, before: first.about.entry === first.price.line.entry ? '' : `${stop(quoted(first.about, russian))} ${russian ? 'Потом: ' : 'Then: '}`, also: [first.about.entry, ...(all?.best ?? []).slice(1).map(({ price }) => price.line.entry)] });
  // a line about it with no sum in it is no price
  const told = found.kind === 'answer' && found.from !== 'counted' ? quoteIn(found.say) : null;
  return (OF_COST.test(q) || all) && (sumless(found) || (told !== null && all?.about.some(({ mine }) => mine.length > 9 && told.includes(mine.slice(0, 30))))) ? nothing(russian, found.kind === 'answer' ? found.lines : []) : null;
}
/** An answer by a line that has no sum. */
const sumless = (found: Reply): boolean => found.kind === 'answer' && found.from !== 'counted' && !HAS_SUM.test(quoteIn(found.say).replace(/(?<!\d)\d(?!\d)/gu, ''));

const GOT_DONE = /^(?:when|what (?:day|month|year)) did (?:i|we) (?:get|have) (?:the |my |our )?(?<what>.+?) (?:done|fixed|replaced|redone|repaired|installed|put in|painted|remodeled)$/u;
/** "When did I get the roof done?": the day of my calendar beside the talk where I told what it cost. */
function whenDone(q: string, question: string, life: LeadLife, others: Who[], russian: boolean): FromLines | null {
  const what = GOT_DONE.exec(q)?.groups?.what;
  const all = what ? costs(what, question, life, others) : null;
  const [first] = all?.best ?? [];
  if (!all || !first) return null;
  const day = all.about.find(({ entry }) => entry.kind === 'calendar' && daysFrom(first.about.day, entry.day) > -4 && daysFrom(first.about.day, entry.day) < 21);
  return by(day ?? first.about, russian, { also: [first.about.entry, first.price.line.entry] });
}

// ---------- homes ----------

type Home = { line: Line; piece: string; /** says more than that I moved */ says: boolean };
const FILLER = "(?:мы|я|опять|снова|наконец(?: то)?|вчера|сегодня|уже|ура|и|ну|вот|все|всё|а|официально|только что|кстати|короче|тут|today|finally|just|we|i|so|and|ok|omg|officially|again|yesterday|we have|i have|we've|i've|also)";
const MOVED_IN = new RegExp([
  `(?:^|[.!?;:,\\n]\\s*|${S}(?:i|we|i've|we've|i have|we have|and|finally|just) )(?:${FILLER} )*moved(?= (?:in${E}|into|to (?!tears)|here|again|out of|back)|[!. ]*(?:again)?[!.]*$)`,
  `${S}(?:got the keys(?! to (?:the )?(?:car|truck))|first night (?:in|at) (?:the|our|my) (?:new )?(?:apartment|flat|house|home|place)|(?:i|we) (?:rented|bought|signed (?:a|the) lease (?:on|for)|closed on|found) (?:an?|the|our|my) (?:\\p{L}+ ){0,2}(?:apartment|flat|house|home|condo|studio)|(?:our|my) new (?:apartment|flat|house|home|place)(?! (?:is )?(?:next|will)))`,
  `(?:^|[.!?;:,\\n]\\s*|${S}(?:мы|я) )(?:${FILLER} )*(?:переехал[аи]?|въехал[аи]?|заселил(?:ись|ась|ся)|перебрал(?:ись|ась|ся))${E}`,
  `${S}(?:жив[уёе]м?|живем|живём) (?:пока|теперь|сейчас|временно) (?:у|в|на)|${S}(?:мы|я) (?:сняли|сняла|снял|купили|купила|купил) (?:\\p{L}+ ){0,2}(?:квартиру|дом|комнату|студию)|${S}(?:наша|моя) новая квартира${E}|${S}получил[аи]? ключи(?! от (?:машин|авто))`,
].join('|'), 'iu');
/** A title of my calendar is all there is: "MOVING DAY", «переезд», "house closing". */
const MOVE_DAY = /^(?:the )?(?:mov(?:e|ing)(?:[ -](?:in|day|to .+))*|(?:house|apartment|home) closing|closing(?: day)?|переезд|переезжаем|заселение|новоселье)[ !.]*$/iu;
const NOT_A_MOVE = /^\P{L}*(?:\p{L}+ )*?(?:moved (?:to (?:tears|a new (?:role|team|desk)|monday|tuesday|wednesday|thursday|friday|next|another day)|back to (?:monday|tuesday|wednesday|thursday|friday))|переехал\p{L}? (?:на (?:понедельник|вторник|сред|четверг|пятниц|другой день)|машин\p{L}*|трамва\p{L}*))/iu;
const FLOOR = /(?<!\p{L})(?:(?:\d{1,2}(?:st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|top|ground) floor|floor \d{1,2}|(?:\d{1,2}(?:-?(?:й|ый|ом|м))?|перв\p{L}+|втор\p{L}+|трет\p{L}+|четв[её]рт\p{L}+|пят\p{L}+|шест\p{L}+|седьм\p{L}+|восьм\p{L}+|девят\p{L}+|десят\p{L}+|последн\p{L}+|одиннадцат\p{L}+|двенадцат\p{L}+) этаж\p{L}*|этаж \d{1,2})(?!\p{L})/iu;
const MEMORY = /(?<!\p{L})(?:years? (?:since|ago|after|later)|remember|anniversary|лет (?:назад|с тех)|год назад|вспомн\p{L}*)(?!\p{L})/iu;
/** Each time I came to a new home, by my own lines, the oldest first. */
const homesTold = inSteps(function* (life: LeadLife): Generator<void, Home[]> { return yield* eachOf(yield* linesOnSteps(life, /^(?:mov|key|closing|close|clos|apartment|flat|rent|hous|home|leas|night|place|studio|переех|переезд|переезж|въех|засел|перебр|жив|сня|сним|куп|ключ|квартир|новосел)/u), 10, (line): Home[] => {
  if (!line.mine || line.group || line.day.length < 7 || /^@|\?\s*$/u.test(line.mine)) return []; // "@ann I moved in without a bed" answers somebody
  if (line.entry.kind === 'calendar') { const title = MOVE_DAY.exec(line.mine.trim())?.[0]; return title ? [{ line, piece: title, says: false }] : []; }
  const head = line.mine.split(/\s+/u).slice(0, 45).join(' ');
  const found = MOVED_IN.exec(head);
  if (!found || NOT_A_MOVE.test(head.slice(found.index, found.index + 60)) || notOfMe(line, life)) return [];
  const before = head.slice(0, found.index).split(SENTENCE).pop() ?? '';
  if (MEMORY.test(before) || /^[^.!?]{0,25}(?<!\p{L})(?:hotel|hostel|airbnb|отел\p{L}*|хостел\p{L}*|гостиниц\p{L}*|last (?:year|spring|summer|fall|winter|\p{L}+ber|march|may|june)|в прошлом)(?!\p{L})/iu.test(head.slice(found.index + found[0].length)) || /(?<!\p{L})(?:if|when|since|before|after|until|almost|nearly|если|когда|как|пока не|чуть не|того|тех пор)\s*(?:i|we|я|мы)?\s*$/iu.test(before)) return [];
  const rest = stemsOf(head.replace(found[0], ' ').replace(FLOOR, ' ')).filter((stem) => stem.length > 2 && !/^(?:today|again|new|нов|сво|сегодн|опят|тепер|комнат|балкон|room|key|apartment|квартир)/u.test(stem));
  return [{ line, piece: found[0].replace(/^[^\p{L}]+/u, '').trim(), says: rest.length > 0 }];
}); });
/** The moves with days or weeks between them as one: "moving day" and "in our new place at last" of the same week. */
function movesOf(life: LeadLife): Home[][] {
  const out: Home[][] = [];
  for (const one of homesTold(life)) {
    if (one.line.day > life.today) continue;
    const last = out[out.length - 1];
    if (last && daysFrom(last[0].line.day, one.line.day) <= 25) last.push(one); else out.push([one]);
  }
  return out;
}
/** The line of a move that says the most: where it is, and not only that it was. */
const fullest = (some: Home[]): Home => some.find(({ says, line }) => says && FLOOR.test(line.mine)) ?? some.find(({ says }) => says) ?? some[0];
const OUR_FLOOR = re("(?:we|i)(?:'re|'m| are| am)? (?:\\p{L}+ )?(?:live|living|on|moved)|our (?:apartment|place|floor|building)|my (?:apartment|place|floor)|мы (?:\\p{L}+ )?жив[её]м|живем|живём|я живу|наш(?!л|[её]л)\\p{L}* этаж\\p{L}*|наш(?!л|[её]л)\\p{L}* квартир\\p{L}+|no elevator|без лифта|made it to");

const ASKS_FLOOR = /(?<!\p{L})(?:what|which) floor (?:do|did|are|was|were|am) (?:i|we)(?!\p{L})|^what floor (?:is|was) (?:my|our)|(?<!\p{L})(?:на )?как(?:ом|ой) (?:у нас |у меня |мы |я )?этаже?(?: (?:мы|я|у нас|у меня|наш(?!л|[её]л)\p{L}*|живем|живу|жили|жил[аи]?|сейчас|теперь|квартира))*$/u;
const ASKS_AREA = /(?<!\p{L})(?:what|which) (?:neighborhood|neighbourhood|area|district|part of (?:town|the city)|borough) (?:do|did|are|was|were|am) (?:i|we) (?:now |currently )?(?:live|living|in|stay\p{L}*)|(?<!\p{L})в как(?:ом|ой) (?:районе|части города|округе)(?: (?:мы|я|сейчас|теперь|тогда))* (?:жив\p{L}+|жил[аи]?)(?: (?:мы|я|сейчас|теперь))*/u;
/** "What floor do we live on?": the last move that says it, when no other came after it. */
function whereWeLive(q: string, question: string, life: LeadLife, found: Reply, russian: boolean): FromLines | null {
  const floor = ASKS_FLOOR.test(q);
  if (!floor && !ASKS_AREA.test(q)) return null;
  const moves = movesOf(life);
  const months = monthsAsked(question, life.today);
  const past = /(?<!\p{L})(?:did|was|were|жил[аи]?|был[аи]?)(?!\p{L})/u.test(q);
  if (floor) {
    const told = linesOn(life, /^(?:floor|етаж)/u).filter((line) => line.day <= life.today && FLOOR.test(line.mine) && !line.group && !/\?\s*$/u.test(line.mine) && (OUR_FLOOR.test(line.mine) || MOVED_IN.test(line.mine)) && !notOfMe(line, life)).map((line) => ({ line }));
    const its = atTime(told, months, 60)?.line;
    if (!its) return found.kind === 'answer' && !FLOOR.test(quoteIn(found.say)) ? nothing(russian) : null;
    const later = moves.filter(([{ line }]) => daysFrom(its.day, line.day) > 25);
    // that was the home before
    if (!past && !months && later.length) return nothing(russian, [fullest(later[later.length - 1]).line.entry, its.entry]);
    return by(its, russian, { piece: FLOOR.exec(its.mine)?.[0], also: later.slice(0, 1).map(([{ line }]) => line.entry) });
  }
  const place = placeAsked(question);
  const some = moves.filter(([{ line }]) => (!place.known.length || inTown(line, place, life)) && (!months || monthAt(line.day) <= months[1]));
  const last = some[some.length - 1];
  if (!last) return null;
  const its = fullest(last);
  return its.says ? by(its.line, russian, { piece: its.piece, also: some.slice(0, -1).reverse().map((one) => fullest(one).line.entry) }) : nothing(russian, [its.line.entry]);
}

const I_MOVE = /(?<!\p{L})(?:i|we|i'm|we're|i've|we've|я|мы)(?!\p{L})[^.!?]{0,20}(?<!\p{L})(?:mov|перее)/iu;
const WHEN_MOVED = /^(?:when|what (?:day|month|year)) did (?:i|we) (?:last )?move(?: in| here| houses| apartments| homes| into (?:this|our|my)(?: \p{L}+)? (?:apartment|house|place|flat|home))?$|^when was (?:my|our|the) (?:last )?move$|^(?:а )?когда (?:мы |я )?(?:последний раз )?(?:переезжал[аи]?|переехал[аи]?)(?: сюда| в эту квартиру| в этот дом)?(?: мы| я)?$|^когда был (?:наш |мой |последний )?переезд$/u;
/** "When did we move?": to this town, and into this home. */
function whenMoved(q: string, life: LeadLife, found: Reply, russian: boolean): FromLines | null {
  if (!WHEN_MOVED.test(q)) return null;
  const moves = movesOf(life);
  const last = moves[moves.length - 1];
  // "did the hearing get moved?" is no move of mine
  if (!last) return found.kind === 'answer' && found.from !== 'counted' && !I_MOVE.test(quoteIn(found.say)) ? nothing(russian) : null;
  const its = fullest(last);
  const town = townNow(life);
  const say = town && !/(?<!\p{L})(?:apartment|house|place|flat|home|last|квартиру|дом|последний)(?!\p{L})/u.test(q) ? (russian ? `${ru.placeRu(town.name)}: с ${full(town.since, true, true)}. ` : `${town.name} since ${full(town.since, false)}. `) : '';
  return by(its.line, russian, { piece: its.piece, before: say && daysFrom(town?.since ?? '', its.line.day) > 45 ? `${say}${russian ? 'Последний переезд: ' : 'The last move: '}` : say, also: moves.slice(0, -1).reverse().map((some) => fullest(some).line.entry) });
}
/** The town I live in and since which month, when another was before it. */
function townNow(life: LeadLife): { name: string; since: string } | null {
  const homes = [...(life.homes ?? new Map<string, string>())].sort(([a], [b]) => (a < b ? -1 : 1));
  let n = homes.length - 1;
  if (n < 1) return null;
  while (n > 0 && homes[n - 1][1] === homes[homes.length - 1][1]) n -= 1;
  return n > 0 ? { name: homes[n][1], since: homes[n][0] } : null;
}

const MOVED_TO = /^(?:when|what (?:day|month|year)) did (?:i|we) (?:first |finally )?(?:move|relocate) to (?<town>.+)$|^(?:а )?когда (?:я |мы )?(?:переехал[аи]?|переезжал[аи]?|перебрал\p{L}+) (?:я |мы )?(?:жить )?в (?<town2>.+)$/u;
/** "When did we move to Leeds?": a move of mine that names it, and never a line that only names the town. */
function movedTo(q: string, life: LeadLife, found: Reply, russian: boolean): FromLines | null {
  const said = MOVED_TO.exec(q)?.groups;
  const town = said?.town ?? said?.town2;
  if (!town || (found.kind === 'answer' && found.from === 'counted')) return null;
  const place = placeAsked(cap(town));
  const stems = [...new Set([...place.stems, ...(place.known.length ? [] : stemsOf(town))])];
  const its = stems.length ? homesTold(life).find(({ line }) => line.day <= life.today && sentences(line.mine).slice(0, 2).some((one) => MOVED_IN.test(one) && stems.some((stem) => hasStem(one, stem)))) : undefined;
  if (its) return by(its.line, russian, { piece: its.piece });
  return found.kind === 'answer' && !I_MOVE.test(quoteIn(found.say)) ? nothing(russian) : null;
}

const WHEN_SIGNED = /^(?:when|what (?:day|month|year)) did (?:i|we) (?<verb>sign|get|rent|buy|close on|find) (?<what>.*(?<!\p{L})(?:lease|apartment|flat|house|condo|place)(?!\p{L}).*)$|^когда (?:мы |я )?(?<verb2>снял[аи]?|подписал[аи]?|купил[аи]?|нашл[аи]|оформил[аи]?) (?:мы |я )?(?<what2>.*(?:квартир|договор|дом|аренд)\p{L}*.*)$/u;
const SIGNED = re("signed (?:the|a|our|my) (?:new )?(?:lease|contract)|(?:i|we) (?:rented|leased) (?:an?|the|our|my) (?:\\p{L}+ ){0,2}(?:apartment|flat|house|place|studio)|подписал[аи]? (?:\\p{L}+ )?договор|(?:сняли|сняла|снял) (?:\\p{L}+ ){0,2}(?:квартиру|дом|комнату|студию)");
const BOUGHT = re('(?:i|we) (?:bought|closed on) (?:an?|the|our|my) (?:\\p{L}+ ){0,2}(?:apartment|flat|house|condo|home|place)|(?:house|home) closing|(?:мы|я) (?:купили|купила|купил) (?:\\p{L}+ ){0,2}(?:квартиру|дом)|купили (?:квартиру|дом)');
/** "When did we get the Leeds apartment signed?" */
function whenSigned(q: string, question: string, life: LeadLife, russian: boolean): FromLines | null {
  const said = WHEN_SIGNED.exec(q)?.groups;
  if (!said) return null;
  const buys = /^(?:buy|close|куп)/u.test(said.verb ?? said.verb2);
  const place = placeAsked(question);
  const rest = stemsOf(said.what ?? said.what2).filter((stem) => !place.stems.has(stem) && !/^(?:leas|apartment|flat|hous|condo|place|sign|new|first|квартир|договор|дом|аренд|нов)/u.test(stem));
  const months = monthsAsked(question, life.today);
  const all = linesOn(life, /^(?:leas|sign|rent|apartment|hous|bought|buy|close|closing|contract|квартир|договор|сня|сним|куп)/u).filter((line) => line.mine && line.day <= life.today && !line.group && !/\?\s*$/u.test(line.mine) && (buys ? BOUGHT : SIGNED).test(line.mine) && (line.entry.kind === 'calendar' || !notOfMe(line, life))
    && (!months || (monthAt(line.day) >= months[0] && monthAt(line.day) <= months[1])) && rest.every((stem) => hasStem(line.entry.text, stem)) && (!place.known.length || [...place.stems].some((stem) => stemsOf(line.entry.text).includes(stem)) || inTown(line, place, life)));
  const its = all.findLast((line) => line.own && /sign|подпис/iu.test(line.mine)) ?? all.findLast((line) => line.own) ?? all[all.length - 1];
  const piece = (/(?<!\p{L})(?:sign|подпис)/u.test(q) ? /(?<!\p{L})(?:signed (?:the|a|our|my) \p{L}+(?: \p{L}+)?|подписал\p{L}* (?:\p{L}+ )?договор)/iu.exec(its?.mine ?? '')?.[0] : undefined) ?? (buys ? BOUGHT : SIGNED).exec(its?.mine ?? '')?.[0];
  return its ? by(its, russian, { piece, also: all.filter((line) => line !== its).reverse().map(({ entry }) => entry) }) : null;
}

const WHOSE_HOME = /^whose (?:apartment|flat|house|place) (?:did|do|are|were) (?:i|we) (?:rent|live|living|stay|staying)|^ч(?:ью|ьей|ья) (?:это )?(?:квартир|комнат|дом)\p{L}* (?:мы |я )?(?:сняли|сняла|снял|снимали|снимала|снимал|снимаем|снимаю)(?!\p{L})/u;
const OF_WHOM = /(?<!\p{L})(?:сняли|сняла|снял|снимали|снимаем|снимаю|живем в|живём в) \p{Lu}\p{L}+(?:ин|ов|ев)(?:у|ой|ую)? (?:квартир|комнат|дом)\p{L}*|(?<!\p{L})(?:rented|renting|staying (?:at|in)|living (?:at|in)|moved into) \p{Lu}\p{L}+['’]s (?:old )?(?:apartment|flat|place|house)/u;
/** "Whose apartment did we rent that winter?" */
function whoseHome(q: string, question: string, life: LeadLife, russian: boolean): FromLines | null {
  if (!WHOSE_HOME.test(q)) return null;
  const months = monthsAsked(question, life.today);
  const all = linesOn(life, /^(?:снял|сняла|сня|снима|сним|жив|rent|stay|live|living|mov)/u).filter((line) => line.day <= life.today && !line.group && OF_WHOM.test(line.mine) && (!months || (monthAt(line.day) >= months[0] - 1 && monthAt(line.day) <= months[1] + 1)));
  const its = all[all.length - 1];
  return its ? by(its, russian, { piece: OF_WHOM.exec(its.mine)?.[0], also: all.slice(0, -1).reverse().map(({ entry }) => entry) }) : null;
}

const HOW_MANY_HOMES = /^how many (?:different )?(?:apartments|flats|places|homes|houses) (?:have|did|has) (?:i|we)(?: (?:ever|already))? (?:live[ds]?|rent(?:ed)?|had|have|chang(?:e|ed)|go through)(?: in| at)?|^how many times (?:have|did) (?:i|we) (?:ever )?moved? (?:in|within|around|inside) |^(?:сколько|скольки) (?:раз )?(?:мы |я )?(?:квартир\p{L}*|жиль\p{L}*|домов) (?:мы |я |у нас |уже )*(?:сменил\p{L}*|поменял\p{L}*|снимал\p{L}*|сняли|было|меняли)|^сколько раз (?:мы |я )?(?:уже )?переезжал[аи]? (?:в|по|внутри) /u;
/** "How many apartments have we had in Leeds?": each move by its line, as far as my lines go. */
function howManyHomes(q: string, question: string, life: LeadLife, russian: boolean): FromLines | null {
  if (!HOW_MANY_HOMES.test(q)) return null;
  const place = placeAsked(question);
  const all = movesOf(life).filter((one) => { const { line } = fullest(one); return !place.known.length || inTown(line, place, life); });
  // where my notes tell of the moves, "I moved" in a chat may be about anything
  const noted = all.filter((one) => one.some(({ line }) => line.own));
  const some = (noted.length > 2 ? noted : all).map(fullest);
  if (some.length < 2 || some.length > 12) return null;
  const shown = some.slice(-4);
  const rest = some.length > shown.length ? (russian ? ' Последние: ' : ' The last ones: ') : ' ';
  return { reply: { kind: 'answer', from: 'counted', sure: true, say: `${russian ? `По моим словам видно ${some.length}.` : `I can see ${some.length} by my own lines.`}${rest}${shown.map(({ line, piece }) => stop(quoted(line, russian, piece))).join(' ')}`, lines: shown.slice(0, 3).map(({ line }) => line.entry), rest: some.slice(0, -4).map(({ line }) => line.entry) }, uses: some.map(({ line }) => line.entry) };
}

const LIVED_HERE = /^(?:how long (?:have|has) (?:i|we)(?: been)? (?:live[ds]?|living|been)(?: (?:in|at))? (?:here|(?:this|our|my)(?: current)? (?:apartment|flat|house|home|place|building))|since when (?:do|have) (?:i|we) live[ds]? (?:here|in this .+))$|^(?:(?:как давно|сколько(?: лет| времени)?|давно ли|с каких пор) (?:(?:мы|я|уже|тут|здесь|в этой квартире|в этом доме|в нашей квартире) )*(?:жив\p{L}+)(?: (?:мы|я|уже|тут|здесь|в этой квартире|в этом доме|в нашей квартире))*)$/u;
/** "How long have we lived here?": in the town since that month, in this home since the last move. */
function livedHere(q: string, life: LeadLife, russian: boolean): FromLines | null {
  if (!LIVED_HERE.test(q) || (russian && !/(?<!\p{L})(?:тут|здесь|этой|этом|нашей)(?!\p{L})/u.test(q))) return null;
  const moves = movesOf(life);
  const last = moves[moves.length - 1];
  if (!last) return null;
  const its = fullest(last);
  const town = /(?<!\p{L})(?:apartment|flat|house|home|place|building|квартире|доме)(?!\p{L})/u.test(q) ? null : townNow(life);
  if (!town) return by(its.line, russian, { piece: its.piece, before: `${cap(howLong(whole(its.line.day), life.today, null, russian))}. ` });
  const span = cap(howLong(whole(town.since), life.today, null, russian));
  return by(its.line, russian, { piece: its.piece, before: russian ? `${span}: ${ru.placeRu(town.name)}, с ${full(town.since, true, true)}. ` : `${span} in ${town.name}, since ${full(town.since, false)}. ` });
}

const TOGETHER = re("mov(?:e|ed|ing) in(?: (?:with|together))(?! (?:my|his|her|their))|(?:ask(?:ed|ing)?|want) (?:me|you|u) to move in|one (?:apartment|place|house|home) (?:instead|for both|for the two of us|would do)|liv(?:e|ed|ing) together|moved into (?:my|your|our) (?:place|apartment|house)|(?:we (?:were|are)|we're|best|worst|favorite|being|as) room ?mates?|roomies?|our (?:old )?(?:kitchen|apartment|place|flat)|съех(?:ат|ал)\\p{L}+|съезжа(?:емся|ться)|жить вместе|жив[её]м вместе|жили вместе|переехал\\p{L}? ко мне|переезжа\\p{L}+ ко мне|сосед\\p{L}* по (?:комнате|квартире)|снимали вместе|наша (?:старая )?кухня");
const DONE_IN = re('(?:we|i) (?:\\p{L}+ )?moved in(?:to)? (?:with|together)|moved into (?:my|your|our) (?:place|apartment|house)|lived together|living together|съехались|живем вместе|живём вместе|жили вместе|переехал\\p{L}? ко мне');
/** Not yet, or not at all: "maybe I move in with Leo". */
const NOT_YET = re("about to|probably|maybe|might|not|never|won't|want|if|should|dream(?:ed|t)?|собираемся|может|возможно|наверное|не|если|хочу|хотим|приснил\\p{L}+");
const WHERE_WITH = /^(?:where did (?:i|we) live with .+|(?:were|was) .+ (?:and i |my )?roommates?|did .+ and i (?:ever )?live together|did (?:i|we) (?:ever )?live with .+)$|^(?:где (?:мы )?(?:с .+ (?:жили|жил[аи]?)|(?:жили|жил[аи]?) (?:вместе )?с .+)|(?:мы )?(?:жили|жила ли я|жил ли я) (?:вместе )?с .+)$/u;
const WHEN_TOGETHER = /^(?:when|what (?:day|month|year)|since when) (?:did|do|have) (?:.+ )?(?:start(?:ed)? (?:to )?)?(?:move[ds]? in(?: together| (?:with|w) .+)?|live[ds]? together|living together|share an apartment)(?!\p{L})|^(?:когда|с каких пор|давно ли) (?:мы )?(?:с .+ )?(?:съехались|начали жить вместе|стали жить вместе|живем вместе)|^когда .+ (?:переехал[аи]?|съехал[аи]?) ко мне$/u;
const WHEN_OUT = /^(?:when|what (?:day|month|year)) did (?!i |we ).+? (?:finally )?(?:move|moved) out(?!\p{L})|^когда (?!я |мы ).+? съехал[аи]?(?!\p{L}| ко мне)/u;
const OUT = re("moved out|moving out|(?:left|leaving|leave) (?:the |my |your )?keys?|keys? (?:are|is|on|under)|(?:got|getting|get) (?:my|his|her|the rest of (?:my|his|her)) (?:stuff|things)|съехал\\p{L}?|съезжа\\p{L}+|(?:забрал|забира|вывез|вывоз)\\p{L}* (?:\\p{L}+ )?вещи");
const STRONG_OUT = re('moved out|moving out|съехал\\p{L}?|съезжа\\p{L}+');
const PARTED = /^(?:когда|в каком (?:месяце|году)) (?:мы )?(?:с .+ )?(?:мы )?разъехались$|^(?:when|what (?:month|year)) did (?:we|.+ and i) stop living together$/u;
const WE_PARTED = re("съехал[аи]?|разъехались|разъезжаемся|moved out|(?:not living|no longer live|don't live) together");
/** How somebody and I shared a home: when, where, and when they left. */
function sharedHome(q: string, life: LeadLife, others: Who[], russian: boolean): FromLines | null {
  if (PARTED.test(q)) {
    const all = linesOn(life, /^(?:съех|разъех|разъезж|mov|live|living)/u).filter((line) => line.day <= life.today && !line.group && line.mine && WE_PARTED.test(line.mine) && !/\?\s*$/u.test(line.mine) && !notOfMe(line, life) && others.every((one) => namesThem(one, line.mine) || line.by === one.name || line.to === one.name));
    return all.length && all.length < 4 ? by(all[all.length - 1], russian, { piece: WE_PARTED.exec(all[all.length - 1].mine)?.[0], also: all.map(({ entry }) => entry) }) : null;
  }
  const out = WHEN_OUT.test(q);
  const when = !out && WHEN_TOGETHER.test(q);
  const [who] = others;
  if ((!out && !when && !WHERE_WITH.test(q)) || !who) return null;
  const said = (line: Line) => `${line.theirs}. ${line.mine}`;
  const all = linesOn(life, /^(?:mov|key|stuff|thing|live|living|together|roomi|roommat|room|kitchen|apartment|place|съех|съезж|жив|жит|жил|вмест|переех|переезж|сосед|кухн|вещ|сним)/u).filter((line) => line.day <= life.today && line.day.length === 10 && !line.group && line.entry.kind !== 'comment' && ((!!who.name && (line.by === who.name || line.to === who.name)) || namesThem(who, said(line))));
  if (out) {
    const left = all.filter((line) => OUT.test(said(line)) && !/\?\s*$/u.test(line.mine || line.theirs));
    const its = left.findLast((line) => STRONG_OUT.test(said(line))) ?? left.findLast((line) => !!line.by && line.by === who.name && OUT.test(line.theirs));
    return its ? by(its, russian, { piece: OUT.exec(said(its))?.[0], also: left.reverse().map(({ entry }) => entry) }) : null;
  }
  // "Leo and I moved into an apartment of our own"
  const own = homesTold(life).filter(({ line }) => line.own && line.day <= life.today && namesThem(who, sentences(line.mine).slice(0, 2).join(' '))).filter(({ line }) => re('and i|and me|with|we|us|мы|вместе|с').test(line.mine.split(/\s+/u).slice(0, 25).join(' ')));
  if (own.length) return by(own[0].line, russian, { piece: own[0].piece, also: own.slice(1).map(({ line }) => line.entry) });
  const some = all.filter((line) => { const found = TOGETHER.exec(said(line)); return !!found && !/(?<!\p{L})(?:not|never|won't|don't|не|никогда)(?!\p{L})/iu.test(said(line).slice(Math.max(0, found.index - 30), found.index)); });
  if (!some.length) return null;
  const done = some.find((line) => { const found = DONE_IN.exec(said(line)); return !!found && !NOT_YET.test(said(line).slice(Math.max(0, found.index - 30), found.index + found[0].length)); });
  const its = when ? done ?? some[some.length - 1] : done ?? some[0];
  const piece = TOGETHER.exec(said(its))?.[0];
  // "why pay for two places?" and "MOVING DAY" eight weeks later
  const next = done ? undefined : homesTold(life).find(({ line }) => line.day > its.day && line.day <= life.today && daysFrom(its.day, line.day) < 130);
  if (when && !done && !next) return null;
  if (when && next) return by(next.line, russian, { before: `${stop(quoted(its, russian, piece))} ${russian ? 'Потом: ' : 'Then: '}`, also: [its.entry] });
  return by(its, russian, { piece, also: some.map(({ entry }) => entry) });
}

const HOME_BEFORE = /^(?:where|what (?:apartment|neighborhood|area)) did (?:i|we) live (?:right |just )?before (?<at>.+)$|^где (?:мы |я )?(?:жили|жил[аи]?) (?:мы |я )?(?:до|перед) (?<at2>.+)$/u;
/** "Where did we live before Maple Street?": the move before the one that names it. */
function homeBefore(q: string, life: LeadLife, russian: boolean): FromLines | null {
  const said = HOME_BEFORE.exec(q)?.groups;
  const at = said?.at ?? said?.at2;
  if (!at || placeAsked(cap(at)).known.length) return null; // a town has its own rule
  const moves = movesOf(life);
  const its = stemsOf(at).filter((stem) => !/^(?:apartment|place|house|квартир)/u.test(stem));
  const n = /^(?:this|here|now|that|the current one|(?:this|our|my)(?: current)? (?:apartment|place|house|home)|этого|этой квартиры|нынешн\p{L}+(?: \p{L}+)?)$/u.test(at) ? moves.length - 1 : its.length ? moves.findIndex((some) => some.some(({ line }) => its.every((stem) => hasStem(line.mine, stem)))) : -1;
  if (n < 1) return null;
  const before = fullest(moves[n - 1]);
  return before.says ? by(before.line, russian, { piece: before.piece, also: [fullest(moves[n]).line.entry] }) : null;
}

// ---------- what a teacher teaches ----------

const SUBJECT = 'math\\p{L}*|algebra|physics|chemistry|biology|english|spanish|french|german|history|literature|music|art|piano|guitar|yoga|pilates|swimming|drawing|ceramics|coding|литератур\\p{L}*|русск\\p{L}+(?: язык\\p{L}*)?|математик\\p{L}*|алгебр\\p{L}*|физик\\p{L}*|хими\\p{L}*|биологи\\p{L}*|английск\\p{L}*|немецк\\p{L}*|французск\\p{L}*|истори\\p{L}*|музык\\p{L}*|рисовани\\p{L}*|вокал\\p{L}*|фортепиано|программировани\\p{L}*|информатик\\p{L}*|географи\\p{L}*';
const TEACHES = re(`(?:i (?:\\p{L}+ )?teach|teaching|taught|tutoring|my (?:students|class|lesson)|урок\\p{L}*|преподаю|преподавал\\p{L}*|я (?:\\p{L}+ )?учу|веду|репетитор\\p{L}*|школ\\p{L}+)[^.?\\n]{0,30}?(?:${SUBJECT})`);
const ASKS_TAUGHT = /^(?:what (?:subjects? )?(?:do|did) i (?:teach|tutor)|(?:а )?(?:чему|что|какой предмет|какие предметы) (?:я )?(?:уч[уи]\p{L}*|преподаю|преподавал[аи]?|веду|вела|вел)(?: (?:я|детей|учеников|в .+))*)$/u;
const ASKS_GRADES = /^(?:(?:what|which) (?:classes|grades|grade) (?:do|did) i (?:teach|have)|(?:а )?(?:какие|какой|у каких|в каких) класс\p{L}* (?:я )?(?:вел[аи]?|веду|учил[аи]?|учу|преподавал[аи]?|преподаю|был[аи]? у меня|у меня был[аи]?))(?!\p{L})/u;
const GRADE = /(?<![\p{L}\d])(?:1[01]|[1-9]) ?[«"']?[А-Г][»"']?(?![\p{L}\d])|(?<!\p{L})(?:\d{1,2}(?:st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth) grade(?:rs)?(?!\p{L})/u;
const OF_CLASS = re('классн\\p{L}+ (?:час|руководств\\p{L}+)|дали|взял\\p{L}|веду|вела|урок\\p{L}*|мо[ий]|ученик\\p{L}*|teach\\p{L}*|taught|my|students');
/** "What do I teach?", "Which classes did I have?": by my own words of my lessons. */
function whatITeach(q: string, life: LeadLife, russian: boolean): FromLines | null {
  const grades = ASKS_GRADES.test(q);
  if (!grades && !ASKS_TAUGHT.test(q)) return null;
  const all = linesOn(life, /^(?:teach|taught|tutor|lesson|class|grade|student|урок|препода|уч|вед|вел|репетитор|школ|класс)/u).filter((line) => line.mine && line.day <= life.today && !line.group && !notOfMe(line, life));
  const some = all.filter((line) => (grades ? GRADE.test(line.mine) && OF_CLASS.test(line.mine) && !re('сын\\p{L}*|доч\\p{L}+|son|daughter|kid').test(line.mine) : TEACHES.test(line.mine)));
  if (!some.length) return null;
  if (!grades) { const its = some[some.length - 1]; return by(its, russian, { piece: TEACHES.exec(its.mine)?.[0], also: some.slice(0, -1).reverse().map(({ entry }) => entry) }); }
  const seen = new Set<string>();
  const each = some.flatMap((line) => { const piece = (GRADE.exec(line.mine) as RegExpExecArray)[0]; const key = piece.replace(/[^\p{L}\d]/gu, ''); if (seen.has(key)) return []; seen.add(key); return [{ line, piece }]; });
  return by(each[0].line, russian, { piece: each[0].piece, after: each.slice(1, 3).map(({ line, piece }) => stop(quoted(line, russian, piece))).join(' '), also: each.slice(1).map(({ line }) => line.entry) });
}

// ---------- all of them ----------

/** A question that begins like none of these is left at once. */
const OURS = /(?<!\p{L})(?:mak(?:e|ing)|made|earn\p{L}*|pa(?:y|id|ys|ying)|salary|wages?|income|paycheck|hourly|rent|mortgage|sav(?:e|ed|ings?)|landlord|landlady|owns?|owner|boss|manager|supervisor|chef|super|superintendent|doorman|work\p{L}*|jobs?|coworkers?|colleagues?|employe\p{L}+|ow(?:e|es|ed)|borrow\p{L}*|lend|lent|loan|give|gave|send|sent|spot|cost|price|much|start|begin|join|quit\p{L}*|leav\p{L}+|left|resign\p{L}*|fired|laid|feel|land|position|взяли|приняли|нашла|нашел|устроил\p{L}*|sign|lease|house|get|spend|spent|charge|run|floor|neighbou?rhood|area|district|borough|apartments?|flats?|homes|houses|moved?|live[ds]?|living|roommates?|teach|taught|tutor|classes|grades?|получа\p{L}+|зараб\p{L}+|плат\p{L}+|raise|debts?|clear|close|relocate|keys?|pick|receive|stop|ключи|выплатил\p{L}*|закрыл\p{L}*|погасил\p{L}*|перебрал\p{L}*|отправ\p{L}+|перев\p{L}+|трачу|тратим|подняли|повысили|зарплат\p{L}*|оклад\p{L}*|ставк\p{L}+|доход\p{L}*|получк\p{L}*|накоп\p{L}+|скоп\p{L}+|отлож\p{L}+|сбережени\p{L}+|аренд\p{L}*|квартплат\p{L}*|квартир\p{L}*|снима\p{L}+|хозя\p{L}+|арендодател\p{L}+|начальни\p{L}+|босс|руководител\p{L}+|директор|шеф|консьерж\p{L}*|работ\p{L}+|коллег\p{L}*|долж\p{L}+|долг\p{L}*|деньги|вернул\p{L}*|отдал\p{L}*|сколько|почем|цена|этаж\p{L}*|район\p{L}*|жив\p{L}+|жил[аи]?|съехал\p{L}*|съехались|разъехались|together|переехал\p{L}*|переезжал\p{L}*|переезд|уволил\p{L}*|увольн\p{L}+|ушла|ушел|снял[аи]?|подписал[аи]?|купил[аи]?|кем|уч[уи]\p{L}*|препод\p{L}+|вел[аи]?|веду|класс\p{L}*|проработал\p{L}*|отработал\p{L}*|трудил\p{L}+)(?!\p{L})/u;

/** The words these rules read by themselves, by how they begin. Any other word of a question has to be in the line that is told
 * (wholeasked.ts): "when did I start learning Dutch" was told by a work anniversary, for all that was read is "when did I start". */
const READS = new RegExp(`^(?:${[
  'work|job|career|becom|land$|employ|hire|fired|laid|quit|leav|left|resign|retir|start|began|begin|join|last|salar|wage|pay|paid|earn|mak|made|money|month|hour|per$|rais|promot|boss|manag|supervis|chef|colleagu|cowork|taught|teach|student|office|company',
  'rent|landlord|landlad|lease|apart|flat|hous|home|place|room|liv|mov|key|sign|own|deposit|street|neighborhood|share|togeth|settl|chang|switch|don|fix|repair|instal|replac|paint|clean|remodel|plumb',
  'owe|repaid|debt|loan|mortgag|borrow|lend|lent|back$|cost|pric|spend|spent|buy|bought|sav|sent|send|total|befor|after',
  'работ|отработ|прораб|труд|карьер|уволил|увольн|уш[её]?л|ухо|бросил|устро|наня|взял|приня|начал|начин|вышл|получ|зараб|зарплат|оклад|плат|плач|заплат|деньг|денег|повыс|начальн|босс|директор|шеф|коллег|уч(?:у|ил|ит|ен)|препод|в[её]л|вед|класс|дет|длил|последн',
  'аренд|снима|снял|квартир|комнат|дом|хозя|жил|жив|прожил|переех|переез|съех|въех|ключ|подпис|договор|залог|адрес|район|вместе|смен|поменя|чин|почин|ремонт|установ|поставил|покрас',
  'долг|должн|должен|долж|верн|отда|занял|одолж|ипотек|кредит|сто(?:ил|ит)|обош|встал|цен|трат|потрат|купил|покуп|накоп|копл|отлож|до$|после|перед',
].join('|')})`, 'u');
export function byWorkHome(question: string, found: Reply, life: LeadLife, marks: Marks): FromLines | null {
  const q = asWords(question).replace(/(?<!\p{L})скок[аио]?(?!\p{L})/gu, 'сколько');
  const words = q.split(' ');
  if (words.length < 2 || words.length > 15 || !OURS.test(q)) return null;
  const russian = ru.isCyrillic(question);
  // "the Heron" is a café I work at, and no contact
  const job = /^.*(?<!\p{L})(?:at|for|before|after|leave|left|quit|quitting|leaving|в|на|до|после|из|с) (?:the )?(\p{L}[\p{L}\d ]*)$/u.exec(q)?.[1];
  const others = whosIn(words, life, marks).filter((who) => isNamed(who) && !OF_NO_ONE.test(who.said) && !(!who.kin && /^(?:apartment|flat|house|lease|office|job|street|st|ave)$/u.test(words[who.to + 1] ?? '') && !/'s$/u.test(who.said)) && !(!who.kin && /^(?:i|we)$/u.test(words[who.from - 1] ?? '') && /^(?:do|did|have|had|was|were|am|are|can|will|should)$/u.test(words[who.from - 2] ?? '')) && !(!who.kin && placeAsked(cap(who.said)).known.length > 0) && !(job && !who.kin && jobNamed(job, jobsOf(life)) && job.includes(who.said)));
  // "where did she work before that": of somebody the question doesn't name
  if (/(?<!\p{L})(?:he|she|they|his|her|their|him|them|он|она|они|его|ее|их|ему|ей|им)(?!\p{L})/u.test(q) && !others.length && !/^(?:how much|what) (?:do|did) they pay/u.test(q)) return null;
  const mine: (() => FromLines | null)[] = others.length ? [] : [
    () => jobBefore(q, life, russian), () => firstJob(q, life, russian), () => whyILeft(q, life, found, russian), () => firstJobIn(q, life, russian), () => workedLong(q, life, russian), () => whenLeft(q, life, found, russian),
    () => gotKeys(q, question, life, russian), () => whenHired(q, life, russian), () => myRaise(q, question, life, russian), () => jobThen(q, question, life), () => whatISaved(q, question, life, found, russian),
    () => whomIWorkedWith(q, life, marks, russian), () => whatITeach(q, life, russian), () => whereWeLive(q, question, life, found, russian), () => whenMoved(q, life, found, russian), () => movedTo(q, life, found, russian),
    () => whenSigned(q, question, life, russian), () => whoseHome(q, question, life, russian), () => howManyHomes(q, question, life, russian), () => livedHere(q, life, russian), () => homeBefore(q, life, russian),
    () => debtFree(q, life, found, russian), () => whatRent(q, question, life, others, found, russian), () => whoIsIt(q, question, life, marks, found, russian),
  ];
  // «в краснодаре», and my homes have "Krasnodar"
  const towns = [...new Set([...life.homes?.values() ?? []].flatMap((home) => stemsOf(home)))];
  const ofTown = (stem: string) => towns.some((town) => town === stem || (stem.length > 4 && (town.startsWith(stem) || (ru.isCyrillic(stem) && !ru.isCyrillic(town) && town.startsWith(ru.latin(stem))))));
  const knows = (word: string) => READS.test(word) || placeAsked(cap(word)).known.length > 0 || stemsOf(word).some(ofTown) || jobsOf(life).some((its) => stemsOf(word).some((stem) => !SMALL.has(stem) && its.words.includes(stem)));
  for (const rule of [...mine, () => whatIEarn(q, question, life, others, found, russian), () => whoOwes(q, life, marks, others, russian), () => sharedHome(q, life, others, russian), () => whenDone(q, question, life, others, russian), () => whatItCost(q, question, life, others, found, russian)]) {
    const said = rule();
    if (said && !stepsBack(question, said.reply, life, marks, knows)) return said;
  }
  // asked for a sum, a line without any says nothing
  return ASKS_SUM.test(q) && !/(?<!\p{L})(?:time|времени|часов|hours)(?!\p{L})/u.test(q) && sumless(found) ? nothing(russian, found.kind === 'answer' ? found.lines : []) : null;
}

/** My jobs, what I was paid and owe, and my homes, one after another (readahead.ts). */
export function* readWork(life: LeadLife): Generator<void, void> {
  for (const read of [jobsOf, pays, dues, homesTold]) yield* read.ahead(life);
}
