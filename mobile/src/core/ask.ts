// Ask: a question about your life, answered from what Selfkeeper read, with the records it used. A port of
// toolkit/lifekeeper/ask.py (records, search, the instructions for a model and the sentence check), so the phone finds the
// same records as the computer for the same question. tests/ask.test.ts checks it against the toolkit on Mira's made-up
// life (fixture demo-ask.json, made by scripts/make_fixtures.py).
//
// The phone has two sources fewer than the computer: who is in your photos (the computer's faces add-on) and photos
// dated only by a year in their file name (the phone's photo library dates every photo). Its own notes, written in the
// app, are records of the kind "my note", like the lines of my_events.csv. What I wrote in my chats is there too: each
// reply of mine with the message before it, as a record of the kind "chat".

import { span, thousands, when, whole } from './dates.ts';
import { mostCommon, moodLine, sleepLine, stepsLine, type Life, type Note } from './life.ts';
import type { Counter, FileLife } from './readers.ts';
import { casefold, squash } from './text.ts';

/** One dated line of a life: "Mar 14, 2021 · my note · Met Leo: At Anna's birthday party." */
export type Entry = { day: string; kind: string; text: string };

export const NO_ANSWER = "The records don't say.";

/** What a model is told, word for word as ask.py tells it. */
export const SYSTEM =
  "You answer a question about a person's life using only the numbered records below.\n" +
  '- Use nothing that is not in the records.\n' +
  '- End every sentence with the numbers of the records it relies on, in square brackets, like [3] or [2][5].\n' +
  '- Copy dates and numbers exactly as the records give them. Do not calculate, count or estimate.\n' +
  '- Records of the kind "my note" are the person\'s own account. They win when records disagree. ' +
  'LinkedIn is a sales version and loses to everything else. Records of the kinds "mood" and "diary" say how ' +
  'the person felt; "messages" give how many messages they exchanged with each person that month; "chat" ' +
  'gives what someone wrote to the person, then what the person answered ("Me").\n' +
  `- If the records do not answer the question, reply with exactly: ${NO_ANSWER}\n` +
  '- Address the person as "you". Be brief: one to four sentences. Answer in the language of the question.';

/** The person's own account comes first when records are otherwise equal. */
export const KINDS = ['my note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'comment', 'trip', 'calendar',
  'LinkedIn', 'book read', 'Keep note', 'AI chat', 'chat', 'person', 'messages', 'photos', 'location history', 'period', 'mood', 'time',
  'searches', 'music', 'watched', 'sleep', 'steps'];

const kindIndex = (kind: string) => (KINDS.includes(kind) ? KINDS.indexOf(kind) : KINDS.length);

// ---------- records ----------

/** "Leo Hart (39), Grandpa (18)": the most first, as many as asked for. */
function top(counter: Counter | undefined, limit: number): string {
  return mostCommon(counter, limit)
    .map(([name, n]) => `${name} (${thousands(n)})`)
    .join(', ');
}

/** html.escape: lifekeeper.py escapes a mood word for its page, and ask.py keeps that when it takes the tags away. */
function escaped(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
}

function moodText(days: [string, string][]): string {
  const line = moodLine(days);
  if (!line.startsWith('mostly ')) return `Mood ${line}`;
  const cut = line.lastIndexOf(' (');
  return `Mood mostly ${escaped(line.slice('mostly '.length, cut))}${line.slice(cut)}`;
}

/**
 * Everything Selfkeeper found, as dated one-line records, oldest first (ask.py: records). `files` is what the
 * downloads say, `life` gives the trips and the photos by month, and `notes` are the ones written in the app. With
 * `chats`, what I wrote in my chats too: each reply of mine with the message before it.
 */
export function records(files: FileLife, life: Pick<Life, 'trips' | 'months'>, notes: Note[] = [], chats = true): Entry[] {
  const out: Entry[] = [];
  const add = (day: string, kind: string, text: string) => {
    const line = squash(text);
    if (day && line) out.push({ day, kind, text: line });
  };

  for (const note of notes) add(note.date, 'my note', note.note ? `${note.title}: ${note.note}` : note.title);
  for (const items of files.notes.values()) for (const [day, title, note] of items) add(day, 'my note', note ? `${title}: ${note}` : title);
  for (const items of files.posts.values()) for (const [day, where, text] of items) add(day, `${where} post`, text);
  for (const items of files.work.values()) for (const [day, text] of items) add(day, 'LinkedIn', text);
  for (const items of files.calendar.values()) for (const [day, title] of items) add(day, 'calendar', title);
  for (const items of files.kept.values()) for (const [day, text] of items) add(day, 'Keep note', text);
  for (const items of files.books.values()) {
    for (const [day, title, author] of items) add(day, 'book read', author ? `${title} by ${author}` : title);
  }
  for (const items of files.diary.values()) for (const [day, text] of items) add(day, 'diary', text);
  for (const items of files.stories.values()) for (const [day, caption] of items) if (caption) add(day, 'Instagram story', caption);
  for (const items of files.comments.values()) for (const [day, where, text] of items) add(day, 'comment', `${where}: ${text}`);
  for (const days of files.periods.values()) for (const day of days) add(day, 'period', 'Period started');
  for (const items of files.asked.values()) for (const [day, title] of items) add(day, 'AI chat', title);
  if (chats) for (const [day, person, said, reply] of files.replies) add(day, 'chat', `${person}: “${said}” Me: “${reply}”`);
  for (const [month, queries] of files.searches) {
    add(month, 'searches', `Searched for ${mostCommon(queries, 12).map(([query]) => query).join('; ')}`);
  }
  for (const [month, activities] of files.hours) {
    const spent = mostCommon(activities, 6).filter(([, hours]) => hours >= 0.5);
    add(month, 'time', `Time spent: ${spent.map(([name, hours]) => `${name} (${whole(hours)} h)`).join(', ')}`);
  }
  for (const [month, days] of files.moods) add(month, 'mood', moodText(days));
  for (const [month, nights] of files.sleep) if (nights.size) add(month, 'sleep', `Slept ${sleepLine(nights)}`);
  for (const [month, days] of files.steps) if (days.size) add(month, 'steps', stepsLine(days));
  for (const [person, card] of files.people) {
    add(card.first, 'person', `${person}: first message ${when(card.first)}, last message ${when(card.last)}, ${thousands(card.messages)} messages`);
  }
  for (const [month, people] of files.talk) add(month, 'messages', `Messages with ${top(people, 6)}`);
  for (const trip of life.trips) {
    add(
      trip.start,
      'trip',
      `Trip to ${trip.places.slice(0, 6).join(', ')}` +
        (trip.countries.length ? ` (${trip.countries.slice(0, 3).join(', ')})` : '') +
        `, ${span(trip.start, trip.end)}, ${trip.days} days, ${thousands(trip.photos)} photos` +
        (trip.note ? `: ${trip.note}` : ''),
    );
  }
  for (const [month, view] of life.months) {
    if (!view.photos) continue;
    const places = view.places.slice(0, 5).map(([name, n]) => `${name} (${thousands(n)})`);
    add(month, 'photos', `${thousands(view.photos)} photo${view.photos === 1 ? '' : 's'}${places.length ? `, taken in ${places.join(', ')}` : ''}`);
  }
  for (const [month, places] of files.visits) add(month, 'location history', `Visited ${top(places, 8)}`);
  for (const [month, artists] of files.music) {
    add(month, 'music', `Listened most to ${mostCommon(artists, 4).map(([name]) => name).join(', ')}`);
  }
  for (const [month, shows] of files.watched) add(month, 'watched', `Watched ${mostCommon(shows, 5).map(([name]) => name).join(', ')}`);

  // by day, then by kind; a stable sort keeps the order they were found in otherwise
  return out.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : kindIndex(a.kind) - kindIndex(b.kind)));
}

/** "Mar 14, 2021 · my note · Met Leo: At Anna's birthday party." */
export function line(entry: Entry): string {
  return `${when(entry.day)} · ${entry.kind} · ${entry.text}`;
}

// ---------- search ----------

/** Python's [^\W_]+: letters and numbers in any language. */
const WORD = /[\p{L}\p{N}]+/gu;
const STOP = new Set(
  `a an the and or but of in on at to for with by from as is are was were be been am do did does have has had i me my
mine you your we our us it its this that these those what when where who whom whose which how why about any ever there then than
so not no yes if into over out up down all some more most much many can could would should will shall
я мне меня мой моя моё мои ты вы он она оно мы они что когда где кто как почему зачем и или но в во на с со по о об к ко у за из
от до для это этот эта эти был была было были ли же не да бы то`.split(/\s+/),
);
const SAME: Record<string, string> = {
  met: 'meet', went: 'go', gone: 'go', bought: 'buy', began: 'begin', got: 'get', left: 'leave', saw: 'see', seen: 'see',
  took: 'take', wrote: 'write', read: 'read', ate: 'eat', ran: 'run', flew: 'fly', made: 'make',
};
const MONTHS = new Map<string, number>();
[
  'january jan январь января', 'february feb февраль февраля', 'march mar март марта', 'april apr апрель апреля', 'may май мая',
  'june jun июнь июня', 'july jul июль июля', 'august aug август августа', 'september sep sept сентябрь сентября',
  'october oct октябрь октября', 'november nov ноябрь ноября', 'december dec декабрь декабря',
].forEach((names, i) => names.split(' ').forEach((name) => MONTHS.set(name, i + 1)));

const isAscii = (word: string) => /^[\x00-\x7f]*$/.test(word);

/** A rough base form, so "moved", "moves" and "moving" find "move", and Russian endings matter less. */
export function stem(given: string): string {
  let word = SAME[given] ?? given;
  if (!isAscii(word)) {
    const letters = [...word]; // Python counts letters, not UTF-16 units
    return letters.length > 5 ? letters.slice(0, 5).join('') : word;
  }
  if (word.length > 4) {
    const ending = ['ing', 'ed', 'es'].find((end) => word.endsWith(end) && word.length - end.length >= 3);
    if (ending) word = word.slice(0, -ending.length);
    else if (word.endsWith('s') && !word.endsWith('ss')) word = word.slice(0, -1);
  }
  if (word.length > 3 && word.endsWith('e')) word = word.slice(0, -1);
  return word;
}

const FEELINGS = new Set(
  `feel felt feeling feelings mood moods happy happier sad sadder upset anxious worried stressed
calm tired lonely angry glad proud scared excited nervous настроение чувствовала чувствовал чувство грустно радостно`
    .split(/\s+/)
    .map(stem),
);

/** A question's everyday words → the words its records use. */
const TOPICS = new Map<string, string[]>();
for (const [group, topic] of [
  ['talk talked talking chat chatted text texted message messaged wrote write friend friends', ['messag', 'person']],
  ['listen listened listening music song songs band bands', ['listen', 'music']],
  ['watch watched watching show shows series film films movie movies', ['watch']],
  ['work worked working job jobs hours busy', ['tim', 'work', 'linkedin']],
  ['search searched google googled', ['search']],
  ['photo photos picture pictures travel travelled traveled trip trips', ['photo', 'visit', 'location']],
] as [string, string[]][]) {
  for (const word of group.split(' ')) TOPICS.set(stem(word), topic);
}

const MONTH_WORDS = new Set([...MONTHS.keys()].map(stem));

export function words(text: string): string[] {
  return (text.match(WORD) ?? [])
    .map(casefold)
    .filter((word) => !STOP.has(word) && !/^\p{Nd}+$/u.test(word))
    .map(stem);
}

/** The years and months a question names: "in 2021", "in March", "в марте 2021". */
export function datesIn(question: string): { years: Set<string>; months: Set<number> } {
  const lowered = casefold(question);
  // Python's \b: a word is letters, numbers and _ in any language
  const years = new Set(lowered.match(/(?<![\p{L}\p{N}_])(?:19|20)\p{Nd}{2}(?![\p{L}\p{N}_])/gu) ?? []);
  const months = new Set((lowered.match(WORD) ?? []).filter((word) => MONTHS.has(word) && word !== 'may').map((word) => MONTHS.get(word) as number));
  if (/(?<![\p{L}\p{N}_])(?:in|of|last|this|next|since|until|before|after)\s+may(?![\p{L}\p{N}_])/u.test(lowered)) months.add(5);
  return { years, months };
}

/** A question that asks why (ask.py: WHY). It's answered by what the person wrote around the time it happened. */
export const WHY = /(?<![\p{L}\p{N}_])(?:why|how come|what made me|reasons?|почему|зачем|отчего|причин[\p{L}\p{N}_]*)(?![\p{L}\p{N}_])/iu;
export const WHY_NOTE = 'This question asks why: give only the reasons the records state.';
/** The person's own words and feelings: where the reasons for a change are written down. */
const OWN = ['my note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'comment', 'Keep note', 'AI chat',
  'mood', 'searches'];

export const monthNumber = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;

type Scored = { score: number; kind: number; day: string; n: number; entry: Entry };

const order = (a: Scored, b: Scored) =>
  a.score - b.score || a.kind - b.kind || (a.day < b.day ? -1 : a.day > b.day ? 1 : 0) || a.n - b.n;

/**
 * For a "why" question (ask.py: around): what the person wrote from the month before to the month after the best match
 * (notes, diary, posts, searches, moods), even with none of the question's words. Each ranks under the match it's
 * around, the nearest month first.
 */
function around(found: Entry[], scored: Scored[], anchors = 1, each = 8): Scored[] {
  const best = new Map<Entry, Scored>(scored.map((item) => [item.entry, item]));
  let count = scored.length;
  for (const anchor of scored.filter((item) => item.entry.day.length >= 7).slice(0, anchors)) {
    const month = monthNumber(anchor.entry.day);
    const far = (entry: Entry) => Math.abs(monthNumber(entry.day) - month);
    const near = found.filter((entry) => OWN.includes(entry.kind) && entry.day.length >= 7 && far(entry) <= 1);
    near.sort((a, b) => far(a) - far(b) || OWN.indexOf(a.kind) - OWN.indexOf(b.kind) || (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
    for (const entry of near.slice(0, each)) {
      const score = (anchor.score * 0.5) / (1 + far(entry));
      const old = best.get(entry);
      if (!old || score < old.score) {
        best.set(entry, { score, kind: kindIndex(entry.kind), day: entry.day, n: old ? old.n : count, entry });
        if (!old) count += 1;
      }
    }
  }
  return [...best.values()].sort(order);
}

type Prepared = { lengths: number[]; counts: Map<string, number>[]; inHowMany: Map<string, number>; average: number };

/** The words of every record, counted once for a list of records: a question runs the search several times, and a long
 * life has tens of thousands of records. */
const prepared = new WeakMap<Entry[], Prepared>();

function prepare(found: Entry[]): Prepared {
  let ready = prepared.get(found);
  if (!ready) {
    const texts = found.map((entry) => words(`${entry.kind} ${entry.text}`));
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

const CHAT_SHARE = 3; // chat lines take up to a third of the records found
const CHAT_CLOSE = 0.5; // a chat line counts when it has this share of the question's words, rare words counting more
const CHAT_WEIGHT = 0.5; // among the closest, a chat line has to match twice as well as a note

/** The records apart from the chat lines, and the chat lines, kept for a list of records: each is searched on its own. */
const split = new WeakMap<Entry[], { rest: Entry[]; chats: Entry[] }>();

function parts(found: Entry[]): { rest: Entry[]; chats: Entry[] } {
  let ready = split.get(found);
  if (!ready) {
    split.set(found, (ready = { rest: found.filter((entry) => entry.kind !== 'chat'), chats: found.filter((entry) => entry.kind === 'chat') }));
  }
  return ready;
}

/** The records without the chat lines (ask.py: no_chats). */
export function noChats(found: Entry[]): Entry[] {
  return parts(found).rest;
}

/**
 * The records that match the question, best first (ask.py: ranked): by its words, and by any year or month it names.
 * Chat lines (`chat`) are many and short, so they match by words only, and only with enough of the question's words.
 */
function ranked(found: Entry[], question: string, chat = false): Scored[] {
  const { years, months } = datesIn(question);
  const own = words(question).filter((word) => !MONTH_WORDS.has(word));
  const asked = [...own];
  if (asked.some((word) => FEELINGS.has(word))) asked.push('mood', 'diary'); // "how did I feel" is answered by moods and diaries
  for (const word of [...asked]) asked.push(...(TOPICS.get(word) ?? [])); // everyday words find the records' own words
  const { lengths, counts: allCounts, inHowMany, average } = prepare(found);
  const rarity = new Map<string, number>();
  for (const word of asked) {
    if (rarity.has(word)) continue;
    const seen = inHowMany.get(word) ?? 0;
    rarity.set(word, Math.log(1 + (found.length - seen + 0.5) / (seen + 0.5)));
  }
  const ownOnce = [...new Set(own)];
  let whole = 0;
  for (const word of ownOnce) whole += rarity.get(word) as number;
  const dated = years.size > 0 || months.size > 0;
  const scored: Scored[] = [];
  found.forEach((entry, i) => {
    const counts = allCounts[i];
    let score = 0;
    for (const word of asked) {
      const n = counts.get(word) ?? 0;
      if (n) score += ((rarity.get(word) as number) * n * 2.2) / (n + 1.2 * (0.25 + (0.75 * lengths[i]) / average));
    }
    if (chat) {
      let shared = 0;
      for (const word of ownOnce) if (counts.get(word)) shared += rarity.get(word) as number;
      if (score <= 0 || shared < CHAT_CLOSE * whole) return;
    }
    const inYear = years.has(entry.day.slice(0, 4));
    const inMonth = entry.day.length >= 7 && months.has(Number(entry.day.slice(5, 7)));
    const onDate = dated && (!years.size || inYear) && (!months.size || inMonth);
    if (score > 0) score = score * (!dated || onDate ? 1.0 : 0.2) + (onDate ? 5.0 : 0.0); // a matching date lifts them, a wrong date sinks them
    else if (onDate) score = 1.0; // only the date matches: these fill the rest, the person's own notes first
    if (score > 0) scored.push({ score: -score, kind: kindIndex(entry.kind), day: entry.day, n: scored.length, entry });
  });
  return scored.sort(order);
}

/**
 * The records that best match the question, the closest first (ask.py: best). Chat lines are searched on their own and
 * take up to a third of the places, or more when little else matches; among the closest, a chat line has to match twice
 * as well as a note. The same exchange is shown once.
 */
export function rank(found: Entry[], question: string, limit = 30): Entry[] {
  const { rest, chats } = parts(found);
  let main = ranked(rest, question);
  if (WHY.test(question)) main = around(rest, main); // "why" is answered by what the person wrote around the time
  const side: Scored[] = [];
  const seen = new Set<string>();
  for (const item of chats.length ? ranked(chats, question, true) : []) {
    const key = casefold(item.entry.text);
    if (seen.has(key)) continue;
    seen.add(key);
    side.push(item);
  }
  const share = Math.min(side.length, limit, Math.max(Math.floor(limit / CHAT_SHARE), limit - main.length));
  const chosen = [...main.slice(0, limit - share), ...side.slice(0, share).map((item) => ({ ...item, score: item.score * CHAT_WEIGHT }))];
  return chosen.sort(order).map((item) => item.entry);
}

/** The records that best match the question, oldest first, as the computer lists them (ask.py: search). */
export function search(found: Entry[], question: string, limit = 30): Entry[] {
  return byDay(rank(found, question, limit));
}

const byDay = (entries: Entry[]) => [...entries].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));

// ---------- answers ----------

const SHORT_WORDS = new Set(['st', 'mr', 'mrs', 'ms', 'dr', 'vs', 'etc', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec']);

/** An answer cut into sentences; "Mar. 14" and "Dr. Lee" don't end one, and "party. [2]" becomes "party [2]." */
export function sentences(given: string): string[] {
  const text = squash(given).replace(/([.!?])\s*((?:\[\d+\])+)/g, ' $2$1');
  const out: string[] = [];
  let start = 0;
  for (const match of text.matchAll(/[.!?]\s+/gu)) {
    const before = text.slice(start, match.index);
    const last = /[\p{L}\p{Nl}\p{No}]+$/u.exec(before)?.[0];
    if (last && (SHORT_WORDS.has(casefold(last)) || [...last].length === 1)) continue;
    out.push(text.slice(start, (match.index as number) + match[0].length).trim());
    start = (match.index as number) + match[0].length;
  }
  if (text.slice(start).trim()) out.push(text.slice(start).trim());
  return out;
}

/** The numbers in a text, as Python's int() reads them: "1,122" is 1122, "03" is 3. */
export function numbers(text: string): Set<string> {
  const out = new Set<string>();
  for (const found of text.match(/\d[\d,]*/g) ?? []) {
    const digits = found.replace(/,/g, '');
    if (digits) out.add(digits.replace(/^0+(?=\d)/, ''));
  }
  return out;
}

/**
 * Keeps only the sentences that cite records and whose dates and numbers are in those records (ask.py: checked).
 * Returns the answer with its citations numbered from 1, and the records it used, in that order.
 */
export function checked(answer: string, chosen: Entry[]): { text: string; sources: Entry[] } {
  const kept: string[] = [];
  const used: number[] = [];
  for (const sentence of sentences(answer)) {
    const cited = [...sentence.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])).filter((n) => n >= 1 && n <= chosen.length);
    if (!cited.length) continue;
    const evidence = cited.map((n) => `${line(chosen[n - 1])} ${chosen[n - 1].day.replace(/-/g, ' ')}`).join(' ');
    const have = numbers(evidence);
    if ([...numbers(sentence.replace(/\[\d+\]/g, ''))].some((n) => !have.has(n))) continue;
    for (const n of cited) if (!used.includes(n)) used.push(n);
    kept.push(sentence.replace(/\[(\d+)\]/g, (_, n: string) => (used.includes(Number(n)) ? `[${used.indexOf(Number(n)) + 1}]` : '')));
  }
  return { text: kept.join(' '), sources: used.map((n) => chosen[n - 1]) };
}

/** What a model is given after SYSTEM: the numbered records, then the question. */
export function prompt(chosen: Entry[], question: string): string {
  const asked = `Records:\n${chosen.map((entry, i) => `[${i + 1}] ${line(entry)}`).join('\n')}\n\nQuestion: ${question}`;
  return WHY.test(question) ? `${asked}\n\n${WHY_NOTE}` : asked;
}

/** As many of the best records as fit in `chars` together with SYSTEM: a model on a phone reads about 4,000 tokens. */
export function fitting(found: Entry[], question: string, chars = Infinity, limit = 30): Entry[] {
  for (let n = limit; n > 5; n -= 5) {
    const chosen = search(found, question, n);
    if (SYSTEM.length + prompt(chosen, question).length <= chars) return chosen;
  }
  return search(found, question, Math.min(5, limit));
}

/** Three questions this life can answer, to try: `first`, or when you first talked to the person you wrote to most;
 * why you left your latest job, when LinkedIn says you left one; the place of the latest trip; the year with the most
 * notes of your own. */
export function examples(life: Pick<Life, 'people' | 'trips' | 'years'>, first?: string, found: Entry[] = []): string[] {
  const out: string[] = [];
  const person = life.people.find((p) => !p.group);
  if (first) out.push(first);
  else if (person) out.push(`When did I first talk to ${person.name.split(' ')[0]}?`);
  const left = found.filter((entry) => entry.kind === 'LinkedIn' && entry.text.startsWith('Left ')).pop();
  if (left) out.push(`Why did I leave ${left.text.slice(5)}?`);
  const trip = life.trips[life.trips.length - 1];
  if (trip) out.push(`When did I go to ${trip.places[0]}?`);
  const year = [...life.years].sort((a, b) => b.notes - a.notes || (a.year < b.year ? 1 : -1))[0];
  if (year) out.push(`What happened in ${year.year}?`);
  return out.slice(0, 3);
}

/** A model: the instructions and the prompt in, its answer out. */
export type Write = (system: string, prompt: string) => Promise<string>;

/** `records` are oldest first, as the computer lists them; `top` are the five closest of them, the closest first. */
export type Answer =
  /** nothing matches the question */
  | { kind: 'nothing' }
  /** the records that match: no model was used */
  | { kind: 'found'; records: Entry[]; top: Entry[] }
  /** an answer whose every sentence cites a record, the records it cites, and the ones the model was given */
  | { kind: 'written'; text: string; sources: Entry[]; records: Entry[]; top: Entry[] }
  /** the model said the records don't say, or its answer couldn't be checked: the closest records instead */
  | { kind: 'unsure' | 'unchecked'; records: Entry[]; top: Entry[] };

/** The answer to a question (ask.py: answer). Without a model, the matching records; with one, a checked answer. */
export async function answer(found: Entry[], question: string, write?: Write, chars = Infinity, limit = 30): Promise<Answer> {
  const top = rank(found, question, 5);
  if (!top.length) return { kind: 'nothing' };
  if (!write) return { kind: 'found', records: search(found, question, limit), top };
  const chosen = fitting(found, question, chars, limit);
  const written = (await write(SYSTEM, prompt(chosen, question))).trim();
  const closest = search(found, question, 10);
  if (casefold(written.replace(/\.+$/, '')) === casefold(NO_ANSWER.replace(/\.+$/, ''))) return { kind: 'unsure', records: closest, top };
  const { text, sources } = checked(written, chosen);
  if (!text) return { kind: 'unchecked', records: closest, top };
  return { kind: 'written', text, sources, records: chosen, top };
}
