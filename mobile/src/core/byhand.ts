// People I add by hand: Grandma who never wrote a message, a neighbor, someone from before phones. The name stands in People with
// everybody else and has a page of its own, with what I say there: who they are to me, a number, their birthday. They are among the
// people of my life (`lifeWithByHand`), so whatever holds for the others holds for them: someone who has died, or whom I keep out, never
// comes up. They have no messages and no days, and what counts or lists chats passes them over (`isByHand`).
//
// Once a chat with that name is in, the chat is theirs, and the mark says nothing more.
//
// Phone-only.

import type { Reply } from './lead.ts';
import type { Person } from './life.ts';
import { mineKey, said, saidUnder, type Mine } from './mine.ts';
import { firstName } from './person.ts';
import { alreadyNamed, keptName, nameTyped } from './same.ts';
import { casefold } from './text.ts';
import { isCyrillic } from './words.ts';

const MARK = ':by-hand';
type Named = Pick<Person, 'name' | 'group' | 'messages' | 'last'>;

/** The names I added by hand, whether or not a chat with that name is here now. */
export const handNames = (mine: Mine): string[] => saidUnder(mine, 'person:').flatMap(([rest]) => (rest.endsWith(MARK) ? [rest.slice(0, -MARK.length)] : []));
/** Everyone I added by hand who has no chat here, A to Z. */
export function byHand(mine: Mine, people: readonly Pick<Person, 'name'>[]): Person[] {
  const names = handNames(mine);
  if (!names.length) return [];
  const chats = new Set(people.map(({ name }) => name));
  return names
    .filter((name) => !chats.has(name) && keptName(mine, name) === name)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({ name, first: '', last: '', messages: 0, mine: 0, busiest: '', group: false }));
}
/** Whether this one is here only because I wrote the name. */
export const isByHand = (person: Pick<Person, 'messages' | 'last'>): boolean => person.messages === 0 && !person.last;

const made = new WeakMap<object, { names: string; life: object }>();
/** My life with them among its people: the same one again as long as they are the same, since much is worked out once per life. */
export function lifeWithByHand<L extends { people: Person[] }>(life: L, mine: Mine): L {
  const added = byHand(mine, life.people);
  if (!added.length) return life;
  const names = added.map(({ name }) => name).join('\n');
  let was = made.get(life);
  if (was?.names !== names) made.set(life, (was = { names, life: { ...life, people: [...life.people, ...added] } }));
  return was.life as L;
}

// ---------- adding one ----------

/** Who the name I typed may be already: `same` has exactly this name; `like` is called so in my chats ("Leo", and Leo Hart is there). */
export function already(typed: string, people: Person[], mine: Mine): { person: Person; how: 'same' | 'like' } | null {
  const name = nameTyped(typed, false);
  if (!name) return null;
  const same = people.find((one) => one.name === name) ?? alreadyNamed(mine, people, '', name);
  if (same) return { person: same, how: 'same' };
  if (/\s/u.test(name)) return null;
  const like = people.filter((one) => !one.group && casefold(one.name.split(/\s+/u)[0]) === casefold(name)).sort((a, b) => b.messages - a.messages)[0];
  return like ? { person: like, how: 'like' } : null;
}
/** What to write to my words to add them. */
export function adding(typed: string, who: string, today: string): { name: string; writes: [key: string, words: string][] } {
  const name = nameTyped(typed, false);
  const is = who.trim();
  return { name, writes: [[mineKey.personByHand(name), today], ...(is ? [[mineKey.personIs(name), is] as [string, string]] : [])] };
}

const theirs = (name: string) => [`person:${name}:`, mineKey.part('letter', name, 'off')];
/** Everything I wrote and marked about them, to take them out, or to put it all back. */
export function wordsAbout(mine: Mine, name: string): [key: string, words: string][] {
  const [start, letter] = theirs(name);
  return Object.entries(mine).filter(([key]) => key === letter || (key.startsWith(start) && !key.slice(start.length).includes(':')));
}
/** Another name for them. No chat has the old one, so everything simply moves. */
export function renamingByHand(mine: Mine, here: string, to: string): [key: string, words: string | null][] {
  if (!to || to === here) return [];
  const [[start, letter], [into, letterTo]] = [theirs(here), theirs(to)];
  return wordsAbout(mine, here).flatMap(([key, words]): [string, string | null][] => [[key === letter ? letterTo : into + key.slice(start.length), words], [key, null]]);
}

/** The day I added them, or null. */
export const addedOn = (mine: Mine, name: string): string | null => said(mine, mineKey.personByHand(name));

// ---------- Ask ----------

const TALK = /(?<!\p{L})(?:talk(?:ed|ing|s)?|sp(?:eak|oke|oken)|wr(?:ite|ites|iting|ote|itten)|text(?:s|ed|ing)?|messag\p{L}*|chat(?:s|ted|ting)?|hear(?:d)? from|in touch|(?:на)?пис(?:ал|ат|ать)\p{L}*|переписк\p{L}*|переписыва\p{L}*|общал\p{L}*|сообщени\p{L}*|разговарива\p{L}*|говорил\p{L}*)(?!\p{L})/iu;
/** "When did I last talk to Rose?" about someone I added by hand, where only a stray line of mine was found: there is no chat to look in. */
export function noChatWith(question: string, person: Named, reply: Reply): Reply | null {
  if (!isByHand(person) || !TALK.test(question)) return null;
  if (reply.kind !== 'unknown' && !(reply.kind === 'answer' && /^The phone number of /u.test(reply.say))) return null;
  const first = firstName(person);
  return { kind: 'unknown', why: isCyrillic(question) ? `Переписки здесь нет (${first}): это имя добавлено вручную.` : `There is no chat with ${first} here. I added ${first} by hand.`, rest: [], sure: true };
}
