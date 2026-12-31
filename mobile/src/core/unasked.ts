// Nobody who passed away, whom I keep out, or from a time I handle with care is brought up unasked, whichever rule found the line. The
// nearest lines have kept to it (nearest.ts: keptOut); the older search only ranked words, and "when did I fall" was told by an old joke of
// somebody who isn't here any more. Asked about by their name or by what they are to me, they are told as before.
//
// Phone-only.

import { messagesWith } from './answers.ts';
import { careHidden, notUnasked, type Entry, type Marks } from './ask.ts';
import { asWords, whomIn } from './closest.ts';
import { lineOf } from './holds.ts';
import type { LeadLife, Reply } from './lead.ts';
import { toldOf } from './told.ts';
import * as ru from './words.ts';

const people = (words: string, life: LeadLife, marks: Marks): Set<string | undefined> => new Set(whomIn(asWords(words).split(' '), life, marks).map(({ name }) => name));

/** A question about people or messages is shown every count behind its answer; "What was 2024 like?" is not shown one that names one of them. */
const OF_PEOPLE = /(?<!\p{L})(?:who|whom|people|friends?|messages?|texts?|chats?|(?:wr[io]t|talk|text|messag)\p{L}*|кто|ко(?:го|му)|кем|люд\p{L}*|друз\p{L}*|сообщени\p{L}*|перепис\p{L}*|чат\p{L}*|(?:на)?пи(?:с|ш)\p{L}*|обща\p{L}*|говор\p{L}*)(?!\p{L})/iu;

/** Whether a line is a chat with somebody who is left out here, or of such a time; null when nobody and nothing is. */
function leftOut(question: string, life: LeadLife, marks: Marks): ((entry: Entry) => boolean) | null {
  if (!marks.gone.size && !marks.quiet.size && !marks.care.size && !marks.maybe?.size) return null;
  const asked = people(question, life, marks);
  const hide = careHidden(marks, question, life.today);
  const out = (name: string | null | undefined): boolean => !!name && !asked.has(name) && (marks.gone.has(name) || marks.quiet.has(name));
  const counts = OF_PEOPLE.test(question) ? null : (entry: Entry) => entry.kind === 'messages' && messagesWith(entry.text).some(([name]) => !asked.has(name) && notUnasked(marks, name));
  return (entry) => {
    if (counts?.(entry)) return true;
    const told = toldOf(entry);
    return !!hide?.(entry) || out(told?.by) || (!told?.group && out(told?.to));
  };
}

/** Two people can write the same word on one day, "Right?": the answer is told from the one it names, and that one isn't left out. */
function ofAnother(say: string, line: Entry, out: (entry: Entry) => boolean, life: LeadLife, marks: Marks): boolean {
  const its = toldOf(line);
  if (!its) return false;
  const same = life.found.filter((entry) => {
    const told = entry !== line && entry.day === line.day ? toldOf(entry) : null;
    return !!told && ((!!its.words && told.words === its.words) || (!!its.mine && told.mine === its.mine)) && !out(entry);
  });
  if (!same.length) return false;
  const named = people(say.split(/[“«]/u)[0], life, marks);
  const whose = (entry: Entry) => toldOf(entry)?.by ?? toldOf(entry)?.to ?? '';
  return !named.has(whose(line)) && same.some((entry) => named.has(whose(entry)));
}

/** The reply without them: another line has to be found where theirs was told, and none of theirs is shown beside an answer. */
export function unasked(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply {
  if (reply.kind !== 'answer' && reply.kind !== 'unknown') return reply;
  const out = leftOut(question, life, marks);
  if (!out) return reply;
  const rest = reply.rest.some(out) ? reply.rest.filter((entry) => !out(entry)) : reply.rest;
  if (reply.kind === 'unknown') return rest === reply.rest ? reply : { ...reply, rest };
  if (reply.from !== 'chats') return rest === reply.rest ? reply : { ...reply, rest };
  const line = lineOf(reply, life) ?? reply.lines[0];
  const lines = reply.lines.some(out) ? reply.lines.filter((entry) => !out(entry)) : reply.lines;
  if (line && out(line) && !ofAnother(reply.say, line, out, life, marks)) return { kind: 'unknown', why: ru.isCyrillic(question) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: [...lines, ...rest].slice(0, 4) };
  return lines === reply.lines && rest === reply.rest ? reply : { ...reply, lines, rest };
}
