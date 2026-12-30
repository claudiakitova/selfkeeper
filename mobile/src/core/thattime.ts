// The last look at the time of an answer, whichever rule found it. "How much did I make last year" was answered with what a line of two years
// ago says of a month's pay. A line of another time is told only when it speaks of the time that was asked for (timeasked.ts). Any other one is
// only shown, and not at all where a line of that time is there to be shown. "Nothing here from 2025 says so" is told alone, and no line of
// another year after it: such a line stands under it when it has all that was asked for, and not the opposite, "zero regrets".
//
// And a sum of a month or an hour, or of one piece of work, isn't what I made in a year.
//
// In English and Russian. Phone-only.

import { words as stemsOf, type Entry, type Marks } from './ask.ts';
import { bestThree } from './bestthree.ts';
import { contentOf } from './closest.ts';
import { askedIn, isIn } from './holds.ts';
import type { LeadLife, Reply } from './lead.ts';
import { nearest, toldOf } from './nearest.ts';
import { asksLasting, mayLast, timeOfIt, type TimeAsked } from './timeasked.ts';
import { plainly } from './whowhat.ts';
import * as ru from './words.ts';

type Unknown = Extract<Reply, { kind: 'unknown' }>;
const word = (source: string) => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, 'iu');
/** "Nothing here from 2025 says so.", alone or before a line of another time. */
const NOT_THEN = /^(?:Nothing here from [^.]+ says so|Nothing here is written about [^.]+ in \d{4}|За [^.]+ здесь об этом ничего нет|О [^.]+ в \d{4} году здесь ничего не написано)\.(?: |$)/u;
/** Whose words this phone has only the last of: told with that one, and its day. */
const KEEPS_NONE = /^(?:This phone keeps no words |Моих слов |Слов от |[^.:]+: [^.]+ слов здесь нет)/u;

// ---------- what I made in a year ----------

const IN_ALL = /^(?:(?:so|and|but|ok|а|и|ну) )*(?:how much (?:money )?(?:did|have|had) (?:i|we) (?:\p{L}+ )?(?:ma[kd]e|earn(?:ed)?|spen[dt]|saved?|get paid|got paid|br(?:ing|ought) in|take home)|what did (?:i|we) (?:earn|make)$|сколько (?:(?:я|мы|всего|мне|денег) )*(?:заработал|потратил|истратил|получил|накопил|отложил|заплатили)\p{L}*)(?!\p{L})/u;
const A_RATE = word(String.raw`(?:an?|per|each|every|the) (?:month|week|day|hour|night|shift)|monthly|weekly|hourly|daily|/ ?(?:mo|month|hr|hour|week)|(?:в|за|каждый|каждую) (?:месяц|неделю|день|час|смену)|ежемесячн\p{L}+|помесячн\p{L}+|почасов\p{L}+`);
const OF_A_YEAR = word(String.raw`(?:in|for|over|during) (?:the |a |all |all of |the whole |the full )?(?:year|(?:19|20)\d\d)|(?:this|last|a|per|whole|full) year|yearly|annual\p{L}*|total|altogether|in all|all in|tax(?:es)?|w-?2|(?:за|в) (?:весь |прошл\p{L}+ |эт\p{L}+ )?(?:год\p{L}?|(?:19|20)\d\d)|годов\p{L}+|итого|всего|в сумме|суммарно|налог\p{L}*`);
const MONEY = /^(?:mak|made|earn|spen|sav|get|got|paid|pay|bring|brought|take|took|money|cash|total|home|зараб|потра|истра|получ|накоп|отлож|запла|денег|деньг)/u;
/** Whether a line says the sum of a year: "38,500 last year", and not "2,100 a month" or "340 for the translation". */
function saysYear(text: string): boolean {
  const sum = (part: string): boolean => /\d/u.test(part.replace(/(?<!\d)(?:19|20)\d\d(?!\d)/gu, ' ')) && !A_RATE.test(part) && OF_A_YEAR.test(part);
  return text.split(/(?<=[.!?])\s+|\n+/u).some((one) => sum(one) || one.split(/[,;:]\s+/u).some(sum));
}
/** A sum of a month or of one thing, told for all of a longer time. */
function isPart(question: string, entry: Entry, time: TimeAsked): boolean {
  const q = plainly(question);
  if (time.months < 2 || !IN_ALL.test(q) || A_RATE.test(q) || saysYear(entry.text)) return false;
  // "how much did I make at the fair last year" is one piece of work, and its line may say so
  return A_RATE.test(entry.text) || !contentOf(question).some((stem) => !/\d/u.test(stem) && !MONEY.test(stem));
}

// ---------- a line of another time under "Nothing here from then says so" ----------

const TURNS = /^(?:zero|no|not|never|nothing|without|hardly|\p{L}+n['’]?t|не|ни|без|нет|никогда|ничего|никаких)$/iu;
/** Whether a line has each thing that was asked for, and none of them turned around: "no regrets", «ни о чём не жалею». */
function isAboutIt(question: string, entry: Entry, life: LeadLife, marks: Marks): boolean {
  const { things } = askedIn(question, life, marks);
  const told = toldOf(entry);
  const text = told ? `${told.words} ${told.mine}` : entry.text;
  const stems = stemsOf(text);
  if (!things.length || !things.every((one) => isIn(one, text, stems, 0.5))) return false;
  if (plainly(question).split(' ').some((one) => TURNS.test(one))) return true;
  const words = text.split(/\s+/u);
  const plain = words.map((one) => one.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''));
  // "not in Oslo. The regrets came later": a sentence ends what the word before it turns
  const turned = (n: number): boolean => { for (let i = n - 1; i >= Math.max(0, n - 3); i--) { if (/[.!?;:]$/u.test(words[i])) return false; if (TURNS.test(plain[i])) return true; } return false; };
  return !plain.some((one, n) => turned(n) && things.some((thing) => isIn(thing, one, stemsOf(one), 0.5)));
}

// ---------- the answer, and the lines under it ----------

/** An answer of the time that was asked for, or the closest lines in its place. `its`: the line it quotes. */
export function ofThatTime(question: string, reply: Reply, its: Entry | undefined, life: LeadLife, marks: Marks): Reply {
  if (reply.kind !== 'answer' || reply.from === 'app' || reply.plan !== undefined || KEEPS_NONE.test(reply.say)) return reply;
  const none = NOT_THEN.exec(reply.say)?.[0] ?? '';
  if (none) {
    const quoted = reply.say.slice(none.length); // a trip is told with no "I wrote"
    const line = its ?? life.found.find(({ text }) => text.length > 9 && quoted.startsWith(text.slice(0, 60)));
    return { kind: 'unknown', why: none.trim(), rest: [...new Set([...(line ? [line] : []), ...reply.lines])], sure: true, otherTime: true };
  }
  const time = its && timeOfIt(question, life.today);
  if (!time) return reply;
  const near = (): Entry[] => nearest(question, life, marks, 25).filter(({ entry, has }) => entry !== its && time.has(entry) && has.filter((how) => how >= 0.5).length * 2 >= has.length).map(({ entry }) => entry).slice(0, 3);
  const shown = (lines: Entry[]): Unknown => ({ kind: 'unknown', why: ru.isCyrillic(question) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: [...new Set([...lines, ...reply.lines])].slice(0, 4), sure: true });
  // of a long day only what is told of it counts: a diary has a word of every time
  const said = reply.say.includes('…') ? reply.say.replace(/^[^:“«]{0,60}(?:: |[“«])/u, '') : its.text;
  if (!time.has(its) && !time.told(said, its.day) && !mayLast(question, its, time)) return shown([...near(), its]);
  if (isPart(question, its, time)) return shown([its, ...near()]);
  const lines = reply.lines.filter((line) => line === its || time.has(line));
  return lines.length === reply.lines.length ? reply : { ...reply, lines };
}

/** The best three (bestthree.ts) among the lines of that time; among all of them where none of it is near enough. */
export function bestOfThen(question: string, reply: Reply, had: Entry[], life: LeadLife, marks: Marks): Reply {
  if (reply.kind !== 'unknown') return bestThree(question, reply, had, life, marks);
  const { otherTime: _, ...plain } = reply;
  const none = NOT_THEN.test(reply.why);
  const time = reply.rest.length && !asksLasting(question) ? timeOfIt(question, life.today) : null;
  if (!time) return bestThree(question, reply, had, life, marks);
  const isThen = (line: Entry): boolean => time.has(line) || time.told(line.text, line.day);
  const then = reply.rest.filter(isThen);
  // after "Nothing here from 2025 says so" a line of 2025 stands there only when it has something of what was asked for; any line of a day tells of it
  const { things } = none && time.months ? askedIn(question, life, marks) : { things: [] };
  const fit = none && time.months ? then.filter((line) => { const stems = stemsOf(line.text); return things.some((one) => isIn(one, line.text, stems, 0.5)); }) : then;
  if (fit.length && fit.length < reply.rest.length) {
    const best = bestThree(question, { ...plain, rest: fit }, had.filter((line) => fit.includes(line)), life, marks);
    if (best.kind === 'unknown' && best.rest.length) return best;
  }
  if (!none || fit.length === reply.rest.length) return bestThree(question, plain, had, life, marks);
  // it is said that nothing of that time says so, and what stands under it is of another one
  const rest = reply.rest.filter((line) => !isThen(line) && isAboutIt(question, line, life, marks));
  const best = bestThree(question, { ...plain, rest }, had.filter((line) => rest.includes(line)), life, marks);
  return best.kind === 'unknown' && best.rest.length ? { ...best, otherTime: true } : best;
}
