// "When is Leo back", "Vera leaves when", «когда Вера уезжает», "when is the dentist now": a plan is said, and then said again. "I return on the 9th",
// and two weeks later "the ferry was cancelled, Sunday the 12th now". The older line has the words of the question, and the newer one often hasn't, so the older
// one was told, or the day in my calendar that nobody changed. Here every line of the last months that names a day for it is read, and the
// newest word wins.
//
// Of somebody who comes or goes: what they wrote themselves, and what others wrote of them by name. Of a thing in my calendar: a newer message
// that moves it, when it has a word of it or goes on from the message that had the day of the calendar. Where the newest line has no day
// ("not coming after all", "maybe in spring"), no older day is told.
//
// In English and Russian. Phone-only.

import { careHidden, words as stemsOf, type Entry, type Marks } from './ask.ts';
import { contentOf } from './closest.ts';
import { addDays, count, dayNumber } from './dates.ts';
import { longDate } from './day.ts';
import { daysSaid } from './dayssaid.ts';
import { ahead } from './future.ts';
import { askedIn, isIn } from './holds.ts';
import { ASKING } from './nearest.ts';
import { toldIn } from './kinlines.ts';
import { clip, phrase, type LeadLife, type Reply } from './lead.ts';
import { sameName } from './again.ts';
import { firstOf } from './names.ts';
import { lostBy } from './over.ts';
import { namesThem, whosIn, type Who } from './relatives.ts';
import { dayIn, plainly } from './whowhat.ts';
import * as ru from './words.ts';

const word = (source: string, flags = 'iu') => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, flags);
const low = (text: string) => text.toLowerCase().replace(/ё/gu, 'е').replace(/[’‘`]/gu, "'");

// ---------- what was said lately ----------

type Turn = { entry: Entry; /** its place among the lines */ n: number; /** null for me */ by: string | null; /** whose chat, or which group */ chat: string; words: string; low: string; written: string; /** what was said just before it, in the same line */ after: string; days: string[] };
/** How far back a plan is looked for. */
const LATELY = 200;
const READ = new WeakMap<Entry[], { today: string; turns: Turn[] }>();
/** What everybody wrote in the last months, the oldest first: read once for a life, for it is asked at every question about a day ahead. */
function turnsOf({ found, today }: LeadLife): Turn[] {
  const had = READ.get(found);
  if (had?.today === today) return had.turns;
  const since = addDays(today, -LATELY);
  const turns: Turn[] = [];
  found.forEach((entry, n) => {
    if (entry.kind !== 'chat' || entry.day.length !== 10 || entry.day < since || entry.day > today) return;
    const told = toldIn(entry.text);
    const chat = told && (told.group ?? told.by ?? told.to);
    if (!told || !chat) return;
    const add = (by: string | null, words: string, written: string, after: string) => { if (words.trim()) turns.push({ entry, n, by, chat, words, low: low(words), written, after, days: daysSaid(words, written, after).map(({ day }) => day) }); };
    if (told.by) add(told.by, told.words, entry.wrote || entry.day, '');
    add(null, told.mine, entry.day, told.words);
  });
  turns.sort((a, b) => (a.written < b.written ? -1 : a.written > b.written ? 1 : a.n - b.n));
  READ.set(found, { today, turns });
  return turns;
}

/** Whoever passed away or is kept quiet isn't brought up by a day. */
const mayTell = ({ by, chat }: Turn, marks: Marks): boolean => ![by, chat].some((one) => one !== null && (marks.gone.has(one) || marks.quiet.has(one)));
/** Said of a day that takes the place of another. */
const MOVED = word(String.raw`moved?|moving it|chang(?:ed|ing)|pushed|bumped|resched\p{L}+|postponed|delayed|instead|new (?:one|date|day|time)|now|actually|after all|earlier than|not till|not until|cancell?ed|перен[её]с\p{L}*|перенос\p{L}*|сдвину\p{L}+|сдвига\p{L}+|поменя\p{L}+|отменил\p{L}*|теперь|вместо|раньше|позже|уже не|не успева\p{L}+|новая дата|все-таки|всё-таки`);
const inDays = (day: string, today: string, russian: boolean) => { const n = dayNumber(day) - dayNumber(today); return n === 0 ? (russian ? 'сегодня' : 'today') : n === 1 ? (russian ? 'завтра' : 'tomorrow') : russian ? `через ${ru.thousandsRu(n)} ${ru.plural(n, 'день', 'дня', 'дней')}` : `in ${count(n, 'day')}`; };
/** The line as a sentence, with enough of it that the day is in it. */
function quoteOf({ entry, words }: Turn, part: string, russian: boolean): string {
  let say = phrase(entry, russian);
  const short = [10, 18].map((n) => clip(words, n)).find((one) => one.endsWith('…') && one !== words.trim() && say.includes(one));
  if (short) say = say.replace(short, () => (words.split(/\s+/u).length <= 30 ? words.trim() : `…${part.trim()}…`));
  return /[.!?…”»]$/u.test(say) ? say : `${say}.`;
}
/** "Monday, January 4, 2027, in 5 days. On Dec 27, 2026 Leo wrote: ..." */
const byWord = (turn: Turn, part: string, day: string, beside: Entry[], life: LeadLife, russian: boolean): Reply => ({ kind: 'answer', sure: true, from: 'chats', say: `${russian ? ru.dayLabel(day) : longDate(day)}, ${inDays(day, life.today, russian)}. ${quoteOf(turn, part, russian)}`, lines: beside.slice(0, 3), rest: [] });
const onCalendar = (line: Entry, turn: Turn | null, life: LeadLife, russian: boolean): Reply => ({ kind: 'answer', sure: true, from: 'calendar', say: `${russian ? `${ru.dayLabel(line.day)}, ${inDays(line.day, life.today, true)}: «${clip(line.text, 24)}».` : `On ${longDate(line.day)}, ${inDays(line.day, life.today, false)}: “${clip(line.text, 24)}”.`}${turn ? ` ${quoteOf(turn, turn.words, russian)}` : ''}`, lines: turn ? [turn.entry] : [], rest: [], plan: line.day } as Reply);
const noDay = (turn: Turn, part: string, russian: boolean): Reply => ({ kind: 'answer', sure: true, from: 'chats', say: `${russian ? 'Дня здесь пока нет.' : 'No day for it is written down here.'} ${quoteOf(turn, part, russian)}`, lines: [], rest: [] });

// ---------- somebody comes, is back, or leaves ----------

type Way = 'in' | 'out';
const IN = word(String.raw`back|returns?|returning|comes?|coming|arriv\p{L}+|lands?|landing|gets? (?:in|here|there)|getting (?:in|here|there)|be (?:here|there)|visit\p{L}*|fl(?:y|ies|ying) in|приед\p{L}+|приезжа\p{L}+|прилеч\p{L}+|прилет\p{L}+|прибыва\p{L}+|верн(?:усь|[её]мся|[её]тся|утся)|возвраща\p{L}+|обратно|назад|выйд(?:у|[её]т|ем)|выхож[уи]?|выходит`);
const OUT = word(String.raw`leav(?:e|es|ing)|(?:go|goes|going|heading|heads?|fly|flies|flying|drive|drives|driving) (?:back|home|out|away)|out(?! of (?!town))|gone|mov(?:e|es|ing) out|stay(?:s|ing)?|here (?:till|until|til)|with (?:you|us) (?:till|until|til)|уед\p{L}+|уезжа\p{L}+|улеч\p{L}+|улет\p{L}+|съезжа\p{L}+|съед(?:у|[её]т|ем|ут)|оста(?:юсь|[её]мся|[её]тся|ются|нусь|немся|нется|нутся)|побуд\p{L}+|домой`);
const TILL = word('till|until|til|thru|through|до');
/** "Away till the 9th", «в отпуске до 5го»: that is the day they are back. */
const AWAY = word(String.raw`away|gone|out|off|vacation|trip|sick|у мамы|у родителей|у бабушки|в отпуске|на больничном|в отъезде|в командировке|уехал\p{L}*`);
const HERE = word(String.raw`here|with (?:you|us|me)|in town|stay(?:s|ing)?|have (?:u|you|him|her)|у (?:нас|вас|тебя|меня)|здесь|тут|оста\p{L}+|побуд\p{L}+`);
const NOT = word(String.raw`not|n't|can't|cant|cannot|won't|wont|isn't|isnt|never|не|никак`);
/** "Not back yet" takes nothing back. */
const NOT_YET = word('yet|still|till|until|before|еще|пока|раньше');
const LOOSE = word(String.raw`(?:end|middle|start|beginning|early|late) (?:of )?(?:the |next )?(?:month|week|year|jan\p{L}*|feb\p{L}*|mar\p{L}*|apr\p{L}*|may|jun\p{L}*|jul\p{L}*|aug\p{L}*|sep\p{L}*|oct\p{L}*|nov\p{L}*|dec\p{L}*)|in (?:the )?(?:spring|summer|fall|autumn|winter|new year|january|february|march|april|may|june|july|august|september|october|november|december)|next (?:week|month|year)|(?:в (?:конце|начале|середине)|ближе к) \p{L}+|весной|летом|осенью|зимой|после праздников|в (?:январе|феврале|марте|апреле|мае|июне|июле|августе|сентябре|октябре|ноябре|декабре)|на (?:следующей|той) неделе`);
const PARTS = /[.!?;,…\n]+|(?<!\p{L})(?:and|n|then|but|so|because|bc|cause|cuz|и|а|но|потом|зато|потому что)(?!\p{L})|[&+]/giu;
const IF = word('if|unless|whether|если|вдруг');
/** What may stand before "coming" or "back" where the writer means themselves. */
const MYSELF = new Set("i im i'm ill i'll i'd id ive i've we were we're we'll well will be am are gonna going to actually prob probably now ok okay oh yes yeah yep finally just still only maybe def definitely then so and but my our flight plane bus train ticket till until get getting got the on by love lol ugh babe mom dad well not isnt again soon today booked update я мы мой наш мам пап ну да уже только точно теперь наверное скорее всего все всё таки снова завтра рейс поезд билет к вам тебе нам в на с не раньше буду будем взял взяла вроде".split(' '));
const THIRD = /^(?:he|she|they|he's|she's|they're|hes|shes|theyre|он|она|они)$/u;
const FILLER = new Set("is was has gonna going to will be 's now actually prob probably also just only finally the my our says said thinks wants uncle aunt grandma grandpa cousin friend теперь уже вроде наверное точно говорит сказал сказала тоже все-таки будет к нам вам мне опять снова из в на".split(' '));

/** "Changed to Sunday the 12th", «лечу 14 января»: nothing in it but a day, so not "they pushed the knee to the 26th". */
const BARE = new Set('it its that thats new one date day is be make made it to not from of flight flights ticket moved changed instead later earlier lol sorry like maybe лечу летим рейс билет новый новая другой перенесли поменял поменяла числа число января февраля марта апреля мая июня июля августа сентября октября ноября декабря monday tuesday wednesday thursday friday saturday sunday понедельник вторник среду четверг пятницу субботу воскресенье'.split(' '));
const onlyADay = (part: string): boolean => { const days = daysSaid(part, '2026-01-01'); let rest = part; for (const { at, end } of [...days].reverse()) rest = `${rest.slice(0, at)} ${rest.slice(end)}`; return rest.split(/[^\p{L}']+/u).filter(Boolean).every((one) => BARE.has(one) || MYSELF.has(one)); };

type Said = { turn: Turn; part: string; way: Way | 'either'; day: string | null; moved: boolean };

/** Whether they wrote it: by their whole name, or by the first one where they only write in a group. */
const isBy = (who: Who, by: string | null): boolean => by !== null && (who.name ? by === who.name : !!who.first && !who.of && sameName(firstOf(by), who.first));
/** Whether the words before the verb are about that person: themselves in their own message, or named in somebody else's. */
function ofThem(who: Who, turn: Turn, before: string, verb: string, all: string): boolean {
  const its = before.split(/[^\p{L}']+/u).filter(Boolean);
  const russian = ru.isCyrillic(verb);
  // "mom comes on the 5th" and «приедет 5го» in their own message are of somebody else
  if (isBy(who, turn.by)) return its.every((one) => MYSELF.has(one) || MOVED.test(one)) && !(russian && /(?:[её]т|ит|ут|ют|ат|ят)(?:ся)?$/u.test(verb)) && (!its.some((one) => /^(?:mom|dad)$/u.test(one)) || its.some((one) => /^(?:i|im|i'm|i'll|ill|we|we're|we'll)$/u.test(one)));
  if (!namesThem(who, turn.words) || (russian && /(?:у|ю|[её]м|им)(?:сь|ся)?$/u.test(verb))) return false;
  // "you're back on the 5th" and "I come with Vera" are not of her
  const left = its.filter((one) => !FILLER.has(one) && !namesThem(who, one));
  const named = its.some((one) => namesThem(who, one));
  return (named || its.some((one) => THIRD.test(one)) || (!its.length && ru.isCyrillic(all))) && left.every((one) => THIRD.test(one)) && left.length < 2;
}
/** Everything said of when they come or go, the oldest first. */
function saidOfWays(who: Who, turns: Turn[]): Said[] {
  const out: Said[] = [];
  const asksWhen = word(String.raw`when|how long|till when|until when|когда|надолго|до какого|какого числа|сколько`);
  const lastIn = new Map<string, Turn>();
  for (const turn of turns) {
    const before = lastIn.get(turn.chat);
    lastIn.set(turn.chat, turn);
    const theirs = isBy(who, turn.by);
    if (!theirs && !namesThem(who, turn.words)) continue;
    if (/\?\s*$/u.test(turn.words)) continue;
    const parts = turn.low.split(PARTS).map((one) => one.trim()).filter(Boolean);
    const read = parts.map((part) => {
      const [comes, goes] = [IN.exec(part), OUT.exec(part)];
      const till = TILL.exec(part);
      const verb = comes && goes ? (/^(?:back|home)$/u.test(comes[0]) && goes.index < comes.index ? goes : /^out$/u.test(goes[0]) ? comes : goes.index < comes.index ? goes : comes) : comes ?? goes;
      const days = daysSaid(part, turn.written, turn.after).map(({ day }) => day);
      const own = verb ? ofThem(who, turn, part.slice(0, verb.index), verb[0], part) : till ? ofThem(who, turn, part.slice(0, till.index).replace(AWAY, ' ').replace(HERE, ' ').replace(/(?<!\p{L})(?:с детьми|with the kids)(?!\p{L})/gu, ' '), '', part) : false;
      let way: Way | 'either' | null = verb ? (verb === comes ? 'in' : 'out') : null;
      if (till) way = AWAY.test(part) && !HERE.test(part) ? 'in' : HERE.test(part) || verb === goes ? 'out' : way ?? 'either';
      return { part, days, way: own && !IF.test(part) ? way : null, not: NOT.test(part) && !NOT_YET.test(part), loose: LOOSE.test(part), verb: !!verb, till: !!till };
    });
    // a number alone in a later part counts on from the day before it: "land on the 21st and leave the 2nd"
    const whole = turn.days;
    let at = 0;
    for (const one of read) one.days = one.days.map((day) => whole[at++] ?? day);
    if (at !== whole.length) read.forEach((one) => { one.days = one.days.filter((day) => whole.includes(day)); });
    let any = false;
    read.forEach((one, i) => {
      const moved = MOVED.test(turn.low);
      if (one.way && one.days.length) { out.push({ turn, part: one.part, way: one.way, day: one.days[0], moved }); any = true; return; }
      if (one.days.length && !one.verb) {
        // "Sunday the 12th now, gets in at noon": the way stands in the part beside it
        const beside = [read[i - 1], read[i + 1]].find((next) => next?.way && !next.days.length && !next.not);
        const few = one.part.split(/\s+/u).length;
        const answers = theirs && few <= 5 && !!before && before.by === null && before.written === turn.written && asksWhen.test(before.low);
        if (beside?.way) { out.push({ turn, part: one.part, way: beside.way, day: one.days[0], moved }); any = true; }
        else if (theirs && (answers || (moved && onlyADay(one.part)))) { out.push({ turn, part: one.part, way: 'either', day: one.days[0], moved }); any = true; }
        return;
      }
      // "not coming after all", "maybe in spring"
      if (one.way && !one.days.length && (one.loose || (one.not && /^(?:in|out)$/u.test(one.way)))) out.push({ turn, part: one.part, way: one.way, day: null, moved });
    });
    if (any) for (let i = out.length - 1; i >= 0 && out[i].turn === turn; i--) if (out[i].day === null) out.splice(i, 1);
  }
  return out;
}

const ASKS_WHEN = /^(?:when|whens|when's|day|date|когда|скоро)$/u;
const ASKS_TILL = /(?<!\p{L})(?:how long|till when|until when|til when|до (?:какого|каких|когда)|надолго|на сколько|сколько (?:еще |дней )?(?:пробудет|пробудут|погостит|побудет))(?!\p{L})/u;
const COMES = /^(?:back|returns?|returning|comes?|coming|arrives?|arriving|lands?|landing|visits?|visiting|here|приед(?:ет|ут)|приезжа(?:ет|ют)|прилет(?:ит|ят)|прилета(?:ет|ют)|верн(?:ется|утся)|возвраща(?:ется|ются)|обратно|назад|выйдет|выходит|прибыва(?:ет|ют))$/u;
const GOES = /^(?:leaves?|leaving|out|gone|away|stays?|staying|уезжа(?:ет|ют)|уед(?:ет|ут)|улет(?:ит|ят)|улета(?:ет|ют)|съезжа(?:ет|ют)|съед(?:ет|ут)|пробудет|пробудут|погостит|побудет|домой)$/u;
const TRAVELS = /^(?:fl(?:y|ies|ying)|летит|летят|goes|going|go|moves?|moving)$/u;
const PLAIN = new Set("what is are r do does will be the a to in on for from our us me my mine i we here now again next this time exactly actually going gonna get gets getting go goes so then and hey ok u town home house over until till til by how long many days have with around supposed finally lol pls please of it's its у к ко на в во с со из до от за нас нам мне меня мной ко же а и ну ли ты числа число какого каких какой день дня еще опять снова теперь наконец больничного отпуска больничный отпуск работу работы будет будут мой моя мои наш наша сюда приехать город дома гостит гости".split(' '));
/** "When is Leo back", "Leo leaves when", «до какого Лео у нас». */
function wayAsked(q: string, words: string[], life: LeadLife, marks: Marks): { who: Who; way: Way | 'any' } | null {
  const till = ASKS_TILL.test(q);
  if ((!till && !words.some((one) => ASKS_WHEN.test(one)) && !/какого числа|what (?:day|date)/u.test(q)) || words.length > 11) return null;
  if (word('did|was|were|last|usually|if|should|work|ago|since|приезжал\\p{L}*|был\\p{L}*').test(q)) return null;
  // "flight" at the head of a message looks like a name
  const whos = whosIn(words, life, marks).filter(({ me, said }) => !me && !TRAVEL.test(said));
  // somebody only others write of, by a name nobody else has, «Ромыч», or a parcel: whatever the one word is that isn't of the question itself
  const unknown = whos.length ? [] : words.flatMap((one, i) => (one.length > 2 && !PLAIN.has(one) && !ASKS_WHEN.test(one) && !COMES.test(one) && !GOES.test(one) && !TRAVELS.test(one) && !/^(?:надолго|сколько|дней|каких)$/u.test(one) ? [i] : []));
  const [who, ...more] = unknown.length === 1 ? [{ first: words[unknown[0]].replace(/^\p{L}/u, (letter) => letter.toUpperCase()), at: new Set<number>(), said: words[unknown[0]], from: unknown[0], to: unknown[0] } as Who] : whos;
  if (!who || more.length) return null;
  const rest = words.filter((_, i) => i < who.from || i > who.to);
  const goes = rest.some((one) => GOES.test(one)) || /(?<!\p{L})(?:go|goes|going|fly|flies|flying|head|heads|heading) (?:back|home|out|away)(?!\p{L})/u.test(rest.join(' '));
  const comes = rest.some((one) => COMES.test(one));
  const travels = rest.some((one) => TRAVELS.test(one));
  if (!goes && !comes && !travels && !till) return null;
  if (rest.some((one) => !PLAIN.has(one) && !ASKS_WHEN.test(one) && !COMES.test(one) && !GOES.test(one) && !TRAVELS.test(one) && !/^(?:when|надолго|сколько|когда|каких|дней)$/u.test(one))) return null;
  // "when do I leave for Vera's" is about me
  if (/(?<!\p{L})(?:do|am|will|can) (?:i|we)(?!\p{L})/u.test(q) && !/how long do (?:i|we) have/u.test(q)) return null;
  if (/(?<!\p{L})(?:я|мы)(?!\p{L})/u.test(q)) return null;
  return { who, way: goes || (till && !comes) || (till && /(?<!\p{L})here(?!\p{L})/u.test(q)) ? 'out' : comes ? 'in' : 'any' };
}
const TRAVEL = word(String.raw`flights?|fl(?:y|ies|ying)|plane|train|bus|рейс|вылет\p{L}*|летит|летят|лечу|летим|самол[её]т|поезд|trip|drive`);
/** "Flight to Vera", "flight home from Vera", «рейс к Вере»: the way is mine, and she is where it goes. "Vera flies to Reno" is hers. */
export function onlyToThem(text: string, who: Who): boolean {
  if (!TRAVEL.test(text) && !word('home|back|домой|обратно').test(text)) return false;
  const words = text.split(/[^\p{L}'’]+/u).filter(Boolean);
  const at = words.flatMap((one, i) => (namesThem(who, one.replace(/['’]s$/u, '')) ? [i] : []));
  return at.length > 0 && at.every((i) => { let n = i - 1; while (n >= 0 && /^(?:my|our|the|see|visit|aunt|uncle|grandma|sister|brother|моей|моему|нашей|нашему|маме|сестре|брату|т[её]те|тете|дяде)$/iu.test(words[n])) n--; return /^(?:to|from|with|and|for|see|visit|at|к|ко|от|с|со|и|у)$/iu.test(words[n] ?? '') || /^(?:see|visit)$/iu.test(words[i - 1] ?? ''); });
}
const HOLIDAY = word(String.raw`birthday|bday|b-day|hbd|anniversary|wedding|др|день рожд\p{L}+|днюха|годовщин\p{L}+|юбилей|свадьб\p{L}+`);

/** When somebody comes, is back or leaves, by the newest word on it; null when nothing says so, or something else is asked. */
export function whenTheyMove(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = plainly(question);
  const words = q.split(' ');
  const asked = wayAsked(q, words, life, marks);
  if (!asked) return null;
  const { who, way } = asked;
  if ((who.of && !who.first) || (who.name && (marks.gone.has(who.name) || marks.quiet.has(who.name) || lostBy(life.mine, who.name) !== null || life.parted?.(who.name)))) return null;
  const russian = ru.isCyrillic(question);
  const { today } = life;
  const hide = careHidden(marks, question, today);
  const plans = ahead(life).filter((line) => line.day.length === 10 && line.kind === 'calendar' && namesThem(who, line.text) && !HOLIDAY.test(line.text) && !hide?.(line) && !onlyToThem(line.text, who));
  const wayOf = (text: string): Way | null => (OUT.test(text) ? 'out' : IN.test(text) ? 'in' : null);
  if (way === 'any') { const line = plans.find(({ text }) => TRAVEL.test(text)); return line ? onCalendar(line, null, life, russian) : null; }
  const line = plans.find(({ text }) => wayOf(text) === way) ?? (way === 'in' ? plans.find(({ text }) => contentOf(text).filter((stem) => !namesThem(who, stem)).length === 0) : undefined);
  const all = saidOfWays(who, turnsOf(life).filter(({ entry }) => !hide?.(entry)));
  // "the 12th now" is said of what was still to come then: only one way may be open
  const open = (one: Said, i: number): boolean => { if (one.way !== 'either') return one.way === way; const before = all.slice(0, i).filter((had) => had.day !== null && had.way !== 'either' && had.day >= one.turn.written); const ways = new Set(before.map((had) => had.way)); return ways.size === 1 ? ways.has(way) : !ways.size; };
  const its = all.filter(open);
  const last = its[its.length - 1];
  const till = ASKS_TILL.test(q);
  if (!last) return line && !(till && way === 'out') ? onCalendar(line, null, life, russian) : null;
  const older = its.slice(0, -1).filter((one) => one.turn !== last.turn).reverse();
  if (last.day === null) {
    // an old "maybe in spring" says nothing against my calendar
    return line ? null : older.some(({ day }) => day !== null && day >= today) || last.turn.written >= addDays(today, -45) ? noDay(last.turn, last.part, russian) : null;
  }
  if (last.day < today) return line ? onCalendar(line, null, life, russian) : null;
  if (!line) return byWord(last.turn, last.part, last.day, older.filter(({ day }) => day !== null && day !== last.day).map(({ turn }) => turn.entry), life, russian);
  // "how long is she staying", and my calendar has both days: they are counted from each other (whenahead.ts)
  if (line.day === last.day) return till && way === 'out' ? null : onCalendar(line, last.turn, life, russian);
  // the calendar has the day they gave first, or they say that it was moved
  if (last.moved || older.some(({ day }) => day === line.day) || older.some(({ day }) => day !== null && day !== last.day)) return byWord(last.turn, last.part, last.day, [line, ...older.map(({ turn }) => turn.entry)], life, russian);
  return onCalendar(line, last.turn, life, russian);
}

// ---------- a day of mine that was moved ----------

const OF_A_DAY = word(String.raw`when|whens|when's|what (?:day|date)|date|how (?:many days|long|soon) (?:until|till|til|before)|next|когда|какого (?:числа|дня)|к какому (?:числу|дню)|какая дата|(?:через )?сколько (?:дней|осталось)|следующ\p{L}+|ближайш\p{L}+`);
const OF_BEFORE = word(String.raw`did|was|were|last|ago|have|has|had|since|first|used to|usually|прошл\p{L}+|последн\p{L}+|назад|впервые|обычно`);
export const A_PAST = /(?<!\p{L})(?!(?:дел|стол|зал|бал|школ)\p{L}*)\p{L}{3,}(?:л|ла|ло|ли|лся|лась|лось|лись)(?!\p{L})/u;
/** The old day given up: "off on the 7th", «7-го не будет». */
const GIVEN_UP = word(String.raw`off|not|n't|won't|can't|cant|wont|no longer|отмен\p{L}+|не|вместо`);
const YES = /^\W*(?:ok|okay|k|yes|yep|yeah|sure|fine|good|great|works|perfect|deal|да|ок|окей|хорошо|ладно|давай\p{L}*|договорились|понял\p{L}*|угу|ага)(?!\p{L})/iu;
/** A day that is said to be so: "can we move it to the 14th?" only when it was agreed to. */
const settled = (turn: Turn, turns: Turn[], i: number): boolean => { if (!/\?\s*$/u.test(turn.words)) return true; const next = turns.slice(i + 1, i + 6).find(({ chat }) => chat === turn.chat); return !!next && next.by !== turn.by && YES.test(next.words); };

const OF_THE_WAY = new Set('home back домой обратно назад приезжает приедет уезжает приехать arrive arrives leaves leave visit trip train'.split(' ').flatMap((one) => stemsOf(one)));
const namesOf = (name: string): string[] => stemsOf(firstOf(name));
/** Told by the newest word already. */
const BY_WORD = /^(?:\p{L}+day, \p{L}+ \d{1,2}, \d{4}, (?:today|tomorrow|in \d)|\d{1,2} \p{L}+ \d{4} года, (?:сегодня|завтра|через )(?:[^«:]*)\. \d)/u;

/** "When is the dentist": the day in my calendar, or in the first message about it, gives way to a newer message that names another one. Null when
 * nothing newer does. */
export function movedSince(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply | null {
  const q = plainly(question);
  if ((reply.kind !== 'answer' && reply.kind !== 'unknown') || (reply.kind === 'unknown' && reply.settled) || !OF_A_DAY.test(q) || OF_BEFORE.test(q) || (ru.isCyrillic(q) && A_PAST.test(q)) || HOLIDAY.test(q)) return null;
  const russian = ru.isCyrillic(question);
  const { today } = life;
  if (reply.kind === 'answer' && BY_WORD.test(reply.say)) return null;
  const plan = reply.kind === 'answer' && (reply.from === 'calendar' || reply.from === 'mine') ? reply.plan ?? dayIn(reply.say) ?? undefined : undefined;
  if (reply.kind === 'answer' && !plan && reply.from !== 'chats') return null;
  if (plan && plan < today) return null;
  const hide = careHidden(marks, question, today);
  const line = plan ? ahead(life).find((one) => one.day === plan && one.kind === 'calendar' && reply.kind === 'answer' && reply.say.includes(clip(one.text, 24).replace(/…$/u, '').slice(0, 60))) : undefined;
  if (plan && !line) return null;
  const turns = turnsOf(life);
  // what it is called: a person's name alone may be of anything of theirs
  const people = (stem: string) => life.people.some(({ name }) => stemsOf(name).includes(stem));
  // … and my flight isn't moved by the flight of somebody else
  const titled = new Set((line ? contentOf(line.text) : []).filter((stem) => !people(stem) && !/\d/u.test(stem) && !TRAVEL.test(stem) && !OF_THE_WAY.has(stem)));
  const mine = (turn: Turn): boolean => !line || !TRAVEL.test(line.text) || turn.by === null || word('your|ur|ваш\\p{L}*|тво\\p{L}+|вас').test(turn.low);
  const asked = askedIn(question, life, marks);
  const things = asked.things.filter(({ stem }) => !ASKING.has(stem));
  // "priscilla's gig": a word that is nobody I know is the thing itself
  const unknown = asked.others.filter((who) => !who.name && !who.kin && who.said);
  if (!line && !things.length && !unknown.length) return null;
  const hasAll = (turn: Turn): boolean => { const stems = stemsOf(turn.words); const whose = stemsOf(`${turn.by ?? ''} ${turn.chat}`); return (things.some((thing) => isIn(thing, turn.words, stems)) || (!things.length && unknown.length > 0)) && things.every((thing) => isIn(thing, turn.words, stems) || whose.some((stem) => stem === thing.stem || `${stem}s` === thing.stem)) && asked.others.every((who) => isBy(who, turn.by) || (who.name && turn.chat === who.name) || (unknown.includes(who) && stemsOf(who.said).some((stem) => stems.includes(stem))) || namesThem(who, turn.words)); };
  // "my dentist moved me to the 20th" is theirs, unless it goes on from the message that had my day
  const theirOwn = (turn: Turn): boolean => turn.by !== null && word("my|me|i|i'm|im|мой|моя|мою|мое|мне|меня|я").test(turn.low) && (!word("you|your|u|ur|we|us|our|вас|ваш\\p{L}*|вам|тебя|тебе|тво\\p{L}+|мы|нас|нам|наш(?:а|е|и|у|его|ей|ему|им|их|ими|ем)?").test(turn.low) || /(?<!\p{L})(?:my|мой|моя|мое|мою) (?:\p{L}+ ){1,2}(?:moved|pushed|bumped|changed|put|rescheduled|перен[её]с\p{L}*|сдвинул\p{L}*) (?:me|it|меня|мне)(?!\p{L})/u.test(turn.low)) && !asked.others.some((who) => isBy(who, turn.by)) && !(line && namesOf(turn.by).some((stem) => stemsOf(line.text).includes(stem)));
  // "my dentist moved me to the 12th" is of another thing than the club we wrote of, in the same chat
  const another = (turn: Turn): boolean => turn.by !== null && [...turn.low.matchAll(/(?<!\p{L})(?:my|мой|моя|мою|мое|моего|моей) (\p{L}{3,})/gu)].some(([, thing]) => !stemsOf(thing).some((stem) => titled.has(stem) || things.some((one) => one.stem === stem)));
  /** the last message with a day in each chat, and whether it had the day of my calendar or was of what is asked */
  const before = new Map<string, boolean>();
  let top: { turn: Turn; day: string; of: boolean } | null = null;
  const older: Entry[] = [];
  turns.forEach((turn, i) => {
    const coming = turn.days.filter((one) => one >= today);
    // "off on the 7th, we do the 21st": the day it had, and the one it has now
    const other = line && coming.length === 2 && coming.includes(line.day) && (MOVED.test(turn.low) || GIVEN_UP.test(turn.low)) ? coming.find((one) => one !== line.day) : undefined;
    const day = other ?? coming[0] ?? turn.days[0];
    if (!day || hide?.(turn.entry) || !mayTell(turn, marks) || !settled(turn, turns, i)) return;
    const moved = MOVED.test(turn.low);
    const goesOn = before.get(turn.chat) === true;
    const shares = line ? contentOf(turn.words).some((stem) => titled.has(stem)) : hasAll(turn);
    const old = !!line && turn.days.includes(line.day);
    const its = mine(turn) && (goesOn || !theirOwn(turn)) && (old || (line ? (shares && (moved || goesOn)) || (goesOn && moved && !another(turn)) : shares || (goesOn && moved && onlyADay(turn.low.split(PARTS).find((part) => daysSaid(part, turn.written).length) ?? turn.low))));
    before.set(turn.chat, its);
    if (!its) return;
    if (top) older.unshift(top.turn.entry);
    top = { turn, day, of: old && !other };
  });
  const last = top as { turn: Turn; day: string; of: boolean } | null;
  if (!last || last.of || last.day < today || last.day === line?.day) return null;
  const part = last.turn.words.split(/(?<=[.!?])\s+/u).find((one) => daysSaid(one, last.turn.written).some(({ day }) => day === last.day)) ?? last.turn.words;
  return byWord(last.turn, part, last.day, [...(line ? [line] : []), ...older.filter((one) => one !== last.turn.entry)], life, russian);
}
/** What was written lately of a day still to come, the newest first: "pancakes at ours on the 6th". */
export function writtenOf(day: string, question: string, life: LeadLife, marks: Marks): Reply | null {
  const hide = careHidden(marks, question, life.today);
  const turns = turnsOf(life);
  const its = turns.filter((turn, i) => turn.days.includes(day) && turn.by !== null && mayTell(turn, marks) && !hide?.(turn.entry) && settled(turn, turns, i) && /\p{L}{3}/u.test(turn.words)).reverse();
  const [first] = its;
  return first ? byWord(first, first.words, day, its.slice(1).map(({ entry }) => entry), life, ru.isCyrillic(question)) : null;
}
