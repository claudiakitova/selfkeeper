// How I think, in my own words (think.py on the computer): my big choices, each with what I wrote around it about why,
// and the sentences where I say what I want, need, love or believe. Only quotes: nothing is summed up, scored or
// guessed. The words come from my notes, diary, posts, comments and Keep notes, the way Ask reads them.

import { monthNumber, sentences, type Entry } from './ask.ts';
import { when } from './dates.ts';
import { kindsIn } from './kinds.ts';
import { quoteMark } from './markof.ts';
import { marked, saidUnder, type Mine } from './mine.ts';
import { secret } from './secret.ts';

/** Where I speak in my own voice (AI chats are left out: their titles are made by the AI). */
const VOICE = kindsIn(['my note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'comment', 'Keep note']);

const W = '[\\p{L}\\p{N}_]';
const start = `(?<!${W})`;
const end = `(?!${W})`;

/** A note that starts with a step I took: "Started at the bookshop", "Moved in with Leo". */
const STEP = new RegExp(
  `^(?:(?:я|мы)\\s+)?(?:started|moved|left|quit|adopted|married|bought|joined|signed|enrolled|graduated|начала|начал|переехала|переехал|` +
    `переехали|начали|ушла|ушёл|ушел|ушли|уволилась|уволился|купила|купил|купили|поступила|поступил|вышла замуж|женился|поженились|развелась|развёлся|развелся|развелись|переезд (?:во?|на|из|к)|(?:взял[аи]?|зав[её]л|завел[аи]) (?:${W}+ )?(?:кошк|кот|соба|щен|пс|попуга|ипотек)${W}*)${end}`,
  'iu',
);

/** "Moved a shelf", "Bought a kettle", "Left the keys at home", "Started reading": a step in words, and no big choice. */
const SMALL = new RegExp(
  `^(?:(?:я|мы)\\s+)?(?:moved\\s+(?:a|an|the|my|our|some|two|three|all|around|furniture|things)${end}(?!.*${start}(?:life|office|abroad|city|country|town)${end})|` +
    `bought${end}(?!.*${start}(?:first|house|flat|apartment|home|land|plot|car|van|boat|farm|studio|cottage|cabin|garden|business|shop|piano|cello|violin|guitar|ring|tickets?|dog|cat|puppy|kitten|horse|camera|bike|motorbike|motorcycle)${end})|` +
    `left\\s+(?:the|my|a|an|our)\\s+(?:keys?|umbrella|phone|wallet|bag|hat|scarf|gloves|glasses|coat|charger|lights?|door|window|oven|package|parcel|note|message|tip)${end}|started\\s+(?:reading|watching|cleaning|cooking|raining|snowing|the (?:car|engine|washing|washing machine|dishwasher|oven))${end}|signed\\s+(?:for|the\\s+(?:card|parcel))${end}|` +
    `купил[аи]?${end}(?!.*${start}(?:перв|дом|квартир|комнат|машин|участ|дач|студи|земл|лодк|пианино|виолончел|скрипк|гитар|кольц|билет|собак|щен|кошк|кот|камер|велосипед|мотоцикл)))`,
  'iu',
);

/** A sentence where I say I chose something: "I decided to stay", "я решила уйти". */
const CHOSE = new RegExp(
  `${start}(?:i|we)\\s+(?:(?:finally|just|have|had)\\s+)?(?:decided|chose|quit|resigned|said yes|said no|accepted|` +
    `turned down|gave up|handed in)${end}` +
    `|${start}(?:я|мы)\\s+(?:решил${W}*|выбрал${W}*|уволил${W}*|согласил${W}*|отказал${W}*)`,
  'iu',
);

/** A job that was taken away is no choice of mine, whatever LinkedIn calls it. */
const TAKEN = /(?<!\p{L})(?:(?:lost|losing) my (?:job|work|position)|laid off|layoffs?|(?:was|were|got|been) (?:fired|let go|sacked|made redundant)|let me go|closed (?:the|our) (?:studio|office|company|shop|team)|уволили|сократили|потерял\p{L}* работу|попал\p{L}* под сокращени\p{L}*)(?!\p{L})/iu;

/** A sentence where I say what matters to me: "I want to lead projects of my own", "для меня важно". */
const MATTERS = new RegExp(
  `${start}(?:i|we)\\s+(?:really\\s+|still\\s+|just\\s+)?(?:want|need|love|believe|hope|care about|value|wish|miss)${W}*` +
    `|${start}(?:matters?|important|proud)${end}` +
    `|${start}(?:хочу|хотела|хотел|хотим|нужно|люблю|верю|надеюсь|ценю|важно|горжусь|мечтаю|скучаю)${end}`,
  'iu',
);

/** A sentence that gives a reason. */
const BECAUSE = new RegExp(`${start}(?:because|so that)${end}|${start}потому что${end}|${start}чтобы${end}`, 'iu');

/** A piece of every way the patterns above can match, in small letters: a line without one of them needs no closer look. */
const MATTERS_OR_BECAUSE = [
  'want', 'need', 'love', 'believe', 'hope', 'care about', 'value', 'wish', 'miss', 'matter', 'important', 'proud', 'because', 'so that',
  'хоч', 'хот', 'нужно', 'люблю', 'верю', 'надеюсь', 'ценю', 'важно', 'горжусь', 'мечтаю', 'скучаю', 'потому что', 'чтобы',
];
const CHOSE_ONE = ['decided', 'chose', 'quit', 'resigned', 'said yes', 'said no', 'accepted', 'turned down', 'gave up', 'handed in', 'решил', 'выбрал', 'уволил', 'согласил', 'отказал'];
const TAKEN_ONE = ['lost my', 'losing my', 'laid off', 'layoff', 'fired', 'let go', 'let me go', 'sacked', 'redundant', 'closed', 'уволили', 'сократили', 'потерял', 'сокращени'];

/**
 * Which of the lines have one of these pieces in them. All lines are searched as one long text, which a phone does many
 * times faster than looking at each: a long life has tens of thousands of lines, and a few in a hundred are about this.
 */
function having(all: string, starts: number[], pieces: string[]): Uint8Array {
  const out = new Uint8Array(starts.length);
  for (const piece of pieces) {
    let line = 0;
    for (let at = all.indexOf(piece); at >= 0; ) {
      while (line + 1 < starts.length && starts[line + 1] <= at) line += 1;
      out[line] = 1;
      if (line + 1 >= starts.length) break;
      at = all.indexOf(piece, starts[line + 1]);
    }
  }
  return out;
}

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
 * LinkedIn says I left (unless I wrote around then that I lost it), or a sentence where I say I chose; its `why` are my own sentences from the month before to the
 * month after that say what I wanted or give a reason, the nearest first (three at most). A sentence explains the
 * choice nearest to it in time, so a note I add in the same month doesn't borrow the reason I gave for another. A job
 * LinkedIn says I left has no day, only a month, so it keeps every reason from around that month. Its title is a
 * sentence in my voice: "I left Studio Kran", not "Left Studio Kran", which reads like a place's name.
 */
export function thinking(found: Entry[]): Mind {
  const voiced = found.filter((entry) => VOICE.includes(entry.kind));
  const low = voiced.map((entry) => entry.text.toLowerCase());
  const starts: number[] = [];
  let length = 0;
  for (const text of low) {
    starts.push(length);
    length += text.length + 1;
  }
  const all = low.join('\n');
  const [telling, choosing, losing] = [having(all, starts, MATTERS_OR_BECAUSE), having(all, starts, CHOSE_ONE), having(all, starts, TAKEN_ONE)];
  const own: [Entry, string][] = [];
  const mayChoose = new Set<Entry>();
  voiced.forEach((entry, i) => {
    if (telling[i]) for (const sentence of sentences(entry.text)) if (!secret(sentence)) own.push([entry, sentence]);
    if (choosing[i]) mayChoose.add(entry);
  });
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
  const taken = new Set(voiced.filter((entry, i) => losing[i] && entry.day.length >= 7 && TAKEN.test(entry.text)).flatMap((entry) => [-1, 0, 1].map((off) => monthNumber(entry.day) + off)));
  for (const entry of found) {
    const step =
      (entry.kind === 'my note' && STEP.test(entry.text) && !SMALL.test(entry.text.split('\n')[0])) ||
      (entry.kind === 'LinkedIn' && entry.text.startsWith('Left ') && !(entry.day.length >= 7 && taken.has(monthNumber(entry.day)))) ||
      (mayChoose.has(entry) && mine(entry.text, CHOSE));
    if (!step || entry.day.length < 7 || secret(entry.text)) continue;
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
const keyOf = (quote: Pick<Quote, 'day' | 'text'>) => `${quote.day}\n${quote.text.trim()}`;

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

// ---------- my word on what shows ----------

const NOT_THIS = 'think-not:';
/** "Take it out": this line never shows here again. What I wrote stays where I wrote it, and only there: the mark can't be read
 * (markof.ts). */
export const notThisQuoteKey = (quote: Pick<Quote, 'day' | 'text'>) => `${NOT_THIS}${quoteMark(quote.day, quote.text)}`;

/** The lines I took out, as [the key to clear, the line], the last one first. The line is read from `mind`; when it isn't there any more
 * only its day is said. */
export function quotesOut(marks: Mine, mind: Mind | null = null): [key: string, line: string][] {
  const out = saidUnder(marks, NOT_THIS);
  if (!out.length) return [];
  const lines = new Map((mind ? [...mind.values, ...mind.choices.flatMap((choice) => [choice, ...choice.why])] : []).map((quote) => [quoteMark(quote.day, quote.text), quote.text] as const));
  return out.map(([id]): [string, string] => [`${NOT_THIS}${id}`, lines.get(id) ?? `A line of ${when(id.split('#')[0])}`]).reverse();
}

/** The same reading without the lines I took out. A choice I took out goes with its reasons; a reason alone goes alone. */
export function withoutOut<M extends Mind>(mind: M, marks: Mine): M {
  if (!quotesOut(marks).length) return mind;
  const stays = (quote: Quote) => !marked(marks, notThisQuoteKey(quote));
  return { ...mind, choices: mind.choices.filter(stays).map((choice) => ({ ...choice, why: choice.why.filter(stays) })), values: mind.values.filter(stays) };
}
