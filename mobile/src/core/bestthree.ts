// The lines under "This comes closest" (nearsaid.ts), three at most. Two roads lead to them: the lines a rule had in its hand when it found no
// answer, and the word search over all my lines (nearest.ts). A rule that gives up shows a card that counts messages, or the one line it left
// out, or nothing, and hasn't asked the search; and the older search had its first line put second, whatever it was. Here both are read
// together: the search's order leads, and a line far behind its first isn't shown. What the rule had takes the third place when it has more of
// the question's own words, and a place that is left when it has as many. Nothing here is told as an answer.
//
// The guards come between the two halves (asked.ts): withSearch puts the search's lines beside the rule's, then secrets and heavy lines are
// taken out of all of them, and bestThree picks from what is left.
//
// Phone-only.

import { words as stemsOf, type Entry, type Marks } from './ask.ts';
import { asWords } from './closest.ts';
import { asksHard, asksLoss, isGrave, isHard } from './hard.ts';
import type { LeadLife, Reply } from './lead.ts';
import { ASKING, COUNTED, nearest, sameTalk, timeAskedOf } from './nearest.ts';
import { nearEnough } from './nearenough.ts';
import { onlySaysNo } from './nearsaid.ts';
import { toldOf } from './told.ts';

type Unknown = Extract<Reply, { kind: 'unknown' }>;
/** How many are shown, and among how many of the search's they are looked for. */
const MOST = 3;
const LOOKED = 12;
/** How near to the first one's score the others have to come, and how near the third has to when it hasn't as many of the question's words. */
const NEAR = 0.6;
const THIRD = 0.75;
/** How much better than the second one the first has to be to stand far before it. */
const FAR = 1.25;
/** A line of the search below this has one word that many lines have, and nothing else. */
const LEAST = 1;

/** Whether the lines under a reply may change: it only says no. A rule that settled it, a plan and "Is this it?" keep theirs. */
const open = (reply: Reply): reply is Unknown => reply.kind === 'unknown' && !reply.settled && !reply.maybe && !reply.everyday && reply.plan === undefined && onlySaysNo(reply.why);

/** The reply with the search's lines behind its own, for the guards to read. */
export function withSearch(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply {
  if (!open(reply) || (!reply.rest.length && asksHard(question))) return reply; // where a rule is silent about a loss, it means to be
  const near = nearest(question, life, marks, LOOKED);
  return near.length ? { ...reply, rest: [...new Set([...reply.rest, ...near.map(({ entry }) => entry)])] } : reply;
}

const said = (entry: Entry): string => { const told = toldOf(entry); return told ? `${told.words} ${told.mine}` : entry.text; };
const bare = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 60);
/** The same said twice: on two pages of mine, or to two people. */
function saysTheSame(one: Entry, other: Entry): boolean {
  const [a, b] = [said(one), said(other)];
  return bare(a) === bare(b) || sameTalk(stemsOf(a), stemsOf(b));
}
/** "np", "др": two letters that aren't a small word. The search passes over the ones it doesn't know, and the older one finds them. */
const SMALL = new Set('am an as at be by do go he hi if im id in is it me my no of oh ok on or so to up us we vs ll re ve аж бы во вы да до ее её ей ею же за из им их ко ли мы на не ни но ну об ой он от по со та те то ту ты уж эх'.split(' '));
const short = (text: string): string[] => (text.toLowerCase().match(/(?<!\p{L})\p{L}{2}(?!\p{L})/gu) ?? []).filter((word) => !SMALL.has(word));

/** The measure asked for is no word of the thing: another person's "how old is he now" says nothing of Mia. */
const HOW_OLD = /(?<!\p{L})how old(?!\p{L})|(?<!\p{L})сколько(?= (?:\p{L}+ )?лет(?!\p{L}))|(?<!\p{L})лет(?!\p{L})/giu;

/** A no that names the time it is about. */
const OF_A_TIME = /^(?:Nothing here from |За )/u;

/** "Who is my landlord": the rule for it takes a line about a landlady, and no word of the question is in it. */
const MY_ROLE = /^\W*(?:who(?:['’]s| is| was) (?:my|our)|кто (?:был\p{L}? )?(?:мо|наш)\p{L}*)(?!\p{L})/iu;
/** The best three of what the guards left. `had`: the lines the rule showed. */
export function bestThree(question: string, reply: Reply, had: Entry[], life: LeadLife, marks: Marks): Reply {
  if (!open(reply) || !reply.rest.length) return reply;
  const left = new Set(reply.rest);
  const plain = question.replace(HOW_OLD, ' ');
  const words = new Set([...stemsOf(asWords(plain)).filter((stem) => !ASKING.has(stem)), ...short(plain)]);
  const near = nearest(question, life, marks, LOOKED);
  const has = new Map(near.map((one) => [one.entry, one.has.filter((how) => how >= 0.5).length]));
  /** How many words of the question are in what a line says, as they stand; who wrote it is no word of it. */
  const common = (entry: Entry): number => { const its = new Set([...stemsOf(said(entry)), ...short(said(entry))]); return [...words].filter((word) => its.has(word)).length; };
  // a rule that shows no line of mine has looked at what it knows: only a line with half of the question's words may stand there all the same
  const silent = had.every((entry) => COUNTED.has(entry.kind));
  const { near: isNear } = nearEnough(question, life, marks); // one word in common is no reason to stand here
  const found = near.filter(({ entry, score }) => left.has(entry) && score >= LEAST && isNear(entry) && (!silent || common(entry) >= Math.max(1, words.size / 2)));
  // a hard line stands under a question that asks for it, or that it has two words of, or all; a new one has to have half of them too. The one
  // that both roads put first, far before the rest, is what was asked about
  const asked = asksHard(question);
  const both = near.length > 1 && near[0].entry === had[0] && near[0].score >= FAR * near[1].score ? had[0] : null;
  const heavy = (entry: Entry): boolean => {
    const mine = had.includes(entry);
    if (asked || entry === both || !(mine ? isGrave : isHard)(entry.text)) return false;
    const many = Math.max(common(entry), has.get(entry) ?? 0); // a word of the other language counts here too
    return mine ? !many || (many < 2 && many < words.size) : many < Math.max(2, words.size / 2);
  };
  const fits = (entry: Entry, beside: Entry[]): boolean => !beside.some((one) => one === entry || saysTheSame(one, entry)) && !heavy(entry);
  // under a question about a loss what the rules put first was chosen with care, and stays first
  const best: Entry[] = asked && had.length && !COUNTED.has(reply.rest[0].kind) && (isNear(reply.rest[0]) || asksLoss(question)) ? [reply.rest[0]] : [];
  const most = (): number => Math.max(1, ...best.map(common));
  const top = found[0]?.score ?? 0;
  // "Nothing here from May 9, 2021 says so.": a line of that day goes before the lines of other times
  const inTime = OF_A_TIME.test(reply.why) ? timeAskedOf(question, life.today) : null;
  const ordered = inTime ? [...found.filter(({ entry }) => inTime(entry.day)), ...found.filter(({ entry }) => !inTime(entry.day))] : found;
  for (const { entry, score } of ordered) {
    if (best.length === MOST) break;
    if (score < top * NEAR || !fits(entry, best) || (best.length === MOST - 1 && score < top * THIRD && common(entry) < most())) continue;
    best.push(entry);
  }
  const others = had.filter((entry) => left.has(entry) && !COUNTED.has(entry.kind) && !best.includes(entry) && (isNear(entry) || (reply.sure && MY_ROLE.test(question))));
  if (best.length === MOST) {
    const [one, two, third] = best;
    const more = others.find((entry) => common(entry) > common(third) && fits(entry, [one, two]));
    if (more) best[MOST - 1] = more;
  }
  // "who is my landlord": a rule for this very question chose the line about a landlady, and the search knows nothing of it
  for (const entry of others) if (best.length < MOST && (common(entry) >= most() || (reply.sure && !best.length)) && fits(entry, best)) best.push(entry);
  return { ...reply, rest: best };
}
