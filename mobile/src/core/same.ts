// One person under two names: the same friend in my WhatsApp as "Anna Berg" and on Instagram as "anna.berg.design".
// I say they are one person (from a person's page, or by saying yes to a suggestion on People), and from then on they
// are one person everywhere: People, their page, My people, the hard-day page, Today, Ask, My story and every count.
// That works by renaming the joined name to the kept one in what the files say, before anything else reads it
// (joinSame), so no screen has to know.
//
// Kept in my own words store (mine.ts) under my own prefixes, not mine.ts's keys yet:
//   "same:<joined name>" → the name it joins (the name I keep), as People lists both
//   "samegave:<joined name>" → which of its words the kept name was given when they were joined, so parting takes
//                          exactly those back and nobody is left with someone else's number
//   "notsame:<a>\n<b>"   → "yes": I said these two are different people (a and b in code-point order), never asked again
//   "sameskip:<a>\n<b>"  → the day I skipped the question about these two: I wasn't sure, and it is never asked again
//   "named:<name in my chats>" → the name I gave them instead, next to a "same:" that joins the two: a new name is a join
//                          to a name nobody in my chats has, so it holds everywhere a join does (renaming)
// Suggestions are only suggestions, each joined by my own tap. What joins without it is one chat that has another name in
// another copy (copies.ts), and then my words go along (carryOver); that too I can take apart.
//
// Phone only: these rules read what I typed on the phone (mine.ts), so the Python toolkit has no twin of them.

import { realName } from './copies.ts';
import { count, dayNumber } from './dates.ts';
import type { Life, Person } from './life.ts';
import { asTimed } from './minutes.ts';
import { marked, mineKey, said, withMine, type Mine } from './mine.ts';
import { SERVICE } from './names.ts';
import { family } from './birthdays.ts';
import { casefold, squash } from './text.ts';
import { latin } from './words.ts';
import type { FileLife, Reply } from './readers.ts';

/** Other names I call someone, in one line ("Ivan Petrovich, Gramps"). A key of People's own, not one of mine.ts's (the lead
 * may add it there as `personNames`); read with people.ts: alsoCalled. */
export const namesKey = (name: string) => `person:${name}:names`;

export const SAME = 'same:';
export const NOT_SAME = 'notsame:';
const GAVE = 'samegave:';
const NAMED = 'named:';
const NEVER_ASK = 'ask:never:person:'; // "I'd rather not say" who they are (questions.ts: askKey.never)

/** The key that says `joined` is the same person as the name it holds. */
export const sameKey = (joined: string) => `${SAME}${joined}`;

/** The key that says two names are two different people; the same key whichever order they come in. */
export function notSameKey(a: string, b: string): string {
  return a < b ? `${NOT_SAME}${a}\n${b}` : `${NOT_SAME}${b}\n${a}`;
}

const isGroup = (name: string) => name.endsWith(' (group)');

/**
 * Every name I joined to another, as joined → kept, with chains followed (A joined to B and B to C: A and B show as C).
 * A group chat is only ever joined to a group, when it was renamed (carryOver). A loop (A to B and B to A, said by
 * mistake) joins nobody in it, and a name joined to one of those stays with that one.
 */
export function joins(mine: Mine): Map<string, string> {
  const direct = new Map<string, string>();
  for (const key of Object.keys(mine)) {
    if (!key.startsWith(SAME)) continue;
    const from = key.slice(SAME.length);
    const to = mine[key].trim();
    if (!from || !to || from === to || isGroup(from) !== isGroup(to)) continue;
    direct.set(from, to);
  }
  const out = new Map<string, string>();
  for (const from of direct.keys()) {
    let to = direct.get(from) as string;
    const seen = new Set([from]);
    while (direct.has(to) && !seen.has(to)) {
      seen.add(to);
      to = direct.get(to) as string;
    }
    if (to !== from) out.set(from, to); // else it is in a loop
  }
  return out;
}

/** The name a person shows under: the kept name when this one was joined to it, else the name itself. */
export function keptName(mine: Mine, name: string): string {
  return joins(mine).get(name) ?? name;
}

/** What the readers need of my words about people (copies.ts: About). */
export type SaidAbout = { said(name: string): boolean; apart(a: string, b: string): boolean };

const GROUP = ' (group)';

/** Every "these two are different people" of mine, or every pair I skipped (`under`), by the names the two show under now (`to`:
 * joins(mine)), as notSameKey. */
function different(mine: Mine, to: Map<string, string>, under = NOT_SAME): Set<string> {
  const out = new Set<string>();
  for (const key of Object.keys(mine)) {
    if (!key.startsWith(under) || !mine[key].trim()) continue;
    const [a, b] = key.slice(under.length).split('\n');
    if (a && b) out.add(notSameKey(to.get(a) ?? a, to.get(b) ?? b));
  }
  return out;
}

/** The names I wrote or marked something about, or joined to another. With `no`, also the ones I said are not someone. */
function wroteAbout(mine: Mine, no = false): Set<string> {
  const names = new Set<string>();
  for (const key of Object.keys(mine)) {
    if (!mine[key].trim()) continue;
    if (key.startsWith('person:')) names.add(key.slice(7, key.lastIndexOf(':')));
    else if (key.startsWith(NEVER_ASK)) names.add(key.slice(NEVER_ASK.length));
    else if (key.startsWith('letter:')) names.add(key.slice(7, key.lastIndexOf(':')));
    else if (key.startsWith(SAME)) for (const name of [key.slice(SAME.length), mine[key].trim()]) names.add(name);
    else if (no && key.startsWith(NOT_SAME)) for (const name of key.slice(NOT_SAME.length).split('\n')) names.add(name);
  }
  return names;
}

/**
 * Which names I wrote or marked something about, for the readers: a chat that has had two names keeps the one my words
 * are under, and when they are under both, or I said they are two people, it stays two chats. Not when I joined the two
 * myself. A group is listed with " (group)" after its name, which a file doesn't have, so a name is looked for both ways.
 */
export function saidAbout(mine: Mine): SaidAbout {
  const [wrote, names, to] = [wroteAbout(mine), wroteAbout(mine, true), joins(mine)];
  const never = different(mine, to);
  const kept = (name: string) => to.get(name) ?? name;
  const ways = (name: string) => (isGroup(name) ? [name] : [name, name + GROUP]);
  return {
    said: (name) => ways(name).some((one) => names.has(one)) && ways(name).every((one) => kept(one) === one),
    apart: (a, b) =>
      (isGroup(a) || isGroup(b) ? [''] : ['', GROUP]).some((end) => {
        const [x, y] = [kept(a + end), kept(b + end)];
        return x !== y && (never.has(notSameKey(x, y)) || (wrote.has(a + end) && wrote.has(b + end)));
      }),
  };
}

type Names = Pick<FileLife, 'renamed' | 'people'> & Partial<Pick<FileLife, 'numbers'>>;

/** What a newer file from my computer calls the chats the older one called by a name, by the service's own number for each: '' for a chat it
 * doesn't have. */
function calledNow(was: Names, now: Names): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const [number, name] of was.numbers ?? []) out.set(name, (out.get(name) ?? new Set()).add(now.numbers?.get(number) ?? ''));
  return out;
}

/**
 * The people a newer file from my computer calls something else: a name it corrected, or two names it joined into one. The number is the same,
 * whatever the name is. Words about one person on another's page are worse than words that stay behind, so only when the numbers leave no doubt:
 * - every chat of the old name has the one new name now: a name two people had, whom the file tells apart now, leads to neither;
 * - nobody else has the old name now;
 * - whoever had the new name before is still called so: when "Leo" is Leo Hart now and the Leo Hart of before is Leo Stone, the page of Leo Hart
 *   has another man's words.
 */
function calledAnew(was: Names, now: Names): [string, string][] {
  const news = calledNow(was, now);
  const taken = new Set(now.numbers?.values());
  return [...news].flatMap(([name, all]): [string, string][] => {
    const [here, ...more] = [...all].filter(Boolean);
    if (!here || more.length || here === name || isGroup(here) !== isGroup(name) || taken.has(name) || now.people.has(name)) return [];
    const before = news.get(here);
    return !before || [...before].every((one) => one === here) ? [[name, here]] : [];
  });
}

/** Whether the numbers say that two names a file joins (`renamed`) aren't one person after all. */
function numbersPart(was: Names, now: Names): (a: string, b: string) => boolean {
  if (!was.numbers?.size || !now.numbers?.size) return () => false;
  const news = calledNow(was, now);
  const elsewhere = (name: string, other: string) => [...(news.get(name) ?? [])].some((one) => one && one !== name && one !== other);
  return (a, b) => elsewhere(a, b) || elsewhere(b, a);
}

/** The chats I took out ("out:chat:Leo") that a newer file calls something else: the same mark under the name each has now, or the chat would be
 * back with everything in it. The old mark stays: another copy may still have the old name. */
export function stillOut(mine: Mine, was: Pick<FileLife, 'numbers'>, now: Pick<FileLife, 'numbers'>): [string, string][] {
  const out = new Map<string, string>();
  const to = joins(mine);
  for (const [number, name] of was.numbers) {
    const on = said(mine, mineKey.out('chat', name)) ?? said(mine, mineKey.out('chat', to.get(name) ?? name));
    const here = on && now.numbers.get(number);
    if (here && here !== name && said(mine, mineKey.out('chat', here)) === null) out.set(mineKey.out('chat', here), on);
  }
  return [...out];
}

/**
 * What to write to my words store when a reading gave someone another name, so that all I wrote about them goes along: a
 * number that has a name now, or a name that is gone because I removed the copy that had it. `was` is what was on screen
 * before. The new name is joined as I would join it (joining) to the one my words are under, which is the name I joined
 * the old one to if I did; only a number goes under the name, and any name under the one a newer file from my computer has for the same
 * chat (calledAnew). Nothing I wrote is deleted, and I can take them apart. As
 * [key, words] pairs, for setMine one by one.
 */
export function carryOver(mine: Mine, was: Names, now: Names): [string, string][] {
  const out: [string, string][] = [];
  let next = mine;
  const pairs = [...was.renamed, ...now.renamed].flatMap(([a, b]) => [[a, b], [b, a]]);
  const two = numbersPart(was, now);
  for (const [mineIs, here, sure] of [...pairs, ...calledAnew(was, now).map((pair) => [...pair, 'sure'])]) {
    if (!sure && (!now.people.has(here) || two(mineIs, here))) continue;
    // the old name can still be there for another chat with them, while the chat both names had is under the new one only:
    // then the two together have no more than the one had
    const n = (life: typeof now, name: string) => life.people.get(name)?.messages ?? 0;
    const left = was.renamed.get(here) === mineIs && !was.people.has(here) && n(now, mineIs) + n(now, here) <= n(was, mineIs);
    if (now.people.has(mineIs) && !left) continue;
    const about = saidAbout(next);
    const [owner, there] = [keptName(next, mineIs), keptName(next, here)];
    // words under both names keep two chats apart, unless the file with their numbers says they are one: then only my own "two people" does
    const apart = sure ? different(next, joins(next)).has(notSameKey(owner, there)) : about.apart(mineIs, here);
    if (owner === there || !wroteAbout(next, true).has(mineIs) || apart) continue;
    const under = !sure && realName(owner) && !wroteAbout(next).has(here); // a name corrected on my computer is the one to show
    const words = under ? joining(next, here, owner) : joining(next, owner, here);
    for (const [key, value] of words) next = { ...next, [key]: value };
    out.push(...words);
  }
  return out;
}

/** The names joined into this one (directly or through another), A to Z: what its page lets me take apart. */
export function joinedInto(mine: Mine, kept: string): string[] {
  return [...joins(mine)].filter(([, to]) => to === kept).map(([from]) => from).sort((a, b) => a.localeCompare(b));
}

/** The names I joined that `kept` directly holds: each one's "These are two different people" removes its own key. */
export function directlyJoined(mine: Mine, kept: string): string[] {
  const out: string[] = [];
  for (const key of Object.keys(mine)) if (key.startsWith(SAME) && mine[key].trim() === kept) out.push(key.slice(SAME.length));
  return out.sort((a, b) => a.localeCompare(b));
}

/**
 * The other names this person has, each with "These are two different people" on their page: the ones I joined to them,
 * and the ones one of their chats had in another copy, which the readers joined (`renamed`: FileLife.renamed). A to Z.
 */
export function otherNames(mine: Mine, renamed: ReadonlyMap<string, string>, here: string): string[] {
  const to = joins(mine);
  const never = different(mine, to);
  const out = new Set(directlyJoined(mine, here));
  for (const [other, name] of renamed) {
    if (other !== here && (to.get(name) ?? name) === here && !never.has(notSameKey(to.get(other) ?? other, here))) out.add(other);
  }
  return [...out].sort((a, b) => a.localeCompare(b));
}

/**
 * "These are two different people", said on the page of `here` about one of its otherNames: what to write (parting), and
 * whether the copies have to be read again. They do when one chat had both names: only that tells whose messages are whose.
 */
export function takeApart(mine: Mine, renamed: ReadonlyMap<string, string>, other: string, here: string): { words: [string, string | null][]; again: boolean } {
  const name = renamed.get(other);
  return { words: parting(mine, other, name ? [here, name] : [here]), again: name !== undefined || [...renamed.values()].includes(other) };
}

/**
 * The joins as one line of text, the same whenever the joins are the same: LifeContext keeps the life by it, so the life
 * is made again only when I join or part two names, not each time I type a word about someone.
 */
export function sameText(mine: Mine): string {
  const found = [...joins(mine)].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return found.map(([from, to]) => `${from}\u0000${to}`).join('\n');
}

function fromText(text: string): Map<string, string> {
  const out = new Map<string, string>();
  if (!text) return out;
  for (const line of text.split('\n')) {
    const at = line.indexOf('\u0000');
    if (at > 0) out.set(line.slice(0, at), line.slice(at + 1));
  }
  return out;
}

/**
 * What the files say, with every joined name renamed to the kept one: one card per person (the first day the earlier,
 * the last day the later, messages and mine added up), one count per month in talk, and my replies to them under the
 * kept name. `text` is sameText(mine). The same object when nothing is joined; the files given are never changed.
 */
export function joinSame(files: FileLife, text: string): FileLife {
  const to = fromText(text);
  if (!to.size) return files;
  const rename = (name: string) => to.get(name) ?? name;

  const people: FileLife['people'] = new Map();
  for (const [name, card] of files.people) {
    const kept = rename(name);
    const was = people.get(kept);
    if (!was) people.set(kept, { ...card });
    else {
      if (card.first < was.first) was.first = card.first;
      if (card.last > was.last) was.last = card.last;
      was.messages += card.messages;
      was.mine += card.mine;
    }
  }

  const talk: FileLife['talk'] = new Map();
  for (const [month, counts] of files.talk) {
    let changes = false;
    for (const name of counts.keys()) if (to.has(name)) changes = true;
    if (!changes) {
      talk.set(month, counts);
      continue;
    }
    const next = new Map<string, number>();
    for (const [name, n] of counts) {
      const kept = rename(name);
      next.set(kept, (next.get(kept) ?? 0) + n);
    }
    talk.set(month, next);
  }

  const replies: Reply[] = files.replies.map((reply) => (to.has(reply[1]) ? asTimed(reply, [reply[0], rename(reply[1]), ...reply.slice(2)] as unknown as Reply) : reply));
  const said: FileLife['said'] = files.said.map((line) => asTimed(line, [line[0], rename(line[1]), rename(line[2]), line[3]]));

  // how far each service goes with them, and which of my downloads hold a chat with them
  const held: FileLife['held'] = new Map();
  for (const [what, card] of files.held) {
    if (![...to.keys()].some((name) => card.people.has(name))) {
      held.set(what, card);
      continue;
    }
    const with_: typeof card.people = new Map();
    for (const [name, [last, n]] of card.people) {
      const was = with_.get(rename(name));
      with_.set(rename(name), was ? [last > was[0] ? last : was[0], was[1] + n] : [last, n]);
    }
    held.set(what, { ...card, people: with_ });
  }
  const singly: FileLife['singly'] = new Map();
  for (const [name, labels] of files.singly) singly.set(rename(name), [...new Set([...(singly.get(rename(name)) ?? []), ...labels])]);

  // the birthday and the numbers from my contacts go along with the name
  const born: FileLife['born'] = new Map();
  for (const [name, day] of files.born) if (!to.has(name) || !files.born.has(rename(name))) born.set(rename(name), day);
  const phones: FileLife['phones'] = new Map();
  for (const [name, numbers] of files.phones) phones.set(rename(name), [...new Set([...(phones.get(rename(name)) ?? []), ...numbers])]);

  return Object.assign(Object.create(Object.getPrototypeOf(files)) as FileLife, files, { people, talk, replies, said, held, singly, born, phones });
}

/**
 * My words store as the screens see it while names are joined: a joined name's own marks and words (who they are, close,
 * quiet, gone) are left out, so nothing counts or lists that name twice. They are not deleted: when I say the two are
 * different people, each has its own words back. The same object when nothing is joined. `text` is sameText(mine).
 */
export function hideJoined(mine: Mine, text: string): Mine {
  const to = fromText(text);
  if (!to.size) return mine;
  const out: Mine = {};
  for (const key of Object.keys(mine)) {
    if (key.startsWith('person:')) {
      const end = key.lastIndexOf(':');
      if (end > 7 && to.has(key.slice(7, end))) continue;
    }
    out[key] = mine[key];
  }
  return out;
}

/** The kinds of words a person has in mine.ts, which follow the kept name when two are joined. */
const PERSON_WORDS = [mineKey.personIs, mineKey.personClose, mineKey.personNotClose, mineKey.personGoodWords, mineKey.personQuiet, mineKey.personOff, mineKey.personMayComeUp, mineKey.personNotDied, mineKey.personAskLater, mineKey.personGone, mineKey.personPhone, namesKey, (name: string) => `${NEVER_ASK}${name}`, (name: string) => mineKey.part('letter', name, 'off')];

/**
 * What to write to my words store to join `joined` to `kept`: the join itself, and the other name's words copied to the
 * kept name where the kept name has none. When both have words of one kind, the kept name's own words stay: they are
 * the ones I see on the page I keep (so "my friend from school" on Anna Berg stays, and "Instagram" on her handle is not
 * lost: it comes back if I take the two apart). Anything joined to `joined` before now follows it to `kept`. What the
 * kept name was given is written down, for parting.
 * As [key, words] pairs, for setMine one by one. Nothing when the two are one name, or only one is a group chat.
 */
export function joining(mine: Mine, joined: string, kept: string): [string, string][] {
  // kept may itself have been joined to someone: then join to where it shows
  const target = keptName(mine, kept);
  if (joined === target || isGroup(joined) !== isGroup(target)) return [];
  const out: [string, string][] = [];
  // one I took off People doesn't take the other off with it
  const off = said(mine, mineKey.personOff(joined));
  for (const key of PERSON_WORDS) {
    if (off && (key === mineKey.personOff || (key === mineKey.personQuiet && off !== 'quiet'))) continue;
    const theirs = said(mine, key(joined));
    if (theirs && !said(mine, key(target))) out.push([key(target), theirs]);
  }
  if (out.length) out.push([`${GAVE}${joined}`, JSON.stringify(out)]);
  out.push([sameKey(joined), target]);
  return out;
}

/**
 * What to write to my words store to take `joined` apart from the name it was joined to: the join goes, and so does each
 * thing the kept name was given from `joined` that I haven't changed since. Without this, Leo Hart would keep the number I
 * typed for the other Leo, or stay marked as died because someone else did. `joined` has all its own words back
 * (hideJoined only hid them). `from`: other names of the person it is taken from. As [key, words or null] pairs, for
 * setMine one by one.
 */
export function parting(mine: Mine, joined: string, from: string[] = []): [string, string | null][] {
  const kept = said(mine, sameKey(joined));
  // the next reading keeps them apart too, and I'm not asked about them
  const out = [...new Set(kept ? [kept, ...from] : from)].filter((name) => name !== joined).map((name): [string, string | null] => [notSameKey(joined, name), 'yes']);
  const gave = said(mine, `${GAVE}${joined}`);
  if (gave) {
    for (const [key, words] of JSON.parse(gave) as [string, string][]) if (said(mine, key) === words) out.push([key, null]);
    out.push([`${GAVE}${joined}`, null]);
  }
  out.push([sameKey(joined), null]);
  return out;
}

// ---------- another name for someone ----------

const NAME_CHARS = 80;

/** A name as I typed it, as the readers would have it: on one line, and a group marked as one. */
export function nameTyped(typed: string, group: boolean): string {
  const name = [...squash(typed)].slice(0, NAME_CHARS).join('');
  const bare = isGroup(name) ? name.slice(0, -GROUP.length).trim() : name;
  return group && bare ? bare + GROUP : bare;
}

/** What is wrong with a name I typed, or null. */
export const nameProblem = (typed: string): string | null => (nameTyped(typed, false) ? null : 'A name needs at least one letter.');

/** The names in my chats that I gave this one instead, A to Z: the page says so and can put one back. */
export function namedHere(mine: Mine, here: string): string[] {
  return directlyJoined(mine, here).filter((name) => said(mine, `${NAMED}${name}`) === here);
}

/** Whose name in my chats this already is, other than the person's I am naming: then they may be one person, and I am
 * asked before anything is joined. Also when I typed it in other capitals, and when that name is joined to someone. */
export function alreadyNamed(mine: Mine, people: readonly Person[], here: string, to: string): Person | null {
  const kept = keptName(mine, to);
  if (to === here || kept === here) return null;
  return people.find((one) => one.name === kept) ?? people.find((one) => one.name !== here && casefold(one.name) === casefold(to)) ?? null;
}

/**
 * What to write to my words store so that `here` shows as `to` everywhere, with all my words about them. The chats keep
 * their own name (it is joined to the new one), so a newer copy of them still finds its person. Everyone joined to `here`
 * goes along. To go back to a name from my chats, `to` is that name. As [key, words or null] pairs, for setMine one by
 * one. Nothing for the same name, or for a group and a person. Ask alreadyNamed first.
 */
export function renaming(mine: Mine, here: string, to: string): [string, string | null][] {
  if (!to || to === here || isGroup(to) !== isGroup(here)) return [];
  const [others, given] = [directlyJoined(mine, here), namedHere(mine, here)];
  const [mineOnly, back] = [given.length > 0, given.includes(to)]; // `here` is only my name for them; `to` is what a chat says
  const known = others.includes(to); // a name from my chats, already one of theirs
  const out: [string, string | null][] = [];
  if (known) for (const key of [sameKey(to), `${NAMED}${to}`, `${GAVE}${to}`]) out.push([key, null]);
  for (const key of PERSON_WORDS) {
    const words = said(mine, key(here));
    // what I see now is what I said last: under the chat's own name there may be an older one
    if (back ? words !== said(mine, key(to)) : words && !said(mine, key(to))) out.push([key(to), words]);
    if (mineOnly && words) out.push([key(here), null]);
  }
  for (const name of others) {
    if (name === to) continue;
    out.push([sameKey(name), to]);
    if (given.includes(name)) out.push([`${NAMED}${name}`, known ? null : to]);
    const gave = said(mine, `${GAVE}${name}`);
    if (gave) out.push([`${GAVE}${name}`, JSON.stringify((JSON.parse(gave) as [string, string][]).map(([key, words]) => [PERSON_WORDS.find((one) => one(here) === key)?.(to) ?? key, words]))]);
  }
  if (!mineOnly) out.push([sameKey(here), to], ...(known ? [] : [[`${NAMED}${here}`, to] as [string, string]]));
  return out;
}

// ---------- suggestions ----------

/**
 * Short forms of first names that are one name to most people: "Anya" is Anna, "Sasha" is Alexander, "Liz" is
 * Elizabeth. Only common ones, in the Latin and the Cyrillic alphabet, each mapped to one plain form; a name not here is
 * only itself. "Ann" and "Anya" are Anna (they are her name said short, as friends write it); "Alex" is Alexander and
 * Alexandra alike, so they meet.
 */
const SHORT_FORMS: [string, string[]][] = [
  ['anna', ['ann', 'anne', 'annie', 'anya', 'anja', 'anyuta', 'анна', 'аня', 'анечка', 'анюта']],
  ['alexander', ['alexandra', 'alex', 'alexandr', 'aleksandr', 'aleksandra', 'sasha', 'sanya', 'shura', 'александр', 'александра', 'саша', 'саня', 'шура']],
  ['catherine', ['katherine', 'kathryn', 'ekaterina', 'yekaterina', 'kate', 'katie', 'kathy', 'cathy', 'katya', 'katia', 'екатерина', 'катя']],
  ['elizabeth', ['elisabeth', 'liz', 'lizzie', 'lizzy', 'beth', 'liza', 'elizaveta', 'елизавета', 'лиза']],
  ['michael', ['mike', 'mikey', 'mikhail', 'misha', 'михаил', 'миша']],
  ['daniel', ['dan', 'danny', 'daniil', 'danila', 'даниил', 'данила', 'даня']],
  ['dmitry', ['dmitri', 'dmitriy', 'dima', 'дмитрий', 'дима']],
  ['maria', ['mariya', 'masha', 'мария', 'маша']],
  ['natalia', ['natalya', 'natalie', 'natasha', 'наталья', 'наталия', 'наташа']],
  ['tatiana', ['tatyana', 'tanya', 'татьяна', 'таня']],
  ['olga', ['olya', 'ольга', 'оля']],
  ['elena', ['lena', 'елена', 'лена']],
  ['svetlana', ['sveta', 'светлана', 'света']],
  ['yulia', ['julia', 'yuliya', 'юлия', 'юля']],
  ['sergey', ['sergei', 'serezha', 'сергей', 'серёжа', 'сережа']],
  ['ivan', ['vanya', 'иван', 'ваня']],
  ['vladimir', ['vova', 'volodya', 'владимир', 'вова', 'володя']],
  ['evgeny', ['evgeniy', 'yevgeny', 'zhenya', 'eugene', 'евгений', 'евгения', 'женя']],
  ['nikolai', ['nikolay', 'kolya', 'николай', 'коля']],
  ['robert', ['rob', 'robbie', 'bob', 'bobby']],
  ['william', ['will', 'bill', 'billy', 'liam']],
  ['james', ['jim', 'jimmy', 'jamie']],
  ['thomas', ['tom', 'tommy']],
  ['joseph', ['joe', 'joey']],
  ['christopher', ['chris']],
  ['samuel', ['sam', 'sammy']],
  ['benjamin', ['ben', 'benny']],
  ['jennifer', ['jen', 'jenny']],
  ['margaret', ['maggie', 'meg', 'peggy']],
  ['rebecca', ['becky', 'becca']],
  ['sofia', ['sophia', 'sophie', 'софия', 'софья', 'соня']],
];

const CANONICAL = new Map<string, string>();
for (const [plain, forms] of SHORT_FORMS) {
  CANONICAL.set(plain, plain);
  for (const form of forms) CANONICAL.set(form, plain);
}

const MARKS = /\p{M}+/gu;
const NOT_LETTERS = /[^\p{L}\p{N}]+/u;
const HANDLE = /^[^\s]+$/u;
const HANDLE_SIGNS = /[._\d@]/u;

/** Short forms that are also everyday words at the start of a sentence ("Will it rain?"), never looked for in my lines. */
const EVERYDAY = new Set(['will', 'bill', 'rob']);

/** The other forms of a first name, written as names: "Anna" gives Ann, Anya, Аня and the rest. None for a name not in the
 * table, and never one that is also an everyday word. */
export function shortForms(first: string): string[] {
  const word = casefold(first);
  const plain = CANONICAL.get(word);
  if (!plain) return [];
  return [...CANONICAL].filter(([form, to]) => to === plain && form !== word && !EVERYDAY.has(form)).map(([form]) => form[0].toUpperCase() + form.slice(1));
}

/** A name's words, lower case, without accents: "José María" → ["jose", "maria"]; "anna.berg.design" → its three. */
export function nameWords(name: string): string[] {
  return casefold(name.normalize('NFD').replace(MARKS, '')).split(NOT_LETTERS).filter(Boolean);
}

/** A first name as one plain form, so "Anya" and "Anna" meet. */
export function plainFirst(word: string): string {
  return CANONICAL.get(word) ?? word;
}

/** True when a name looks like a handle from Instagram or a nickname, not a name: one word with a dot, an underscore, a
 * digit or an @ in it, or all small letters ("anna.berg.design", "pixel_and_me", "leohart"). */
export function isHandle(name: string): boolean {
  return HANDLE.test(name) && (HANDLE_SIGNS.test(name) || (name === name.toLowerCase() && name !== name.toUpperCase()));
}

/** Two names that may be one person, the one to keep first. */
export type Maybe = { keep: string; join: string };

type Named = Pick<Person, 'name' | 'group' | 'messages'>;
type Seen = { person: Named; words: string[]; first: string; handle: boolean; service: boolean; letters: string };

/** What such a file calls a chat that is not one person with a name: several names, a listing, a closed account. */
const NOT_ONE = /, | · |^(?:unknown|deleted account|Instagram User|Facebook User|LinkedIn Member)/iu;

/** The rest of two names after the first word agrees: one has none ("Leo" and "Leo Hart"), the last words are the same
 * ("Anna Berg" and "Anya Berg"), or one is the other's initial ("Leo H." and "Leo Hart"). */
function restAgrees(a: string[], b: string[]): boolean {
  if (a.length === 1 || b.length === 1) return true;
  const x = a[a.length - 1];
  const y = b[b.length - 1];
  if (x === y) return true;
  return (x.length === 1 && y.startsWith(x)) || (y.length === 1 && x.startsWith(y));
}

/** Only a first name, or a last name cut to its initial ("Leo", "Leo H."). */
const vague = (s: Seen) => s.words.length === 1 || s.words[s.words.length - 1].length === 1;

/** How many names a bare first name ("Leo") may match before it's too unsure to ask: with a dozen Annas, "Anna" alone
 * could be any of them. */
const BARE_AT_MOST = 3;
/** A last name shorter than this is too common inside other words to find in a handle ("lee" in "fleeting"). */
const LAST_AT_LEAST = 4;

/** A name as it is compared, or null for one that never is: a group chat, or a name the readers didn't know. */
function seenAs(person: Named): Seen | null {
  if (person.group || person.name.startsWith('an unknown ')) return null;
  const name = person.name.replace(SERVICE, '');
  const service = name !== person.name;
  if (service && NOT_ONE.test(name)) return null;
  const words = nameWords(name);
  return words.length ? { person, words, first: plainFirst(words[0]), handle: isHandle(name), service, letters: words.join('') } : null;
}

/** One first name, short forms included, and the rest agrees. */
const firstAgrees = (a: Seen, b: Seen) => a.first === b.first && restAgrees(a.words, b.words);

/** Whether `handle` is a handle that holds the last name of `other`, with their first name or its first letter. */
function handleOf(handle: Seen, other: Seen): boolean {
  if (!handle.handle || other.handle || other.words.length < 2) return false;
  const last = other.words[other.words.length - 1];
  return last.length >= LAST_AT_LEAST && handle.letters.includes(last) && (handle.letters.includes(other.words[0]) || handle.letters.startsWith(other.words[0][0]));
}

/** Which of two names to keep: a name over a handle, one without a service in front, one whose last name isn't cut to its
 * initial ("Leo Hart" over "Leo H."), then the one I wrote with more: it is the name I know them by. "Sofia" with 500
 * messages stays Sofia, whatever a chat with three calls her. Then the longer. */
function keepFirst(a: Seen, b: Seen): Maybe {
  const score = (s: Seen) => [s.handle ? 0 : 1, s.service ? 0 : 1, s.words.length > 1 && s.words[s.words.length - 1].length === 1 ? 0 : 1, s.person.messages, s.words.length, s.letters.length];
  const x = score(a);
  const y = score(b);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i] ? { keep: a.person.name, join: b.person.name } : { keep: b.person.name, join: a.person.name };
  return a.person.name <= b.person.name ? { keep: a.person.name, join: b.person.name } : { keep: b.person.name, join: a.person.name };
}

/** Which of the two names to offer first when I join them by hand: the same rule, whichever page I started from. The first one when nothing tells. */
export function betterName(here: Person, other: Person): string {
  const [a, b] = [seenAs(here), seenAs(other)];
  return a && b ? keepFirst(a, b).keep : here.name;
}

/** A word as it sounds, in one alphabet: «Верескова» and "Vereskova", «Юля» and "Julia" (not "Yulia" alone), «Дмитрий» and "Dmitry". */
export function sounds(word: string): string {
  return latin(word)
    .replace(/['’ʹ]/gu, '')
    .replace(/shch|sch/gu, 'sh')
    .replace(/kh/gu, 'h')
    .replace(/x/gu, 'ks')
    .replace(/ts|tz/gu, 'c')
    .replace(/ph/gu, 'f')
    .replace(/w/gu, 'v')
    .replace(/yo|jo/gu, 'e')
    .replace(/[yj](?=[aeou])/gu, 'i')
    .replace(/(?:iy|ij|yi|ii|yy|y|j)$/u, 'i')
    .replace(/[yj]/gu, 'i')
    .replace(/ie/gu, 'e')
    .replace(/(\p{L})\1+/gu, '$1');
}

/**
 * Every pair of people who may be one person, from the names alone, most messages first. Worked out once per life
 * (likelyPairs keeps it); what I said (a no, someone who died) is applied after, by sameSuggestions.
 *
 * Two names are suggested when:
 * - their first words are one name, short forms included ("Anya" and "Anna"), and the rest agrees: one is only the first
 *   name ("Leo", "Leo Hart"), the last words are the same, or one is the other's initial ("Leo H."). A bare first name
 *   is suggested only when it fits at most three people, or it would be anyone's;
 * - or one is a handle that holds the other's last name (four letters or more) and either their first name or, at its
 *   start, its first letter ("anna.berg.design" or "aberg" for Anna Berg);
 * - or it is one name in two alphabets or with the last name first («Аня Верескова» and "Anya Vereskova", "Berg Anna"), or one family
 *   word in two languages ("Mom" and «Мама»).
 * A service before the name is not read as a part of it ("Instagram · Leo Hart" is Leo Hart), so "Leo" and "Instagram · Leo" are suggested too.
 * Never a group chat, never a name the readers didn't know ("an unknown ...").
 */
export function likelyPairs(people: Person[]): Maybe[] {
  const seen = people.flatMap((person) => seenAs(person) ?? []);
  const found = new Map<string, Maybe>();
  const add = (a: Seen, b: Seen) => {
    if (a.person.name === b.person.name) return;
    const pair = keepFirst(a, b);
    found.set(notSameKey(pair.keep, pair.join), pair);
  };

  // by first name: only people in one bucket are compared
  const byFirst = new Map<string, Seen[]>();
  for (const s of seen) {
    const list = byFirst.get(s.first);
    if (list) list.push(s);
    else byFirst.set(s.first, [s]);
  }
  for (const list of byFirst.values()) {
    if (list.length < 2) continue;
    // a vague name (only a first name, or a last name cut to its initial: "Leo", "Leo H.") is asked about only when
    // it fits a few fuller names, or it would be anyone's
    const fits = new Map<Seen, Seen[]>();
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (vague(a) && vague(b) && a.words.length === b.words.length) {
          // "Leo" and "leo" are one chat already; "Leo" and "Instagram · Leo" are two, and most likely one person
          if (a.letters === b.letters && (a.service || b.service)) add(a, b);
          continue;
        }
        if (!restAgrees(a.words, b.words)) continue;
        for (const [x, y] of [[a, b], [b, a]]) if (vague(x)) fits.set(x, [...(fits.get(x) ?? []), y]);
        if (!vague(a) && !vague(b)) add(a, b);
      }
    }
    // one name on two services is one name that it fits
    for (const [x, others] of fits) if (new Set(others.map((y) => y.letters)).size <= BARE_AT_MOST) for (const y of others) add(x, y);
  }

  // one name in two alphabets, or with the last name first; a first name alone only when nobody else has it; "Mom" and «Мама»
  const bySound = new Map<string, Seen[]>();
  for (const s of seen) {
    if (s.handle || s.words.some((word) => word.length < 2)) continue;
    const kin = s.words.length === 1 ? family(s.words[0]) : null;
    const key = kin ? `kin ${kin}` : s.words.map(sounds).sort().join(' ');
    const list = bySound.get(key);
    if (list) list.push(s);
    else bySound.set(key, [s]);
  }
  const firsts = new Map<string, number>();
  for (const { words } of seen) firsts.set(sounds(words[0]), (firsts.get(sounds(words[0])) ?? 0) + 1);
  for (const list of bySound.values())
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) if (list[i].letters !== list[j].letters && (list[i].words.length > 1 || family(list[i].words[0]) || firsts.get(sounds(list[i].words[0])) === 2)) add(list[i], list[j]);

  // a handle that holds someone's last name
  const handles = seen.filter((s) => s.handle);
  if (handles.length) for (const other of seen) for (const handle of handles) if (handleOf(handle, other)) add(handle, other);

  const messages = new Map(seen.map((s) => [s.person.name, s.person.messages] as const));
  const total = (pair: Maybe) => (messages.get(pair.keep) ?? 0) + (messages.get(pair.join) ?? 0);
  return [...found.values()].sort((a, b) => total(b) - total(a));
}

const kept = new WeakMap<Life, Maybe[]>();

/** likelyPairs for a life, worked out once and kept while the life lasts. */
export function pairsOf(life: Life): Maybe[] {
  let found = kept.get(life);
  if (!found) kept.set(life, (found = likelyPairs(life.people)));
  return found;
}

/**
 * The pairs People asks me about, in order: not one I said no to (also when one of the two was joined to a third name
 * since) or skipped, never someone I said has died with someone I haven't, nobody I took off People, and not one I put off ("Later",
 * a button until version 0.2.1) less than a month before `today`.
 */
export function sameSuggestions(pairs: Maybe[], mine: Mine, today: string): Maybe[] {
  const to = joins(mine);
  const no = new Set([...different(mine, to), ...different(mine, to, SKIPPED)]);
  const off = (name: string) => marked(mine, mineKey.personOff(name));
  const gone = (name: string) => marked(mine, mineKey.personGone(name));
  return pairs.filter((pair) => {
    const key = notSameKey(pair.keep, pair.join);
    const put = said(mine, laterKey(pair.keep, pair.join));
    const waits = put !== null && dayNumber(today) - dayNumber(put) < LATER_DAYS;
    return !marked(mine, key) && !no.has(key) && !waits && !off(pair.keep) && !off(pair.join) && gone(pair.keep) === gone(pair.join);
  });
}

const SKIPPED = 'sameskip:';
/** "Skip" to a pair: I'm not sure, or don't want to see it. Never asked again, and nothing is said about whether they are one person. */
export const skipKey = (a: string, b: string): string => `${SKIPPED}${notSameKey(a, b).slice(NOT_SAME.length)}`;

/** The marks of the pairs I skipped, without those I have joined by hand since: Settings has them in one row, to be asked again. */
export function skippedPairs(mine: Mine): string[] {
  const to = joins(mine);
  const kept = (name: string) => to.get(name) ?? name;
  return Object.keys(mine).filter((key) => {
    if (!key.startsWith(SKIPPED) || !marked(mine, key)) return false;
    const [a, b] = key.slice(SKIPPED.length).split('\n');
    return kept(a) !== kept(b);
  });
}

const LATER_DAYS = 30;
/** "Later" to a pair, with the day I said it: asked again a month after, not each time the app opens. */
export const laterKey = (a: string, b: string): string => `samelater:${notSameKey(a, b).slice(NOT_SAME.length)}`;

/**
 * The one question to show now: the first pair, and with it every other name that is spelled the same as the one to join
 * ("Leo HART", "Instagram · Leo Hart" and "LinkedIn · Leo Hart" next to "Leo"), so one person is asked about once, not
 * once for each app. Only full names go together: two people can both be just "Anna". Null when nothing is left to ask.
 */
export function oneQuestion(ask: Maybe[]): { keep: string; join: string[] } | null {
  const first = ask[0];
  if (!first) return null;
  const card = cardOf(first);
  return { keep: first.keep, join: ask.filter((pair) => cardOf(pair) === card).map((pair) => pair.join) };
}

/** Pairs with the same words here are one question. */
function cardOf({ keep, join }: Maybe): string {
  const words = nameWords(join.replace(SERVICE, ''));
  return `${keep}\n${words.length < 2 ? join : words.join(' ')}`;
}

/** How many questions the pairs make: names spelled the same are asked about once. */
export const questionsIn = (ask: Maybe[]): number => new Set(ask.map(cardOf)).size;

/** So many messages a name has before People asks whether it is somebody else too. */
const ENOUGH = 3;
/**
 * The pairs worth a question on People: a name with only one or two messages isn't asked about, unless it is spelled the
 * same as one on a card that is asked anyway. On a person's page I can still join them. `messages` is how many a name has.
 */
export function worthAsking(ask: Maybe[], messages: (name: string) => number): Maybe[] {
  const enough = (name: string) => messages(name) >= ENOUGH;
  const cards = new Set(ask.filter((pair) => enough(pair.keep) && enough(pair.join)).map(cardOf));
  return ask.filter((pair) => cards.has(cardOf(pair)));
}

/** What to write when all the names of a question are one person: each joined in turn (joining), the later ones knowing
 * what the ones before gave. */
export function joiningAll(mine: Mine, names: string[], kept: string): [string, string][] {
  const out: [string, string][] = [];
  let now = mine;
  for (const name of names) {
    for (const [key, words] of joining(now, name, kept)) {
      now = withMine(now, key, words);
      out.push([key, words]);
    }
  }
  return out;
}

// ---------- someone who may have died under another name ----------

export const MAYBE_GONE = 'maybegone:'; // never kept: withMaybeGone adds it to what the screens see

export const maybeGoneKey = (name: string): string => `${MAYBE_GONE}${name}`;

/** Whether this may be another name of someone I said has died (withMaybeGone), or a line of mine says they have (over.ts:
 * withDied). */
export const maybeGone = (mine: Mine, name: string): boolean => marked(mine, maybeGoneKey(name));

const mayBeThem = new WeakMap<Life, { gone: string; found: [name: string, gone: string][] }>();

/**
 * My words with a mark on everyone whose name may be another name of someone I said has died, by the names alone, as
 * "Same person?" compares them: with "Leo Work" marked, "Leo" from the file from my computer is kept out of Today and of
 * Lately on People without a word. It is a guess, so nothing else changes and nothing of it is kept. Not when I said
 * they are two people. The one who died may have no chat here any more, and a first name alone counts for as many as
 * "Same person?" asks about, or for the same first name on a service. `mine` is what hideJoined gives. The same object when there is no one.
 */
export function withMaybeGone(mine: Mine, life: Life): Mine {
  const gone = Object.keys(mine).filter((key) => key.startsWith('person:') && key.endsWith(':gone') && mine[key].trim()).map((key) => key.slice(7, -5));
  if (!gone.length) return mine;
  const text = gone.join('\n');
  let was = mayBeThem.get(life);
  if (was?.gone !== text) {
    const people = life.people.flatMap((person) => seenAs(person) ?? []);
    const byName = new Map(people.map((one) => [one.person.name, one] as const));
    const found = gone.flatMap((name): [string, string][] => {
      const them = byName.get(name) ?? seenAs({ name, group: isGroup(name), messages: 0 });
      const like = them ? people.filter((one) => one.person.name !== name && (firstAgrees(them, one) || handleOf(them, one) || handleOf(one, them))) : [];
      // with a dozen Leos only "Instagram · Leo" is most likely the Leo who died
      const few = !them || !vague(them) || like.length <= BARE_AT_MOST;
      return like.filter((one) => few || one.letters === them?.letters).map((one) => [one.person.name, name]);
    });
    mayBeThem.set(life, (was = { gone: text, found }));
  }
  const never = different(mine, joins(mine));
  const out: Mine = {};
  for (const [name, one] of was.found) if (!marked(mine, mineKey.personGone(name)) && !never.has(notSameKey(name, one))) out[maybeGoneKey(name)] = 'yes';
  return Object.keys(out).length ? { ...mine, ...out } : mine;
}

// ---------- the words on screen ----------

/** What tells two names apart when I'm asked if they are one person: "1,122 messages, 2021 to 2025, on WhatsApp" ("in
 * 2024" for one year). `where` is chatWhere, empty when nothing says where the chat was. */
export function sameLine(person: Pick<Person, 'messages' | 'first' | 'last'>, where = ''): string {
  if (!person.last) return 'Added by hand, no chat here';
  const from = person.first.slice(0, 4);
  const until = person.last.slice(0, 4);
  return `${count(person.messages, 'message')}, ${from === until ? `in ${from}` : `${from} to ${until}`}${where ? `, ${where}` : ''}`;
}

/** The line over the choice of a name, once I picked who this is: what will happen, in plain words. */
export function joinWords(here: string, other: string): { line: string; keepHere: string; keepOther: string } {
  return {
    line: `${here} and ${other} will be one person, with all our messages and my words about them on one page. Which name should it show?`,
    keepHere: `Show as ${here}`,
    keepOther: `Show as ${other}`,
  };
}

/** The suggestion card's line under the two names. */
export function suggestWords(pair: Maybe): string {
  return `If they are one person, I'll see them as ${pair.keep}.`;
}
