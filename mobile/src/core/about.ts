// About me, in my words: the few short lines under my name on Me ("I live in Berlin.", "My people: Anna, Leo and
// Grandpa."). Each line is drafted from my life, or written by me. A drafted line says where it came from and is only a
// draft: once I keep or correct it, it is mine (mineKey.about) and the app never rewrites it. A line the data can't
// support is not drafted at all: nothing is guessed to fill the space. I can hide a line for good, and add lines of my
// own that no data has. Also here: whether I said when I was born, so Me doesn't say my life began with my first
// export, and today's date in words for the hard-day page.
//
// Phone only: it reads what I typed on the phone (core/mine.ts), so there is no Python twin.
//
// Nothing here reads every line of a life: homes are a map by month, people are counted from the last twelve months'
// talk, jobs from LinkedIn's few lines, and what matters from the sentences How I think already found (ownWords).

import { dayNumber, joined, MONTH_NAMES, pad, when } from './dates.ts';
import type { Life, Note } from './life.ts';
import { inCare } from './chapters.ts';
import { marked, mineKey, said, type Mine } from './mine.ts';
import { outOfTouch } from './people.ts';
import { mayMention } from './thisday.ts';
import type { FileLife } from './readers.ts';

/** The lines the app can draft, in the order they show. */
export const SLOTS = ['home', 'people', 'work', 'matters'] as const;
export type Slot = (typeof SLOTS)[number];

/** At most this many lines about me: a few short lines, not a profile. */
export const MOST_LINES = 6;

/** A line I hid for good: "yes". A key of Me's own, not one of mine.ts's (the lead may add it there as `aboutHidden`). */
export const hiddenKey = (slot: string) => `about-hidden:${slot}`;

/** A line of my own that no data has gets a slot of its own: "own-<id>". */
export const ownSlot = (id: string) => `own-${id}`;
const OWN = 'about:own-';

/** A drafted line: the words, and where they came from ("from my homes"). `people` are the names the people line is
 * made of (as the life keeps them), for the hard-day page. */
export type Draft = { text: string; source: string; people?: string[] };
export type Drafts = Partial<Record<Slot, Draft>>;

/** A line as Me shows it. `source` is null for a line I wrote: it's mine, shown without one. */
export type AboutLine = { slot: string; text: string; source: string | null; mine: boolean };

/** What the drafting reads: all of it is small (a map by month, a list of people, a few lines). */
export type AboutInput = {
  life: Pick<Life, 'homes' | 'months' | 'people'> | null;
  work: FileLife['work'] | null;
  /** sentences of my own that How I think found, each with its day (readOwnWords) */
  ownWords: OwnWord[];
  mine: Mine;
  today: string;
  /** for the hard-day page: someone I said has died isn't named there, though they stay one of my people on Me */
  hardDay?: boolean;
};

// ---------- my own sentences, with their days ----------

/** A sentence of my own and the day I wrote it ("2021-03-04", or a month or a year when that is all the source has). */
export type OwnWord = { day: string; text: string };

/**
 * How a sentence is kept in LifeContext's ownWords (a list of strings, the lead's shape): its day, a tab, the words. The
 * day goes with the sentence so a sentence from a time I marked to handle with care can be left out wherever it would
 * show by itself (Me's How I think row, Something good, "What matters to me").
 */
export const keptOwnWord = ({ day, text }: OwnWord) => `${day}\t${text}`;

/**
 * The kept sentences, read back. A sentence kept without its day (from before days were kept) is left out: whether it
 * comes from a time in care can't be told, and it comes back with its day the next time How I think reads my words.
 */
export function readOwnWords(lines: string[]): OwnWord[] {
  const out: OwnWord[] = [];
  for (const line of lines) {
    const found = /^(\d{4}(?:-\d{2}(?:-\d{2})?)?)\t(.+)$/s.exec(line);
    if (found && found[2].trim()) out.push({ day: found[1], text: found[2].trim() });
  }
  return out;
}

/** My sentences that may show by themselves: none from a year or month I marked to handle with care, and none that
 * names someone I keep out of Today (Today's own rule, thisday.mayMention: out of it in any words, mine too). */
export const ownWordsShown = (words: OwnWord[], mine: Mine): OwnWord[] =>
  words.filter((word) => !inCare(mine, word.day) && mayMention(mine, word.text));

// ---------- names ----------

/** People by the first word of their name, as I'd say it ("Leo Hart" → "Leo"), unless two of them share it: those keep
 * the whole name. "Grandpa" stays "Grandpa". */
export function firstNames(names: string[]): Map<string, string> {
  const first = (name: string) => name.replace(/ \(group\)$/, '').trim().split(/\s+/)[0] ?? name;
  const seen = new Map<string, number>();
  for (const name of names) seen.set(first(name).toLocaleLowerCase(), (seen.get(first(name).toLocaleLowerCase()) ?? 0) + 1);
  return new Map(names.map((name) => [name, (seen.get(first(name).toLocaleLowerCase()) ?? 0) > 1 ? name : first(name)]));
}

/** A person's first name alone, for "Grandpa wrote" and "Open Leo's page". */
export const firstName = (name: string) => firstNames([name]).get(name) ?? name;

// ---------- the drafts ----------

/** "2025-08" → the months back to "2024-09": the last twelve months, ending with `end`. */
function lastTwelve(end: string): string[] {
  let y = Number(end.slice(0, 4));
  let m = Number(end.slice(5, 7));
  const out: string[] = [];
  for (let i = 0; i < 12; i++) {
    out.push(`${y}-${pad(m)}`);
    m -= 1;
    if (!m) [y, m] = [y - 1, 12];
  }
  return out;
}

/** The latest month a map has, not after this month: where my data ends. */
function latest(keys: Iterable<string>, today: string): string | null {
  let last: string | null = null;
  const now = today.slice(0, 7);
  for (const key of keys) if (key <= now && (!last || key > last)) last = key;
  return last;
}

/** "I live in Berlin.", from where home was in the latest month my data has. When that month is more than a year ago,
 * the source says so ("from my homes, as of Aug 2025"): it is what my data knew, not what is true today. */
export function homeLine(homes: Map<string, string>, today: string): Draft | null {
  const month = latest(homes.keys(), today);
  if (!month) return null;
  const place = homes.get(month) as string;
  const old = dayNumber(`${today.slice(0, 7)}-01`) - dayNumber(`${month}-01`) > 366;
  return { text: `I live in ${place}.`, source: old ? `from my homes, as of ${when(month)}` : 'from my homes' };
}

/** Whether I said someone has died or keep them out of Today: never one of my people on the hard-day page, even when I
 * chose them before I set the mark. That page comes to me by itself on a bad day; the About line on Me is where I look. */
const keptOut = (mine: Mine, name: string) => outOfTouch(mine, name);

/** The people I chose as mine (mineKey.personClose), in the order I chose them. Read from my own words only, which are
 * few: never from the data. */
export function chosenPeople(mine: Mine): string[] {
  const out: string[] = [];
  for (const key of Object.keys(mine)) {
    const found = /^person:(.*):close$/.exec(key);
    if (found && said(mine, key)) out.push(found[1]);
  }
  return out;
}

/** How many people the drafted line names, and how many messages a person needs in the year to be one of them. */
const PEOPLE = 3;
const ENOUGH = 10;

/**
 * "My people: Anna, Leo and Grandpa." The ones I chose (mineKey.personClose) when I chose any; else the few I wrote with
 * most in the last twelve months of my data, by first name as I'd say it, leaving out group chats. Someone with only a
 * few messages that year isn't drafted as one of my people. Someone I keep out of Today is still one of my people here
 * (Dec 21, 2026: the mark means only that the app won't bring them up by itself), and so is someone I said has died.
 * For the hard-day page (`hardDay`) both are left out, by that page's own rule: it comes to me by itself.
 */
export function peopleLine(life: Pick<Life, 'months' | 'people'>, mine: Mine, today: string, hardDay = false): Draft | null {
  const keptOut = (m: Mine, name: string) => hardDay && outOfTouch(m, name);
  const picked = chosenPeople(mine);
  if (picked.length) {
    // once I chose, the line is only ever the ones I chose: never names from my chats in their place
    const chosen = picked.filter((name) => !keptOut(mine, name));
    if (!chosen.length) return null;
    const names = firstNames(chosen);
    return { text: `My people: ${joined(chosen.map((name) => names.get(name) as string))}.`, source: 'from the people I chose', people: chosen };
  }
  const end = latest(life.months.keys(), today);
  if (!end) return null;
  const talk = new Map<string, number>();
  for (const month of lastTwelve(end)) {
    for (const [name, n] of life.months.get(month)?.talk ?? []) talk.set(name, (talk.get(name) ?? 0) + n);
  }
  const top = [...talk]
    .filter(([name, n]) => n >= ENOUGH && !name.endsWith(' (group)') && !keptOut(mine, name))
    .sort((a, b) => b[1] - a[1])
    .slice(0, PEOPLE)
    .map(([name]) => name);
  if (!top.length) return null;
  const names = firstNames(top);
  return { text: `My people: ${joined(top.map((name) => names.get(name) as string))}.`, source: 'from my chats', people: top };
}

/** "Senior Designer" → "a senior designer", "UX Designer" → "a UX designer", "Engineer" → "an engineer". */
function role(title: string): string {
  const words = title.trim().split(/\s+/).map((word) => (word.length > 1 && word === word.toUpperCase() ? word : word.toLocaleLowerCase()));
  const job = words.join(' ');
  // an acronym is said by its letters: "an SEO lead", "a UX designer"
  const acronym = words[0].length > 1 && words[0] === words[0].toUpperCase();
  const an = acronym ? /^[AEFHILMNORSX]/.test(job) : /^[aeiou]/i.test(job) && !/^(uni|eu|one)/i.test(job);
  return `${an ? 'an' : 'a'} ${job}`;
}

/**
 * "I work at Lumen Studio as a senior designer.", from my newest job on LinkedIn, if I haven't left it since. When the
 * newest line says I left, nothing is drafted: what I do now isn't in my data.
 */
export function workLine(work: FileLife['work'] | null): Draft | null {
  if (!work?.size) return null;
  const lines = [...work.values()].flat().sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const left = new Set<string>();
  for (let i = lines.length - 1; i >= 0; i--) {
    const [, text] = lines[i];
    if (text.startsWith('Left ')) {
      left.add(text.slice(5));
      continue;
    }
    const found = /^Started (?:as (.+) )?at (.+)$/.exec(text);
    if (!found) continue;
    const [, title, company] = found;
    if (left.has(company)) return null; // the newest job was left: what I do now isn't known
    return { text: title ? `I work at ${company} as ${role(title)}.` : `I work at ${company}.`, source: 'from LinkedIn' };
  }
  return null;
}

/** A sentence where I say plainly what I want, love or believe, in English or Russian: "I want to make things, not just
 * sell them." Not "We wanted a home..." (the past, and not only mine). */
const SAYS_WHAT_MATTERS =
  /^(?:i\s+(?:really\s+|still\s+|just\s+)?(?:want|need|love|believe|care about|value|hope)\b|what matters|(?:для меня )?важно|я\s+(?:очень\s+|правда\s+)?(?:хочу|люблю|верю|ценю|надеюсь))/iu;

export const saysWhatMatters = (sentence: string) => SAYS_WHAT_MATTERS.test(sentence.trim());

/** How far back a sentence of mine may be and still speak for me now, counted from the newest sentence I have (her choice, Dec 21, 2026: one year). */
export const RECENT_YEARS = 1;

/**
 * My sentences from the last few years of what I wrote, newest first. A line from fifteen years ago may no longer be
 * true of me, so it never stands by itself on Me as who I am now (her words, Dec 21, 2026, about a quote on Me from an
 * old Twitter post: "Of course it doesn't matter anymore"). How I think still has every sentence, with its date.
 */
export function recentWords(words: OwnWord[], years = RECENT_YEARS): OwnWord[] {
  if (!words.length) return [];
  const newest = words.reduce((a, b) => (b.day > a ? b.day : a), words[0].day);
  const from = `${Number(newest.slice(0, 4)) - years}${newest.slice(4)}`;
  return words.filter((word) => word.day >= from).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
}

/** "What matters to me: I want to make things, not just sell them.", from my newest recent sentence that says it, with
 * the year I wrote it in its source, so I can see how old it is. */
export function mattersLine(ownWords: OwnWord[]): Draft | null {
  const found = recentWords(ownWords).find((word) => saysWhatMatters(word.text));
  if (!found) return null;
  const text = found.text.trim();
  return { text: `What matters to me: ${/[.!?…]$/.test(text) ? text : `${text}.`}`, source: `from my own words, ${found.day.slice(0, 4)}` };
}

/** Every line the app can draft for this life. A slot the data can't support has no draft. */
export function draftAbout({ life, work, ownWords, mine, today, hardDay }: AboutInput): Drafts {
  const drafts: Drafts = {};
  const home = life ? homeLine(life.homes, today) : null;
  if (home) drafts.home = home;
  const people = life ? peopleLine(life, mine, today, hardDay) : null;
  if (people) drafts.people = people;
  const job = workLine(work);
  if (job) drafts.work = job;
  const matters = mattersLine(ownWordsShown(ownWords, mine));
  if (matters) drafts.matters = matters;
  return drafts;
}

// ---------- the lines ----------

/** The lines I added that no data has, in the order I added them, as [slot, words]. */
function ownLines(mine: Mine): [string, string][] {
  const out: [string, string][] = [];
  for (const key of Object.keys(mine)) {
    if (!key.startsWith(OWN)) continue;
    const words = said(mine, key);
    if (words) out.push([key.slice('about:'.length), words]);
  }
  return out;
}

/**
 * The lines Me shows, in a steady order: where I live, my people, what I do, what matters, then the lines I added. My
 * own words stand instead of a draft and have no source. A line I hid doesn't show. At most MOST_LINES.
 */
export function aboutLines(drafts: Drafts, mine: Mine): AboutLine[] {
  const lines: AboutLine[] = [];
  for (const slot of SLOTS) {
    if (marked(mine, hiddenKey(slot))) continue;
    const words = said(mine, mineKey.about(slot));
    if (words) lines.push({ slot, text: words, source: null, mine: true });
    else if (drafts[slot]) lines.push({ slot, text: (drafts[slot] as Draft).text, source: (drafts[slot] as Draft).source, mine: false });
  }
  for (const [slot, words] of ownLines(mine)) lines.push({ slot, text: words, source: null, mine: true });
  return lines.slice(0, MOST_LINES);
}

/** The same lines with mine first, for the hard-day page: what I said myself is what I trust most. */
export const mineFirst = (lines: AboutLine[]) => [...lines.filter((line) => line.mine), ...lines.filter((line) => !line.mine)];

/** The first line the app can't draft and I haven't written or hidden: where "Tell it who I am" starts. A new line of my
 * own when every slot is taken. */
export function firstEmpty(drafts: Drafts, mine: Mine): string | null {
  return SLOTS.find((slot) => !drafts[slot] && !said(mine, mineKey.about(slot)) && !marked(mine, hiddenKey(slot))) ?? null;
}

/** The lines I hid, to bring back. */
export const hiddenSlots = (mine: Mine): Slot[] => SLOTS.filter((slot) => marked(mine, hiddenKey(slot)));

/** Whether I can add another line of my own. */
export const canAdd = (lines: AboutLine[]) => lines.length < MOST_LINES;

/** What the field for a line asks for when there's no draft to start from. */
export const ASKS: Record<Slot, { title: string; placeholder: string }> = {
  home: { title: 'Where I live', placeholder: 'Like: I live in Berlin, near the park.' },
  people: { title: 'My people', placeholder: 'Like: My people: Leo, Anna and Grandpa.' },
  work: { title: 'What I do', placeholder: "Like: I'm a designer." },
  matters: { title: 'What matters to me', placeholder: 'Like: I want to make things, not just sell them.' },
};

/** Whether a slot is one the app can draft (and so can be hidden), not a line of my own. */
export const isSlot = (slot: string): slot is Slot => (SLOTS as readonly string[]).includes(slot);

// ---------- when I was born ----------

/** A note that says I was born, and only I: its title starts with it ("I was born in Brno", "Born in Brno", "Я родилась
 * в Брно"). "My brother was born", "Our daughter was born" and «у меня родилась дочь» are someone else's birth. */
const BORN = /^\s*(?:i was born\b|born\b|я родил(?:ась|ся)(?![\p{L}]))/iu;

/**
 * The one reader of the year I was born, for every screen (Me's line under my name, and the question card's, which
 * should import this one: core/questions.ts). When I said it: my answer to "Where was I born?" (mineKey.answer('born'))
 * with a year in it, else
 * the note of my own whose title says I was born: a year in its title, else the year it is dated. What the note goes
 * on to say below its title is not read: "We moved away in 2001" is not when I was born.
 * Of several such notes the earliest year wins. Null when I never said: never guessed, and never from a note about
 * someone else being born.
 */
export function bornYear(mine: Mine, notes: Pick<Note, 'date' | 'title' | 'note'>[]): string | null {
  const answer = said(mine, mineKey.answer('born'));
  const inWords = (text: string) => /(?<!\d)(1[89]\d\d|20\d\d)(?!\d)/.exec(text)?.[1] ?? null;
  if (answer) {
    // the question's year field is kept after my words ("Brno, where Mom grew up after 1975, 1990": questions.ts
    // landing): that year is the one; without it, the first year in my words
    const field = /,\s*(1[89]\d\d|20\d\d)$/.exec(answer)?.[1];
    if (field ?? inWords(answer)) return field ?? inWords(answer);
  }
  let found: string | null = null;
  for (const note of notes) {
    if (!BORN.test(note.title)) continue;
    // a year in the title is when it happened ("I was born in 1988", written later); else the day the note is dated
    const year = inWords(note.title) ?? (/^\d{4}/.test(note.date) ? note.date.slice(0, 4) : null);
    if (year && (!found || year < found)) found = year;
  }
  return found;
}

/** The notes from my files as notes, for bornYear: they are few, kept by month. */
export function fileNotes(files: Pick<FileLife, 'notes'>): Pick<Note, 'date' | 'title' | 'note'>[] {
  const out: Pick<Note, 'date' | 'title' | 'note'>[] = [];
  for (const items of files.notes.values()) for (const [date, title, note] of items) out.push({ date, title, note });
  return out;
}

/**
 * The line under my name. "My digital self, since 2019" reads as if my life began with my first export, so when I said
 * I was born before my data starts, it says both: "Born in 1990. My data starts in 2019." Without a birth year it stays
 * as it was; without data, "My digital self".
 */
export function sinceWords(firstYear: string | null, born: string | null): string {
  if (born && firstYear && born < firstYear) return `Born in ${born}. My data starts in ${firstYear}.`;
  if (born) return `Born in ${born}. My digital self.`;
  return firstYear ? `My digital self, since ${firstYear}` : 'My digital self';
}

// ---------- today ----------

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Sunday, December 13, 2026". */
export function dayInWords(day: string): string {
  const weekday = WEEKDAYS[(((dayNumber(day) + 4) % 7) + 7) % 7]; // Jan 1, 1970 was a Thursday
  return `${weekday}, ${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}, ${day.slice(0, 4)}`;
}

// ---------- my people, for the hard-day page ----------

export type MyPerson = { name: string; shown: string; is: string | null };

/**
 * My people for a hard day, each with what they are to me when I wrote it (mineKey.personIs): the ones I chose, or, when
 * I chose no one, the people the About line drafted; then anyone else I wrote who they are. Saying who one person is never
 * takes the others off this page. Never someone I said has died or should be kept quiet: a hard day is not when to meet
 * that by surprise. At most six.
 */
export function hardDayPeople(mine: Mine, drafted: string[] = []): MyPerson[] {
  const names: string[] = [];
  const add = (name: string) => {
    if (!names.includes(name) && !keptOut(mine, name)) names.push(name);
  };
  const chosen = chosenPeople(mine);
  for (const name of chosen.length ? chosen : drafted) add(name);
  for (const key of Object.keys(mine)) {
    const found = /^person:(.*):is$/.exec(key);
    if (found && said(mine, key)) add(found[1]);
  }
  const list = names.slice(0, 6);
  const shown = firstNames(list);
  return list.map((name) => ({ name, shown: shown.get(name) as string, is: said(mine, mineKey.personIs(name)) }));
}

// ---------- typing that is never lost ----------

/** Words I'm typing, by what they're for ("about:home", "self:new"), kept until I save or clear them. */
export type Typing = Record<string, string>;

/** The typing after one field changes: kept when it has words and differs from what is saved, else dropped. */
export function withTyping(typing: Typing, key: string, words: string, saved = ''): Typing {
  const { [key]: _, ...rest } = typing;
  return words.trim() && words.trim() !== saved.trim() ? { ...rest, [key]: words } : rest;
}

/** What I was typing for a field, if anything: looked up safely, as a key may be any words. */
export const typed = (typing: Typing, key: string): string | null => (Object.hasOwn(typing, key) ? typing[key] : null);
