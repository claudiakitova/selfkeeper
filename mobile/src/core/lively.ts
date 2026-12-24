// A guess about my year ahead in livelier words, written by the phone's own AI (Apple Intelligence or Gemini Nano). The
// AI guesses nothing: it gets one guess that was made and tried on my past (ahead.ts, future.ts) and may only say it
// better. What it writes is checked here before anyone sees it: every number and every name of the guess, nothing new
// beside them, still said as a guess and not as a fact. When it fails, or there is no AI, the plain sentence shows.
// Phone only: there is no Python twin.

/** What the AI is told. The rules it breaks most easily are the ones checked below. */
export const LIVELY =
  'You rewrite one short prediction from a personal diary app. Write as the diary\'s owner, in the first person ("I", "my"). ' +
  'Keep every name and every number exactly as given, as digits. Add no new facts, reasons, feelings, places, people or advice. ' +
  'Keep it a guess: use a word such as probably, maybe or likely. Sound warm, concrete and a little playful, like a friend who has watched me for years. ' +
  'One to three short sentences, no lists, no quotation marks, no emoji. Answer with the rewritten prediction only.';

export const livelyPrompt = (say: string): string => `The prediction: ${say}\nRewritten:`;

const HEDGE = /\b(?:probably|maybe|perhaps|likely|might|may|could|should|chances?|odds|guess|bet|expect|looks like|seems?)\b/i;
/** What no guess here is ever about, or a promise it can't make. */
const NOT_ITS = /\b(?:die|died|dies|dying|death|dead|sick|ill|health\w*|cancer|love[ds]?|marr\w*|divorc\w*|rich|money|pregnan\w*|happ(?:y|ier|iness)|sad|lonely|always|never|forever|definitely|certainly|guarantee\w*|promise\w*|must|should have)\b/i;
const YOU = /\b(?:you|your|yours|yourself|we'll see|dear)\b/i;
const NOT = /\b(?:not|no|nobody|none|without|won't|can't|don't|isn't|doesn't|aren't|wouldn't|stop\w*|lose|losing|lost)\b/i;
const MORE = /\b(?:more|over|above|higher|extra)\b/i;
const FEWER = /\b(?:fewer|less|below|under|lower|down)\b/i;
const NUMBER_WORD = /\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundreds?|thousands?|dozens?|half|twice|double|most|all|every(?:one|body)?)\b/gi;

const numbers = (text: string): string[] => [...text.matchAll(/\d[\d,.]*\d|\d/g)].map(([n]) => n.replace(/,/g, '').replace(/\.$/, '')).sort();
/** Words with a capital that doesn't come from starting a sentence, and those that start one, apart. */
function capitals(text: string): { inside: Set<string>; all: Set<string> } {
  const inside = new Set<string>();
  const all = new Set<string>();
  for (const found of text.matchAll(/(?<![\p{L}\p{N}'’])\p{Lu}[\p{L}'’-]*/gu)) {
    const word = found[0].replace(/['’](?:s|ll|d|ve|m|re)$/u, '');
    if (word === 'I') continue;
    all.add(word);
    if (!/(?:^|[.!?:…]\s+)$/u.test(text.slice(0, found.index))) inside.add(word);
  }
  return { inside, all };
}
const wordsOf = (text: string, pattern: RegExp): string[] => [...new Set((text.match(pattern) ?? []).map((word) => word.toLowerCase()))];

/** What the AI wrote, when it says the guess and nothing else; null when it doesn't. */
export function livelySaid(written: string, say: string): string | null {
  const text = written.trim().replace(/^(?:rewritten:|prediction:)\s*/i, '').replace(/^["“”']+|["“”']+$/gu, '').replace(/\s*[\u2013\u2014]\s*/g, ', ').replace(/\s+/g, ' ').trim();
  if (!text || /[\n*#_[\]{}<>"“”]/u.test(text) || /\p{Extended_Pictographic}/u.test(text)) return null;
  if (!/[.!]$/.test(text) || (text.match(/!/g) ?? []).length > 1 || text.includes('?')) return null;
  if (text.length > say.length * 1.6 + 60 || (text.match(/[.!](?:\s|$)/g) ?? []).length > 4) return null;
  // the same numbers, each as often as it was or once
  if ([...new Set(numbers(text))].join(' ') !== [...new Set(numbers(say))].join(' ')) return null;
  if (wordsOf(text, NUMBER_WORD).some((word) => !wordsOf(say, NUMBER_WORD).includes(word))) return null;
  // every name, and no new one
  const [had, has] = [capitals(say), capitals(text)];
  if ([...had.inside].some((word) => !has.all.has(word)) || [...has.inside].some((word) => !had.all.has(word))) return null;
  if (!HEDGE.test(text) || YOU.test(text)) return null;
  if (NOT_ITS.test(text.replace(NOT_ITS, (word) => (say.toLowerCase().includes(word.toLowerCase()) ? '' : word)))) return null;
  // the direction stays: more is not fewer, and yes is not no
  for (const side of [NOT, MORE, FEWER]) if (side.test(text) !== side.test(say)) return null;
  return text === say ? null : text;
}

/** The guess in livelier words, or null: only in English, and never later than `wait` milliseconds. */
export async function lively(say: string, write: (instructions: string, prompt: string) => Promise<string>, wait = 6000): Promise<string | null> {
  if (/\p{Script=Cyrillic}/u.test(say)) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((done) => (timer = setTimeout(() => done(null), wait)));
  try {
    return await Promise.race([write(LIVELY, livelyPrompt(say)).then((written) => livelySaid(written, say)), late]);
  } catch {
    return null; // the phone's AI refused, or is busy: the plain sentence is the answer
  } finally {
    clearTimeout(timer);
  }
}
