// The months my digital self didn't see coming: with many more photos, messages or steps than any of the twelve months
// before. My year ahead (ahead.ts) says what my habits make likely; this is where they were no help. Each is told with
// where I was, or what I noted that month, or whom I wrote with, when my data says it.
//
// Only more, never fewer: a month with hardly a photo may have been a hard one. Nothing from a time I handle with care,
// from one of my lowest months or from a month with a heavy note or calendar entry, and nobody I marked gone or quiet.
// Phone only, like ahead.ts.

import { byMonth, called } from './ahead.ts';
import { inRussian } from './ask.ts';
import { MONTH_NAMES, joined, monthTitle, thousands } from './dates.ts';
import { hurts } from './gentle.ts';
import type { Life, MonthView } from './life.ts';
import type { LeadLife, Reply } from './lead.ts';
import type { Mine } from './mine.ts';
import { CHATS } from './newer.ts';
import type { FileLife } from './readers.ts';
import { HEAVY, inCare, namesGone, speaksToday } from './thisday.ts';
import { lowMonths } from './well.ts';
import * as ru from './words.ts';

type Of = 'photos' | 'sent' | 'steps';
export type Much = { what: Of; n: number; usual: number };
export type Surprise = {
  /** "2026-05" */
  month: string;
  /** what there was so much of, the most unusual first */
  much: Much[];
  /** the towns of that month's trips */
  places: string[];
  /** the title of a note of mine from that month, when there was no trip */
  note: string | null;
  /** whom I wrote with so much, when it was the messages */
  who: string | null;
};
type LifeRead = Pick<Life, 'months' | 'people' | 'trips'>;
type FilesRead = Pick<FileLife, 'sent' | 'steps' | 'replies' | 'moods'> & Partial<Pick<FileLife, 'held'>>;

/** How many times the usual month, and by how much at least: steps change far less from month to month. */
const FAR: Record<Of, number> = { photos: 1.6, sent: 1.6, steps: 1.15 };
const LEAST: Record<Of, number> = { photos: 10, sent: 50, steps: 1000 };
const BEFORE = 12; // months a month is held against
export const MOST = 3; // this many are told at once

const ord = (month: string): number => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
const monthOf = (n: number): string => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
const middle = (list: number[]): number => {
  const sorted = [...list].sort((a, b) => a - b);
  return (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2;
};
/** How far out of the usual, so that photos and steps can be held against each other. */
const strange = ({ what, n, usual }: Much): number => Math.log(n / Math.max(usual, 1)) / Math.log(FAR[what]);

/** Whether something I named that month is heavy: a note's title or a calendar entry about a death, a hospital, words that
 * hurt. In all I wrote in a month there is nearly always one such word, so that would leave no month at all. */
const heavy = (month: MonthView): boolean => [...month.notes.map(({ title }) => title), ...month.calendar.map(([, text]) => text)].some((text) => HEAVY.test(text) || hurts(text));

/** A month nothing brings up by itself: in a time I handle with care, one of my lowest by my moods, or with a heavy note or
 * calendar entry. */
export function hardMonth(life: Pick<Life, 'months'>, files: Pick<FileLife, 'moods'>, mine: Mine, month: string, low = lowMonths(files.moods)): boolean {
  const view = life.months.get(month);
  return inCare(mine, month) || low.has(month) || (!!view && heavy(view));
}

/** How much of a month's messages is from services that were here all twelve months before it, from 0 to 1. My phone's own
 * may begin in November only because I brought them in from there, and that is nothing to be surprised at. */
function longHere({ held }: FilesRead, month: string): number {
  let [all, fresh] = [0, 0];
  for (const [what, { first, months }] of held ?? []) {
    if (!CHATS.has(what)) continue;
    const n = months.get(month) ?? 0;
    all += n;
    if (ord(first.slice(0, 7)) > ord(month) - BEFORE) fresh += n;
  }
  return all ? 1 - fresh / all : 1;
}

/** The one person most of a month's messages above the usual were with, or null when it was nobody in particular. */
function whoWith(life: LifeRead, month: string): string | null {
  const alone = new Set(life.people.filter((p) => !p.group && !p.name.startsWith('an unknown ')).map((p) => p.name));
  const usual = new Map<string, number>();
  for (let back = 1; back <= BEFORE; back += 1) for (const [name, n] of life.months.get(monthOf(ord(month) - back))?.talk ?? []) usual.set(name, (usual.get(name) ?? 0) + n / BEFORE);
  const more = (life.months.get(month)?.talk ?? []).filter(([name]) => alone.has(name)).map(([name, n]): [string, number] => [name, n - (usual.get(name) ?? 0)]).filter(([, n]) => n > 0);
  const all = more.reduce((sum, [, n]) => sum + n, 0);
  const most = more.sort((a, b) => b[1] - a[1])[0];
  return most && most[1] >= all / 2 ? most[0] : null;
}

/** One month held against the year before it: what there was so much more of, "usual" when nothing stood out, "unknown" when
 * there isn't a whole year before it to hold it against, and null for a month that may have been a hard one. */
export type Held = Surprise | 'usual' | 'unknown' | null;
export function holdUp(life: LifeRead, files: FilesRead, mine: Mine, today: string, month: string): Held {
  if (hardMonth(life, files, mine, month)) return null;
  const [found] = surprises(life, files, mine, today, month, month);
  if (found) return found;
  const known = (['photos', 'sent', 'steps'] as const).some((what) => {
    const values = byMonth(life, files, what, today);
    return Array.from({ length: BEFORE + 1 }, (_, i) => values?.get(monthOf(ord(month) - i))).every((n) => typeof n === 'number');
  });
  return known ? 'usual' : 'unknown';
}

/** The surprising months from `from` to `until` (both months), the most surprising first. */
export function surprises(life: LifeRead, files: FilesRead, mine: Mine, today: string, from = '', until = '9999-12'): Surprise[] {
  const found = new Map<string, Much[]>();
  for (const what of ['photos', 'sent', 'steps'] as const) {
    const values = byMonth(life, files, what, today);
    for (const [month, n] of values ?? []) {
      if (n === null || month < from || month > until) continue;
      const before = Array.from({ length: BEFORE }, (_, i) => values?.get(monthOf(ord(month) - 1 - i)));
      if (!before.every((one): one is number => typeof one === 'number')) continue;
      const usual = middle(before);
      const known = what === 'sent' ? n * longHere(files, month) : n;
      if (known > Math.max(...before) && known >= usual * FAR[what] && known - usual >= LEAST[what]) found.set(month, [...(found.get(month) ?? []), { what, n, usual }]);
    }
  }
  const low = lowMonths(files.moods);
  const out: Surprise[] = [];
  for (const [month, all] of found) {
    if (hardMonth(life, files, mine, month, low)) continue;
    const who = all.some(({ what }) => what === 'sent') ? whoWith(life, month) : null;
    // so many messages with someone I marked gone or quiet are not brought up
    const much = (who && !speaksToday(mine, who) ? all.filter(({ what }) => what !== 'sent') : all).sort((a, b) => strange(b) - strange(a));
    if (!much.length) continue;
    const trips = life.trips.filter(({ start, end }) => start.slice(0, 7) <= month && end.slice(0, 7) >= month);
    const note = life.months.get(month)?.notes.find(({ title }) => title && !namesGone(mine, title))?.title ?? null;
    out.push({ month, much, places: [...new Set(trips.flatMap(({ places }) => places))], note: trips.length ? null : note, who: much.some(({ what }) => what === 'sent') ? who : null });
  }
  return out.sort((a, b) => strange(b.much[0]) - strange(a.much[0]) || (a.month < b.month ? 1 : -1));
}

/** The ones for My year ahead: of the last twelve months, at most three, in the order they came. */
export function lately(life: LifeRead, files: FilesRead, mine: Mine, today: string): Surprise[] {
  const now = ord(today.slice(0, 7));
  return surprises(life, files, mine, today, monthOf(now - 12), monthOf(now)).slice(0, MOST).sort((a, b) => (a.month < b.month ? -1 : 1));
}

// ---------- in words ----------

const NAMED: Record<Of, string> = { photos: 'photos', sent: 'messages', steps: 'steps a day' };
const DID: Record<Of, string> = { photos: 'took', sent: 'wrote', steps: 'walked' };
const say = (n: number) => thousands(Math.round(n));

/** "21 photos" */
export const muchWords = ({ what, n }: Much): string => `${say(n)} ${NAMED[what]}`;
const usually = ({ what, usual }: Much): string => (Math.round(usual) ? `it's usually ${say(usual)}` : `most months I ${what === 'sent' ? 'write' : 'take'} none`);

/** Where I was, what I noted, whom I wrote with. */
function because({ places, note, who }: Surprise, people: Life['people']): string[] {
  const some = places.length > 3 ? [...places.slice(0, 2), `${places.length - 2} more places`] : places;
  return [
    ...(who ? [`Most of them were with ${called(who, people)}.`] : []),
    ...(places.length ? [`I was in ${joined(some)}.`] : []),
    ...(note ? [`I noted: ${/[.!?…]$/u.test(note) ? note : `${note}.`}`] : []),
  ];
}

/** Under the large number: "It's usually 2. I was in Krakow." */
export function underIt(one: Surprise, people: Life['people']): string {
  const [first, ...rest] = one.much;
  const usual = usually(first);
  return [`${usual[0].toUpperCase()}${usual.slice(1)}.`, ...rest.map((much) => `I also ${DID[much.what]} ${muchWords(much)}, and ${usually(much)}.`), ...because(one, people)].join(' ');
}

/** The same as one answer: "I took 21 photos, and it's usually 2. I was in Krakow." */
export function told(one: Surprise, people: Life['people']): string {
  return [...one.much.map((much) => `I ${DID[much.what]} ${muchWords(much)}, and ${usually(much)}.`), ...because(one, people)].join(' ');
}

const IN_RU: Record<Of, (n: string) => string> = { photos: (n) => `${n} фото`, sent: (n) => `${n} моих сообщений`, steps: (n) => `${n} шагов в день` };
function toldInRussian(one: Surprise, people: Life['people']): string {
  const { much, places, note, who } = one;
  return [
    ...much.map((each) => `${IN_RU[each.what](ru.thousandsRu(each.n))}, ${Math.round(each.usual) ? `а обычно ${ru.thousandsRu(each.usual)}` : 'а обычно ни одного'}.`),
    ...(who ? [`Больше всего: ${called(who, people)}.`] : []),
    ...(places.length ? [`Места: ${places.slice(0, 3).map(ru.placeRu).join(', ')}.`] : []),
    ...(note ? [`Моя заметка: «${note}».`] : []),
  ].join(' ');
}

// ---------- the question ----------

/** "What surprised you about my 2026?", "What didn't you see coming?", "What was my most unusual month?", "Was May like me?" */
const ASKS = new RegExp(
  [
    String.raw`\bsurpris(?:ed|es|ing)\b|\bsurprise (?:you|my digital self)\b`,
    String.raw`\b(?:didn't|did not|couldn't|could not|did you not|never) (?:you |it |my digital self )?(?:see|saw|expect|predict|foresee|guess)\b`,
    String.raw`\b(?:did|could) (?:you|it|my digital self) not (?:see|expect|predict|foresee|guess)\b`,
    String.raw`\b(?:unusual|unexpected|out of the ordinary|unlike me)\b`,
    String.raw`\b(?:not|wasn't|weren't) (?:really )?(?:like|typical (?:for|of)) (?:me|myself)\b`,
    String.raw`\b(?:habits?)\b.*\b(?:change|break|broken)\b|\bbreak my habits?\b`,
    String.raw`удивил|(?<![а-я])не (?:ожидал|ждал|предвидел|предсказал|угадал)|необычн|неожиданн|(?<![а-я])не похож[аеи]? на (?:меня|себя)`,
  ].join('|'),
  'u',
);
/** "Was May like me?", only with a month in it. */
const LIKE_ME = /\b(?:was|is) (?:my |last )?\p{L}+(?: (?:19|20)\d\d)? (?:really )?(?:like|typical (?:for|of)) me\b|(?<![а-я])похож[аеи]? (?:ли )?.*на меня/u;
/** All the words such a question is made of, "ё" as "е". With another in it ("what surprised you about Leo") it asks
 * something else, and goes on to the search. */
const ONLY = new Set(
  `a about all and any anything aren at been break broken by change changed coming could couldn did didn digital do ever expect expected for foresee from guess guessed habit habits
has have i in is it last lately life like me month months most my near never not of on one ones ordinary out past predict predicted really recently s saw see self so something surprise surprised
surprises surprising t tell that the there these thing things this time to typical unexpected unlike unusual us was wasn were weren what when which with year years you your myself
а был была были было в во год года году годы для ждал ждала ждали жизни за и или как какие какой когда мне моем моей мой моя месяц месяца месяце месяцы меня мои моего
не необычная необычного необычное необычной необычный необычным необычных неожиданного неожиданное неожиданный неожиданным ничего ли на не похож похожа похоже похожи себя себе ожидал ожидала ожидали о об обо последнее последние последний
прошлом прошлый предвидел предвидела предсказал предсказала самым самое самый самая со тебя ты угадал угадала удивил удивила удивили удивило удивительного чего что чем это этом я`.split(/\s+/),
);

/** Which month a word names, 0 to 11, or -1. */
const monthNamed = (word: string): number => {
  for (const names of [MONTH_NAMES.map((name) => name.toLowerCase()), ru.MONTHS, ru.OF_MONTHS, ru.IN_MONTHS]) if (names.includes(word)) return names.indexOf(word);
  return -1;
};

/** Whether a question is about what my digital self didn't see coming, and of which time: "2025" for a year, "2026-05" for
 * one month, "" for none named. A month without a year is the latest one that is over. */
export function asksSurprise(question: string, today: string): string | null {
  const q = question.toLowerCase().replace(/[’‘]/g, "'").replace(/ё/gu, 'е');
  const all = q.match(/[\p{L}\p{N}]+/gu) ?? [];
  const now = ord(today.slice(0, 7));
  const named = all.map(monthNamed).filter((n) => n >= 0);
  const before = /\blast month\b|прошл(?:ый|ом) месяце?(?![а-я])/u.test(q);
  if (named.length > 1 || !(ASKS.test(q) || ((named.length || before) && LIKE_ME.test(q)))) return null;
  if (!all.every((word) => ONLY.has(word) || monthNamed(word) >= 0 || /^(?:19|20)\d\d$/.test(word))) return null;
  const year = /(?<!\d)((?:19|20)\d\d)(?!\d)/.exec(q)?.[1] ?? (/\bthis year\b|(?<![а-я])этом году/u.test(q) ? today.slice(0, 4) : /\blast year\b|прошлом году/u.test(q) ? String(Number(today.slice(0, 4)) - 1) : '');
  if (named.length) return year ? monthOf(Number(year) * 12 + named[0]) : monthOf(now - 1 - ((now - 1 - named[0]) % 12));
  return before ? monthOf(now - 1) : year;
}

/** One month asked about by name: whether it was like me, as far as numbers can tell. A month that may have been a hard one
 * goes on to the search, which knows how to be careful with it. */
function aboutMonth(month: string, at: LeadLife, russian: boolean): Reply | null {
  const held = at.heldUp?.(month);
  if (!held) return null;
  const title = russian ? ru.monthLabel(ord(month)) : monthTitle(month);
  if (held === 'unknown') return { kind: 'unknown', why: russian ? `Не могу сказать, каким был ${title}: для этого нужен целый год фото, сообщений или шагов до него.` : `I can't tell about ${title}. That takes a whole year of photos, messages or steps before it.`, rest: [], sure: true };
  const people = at.people as unknown as Life['people'];
  const say = held === 'usual'
    ? russian ? `${title[0].toUpperCase()}${title.slice(1)}: фото, сообщений и шагов было не намного больше, чем за месяцы до него.` : `I didn't have many more photos, messages or steps in ${title} than in the months before it.`
    : russian ? `${title[0].toUpperCase()}${title.slice(1)} не похож на месяцы до него. ${toldInRussian(held, people)}` : `${title} wasn't like me. ${told(held, people)}`;
  return { kind: 'answer', say, from: 'counted', lines: [], rest: [], sure: true, apart: true, see: month };
}

/** What it didn't see coming, as Ask says it: the most surprising month of the year asked about, or of the last twelve
 * months, or of my life. Null for any other question. */
export function aboutSurprises(question: string, at: LeadLife): Reply | null {
  const from = at.guessFrom ?? at.today;
  const year = asksSurprise(question, at.today);
  if (year === null || !at.surprised) return null;
  const russian = inRussian(question);
  if (year.length > 4) return aboutMonth(year, at, russian);
  const now = ord(from.slice(0, 7));
  // "my most unusual month" is of all my life
  const ever = /\bmost\b|\bever\b|самым? |самое /u.test(question.toLowerCase());
  let all = year ? at.surprised(`${year}-01`, `${year}-12`) : ever ? at.surprised() : at.surprised(monthOf(now - 12), monthOf(now));
  if (!all.length && !year) all = at.surprised();
  if (!all.length) {
    const why = russian
      ? `${year ? `В ${year} году` : 'Здесь'} нет месяца, в котором фото, сообщений или шагов было бы намного больше, чем за год до него.`
      : `No month${year ? ` of ${year}` : ' here'} had many more photos, messages or steps than the year before it. That takes more than a year of them.`;
    return { kind: 'unknown', why, rest: [], sure: true };
  }
  const [one, ...rest] = all;
  const people = at.people as unknown as Life['people'];
  const others = rest.slice(0, MOST - 1).map(({ month }) => month).sort();
  const say = russian
    ? `Моя цифровая копия не ждала такого: ${ru.monthLabel(ord(one.month))}. ${toldInRussian(one, people)}${others.length ? ` И ещё: ${others.map((month) => ru.monthLabel(ord(month))).join(', ')}.` : ''}`
    : `My digital self didn't see ${monthTitle(one.month)} coming. ${told(one, people)}${others.length ? ` It didn't see ${joined(others.map(monthTitle))} coming either.` : ''}`;
  return { kind: 'answer', say, from: 'counted', lines: [], rest: [], sure: true, apart: true, see: one.month };
}

