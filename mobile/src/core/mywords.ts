// What I typed on the phone, as Ask reads it (core/mine.ts): my marks, which Ask keeps to (who I said has died, who I
// keep out of Today, the years and months I handle with care), and my own words, which Ask answers from as lines of my
// life (a line about a day, my answers to the app's questions, who someone is to me). Phone-only: the computer's
// toolkit never has what I typed on the phone, so ask.py has no twin of any of this. A file of its own because the line
// about a death comes from people.ts, which ask.ts can't import (people.ts reaches ask.ts through person.ts and twin.ts).

import { sameChats, type Entry, type Marks } from './ask.ts';
import { marked, mineKey, saidUnder, thingsOf, type Mine } from './mine.ts';
import { goneLine, goneWhen, remembered } from './people.ts';
import type { FileLife } from './readers.ts';
import { MAYBE_GONE } from './same.ts';
import { askKey, questionById, type AskLife } from './questions.ts';
import { saidItems } from './undated.ts';
import { whenSaid } from './when.ts';

const isCyrillic = (text: string) => (text.match(/[а-яё]/giu)?.length ?? 0) > (text.match(/[a-z]/giu)?.length ?? 0);

// ---------- my marks ----------

const READ = new WeakMap<Mine, Marks>();

/** My marks from my words, once per change of my words: a pass over my few keys, never over my life. */
export function marksOf(mine: Mine | undefined): Marks {
  if (!mine) return { gone: new Map(), quiet: new Set(), care: new Set() };
  let marks = READ.get(mine);
  if (marks) return marks;
  marks = { gone: new Map(), quiet: new Set(), care: new Set() };
  // the keys are person:<name>:gone and person:<name>:quiet (mineKey); a name may have a colon in it, so only the end
  // is cut off
  for (const [rest] of saidUnder(mine, 'person:')) {
    if (rest.endsWith(':gone')) {
      const name = rest.slice(0, -':gone'.length);
      marks.gone.set(name, goneLine({ name, group: false }, goneWhen(mine, name)));
    } else if (rest.endsWith(':quiet')) marks.quiet.add(rest.slice(0, -':quiet'.length));
  }
  const maybe = saidUnder(mine, MAYBE_GONE).map(([name]) => name);
  if (maybe.length) marks.maybe = new Set(maybe);
  for (const [time] of saidUnder(mine, 'care:')) if (/^\d{4}(-\d{2})?$/.test(time)) marks.care.add(time);
  READ.set(mine, marks);
  return marks;
}

// ---------- my own words, as lines of my life ----------

/** The kinds of the lines made from what I typed: they come first among equals, as "my note" does (ask.ts: KINDS). */
export const OWN_KINDS = { day: 'my line', answer: 'my answer', who: 'my words' } as const;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The app's own questions said in Russian, for an answer I typed in Russian: the line reads in my language and a
 * Russian question finds it ("Место рождения: Новосибирск", found by "где я родился"; an English question finds it
 * through the same meaning, core/lead.ts). Neither man's nor woman's grammar: the app doesn't know which I am. */
export const ASKED_RU = new Map<string, string>([
  ['born', 'Место рождения:'],
  ['grew-up', 'Город детства:'],
  ['parents', 'О моих родителях:'],
  ['grandparents', 'Мои бабушки и дедушки:'],
  ['siblings', 'Братья и сёстры:'],
  ['school', 'Моя школа:'],
  ['school-friend', 'Лучший друг в школе:'],
  ['first-job', 'Моя первая работа:'],
  ['first-home', 'Мой первый свой дом:'],
  ['wanted', 'Кем хотелось стать в детстве:'],
  ['miss', 'По кому я скучаю:'],
]);
let last: { key: string; out: Entry[] } = { key: '', out: [] };

const TIME = /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/;
const ended = (words: string) => (/[.!?…]$/u.test(words) ? words : `${words}.`);
/**
 * What I wrote on the pages about what is ahead of me and for myself: a big wish and its first step, what is on my list or was,
 * how something I dreaded went, a chapter's name and lines, a story I tell, my notes for a hard day. What has a day of its own is dated by it,
 * the rest is timeless. Left out: what I let go or kept apart, a dread that is still closed or not answered, and what my phone's reminders already say.
 */
function onMyPages(mine: Mine, today: string): Entry[] {
  const out: Entry[] = [];
  const put = (text: string, on?: string) => out.push(on && TIME.test(on) ? { day: on, kind: OWN_KINDS.who, text } : { day: today, kind: OWN_KINDS.who, text, timeless: true });
  for (const { parts } of thingsOf(mine, 'wish')) {
    if (!parts.text || parts.gone || parts.apart) continue;
    if (parts.done) put(`A wish of mine that came true: ${parts.text}`, parts.done);
    else put(`A wish of mine: ${parts.step ? `${ended(parts.text)} My first step: ${parts.step}` : parts.text}`);
  }
  for (const { parts } of thingsOf(mine, 'chore')) {
    if (!parts.text || parts.gone || parts.apart || parts.from === 'reminders') continue;
    if (parts.done) put(`Done from my list: ${parts.text}`, parts.done);
    // quiet until its day: it is written down for that day ("Do I have anything on December 31?")
    else if (parts.back && TIME.test(parts.back) && parts.back > today) out.push({ day: parts.back, kind: OWN_KINDS.who, text: `On my list: ${parts.text}`, plan: true });
    else put(`On my list: ${parts.text}`);
  }
  for (const { parts } of thingsOf(mine, 'dread')) {
    if (parts.text && parts.how && !parts.apart) put(`A worry of mine: ${ended(parts.text)} How it was: ${parts.how}${parts.line ? `. ${parts.line}` : ''}`, parts.day);
  }
  for (const { parts } of thingsOf(mine, 'story')) if (parts.name && !parts.apart) put(`A story I tell: ${parts.name}`);
  const chapters = new Map<string, { name?: string; text?: string }>();
  for (const [rest, words] of saidUnder(mine, 'chapter:')) {
    const [from, part] = [rest.slice(0, rest.lastIndexOf(':')), rest.slice(rest.lastIndexOf(':') + 1)];
    if (part === 'name' || part === 'text') chapters.set(from, { ...chapters.get(from), [part]: words });
  }
  for (const [from, { name, text }] of chapters) put([name ? `My chapter “${name}”` : 'About this chapter of mine', text].filter(Boolean).join(': '), from);
  for (const [, words] of saidUnder(mine, 'self:')) put(`My note for a hard day: ${words}`);
  return out;
}

/** Whether Ask has a word of mine to answer from, with no photo, chat or note in: a line about a day, an answer, a wish. */
export const wroteAnything = (mine: Mine, today: string): boolean => ['day:', 'about:', 'answer:'].some((start) => saidUnder(mine, start).length > 0) || onMyPages(mine, today).length > 0;

/**
 * My own words as lines Ask reads, each kept exactly as I typed it:
 * - a line about a day (`day:<day>`), of the kind "my line", dated that day;
 * - an answer to one of the app's questions (`answer:<id>`), of the kind "my answer", with the question's words before
 *   mine ("Where did I grow up? Brno"; in Russian, its Russian words: "Город детства: Томск"), dated by what the question is about (its home's first year), else by the day I
 *   answered it, else today. An answer that became a note, or one about who someone is (the next kind), isn't there
 *   twice;
 * - a line about me (`about:<slot>`), of the kind "my words", as I typed it;
 * - when I watched or read something no file has a date for (`when:<kind>:<title>`), as the line a file would have made:
 *   "Watched Friends", dated the year, month or day I said, with my words about it;
 * - who someone is to me (`person:<name>:is`), of the kind "my words": "Who Grandpa is to me: my grandfather", or "was"
 *   for someone I said has died, dated by our first message, else today.
 * The same list comes back while these words stay the same, so marking a time or a person doesn't make Ask read my
 * life again (withOwn).
 */
export function ownRecords(
  mine: Mine,
  a: AskLife,
  firstDay: (name: string) => string | undefined,
  today: string,
  files?: Pick<FileLife, 'undatedShows' | 'undatedBooks'>,
): Entry[] {
  const out: Entry[] = [];
  for (const [, words] of saidUnder(mine, 'about:')) out.push({ day: today, kind: OWN_KINDS.who, text: words, timeless: true });
  out.push(...onMyPages(mine, today));
  for (const name of remembered(mine)) if (!firstDay(name)) out.push({ day: today, kind: OWN_KINDS.who, text: goneLine({ name, group: true }, goneWhen(mine, name)), timeless: true });
  for (const { item, when } of files ? saidItems(files, mine) : []) {
    const title = item.kind === 'show' ? `Watched ${item.title}` : item.detail ? `${item.title} by ${item.detail}` : item.title;
    const about = [when.until ? `, ${whenSaid(when)}` : '', when.line ? `: ${when.line}` : ''].join('');
    out.push({ day: when.from, kind: item.kind === 'show' ? 'watched' : 'book read', text: `${title}${about}` });
  }
  for (const [day, words] of saidUnder(mine, 'day:')) if (DAY.test(day)) out.push({ day, kind: OWN_KINDS.day, text: words });
  for (const [id, words] of saidUnder(mine, 'answer:')) {
    if (id.startsWith('person:')) continue;
    const question = questionById(id, a, mine);
    if (!question) continue;
    // an answer that became a note of mine is there as that note (questions.ts: landing): a year's, a trip's, and a
    // fixed question's when I gave its year ("Brno, 1990" is the note "Born in Brno" in 1990)
    if (question.kind === 'year' || question.kind === 'trip' || (question.noteAs && /, \d{4}$/.test(words))) continue;
    const answered = mine[askKey.on(id)]?.trim();
    const day = question.year ?? question.trip?.start ?? question.from ?? (answered && DAY.test(answered) ? answered : null);
    const ru = isCyrillic(words) ? ASKED_RU.get(id) : undefined;
    out.push({ day: day ?? today, kind: OWN_KINDS.answer, text: `${ru ?? question.words} ${words}`, ...(day ? {} : { timeless: true }) });
  }
  for (const [rest, words] of saidUnder(mine, 'person:')) {
    if (rest.endsWith(':phone') && !marked(mine, mineKey.personGone(rest.slice(0, -':phone'.length)))) {
      out.push({ day: today, kind: OWN_KINDS.who, text: `The phone number of ${rest.slice(0, -':phone'.length)}: ${words}`, timeless: true });
      continue;
    }
    if (!rest.endsWith(':is')) continue;
    const name = rest.slice(0, -':is'.length);
    const was = marked(mine, mineKey.personGone(name)) ? 'was' : 'is';
    const first = firstDay(name);
    out.push({ day: first ?? today, kind: OWN_KINDS.who, text: `Who ${name} ${was} to me: ${words}`, ...(first ? {} : { timeless: true }) });
  }
  out.sort((x, y) => (x.day < y.day ? -1 : x.day > y.day ? 1 : 0));
  const key = JSON.stringify(out);
  if (key === last.key) return last.out;
  last = { key, out };
  return out;
}

const MERGED = new WeakMap<Entry[], { own: Entry[]; all: Entry[] }>();

/** The lines of my life with my own words among them, by day; the lines themselves, not copies. Kept per list, so the
 * word index Ask builds for a list of lines is built again only when my own words change. */
export function withOwn(found: Entry[], own: Entry[]): Entry[] {
  if (!own.length) return found;
  const had = MERGED.get(found);
  if (had && had.own === own) return had.all;
  const all: Entry[] = [];
  let i = 0;
  for (const entry of found) {
    while (i < own.length && own[i].day < entry.day) all.push(own[i++]);
    all.push(entry);
  }
  while (i < own.length) all.push(own[i++]);
  MERGED.set(found, { own, all });
  sameChats(found, all);
  return all;
}
