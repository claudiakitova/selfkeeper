// "Who" and "what" of a question, in any order and in any words: «леван кто по профессии», «имя моего сына», «кошку как зовут», «папа как себя
// чувствует». What is asked is said again the one way the rest of Ask knows, and an age is worked out here: from the birthday and the one
// time my lines tell how old somebody was, for today and for any other day, «сколько лет было тиме, когда мы развелись».
//
// In English and Russian. Phone-only.

import { ageTold, OF_THE_TWO } from './agetold.ts';
import { tidy } from './again.ts';
import { careHidden, words as stemsOf, type Entry, type Marks } from './ask.ts';
import { dayNumber, MONTH_NAMES, when } from './dates.ts';
import { kinOf } from './kin.ts';
import { linesOf, toldIn } from './kinlines.ts';
import { myBirthYear } from './known.ts';
import { OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { asPetOf } from './pets.ts';
import { low, saidOf, whosIn, type Who } from './relatives.ts';
import { addMonths } from './today.ts';
import { ageSaid, chatSaysDied, linesOfDeath, mineIn, saysDied, them } from './whose.ts';
import { theyAre } from './text.ts';
import * as ru from './words.ts';

/** The question asked once more in other words: what it is told. */
export type Finds = (question: string) => Promise<Reply>;
type Tools = { life: LeadLife; marks: Marks; finds: Finds; russian: boolean; hide: ((entry: Entry) => boolean) | null };

const answered = (say: string, lines: (Entry | undefined)[] = []): Reply => ({ kind: 'answer', sure: true, from: 'counted', say, lines: lines.filter((one): one is Entry => one !== undefined), rest: [] });
const unknown = (why: string): Reply => ({ kind: 'unknown', why, rest: [], sure: true, settled: true } as Reply);
const cap = (text: string) => text.replace(/^\p{L}/u, (letter) => letter.toUpperCase());
const dayRu = (day: string) => ru.date(when(day));
const years = (n: number) => `${n} ${ru.plural(n, 'год', 'года', 'лет')}`;

// ---------- the words ----------

/** What people put before a question, and between its words, that asks nothing. */
const LEADS = /^(?:(?:а|и|ну|блин|ой|эх|так|слушай|слуш|короче|кстати|вот|подскажи|напомни|скажи|интересно|пожалуйста|привет|забыла|забыл|не помню|не помнишь(?: случайно)?|хочу вспомнить|хочу понять|что то я (?:запутал\p{L}+|забыл\p{L}*)|мне (?:надо|нужно)(?: для \p{L}+)?(?: (?:дата|дату|вспомнить|узнать))?(?= когда)|so|and|hey|ok|okay|hi|wait|umm?|btw|oh|please|remind me|tell me|do you (?:know|remember)|can you tell me|i forgot|i forget|quick question),? )+/u;
const FILLERS = new Set('же там вообще уже сейчас теперь пожалуйста случайно полностью кстати вроде примерно именно точно наверное now currently again actually really exactly nowadays these days today right please'.split(' '));
const SLANG = new Map<string, string>(Object.entries({ скок: 'сколько', скока: 'сколько', скоко: 'сколько', сколка: 'сколько', сколко: 'сколько', че: 'что', шо: 'что', чо: 'что', када: 'когда', щас: 'сейчас', ща: 'сейчас', годиков: 'лет', годков: 'лет', годик: 'год', лет_: 'лет', звать: 'зовут', кличут: 'зовут' }));

/** The question in small letters, without what asks nothing. */
export function plainly(question: string): string {
  const all = low(tidy(question)).replace(/[,.:;()"«»“”-]+/gu, ' ').split(/\s+/u).filter(Boolean).map((word) => SLANG.get(word) ?? word);
  return all.join(' ').replace(LEADS, '');
}
const bare = (words: string[]) => words.filter((word) => !FILLERS.has(word) && !/^(?:мо(?:й|я|е|и|его|ей|ему|ю|их|им)|наш(?![её]?л)\p{L}{0,3}|my|our)$/u.test(word));

// ---------- when somebody was born ----------

type Born = { year: number; md: string | null; by: Entry | undefined; age: number; turned: boolean; whole: string | null };

/** What I wrote that tells how old somebody is, or was that day. */
function agesOf(who: Who, tools: Tools): { entry: Entry; age: number; turned: boolean }[] {
  const { life, hide } = tools;
  const first = who.first ?? null;
  const kin = who.kin && !who.of ? kinOf(who.said) : null;
  const known = them([...(who.name ? [who.name] : first ? [first] : []), ...(kin ? [kin] : [])], true, 'dat');
  const out: { entry: Entry; age: number; turned: boolean }[] = [];
  for (const entry of life.found) {
    if (entry.day.length !== 10 || entry.day > life.today || !(entry.kind === 'chat' || OWN.has(entry.kind) || entry.kind === 'calendar') || !/\d|сорок|пятьдесят|десят|девяносто|юбил|thirty|forty|fifty|sixty|seventy|eighty|ninety/iu.test(entry.text) || hide?.(entry)) continue;
    const mine = entry.kind === 'chat' ? mineIn(entry.text) : entry.text;
    const pet = first && ru.isCyrillic(first) ? first : null;
    const one = (mine && !OF_THE_TWO.test(mine) ? ageSaid(pet ? asPetOf(pet, mine) : mine, known) : null) ?? (who.name ? ageTold(entry, who.name) : first ? ageTold(entry, first) : null);
    if (one) out.push({ entry, age: Number(one.age), turned: one.turned });
  }
  return out.sort((a, b) => (a.entry.day < b.entry.day ? 1 : -1));
}

/** How old I am, as somebody told me on my birthday: «СОРОК ЛЕТ! любимая моя». */
const TENS = new Map<string, number>(Object.entries({ двадцать: 20, тридцать: 30, сорок: 40, пятьдесят: 50, шестьдесят: 60, семьдесят: 70, восемьдесят: 80, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80 }));
function toldMe(md: string | null, tools: Tools): { entry: Entry; age: number } | null {
  const { life, hide } = tools;
  for (const entry of [...life.found].reverse()) {
    if (entry.day.length !== 10 || entry.day > life.today || hide?.(entry)) continue;
    const told = entry.kind === 'chat' ? toldIn(entry.text) : null;
    if (told && (told.group || told.by === null)) continue;
    const own = told ? '' : OWN.has(entry.kind) ? entry.text : '';
    const mine = /(?<!\p{L})(?:мне (?:сегодня |уже |теперь )?(\d{2})(?: лет| год| года)?(?=$|[.,! ])|(?:i turned|i'm|i am|turned) (\d{2})(?: today)?(?=$|[.,!]))/iu.exec(told?.mine ?? own);
    if (mine && md && Math.abs(Number(entry.day.slice(8)) - Number(md.slice(3))) < 4 && entry.day.slice(5, 7) === md.slice(0, 2)) return { entry, age: Number(mine[1] ?? mine[2]) };
    if (!told?.words || !md || entry.day.slice(5) !== md) continue;
    const word = low(told.words);
    const tens = /(?<!\p{L})(\p{L}+)(?: (?:лет|years))?(?!\p{L})/gu;
    const digits = /(?<![\d:])(\d{2})(?:th|st|nd|rd|[- ]?лет\p{L}*)?(?![\d:])/u.exec(word)?.[1];
    if (digits && /(?:с дн|birthday|bday|юбиле|\d{2} ?лет|\d{2}th|happy)/u.test(word) && Number(digits) > 11) return { entry, age: Number(digits) };
    for (const [, each] of word.matchAll(tens)) if (TENS.has(each) && /лет|years|birthday|с дн|юбиле/u.test(word)) return { entry, age: TENS.get(each) as number };
  }
  return null;
}
/** The day of my own birthday, "MM-DD", as Ask tells it, or as they greet me: the one day of the year several people do. */
async function myDay(tools: Tools): Promise<string | null> {
  const reply = await tools.finds(tools.russian ? 'Когда мой день рождения?' : 'When is my birthday?');
  if (reply.kind === 'answer') { const day = dayIn(reply.say); if (day) return day.slice(5); }
  const days = new Map<string, Set<string>>();
  for (const { kind, day, text } of tools.life.found) {
    if (kind !== 'chat' || day.length !== 10) continue;
    const told = toldIn(text);
    if (!told || told.group || told.by === null || !/(?<!\p{L})(?:happy (?:birthday|bday|b-day)|hbd|с дн[её]м рождения|с др|с юбилеем|feliz cumplea)/iu.test(told.words)) continue;
    const md = day.slice(5);
    days.set(md, (days.get(md) ?? new Set()).add(`${told.by} ${day.slice(0, 4)}`));
  }
  const [best] = [...days].sort((a, b) => b[1].size - a[1].size);
  return best && best[1].size > 1 ? best[0] : null;
}

const NUMBERED = /(?<!\d)(19\d\d|20\d\d)-(\d\d)-(\d\d)(?!\d)/u;
/** The first day a sentence names. */
export function dayIn(text: string): string | null {
  const iso = NUMBERED.exec(text)?.[0];
  if (iso) return iso;
  const en = /(?<!\p{L})(\p{Lu}\p{Ll}{2,8})\.? (\d{1,2})(?:, (\d{4}))?/u.exec(text);
  const month = en ? MONTH_NAMES.findIndex((name) => name.startsWith(en[1].slice(0, 3))) : -1;
  const ru_ = new RegExp(`(\\d{1,2}) (${ru.OF_MONTHS.join('|')})(?: (\\d{4}))?`, 'u').exec(text);
  const two = (n: number | string) => String(n).padStart(2, '0');
  const [e, r] = [en && month >= 0 ? en.index : Infinity, ru_ ? ru_.index : Infinity];
  if (e === Infinity && r === Infinity) return null;
  return e < r && en ? `${en[3] ?? '0000'}-${two(month + 1)}-${two(en[2])}` : `${(ru_ as RegExpExecArray)[3] ?? '0000'}-${two(ru.OF_MONTHS.indexOf((ru_ as RegExpExecArray)[2]) + 1)}-${two((ru_ as RegExpExecArray)[1])}`;
}

/** Whether my lines say that they died: nothing is counted on then. */
export function hasDied(who: Who, tools: Tools): Entry | null {
  if (who.me) return null;
  const kin = who.kin && !who.of ? kinOf(who.said) : who.name ? kinOf(firstOf(who.name)) : null;
  // «дедушка Маркуса», "my grandpa passed this morning" from Marcus
  if (who.of) {
    const theirs = who.of.name && who.kin ? kinOf(who.kin) : null;
    if (!theirs) return null;
    const names = them([theirs]);
    return tools.life.found.filter((entry) => { const told = entry.kind === 'chat' ? toldIn(entry.text) : null; return !!told && told.by === (who.of as Who).name && /(?<!\p{L})(?:my|мо\p{L}{1,3})(?!\p{L})/iu.test(told.words) && saysDied(told.words, names); }).sort((a, b) => (a.day < b.day ? -1 : 1))[0] ?? null;
  }
  const names = them([...(who.name ? [who.name] : who.first ? [who.first] : []), ...(kin ? [kin] : [])]);
  return linesOfDeath(tools.life.found).filter((entry) => (entry.kind === 'chat' ? chatSaysDied(entry.text, names) : (OWN.has(entry.kind) || entry.kind === 'calendar') && saysDied(entry.text, names))).sort((a, b) => (a.day < b.day ? -1 : 1))[0] ?? null;
}

async function bornOf(who: Who, tools: Tools): Promise<Born | null> {
  const { life, marks } = tools;
  if (who.me) {
    const md = await myDay(tools);
    const year = Number(myBirthYear(life)) || null;
    if (year) return { year, md, by: undefined, age: 0, turned: true, whole: md ? `${year}-${md}` : null };
    const told = toldMe(md, tools);
    return told && md ? { year: Number(told.entry.day.slice(0, 4)) - told.age, md, by: told.entry, age: told.age, turned: true, whole: `${Number(told.entry.day.slice(0, 4)) - told.age}-${md}` } : null;
  }
  if (who.name && (marks.gone.has(who.name) || marks.quiet.has(who.name))) return null;
  const next = life.coming?.(life.today, addMonths(life.today, 12)).find((one) => one.birthday && one.day && (who.name ? one.person === who.name : low(one.who ?? '') === low(who.first ?? who.said)));
  const md = next?.day ? next.day.slice(5) : null;
  if (next?.born) return { year: next.born, md, by: undefined, age: 0, turned: true, whole: `${next.born}-${md}` };
  // the day they were born, told by the one who had them
  if (who.entry && /(?<!\p{L})(?:родил|born|gave birth|had (?:a|the|our) (?:baby|girl|boy))/iu.test(who.entry.text)) return { year: Number(who.entry.day.slice(0, 4)), md: who.entry.day.slice(5), by: who.entry, age: 0, turned: true, whole: who.entry.day };
  const all = agesOf(who, tools);
  const one = all.find(({ turned }) => turned) ?? all[0];
  if (!one) return null;
  const at = one.entry.day;
  const own = md ?? (one.turned ? at.slice(5) : null);
  const year = Number(at.slice(0, 4)) - one.age - (own && !one.turned && at.slice(5) < own ? 1 : 0);
  return { year, md: own, by: one.entry, age: one.age, turned: one.turned, whole: own ? `${year}-${own}` : null };
}
/** How old they are on a day: two numbers when their birthday isn't known. */
function ageAt(born: Born, day: string): number[] {
  if (born.whole) return [Number(day.slice(0, 4)) - born.year - (day.slice(5) < born.whole.slice(5) ? 1 : 0)];
  if (!born.by) return [Number(day.slice(0, 4)) - born.year - 1, Number(day.slice(0, 4)) - born.year]; // only the year is known
  const since = Number(day.slice(0, 4)) - Number((born.by as Entry).day.slice(0, 4)) - (day.slice(5) < (born.by as Entry).day.slice(5) ? 1 : 0);
  return [born.age + since, born.age + since + 1];
}
const orSaid = (ages: number[], russian: boolean) => (russian ? `${ages.length > 1 ? `${ages[0]} или ` : ''}${years(ages[ages.length - 1])}` : ages.join(' or '));

// ---------- how old, when ----------

const WORD_NUMBER = new Map<string, number>(Object.entries({ ...Object.fromEntries(TENS), восемнадцать: 18, шестнадцать: 16, четырнадцать: 14, один: 1, два: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10, eighteen: 18, sixteen: 16, thirteen: 13, ten: 10 }));
const numberIn = (word: string | undefined): number | null => (word === undefined ? null : /^\d{1,3}$/u.test(word) ? Number(word) : WORD_NUMBER.get(word) ?? null);
const ASKS_AGE = /(?<!\p{L})(?:возраст\p{L}*|how old|age)(?!\p{L})|сколько (?:\p{L}+ ){0,5}(?:лет|исполн\p{L}+|стукн\p{L}+)(?!\p{L})|(?:лет|исполн\p{L}+|стукн\p{L}+) (?:\p{L}+ ){0,3}сколько(?!\p{L})/u;
/** Years of something else: together, ago, at a job. */
const OTHER_YEARS = /(?<!\p{L})(?:вместе|знаком\p{L}*|женат\p{L}*|замуж\p{L}*|назад|прошло|прошло|дружим|работа\p{L}+|отработал\p{L}*|жив\p{L}+|прожил\p{L}*|длил\p{L}*|не (?:виделись|писал\p{L}*|курю|пью)|together|ago|married|since)(?!\p{L})/u;
const REACH = /(?<!\p{L})(?:будет|исполнится|исполнилось|стукнет|стукнуло|стукнет|turn|turns|turned|be|become)(?!\p{L})/u;
const MONTH_RU = ru.IN_MONTHS.map((name) => low(name));

/** The day a part of the question tells of: «мы развелись», "I moved to Berlin". */
async function dayOf(clause: string, tools: Tools): Promise<{ day: string; line: Entry | undefined } | null> {
  if (clause.split(' ').length < 1) return null;
  const base = new Map<string, string>(Object.entries({ met: 'meet', got: 'get', went: 'go', moved: 'move', left: 'leave', had: 'have', began: 'begin', bought: 'buy', broke: 'break', lost: 'lose', won: 'win', became: 'become', took: 'take', gave: 'give', saw: 'see', quit: 'quit', started: 'start', stopped: 'stop', finished: 'finish', graduated: 'graduate', married: 'marry', adopted: 'adopt', learned: 'learn', retired: 'retire', died: 'die', passed: 'pass' }));
  const asked = clause.split(' ').map((word, i) => (i === 1 || i === 2 ? base.get(word) ?? word : word)).join(' ');
  const reply = await tools.finds(tools.russian ? `Когда ${clause}?` : `When did ${asked}?`);
  if (reply.kind !== 'answer') return null;
  const day = dayIn(reply.say);
  const line = reply.lines.find((one) => one.day === day) ?? tools.life.found.find((one) => one.day === day && one.text.length > 8 && reply.say.includes(one.text.slice(0, 30).replace(/[.…]+$/u, '')));
  return day && !day.startsWith('0000') ? { day, line } : reply.lines[0]?.day.length === 10 ? { day: reply.lines[0].day, line: reply.lines[0] } : null;
}

async function howOld(q: string, words: string[], whos: Who[], tools: Tools): Promise<Reply | null> {
  const { life, marks, russian } = tools;
  const today = life.today;
  const year = Number(today.slice(0, 4));
  const dative = (who: Who) => (russian ? !who.at.size || who.at.has(2) || (/возраст|(?<!\p{L})у /u.test(q) && who.at.has(1)) : true);
  const subject = whos.find((who) => dative(who) || who.of) ?? null;
  // «кто старше, я или леван», "who is older, me or Leo"
  if (whos.length > 1 && /(?<!\p{L})(?:старше|младше|older|younger)(?!\p{L})/u.test(q) && !/сколько|на сколько|how much/u.test(q)) {
    const [a, b] = whos;
    const [x, y] = [await bornOf(a, tools), await bornOf(b, tools)];
    const missing = !x ? a : !y ? b : null;
    if (missing) return unknown(ageless(missing, russian));
    const [one, two] = [ageAt(x as Born, today), ageAt(y as Born, today)];
    const first = (x as Born).whole && (y as Born).whole ? ((x as Born).whole as string) < ((y as Born).whole as string) : one[0] > two[0];
    if (one[0] === two[0] && !((x as Born).whole && (y as Born).whole)) return null;
    const [older, younger, n, m] = first ? [a, b, one, two] : [b, a, two, one];
    return answered(russian ? `Старше ${saidOf(older, 0, true)}: ${saidOf(older, 2, true)} ${orSaid(n, true)}, ${saidOf(younger, 2, true)} ${orSaid(m, true)}.` : `${cap(saidOf(older, 0, false) === 'I' ? 'I am' : `${saidOf(older, 0, false)} is`)} older: ${orSaid(n, false)}, and ${saidOf(younger, 0, false) === 'I' ? 'I am' : `${saidOf(younger, 0, false)} is`} ${orSaid(m, false)}.`, [x?.by, y?.by]);
  }
  if (!subject || !dative(subject)) return null;
  const rest = bare(words.filter((_, i) => i < subject.from || i > subject.to));
  const asks = ASKS_AGE.test(q) && !OTHER_YEARS.test(q);
  const whenAt = rest.findIndex((word) => word === 'когда' || word === 'when');
  const number = rest.map(numberIn).find((n) => n !== null) ?? null;
  const short = rest.filter((word) => !/^(?:лет|год|года|years?|old|is|will|did|does|to|а|и)$/u.test(word));
  // «сколько ане», «левану сколько»
  const alone = russian && !subject.me && short.length === 1 && short[0] === 'сколько' && subject.at.has(2);
  // «когда тиме будет 18», «когда тиме 13», «через сколько лет мне 50», "when will Leo be 10"
  const reach = number !== null && number > 0 && number < 111 && (((short[0] === 'когда' || short[0] === 'when' || short.at(-1) === 'когда') && short.filter((word) => !REACH.test(word) && word !== 'когда' && word !== 'when' && numberIn(word) === null).length === 0) || /^через сколько (?:лет )?/u.test(q) && short.every((word) => /^(?:через|сколько)$/u.test(word) || REACH.test(word) || numberIn(word) !== null));
  // «маме уже 70?», «ане уже сорок», "is mom 70 already"
  const isIt = !asks && number !== null && number > 11 && number < 111 && !reach && short.filter((word) => numberIn(word) === null && !REACH.test(word) && !/^(?:правда|разве|already|yet|even)$/u.test(word)).length === 0 && !/(?<!\p{L})(?:в|at|on)(?!\p{L})/u.test(q);
  if (!asks && !alone && !reach && !isIt) return null;
  if (/(?<!\p{L})(?:ты|тебе|you|твой|your)(?!\p{L})/u.test(q)) return null;
  const dead = hasDied(subject, tools);
  const born = await bornOf(subject, tools);
  // how old they were that day; anything else said of somebody who died has its own rule
  if (dead) {
    if (!born?.whole || dead.day.length !== 10 || !/(?<!\p{L})(?:died|passed|death|dead|умер\p{L}*|скончал\p{L}+|не стало|погиб\p{L}*|смерт\p{L}+)(?!\p{L})/u.test(q) || (subject.name && marks.quiet.has(subject.name))) return null;
    const [age] = ageAt(born, dead.day);
    return age > 0 ? answered(russian ? `${cap(saidOf(subject, 2, true))} было ${years(age)}. ${phrase(dead, true)}` : `${cap(saidOf(subject, 0, false))} was ${age}. ${phrase(dead)}`, [dead, born.by]) : null;
  }
  if (!born) return subject.name && !subject.of && !subject.kin && !russian && asks && whenAt < 0 ? null : unknown(ageless(subject, russian));
  const dat = cap(saidOf(subject, 2, russian));
  const name = cap(saidOf(subject, 0, russian));
  const be = subject.me ? 'am' : 'is';
  const by = [born.by];
  const turnsOn = (n: number) => `${born.year + n}-${born.whole ? born.whole.slice(5) : ''}`;
  const reached = (n: number): string => {
    if (!born.whole) return russian ? `${n} ${dat} исполнится или исполнилось в ${born.year + n} или ${born.year + n + 1} году.` : `${name} ${subject.me ? 'turn' : 'turns'} ${n} in ${born.year + n} or ${born.year + n + 1}.`;
    const day = turnsOn(n);
    return russian ? `${dayRu(day)} ${saidOf(subject, 2, true)} ${day > today ? 'исполнится' : 'исполнилось'} ${years(n)}.` : `${name} ${day > today ? (subject.me ? 'turn' : 'turns') : 'turned'} ${n} on ${when(day)}.`;
  };
  const [now] = ageAt(born, today);
  if (reach) {
    if (/^через сколько/u.test(q) && (number as number) > now) { const left = (number as number) - now; return answered(`${born.whole && turnsOn(number as number) > `${year + left}${today.slice(4)}` ? 'Больше чем через' : 'Меньше чем через'} ${left} ${ru.plural(left, 'год', 'года', 'лет')}. ${cap(reached(number as number))}`, by); }
    return answered(cap(reached(number as number)), by);
  }
  if (isIt) {
    const ages = ageAt(born, today);
    const n = number as number;
    if (ages.includes(n)) return answered(russian ? `Да, ${saidOf(subject, 2, true)} ${orSaid(ages, true)}.` : `Yes, ${saidOf(subject, 0, false)} ${be} ${orSaid(ages, false)}.`, by);
    return answered(russian ? `${n < now ? 'Да, уже' : 'Нет,'} ${saidOf(subject, 2, true)} ${orSaid(ages, true)}.${n > now ? ` ${cap(reached(n))}` : ''}` : `${n < now ? 'Yes,' : 'Not yet,'} ${saidOf(subject, 0, false)} ${be} ${orSaid(ages, false)}.${n > now ? ` ${cap(reached(n))}` : ''}`, by);
  }

  // another moment: a year, a month, an event
  const past = /(?<!\p{L})(?:было|исполнилось|стукнуло|was|did|turned|пош[её]л|пошла)(?!\p{L})/u.test(q);
  const on = (day: string, line: Entry | undefined): Reply => {
    const ages = ageAt(born, day);
    if (ages[0] < 0) return unknown(russian ? `${dayRu(day)}: ${saidOf(subject, 1, true)} тогда ещё не было.` : `On ${when(day)} ${saidOf(subject, 0, false)} wasn’t born yet.`);
    const later = day > today;
    return answered(russian ? `${dat} ${later ? 'будет' : 'тогда было'} ${orSaid(ages, true)}: это ${dayRu(day)}.` : `${name} ${later ? 'will be' : 'was'} ${orSaid(ages, false)}: that ${later ? 'is' : 'was'} ${when(day)}.`, [line, ...by]);
  };
  const inYear = /(?<!\d)(19\d\d|20\d\d)(?!\d)/u.exec(q)?.[1] ?? (/следующ\p{L}+ году|next year/u.test(q) ? String(year + 1) : /прошл\p{L}+ году|last year/u.test(q) ? String(year - 1) : /(?:этом году|this year)/u.test(q) ? String(year) : null);
  const month = words.map((word) => (russian ? MONTH_RU.indexOf(word) : -1)).find((n) => n >= 0) ?? -1;
  const season = /(?<!\p{L})(летом|осенью|весной|зимой)(?!\p{L})/u.exec(q)?.[1];
  const clause = whenAt >= 0 ? words.slice(words.findIndex((word) => word === 'когда' || word === 'when') + 1).join(' ') : '';
  if (clause) {
    // «когда мне будет 50»: my own age is the moment
    const other = whosIn(clause.split(' '), life, tools.marks)[0];
    const n = clause.split(' ').map(numberIn).find((one) => one !== null) ?? null;
    if (other && n !== null && REACH.test(clause) && other.said !== subject.said) {
      const its = await bornOf(other, tools);
      if (!its?.whole) return unknown(ageless(other, russian));
      const from = `${its.year + n}-${its.whole.slice(5)}`;
      const ages = [...new Set([...ageAt(born, from), ...ageAt(born, `${Number(from.slice(0, 4)) + 1}${from.slice(4)}`)])];
      return answered(russian ? `${cap(saidOf(other, 2, true))} ${from > today ? 'исполнится' : 'исполнилось'} ${n} ${dayRu(from)}, ${saidOf(subject, 2, true)} ${from > today ? 'будет' : 'было'} ${orSaid(ages.slice(0, 2), true)}.` : `${cap(saidOf(other, 0, false))} ${from > today ? (other.me ? 'turn' : 'turns') : 'turned'} ${n} on ${when(from)}, and ${saidOf(subject, 0, false)} ${from > today ? 'will be' : 'was'} ${orSaid(ages.slice(0, 2), false)}.`, by);
    }
    // «когда сломал руку»: it is their own doing
    const own = clause.replace(/^(?:he|she|they|он|она|они) /u, '');
    const theirs = whosIn(own.split(' '), life, tools.marks).length === 0 && !/^(?:мы|я|we|i)(?!\p{L})/u.test(own);
    const full = theirs ? `${saidOf(subject, 0, russian)} ${own}` : clause;
    const found = await dayOf(full, tools);
    return found ? on(found.day, found.line) : unknown(russian ? `Когда это было, здесь не сказано. ${born.whole ? `День рождения: ${dayRu(born.whole)}.` : ''}`.trim() : `Nothing here says when that was.${born.whole ? ` ${name} ${subject.me ? 'were' : 'was'} born on ${when(born.whole)}.` : ''}`);
  }
  const party = /(?<!\p{L})на (свадьбе|выпускном|похоронах|юбилее)(?!\p{L})/u.exec(q)?.[1];
  if (party) {
    const found = await dayOf(({ свадьбе: `была свадьба${subject.first && !kinOf(subject.first) ? ` ${saidOf(subject, 1, true)}` : ''}`, выпускном: 'был выпускной', похоронах: 'были похороны', юбилее: 'был юбилей' } as Record<string, string>)[party], tools);
    return found ? on(found.day, found.line) : null;
  }
  // «во сколько лет тима пошел в школу»: what they did stands in the question
  if (/^(?:во|в) сколько лет |^at what age |^how old was /u.test(q) && !inYear && month < 0 && !season) {
    const did = russian ? words.slice(words.indexOf('лет') + 1).join(' ') : '';
    if (did.split(' ').length > 1) { const found = await dayOf(did, tools); if (found) return on(found.day, found.line); }
  }
  if (inYear) {
    const n = Number(inYear) - born.year;
    if (n < 0 || n > 110) return null;
    if (!born.whole) return answered(russian ? `В ${inYear} году ${saidOf(subject, 2, true)} ${orSaid(ageAt(born, `${inYear}-12-31`), true)}.` : `${name} ${Number(inYear) > year ? 'will be' : 'was'} ${orSaid(ageAt(born, `${inYear}-12-31`), false)} in ${inYear}.`, by);
    return answered(cap(reached(n)), by);
  }
  if (month >= 0 || season) {
    if (!born.whole) return null;
    const ahead = /(?<!\p{L})(?:будет|исполнится|стукнет)(?!\p{L})/u.test(q);
    const this_ = `${year}${born.whole.slice(4)}`;
    const n = (ahead ? (this_ > today ? year : year + 1) : this_ <= today ? year : year - 1) - born.year;
    return answered(cap(reached(n)), by);
  }
  if (past && !/(?<!\p{L})(?:исполнилось|стукнуло|turned)(?!\p{L})/u.test(q)) return null;
  const ages = ageAt(born, today);
  const told = born.by && born.age > 0 ? (russian ? ` ${cap(dayRu(born.by.day))} ${born.turned ? 'исполнилось' : 'было'} ${born.age}.` : ` ${subject.me ? 'I' : name} ${born.turned ? 'turned' : 'was'} ${born.age} on ${when(born.by.day)}.`) : born.whole ? (russian ? ` День рождения: ${dayRu(born.whole)}.` : ` Born on ${when(born.whole)}.`) : '';
  if (/(?<!\p{L})(?:исполнится|стукнет|will|будет)(?!\p{L})/u.test(q) && born.whole) return answered(cap(reached(now + 1)), by);
  return answered(russian ? `${dat} ${orSaid(ages, true)}.${told}` : `${name} ${be} ${orSaid(ages, false)}.${told}`, by);
}
function ageless(who: Who, russian: boolean): string {
  if (who.me) return russian ? 'Мой возраст здесь не записан.' : 'Nothing here says how old I am.';
  return russian ? `Сколько лет ${saidOf(who, 2, true)}, здесь не сказано.` : `Nothing here says how old ${theyAre(saidOf(who, 0, false))}.`;
}

// ---------- what else is asked of somebody ----------

const PET = /^(?:кот|кота|коту|кошк\p{L}+|котенк\p{L}+|котенок|котик\p{L}*|собак\p{L}+|пес|пса|щен\p{L}+|попуга\p{L}+|хомяк\p{L}*|cat|dog|puppy|kitten|parrot|hamster|rabbit)$/u;
const nothingOf = (what: string, who: Who, russian: boolean): Reply => unknown(russian ? `${what} ${saidOf(who, 1, true)}, здесь не сказано.` : `Nothing here says ${what} ${saidOf(who, 0, false)}.`);

/** The same question in the words Ask knows, an answer, or null when it is none of these. */
/** Over which answer of the other rules this one is told: 'all' of them, one that tells only what is so 'now', a 'weak' one, or 'nothing'. */
export type Over = 'all' | 'now' | 'weak' | 'nothing';
export async function whoWhat(question: string, life: LeadLife, marks: Marks, finds: Finds): Promise<{ ask: string; over?: Over } | { reply: Reply; over?: Over } | null> {
  const russian = ru.isCyrillic(question);
  const q = plainly(question);
  const words = q.split(' ');
  if (words.length > 14) return null;
  const whos = whosIn(words, life, marks);
  const tools: Tools = { life, marks, finds, russian, hide: careHidden(marks, question, life.today) };
  const some = bare(words);
  const has = (one: RegExp) => one.test(q);

  // «имя кошки», «кличка кота», «кошку как зовут»
  const pet = some.find((word) => PET.test(word));
  if (russian && pet && some.length <= 4 && has(/(?<!\p{L})(?:имя|кличк\p{L}+|зовут|звали|назвали)(?!\p{L})/u) && !whos.some(({ me }) => !me)) return { ask: `Как зовут ${/^(?:кот|кош)/u.test(pet) ? 'кошку' : /^(?:собак|пес|пса|щен)/u.test(pet) ? 'собаку' : pet}?` };
  // «дата развода», «когда у нас был развод», «я в разводе?»
  if (russian && has(/(?<!\p{L})(?:развод\p{L}*|развел\p{L}+)(?!\p{L})/u) && !whos.some(({ me }) => !me) && (has(/(?<!\p{L})(?:когда|дат\p{L}+|числ\p{L}+|год\p{L}*)(?!\p{L})/u) || some.join(' ') === 'я в разводе') && some.length < 9 && !has(/(?<!\p{L})(?:после|до)(?!\p{L})/u)) { const same = 'Когда был развод?'; if (low(same) !== `${q}?`) return { ask: same }; }
  if (!whos.length) return null;
  const old = await howOld(q, words, whos, tools);
  if (old) return { reply: old, over: whos.some(({ of }) => of) || whos.filter(({ me }) => !me).length > 1 ? 'all' : has(/(?<!\p{L})(?:когда|when|было|исполнилось|was|were|will|будет|исполнится|в? ?(?:19|20)\d\d)(?!\p{L})/u) ? 'now' : 'weak' };

  const who = whos.find(({ me }) => !me);
  if (!who || whos.filter(({ me }) => !me).length > 1) return null;
  const nom = saidOf(who, 0, russian);
  // whoever is asked about is known only as somebody's: what is asked of them has no answer, and never the other's
  const nobody = who.of !== undefined && !who.first;
  if (has(russian ? /(?<!\p{L})(?:професси\p{L}+|по работе|кем (?:\p{L}+ ){0,3}работа\p{L}+|работа\p{L}+ кем|чем (?:\p{L}+ ){0,3}(?:занима\p{L}+|зарабат\p{L}+)|(?:занима\p{L}+|зарабат\p{L}+) чем|где (?:\p{L}+ ){0,3}работает)(?!\p{L})/u : /(?<!\p{L})(?:for a living|profession|occupation|work as|works as|(?:what|which) (?:is|does) .+ (?:job|work)|what .+ (?:do|does) for work|(?:'s|s) job)(?!\p{L})/u) && !has(/(?<!\p{L})(?:раньше|до|был|была|used to|before)(?!\p{L})/u)) {
    if (nobody) return { reply: nothingOf(russian ? 'Кем работает' : 'what', who, russian).kind === 'unknown' && russian ? unknown(`Кем работает ${saidOf(who, 0, true)}, здесь не сказано.`) : unknown(`Nothing here says what ${nom} does for a living.`) };
    return { ask: russian ? `Кем работает ${nom}?` : `What does ${nom} do for a living?` };
  }
  if (russian && has(/(?<!\p{L})(?:где|в как\p{L}+ (?:город\p{L}+|стран\p{L}+))(?!\p{L})/u) && (has(/(?<!\p{L})(?:жив[её]т|живут|проживает)(?!\p{L})/u) || (some.length === 2 && has(/сейчас|теперь/u)))) {
    if (nobody) return { reply: unknown(`Где живёт ${saidOf(who, 0, true)}, здесь не сказано.`) };
    return who.first || who.kin ? { ask: `Где живёт ${nom}?` } : null;
  }
  if (!russian && has(/^where (?:does|do|is|'s)? ?.+ (?:live|living|based)(?: now)?$/u) && nobody) return { reply: unknown(`Nothing here says where ${nom} lives.`) };
  if (russian && has(/(?<!\p{L})(?:как (?:\p{L}+ ){0,4}(?:зовут|звали|назвали)|(?:зовут|звали) (?:\p{L}+ ){0,2}как|имя|за кем замужем|на ком женат)(?!\p{L})/u) && !/(?<!\p{L})(?:что|когда|где|почему)(?!\p{L})/u.test(q)) {
    const spouse = has(/за кем замужем/u) ? 'муж' : has(/на ком женат/u) ? 'жена' : null;
    const asked = spouse ? whosIn([spouse === 'муж' ? 'мужа' : 'жену', ...genitive(who)], life, marks)[0] : who;
    if (asked?.of) return { ...(spouse ? { over: 'all' as const } : {}), reply: asked.first ? answered(`${cap(saidOf({ ...asked, of: undefined }, 0, true))}.${asked.entry ? ` ${phrase(asked.entry, true)}` : ''}`, asked.entry ? [asked.entry] : []) : unknown(`Как зовут ${saidOf(asked, 3, true)}, здесь не сказано.`) };
    if (asked?.kin === 'son' || asked?.kin === 'daughter') return { ask: asked.kin === 'son' ? 'Как зовут моего сына?' : 'Как зовут мою дочь?' };
    if (asked?.first && asked.kin && !kinOf(asked.first)) return { reply: answered(`${asked.first}.${asked.entry ? ` ${phrase(asked.entry, true)}` : ` В моих чатах: «${asked.name}».`}`, asked.entry ? [asked.entry] : []) };
    return null;
  }
  if (!russian && who.of && has(/(?:name|called)(?!\p{L})/u) && has(/^what|name$/u)) return { reply: who.first ? answered(`${who.first}.${who.entry ? ` ${phrase(who.entry)}` : ''}`, who.entry ? [who.entry] : []) : unknown(`Nothing here says what ${nom} is called.`) };
  if (russian && has(/(?<!\p{L})класс(?:е|а)?(?!\p{L})/u) && has(/(?<!\p{L})(?:как(?:ом|ой)|\d{1,2} или \d{1,2})(?!\p{L})/u) && !has(/(?<!\p{L})(?:когда|был|пош\p{L}+)(?!\p{L})/u) && some.length < 7 && who.first) return { ask: `В каком классе ${nom}?` };
  if (russian && has(/(?:себя чувству|чувству\p{L}+ себя|самочувстви|здоровье|как там|как дела)/u) && has(/(?<!\p{L})(?:как|самочувствие|здоровье)(?!\p{L})/u) && !who.of) return { ask: `Как ${who.kin === 'dad' ? 'папа' : who.kin === 'mom' ? 'мама' : nom}?` };
  // "whats abues bday", «какого числа др у ани»
  if (!who.of && has(/(?<!\p{L})(?:birthday|bday|b day|др|день рождения|днюха)(?!\p{L})/u) && (russian ? has(/(?<!\p{L})(?:как(?:ой|ого)|когда)(?!\p{L})/u) && some.length < 7 : has(/^(?:what's|whats|what is|when's|whens) .{2,30}(?:birthday|bday|b day)$/u))) return { over: 'all', ask: russian ? `Когда день рождения у ${saidOf(who, 1, true)}?` : `When is ${nom}'s birthday?` };
  const died = has(russian ? /(?<!\p{L})(?:умер(?:ла|ли)?|погиб(?:ла)?|скончал\p{L}+|не стало|смерт\p{L}+)(?!\p{L})/u : /(?<!\p{L})(?:die|died|death|pass away|passed away|passed)(?!\p{L})/u) && some.length < 9;
  // "when did marcus's grandpa die": told by Marcus
  if (died && who.of && has(/(?<!\p{L})(?:when|did|когда|умер\p{L}*)(?!\p{L})/u)) { const line = hasDied(who, tools); return line ? { over: 'all', reply: answered(phrase(line, russian), [line]) } : null; }
  // "how did my grandma die", «от чего умер дедушка»: what the lines around that day call it
  if (died && !who.of && has(russian ? /(?<!\p{L})(?:от чего|отчего|из за чего|почему|как|причин\p{L}+)(?!\p{L})/u : /^(?:how did|why did|what did|what (?:was|is) the cause)/u)) {
    const line = hasDied(who, tools);
    const named = them([...(who.name ? [who.name] : []), ...(kinOf(who.said) ?? (who.name ? kinOf(firstOf(who.name)) : null) ? [kinOf(who.said) ?? (kinOf(firstOf(who.name as string)) as string)] : [])]);
    const of = (text: string) => (low(text).match(/\p{L}+/gu) ?? []).some((word) => [named.nom, named.gen, named.dat, named.acc].some((each) => each.has(word)));
    const why = line ? life.found.filter((entry) => entry.day.length === 10 && Math.abs(dayNumber(entry.day) - dayNumber(line.day)) < 60 && (entry.kind === 'chat' || OWN.has(entry.kind)) && ILLNESS.test(entry.text) && of(entry.text) && !tools.hide?.(entry)).sort((a, b) => (a.day < b.day ? -1 : 1))[0] : undefined;
    if (line && why && why !== line) return { over: 'all', reply: answered(`${phrase(why, russian)} ${phrase(line, russian)}`, [why, line]) };
  }
  // «папа жив?», "is Grandpa alive"
  if (has(/(?<!\p{L})(?:жив|жива|alive)(?!\p{L})/u) && some.length < 5 && !who.of) {
    const dead = hasDied(who, tools);
    if (dead) return { over: 'nothing', reply: { kind: 'answer', sure: true, say: phrase(dead, russian), from: dead.kind === 'chat' ? 'chats' : 'mine', lines: [], rest: [] } };
    const kin = who.kin ? kinOf(who.said) : null;
    const [last] = kin && !who.name ? linesOf(kin, life, tools.hide) : life.found.filter((entry) => { const told = entry.kind === 'chat' ? toldIn(entry.text) : null; return !!told && told.by === who.name && !tools.hide?.(entry); }).sort((a, b) => (a.day < b.day ? 1 : -1));
    const gen = saidOf(who, 1, russian);
    return { over: 'nothing', reply: { kind: 'unknown', sure: true, settled: true, rest: last ? [last] : [], why: russian ? `Здесь нигде не сказано, что ${gen} больше нет.${last ? ` Самое новое: ${phrase(last, true)}` : ''}` : `Nothing here says that ${nom} passed away.${last ? ` The newest I have: ${phrase(last)}` : ''}` } as Reply };
  }
  return null;
}
const ILLNESS = /(?<!\p{L})(?:stroke|heart attack|heart failure|cancer|tumou?r|leukemia|pneumonia|covid|sepsis|kidney\p{L}*|liver|accident|crash|surgery|hospital|hospice|инсульт\p{L}*|инфаркт\p{L}*|рак\p{L}{0,2}|онколог\p{L}+|опухол\p{L}+|пневмони\p{L}+|ковид\p{L}*|авари\p{L}+|сердц\p{L}+|операци\p{L}+|больниц\p{L}+|тромб\p{L}*)(?!\p{L})/iu;
const genitive = (who: Who): string[] => low(saidOf(who, 1, true)).split(' ');

/** "When was the funeral?", «когда был концерт»: the day in my calendar, and not a line that only speaks of it. */
const WAS_IT = /^(?:when|what day) (?:was|were) (?:(?:the|my|our|that|last) )*(?<what>.+)$|^(?:когда|какого числа) (?:(?:у меня|у нас|был|была|было|были|в последний раз|последний|последняя|тот|та) )*(?<ru>.+)$/u;
export function inCalendar(question: string, reply: Reply, life: LeadLife): Reply | null {
  if (reply.kind !== 'answer' || !['chats', 'note', 'mine', 'post', 'diary'].includes(reply.from)) return null;
  const q = plainly(question);
  const russian = ru.isCyrillic(question);
  if (russian && !/(?<!\p{L})(?:был|была|было|были)(?!\p{L})/u.test(q)) return null;
  const found = WAS_IT.exec(q)?.groups;
  const its = stemsOf(found?.what ?? found?.ru ?? '');
  if (!its.length || its.length > 3 || (found?.what ?? found?.ru ?? '').split(' ').length > 4) return null;
  const line = life.found.filter(({ kind, day, text }) => kind === 'calendar' && day.length === 10 && day <= life.today && text.split(/\s+/u).length < 9 && ((said_) => its.every((stem) => said_.has(stem)))(new Set(stemsOf(text)))).sort((a, b) => (a.day < b.day ? 1 : -1))[0];
  return line ? { ...reply, from: 'calendar', say: phrase(line, russian), lines: reply.lines.filter((one) => one !== line).slice(0, 3) } : null;
}

// ---------- other words for the same question, when nothing was found ----------

const SAME: [RegExp, string][] = [
  [/(?<!\p{L})мирились(?!\p{L})/gu, 'помирились'], [/(?<!\p{L})(?:ругались|поругались|были в ссоре)(?!\p{L})/gu, 'поссорились'], [/(?<!\p{L})(?:съехались)(?!\p{L})/gu, 'стали жить вместе'],
  [/(?<!\p{L})(официально|насовсем|снова|опять|хоть раз|по времени|последний раз|в последний раз)(?!\p{L}) ?/gu, ''], [/(?<!\p{L})отец(?!\p{L})/gu, 'папа'], [/(?<!\p{L})отца(?!\p{L})/gu, 'папы'], [/(?<!\p{L})отцу(?!\p{L})/gu, 'папе'],
];
const QUESTION_WORD = /^(?:когда|где|куда|откуда|кто|что|чем|кем|как|какой|какая|какое|какие|почему|зачем|сколько)$/u;

/** The question once more, told in other ways, the closest first. */
/** Whether I was somewhere is told by my trips and photos, and by no other line. */
export const BEEN_THERE = /^(?:(?:и|а|so|and) )?(?:был[аи]? ли|был[аи]? (?:я|мы) (?:когда нибудь )?(?:в|на)|(?:я|мы) был[аи]? (?:в|на)|have (?:i|we) (?:ever )?been|was i (?:ever )?in|did (?:i|we) (?:ever )?(?:go|travel) to)(?!\p{L})/u;
export function otherWays(question: string, life: LeadLife, marks: Marks): string[] {
  const russian = ru.isCyrillic(question);
  const q = plainly(question);
  const words = q.split(' ');
  if (BEEN_THERE.test(q)) return []; // where I have been is told by my trips and photos
  const out: string[] = [];
  const add = (one: string) => { const said_ = cap(one.replace(/\s+/gu, ' ').trim()); if (said_ && low(said_) !== low(tidy(question)) && !out.includes(`${said_}?`)) out.push(`${said_}?`); };
  // the names of my own for what they are to me: «сестра» is «Оля»
  const whos = whosIn(words, life, marks);
  const by = (each: string[]) => { let done = [...each]; for (const who of [...whos].reverse()) if (who.kin && who.first && !kinOf(who.first)) { const at = [...who.at][0] ?? 0; done = [...done.slice(0, who.from), low(saidOf({ ...who, of: undefined }, at, russian)), ...done.slice(who.to + 1)]; } return done; };
  const front = (each: string[]) => { const at = each.findIndex((word) => QUESTION_WORD.test(word)); return at > 0 ? [each[at], ...each.slice(0, at), ...each.slice(at + 1)] : each; };
  const same = (text: string) => SAME.reduce((all, [from, to]) => all.replace(from, to), text);
  // «мой адрес» without «мой» is anybody's address
  const mine = /(?<!\p{L})(?:адрес|размер|рост|вес|номер|телефон|почт|парол|зарплат|доход|паспорт|групп\p{L}+ крови|диагноз|давлени|возраст)|^(?:а )?кто (?:у меня )?мо\p{L}{1,3}(?!\p{L})/u.test(q) || words.length < 3;
  const clean = (each: string[]) => each.filter((word) => !/^(?:же|там|вообще|случайно)$/u.test(word) && (mine || !/^(?:мо(?:й|я|е|и|его|ей|ему|ю|их|им)|наш(?![её]?л)\p{L}{0,3})$/u.test(word)));
  add(q);
  add(clean(by(words)).join(' '));
  if (russian) {
    add(front(words).join(' '));
    add(same(front(clean(words)).join(' ')));
    add(same(front(clean(by(words))).join(' ')));
  }
  return out.slice(0, 5);
}

/** «Мой начальник кто» is «кто мой начальник», and "when did I feel bad" is "when was I sad": the same question as it is mostly asked. */
export function asMostAsk(question: string): string {
  const q = plainly(question);
  const who = /^(?:а )?(мо(?:й|я|е|и)) ((?:лучш\p{L}+ )?\p{L}+) (?:это )?кто$/u.exec(q);
  if (who) return `Кто ${who[1]} ${who[2]}?`;
  const felt = /^когда (?:мне|у меня) (?:было )?(?:очень |так |реально )?(хорошо|плохо|хреново)$|^когда мне (хорошо|плохо) было$|^когда (?:у меня )?было (хорошее|плохое) настроение(?: у меня)?$|^when (?:did i feel|was i feeling|have i felt) (?:really |so |very )?(good|great|bad|awful|down|low|terrible)$/u.exec(q);
  const how = felt && (felt[1] ?? felt[2] ?? felt[3] ?? felt[4]);
  return !how ? question : /^(?:хорошо|хорошее|good|great)$/u.test(how) ? (felt[4] ? 'When was I happy?' : 'Когда мне было лучше всего?') : felt[4] ? 'When was I sad?' : 'Когда мне было грустно?';
}
