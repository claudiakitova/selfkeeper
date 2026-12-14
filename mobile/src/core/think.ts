// How I think, in my own words (think.py on the computer): my big choices, each with what I wrote around it about why,
// and the sentences where I say what I want, need, love or believe. Only quotes: nothing is summed up, scored or
// guessed. The words come from my notes, diary, posts, comments and Keep notes, the way Ask reads them.

import { monthNumber, sentences, type Entry } from './ask.ts';

/** Where I speak in my own voice (AI chats are left out: their titles are made by the AI). */
const VOICE = ['my note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'comment', 'Keep note'];

const W = '[\\p{L}\\p{N}_]';
const start = `(?<!${W})`;
const end = `(?!${W})`;

/** A note that starts with a step I took: "Started at the bookshop", "Moved in with Leo". */
const STEP = new RegExp(
  `^(?:started|moved|left|quit|adopted|married|bought|joined|signed|enrolled|graduated|начала|начал|переехала|переехал|` +
    `переехали|ушла|ушёл|ушел|уволилась|уволился|купила|купил|поступила|поступил)${end}`,
  'iu',
);

/** A sentence where I say I chose something: "I decided to stay", "я решила уйти". */
const CHOSE = new RegExp(
  `${start}(?:i|we)\\s+(?:(?:finally|just|have|had)\\s+)?(?:decided|chose|quit|resigned|said yes|said no|accepted|` +
    `turned down|gave up|handed in)${end}` +
    `|${start}(?:я|мы)\\s+(?:решил${W}*|выбрал${W}*|уволил${W}*|согласил${W}*|отказал${W}*)`,
  'iu',
);

/** A sentence where I say what matters to me: "I want to lead projects of my own", "для меня важно". */
const MATTERS = new RegExp(
  `${start}(?:i|we)\\s+(?:really\\s+|still\\s+|just\\s+)?(?:want|need|love|believe|hope|care about|value|wish|miss)${W}*` +
    `|${start}(?:matters?|important|proud)${end}` +
    `|${start}(?:хочу|хотела|хотел|хотим|нужно|люблю|верю|надеюсь|ценю|важно|горжусь|мечтаю|скучаю)${end}`,
  'iu',
);

/** A sentence that gives a reason. */
const BECAUSE = new RegExp(`${start}(?:because|so that)${end}|${start}потому что${end}|${start}чтобы${end}`, 'iu');

/** What someone else said, quoted: "we love it, change everything" is the client's, not mine. */
const QUOTED = /"[^"]*"|“[^”]*”|«[^»]*»/g;

/** What matters to me shows only when I said it this many times: one line about a holiday isn't a value. */
export const MIN_VALUES = 2;

/** Whether my own words in the sentence, leaving out what I quote, match the pattern. */
const mine = (sentence: string, pattern: RegExp) => pattern.test(sentence.replace(QUOTED, ''));

/** How many days lie between two dated records. A date known only by its month counts from the middle of it. */
function daysApart(one: string, other: string): number {
  const number = (day: string) =>
    Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, day.length >= 10 ? Number(day.slice(8, 10)) : 15) / 86400000;
  return Math.abs(number(one) - number(other));
}

export type Quote = { day: string; kind: string; text: string };
export type Choice = Quote & { why: Quote[] };
export type Mind = { choices: Choice[]; values: Quote[] };

/**
 * My big choices and what matters to me, oldest first (think.py: thinking). A choice is a step in my notes, a job
 * LinkedIn says I left, or a sentence where I say I chose; its `why` are my own sentences from the month before to the
 * month after that say what I wanted or give a reason, the nearest first (three at most). A sentence explains the
 * choice nearest to it in time, so a note I add in the same month doesn't borrow the reason I gave for another. A job
 * LinkedIn says I left has no day, only a month, so it keeps every reason from around that month. Its title is a
 * sentence in my voice: "I left Studio Kran", not "Left Studio Kran", which reads like a place's name.
 */
export function thinking(found: Entry[]): Mind {
  const own: [Entry, string][] = [];
  for (const entry of found) if (VOICE.includes(entry.kind)) for (const sentence of sentences(entry.text)) own.push([entry, sentence]);
  const quote = (entry: Entry, text: string): Quote => ({ day: entry.day, kind: entry.kind, text });
  // Each sentence is read once: whether it says what matters to me, and whether it can be a reason. The reasons are
  // kept by month, so a choice looks only at the three months around it. A long life has tens of thousands of
  // sentences and hundreds of choices, and reading every sentence again for every choice took a phone many seconds.
  type Reason = { month: number; other: Entry; sentence: string; n: number };
  const values: Quote[] = [];
  const reasons = new Map<number, Reason[]>();
  own.forEach(([other, sentence], n) => {
    const matters = mine(sentence, MATTERS);
    if (matters) values.push(quote(other, sentence));
    if (other.day.length < 7 || !(matters || mine(sentence, BECAUSE))) return;
    const month = monthNumber(other.day);
    const same = reasons.get(month);
    if (same) same.push({ month, other, sentence, n });
    else reasons.set(month, [{ month, other, sentence, n }]);
  });
  type Near = { far: number; other: Entry; sentence: string; n: number };
  const steps: [Entry, Near[]][] = [];
  for (const entry of found) {
    const step =
      (entry.kind === 'my note' && STEP.test(entry.text)) ||
      (entry.kind === 'LinkedIn' && entry.text.startsWith('Left ')) ||
      (VOICE.includes(entry.kind) && mine(entry.text, CHOSE));
    if (!step || entry.day.length < 7) continue;
    const month = monthNumber(entry.day);
    const near: Near[] = [month - 1, month, month + 1]
      .flatMap((around) => reasons.get(around) ?? [])
      .filter(({ other }) => other !== entry)
      .map(({ month: theirs, other, sentence, n }) => ({ far: Math.abs(theirs - month), other, sentence, n }));
    near.sort((a, b) => a.far - b.far || (a.other.day < b.other.day ? -1 : a.other.day > b.other.day ? 1 : 0) || a.n - b.n);
    steps.push([entry, near]);
  }
  const nearest = new Map<number, [number, number]>(); // sentence → [days away, choice]: the choice it explains
  steps.forEach(([entry, near], c) => {
    for (const { other, n } of near) {
      const gap = daysApart(entry.day, other.day);
      const old = nearest.get(n);
      if (!old || gap < old[0] || (gap === old[0] && c < old[1])) nearest.set(n, [gap, c]);
    }
  });
  const choices: Choice[] = steps.map(([entry, near], c) => ({
    ...quote(entry, inMyVoice(entry)),
    why: near
      .filter(({ n }) => nearest.get(n)?.[1] === c || entry.kind === 'LinkedIn')
      .slice(0, 3)
      .map(({ other, sentence }) => quote(other, sentence)),
  }));
  return { choices, values };
}

/** A choice's title as a sentence of mine: LinkedIn's "Left Studio Kran" is "I left Studio Kran" (think.py: in_my_voice). */
function inMyVoice(entry: Entry): string {
  return entry.kind === 'LinkedIn' && entry.text.startsWith('Left ') ? `I left ${entry.text.slice(5)}` : entry.text;
}

/** The same words from the same day make the same key: a quote that's already on the screen. */
const keyOf = (quote: Quote) => `${quote.day}\n${quote.text.trim()}`;

/**
 * What matters to me, as the screen shows it (think.py: mattering): the sentences not already shown with a choice, and
 * none at all when fewer than 2 are left, since a single line (a holiday I loved) doesn't say how I want to live.
 */
export function mattering(mind: Mind): Quote[] {
  const shown = new Set(mind.choices.flatMap((choice) => [choice, ...choice.why]).map(keyOf));
  const left = mind.values.filter((quote) => !shown.has(keyOf(quote)));
  return left.length >= MIN_VALUES ? left : [];
}

/**
 * The same reading without what comes from a time I marked to handle with care (`held` says whether a day is in one,
 * chapters.ts: inCare): a choice made then, a reason written then, a sentence about what matters written then. Such a
 * time is opened only when I open it, from My story. Phone only: the marks are what I typed on the phone, so think.py has
 * no twin of this. `left` is how many quotes were held back, so the screen can say that some are.
 */
export function outsideCare(mind: Mind, held: (day: string) => boolean): Mind & { left: number } {
  let left = 0;
  const keep = <Q extends Quote>(quotes: Q[]): Q[] =>
    quotes.filter((quote) => {
      if (!held(quote.day)) return true;
      left += 1;
      return false;
    });
  const choices = keep(mind.choices).map((choice) => ({ ...choice, why: keep(choice.why) }));
  return { choices, values: keep(mind.values), left };
}
