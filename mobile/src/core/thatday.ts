// "More from May 14, 2026" under an answer: what else my life has from the day of the line it quotes. The detail I'm after is often there: a
// note says "Adopted Pixel the cat", and the diary of the same day how the first hours went. It is closed until I tap it, and never holds what
// isn't brought up unasked: somebody I keep out, somebody who has passed away whom the question doesn't name, a time I handle with care, a
// password or a code, something hard under an answer that is not about it. No number is said, so none gives away what isn't there.
//
// Under a "why" the next messages of the same talk are shown at once: "sold it yesterday" is found, and the reason stands two messages later.
//
// Phone-only.

import { WHY, type Entry, type Marks } from './ask.ts';
import { matchedIn } from './askedwords.ts';
import { dayAfter } from './besides.ts';
import { asWords, whomIn } from './closest.ts';
import { isHard } from './hard.ts';
import { lineOf, wholeOf } from './holds.ts';
import type { LeadLife, Reply } from './lead.ts';
import { mineKey, type Mine } from './mine.ts';
import { wroteAt } from './minutes.ts';
import { around, keptOut, toldOf, withWhom } from './nearest.ts';
import { nearEnough } from './nearenough.ts';
import { maybeGoneKey } from './same.ts';
import { hasCode } from './secret.ts';
import { squash } from './text.ts';
import { mayMention, namesGone } from './thisday.ts';

/** Lines that count or list a month, or say how much we wrote: they tell nothing of a day. */
export const COUNTS: ReadonlySet<string> = new Set(['person', 'messages', 'photos', 'music', 'watched', 'steps', 'sleep', 'location history', 'time', 'mood', 'period', 'searches', 'AI chat', 'home']);

/** The lines of one day. They are kept in the order of their days, so the day is found without reading a long life. */
export function onDay(found: Entry[], day: string): Entry[] {
  let [from, to] = [0, found.length];
  while (from < to) { const at = (from + to) >> 1; if (found[at].day < day) from = at + 1; else to = at; }
  while (to < found.length && found[to].day === day) to++;
  return found.slice(from, to);
}

/** Whom I ask about may be named, though they have passed away: my marks without theirs, and theirs alone, or null when there are none. */
function askedApart(mine: Mine, names: string[]): { mine: Mine; theirs: Mine | null } {
  const keys = new Set(names.flatMap((name) => [mineKey.personGone(name), maybeGoneKey(name)]));
  if (!Object.keys(mine).some((key) => keys.has(key))) return { mine, theirs: null };
  const with_ = (theirs: boolean): Mine => Object.fromEntries(Object.entries(mine).filter(([key]) => keys.has(key) === theirs));
  return { mine: with_(false), theirs: with_(true) };
}

/** The most that is shown at once: a day can have hundreds of messages. The day's own page has them all. */
export const MOST = 6;
const WORDS = 4; // "On my way", "Sleep well" say nothing of a day

/** What isn't brought up unasked beside a line. */
function notUnasked(question: string, line: Entry, life: LeadLife, marks: Marks): (one: Entry) => boolean {
  const asked = whomIn(asWords(question).split(' '), life, marks).flatMap(({ name }) => name ?? []);
  const { mine, theirs } = askedApart(life.mine, asked);
  const hidden = keptOut(question, life, marks, new Set(asked));
  const maybe = (name: string | null | undefined): boolean => !!name && !!marks.maybe?.has(name) && !asked.includes(name);
  const aboutHard = isHard(question) || isHard(line.text);
  const ended = !!life.over?.(line.day, line.text);
  return (one) => {
    const told = toldOf(one);
    // the whole line, for a group is often named after somebody: "Hugo Lind in Vera's birthday surprise"
    return hidden(one) || maybe(told?.by) || maybe(told?.to) || hasCode(one.text) || !mayMention(mine, one.text, one.text) ||
      (!ended && !(theirs && namesGone(theirs, one.text)) && !!life.over?.(one.day, one.text)) || (!aboutHard && isHard(one.text)); // the slowest goes last
  };
}

/** What else is from the day of the line an answer quotes: what I wrote first, then the messages around it, then others with a word of the
 * question. */
export function alsoThatDay(question: string, line: Entry, life: LeadLife, marks: Marks): Entry[] {
  if (line.day.length !== 10 || line.timeless) return [];
  const out = notUnasked(question, line, life, marks);
  const day = onDay(life.found, line.day);
  const beside = line.kind === 'chat' ? around(line, life.found) : null;
  const talk = beside ? [...beside.before, ...beside.after].filter((one) => one.day === line.day) : [];
  const all: Entry[] = [];
  const seen = new Set([squash(line.text).toLowerCase()]);
  const add = (one: Entry): void => {
    const words = squash(one.text).toLowerCase();
    if (one === line || seen.has(words) || out(one)) return;
    seen.add(words);
    all.push(one);
  };
  const said = (one: Entry): string => { const told = toldOf(one); return told ? `${told.words} ${told.mine}`.trim() : one.text; };
  const tells = (one: Entry): boolean => said(one).split(/\s+/u).length >= WORDS;
  const full = (): boolean => all.length >= MOST; // what can't show isn't read: a day may have hundreds of messages
  for (const one of day) if (!full() && one.kind !== 'chat' && !one.timeless && !one.plan && !COUNTS.has(one.kind)) add(one);
  for (const one of talk) if (!full() && tells(one)) add(one);
  for (const one of day) if (!full() && one.kind === 'chat' && tells(one) && matchedIn(question, said(one), life, marks).some(({ same }) => same)) add(one);
  return all;
}

/** Asked for a reason. */
const FOR_WHAT = /(?<!\p{L})(?:за что|из[- ]за чего)(?!\p{L})/iu;
/** The most of a talk that follows a line. */
const GOES_ON = 3;

/** Under a "why": how the talk goes on after a message, that day or the next. It is only shown, and never told as the reason. */
export function goesOn(question: string, shown: Entry, life: LeadLife, marks: Marks): Entry[] {
  const line = wholeOf(shown);
  const whom = line.kind === 'chat' && line.day.length === 10 && (WHY.test(question) || FOR_WHAT.test(question)) ? withWhom(line) : null;
  if (!whom) return [];
  const ofIt = (day: string): Entry[] => onDay(life.found, day).filter((one) => one.kind === 'chat' && withWhom(one) === whom);
  const [that, next] = [ofIt(line.day), ofIt(dayAfter(line.day))];
  // my lines have the pairs of a day before the messages that stand alone, so the minute says what came after, where it is known
  const inOrder = (all: Entry[]): Entry[] => (all.every((one) => wroteAt(one) !== null) ? [...all].sort((a, b) => (wroteAt(a) as number) - (wroteAt(b) as number)) : all);
  const day = inOrder(that);
  const from = day.indexOf(line);
  if (from < 0) return [];
  const alone = (one: Entry): boolean => { const told = toldOf(one); return !(told?.words && told.mine); };
  const after = day.slice(from + 1);
  // no minute, and a message by itself: any pair of that day may have come after it
  if (day === that && alone(line)) after.unshift(...day.slice(0, from).filter((one) => !alone(one)));
  const out = notUnasked(question, line, life, marks);
  return [...after, ...inOrder(next)].filter((one) => !out(one)).slice(0, GOES_ON);
}

/** Lines that are shown, each with how its talk goes on under a "why", when the line itself is really about it: four messages of another talk are
 * worse than one. One that stands in the talk of another isn't shown twice. `not`: the
 * line I just said no to, which isn't shown as part of a talk either. */
export function withTalk(question: string, lines: Entry[], life?: LeadLife, marks?: Marks, not?: Entry): { line: Entry; on: Entry[] }[] {
  if (!life || !marks) return lines.map((line) => ({ line, on: [] }));
  const shown = new Set<Entry>(not ? [wholeOf(not)] : []);
  return lines.flatMap((line) => {
    if (shown.has(wholeOf(line))) return [];
    const after = goesOn(question, line, life, marks).filter((one) => !shown.has(one));
    const on = after.length && nearEnough(question, life, marks).talk(wholeOf(line)) ? after : [];
    for (const one of [wholeOf(line), ...on]) shown.add(one);
    return [{ line, on }];
  });
}

type Answered = Extract<Reply, { kind: 'answer' }>;
/** The answers that quote a line of mine or a message: a count under one of them says nothing of it. */
const QUOTES: ReadonlySet<Answered['from']> = new Set(['note', 'diary', 'post', 'mine', 'chats', 'calendar']);
/** A trip and a person have a page of their own, which only their line opens. */
const hasItsPage = (line: Entry): boolean => line.kind === 'trip' || line.kind === 'person' || line.kind === 'my words';

/** What stands under an answer: its lines without the one it quotes, for that was said already, and under a "why" first how that talk goes on;
 * what else is from that day; and the rest, behind "See everything". `line` is null when it quotes none, or one that has to stay: then nothing changes. */
export function underAnswer(question: string, reply: Answered, life?: LeadLife, marks?: Marks): { line: Entry | null; lines: Entry[]; that: Entry[]; rest: Entry[] } {
  const line = life && marks ? lineOf(reply, life) : undefined;
  if (!life || !marks || !line || hasItsPage(line)) return { line: null, lines: reply.lines, that: [], rest: reply.rest };
  const on = goesOn(question, line, life, marks).filter((one) => { const told = toldOf(one); return ![told?.words, told?.mine].some((words) => words && reply.say.includes(words)); });
  const that = alsoThatDay(question, line, life, marks).filter((one) => !on.includes(one));
  // a message stands there a second time as "their words"; a long line is cut in the answer, so it stays whole under it
  const saidAlready = (one: Entry): boolean => {
    if (one.day !== line.day || reply.say.includes('…')) return false;
    const words = /[“«](.+)[”»]/su.exec(one.text)?.[1];
    return one === line || (!!words && reply.say.includes(words));
  };
  const counts = QUOTES.has(reply.from) ? reply.lines.filter((one) => COUNTS.has(one.kind) && one !== line) : [];
  const gone = (one: Entry): boolean => saidAlready(one) || on.includes(one) || that.includes(one) || counts.includes(one);
  return { line, that, lines: [...on, ...reply.lines.filter((one) => !gone(one))], rest: [...counts, ...reply.rest.filter((one) => !gone(one))] };
}
