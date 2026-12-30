// About me, in my words: the few short lines under my name on Me ("I live in Berlin.", "My people: Anna, Leo and
// Grandpa."). Each line is drafted from my life, or written by me. A drafted line says where it came from and is only a
// draft: once I write it in my words it is mine (mineKey.about) and the app never rewrites it. A yes is a yes to what it
// says now: when my homes, my people or my job change, the line changes with them and asks again. A line the data can't
// support is not drafted at all: nothing is guessed to fill the space. I can hide a line for good, and add lines of my
// own that no data has. Also here: whether I said when I was born, so Me doesn't say my life began with my first
// export, and today's date in words for the hard-day page.
//
// Phone only: it reads what I typed on the phone (core/mine.ts), so there is no Python twin.
//
// Nothing here reads every line of a life: homes are a map by month, people are counted from the last twelve months'
// talk, and jobs from LinkedIn's few lines. "What matters to me" is never drafted here: How I think offers the line, and
// it is on Me only when I add it (mattersOffer). What the hard-day page shows is in core/hardday.ts.

import { dayNumber, joined, MONTH_NAMES, monthTitle, pad, when } from './dates.ts';
import { homeRuns, type Life, type Note } from './life.ts';
import { inCare } from './chapters.ts';
import { hurts } from './gentle.ts';
import { secret } from './secret.ts';
import { isEx } from './kin.ts';
import { markOf } from './markof.ts';
import { marked, mineKey, said, saidUnder, withMine, type Mine } from './mine.ts';
import { firstOf } from './names.ts';
import { homeNews, jobNews, type HomeNews, type JobNews, type Wrote } from './newnews.ts';
import { lostBy } from './over.ts';
import { isOff, nobody } from './people.ts';
import { nearHome } from './places.ts';
import { mayMention } from './thisday.ts';
import type { FileLife } from './readers.ts';

/** The lines the app can draft, in the order they show. */
export const SLOTS = ['home', 'people', 'work', 'matters'] as const;
export type Slot = (typeof SLOTS)[number];

/** At most this many lines about me: a few short lines, not a profile. */
export const MOST_LINES = 6;

/** A line I hid for good: "yes". A key of Me's own, not one of mine.ts's (the lead may add it there as `aboutHidden`). */
export const hiddenKey = (slot: string) => `about-hidden:${slot}`;

/** The line I said yes to, as it stood ("I live in Berlin."). */
export const yesKey = (slot: string) => `about-yes:${slot}`;

/** A line of my own that no data has gets a slot of its own: "own-<id>". */
export const ownSlot = (id: string) => `own-${id}`;
const OWN = 'about:own-';

/** A drafted line: the words, and where they came from ("from my homes"). `then` is the same thing said with its time
 * ("In August 2025 I lived in Berlin."), when what my data knew isn't from now: a page that shows no source says that.
 * `mine` is the line as I'd say it myself, when the draft says who claims it ("LinkedIn says I work at ..."): what I keep.
 * `people` are the names the people line is made of, as the life keeps them (People and the person page read them). */
export type Draft = { text: string; source: string; then?: string; mine?: string; people?: string[] };
/** A draft as I'd say it myself. */
export const inMyVoice = (draft: Draft): string => draft.mine ?? draft.text;
/** Whether I said yes to what this draft says now. */
export const agreed = (mine: Mine, slot: string, draft: Draft | undefined): boolean => !!draft && said(mine, yesKey(slot)) === inMyVoice(draft);
export type Drafts = Partial<Record<Slot, Draft>>;

/** A line as Me shows it. `source` is null for a line I wrote: it's mine, shown without one. */
export type AboutLine = { slot: string; text: string; source: string | null; mine: boolean };

/** What the drafting reads: all of it is small (a map by month, a list of people, a few lines). */
export type AboutInput = {
  life: (Pick<Life, 'homes' | 'months' | 'people'> & Partial<Pick<Life, 'countryOf' | 'whereIs' | 'homeLeft'>>) | null;
  work: FileLife['work'] | null;
  /** what was read of each source (readers.ts), for whether the jobs came from LinkedIn */
  read?: FileLife['read'];
  /** what I wrote myself, with its day: my notes and my diary */
  wrote?: Wrote[];
  mine: Mine;
  today: string;
};

// ---------- my own sentences, with their days ----------

/** A sentence of my own and the day I wrote it ("2021-03-04", or a month or a year when that is all the source has). */
export type OwnWord = { day: string; text: string };

/**
 * How a sentence is kept in LifeContext's ownWords (a list of strings, the lead's shape): its day, a tab, the words. The
 * day goes with the sentence so a sentence from a time I marked to handle with care can be left out wherever it would
 * show by itself (Something good, the line How I think offers for Me).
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
  words.filter((word) => !inCare(mine, word.day) && mayMention(mine, word.text) && !secret(word.text));

// ---------- names ----------

/** People by their first name, as I'd say it ("Leo Hart" → "Leo"), unless two of them share it: those keep
 * the whole name. "Grandpa" stays "Grandpa". */
export function firstNames(names: string[]): Map<string, string> {
  // a group chat keeps its whole name: "Book club", never "Book"
  const first = (name: string) => (name.endsWith(' (group)') ? name.slice(0, -' (group)'.length) : firstOf(name));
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

/** The month before this one: "2026-12-22" → "2026-11". */
function lastMonth(today: string): string {
  const [y, m] = [Number(today.slice(0, 4)), Number(today.slice(5, 7))];
  return m === 1 ? `${y - 1}-12` : `${y}-${pad(m - 1)}`;
}

/** "I live in Berlin.", from where home was in the latest month my data has. When that is neither this month nor the
 * one before, the source says so ("from my homes, as of Aug 2025") and `then` says it with its time: it is what my data
 * knew, not what is true today. After a home I said I left (`left`, its last month) there is no line: where I live now is for me to write. */
export function homeLine(homes: Map<string, string>, today: string, left?: string): Draft | null {
  const month = latest(homes.keys(), today);
  if (!month || (month === left && left < today.slice(0, 7))) return null;
  const place = homes.get(month) as string;
  const text = `I live in ${place}.`;
  if (month >= lastMonth(today)) return { text, source: 'from my homes' };
  // "In November I lived in Berlin" sounds as if I had moved away since: it is said only of a home my data last saw over a year ago
  const then = month >= `${Number(today.slice(0, 4)) - 1}${today.slice(4, 7)}` ? `I live in ${place}, as of ${monthTitle(month)}.` : `In ${monthTitle(month)} I lived in ${place}.`;
  return { text, source: `from my homes, as of ${when(month)}`, then };
}

// ---------- my people: one list for Me, the hard day and People ----------

/** I took this person off my people, so the app never offers them again: "yes". A key of my own, not one of mine.ts's
 * (the lead may move it there as `personNotClose`). */
export const notCloseKey = mineKey.personNotClose;

/** The people I chose as mine (mineKey.personClose), in the order I chose them. Read from my own words only, which are
 * few: never from the data. */
export function chosenPeople(mine: Mine): string[] {
  const out: string[] = [];
  for (const key of Object.keys(mine)) {
    const found = /^person:(.*):close$/.exec(key);
    if (found && said(mine, key) && !isOff(mine, found[1])) out.push(found[1]);
  }
  return out;
}

/** How many people the app fills my list up to, and how many messages a person needs in the year to be one of them. */
const PEOPLE = 3;
const ENOUGH = 10;

/** How old my newest chat may be and still say who I am close to now. */
const CHAT_YEARS = 3;

/** The last month with a chat in it, or null when there is none, or none new enough to say who I am close to. */
function chatsEnd(life: Pick<Life, 'months'>, today: string): string | null {
  const now = today.slice(0, 7);
  let end: string | null = null;
  for (const [month, view] of life.months) if (month <= now && view.talk.length && (!end || month > end)) end = month;
  return end && Number(end.slice(0, 4)) >= Number(now.slice(0, 4)) - CHAT_YEARS ? end : null;
}

/** The few I wrote with most in the twelve months that end with `end`, never a group chat or a shop's address, the most first.
 * `but` leaves someone out, and the next one takes the place. */
function closest(life: Pick<Life, 'months'>, mine: Mine, end: string, but: (name: string) => boolean = () => false): string[] {
  const talk = new Map<string, number>();
  for (const month of lastTwelve(end)) {
    for (const [name, n] of life.months.get(month)?.talk ?? []) talk.set(name, (talk.get(name) ?? 0) + n);
  }
  return [...talk]
    .filter(([name, n]) => n >= ENOUGH && !name.endsWith(' (group)') && !nobody(mine, name) && !but(name))
    .sort((a, b) => b[1] - a[1])
    .slice(0, PEOPLE)
    .map(([name]) => name);
}

/** One of my people: the name as my life keeps it, the name to say, who they are to me in my words, whether I chose
 * them (else the app did, from my chats), and whether I said they have died. */
export type MyPerson = { name: string; shown: string; is: string | null; chosen: boolean; gone: boolean };

/**
 * My people, the one list Me, the hard day and People show. The ones I chose come first, in the order I chose them;
 * while they are fewer than three, the ones I wrote with most in the last twelve months of my chats fill the list up to
 * three. Someone I took off stays off (notCloseKey). Someone who has died keeps their place and is marked `gone`: each
 * screen says it gently. They stay too when newer chats come in, or more people are added, that would count them out:
 * whoever was among the closest in the last year we wrote is still one of my people, until I take them off. Someone I
 * keep out of Today is one of my people as well (Dec 21, 2026: that mark means only that the app won't bring them up).
 *
 * Whoever a line of mine says I lost ("Grandpa died" in my notes, over.ts) isn't filled in, and nothing is said about it. Someone
 * I chose who has died by such a line is left out too, except with `rows`: the rows on People, where I put them and take them
 * off. Whom I chose and parted from stays, as an ex does.
 */
export function myPeopleList(life: Pick<Life, 'months' | 'people'> | null, mine: Mine, today: string, rows = false): MyPerson[] {
  const names = chosenPeople(mine);
  const chosen = new Set(names);
  const add = (name: string) => {
    if (!names.includes(name) && !marked(mine, notCloseKey(name)) && !isOff(mine, name)) names.push(name);
  };
  const end = life ? chatsEnd(life, today) : null;
  // someone I call my ex isn't guessed to be mine: only I can put them here
  if (life && end) for (const name of closest(life, mine, end, (name) => lostBy(mine, name) !== null || isOff(mine, name))) if (names.length < PEOPLE && !isEx(said(mine, mineKey.personIs(name)) ?? '')) add(name);
  const gone = new Set(saidUnder(mine, 'person:').flatMap(([id]) => (id.endsWith(':gone') ? [id.slice(0, -':gone'.length)] : [])));
  if (life && gone.size) {
    for (const person of life.people) if (gone.has(person.name) && !person.group && person.last && closest(life, mine, person.last.slice(0, 7)).includes(person.name)) add(person.name);
  }
  const kept = rows ? names : names.filter((name) => gone.has(name) || lostBy(mine, name) !== 'died');
  const shown = firstNames(kept);
  return kept.map((name) => ({
    name,
    shown: shown.get(name) as string,
    is: said(mine, mineKey.personIs(name)),
    chosen: chosen.has(name),
    gone: gone.has(name),
  }));
}

/** What to write to my words (setMine, one by one) for a change to my people. */
export type Writes = [key: string, words: string | null][];

/**
 * What to write when I add someone to my people. Adding one person never takes another off: whoever the app had filled
 * in and would now fall out of the list is kept as mine too, since I was looking at them when I added this one.
 */
export function addToMyPeople(life: Pick<Life, 'months' | 'people'> | null, mine: Mine, today: string, name: string): Writes {
  const writes: Writes = [
    [mineKey.personClose(name), 'yes'],
    [notCloseKey(name), null],
  ];
  const before = myPeopleList(life, mine, today, true);
  // keeping one as mine can leave no room for another the app had filled in, so it looks again until nobody is lost
  for (let round = 0; round < before.length; round++) {
    const after = new Set(myPeopleList(life, withAll(mine, writes), today, true).map((person) => person.name));
    const lost = before.find((person) => !after.has(person.name));
    if (!lost) break;
    writes.push([mineKey.personClose(lost.name), 'yes']);
  }
  return writes;
}

/** What to write when I take someone off my people: they stay off, also when I write with them most. */
export const takeOffMyPeople = (name: string): Writes => [
  [mineKey.personClose(name), null],
  [notCloseKey(name), 'yes'],
];

/** My words with several changes made. */
export const withAll = (mine: Mine, writes: Writes): Mine => writes.reduce((now, [key, words]) => withMine(now, key, words), mine);

/** The source of the people line when every one of them is my own choice: nothing in it is a guess. */
export const CHOSEN = 'from the people I chose';

/**
 * "My people: Anna and Leo. I remember Grandpa.", from the one list (myPeopleList), by first name as I'd say it. Someone
 * who has died is said apart, in words that don't speak of them as if they could still be reached.
 */
export function peopleLine(life: Pick<Life, 'months' | 'people'> | null, mine: Mine, today: string): Draft | null {
  const people = myPeopleList(life, mine, today);
  if (!people.length) return null;
  const names = (some: MyPerson[]) => joined(some.map((person) => person.shown));
  const here = people.filter((person) => !person.gone);
  const gone = people.filter((person) => person.gone);
  const text = [here.length ? `My people: ${names(here)}.` : '', gone.length ? `I remember ${names(gone)}.` : ''].filter(Boolean).join(' ');
  const mineOnes = people.filter((person) => person.chosen).length;
  // chats that stop well before now say so, like a home does
  const end = life ? chatsEnd(life, today) : null;
  const old = end && end < lastMonth(today) ? `, as of ${when(end)}` : '';
  const source = mineOnes === people.length ? CHOSEN : `${mineOnes ? `${CHOSEN}, and` : 'from'} my chats${old}`;
  const rows = myPeopleList(life, mine, today, true); // on People whoever I chose has a row, to take them off again
  return { text, source, people: [...rows.filter((person) => !person.gone), ...gone].map((person) => person.name) };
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
 * "LinkedIn says I work at Lumen Studio as a senior designer.", from my newest job there, if it doesn't say I left, with
 * when it started, so I can see how old the line is. A job I never closed on LinkedIn looks like one I still have, so
 * the line is LinkedIn's until I say it is right; then it is "I work at ...". When the newest line says I left, nothing
 * is drafted: what I do now isn't in my data.
 */
export function workLine(work: FileLife['work'] | null, asOf: string | null = null, linked = true): Draft | null {
  const by = linked ? 'LinkedIn says' : 'My list of jobs says'; // another program can hand over jobs too
  const job = newestJob(work);
  if (!job || job.left) return null; // the newest job was left: what I do now isn't known
  const where = `${job.company}${job.title ? ` as ${role(job.title)}` : ''}.`;
  return {
    text: `${by} I work at ${where}`,
    source: `started in ${when(job.day.slice(0, 7))}`,
    mine: `I work at ${where}`,
    ...(asOf && job.day.slice(0, 7) <= asOf ? { then: `${by} that in ${monthTitle(asOf)} I worked at ${where}` } : {}),
  };
}

/** My newest job, and whether my data says I left it. */
function newestJob(work: FileLife['work'] | null): { day: string; title: string | undefined; company: string; left: boolean } | null {
  if (!work?.size) return null;
  const lines = [...work.values()].flat().sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const left = new Set<string>();
  for (let i = lines.length - 1; i >= 0; i--) {
    const [day, text] = lines[i];
    if (text.startsWith('Left ')) {
      left.add(text.slice(5));
      continue;
    }
    const found = /^Started (?:as (.+) )?at (.+)$/.exec(text);
    if (!found) continue;
    return { day, title: found[1], company: found[2], left: left.has(found[2]) };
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
 * the year I wrote it in its source, so I can see how old it is. Never one that speaks of something hard ("I want to
 * disappear"): that is not what matters to me. */
export function mattersLine(ownWords: OwnWord[]): Draft | null {
  const found = recentWords(ownWords).find((word) => saysWhatMatters(word.text) && !hurts(word.text));
  if (!found) return null;
  const text = found.text.trim();
  return { text: `What matters to me: ${/[.!?…]$/.test(text) ? text : `${text}.`}`, source: `from my own words, ${found.day.slice(0, 4)}` };
}

/** A mark of the line about what matters that I said no to (markof.ts), so How I think doesn't offer the same one again. */
export const notThisLineKey = 'about-not:matters';

/**
 * The line How I think may offer for Me ("What matters to me: I want to make things, not just sell them."), or null: when
 * I have such a line already, hid it, or said no to this one. It is only ever offered, never added by itself: a line
 * that appears on Me on its own moves everything under it, and a sentence I once wrote isn't who I am until I say so.
 */
export function mattersOffer(ownWords: OwnWord[], mine: Mine): Draft | null {
  if (said(mine, mineKey.about('matters')) || marked(mine, hiddenKey('matters'))) return null;
  const line = mattersLine(ownWordsShown(ownWords, mine));
  return line && markOf(line.text) !== said(mine, notThisLineKey) ? line : null;
}

/** My notes and my diary as sentences with their days, for whether I wrote about a new home or a new job. */
export const wroteOf = (notes: Pick<Note, 'date' | 'title' | 'note'>[], files: Pick<FileLife, 'notes' | 'diary'>): Wrote[] => [
  ...[...notes, ...fileNotes(files)].map(({ date, title, note }) => ({ day: date, text: note ? `${title}\n${note}` : title })),
  ...[...files.diary.values()].flat().map(([day, text]) => ({ day, text })),
];

/** How long a home or a job I wrote about counts when my data knows none to hold it against. */
const NEWS_YEARS = 2;
const agoYears = (today: string, n: number) => `${Number(today.slice(0, 4)) - n}${today.slice(4)}`;

/** The home and the job I wrote about that my photos and LinkedIn don't know yet. */
export function newsAbout({ life, work, wrote = [], today }: Pick<AboutInput, 'life' | 'work' | 'wrote' | 'today'>): { home: HomeNews | null; work: JobNews | null } {
  const past = wrote.filter(({ day }) => day && day <= today.slice(0, day.length));
  if (!past.length) return { home: null, work: null };
  const runs = life ? homeRuns(life.homes).filter(({ from }) => from <= today.slice(0, 7)) : [];
  const now = runs.at(-1);
  const isTown = (name: string) => !!life?.countryOf?.(name);
  const moved = homeNews(past, now?.from ?? agoYears(today, NEWS_YEARS), isTown);
  const job = newestJob(work);
  return {
    home: moved && now && nearHome(moved.place, now.place, { where: life?.whereIs }) ? null : moved,
    work: jobNews(past, job && !job.left ? job.company : null, job?.day.slice(0, 7) ?? agoYears(today, NEWS_YEARS)),
  };
}

/** Every line the app can draft for this life. A slot the data can't support has no draft. */
export function draftAbout({ life, work, read, wrote, mine, today }: AboutInput): Drafts {
  const drafts: Drafts = {};
  const news = newsAbout({ life, work, wrote, today });
  const from = (one: Wrote) => `from my note of ${when(one.day)}`;
  const home = news.home ? { text: `I live in ${news.home.place}.`, source: from(news.home) } : life ? homeLine(life.homes, today, life.homeLeft) : null;
  if (home) drafts.home = home;
  const people = peopleLine(life, mine, today);
  if (people) drafts.people = people;
  // what my data last knew is said with its time, like where I live
  const end = life ? latest(life.months.keys(), today) : null;
  // after "I left Lumen Studio" what I do now isn't known, until I write it
  const job = news.work ? (news.work.at ? { text: `I work at ${news.work.at}.`, source: from(news.work) } : null) : workLine(work, end && end < lastMonth(today) ? end : null, read ? read.has('LinkedIn positions') : true);
  if (job) drafts.work = job;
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
    else if (agreed(mine, slot, drafts[slot])) lines.push({ slot, text: inMyVoice(drafts[slot] as Draft), source: null, mine: true });
    else if (drafts[slot]) lines.push({ slot, text: (drafts[slot] as Draft).text, source: (drafts[slot] as Draft).source, mine: false });
  }
  for (const [slot, words] of ownLines(mine)) lines.push({ slot, text: words, source: null, mine: true });
  return lines.slice(0, MOST_LINES);
}

/** Whether a line on Me is something the app worked out and I haven't said yes to: while there is one, Me asks once,
 * under all of them, if it is right. The people I chose are no guess. */
export const isGuess = (line: AboutLine) => !line.mine && line.source !== CHOSEN;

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
  people: { title: 'My people', placeholder: 'Like: My people: my sister, Grandpa and two old friends.' },
  work: { title: 'What I do', placeholder: "Like: I'm a designer." },
  matters: { title: 'What matters to me', placeholder: 'Like: I want to make things, not just sell them.' },
};

/** How an empty line on Me begins, for me to go on: "I live in", with a pen beside it. */
export const BEGINS: Record<Slot, string> = { home: 'I live in', people: 'My people are', work: 'I work as', matters: 'What matters to me is' };

/** A line about me as Me shows it, in one glance: "LinkedIn says I work at Lumen Studio as a senior designer." is "I work at
 * Lumen Studio", with LinkedIn beside it. The whole line is a tap away. Words of mine stay as I wrote them. */
export function shortLine(line: Pick<AboutLine, 'text' | 'source' | 'mine'>): { text: string; from: string | null } {
  if (line.mine) return { text: line.text, from: null };
  const says = /^(LinkedIn|My list of jobs) says (I work(?:ed)? .+?)(?: as an? .+)?\.$/.exec(line.text);
  return says ? { text: says[2], from: says[1] === 'LinkedIn' ? says[1] : 'my list of jobs' } : { text: line.text.replace(/\.$/, ''), from: line.source };
}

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
  // else the year I typed on the page about moving (move.ts), so that I say it once
  const typed = said(mine, mineKey.part('move', 'me', 'born'));
  return found ?? (typed && /^(19|20)\d\d$/.test(typed) ? typed : null);
}

/** The notes from my files as notes, for bornYear: they are few, kept by month. */
export function fileNotes(files: Pick<FileLife, 'notes'>): Pick<Note, 'date' | 'title' | 'note'>[] {
  const out: Pick<Note, 'date' | 'title' | 'note'>[] = [];
  for (const items of files.notes.values()) for (const [date, title, note] of items) out.push({ date, title, note });
  return out;
}

// ---------- today ----------

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Sunday, December 13, 2026". */
export function dayInWords(day: string): string {
  const weekday = WEEKDAYS[(((dayNumber(day) + 4) % 7) + 7) % 7]; // Jan 1, 1970 was a Thursday
  return `${weekday}, ${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}, ${day.slice(0, 4)}`;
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
