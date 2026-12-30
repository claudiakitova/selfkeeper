// The check of an answer (core/choose.ts) on a phone without an AI of its own, and for questions its AI can't read: a small model that comes
// with the app reads the question beside the text that was found and gives a number, how well the one answers the other. It writes nothing
// and knows no language better than another. Below the limit the answer is taken back, with its line first among the closest.
//
// It only sees how close two texts are. So it is asked about the answers that were found that way, by their words, and those are wrong most
// often. Whose child or pet somebody is, how we met, where I lived and worked and what I paid are found by rules that know more than the two
// texts: "14 an hour and a free lunch" is what the bookshop paid, and shares no word with "how much did I make at the bookshop". The model
// turned away one in three of those that were right, and they are seldom wrong. They stay, and so does a sentence the app made from my lines.
//
// It chooses nothing among other lines: asked to find an answer, it told more wrong ones than right ones.
//
// Phone-only.

import type { Marks } from './ask.ts';
import { lineToCheck, takenBack } from './choose.ts';
import { isMade } from './holds.ts';
import type { LeadLife, Reply } from './lead.ts';
import { asPair, type WordPieces } from './wordpieces.ts';

/** The model: the pieces of a question and a text in, how well the text answers out. */
export type Judge = (pieces: number[]) => Promise<number>;

/** Below this a text doesn't answer. A wrong answer told costs as much as three right ones kept back, and at this limit 38 of 276 right ones
 * are turned away and 86 of 121 wrong ones. Between -2 and -1 it makes little difference. */
export const LEAST = -2;
/** How much of a text it reads. */
const LONGEST = 700;

/** What somebody said or advised is found by its words, whatever rule finds it, and is often said by somebody else or about something else:
 * "so what did the doctor say", "which pills did she recommend", «а врач что сказал». Not "what can you tell me about", which asks the app,
 * nor a day or a person: "when did he first say it". */
const WHAT_WAS_SAID = /(?<!\p{L})(?:what|whats|which|where|how(?! (?:many times|often))|что|чего|чем|чём|как(?:ой|ая|ое|ие|ую|их|им|ого|ому|ими)?|сколько|где)(?!\p{L}).*(?<!\p{L})(?:sa(?:y|ys|ying|id)|(?<!(?:can|could|will|would) (?:you|u) (?:please )?)tell|tells|told|advis\p{L}+|recommend\p{L}*|говор\p{L}+|сказал\p{L}*|(?:по)?совет(?:ова|у)\p{L}*|рекоменд\p{L}+)(?!\p{L})/iu;
/** The same with the words the other way round: "the doctor said what about my knee", «врач сказал что про колено». */
const SAID_WHAT = /(?<!\p{L})(?:sa(?:y|ys|id)|told|сказал\p{L}*)(?: \p{L}+){0,2} (?:what|что)(?!\p{L})/iu;
const A_DAY_OR_WHO = /(?<!\p{L})(?:when|who|когда|кто)(?!\p{L})/iu;
export const asksWhatWasSaid = (question: string): boolean => WHAT_WAS_SAID.test(question) || (SAID_WHAT.test(question) && !A_DAY_OR_WHO.test(question));

/** A line as it stands begins with its day, "On Mar 3, 2024 I wrote: ..."; "The last I wrote about it is from ..." is one too. */
const A_LINE = /^(?:(?:On|In) (?:\p{Lu}\p{Ll}{2} )?(?:\d{1,2}, )?\d{4}|(?:(?:\d{1,2} )?\p{Ll}+ )?\d{4}|The last I wrote about it|Последняя запись об этом)/u;
/** A sentence the app made: "Our first messages tell it. On ...", "Misty. On ...". */
const ownSentence = (reply: Extract<Reply, { kind: 'answer' }>): boolean => isMade(reply) && !A_LINE.test(reply.say);

/** The answer taken back, or null when it stays: a rule that knows more found it (families.ts: byRule), or the model found it good enough,
 * failed, or took longer than `wait`. */
export async function smallCheck(question: string, reply: Reply, life: LeadLife, marks: Marks, pieces: WordPieces, judge: Judge, wait = 3000): Promise<Extract<Reply, { kind: 'unknown' }> | null> {
  const line = lineToCheck(question, reply, life);
  if (reply.kind !== 'answer' || !line || ownSentence(reply) || (reply.byRule && !asksWhatWasSaid(question))) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((over) => { timer = setTimeout(() => over(null), wait); });
  try {
    const how = await Promise.race([judge(asPair(pieces, question, reply.say.slice(0, LONGEST))), late]);
    return how !== null && how < LEAST ? takenBack(question, line, life, marks, reply) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
