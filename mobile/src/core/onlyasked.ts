// A note of mine that only asks holds no answer. What Ask takes for something I tell it offers to write down ("I can write this down"), and when
// that was a question in other clothes ("The kettle. I would like to know who took it", «кран течёт кому звонить»), the note is the question itself.
// Asked again, it came back as the answer: "On Dec 30, 2026 I wrote: The kettle. I would like to know who took it."
//
// The note's page has a guard for it (note.ts: onlyAsks), but only for a note begun under a question Ask knew for one: for what I tell, the
// words alone are the whole note ("Vera learned to swim"), and asking for more would be wrong. So here two things are left out of an answer: a note with
// nothing under it that repeats what I ask now, on the very day it is from, and one that can be seen to ask. A note whose date is the
// answer ("When did I adopt my cat", 2016) stays, and so does one that says what happened, asked on a later day: then its date says something.
//
// In English and Russian. Phone-only.

import type { Entry } from './ask.ts';
import { asksPlainly } from './asking.ts';
import { lineOf } from './holds.ts';
import type { LeadLife, Reply } from './lead.ts';
import { asksWhen } from './writedown.ts';

const plain = (text: string): string => text.toLowerCase().replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').replace(/[^\p{L}\p{N}']+/gu, ' ').trim();

/** A question word at the very end ("she married who", «ключ где»): a told sentence has none there. */
const ENDS = /(?<!\p{L})(?:who|whom|what|where|how many|how much|or not|кто|кого|кому|что|где|куда|сколько|или нет)[\s.!]*$/iu;
/** "Has it been paid", as a sentence of its own. */
const STARTS = /^(?:is|are|was|were|has|have|did|does|do|can|will) (?:it|he|she|they|we|i|there|the|my|this|that)(?!\p{L}|['’])/iu;
/** "The boat, who has it now". */
const AFTER_COMMA = /, (?:who|what|where|which|how (?:many|much)) (?:is|are|was|were|has|have|did|do|does|will|can)(?!\p{L}|['’])/iu;
const STARTS_RU = /^(?:у кого|кому|с кем|сколько|почём|почем)(?!\p{L}|[- ](?:то|нибудь|либо|бы|угодно)(?!\p{L}))/iu;
/** «кран течёт кому звонить», «очки какие заказывать»: a question word with what is to be done after it, but not «знаю, кому верить». */
const TO_DO_RU = /(?<!\p{L})(?:кому|к кому|у кого|с кем|какой|какая|какое|какие|какую|сколько|куда|где|как|что) (?:\p{L}+ )?\p{L}{2,}(?:ть|ти|чь)(?:ся)?(?!\p{L})/iu;
const KNOWN_RU = /(?<!\p{L})(?:знаю|знал\p{L}*|помню|понял\p{L}*|понимаю|решил\p{L}*|есть|нашл\p{L}+|наш[её]л|рассказал\p{L}*|научил\p{L}*)(?!\p{L})/iu;
/** What I want to find out or do: it is asked for, not told. Only for the very words I ask with. */
const SEEKS = /(?<!\p{L})(?:(?:i(?:['’]d| would) like|i want|i need|i have|i(?:['’]m| am) trying) to (?:know|call|ring|find|remember|see|read|ask|reach|check|look)|(?:can(?:no|['’])?t|do(?: no|n['’])?t) (?:find|remember|recall)|i forgot (?:who|what|where|which|how|the))(?!\p{L})/iu;
const SEEKS_RU = /(?<!\p{L})(?:(?:хочу|хочется|хотелось бы|надо|нужно|мне бы) (?:\p{L}+ )?(?:узнать|позвонить|найти|вспомнить|посмотреть|прочитать|проверить|спросить)|не (?:помню|могу (?:найти|вспомнить)))(?!\p{L})/iu;

/** Whether the words of a note ask, and hold nothing that could answer: with a question mark, or one of its sentences is a question. */
export const seenToAsk = (text: string): boolean =>
  text.length <= 300 && !asksWhen(text) && (text.includes('?') || ENDS.test(text) || AFTER_COMMA.test(text) || (TO_DO_RU.test(text) && !KNOWN_RU.test(text)) || text.split(/[.!…;]+\s+/u).some((part) => STARTS.test(part) || STARTS_RU.test(part) || asksPlainly(part)));

/** What I ask about my own wishes and plans: there such a note is the answer. */
const WANTS = /(?<!\p{L})(?:want\p{L}*|would|like|wish\p{L}*|need\p{L}*|plan\p{L}*|going to|should|have to|forg[eo]t\p{L}*|remember|хо(?:чу|тел|чет)\p{L}*|надо|нужн\p{L}+|план\p{L}*|забы\p{L}+|собира\p{L}+)(?!\p{L})/iu;
/** What was said, written or noted is told as it stands, a question of mine too. */
const OF_MY_WORDS = /(?<!\p{L})(?:wr[io]te|written|note[ds]?|said|say|asked|question\p{L}*|kept|писал\p{L}*|написал\p{L}*|записал\p{L}*|запис\p{L}+|заметк\p{L}+|говорил\p{L}*|спрашивал\p{L}*|вопрос\p{L}*)(?!\p{L})/iu;

const seeks = (text: string): boolean => SEEKS.test(text) || SEEKS_RU.test(text);

/** Whether a line is a note of mine that only asks. One with my answer under it has a ": " between them. */
const onlyAsks = (line: Entry, asked: string, today: string): boolean => {
  if (line.kind !== 'my note') return false;
  if (plain(line.text) === asked) return line.day === today || seenToAsk(line.text) || seeks(line.text);
  return !/\p{L}: \S/u.test(line.text) && seenToAsk(line.text);
};
/** The same for the lines the phone's AI may choose from (choose.ts). */
export const asksOnly = (question: string, line: Entry, today: string): boolean => onlyAsks(line, plain(question), today) && !asksWhen(question);

/** My lines without such notes, kept so that they are read once, however often I ask. */
const WITHOUT = new WeakMap<Entry[], Map<string, Entry[]>>();
function without(life: LeadLife, isOut: (line: Entry) => boolean): LeadLife {
  const out = new Set(life.found.filter(isOut));
  const key = [...out].map(({ day, text }) => `${day} ${text}`).join('\n');
  const had = WITHOUT.get(life.found) ?? new Map<string, Entry[]>();
  WITHOUT.set(life.found, had);
  let found = had.get(key);
  if (!found) had.set(key, (found = life.found.filter((line) => !out.has(line))));
  return { ...life, found };
}

/** My life without the notes that only ask, when what is told or shown is one of them; null when it isn't, and nothing has to be asked again.
 * `maybe`: the note says what I want to do ("I need to call the plumber"), so it gives way only to a real answer. */
export function withoutAsked(question: string, reply: Reply, life: LeadLife): { life: LeadLife; maybe?: true } | null {
  const told = reply.kind === 'answer' ? lineOf(reply, life) : undefined;
  const shown = reply.kind === 'unknown' ? reply.rest : told ? [told] : [];
  if (!shown.length || asksWhen(question) || OF_MY_WORDS.test(question)) return null;
  const asked = plain(question);
  if (shown.some((line) => onlyAsks(line, asked, life.today))) return { life: without(life, (line) => onlyAsks(line, asked, life.today)) };
  const wish = (line: Entry) => line.kind === 'my note' && line.text.length <= 300 && seeks(line.text);
  return told && wish(told) && !WANTS.test(question) ? { life: without(life, wish), maybe: true } : null;
}
