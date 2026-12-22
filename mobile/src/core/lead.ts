// The first thing Ask says: one short answer in plain words, the way a person who knows me would say it, with at most
// three lines it rests on and the rest folded. The best kind of evidence leads: my own words from that time, then a
// person's words to me, then a counted fact. A count of messages and a mood row never lead. When nothing Ask found is
// close enough to be the answer, it says "I don't know yet" and, for what only I can tell (where I was born, where I
// grew up, my parents, who someone is to me), offers to keep my answer where the question card keeps it, so it answers
// next time. A feeling or one tired word ("sad", "so tired", a name alone) is held, not counted: one kind line and two
// plain choices.
//
// Phone-only: it reads what I typed on the phone (core/mine.ts: who someone is to me, notes to myself, my marks) and
// the screen's own choices, so ask.py has no twin of it. The rules that are about my data alone (where I was born,
// the last time I saw someone, my best month and the rest) are answers.ts shapes, with their twins in answers.py.

import { asking, inRussian, stem, words, type Answer, type Asking, type Entry, type Marks } from './ask.ts';
import { myPeopleList } from './about.ts';
import { danger } from './danger.ts';
import { when } from './dates.ts';
import { telLink } from './call.ts';
import type { Life } from './life.ts';
import { mineKey, said, saidUnder, type Mine } from './mine.ts';
import { moodSaid, moodsOf } from './moods.ts';
import { phoneOf, theirWords, warmth } from './people.ts';
import type { Pair } from './twin.ts';
import * as ru from './words.ts';

/** What the lead needs besides the answer: the lines of my life (with my own words among them), what I typed, today,
 * the people I wrote with, and my replies with the messages they answered. */
export type LeadLife = {
  found: Entry[];
  mine: Mine;
  today: string;
  people: { name: string; group?: boolean; first: string; last: string; messages: number }[];
  /** the months of my life, for who my people are (about.ts: myPeopleList) */
  months?: Life['months'];
  pairs: Pair[];
};

/** Where the answer comes from, said in a small line under it. */
export type From = 'note' | 'diary' | 'post' | 'mine' | 'chats' | 'counted' | 'trips' | 'calendar' | 'work' | 'photos' | 'data';

/** A line someone wrote me, with who and when. */
export type Quote = { who: string; said: string; day: string };

export type Reply =
  /** the phone's AI wrote the answer: shown as it is, with its numbered lines */
  | { kind: 'written' }
  /** one short answer, where it's from, at most three lines it used, and the rest. `full` is the whole counted
   * sentence when the answer is a part of it. `tell` is a question I can answer right here (the question card's id). */
  | { kind: 'answer'; say: string; from: From; lines: Entry[]; rest: Entry[]; full?: string; tell?: string }
  /** nothing close enough: "I don't know yet", why, and what came close. `tell`: as above. */
  | { kind: 'unknown'; why: string; rest: Entry[]; tell?: string }
  /** words that may mean someone is in danger (danger.ts): how to reach a person now, and nothing beside it. `call` are
   * my people with a number I typed, the ones I chose first; `near` are people I could write to when no one has one */
  | { kind: 'help'; call: { name: string; number: string }[]; near: string[] }
  /** a feeling or a name alone: one kind line (theirs, or a note of mine), and the people I could write to */
  | { kind: 'held'; quote: Quote | null; note: string | null; writeTo: string[]; open?: boolean };

/** An answer of at most this many words is said whole; a longer counted sentence is said by its most fitting part. */
export const SHORT = 25;

// ---------- the kinds of evidence ----------

const OWN = new Set(['my line', 'my answer', 'my words', 'my note', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'comment']);
/** Lines that are a count, never the answer by themselves. */
const NEVER_LEAD = new Set(['person', 'mood', 'messages', 'searches', 'music', 'watched', 'time', 'sleep', 'steps', 'location history', 'period', 'AI chat']);

function fromOf(kind: string): From {
  if (kind === 'my note' || kind === 'Keep note') return 'note';
  if (kind === 'diary') return 'diary';
  if (kind === 'my line' || kind === 'my answer' || kind === 'my words') return 'mine';
  if (OWN.has(kind)) return 'post';
  if (kind === 'chat') return 'chats';
  if (kind === 'trip') return 'trips';
  if (kind === 'calendar') return 'calendar';
  if (kind === 'LinkedIn') return 'work';
  if (kind === 'photos') return 'photos';
  return 'data';
}

/** The small line under an answer, in the question's language. */
export function fromWords(from: From, russian: boolean): string {
  const en: Record<From, string> = {
    note: 'from my note', diary: 'from my diary', post: 'from my post', mine: 'from my own words', chats: 'from my chats',
    counted: 'counted from my data', trips: 'from my trips', calendar: 'from my calendar', work: 'from LinkedIn', photos: 'from my photos',
    data: 'from my data',
  };
  const rus: Record<From, string> = {
    note: 'из моей заметки', diary: 'из моего дневника', post: 'из моего поста', mine: 'мои собственные слова', chats: 'из моих переписок',
    counted: 'посчитано по моим данным', trips: 'из моих поездок', calendar: 'из моего календаря', work: 'из LinkedIn', photos: 'из моих фото',
    data: 'из моих данных',
  };
  return (russian ? rus : en)[from];
}

// ---------- the words of a line, in either language ----------

/** Words that mean the same in English and Russian, so what I typed in one is found by a question in the other ("когда
 * я гулял с папой" and "when did I walk with dad"). Each group is stemmed as the search stems. */
const SAME_MEANING: string[][] = [
  ['dad', 'father', 'папа', 'папы', 'папой', 'папе', 'папу', 'отец', 'отца', 'отцом'],
  ['mom', 'mum', 'mother', 'мама', 'мамы', 'мамой', 'маме', 'маму', 'мать', 'матери'],
  ['grandpa', 'grandfather', 'дедушка', 'дедушки', 'дедушкой', 'деда', 'дед'],
  ['grandma', 'grandmother', 'бабушка', 'бабушки', 'бабушкой', 'бабуля'],
  ['sister', 'сестра', 'сестры', 'сестрой'],
  ['brother', 'брат', 'брата', 'братом'],
  ['walk', 'walked', 'walking', 'гулял', 'гуляла', 'гуляли', 'гулять', 'погуляли', 'прогулка', 'прогулке', 'прогулку'],
  ['born', 'родился', 'родилась', 'рождения'],
  ['school', 'школа', 'школы', 'школе', 'школу'],
  ['work', 'job', 'работа', 'работы', 'работе', 'работу'],
  ['cat', 'кошка', 'кот', 'кошку', 'кота'],
  ['river', 'embankment', 'набережная', 'набережной', 'река', 'реки', 'реке'],
];
const MEANING = new Map<string, Set<string>>();
for (const group of SAME_MEANING) {
  const stems = new Set(group.map((word) => stem(word)));
  for (const one of stems) MEANING.set(one, stems);
}

/** The stems a question's own word may be found as: itself, its other spellings, and the same word in the other language. */
function lookFor(q: Asking): Set<string>[] {
  return q.own.map((word, n) => {
    const out = new Set([word, ...(q.alts[n] ?? [])]);
    for (const one of [...out]) for (const same of MEANING.get(one) ?? []) out.add(same);
    return out;
  });
}

const OWN_WORDS = new WeakMap<Entry[], { entry: Entry; words: Set<string> }[]>();

/** My own lines with their words, read once per list of lines: a life of real size has thousands. */
function ownLines(found: Entry[]): { entry: Entry; words: Set<string> }[] {
  let kept = OWN_WORDS.get(found);
  if (!kept) {
    kept = found.filter((entry) => OWN.has(entry.kind)).map((entry) => ({ entry, words: new Set(words(entry.text)) }));
    OWN_WORDS.set(found, kept);
  }
  return kept;
}

/** Words too common to make a line the answer by themselves ("what did I do on this day" is not about any day). */
const VAGUE = new Set('day days thing things time times life stuff happen today week month year do did день дни жизнь время'.split(' ').map((word) => stem(word)));

/** How many of the question's own words a line has, and whether one of them is more than a name, a place or a common word. */
function hits(q: Asking, look: Set<string>[], said: Set<string>): { n: number; more: boolean } {
  let n = 0;
  let more = false;
  look.forEach((each, i) => {
    if ([...each].some((word) => said.has(word))) {
      n++;
      if (!q.names[i]?.length && !q.places[i] && !VAGUE.has(q.own[i])) more = true;
    }
  });
  return { n, more };
}

/** Whether the lines behind a counted sentence have none of the question's own words that are more than a name: the
 * sentence answers something next to what I asked ("когда я гулял с папой" counted as my steps). */
function offTopic(q: Asking, look: Set<string>[], backing: Entry[]): boolean {
  return !backing.some((entry) => hits(q, look, new Set(words(entry.text))).more);
}

/** A line of my own that has every word the question asks about, one of them more than a name: "когда я гулял с папой"
 * and my line about today "Гуляли с папой по набережной". The newest of the best. */
function ownAnswer(q: Asking, found: Entry[]): Entry | null {
  if (!q.own.length) return null;
  const look = lookFor(q);
  let best: Entry | null = null;
  for (const { entry, words: said } of ownLines(found)) {
    const { n, more } = hits(q, look, said);
    if (n === q.own.length && more && (!best || entry.day >= best.day)) best = entry;
  }
  return best;
}

/** Whether a line is close enough to be the answer: half the question's own words at least, or, for a question with
 * none (a time, a kind), a line of the kind or time it asks for. */
function closeEnough(q: Asking, entry: Entry, look: Set<string>[]): boolean {
  if (!q.own.length) return q.timed || q.kinds.has(entry.kind);
  const { n } = hits(q, look, new Set(words(entry.text)));
  return n >= 1 && n * 2 >= q.own.length;
}

// ---------- saying a line ----------

const CHAT = /^(.+?): “(.*)” Me: “(.*)”$/u;
const PERSON = /^(.*): first message (.+?), last message (.+?), ([\d,]+) messages$/u;
const TRIP_COUNTS = /, \d+ days, [\d,]+ photos(?=:|$)/u;

/** A text cut to about `most` words, with "…" when cut. */
export function clip(text: string, most = 18): string {
  const parts = text.trim().split(/\s+/);
  return parts.length <= most ? text.trim() : `${parts.slice(0, most).join(' ')}…`;
}

const dateOf = (day: string, russian: boolean) => (russian ? ru.date(when(day)) : when(day));
const quoted = (text: string, russian: boolean) => (russian ? `«${text.replace(/[.]+$/u, '')}»` : `“${text}”`);

/** One line as a sentence of mine: "On May 27, 2024 I wrote: ...", "On Feb 24, 2021 Mom wrote: ...". */
export function phrase(entry: Entry, russian = false): string {
  const day = dateOf(entry.day, russian);
  const on = entry.day.length === 10 ? 'On' : 'In';
  if (entry.kind === 'my words') return entry.text;
  if (entry.kind === 'my answer') return russian ? `${day}, мой ответ: ${clip(entry.text)}` : `I answered: ${clip(entry.text)}`;
  if (OWN.has(entry.kind)) return russian ? `${day}, мои слова: ${quoted(clip(entry.text), true)}` : `${on} ${day} I wrote: ${clip(entry.text)}`;
  if (entry.kind === 'chat') {
    const chat = CHAT.exec(entry.text);
    if (chat) {
      return russian
        ? `${day}, ${chat[1]}: ${quoted(clip(chat[2], 10), true)}, мой ответ: ${quoted(clip(chat[3], 10), true)}`
        : `${on} ${day} ${chat[1]} wrote: ${quoted(clip(chat[2], 10), false)} I answered: ${quoted(clip(chat[3], 10), false)}`;
    }
  }
  if (entry.kind === 'trip') return entry.text.replace(TRIP_COUNTS, '');
  if (entry.kind === 'calendar') return russian ? `${day}, в моём календаре: ${entry.text}` : `${on} ${day}, my calendar says: ${entry.text}`;
  if (entry.kind === 'LinkedIn') return russian ? `${day}, LinkedIn: ${entry.text}` : `${on} ${day}, LinkedIn says: ${entry.text}`;
  return `${day}: ${clip(entry.text)}`;
}

/** A line as the screen shows it, in plain words: a mood row says the month plainly ("Mostly very good, 14 days
 * marked", never the mood app's "rad"), and a person's row says the count, not a database record. */
export function plain(entry: Entry, russian = false): Entry {
  if (entry.kind === 'mood') {
    const moods = moodsOf(entry);
    if (moods) {
      const words_ = moodSaid(moods, russian);
      return { ...entry, text: `${words_[0].toUpperCase()}${words_.slice(1)}, ${russian ? `отмечено дней: ${moods.days}` : `${moods.days} day${moods.days === 1 ? '' : 's'} marked`}` };
    }
  }
  if (entry.kind === 'person') {
    const said = PERSON.exec(entry.text);
    if (said) {
      const span = (text: string) => text.replace(/^(\w{3}) \d{1,2}, (\d{4})$/u, '$1 $2');
      return { ...entry, text: russian ? `${said[1]}: ${said[4].replace(/,/g, ' ')} сообщ., ${ru.date(span(said[2]))} – ${ru.date(span(said[3]))}` : `${said[1]}: ${said[4]} messages, ${span(said[2])} to ${span(said[3])}` };
    }
  }
  return entry;
}

/** A long counted sentence said by its most fitting part: "when was I happiest" by "My best months were ...". */
export function shortened(text: string, q: Asking, russian: boolean): string {
  if (text.split(/\s+/).length <= SHORT) return text;
  const parts = text.match(/[^.!?]+[.!?]+(?=\s|$)/gu)?.map((part) => part.trim()) ?? [text];
  if (parts.length < 2) return text;
  if (!/happ|sad|best|worst|lowest|hardest|счастл|грус|лучш|худш|тяжел/iu.test(q.question)) return parts[0];
  const low = q.side === 'sad' || /worst|lowest|hardest|saddest|худш|тяжел|грус/iu.test(q.question);
  const best = russian ? (low ? /низк|тяжел/iu : /лучш/iu) : low ? /lowest|worst|least/iu : /best|most/iu;
  return parts.find((part, n) => n > 0 && best.test(part) && part.split(/\s+/).length <= SHORT) ?? parts[0];
}

// ---------- a feeling, a name alone, and who I could write to ----------

const STILL = new Set(
  `i i'm im i’m am feel feeling felt so very really just a bit little kind of today now right this morning tonight
мне я очень так сегодня сейчас как-то чувствую себя немного совсем что-то`.split(/\s+/),
);
const FEELINGS = new Set(
  `sad tired lonely alone exhausted down low anxious scared afraid lost bad awful empty overwhelmed stressed upset unhappy
depressed sleepy worn out drained hurt miserable blue sick grieving
грустно грустный грустная устала устал одиноко одна один тоскливо тоска плохо тревожно страшно тяжело пусто грусть хреново
печально больно`.split(/\s+/),
);

/** Whether a question is a feeling, not a question: every word is a feeling or a small word around one ("so tired",
 * "мне грустно", "I feel lonely"). */
export function isFeeling(given: string): boolean {
  const said = given.toLocaleLowerCase().replace(/ё/gu, 'е').match(/[\p{L}'’-]+/gu) ?? [];
  const left = said.filter((word) => !STILL.has(word));
  return left.length > 0 && left.length <= 3 && left.every((word) => FEELINGS.has(word));
}

/** The person a question is only the name of ("grandpa", "дедушка", "Anna Berg"), or null. */
export function nameAlone(q: Asking, given: string): string | null {
  if (!q.own.length || q.kinds.size || q.timed || (given.match(/[\p{L}]+/gu) ?? []).length > 3) return null;
  const named = new Set(q.names.flat());
  if (named.size !== 1 || !q.names.every((each) => each.length)) return null;
  return [...named][0];
}

const WRITE_TO = /(?<![\p{L}])(?:who\s+(?:should|could|can)\s+i\s+(?:call|write|text|talk|reach)|кому\s+(?:мне\s+)?(?:позвонить|написать))/iu;

/** Whether a question asks who to write to ("who should I call"). */
export const asksWhoToWrite = (given: string) => WRITE_TO.test(given);

/** Up to three people I could write to: the ones I chose as my people first, then the ones I wrote with latest, then
 * most. Never a group, someone I said has died, or someone I keep out of Today: this is the app bringing them up. */
export function writeTo(life: Pick<LeadLife, 'people' | 'mine'>, marks: Marks, limit = 3): string[] {
  const close = (name: string) => (said(life.mine, mineKey.personClose(name)) ? 0 : 1);
  return life.people
    .filter((person) => !person.group && !marks.gone.has(person.name) && !marks.quiet.has(person.name))
    .sort((a, b) => close(a.name) - close(b.name) || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0) || b.messages - a.messages)
    .slice(0, limit)
    .map((person) => person.name);
}

/** Who I can reach now: up to three people whose number I typed (never someone who has died or that I keep out of
 * Today), and when there are none, two people I could write to. My people come first, in the order Me and the hard day
 * show them (about.ts: myPeopleList), then the others, the latest I wrote with first. */
export function help(life: Pick<LeadLife, 'people' | 'mine' | 'months' | 'today'>, marks: Marks): Extract<Reply, { kind: 'help' }> {
  const mine = myPeopleList({ months: life.months ?? new Map(), people: life.people as Life['people'] }, life.mine, life.today)
    .filter((person) => !person.gone && !marks.gone.has(person.name) && !marks.quiet.has(person.name))
    .map((person) => person.name);
  const names = [...new Set([...mine, ...writeTo(life, marks, Infinity)])];
  const call = names.flatMap((name) => {
    const number = phoneOf(life.mine, name);
    return number && telLink(number) ? [{ name, number }] : [];
  });
  return { kind: 'help', call: call.slice(0, 3), near: call.length ? [] : names.slice(0, 2) };
}

/** Whether a day falls in a year or month I handle with care. */
const inCare = (marks: Marks, day: string) => marks.care.has(day.slice(0, 4)) || marks.care.has(day.slice(0, 7));

/** Their words to me, the newest first: the warm ones (people.ts: theirWords), and when there are few, their latest others too. */
export function wordsFrom(pairs: Pair[], name: string, limit = 3): Quote[] {
  const warm = theirWords(pairs, { name, group: false }).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  const out: Quote[] = warm.slice(0, limit).map((one) => ({ who: name, said: one.said, day: one.day }));
  if (out.length >= limit) return out;
  const seen = new Set(out.map((one) => one.said.toLowerCase()));
  for (let i = pairs.length - 1; i >= 0 && out.length < limit; i--) {
    const pair = pairs[i];
    if (pair.person !== name || !pair.said.trim() || seen.has(pair.said.trim().toLowerCase())) continue;
    seen.add(pair.said.trim().toLowerCase());
    out.push({ who: name, said: pair.said.trim(), day: pair.day });
  }
  return out.sort((x, y) => (x.day < y.day ? 1 : x.day > y.day ? -1 : 0));
}

const KIND_WORDS = new WeakMap<Pair[], Quote[]>();

/** The kindest things people wrote me, the warmest and newest first, read once per list of replies. */
function kindWords(pairs: Pair[]): Quote[] {
  let kept = KIND_WORDS.get(pairs);
  if (!kept) {
    const best = new Map<string, Quote & { score: number }>();
    for (const pair of pairs) {
      const text = pair.said.trim();
      if (!text || text.length > 240) continue;
      const score = warmth(text);
      if (score < 2) continue;
      const key = `${pair.person}\n${text.toLowerCase()}`;
      const had = best.get(key);
      if (!had || pair.day > had.day) best.set(key, { who: pair.person, said: text, day: pair.day, score });
    }
    kept = [...best.values()].sort((a, b) => b.score - a.score || (a.day < b.day ? 1 : -1)).map(({ who, said: words_, day }) => ({ who, said: words_, day }));
    KIND_WORDS.set(pairs, kept);
  }
  return kept;
}

/** Something to hold on a hard day: a note I wrote myself for a day like this, else a kind line someone wrote me, one
 * of the kindest, another each day. Never from someone who has died or that I keep out of Today, never from a time I
 * handle with care: nothing comes by surprise. */
export function holding(life: LeadLife, marks: Marks): { quote: Quote | null; note: string | null } {
  const notes = saidUnder(life.mine, 'self:');
  if (notes.length) return { quote: null, note: notes[notes.length - 1][1] };
  const allowed = kindWords(life.pairs).filter((one) => !marks.gone.has(one.who) && !marks.quiet.has(one.who) && !inCare(marks, one.day));
  if (!allowed.length) return { quote: null, note: null };
  const pick = allowed.slice(0, 5);
  const day = Number(life.today.replace(/-/g, '')) || 0;
  return { quote: pick[day % pick.length], note: null };
}

// ---------- a person ----------

const WHO_IS = /^\s*(?:who\s*(?:is|was|['’]s|s)\b|whos\b|tell\s+me\s+about\b|what\s+(?:is|was|does)\s+.+\s+(?:to\s+me|mean\s+to\s+me)\b)|^\s*кто\s+(?:так(?:ой|ая|ие)\s+|для\s+меня\s+|мне\s+)?/iu;
const WROTE = /\bwhat\s+(?:did|does|has)\s+.+\s+(?:write|written|say|said|tell|told)\b|\b(?:words|messages)\s+from\b|(?<![\p{L}])что\s+(?:мне\s+)?(?:писал|писала|написал|написала|говорил|говорила|сказал|сказала|пишет)/iu;

/** The one person a question is about, and whether it asks who they are or what they wrote me. */
export function personAsked(q: Asking, given: string): { name: string; asks: 'who' | 'wrote' } | null {
  const named = new Set(q.names.flat());
  if (named.size !== 1) return null;
  const [name] = named;
  if (WROTE.test(given)) return { name, asks: 'wrote' };
  if (WHO_IS.test(given) && !/\b(?:best|bestie|лучш)/iu.test(given)) return { name, asks: 'who' };
  return null;
}

const asLine = (quote: Quote): Entry => ({ day: quote.day, kind: 'their words', text: `${quote.who}: “${quote.said}”` });

function personReply(life: LeadLife, marks: Marks, name: string, asks: 'who' | 'wrote', russian: boolean, others: Entry[]): Reply {
  const theirs = wordsFrom(life.pairs, name, 4);
  const first = name.split(' ')[0];
  const mentions = ownLines(life.found)
    .filter(({ entry }) => entry.kind !== 'my words' && new RegExp(`(?<![\\p{L}])${first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'iu').test(entry.text))
    .map(({ entry }) => entry)
    .reverse()
    .slice(0, 2);
  const warm = theirs.filter((quote) => warmth(quote.said) >= 2);
  const used = [...warm.map(asLine), ...mentions];
  const rest = others.filter((entry) => !(entry.kind === 'chat' && entry.text.startsWith(`${name}: `)));
  const said_ = (quote: Quote) =>
    russian ? `${quote.who}, ${dateOf(quote.day, true)}: ${quoted(quote.said, true)}` : `${quote.who} wrote to me on ${when(quote.day)}: “${quote.said}”`;
  if (asks === 'wrote') {
    if (!theirs.length) return { kind: 'unknown', why: russian ? `У меня нет сообщений от ${name}.` : `I have no messages from ${name} on this phone.`, rest };
    return { kind: 'answer', say: said_(theirs[0]), from: 'chats', lines: theirs.slice(1, 4).map(asLine), rest };
  }
  const gone = marks.gone.get(name) ?? null;
  const is = said(life.mine, mineKey.personIs(name));
  if (is) {
    const plainIs = /^(?:my|a|an|the|our|мой|моя|моё|мои|наш|наша)\s/iu.test(is);
    const say = russian
      ? `${name}: ${is.replace(/[.]+$/u, '')}.`
      : plainIs ? `${name} ${gone ? 'was' : 'is'} ${is.replace(/[.]+$/u, '')}.` : `${name}, in my words: “${is.replace(/[.]+$/u, '')}.”`;
    return { kind: 'answer', say: gone ? `${say} ${gone}` : say, from: 'mine', lines: used.slice(0, 3), rest };
  }
  const tell = `person:${name}`;
  if (warm.length) return { kind: 'answer', say: said_(warm[0]), from: 'chats', lines: used.slice(1, 4), rest, tell };
  if (mentions.length) return { kind: 'answer', say: phrase(mentions[0], russian), from: fromOf(mentions[0].kind), lines: mentions.slice(1), rest, tell };
  return { kind: 'unknown', why: russian ? `Пока не записано, кто ${name} для меня.` : `I haven't said who ${name} is to me yet.`, rest, tell };
}

/** Whether a counted sentence says a line's own words (a note it quotes, my reply on this day), so the line is where
 * it comes from. */
function quotes(sentence: string, entry: Entry): boolean {
  const chat = entry.kind === 'chat' ? CHAT.exec(entry.text) : null;
  const text = chat ? chat[3] : entry.text;
  const start = text.split(/\s+/).slice(0, 3).join(' ').toLowerCase();
  return (OWN.has(entry.kind) || entry.kind === 'chat') && start.length > 2 && sentence.toLowerCase().includes(start);
}

// ---------- the answer ----------

/**
 * What Ask says first for a question, from the answer it found (ask.ts: answer) and my life. In this order:
 * 0. words that may mean someone is in danger: how to reach a person now, before anything else;
 * 1. a feeling, a tired word or a name alone is held: one kind line and two plain choices;
 * 2. "who should I call": the people I could write to;
 * 3. a question about one person: who they are to me in my words, or their words to me;
 * 4. a counted sentence that says my data doesn't know: "I don't know yet", with a field when only I can tell;
 * 5. a line of my own that has every word I asked about beats a counted sentence ("когда я гулял с папой");
 * 6. a counted sentence, said short;
 * 7. "why": my own words from around then, before what a service recorded;
 * 8. the closest line that isn't a count, when it's close enough; else "I don't know yet".
 */
export function lead(a: Answer, given: string, life: LeadLife, marks: Marks): Reply {
  if (danger(given)) return help(life, marks);
  if (a.kind === 'written') return { kind: 'written' };
  const russian = inRussian(given);
  const q = asking(life.found, given, life.today);
  const all: Entry[] = a.kind === 'nothing' ? [] : [...new Set([...a.top, ...a.records])];
  const show = (entries: Entry[]) => entries.map((entry) => plain(entry, russian));

  if (isFeeling(given)) return { kind: 'held', ...holding(life, marks), writeTo: writeTo(life, marks) };
  const alone = nameAlone(q, given);
  if (alone) {
    const [quote] = wordsFrom(life.pairs, alone, 1);
    return { kind: 'held', quote: quote ?? null, note: null, writeTo: marks.gone.has(alone) ? writeTo(life, marks) : [alone, ...writeTo(life, marks).filter((name) => name !== alone)].slice(0, 3) };
  }
  if (asksWhoToWrite(given)) return { kind: 'held', quote: null, note: null, writeTo: writeTo(life, marks), open: true };

  const person = personAsked(q, given);
  if (person) {
    const reply = personReply(life, marks, person.name, person.asks, russian, all);
    return reply.kind === 'answer' || reply.kind === 'unknown' ? { ...reply, rest: show(reply.rest), ...(reply.kind === 'answer' ? { lines: show(reply.lines) } : {}) } : reply;
  }

  if (a.kind === 'nothing') {
    const own = ownAnswer(q, life.found);
    if (own) return { kind: 'answer', say: phrase(own, russian), from: fromOf(own.kind), lines: [], rest: [] };
    return { kind: 'unknown', why: russian ? 'В моей жизни пока ничего такого нет.' : 'Nothing in my life matches that yet.', rest: [] };
  }
  if (a.summary && a.alone) return { kind: 'unknown', why: a.summary, rest: [], ...(a.about ? { tell: a.about } : {}) };

  const look = lookFor(q);
  const own = ownAnswer(q, life.found);
  const backing = a.summary ? a.top.slice(0, a.backed ?? a.top.length) : [];
  if (own && (!a.summary || offTopic(q, look, backing))) {
    const rest = all.filter((entry) => entry !== own);
    return { kind: 'answer', say: phrase(own, russian), from: fromOf(own.kind), lines: [], rest: show(rest), ...(a.summary ? { full: a.summary } : {}) };
  }
  if (a.summary) {
    const say = shortened(a.summary, q, russian);
    const first = backing[0];
    const from: From = first && quotes(a.summary, first) ? fromOf(first.kind) : 'counted';
    const lines = backing.slice(0, 3);
    return { kind: 'answer', say, from, lines: show(lines), rest: show(all.filter((entry) => !lines.includes(entry))), ...(say !== a.summary ? { full: a.summary } : {}) };
  }
  if (q.why) {
    const mine = a.top.find((entry) => OWN.has(entry.kind));
    if (mine) {
      const lines = a.top.filter((entry) => entry !== mine && !NEVER_LEAD.has(entry.kind)).slice(0, 2);
      return { kind: 'answer', say: phrase(mine, russian), from: fromOf(mine.kind), lines: show(lines), rest: show(all.filter((entry) => entry !== mine && !lines.includes(entry))) };
    }
  }
  const top = a.top.find((entry) => !NEVER_LEAD.has(entry.kind));
  if (!top || !closeEnough(q, top, look)) {
    return { kind: 'unknown', why: russian ? 'Ничего из найденного не отвечает на это прямо.' : 'Nothing I found answers that directly.', rest: show(all) };
  }
  const lines = a.top.filter((entry) => entry !== top).slice(0, 2);
  return { kind: 'answer', say: phrase(top, russian), from: fromOf(top.kind), lines: show(lines), rest: show(all.filter((entry) => entry !== top && !lines.includes(entry))) };
}
