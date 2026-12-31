// A person named in the question. "When did I work with Felicia" was answered with three lines that share the word "work" and name nobody: worse
// than nothing, for they look as if she stood behind them. So where a question names somebody, only lines that hold them may stand under "I'm
// not sure": their name in either alphabet and any case (onename.ts), a pet name, or a message between us. With none, nothing stands there.
//
// When and how long we worked together is seldom said in one line. Then the closest are the first and the last of my lines that have them
// beside work; and asked about their troubles, the ones that have them beside a trouble go first. Nothing here is told as an answer.
//
// It stands on both sides of the guards, like bestthree.ts: withTheirs brings the lines, the guards take out what isn't shown, namingThem picks.
//
// In English and Russian. Phone-only.

import { placeAsked } from './again.ts';
import { everyday } from './allnames.ts';
import { linesWith, words as stemsOf, wordsIn, type Entry, type Marks } from './ask.ts';
import { asWords, isNamed, lineSaid } from './closest.ts';
import { kinOf } from './kin.ts';
import { OWN, type LeadLife, type Reply } from './lead.ts';
import { asksHard } from './hard.ts';
import { linesOf, lookedFor } from './lookedfor.ts';
import { ASKING, COUNTED, keptOut, nearest } from './nearest.ts';
import { firstOf } from './names.ts';
import { onlySaysNo } from './nearsaid.ts';
import { isItself, isKnownName, oneName, spelledIn } from './onename.ts';
import { alsoCalled } from './people.ts';
import { low, namesThem, whosIn, type Who } from './relatives.ts';
import { toldOf } from './told.ts';
import { dayIn } from './whowhat.ts';
import * as ru from './words.ts';

/** How many are shown, as in bestthree.ts, and how many from each end the guards may take from. */
const MOST = 3;
const SPARE = 6;
/** How near to the first of them the others have to come. */
const NEAR = 0.6;

// ---------- who is named ----------

type Named = { /** as it was typed */ said: string; who: Who | null; /** what else my lines may call them */ also: string[]; /** whether I have a chat with them */ chat: boolean; /** 1 when my lines have the name by tradition only: "George" and «Георгий» */ least: 1 | 2 };
const A_TIME_NAME = /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december|(?:mon|tues|wednes|thurs|fri|satur|sun)day|christmas|easter|i)$/iu;
/** Before a word, what makes it somebody: "with Felicia", «у Фелиции». Of a word in small letters only "with" does. */
const BEFORE = /^(?:with|did|does|has|had|was|is|meet|met|know|love|loved|miss|missed|call|called|marry|married|date|dated|hate|trust|tell|told|ask|asked|thank|с|со|у|к|ко|от|кто|кого)$/iu;
const WITH = /^(?:with|с|со)$/iu;

let kept: { question: string; found: Entry[]; people: LeadLife['people']; marks: Marks; named: Named[] }[] = [];
/** Whom a question names by name. A family word is no name here, nor a town, a month, or a word of every day in small letters. */
function namedIn(question: string, life: LeadLife, marks: Marks): Named[] {
  const had = kept.find((one) => one.question === question && one.found === life.found && one.people === life.people && one.marks === marks);
  if (had) return had.named;
  const whos = whosIn(asWords(question).split(' '), life, marks).filter((who) => isNamed(who) && !who.kin && !who.of);
  const { stems: places } = placeAsked(question);
  const typed = question.match(/\p{L}[\p{L}\p{M}'’-]*/gu) ?? [];
  const named = typed.flatMap((one, i): Named[] => {
    const said = one.replace(/['’]s?$/u, '');
    const capital = /^\p{Lu}/u.test(said);
    const word = low(said);
    if (said.length < 2 || A_TIME_NAME.test(word) || kinOf(said) !== null || ru.SMALL.has(word)) return [];
    if ((!capital || i === 0) && (everyday(word) || ru.isReal(word))) return [];
    const before = typed[i - 1] ?? '';
    // «с Бруно» isn't Brunei, whose stem it has
    if (!(capital && WITH.test(before)) && stemsOf(said).some((stem) => places.has(stem))) return [];
    const who = whos.find((his) => his.said.replace(/'s$/u, '') === word) ?? null;
    if (!(who?.name || isKnownName(said) || (capital && (BEFORE.test(before) || /['’]s$/u.test(one))) || (!capital && WITH.test(before) && (spelledIn(life.found, said).stems.size > 0 || !linesHave(said, life.found))) || writesWithMe(said, life))) return [];
    if (!capital && !who?.name && isAThing(word, life.found)) return [];
    const also = who?.name ? [firstOf(who.name), ...alsoCalled(life.mine, who.name)] : [];
    return [{ said, who, also, chat: !!who?.name || writesWithMe(said, life), least: spelledIn(life.found, said).least }];
  });
  kept = [{ question, found: life.found, people: life.people, marks, named }, ...kept].slice(0, 4);
  return named;
}

/** Whether my lines have a word at all: "with bruno" of a Bruno they never name is about somebody all the same. */
const linesHave = (word: string, found: Entry[]): boolean => [false, true].some((chats) => linesWith(found, stemsOf(word), chats).length > 0);
/** Whether a word typed in small letters is one that my lines write so too, inside a sentence: «косы», though somebody's name may have that case. */
function isAThing(word: string, found: Entry[]): boolean {
  const [stem] = stemsOf(word);
  if (!stem) return true;
  let [small, capital] = [0, 0];
  for (const chats of [false, true]) for (const { text } of linesWith(found, [stem], chats).slice(-60)) for (const [, its] of text.matchAll(/(?<=[\p{L}\d,] )(\p{L}{2,})/gu)) if (stemsOf(its)[0] === stem) { if (/^\p{Lu}/u.test(its)) capital += 1; else small += 1; }
  return small > 3 && capital * 2 < small;
}
const WRITERS = new WeakMap<LeadLife['people'], { firsts: string[]; by: Map<string, boolean> }>();
/** Whether somebody of my chats is called so in either alphabet: a name typed in small letters. */
function writesWithMe(word: string, life: LeadLife): boolean {
  let its = WRITERS.get(life.people);
  if (!its) WRITERS.set(life.people, (its = { firsts: [...new Set(life.people.filter(({ group }) => !group).map(({ name }) => firstOf(name)).filter((name) => /^\p{Lu}\p{L}+$/u.test(name) && kinOf(name) === null))], by: new Map() }));
  let is = its.by.get(low(word));
  if (is === undefined) its.by.set(low(word), (is = word.length > 2 && its.firsts.some((name) => oneName(word, name) === 2)));
  return is;
}

/** Whether one word is them. In small letters, as people type to each other, only the name itself, and where it means nothing else. At the beginning
 * of a sentence (`first`) every word has a capital, and a word of every day is no short name there: «Поля засеяли» isn't about Polina. */
function isThem({ said, who, also, least }: Named, word: string, first = false): boolean {
  const small = word.toLowerCase();
  if (ru.SMALL.has(small)) return false;
  const capital = /^\p{Lu}/u.test(word);
  const near = oneName(said, word) >= least || also.some((one) => oneName(one, word) === 2);
  if (capital && !first) return near || (!!who && namesThem(who, word));
  if (!near) return false;
  const thing = everyday(ru.fold(word)) || ru.isReal(small);
  if (capital && !thing) return true;
  return (capital || (!thing && (!!who || isKnownName(said)))) && [said, ...also].some((one) => isItself(one, word));
}
/** Whether a name of a chat is theirs. */
const isTheirs = (one: Named, name: string | null | undefined): boolean => !!name && (name === one.who?.name || (!one.who?.name && isThem(one, firstOf(name))));
/** Whether the message is between us. */
const between = (entry: Entry, one: Named): boolean => { const told = toldOf(entry); return !!told && (isTheirs(one, told.by) || (!told.group && isTheirs(one, told.to))); };
type Word = { word: string; from: number; until: number; first: boolean };
const wordsOf = (text: string): Word[] => [...text.matchAll(/\p{L}[\p{L}\p{M}]+/gu)].map(({ 0: word, index }) => ({ word, from: index, until: index + word.length, first: !/[\p{L}\d,)][ ’'"-]*$/u.test(text.slice(Math.max(0, index - 4), index)) }));
const names = (text: string, one: Named): boolean => wordsOf(text).some(({ word, first }) => isThem(one, word, first));
const holds = (entry: Entry, one: Named): boolean => between(entry, one) || names(entry.text, one);

/** Of some lines, those that hold somebody the question names; all of them where it names nobody. */
export function onlyNaming(question: string, lines: Entry[], life: LeadLife, marks: Marks): Entry[] {
  const named = lines.length ? namedIn(question, life, marks) : [];
  return named.length ? lines.filter((entry) => named.some((one) => holds(entry, one))) : lines;
}

// ---------- beside what ----------

type Topic = { /** whether a word of the index speaks of it */ is: RegExp; /** the first and the last of them are the closest, or the ones nearest to it */ span: boolean };
const WORK: Topic = {
  is: /^(?:работ|проработ(?!к)|поработ|коллег|сотрудни|проект|задач|офис|начальни|зарплат|увол|дедлайн|совещан|созвон|клиент|стажир|work|cowork|colleagu|project|offic|task|deadlin|boss|job|shift|meeting|salar|hired|client|intern)/u,
  span: true,
};
const TROUBLE: Topic = {
  is: /^(?:проблем|бед[аыеу]?$|трудн|сложност|тяжел|тяжк|плох|хуже|поссор|ссор|конфликт|сканд|долг|болезн|болеет|бол[ие]л|завис|страда|муча|мучи|кризис|груст|депресс|тревог|боит|боял|problem|troubl|struggl|issu|difficult|hard$|worr|debt|fight|fought|quarrel|sick|ill$|crisis|sad$|depress|anxi|afraid|suffer)/u,
  span: false,
};
const WHEN = /(?<!\p{L})(?:when|how long|how many (?:years|months|weeks)|what years?|which years?|since when|until when|когда|сколько|как долго|как давно|с каких пор|в каком году|в какие годы|в каких годах|с какого|до какого)(?!\p{L})/u;
const WORKED = /(?<!\p{L})(?:work(?:ed|ing)?|colleagues?|co-?workers?|работал\p{L}?|проработал\p{L}?|работаю|работаем|работали|проработали|сотрудничал\p{L}?|коллег\p{L}*)(?!\p{L})/u;
const TOGETHER = /(?<!\p{L})(?:with|together|colleagues?|co-?workers?|со?|вместе|коллег\p{L}*)(?!\p{L})/u;
const TROUBLED = /(?<!\p{L})(?:problems?|troubles?|struggles?|issues?|difficult(?:y|ies)|проблем\p{L}*|трудност\p{L}*|сложност\p{L}*|беда|беды)(?!\p{L})/u;
function topicOf(question: string): Topic | null {
  const q = low(question);
  if (WHEN.test(q) && WORKED.test(q) && TOGETHER.test(q)) return WORK;
  return TROUBLED.test(q) ? TROUBLE : null;
}

const TOPICS = new WeakMap<Entry[], Map<Topic, Set<Entry>>>();
/** The lines that speak of it, by the index: once for a life. */
function linesOn(topic: Topic, found: Entry[]): Set<Entry> {
  let had = TOPICS.get(found);
  if (!had) TOPICS.set(found, (had = new Map()));
  let its = had.get(topic);
  if (!its) had.set(topic, (its = new Set([false, true].flatMap((chats) => linesWith(found, [...wordsIn(found, chats)].filter((word) => topic.is.test(word)), chats)))));
  return its;
}
/** How many words may stand between them and the topic: what is dictated has no sentences. */
const BESIDE = 12;
/** How near to the topic a line has them: 2 in one sentence, 1 in the next one, 0 further off. */
function beside({ text }: Entry, one: Named, topic: Topic): 0 | 1 | 2 {
  const words = wordsOf(text);
  let best: 0 | 1 = 0;
  for (const [i, { word, first, from, until }] of words.entries()) {
    if (!isThem(one, word, first)) continue;
    for (const other of words.slice(Math.max(0, i - BESIDE), i + BESIDE + 1)) {
      if (other.from === from || !stemsOf(other.word).some((stem) => topic.is.test(stem))) continue;
      if (!/[.!?…]\s|\n/u.test(text.slice(Math.min(until, other.until), Math.max(from, other.from)))) return 2;
      best = 1;
    }
  }
  return best;
}
const WE = /(?<!\p{L})(?:we|us|our|together|мы|нас|нам|наш(?![её]?л)\p{L}*|вместе)(?!\p{L})/iu;
/** My lines that have somebody of the question beside the topic, in the order of days. */
function linesBeside(named: Named[], topic: Topic, life: LeadLife, hidden: (entry: Entry) => boolean): { entry: Entry; near: number }[] {
  const on = linesOn(topic, life.found);
  const fine = (entry: Entry): boolean => entry.day <= life.today && !COUNTED.has(entry.kind) && entry.kind !== 'searches' && entry.kind !== 'trip' && !hidden(entry);
  const out = new Map<Entry, number>();
  for (const one of named) {
    const stems = new Set([one.said, ...one.also].flatMap((name) => [...spelledIn(life.found, name).stems]));
    for (const chats of [false, true]) for (const entry of linesWith(life.found, stems, chats)) {
      const near = on.has(entry) ? beside(entry, one, topic) : 0;
      if (near > (out.get(entry) ?? 0) && fine(entry)) out.set(entry, near);
    }
  }
  // nobody's name stands in a chat between two: there "we" and the work are theirs and mine
  if (!out.size) for (const entry of on) if (entry.kind === 'chat' && WE.test(entry.text) && fine(entry) && named.some((one) => between(entry, one))) out.set(entry, 1);
  // the first and the last are only as good as what they say
  if (topic.span && [...out.values()].includes(2)) for (const [entry, near] of out) if (near < 2) out.delete(entry);
  return [...out].map(([entry, near]) => ({ entry, near })).sort((a, b) => (a.entry.day < b.entry.day ? -1 : a.entry.day > b.entry.day ? 1 : 0));
}

// ---------- the two halves ----------

/** What says when it began, when it ended or how long it was: a line that has this beside them may be told. */
const SAYS_WHEN = /(?<!\p{L})(?:first (?:day|week|shift)|start(?:ed|ing)?|began|begin|joined|hired|last (?:day|week|shift)|left|quit|(?:for|after) (?:\S+ ){1,2}(?:years?|months?|weeks?)|since|until|перв\p{L}+ (?:рабоч\p{L}+ )?(?:день|дня|неделя|смена)|нач(?:ал|ин|н)\p{L}*|устро\p{L}+|последн\p{L}+ (?:рабоч\p{L}+ )?(?:день|неделя|смена)|уш(?:ла|[её]л|ли)|увол\p{L}+|переш(?:ла|[её]л)|\p{L}+ (?:год|года|лет|месяц\p{L}*)(?= (?:вместе|работ|прораб))|с (?:19|20)\d\d)(?!\p{L})/iu;
const FROM_A_LINE = new Set(['chats', 'note', 'mine', 'post', 'diary', 'calendar']);
/** An answer to "when did I work with her" that quotes one line of many, and the line doesn't say when it was. */
function onlyOneOfMany(reply: Reply, named: Named[], lines: Entry[], life: LeadLife): boolean {
  if (reply.kind !== 'answer' || !FROM_A_LINE.has(reply.from)) return false;
  const day = reply.day ?? dayIn(reply.say);
  // of a long line a part from its middle is told
  const part = /(?:[«“]|: )…?([^«“]{12,40})/u.exec(reply.say)?.[1];
  const its = day ? lineSaid(reply.say, day, life.found) ?? life.found.find((entry) => entry.day === day && !!part && entry.text.includes(part)) : undefined;
  if (!its) return false;
  if (!named.some((one) => between(its, one) || holds({ ...its, text: reply.say }, one))) return true;
  const parts = its.text.split(/(?<=[.!?…])\s+|\n+/u);
  const says = parts.some((part, i) => SAYS_WHEN.test(part) && named.some((one) => between(its, one) || holds({ ...its, text: parts.slice(Math.max(0, i - 1), i + 2).join(' ') }, one)));
  return !says && lines.some((line) => line !== its);
}

/** The person a question about us two leaves out: «сколько мы проработали вместе», asked right after "when did I work with Felicia". */
const whom = (question: string, before: string | undefined, life: LeadLife, marks: Marks): Named[] => {
  const named = namedIn(question, life, marks);
  return named.length || !before || topicOf(question) !== WORK ? named : namedIn(before, life, marks);
};
/** Whether what stands there is only close: the reasons that say more, a plan and "Is this it?" keep their lines. */
const isOpen = (reply: Reply): reply is Extract<Reply, { kind: 'unknown' }> => reply.kind === 'unknown' && !reply.maybe && !reply.everyday && reply.plan === undefined && onlySaysNo(reply.why);

/** The lines that name them and have most of what else is asked, the best first. The search doesn't know a name in its other spelling, and puts the
 * lines that share a word before it. */
function theirNearest(question: string, named: Named[], life: LeadLife, marks: Marks, hidden: (entry: Entry) => boolean): Entry[] {
  const { parts } = lookedFor(asWords(question), life, marks, question);
  const names = new Set(named.flatMap(({ said }) => stemsOf(said)));
  const asked = parts.filter(({ stem, worth }) => !names.has(stem) && !ASKING.has(stem) && worth >= 0.5);
  const at = asked.map((part) => { const lines = linesOf(part, life.found); return { lines, weight: Math.log(1 + life.found.length / (lines.size || 1)) }; });
  const stems = new Set(named.flatMap(({ said, also }) => [said, ...also]).flatMap((name) => [...spelledIn(life.found, name).stems]));
  const some = new Map<Entry, number>();
  const theirs = [false, true].flatMap((chats) => linesWith(life.found, stems, chats)).filter(({ day, kind }) => day <= life.today && !COUNTED.has(kind) && kind !== 'searches');
  for (const entry of theirs) { const score = at.reduce((sum, { lines, weight }) => sum + (lines.get(entry) ?? 0) * weight, 0); if (score) some.set(entry, score); }
  // three lines that name them and nothing else asked: that is all my lines say of them
  if (!some.size && theirs.length <= SPARE) { const all = theirs.filter((entry) => !hidden(entry) && named.some((one) => holds(entry, one))); if (all.length <= MOST) return all.reverse(); }
  // what they and I wrote to each other holds them without their name: that much the search knows
  for (const { entry, score, has } of nearest(question, life, marks, 80)) if (!some.has(entry) && has.some((how) => how >= 0.5)) some.set(entry, score / 2);
  const best = [...some].sort((a, b) => b[1] - a[1] || (a[0].day < b[0].day ? 1 : -1));
  const out: Entry[] = [];
  for (const [entry, score] of best) {
    if (out.length === SPARE || (out.length && score < (some.get(out[0]) as number) * NEAR)) break;
    if (!hidden(entry) && named.some((one) => holds(entry, one))) out.push(entry);
  }
  return out;
}

/** What the first half brought, for the second. */
let brought: { question: string; found: Entry[]; lines: Entry[] } | null = null;
/** The lines that have them beside what is asked, for the guards to read with the others. */
export function withTheirs(question: string, reply: Reply, life: LeadLife, marks: Marks, before?: string): Reply {
  const topic = topicOf(question);
  // of a loss the rules know what to show and when to be silent (bestthree.ts): "the grave by the birch" names nobody
  if (asksHard(question) || !(isOpen(reply) || (topic?.span && reply.kind === 'answer'))) return reply;
  const named = whom(question, before, life, marks);
  if (!named.length) return reply;
  const hidden = keptOut(question, life, marks, new Set(named.map(({ who }) => who?.name)));
  const also = reply.kind === 'unknown' ? theirNearest(question, named, life, marks, hidden) : [];
  brought = { question, found: life.found, lines: also };
  if (!topic) return also.length && reply.kind === 'unknown' ? { ...reply, rest: [...new Set([...reply.rest, ...also])] } : reply;
  const all = linesBeside(named, topic, life, hidden);
  const lines = all.map(({ entry }) => entry);
  const some = topic.span ? [...lines.slice(0, SPARE), ...lines.slice(-SPARE)] : bestOf(all).slice(0, SPARE * 2);
  if (reply.kind === 'answer') {
    if (!onlyOneOfMany(reply, named, lines, life)) return reply;
    return { kind: 'unknown', why: ru.isCyrillic(question) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: [...new Set(some)] };
  }
  return reply.kind === 'unknown' && some.length + also.length ? { ...reply, rest: [...new Set([...reply.rest, ...some, ...also])] } : reply;
}
/** Those in one sentence with it first, my own words before a chat's, the newest first. */
const bestOf = (all: { entry: Entry; near: number }[]): Entry[] => {
  const worth = ({ entry, near }: { entry: Entry; near: number }): number => near * 2 + (OWN.has(entry.kind) ? 1 : 0);
  return [...all].reverse().sort((a, b) => worth(b) - worth(a)).map(({ entry }) => entry);
};

/** What may stand under the question of what the guards left (`left`), where it names somebody. */
export function namingThem(question: string, reply: Reply, left: Reply, life: LeadLife, marks: Marks, before?: string): Reply {
  if (!isOpen(reply) || left.kind !== 'unknown' || asksHard(question)) return reply;
  const named = whom(question, before, life, marks);
  if (!named.length) return reply;
  const held = (entry: Entry): boolean => named.some((one) => holds(entry, one));
  const topic = topicOf(question);
  const beside_ = topic && left.rest.length ? linesBeside(named, topic, life, () => false).filter(({ entry }) => left.rest.includes(entry)) : [];
  if (topic?.span && beside_.length) return { ...reply, rest: [...new Set([beside_[0].entry, beside_[beside_.length - 1].entry])] };
  const rest = [...new Set([...bestOf(beside_), ...reply.rest.filter(held)])].slice(0, MOST);
  // the best three may all have been about something else: then the ones brought for this, where the guards left them
  if (!rest.length && brought?.question === question && brought.found === life.found) {
    // of somebody I write with the best three knew the lines, and found none that comes close
    if (reply.rest.length > 0 || !named.some(({ chat }) => chat)) rest.push(...brought.lines.filter((entry) => left.rest.includes(entry)).slice(0, MOST));
  }
  return rest.length === reply.rest.length && rest.every((entry, i) => entry === reply.rest[i]) ? reply : { ...reply, rest };
}

/** The part of a long line that has them, for the page shows a few rows of each: from the sentence that names them, or the one before when that
 * speaks of what is asked. Null when the part that was chosen has them already, or the line is only a message between us. */
export function partWith(question: string, whole: string, part: string, most: number, life: LeadLife, marks: Marks): string | null {
  const named = namedIn(question, life, marks);
  const has = (text: string): boolean => named.some((one) => names(text, one));
  if (!named.length || has(part) || !has(whole)) return null;
  const topic = topicOf(question);
  const parts = whole.trim().split(/(?<=[.!?…])\s+|\n+/u);
  const speaks = (one: string | undefined): boolean => !!one && !!topic && stemsOf(one).some((stem) => topic.is.test(stem));
  const at = parts.map((_, i) => i).filter((i) => has(parts[i]));
  const best = at.find((i) => speaks(parts[i])) ?? at.find((i) => speaks(parts[i - 1])) ?? at[0];
  const from = !speaks(parts[best]) && speaks(parts[best - 1]) && parts[best - 1].split(/\s+/u).length < most / 2 ? best - 1 : best;
  const words = parts.slice(from).join(' ').split(/\s+/u);
  // a sentence of forty words may name them at its end
  const first = Math.max(0, words.findIndex(has) - most + 6);
  const until = Math.min(words.length, first + most);
  return `${from > 0 || first > 0 ? '…' : ''}${words.slice(first, until).join(' ')}${until < words.length ? '…' : ''}`;
}
