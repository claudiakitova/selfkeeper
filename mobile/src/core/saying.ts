// Who said what, and what I know of others from their own words: "what did Lucia say when the pipes froze", «что я рассказываю Зое про ремонт», "who
// told me the shop closed", "what does Gwen do for work", «как меня называет мама». One line seldom has it all: what happened stands in one
// line, what they said to it in the next, or in another chat the day after. So the speaker is found first, in our chat or in a group of
// ours, then what it was about, and their words are read from there. What only shares a word with the question is left alone.
//
// In English and Russian. Phone-only.

import { placeAsked, sameName } from './again.ts';
import { linesWith, words as stemsOf, wordsIn, type Entry, type Marks } from './ask.ts';
import { alike, asWords, EMPTY, isNamed, lineSaid, linesOfThings, NOT_DONE, thingsIn, type Thing } from './closest.ts';
import { addDays, dayNumber, when } from './dates.ts';
import type { FromLines } from './families.ts';
import { asksWords, bothAsked, tellsHow } from './eachother.ts';
import { DEAR, DEARS, greetAsked, greets, NO_NAME, voiceOf, waysOf, type GreetAsked, type Kind } from './greeting.ts';
import { inSteps } from './insteps.ts';
import { kinOf, kinWords } from './kin.ts';
import type { Told } from './kinlines.ts';
import { fromOf, kindWords, OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { asMeant } from './meant.ts';
import { firstOf } from './names.ts';
import { ASKING, around, headOf, keptOut, timeAskedOf, toldOf } from './nearest.ts';
import { cases, isPetOf } from './pets.ts';
import { low, namesThem, saidOf, whosIn, type Who } from './relatives.ts';
import { holdsSecret, LINK } from './secret.ts';
import { dayIn } from './whowhat.ts';
import * as ru from './words.ts';

type Answered = Extract<Reply, { kind: 'answer' }>;

// ---------- who speaks where ----------

/** Every chat line by who said it, worked out once for a life. */
type Talk = { by: Map<string, Entry[]>; /** mine, by whom or where I wrote it */ mine: Map<string, Entry[]>; /** the groups somebody writes in */ groups: Map<string, Set<string>> };
const talk = inSteps(function* ({ found }: { found: Entry[] }): Generator<void, Talk> {
  const its: Talk = { by: new Map(), mine: new Map(), groups: new Map() };
  const put = (map: Map<string, Entry[]>, name: string, entry: Entry) => { const had = map.get(name); if (had) had.push(entry); else map.set(name, [entry]); };
  const heard: [Entry, Told][] = [];
  const lent = new Set<string>();
  for (const [i, entry] of found.entries()) {
    if (i % 200 === 199) yield;
    const told = entry.kind === 'chat' ? toldOf(entry) : null;
    if (!told) continue;
    heard.push([entry, told]);
    if (told.by && LENT.test(told.words)) lent.add(`${told.by} ${entry.day}`);
  }
  for (const [i, [entry, told]] of heard.entries()) {
    if (i % 1000 === 999) yield;
    if (told.by !== null && told.words && !lent.has(`${told.by} ${entry.day}`)) put(its.by, told.by, entry);
    const where = told.group ?? told.to ?? told.by;
    if (told.mine && where !== null) put(its.mine, where, entry);
    if (told.by !== null && told.group) { const had = its.groups.get(told.by); if (had) had.add(told.group); else its.groups.set(told.by, new Set([told.group])); }
  }
  return its;
});
export const talkOf = (found: Entry[]): Talk => talk({ found });
/** The same ahead of a question, with stops (readahead.ts). */
export const readTalk = (life: { found: Entry[] }): Generator<void, void> => talk.ahead(life);

/** "This is Gwen from Theo's phone": that day the words are hers. */
const LENT = /(?<!\p{L})(?:it'?s|this is) \p{L}+,? (?:writing |texting )?(?:on|from|using|with) .{0,25}phone(?!\p{L})|(?<!\p{L})(?:это|пишет) \p{L}+,? с (?:\p{L}+ )?телефона/iu;

type Speaker = { /** "eye" of "the eye doctor" */ kind?: string[]; /** the names of their chats, the one I write with most first */ names: string[]; who: Who | null; /** "the doctor", who writes no line here */ role: RegExp | null };
const ROLES: [RegExp, RegExp][] = [
  [/^(?:doctor|doc|dr|врач\p{L}*|доктор\p{L}*)$/u, /(?<!\p{L})(?:doctor|doc|dr|врач\p{L}*|доктор\p{L}*)(?!\p{L})/iu],
  ...['dentist|стоматолог\\p{L}*', 'cardiologist|кардиолог\\p{L}*', 'therapist|терапевт\\p{L}*|психолог\\p{L}*', 'vet|ветеринар\\p{L}*', 'landlord|landlady|хозя\\p{L}+', 'teacher|учител\\p{L}+', 'lawyer|юрист\\p{L}*|адвокат\\p{L}*', 'boss|начальни\\p{L}+|босс\\p{L}*', 'surgeon|хирург\\p{L}*', 'mechanic|механик\\p{L}*', 'nurse|медсестр\\p{L}+', 'neighbor|сосед\\p{L}*', 'coach|trainer|тренер\\p{L}*', 'priest|pastor|священник\\p{L}*']
    .map((one): [RegExp, RegExp] => [new RegExp(`^(?:${one})$`, 'u'), new RegExp(`(?<!\\p{L})(?:${one})(?!\\p{L})`, 'iu')]),
];
/** "Coach Ivo", «Зоя», "my sister", "the dentist": who is meant, by a chat or a group they write in. */
function speakerIn(said: string, life: LeadLife, marks: Marks): Speaker | null {
  const typed = said.replace(/^(?:my|our|the|мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3}) /u, '').split(' ').filter(Boolean);
  if (!typed.length || typed.length > 4) return null;
  const { by } = talkOf(life.found);
  // «зоя климова», and my chats have "Zoya Klimova"
  if (typed.length > 1 && typed.length < 4 && typed.every((word) => word.length > 2 && kinOf(word) === null)) {
    const full = life.people.filter(({ name, group }) => !group && !marks.quiet.has(name) && ((parts) => parts.length > 1 && typed.every((word) => parts.some((part) => low(part) === word || sameName(part, word) || isPetOf(part, word))))(name.match(/\p{L}{2,}/gu) ?? []));
    if (full.length === 1) return { names: [full[0].name], who: { at: new Set(), said: typed[0], from: 0, to: 0, name: full[0].name, first: firstOf(full[0].name) }, role: null };
  }
  const whos = whosIn(typed, life, marks);
  if (whos.some(({ me }) => me) || whos.length > 1) return null;
  const [who] = whos.filter(isNamed);
  if (who?.of && !who.first) return null;
  if (who?.name) return { names: [who.name, ...sameOne(who.name, life)], who, role: null };
  // «Зоя», and my chats have "Zoya"
  const chat = typed.length === 1 && kinOf(typed[0]) === null ? chatOf(typed[0], life, marks) : null;
  if (chat) return { names: [chat, ...sameOne(chat, life)], who: { ...(who ?? { at: new Set<number>(), said: typed[0], from: 0, to: 0 }), name: chat, first: firstOf(chat) }, role: null };
  // somebody of a group: every word of theirs that was typed is in the name they write under
  const parts = [...by.keys()].map((name) => ({ name, words: low(name).match(/\p{L}+/gu) ?? [] }));
  const all = parts.filter(({ words }) => typed.every((word) => words.some((one) => one === word || (word.length > 2 && kinOf(one) === null && (sameName(one, word) || isPetOf(one, word))))));
  if (all.length && all.length < 4) return { names: all.map(({ name }) => name).sort((a, b) => (by.get(b) as Entry[]).length - (by.get(a) as Entry[]).length), who: who ?? null, role: null };
  const last = typed[typed.length - 1];
  const role = ROLES.find(([is]) => is.test(last))?.[1] ?? null;
  if (role) return typed.length < 4 ? { names: [], who: null, role, kind: typed.slice(0, -1) } : null;
  return who ? { names: [], who, role: null } : null;
}
/** The chat with somebody by their first name in the other alphabet: the only one, or the one I write with far more than with the others. */
function chatOf(said: string, life: LeadLife, marks: Marks): string | null {
  if (said.length < 3 || ru.COMMON.has(said) || EMPTY.has(said)) return null;
  const all = life.people.filter(({ name, group }) => !group && !marks.quiet.has(name) && ru.isCyrillic(firstOf(name)) !== ru.isCyrillic(said) && sameName(firstOf(name), said)).sort((a, b) => b.messages - a.messages);
  return all.length === 1 || (all.length > 1 && all[0].messages > 10 * all[1].messages) ? all[0].name : null;
}
/** "Gwen" and "Instagram · Gwen Hart": the same first name, and only one of them has a last name. */
function sameOne(name: string, life: LeadLife): string[] {
  const first = firstOf(name);
  const others = life.people.filter((one) => !one.group && one.name !== name && low(firstOf(one.name)) === low(first));
  const bare = low(name) === low(first);
  return bare && others.length === 1 ? others.map((one) => one.name) : [];
}

// ---------- what is asked about ----------

type Topic = { whos: Who[]; things: Thing[]; text: string };
/** "the flood", «ремонт в ванной», "Gwen": the people and the things of a part of the question. */
function topicOf(text: string, life: LeadLife, marks: Marks): Topic | null {
  const words = text.split(' ').filter(Boolean);
  if (!words.length || words.length > 10) return null;
  let whos = whosIn(words, life, marks);
  // «соседка уехала»: a word that opens a line with a capital letter is no name
  const plain = whos.filter((who) => !who.me && !who.name && !who.kin && (!isNamed(who) || ru.COMMON.has(who.said))).map(({ said }) => said);
  if (plain.length) whos = whosIn(words.map((word) => (plain.includes(word) ? '·' : word)), life, marks);
  const { things, short } = thingsIn(text, words, whos);
  const its = { whos: whos.filter(isNamed).slice(0, 2), things: things.filter(({ stem }) => !ASKING.has(stem)).slice(0, 4), text };
  return short || (!its.whos.length && !its.things.length) ? null : its;
}
const ENDS = /(?<=[.!?…)]) |(?<=[\p{Ll}\p{N}]) (?=\p{Lu})/gu;
/** Messages sent one after the other stand in one line here: each sentence, and each new beginning that isn't a name. */
export function unitsOf(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  for (const { index } of text.matchAll(ENDS)) {
    const next = /^\p{Lu}\p{L}*/u.exec(text.slice(index + 1))?.[0];
    if (/[\p{Ll}\p{N}]/u.test(text[index - 1]) && next && !(next.length === 1 || EMPTY.has(low(next)) || ru.COMMON.has(low(next)))) continue;
    out.push(text.slice(start, index).trim());
    start = index + 1;
  }
  out.push(text.slice(start).trim());
  return out.filter((one) => /[\p{L}\d]/u.test(one));
}
/** "развитие" shares four letters with «развелась» and nothing else: the same root has five of them. */
function likeness(thing: Thing, stem: string): number {
  const how = alike(thing.stem, thing.root, thing.groups, stem);
  if (how < 0.8 || how === 1) return how;
  let n = 0;
  while (n < stem.length && stem[n] === thing.stem[n]) n += 1;
  return n >= Math.min(5, stem.length, thing.stem.length) ? how : 0.5;
}
type Fit = { /** 1 when it is said in the same words */ how: number; at: number; units: string[]; unit: string };
/** Where in a text all of a topic stands close together, or null. */
function fits(topic: Topic, text: string): Fit | null {
  if (!text) return null;
  const units = unitsOf(text);
  let best: Fit | null = null;
  for (let i = 0; i < units.length; i++) {
    for (const more of [0, 1]) {
      if (i + more >= units.length) break;
      const unit = more ? `${units[i]} ${units[i + 1]}` : units[i];
      if (!topic.whos.every((who) => namesThem(who, unit))) continue;
      const stems = stemsOf(unit);
      const hows = topic.things.map((thing) => (thing.number ? (new RegExp(`(?<!\\d)${thing.number}(?!\\d)`, 'u').test(unit) ? 1 : 0) : Math.max(0, ...stems.map((stem) => likeness(thing, stem)))));
      if (hows.some((how, n) => !how && !(hows.length > 1 && topic.things.some((thing, m) => m !== n && (thing.number?.length ?? 0) > 2 && hows[m])))) continue;
      const how = hows.some((one) => !one) ? 0.7 - more * 0.05 : (hows.reduce((sum, one) => sum + one, 0) + topic.whos.length) / (hows.length + topic.whos.length) - more * 0.05;
      if (!best || how > best.how + 0.01) best = { how, at: i, units, unit };
    }
  }
  return best;
}
/** "My wrist" is told by a line with "my wrist" or "your wrist" in it before one that only has the word in a list. */
function ofMine(topic: Topic, unit: string): number {
  const its = /(?<!\p{L})(?:my|мо[ийеяюё]\p{L}{0,2}) (\p{L}{3,})/u.exec(topic.text)?.[1];
  return its && new RegExp(`(?<!\\p{L})(?:my|your|ur|мо[ийеяюё]\\p{L}{0,2}|тво\\p{L}{1,3}) (?:\\p{L}+ )?${its.slice(0, Math.max(3, its.length - 2))}`, 'iu').test(unit) ? 0.5 : 0;
}
/** Asked of my mom, and theirs says "my mom": that is their own. */
const OWNED = /(?<!\p{L})(?:my|мо[ийеяюё]\p{L}{0,2}) (?:\p{L}+ )?(\p{L}{3,})/giu;
function theirOwn(topic: Topic, unit: string): boolean {
  if (!/(?:^| )(?:my|мо[ийеяюё]\p{L}{0,2}) /u.test(topic.text)) return false;
  return [...unit.matchAll(OWNED)].some(([said]) => said.split(' ').slice(1).some((word) => topic.whos.some((who) => namesThem(who, word)) || stemsOf(word).some((stem) => topic.things.some((thing) => likeness(thing, stem) >= 0.8))));
}
/** The lines of a number of three digits and more, once for a life: the index of words leaves numbers out. */
const NUMBERS = new WeakMap<Entry[], Map<string, Entry[]>>();
function numbersOf(found: Entry[]): Map<string, Entry[]> {
  let its = NUMBERS.get(found);
  if (!its) {
    NUMBERS.set(found, (its = new Map()));
    for (const entry of found) if (entry.kind === 'chat' || entry.kind === 'calendar' || OWN.has(entry.kind)) for (const number of new Set(entry.text.match(/(?<!\d)\d{3,}(?!\d)/gu) ?? [])) { const had = its.get(number); if (had) had.push(entry); else its.set(number, [entry]); }
  }
  return its;
}
/** The lines that may have a topic in them, by the index; null when it only names somebody. */
function linesOf(topic: Topic, found: Entry[]): Set<Entry> | null {
  // "when I scored 431": the line may be the number alone
  const number = topic.things.find((thing) => (thing.number?.length ?? 0) > 2 && !/^(?:19|20)\d\d$/u.test(thing.number as string))?.number;
  if (number) return new Set(numbersOf(found).get(number) ?? []);
  const sets = linesOfThings(topic.things.filter(({ number }) => !number), found).sort((a, b) => a.size - b.size);
  if (!sets.length) return topic.whos.length ? new Set(topic.whos.flatMap((who) => naming(who, found))) : null;
  return new Set([...sets[0].keys()].filter((entry) => sets.every((one) => one.has(entry))));
}
/** The lines with somebody's name in them, in any form of it and in both alphabets. */
function naming(who: Who, found: Entry[], among?: Set<Entry>): Entry[] {
  const first = who.first ?? (who.name ? firstOf(who.name) : null);
  const kin = kinOf(who.said) ?? (who.name ? kinOf(firstOf(who.name)) : null);
  const forms = new Set([...(first ? [low(first), low(ru.cyrillic(low(first))), low(ru.latin(low(first)))].flatMap(cases) : []), ...(kin && !who.of ? kinWords(kin) : [])]);
  const stems = new Set([...forms].filter((form) => form.length > 1).flatMap((form) => stemsOf(form)));
  return [false, true].flatMap((chats) => linesWith(found, stems, chats)).filter((entry) => (!among || among.has(entry)) && namesThem(who, bodyOf(entry)));
}
const bodyOf = (entry: Entry): string => { const told = toldOf(entry); return told ? `${told.words} ${told.mine}` : entry.text; };

// ---------- a line worth quoting ----------

const ASKS = /\?\s*$|^(?:(?:hey|so|and|ok|а|и|ну|мам|пап) )?(?:where|when|what|whats|who|why|how|which|did|do|does|is|are|can|could|have|has|где|когда|что|кто|как|какой|какая|какое|какие|сколько|куда|почему|зачем)(?!\p{L})/iu;
/** How often somebody wrote the very same: "good morning" of every day says nothing of this one. */
const OFTEN = new WeakMap<Entry[], Map<string, number>>();
function timesSaid(entries: Entry[]): Map<string, number> {
  let its = OFTEN.get(entries);
  if (!its) { OFTEN.set(entries, (its = new Map())); for (const entry of entries) { const key = low(toldOf(entry)?.words ?? '').replace(/[^\p{L}\p{N} ]/gu, ''); its.set(key, (its.get(key) ?? 0) + 1); } }
  return its;
}
const usual = (entry: Entry, entries: Entry[]): boolean => (timesSaid(entries).get(low(toldOf(entry)?.words ?? '').replace(/[^\p{L}\p{N} ]/gu, '')) ?? 0) > 2;
const wordCount = (text: string) => text.match(/\p{L}{2,}/gu)?.length ?? 0;

const quoted = (text: string, russian: boolean) => (russian ? `«${text.replace(/[.]+$/u, '')}»` : `“${text}”`);
/** A long message by the part of it that has what was asked. */
function cut(text: string, most: number, topic: Topic | string | null): string {
  const words = text.trim().split(/\s+/u);
  if (words.length <= most) return text.trim();
  const before = typeof topic === 'string' ? text.slice(0, Math.max(0, text.indexOf(topic))) : topic ? ((fit) => fit?.units.slice(0, fit.at).join(' ') ?? '')(fits(topic, text)) : '';
  let from = before.split(/\s+/u).filter(Boolean).length;
  // a burst without a stop in it: begin a little before the word that was asked for
  if (topic && typeof topic !== 'string') {
    const at = words.findIndex((word, i) => i >= from && (topic.whos.some((who) => namesThem(who, word)) || (topic.things.length > 0 && stemsOf(word).some((stem) => topic.things.some((thing) => likeness(thing, stem) >= 0.8)))));
    if (at > from + most - 4) from = at - 8;
  }
  if (from + 3 >= words.length) from = Math.max(0, words.length - most);
  const until = Math.min(words.length, from + most);
  return `${from ? '…' : ''}${words.slice(from, until).join(' ')}${until < words.length ? '…' : ''}`;
}
const dateOf = (day: string, russian: boolean) => (russian ? ru.date(when(day)) : when(day));
/** One line by the part of it that was asked for: my words alone where theirs before them are about something else. */
function sayLine(entry: Entry, topic: Topic | string | null, side: 'mine' | 'theirs', russian: boolean): string {
  const told = toldOf(entry);
  if (!told) return phrase(entry, russian);
  const day = dateOf(entry.day, russian);
  if (side === 'mine') {
    const to = told.group ?? told.to ?? told.by;
    const words = quoted(cut(told.mine, 24, topic), russian);
    return russian ? `${day}, мои слова (${to}): ${words}` : `On ${day} I wrote ${told.group ? 'in' : 'to'} ${to}: ${words}`;
  }
  const answer = told.mine && wordCount(told.mine) > 1 && entry.wrote === undefined ? quoted(cut(told.mine, 12, topic), russian) : '';
  const words = quoted(cut(told.words, 24, topic), russian);
  const wrote = entry.wrote ? dateOf(entry.wrote, russian) : entry.wrote === null ? null : day;
  if (russian) return `${wrote ? `${wrote}, ` : ''}${told.by}${told.group ? ` (${told.group})` : ''}: ${words}${answer ? `, мой ответ: ${answer}` : ''}`;
  return `${wrote ? `On ${wrote} ` : ''}${told.by} wrote${told.group ? ` in ${told.group}` : ''}: ${words}${answer ? ` I answered: ${answer}` : ''}`;
}
/** A post or a note of mine by the sentence that has it. */
const ownLine = (entry: Entry, around: Topic | string, russian: boolean): string => (russian ? `${dateOf(entry.day, true)}, мои слова: ${quoted(cut(entry.text, 24, around), true)}` : `On ${dateOf(entry.day, false)} I wrote: ${quoted(cut(entry.text, 24, around), false)}`);
/** My line, and what somebody wrote to it. */
function withReply(line: Entry, reply: Entry, topic: Topic, russian: boolean): string {
  const back = toldOf(reply) as Told;
  const told = toldOf(line);
  const days = dayNumber(reply.day) - dayNumber(line.day);
  const words = quoted(cut(back.words, 24, null), russian);
  const mine = told ? (told.mine && fits(topic, told.mine) ? told.mine : told.by === null ? told.mine : told.words) : line.text;
  const ours = !told || mine === told.mine;
  // "On May 3 Theo wrote: … I answered: …", and what he wrote then
  if (told?.by && told.mine && ours && told.by === back.by && told.words && line.wrote === undefined) return `${sayLine(line, topic, 'theirs', russian)}${russian ? '. Потом' : ' Then'} ${back.by}${russian ? ':' : ' wrote:'} ${words}`;
  if (russian) {
    const after = days > 1 ? dateOf(reply.day, true) : days === 1 ? 'На следующий день' : 'В тот же день';
    return `${dateOf(line.day, true)}, ${line.kind === 'calendar' ? 'в моём календаре' : ours ? `мои слова${told?.to || told?.group ? ` (${told.to ?? told.group})` : ''}` : told?.by}: ${quoted(cut(mine, 18, topic), true)}. ${after}, ${back.by}: ${words}`;
  }
  const after = days > 1 ? `On ${when(reply.day)}` : days === 1 ? 'The next day' : 'That day';
  const said = line.kind === 'calendar' ? 'my calendar says:' : ours ? `I wrote${told?.to ? ` to ${told.to}` : told?.group ? ` in ${told.group}` : ''}:` : `${told?.by} wrote${told?.group ? ` in ${told.group}` : ''}:`;
  return `On ${when(line.day)}${line.kind === 'calendar' ? ',' : ''} ${said} ${quoted(cut(mine, 18, topic), false)} ${after} ${back.by} wrote: ${words}`;
}
const answered = (say: string, lines: Entry[], uses: Entry[], from: Answered['from'] = 'chats', day?: string): FromLines => ({ reply: { kind: 'answer', sure: true, from, say, lines: lines.slice(0, 3), rest: lines.slice(3, 10), ...(day ? { day } : {}) } as Reply, uses });
const NOTHING = (russian: boolean, rest: Entry[] = []): FromLines => ({ reply: { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: rest.slice(0, 4), sure: true }, uses: [] });

/** The same, and no other wording of the question is tried: «живет» is no "live". */
const nowhere = (russian: boolean): FromLines => { const { reply, uses } = NOTHING(russian); return { reply: reply.kind === 'unknown' ? { ...reply, settled: true } : reply, uses }; };

// ---------- what they said about it, or when it happened ----------

/** Said to news of mine: a word for me, or for whoever it is about. */
const TO_NEWS = /(?<!\p{L})(?:sorry|condolenc\p{L}*|here for you|with you|i'?m here|i am here|take the time|take your time|sending (?:you )?(?:love|hugs?)|hugs?|thinking of you|oh (?:no|my|sof|honey|sweetie|babe)|omg|wow|no{2,}|yay+|congrat\p{L}*|proud|so happy|happy for you|finally|about time|que bueno|felicidades|lo siento|i told you|told you|calling you|call me|want me to come|good for you|deserve|you got this|соболезн\p{L}*|держи\p{L}*|обнима\p{L}+|я с тобой|я рядом|поздравля\p{L}+|ура+|горжусь|молодец|умниц\p{L}+|боже|господи|ужас\p{L}*|кошмар\p{L}*|жаль|бедн\p{L}+|ничего себе|ого+|офиге\p{L}+|охрен\p{L}+|наконец|правильно|не пережива\p{L}*|все будет хорошо|рад[аы]?|слава богу|супер)(?!\p{L})/iu;
const OF_THIRD = /(?<!\p{L})(?:he|she|him|her|his|they|them|hes|shes|он|она|они|его|ее|её|ему|ей|им|их|ним|ней)(?!\p{L})/iu;
/** Somebody has passed away, in the words people use for it: "she's gone", «ушла от нас». */
const GONE = /(?<!\p{L})(?:died|passed|(?:is|has|s) gone|left us|didn'?t make it|se (?:nos )?fue|falleci[oó]|muri[oó]|умер\p{L}*|скончал\p{L}+|не стало|ушл?[аё]?л? от нас|погиб\p{L}*|ушел из жизни|ушла из жизни)(?!\p{L})/iu;
const OF_DEATH = /(?<!\p{L})(?:die|died|dies|dead|death|passed|passing|funeral|умер\p{L}*|смерт\p{L}*|скончал\p{L}+|не стало|погиб\p{L}*|похорон\p{L}*)(?!\p{L})/u;

const CONDOLES = /(?<!\p{L})(?:sorry|condolenc\p{L}*|loss|rest in peace|rip|thinking of you|here for you|lo siento|соболезн\p{L}*|держи\p{L}*|царств\p{L}+|светл\p{L}+ память|я с тобой|я рядом|обнима\p{L}+)(?!\p{L})/iu;

type Hidden = (entry: Entry) => boolean;
type Said = { line: Entry; reply?: Entry; side?: 'mine' | 'theirs'; score: number };
const bestOf = (all: Said[]): Said | null => all.sort((a, b) => b.score - a.score || (a.line.day < b.line.day ? 1 : -1))[0] ?? null;

const sameWords = (one: string, other: string): number => { const its = new Set(stemsOf(other)); return stemsOf(one).filter((stem) => stem.length > 3 && !EMPTY.has(stem) && its.has(stem)).length; };
/** How much a message sounds like it was written to another one: its words again, a word for the news, "he" and "she". */
const toIt = (line: string, back: string, soon: boolean): number => Math.min(1, sameWords(line, back)) + (TO_NEWS.test(back) ? 1 : 0) + (OF_THIRD.test(back) ? 0.6 : 0) + (/\?\?|[!?]{3}/u.test(back) ? 0.4 : 0) + (soon ? 0.4 : 0);
/** What came from them to a line, in the same chat, that day or the next. */
function replyTo(line: Entry, speaker: Speaker, life: LeadLife, hidden: Hidden): { reply: Entry; to: number } | null {
  const told = toldOf(line);
  if (!told) return null;
  const { by } = talkOf(life.found);
  const { after, before } = around(line, life.found, 6, 8);
  const text = told.mine || told.words;
  const all: { reply: Entry; to: number }[] = [];
  const add = (reply: Entry, soon: boolean) => {
    const its = toldOf(reply);
    if (!its?.by || !speaker.names.includes(its.by) || wordCount(its.words) < 1 || hidden(reply) || usual(reply, by.get(its.by) as Entry[])) return;
    const to = toIt(text, its.words, soon);
    // the next day it has to sound like an answer
    if (reply.day === line.day ? to >= 0.4 || wordCount(its.words) > 2 : to >= 1) all.push({ reply, to: to - (reply.day === line.day ? 0 : 0.5) });
  };
  after.forEach((one, i) => add(one, i === 0));
  // what I answered and what stayed alone are kept apart: the message I told it in may stand after the ones that came to it
  if (told.by === null && !told.group) before.filter((one) => one.day === line.day).forEach((one) => add(one, false));
  return all.sort((a, b) => b.to - a.to)[0] ?? null;
}

/** Their own words with it, what they wrote to mine about it, and what I wrote of their words. */
function saidAbout(speaker: Speaker, topic: Topic, verb: string, inTime: ((day: string) => boolean) | null, life: LeadLife, hidden: Hidden): { best: Said; rest: Entry[] } | null {
  const { found, today } = life;
  const { by, groups } = talkOf(found);
  const some = linesOf(topic, found);
  if (!some) return null;
  const all: Said[] = [];
  const ask = /^(?:ask|спр)/u.test(verb);
  const fine = (entry: Entry) => entry.day.length === 10 && entry.day <= today && (!inTime || inTime(entry.day)) && !hidden(entry);
  const names = new Set(speaker.names);
  const rooms = new Set(speaker.names.flatMap((name) => [...(groups.get(name) ?? [])]));
  const alone = topic.things.length + topic.whos.length === 1;
  const naming_ = new Set(speaker.who ? naming(speaker.who, found, some) : speaker.role ? [...some].filter((entry) => speaker.role?.test(bodyOf(entry))) : []);
  const near = [...some].filter((entry) => { const told = toldOf(entry); return naming_.has(entry) || (told && (names.has(told.by ?? '') || names.has(told.to ?? '') || (told.group && rooms.has(told.group)))); });
  for (const entry of near.slice(-1500)) {
    if (!fine(entry)) continue;
    const told = toldOf(entry);
    const theirs = told?.by && names.has(told.by) ? fits(topic, told.words) : null;
    const entries = told?.by ? by.get(told.by) ?? [] : [];
    // one word for the same thing says too little by itself
    if (theirs && told && theirs.how >= (alone ? 0.8 : 0.7) && !theirOwn(topic, theirs.unit)) {
      const asks = ASKS.test(theirs.unit);
      const next = asks && !ask && theirs.units.length < 2 ? replyTo(entry, speaker, life, hidden)?.reply ?? null : null;
      const one = next && !ASKS.test(toldOf(next)?.words ?? '') ? next : undefined;
      all.push({ line: entry, reply: one, score: 3 * theirs.how + ofMine(topic, theirs.unit) + (asks === ask ? 0.6 : 0) + (one ? 0.4 : 0) + Math.min(0.6, wordCount(theirs.unit) / 16) - (usual(entry, entries) ? 1.5 : 0) });
      continue;
    }
    if (ask) continue;
    const mine = told ? (told.mine ? fits(topic, told.mine) : null) : OWN.has(entry.kind) ? fits(topic, entry.text) : null;
    if (mine && mine.how >= 0.7) {
      // "there is room for two canoes" and my "so I can leave mine at yours"
      if (told?.by && names.has(told.by) && wordCount(told.words) > 2 && wordCount(told.words) < 40 && wordCount(told.mine) < 25 && !usual(entry, entries) && !/\?\s*$/u.test(told.words) && (/\?/u.test(mine.unit) || TO_THEM.test(mine.unit))) { all.push({ line: entry, side: 'theirs', score: 2.8 * mine.how }); continue; }
      if (reported(speaker, told ? told.mine : entry.text, mine)) { all.push({ line: entry, side: 'mine', score: 2.7 * mine.how + ofMine(topic, mine.unit) }); continue; }
    }
    const anybody = told?.group && rooms.has(told.group) ? fits(topic, bodyOf(entry)) : null;
    const anchor = told && (told.to !== null || told.by !== null) && !told.group && names.has((told.to ?? told.by) as string) ? mine : anybody;
    if (anchor && anchor.how >= 0.7) {
      const back = replyTo(entry, speaker, life, hidden);
      const said = back && toldOf(back.reply)?.words;
      if (back && said && back.to >= 0.4 && wordCount(said) > 1 && (!ASKS.test(said) || back.to >= 1)) all.push({ line: entry, reply: back.reply, score: 2.1 * anchor.how + Math.min(0.6, back.to / 3) - (NOT_DONE.test(anchor.unit) ? 0.3 : 0) });
    }
  }
  const best = bestOf(all);
  return best && { best, rest: all.filter((one) => one !== best).map(({ line }) => line) };
}
const TO_THEM = /(?<!\p{L})(?:you|u|your|ur|ты|теб\p{L}|тво\p{L}+|вы|вас|вам)(?!\p{L})/iu;
const TELLS = '(?:says?|said|told|tells|asked|asks|thinks?|thought|wrote|writes|texted|answered|suggest\\p{L}*|recommend\\p{L}*|advised|warned|promised|сказал\\p{L}*|говорит|говорил\\p{L}*|спросил\\p{L}*|спрашива\\p{L}+|написал\\p{L}*|пишет|писал\\p{L}*|считает|думает|посоветовал\\p{L}*|советует|предложил\\p{L}*|ответил\\p{L}*|просил\\p{L}*|попросил\\p{L}*|рассказал\\p{L}*|обещал\\p{L}*|пообещал\\p{L}*)';
const TELL_AFTER = new RegExp(`^(?:['’]s)?(?:\\s\\p{L}+){0,2}\\s${TELLS}(?!\\p{L})`, 'iu');
const TELL_BEFORE = new RegExp(`(?<!\\p{L})${TELLS}(?:\\s\\p{L}+)?\\s$`, 'iu');
/** "the vet says it's only a sprain", «мастер сказал, что ремонт подождёт»: their words in a line of mine, near what is asked about. */
function reported(speaker: Speaker, text: string, near: Fit | null): boolean {
  const some = near ? near.units.slice(Math.max(0, near.at - 1), near.at + 2) : unitsOf(text);
  return some.some((unit) => [...unit.matchAll(/\p{L}+/gu)].some(({ 0: word, index }) => {
    if (speaker.role ? !speaker.role.test(word) : !speaker.who || !namesThem(speaker.who, word)) return false;
    return TELL_AFTER.test(unit.slice(index + word.length)) || TELL_BEFORE.test(unit.slice(0, index));
  }));
}

const reportedBy = (role: RegExp, unit: string): boolean => { const at = role.exec(unit); return !!at && (TELL_AFTER.test(unit.slice(at.index + at[0].length)) || TELL_BEFORE.test(unit.slice(0, at.index))); };

/** The days something happened by the lines that tell it, mine first. */
function daysOf(topic: Topic, life: LeadLife, hidden: Hidden): { line: Entry; how: number }[] {
  const { found, today } = life;
  const death = OF_DEATH.test(topic.text);
  const some = linesOf(topic, found) ?? new Set<Entry>();
  const all: { line: Entry; how: number }[] = [];
  // a word of a thousand lines is no event
  if (some.size > 1500) return all;
  const mineOnly = /(?<!\p{L})(?:i|my|me|we|our|я|меня|мне|мы|нас|мо\p{L}{1,2})(?!\p{L})/u.test(topic.text);
  // "when I found work": "that will work" is another one
  const verb = topic.things.length === 1 && !topic.whos.length && !death ? (topic.text.match(/\p{L}{3,}/gu) ?? []).filter((word) => !PLAIN.has(word) && !fits({ whos: [], things: topic.things, text: '' }, word)) : [];
  for (const entry of some) {
    if (entry.day.length !== 10 || entry.day > today || hidden(entry)) continue;
    const told = toldOf(entry);
    if (!told && !OWN.has(entry.kind) && entry.kind !== 'calendar') continue;
    const mine = told ? (told.mine ? fits(topic, told.mine) : null) : fits(topic, entry.text);
    const theirs = !mine && told?.words && topic.whos.length ? fits(topic, told.words) : null;
    // "any luck with the exam" "failed it": my answer is the news
    const answer = !mine && !theirs && told?.by && !told.group && wordCount(told.mine) > 1 && !ASKS.test(told.mine) ? fits(topic, told.words) : null;
    if (answer && answer.how > 0.75 && !death) { all.push({ line: entry, how: answer.how }); continue; }
    const fit = mine ?? theirs;
    if (!fit || fit.how < 0.55 || ASKS.test(fit.unit) || NOT_DONE.test(fit.unit) || (mineOnly && !theirs && TO_THEM.test(fit.unit)) || !verb.every((word) => low(fit.unit).includes(word.slice(0, Math.max(3, word.length - 2))))) continue;
    // "when he passed away": of somebody, and no phone
    if (death && !(GONE.test(fit.unit) && (topic.whos.length > 0 || (fit.unit.match(/\p{L}+/gu) ?? []).some((word) => kinOf(word) !== null)))) continue;
    all.push({ line: entry, how: fit.how + (mine ? 0.3 : 0) });
  }
  // the first to tell it stands nearest to the day; what is told again years later doesn't
  return all.sort((a, b) => (Math.abs(a.how - b.how) > 0.12 ? b.how - a.how : a.line.day < b.line.day ? -1 : 1));
}

const PLAIN = new Set('the and she him her his our was were had has have that this then when with from for about into onto out his its been being just first last new old day time все всё это как мне меня нас нам они она его был была было были уже еще первый последний'.split(' '));
/** "When I told her about the flood": what I told is what is looked for. */
const TOLD_OF = /^(?:i |we |я |мы )?(?:(?:first|finally|впервые|наконец) )?(?:told|texted|wrote|messaged|asked|said|сказал\p{L}*|рассказал\p{L}*|написал\p{L}*|призна\p{L}+|сообщил\p{L}*|спросил\p{L}*|показал\p{L}*)(?: to)?(?: (?:him|her|them|it|ему|ей|им))?(?: (?:about|that|of|if|про|о|об|что|to))?(?!\p{L}) ?/u;
/** What they wrote when it happened: to the line where I told them, or in the days after it. */
function saidWhen(speaker: Speaker, event: string, life: LeadLife, marks: Marks, hidden: Hidden): { best: Said | null; topic: Topic; rest: Entry[] } | null {
  const topic = topicOf(event.replace(TOLD_OF, '') || event, life, marks);
  if (!topic || !speaker.names.length) return null;
  const { by } = talkOf(life.found);
  const names = new Set(speaker.names);
  const days = daysOf(topic, life, hidden).slice(0, 40);
  const all: Said[] = [];
  const nearby: Entry[] = [];
  days.forEach(({ line, how }, n) => {
    const told = toldOf(line);
    const direct = told && names.has((told.to ?? told.by) as string) ? replyTo(line, speaker, life, hidden) : told?.group && speaker.names.some((name) => talkOf(life.found).groups.get(name)?.has(told.group as string)) ? replyTo(line, speaker, life, hidden) : null;
    const until = addDays(line.day, 2);
    for (const name of speaker.names) for (const entry of between(by.get(name) ?? [], line.day, until)) {
      const its = toldOf(entry) as Told;
      if (hidden(entry) || !its.words) continue;
      if (n < 3 && nearby.length < 4 && !nearby.includes(entry)) nearby.push(entry);
      if (usual(entry, by.get(name) as Entry[]) || wordCount(its.words) < 2 || LINK.test(its.words)) continue;
      // told to them by another line of mine about the same: "the kitchen is under water"
      const [last] = around(entry, life.found, 1, 0).before.slice(-1);
      const mine = `${last && toldOf(last)?.by === null ? toldOf(last)?.mine : ''} ${its.mine}`;
      const same = topic.whos.some((who) => !names.has(who.name ?? '') && namesThem(who, mine)) || (topic.things.length > 0 && !!fits({ ...topic, whos: [] }, mine));
      const about = (TO_NEWS.test(its.words) ? 1 : 0) + (topic.whos.length > 0 || OF_DEATH.test(topic.text) ? (OF_THIRD.test(its.words) || topic.whos.some((who) => namesThem(who, its.words)) ? 0.8 : 0) : 0) + (topic.things.length && fits({ ...topic, whos: [] }, its.words) ? 0.8 : 0) + (entry === direct?.reply ? 0.6 + Math.min(1, direct.to / 2) : 0) + (same ? 0.9 : 0);
      // an answer in our chat to what I told, a word for the bereaved, or their own words about it: another day's chatter is none of them
      const to = entry === direct?.reply || same;
      const names_ = (topic.whos.length > 0 && topic.whos.some((who) => !names.has(who.name ?? '') && namesThem(who, its.words))) || (topic.things.length > 0 && !!fits({ ...topic, whos: [] }, its.words));
      if (about < 0.8 || how < (to ? 0.6 : 0.85) || !(to || names_ || (OF_DEATH.test(topic.text) && CONDOLES.test(its.words)))) continue;
      all.push({ line: to ? line : entry, reply: entry, score: how * 2 + about - (dayNumber(entry.day) - dayNumber(line.day)) * 0.2 - n * 0.02 - (ASKS.test(its.words) && !TO_NEWS.test(its.words) ? 0.4 : 0) + Math.min(0.4, wordCount(its.words) / 30) });
    }
  });
  return { best: bestOf(all), topic, rest: nearby };
}
/** The entries of these days; they stand in the order of their days. */
function between(entries: Entry[], from: string, until: string): Entry[] {
  let [lowest, high] = [0, entries.length];
  while (lowest < high) { const middle = (lowest + high) >> 1; if (entries[middle].day < from) lowest = middle + 1; else high = middle; }
  const out: Entry[] = [];
  for (let i = lowest; i < entries.length && entries[i].day <= until && out.length < 60; i++) out.push(entries[i]);
  return out;
}

// ---------- the question ----------

const LEAD_IN = /^(?:(?:so|and|but|ok|okay|hey|wait|а|и|ну|так|слушай|напомни|remind me|tell me|do you (?:know|remember)|помнишь) )+/u;
const VERB = 'say|says|said|saying|tell|tells|told|write|writes|wrote|text|texted|think|thinks|thought|answer|answered|reply|replied|ask|asked|asking|respond|responded|react|mention|mentioned|suggest|suggested|recommend|recommended|promise|promised|warn|warned';
const SAID = new RegExp(`^(?:what|wat|what all|how)(?: (?:did|does|do|has|have|had|was|is))? (?<who>.+?) (?:(?:ever|really|actually|always|just|even|first) )?(?<verb>${VERB})(?: (?:to )?(?:me|us|back))*(?: (?:about|abt|on|of|regarding|re) (?<about>.+?))?(?: (?:when|after|once|the (?:day|night|time)(?: that)?) (?<when>.+))?$`, 'u');
const I_SAID = new RegExp(`^(?:what|how)(?: (?:did|have))? (?:i|we) (?:(?:ever|last|first|just) )?(?<verb>${VERB})(?: to)? (?<to>.+?)(?: (?:about|abt|on|of|regarding|re) (?<about>.+?))?(?: (?:when|after) (?<when>.+))?$`, 'u');
const VERB_RU = 'сказал|говорил|говорит|написал|писал|пишет|ответил|отвечал|спросил|спрашивал|думал|думает|советовал|посоветовал|рассказал|рассказывал|обещал|пообещал|предложил';
const SAID_RU = new RegExp(`^(?<head>(?:.+ )?)(?<verb>(?:${VERB_RU})\\p{L}{0,2})(?<tail>(?: .+)?)$`, 'u');
const ABOUT_RU = / (?:про|о|об|обо|насчет|по поводу) (?<about>.+)$/u;
const WHEN_RU = / (?:когда|после того как|в тот день когда|в день когда) (?<when>.+)$/u;
type Asked = { who: string; mine: boolean; verb: string; about?: string; when?: string };
/** Who said it, what about and when it was: "what did my sister say about the ring", «что Глеб говорил про ремонт». */
function saidAsked(q: string, russian: boolean): Asked | null {
  if (!russian) {
    // "what did I tell the coach about missing practice"
    const to = I_SAID.exec(q)?.groups;
    if (to) return /^(?:about|abt|when)(?!\p{L})/u.test(to.to) ? null : { who: to.to, mine: true, verb: to.verb, about: to.about, when: to.when };
    const its = SAID.exec(q)?.groups;
    return !its?.who || its.who.split(' ').length > 5 || /^(?:i|we|you|it|that|this)(?!\p{L})/u.test(its.who) ? null : { who: its.who, mine: false, verb: its.verb, about: its.about, when: its.when };
  }
  if (!/^(?:что|чего|как)(?!\p{L})|(?<!\p{L})что(?= (?:\p{L}+ ){0,3}(?:сказал|говорил|писал|написал|ответил|думает|спросил))/u.test(q)) return null;
  let rest = q;
  const time = WHEN_RU.exec(rest);
  if (time) rest = rest.slice(0, time.index);
  const of = ABOUT_RU.exec(rest);
  if (of) rest = rest.slice(0, of.index);
  const its = SAID_RU.exec(rest)?.groups;
  if (!its) return null;
  const others = `${its.head} ${its.tail}`.split(' ').filter((word) => word && !/^(?:что|чего|как|мне|нам|там|вообще|же|тогда|обычно|часто|всегда|хорошего|плохого|и|а|то|это)$/u.test(word));
  const mine = others.includes('я') || others.includes('мы');
  const who = others.filter((word) => word !== 'я' && word !== 'мы').join(' ');
  return who && who.split(' ').length < 4 ? { who, mine, verb: its.verb, about: of?.groups?.about, when: time?.groups?.when } : null;
}

export function bySaying(question: string, found: Reply, life: LeadLife, marks: Marks): FromLines | null {
  const russian = ru.isCyrillic(question);
  const q = asWords(question).replace(LEAD_IN, '');
  const words = q.split(' ');
  if (words.length < 2 || words.length > 30) return null;
  const hidden: Hidden = (entry) => holdsSecret(entry.text);
  const asked: Task = { question, q, russian, found, life, marks, hidden };
  for (const rule of [whoSaid, howGreeted, howCalled, knownOf, showWords, whatSaid]) {
    const said = rule(asked);
    if (said) return said;
  }
  return null;
}
type Task = { question: string; q: string; russian: boolean; found: Reply; life: LeadLife; marks: Marks; hidden: Hidden };

/** The line an answer quotes. */
function lineIn(reply: Reply, life: LeadLife): Entry | null {
  if (reply.kind !== 'answer') return null;
  const day = reply.day ?? dayIn(reply.say);
  return (day && lineSaid(reply.say, day, life.found)) || null;
}

function whatSaid({ question, q, russian, found, life, marks, hidden }: Task): FromLines | null {
  const asked = saidAsked(q, russian);
  if (!asked) return null;
  const speaker = speakerIn(asked.who, life, marks);
  if (!speaker) return null;
  if (speaker.role && !asked.when && !asked.mine) return roleSaid(speaker, asked.about ? topicOf(asked.about, life, marks) : null, { question, q, russian, found, life, marks, hidden });
  if (!asked.about && !asked.when) return null;
  const topic = asked.about ? topicOf(asked.about, life, marks) : null;
  const inTime = asked.when ? null : timeAskedOf(question, life.today);
  // an answer that quotes them with it stays
  const its = lineIn(found, life);
  if (found.kind === 'answer') {
    if (found.sure || !its) return null;
    const told = toldOf(its);
    const has = topic && (told ? fits(topic, asked.mine ? told.mine : told.words) ?? fits(topic, told.mine) : fits(topic, its.text));
    if (has && topic && asked.mine && /(?:^| )(?:my|мо[ийеяюё]\p{L}{0,2}) /u.test(topic.text) && !ofMine(topic, has.unit)) {
      // "what did I tell Theo about my elbow" by a shopping list with the word in it, where another line has "my elbow"
      const better = mySaid(speaker, topic, asked, { question, q, russian, found, life, marks, hidden });
      return better?.reply.kind === 'answer' && ofMine(topic, better.reply.say) ? better : null;
    }
    if (!topic || has) return null;
  }
  if (asked.mine) return mySaid(speaker, topic, asked, { question, q, russian, found, life, marks, hidden });
  if (topic) {
    const about = saidAbout(speaker, topic, asked.verb, inTime, life, hidden);
    if (about) {
      const { line, reply } = about.best;
      return reply ? answered(withReply(line, reply, topic, russian), about.rest, [line, reply], 'chats', reply.day) : answered(sayLine(line, topic, about.best.side ?? 'theirs', russian), about.rest, [line], fromOf(line) as Answered['from'], line.day);
    }
  }
  if (!asked.when) return null;
  const then = saidWhen(speaker, asked.when, life, marks, hidden);
  if (!then?.best?.reply) return null;
  const { line, reply } = then.best;
  // what they wrote about it that day, in another talk of ours
  if (line === reply) return answered(sayLine(line, then.topic, 'theirs', russian), then.rest.filter((one) => one !== line), [line], 'chats', line.day);
  return answered(withReply(line, reply, then.topic, russian), then.rest.filter((one) => one !== reply), [line, reply], 'chats', reply.day);
}

/** "What did the vet say": somebody who writes no line here, by a line that tells it, mine or anybody's: "vet says it's only a sprain". */
function roleSaid(speaker: Speaker, topic: Topic | null, { russian, found, life, hidden }: Task): FromLines | null {
  const role = speaker.role as RegExp;
  const its = lineIn(found, life);
  if (its && reportedBy(role, bodyOf(its))) return null;
  const stems = new Set(stemsOf(role.source.replace(/\(\?[^)]*\)|\\p\{L\}[+*]|[^\p{L}]+/gu, ' ')));
  // of somebody the question names, and of an animal we share, anybody may tell it
  const anyones = !!topic?.whos.length || role.test('vet');
  const all: Known[] = [];
  for (const line of [false, true].flatMap((chats) => linesWith(life.found, [...wordsIn(life.found, chats)].filter((word) => role.test(word) || stems.has(word)), chats))) {
    if (line.day.length !== 10 || line.day > life.today || hidden(line) || (line.kind !== 'chat' && !OWN.has(line.kind))) continue;
    const told = toldOf(line);
    for (const [text, side] of told ? [[told.mine, 'mine'], [told.words, 'theirs']] as const : [[line.text, 'mine']] as const) {
      const unit = text && wordCount(text) < 60 ? unitsOf(text).find((one) => reportedBy(role, one) && !ASKS.test(one) && (speaker.kind ?? []).every((word) => low(one).includes(word)) && (anyones || isMine(role, one, side)) && (!topic || fits(topic, text))) : undefined;
      if (unit) { all.push({ line, unit, side }); break; }
    }
  }
  const [best, ...rest] = all.sort((a, b) => (a.line.day < b.line.day ? 1 : a.line.day > b.line.day ? -1 : 0));
  return best ? answered(toldOf(best.line) ? sayLine(best.line, best.unit, best.side, russian) : ownLine(best.line, best.unit, russian), rest.map(({ line }) => line), [best.line], fromOf(best.line) as Answered['from'], best.line.day) : null;
}
const OF_OTHERS = /(?<!\p{L})(?:his|her|their|\p{L}+['’]s|его|её|ее|их)\s+(?:\p{L}+\s+)?$/iu;
/** «Посоветовалась с врачом»: that I asked is nothing they said. */
const ASKED_THEM = /(?<!\p{L})(?:по)?советовал(?:ся|ась|ись)(?!\p{L})/iu;
const TOLD_THEM = /(?<!\p{L})(?:t(?:ell|old)|ask(?:ed)?|text(?:ed)?|wrote(?: to)?|warned|answered|call(?:ed)?) (?:(?:my|the|our|his|her|their) )?(?:\p{L}+ )?$|(?<!\p{L})(?:с|по)?(?:прос|праш)\p{L}+ (?:\p{L}+ )?$/iu;
const OURS_BESIDE = /(?<!\p{L})(?:your|ur|our|тво\p{L}+|ваш\p{L}*|наш(?!л|[её]л)\p{L}*)\s+(?:\p{L}+\s+)?$/iu;
const TO_YOU_ONLY = /(?<!\p{L})(?:you|u|your|ur|ты|теб\p{L}|тво\p{L}+|вы|вам|вас|ваш\p{L}*)(?!\p{L})/iu;
const OF_THEIR_OWN = /(?<!\p{L})(?:i|i'?m|me|my|я|мне|меня|мной|мо\p{L}{1,3})(?!\p{L})/iu;
/** Whose doctor or boss it is: in somebody's message theirs, unless it says "your boss", or "you" and nothing of "me"; in my own words mine, unless it says "her". */
function isMine(role: RegExp, unit: string, side: 'mine' | 'theirs'): boolean {
  const its = role.exec(unit);
  if (!its || ASKED_THEM.test(unit)) return false;
  const before = unit.slice(0, its.index);
  // "I told my boss", «позвонила врачу»: they are the ones who were told
  if (TOLD_THEM.test(before) || (ru.isCyrillic(its[0]) && /(?:у|ю|ам|ям)$/iu.test(its[0]) && !TELL_AFTER.test(unit.slice(its.index + its[0].length)))) return false;
  return side === 'theirs' ? OURS_BESIDE.test(before) || (TO_YOU_ONLY.test(unit) && !OF_THEIR_OWN.test(unit)) : !OF_OTHERS.test(before);
}
/** What I told them: my own words to them with it, the first of them when it is asked of a time. */
function mySaid(speaker: Speaker, topic: Topic | null, asked: Asked, { russian, life, marks, hidden, question }: Task): FromLines | null {
  const { mine, groups } = talkOf(life.found);
  const event = asked.when ? topicOf(asked.when.replace(TOLD_OF, '') || asked.when, life, marks) : null;
  const about = topic ?? event;
  if (!about) return null;
  const rooms = [...speaker.names, ...speaker.names.flatMap((name) => [...(groups.get(name) ?? [])])];
  const inTime = asked.when ? null : timeAskedOf(question, life.today);
  // "when we met": their first days in my life
  const met = asked.when && MET.test(asked.when) && about.whos.length ? 1 : 0;
  const days = topic && event && !met ? daysOf(event, life, hidden).slice(0, 5).map(({ line }) => dayNumber(line.day)) : [];
  const some = linesOf(about, life.found);
  if (!some) return null;
  const alone = about.things.length + about.whos.length < 2;
  const all: Said[] = [];
  for (const room of new Set(rooms)) for (const entry of mine.get(room) ?? []) {
    if (!some.has(entry) || hidden(entry) || entry.day > life.today || (inTime && !inTime(entry.day))) continue;
    const text = (toldOf(entry) as Told).mine;
    const fit = fits(about, text);
    if (!fit || fit.how < 0.7) continue;
    const near = days.some((day) => Math.abs(day - dayNumber(entry.day)) < 15) ? 1 : 0;
    all.push({ line: entry, side: 'mine', score: 3 * fit.how + near + ofMine(about, fit.unit) - (ASKS.test(fit.unit) && !/^(?:ask|спр)/u.test(asked.verb) ? 0.8 : 0) + Math.min(0.6, wordCount(fit.unit) / 16) });
  }
  // «что я говорила про работу»: of thirty lines none is the one
  if (!all.length || (alone && !met && all.length > 30)) return null;
  const first = asked.when && (met || !topic);
  const best = first ? all.filter(({ score }) => score >= Math.max(...all.map((one) => one.score)) - 0.7).sort((a, b) => (a.line.day < b.line.day ? -1 : 1))[0] : bestOf(all) as Said;
  return answered(sayLine(best.line, about, 'mine', russian), all.filter((one) => one !== best).map(({ line }) => line), [best.line], 'chats', best.line.day);
}
const MET = /(?<!\p{L})(?:met|познаком\p{L}+|встретил\p{L}*)(?!\p{L})/u;

// ---------- who told me, who asked, who offered ----------

const WHO = /^who (?:was (?:it|the (?:one|first)) (?:that |who |to )?)?(?:first |else )?(?<verb>told|tells|said|says|wrote|texted|messaged|asked|asks|offered|recommended|suggested|advised|warned|invited|promised|mentioned|tell|say|ask)(?: to)?(?: (?:me|us))?(?: (?:that|about|if|whether|to|for))? (?<what>.+)$/u;
const WHO_RU = /^кто (?:это |же )?(?:(?:мне|нам|меня|нас|первым?|первая) ){0,2}(?<verb>сказал|рассказал|написал|писал|сообщил|говорил|спросил|спрашивал|просил|попросил|предложил|предлагал|посоветовал|советовал|порекомендовал|рекомендовал|пригласил|приглашал|позвал|звал|предупредил|обещал|пообещал)\p{L}{0,2}(?: (?:мне|нам|меня|нас))?(?: (?:что|про|о|об|чтобы|насчет|на|в|за))? (?<what>.+)$/u;
/** Asked for without a question mark: "anybody have a ladder", «у кого есть стремянка». */
const TO_ASK = /(?<!\p{L})(?:does any(?:one|body)|(?:anybody|anyone) (?:have|has|got|know)|can (?:i|we) (?:have|borrow|get)|(?:could|can) you|please|pls|i need|we need|у кого|кто-нибудь|кто нибудь|дай(?:те)?|одолжи(?:те)?|принеси(?:те)?|скинь(?:те)?|пришли(?:те)?|мне нуж(?:ен|на|но|ны)|нам нуж(?:ен|на|но|ны)|можешь|можете|пожалуйста)(?!\p{L})/iu;
const TO_OFFER = /\?|(?<!\p{L})(?:want|need|can|could|let me|let's|would|shall|should|offer\p{L}*|come|хочешь|хотите|давай\p{L}*|могу|можем|можно|предлаг\p{L}+|приезжай\p{L}*|приходи\p{L}*|пойд[её]м|поехали|приглаша\p{L}+)(?!\p{L})/iu;
const TO_ADVISE = /(?<!\p{L})(?:try|should|recommend\p{L}*|suggest\p{L}*|check out|have to|need to|must|better|best|great|amazing|read|watch|go to|you'?d (?:love|like)|совету\p{L}+|посовет\p{L}+|попробуй\p{L}*|посмотри\p{L}*|почитай\p{L}*|лучше|рекоменд\p{L}+|классн\p{L}+|крут\p{L}+|отличн\p{L}+|надо|стоит|обязательно|съезди\p{L}*|сходи\p{L}*|возьми\p{L}*)(?!\p{L})/iu;
/** "Who told me the shop closed": a message from somebody that says it, the first of them. */
function whoSaid({ q, russian, found, life, marks, hidden }: Task): FromLines | null {
  const its = (russian ? WHO_RU : WHO).exec(q)?.groups;
  const topic = its?.what && its.what.split(' ').length < 11 ? topicOf(its.what, life, marks) : null;
  if (!its || !topic) return null;
  // "who recommended a film" has many answers, and "who recommended the lighthouse film" one
  if (topic.things.length + topic.whos.length < 2 && !topic.things.some(({ number }) => number) && (linesOf(topic, life.found)?.size ?? 0) > 60) return null;
  const line = lineIn(found, life);
  // what another rule is sure of stays, unless its line says nothing of what was asked; "who asked for a lamp" is told by a question, which holds.ts takes for no answer
  if (found.kind === 'answer' && (!line || (found.sure ? fits(topic, bodyOf(line)) ?? fits(topic, found.say) : toldOf(line)?.by && !/^(?:ask|спр|прос|попрос)/u.test(its.verb) && fits(topic, toldOf(line)?.words ?? '')))) return null;
  const kind = /^(?:ask|спр|прос|попрос)/u.test(its.verb) ? 'asked' : /^(?:offer|invit|предл|приглас|приглаш|позвал|звал)/u.test(its.verb) ? 'offered' : /^(?:recomm|suggest|advis|посовет|совет|порек|рекоменд)/u.test(its.verb) ? 'advised' : 'told';
  const death = OF_DEATH.test(topic.text);
  // "who said I was careless" is told by "you're careless", and not by "careless of them"
  const ofMe = kind === 'told' && /^(?:that )?(?:i(?:'m| am| was| look(?:ed)?| seem\p{L}*)|(?:что )?я|(?:что )?у меня)(?!\p{L})/u.test(its.what);
  const all: Said[] = [];
  const add = (entry: Entry, how: number, unit: string) => {
    if (ofMe && !YOU_ARE.test(unit)) return;
    if (kind === 'asked' ? !/\?/u.test(unit) && !TO_ASK.test(unit) : kind === 'offered' ? !TO_OFFER.test(unit) : kind === 'advised' ? !TO_ADVISE.test(unit) : ASKS.test(unit) || NOT_DONE.test(unit)) return;
    all.push({ line: entry, side: 'theirs', score: how });
  };
  for (const entry of linesOf(topic, life.found) ?? []) {
    const told = toldOf(entry);
    if (entry.day.length !== 10 || entry.day > life.today || hidden(entry)) continue;
    const theirs = told?.by ? fits(topic, told.words) ?? ofThemself(topic, told) : null;
    if (theirs && told && theirs.how >= 0.8 && (!death || GONE.test(theirs.unit))) add(entry, theirs.how, `${theirs.unit}${/\?\s*$/u.test(told.words) && theirs.at === theirs.units.length - 1 ? '?' : ''}`);
    // «Зоя сказала, что ремонт закончили»
    const mine = told ? (told.mine ? fits(topic, told.mine) : null) : OWN.has(entry.kind) && wordCount(entry.text) < 40 ? fits(topic, entry.text) : null;
    if (mine && mine.how >= 0.75 && kind !== 'asked' && (tellsMe(mine.unit, life, marks) || (death && CALLED.test(told?.mine ?? entry.text)))) all.push({ line: entry, side: 'mine', score: mine.how + 0.1 });
  }
  // the news of a death comes in other words, on that day or the one before: "she left us"
  if (death && kind === 'told' && !all.some(({ side }) => side === 'theirs')) {
    const [day] = daysOf(topic, life, hidden);
    if (day) for (const entries of talkOf(life.found).by.values()) for (const entry of between(entries, addDays(day.line.day, -1), day.line.day)) {
      const told = toldOf(entry) as Told;
      if (!hidden(entry) && GONE.test(told.words) && !ASKS.test(told.words)) all.push({ line: entry, side: 'theirs', score: 0.9 });
    }
  }
  if (!all.length) return found.kind === 'answer' && !found.sure && line && !toldOf(line)?.words ? { ...NOTHING(russian, [line]), uses: [] } : null;
  const top = Math.max(...all.map(({ score }) => score));
  const near = all.filter(({ score }) => score > top - 0.12).sort((a, b) => (a.line.day < b.line.day ? -1 : 1));
  const [best, ...rest] = near;
  return answered(sayLine(best.line, topic, best.side ?? 'theirs', russian), rest.map((one) => one.line), [best.line], fromOf(best.line) as Answered['from'], best.line.day);
}
const YOU_ARE = /(?<!\p{L})(?:you|u|ur|you'?re|your|ты|теб\p{L}|тво\p{L}+|вы|вам|вас)(?!\p{L})/iu;
const TOLD_ME = new RegExp(`(?<!\\p{L})(?<who>\\p{L}+)(?:\\s(?:just|also|already|мне|нам|уже|только что))*\\s${TELLS}(?!\\p{L})`, 'iu');
/** «Зоя сказала», "my sister told me": somebody I know, and not the hero of a book. */
function tellsMe(unit: string, life: LeadLife, marks: Marks): boolean {
  const who = TOLD_ME.exec(unit)?.groups?.who;
  return !!who && (kinOf(low(who)) !== null || whosIn([low(who)], life, marks).some((one) => !one.me && !!one.name) || ROLES.some(([is]) => is.test(low(who))));
}
/** "The dog ran off. Gwen phoned" */
const CALLED = /(?<!\p{L})(?!i |я )\p{L}+ (?:just |только что )?(?:called|phoned|позвонил\p{L}*|звонил\p{L}*)(?!\p{L})/iu;
/** "I sold the boat" from Theo says that Theo did. */
function ofThemself(topic: Topic, told: Told): Fit | null {
  const others = topic.whos.filter(({ name, first }) => name !== told.by && !(first && told.by && low(firstOf(told.by)) === low(first)));
  if (others.length === topic.whos.length || !topic.things.length) return null;
  const fit = fits({ ...topic, whos: others }, told.words);
  // "selling the boat next month", without "I'm"
  return fit && /(?<!\p{L})(?:i|i'?m|my|we|я|мы|у меня|мо\p{L}{1,3})(?!\p{L})|^(?:officially |finally |just )?\p{L}+(?:ing|ed)(?!\p{L})|^(?:got|had|пере\p{L}+|уе\p{L}+|уволил\p{L}+)(?!\p{L})/iu.test(fit.unit) ? fit : null;
}

// ---------- what they call me ----------

const CALLS = [/^(?:what|how) (?:does|did|do|has) (.+?) (?:(?:always|usually|ever|mostly|used to|use to) )*(?:call|called|address) me(?: (?:by|when .+|now|these days))?$/u, /^(?:what(?:'s| is| was) )?(.+?)(?:'s|s) (?:nickname|pet name|name)s? for me$/u, /^what (?:nick|pet )names? (?:does|did|has) (.+?) (?:have|use|used|call me|called me)(?: for me)?$/u];
const CALLS_RU = /^как(?: (?:меня|ко мне|обычно|всегда|раньше|ласково|вообще))* (?:(?:называ|обраща|обзыва)\p{L}+|зовет|звал\p{L}?)(?: (?:меня|ко мне))?(?: (?<after>.+))?$|^как (?<before>.+?)(?: (?:меня|ко мне|обычно|всегда|раньше|ласково))* (?:(?:называ|обраща|обзыва)\p{L}+|зовет|звал\p{L}?)(?: (?:меня|ко мне))?$/u;
const HELLO = new RegExp(`^(?:${'hi|hey|heya|hello|yo|hola|good (?:morning|night|evening|afternoon)|morning|night|goodnight|buenos d[ií]as|buenas noches|happy (?:birthday|new year)|merry christmas|thanks|thank you|thx|ok|okay|yes|yep|no|nope|oh|aww?|omg|love (?:you|u|ya)|miss (?:you|u)|sorry|congrats|congratulations|feliz cumplea[nñ]os|te quiero|привет(?:ик)?|здравствуй|здравствуйте|доброе утро|добрый (?:день|вечер)|спокойной ночи|доброй ночи|с дн[её]м рождения|с др|с новым годом|спасибо|да|нет|ой|ну|хорошо|ок|ладно|люблю тебя|скучаю|пока|поздравляю|прости|извини'})(?!\\p{L})[\\s,!.]*`, 'iu');
/** "the coach", "for baby", «это моя подруга»: of somebody, not to me. */
const OF_SOMEBODY = new Set('the a an your his her our their this that these those is was are were be been for of with to in on at and or about from by as like not new good best another every some any have has had get got call called see love need want мой моя мое моё моего мою твой твоя твое твоё наш наша его ее её их эта этот это как с со у к ко для про о об и не ни в на от без есть был была за по от или'.split(' '));
/** The words a message calls me by: "happy birthday, kiddo", «солнышко, ты где?». */
function callsIn(unit: string, isName: (word: string) => boolean): string[] {
  const out: string[] = [];
  let rest = unit.trim();
  let greeted = false;
  for (let hello = HELLO.exec(rest); hello && !DEAR.test(rest.replace(/[\s,!.]+$/u, '')); hello = HELLO.exec(rest)) { rest = rest.slice(hello[0].length); greeted = true; }
  // at the beginning, with a mark after it, or alone after a greeting
  const first = /^((?:\p{L}+['’]?\p{L}* )?\p{L}+)(?=$|\s*[^\p{L}\p{N}\s'’])/u.exec(rest)?.[1];
  const named = /^\p{L}+/u.exec(rest)?.[0];
  if (first && (DEAR.test(first) || isName(first)) && (greeted || !/^(?:love|kid|boss|друг|брат)$/iu.test(first) || first !== rest)) { out.push(first); rest = rest.slice(first.length); }
  else if (named && isName(named) && !/^\p{L}+['’]|^\p{L}+ (?:is|was|has|and|или|и|у|с)(?!\p{L})/u.test(rest)) { out.push(named); rest = rest.slice(named.length); }
  // at the end: "sleep well kiddo"
  const words = rest.replace(/[^\p{L}\p{N}]+$/u, '').split(/\s+/u).filter(Boolean);
  for (const n of [2, 1]) {
    const word = words.slice(-n).join(' ').replace(/^[^\p{L}]+/u, '');
    if (words.length <= n && out.length) continue;
    if (words.length < n || !word || !(DEAR.test(word) || (n === 1 && isName(word)))) continue;
    const comma = /,$/u.test(words[words.length - n - 1] ?? '');
    const before = words.slice(0, -n).map((one) => low(one).replace(/[^\p{L}']/gu, ''));
    if (comma || (words.length > n && !OF_SOMEBODY.has(before[before.length - 1]) && !before.slice(-3).some((one) => /^(?:the|a|an|your|his|her|our|their|this)$/u.test(one)))) out.push(word);
    break;
  }
  return out;
}
/** What is counted: in English what I do, what I did, and what they do; in Russian the same with no form that shows who I am. */
const GREETS: Record<Kind, { i: string; did: string; they: string; to: string; mineRu: (dative: string) => string; theirsRu: (genitive: string) => string }> = {
  hi: { i: 'greet', did: 'greeted', they: 'greets', to: '', mineRu: (whom) => `Мои приветствия ${whom} в сообщениях`, theirsRu: (whom) => `Приветствия от ${whom} в сообщениях` },
  bye: { i: 'say goodbye', did: 'said goodbye', they: 'says goodbye', to: ' to', mineRu: (whom) => `Мои слова ${whom} на прощание в сообщениях`, theirsRu: (whom) => `Слова ${whom} на прощание в сообщениях` },
  night: { i: 'say good night', did: 'said good night', they: 'says good night', to: ' to', mineRu: (whom) => `Мои слова ${whom} на ночь в сообщениях`, theirsRu: (whom) => `Слова ${whom} на ночь в сообщениях` },
};
/** "In our messages I greet Vera with “hey, Vera” (31 times), “good morning” (8 times)", with the newest of them. */
function howGreeted(task: Task): FromLines | null {
  const { q, russian, found, life, marks } = task;
  // "how do Omar and I say hi" first: to the question about one of us "Omar and I" would be a name
  const both = bothAsked(q, russian);
  const asked = both ? null : greetAsked(q, russian);
  const its = both ?? asked;
  if (!its) return null;
  const speaker = greetedOne(its.who, life, marks, russian, asksWords(its, q));
  if (!speaker) return null;
  // of somebody who has passed away, and of one time, "how did I say goodbye" asks for the last one
  if (its.kind === 'bye' && !its.habit && (speaker.names.some((one) => marks.gone.has(one)) || its.past)) return null;
  if (asked) {
    const one = wayOf(asked, speaker, task);
    // a post with a greeting in it says nothing of us two
    if (!one) return found.kind === 'answer' ? nowhere(russian) : null;
    return answered(`${one.lead ? `${one.lead} ` : ''}${phrase(one.newest, russian)}`, one.rest, [one.newest], 'chats', one.newest.day);
  }
  // both of us, one after the other, and only what is said in that sense: a goodbye is no "good night" here
  const ways = [true, false].flatMap((mine) => wayOf({ ...its, mine }, speaker, task, true) ?? []);
  if (!ways.length) {
    // a line that tells how we do it stays: "Theo and I say good night by flashing our porch lights"
    const line = found.kind === 'answer' ? lineIn(found, life) ?? found.lines[0] : null;
    const them = speaker.who ?? { at: new Set<number>(), said: its.who, from: 0, to: 0, name: speaker.names[0] };
    return line && tellsHow(its.kind, bodyOf(line)) && (namesThem(them, bodyOf(line)) || speaker.names.includes(toldOf(line)?.by ?? toldOf(line)?.to ?? '')) ? null : nowhere(russian);
  }
  const lines = [...new Set(ways.map(({ newest }) => newest))];
  // the same line may show both: "good morning", and my "morning, ma" to it
  const parts = ways.flatMap(({ lead, newest }, i) => [...(lead ? [lead] : []), ...(ways[i + 1]?.newest === newest ? [] : [phrase(newest, russian)])]);
  const say = parts.map((part, i) => (russian && i < parts.length - 1 ? part.replace(/\.?$/u, '.') : part)).join(' ');
  return answered(say, [...new Set(ways.flatMap(({ rest }) => rest))].filter((line) => !lines.includes(line)), lines, 'chats', lines[0].day);
}
/** «С мамой», "Mom", "my brother Theo", and nothing more: "Mom in Japanese" and "a dying friend" ask for something else. */
function greetedOne(asked: string, life: LeadLife, marks: Marks, russian: boolean, byPage: boolean): Speaker | null {
  const one = (said: string): Speaker | null => {
    const typed = said.replace(/^(?:my|our|мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3}) /u, '').split(' ');
    const speaker = typed.length < 4 ? speakerIn(said, life, marks) : null;
    if (!speaker?.names.length) return null;
    const its = low(speaker.names[0]).match(/\p{L}+/gu) ?? [];
    const forms = new Set([...its, ...its.flatMap(cases)]);
    return typed.every((word) => kinOf(word) !== null || forms.has(word) || (speaker.who && speaker.who.said.split(' ').includes(word)) || its.some((one) => sameName(one, word) || isPetOf(one, word))) ? speaker : null;
  };
  const speaker = one(asked);
  if (speaker || !byPage) return speaker;
  // "my daughter" by the page that says who she is
  const mine = /^(?:my|our|мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3}) /u.test(asked) ? asked : `${russian ? 'моя' : 'my'} ${asked}`;
  const named = asMeant(mine, life.people, life.mine);
  return named === mine ? null : one(asWords(named).replace(/^(?:my|моя) /u, ''));
}
/** How one of us greets the other: the words with their count, the newest line with them, and more of them. One or two are no habit, and then the
 * line says it itself. `only`: nothing that is merely near to it. */
function wayOf(asked: GreetAsked, speaker: Speaker, { question, russian, life, marks }: Task, only = false): { lead: string; newest: Entry; rest: Entry[] } | null {
  const name = speaker.names[0];
  const gone = speaker.names.some((one) => marks.gone.has(one));
  const { by, mine } = talkOf(life.found);
  const lines = () => (speaker.names.length > 1 ? speaker.names.flatMap((one) => [...((asked.mine ? mine : by).get(one) ?? [])]).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)) : (asked.mine ? mine : by).get(name) ?? []);
  const hidden = keptOut(question, life, marks, new Set(speaker.names));
  const open = voiceOf(life.found, speaker.names, asked.mine, asked.mine ? firstOf(name) : firstOf(life.me?.name ?? ''), lines).hits.filter(({ entry }) => entry.day <= life.today && !hidden(entry));
  let kind = asked.kind;
  let hits = open.filter((one) => (kind === 'bye' ? one.kind !== 'hi' : one.kind === kind));
  if (asked.morning) { const early = hits.filter(({ core }) => /morn|gm|утр|dias|dia$|morgen/u.test(core) || (only && core === 'доброе')); if (only || early.length >= FEW) hits = early; }
  // no "good night" between us, and still a word that closes the day
  if (!only && kind === 'night' && hits.length < FEW) { const all = open.filter((one) => one.kind !== 'hi'); if (all.length >= FEW) [kind, hits] = ['bye', all]; }
  if (!hits.length) return null;
  const ways = waysOf(hits).slice(0, 3);
  const brief = ways[0].entries.filter((line) => wordCount(bodyOf(line)) < 14);
  const newest = (brief.length ? brief : ways[0].entries).slice(-1)[0];
  const rest = [...new Set(ways.flatMap(({ entries }) => entries.slice(-3).reverse()))].filter((line) => line !== newest);
  if (hits.length < FEW) return { lead: '', newest, rest };
  const words = ways.map(({ said, n }) => (russian ? `«${said}»${n > 1 ? ` (${n} ${ru.plural(n, 'раз', 'раза', 'раз')})` : ''}` : `“${said}”${n > 1 ? ` (${n} times)` : ''}`)).join(', ');
  const say = GREETS[kind];
  const whom = (at: number) => (speaker.who ? saidOf(speaker.who, at, russian) : name);
  const past = gone || asked.past;
  const lead = russian ? (asked.mine ? say.mineRu(whom(2)) : say.theirsRu(whom(1))) + ':' : `In our messages ${asked.mine ? `I ${past ? say.did : say.i}${say.to} ${whom(0)}` : `${whom(0).replace(/^\p{L}/u, (letter) => letter.toUpperCase())} ${past ? say.did : say.they}${say.to} me`} with`;
  return { lead: `${lead} ${words}.`, newest, rest };
}
const FEW = 3;
/** Whether a question asks for the words of a greeting: when our first message came is no answer to it (families.ts). */
export function asksGreeting(question: string): boolean {
  const russian = ru.isCyrillic(question);
  const q = asWords(question).replace(LEAD_IN, '');
  return asksWords(bothAsked(q, russian) ?? greetAsked(q, russian), q);
}
/** What people call me after "hi" and "hello", three of them at least: my name in the other alphabet, and the short ones. */
const MY_NAMES = new WeakMap<Entry[], Set<string>>();
function myNames(life: LeadLife): Set<string> {
  let its = MY_NAMES.get(life.found);
  if (its) return its;
  const who = new Map<string, Set<string>>();
  for (const [name, entries] of talkOf(life.found).by) for (const entry of entries) {
    const told = toldOf(entry) as Told;
    if (told.group) continue;
    const greeted = GREETED.exec(told.words)?.[1];
    if (greeted && !NO_NAME.has(low(greeted)) && !DEAR.test(greeted) && !EMPTY.has(low(greeted)) && !ru.COMMON.has(low(greeted)) && !(ru.isCyrillic(greeted) ? /^\p{Ll}/u.test(greeted) && ru.looksLikePast(low(greeted)) : ru.isReal(low(greeted)))) who.set(low(greeted), (who.get(low(greeted)) ?? new Set()).add(name));
  }
  MY_NAMES.set(life.found, (its = new Set([...who].filter(([, names]) => names.size > 2).map(([word]) => word))));
  return its;
}
const GREETED = /^(?:hi|hey|hello|hola|good morning|happy birthday|привет|здравствуй|здравствуйте|доброе утро|добрый день|добрый вечер|с дн[её]м рождения),? (\p{L}{3,})(?=\s*(?:[,.!?)]|$))/iu;
const unitWith = (entry: Entry, word: string): string => { const { words } = toldOf(entry) as Told; return unitsOf(words).find((unit) => low(unit).includes(low(word))) ?? words; };
const CALLING = new WeakMap<Entry[], Set<Entry>>();
/** The lines with a kind word or a name of mine in them, by the index. */
function callingLines(life: LeadLife, names: Set<string>, first: string): Set<Entry> {
  let its = CALLING.get(life.found);
  if (its) return its;
  const stems = new Set(stemsOf(DEARS.replace(/[^\p{L}]+/gu, ' ')));
  const mine = [...names, first].filter((one) => one.length > 2).map((one) => ru.plain(one).slice(0, 3));
  for (const stem of wordsIn(life.found, true)) if (mine.includes(ru.plain(stem).slice(0, 3)) && stem.length <= first.length + 4) stems.add(stem);
  CALLING.set(life.found, (its = new Set(linesWith(life.found, stems, true))));
  return its;
}
/** "In Theo's messages I am “champ” (12 times) and “kiddo” (4 times)", with the newest of them. */
function howCalled({ q, russian, found, life, marks, hidden }: Task): FromLines | null {
  const its = russian ? CALLS_RU.exec(q)?.groups : null;
  const asked = russian ? its?.after ?? its?.before : CALLS.map((one) => one.exec(q)?.[1]).find(Boolean);
  if (!asked || (russian && !/(?<!\p{L})(?:меня|ко мне)(?!\p{L})/u.test(q))) return null;
  const speaker = speakerIn(asked, life, marks);
  if (!speaker?.names.length) return null;
  const first = low(firstOf(life.me?.name ?? ''));
  const names = myNames(life);
  const bare = (word: string) => ru.plain(low(word));
  // and the names that stand beside a greeting of theirs again and again, in no list (greeting.ts)
  const theirs = talkOf(life.found).by;
  const beside = new Map(speaker.names.flatMap((name) => voiceOf(life.found, [name], false, firstOf(life.me?.name ?? ''), () => theirs.get(name) ?? []).calls).filter(({ call, n }) => n > 2 && !DEAR.test(call)).map(({ call, as }) => [call, as]));
  const isBeside = (word: string) => beside.has(low(word).replace(/(\p{L})\1+/gu, '$1'));
  const isName = (word: string) => { const one = low(word); return isBeside(word) || names.has(one) || (first.length > 2 && one.length > 2 && !ru.COMMON.has(one) && (bare(one) === bare(first) || isPetOf(first, one) || (bare(one).slice(0, 3) === bare(first).slice(0, 3) && one.length <= first.length + 3 && /^\p{Lu}/u.test(word)) || bare(first).startsWith(bare(one)))); };
  const said = new Map<string, { n: number; as: Map<string, number>; lines: Entry[] }>();
  const some = new Set([...callingLines(life, names, first), ...linesWith(life.found, new Set([...beside.values()].flatMap((as) => stemsOf(as))), true)]);
  for (const name of speaker.names) for (const entry of theirs.get(name) ?? []) {
    const told = toldOf(entry) as Told;
    if (told.group || !some.has(entry) || entry.day > life.today) continue;
    const calls = new Set(unitsOf(told.words).flatMap((unit) => callsIn(unit, isName)).filter((name_) => !greets(name_)));
    if (!calls.size || hidden(entry)) continue; // asked last: few have a name in them
    for (const word of calls) {
      const had = said.get(bare(word)) ?? { n: 0, as: new Map<string, number>(), lines: [] as Entry[] };
      had.n += 1;
      const as = DEAR.test(word) && !isName(word) ? low(word) : word;
      had.as.set(as, (had.as.get(as) ?? 0) + 1);
      had.lines.push(entry);
      said.set(bare(word), had);
    }
  }
  const most = Math.max(...[...said.values()].map(({ n }) => n));
  // a word that is in no list says little when it stands there now and then
  const all = [...said].filter(([word, { n }]) => !isBeside(word) || n >= 0.05 * most).map(([, one]) => one).sort((a, b) => b.n - a.n);
  // what another rule found only has the word "call" in it
  if (!all.length) return found.kind === 'answer' ? NOTHING(russian) : null;
  const often = all.filter(({ n }) => n > 1).slice(0, 4);
  const top = (often.length ? often : all.slice(0, 3)).map(({ n, as, lines }) => ({ n, lines, word: [...as].sort((a, b) => b[1] - a[1])[0][0] }));
  const short = top[0].lines.filter((line) => wordCount((toldOf(line) as Told).words) < 14);
  const newest = (short.length ? short : top[0].lines).slice(-1)[0];
  const words = top.map(({ word, n }) => (russian ? `«${word}»${n > 1 ? ` (${n} ${ru.plural(n, 'раз', 'раза', 'раз')})` : ''}` : `“${word}”${n > 1 ? ` (${n} times)` : ''}`));
  const name = speaker.names[0];
  const say = russian ? `${name} в сообщениях мне: ${ru.inWords(words)}. ${sayLine(newest, unitWith(newest, top[0].word), 'theirs', true)}` : `In ${name}’s messages I am ${words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0]}. ${sayLine(newest, unitWith(newest, top[0].word), 'theirs', false)}`;
  const rest = [...new Set(top.flatMap(({ lines }) => lines.slice(-3).reverse()))].filter((one) => one !== newest);
  return answered(say, rest, [newest], 'chats', newest.day);
}

// ---------- something they wrote ----------

type Want = 'nice' | 'funny' | 'first' | 'last' | 'any';
const SHOW = /^(?:(?:can|could|would) you )?(?:please )?(?:show|read|give|tell|find|send|quote|pull up|let me (?:see|read|hear)|i (?:want|wanna|need|would like|'d like)(?: to)? (?:see|read|hear|remember))(?: me)?(?: out)? |^.+ i (?:want|wanna|need|would like|'d like)(?: to)? (?:see|read|hear|remember) /u;
const IS = /^what(?:'s| is| was| are| were)? |^whats |^which /u;
const NICE = 'nice|nicest|kind|kindest|sweet|sweetest|lovely|loveliest|loving|good|warm|warmest|beautiful|cute|cutest|comforting|encouraging|best';
const FUN = 'funny|funniest|hilarious|silly|dumbest|stupidest';
const PIECE = `(?:(?:the|a|an|some|any|one|few|couple|of|very|most|really|more|old|random|his|her) )*(?:(?:${NICE}|${FUN}|first|last|latest|newest|ever) )*(?:thing|things|something|anything|message|messages|text|texts|msg|msgs|line|lines|words?|jokes?|quotes?)(?: (?:${NICE}|${FUN}))?`;
const WROTE = '(?:said|says|say|wrote|written|write|writes|told|tell|sent|send|texted|text|typed|made|cracked)';
const PIECES = [new RegExp(`^(?<what>${PIECE}) (?:that |which )?(?:did |does |has |have |had )?(?<who>.+?) (?:(?:has|had|have|ever|once|always|actually) )*${WROTE}(?: (?:to )?(?:me|us))?(?: (?<late>last|first))?(?: ever)?$`, 'u'),
  new RegExp(`^(?<what>${PIECE}) (?:i (?:got|have) )?(?:from|by) (?<who>.+)$`, 'u'), new RegExp(`^(?<who>.+?)(?:'s|s) (?<what>${PIECE})(?: to me)?$`, 'u'), /^(?<what>)(?:what )?(?:did )?(?<who>.+?) (?:said|wrote|say|write|texted)(?: (?:to )?me)? (?<late>last|first)$/u];
const PRONOUN = /^(?:she|he|they|her|him|them)$/u;
/** What is wanted of whose words: "show me something Gwen wrote", "the funniest thing she ever said", «что хорошего мне писала Зоя». */
function pieceAsked(q: string, russian: boolean, life: LeadLife, marks: Marks): { who: string; want: Want } | null {
  const wantOf = (what: string): Want => (new RegExp(`(?<!\\p{L})(?:${NICE})(?!\\p{L})`, 'u').test(what) ? 'nice' : new RegExp(`(?<!\\p{L})(?:${FUN}|jokes?)(?!\\p{L})`, 'u').test(what) ? 'funny' : /(?<!\p{L})first(?!\p{L})/u.test(what) ? 'first' : /(?<!\p{L})(?:last|latest|newest)(?!\p{L})/u.test(what) ? 'last' : 'any');
  if (!russian) {
    const would = /^what (?:would|might) (.+?) (?:say|tell me|say to me|think)$/u.exec(q)?.[1];
    if (would) return { who: would, want: 'nice' };
    const shown = q.replace(SHOW, '');
    const rest = shown.replace(IS, '');
    for (const one of PIECES) {
      const its = one.exec(rest)?.groups;
      if (!its) continue;
      const want = wantOf(`${its.what} ${its.late ?? ''}`);
      if (want === 'any' && shown === q && !/^(?:something|anything) /u.test(rest)) return null;
      const who = PRONOUN.test(its.who) ? whosIn(q.split(' '), life, marks).filter((one) => !one.me && isNamed(one)).map(({ said }) => said) : [its.who];
      return who.length === 1 && !/(?<!\p{L})(?:i|we|about|when|who|people)(?!\p{L})/u.test(who[0]) ? { who: who[0], want } : null;
    }
    return null;
  }
  const words = q.split(' ');
  if (!/^(?:покажи|прочитай|прочти|найди|дай|скажи|хочу|что|чего|как\p{L}+|сам\p{L}+|перв\p{L}+|последн\p{L}+|шутк\p{L}|кто)$/u.test(words[0]) || /(?<!\p{L})(?:про|о|об|когда|насчет|я|мы|кто)(?!\p{L})/u.test(q)) return null;
  let want: Want = 'any';
  let wrote = false;
  const who = words.filter((word) => {
    if (/^(?:хорош|приятн|добр|ласков|тепл|мил|нежн|красив)(?:ое|ого|ые|ую|ее|его|ейшее|ие)$/u.test(word)) { want = 'nice'; return false; }
    if (/^(?:смешн|забавн|прикольн)\p{L}+$|^шут(?:к\p{L}+|ок|ил\p{L}?)$/u.test(word)) { want = 'funny'; wrote ||= /^шут/u.test(word); return false; }
    if (/^перв(?:ое|ые|ый|ая|ым)$/u.test(word)) { want = 'first'; return false; }
    if (/^последн(?:ее|ие|им|яя)$/u.test(word)) { want = 'last'; return false; }
    if (new RegExp(`^(?:${VERB_RU}|прислал|присылал|шутил)\\p{L}{0,2}$|^(?:сообщени\\p{L}+|смс|смск\\p{L}|слов\\p{L}?|фраз\\p{L}*|письм\\p{L}+)$`, 'u').test(word)) { wrote = true; return false; }
    return !/^(?:покажи|прочитай|прочти|найди|дай|скажи|хочу|прочитать|почитать|увидеть|услышать|вспомнить|что|чего|как(?:ое|ие|ой|ую)|сам(?:ое|ые|ый)|было|были|был|это|мне|нам|нибудь|либо|то|же|вообще|из|от|еще|одно|любое|самое|за|все|всё|время)$/u.test(word);
  }).join(' ');
  return wrote && who && who.split(' ').length < 4 && (want !== 'any' || /^(?:покажи|прочитай|прочти|найди|дай|хочу)/u.test(q)) ? { who, want } : null;
}
const LAUGH = /(?<!\p{L})(?:a*(?:ha){2,}h?|lo+l|lmf?ao+|rofl|he(?:he)+|а*(?:ха){2,}х?|(?:аха|хах)[ах]*|ржу|лол|смеюсь|dying|i'?m dead|im crying)(?!\p{L})|😂|🤣|😆|💀|\){3}/iu;
function showWords({ q, russian, found, life, marks, hidden }: Task): FromLines | null {
  const asked = pieceAsked(q, russian, life, marks);
  const speaker = asked && speakerIn(asked.who, life, marks);
  if (!asked || !speaker?.names.length) return null;
  const { by } = talkOf(life.found);
  const names = new Set(speaker.names);
  const all = speaker.names.flatMap((name) => by.get(name) ?? []).filter((entry) => entry.day.length === 10 && entry.day <= life.today && !hidden(entry)).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  if (!all.length) return null;
  if (asked.want === 'first' || asked.want === 'last') return endOf(asked.want, all, { russian, found, life });
  const wordsOf = (entry: Entry) => (toldOf(entry) as Told).words;
  const telling = (entry: Entry) => wordCount(wordsOf(entry)) > 3 && wordCount(wordsOf(entry)) < 90 && !LINK.test(wordsOf(entry)) && !usual(entry, by.get((toldOf(entry) as Told).by as string) as Entry[]);
  if (asked.want === 'funny') {
    const place = new Map(life.found.map((entry, i) => [entry, i]));
    const loud = (text: string) => (/^\S*\){3}/u.test(text) && !LAUGH.test(text.replace(/\){3,}/gu, '')) ? 0.3 : LAUGH.test(text.split(/\s+/u).slice(0, 4).join(' ').replace(/\){3,}/gu, '')) ? 1 + Math.min(1, text.length / 40) + (/😂|🤣|lmf?ao|ржу|(?:ha|ха){3}/iu.test(text) ? 0.5 : 0) : 0);
    const laughed = all.flatMap((entry): { entry: Entry; back: Entry | null; n: number }[] => {
      const told = toldOf(entry) as Told;
      if (!telling(entry) || ASKS.test(told.words) || wordCount(told.words) > 40) return [];
      if (!told.group) return loud(told.mine) ? [{ entry, back: null, n: loud(told.mine) + Math.min(1, wordCount(told.words) / 15) }] : [];
      const next = life.found[(place.get(entry) as number) + 1];
      const its = next?.day === entry.day ? toldOf(next) : null;
      return its?.group === told.group && !names.has(its.by ?? '') && loud(its.mine || its.words) ? [{ entry, back: next, n: loud(its.mine || its.words) + Math.min(1, wordCount(told.words) / 15) - 0.2 }] : [];
    }).sort((a, b) => b.n - a.n || (a.entry.day < b.entry.day ? 1 : -1));
    if (!laughed.length) return null;
    const [{ entry, back }] = laughed;
    const told = toldOf(entry) as Told;
    const its = back ? toldOf(back) as Told : told;
    const laugh = quoted(cut(its.mine || its.words, 12, null), russian);
    const say = back ? withReply(entry, back, { whos: [], things: [], text: '' }, russian) : russian ? `${dateOf(entry.day, true)}, ${told.by}: ${quoted(cut(told.words, 24, null), true)}, мой ответ: ${laugh}` : `On ${dateOf(entry.day, false)} ${told.by} wrote: ${quoted(cut(told.words, 24, null), false)} I answered: ${laugh}`;
    return answered(say, laughed.slice(1, 8).map((one) => one.entry), back ? [entry, back] : [entry], 'chats', entry.day);
  }
  const entryOf = (said: string, day: string): Entry | undefined => { const start = squash(said).slice(0, 24); return all.find((entry) => (entry.day === day || entry.wrote === day) && squash(wordsOf(entry)).includes(start)); };
  const kind = kindWords(life.theirs ?? life.pairs).filter(({ who }) => names.has(who)).slice(0, 30).flatMap(({ said, day }) => entryOf(said, day) ?? []);
  // "love you" alone is a habit; what was written once is worth reading
  const nice = kind.filter((entry) => telling(entry) && !ASKS.test(wordsOf(entry)) && toMe(wordsOf(entry)) && !PLEASE.test(wordsOf(entry))).map((entry, i) => ({ entry, n: Math.min(12, wordCount(wordsOf(entry))) / 3 - i / 8 + (TO_THEM.test(wordsOf(entry)) ? 2 : 0) })).sort((a, b) => b.n - a.n).map(({ entry }) => entry);
  const best = [...new Set([...nice, ...(asked.want === 'nice' ? kind : all.filter((entry) => telling(entry) && !ASKS.test(wordsOf(entry))).sort((a, b) => Math.min(20, wordCount(wordsOf(b))) - Math.min(20, wordCount(wordsOf(a))) || (a.day < b.day ? 1 : -1)))])];
  if (!best.length || (asked.want === 'nice' && (!toMe(wordsOf(best[0])) || PLEASE.test(wordsOf(best[0]))))) return null;
  return answered(sayLine(best[0], null, 'theirs', russian), best.slice(1, 8), [best[0]], 'chats', best[0].day);
}
/** "Love it when the bus is empty" is kind to nobody: "you", or a dear word, is said to me. */
const toMe = (words: string): boolean => TO_THEM.test(words) || unitsOf(words).some((unit) => callsIn(unit, () => false).some((word) => low(word) !== 'love'));
const PLEASE = /(?<!\p{L})(?:please|pls|plz|can you|could you|пожалуйста|прошу|давай|можешь|скинь|пришли)(?!\p{L})/iu;
const squash = (text: string) => low(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** The first or the last thing they wrote, also of somebody who writes only in a group of ours. */
function endOf(want: 'first' | 'last', all: Entry[], { russian, found, life }: Pick<Task, 'russian' | 'found' | 'life'>): FromLines | null {
  const [entry, ...rest] = want === 'first' ? all : [...all].reverse();
  const told = toldOf(entry) as Told;
  const its = lineIn(found, life);
  const says = found.kind === 'answer' && (want === 'first' ? /(?<!\p{L})(?:first|перв\p{L}+)(?!\p{L})/iu : /(?<!\p{L})(?:last|latest|последн\p{L}+)(?!\p{L})/iu).test(found.say);
  // an answer that says so stays, unless an older chat with them has an earlier one
  const others = its && toldOf(its)?.by === told.by && !told.group && !all.includes(its) && LENT.test(life.found.filter((one) => one.day === its.day && toldOf(one)?.by === told.by).map((one) => toldOf(one)?.words).join(' '));
  if (says && !others && !(its && want === 'first' && entry.day < its.day)) return null;
  const day = dateOf(entry.wrote ?? entry.day, russian);
  const words = quoted(cut(told.words, 24, null), russian);
  const say = russian ? `${told.by}${told.group ? ` (${told.group})` : ''}, ${want === 'first' ? 'первое' : 'последнее'} сообщение здесь, ${day}: ${words}` : `The ${want} message from ${told.by}${told.group ? ` in ${told.group}` : ''} here is from ${day}: ${words}`;
  return answered(says && its && !others ? `${say} ${(found as Answered).say}` : say, rest.slice(0, 5), [entry], 'chats', entry.day);
}
// ---------- what I know of them: their work, their home, who they are with, a child's name ----------

type Fact = 'work' | 'home' | 'where' | 'with' | 'child';
const NOW = '(?: (?:now|nowadays|these days|currently|at|to|again))*';
const FACTS: [Fact, RegExp][] = [
  ['work', new RegExp(`^(?:what does|whats|what's|what is|what does) (.+?) do(?:ing)?(?: for (?:work|a living|a job|money))${NOW}$|^what does (.+?) do${NOW}$|^what(?:'s| is)? (.+?)(?:'s|s) (?:job|profession|occupation|work)${NOW}$|^(?:where does|who does) (.+?) work(?: for)?${NOW}$|^(?:does|is) (.+?) still (?:work|working|employed)(?: .+)?$`, 'u')],
  ['home', new RegExp(`^where (?:does|do|is|are) (.+?) (?:live|living|based|settled)${NOW}$|^(?:what|which) (?:city|town|country|state) (?:does|do|is) (.+?) (?:live|living)(?: in)?${NOW}$|^where did (.+?) move${NOW}$|^(?:does|is|do|are) (.+?) still (?:live|living) .+$`, 'u')],
  ['where', /^where(?:'s| is|s) (.+?)(?: (?:now|these days|at|right now|currently))+$/u],
  ['with', new RegExp(`^who (?:is|'s|did) (.+?) (?:with|dating|seeing|married to|engaged to|living with|marry|marrying)${NOW}$|^who's (.+?) (?:with|dating|seeing|married to|engaged to|marrying)${NOW}$|^what(?:'s| is|s) (.+?)(?:'s|s) (?:husband|wife|boyfriend|girlfriend|bf|gf|partner|fiancee?|fianc[eé]e?|hubby)(?:'s|s)? (?:name|called|named)$|^what(?:'s| is) the name of (.+?)(?:'s|s) (?:husband|wife|boyfriend|girlfriend|bf|gf|partner|fianc[eé]e?)$`, 'u')],
  ['child', /^what(?:'s| is|s) (.+?)(?:'s|s) (?:baby|kid|son|daughter|newborn|little one|child|grandson|granddaughter|grandkid|grandbaby)(?:'s|s)? (?:name|called|named)$|^what(?:'s| is) the name of (.+?)(?:'s|s) (?:new )?(?:baby|kid|son|daughter|child|grandson|granddaughter)$|^what (?:did|do|are|is) (.+?) (?:name|call|naming|calling) (?:the|their|her|his) (?:new )?(?:baby|kid|son|daughter|child|grandson|granddaughter|little one)$/u],
];
const NOW_RU = '(?:сейчас|щас|теперь|все еще|еще|до сих пор)';
const KID_RU = '(?:внук\\p{L}*|внучк\\p{L}+|сын\\p{L}*|доч\\p{L}+|реб[её]н\\p{L}+|малыш\\p{L}*|мальчик\\p{L}*|девочк\\p{L}+)';
const FACTS_RU: [Fact, RegExp][] = [
  ['work', new RegExp(`^(?:кем|где) (?:${NOW_RU} )*работает (.+?)(?: ${NOW_RU})*$|^(?:кем|где) (.+?) (?:${NOW_RU} )*работает(?: ${NOW_RU})*$|^(.+?) (?:кем|где) (?:${NOW_RU} )*работает(?: ${NOW_RU})*$|^чем (?:${NOW_RU} )*(?:занимается|зарабатывает) (.+)$|^кто (.+?) по профессии$|^кто по профессии (.+)$|^какая (?:работа|профессия) у (.+)$|^(.+?) (?:все еще|еще|до сих пор) работает(?: .+)?$`, 'u')],
  ['home', new RegExp(`^где (?:${NOW_RU} )*(?:живет|проживает) (.+?)(?: ${NOW_RU})*$|^где (.+?) (?:${NOW_RU} )*(?:живет|живут)(?: ${NOW_RU})*$|^(.+?) где (?:${NOW_RU} )*живет(?: ${NOW_RU})*$|^в как(?:ом городе|ой стране) (?:${NOW_RU} )*(?:живет )?(.+?)(?: живет)?(?: ${NOW_RU})*$|^куда (?:переехал\\p{L}?|уехал\\p{L}?) (.+)$|^(.+?) (?:все еще|еще|до сих пор) живет .+$`, 'u')],
  ['where', new RegExp(`^где ${NOW_RU} (.+)$|^где (.+?) ${NOW_RU}$|^(.+?) где ${NOW_RU}$`, 'u')],
  ['with', new RegExp(`^с кем (?:${NOW_RU} )*(?:встречается|живет|вместе) (.+)$|^с кем (.+?) (?:${NOW_RU} )*(?:встречается|живет|вместе)$|^(?:за кем|на ком) (?:замужем|женат|женился|вышла замуж) (.+)$|^за кого вышла (?:замуж )?(.+?)(?: замуж)?$|^как зовут (?:мужа|жену|парня|девушку|жениха|невесту) (.+)$`, 'u')],
  ['child', new RegExp(`^как (?:зовут|назвали|назвал\\p{L}?) ${KID_RU} (?:у )?(.+)$|^как (.+?) назвал\\p{L}? ${KID_RU}$`, 'u')],
];
const JOBS = 'composer|arranger|(?:music |film |tv )?producer|film director|actor|actress|singer|data scientist|architect|teacher|tutor|nurse|doctor|surgeon|engineer|programmer|developer|designer|accountant|bookkeeper|lawyer|attorney|paralegal|plumber|electrician|carpenter|welder|machinist|roofer|contractor|chef|cook|baker|barista|barber|hairdresser|stylist|realtor|driver|trucker|mechanic|technician|pharmacist|dentist|hygienist|vet|journalist|reporter|writer|editor|photographer|musician|manager|supervisor|director|salesman|saleswoman|waiter|waitress|bartender|server|cashier|librarian|professor|scientist|analyst|consultant|therapist|psychologist|firefighter|cop|officer|paramedic|pilot|farmer|gardener|cleaner|nanny|secretary|receptionist|intern|apprentice';
const JOBS_RU = 'композитор|аранжировщик|продюсер|актёр|актер|актриса|певец|певица|режиссёр|режиссер|архитектор|учитель|учительница|преподаватель|преподавательница|репетитор|воспитатель|медсестра|медбрат|врач|хирург|стоматолог|фельдшер|инженер|программист|программистка|разработчик|тестировщик|аналитик|дизайнер|бухгалтер|экономист|юрист|адвокат|сантехник|электрик|плотник|строитель|прораб|сварщик|повар|пекарь|кондитер|бариста|парикмахер|маникюрша|риелтор|водитель|таксист|дальнобойщик|механик|фармацевт|журналист|журналистка|редактор|фотограф|музыкант|актер|режиссер|менеджер|директор|начальник|продавец|официант|официантка|бармен|кассир|библиотекарь|ученый|физик|психолог|пилот|летчик|моряк|военный|полицейский|пожарный|охранник|садовник|няня|секретарь|переводчик|переводчица|гид';
const JOBS_BY = '\\p{L}{3,}(?:ером|ором|истом|исткой|ником|ницей|телем|арем|врачом|логом|графом|щиком|чиком|рачом|кассиром|поваром|сестрой|няней|гидом|директором|юристом)';
const SO = '(?:(?:just|finally|now|still|also|officially|actually|currently|already|have|has|ve) )*';
const SO_RU = '(?:(?:сейчас|теперь|уже|пока|все еще|еще|наконец|наконец-то|там|тоже|опять) )*';
/** "I'm a nurse now", "started at the harbor", «работаю в школе», «меня сократили»: said of oneself, or with the "I" left out at the beginning. */
const MY_WORK = new RegExp(`(?<!\\p{L})(?:i|im|i'm|i am|ive|i've) ${SO}(?:work(?:ing)? (?:at|for|as) (?!home|it|night|least|all|once|the moment)\\p{L}|got (?:a|the) (?:new )?(?:job|gig|position)(?! interview)|(?:got|was|been|get|getting) (?:hired|promoted|fired|laid off|let go)|(?:quit|left) (?:my|the) job|retired(?!\\p{L})|(?:an?|the new) (?:\\p{L}+ )?(?:${JOBS})(?! \\p{L}))|^${SO}(?:got (?:a|the) (?:new )?job(?! interview)|got (?:hired|promoted|fired|laid off)|quit my job|working (?:at|for|as) (?!home|it|night|least|all|once|the moment)\\p{L})|^(?:officially|finally|now) (?:an? )?(?:\\p{L}+ ){0,2}(?:certified|licensed|hired|retired|${JOBS})(?!\\p{L})|(?<!\\p{L})(?:my new job (?:at|is|as|in)|(?:got|accepted|took) (?:an?|the|their) (?:job )?offer (?:in|from|at)|started (?:my|the|a) new job|they (?:made|promoted) me (?:an? |the )?(?:\\p{L}+ )?(?:${JOBS}|to)|they hired me(?!\\p{L}| to ))|^(?:just )?started (?:at|working (?:at|for|with)) (?!\\d|noon|midnight|home|school|the (?:top|bottom|beginning|end|same)|a |an |him|her|them|this|that|like|about|around)\\p{L}`, 'u');
const RU_SELF = `(?:^|(?<!\\p{L})я )${SO_RU}`;
const MY_WORK_RU = new RegExp(`${RU_SELF}(?:работаю (?:в|во|на) (?!дом|выходн|недел|ноч|праздник|понед|вторник|сред|четверг|пятниц|суббот|воскр|январ|феврал|март|апрел|ма[ея]|июн|июл|август|сентяб|октяб|нояб|декаб|полную|полной|удал|себя|пол|износ|субб|эт|след|нов|обе|будущ|компьют|кухн|люб|так|друг)\\p{L}{3,}|работаю (?:${JOBS_BY})(?!\\p{L})|устроил(?:ся|ась) (?:(?:в|во|на|к) (?!диван|кресл|кроват|плед|солн|пляж|бар|кафе|уют|удоб|одеял|гамак)\\p{L}{3,}|на работу|${JOBS_BY})(?!\\p{L})|уволил(?:ся|ась)(?!\\p{L}))|(?<!\\p{L})я ${SO_RU}(?:(?:${JOBS_RU})(?!\\p{L})|на пенсии)|(?<!\\p{L})меня (?:взяли (?:на (?:работу|должность)|${JOBS_BY})|уволили|сократили|повысили)|^${SO_RU}(?:вышел|вышла|выхожу) на новую работу`, 'u');
/** The same of somebody, right after their name: "Gwen is a nurse", «Зоя работает в банке», «Глеб. инженер». */
const THEIR_WORK = new RegExp(`^(?:'s|s)?(?: (?:just|finally|now|also|officially|already|has))* (?:signed|accepted|got|landed|started) (?:an?|the|his|her|their) (?:[\\p{L}\\d$€£,.-]+ ){0,3}(?:job|offer|contract|position)(?!\\p{L})|^(?:'s|s| is|,)(?: (?:just|finally|now|still|also|officially|already))* (?:an?|the new|our) (?:\\p{L}+ )?(?:${JOBS})(?!\\p{L})(?! \\p{L})|^(?:'s|s)?(?: (?:is|just|finally|now|still|also|officially|already))* (?:became (?:an? )?(?:${JOBS})(?!\\p{L})|works (?:at|for|in|as) (?!home|out|on |it )\\p{L}|working (?:at|for|as) (?!home|it )\\p{L}|(?:got|has) (?:a|the) (?:new )?job|got (?:hired|promoted|fired|laid off)|retired(?!\\p{L})|quit (?:his|her|their|the) job)`, 'u');
const THEIR_WORK_RU = new RegExp(`^(?:[.,:]| -)?(?: (?:он|она|теперь|сейчас|уже|пока|все еще|еще|давно|хороший|хорошая|отличный|классный|главный))* (?:(?:${JOBS_RU})(?!\\p{L})|работает (?:в|во|на|у) (?!дом|выходн|недел|ноч|праздник|понед|вторник|сред|четверг|пятниц|суббот|воскр|полную|полной|удал|износ|компьют|люб|так|друг)\\p{L}{3,}|работает (?:${JOBS_BY})(?!\\p{L})|устроил(?:ся|ась) (?:в|во|на|к)(?!\\p{L})|уволил(?:ся|ась)(?!\\p{L})|(?:сейчас |уже )?на пенсии)`, 'u');
const MY_HOME = new RegExp(`(?<!\\p{L})(?:i|we|im|i'm|we're|i am|we are) ${SO}(?:moved|moving|live|living|relocat\\p{L}+|settled) (?:back )?(?:to|in|into) (?<at>.+)|^${SO}(?:moved|moving|relocat\\p{L}+) (?:back )?to (?<to>.+)|^(?:we |i )?${SO}(?:closed on|bought|got) (?:the|a|our) (?:new )?(?:house|home|apartment|condo)(?!\\p{L})(?<bought>.*)`, 'iu');
const MY_HOME_RU = new RegExp(`(?:^|(?<!\\p{L})(?:я|мы) )${SO_RU}(?:живу|жив[её]м|переехал\\p{L}?|переезжа(?:ю|ем)|перебрал(?:ся|ась|ись)|перебираюсь|перее(?:ду|дем)) (?:жить |обратно )?(?:в|во|на) (?<at>.+)`, 'iu');
const THEIR_HOME = /^(?:'s|s)?(?: (?:is|has|just|finally|now|still|also|already|and \p{L}+|are))* (?:moved|moving|lives|living|live|settled|relocated) (?:back )?(?:to|in|into) (?:(?:an?|the|our|their|his|her|my)(?: \p{L}+){0,3}? (?:apartment|house|place|home|studio|condo|room) (?:in|near) )?(?<at>.+)/iu;
const THEIR_HOME_RU = /^,?(?: (?:он|она|они|сейчас|теперь|уже|пока|все еще|еще|давно|наконец|тоже|и \p{L}+))* (?:жив[её]т|живут|переехал\p{L}?|переезжает|переезжают|перебрал(?:ся|ась|ись)) (?:жить |обратно )?(?:в|во|на) (?:(?:\p{L}+ ){0,2}(?:квартир\p{L}|дом|студию|студии) в )?(?<at>.+)/iu;
const I_AM_IN = /(?:^|(?<!\p{L})(?:i|im|i'm|we're|we|i am|я|мы) )(?:(?:now|still|already|here|back|сейчас|теперь|уже|пока|еще|опять|снова) )*(?:in|at|в|во|на) (?<at>.+)/iu;
/** "raining in Oslo all week", «в осло дождь», "here in Oslo": the weather is told of where one lives. */
const HERE_IN = /(?:^|(?<!\p{L})(?:here|at home|у нас|тут|здесь)(?: опять| сейчас| now)? )(?:in|в|во) (?<at>\p{L}{4,}(?: \p{L}+)?)(?<then>.*)/iu;
const WEATHER = /(?<!\p{L})(?:rain\p{L}*|snow\p{L}*|cold|freezing|hot|sunny|wind\p{L}*|degrees|дожд\p{L}*|снег\p{L}*|холод\p{L}*|мороз\p{L}*|жар\p{L}+|тепло|солн\p{L}+|ветер|ветрено|градус\p{L}*|пасмурно|ливень|\+\d+|-\d+)(?!\p{L})/iu;
/** The first words after "in" are a place, by the table of places or the ones in my own life: "in the shower" is none. */
function placeIn(text: string, life: LeadLife, moved = false): string | null {
  let had = PLACES_IN.get(life.found);
  if (!had) PLACES_IN.set(life.found, (had = new Map()));
  const words = /^(?:the )?((?:\p{L}[\p{L}'’-]*\s?){1,3})/u.exec(text)?.[1].trim().split(/\s+/u) ?? [];
  for (const n of [3, 2, 1]) {
    const typed = words.slice(0, n).join(' ');
    if (words.length < n || ru.COMMON.has(low(typed)) || typed.length < 3) continue;
    let place = had.get(typed);
    if (place === undefined) had.set(typed, (place = placeAsked(typed).known[0] ?? ru.townAmong(typed, townsOf(life)) ?? null));
    if (place) return place;
  }
  // "moving to Fern Hollow", "we moved to toledo": after such a verb what is no everyday word is a place
  const [word] = words;
  return word && (/^\p{Lu}/u.test(word) || (moved && word.length > 3 && !ru.isReal(low(word)) && !EMPTY.has(low(word)))) && !OTHER_HOME.test(low(word)) ? word : null;
}
/** «Перебрались в новый дом» names no place. */
const OTHER_HOME = /^(?:his|her|my|our|new|another|different|нов|друг|кварт|комнат|дом|общаг|общеж|офис|сво|наш|больш|отдельн|центр|кроват|палат|раз)/u;
const PLACES_IN = new WeakMap<Entry[], Map<string, string | null>>();
const TOWNS = new WeakMap<Entry[], Set<string>>();
function townsOf(life: LeadLife): Set<string> {
  let its = TOWNS.get(life.found);
  if (!its) TOWNS.set(life.found, (its = new Set([...(life.homes?.values() ?? []), ...life.found.filter(({ kind }) => kind === 'trip').map(({ text }) => /^Trip to (.+?) \(/u.exec(text)?.[1] ?? '')].flatMap((place) => place.split(/, | and /u)).filter((place) => place.length > 2))));
  return its;
}
/** Not so, only wished, or long ago. */
const NOT_SAID = /\?|(?<!\p{L})(?:not|no|never|if|wish|want\p{L}*|wanna|used to|would|could|should|might|maybe|like|as if|when i|don'?t|didn'?t|isn'?t|не|нет|никогда|если|хоч\p{L}+|хотел\p{L}*|бы|раньше|когда|мечта\p{L}+|может|как будто|типа|якобы)(?!\p{L})/iu;
/** A name in a line: "Gwen", «Глеб», never a word that only begins the sentence. */
const A_NAME = '(?<name>\\p{L}{3,})';
const MATE = 'husband|wife|boyfriend|girlfriend|bf|gf|partner|fianc[eé]e?|hubby';
const MATE_RU = 'муж\\p{L}{0,2}|жен(?:а|у|ой|ы)|пар(?:ень|ня|нем)|девушк\\p{L}+|жених\\p{L}{0,2}|невест\\p{L}+';
const MY_MATE = [new RegExp(`(?<!\\p{L})my (?:${MATE}),? ${A_NAME}`, 'iu'), new RegExp(`(?:^|[.!?] ?)${A_NAME} (?:just |finally )?proposed(?!\\p{L})`, 'iu'), new RegExp(`(?<!\\p{L})(?:engaged to|married to|marrying|dating|me and|moving in with) ${A_NAME}(?= (?:are|got|is|just|broke|moved|bought)|[.!,]|$)`, 'iu'),
  new RegExp(`(?<!\\p{L})мо(?:й|я|его|им|ю|ей) (?:${MATE_RU}),? ${A_NAME}`, 'iu'), new RegExp(`(?<!\\p{L})мы с ${A_NAME} (?:поженились|женимся|расписались|встречаемся|съехались|вместе|помолвлены|живем)`, 'iu'), new RegExp(`(?:^|[.!?] ?)${A_NAME} (?:мне )?сделал (?:мне )?предложение`, 'iu'), new RegExp(`(?<!\\p{L})(?:вышла|выхожу) (?:замуж )?за ${A_NAME}`, 'iu')];
const THEIR_MATE = [new RegExp(`^(?:'s|s) (?:new )?(?:${MATE}),? (?:is |named |called )?${A_NAME}`, 'iu'), new RegExp(`^ (?:and|&) ${A_NAME} (?:got|are|just|finally)? ?(?:married|engaged|together|dating|getting married|moved in)`, 'iu'), new RegExp(`^ (?:is |got |just |finally )*(?:married|marrying|engaged to|dating|married to|seeing) ${A_NAME}`, 'iu'), new RegExp(`^ (?:и|с) ${A_NAME} (?:поженились|женятся|расписались|встречаются|съехались|вместе|помолвлены|живут)`, 'iu'), new RegExp(`^ (?:вышла|выходит) (?:замуж )?за ${A_NAME}`, 'iu')];
const NAMED = [new RegExp(`(?<!\\p{L})(?:(?:her|his|the baby'?s) name(?: is|'s|s)|(?:we )?(?:named|naming|calling|called) (?:her|him|the baby)|welcome(?: to the world)?,?|meet|baby) ${A_NAME}`, 'iu'), new RegExp(`(?<!\\p{L})(?:назвали|назовем|зовут|имя)(?: (?:ее|её|его|девочку|мальчика|малышку|малыша|дочку|дочь|сына|внучку|внука))? ${A_NAME}`, 'iu'),
  /(?:[Ii]s here|[HhSs]h?e'?s here|a (?:boy|girl)|[Bb]orn|[Рр]одил(?:ась|ся|а|и)|(?:сын|дочь|дочка|мальчик|девочка))(?: today| last night| сегодня| ночью)?[^\p{L}]+(?<name>\p{Lu}\p{Ll}{2,})/u];
const BORN = /(?<!\p{L})(?:born|(?:is|he'?s|she'?s) here|lbs|gave birth|had (?:a|the|my) baby|had her|had him|newborn|it'?s a (?:girl|boy)|baby|родил\p{L}+|рождени\p{L}+|внучк\p{L}+|внук\p{L}*|дочк\p{L}+|сын\p{L}*|малыш\p{L}*)(?!\p{L})/iu;
const ASKS_NAME = /(?<!\p{L})(?:what(?:'s| is|s) (?:her|his|the) (?:baby'?s )?name|what did you (?:name|call)|name\?|как назвали|как зовут|как (?:ее|его) зовут|имя\?)/iu;
const NOT_A_NAME = new Set('the and she her him his they this that baby girl boy just now again back here today shower born weighs asleep yes our is was not it its so shot bump stuff clothes steps food room gate monitor мы она они это его уже как меня нас тебя вас все так вот просто'.split(' '));
const isOne = (name: string | undefined): boolean => !!name && (/^\p{Lu}/u.test(name) || (!ru.isCyrillic(name) && !ru.isReal(low(name)))) && !NOT_A_NAME.has(low(name)) && !EMPTY.has(low(name)) && !ru.COMMON.has(low(name)) && kinOf(low(name)) === null;

/** The words the lines of each kind have, to find them by the index. */
const WORDS_OF: Record<Exclude<Fact, 'where'>, string> = {
  work: `work works working job gig position hired promoted fired laid retired quit certified licensed started starting работаю работает работать работу работы устроился устроилась взяли уволили уволился уволилась сократили повысили пенсии пенсию вышла вышел ${JOBS.replace(/\|/gu, ' ')} ${JOBS_RU.replace(/\|/gu, ' ')}`,
  home: 'move moved moving live lives living settled relocated relocating closed bought house apartment condo живу живет живем живут переехал переехала переехали переезжаю переезжает переезжаем переезжают перебрался перебралась перебрались перееду переедем уехал уехала',
  with: 'husband wife boyfriend girlfriend bf gf partner fiance fiancé fiancee hubby proposed engaged married marrying dating муж мужа мужем жена жену женой жених женихом невеста парень парнем девушка поженились женимся расписались встречаемся съехались предложение замуж вместе',
  child: 'lbs oz pounds weighs born name names named naming call called baby welcome meet birth родила родился родилась назвали назовем зовут имя внучка внучку внук внука дочка дочку сын сына малыш рождением',
};
const LINES_OF = new WeakMap<Entry[], Map<Fact, Set<Entry>>>();
/** The lines that may say it, by the index and once for a life: a pattern over every line of a long life takes seconds on a phone. */
function linesFor(fact: Fact, life: LeadLife): Set<Entry> {
  let had = LINES_OF.get(life.found);
  if (!had) LINES_OF.set(life.found, (had = new Map()));
  let its = had.get(fact);
  if (its) return its;
  const text = fact === 'where' ? `${ru.PLACES.flat(2).join(' ').replace(/\*/gu, '')} ${[...townsOf(life)].join(' ')}` : WORDS_OF[fact];
  const stems = new Set(stemsOf(text));
  had.set(fact, (its = new Set((fact === 'where' ? [true] : [false, true]).flatMap((chats) => linesWith(life.found, stems, chats)))));
  return its;
}

/** The sentence of a text that says it, or two of them: "We bought it!! Fern Hollow". */
function unitIn(text: string, says: (unit: string) => boolean): string | undefined {
  const units = unitsOf(text);
  return units.find(says) ?? units.slice(1).map((unit, i) => text.slice(text.indexOf(units[i]), text.indexOf(unit, text.indexOf(units[i]) + units[i].length) + unit.length)).find((two) => /(?<!\p{L})(?:closed on|bought|got|here|born|girl|boy|родил\p{L}+)[!.…\s]/iu.test(two) && says(two));
}
const JOB_IN = new RegExp(`(?<!\\p{L})(?:${JOBS}|${JOBS_RU})(?!\\p{L})`, 'u');
const MET_A = new RegExp(`(?<!\\p{L})an? (?:[\\p{L}\\d-]+ ){0,3}(?:${JOBS})(?!\\p{L})`, 'u');
const ENDED = /(?<!\p{L})(?:laid off|let go|fired|quit|left|retired|уволил\p{L}*|сократили|на пенси[ию])(?!\p{L})/u;
/** What a line of another rule has to have in it, at the least. */
const SAYS_IT: Record<Exclude<Fact, 'where'>, RegExp> = {
  work: new RegExp(`${JOB_IN.source}|(?<!\\p{L})(?:work(?:s|ing|ed)? (?:at|for|as|in)|(?:got|new|started|his|her|my) (?:a |the |new )*job|job (?:at|as)|hired|started (?:at|as)|for a living|работа(?:ет|ю|л|ла) (?:в|на|у|\\p{L}+(?:ом|ем|ей|ой))|устроил\\p{L}*|уволил\\p{L}*|должност\\p{L}*|професси\\p{L}*)(?!\\p{L})`, 'u'),
  home: /(?<!\p{L})(?:liv(?:e|es|ing)|mov(?:ed|ing)|settled|house|home|apartment|in|жив\p{L}+|перее\p{L}+|переезж\p{L}+|дом\p{L}*|квартир\p{L}*|в|во)(?!\p{L})/u,
  with: new RegExp(`(?<!\\p{L})(?:${MATE}|${MATE_RU}|married|engaged|proposed|dating|wedding|свадьб\\p{L}*|замуж|женат\\p{L}*|женил\\p{L}*|предложение)(?!\\p{L})`, 'iu'),
  child: /\p{L}/u,
};
const MATES = new RegExp(`^(?:${MATE}|${MATE_RU})$`, 'u');
type Known = { line: Entry; unit: string; side: 'mine' | 'theirs'; uses?: Entry[] };
/** What a unit of a line says of its writer, or of who is named in it. */
/** «живём в отличном месте в центре», «живу в отеле»: for the length of a trip. */
const A_STAY = /(?<!\p{L})(?:(?:отличн|классн|прекрасн|хорош|удобн|крут|шикарн|чудесн)\p{L}+ месте|отел\p{L}+|гостиниц\p{L}+|хостел\p{L}+|hotels?|hostels?|airbnb)(?!\p{L})/u;
function saysOf(fact: Fact, unit: string, life: LeadLife): boolean {
  const text = low(unit);
  if (NOT_SAID.test(text) || wordCount(text) > 25 || (fact === 'home' && A_STAY.test(text))) return false;
  const russian = ru.isCyrillic(text);
  if (fact === 'work') return (russian ? MY_WORK_RU : MY_WORK).test(text);
  if (fact === 'home' || fact === 'where') {
    // "We bought it!! Fern Hollow"
    const its = (russian ? MY_HOME_RU : MY_HOME).exec(unit)?.groups;
    const at = its?.at ?? its?.to;
    const there = at ?? its?.bought ?? (fact === 'where' ? I_AM_IN.exec(unit)?.groups?.at : undefined);
    return !!there && placeIn(its?.bought !== undefined ? there.replace(/^[^\p{L}]+(?:in |at )?/u, '') : there, life, at !== undefined) !== null;
  }
  return fact === 'with' ? MY_MATE.some((one) => isOne(one.exec(unit)?.groups?.name)) : false;
}
function saysOfThem(fact: Fact, unit: string, who: Who, life: LeadLife): boolean {
  if (NOT_SAID.test(low(unit)) || wordCount(unit) > 25) return false;
  return [...unit.matchAll(/\p{L}+/gu)].some(({ 0: word, index }) => {
    if (!isThem(who, word) || BEFORE_NAME.test(unit.slice(0, index))) return false;
    const after = unit.slice(index + word.length);
    const text = low(after);
    // «Поехали к Глебу Сантехник ждёт»: a capital letter begins another message
    if (fact === 'work') return (ru.isCyrillic(text) ? THEIR_WORK_RU : THEIR_WORK).test(text) && !/^[.,]? ?\p{Lu}/u.test(after);
    if (fact === 'with') return THEIR_MATE.some((one) => isOne(one.exec(after)?.groups?.name));
    const at = (THEIR_HOME.exec(after) ?? THEIR_HOME_RU.exec(after))?.groups?.at;
    return !!at && placeIn(at, life, true) !== null;
  });
}
/** «Марку» is Марк, and "mark" is not. */
const isThem = (who: Who, word: string): boolean => namesThem(who, word) && !(/^[a-z]+$/u.test(word) && ru.isReal(word) && low(who.first ?? who.name ?? '') !== word);
const BEFORE_NAME = /(?<!\p{L})(?:from|to|with|for|of|about|at|by|от|у|к|ко|с|со|для|про|на|за|о|об|без|из|в|по)\s$/iu;
/** "What does Gwen do for work", «где сейчас живёт Зоя»: the newest line where they say so themselves, or somebody says it of them. */
function knownOf({ q, russian, found, life, marks, hidden }: Task): FromLines | null {
  const [fact, asked] = (russian ? FACTS_RU : FACTS).reduce<[Fact | null, string]>((had, [its, one]) => { const who = had[0] ? undefined : one.exec(q)?.slice(1).find(Boolean); return who ? [its, who] : had; }, [null, '']);
  if (!fact || /^(?:i|we|my|я|мы|it|that|this|there|кто|the)$/u.test(asked) || (found.kind === 'answer' && found.from === 'note' && fact !== 'work')) return null;
  // «муж зои» is not Зоя: whose kin does what is asked in kinfacts.ts
  if (asked.split(' ').length > 1 && asked.split(' ').some((word) => kinOf(word.replace(/'s$/u, '')) !== null || MATES.test(word)) && !/^(?:my|мо\p{L}{1,3}) \p{L}+$/u.test(asked)) return null;
  const speaker = speakerIn(asked, life, marks);
  // "I was hired at the lighthouse", with Leo further down, is my job: a note tells of theirs when its title has them
  const noted = found.kind === 'answer' && found.from === 'note' ? lineIn(found, life) : null;
  const myJob = !!noted && !(headOf(noted.text).match(/\p{L}+/gu) ?? []).some((word) => kinOf(asked.replace(/^(?:my|мо\p{L}{1,3}) /u, '')) === (kinOf(word) ?? '') || ru.sameName(word, asked) || (speaker?.names ?? []).some((name) => ru.sameName(name.split(' ')[0], word)));
  if (!speaker || speaker.role || (!speaker.who && !speaker.names.length)) return myJob && fact === 'work' ? nowhere(russian) : null;
  if (found.kind === 'answer' && found.from === 'note' && !myJob) return null;
  const { by } = talkOf(life.found);
  const names = new Set(speaker.names);
  const fine = (entry: Entry) => entry.day.length === 10 && entry.day <= life.today && !hidden(entry);
  const all: Known[] = [];
  if (fact === 'child') { const one = childOf(speaker, life, fine); if (one) all.push(one); }
  else {
    // "where is she now" is of these weeks, or of where she lives
    const lately = addDays(life.today, -60);
    for (const kind of fact === 'where' ? (['where', 'home'] as const) : [fact]) {
      const some = linesFor(kind, life);
      for (const name of speaker.names) for (const line of by.get(name) ?? []) {
        if (!some.has(line) || !fine(line) || (kind === 'where' && line.day < lately)) continue;
        const unit = unitIn((toldOf(line) as Told).words, (one) => saysOf(kind, one, life));
        if (unit) all.push({ line, unit, side: 'theirs' });
      }
    }
    const { who } = speaker;
    const some = linesFor(fact === 'where' ? 'home' : fact, life);
    if (who) for (const line of naming(who, life.found, some)) {
      const told = toldOf(line);
      if (!fine(line) || (told?.by && names.has(told.by) && !told.mine)) continue;
      // a long note is told by its title: "Wanda moved into the house by the mill: ..."
      const text = told ? told.mine : !OWN.has(line.kind) ? '' : wordCount(line.text) < 60 ? line.text : headOf(line.text);
      // "I met Omar: a tall carpenter who hums"
      const met = fact === 'work' && !told && /^(?:i|we) met \p{L}+(?: \p{L}+)?$/iu.test(headOf(line.text).trim()) ? unitsOf(line.text.slice(headOf(line.text).length)).find((one) => MET_A.test(low(one))) : undefined;
      const unit = met ?? (text && unitIn(text, (one) => saysOfThem(fact, one, who, life)));
      if (unit) all.push({ line, unit, side: 'mine' });
    }
    // «в осло дождь» month after month: where they are
    if (fact === 'home') { const one = townOf(speaker, life, fine); if (one && !all.some(({ line }) => line.day > one.line.day)) all.push(one); }
  }
  if (!all.length) {
    if (found.kind !== 'answer' || fact === 'where') return null;
    if (myJob) return nowhere(russian);
    // "the printer doesn't work" for "where does Gwen work"
    const its = lineIn(found, life);
    return !found.sure || (its ? !(fact === 'home' ? homeTold(its, speaker.who, life) : SAYS_IT[fact].test(low(bodyOf(its)))) : fact === 'home' && QUOTED.has(found.from)) ? (fact === 'home' ? nowhere(russian) : NOTHING(russian)) : null;
  }
  // a sure answer from another rule stays when its own line says it, or when what I have is older
  if (found.kind === 'answer' && found.sure && !myJob) {
    const its = lineIn(found, life);
    const told = its && toldOf(its);
    if ((!its && !(fact === 'home' && QUOTED.has(found.from))) || (told?.by && names.has(told.by) ? unitIn(told.words, (one) => saysOf(fact, one, life)) : its && speaker.who && unitIn(bodyOf(its), (one) => saysOfThem(fact, one, speaker.who as Who, life))) || (fact === 'work' && its && JOB_IN.test(low(bodyOf(its))))) return null;
  }
  all.sort((a, b) => (a.line.day < b.line.day ? 1 : a.line.day > b.line.day ? -1 : 0));
  const [best, ...rest] = all;
  // that they were let go years ago is no job of now
  const old = best.line.day < addDays(life.today, -400);
  if (fact === 'work' && old && all.every(({ unit }) => ENDED.test(low(unit))) && !/(?<!\p{L})(?:still|все еще|еще|до сих пор)(?!\p{L})/u.test(q)) return found.kind === 'answer' ? NOTHING(russian) : null;
  const say = toldOf(best.line) ? sayLine(best.line, best.unit, best.side, russian) : ownLine(best.line, best.unit, russian);
  const newest = old && (fact === 'home' || fact === 'where' || fact === 'work') ? (russian ? 'Самое свежее, что здесь есть об этом: ' : 'The newest line I have about it: ') : '';
  return answered(`${newest}${newest ? say.replace(/^On (?=\p{L})/u, 'on ') : say}`, rest.map(({ line }) => line), [best.line, ...(best.uses ?? [])], fromOf(best.line) as Answered['from'], best.line.day);
}
/** Answers that are a line of somebody's words, cut to what fits. */
const QUOTED = new Set<string>(['chats', 'diary', 'post', 'mine']);
/** Whether a line of my own has them live or move somewhere: "Wanda and her brother moved to Bergen". "What a strange world we live in" says nothing of
 * where, and what they told in a chat of their own has been read already. */
function homeTold(line: Entry, who: Who | null | undefined, life: LeadLife): boolean {
  if (line.kind === 'chat' || !who) return false;
  return line.text.split(/(?<=[.!?:;])\s+/u).some((part) => {
    const its = LIVES_IN.exec(part) ?? LIVES_IN_RU.exec(part);
    const before = part.slice(0, its?.index ?? 0).match(/\p{L}+/gu) ?? [];
    const near = before.slice(-6);
    const at = near.findLastIndex((word) => isThem(who, word));
    return !!its?.groups && at >= 0 && !near.slice(at + 1).some((word) => /^(?:i|my|me|я|мо[йяие])$/iu.test(word)) && placeIn(its.groups.at, life, true) !== null;
  });
}
const LIVES_IN = /(?<!\p{L})(?:lives?|living|moved|moving|settled|relocated) (?:back )?(?:to|in|into|near) (?<at>.+)/iu;
const LIVES_IN_RU = /(?<!\p{L})(?:жив[её]т|живут|переехал\p{L}*|перебрал\p{L}+) (?:жить |обратно )?(?:в|во|на|под) (?<at>.+)/iu;
/** The town whose weather somebody tells in three months or more, by the newest line. */
function townOf(speaker: Speaker, life: LeadLife, fine: (entry: Entry) => boolean): Known | null {
  const seen = new Map<string, { months: Set<string>; last: Known }>();
  const some = linesFor('where', life);
  for (const name of speaker.names) for (const line of talkOf(life.found).by.get(name) ?? []) {
    if (!some.has(line) || !fine(line)) continue;
    for (const unit of unitsOf((toldOf(line) as Told).words)) {
      const its = HERE_IN.exec(unit);
      if (!its?.groups || NOT_SAID.test(low(unit)) || !(WEATHER.test(its.groups.then) || !/^(?:in|в|во) /iu.test(its[0]))) continue;
      const place = placeIn(its.groups.at, life);
      if (!place) continue;
      const had = seen.get(place) ?? { months: new Set(), last: { line, unit, side: 'theirs' as const } };
      had.months.add(line.day.slice(0, 7));
      if (line.day >= had.last.line.day) had.last = { line, unit, side: 'theirs' };
      seen.set(place, had);
    }
  }
  const [first, second] = [...seen.values()].sort((a, b) => b.months.size - a.months.size);
  return first && first.months.size > 2 && first.months.size > 2 * (second?.months.size ?? 0) ? first.last : null;
}
/** A child of theirs by name: "we named her Matilda", or the word they answered "what did you name her" with. */
function childOf(speaker: Speaker, life: LeadLife, fine: (entry: Entry) => boolean): Known | null {
  const { by } = talkOf(life.found);
  const born: Known[] = [];
  const place = new Map<Entry, number>();
  const some = linesFor('child', life);
  for (const name of speaker.names) for (const line of by.get(name) ?? []) {
    if (!some.has(line) || !fine(line)) continue;
    const { words } = toldOf(line) as Told;
    if (!BORN.test(words) && !NAMED.some((one) => one.test(words))) continue;
    const unit = unitIn(words, (one) => !NOT_SAID.test(low(one)) && NAMED.some((its) => isOne(its.exec(one)?.groups?.name) && (/^\p{Lu}/u.test(its.exec(one)?.groups?.name ?? '') || !/(?<!\p{L})baby \p{Ll}/iu.test(its.exec(one)?.[0] ?? '') || BORN.test(one.replace(/(?<!\p{L})baby(?!\p{L})/iu, '')))));
    if (unit && (BORN.test(words) || between(by.get(name) ?? [], addDays(line.day, -3), addDays(line.day, 3)).some((one) => BORN.test((toldOf(one) as Told).words)))) { born.push({ line, unit, side: 'theirs' }); continue; }
    if (!BORN.test(words)) continue;
    // "what did you name her" "Matilda"
    if (!place.size) life.found.forEach((one, i) => { if (one.kind === 'chat') place.set(one, i); });
    const next = life.found.slice((place.get(line) as number) + 1, (place.get(line) as number) + 8).filter((one) => one.day === line.day);
    const told = toldOf(line) as Told;
    if (ASKS_NAME.test(told.mine)) { const back = next.find((one) => toldOf(one)?.by === name); if (back && isAnswerName(toldOf(back)?.words ?? '')) born.push({ line: back, unit: (toldOf(back) as Told).words, side: 'theirs', uses: [line] }); }
    const at = next.findIndex((one) => { const its = toldOf(one); return its?.group === told.group && ASKS_NAME.test(`${its?.by === name ? '' : its?.words ?? ''} ${its?.mine ?? ''}`); });
    const back = at < 0 ? undefined : next.slice(at).find((one) => toldOf(one)?.by === name && isAnswerName(toldOf(one)?.words ?? ''));
    if (back) born.push({ line: back, unit: (toldOf(back) as Told).words, side: 'theirs', uses: [line] });
  }
  return born.sort((a, b) => (a.line.day < b.line.day ? 1 : -1))[0] ?? null;
}
const isAnswerName = (words: string): boolean => { const all = words.match(/\p{L}+/gu) ?? []; return all.length > 0 && all.length < 4 && isOne(all[0]) && !ASKS.test(words); };
