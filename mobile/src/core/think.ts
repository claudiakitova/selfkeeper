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

/** Whether my own words in the sentence, leaving out what I quote, match the pattern. */
const mine = (sentence: string, pattern: RegExp) => pattern.test(sentence.replace(QUOTED, ''));

export type Quote = { day: string; kind: string; text: string };
export type Choice = Quote & { why: Quote[] };
export type Mind = { choices: Choice[]; values: Quote[] };

/**
 * My big choices and what matters to me, oldest first (think.py: thinking). A choice is a step in my notes, a job
 * LinkedIn says I left, or a sentence where I say I chose; its `why` are my own sentences from the month before to the
 * month after that say what I wanted or give a reason, the nearest first (three at most).
 */
export function thinking(found: Entry[]): Mind {
  const own: [Entry, string][] = [];
  for (const entry of found) if (VOICE.includes(entry.kind)) for (const sentence of sentences(entry.text)) own.push([entry, sentence]);
  const quote = (entry: Entry, text: string): Quote => ({ day: entry.day, kind: entry.kind, text });
  const values = own.filter(([, sentence]) => mine(sentence, MATTERS)).map(([entry, sentence]) => quote(entry, sentence));
  const choices: Choice[] = [];
  for (const entry of found) {
    const step =
      (entry.kind === 'my note' && STEP.test(entry.text)) ||
      (entry.kind === 'LinkedIn' && entry.text.startsWith('Left ')) ||
      (VOICE.includes(entry.kind) && mine(entry.text, CHOSE));
    if (!step || entry.day.length < 7) continue;
    const month = monthNumber(entry.day);
    const near = own
      .map(([other, sentence], n) => ({ far: Math.abs(monthNumber(other.day) - month), other, sentence, n }))
      .filter(
        ({ far, other, sentence }) =>
          other !== entry && other.day.length >= 7 && far <= 1 && (mine(sentence, MATTERS) || mine(sentence, BECAUSE)),
      );
    near.sort((a, b) => a.far - b.far || (a.other.day < b.other.day ? -1 : a.other.day > b.other.day ? 1 : 0) || a.n - b.n);
    choices.push({ ...quote(entry, entry.text), why: near.slice(0, 3).map(({ other, sentence }) => quote(other, sentence)) });
  }
  return { choices, values };
}
