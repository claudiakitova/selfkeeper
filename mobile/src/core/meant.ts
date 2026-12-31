// Whom a question means, in the words I use: another name I typed for someone («дед», "Ivan Petrovich", "Gramps"), a
// name I joined to theirs, a family word for someone whose page says "my grandfather", and names that are also everyday
// words ("Will", "May", "A Berg"). Phone-only: it reads what I typed on the phone (core/mine.ts, core/kin.ts).

import { inRussian, stem } from './ask.ts';
import { kinOf, rolesAsked, whoIsMeant } from './kin.ts';
import type { Person } from './life.ts';
import { saidUnder, type Mine } from './mine.ts';
import { alsoCalled, oldNames } from './people.ts';
import { firstOf, wordOf } from './names.ts';
import { joins } from './same.ts';
import { casefold } from './text.ts';
import * as ru from './words.ts';

type Someone = Pick<Person, 'name' | 'group'>;

const WORD = /[\p{L}\p{N}]+/gu;
const MONTH = /^(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)$/iu;
/** Before a month's name, a word that makes it the month: "in May", "last April". */
const OF_TIME = /(?:^|[^\p{L}])(?:in|of|last|this|next|since|until|till|before|after|during|by|from|early|late|mid)\s+$/iu;

/** Whether a word in small letters is a month or an everyday word, so a name written the same may be only that word. */
export const isEveryday = (word: string) => MONTH.test(word) || ru.COMMON.has(word) || ru.ORDINARY.has(word);

const base = (word: string) => stem(ru.fold(casefold(word)));
const isCapital = (word: string) => /^\p{Lu}/u.test(word);

/** The name to put in a question instead of another one, in the question's own letters: a Russian question gets «Виктор
 * Новак» or «дедушка», which Ask finds as Viktor Novak and Grandpa and still reads as Russian. And an English one gets "Ilya
 * Berezkin" and "Mama" for «Илья Берёзкин» and «Мама» of my contacts: with one Russian word in it, it read as Russian and found nothing. */
function inLettersOf(russian: boolean, name: string): string {
  const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
  if (!russian && ru.isCyrillic(name)) return name.split(' ').map((word) => capital(ru.latin(ru.fold(casefold(word))))).join(' ');
  if (!russian || ru.isCyrillic(name)) return name;
  const family = ru.personRu(name, 0);
  if (family !== name) return family;
  return name.split(' ').map((word) => capital(ru.cyrillic(casefold(word)))).join(' ');
}

const WHAT_NAME = /^[^\p{L}]*(?:(?:как\s+(?:зовут|звали)|what(?:['’]?s|\s+is|\s+was)\s+the\s+name\s+of)\s+(\S+(?:\s+\S+){0,2}?)|what(?:['’]?s|\s+is|\s+was)\s+(my\s+\S+(?:\s+\S+)?)['’]s\s+name)[\s?.!]*$/iu;

/**
 * The question with the names I call people by put as my chats have them, so every rule of Ask finds the person: "when
 * did Gramps die" is about Grandpa when I typed that I call him Gramps. The question itself when it names nobody that
 * way. An everyday word or a month that is also such a name counts only with a capital letter.
 */
export function asMeant(question: string, people: readonly Someone[], mine: Mine): string {
  // "What is my husband's name?", «Как зовут моего мужа?» ask who he is
  const named = WHAT_NAME.exec(question);
  const roles = named ? rolesAsked(named[1] ?? named[2], mine) : [];
  if (roles.length === 1) {
    const here = roles[0].names.filter((name) => people.some((person) => person.name === name && !person.group));
    if (here.length === 1) return inRussian(question) ? `Кто ${inLettersOf(true, here[0])}?` : `Who is ${inLettersOf(false, here[0])}?`;
  }
  const others = new Map<string, string>(); // another name → the name in my chats
  const joined = joins(mine);
  for (const [other, name] of joined) others.set(other, name);
  // "Anna", after I changed Anna Berg to Annie: my chats and I may still say it, and nobody else is called so
  for (const name of new Set(joined.values())) for (const old of oldNames(mine, { name, group: false }, people)) if (!others.has(old) && !people.some((person) => person.name === old)) others.set(old, name);
  for (const [id] of saidUnder(mine, 'person:')) {
    if (!id.endsWith(':names')) continue;
    const name = id.slice(0, -':names'.length);
    for (const other of alsoCalled(mine, name)) others.set(other, name);
  }
  const typed = [...question.matchAll(WORD)].map((found) => ({ word: found[0], at: found.index, end: found.index + found[0].length }));
  if (!typed.length) return question;
  const russian = inRussian(question);
  const changes: { at: number; end: number; name: string }[] = [];
  const free = (from: number, to: number) => !changes.some((one) => one.at < to && one.end > from);
  const ways = [...others].map(([other, name]) => ({ words: (other.match(WORD) ?? []).map(base), first: other, name })).filter((way) => way.words.length);
  ways.sort((a, b) => b.words.length - a.words.length);
  for (const { words, first, name } of ways) {
    if (words.join(' ') === (name.match(WORD) ?? []).map(base).join(' ')) continue;
    for (let i = 0; i + words.length <= typed.length; i++) {
      if (!words.every((word, k) => base(typed[i + k].word) === word)) continue;
      const [from, to] = [typed[i].at, typed[i + words.length - 1].end];
      const low = casefold(typed[i].word);
      const everyday = words.length === 1 && isCapital(first) && (ru.COMMON.has(low) || ru.ORDINARY.has(low) || MONTH.test(low));
      if (!free(from, to) || (everyday && (!isCapital(typed[i].word) || (MONTH.test(low) && OF_TIME.test(question.slice(0, from)))))) continue;
      changes.push({ at: from, end: to, name });
    }
  }
  // a family word: the one person my words say it is
  const kin = typed.filter(({ word, at, end }) => kinOf(word) && free(at, end) && !/['’]s\s+$/u.test(question.slice(0, at)));
  if (kin.length) {
    const direct = new Set(people.filter((person) => !person.group).map((person) => kinOf(person.name)).filter(Boolean));
    const meant = whoIsMeant(people as Person[], mine, (name) => people.find((person) => person.name === name)?.name ?? null);
    for (const { word, at, end } of kin) {
      const { person } = meant(word);
      if (person && casefold(person) !== casefold(word) && (!direct.has(kinOf(word)) || kinOf(person) === kinOf(word))) changes.push({ at, end, name: person });
    }
  }
  // "my husband", «мужу»: the one person whose page says so. "Who is my best friend?" is answered in my own words (answers.ts)
  for (const { role, at, end, names } of rolesAsked(question, mine)) {
    const here = names.filter((name) => people.some((person) => person.name === name && !person.group));
    if (here.length === 1 && free(at, end) && !(role === 'best friend' && /^\P{L}*(?:who|кто)(?!\p{L})/iu.test(question))) changes.push({ at, end, name: here[0] });
  }
  let out = question;
  for (const { at, end, name } of changes.sort((a, b) => b.at - a.at)) out = `${out.slice(0, at)}${inLettersOf(russian, name)}${out.slice(end)}`;
  return out;
}

const THERE = /(?<![\p{L}])(?:there|там)(?![\p{L}])/iu;
const THEM = /(?<![\p{L}])(?:he|she|him|her|his|он|она|ему|ей|него|неё|нее|его|её|ее|ним|ней|им)(?![\p{L}])/iu;

/**
 * A question that points at the one before it, with what it points at put in: "Istanbul", then "And how did I feel
 * there?" asks about Istanbul; "Who is Anna?", then "When did I meet her?" about Anna. `before` is what the question
 * before was about, as Ask read it: its place and its one person. The question itself when it points at nothing.
 */
export function pointing(question: string, before: { place: string | null; person: string | null }): string {
  const russian = inRussian(question);
  if (before.place && THERE.test(question) && !/(?<![\p{L}])there\s+(?:is|are|was|were|any)|(?:is|are|was|were)\s+there(?![\p{L}])/iu.test(question)) return question.replace(THERE, `${russian ? 'в' : 'in'} ${before.place}`);
  const found = before.person ? THEM.exec(question) : null;
  if (!found || !before.person) return question;
  const name = inLettersOf(russian, before.person);
  const next = question.slice(found.index + found[0].length);
  const owned = /^(?:his|her)$/iu.test(found[0]) && /^\s+[\p{L}]/u.test(next) && !/^\s+(?:in|on|at|last|first|for|there|again|before|after|when|and|or|to|the|a|about|yesterday|today)(?![\p{L}])/iu.test(next);
  return `${question.slice(0, found.index)}${name}${owned ? '’s' : ''}${next}`;
}

/** What a question may call each of my people, worked out once for a life. */
const CALLED = new WeakMap<readonly Someone[], { name: string; first: string; word: string }[]>();
/** The person a question names by a name that is also an everyday word, which the search leaves out: "Who is Will?",
 * "When did I meet May?", "Tell me about A Berg". By the whole name, or by a first name only one person has, with the
 * capital letter it is written with; a month only when nothing makes it one ("in May", "May 2023"). */
export function namedPlainly(question: string, people: readonly Someone[]): string | null {
  const has = (name: string): boolean => {
    for (let at = question.indexOf(name); at !== -1; at = question.indexOf(name, at + 1)) {
      const rest = question.slice(at + name.length);
      if (/[\p{L}\p{N}]/u.test(question[at - 1] ?? '') || /^[\p{L}\p{N}]/u.test(rest)) continue;
      if (MONTH.test(name) && (OF_TIME.test(question.slice(0, at)) || /^\s*,?\s*(?:\d|of\b)/u.test(rest))) continue;
      if (at === 0 && /^(?:will|may|can|art|mark|grace|hope|do)$/iu.test(name) && rest.trim() && !/^['’]s/u.test(rest)) continue; // "Will I ever...", "May I ask"
      return true;
    }
    return false;
  };
  let first: string | null = null;
  let many = 0;
  const near: string[] = [];
  let called = CALLED.get(people);
  if (!called) CALLED.set(people, (called = people.filter(({ name, group }) => !group && isCapital(name)).map(({ name }) => ({ name, first: firstOf(name), word: wordOf(name) }))));
  for (const { name, first: said, word } of called) {
    if (name.includes(' ') && has(name)) return name;
    // "Aunt Rose" is Aunt Rose Miller, however many aunts there are
    if (said.includes(' ') && has(said)) near.push(name);
    if ([...word].length > 1 && has(word)) {
      if (name === word) return name;
      first = name;
      many++;
    }
  }
  if (near.length) return near.length === 1 ? near[0] : null;
  return many === 1 ? first : null;
}
