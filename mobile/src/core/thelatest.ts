// "When was my last flu shot?" had the oldest one for an answer: the search takes "last" out of a question, and among lines with the same
// words the first came first. When what is told is a line of mine and a later one has the same words of the question in it, the later one
// is told. A plan is none, and neither is what I only worry about.
//
// In English and Russian. Phone-only.

import { sameName, tellable, tidy } from './again.ts';
import { careHidden, linesWith, words, type Entry, type Marks } from './ask.ts';
import { everyTime } from './events.ts';
import { kinOf } from './kin.ts';
import { OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { NOT_DONE } from './mydoing.ts';
import { AHEAD } from './thread.ts';
import { ALSO } from './withthem.ts';
import * as ru from './words.ts';

const LATEST = /(?<!\p{L})(?:last|latest|(?:most )?recent(?:ly)?)(?!\p{L})(?! (?:year|month|week|weekend|night|summer|winter|spring|fall|autumn|christmas|day|name|words?|thing|message|text|january|february|march|april|may|june|july|august|september|october|november|december|(?:mon|tues|wednes|thurs|fri|satur|sun)day)(?!\p{L}))|(?<!\p{L})последн(?:ий|яя|ее|юю|ем|ей|его)(?!\p{L})(?! (?:год|месяц|недел|лет|день|дни|слов|сообщени))/iu;
const FIRST = /(?<!\p{L})(?:first|earliest|oldest|перв\p{L}+)(?!\p{L})/iu;
const SMALL = new Set(words('last latest recent recently time when what was is did do have had i my me the a an in at on to of for see saw go went get got since последний последняя последнее последнюю последнего раз когда что был была было я мой моя моё у меня мне в на к с'));

/** "Leo went to the dentist" is no visit of mine, unless Leo is asked about. */
export function ofAnother(text: string, life: LeadLife, names: string[]): boolean {
  const [start = ''] = text.split(/[^\p{L}]+/u);
  return !names.some((name) => sameName(start, name)) && (kinOf(start) !== null || life.people.some(({ name, group }) => !group && name.split(' ')[0].toLowerCase() === start.toLowerCase()));
}

export function theLatest(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply | null {
  // a rule that looked at the days itself has said it already
  if (reply.kind !== 'answer' || reply.sure || !['calendar', 'note', 'diary', 'post', 'mine', 'chats'].includes(reply.from)) return null;
  const q = tidy(question);
  if (!LATEST.test(q) || FIRST.test(q) || /^(?:who|whom|whose|кто|кому|кого|чей|чья)(?!\p{L})/u.test(q)) return null;
  const chats = reply.from === 'chats';
  // "What did Leo last write?" has its own answers
  const names = q.split(/[^\p{L}'-]+/u).filter((word) => word.length > 2 && (kinOf(word.replace(/'s$/u, '')) !== null || life.people.some(({ name, group }) => !group && sameName(name.split(' ')[0], word))));
  if (chats && names.length) return null;
  // what is told, and which of the question's words it has
  const said = (entry: Entry) => (entry.kind === 'chat' ? (/^Me to [^“”]*?: “(.*)”$/su.exec(entry.text) ?? /” Me: “(.*)”$/su.exec(entry.text))?.[1] ?? '' : entry.text);
  const mine = life.found.flatMap((entry) => (entry.kind === 'calendar' ? everyTime(entry) : [entry])).filter((entry) => entry.day.length === 10 && entry.day <= life.today && (OWN.has(entry.kind) || entry.kind === 'calendar' || (chats && entry.kind === 'chat' && said(entry) !== '')));
  const told = mine.find((entry) => said(entry).length > 2 && reply.say.includes(said(entry)) && (reply.say.includes(entry.day.slice(0, 4)) || reply.say.includes(entry.text)));
  // what somebody else once said of it, and I asked when I did it myself
  const theirs = !told && chats && /(?<!\p{L})(?:i|we|my|я|мы|мой|моя|мо[её])(?!\p{L})/u.test(q);
  if (!told && !theirs) return null;
  const has = told ? new Set(words(said(told))) : null;
  const its = [...new Set(words(question))].filter((stem) => !SMALL.has(stem) && (!has || has.has(stem)));
  if (!its.length) return null;
  const same = its.map((stem) => ALSO.find((group) => group.has(stem)) ?? new Set([stem]));
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  // by the index first: reading the words of every line anew takes a phone seconds
  const some = new Set([false, true].flatMap((of) => linesWith(life.found, same[0], of)).map(({ text }) => text));
  const all = mine.filter((entry) => { if (!some.has(entry.text)) return false; const now = new Set(words(said(entry))); return same.every((one) => [...one].some((stem) => now.has(stem))) && !NOT_DONE.test(said(entry)) && !AHEAD.test(said(entry)) && !/^(?:On my list|A wish|A worry)/u.test(entry.text) && !ofAnother(said(entry), life, names) && !hide?.(entry) && tellable(life, entry.text) && !life.over?.(entry.day, entry.text); }).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  if (!all.length || (told && all[0].day <= told.day)) return null;
  const [last, ...before] = all;
  return { ...reply, say: phrase(last, ru.isCyrillic(question)), from: last.kind === 'calendar' ? 'calendar' : last.kind === 'chat' ? 'chats' : reply.from === 'calendar' || chats ? 'mine' : reply.from, lines: before.slice(0, 3), rest: before.slice(3), sure: true };
}
