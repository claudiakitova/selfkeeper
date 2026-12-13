// My twin: a reply to a message, written the way I write, from the replies I wrote before. A port of
// toolkit/lifekeeper/twin.py, so the phone finds the same past replies as the computer and sends a model the same
// words. tests/twin.test.ts checks it against the toolkit on Mira's made-up chats (fixture demo-twin.json, made by
// scripts/make_fixtures.py).
//
// From my chats with one person at a time, the readers keep every reply I wrote with the message before it (readers.ts:
// FileLife.conversation). For a new message, the twin finds the messages most like it and shows what I answered. The
// phone's own AI, where there is one, gets those replies, a few counted notes on how I write and the lines of my life
// that match, and drafts the next reply. A sentence with a date or a number it wasn't given is left out. Nothing is
// trained, and nothing leaves the phone.

import { line, numbers, search, sentences, stem, STOP, type Entry, type Write } from './ask.ts';
import type { FileLife } from './readers.ts';
import { casefold, splitLines, squash } from './text.ts';

/** A reply I wrote, with the message before it. */
export type Pair = { day: string; person: string; said: string; reply: string };

/** What a model is told, word for word as twin.py tells it. */
export const SYSTEM =
  'You write the next chat message for one person, in their own voice.\n' +
  '- You get replies this person really wrote to messages like this one, and notes on how they write. Write like them: ' +
  'the same length, tone, language, punctuation and emoji.\n' +
  '- Facts about their life come only from the numbered records, when there are any. Never make up a fact, a plan, a ' +
  'date, a name or a number. If the reply needs a fact you were not given, stay general or ask a question back.\n' +
  '- Give only the reply itself: no quotation marks, no name in front, no explanation.\n' +
  '- Reply in the language of the message.';

const EXAMPLES = 8; // how many of my past replies a model gets
const CLOSE = 0.4; // a message is like this one when it has this share of its words, rare words counting more
const RECORDS = 4; // how many lines of my life
const TURNS = 3; // how much of the talk so far

/** Every reply I wrote with the message before it, in the order found. */
export function pairs(files: Pick<FileLife, 'replies'>): Pair[] {
  return files.replies.map(([day, person, said, reply]) => ({ day, person, said, reply }));
}

// ---------- messages like this one ----------

/** Python's [^\W_]+: letters and numbers in any language. */
const WORD = /[\p{L}\p{N}]+/gu;

/** Every word of a chat message in its base form. Short messages are mostly small words ("how are you"), so none is left
 * out. A message without words (an emoji, "?") is its own token. */
export function tokens(text: string): string[] {
  const found = (text.match(WORD) ?? []).map((word) => stem(casefold(word)));
  if (found.length) return found;
  const whole = squash(text);
  return whole ? [casefold(whole)] : [];
}

type Prepared = { lengths: number[]; counts: Map<string, number>[]; inHowMany: Map<string, number>; average: number };

/** The words of every message I answered, counted once for a list of replies: a talk asks again and again. */
const prepared = new WeakMap<Pair[], Prepared>();

function prepare(found: Pair[]): Prepared {
  let ready = prepared.get(found);
  if (!ready) {
    const texts = found.map((pair) => tokens(pair.said));
    const counts = texts.map((text) => {
      const n = new Map<string, number>();
      for (const word of text) n.set(word, (n.get(word) ?? 0) + 1);
      return n;
    });
    const inHowMany = new Map<string, number>();
    for (const n of counts) for (const word of n.keys()) inHowMany.set(word, (inHowMany.get(word) ?? 0) + 1);
    const average = texts.length ? texts.reduce((sum, text) => sum + text.length, 0) / texts.length : 1;
    prepared.set(found, (ready = { lengths: texts.map((text) => text.length), counts, inHowMany, average }));
  }
  return ready;
}

/** What I answered first: the same answer is shown once. */
const firstLine = (pair: Pair) => casefold(pair.reply.split('\n')[0]);

function oneOfEach(ranked: Pair[], limit: number): Pair[] {
  const out: Pair[] = [];
  const seen = new Set<string>();
  for (const pair of ranked) {
    const key = firstLine(pair);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(pair);
    if (out.length === limit) break;
  }
  return out;
}

/**
 * My replies to the messages most like this one, the closest first (twin.py: similar). A message is like this one when
 * it shares enough of its words (CLOSE), a rare word counting more than a common one. Among equally close ones the
 * latest comes first, and replies to `person` count half again as much. The same answer is shown once.
 */
export function similar(found: Pair[], message: string, person?: string | null, limit = EXAMPLES): Pair[] {
  const asked = tokens(message);
  const { lengths, counts: allCounts, inHowMany, average } = prepare(found);
  const rarity = new Map<string, number>();
  for (const word of asked) {
    if (rarity.has(word)) continue;
    const seen = inHowMany.get(word) ?? 0;
    rarity.set(word, Math.log(1 + (found.length - seen + 0.5) / (seen + 0.5)));
  }
  let whole = 0;
  for (const weight of rarity.values()) whole += weight;
  const to = casefold(person || '');
  const scored: { score: number; day: string; n: number; pair: Pair }[] = [];
  found.forEach((pair, n) => {
    const counts = allCounts[n];
    let score = 0;
    for (const word of asked) {
      const times = counts.get(word) ?? 0;
      if (times) score += ((rarity.get(word) as number) * times * 2.2) / (times + 1.2 * (0.25 + (0.75 * lengths[n]) / average));
    }
    let shared = 0;
    for (const [word, weight] of rarity) if (counts.get(word)) shared += weight;
    if (score > 0 && shared >= CLOSE * whole) {
      scored.push({ score: score * (to && casefold(pair.person) === to ? 1.5 : 1.0), day: pair.day, n, pair });
    }
  });
  scored.sort((a, b) => b.score - a.score || (a.day < b.day ? 1 : a.day > b.day ? -1 : 0) || b.n - a.n);
  return oneOfEach(scored.map((item) => item.pair), limit);
}

const LOOSE = 3; // how many of the closest replies, when none is close enough
/** Greetings and filler say nothing about what a message asks, so a reply isn't close because it shares one of them. */
const FILLER = new Set(
  `hey hi hello hiya yo heya ok okay oh ah aw lol haha hah hehe hmm yes yeah yep yup no
nope sure thanks thank please pls dear привет приветик хай ок окей ага угу ну спасибо пожалуйста`
    .split(/\s+/)
    .map(stem),
);

/**
 * When no message I answered is like this one (twin.py: loose): my replies to the messages that share at least one
 * word with it that means something (not a small word like "you", not a greeting like "hey"), the closest first.
 * Replies to `person` come first, then the ones with the rarer shared words, then the latest. The same answer is shown
 * once.
 */
export function loose(found: Pair[], message: string, person?: string | null, limit = LOOSE): Pair[] {
  const meaningful = [...new Set(tokens(message))].filter(
    (word) => !STOP.has(word) && !FILLER.has(word) && /^[\p{L}\p{N}]+$/u.test(word) && !/^\p{Nd}+$/u.test(word),
  );
  if (!meaningful.length) return [];
  const { counts } = prepare(found);
  const inHowMany = new Map<string, number>();
  for (const said of counts) for (const word of meaningful) if (said.has(word)) inHowMany.set(word, (inHowMany.get(word) ?? 0) + 1);
  const rarity = new Map<string, number>();
  for (const word of meaningful) {
    const seen = inHowMany.get(word) ?? 0;
    rarity.set(word, Math.log(1 + (found.length - seen + 0.5) / (seen + 0.5)));
  }
  const to = casefold(person || '');
  const scored: { theirs: number; score: number; day: string; n: number; pair: Pair }[] = [];
  found.forEach((pair, n) => {
    let score = 0;
    for (const word of meaningful) if (counts[n].has(word)) score += rarity.get(word) as number;
    if (score > 0) scored.push({ theirs: to && casefold(pair.person) === to ? 1 : 0, score, day: pair.day, n, pair });
  });
  // theirs first, then the closest, then the latest
  scored.sort((a, b) => b.theirs - a.theirs || b.score - a.score || (a.day < b.day ? 1 : a.day > b.day ? -1 : 0) || b.n - a.n);
  return oneOfEach(scored.map((item) => item.pair), limit);
}

/** My latest replies, one of each: how I write, when I never answered a message like this one. */
export function latest(found: Pair[], limit = 5): Pair[] {
  const order = found.map((pair, n) => ({ pair, n })).sort((a, b) => (a.pair.day < b.pair.day ? 1 : a.pair.day > b.pair.day ? -1 : 0) || b.n - a.n);
  return oneOfEach(order.map((item) => item.pair), limit);
}

// ---------- how I write ----------

const EMOJI = /[\u{1F000}-\u{1FAFF}☀-➿]/u;
const EMOJIS = /[\u{1F000}-\u{1FAFF}☀-➿]/gu;

/**
 * How I write, counted from my replies, as plain lines (twin.py: voice): the usual length, capitals, periods,
 * exclamation marks, emoji and whether I send several short messages in a row. Nothing is guessed; with fewer than 5
 * replies there's nothing to say.
 */
export function voice(found: Pick<Pair, 'reply'>[]): string[] {
  const replies = found.map((pair) => pair.reply);
  const count = replies.length;
  if (count < 5) return [];
  const lengths = replies.map((reply) => reply.split(/\s+/).filter(Boolean).length).sort((a, b) => a - b);
  const middle = lengths[Math.floor(count / 2)];
  const lines = [`A usual reply is about ${middle} word${middle === 1 ? '' : 's'} long.`];
  const cased = replies.map((reply) => String.fromCodePoint(reply.codePointAt(0) as number)).filter((letter) => letter.toLowerCase() !== letter.toUpperCase());
  const small = cased.filter((letter) => letter === letter.toLowerCase()).length;
  if (cased.length && small * 10 >= cased.length * 6) lines.push('Replies usually start with a small letter, not a capital.');
  else if (cased.length && small * 10 <= cased.length * 2) lines.push('Replies start with a capital letter.');
  const periods = replies.filter((reply) => reply.endsWith('.') && !reply.endsWith('..')).length;
  if (periods * 10 >= count * 6) lines.push('Replies usually end with a period.');
  else if (periods * 10 <= count * 2) lines.push('Replies rarely end with a period.');
  if (replies.filter((reply) => reply.includes('!')).length * 10 >= count * 3) lines.push('Exclamation marks are common.');
  const withEmoji = replies.filter((reply) => EMOJI.test(reply)).length;
  if (withEmoji * 10 >= count) {
    const used = new Map<string, number>();
    for (const reply of replies) for (const sign of reply.match(EMOJIS) ?? []) used.set(sign, (used.get(sign) ?? 0) + 1);
    const most = [...used].sort((a, b) => b[1] - a[1]).slice(0, 3);
    lines.push(`About 1 reply in ${Math.floor(count / withEmoji)} has an emoji, most often ${most.map(([sign]) => sign).join(' ')}.`);
  } else if (!withEmoji && count >= 20) lines.push('Replies have no emoji.');
  if (replies.filter((reply) => reply.includes('\n')).length * 10 >= count * 3) lines.push('Often several short messages in a row, not one long one.');
  return lines;
}

// ---------- a model's reply ----------

/** One turn of a talk with my twin: the message, and the reply it got. */
export type Turn = [message: string, reply: string];

/** What a model is given after SYSTEM: how I write, what I answered before, lines of my life, the talk so far, and the
 * message to answer. */
export function prompt(examples: Pair[], notes: string[], records: Entry[], message: string, person?: string | null, talk: Turn[] = []): string {
  const who = person || 'Someone';
  const parts: string[] = [];
  if (notes.length) parts.push(`How they write:\n${notes.map((note) => `- ${note}`).join('\n')}`);
  if (examples.length) {
    parts.push(`Replies they wrote before:\n${examples.map((pair) => `${pair.person} wrote: ${pair.said}\nThey replied: ${pair.reply}`).join('\n\n')}`);
  }
  if (records.length) parts.push(`Records about their life:\n${records.map((entry, i) => `[${i + 1}] ${line(entry)}`).join('\n')}`);
  if (talk.length) parts.push(`This conversation so far:\n${talk.map(([said, reply]) => `${who} wrote: ${said}\nThey replied: ${reply}`).join('\n\n')}`);
  parts.push(`${who} wrote: ${message}\nTheir reply:`);
  return parts.join('\n\n');
}

const OPENING = /^(?:their reply|they replied|reply)\s*:\s*/i;
const QUOTES = [['"', '"'], ['“', '”'], ['«', '»'], ["'", "'"]];

/**
 * A model's reply, cleaned and checked (twin.py: checked): a label or quotation marks around it are taken off, and a
 * sentence with a date or a number that isn't in `evidence` (everything the model was given) is left out. Empty when
 * nothing is left.
 */
export function checked(written: string, evidence: string): string {
  let text = written.trim().replace(OPENING, '').trim();
  for (const [first, last] of QUOTES) {
    if (text.length >= 2 && text.startsWith(first) && text.endsWith(last)) {
      text = text.slice(1, -1).trim();
      break;
    }
  }
  const have = numbers(evidence);
  const kept: string[] = [];
  for (const each of splitLines(text)) {
    const good = sentences(each).filter((sentence) => ![...numbers(sentence)].some((n) => !have.has(n)));
    if (good.length) kept.push(good.join(' '));
  }
  return kept.join('\n');
}

/** How long Python says a text is: letters, not UTF-16 units. */
const letters = (text: string) => [...text].length;

/** As many lines of my life and past replies as fit in `chars` together with SYSTEM: the lines go first, then the least
 * close replies, then the oldest of the talk so far. */
function fitting(examples: Pair[], notes: string[], records: Entry[], message: string, person: string | null | undefined, talk: Turn[], chars: number) {
  examples = [...examples];
  records = [...records];
  talk = [...talk];
  while (Number.isFinite(chars) && letters(SYSTEM) + letters(prompt(examples, notes, records, message, person, talk)) > chars) {
    if (records.length) records.pop();
    else if (examples.length > 1) examples.pop();
    else if (talk.length) talk.shift();
    else break;
  }
  return { examples, records, talk };
}

export type Draft =
  /** there are no replies of mine to learn from */
  | { kind: 'nothing' }
  /** no model, so what I answered to messages like this (maybe none) */
  | { kind: 'found'; examples: Pair[]; loose?: true }
  /** a model's reply, my replies to messages like this, and the lines of my life it was given */
  | { kind: 'written'; text: string; examples: Pair[]; records: Entry[]; loose?: true }
  /** the model's reply didn't pass the check, so only what I answered before */
  | { kind: 'unchecked'; examples: Pair[]; loose?: true };

/**
 * A reply to `message` (twin.py: draft). `found` are my replies, `records` are Ask's lines of my life, `write` is the
 * model, `talk` is this conversation so far, and `chars` is how much the model reads at once. When no message I
 * answered is close enough, the examples are the closest few that share a word with it (loose), and the result says so
 * with `loose: true`, so they can be shown as only the closest ones.
 */
export async function draft(
  found: Pair[],
  records: Entry[],
  message: string,
  write?: Write,
  person?: string | null,
  talk: Turn[] = [],
  chars = Infinity,
): Promise<Draft> {
  if (!found.length) return { kind: 'nothing' };
  let examples = similar(found, message, person);
  let marked: { loose?: true } = {};
  if (!examples.length) {
    examples = loose(found, message, person);
    if (examples.length) marked = { loose: true };
  }
  if (!write) return { kind: 'found', examples, ...marked };
  const more = latest(found).filter((pair) => !examples.includes(pair)); // at least 5, to hear my voice
  const notes = voice(found);
  const given = fitting(
    [...examples, ...more.slice(0, Math.max(0, 5 - examples.length))],
    notes,
    records.length ? search(records, message, RECORDS) : [],
    message,
    person,
    talk.slice(-TURNS),
    chars,
  );
  const asked = prompt(given.examples, notes, given.records, message, person, given.talk);
  const text = checked(await write(SYSTEM, asked), asked);
  if (!text) return { kind: 'unchecked', examples, ...marked };
  return { kind: 'written', text, examples, records: given.records, ...marked };
}
