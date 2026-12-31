// The families of questions with rules of their own, tried when the rules before them found nothing or a line they weren't sure of. A rule
// gives its answer with every line it was made from: an answer made from a line that isn't brought up unasked (somebody I keep out, who
// has died, a time I handle with care, a password) is dropped here, whatever rule it came from.
//
// Phone-only.

import { quotesAside } from './aside.ts';
import type { Entry, Marks } from './ask.ts';
import { byBetween } from './between.ts';
import { asWords, isNamed } from './closest.ts';
import { isCard, isMade, onlyInLink, otherNumber, shownWhere, unheard } from './holds.ts';
import { byKinFacts } from './kinfacts.ts';
import type { LeadLife, Reply } from './lead.ts';
import { keptOut } from './nearest.ts';
import { byOpinion, opinionOf } from './opinion.ts';
import { whosIn } from './relatives.ts';
import { ofAnotherOne, onlySounds } from './sounds.ts';
import { asksGreeting, bySaying } from './saying.ts';
import { byWhenCount } from './whencount.ts';
import { lacks, stepsBack, withAge } from './wholeasked.ts';
import { byWorkHome } from './workhome.ts';
import * as ru from './words.ts';

export type FromLines = { reply: Reply; /** every line the answer was made from */ uses: Entry[]; /** the last day it is known to be so: the boss still writes to me */ until?: string };

const RULES = [byOpinion, byBetween, byKinFacts, byWorkHome, bySaying, byWhenCount];

/** What says more than that nothing was found: whose messages aren't here, who "we" is, when the first message came. */
const PLAIN_NOTHING = /^(?:Nothing here says so(?: outright)?\.|Здесь об этом ничего не сказано\.|Прямо об этом здесь не сказано\.)$/u;
const OWN = new Set(['mine', 'note', 'diary', 'post']);
const FROM_A_LINE = new Set([...OWN, 'chats', 'calendar']);

/** A day ahead that isn't written down, or the first message in place of a day nobody wrote down: more than "nothing here". */
const MOVED_TO = /^(?:I moved to|Я переехала? в)(?!\p{L})/u;
const I_LEFT = /^(?:so |and )?(?:when|what year|in what year) (?:did|have) (?:i|we) (?:move|moved|leave|left|relocate)(?!\p{L})|^(?:а |и )?(?:когда|в каком году) (?:я |мы )?(?:уехал|переехал|съехал)\p{L}*/iu;
const GOT_MINE = /^(?:so |and )?when did (?:i|we) get (?:my|our|a|an|the) (\p{L}{4,})[?!.\s]*$/iu;
const SAYS_SO = /^(?:I have no date ahead|The first message between|Первое сообщение|The first I wrote about it|Первое, что я об этом)/u;
const OF_US = /(?<!\p{L})(?:anniversar\p{L}+|together|годовщин\p{L}*|вместе)(?!\p{L})/iu;
const OF_A_FIGHT = /(?<!\p{L})(?:fight|fought|argue\p{L}*|quarrel\p{L}*|make up|made up|break up|broke up|split up|(?:по|рас)?руга\p{L}+|(?:по)?ссор\p{L}+|помир\p{L}+|расста\p{L}+)(?!\p{L})/iu;
/** A day of ours that was worked out, and that no line names. */
const WORKED_OUT = /^No line (?:names|calls)|нигде не назван|Считая с|That counts from/iu;
const OF_MONEY = /(?<!\p{L})(?:how much|cost|saved|сколько (?:стои|я (?:заплат|накоп|потрат))|накопил)/iu;

/** Whether a rule's "nothing here" may take the place of what was found: never of a line of my own that was sure or has all that was asked
 * for, nor of an answer that says why there is nothing. */
function mayEmpty(question: string, found: Reply, life: LeadLife, marks: Marks): boolean {
  if (found.kind === 'unknown') return PLAIN_NOTHING.test(found.why);
  if (found.kind !== 'answer') return false;
  if (SAYS_SO.test(found.say)) return asksGreeting(question);
  // "when did I get my tattoo" and a line about a tattooed man
  const got = GOT_MINE.exec(question)?.[1].toLowerCase();
  if (got && !new RegExp(`(?<!\\p{L})${got}(?:e?s|'s)?(?!\\p{L})`, 'iu').test([found.say, ...found.lines.map(({ text }) => text)].join(' '))) return true;
  // "when did I move out of Norway" is told by the town I moved to
  if (MOVED_TO.test(found.say) && I_LEFT.test(question)) return false;
  // "I moved to Bergen in May 2014" was counted from my homes, and says every word that was asked
  if (found.from === 'counted' && !isCard(found.say) && !unheard(question, found, life, marks).length) return false;
  if (!OWN.has(found.from)) return true;
  // a sum has to stand by its thing, and work and money have rules for that
  if (OF_MONEY.test(question)) return true;
  return !found.sure && (!!found.otherTime || unheard(question, found, life, marks).length > 0);
}

const HOW_MANY = /(?<!\p{L})(?:how many|сколько) (\p{L}{3,})/iu;
/** "How many steps did I take in 2024" and "In 2024 I walked 5,120 steps a day": the very thing was counted. */
const countsIt = (question: string, found: Reply): boolean => {
  const thing = HOW_MANY.exec(question)?.[1].toLowerCase();
  return !!thing && found.kind === 'answer' && found.from === 'counted' && !/^(?:times|people|раз|лет|years|months|days|weeks)$/u.test(thing) && new RegExp(`\\d[\\d,.\\s]* (?:\\p{L}+ )?${thing.slice(0, Math.max(3, thing.length - 2))}`, 'iu').test(found.say);
};

export function byFamily(question: string, found: Reply, life: LeadLife, marks: Marks): Reply | null {
  if (found.kind !== 'answer' && found.kind !== 'unknown') return null;
  if (found.kind === 'answer' && (found.from === 'app' || countsIt(question, found))) return null;
  if (found.kind === 'unknown' && ((found.settled && !PLAIN_NOTHING.test(found.why)) || /isn’t in my data|нет в моих данных|в моих данных нет|handle with care|бережно/u.test(found.why))) return null;
  // what was counted and is sure stays, but for a line that names our day itself
  const made = isMade(found);
  // and how a place or a book was is never told by a trip's days
  const opinion = made && opinionOf(question) !== null;
  if (made && !opinion && !OF_US.test(question)) return null;
  let hidden: ((entry: Entry) => boolean) | undefined;
  for (const rule of opinion ? [byOpinion] : made ? [byBetween] : RULES) {
    const said = rule(question, found, life, marks);
    if (!said || onlyInLink(question, said.reply, life, marks) || stepsBack(question, said.reply, life, marks, undefined, rule === byWhenCount)) continue;
    const told = rule === byWorkHome ? withAge(question, said.reply, life, said.until) : said.reply;
    const reply: Reply = told.kind === 'answer' && rule !== bySaying ? { ...told, byRule: true } : told;
    if (made && !opinion && (reply.kind !== 'answer' || WORKED_OUT.test(reply.say) || !said.uses.some(({ text }) => OF_US.test(text)))) return null;
    // "when did Zoe and I fight" and a fight of hers with somebody else: whose it was is what that rule knows, and whose surgery
    if (reply.kind === 'unknown' && !(rule === byBetween && OF_A_FIGHT.test(question) && found.kind === 'answer') && !(rule === byKinFacts && found.kind === 'answer') && !(rule === byOpinion) && !(rule === bySaying && reply.settled && found.kind === 'answer' && found.from === 'note') && !mayEmpty(question, found, life, marks)) return null;
    hidden ??= keptOut(question, life, marks, new Set(whosIn(asWords(question).split(' '), life, marks).filter(isNamed).map(({ name }) => name)));
    if (said.uses.some(hidden) || quotesAside(question, reply, life) || (reply.kind === 'answer' && said.uses.length > 0 && said.uses.every(({ text, day, kind }) => otherNumber(question, text) || onlySounds(question, text, day, life.today) || (kind !== 'chat' && ofAnotherOne(question, text))))) continue;
    if (rule === byOpinion) return shownWhere(question, reply, life, marks);
    return reply.kind === 'answer' || reply.kind === 'unknown' ? { ...reply, ...(reply.kind === 'answer' ? { lines: reply.lines.filter((line) => !hidden?.(line)) } : {}), rest: reply.rest.filter((line) => !hidden?.(line)) } : reply;
  }
  // no rule knew it, and the line that was found has nothing of what is asked for: the day of a wedding says nothing of the dress
  if (found.kind === 'answer' && FROM_A_LINE.has(found.from) && !found.ruled && lacks(question, found)) return { kind: 'unknown', why: ru.isCyrillic(question) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: [...found.lines, ...found.rest].slice(0, 4) };
  return null;
}
