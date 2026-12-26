// "What did I ask the AI about bread?", "What did I write about the canoe first?", «Когда я впервые написала про каноэ?»: the titles
// of my AI chats, and the first or the last of my own lines with those words. The search gave the line that is closest or the newest,
// or one that isn't mine to begin with, as if it were the one asked for.
//
// A first line is said to be the first of my posts, notes and diary: what I wrote in chats has other questions (firstlast.ts).
// Hard words, a time I handle with care and someone who has died stay out, as everywhere.
//
// In English and Russian. Phone-only.

import { quote, tellable, tidy, wrote } from './again.ts';
import { careHidden, timesIn, words, type Entry, type Marks } from './ask.ts';
import { joined, monthTitle, when } from './dates.ts';
import { fromOf, type LeadLife, type Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { hard } from './searched.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^${text}$`, 'u');
type Groups = Partial<Record<'what' | 'end' | 'end2' | 'many' | 'yes' | 'which' | 'time', string>>;
const read = (some: RegExp[], q: string) => some.map((one) => one.exec(q)?.groups as Groups | undefined).find(Boolean);

const AI = '(?:(?:the |my |an |that )?(?:ai|chat ?gpt|gpt|claude|gemini|copilot|chat ?bot|bot)(?: bot| chat| app)?)';
const ASK = '(?:ask(?:ed)?|talk(?:ed)? (?:to|with)|chat(?:ted)? (?:to|with)|discuss(?:ed)? with|consult(?:ed)?)';
const END = '(?:first|last|at first|at last|for the (?:very )?first time|for the last time|the (?:very )?(?:first|last) time|originally|most recently|lately|recently|in the beginning)';
const TIME = '(?<time>(?:,? (?:in|on|during|from|last|this|the|past|early|late|year|month|week|spring|summer|autumn|fall|winter|yesterday|today|to|january|february|march|april|may|june|july|august|september|october|november|december|\\d{1,2}|(?:19|20)\\d\\d))*)';
const ASKED = [
  re(`(?:what|what all|what kind of (?:things|questions))(?: else)? (?:did|have|had) i (?:ever |usually )?(?:(?<end>first|last) )?${ASK} ${AI}(?: (?:about|for|regarding|on) (?<what>.+?))??(?: (?<end2>${END}))?${TIME}`),
  re(`(?:when did i|(?<yes>did i|have i)|(?<many>how (?:many times|often) (?:did|have) i)) (?:ever |already )?(?:(?<end>first|last) )?${ASK} ${AI} (?:about|for|regarding) (?<what>.+?)(?: (?<end2>${END}))?(?: ever| before| at all)?`),
  re(`(?:(?:show(?: me)?|list|find|what (?:are|were)) )?my (?:(?:last|latest|recent) )?(?:ai|chat ?gpt|gpt) (?:chats?|questions?|conversations?) (?:about|on|with) (?<what>.+?)${TIME}`),
];
const AI_RU = '(?:ии|чат ?гпт|чат ?gpt|chat ?gpt|gpt|гпт|ai|нейросет(?:и|ь|ью|ей)|нейронк(?:и|у|ой)|(?:чат-?)?бот(?:а|у|ом)?|claude|gemini)';
const END_RU = '(?:впервые|(?:в )?(?:самый )?(?:первый|последний) раз|сначала|недавно|в последнее время|последн(?:им|ее)|перв(?:ым|ое))';
const ABOUT_RU = '(?:про|о|об|обо|насчет)';
const ASKED_RU = [
  re(`что я (?:(?<end>${END_RU}) )?(?:спрашивал[аи]?|спросил[аи]?|узнавал[аи]?|обсуждал[аи]?) (?:у|с) ${AI_RU}(?: ${ABOUT_RU} (?<what>.+?))??(?: (?<end2>${END_RU}))?(?<time>)`),
  re(`(?:что|когда|(?<many>сколько раз)) я (?:(?<end>${END_RU}) )?(?:спрашивал[аи]?|спросил[аи]?) ${ABOUT_RU} (?<what>.+?) у ${AI_RU}(?: (?<end2>${END_RU}))?`),
  re(`(?:когда я|(?<many>сколько раз) я|(?<yes>спрашивал[аи]? ли я)) (?:(?<end>${END_RU}) )?(?:спрашивал[аи]? |спросил[аи]? )?у ${AI_RU} ${ABOUT_RU} (?<what>.+?)(?: (?<end2>${END_RU}))?`),
];

const WRITE = '(?:write|wrote|post|posted|note|noted|jot)';
const ABOUT = '(?:about|of|on)';
const THING = '(?:thing|post|note|line|entry|words?|story|diary entry)';
const FIRST_WROTE = [
  re(`what did i (?:ever |even )?(?:(?<end>first|last) )?${WRITE}(?: down)? about (?<what>.+?)(?:,? (?<end2>${END}))?`),
  re(`(?:when|what day|in what year|what year|which year) did i (?:ever |even )?(?:(?<end>first|last) )?${WRITE}(?: down)?(?: something| anything)? about (?<what>.+?)(?:,? (?<end2>${END}))?`),
  re(`(?:when|what)(?:'s| is| was) the (?:very )?(?<end>first|last|latest|earliest|oldest|newest|most recent) (?:time|${THING})(?: (?:that )?i(?:'ve| have| had)? (?:ever )?(?:written|${WRITE})(?: down)?)? about (?<what>.+?)`),
  re(`(?:(?:what|when)(?:'s| is| was) |show me |find )?my (?:very )?(?<end>first|last|latest|earliest|oldest|newest|most recent) ${THING} ${ABOUT} (?<what>.+?)`),
];
const WROTE_RU = '(?:(?:на|за)?писал[аи]?|запостил[аи]?|упоминал[аи]?|упомянул[аи]?)';
const FIRST_WROTE_RU = [
  re(`(?:что|когда|в каком году) я (?:(?<end>${END_RU}) )?${WROTE_RU} ${ABOUT_RU} (?<what>.+?)(?: (?<end2>${END_RU}))?`),
  re(`(?:что|когда|в каком году) (?:(?<end>${END_RU}) )?я ${WROTE_RU} ${ABOUT_RU} (?<what>.+?)`),
  re(`(?:(?:какой|какая|какое|когда) (?:был[аои]? )?|покажи )?мо[йяе] (?:сам\\p{L}+ )?(?<end>перв\\p{L}+|последн\\p{L}+) (?:пост|запись|заметка) ${ABOUT_RU} (?<what>.+?)`),
];
const LAST = /last|latest|newest|recent|lately|последн|недавно/u;

/** What of my lines has every one of these words, the oldest first. */
function having(all: Entry[], what: string): Entry[] {
  const stems = words(what);
  if (!stems.length) return [];
  return all.filter(({ text }) => { const said = new Set(words(text)); return stems.every((stem) => said.has(stem)); }).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}

const on = (day: string, russian: boolean) => (russian ? (day.length === 10 ? ru.date(when(day)) : `${ru.IN_MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`) : day.length === 10 ? when(day) : monthTitle(day));

/** "What did I ask the AI about bread?": by the titles of the chats, which is what the copy of them has here. */
export function aboutAiChats(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  if (!/ai|gpt|bot|claude|gemini|copilot|ии|гпт|нейро|бот/u.test(q)) return null;
  const asked = read(russian ? ASKED_RU : ASKED, q);
  if (!asked) return null;
  // somebody in my chats can be called Claude
  const name = /claude|gemini/u.exec(q)?.[0];
  if (name && life.people.some((person) => firstOf(person.name).toLowerCase() === name)) return null;
  const answered = (say: string, lines: Entry[]): Reply => ({ kind: 'answer', say, from: 'data', lines: lines.slice(0, 3), rest: lines.slice(3, 30), sure: true, ...(lines.length === 1 && lines[0].day.length === 10 ? { day: lines[0].day } : {}) });
  const none = (why: string, more = false): Reply => ({ kind: 'unknown', why, rest: [], sure: true, ...(more ? { more } : {}) });
  const every = life.found.filter(({ kind, day }) => kind === 'AI chat' && day <= life.today);
  if (!every.length) return none(russian ? 'Моих чатов с ИИ здесь пока нет.' : 'My AI chats aren’t here yet.', true);
  const { times, vague } = timesIn(asked.what ? (asked.time ?? '') : q.replace(/(?<!\p{L})(?:lately|recently|недавно|в последнее время)(?!\p{L})/gu, ' '), life.today);
  if (times.length > 1 || vague || (asked.time?.trim() && !times.length)) return null;
  const [time] = times;
  const at = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
  const hide = careHidden(marks, question, life.today);
  const free = every.filter((entry) => (!time || (at(entry.day) >= time[1] && at(entry.day) <= time[2])) && !hide?.(entry));
  const during = !time ? '' : russian ? ` ${ru.during(time[1], time[2])}` : ` ${/ to /u.test(time[0]) ? 'from' : 'in'} ${time[0]}`;
  const that = asked.what ? having(free, asked.what) : [...free].sort((a, b) => (a.day < b.day ? -1 : 1));
  if (!that.length) return asked.what ? none(russian ? `Таких слов в названиях моих чатов с ИИ${during} здесь нет.` : `No AI chat of mine${during} has these words in its title.`) : none(russian ? `Чатов с ИИ${during} здесь нет.` : `No AI chat of mine${during} is here.`);
  const some: Entry[] = [];
  const last = LAST.test(asked.end ?? asked.end2 ?? '');
  const one = Boolean(asked.end ?? asked.end2) && !/lately|recently|недавно|в последнее время/u.test(asked.end ?? asked.end2 ?? '');
  // the newest first, unless it is the first of them that is asked for; only those that are shown are read closely
  const order = one && !last ? that : [...that].reverse();
  for (const entry of order) { if (some.length > 30) break; if (!hard(entry.text) && tellable(life, entry.text)) some.push(entry); }
  if (!some.length) return none(russian ? 'Мои чаты с ИИ есть в «Моей истории», по месяцам.' : 'My AI chats are in My story, month by month.');
  const told = ({ text, day }: Entry) => (russian ? `«${text}», ${on(day, true)}` : `“${text}” ${day.length === 10 ? 'on' : 'in'} ${on(day, false)}`);
  if (one) return answered(russian ? `${last ? 'Последний' : 'Первый'} из них: ${told(some[0])}.` : `The ${last ? 'last' : 'first'} one was ${told(some[0])}.`, some);
  const n = that.length;
  const shown = some.slice(0, 3).map(told);
  if (asked.what && n === 1) return answered(russian ? `Один чат с ИИ: ${shown[0]}.` : `One AI chat: ${shown[0]}.`, some);
  const list = russian ? ru.inWords(shown) : joined(shown);
  if (!asked.what) return answered(russian ? `Мои последние чаты с ИИ${during}: ${shown.join('; ')}.` : `My latest AI chats${during}: ${list}.`, some);
  if (n === shown.length) return answered(russian ? `${n} ${ru.plural(n, 'чат', 'чата', 'чатов')} с ИИ: ${shown.join('; ')}.` : `${n === 2 ? 'Two' : 'Three'} AI chats: ${list}.`, some);
  return answered(russian ? `${n} ${ru.plural(n, 'чат', 'чата', 'чатов')} с ИИ, последние: ${shown.join('; ')}.` : `${n} AI chats, the latest ${list}.`, some);
}

/** "What did I write about the canoe first?": the earliest or the latest of my posts, notes and diary lines with these words.
 * About a person it is another question. */
export function aboutFirstWritten(question: string, life: LeadLife, marks: Marks, person: () => string | null): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const asked = read(russian ? FIRST_WROTE_RU : FIRST_WROTE, q);
  const end = asked?.end ?? asked?.end2;
  if (!asked?.what || !end || /lately|recently|недавно|в последнее время/u.test(end) || person()) return null;
  const hide = careHidden(marks, question, life.today);
  const that = having(life.found.filter((entry) => wrote(entry) && entry.day <= life.today && !hide?.(entry)), asked.what).filter(({ text }) => tellable(life, text));
  if (!that.length) return null;
  const last = LAST.test(end);
  if (last) that.reverse();
  const [one, ...others] = that;
  const words_ = quote(one.text, russian, 30);
  const say = russian ? `${last ? 'Последняя' : 'Первая'} моя запись об этом: ${on(one.day, true)}. ${words_}` : `My ${last ? 'latest' : 'first'} post or note about it is from ${on(one.day, false)}. ${words_}`;
  return { kind: 'answer', say, from: fromOf(one), lines: others.slice(0, 3), rest: others.slice(3, 30), sure: true, apart: true, ...(one.day.length === 10 ? { day: one.day } : {}) };
}
