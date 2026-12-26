// How it went last time, for My 2027 (coming.ts). Under a date stands what my own data has from the time it goes back to:
// for a birthday that day in the years before, for "Three years since I adopted Pixel" the day she came, for a trip what I
// wrote on it, for a job its first month, and for a plan or a line of my calendar the last time something like it was there. A
// month that has no date gets one line from the same month of an earlier year. It is my own words, what someone and I wrote to
// each other about it, or where I was. Nothing is made of them, and when there is nothing, nothing is said.
//
// The rules are the ones of the dates themselves (coming.ts: fine, isOver): nothing hard, nobody who has died or whom I keep
// out of Today, no time I handle with care. Nor what the row says already, small talk, or one thing twice on a page.
//
// Phone-only.

import { greeted } from './birthdays.ts';
import { careWithin } from './chapters.ts';
import { dayOff } from './comesup.ts';
import { fine, isOver, type Known, type Sure } from './coming.ts';
import { addDays, count, joined, span, when } from './dates.ts';
import { daysBetween } from './jobday.ts';
import { kinOf, kinWords } from './kin.ts';
import type { Life } from './life.ts';
import { mineKey, said } from './mine.ts';
import { wordOf } from './names.ts';
import { whoIn } from './over.ts';
import { dayLines, warmth } from './people.ts';
import { namesOneOf, shortName } from './person.ts';
import type { Trip } from './places.ts';
import type { FileLife } from './readers.ts';
import { shorten } from './story.ts';
import { casefold } from './text.ts';
import { inCare as caredFor, speaksToday } from './thisday.ts';
import * as ru from './words.ts';

/** One thing from that time: `by` is who wrote it, null when I did. */
export type Line = { key: string; day: string; text: string; from: string; by: string | null };
/** One earlier time: a day, or a trip from `day` until `until`. */
export type Then = { day: string; until: string | null; lines: Line[]; photoIds: string[] };
/** The line under a row that is closed: cut to fit there, and whole for a screen reader. */
export type Memory = { day: string; short: string; whole: string };
/** `placeOf` says where a photo was taken, when it's known. */
export type KnownThen = Known & { placeOf?: (id: string) => string | null | undefined };

type Kind = 'line' | 'note' | 'diary' | 'post' | 'kept' | 'story' | 'calendar' | 'chat';
type Words = { day: string; kind: Kind; from: string; title: string; text: string };
/** A line that may be told: how well it stands by itself, and whether it is about the date and not only from that day. */
type Found = Line & { kind: Kind; about: boolean; worth: number };

// ---------- my own words, by day ----------

type Index = { days: Map<string, Words[]>; months: Map<string, Words[]>; first: number };
const indexed = new WeakMap<Life, Index>();
function index(life: Life): Index {
  const had = indexed.get(life);
  if (had) return had;
  const [days, months] = [new Map<string, Words[]>(), new Map<string, Words[]>()];
  let first = 9999;
  for (const [month, view] of life.months) {
    const all: Words[] = [
      ...view.notes.map(({ date, title, note }): Words => ({ day: date, kind: 'note', from: 'my note', title, text: note })),
      ...view.diary.map(([day, text]): Words => ({ day, kind: 'diary', from: 'my diary', title: '', text })),
      ...view.posts.map(([day, where, text]): Words => ({ day, kind: 'post', from: `my ${where} post`, title: '', text })),
      ...view.kept.map(([day, text]): Words => ({ day, kind: 'kept', from: 'my Keep notes', title: '', text })),
      ...view.stories.map(([day, text]): Words => ({ day, kind: 'story', from: 'my Instagram story', title: '', text })),
      ...view.calendar.map(([day, text]): Words => ({ day, kind: 'calendar', from: 'my calendar', title: '', text })),
    ].filter(({ title, text }) => title || text);
    if (all.length || view.photos || view.talk.length) first = Math.min(first, Number(month.slice(0, 4)));
    if (!all.length) continue;
    months.set(month, all);
    for (const words of all) {
      const list = days.get(words.day);
      if (list) list.push(words);
      else days.set(words.day, [words]);
    }
  }
  const made = { days, months, first };
  indexed.set(life, made);
  return made;
}

/** Whether a day stays closed here: it is from a time in care, or I said "Not this one" (comesup.ts). */
const inCare = (mine: Known['mine'], day: string): boolean => caredFor(mine, day) || dayOff(mine, day);

/** What I wrote on one day, my own line about it first. None from a time in care. */
function wordsOn({ life, mine }: Known, day: string): Words[] {
  if (inCare(mine, day)) return [];
  const all = index(life).days.get(day) ?? [];
  const line = said(mine, mineKey.day(day));
  return line ? [{ day, kind: 'line', from: 'my line', title: '', text: line }, ...all] : all;
}

const LINK = /(?:https?:\/\/|www\.)\S+/giu;
const TAGS = /(?:\s*#[\p{L}\p{N}_]+)+\s*$/u;
function clean(text: string): string {
  const linkless = /https?:|www\./iu.test(text) ? text.replace(LINK, ' ') : text;
  return (linkless.includes('#') ? linkless.replace(TAGS, '') : linkless).replace(/\s+/gu, ' ').trim();
}
const wordsIn = (text: string) => text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];
const letters = (text: string) => casefold(text).replace(/[^\p{L}\p{N}]+/gu, '');

/** A line as it is told: a note with its title, unless the row has said the title. */
const told = ({ kind, title, text }: Words, titled = true) => clean(kind === 'note' && titled ? [title.trim().replace(/[.]+$/u, ''), text.trim()].filter(Boolean).join('. ') : text);

// ---------- how well a line stands by itself ----------

const BASE: Record<Kind, number> = { line: 6, note: 4, diary: 4, post: 3.5, kept: 3, story: 3, chat: 1, calendar: 0 };
/** Three words say little, and one good sentence says the most. */
function fullness(text: string): number {
  const n = wordsIn(text.slice(0, 200)).length;
  return n >= 9 ? 3 : n >= 6 ? 1.5 : n >= 4 ? 0 : -3;
}

function found({ day, kind, from }: Words, text: string, about: boolean, more = 0, by: string | null = null): Found {
  return { key: `${kind} ${day} ${text}`, day, text, from, by, kind, about, worth: BASE[kind] + fullness(text) + (about ? 2 : -0.5) + more };
}

/** The same thing said twice: one has the other in it. */
const same = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 8 && (a.includes(b) || b.includes(a)));

/** The lines that may come up by themselves, the best first, none twice. `had` was told before, and `title` is what the row
 * says already: a line that says it and more may come. */
function pick(known: Known, lines: Found[], most: number, had_: string[] = [], title = ''): Found[] {
  const out: Found[] = [];
  const had = [...had_];
  for (const line of [...lines].sort((a, b) => b.worth - a.worth || (a.day > b.day ? -1 : a.day < b.day ? 1 : 0))) {
    if (out.length === most) break;
    const low = letters(line.text);
    if (low.length < 2 || title.includes(low) || had.some((one) => same(one, low)) || !fine(known.mine, line.text) || isOver(known, line.day, line.text)) continue;
    had.push(low);
    out.push(line);
  }
  return out;
}

const spread = (ids: string[]) => (ids.length <= 4 ? ids : [0, 1, 2, 3].map((n) => ids[Math.round((n * (ids.length - 1)) / 3)]));
const photosOn = (life: Life, day: string) => life.photosByDay.get(day) ?? [];

// ---------- what someone and I wrote ----------

type Spoken = { day: string; mine: boolean; text: string };
const spoken = new WeakMap<object, Map<string, Map<string, Spoken[]>>>();
const SILENCE: Map<string, Spoken[]> = new Map();
/** The messages of a chat with one person that this phone keeps, by day. */
function talkWith(files: Pick<FileLife, 'replies' | 'said'>, person: string): Map<string, Spoken[]> {
  let all = spoken.get(files.replies);
  if (!all) {
    all = new Map();
    const add = (name: string, one: Spoken) => {
      let days = all!.get(name);
      if (!days) all!.set(name, (days = new Map()));
      const list = days.get(one.day);
      if (list) list.push(one);
      else days.set(one.day, [one]);
    };
    for (const [day, name, theirs, answer, wrote] of files.replies) {
      if (theirs) add(name, { day: wrote ?? day, mine: false, text: theirs });
      if (answer) add(name, { day, mine: true, text: answer });
    }
    for (const [day, chat, by, text] of files.said) if (text && !chat.endsWith(' (group)')) add(chat, { day, mine: !by, text });
    spoken.set(files.replies, all);
  }
  return all.get(person) ?? SILENCE;
}

const THANKS = /(?<!\p{L})(?:thank(?:s| you)|thx|ty|спасибо|спс|благодар\p{L}*)(?!\p{L})/iu;
/** What says nothing years later: "Any time", "just got home". */
const SMALL_TALK =
  /^(?:ok(?:ay)?|yes|yeah|no|sure|right|hi+|hey+|hello|any ?time|on my way|(?:just )?got (?:home|in)|just got home|rest a bit|sleep well|how are you|how did it go|good (?:morning|night|evening)|see you(?: (?:soon|later|there|tomorrow))?|are you (?:free|home|there)\b.*|привет|да|нет|ок(?:ей)?|хорошо|как дела|спокойной ночи|доброе утро)[\s\p{P}\p{S}]*$/iu;

// ---------- a day that comes every year ----------

const A_BIRTHDAY = /(?<!\p{L})(?:birthday|b-?day|hbd|turn(?:s|ed) \d+|party|cake|д(?:ень|ня|нём|нем) рождения|днюх\p{L}*|юбиле\p{L}*|исполнил\p{L}*)(?!\p{L})/iu;
/** The words of a line that is only the birthday's name: "Anna's birthday", "Grandpa's 90th", «День рождения мамы». */
const ITS_NAME = /^(?:s|the|my|our|is|a|birthday|bday|b|day|turns|turned|today|\d+(?:st|nd|rd|th)?|день|рождения|др|юбилей|исполнилось|лет|год|года)$/iu;

/** Whose birthday a line is about, also when it begins with the name: "Ben's birthday party on the roof". */
const WHOSE = /\p{L}['’]s (?:\d+\p{L}* )?(?:birthday|b-?day|party|cake|\d+(?:st|nd|rd|th)(?!\p{L}))/iu;
/** A greeting in a chat, whatever I am called in it: "Happy birthday, my love!". And one that is for someone else. */
const GREETS = /(?<!\p{L})(?:happy (?:\S+ )?(?:birthday|b-?day)|hbd|с (?:\S+ )?дн(?:[её]м (?:\S+ )?рожден[иь]я|юх\p{L}*)|с др)(?!\p{L})/iu;
const NOT_YOURS = /(?<!\p{L})(?:(?:to|for) (?:me|my|our|your|his|her|their)|(?:мо|тво|сво|ваш|наш|его|её|их)\p{L}* (?:мам|пап|мал|сест|брат|сын|доч|муж|жен|бабушк|дедушк|подруг|друг)\p{L}*)(?!\p{L})/iu;
const greets = (text: string) => GREETS.test(text) && !NOT_YOURS.test(text);

/** Everyone's names for the person a date is about: the ones in my chats and in my lines, and the family word. */
function calledOf({ person, who }: Pick<Sure, 'person' | 'who'>, life: Life): string[] {
  const kin = [who, person].flatMap((name) => (name ? (kinOf(wordOf(name)) ?? []) : []));
  return [...(person ? [person, shortName({ name: person, group: false }, life.people)] : []), ...(who && who !== 'me' ? [who] : []), ...kin.flatMap(kinWords)];
}

const isLeap = (year: number) => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
/** The same day in another year. */
const inYear = (day: string, year: number) => `${year}${day.slice(4) === '-02-29' && !isLeap(year) ? '-02-28' : day.slice(4)}`;

/** `place` is the one a plan of mine names, when it was a trip there. */
type Time = { day: string; until: string | null; lines: Found[]; photoIds: string[]; place?: string | null };

/** The same day in the years before, the latest first: a birthday, or a date like "Our anniversary". */
function yearsBefore(known: Known, date: Sure): Time[] {
  const { life, files, mine, today } = known;
  if (!date.day) return [];
  const own = date.who === 'me';
  const its = tokens(date.text); // "Our anniversary" has no other word to know it by
  const words = date.birthday ? calledOf(date, life) : its.some((word) => !GENERAL.has(word)) ? its.filter((word) => !GENERAL.has(word)) : its;
  const named = namesOneOf(words);
  const parts = new Set(words.flatMap((word) => wordsIn(word)).map(casefold));
  /** only the name of the day itself, also with a name in another alphabet: «День рождения Анны» for Anna */
  const only = (text: string) => {
    if (text.length >= 80) return false;
    const rest = wordsIn(text).flatMap((word) => word.split(/['’]/u)).filter((word) => !ITS_NAME.test(word) && !parts.has(casefold(word)) && !named(word));
    return !rest.length || (rest.length === 1 && date.birthday === true && /^\p{Lu}/u.test(rest[0]) && A_BIRTHDAY.test(text));
  };
  const isAbout = ({ title, text }: Words) => {
    if (named(text) || named(title)) return true;
    const all = `${title}. ${text}`;
    return date.birthday === true && A_BIRTHDAY.test(all) && !WHOSE.test(all) && (own || !whoIn(all).length);
  };
  const talk = date.birthday && date.person && !own ? talkWith(files, date.person) : SILENCE;
  const who = date.person ? shortName({ name: date.person, group: false }, life.people) : (date.who ?? '');
  const kin = kinOf(wordOf(date.who ?? date.person ?? ''));
  const out: Time[] = [];
  for (let year = Number(date.day.slice(0, 4)) - 1; year >= index(life).first; year -= 1) {
    const day = inYear(date.day, year);
    if (day >= today || inCare(mine, day)) continue;
    const lines: Found[] = [];
    for (const near of [0, 1, 2, -1]) {
      const at = addDays(day, near);
      if (at >= today) continue;
      for (const one of wordsOn(known, at)) {
        if (near !== 0 && one.kind === 'calendar') continue;
        const about = isAbout(one);
        const text = near === 0 || about ? told(one) : '';
        // what I wrote on my own birthday is how it went, whatever it is about
        const mineToo = own && !about && one.kind !== 'calendar';
        if (text && !only(text)) lines.push(found(one, text, about || mineToo, (near === 0 ? 0 : -0.5) - (mineToo ? 1.5 : 0)));
      }
    }
    // my greeting on the day or the day after, and how they thanked me
    const both = [day, addDays(day, 1)].flatMap((at) => (inCare(mine, at) ? [] : (talk.get(at) ?? [])));
    const greeting = both.find((one) => {
      if (!one.mine || !greets(one.text)) return false;
      const to = kinOf(greeted(clean(one.text))?.name ?? '');
      return !to || to === kin;
    });
    if (greeting) {
      const from = `I wrote to ${who}`;
      lines.push(found({ day: greeting.day, kind: 'chat', from, title: '', text: '' }, clean(greeting.text), true));
      const thanks = both.find((one) => !one.mine && one.day >= greeting.day && THANKS.test(one.text) && wordsIn(clean(one.text)).length >= 3);
      if (thanks) lines.push(found({ day: thanks.day, kind: 'chat', from: `${who} wrote`, title: '', text: '' }, clean(thanks.text), true, 0.5, who));
    }
    if (own) lines.push(...greetedMe(known, day));
    const photoIds = spread(photosOn(life, day));
    if (lines.length || photoIds.length) out.push({ day, until: null, lines, photoIds });
  }
  return out;
}

type Greetings = { on: string; days: Map<string, { person: string; text: string }[]> };
const greetings = new WeakMap<object, Greetings>();
/** The warmest greeting I got on my birthday, and who wrote it. */
function greetedMe({ life, files, mine }: Known, day: string): Found[] {
  const on = day.slice(4); // of a life of messages only the ones of this day of the year are read
  let all = greetings.get(files.replies);
  if (all?.on !== on) {
    const days: Greetings['days'] = new Map();
    const add = (at: string, person: string, text: string) => {
      if (!at.endsWith(on) || !greets(text)) return;
      const list = days.get(at);
      if (list) list.push({ person, text });
      else days.set(at, [{ person, text }]);
    };
    for (const [answered, person, theirs, , wrote] of files.replies) add(wrote ?? answered, person, theirs);
    for (const [at, chat, by, text] of files.said) if (by && by === chat) add(at, chat, text);
    greetings.set(files.replies, (all = { on, days }));
  }
  const best = (all.days.get(day) ?? []).filter(({ person }) => speaksToday(mine, person))
    .map(({ person, text }) => ({ person, text: clean(text), warm: warmth(text) + Math.min(6, wordsIn(text).length) / 3 })).sort((a, b) => b.warm - a.warm)[0];
  if (!best) return [];
  const who = shortName({ name: best.person, group: false }, life.people);
  return [found({ day, kind: 'chat', from: `${who} wrote`, title: '', text: '' }, best.text, true, 2, who)];
}

// ---------- the time something began ----------

/** Words of a date or a plan that say what it is about: "Flight to Lisbon" → flight, lisbon. */
const LIGHT = new Set(
  `the a an and or for with at in on of to from by up my our your his her their its i we me us it is was be been has have had since ago year years day days first last new next s
и в во на с со к у о об от до по за из для мой моя мое моё мои наш наша наши я мы это год года лет день`.split(/\s+/),
);
/** Words so general that a line with nothing else in common isn't about the same thing. */
const GENERAL = new Set(
  `meeting meet call calls zoom work lunch dinner breakfast brunch coffee drinks appointment event party trip flight fly train bus car hotel visit class lesson check checkup buy pay send
get go going see plan plans reminder home night evening morning afternoon weekend holiday vacation movie film concert show game birthday anniversary book return back week month today
tomorrow the friends family friend date time meetup session interview pickup delivery test
встреча звонок созвон работа обед ужин завтрак кофе запись праздник поездка рейс самолет поезд отель визит урок занятие купить оплатить забрать отправить план напоминание дом вечер утро
выходные отпуск кино концерт игра рождения годовщина неделя месяц сегодня завтра друзья семья`.split(/\s+/),
);
const fold = (word: string) => casefold(word).replace(/ё/gu, 'е');
const tokens = (text: string): string[] => [...new Set(wordsIn(text).map((word) => fold(word).replace(/['’]s$/u, '')).filter((word) => word.length > 1 && !LIGHT.has(word) && !/^\d+$/u.test(word)))];

const BIG_DAY = 2; // days after it in which I may still have written about it
const COUNTED = /(?<!\p{L})(?:years?|anniversar\p{L}*|ago|birthday|today|год\p{L}*|лет)(?!\p{L})/iu;

/** The day something began, with what I wrote then and in the two days after it; and the same day of a later year, when I
 * wrote about it again: "A year with Pixel". */
function began(known: Known, date: Sure, from: string): Time[] {
  const { life, files, mine, today } = known;
  const what = /^[^:]*:\s*(.+)$/su.exec(date.why)?.[1] ?? ''; // "Met Leo. At Anna's birthday party."
  const names = [...new Set([...whoIn(`. ${what}`), ...(date.person ? calledOf(date, life) : [])])];
  const named = namesOneOf(names);
  const lines: Found[] = [];
  for (let near = 0; near <= BIG_DAY; near += 1) {
    const day = addDays(from, near);
    if (day >= today) break;
    for (const one of wordsOn(known, day)) {
      const own = one.kind === 'note' && near === 0 && date.why.includes(one.title.trim().replace(/[.]+$/u, ''));
      const text = told(one, !own);
      const about = own || (names.length > 0 && named(told(one)));
      // of the first message with someone only what names them, and two days later only what is about it
      if (!text || (!about && (date.person !== null || near === BIG_DAY || (near && one.kind === 'calendar')))) continue;
      lines.push(found(one, text, about, (own ? -2 : 0) - near / 2));
    }
  }
  if (date.person) {
    const who = shortName({ name: date.person, group: false }, life.people);
    const first = (talkWith(files, date.person).get(from) ?? []).slice(0, 4);
    lines.push(...first.map((one, i) => ({ one, i, text: clean(one.text) })).filter(({ text }) => wordsIn(text).length >= 4 && !SMALL_TALK.test(text))
      .map(({ one, i, text }) => found({ day: from, kind: 'chat', from: one.mine ? `I wrote to ${who}` : `${who} wrote`, title: '', text: '' }, text, true, -i / 2, one.mine ? null : who)));
  }
  const out: Time[] = lines.length || photosOn(life, from).length ? [{ day: from, until: null, lines, photoIds: spread(photosOn(life, from)) }] : [];
  if (!names.length) return out;
  for (let year = Number(from.slice(0, 4)) + 1; year <= Number(today.slice(0, 4)); year += 1) {
    const day = inYear(from, year);
    if (day >= today || inCare(mine, day)) continue;
    const again = wordsOn(known, day).filter(({ kind }) => kind !== 'calendar').map((one) => ({ one, text: told(one) })).filter(({ text }) => named(text) && COUNTED.test(text));
    if (again.length) out.unshift({ day, until: null, lines: again.map(({ one, text }) => found(one, text, true)), photoIds: spread(photosOn(life, day)) });
  }
  return out;
}

/** A place as I may write it: "Kraków", "Krakow", «Краков». */
const placeNames = (place: string) => [place, place.normalize('NFD').replace(/\p{M}/gu, ''), ru.placeRu(place)];

/** A trip, with what I wrote on it. */
function tripTime(known: Known, trip: Trip): Time {
  const { life } = known;
  const named = namesOneOf([...trip.places, ...trip.countries].flatMap(placeNames));
  const [lines, photoIds]: [Found[], string[]] = [[], []];
  for (let day = trip.start; day <= trip.end; day = addDays(day, 1)) {
    photoIds.push(...photosOn(life, day));
    for (const one of wordsOn(known, day)) {
      if (one.kind === 'calendar') continue;
      const own = one.kind === 'note' && !!trip.note && one.title.trim() === trip.note.trim();
      const text = told(one, !own);
      if (text) lines.push(found(one, text, own || named(text), own ? 0 : -0.5));
    }
  }
  return { day: trip.start, until: trip.end, lines, photoIds: spread(photoIds) };
}

const A_JOB = /(?<!\p{L})(?:first (?:day|week)|new (?:job|office|team|boss|colleagues?)|(?:start|started|starting|joined|joining)|(?:перв\p{L}+ (?:день|неделя)|нов\p{L}+ (?:работ\p{L}*|офис\p{L}*|команд\p{L}*)|вышл?[аи]? на работу))(?!\p{L})/iu;
const A_MOVE = /(?<!\p{L})(?:mov(?:ed|ing) (?:in|to|day|out)|moving|boxes|unpack\p{L}*|new (?:flat|apartment|house|home|place|room|city|town)|keys|переезд\p{L}*|переехал\p{L}*|коробк\p{L}*|нов\p{L}+ (?:квартир\p{L}*|дом\p{L}*|город\p{L}*))(?!\p{L})/iu;
const IN_ITS_NAME = new Set('studio company corp corporation inc llc ltd gmbh ag group bank school university college institute the of and for agency office center centre international global services consulting ooo ооо ао компания банк школа университет институт'.split(' '));

/** A month something began in, when its day isn't known: only the lines that are about it. */
function monthTime(known: Known, month: string, names: string[], about: RegExp): Time[] {
  const { life, mine } = known;
  const named = namesOneOf(names);
  const all = [month, addDays(`${month}-01`, -1).slice(0, 7), addDays(`${month}-01`, 40).slice(0, 7)].flatMap((at, i) => (inCare(mine, at) ? [] : (index(life).months.get(at) ?? []).map((one) => ({ one, i }))));
  const lines = all.flatMap(({ one, i }): Found[] => {
    const text = told(one);
    const [it, its] = [named(text), about.test(text)];
    return one.day.length === 10 && one.kind !== 'calendar' && one.day < known.today && text && (it || (its && i === 0)) ? [found(one, text, it, (its ? 1.5 : 0) - (i === 1 ? 3 : i))] : [];
  });
  const [best] = pick(known, lines, 1);
  return best ? [{ day: best.day, until: null, lines, photoIds: spread(photosOn(life, best.day)) }] : [];
}

// ---------- the last time something like it was there ----------

type Marked = { day: string; words: string[] };
const markedDays = new WeakMap<Life, Marked[]>();
/** The days my calendar and my notes name, the latest first. */
function marked({ life }: Known): Marked[] {
  let all = markedDays.get(life);
  if (!all) {
    all = [...index(life).days].flatMap(([day, words]) => (day.length === 10 ? words.filter(({ kind }) => kind === 'calendar' || kind === 'note').map((one): Marked => ({ day, words: tokens(one.kind === 'note' ? one.title : one.text) })) : []));
    markedDays.set(life, (all = all.filter(({ words }) => words.length).sort((a, b) => (a.day > b.day ? -1 : a.day < b.day ? 1 : 0))));
  }
  return all;
}

/** For a plan or a line of my calendar: my last trip to a place it names, or the last day that had the same in my calendar or my notes. */
function lastLike(known: Known, date: Sure): Time | null {
  const { life, mine, today } = known;
  const before = date.day && date.day < today ? date.day : today;
  const placeIn = (trip: Trip) => [...trip.places, ...trip.countries].find((place) => namesOneOf(placeNames(place))(date.text)) ?? null;
  const trip = life.trips.filter(({ start, end }) => end < before && !careWithin(mine, start, end)).sort((a, b) => (a.start < b.start ? 1 : -1)).find(placeIn);
  if (trip) return { ...tripTime(known, trip), place: placeIn(trip) };
  const words = tokens(date.text);
  if (!words.some((word) => !GENERAL.has(word))) return null;
  const like = marked(known).find((one) => {
    if (one.day >= before || inCare(mine, one.day)) return false;
    const both = one.words.filter((word) => words.includes(word));
    return both.length >= Math.min(2, words.length) && both.some((word) => !GENERAL.has(word)) && (both.length === words.length || both.length === one.words.length);
  });
  if (!like) return null;
  const named = namesOneOf(words.filter((word) => !GENERAL.has(word)));
  const lines = wordsOn(known, like.day).flatMap((one): Found[] => {
    const text = told(one);
    // the line itself says no more than the row
    return !text || tokens(text).every((word) => words.includes(word)) || (one.kind === 'calendar' && !named(text)) ? [] : [found(one, text, named(text))];
  });
  return { day: like.day, until: null, lines, photoIds: spread(photosOn(life, like.day)) };
}

// ---------- the times and the line ----------

/** The month a job of LinkedIn's or a home I typed began, when that is all a date says. */
function monthOf({ files, homes = [] }: Known, { kind, key, day, month, from }: Sure): { from: string; names: string[]; about: RegExp } | null {
  const what = key.replace(/^\S+ /u, '').replace(/ \d{4}-\d\d(?:-\d\d)?$/u, '');
  const rest = (day ?? month ?? '').slice(4);
  if (kind === 'home') {
    const home = homes.find((one) => one.place === what && one.from.slice(4) === rest);
    return home ? { from: home.from, names: [home.place], about: A_MOVE } : null;
  }
  // with its first day known, the month LinkedIn has can be the one before or after
  const began_ = [...files.work.values()].flat().find(([at, text]) => (from ? Math.abs(daysBetween(at.slice(0, 7), from)) <= 45 : at.slice(4, 7) === rest) && (text === `Started at ${what}` || (text.startsWith('Started as ') && text.endsWith(` at ${what}`))));
  const own = wordsIn(what).find((word) => word.length > 2 && !IN_ITS_NAME.has(casefold(word)));
  return began_ ? { from: began_[0].slice(0, 7), names: [own ?? what], about: A_JOB } : null;
}

/** Every earlier time a date goes back to, the latest first, with all that may be told. */
function times(known: Known, date: Sure): Time[] {
  const { life, mine } = known;
  if (date.kind === 'birthday' || date.kind === 'yearly') return yearsBefore(known, date);
  if (date.kind === 'plan' || date.kind === 'calendar') {
    const like = lastLike(known, date);
    return like ? [like] : [];
  }
  if (date.trip) {
    const trip = life.trips.find(({ start }) => start === date.trip);
    return trip && !careWithin(mine, trip.start, trip.end) ? [tripTime(known, trip)] : [];
  }
  if (date.kind === 'work' || date.kind === 'home') {
    const at = monthOf(known, date);
    if (!at || inCare(mine, at.from)) return [];
    return at.from.length === 10 ? began(known, { ...date, why: `: ${at.names[0]}` }, at.from) : monthTime(known, at.from, at.names, at.about);
  }
  return date.from && !inCare(mine, date.from) ? began(known, date, date.from) : [];
}

/** What a date looked like before, the latest first: the days (or the trip), what I wrote then and a few photos. The date's own
 * words aren't among them. Empty when there is nothing. */
export function timesBefore(known: KnownThen, date: Sure, most = 3): Then[] {
  const title = letters(date.why.replace(/^[^:]*:\s*/u, ''));
  const had: string[] = [];
  const out: Then[] = [];
  for (const { day, until, lines, photoIds } of times(known, date)) {
    if (out.length === most) break;
    const some = pick(known, lines, 4, had, title);
    had.push(...some.map(({ text }) => letters(text)));
    if (!some.length && !photoIds.length && date.kind !== 'plan' && date.kind !== 'calendar') continue;
    out.push({ day, until, photoIds, lines: some.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : b.worth - a.worth)).map(({ key, day: at, text, from, by }) => ({ key, day: at, text, from, by })) });
  }
  return out;
}

const FITS = 86; // letters: about two lines under a row
/** As many whole sentences as fit, or the first one cut at a word. */
function inFew(text: string, most: number): string {
  if (text.length <= most) return text;
  let some = '';
  for (const sentence of text.match(/[^.!?…]+(?:[.!?…]+["”»)]*|$)/gu) ?? []) {
    if ((some + sentence).trim().length > most) break;
    some += sentence;
  }
  return some.trim() || shorten(text, most);
}

/** The places of a day's photos when I wasn't at home. */
function awayOn({ life, placeOf }: KnownThen, day: string): string[] {
  const home = life.homes.get(day.slice(0, 7));
  const seen = new Map<string, number>();
  for (const id of photosOn(life, day)) {
    const place = placeOf?.(id);
    if (place) seen.set(place, (seen.get(place) ?? 0) + 1);
  }
  const places = [...seen].sort((a, b) => b[1] - a[1]).map(([place]) => place);
  const all = places.length ? places : (life.trips.find(({ start, end }) => start <= day && day <= end)?.places ?? []);
  return all.length && home && !all.includes(home) ? all.slice(0, 2) : [];
}

/** The one line for a row that is closed, or null. `used` is what the page has said already; what is told is added to it. */
export function memoryOf(known: KnownThen, date: Sure, used: string[] = []): Memory | null {
  const again = date.kind === 'birthday' || date.kind === 'yearly';
  const all = times(known, date);
  const like = date.kind === 'plan' || date.kind === 'calendar' ? all[0] : null;
  const where = like?.place ? ` in ${like.place}` : '';
  const newest = Number(all[0]?.day.slice(0, 4) ?? 0);
  const lines = all.flatMap(({ lines: some, day }) =>
    some.filter(({ kind, about, text }) => kind !== 'calendar' && (about || !again) && wordsIn(text.slice(0, 200)).length >= 3).map((line) => ({ ...line, worth: line.worth - (again ? (newest - Number(day.slice(0, 4))) * 0.3 : 0) })),
  );
  const [best] = pick(known, lines, 1, used);
  if (best) {
    used.push(letters(best.text));
    const year = again ? `${best.day.slice(0, 4)}: ` : like ? `Last time${where}, ${when(like.until ? best.day.slice(0, 7) : best.day)}: ` : '';
    const by = best.kind === 'chat' ? `${best.by ?? 'I'} wrote ` : '';
    return { day: best.day, short: `${year}${by}“${inFew(best.text, FITS - year.length - by.length)}”`, whole: `${year}${by}“${best.text}”` };
  }
  if (like) {
    const words = `Last time${where}: ${like.until ? span(like.day, like.until) : when(like.day)}`;
    return { day: like.day, short: words, whole: words };
  }
  if (!again) return null;
  for (const { day } of all) {
    const places = awayOn(known, day);
    const photos = photosOn(known.life, day).length;
    if (!places.length) continue;
    const words = `${day.slice(0, 4)}: in ${joined(places)}${photos ? `, ${count(photos, 'photo')}` : ''}`;
    return { day, short: words, whole: words };
  }
  return null;
}

// ---------- a month with no date in it ----------

/** One line from the same month of an earlier year. `short` has no day in it: the page says `day` before it. */
export type MonthLine = Memory & { photoId: string | null };

const OF_ME = /(?<!\p{L})(?:i|i['’](?:m|ve|ll|d)|me|my|we|we['’](?:re|ve|ll|d)|us|our|я|мы|мне|меня|мной|нам|нас|нами|мо(?:й|я|ё|е|и|ей|его|ему|им|их|ю)|наш\p{L}*)(?!\p{L})/iu;
/** A list, a reply to someone or somebody else's words with their name under them: none of it is a line of mine. */
const NOT_A_LINE = /^(?:rt )?@|^(?:[-•*+]|\d+[.)])\s|\n[^\n]*\n|[©:]\s*$|©|(?:^|\s)[-–\u2014]\s*\p{Lu}\p{L}+(?:\s\p{Lu}[\p{L}.]*)*\s*$|^(?:buy|call|pay|send|check|book|remind|todo|to do|купить|позвонить|оплатить|отправить|записаться|забрать|проверить|сделать|написать)(?!\p{L})/iu;
/** What is written every evening and every year, however warm it is. */
const A_WISH = /^(?:good (?:night|morning|evening)|sweet dreams|sleep well|happy |merry |congrat|thank|спокойной|доброе утро|добрый вечер|сладких|с дн[её]м|с новым|с праздник|поздравля|спасибо)/iu;
const mostlyNumbers = (text: string) => (text.match(/\d/gu)?.length ?? 0) * 5 > text.length;
/** How well a line of mine stands for a whole month: said about me, a whole sentence, and short enough to be read at once. */
const standing = (text: string) => (OF_ME.test(text) ? 1.5 : 0) + (/^[\p{Lu}\p{N}“"«]/u.test(text) && /[.!…)”»"]$/u.test(text) ? 1 : 0) + (text.length <= FITS ? 1 : 0) - (text.endsWith('?') ? 1.5 : 0);
/** What I wrote on the day itself says more of a month than the name of what happened in it. */
const OF_A_MONTH: Record<Kind, number> = { ...BASE, diary: 4.5, post: 4, story: 3.5, note: 3, kept: 1 };
const A_YEAR = 0.05; // what a line loses for each year it is older
const SAME_YEAR = 0.8; // and for each month of the page that has a line of that year already: they are from all my years
const LOOKED_AT = 40; // of a month in all years only the most promising lines are read closely

/** The best line of mine from this month in an earlier year, then the warmest thing someone wrote me in it, then where I was
 * away from home with my camera. */
function monthLine(known: KnownThen, month: string, used: string[], years: string[]): MonthLine | null {
  const { life, files, mine, today } = known;
  const [rest, last] = [month.slice(4), Number(month.slice(0, 4)) - 1];
  const ago = (day: string) => (last - Number(day.slice(0, 4))) * A_YEAR + years.filter((year) => day.startsWith(year)).length * SAME_YEAR;
  const mineToo = dayLines(mine).filter(({ day }) => day.slice(4, 7) === rest).map(({ day, text }): Words => ({ day, kind: 'line', from: 'my line', title: '', text }));
  const all: { one: Words; first: number }[] = [];
  for (let year = last; year >= Math.min(index(life).first, Number(mineToo[0]?.day.slice(0, 4) ?? 9999)); year -= 1) {
    const at = `${year}${rest}`;
    if (inCare(mine, at)) continue;
    for (const one of [...(index(life).months.get(at) ?? []), ...mineToo.filter(({ day }) => day.startsWith(at))]) {
      const letters_ = one.title.length + one.text.length;
      if (one.kind === 'calendar' || one.day.length !== 10 || one.day >= today || letters_ < 15) continue;
      all.push({ one, first: OF_A_MONTH[one.kind] + (letters_ >= 30 && letters_ <= 180 ? 3 : 0) - ago(one.day) });
    }
  }
  const lines = all.sort((a, b) => b.first - a.first).slice(0, LOOKED_AT).flatMap(({ one }): Found[] => {
    const text = told(one);
    if (wordsIn(text.slice(0, 200)).length < 4 || NOT_A_LINE.test(one.text.trim()) || mostlyNumbers(text)) return [];
    return [found(one, text, true, OF_A_MONTH[one.kind] - BASE[one.kind] + standing(text) - ago(one.day))];
  });
  const line = (day: string, by: string, text: string): MonthLine => ({ day, short: `${by}“${inFew(text, FITS - by.length)}”`, whole: `${by}“${text}”`, photoId: photosOn(life, day)[0] ?? null });
  const [best] = pick(known, lines, 1, used);
  if (best) {
    used.push(letters(best.text));
    return line(best.day, '', best.text);
  }
  const warm = files.replies.flatMap(([answered, person, theirs, , wrote]): Found[] => {
    const day = wrote ?? answered;
    if (day.slice(4, 7) !== rest || Number(day.slice(0, 4)) > last || theirs.length < 15 || theirs.length > 160 || inCare(mine, day) || !speaksToday(mine, person)) return [];
    const [text, score] = [clean(theirs), warmth(theirs)];
    if (score < 2 || wordsIn(text).length < 5 || A_WISH.test(text)) return [];
    const who = shortName({ name: person, group: false }, life.people);
    return [found({ day, kind: 'chat', from: `${who} wrote`, title: '', text: '' }, text, true, Math.min(4, score) - ago(day), who)];
  });
  const [kind] = pick(known, warm, 1, used);
  if (kind) {
    used.push(letters(kind.text));
    return line(kind.day, `${kind.by} wrote `, kind.text);
  }
  const days = [...life.photosByDay].filter(([day, ids]) => day.slice(4, 7) === rest && Number(day.slice(0, 4)) <= last && ids.length > 2 && !inCare(mine, day)).sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? 1 : -1));
  for (const [day, ids] of days.slice(0, LOOKED_AT)) {
    const places = awayOn(known, day);
    if (!places.length) continue;
    const words = `In ${joined(places)}, ${count(ids.length, 'photo')}`;
    return { day, short: words, whole: words, photoId: ids[Math.floor(ids.length / 2)] };
  }
  return null;
}

/** What is told first of a page: the day something began has its line before a birthday that has the same one. */
const ORDER: Sure['kind'][] = ['since', 'friend', 'trip', 'work', 'home', 'yearly', 'birthday', 'plan', 'calendar', 'days'];

/** The lines of a page, nothing said twice: `top` for the date that stands above all others, `rows` for every row by the
 * date's key, and `months` for the `empty` months, which have no date. The row of the first date gets another line, when there
 * is one. */
export type Memories = { top: Memory | null; rows: Map<string, Memory>; months: Map<string, MonthLine> };
export function memories(known: KnownThen, dates: Sure[], first: Sure | null = null, empty: string[] = []): Memories {
  const used: string[] = [];
  const top = first && memoryOf(known, first, used);
  const rows = new Map<string, Memory>();
  const at = ({ day, month }: Sure) => day ?? month ?? '';
  for (const date of [...dates].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || b.weight - a.weight || (at(a) < at(b) ? -1 : 1))) {
    const memory = memoryOf(known, date, used);
    if (memory && memory.whole !== top?.whole) rows.set(date.key, memory);
  }
  const months = new Map<string, MonthLine>();
  for (const month of empty) {
    const line = monthLine(known, month, used, [...months.values()].map(({ day }) => day.slice(0, 4)));
    if (line) months.set(month, line);
  }
  return { top, rows, months };
}
