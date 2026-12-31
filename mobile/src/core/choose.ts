// The phone's own AI (Apple Intelligence or Gemini Nano) reads what Ask found. It writes nothing: it says yes or no, or gives the number of a
// line. What is told is a line as it is, with its day, so nothing can be made up. A phone without an AI has what the rules found.
//
// It is asked about an answer before it is shown (check): whether the text tells what was asked. Rules know the cases somebody thought of; a
// line that shares every word with the question and is about something else is what they miss. When it says no twice, in two wordings, the
// answer is "Nothing here says so outright" with that line first among the closest, so nothing found is lost. It isn't asked about an answer
// that a rule made for this very question, a list, or a question that anything of mine answers ("surprise me").
//
// Where nothing said so, it is asked for a better line (choose): which of the four nearest that hold against the question (holds.ts) answers
// it, and then, about that one alone, whether it does, in two wordings. Only when all three agree is the line told; otherwise it is only
// shown among the closest. A small model likes to give a number, also where no line answers, and gets lost in a long list. Measured with a
// small model on nearly a thousand questions: four lines gave more right answers than sixty did, and it reads far less.
//
// Phone-only.

import type { Entry, Marks } from './ask.ts';
import { asWords, isNamed } from './closest.ts';
import { tells } from './danger.ts';
import { holdsLine, lineOf, shownWhere } from './holds.ts';
import type { LeadLife, Reply } from './lead.ts';
import { keptOut, nearest, nearestFound } from './nearest.ts';
import { whosIn } from './relatives.ts';
import { asksOnly } from './onlyasked.ts';
import { onlyNaming } from './theirlines.ts';
import { thoseOfThen } from './timeasked.ts';
import * as ru from './words.ts';

type Write = (instructions: string, prompt: string) => Promise<string>;
type Answer = Extract<Reply, { kind: 'answer' }>;
type Unknown = Extract<Reply, { kind: 'unknown' }>;

export const CHOOSE =
  "You help a person find one line in their own messages and notes. You get their question and numbered lines, each with its date. " +
  "\"I\" and \"me\" in the question is that person. " +
  'Find the line that tells the answer. A line that only asks the same question, or only has the same words, is not the answer. ' +
  'Reply with the number of that line and nothing else. If no line tells the answer, reply 0.';

export const CHECK =
  "You check whether a line from a person's messages or notes answers their question. " +
  "\"I\" and \"me\" in the question is that person, and so is \"Me\" in the lines. " +
  "A line on the same subject that doesn't tell what is asked is not an answer. Reply yes or no.";

export const ANSWERS =
  "You check answers from a person's own notes and messages. The person asks about their own life ('I', 'me', 'я' is the person asking). " +
  'You get the question and the text that was found. Say yes only if the text itself tells what was asked: the right person did it, the right thing, ' +
  'and it names the asked fact. Say no if it only shares words with the question or is about something or somebody else.';

const one = (question: string): string => question.replace(/\s+/gu, ' ').trim();
/** How much of a text it reads: of one alone, and of each in a list. */
const ALONE = 700;
const LISTED = 300;
/** How many lines it chooses among, and how many of the nearest are held against the question to find them. */
const LINES = 4;
const NEAREST = 14;

export const answersPrompt = (question: string, say: string): string =>
  `Question: ${one(question)}\nText: ${say.slice(0, ALONE)}\n\nDoes the text answer the question? Answer yes or no.`;
export const checkPrompt = (question: string, say: string, today: string): string =>
  `Today is ${today}.\nQuestion: ${one(question)}\nLine: ${say.slice(0, ALONE)}\nDoes the line answer the question?`;
export const choicePrompt = (question: string, says: string[], today: string): string =>
  `Today is ${today}.\n${says.map((say, i) => `${i + 1}. ${say.slice(0, LISTED)}`).join('\n')}\nQuestion: ${one(question)}\nNumber:`;

/** My own name in a line is me: "Priya brings the salad, Irene the bread" tells what I bring. The AI is told so where the name stands. */
export function withMe(say: string, name: string | null | undefined): string {
  const first = name?.trim().split(/\s+/u)[0] ?? '';
  return /^\p{L}{2,}$/u.test(first) ? say.replace(new RegExp(`(?<!\\p{L})${first}(?!\\p{L})`, 'gu'), `${first} (me)`) : say;
}

/** The number it gave, when it gave one of ours and nothing else that is a number. */
export function numberIn(text: string, count: number): number | null {
  const all = [...new Set(text.match(/\d+/gu) ?? [])];
  if (all.length !== 1 || text.trim().length > 60) return null;
  const n = Number(all[0]);
  return n >= 1 && n <= count ? n : null;
}
const saysNo = (text: string | null): boolean => /^\W{0,3}no(?!\p{L})/iu.test(text ?? '');
const saysYes = (text: string | null): boolean => /^\W{0,3}yes(?!\p{L})/iu.test(text ?? '');

/** Asks the AI, for as long as `wait` in all; null when that is over. */
function within(write: Write, wait: number): { asked: (instructions: string, prompt: string) => Promise<string | null>; done: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((over) => { timer = setTimeout(() => over(null), wait); });
  return { asked: (instructions, prompt) => Promise.race([write(instructions, prompt), late]), done: () => clearTimeout(timer) };
}

const FROM_A_LINE = ['chats', 'note', 'mine', 'post', 'diary', 'calendar'];
/** Whether the AI is asked about an answer before it is shown: one that stands on a line, and that no rule made for the question. */
export const mayCheck = (reply: Reply): boolean =>
  reply.kind === 'answer' && FROM_A_LINE.includes(reply.from) && !reply.ruled && !reply.chosen && !reply.worded && !reply.titles && !reply.urgent && !reply.offer && !reply.forecast && reply.plan === undefined;

/** No fact is asked for: whatever is told is an answer. */
const OPEN_ENDED = /^\W*(?:surprise me|tell me (?:something|anything|a story)|(?:what(?:['’]?s| is)|anything) new(?!\p{L})|how(?:['’]?s| is| are) (?!old|tall|big|much|many|far|long)|удиви(?!\p{L})|расскажи (?:что нибудь|что-нибудь|мне|историю)|(?:что|чего) нового|как (?:дела|там|поживает))/iu;
/** A number or a password that Ask found and doesn't show: that it is there is the answer. */
const KEPT_BACK = /\[[^\]]*(?:hidden|скрыт\p{L}*)\]/u;

/** The line an answer stands on, when it may be checked. A list says "this is what I wrote about it" and quotes nothing: it has none. */
export function lineToCheck(question: string, reply: Reply, life: LeadLife): Entry | null {
  if (reply.kind !== 'answer' || !mayCheck(reply) || OPEN_ENDED.test(question) || KEPT_BACK.test(reply.say)) return null;
  return lineOf(reply, life) ?? null;
}

/** The other lines an answer was given with, but for those that aren't brought up unasked. */
function itsLines(question: string, reply: Answer, line: Entry, life: LeadLife, marks: Marks): Entry[] {
  const hidden = keptOut(question, life, marks, new Set(whosIn(asWords(question).split(' '), life, marks).filter(isNamed).map(({ name }) => name)));
  return [...reply.lines, ...reply.rest].filter((one) => !hidden(one) && !(one.day === line.day && one.text === line.text));
}
/** What is said in place of an answer that was turned away: nothing says so outright, with its line first among the closest. Where a rule found
 * the answer nobody has looked for the closest, and looking takes seconds on a slow phone: the answer's own lines stand there then. */
export function takenBack(question: string, line: Entry, life: LeadLife, marks: Marks, reply: Answer): Unknown {
  const near = nearestFound(question, life, marks, 4)?.map(({ entry }) => entry) ?? itsLines(question, reply, line, life, marks);
  return { kind: 'unknown', why: ru.isCyrillic(question) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: onlyNaming(question, thoseOfThen(question, [...new Set([line, ...near])], life.today), life, marks).slice(0, 4) };
}

/** The same under what may be a sigh put as a question, "for whom did I buy this house": no old line, for one can hurt, only that nothing says so.
 * It goes by the question as typed, like the button to urgent help: put right, "whn did i last cut" would pass for a plain question. */
export const underASigh = (typed: string, back: Unknown): Unknown =>
  tells(typed) ? { ...back, why: ru.isCyrillic(typed) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [] } : back;

/** An answer the phone's AI says no to: nothing says so outright, and its line is the first of the closest. Null when the answer stays: it
 * said yes or anything else, took too long, or can't read the language. */
export async function check(question: string, reply: Reply, life: LeadLife, marks: Marks, write: Write, wait = 5000): Promise<Unknown | null> {
  const line = lineToCheck(question, reply, life);
  if (reply.kind !== 'answer' || !line) return null;
  const say = withMe(reply.say, life.me?.name);
  const { asked, done } = within(write, wait);
  try {
    if (!saysNo(await asked(ANSWERS, answersPrompt(question, say))) || !saysNo(await asked(CHECK, checkPrompt(question, say, life.today)))) return null;
    return takenBack(question, line, life, marks, reply);
  } catch {
    return null;
  } finally {
    done();
  }
}

/** Whether the AI may choose for a reply: nothing said so. */
export const mayChoose = (reply: Reply): boolean =>
  reply.kind === 'unknown' && !reply.settled && !reply.everyday && !reply.tell && reply.plan === undefined && /^(?:Nothing here|Здесь|Прямо об этом)/u.test(reply.why);

/** The nearest lines that hold against the question, each as it would be told. `not`: the line the AI said no to before (check). */
export function linesToChoose(question: string, life: LeadLife, marks: Marks, not?: Entry): { entry: Entry; reply: Extract<Reply, { kind: 'answer' }> }[] {
  const near = nearest(question, life, marks, NEAREST).map(({ entry }) => entry);
  const out: { entry: Entry; reply: Extract<Reply, { kind: 'answer' }> }[] = [];
  for (const entry of near) {
    if (out.length === LINES) break;
    if (entry === not || asksOnly(question, entry, life.today)) continue;
    const said = holdsLine(question, entry, near, life, marks, ru.isCyrillic(question));
    const reply = said && shownWhere(question, said, life, marks);
    if (reply?.kind === 'answer') out.push({ entry, reply });
  }
  return out;
}

/** What the phone's AI makes of a reply; null when nothing changes: it says no, took too long, or gave no number of ours. */
export async function choose(question: string, reply: Reply, life: LeadLife, marks: Marks, write: Write, wait = 15000, not?: Entry): Promise<Reply | null> {
  if (reply.kind !== 'unknown' || !mayChoose(reply)) return null;
  const lines = linesToChoose(question, life, marks, not);
  if (!lines.length) return null;
  const me = life.me?.name;
  const { asked, done } = within(write, wait);
  try {
    const says = lines.map((line) => withMe(line.reply.say, me));
    const n = numberIn((await asked(CHOOSE, choicePrompt(question, says, life.today))) ?? '', lines.length);
    if (n === null) return null;
    const say = says[n - 1];
    if (saysYes(await asked(ANSWERS, answersPrompt(question, say))) && saysYes(await asked(CHECK, checkPrompt(question, say, life.today)))) return lines[n - 1].reply;
    return { ...reply, rest: [...new Set([...reply.rest.slice(0, 1), lines[n - 1].entry, ...reply.rest])].slice(0, 4) };
  } catch {
    return null; // a language it doesn't know, or words it won't read
  } finally {
    done();
  }
}
