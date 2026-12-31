// "When is my wedding?" was answered with "jess o wedding", "When did I break my leg?" with a friend's "broke my leg at the trampoline park":
// the line tells of it, and it was somebody else's. Asked of me, a wedding, a baby, a broken leg, a surgery, a divorce or a last day at work is
// told only by a line of my own that names nobody else, or by one that says "you" to me.
//
// In English and Russian. Phone-only.

import type { Entry, Marks } from './ask.ts';
import { toldIn } from './kinlines.ts';
import { OWN, type LeadLife, type Reply } from './lead.ts';
import { whosIn } from './relatives.ts';
import * as ru from './words.ts';

const low = (text: string) => text.toLowerCase().replace(/ё/gu, 'е').replace(/[’‘`]/gu, "'");
const word = (body: string) => new RegExp(`(?<!\\p{L})(?:${body})(?!\\p{L})`, 'u');
/** What happens to one person and not to all of us: as a question asks it, and as a line tells it. */
const EVENTS: [asked: RegExp, said: RegExp][] = ([
  ['weddings?|marr(?:y|ied)|get hitched|wed|свадьб\\p{L}+|замуж\\p{L}*|жени\\p{L}+|поженил\\p{L}+', 'weddings?|marr(?:y|ied|ying)|свадьб\\p{L}+|замуж\\p{L}*|жени\\p{L}+|поженил\\p{L}+|невест\\p{L}+'],
  ['engaged|engagement|propos(?:e|ed|al)|помолв\\p{L}+|предложени\\p{L}+', 'engaged|engagement|propos(?:e|ed|al)|помолв\\p{L}+|предложени\\p{L}+'],
  ['bab(?:y|ies)|pregnant|pregnancy|give birth|gave birth|due|беремен\\p{L}+|рожа\\p{L}+|родил\\p{L}*', 'bab(?:y|ies)|pregnant|pregnancy|gave birth|birth|due|беремен\\p{L}+|рожа\\p{L}+|родил\\p{L}*'],
  ['(?:broke|break|broken) (?:my|a|an|the|his|her) \\p{L}+|(?:broke|break|broken) (?:leg|arm|wrist|ankle|foot|finger|nose|rib|toe)|сломал\\p{L}* (?:себе )?(?:ног\\p{L}+|рук\\p{L}+|палец|ребро|нос)|перелом\\p{L}*', 'broke|broken|сломал\\p{L}*|перелом\\p{L}*'],
  ['surgery|operation|операци\\p{L}+', 'surgery|operation|операци\\p{L}+'], ['graduat\\p{L}+|выпускн\\p{L}+|диплом\\p{L}*', 'graduat\\p{L}+|выпускн\\p{L}+|диплом\\p{L}*'],
  ['divorc\\p{L}+|развод\\p{L}*|развел\\p{L}*', 'divorc\\p{L}+|развод\\p{L}*|развел\\p{L}*'], ['quit|resign(?:ed)?|leave|left|уволил\\p{L}*|уш(?:ел|ла)', 'quit|quitting|resign\\p{L}*|leaving|left|last day|уволил\\p{L}*|увольня\\p{L}+|уш(?:ел|ла)|ухожу'],
] as [string, string][]).map(([asked, said]) => [word(asked), word(said)]);
const OF_ME = word("i|i'm|im|my|me|we|our|us|я|мы|мне|меня|мой|моя|мое|мои|моей|моего|мою|наш|наша|наше|нашей|нашу|нам|нас");
const MINE = word("i|i'm|im|i've|ive|my|me|we|we're|our|us|я|мы|мне|меня|мо\\p{L}{1,3}|наш(?![её]?л)\\p{L}{0,3}|нам|нас");
const TO_ME = word("you|your|you're|youre|u|ur|ты|тебе|тебя|тво\\p{L}+|вы|вас|вам|ваш\\p{L}*|поздравля\\p{L}+|congrat\\p{L}*");
/** What stands before a wedding or a shower in a calendar and is no name. */
const PLAIN = new Set('my our the a an first second third big small family church civil court city hall day date week weekend party dress cake shopping photo photos planning at in on for and to of anniversary 2nd 1st st nd new appointment doctor dr hospital pre post consult prep ceremony rehearsal dinner моя мой наша наш наше первая первый день дата после до в на и у платье торт фото годовщина репетиция'.split(' '));

const quotes = (say: string): string[] => [...say.matchAll(/“([^”]+)”|«([^»]+)»|I wrote: ([^“].*)$|my calendar says: (.*)$|мои слова: ([^«].*)$/gu)].map((found) => (found.slice(1).find(Boolean) ?? '').replace(/[.…]+$/u, '')).filter((one) => one.length > 3);

/** The line of somebody else's wedding, baby or broken leg that a question about mine was answered with, or null. */
export function somebodys(question: string, reply: Reply, life: LeadLife, marks: Marks): Entry | null {
  if (reply.kind !== 'answer' || reply.from === 'app' || reply.from === 'counted') return null;
  const q = low(question);
  if (!OF_ME.test(q)) return null;
  const event = EVENTS.find(([asked]) => asked.test(q));
  if (!event) return null;
  const words = (text: string) => low(text).split(/[^\p{L}\p{N}']+/u).filter(Boolean);
  const named = whosIn(words(question), life, marks).filter(({ me }) => !me);
  // "when did danny propose to me" is mine too; "did my sister have the baby" isn't
  if (named.length && !word('me|us|мне|меня|нам').test(q)) return null;
  const said = quotes(reply.say);
  if (!said.length) return null;
  const its = life.found.find((entry) => (entry.kind === 'chat' || entry.kind === 'calendar' || OWN.has(entry.kind)) && said.some((one) => entry.text.includes(one)) && event[1].test(low(entry.text)));
  if (!its) return null;
  const others = (text: string) => whosIn(words(text), life, marks).filter(({ me, said: by }) => !me && !named.some((one) => one.said === by));
  if (its.kind === 'chat') {
    const told = toldIn(its.text);
    if (!told) return null;
    const [mine, theirs] = [low(told.mine), low(told.words)];
    if (event[1].test(mine)) return !MINE.test(mine) && others(told.mine).length > 0 ? its : null;
    return event[1].test(theirs) && !TO_ME.test(theirs) ? its : null;
  }
  if (its.kind === 'comment') return its;
  const text = low(its.text);
  if (MINE.test(text)) return null;
  if (others(its.text).length) return its;
  if (its.kind !== 'calendar') return null;
  const at = event[1].exec(text)?.index ?? 0;
  const before = text.slice(0, at).split(/[^\p{L}\p{N}']+/u).filter(Boolean);
  return before.length > 0 && before.length < 4 && before.some((one) => one.length > 1 && !PLAIN.has(one) && !/^\d/u.test(one)) ? its : null;
}

/** The answer when it was somebody else's: that nothing here says so, with that line under it. */
export const notMineEvent = (question: string, reply: Reply, life: LeadLife, marks: Marks): Reply | null => {
  const line = somebodys(question, reply, life, marks);
  return line ? { kind: 'unknown', why: ru.isCyrillic(question) ? 'О таком у меня здесь ничего не сказано.' : 'Nothing here says so about me.', rest: [line], sure: true } : null;
};
