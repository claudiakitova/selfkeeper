// The lines nearest to a question, the best first: every line that shares something with it is held against the others, and none is
// thrown away for a word it doesn't have. A word that few lines have says more than one that many have; a note that begins with what is
// asked ("abue's conchas: 500g flour") is about it as a whole; a message is read together with the ones around it, for the answer is
// often in the next one. This says no answer by itself: it is what is shown as near, and what an AI on the phone may choose from.
//
// In English and Russian. Phone-only.

import { careHidden, linesWith, monthNumber, timesIn, words as stemsOf, wordsOnce, type Entry, type Marks } from './ask.ts';
import { alike, asWords, HOW_MUCH, isNamed, timeOf } from './closest.ts';
import { sameName } from './again.ts';
import { bringsUp } from './apart.ts';
import { AN_AGE, chatWith, dayAfter, dayOfYear, endsOf, IS_SOMEBODY, linesOfDays, onTripThere, WHO_IS } from './besides.ts';
import { asksSecret, holdsSecret } from './secret.ts';
import { hasIt, hasThem, LIKE, linesOf, lookedFor, SAME } from './lookedfor.ts';
import { firstOf } from './names.ts';
import { toldOf } from './told.ts';
import { OWN, type LeadLife } from './lead.ts';
import { namesThem, type Who } from './relatives.ts';
import { dayAsked } from './theday.ts';
import { plainly } from './whowhat.ts';
import { vocabularyOf } from './vocabulary.ts';
import * as ru from './words.ts';

export { toldOf };
export const withWhom = (entry: Entry): string | null => { const told = toldOf(entry); return told && (told.group ?? told.by ?? told.to); };
/** Where each chat line stands among the others, once for a life. */
const PLACES = new WeakMap<Entry[], { chats: Entry[]; at: Map<Entry, number> }>();
export function placesOf(found: Entry[]) {
  let its = PLACES.get(found);
  if (!its) {
    const chats = found.filter(({ kind }) => kind === 'chat');
    PLACES.set(found, (its = { chats, at: new Map(chats.map((entry, i) => [entry, i])) }));
  }
  return its;
}
const nextDay = (day: string): string => { const then = new Date(`${day}T12:00:00Z`); then.setUTCDate(then.getUTCDate() + 1); return then.toISOString().slice(0, 10); };
/** The messages before and after one, in the same chat, on that day or the next. */
export function around(entry: Entry, found: Entry[], before = 2, after = 4): { before: Entry[]; after: Entry[] } {
  const { chats, at } = placesOf(found);
  const from = at.get(entry);
  const whom = withWhom(entry);
  const out = { before: [] as Entry[], after: [] as Entry[] };
  if (from === undefined || whom === null) return out;
  const until = nextDay(entry.day);
  for (let i = from + 1, looked = 0; i < chats.length && out.after.length < after && looked < 400 && chats[i].day <= until; i++, looked++) if (withWhom(chats[i]) === whom) out.after.push(chats[i]);
  for (let i = from - 1, looked = 0; i >= 0 && out.before.length < before && looked < 200 && chats[i].day === entry.day; i--, looked++) if (withWhom(chats[i]) === whom) out.before.unshift(chats[i]);
  return out;
}

/** What isn't brought up unasked: a time I handle with care, the chat with somebody I keep out or who has died, and a password or a
 * code. Mine to them counts as well as theirs to me, and so does a message that only stands beside the one found. */
export function keptOut(question: string, life: LeadLife, marks: Marks, asked: Set<string | undefined>): (entry: Entry) => boolean {
  const hide = careHidden(marks, question, life.today);
  const secrets = !asksSecret(question);
  const out = (name: string | null | undefined): boolean => !!name && (marks.quiet.has(name) || (marks.gone.has(name) && !asked.has(name)));
  return (entry) => {
    const told = toldOf(entry);
    return !!hide?.(entry) || out(told?.by) || (!told?.group && out(told?.to)) || (secrets && holdsSecret(entry.text));
  };
}

/** Words of a question that a line needn't have: they ask, or say how. */
export const ASKING = new Set('wher where wen whn whos whats hows put kept keep leav left положил лежит расскаж расскаж рассказал напомн напомин случил происход занима зовут назыв кличк имя дат возраст числ стукнул стукнет ходит учит дел ближайш until look like happen call monday tuesday wednesday thursday friday saturday sunday'.split(' '));

const LAST_MONTH = /(?<!\p{L})(?:last|past|прошл\p{L}+) (january|february|march|april|may|june|july|august|september|october|november|december|январ\p{L}|феврал\p{L}|март\p{L}|апрел\p{L}|ма[ей]|июн\p{L}|июл\p{L}|август\p{L}|сентябр\p{L}|октябр\p{L}|ноябр\p{L}|декабр\p{L})(?!\p{L})/u;
/** Whether a day is in the time a question names, or null when it names none. */
export function timeAskedOf(question: string, today: string): ((day: string) => boolean) | null {
  const q = plainly(question);
  const days = dayAsked(question, today)?.groups.flat() ?? [];
  const named = timeOf(q, today);
  // "last summer" is one summer and not every one, and "before 2020" isn't 2020
  const { times } = named ? timesIn(question, today) : { times: [] };
  if (times.length) return (day) => { const [from, until] = day.length > 4 ? [monthNumber(day), monthNumber(day)] : [Number(day) * 12, Number(day) * 12 + 11]; return times.some(([, first, last]) => from <= last && until >= first); };
  if (named && LAST_MONTH.test(q)) { const over = today.slice(0, 7); const year = [0, 1].map((n) => String(Number(today.slice(0, 4)) - n)).find((one) => Array.from({ length: 12 }, (_, i) => `${one}-${String(i + 1).padStart(2, '0')}`).some((month) => month < over && named(`${month}-01`))); return (day) => named(day) && (!year || day.startsWith(year)); }
  return named ?? (days.length && !/(?<!\p{L})(?:now|currently|сейчас|today|сегодня)(?!\p{L})/u.test(q) ? (day: string) => days.some((one) => day.startsWith(one)) : null);
}

export type Near = { entry: Entry; score: number; /** how well it has each thing the rules ask for (closest.ts: thingsIn), a word of the other language as another word for it */ has: number[]; /** the messages it stands among, itself too, in their order */ talk: Entry[]; /** other lines that say the same: "bins are out", every week */ again: Entry[] };
/** Lines that count or list, and tell nothing. */
export const COUNTED = new Set(['person', 'messages', 'photos', 'music', 'watched', 'steps', 'sleep', 'location history', 'time', 'mood', 'period', 'AI chat', 'home']);
const MONEY = /(?<!\p{L})(?:how much|cost|price|pay|paid|owe|rent|salary|сколько (?:стоил|стоит|заплат|плат|долж)|цена|почем|зарплат)/u;
const A_SUM = /[$€£₽]\s?\d|\d\s?(?:[$€£₽]|k(?!\p{L})|dollars|bucks|руб|лари|тыс|евро)|(?<!\d)\d{2,6}(?!\d)/iu;
const HEAD = /^\s*([^:\n]{2,60}):\s/u;

/** The first words of a note that say what it is about, "marcus sizes: shoe 12", and what comes after them. */
export const headOf = (text: string): string => HEAD.exec(text)?.[1] ?? '';

/** "Sailed to Corfu", «сняли в Самаре»: a place by its name. */
export const A_NAMED_PLACE = /(?<!\p{L})(?:[Ii]n|[Aa]t|[Tt]o|[Ff]rom|[Nn]ear|[Вв]о?|[Нн]а|[Ии]з|[Дд]о|[Уу]) (?:the )?(?!(?:January|February|March|April|May|June|July|August|September|October|November|December|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|I)(?!\p{L}))\p{Lu}\p{L}+/u;

/** Asked for the reason of something, and a line that gives one. */
const WHY = /^(?:why|how come|почему|зачем|отчего|за что|из за чего)(?!\p{L})/u;
const A_REASON = /(?<!\p{L})(?:because|cause|cuz|coz|since|so that|that'?s why|due to|потому|поэтому|из-за|чтобы|так как)(?!\p{L})/iu;
const WHERE = /^(?:(?:so|and|but|а|и|ну) )*(?:where|куда|откуда|где)(?!\p{L})/u;
export const A_PLACE = /(?<!\p{L})(?:in|at|to|from|under|behind|near|by|on|inside|into|next to|в|во|на|из|под|за|у|около|рядом|возле|над) (?!(?:the )?(?:moment|time|day|night|least|last|first|all|once|course|fact|way|that|it|this|me|you|him|her|them|us|a|minute|my own|january|february|march|april|may|june|july|august|september|october|november|december|(?:mon|tues|wednes|thurs|fri|satur|sun)day|меня|тебя|нас|вас|него|неё|нее|них|этом|том|все|всё|день|работу|самом|январ\p{L}|феврал\p{L}|март\p{L}|апрел\p{L}|ма[йея]|ию[нл]\p{L}|август\p{L}|сентябр\p{L}|октябр\p{L}|ноябр\p{L}|декабр\p{L}|понедельник|вторник|среду|четверг|пятницу|субботу|воскресенье)(?!\p{L}))\p{L}{2}/iu;
/** What is so now, and what was first. */
const OF_NOW = /(?<!\p{L})(?:now|current\p{L}*|these days|lately|last|latest|recent\p{L}*|still|anymore|сейчас|щас|теперь|последн\p{L}+|недавно|(?:в|за) последнее время|до сих пор|(?:вс[её] )?ещ[её])(?!\p{L})/u;
const OF_FIRST = /(?<!\p{L})(?:first|begin\p{L}*|began|start\p{L}*|originally|перв\p{L}+|впервые|начал\p{L}*|сначала)(?!\p{L})|^(?:when|когда)(?!\p{L}).*(?<!\p{L})(?:get|got|buy|bought|adopt|meet|met|появил\p{L}*|завел\p{L}*|купил\p{L}*|познакомил\p{L}*)(?!\p{L})/u;

/** What each sign of a line is worth, tuned on the testers' made-up lives. `there`: on a trip to the place that is asked for; `thatDay`: on the
 * birthday or the date of any year; `hop`: how much of a line that tells the event passes to another line of its day. */
export const WORTH = { named: 3, theirs: 2.5, unnamed: 2, head: 0.6, long: 0.08, talk: 0.3, inTime: 2, offTime: 4, sum: 2.5, question: 2.5, mine: 0.4, note: -0.3, again: 0.7, why: 1.5, place: 0.6, newer: 0, now: 1, first: 1, chat: 0.6, apart: 0.8, there: 0.5, thatDay: 2, somebody: 2, hop: 0.35 };
/** More words than this, and a line is read by its parts. */
const LONG = 30;
/** A long line in pieces of two sentences, each beginning in the middle of the one before. Cut once. */
const PASSAGES = new WeakMap<Entry, { text: string; stems: string[] }[]>();
export function passagesOf(entry: Entry, text: string): { text: string; stems: string[] }[] {
  let its = PASSAGES.get(entry);
  if (!its) {
    const parts = text.split(/(?<=[.!?…)])\s+(?=[^\s\p{Ll}])|\n+/u).flatMap((part) => { const words = part.split(' '); const out: string[] = []; for (let i = 0; i < words.length; i += 25) out.push(words.slice(i, i + 25).join(' ')); return out; }).filter((part) => /\p{L}/u.test(part));
    PASSAGES.set(entry, (its = parts.map((part, i) => { const both = i + 1 < parts.length ? `${part} ${parts[i + 1]}` : part; return { text: both, stems: stemsOf(both) }; })));
  }
  return its;
}
/** What a line says, without its numbers and small signs: "bins are out its friday" and "its monday" are said every week. */
export const sameTalk = (a: readonly string[], b: readonly string[]): boolean => {
  if (Math.min(a.length, b.length) > 14) return false; // small talk is short
  if (Math.abs(a.length - b.length) > Math.max(1, Math.min(a.length, b.length) * 0.4)) return false;
  const its = new Set(b);
  let same = 0;
  for (const one of a) if (its.has(one)) same += 1;
  return same >= Math.max(a.length, b.length) * 0.66 || (same >= 2 && same >= Math.min(a.length, b.length) - 1 && Math.max(a.length, b.length) <= 5);
};
/** What is still to come: "when is bowling", "my next appointment". */
const AHEAD = /^(?:when(?:'s| is| are| do| does)|what time (?:is|do|does)|когда (?:у |будет |мой |моя |мое |следующ))(?!\p{L})|(?<!\p{L})(?:next|upcoming|следующ\p{L}+|ближайш\p{L}+)(?!\p{L})/u;
const YEAR = /(?<!\d)(?:19|20)\d\d(?!\d)/u;
const CLOCK = /^(?:(?:so|and|а|и|ну) )*(?:what time|во сколько|в котором часу|в какое время)(?!\p{L})/u;
const A_TIME = /(?<!\d)\d{1,2}[:.]\d\d(?!\d)|(?<!\d)\d{1,2} ?(?:am|pm|утра|вечера|ночи|дня)(?!\p{L})/iu;
/** A message that asks: of the same one sent again and again, the last may have got no answer. */
const A_QUESTION = /\?\s*$|^(?:\p{L}+,? )?(?:where|what|when|who|which|how|why|где|что|чего|когда|кто|как|какой|какая|почему|сколько)(?!\p{L})/iu;
/** How many lines are read whole for a question: the ones the word index says have the most of it. */
const MOST = 1500;
/** The lines that name somebody, my own first: a long life has thousands, and the newest and the oldest say who they are. */
function naming(who: Who, life: LeadLife): Entry[] {
  // «Вера» in my chats is «верочка» to her grandmother, and "Vera" in English
  const first = (who.first ?? who.said).toLowerCase();
  const { starts } = vocabularyOf(life.found);
  const likely = new Set([first, ru.latin(first), ru.isCyrillic(first) ? first : ru.cyrillic(first)].map((one) => one.slice(0, 3)));
  const stems = new Set([who.said, ...[...likely].flatMap((one) => starts.get(one) ?? []).filter((word) => namesThem(who, word))].flatMap((form) => stemsOf(form)));
  const mine = linesWith(life.found, stems).filter(({ kind }) => OWN.has(kind) || kind === 'calendar');
  const said = linesWith(life.found, stems, true).filter((entry) => { const told = toldOf(entry); return !!told && told.by !== who.name && told.to !== who.name; });
  const ends = (all: Entry[], n: number) => (all.length > n * 2 ? [...all.slice(0, n), ...all.slice(-n)] : all);
  return [...ends(mine, 60), ...ends(said, 100)].filter((entry) => namesThem(who, entry.text));
}
const YEARLY = new WeakMap<Entry[], Map<string, Entry[]>>();
/** My lines of one day of every year, by day: made once for a life. */
function ofThatDay(found: Entry[], day: string, today: string): Entry[] {
  let by = YEARLY.get(found);
  if (!by) {
    YEARLY.set(found, (by = new Map()));
    for (const entry of found) if (entry.day.length === 10 && entry.kind !== 'chat') { const at = entry.day.slice(5); const had = by.get(at); if (had) had.push(entry); else by.set(at, [entry]); }
  }
  return [day, dayAfter(`2024-${day}`).slice(5)].flatMap((one) => by.get(one) ?? []).filter((entry) => entry.day <= today);
}
/** What was told around a question that was read out of a longer message (inlong.ts). Its words weigh
 * a little: a line that has only those comes after the ones that have a word of the question. */
const AROUND_IT: [question: string, message: string][] = [];
export function toldAround(question: string, message: string): void { AROUND_IT.unshift([question, message]); AROUND_IT.length = Math.min(AROUND_IT.length, 4); }
const behind = (question: string): string => AROUND_IT.find(([one]) => one === question)?.[1] ?? '';
/** How much of a word's weight it has when it is only told around the question. */
const AROUND = 0.25;
/** One question asks for its nearest lines up to seven times on its way through the rules: they are looked for once. */
let kept: { question: string; behind: string; found: Entry[]; people: LeadLife['people']; today: string; marks: Marks; near: Near[] }[] = [];
export function nearest(question: string, life: LeadLife, marks: Marks, most = 25): Near[] {
  const had = kept.find((one) => one.question === question && one.behind === behind(question) && one.found === life.found && one.people === life.people && one.today === life.today && one.marks === marks);
  if (had) return had.near.slice(0, most);
  const near = nearestOf(question, life, marks);
  kept = [{ question, behind: behind(question), found: life.found, people: life.people, today: life.today, marks, near }, ...kept].slice(0, 4);
  return near.slice(0, most);
}
/** What nearest() has already found for a question; null when it wasn't asked. It looks for nothing itself. */
export function nearestFound(question: string, life: LeadLife, marks: Marks, most = 25): Near[] | null {
  return kept.find((one) => one.question === question && one.found === life.found && one.people === life.people && one.today === life.today && one.marks === marks)?.near.slice(0, most) ?? null;
}
function nearestOf(question: string, life: LeadLife, marks: Marks): Near[] {
  const { q, whos, named, parts: its_, age, rules } = lookedFor(asWords(question), life, marks, question);
  const message = behind(question);
  const more = message ? lookedFor(asWords(message), life, marks, message).parts.filter(({ stem, place }) => !place && !ASKING.has(stem) && !its_.some((one) => one.stem === stem)).map((part) => ({ ...part, worth: part.worth * AROUND })) : [];
  const parts = [...its_, ...more];
  const others = whos.filter(isNamed).slice(0, 3);
  const { found, today } = life;
  const total = found.length || 1;
  const at = parts.map((part) => linesOf(part, found));
  /** A word that few lines have says more. */
  const rare = (n: number): number => Math.min(9, Math.log(1 + total / (n || 1)));
  const weight = at.map((lines, i) => { let same = 0; for (const how of lines.values()) if (how >= 0.8) same += 1; return rare(same || lines.size) * parts[i].worth; });
  const counts = (i: number, how: number): number => how * weight[i];
  const matters = parts.map(({ stem, worth }) => !ASKING.has(stem) && worth >= 0.5);

  const inTime = timeAskedOf(question, today);
  const amount = HOW_MUCH.test(q);
  const money = MONEY.test(q);
  const why = WHY.test(q);
  const where = WHERE.test(q);
  const whoIs = WHO_IS.test(q);
  const now = OF_NOW.test(q);
  const first = !now && OF_FIRST.test(q);
  const ahead = !now && !first && AHEAD.test(q);
  const oldest = found.length ? Number(found[0].day.slice(0, 4)) : 0;
  const span = Math.max(1, Number(today.slice(0, 4)) + 1 - oldest);
  const hidden = keptOut(question, life, marks, new Set([...named, ...others.map(({ name }) => name)]));
  const there = parts.some(({ place }) => place) ? onTripThere(question, life) : null;
  const yearly = dayOfYear(q, life, others.length);
  const isIt = (day: string): boolean => !!yearly && day.length === 10 && (day.endsWith(yearly.day) || (yearly.birthday && day.slice(5) === dayAfter(`2024-${yearly.day}`, 1).slice(5))) && (!inTime || day.startsWith(YEAR.exec(question)?.[0] ?? ''));
  // «где живет» and «живая, а ты?»: alive is not where somebody lives
  const lives = parts.map(({ stem }) => /^жив(?:ет|у|ем|ут|ешь|ете)?$/u.test(stem) && /(?<!\p{L})(?:жив(?:ет|у|ем|ешь|ете|ут)|жил\p{L}?|прожива\p{L}+)(?!\p{L})/u.test(q));
  const ALIVE = /(?<!\p{L})жив(?:а|о|ы|ой|ая|ое|ые|ую|ого|ых)?(?!\p{L})/giu;
  const isAlive = (text: string): boolean => /(?<!\p{L})жив/iu.test(text) && !/(?<!\p{L})жив(?:у|[её]|ут)/iu.test(text);
  const holdAll = (text: string, stems: readonly string[]): number[] => {
    const all_ = hasThem(parts, text, stems);
    if (lives.includes(true) && isAlive(text)) lives.forEach((is, i) => { if (is) all_[i] = hasIt(parts[i], text, stemsOf(text.replace(ALIVE, ' '))); });
    return all_;
  };
  /** Which of two lines that say the same is the one: the newest, unless the first or the next one is asked for. */
  const rather = (one: Entry, other: Entry): boolean => {
    if (inTime && inTime(one.day) !== inTime(other.day)) return inTime(one.day);
    if (first) return one.day < other.day;
    const [a, b] = [one.day > today, other.day > today];
    return a !== b ? a === ahead : a ? one.day < other.day : one.day > other.day;
  };

  // every line that has a part of it, the ones that have the most of it first: the rest is never read
  const all = new Map<Entry, number>();
  const gather = (lines: Map<Entry, number>, i: number): void => { for (const [entry, how] of lines) all.set(entry, (all.get(entry) ?? 0) + counts(i, how)); };
  const common = at.map((lines) => parts.length > 1 && lines.size >= Math.max(60, total * 0.12));
  at.forEach((lines, i) => { if (!common[i]) gather(lines, i); });
  if (!all.size) at.forEach(gather); else at.forEach((lines, i) => { if (common[i]) for (const [entry, had] of all) all.set(entry, had + counts(i, lines.get(entry) ?? 0)); });
  let some = [...all.keys()].filter((entry) => (entry.day <= today || entry.kind === 'calendar' || entry.plan) && !COUNTED.has(entry.kind));
  if (some.length > MOST) {
    const starts = others.flatMap(({ name }) => (name ? [`${name}:`, `Me to ${name}:`] : []));
    const firsts = others.map(({ name, first: called }) => (called ?? (name ? firstOf(name) : '')).slice(0, 3)).filter((one) => one.length > 1);
    const about = (entry: Entry): number => (all.get(entry) as number) + (starts.some((one) => entry.text.startsWith(one)) || firsts.some((one) => entry.text.includes(one)) ? 5 : 0) + (inTime?.(entry.day) ? 6 : 0) + (there?.(entry.day) ? 3 : 0);
    const best = new Map(some.map((entry) => [entry, about(entry)]));
    some = some.sort((a, b) => (best.get(b) as number) - (best.get(a) as number) || (a.day < b.day ? 1 : -1) * (first ? -1 : 1)).slice(0, MOST);
  }

  type Scored = Omit<Near, 'talk' | 'again'> & { stems: readonly string[]; /** the very same words on other days */ twins: Entry[] };
  /** What it has of each thing the rules ask for: they hold a line against the question by their own words. */
  const forRules = (has: number[], text: string, stems: readonly string[]): number[] => rules.map(({ thing, part }) => { const how = part >= 0 ? has[part] : thing.number ? Number(new RegExp(`(?<!\\d)${thing.number}(?!\\d)`, 'u').test(text)) : Math.max(0, ...stems.map((stem) => alike(thing.stem, thing.root, thing.groups, stem))); return how === LIKE.tongue || how === LIKE.sound ? 0.55 : how; });
  const scored: Scored[] = [];
  /** What a line says of the question, by its words and by everything around them; null when it says nothing of it. `extra`: what it is found by, when it has no word of it. */
  const read = (entry: Entry, extra = 0): Scored | null => {
    const told = toldOf(entry);
    const by = told?.by ?? null;
    const text = told ? `${told.words} ${told.mine}` : entry.text;
    const theirs_ = told ? wordsOnce(told.words) : [];
    const mine_ = told ? wordsOnce(told.mine) : [];
    const stems = told ? theirs_.concat(mine_) : wordsOnce(text);
    const has = holdAll(text, stems);
    // "where did I put my passport" and "we put your poster in the window"
    if (!extra && matters.some(Boolean) && !has.some((how, i) => how > 0 && (matters[i] || i >= its_.length))) return null;
    // a day of a diary has a word of everything: what is asked stands together, in a sentence or two
    let together = has;
    if (stems.length > LONG && has.filter(Boolean).length > 1) {
      let best = -1;
      for (const part of passagesOf(entry, text)) {
        const its = holdAll(part.text, part.stems).map((how, i) => (has[i] ? how : 0));
        const sum = its.reduce((all_, how, i) => all_ + counts(i, how), 0);
        if (sum > best) { best = sum; together = its; }
      }
    }
    // "what did the conductor say about my solo": the conductor writes in a group, and is named only as the one who wrote
    const called = told && has.some((how) => !how) ? wordsOnce(`${told.by ?? ''} ${told.to ?? ''} ${told.group ?? ''}`) : [];
    const inName = called.length ? holdAll('', called) : [];
    let score = has.reduce((sum, how, i) => { const whole = counts(i, how); const near = counts(i, together[i]); return sum + (whole - (whole - near) * WORTH.apart) + (called.length && !parts[i].place ? inName[i] * WORTH.chat * weight[i] : 0) + (!how && parts[i].place && there?.(entry.day) ? weight[i] * WORTH.there : 0); }, 0);
    if (!score && !extra) return null;
    // a long line has a word of everything
    score *= 1 / (1 + WORTH.long * Math.max(0, Math.min(3, stems.length / 14 - 1)));
    const head = told ? '' : headOf(entry.text);
    if (head) { const its = holdAll(head, wordsOnce(head)); score += parts.reduce((sum, _, i) => sum + (its[i] >= SAME ? weight[i] * WORTH.head : 0), 0); }
    for (const who of others) {
      const theirs = !!told && (who.name ? (by === who.name || told.to === who.name) : !!who.first && by !== null && sameName(firstOf(by), who.first));
      if (namesThem(who, text)) score += WORTH.named; else if (theirs) score += told?.group || whoIs ? 0.5 : WORTH.theirs; else score -= WORTH.unnamed;
    }
    if (inTime) score += inTime(entry.day) ? WORTH.inTime : -WORTH.offTime;
    if (isIt(entry.day)) score += WORTH.thatDay;
    if (money ? A_SUM.test(text) : amount && !age && /\d/u.test(text)) score += WORTH.sum;
    if (age && AN_AGE.test(text)) score += WORTH.sum;
    if (whoIs) score += (IS_SOMEBODY.test(text.toLowerCase()) ? WORTH.somebody : 0) + (OWN.has(entry.kind) ? 1.5 : 0);
    if (why && A_REASON.test(text)) score += WORTH.why;
    if (where && A_PLACE.test(text)) score += A_NAMED_PLACE.test(text) ? WORTH.place * 1.5 : WORTH.place;
    score += ((Number(entry.day.slice(0, 4)) - oldest) / span) * (now ? WORTH.now : first ? -WORTH.first : WORTH.newer);
    if (entry.kind === 'searches') score -= 6;
    if (entry.kind === 'trip') score -= 1;
    if (told && !told.mine && !told.group) score += 0.3;
    // a long post that ends with "and you?" has told its story first
    if (/\?\s*$/u.test(told ? told.mine || told.words : entry.text) && !(told?.mine && told.words) && stems.length < 20) score -= WORTH.question;
    if (!told && entry.kind !== 'searches') score += WORTH.note;
    if (told?.mine) score += WORTH.mine;
    // the side of it that has the words is what is said again and again: "bins are out" and any answer to it
    const side = (its: string, stems_: readonly string[]): number => { const how = holdAll(its, stems_); return parts.reduce((sum, _, i) => sum + (has[i] ? counts(i, how[i]) : 0), 0); };
    return { entry, score: score + extra, has, stems: told ? (side(told.mine, mine_) > side(told.words, theirs_) ? mine_ : theirs_) : stems, twins: [] };
  };
  const seen = new Map<string, Scored | null>();
  const add = (entry: Entry, extra = 0): void => {
    // the same words of another day are one line
    const told = toldOf(entry);
    const once = `${entry.kind} ${told?.by ?? ''} ${told ? `${told.words} ${told.mine}` : entry.text}`;
    const had = seen.get(once);
    if (had === undefined || (extra && !had)) { const its = read(entry, extra); seen.set(once, its); if (its) scored.push(its); return; }
    if (!had) return;
    if (had.entry !== entry) had.twins.push(entry);
    if (extra && had.entry === entry) { const its = read(entry, extra); if (its && its.score > had.score) had.score = its.score; } else if ((first || now || ahead || inTime || !(told && A_QUESTION.test(told.mine || told.words))) && rather(entry, had.entry)) { had.twins[had.twins.length - 1] = had.entry; had.entry = entry; if (inTime || yearly || now || first) had.score = read(entry, extra)?.score ?? had.score; }
  };
  for (const entry of some) add(entry);
  // how we met is told by our first messages, and what was said last by the last ones
  for (const { name } of others) if (name) for (const [entry, sure] of endsOf(q, name, life, whoIs && !parts.length)) add(entry, sure);
  // nothing is asked but who somebody is: any line that says so, or names them
  if (!scored.length) for (const who of others) {
    for (const entry of naming(who, life)) add(entry, 1);
    if (who.name) for (const entry of chatWith(who.name, life).slice(-5)) add(entry, 0.5);
  }
  if (yearly) for (const entry of ofThatDay(found, yearly.day, today)) if (isIt(entry.day) && !COUNTED.has(entry.kind) && (OWN.has(entry.kind) || entry.kind === 'calendar')) add(entry, 1);

  const byScore = (a: { entry: Entry; score: number }, b: { entry: Entry; score: number }) => b.score - a.score || (a.entry.day < b.entry.day ? 1 : -1) * (first ? -1 : 1);
  scored.sort(byScore);
  // one line tells what happened, and what is asked of it stands in another of the same day: "I quit today", and what Priya said to that
  if (parts.length) {
    const events = scored.slice(0, 5).filter(({ entry, score }) => !(toldOf(entry)?.group && toldOf(entry)?.by) && entry.day.length === 10 && entry.day <= today && entry.kind !== 'searches' && score + others.length * WORTH.unnamed > Math.min(3, rare(1) * 0.4) && score > scored[0].score * 0.6 && !hidden(entry));
    const found_ = new Map(scored.map((one) => [one.entry, one]));
    const days = new Map<string, Scored>();
    for (const one of events) if (!days.has(one.entry.day)) days.set(one.entry.day, one);
    for (const [day, event] of days) {
      const of = toldOf(event.entry);
      const saidBy = others.filter((who) => who.name && (of?.by === who.name || of?.to === who.name)).map(({ name }) => name);
      for (const entry of linesOfDays(found, dayAfter(day, -1), dayAfter(day))) {
        if (entry === event.entry || COUNTED.has(entry.kind) || entry.kind === 'trip' || entry.kind === 'calendar') continue;
        const told = toldOf(entry);
        const text = told ? `${told.words} ${told.mine}` : entry.text;
        let own = 0;
        // they or I wrote it to each other, and the event is told to somebody else
        const theirs = others.find(({ name }) => name && !saidBy.includes(name) && !told?.group && (told?.by === name || told?.to === name));
        if (theirs) own += WORTH.theirs;
        let its: number[] | null = null;
        parts.forEach((part, i) => { if (event.has[i] < 0.5 && part.worth === 1) { const how = at[i].has(entry) ? (its ??= holdAll(text, wordsOnce(text)))[i] : 0; if (how) own += counts(i, how) * 0.7; } });
        if (own && (money ? A_SUM.test(text) : amount && /\d/u.test(text))) own += 1;
        if (!own && ((money && A_SUM.test(text)) || (!money && CLOCK.test(q) && A_TIME.test(text)))) own = 1.5;
        if (own <= 0) continue;
        const score = Math.min(event.score - 0.1, event.score * WORTH.hop + own) - (entry.day === day ? 0 : 0.8);
        const had = found_.get(entry);
        if (had) { if (score > had.score) had.score = score; continue; }
        const one = { entry, score, has: parts.map((_, i) => at[i].get(entry) ?? 0), stems: wordsOnce(text), twins: [] };
        found_.set(entry, one);
        scored.push(one);
      }
    }
    scored.sort(byScore);
  }
  // read with what was said around it: a word that is missing here may stand one message before, and the answer one after
  const open: (typeof scored[number] & { again: Entry[] })[] = [];
  let looked = 0;
  for (const one of scored) {
    if (open.length >= 80 || looked >= 600) break;
    looked += 1;
    if (hidden(one.entry)) continue;
    // health, drugs, sex and debts aren't put beside a question that has nothing of them, unless the line has half of it, and more than one thing
    const [asked, has] = [matters.filter(Boolean).length, one.has.filter((how, i) => matters[i] && how).length];
    if (has < asked && (has < 2 || has * 2 < asked) && bringsUp(question, one.entry.text)) continue;
    const had = open.find((other) => sameTalk(other.stems, one.stems));
    // of what is said again and again the last one is told, or the next
    if (had) { had.again.push(one.entry); had.twins.push(...one.twins); if ((now || ahead) && rather(one.entry, had.entry) && one.has.every((how, i) => how >= had.has[i])) { had.again[had.again.length - 1] = had.entry; had.entry = one.entry; } } else open.push({ ...one, again: [] });
  }
  const near: Near[] = open.map(({ entry, score: alone, has, again: like_, twins }) => {
    const again = [...like_, ...twins].filter((one) => !hidden(one));
    const score = alone - (like_.length > 1 ? Math.min(4, Math.log2(like_.length + 1)) * WORTH.again : 0);
    const { before, after } = around(entry, found);
    const talk = [...before, entry, ...after].filter((one) => !hidden(one));
    const others_ = talk.filter((one) => one !== entry);
    const told_ = toldOf(entry); const text_ = told_ ? `${told_.words} ${told_.mine}` : entry.text;
    const its = forRules(has, text_, wordsOnce(text_));
    if (!others_.length) return { entry, score, has: its, talk: [entry], again };
    const texts = others_.map((one) => { const told = toldOf(one); return told ? `${told.words} ${told.mine}` : one.text; });
    let more = 0;
    const have = texts.map((text) => holdAll(text, wordsOnce(text)));
    has.forEach((how, i) => { if (how < SAME) { const best = Math.max(0, ...have.map((one) => one[i])); if (best > how) more += (counts(i, best) - counts(i, how)) * WORTH.talk; } });
    if ((money ? A_SUM : amount ? /\d/u : null) && !(money ? A_SUM : /\d/u).test(entry.text) && texts.some((text) => (money ? A_SUM : /\d/u).test(text))) more += 1.5;
    return { entry, score: score + more, has: its, talk, again };
  });
  near.sort(byScore);
  // one stretch of a conversation once, by its best line
  const taken = new Set<Entry>();
  return near.filter(({ entry, talk }) => { if (taken.has(entry)) return false; for (const one of talk) taken.add(one); return true; });
}
