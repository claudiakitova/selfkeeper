// "What time did Leo text me on March 3?", "What time was Mom's last message?", «Во сколько мне вчера написала мама?»: the hour of a message,
// which stands beside its line (minutes.ts). Nothing else in the app says it. "What time did Leo say the party starts" asks for the hour in
// his words, not for his message's, so only writing, texting, sending and answering count here.
//
// Where a copy has only the day (an old file, a chat without times), the day is told and that the hour isn't known. In English and Russian.
// Phone-only.

import { tidy } from './again.ts';
import { asking, askedThen, careHidden, linesWith, words, type Entry, type Marks } from './ask.ts';
import { addDays, when } from './dates.ts';
import { hourWords } from './events.ts';
import { CHAT, clip, quoted, type LeadLife, type Reply } from './lead.ts';
import { answeredAt, wroteAt } from './minutes.ts';
import { readSaid } from './said.ts';
import { holdsSecret } from './secret.ts';
import { dayAsked } from './theday.ts';
import * as ru from './words.ts';

const LEAD = '^(?:(?:so|and|but|ok|okay|hey|please|do you know|can you tell me|tell me) )*';
const HOUR = '(?:(?:at |around |about )?(?:what|which) (?:exact )?(?:time|hour)|(?:at )?what oclock|how (?:late|early)|when exactly)';
const WROTE = '(?:text|message|write|send|reply|respond|answer|dm|ping)';
const A_MESSAGE = '(?:texts?|messages?|repl(?:y|ies)|dms?|answers?)';
/** what time did Leo text me; what time did I last write to Leo */
const DID = new RegExp(`${LEAD}${HOUR} did (?<who>.+?) (?:(?<nth>last|first|even|finally|actually) )?${WROTE}(?!\\p{L})(?<more>.*)$`, 'u');
/** what time was Leo's last message, typed "leos" too; what time was my first text to Leo */
const WAS = new RegExp(`${LEAD}${HOUR} (?:was|were|is) (?<who>my|(?!the ).+?(?:'s|s'|s))(?: (?<nth>last|latest|first|newest))? ${A_MESSAGE}(?!\\p{L})(?<more>.*)$`, 'u');
/** what time was the last message from Leo */
const FROM = new RegExp(`${LEAD}${HOUR} (?:was|were|is) (?:the |that )(?:(?<nth>last|latest|first|newest) )?${A_MESSAGE} (?:i got |we got )?from (?<more>.*)$`, 'u');
/** what time did I get a message from Leo */
const GOT = new RegExp(`${LEAD}${HOUR} did (?:i|we) (?:get|receive) (?:(?:a|the|that|this|an) )?(?:(?<nth>last|latest|first) )?${A_MESSAGE}(?: \\p{L}+)? from (?<more>.*)$`, 'u');
/** "text me THAT she had arrived", "write THE PARTY starts": what the message is about, never the hour in it */
const ASKS_RU = /(?:во сколько|в котором часу|в какое (?:точно )?время|в какой час|когда точно)(?!\p{L})/u;
const WROTE_RU = /(?<!\p{L})(?:на)?пис(?:ал[аи]?)(?!\p{L})|(?<!\p{L})(?:ответил[аи]?|отвечал[аи]?|отправил[аи]?|прислал[аи]?)(?!\p{L})|(?<!\p{L})(?:пришл[оаи]|было|были) (?:\p{L}+ )?(?:сообщени[ея]|ответ|смс)/u;
const I_RU = /(?<!\p{L})я(?!\p{L})|(?<!\p{L})мо(?:[её]|и) (?:\p{L}+ )?сообщени/u;
const LAST = /(?<!\p{L})(?:last(?! (?:night|week|month|year|spring|summer|fall|autumn|winter|christmas|(?:mon|tues|wednes|thurs|fri|satur|sun)day))|latest|newest|последн\p{L}+)(?!\p{L})/u;
const FIRST = /(?<!\p{L})(?:first|перв\p{L}+)(?!\p{L})/u;

/** A part of a day a question names, as minutes; a night goes on past midnight. */
const PARTS: [is: RegExp, from: number, until: number][] = [
  [/(?<!\p{L})(?:last night|вчера (?:вечером|ночью)|прошлой ночью|в ночь на)(?!\p{L})/u, 17 * 60, 29 * 60],
  [/(?<!\p{L})(?:morning|утром)(?!\p{L})/u, 4 * 60, 12 * 60 - 1],
  [/(?<!\p{L})(?:afternoon|дн[её]м)(?!\p{L})/u, 12 * 60, 18 * 60 - 1],
  [/(?<!\p{L})(?:evening|tonight|вечером)(?!\p{L})/u, 17 * 60, 24 * 60 - 1],
];
const NIGHT = PARTS[0][0];

/** Words that say how it was sent and not what about. */
const NOT_ABOUT = new Set(words('time hour exactly text message write send reply respond answer dm ping get receive last latest first newest night morning afternoon evening tonight today yesterday me back again about that saying said say ' +
  'сколько котором часу время точно написал написала писал писала ответил ответила отправил отправила прислал прислала пришло сообщение сообщения ответ смс последнее первое последний первый раз снова опять вчера сегодня вечером утром ночью днем мне нам ему ей им про что о об'));

/** A phone number, a code, a card: nobody asked for it, and the hour of another message says as much. */
const A_NUMBER = /\d(?:[\s()+.-]{0,2}\d){6,}/u;

type Written = { day: string; at: number | null; words: string; entry: Entry };

const hour = (at: number, russian: boolean) => hourWords(`${String(Math.floor(at / 60)).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`, russian);

/** What one of us wrote to the other, by the time of it. A day that isn't known (a file from before) leaves a line out. */
function written(life: LeadLife, name: string, mine: boolean, hide: ((entry: Entry) => boolean) | null): Written[] {
  const its = words(name);
  const lines = its.length ? linesWith(life.found, [its.reduce((a, b) => (b.length > a.length ? b : a))], true) : life.found.filter(({ kind }) => kind === 'chat');
  const out: Written[] = [];
  for (const entry of lines) {
    if (!entry.text.startsWith(mine ? `Me to ${name}: ` : `${name}: `) && !(mine && entry.text.startsWith(`${name}: `))) continue;
    if (hide?.(entry) || entry.day > life.today) continue;
    const both = CHAT.exec(entry.text);
    if (both) {
      if (mine) out.push({ day: entry.day, at: answeredAt(entry), words: both[3], entry });
      else if (entry.wrote !== null) out.push({ day: entry.wrote ?? entry.day, at: wroteAt(entry), words: both[2], entry });
      continue;
    }
    const alone = readSaid(entry.text);
    if (alone && !alone.group && (alone.by === null) === mine) out.push({ day: entry.day, at: wroteAt(entry), words: alone.words, entry });
  }
  return out.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : (a.at ?? 0) - (b.at ?? 0)));
}

/** The ones that are about something: all its words in one sentence of theirs, which is what is quoted then. A word somewhere in a long story
 * is not what it was about, so the sentences that say little else come before it. */
function aboutThat(all: Written[], about: string[]): Written[] {
  const near = all.flatMap((one) => {
    const said = one.words.split(/\u2002|(?<=[.!?…])\s+/u).flatMap((part) => { // the wide space is where a message ends (ask.ts: NEXT)
      const its = words(part);
      const at = about.map((word) => its.indexOf(word));
      return at.includes(-1) ? [] : [{ part, share: about.length / (its.length + Math.max(...at) - Math.min(...at)) }];
    }).sort((a, b) => b.share - a.share)[0];
    return said ? [{ one: { ...one, words: said.part }, share: said.share }] : [];
  });
  const best = Math.max(0, ...near.map(({ share }) => share));
  return best < 0.06 ? [] : near.filter(({ share }) => share >= best / 2).map(({ one }) => one);
}

/** `person` is the one the question names, by the name in my chats. */
export function whenWritten(question: string, life: LeadLife, marks: Marks, person: () => string | null): Reply | null {
  const russian = ru.isCyrillic(question);
  const q = tidy(question).replace(/’/gu, "'");
  let mine: boolean;
  let nth: string; // where "first" and "last" may stand
  if (russian) {
    if (!ASKS_RU.test(q) || !WROTE_RU.test(q)) return null;
    mine = I_RU.test(q);
    nth = q;
  } else {
    const found = (DID.exec(q) ?? WAS.exec(q) ?? FROM.exec(q) ?? GOT.exec(q))?.groups;
    if (!found || /^(?:we|you|they|he|she|it|everyone|anyone|someone|somebody|people)$/u.test(found.who ?? '')) return null;
    mine = /^(?:i|my)$/u.test(found.who ?? '');
    nth = `${found.nth ?? ''} ${found.more}`;
  }
  const name = person();
  if (!name || !life.people.some((one) => one.name === name && !one.group)) return null;
  const last = LAST.test(nth);
  const first = !last && FIRST.test(nth);
  const day = dayAsked(question, life.today);
  if (day?.none) return null; // no such day
  const every = written(life, name, mine, careHidden(marks, question, life.today)).filter(({ words: said }) => !holdsSecret(said) && !A_NUMBER.test(said));
  // "on Christmas", "on March 3": the newest one that has something of theirs
  const days = day ? day.groups.find((group) => every.some((one) => group.includes(one.day))) ?? day.groups[0] ?? null : null;
  const part = PARTS.find(([is]) => is.test(q));
  const night = part?.[0] === NIGHT;
  const then = days ? null : askedThen(question, life.today);
  const evening = night ? (days?.[0] ?? addDays(life.today, -1)) : '';
  const inTime = ({ day: on, at, entry }: Written) => {
    if (night) return at === null ? on === evening : (on === evening && at >= part![1]) || (on === addDays(evening, 1) && at + 1440 <= part![2]);
    if (days ? !days.includes(on) : then && !then.has(entry)) return false;
    return !part || at === null || (at >= part[1] && at <= part[2]);
  };
  const all = every.filter(inTime);
  // what it was about: the words left without the time, the name and how it was sent
  const names = new Set(words(name));
  const asked = asking(life.found, day ? day.rest : question, life.today);
  const isName = new Set(asked.own.filter((_, n) => asked.names[n]?.length));
  // after "about" every word counts, "work" too, which elsewhere only hints at my jobs
  const about = [...new Set(asked.about.length ? asked.about : asked.own)].filter((word) => !NOT_ABOUT.has(word) && !names.has(word) && !isName.has(word) && !/^\d+$/u.test(word));
  const its = about.length ? aboutThat(all, about) : all;
  if (!its.length) return null; // nothing of theirs then, or nothing about that: the rest of Ask says it as always
  const known = its.filter(({ at }) => at !== null);
  const reply = (say: string, lines: Written[], one: string): Reply => ({ kind: 'answer', say, from: 'chats', lines: [...new Set(lines.map(({ entry }) => entry))].slice(0, 3), rest: [], sure: true, ruled: true, day: one });
  const who = mine ? (russian ? `мои слова (${name})` : `I wrote to ${name}`) : russian ? name : `${name} wrote`;
  const quote = ({ words: said }: Written, most = 14) => quoted(clip(said, most), russian);
  const date = (on: string) => (russian ? ru.date(when(on)) : when(on));
  const on = its[its.length - 1].day;
  if (!known.length) {
    const one = first ? its[0] : its[its.length - 1];
    return reply(russian ? `${date(one.day)}, ${who}: ${quote(one)}. Час здесь неизвестен, только день.` : `On ${date(one.day)} ${who}: ${quote(one)}. Only the day is known here, not the hour.`, its.filter((line) => line !== one).reverse(), one.day);
  }
  // the first one kept is not the first there ever was: the file has the latest ones only
  const kept = first && !days && !then ? (russian ? 'Первое, что здесь есть: ' : 'The first one I have: ') : '';
  const low = (say: string) => (kept ? say.replace(/^(?:At|On) /u, (all) => all.toLowerCase()) : say);
  const single = (one: Written) => reply(kept + low(russian ? `${date(one.day)} в ${hour(one.at!, true)}, ${who}: ${quote(one)}` : `At ${hour(one.at!, false)} on ${date(one.day)} ${who}: ${quote(one)}`), known.filter((line) => line !== one).reverse(), one.day);
  if (known.length === 1 || last || (!days && !night && !first)) return single(known[known.length - 1]);
  if (first) return single(known[0]);
  // a day with several: each with its hour, or the first and the last of many
  const told = known.length <= 3 ? known : [known[0], known[known.length - 1]];
  const oneDay = known.every((line) => line.day === known[0].day);
  const each = told.map((line) => `${oneDay ? '' : `${date(line.day)} `}${russian ? 'в' : 'at'} ${hour(line.at!, russian)}: ${quote(line, 8)}`);
  const between = known.length - told.length;
  const [begin, join] = russian ? [`${oneDay ? `${date(on)}, ` : ''}${who}: `, ' и '] : [`${oneDay ? `On ${date(on)} ` : ''}${who} `, ' and '];
  return reply(`${begin}${each.slice(0, -1).join(', ')}${between ? (russian ? `, потом ещё ${between} ${ru.plural(between, 'раз', 'раза', 'раз')}` : `, ${between} more time${between === 1 ? '' : 's'}`) : ''}${join}${each[each.length - 1]}`, known.filter((line) => !told.includes(line)), oneDay ? on : known[0].day);
}
