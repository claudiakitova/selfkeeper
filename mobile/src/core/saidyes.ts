// "Is this it?" in Ask. An answer that was taken back because the phone's AI said no (choose.ts) is shown with its line, and I say yes or no.
// It isn't asked when the question or the line is a hard one (hard.ts): then the line is only among the closest, as any other.
//
// Both are kept for that question and that line. The search runs as always and picks its answer itself: when it finds the line I said yes to
// again, the AI isn't asked about it any more, and a line I said no to is never the answer to that question again, nor asked about once more.
// So a yes can't tell an old line as so: something newer is found first, and then the yes counts for nothing.
//
// What is kept is my question, and which line it was: its kind, its day and how many letters it has. No word, number or sum of the line is,
// so nothing of it can be guessed. It is among what I typed (mine.ts), and both can be taken back on "Everything I wrote" (wrote.ts), also when
// the line is gone.
//
// Phone-only.

import type { Entry, Marks } from './ask.ts';
import { asksHard, isHard } from './hard.ts';
import { lineOf } from './holds.ts';
import type { LeadLife, Reply } from './lead.ts';
import { IS_IT, mineKey, said, saidUnder, type Mine } from './mine.ts';
import { nearest } from './nearest.ts';
import { casefold, squash } from './text.ts';
import * as ru from './words.ts';

type Unknown = Extract<Reply, { kind: 'unknown' }>;
export type YesOrNo = 'yes' | 'no';

/** What stands in place of an answer that was taken back, with that answer, for me to say whether it is one. Its line is the first of the closest.
 * `meant`: the question as Ask read it, for "and when was that?" after a hard one is hard too. */
export function orIsIt(question: string, taken: Unknown, answer: Reply, meant = question): Unknown {
  const line = taken.rest[0];
  if (answer.kind !== 'answer' || !line || [question, meant].some(asksHard) || [line.text, answer.say].some(isHard)) return taken;
  return { ...taken, maybe: { answer, line } };
}

/** The words of a question alone: the same whatever capitals, commas and question marks it is typed with. */
const bare = (question: string): string => casefold(question).replace(/ё/gu, 'е').replace(/['’]/gu, '').replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim();
const whichLine = (line: Entry): string => `${line.kind}|${line.day}|${squash(line.text).length}`;
export const isItKey = (question: string, line: Entry): string => mineKey.isIt(bare(question), whichLine(line));
/** What to keep for my yes or no. `meant`: the question with what it takes from the one before it ("and when was that?"), as Ask read it. */
export const isIt = (question: string, meant: string, line: Entry, which: YesOrNo, today: string): [key: string, words: string] => [isItKey(meant, line), `${which}|${today}|${squash(question)}`];
/** What I said of this very line under this question. */
export function saidOf(mine: Mine, question: string, line: Entry): YesOrNo | null {
  const which = said(mine, isItKey(question, line))?.split('|')[0];
  return which === 'yes' || which === 'no' ? which : null;
}

/** All of them, for the page with everything I wrote. */
export const allIsIt = (mine: Mine): { key: string; which: YesOrNo; question: string; on: string; day: string }[] =>
  saidUnder(mine, IS_IT).flatMap(([id, words]) => {
    const [which, on = '', ...question] = words.split('|');
    if (which !== 'yes' && which !== 'no') return [];
    const [asked, line = ''] = id.split('\n');
    return [{ key: `${IS_IT}${id}`, which, question: question.join('|') || asked, on, day: line.split('|')[1] ?? '' }];
  });

/** A reply without the lines I said no to under this question: an answer that stands on one is none, and among the closest there is none of them. */
export function withoutMyNo(question: string, reply: Reply, life: LeadLife, marks: Marks, mine: Mine): Reply {
  if (reply.kind !== 'answer' && reply.kind !== 'unknown') return reply;
  if (!saidUnder(mine, IS_IT).some(([, words]) => words.startsWith('no|'))) return reply;
  const no = (line: Entry): boolean => saidOf(mine, question, line) === 'no';
  if (reply.kind === 'unknown') return reply.rest.some(no) ? { ...reply, rest: reply.rest.filter((line) => !no(line)) } : reply;
  const line = lineOf(reply, life);
  if (!line || !no(line)) return reply;
  const rest = nearest(question, life, marks, 8).map(({ entry }) => entry).filter((one) => !no(one)).slice(0, 4);
  return { kind: 'unknown', why: ru.isCyrillic(question) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest };
}

/** What I typed without these, and the same object as before when nothing else changed: my life isn't put together and read again for a yes. */
export function withoutIsIt(mine: Mine): Mine {
  const keys = Object.keys(mine);
  const own = keys.filter((key) => !key.startsWith(IS_IT));
  const had = steady.find((one) => { const its = Object.keys(one); return its.length === own.length && own.every((key) => one[key] === mine[key]); });
  if (had) return had;
  const next = own.length === keys.length ? mine : Object.fromEntries(own.map((key) => [key, mine[key]]));
  steady = [next, ...steady].slice(0, 4);
  return next;
}
let steady: Mine[] = [];
