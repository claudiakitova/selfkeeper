// "What did Mom say when I got the job?" was answered with the last thing Mom wrote. It asks for her words right after I told her. And
// "where is my birth certificate" was answered with my own question from years ago, without what came back.
//
// So here the lines of one chat are read one after the other: the line of mine that has all of what happened in it, and the next words that
// came from the other side within two days. In English and Russian. Phone-only.

import { careHidden, type Entry, type Marks } from './ask.ts';
import { contentOf, linesLike, strongIn } from './closest.ts';
import { addDays, when } from './dates.ts';
import { toldIn } from './kinlines.ts';
import { clip, OWN, type LeadLife, type Reply } from './lead.ts';
import { whosIn } from './relatives.ts';
import { plainly } from './whowhat.ts';
import * as ru from './words.ts';

const ASKED = /^(?:(?:and|so) )?(?:what (?:did|was) (?<who>.+?) (?:say|write|write back|text|text back|tell me|answer|reply|reaction|respond)(?: to me| back)?(?: about it)?|how did (?<who2>.+?) (?:react|respond|take it|answer|reply)) (?:when|after|to the news that) (?<what>(?:(?:\p{L}+ )?\p{L}+ and )?(?:i|we|me|my|our) .+)$/u;
const ASKED_RU = /^(?:а |и )?(?:что (?:мне )?(?:(?:сказал|ответил|написал)\p{L}* (?:мне )?(?<who>.+?)|(?<who2>.+?) (?:мне )?(?:сказал|ответил|написал)\p{L}*)|как (?:(?:от)?реагировал\p{L}* (?<who3>.+?)|(?<who4>.+?) (?:от)?реагировал\p{L}*)) (?:когда|после того как) (?<what>.+)$/u;
const QUESTION = /\?\s*$|^(?:\p{L}+ )?(?:where|when|what|whats|who|why|how|which|did|do|does|is|are|can|could|have|has|где|когда|что|кто|как|какой|какая|какое|сколько|куда|почему|есть ли|можно)(?!\p{L})/iu;
const AFTER = 3; // days: the news gets around
const SOON = 2; // days: what comes later answers something else

type Said = { entry: Entry; theirs: string; mine: string; place: number };
/** The chat with one person, line by line, as it went. A line of mine no answer goes with began the talk of its day, so it stands first there. */
function chatWith(name: string, life: LeadLife): Said[] {
  const out: Said[] = [];
  for (const entry of life.found) {
    if (entry.kind !== 'chat' || entry.day.length !== 10 || entry.day > life.today) continue;
    const told = toldIn(entry.text);
    if (!told || told.group || (told.by !== name && told.to !== name)) continue;
    out.push({ entry, theirs: told.words, mine: told.mine, place: told.words && told.mine ? 1 : told.mine ? 0 : 2 });
  }
  return out.sort((a, b) => (a.entry.day < b.entry.day ? -1 : a.entry.day > b.entry.day ? 1 : a.place - b.place));
}
/** What came back after a line of mine. */
function next(chat: Said[], at: number): Said | null {
  const until = addDays(chat[at].entry.day, SOON);
  for (let i = at + 1; i < chat.length && chat[i].entry.day <= until; i++) if (chat[i].theirs.trim()) return chat[i];
  return null;
}
/** Whether it surely came after: what I answered and what stayed alone are kept apart, and on one day nothing says which was first. */
const surely = (mine: Said, back: Said) => back.entry.day > mine.entry.day || (mine.place === 1) === (back.place === 1);
const backSaid = (name: string, mine: Said, back: Said, russian: boolean) => {
  const words = quoted(back.theirs, russian);
  if (russian) return `${name}${surely(mine, back) ? '' : ', в тот же день'}: ${words}`;
  return `${name} ${surely(mine, back) ? 'answered' : 'wrote that day'}: ${words}`;
};
const quoted = (text: string, russian: boolean) => (russian ? `«${clip(text, 18).replace(/[.]+$/u, '')}»` : `“${clip(text, 18)}”`);

/** Told to somebody else, or only written down: what this person wrote in those days is a line nearby, and no answer. */
function around(content: string[], chat: Said[], life: LeadLife, russian: boolean, hide: ReturnType<typeof careHidden>): Reply | null {
  let day = '';
  for (const entry of linesLike(content[0], life.found)) {
    if (entry.day.length !== 10 || entry.day > life.today || (day && entry.day >= day) || hide?.(entry)) continue;
    const text = OWN.has(entry.kind) ? entry.text : entry.kind === 'chat' ? (toldIn(entry.text)?.mine ?? '') : '';
    if (text && !QUESTION.test(text) && strongIn(content, text) === content.length) day = entry.day;
  }
  if (!day) return null;
  const until = addDays(day, AFTER);
  const rest = chat.filter(({ entry, theirs }) => theirs.trim() && entry.day >= day && entry.day <= until && !hide?.(entry)).slice(0, 3).map(({ entry }) => entry);
  return rest.length ? { kind: 'unknown', why: russian ? 'Прямо об этом здесь не сказано. Вот сообщения тех дней.' : 'Nothing here says so outright. These are the messages of those days.', rest, sure: true } : null;
}

export function reactedTo(question: string, life: LeadLife, marks: Marks): Reply | null {
  const russian = ru.isCyrillic(question);
  const q = plainly(question);
  const groups = (russian ? ASKED_RU : ASKED).exec(q)?.groups;
  const [typed, what] = [groups?.who ?? groups?.who2 ?? groups?.who3 ?? groups?.who4, groups?.what];
  if (!typed || !what) return null;
  const whos = whosIn(typed.split(' '), life, marks).filter(({ me }) => !me);
  // "Grandma Ruth": one person by two words
  const named = [...new Set(whos.map(({ name: one }) => one).filter((one): one is string => !!one))];
  const written = life.people.find((one) => one.name.toLowerCase() === typed)?.name; // the name of the chat, as it stands there
  const name = written ?? (named.length === 1 ? named[0] : undefined);
  if (!name || marks.quiet.has(name)) return null;
  const content = contentOf(what);
  if (!content.length) return null;
  const hide = careHidden(marks, question, life.today);
  const chat = chatWith(name, life);
  const small = new Set(what.split(' ').filter((word) => word.length > 2));
  let best: { at: number; score: number } | null = null;
  chat.forEach(({ entry, mine }, at) => {
    if (!mine || hide?.(entry) || strongIn(content, mine) < content.length) return;
    const score = [...new Set(plainly(mine).split(' '))].filter((word) => small.has(word)).length - (/\?\s*$/u.test(mine) ? 2 : 0);
    if (!best || score > best.score) best = { at, score }; // the first time I told it, of equals
  });
  const { at } = (best ?? { at: -1 }) as { at: number };
  const back = at < 0 ? null : next(chat, at);
  if (!back) return around(content, chat, life, russian, hide);
  const told = chat[at];
  const day = russian ? ru.date(when(told.entry.day)) : when(told.entry.day);
  const say = russian ? `${day}, мои слова: ${quoted(told.mine, true)}. ${backSaid(name, told, back, true)}` : `On ${day} I wrote to ${name}: ${quoted(told.mine, false)} ${backSaid(name, told, back, false)}`;
  return { kind: 'answer', say, from: 'chats', lines: chat.slice(at + 1, at + 4).filter((one) => one !== back).map(({ entry }) => entry), rest: [], sure: true, day: told.entry.day };
}

/** Asked for my own words to somebody: then my question is what is looked for. */
const MY_WORDS = /(?<!\p{L})(?:ask(?:ed|ing)?|wr[oi]te|writing|written|said|say|tell|told|text(?:ed)?|messages?|спрашива\p{L}+|спрос\p{L}+|вопрос\p{L}*|писал\p{L}*|написал\p{L}*|сказал\p{L}*|говорил\p{L}*|сообщени\p{L}+)(?!\p{L})/iu;
/** A question about them: "how was the date", "are you home". */
const ABOUT_THEM = /^(?:\p{L}+ )?(?:did|do|are|have|were|will|can|could|would|should|is|was|r) (?:you|u|your|ur|ya|she|he|they)(?!\p{L})|^(?:\p{L}+ )?how (?:was|is|did|are) (?!my|our|i |we )|^(?:\p{L}+ )?(?:ты|тебе|тебя|твой|твоя|твоё|твое|твои|вы|вас|вам|ваш\p{L}*|она|он|они)(?!\p{L})|^(?:\p{L}+ )?как (?:прош\p{L}+|там|дела)/iu;
/** My own question is no answer: what came back is said with it, and with nothing back, or when it was about them, it is only a line nearby. */
export function withTheirAnswer(asked: string, reply: Reply, life: LeadLife, russian: boolean): Reply {
  if (reply.kind !== 'answer' || reply.from !== 'chats' || MY_WORDS.test(asked) || !reply.say.includes(russian ? 'мои слова' : 'I wrote to ')) return reply;
  const its = life.found.find((entry) => {
    if (entry.kind !== 'chat') return false;
    const told = toldIn(entry.text);
    return !!told?.to && !told.group && !told.words && QUESTION.test(told.mine) && reply.say.includes(when(entry.day).split(',')[0]) && reply.say.includes(clip(told.mine, 10).replace(/[.…]+$/u, ''));
  });
  const told = its && toldIn(its.text);
  if (!its || !told?.to) return reply;
  const chat = chatWith(told.to, life);
  const mine = chat.find(({ entry }) => entry === its);
  const back = mine && !ABOUT_THEM.test(told.mine) ? next(chat, chat.indexOf(mine)) : null;
  if ((!mine || !back) && plainly(asked).split(' ').length < 3) return reply; // "ladder": a word to look for
  if (!mine || !back) return { kind: 'unknown', why: russian ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: [its, ...reply.lines.filter((entry) => entry !== its)].slice(0, 3), sure: true };
  return { ...reply, say: `${reply.say}${russian ? '. ' : ' '}${backSaid(told.to, mine, back, russian)}`, lines: reply.lines.filter((entry) => entry !== back.entry) };
}
