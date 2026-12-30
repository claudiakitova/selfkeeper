// My twin: a reply to a message, written the way I write, from the replies I wrote before. A port of
// toolkit/selfkeeper/twin.py, so the phone finds the same past replies as the computer and sends a model the same
// words. tests/twin.test.ts checks it against the toolkit on Irene's made-up chats (fixture demo-twin.json, made by
// scripts/make_fixtures.py).
//
// From my chats with one person at a time, the readers keep every reply I wrote with the message before it (readers.ts:
// FileLife.conversation). For a new message, the twin finds the messages most like it and shows what I answered. The
// phone's own AI, where there is one, gets those replies, a few counted notes on how I write and the lines of my life
// that match, and drafts the next reply. A sentence with a date or a number it wasn't given is left out. Nothing is
// trained, and nothing leaves the phone.

import { inRussian, line, numbers, search, sentences, stem, STOP, type Entry, type Write } from './ask.ts';
import { danger } from './danger.ts';
import type { Replied } from './moments.ts';
import type { FileLife } from './readers.ts';
import { asksSecret, tellsSecret } from './secret.ts';
import { casefold, splitLines, squash } from './text.ts';
import { isCyrillic, nameKeys } from './words.ts';

/** A reply I wrote, with the message before it. `day` is the day I answered; `wrote` is the day they wrote when it was
 * another one, or null when it isn't known (theirday.ts). */
export type Pair = { day: string; person: string; said: string; reply: string; wrote?: string | null };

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

/** One kept reply by its names. */
export function asPair([day, person, said, reply, wrote]: Replied[number]): Pair {
  return wrote === undefined ? { day, person, said, reply } : { day, person, said, reply, wrote };
}

/** Every reply I wrote with the message before it, in the order found. */
export function pairs(files: Pick<FileLife, 'replies'>): Pair[] {
  return files.replies.map(asPair);
}

// ---------- messages like this one ----------

/** Python's [^\W_]+: letters and numbers in any language. */
const WORD = /[\p{L}\p{N}]+/gu;

/**
 * Everyday words and phrases of chat messages in Russian, read as their English words, so a message in one language
 * finds the messages I answered in the other: "Кофе в субботу?" finds "Coffee on Saturday?", and "С днём рождения!!"
 * finds "Happy birthday!!" (twin.py: SAME_WORDS, SAME_PHRASES, the same lines). One line each: the English, then the
 * words that mean the same. Each word is read in its base form (stem), so "субботу" and "суббота" are one word.
 */
export const SAME_WORDS = `
coffee = кофе, кофейку, кофейня
tea = чай, чаю
lunch = обед, обедать, пообедать, пообедаем
dinner = ужин, ужинать, поужинать, поужинаем
breakfast = завтрак
monday = понедельник
tuesday = вторник
wednesday = среда, среду
thursday = четверг
friday = пятница, пятницу
saturday = суббота, субботу
sunday = воскресенье
today = сегодня
tomorrow = завтра
yesterday = вчера
morning = утро, утром
evening = вечер, вечером
night = ночь, ночи
week = неделя, неделю, неделе
weekend = выходные, выходных
work = работа, работе, работу, job
home = дом, дома, домой
feed = кормить, покормить, покормила, покормил, кормила, кормил, fed
cat = кот, кошка
dog = собака, пес
miss = скучаю, скучать, соскучилась, соскучился
love = люблю, любовь
photo = фото, фотка, фотку, фотография, фотографию, picture, pic
movie = фильм, кино, film
book = книга, книгу
party = вечеринка, вечеринку, вечеринке
free = свободна, свободен, свободны
call = позвони, позвоню, звонить, позвонить, звонок
sorry = прости, извини
late = опаздываю, опоздаю
ready = готово, готов, готова
key = ключи, ключ
come = приходи, приезжай, придешь, приедешь
visit = навестить, навести, приехать
package = посылка, посылку
see = увидимся, увидеть, увижу, видела, видел
tired = устала, устал
day = день, дня
good = хорошо, хороший, хорошая
cold = холодно, холод
mom = мама, мам, маме, мамы, mum
dad = папа, пап
grandpa = дедушка, дедушке, деда, дед, дедуля
grandma = бабушка, бабуля
you = ты, тебя, тебе, тобой, вы, вас, вам
how = как
when = когда
where = где
what = что
who = кто
`;
export const SAME_PHRASES = `
happy birthday = с днем рождения, с др, с днюхой
birthday = день рождения, дня рождения, днем рождения, дне рождения, днюха, др
good night = спокойной ночи, доброй ночи
good morning = доброе утро, с добрым утром
good evening = добрый вечер
how is work = как дела на работе, как работа, как на работе
how are you = как дела, как ты, как вы, как поживаешь
how was your day = как прошел день, как твой день, как день
tonight = сегодня вечером
love you = люблю тебя, я тебя люблю
miss you = скучаю по тебе, я скучаю
`;

/** Each word of a text in its base form (stem), as a chat message's words are read. */
const baseForms = (text: string) => (text.match(WORD) ?? []).map((word) => stem(casefold(word)));

const lines = (text: string) => text.trim().split('\n').map((each) => each.split(' = ') as [string, string]);

type Tables = {
  /** a word's base form → the English word's */
  same: Map<string, string>;
  /** a phrase's first word → (its words, the English words), the longest first: "с днем рождения" before "день рождения" */
  phrases: Map<string, [string[], string[]][]>;
  filler: Set<string>;
};
let made: Tables | null = null;
/** The word tables, made when first needed: made at once, they would need ask.ts to be read before this file. */
function tables(): Tables {
  if (made) return made;
  const same = new Map<string, string>();
  for (const [english, others] of lines(SAME_WORDS)) for (const other of others.split(', ')) same.set(stem(casefold(other)), stem(english));
  const phrases: Tables['phrases'] = new Map();
  for (const [english, others] of lines(SAME_PHRASES)) {
    for (const other of others.split(', ')) {
      const said = baseForms(other);
      const ways = phrases.get(said[0]) ?? [];
      ways.push([said, baseForms(english)]);
      phrases.set(said[0], ways);
    }
  }
  for (const ways of phrases.values()) ways.sort((a, b) => b[0].length - a[0].length); // stable, as Python's sort
  made = { same, phrases, filler: new Set(FILLER.split(/\s+/).map((word) => stem(word))) };
  return made;
}

/** A chat message's words as they are matched (twin.py: read), each with the word as written (null for a phrase's
 * English words): in their base form, with the everyday words and phrases read as their English ones. */
export function read(text: string): [word: string, typed: string | null][] {
  const { same, phrases } = tables();
  const typed = (text.match(WORD) ?? []).map(casefold);
  const stems = typed.map(stem);
  const out: [string, string | null][] = [];
  let n = 0;
  while (n < stems.length) {
    const way = (phrases.get(stems[n]) ?? []).find(([said]) => said.every((word, k) => stems[n + k] === word));
    if (way) {
      for (const word of way[1]) out.push([word, null]);
      n += way[0].length;
    } else {
      out.push([same.get(stems[n]) ?? stems[n], typed[n]]);
      n += 1;
    }
  }
  return out;
}

/** Every word of a chat message in its base form, everyday Russian words read as their English ones (read). Short
 * messages are mostly small words ("how are you"), so none is left out. A message without words (an emoji, "?") is
 * its own token. */
export function tokens(text: string): string[] {
  const found = read(text).map(([word]) => word);
  if (found.length) return found;
  const whole = squash(text);
  return whole ? [casefold(whole)] : [];
}

/** The words a message writes with a capital letter, other than at its start or a sentence's start, casefolded: the
 * names it may hold. "Did you feed Pixel?" → ["pixel"]. */
export function capitalized(text: string): string[] {
  const out: string[] = [];
  for (const match of text.matchAll(WORD)) {
    const word = match[0];
    const before = text.slice(0, match.index).trimEnd();
    if (word[0] !== word[0].toLowerCase() && word !== 'I' && before && !'.!?'.includes(before[before.length - 1])) out.push(casefold(word));
  }
  return out;
}

/** "ru" for a text with more Cyrillic letters than Latin ones (inRussian), "en" otherwise. */
export const language = (text: string): 'en' | 'ru' => (inRussian(text) ? 'ru' : 'en');

type Prepared = {
  lengths: number[];
  counts: Map<string, number>[];
  inHowMany: Map<string, number>;
  average: number;
  /** is it Cyrillic → a name's key in loose Latin letters → the name's word as matched */
  names: Map<boolean, Map<string, string>>;
  languages: ('en' | 'ru')[];
};

/** The words of every message I answered, counted once for a list of replies (a talk asks again and again), and the
 * names those messages hold, by their keys (nameKeys), for each alphabet (twin.py: prepared). */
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
    const { same } = tables();
    const names = new Map<boolean, Map<string, string>>([[true, new Map()], [false, new Map()]]);
    for (const pair of found) {
      for (const word of capitalized(pair.said)) {
        const base = same.get(stem(word)) ?? stem(word);
        const [whole, bare] = nameKeys(word);
        const keys = names.get(isCyrillic(word)) as Map<string, string>;
        if (!keys.has(whole)) keys.set(whole, base);
        if (bare.length >= 4 && !keys.has(bare)) keys.set(bare, base);
      }
    }
    const languages = found.map((pair) => language(pair.said));
    prepared.set(found, (ready = { lengths: texts.map((text) => text.length), counts, inHowMany, average, names, languages }));
  }
  return ready;
}

/** A message's words as matched against the messages I answered (tokens), and a name written in the other alphabet read
 * as the one they wrote: "Пикселя" is "Pixel" when someone wrote me about Pixel (twin.py: asked_words). */
export function askedWords(found: Pair[], message: string): string[] {
  const ready = prepare(found);
  const out: string[] = [];
  for (const [given, typed] of read(message)) {
    let word = given;
    if (typed && !ready.inHowMany.has(word) && !STOP.has(word)) {
      const [whole, bare] = nameKeys(typed);
      const keys = ready.names.get(!isCyrillic(typed)) as Map<string, string>;
      word = keys.get(whole) || (bare.length >= 4 ? keys.get(bare) : undefined) || word;
    }
    out.push(word);
  }
  return out.length ? out : tokens(message);
}

/** How I write now is in my latest replies. The older ones are kept for Ask. */
const RECENT = 20000;
const recents = new WeakMap<Pair[], Pair[]>();
function recent(all: Pair[]): Pair[] {
  if (all.length <= RECENT) return all;
  let its = recents.get(all);
  if (!its) {
    const from = all.map(({ day }) => day).sort()[all.length - RECENT];
    recents.set(all, (its = all.filter(({ day }) => day >= from)));
  }
  return its;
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
 * it shares enough of its words (CLOSE), a rare word counting more than a common one; a small word ("в", "the") or a
 * greeting or a name for me ("дочка", FILLER) none of those messages has doesn't count, so a message in the other
 * language isn't held back by its small words. Among equally close ones the latest comes first; replies to `person`
 * count half again as much, and messages in this one's language half again as much too. The same answer is shown once.
 */
export function similar(all: Pair[], message: string, person?: string | null, limit = EXAMPLES): Pair[] {
  const found = recent(all);
  const asked = askedWords(found, message);
  const own = language(message);
  const { lengths, counts: allCounts, inHowMany, average, languages } = prepare(found);
  const rarity = new Map<string, number>();
  for (const word of asked) {
    if (rarity.has(word)) continue;
    const seen = inHowMany.get(word) ?? 0;
    rarity.set(word, (STOP.has(word) || tables().filler.has(word)) && !seen ? 0 : Math.log(1 + (found.length - seen + 0.5) / (seen + 0.5)));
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
      score *= (to && casefold(pair.person) === to ? 1.5 : 1.0) * (languages[n] === own ? SAME_LANGUAGE : 1.0);
      scored.push({ score, day: pair.day, n, pair });
    }
  });
  scored.sort((a, b) => b.score - a.score || (a.day < b.day ? 1 : a.day > b.day ? -1 : 0) || b.n - a.n);
  return oneOfEach(scored.map((item) => item.pair), limit);
}

const SAME_LANGUAGE = 1.5; // a message in the same language as this one counts half again as much
const LOOSE = 3; // how many of the closest replies, when none is close enough
/** Greetings, filler and what people call me ("dear", "дочка") say nothing about what a message asks, so a reply isn't
 * close because it shares one of them, and a message isn't far because it has one the others don't. */
const FILLER = `hey hi hello hiya yo heya ok okay oh ah aw lol haha hah hehe hmm yes yeah yep yup no
nope sure thanks thank please pls dear honey darling sweetheart sweetie привет приветик хай ок окей ага угу ну спасибо
пожалуйста дочка доча дочь доченька сынок милая милый дорогая дорогой солнышко зайка`;

/**
 * When no message I answered is like this one (twin.py: loose): my replies to the messages that share at least one
 * word with it that means something (not a small word like "you", not a greeting like "hey"), the closest first.
 * Replies to `person` come first, then the ones with the rarer shared words, then the latest. The same answer is shown
 * once.
 */
export function loose(found: Pair[], message: string, person?: string | null, limit = LOOSE): Pair[] {
  const meaningful = [...new Set(askedWords(found, message))].filter(
    (word) => !STOP.has(word) && !tables().filler.has(word) && /^[\p{L}\p{N}]+$/u.test(word) && !/^\p{Nd}+$/u.test(word),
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

// ---------- writing first ----------

/** What a model is told for a first message, word for word as twin.py tells it. */
export const FIRST_SYSTEM =
  "You write a first chat message for one person, in their own voice, to someone they haven't written to in a while.\n" +
  '- You get replies this person really wrote to that someone before, and notes on how they write. Write like them: ' +
  'the same length, tone, language, punctuation and emoji.\n' +
  '- Never make up a fact, a plan, a date, a name or a number. Keep it general: a hello, a question about how they are, ' +
  'a wish to catch up.\n' +
  '- Give only the message itself: no quotation marks, no name in front, no explanation.\n' +
  '- Write in the language of their replies.';
const FIRST = 5; // how many of my last replies to them

/** What a model is given after FIRST_SYSTEM: how I write, my last replies to them, and what to write. */
export function firstPrompt(examples: Pair[], notes: string[], person: string): string {
  const parts: string[] = [];
  if (notes.length) parts.push(`How they write:\n${notes.map((note) => `- ${note}`).join('\n')}`);
  parts.push(`Replies they wrote to ${person} before, the latest first:\n${examples.map((pair) => `${pair.person} wrote: ${pair.said}\nThey replied: ${pair.reply}`).join('\n\n')}`);
  parts.push(`They haven't written to ${person} in a while. Their first message to ${person}:`);
  return parts.join('\n\n');
}

export type First =
  /** I never replied to them */
  | { kind: 'nothing' }
  /** no model, so my last replies to them */
  | { kind: 'found'; examples: Pair[] }
  /** a model's first message, and my last replies to them */
  | { kind: 'written'; text: string; examples: Pair[] }
  /** the model's message didn't pass the check */
  | { kind: 'unchecked'; examples: Pair[] };

/**
 * A first message to someone I haven't written to in a while (twin.py: first). Selfkeeper keeps my replies to the
 * messages people sent me (FileLife.conversation), not the messages I started a talk with, so how I opened a talk can't
 * be shown. What can: how I wrote to them last, my latest replies to them, one of each. With a model, a first message
 * drafted from those and from how I write, checked like a reply.
 */
export async function first(found: Pair[], person: string, write?: Write, chars = Infinity, limit = FIRST): Promise<First> {
  const to = casefold(person || '');
  const theirs = found.filter((pair) => casefold(pair.person) === to);
  if (!theirs.length) return { kind: 'nothing' };
  const examples = latest(theirs, limit);
  if (!write) return { kind: 'found', examples };
  const notes = voice(found);
  const given = [...examples];
  while (Number.isFinite(chars) && given.length > 1 && letters(FIRST_SYSTEM) + letters(firstPrompt(given, notes, person)) > chars) given.pop(); // the oldest go first
  const asked = firstPrompt(given, notes, person);
  const text = checked(await write(FIRST_SYSTEM, asked), asked);
  return text ? { kind: 'written', text, examples } : { kind: 'unchecked', examples };
}

// ---------- how a match was found ----------

/** How the examples were found: only the closest ones (loose), and in which language when the closest one is in another
 * language than the message. */
type Marked = { loose?: true; language?: 'en' | 'ru' };

export type Draft =
  /** the message may mean that whoever wrote it is in danger (danger.ts): no draft and no old reply */
  | { kind: 'danger' }
  /** there are no replies of mine to learn from */
  | { kind: 'nothing' }
  /** no model, so what I answered to messages like this (maybe none) */
  | ({ kind: 'found'; examples: Pair[] } & Marked)
  /** a model's reply, my replies to messages like this, and the lines of my life it was given */
  | ({ kind: 'written'; text: string; examples: Pair[]; records: Entry[] } & Marked)
  /** the model's reply didn't pass the check, so only what I answered before */
  | ({ kind: 'unchecked'; examples: Pair[] } & Marked);

/** The language of the closest message I answered, when it isn't the language of this one: it was found through the
 * words the two languages share (SAME_WORDS) or a name in the other alphabet (twin.py: other_language). */
function otherLanguage(examples: Pair[], message: string): Marked {
  if (!examples.length) return {};
  const theirs = language(examples[0].said);
  return theirs !== language(message) ? { language: theirs } : {};
}

/**
 * A reply to `message` (twin.py: draft). `found` are my replies, `records` are Ask's lines of my life, `write` is the
 * model, `talk` is this conversation so far, and `chars` is how much the model reads at once. When no message I
 * answered is close enough, the examples are the closest few that share a word with it (loose), and the result says so
 * with `loose: true`, so they can be shown as only the closest ones. When the closest message I answered is in another
 * language, `language` says which.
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
  if (danger(message)) return { kind: 'danger' };
  if (!found.length) return { kind: 'nothing' };
  // an old answer with a password in it is shown only to a message that asks for one
  const open = (all: Pair[]) => (asksSecret(message) ? all : all.filter(({ said, reply }) => !tellsSecret(`${said}\n${reply}`)));
  let examples = open(similar(found, message, person));
  let marked: Marked = {};
  if (!examples.length) {
    examples = open(loose(found, message, person));
    if (examples.length) marked = { loose: true };
  }
  marked = { ...marked, ...otherLanguage(examples, message) };
  if (!write) return { kind: 'found', examples, ...marked };
  const more = open(latest(found)).filter((pair) => !examples.includes(pair)); // at least 5, to hear my voice
  const notes = voice(found);
  const given = fitting(
    [...examples, ...more.slice(0, Math.max(0, 5 - examples.length))],
    notes,
    records.length ? search(records, message, RECORDS).filter(({ text }) => asksSecret(message) || !tellsSecret(text)) : [],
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
