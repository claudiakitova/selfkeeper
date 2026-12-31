// What I said about the people in my life, and what a person's page and People make of it: who someone is to me in my
// own words, that someone has died or that I keep them out of Today, the few I call my people, the warmest things they
// wrote me, and the few lines I'd want before I call them. My words come from the one store (mine.ts); nothing here
// fills them in by itself: what the app finds in my notes is offered as a suggestion with its source.
//
// Phone only: these rules read what I typed on the phone (mine.ts), so the Python toolkit has no twin of them.
//
// For other features: whoIs, isGone, isQuiet, outOfTouch, isClose, phoneOf, numberFor and alsoCalled are the ones to import. Today, Ask and Me should
// never suggest getting in touch with someone for whom outOfTouch is true, and never count at them.

import type { Entry } from './ask.ts';
import { telLink } from './call.ts';
import { touchesCare, type Dated } from './care.ts';
import { inCare } from './chapters.ts';
import { addDays, when } from './dates.ts';
import { realName } from './copies.ts';
import { takesBack } from './gentle.ts';
import { secret } from './secret.ts';
import { isEx } from './kin.ts';
import type { Life, Person } from './life.ts';
import { marked, mineKey, said, saidUnder, type Mine } from './mine.ts';
import { firstName, names, personLine, type Named } from './person.ts';
import { joinedInto, maybeGone, namesKey, nameWords as wordsOf, plainFirst, shortForms } from './same.ts';
import { theirDay, wroteOn, type TheirDay } from './theirday.ts';
import type { Pair } from './twin.ts';

// ---------- my marks ----------

/** Who this person is to me, in my words ("my grandfather"), or null when I haven't said. `name` as People lists it. */
export function whoIs(mine: Mine, name: string): string | null {
  return said(mine, mineKey.personIs(name));
}

/** True when I said this person has died. */
export function isGone(mine: Mine, name: string): boolean {
  return marked(mine, mineKey.personGone(name));
}

/** When they died, as I said it ("March 2026"), or null when I didn't say when. */
export function goneWhen(mine: Mine, name: string): string | null {
  const words = said(mine, mineKey.personGone(name));
  return words && words.toLowerCase() !== 'yes' ? words : null;
}

/** True when I ticked "Don't bring ... up" for this person (the box said "Keep ... out of Today" while Today was a tab). */
export function isQuiet(mine: Mine, name: string): boolean {
  return marked(mine, mineKey.personQuiet(name));
}

/**
 * My words, with the box "Don't bring ... up" ticked for everyone I call my ex. It is worked out each time and never
 * kept, so it holds for words I wrote long ago and goes when I change them. A tick I took off myself stays off.
 */
export function withEx(mine: Mine): Mine {
  let out = mine;
  for (const [rest, words] of saidUnder(mine, 'person:')) {
    if (!rest.endsWith(':is') || !isEx(words)) continue;
    const name = rest.slice(0, -':is'.length);
    if (isQuiet(mine, name) || marked(mine, mineKey.personMayComeUp(name))) continue;
    if (out === mine) out = { ...mine };
    out[mineKey.personQuiet(name)] = 'yes';
  }
  return out;
}

/** What to keep when I tick or untick that box on a day, for setMine one by one. The day goes with it: what I write later may end it. */
export function quietKept(mine: Mine, name: string, on: boolean, today: string): [key: string, words: string | null][] {
  return [[mineKey.personQuiet(name), on ? 'yes' : null], [mineKey.personMayComeUp(name), !on && (isEx(whoIs(mine, name) ?? '') || maybeGone(mine, name)) ? today : null]];
}

/** True when nothing should suggest getting in touch with this person or count at them: they have died, or I keep them
 * out of Today. */
export function outOfTouch(mine: Mine, name: string): boolean {
  return isGone(mine, name) || isQuiet(mine, name);
}

/** The same, and whom a line of mine says I lost or parted from while I marked nobody (over.ts: withDied): for whatever comes up by itself. */
export const notByItself = (mine: Mine, name: string): boolean => outOfTouch(mine, name) || maybeGone(mine, name);

/** True when I took this person or group chat off People. Typing the name there still finds them, and so does Ask. */
export const isOff = (mine: Mine, name: string): boolean => marked(mine, mineKey.personOff(name));

/** What to write down to take someone off People, or to put them back as they were. Whoever is off isn't brought up either.
 * Nothing of theirs is deleted. */
export function offPeople(mine: Mine, name: string, off: boolean): [key: string, words: string | null][] {
  const key = mineKey.personOff(name);
  if (off) return [[key, isQuiet(mine, name) ? 'quiet' : 'yes'], [mineKey.personQuiet(name), 'yes']];
  return [[key, null], ...(said(mine, key) === 'quiet' ? [] : [[mineKey.personQuiet(name), null] as [string, null]])];
}

/** What the page of someone I took off People says. */
export const offWords = (first: string): { take: string; title: string; detail: string } => ({
  take: `Take ${first} off People`,
  title: `${first[0].toUpperCase()}${first.slice(1)} is off People`,
  detail: `Nothing is deleted. I can still find ${first} there by typing the name, and the app won’t bring ${first} up by itself.`,
});

/** True when I chose this person as one of my people. */
export function isClose(mine: Mine, name: string): boolean {
  return marked(mine, mineKey.personClose(name)) && !isOff(mine, name);
}

/** The number I typed to call this person, or null: none typed, or they have died (then nothing offers to call; the number
 * itself is kept, and is back if I marked it by mistake). */
export function phoneOf(mine: Mine, name: string): string | null {
  return isGone(mine, name) ? null : said(mine, mineKey.personPhone(name));
}

/** The numbers in my contacts of the people I have messages with (phone.ts). */
export type Phones = ReadonlyMap<string, readonly string[]>;

/** The number a button calls: the one I typed, and when there is none the phone can call, the first one in my contacts that
 * it can. Null when there is neither, and for someone who has died. */
export function numberFor(mine: Mine, name: string, phones?: Phones): string | null {
  const typed = phoneOf(mine, name);
  if (telLink(typed)) return typed;
  return isGone(mine, name) ? null : (phones?.get(name)?.find((one) => telLink(one)) ?? null);
}

/** What to say when what I typed can't be called, or null when it can. Empty is fine: it takes the number off. */
export function numberProblem(typed: string): string | null {
  if (!typed.trim() || telLink(typed)) return null;
  return 'The phone can\u2019t call that. It takes digits, with a + in front for another country.';
}

/** The words around someone's number. `once` is said in the field, where I type it, and nowhere else. */
export function numberWords(first: string): { add: string; field: string; once: string; change: string } {
  return {
    add: `Add a phone number for ${first}`,
    field: `Phone number for ${first}`,
    once: `Selfkeeper sends the number nowhere. A button here then calls ${first} with the phone's own dialer.`,
    change: `Change the phone number for ${first}`,
  };
}

/** Whether a chat is with an address, a number nobody has a name for or an account that is gone ("support@printshop.example",
 * "an unknown number"): nobody to write to when I'm lonely, and none of my people. Not when I told who it is. */
export const nobody = (mine: Mine, name: string): boolean =>
  (!realName(name) || name.startsWith('an unknown ') || /\S@\S+\.\S/u.test(name)) && !marked(mine, mineKey.personIs(name)) && !marked(mine, mineKey.personClose(name));

/** The other names I call someone, as I typed them ("Ivan Petrovich, Gramps"), one by one. */
export function alsoCalled(mine: Mine, name: string): string[] {
  const typed = said(mine, namesKey(name));
  return typed ? [...new Set(typed.split(/[,;\n]/).map((one) => one.trim()).filter(Boolean))] : [];
}

const firstsKept = new WeakMap<readonly Pick<Person, 'name' | 'group'>[], Map<string, number>>();

/**
 * The other names my own lines may use for this person, for person.ts: mentions. The names I typed (alsoCalled); a name I
 * joined to this one, and its first word; and the short forms of their first name ("Anya" for Anna), both only when nobody
 * else in my chats has that first name in any form, so a line about one Anna never lands on another's page. None for a group chat.
 */
export function calledNames(mine: Mine, person: Pick<Person, 'name' | 'group'>, people: readonly Pick<Person, 'name' | 'group'>[]): string[] {
  if (person.group) return [];
  const firsts = firstsOf(people);
  const out = new Set(alsoCalled(mine, person.name));
  const first = firstName({ name: person.name, group: false });
  if (firsts.get(plainFirst(wordsOf(first)[0] ?? '')) === 1) for (const form of shortForms(first)) out.add(form);
  for (const old of oldNames(mine, person, people)) out.add(old);
  out.delete(person.name);
  return [...out];
}

/** The names my chats have for somebody whose name I changed, or whom I joined with another name: whole, and the first word when nobody else
 * here is called so. "Anna Berg", "Anna" for whom I call Annie now. */
export function oldNames(mine: Mine, person: Pick<Person, 'name' | 'group'>, people: readonly Pick<Person, 'name' | 'group'>[]): string[] {
  if (person.group) return [];
  const joined = joinedInto(mine, person.name);
  if (!joined.length) return [];
  const firsts = firstsOf(people);
  const first = plainFirst(wordsOf(firstName({ name: person.name, group: false }))[0] ?? '');
  const out = new Set<string>();
  for (const name of joined) {
    out.add(name);
    const word = firstName({ name, group: false });
    const plain = plainFirst(wordsOf(word)[0] ?? '');
    if (word !== name && (firsts.get(plain) ?? 0) <= (plain === first ? 1 : 0)) out.add(word);
  }
  out.delete(person.name);
  return [...out];
}

/** How many people here have each first name, in any of its forms. */
function firstsOf(people: readonly Pick<Person, 'name' | 'group'>[]): Map<string, number> {
  let firsts = firstsKept.get(people);
  if (!firsts) {
    firsts = new Map();
    for (const other of people) {
      const word = other.group ? undefined : wordsOf(other.name)[0];
      if (word) firsts.set(plainFirst(word), (firsts.get(plainFirst(word)) ?? 0) + 1);
    }
    firstsKept.set(people, firsts);
  }
  return firsts;
}

/** My lines about a day ("One line about today") as lines of my life, for mentions: they are kept with my words, not with
 * my notes, so a page has to ask for them. Oldest first. */
export function dayLines(mine: Mine): Entry[] {
  return saidUnder(mine, 'day:')
    .filter(([day]) => /^\d{4}-\d{2}-\d{2}$/.test(day))
    .map(([day, text]) => ({ day, kind: 'my line', text }))
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}

/** The stores that keep what I typed into a person's fields before Save (ui/me/typing.ts), one per field so two fields
 * on one page never write over each other; inside, by the field's key in mine.ts, so each person has their own. */
export const WHO_TYPING = 'person-is-typing';
export const GONE_TYPING = 'person-gone-typing';
export const PHONE_TYPING = 'person-phone-typing';
export const NAMES_TYPING = 'person-names-typing';
export const NEW_NAME_TYPING = 'person-new-name-typing';

const AT = /^(?:in|on|at|around|about|last|this|early|late|yesterday|today|recently|в|во|на|около|вчера|недавно)(?:\s|$)/iu;

/** Whether my words for when name a day ("March 14, 2026", "14 March 2026", "2026-03-14", «14 марта 2026»), not only a
 * month or a year: a day is "on", a month or a year is "in". */
const A_DAY = /^\d{4}-\d{2}-\d{2}$|(?<![\d-])\d{1,2}(?:st|nd|rd|th)?(?![\d-])/u;

/**
 * The line that says it, in my words: "Grandpa passed away in March 2026." when I said a month or a year, "Grandpa
 * passed away on March 14, 2026." when I said a day, "Grandpa has passed away." when I didn't say. What I typed is kept as I typed it: "on
 * March 3" reads "Grandpa passed away on March 3.", never "in on"; only a date in numbers is read out: "2026-03-14" is
 * "on Mar 14, 2026".
 */
export function goneLine(person: Named, whenSaid: string | null): string {
  const first = firstName(person);
  if (!whenSaid) return `${first} has passed away.`;
  const typed = whenSaid.replace(/[.\s]+$/, '');
  const words = /^\d{4}-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?$/.test(typed) ? when(typed) : typed;
  return `${first} passed away ${AT.test(words) ? words : `${A_DAY.test(words) ? 'on' : 'in'} ${words}`}.`;
}

/** What the page of someone asks after I wrote that they died, while I marked nothing: "On Nov 21, 2026 I wrote that Leo died.", or that my
 * husband did, when that is all the line says. */
export function askGone(person: Named, wrote: { day: string; role: string | null }): { said: string; ask: string; yes: string; no: string; later: string; laterDone: string } {
  const first = firstName(person);
  const on = wrote.day.length === 10 ? 'On' : 'In';
  return {
    said: `${on} ${when(wrote.day)} I wrote that ${wrote.role ? `my ${wrote.role}` : first} died.`,
    ask: wrote.role ? `Was that ${first}?` : `Keep ${first} with the people I remember?`,
    yes: `Yes, ${first} has passed away`,
    // "No" alone reads as "not now" too, and that must never bring back a button to write to them
    no: wrote.role ? `No, not ${first}` : `${first} didn’t die`,
    later: `Not now. ${first}’s page stays quiet`,
    laterDone: `${first}’s page stays quiet.`,
  };
}

/** Whether their page asks today: not for a month after "Not now". */
export function asksGone(mine: Mine, name: string, today: string): boolean {
  const day = said(mine, mineKey.personAskLater(name));
  return !day || addDays(day, 30) <= today;
}

/**
 * The words around who someone is to me, in the right tense: "Who is Anna to me?" for someone living, "Who was Grandpa
 * to me?" once I said he has died, as the question card already asks it. `ask` is the link and the field's heading,
 * `field` the field's spoken name, `change` what the row with my words says it does, `close` the spoken name of the "One
 * of my people" box (no tense: he can still be one of my people). A group chat is not a who: "What is this group?".
 */
export function whoWords(first: string, gone: boolean, group = false): { ask: string; field: string; change: string; close: string } {
  if (group) return { ask: 'What is this group?', field: `What ${first} is`, change: `Change what ${first} is`, close: `One of my people: ${first}` };
  const be = gone ? 'was' : 'is';
  return {
    ask: `Who ${be} ${first} to me?`,
    field: `Who ${be} ${first} to me`,
    change: `Change who ${first} ${be} to me`,
    close: `One of my people: ${first}`,
  };
}

/**
 * The words around saying someone has died. No page of anyone living ever asks it, in any words: scrolling my husband's
 * page I must not meet it. It is said on one page of its own, People I remember, in Settings, that I open myself.
 * `back` says before I do it that it can be undone; `ask` is the
 * line over the field for when, `field` the field's spoken name, `example` what the empty field shows, said to be one; and
 * `save` and `change` are the buttons, each saying what it does.
 */
export function diedWords(): { back: string; ask: string; field: string; example: string; save: string; change: string } {
  return {
    back: 'I can take this back at any time.',
    ask: 'When it was, in my words, if I want to say.',
    field: 'When it was, if I want to say',
    example: 'For example, March 2024',
    save: 'Yes, they have passed away',
    change: 'Save when it was',
  };
}

// ---------- who they are to me: suggestions from my own lines ----------

/** The words a line names someone by: the whole name and the first name, as mentions (person.ts) finds them. */
function nameWords(person: Named): string[] {
  return [...new Set([firstName({ name: person.name, group: true }), firstName(person)])].filter((word) => [...word].length >= 2);
}

/** Words that say who someone is to me, in English and Russian: a line with them is the better suggestion. */
const KIN =
  /(?<![\p{L}\p{N}_])(?:my|our|мой|моя|мои|наш|наша)\s+(?:\p{L}+\s+)?(?:grand\p{L}*|mother|father|mom|mum|dad|sister|brother|aunt|uncle|cousin|son|daughter|wife|husband|partner|boyfriend|girlfriend|friend|best friend|colleague|boss|teacher|neighbou?r|godmother|godfather|бабушк\p{L}*|дедушк\p{L}*|мам\p{L}*|пап\p{L}*|сестр\p{L}*|брат\p{L}*|тёт\p{L}*|тет\p{L}*|дяд\p{L}*|сын\p{L}*|доч\p{L}*|жен\p{L}*|муж\p{L}*|друг\p{L}*|подруг\p{L}*|коллег\p{L}*|учител\p{L}*|сосед\p{L}*)/iu;

/**
 * What the app may offer as who someone is to me: my own notes and posts that name them (person.ts: mentions), the ones
 * that say who they are to me ("my grandfather", "моя подруга") first, then the newest. A few at most, each with its
 * date and kind as the source; the words are cut at the first sentence so a suggestion stays a line, and that line
 * must name them.
 */
export function whoSuggestions(named: Entry[], person: Named, limit = 2): { day: string; kind: string; words: string }[] {
  const said = nameWords(person);
  const scored = named.map((entry) => ({ entry, kin: KIN.test(entry.text) ? 1 : 0 }));
  scored.sort((a, b) => b.kin - a.kin || (a.entry.day < b.entry.day ? 1 : a.entry.day > b.entry.day ? -1 : 0));
  const out: { day: string; kind: string; words: string }[] = [];
  const seen = new Set<string>();
  for (const { entry } of scored) {
    const words = firstSentence(entry.text);
    // the words kept must name them: "Met Leo: At Anna's party" is about Leo, not a line about Anna
    if (!words || seen.has(words.toLowerCase()) || !said.some((word) => names(words, word))) continue;
    seen.add(words.toLowerCase());
    out.push({ day: entry.day, kind: entry.kind, words });
    if (out.length === limit) break;
  }
  return out;
}

/** "Grandpa turned 90: The whole family came." → "Grandpa turned 90". At most 90 characters, cut on a space. */
function firstSentence(text: string): string {
  const cut = text.split(/(?<=[.!?])\s|:\s/)[0].trim().replace(/[.!?]+$/, '');
  if (cut.length <= 90) return cut;
  const at = cut.lastIndexOf(' ', 90);
  return `${cut.slice(0, at > 40 ? at : 90)}...`;
}

/** "From my note, Jun 18, 2023", the source of a suggestion. */
export function sourceWords(kind: string, day: string): string {
  return `From ${kind.startsWith('my ') ? kind : `my ${kind}`}, ${when(day)}`;
}

// ---------- their words to me ----------

/** Words and phrases that make a message warm, in English and Russian, with how warm. Lower case, ё as е. */
const WARM: [string, number][] = [
  ['love you', 3], ['love u', 3], ['luv you', 3], ['miss you', 3], ['proud of you', 3], ['so proud', 3],
  ['люблю', 3], ['скучаю', 3], ['горжусь', 3],
  ['happy birthday', 2], ['congratulations', 2], ['congrats', 2], ['sweetheart', 2], ['darling', 2], ['honey', 2],
  ['hugs', 2], ['big hug', 2], ['kisses', 2], ['xoxo', 2], ["you're the best", 2], ['you are the best', 2],
  ['thinking of you', 2], ['so happy for you', 2], ['so glad', 2], ['my dear', 2], ['take care of yourself', 2],
  ['с днем рождения', 2], ['с днюхой', 2], ['поздравляю', 2], ['обнимаю', 2], ['целую', 2], ['родная', 2], ['родной', 2],
  ['солнышко', 2], ['милая', 2], ['дорогая моя', 2], ['думаю о тебе', 2], ['рада за тебя', 2], ['рад за тебя', 2],
  ['береги себя', 2], ['ты лучшая', 2], ['ты лучший', 2],
  ['thank you', 1], ['thanks', 1], ['dear', 1], ['take care', 1], ['nice work', 1], ['well done', 1], ['great job', 1],
  ['sleep well', 1], ['good luck', 1], ['спасибо', 1], ['молодец', 1], ['удачи', 1], ['спокойной ночи', 1], ['дорогая', 1],
];
const WARMTH = new Map(WARM);
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** All the phrases in one pattern, made once: a long life has twenty thousand replies. Longest first, so "love you"
 * wins over a shorter phrase inside it. */
const WARM_PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}_])(?:${[...WARMTH.keys()].sort((a, b) => b.length - a.length).map(escape).join('|')})(?![\\p{L}\\p{N}_])`,
  'gu',
);
const HEARTS = /[❤♥💕💖💗💓💞💘💝😘🥰😍🤗]/u;
/** «Люблю кофе», «Скучаю по Берлину»: said of something else, with no "you" in it. */
const ABOUT_THINGS = /^(?!.*(?<!\p{L})(?:тебя|тебе|тобой|вас|вам|вами|ты)(?!\p{L})).*(?<!\p{L})(?:люблю|скучаю)\s+(?!(?:и|очень|сильно|безумно|ужасно|крепко|уже|всегда|всем|всей|мо(?:ю|я|й|его|их|и)|целую|обнимаю|скучаю|люблю)(?!\p{L}))\p{L}/su;

/** "I am so proud of my laundry pile", «Горжусь горой белья»: proud of something, and not of me. */
const OF_THEMSELVES = /^(?!.*(?<!\p{L})(?:you|your|yours|u|ur|тебя|тебе|тобой|вас|вами|ты)(?!\p{L})).*(?<!\p{L})(?:so proud of|горжусь (?!(?:и|очень)(?!\p{L}))\p{L})/su;

/** How warm a message is: its warm phrases added up, a heart counted once; none when it takes them back (gentle.ts). A thank-you or a "well done" only add to a
 * message that is warm already ("thank you, my dear"): on their own, or together, they make 0. */
export function warmth(text: string): number {
  const known = WARMTHS.get(text);
  if (known !== undefined) return known;
  const its = warmthOf(text);
  if (WARMTHS.size > 50000) WARMTHS.clear();
  WARMTHS.set(text, its);
  return its;
}
const WARMTHS = new Map<string, number>();
/** The messages of those I write with most, read ahead of a question with stops (readahead.ts): "what did Mom say" looks for the warmest. */
export function* readWarmth(found: Pair[], names: string[]): Generator<void, void> {
  let n = 0;
  for (const pair of found) {
    if (!names.includes(pair.person)) continue;
    warmth(pair.said.trim());
    if (++n % 50 === 0) yield;
  }
}
function warmthOf(text: string): number {
  const low = text.toLowerCase().replace(/ё/g, 'е');
  let score = HEARTS.test(text) ? 2 : 0;
  let strongest = score;
  for (const found of low.matchAll(WARM_PATTERN)) {
    const weight = WARMTH.get(found[0]) ?? 0;
    score += weight;
    if (weight > strongest) strongest = weight;
  }
  return strongest >= 2 && !takesBack(text) && !ABOUT_THINGS.test(low) && !OF_THEMSELVES.test(low) ? score : 0;
}

/** One warm thing they wrote me, with the day they wrote it (the newest time, when they wrote it more than once), or the
 * day I answered, marked so, when the day they wrote isn't known. */
export type Warm = TheirDay & { said: string };

/**
 * The warmest things this person wrote me, warmest first, then the newest: the messages my replies answered (the life
 * keeps their message with each of my replies). A thank-you alone isn't enough: it takes a warm phrase ("happy
 * birthday", "my dear", a heart) to be here. The same words written again show once, with the newest day. None for a group chat. One pass over
 * the replies and one pattern made once, so a life of twenty thousand replies doesn't hold the page.
 */
export function theirWords(found: Pair[], person: Pick<Person, 'name' | 'group'>, least = 2): Warm[] {
  if (person.group) return [];
  const best = new Map<string, Warm & { score: number }>();
  for (const pair of found) {
    if (pair.person !== person.name) continue;
    const text = pair.said.trim();
    if (!text) continue;
    const key = text.toLowerCase().replace(/\s+/g, ' ');
    const had = best.get(key);
    const at = theirDay(pair.day, pair.wrote);
    if (had) {
      if (at.day > had.day) best.set(key, { ...at, said: had.said, score: had.score });
      continue;
    }
    const score = warmth(text);
    if (score >= least && !secret(text)) best.set(key, { ...at, said: text, score });
  }
  return [...best.values()]
    .sort((a, b) => b.score - a.score || (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))
    .map(({ score: _, ...warm }) => warm);
}

const keptWords = new WeakMap<Pair[], Map<string, Warm[]>>();

/** Their words to me (theirWords) when already worked out for these replies, else undefined: a page shows them at once
 * the second time. */
export function theirWordsKept(found: Pair[], name: string): Warm[] | undefined {
  return keptWords.get(found)?.get(name);
}

/** Their words to me, worked out once per person and kept while my replies last. */
export function keepTheirWords(found: Pair[], person: Pick<Person, 'name' | 'group'>): Warm[] {
  let byName = keptWords.get(found);
  if (!byName) keptWords.set(found, (byName = new Map()));
  let warm = byName.get(person.name);
  if (!warm) byName.set(person.name, (warm = theirWords(found, person)));
  return warm;
}

// ---------- before I call ----------

const MET = /(?<![\p{L}\p{N}_])(?:met|first saw|познакомил\p{L}*|встретил\p{L}*)(?![\p{L}\p{N}_])/giu;
const BEFORE_NAME = /^(?:with|my|our|с|со)\s+/iu;
const WE = /(?:and I|и я)\s*$/iu;
const LETTER = /[\p{L}\p{N}_]/u;

/** True when the text says I met this person: "Met Leo", "met with Anna", "Anna and I met", "познакомилась с Аней" only
 * when the name is written as People has it. Another name nearby isn't enough: "Met Leo: At Anna's party" is how I met
 * Leo, not Anna. */
function saysMet(text: string, words: string[]): boolean {
  for (const found of text.matchAll(MET)) {
    const at = found.index ?? 0;
    const after = text.slice(at + found[0].length).replace(/^[\s,:-]+/u, '').replace(BEFORE_NAME, '');
    if (words.some((word) => after.startsWith(word) && !LETTER.test(after.charAt(word.length)))) return true;
    const before = text.slice(0, at);
    if (WE.test(before) && words.some((word) => names(before, word))) return true;
  }
  return false;
}

/**
 * How we met, when a note of mine says it: the oldest of my notes that says I met them, never one from a time I handle
 * with care. Read from my notes in the
 * months (a few hundred in a long life), not from every line, so it's there as the page opens.
 */
export function howWeMet(life: Pick<Life, 'months'>, person: Named, mine: Mine = {}): { day: string; words: string } | null {
  if (person.group) return null;
  const words = nameWords(person);
  let found: { day: string; words: string } | null = null;
  for (const month of life.months.values()) {
    for (const note of month.notes) {
      if (note.removed || inCare(mine, note.date)) continue;
      const text = note.note ? `${note.title}: ${note.note}` : note.title;
      if (found && note.date >= found.day) continue;
      if (saysMet(text, words) && !secret(text)) found = { day: note.date, words: text };
    }
  }
  return found;
}

/** The card at the top of a living person's page, in sentences: the last thing we said, and how we met. Parts the life
 * doesn't have are null and left out. */
export type BeforeCall = {
  /** "Last time, Aug 21, 2025", or "We last wrote on Aug 28, 2025." when my last answer is older than that; null for someone without a chat */
  last: string | null;
  /** "From Aug 21, 2025:", over the words when they are older than our last message; null when they are from it */
  before: string | null;
  /** "Anna wrote: Happy birthday!!" */
  theirs: string | null;
  /** "I answered: thank you!! cake at mine on Sunday" */
  mine: string | null;
  /** "How we met, from my note of Mar 14, 2021: Met Leo: At Anna's birthday party." */
  met: string | null;
};

/**
 * What I'd want to remember before I call: the last thing we said and when, from my newest reply to them (`latest`, from
 * lastReplies), and how we met. When my newest reply is older than our last message, the words get a line of their own
 * with their date, so they are never taken for the last thing we wrote: "We last wrote on Jun 25, 2024." and then "From
 * Nov 17, 2023:". The phone keeps only some of my answers, so we may well have written in between: it doesn't say "before that".
 */
export function beforeCall(
  person: Named & Pick<Person, 'last'>,
  latest: Pick<Pair, 'day' | 'said' | 'reply' | 'wrote'> | null,
  met: { day: string; words: string } | null,
  final: { day: string; mine: boolean; text: string } | null = null,
): BeforeCall {
  const first = firstName(person);
  const metLine = met ? `How we met, from my note of ${when(met.day)}: ${end(met.words)}` : null;
  // the last words themselves, when they are on this phone and newer than my last answer
  if (final && final.day >= person.last && (!latest || latest.day < final.day)) {
    return { last: `Last time, ${when(final.day)}`, before: null, theirs: final.mine ? null : `${first} wrote: ${final.text}`, mine: final.mine ? `I wrote: ${final.text}` : null, met: metLine };
  }
  if (!latest) return { last: person.last ? `We last wrote on ${when(person.last)}.` : null, before: null, theirs: null, mine: null, met: metLine };
  const same = latest.day >= person.last;
  return {
    last: same ? `Last time, ${when(latest.day)}` : `We last wrote on ${when(person.last)}.`,
    before: same ? null : `From ${when(latest.day)}:`,
    theirs: `${first} wrote${wroteOn(latest.day, latest.wrote)}: ${latest.said}`,
    mine: `I answered: ${latest.reply}`,
    met: metLine,
  };
}

/** How many of my replies a person's page shows under the card and their warm words. */
export const REPLIES_SHOWN = 3;

/**
 * Each exchange once on a page: `card` is the reply the card on top shows (null when there is none, as on the page of
 * someone who has died), `warm` their warmest words, `replies` my latest replies, more than are shown. Warm words the card
 * has are left out, then my replies to anything already above.
 */
export function eachOnce(card: Pair | null, warm: Warm[], replies: Pair[]): { warm: Warm[]; replies: Pair[] } {
  const same = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');
  const shown = new Set(warm.map((one) => same(one.said)));
  if (card) shown.add(same(card.said));
  return {
    warm: card ? warm.filter((one) => same(one.said) !== same(card.said)) : warm,
    replies: replies.filter((pair) => !shown.has(same(pair.said))).slice(0, REPLIES_SHOWN),
  };
}

/** What the page of someone who has died keeps of our chat: their warm words, without questions I can't answer any more. */
export const warmOfGone = (warm: Warm[]): Warm[] => warm.filter((one) => !/\?[\s\p{P}\p{S}]*$/u.test(one.said));

/** A sentence that ends: a period added when it has no end of its own. */
function end(text: string): string {
  return /[.!?…)"”»]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`;
}

/** The items not from a year or a month I handle with care: what a person's page shows of their words, my answers and
 * my notes; a talk is left out for either of its two days. A bare date (when we last wrote) is not a memory and stays. */
export function outOfCare<T extends Dated>(items: T[], mine: Mine): T[] {
  return items.filter((item) => !touchesCare((day) => inCare(mine, day), item));
}

/** The people People's "Lately" may name (in touch most, new in my life, drifted apart): never someone who has died or
 * that I keep out of Today, nor a name that may be another one of someone who has died. `nameOf` gives each item's name as People lists it. */
export function stillInTouch<T>(items: T[], nameOf: (item: T) => string, mine: Mine): T[] {
  return items.filter((item) => !outOfTouch(mine, nameOf(item)) && !maybeGone(mine, nameOf(item)));
}

/** The numbers, in "When we talked": "Since Jan 7, 2019 · 1,240 messages · last on Aug 28, 2025". For someone who has
 * died, only the years we wrote, in words, with no count and no "last on" as if waiting: "We wrote from 2019 to 2025." */
export function talkedLine(person: Pick<Person, 'first' | 'last' | 'messages'>, gone: boolean): string {
  if (!gone) return personLine(person);
  const from = person.first.slice(0, 4);
  const to = person.last.slice(0, 4);
  return from === to ? `We wrote in ${from}.` : `We wrote from ${from} to ${to}.`;
}

type YearCount = { year: string; messages: number };
type MonthCount = { month: string; messages: number };

/**
 * What a person's page shows of when we talked, decided in one place so the page can't show a count by mistake. For
 * someone living: the line with the numbers, a bar a year and our busiest months, in a fold. For someone I said has died:
 * only the years in words ("We wrote from 2019 to 2025."), no fold, no bars, no counts. A year or a month I handle with
 * care is never one of the rows (its messages still count in the line): a busiest month is a link that names it.
 */
export function whenWeTalked(
  person: Pick<Person, 'name' | 'first' | 'last' | 'messages'>,
  years: YearCount[],
  months: MonthCount[],
  mine: Mine,
): { line: string; fold: boolean; detail: string; years: YearCount[]; months: MonthCount[] } {
  const shownYears = years.filter((y) => !inCare(mine, y.year));
  const shownMonths = months.filter((m) => !inCare(mine, m.month));
  return {
    line: talkedLine(person, isGone(mine, person.name)),
    fold: shownYears.length > 0,
    detail: shownMonths.length ? 'Messages each year, and our busiest months' : 'Messages each year',
    years: shownYears,
    months: shownMonths,
  };
}

/** Everyone I said has died, by name: the page People I remember. */
export const remembered = (mine: Mine): string[] => Object.keys(mine).flatMap((key) => { const name = /^person:(.+):gone$/s.exec(key)?.[1]; return name && isGone(mine, name) ? [name] : []; }).sort((a, b) => a.localeCompare(b));
