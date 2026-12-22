// What only I can tell, answered from my own words and my marks before any search: my name, who I am, how old I am,
// where I was born and grew up, whether someone has died, how old someone is, when I met them, how many books and shows
// there are, with and without a date. When nothing here says it, the answer is that nothing here says it: a line that
// only shares a name is never put in its place. Phone-only, as core/lead.ts is: the computer never has what I typed on
// the phone. The phone's own AI writes over none of these (`sure`).

import { inRussian, timesIn, type Asking, type Entry, type Marks } from './ask.ts';
import { TOLD_ASKS } from './answers.ts';
import { joined, MONTH_NAMES, when } from './dates.ts';
import { hurts } from './gentle.ts';
import type { LeadLife, Reply } from './lead.ts';
import { homeRuns } from './life.ts';
import { mineKey, said, saidUnder } from './mine.ts';
import { goneWhen } from './people.ts';
import { casefold } from './text.ts';
import { undatedItems } from './undated.ts';
import * as ru from './words.ts';

/** What known.ts needs from lead.ts: how a line is said, my own lines, and the lines that name someone. */
export type Tools = {
  phrase: (entry: Entry, russian?: boolean) => string;
  /** my own lines (notes, posts, diary, what I typed), the oldest first */
  own: Entry[];
  /** the one person the question names, as my chats have them, or null */
  person: string | null;
  /** how many people it names */
  people: number;
  /** of some lines of mine, those that name that person, by any name I call them */
  naming: (entries: Entry[]) => Entry[];
};

const E = '(?![\\p{L}\\p{N}_])';
const B = '(?<![\\p{L}\\p{N}_])';
const re = (pattern: string) => new RegExp(pattern, 'iu');
const capital = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);
const many = (n: number, one: string, few: string, more: string) => `${n} ${ru.plural(n, one, few, more)}`;
const joinedRu = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} и ${items[items.length - 1]}`);

// ---------- how each is asked ----------

const MY_NAME = re(`${B}what(?:['’]?s|\\s+is|\\s+was)\\s+my\\s+(?:full\\s+|own\\s+)?name${E}|${B}(?:do\\s+you\\s+know\\s+)?my\\s+name\\s*\\?|${B}как\\s+меня\\s+зовут${E}|${B}мо[её]\\s+имя${E}`);
const WHO_AM_I = re(`^\\s*(?:so\\s+)?who\\s+am\\s+i${E}|^\\s*tell\\s+me\\s+(?:about\\s+(?:me|myself)|who\\s+i\\s+am)\\s*[?.]*$|^\\s*what\\s+do\\s+you\\s+know\\s+about\\s+me${E}|^\\s*(?:а\\s+)?кто\\s+я(?:\\s+така[яй])?\\s*[?.]*$|^\\s*расскажи\\s+(?:мне\\s+)?обо\\s+мне\\s*[?.]*$|^\\s*что\\s+ты\\s+знаешь\\s+обо\\s+мне${E}`);
const MY_AGE = re(`${B}how\\s+old\\s+am\\s+i${E}|${B}(?:what(?:['’]?s|\\s+is)\\s+)?my\\s+age${E}|${B}what\\s+year\\s+was\\s+i\\s+born${E}|${B}when\\s+was\\s+i\\s+born${E}|${B}сколько\\s+мне\\s+(?:сейчас\\s+)?лет${E}|${B}мой\\s+возраст${E}|${B}когда\\s+я\\s+родил(?:ась|ся)${E}|${B}в\\s+каком\\s+году\\s+я\\s+родил(?:ась|ся)${E}`);
const FORGOT = re(`${B}(?:something|anything)\\s+(?:about\\s+(?:me|myself)\\s+)?(?:that\\s+)?i(?:['’]?ve|\\s+have|\\s+may\\s+have|\\s+might\\s+have)?\\s+forg[eo]t(?:ten)?${E}|${B}what\\s+(?:have\\s+i|did\\s+i|do\\s+i)\\s+forg[eo]t(?:ten)?\\s*[?.]*$|${B}surprise\\s+me${E}|${B}что\\s+я\\s+(?:мог(?:ла)?\\s+)?(?:по)?забыла?(?:\\s+о\\s+себе)?\\s*[?.]*$|${B}(?:что-?нибудь|что-?то)\\s+(?:обо\\s+мне|о\\s+себе|забытое)${E}`);
const DECIDE = re(`${B}(?:should|shall|must)\\s+i${E}|${B}what\\s+(?:can|could)\\s+i\\s+(?:give|get|buy|say|cook|wear|bring|write)${E}|${B}what\\s+to\\s+(?:give|get|buy|say|cook|wear|do|bring|write)${E}|${B}(?:is|would)\\s+it\\s+(?:be\\s+)?(?:a\\s+good|a\\s+bad|worth|better)${E}|${B}(?:стоит|нужно|надо)\\s+ли\\s+мне${E}|${B}что\\s+(?:мне\\s+)?(?:по)?(?:дарить|делать|надеть|приготовить|купить|сказать|ответить)${E}|${B}мне\\s+(?:стоит|лучше)${E}`);

/** What hasn't happened: no line of mine can tell it. */
const FUTURE = re(`^\\s*(?:when\\s+)?will\\s+i${E}|^\\s*am\\s+i\\s+(?:ever\\s+)?going\\s+to${E}|^\\s*(?:когда\\s+)?(?:я\\s+)?буд(?:у|ет)${E}|^\\s*(?:стану|смогу)\\s+ли\\s+я${E}`);
/** "When did I last talk to Will", for a name the counted answers can't tell from a word. */
const LAST_TALK = re(`${B}last\\s+(?:talk|spoke|speak|hear|heard|write|wrote|text|texted|message|chat|call)|${B}последн(?:ий|ее)\\s+(?:раз|сообщени).*(?:пис|говор|общ|сообщ)|${B}последнее\\s+сообщение${E}`);

const LAST_SEEN = re(`${B}last\\s+(?:see|saw|seen|met|meet)${E}|${B}последний\\s+раз.*${B}(?:видел|встреч)`);

/** "Who should I call" has an answer: the people I could write to (lead.ts). */
const WHOM = re(`${B}who(?:m)?\\s+(?:should|could|can)\\s+i${E}|${B}кому${E}`);

const WHO = '((?:my\\s+|the\\s+)?[\\p{L}][\\p{L}’\'-]*(?:\\s+[\\p{L}][\\p{L}’\'-]*){0,2}?)';
const DIED: RegExp[] = [
  `${B}did\\s+${WHO}\\s+(?:die|pass\\s+away|pass)${E}`,
  `${B}(?:is|was)\\s+${WHO}\\s+(?:still\\s+)?(?:alive|dead|living|gone|with\\s+us)${E}`,
  `${B}has\\s+${WHO}\\s+(?:died|passed|passed\\s+away|gone)${E}`,
  `${B}did\\s+i\\s+lose\\s+${WHO}\\s*[?.]*$`,
  `${B}(?:when|how|where)\\s+${WHO}\\s+(?:died|passed\\s+away)${E}`,
  `${B}${WHO}['’]s\\s+(?:death|funeral)${E}`,
].map(re);
const DIED_RU: RegExp[] = [
  `${B}(?:умер(?:ла|ли)?|погиб(?:ла)?|скончал(?:ась|ся))\\s+(?:ли\\s+)?(?:мо[йяи]\\s+)?(\\p{L}+(?:\\s+\\p{Lu}\\p{L}*)?)`,
  `${B}(\\p{L}+)\\s+(?:ещё\\s+|еще\\s+|всё\\s+ещё\\s+|все\\s+еще\\s+)?(?:жива?|мертва?|умер(?:ла)?|погиб(?:ла)?)${E}`,
  `${B}жива?\\s+ли\\s+(?:мо[йя]\\s+)?(\\p{L}+)`,
  `${B}не\\s+стало\\s+(?:мо(?:ей|его)\\s+)?(\\p{L}+)`,
  `${B}(?:смерть|похороны)\\s+(\\p{L}+)`,
].map(re);
/** Words those patterns may catch in the place of a name. */
const NO_NAME = new Set('i you it that this there he she they we everyone anyone someone it my the phone battery я ты он она они мы это кто когда как где почему еще ещё ли'.split(' '));

const OLD: RegExp[] = [
  `${B}how\\s+old\\s+(?:is|was|are|were|would|will)\\s+(?:my\\s+)?([\\p{L}][\\p{L}’'-]*(?:\\s+\\p{Lu}[\\p{L}’'-]*)?)`,
  `${B}what\\s+age\\s+(?:is|was)\\s+(?:my\\s+)?([\\p{L}][\\p{L}’'-]*)`,
  `${B}what(?:['’]?s|\\s+is)\\s+(?:my\\s+)?([\\p{L}][\\p{L}-]*)['’]s\\s+age${E}`,
  `${B}сколько\\s+(?:сейчас\\s+)?лет\\s+(?:было\\s+|исполнилось\\s+)?(?:мо(?:ей|ему)\\s+)?(\\p{L}+)`,
  `${B}сколько\\s+(\\p{L}+)\\s+лет${E}`,
].map(re);

const MET = re(`${B}(when|how|where)\\s+did\\s+i\\s+(?:first\\s+)?(?:meet|get\\s+to\\s+know)${E}|${B}(когда|как|где)\\s+(?:\\p{L}+\\s+){0,4}?(?:по)?знаком(?:илась|ился|ились)${E}`);
const HOMES = re(`${B}how\\s+many\\s+(?:homes|houses|places|cities|towns|apartments|flats|addresses)\\s+(?:have|did|had)\\s+i\\s+(?:lived?|had)${E}|${B}(?:в\\s+)?скольких?\\s+(?:домов|домах|городов|городах|квартир|квартирах|местах|мест)${E}.*${B}жил|${B}сколько\\s+(?:у\\s+меня\\s+было\\s+)?(?:домов|квартир)${E}`);

const MEETING = re(`${B}(?:met|meet|познакомил)`);
/** A line of mine that says someone died. */
const DEATH = re(`${B}(?:died|dies|passed\\s+away|death|funeral|the\\s+day\\s+we\\s+lost|we\\s+lost|умер(?:ла)?|скончал|похорон|не\\s+стало|погиб)`);
/** A line of mine that says how old someone turned. */
const TURNED = re(`${B}(?:turned|turns|is\\s+turning)\\s+(\\d{1,3})${E}|${B}(\\d{1,3})(?:th|st|nd|rd)\\s+birthday${E}|${B}исполнил\\p{L}*\\s+(\\d{1,3})${E}|${B}(\\d{1,3})-?лети`);
/** The year someone was born, in what I typed about them: "my grandfather, born in 1933". */
const BORN_YEAR = re(`(?:${B}born|${B}родил)\\P{N}{0,40}(1[89]\\d\\d|20\\d\\d)(?!\\d)|(?<!\\d)(1[89]\\d\\d|20\\d\\d)\\s*(?:г\\.?|года)?\\s*рождения`);

/** The lines about me I typed (Me, "About me"), one sentence each, for the questions they answer. */
const IN_A_PLACE = /(?<![\p{L}])(?:in|near|at|from|в|во|из|под)\s+\p{Lu}/u;
const MY_LINES: { asks: RegExp; says: RegExp; place?: boolean; slot?: string }[] = [
  { asks: re(TOLD_ASKS.born), says: re(`${B}(?:born|родил(?:ась|ся)|родом)${E}|${B}(?:i['’]?m|i\\s+am)\\s+from${E}`), place: true },
  { asks: re(TOLD_ASKS['grew-up']), says: re(`${B}(?:grew\\s+up|grown\\s+up|my\\s+childhood|вырос|выросла|росла|рос|мо[её]\\s+детство)${E}`), place: true },
  { asks: re(TOLD_ASKS.parents), says: re(`${B}my\\s+(?:parents|mom|mother|mum|dad|father)${E}|${B}мо[йяи]\\s+(?:родители|мама|папа|мать|отец)${E}`) },
  { asks: re(`${B}where\\s+do\\s+i\\s+live${E}|${B}where\\s+(?:is|['’]?s)\\s+(?:my\\s+)?home${E}|${B}где\\s+я\\s+(?:сейчас\\s+)?живу${E}`), says: re(`${B}(?:i\\s+live|my\\s+home|я\\s+живу|мой\\s+дом)${E}`), slot: 'home' },
  { asks: re(`${B}(?:what(?:['’]?s|\\s+is)\\s+my\\s+(?:job|profession)|what\\s+do\\s+i\\s+do(?:\\s+for\\s+(?:a\\s+)?(?:living|work))?\\s*[?.]*$|where\\s+do\\s+i\\s+work)|${B}кем\\s+я\\s+работаю${E}|${B}где\\s+я\\s+работаю${E}|${B}чем\\s+я\\s+занимаюсь${E}`), says: re(`${B}(?:i\\s+work|я\\s+работаю)${E}`), slot: 'work' },
  { asks: re(`${B}what\\s+matters\\s+(?:most\\s+)?to\\s+me${E}|${B}what\\s+do\\s+i\\s+(?:care\\s+about|value|want)${E}|${B}что\\s+(?:для\\s+меня|мне)\\s+важно${E}`), says: re(`${B}(?:matters\\s+to\\s+me|для\\s+меня\\s+важно|мне\\s+важно)${E}`), slot: 'matters' },
  { asks: re(`${B}who\\s+are\\s+my\\s+(?:people|closest|loved\\s+ones)${E}|${B}кто\\s+мои\\s+(?:близкие|люди)${E}`), says: re(`${B}(?:my\\s+people|мои\\s+(?:близкие|люди))${E}`), slot: 'people' },
];

// ---------- the answers ----------

const unknown = (why: string, rest: Entry[] = [], tell?: string): Reply => ({ kind: 'unknown', why, rest, sure: true, ...(tell ? { tell } : {}) });
const answered = (say: string, from: Extract<Reply, { kind: 'answer' }>['from'], lines: Entry[] = [], rest: Entry[] = []): Reply => ({ kind: 'answer', say, from, lines, rest, sure: true });

const sentence = (text: string) => (/[.!?…]$/u.test(text.trim()) ? text.trim() : `${text.trim()}.`);
const dayRu = (day: string) => ru.date(when(day));

/** The year I was born, when I said it: in my answer to "Where was I born?", in a line about me, or in a note whose
 * title says it (about.ts: bornYear reads the first and the last the same way). */
function myBirthYear(life: LeadLife): string | null {
  if (life.me?.born) return life.me.born;
  for (const [, words] of saidUnder(life.mine, 'about:')) {
    const told = /(?:\bborn|родил(?:ась|ся))\P{N}{0,40}(1[89]\d\d|20\d\d)(?!\d)/iu.exec(words);
    if (told) return told[1];
  }
  return null;
}

/** The words of the question for a name nobody in my chats has: "my cat", "Pixel", «мама». */
function caught(patterns: RegExp[], given: string): string | null {
  for (const pattern of patterns) {
    const found = pattern.exec(given)?.[1]?.trim();
    if (found && !NO_NAME.has(casefold(found)) && !/^(?:i|you|we|they|he|she|it|я|ты|мы)\s/iu.test(found)) return found;
  }
  return null;
}

/** A name as a sentence says it: a family word with a capital ("Mom"), "my cat" as it is, a full name by its first. */
const plainName = (typed: string) => (/^(?:my|the)\s/iu.test(typed) ? typed.toLocaleLowerCase() : capital(typed));

/** The answers of this file, or null when the question is none of them. */
export function known(q: Asking, given: string, life: LeadLife, marks: Marks, rest: Entry[], tools: Tools): Reply | null {
  const russian = inRussian(given);
  const text = given.trim();
  const own = tools.own;
  const name = tools.person;

  if (FUTURE.test(text)) return unknown(russian ? 'Этого ещё не было, и здесь не сказано, что будет.' : 'That hasn’t happened yet. Nothing here can tell.', rest);

  // ---------- me ----------
  if (MY_NAME.test(text)) {
    const name = life.me?.name;
    if (name) return answered(russian ? `Меня зовут ${name}.` : `My name is ${name}.`, 'mine');
    return unknown(russian ? 'Моё имя здесь не записано. Его можно вписать на экране «Me».' : 'My name isn’t here. I can type it on Me.');
  }
  if (WHO_AM_I.test(text)) {
    const name = life.me?.name;
    const lines = life.me?.lines ?? [];
    if (name || lines.length) {
      const say = [name ? (russian ? `Меня зовут ${name}.` : `I'm ${name}.`) : '', ...lines.slice(0, name ? 3 : 4).map(sentence)].filter(Boolean).join(' ');
      return answered(say, life.me?.guessed ? 'data' : 'mine');
    }
    return unknown(russian ? 'Здесь ещё нет ни слова обо мне. Пару строк можно написать на экране «Me».' : 'I haven’t written a line about me yet. I can on Me.');
  }
  if (MY_AGE.test(text)) {
    const born = myBirthYear(life);
    if (!born) return unknown(russian ? 'Год моего рождения здесь не записан.' : 'I haven’t said what year I was born.', [], 'born');
    const year = life.today.slice(0, 4);
    const age = Number(year) - Number(born);
    return answered(russian ? `Год моего рождения: ${born}. В ${year} году мне исполняется ${many(age, 'год', 'года', 'лет')}.` : `I was born in ${born}. I turn ${age} in ${year}.`, 'mine');
  }
  if (FORGOT.test(text)) {
    const line = forgotten(life, marks, own);
    if (line) return answered(tools.phrase(line, russian), 'mine', [], []);
    return unknown(russian ? 'Здесь пока слишком мало моих слов.' : 'There are too few words of mine here yet.');
  }

  // ---------- a line about me I typed ----------
  if (!tools.people || MY_LINES[2].asks.test(text)) {
    for (const { asks, says, place, slot } of MY_LINES) {
      if (!asks.test(text)) continue;
      const mine = saidUnder(life.mine, 'about:');
      const typed = slot ? said(life.mine, mineKey.about(slot)) : null;
      if (typed) return answered(sentence(typed), 'mine', [], rest);
      for (const [, words] of mine) {
        for (const one of words.split(/(?<=[.!?…])\s+|\n+/u)) if (says.test(one) && (!place || IN_A_PLACE.test(one))) return answered(sentence(one), 'mine', [], []);
      }
      break;
    }
  }

  // for a name that is also a word ("Will"), which the counted answers don't read as one
  if (name && !q.names.some((each) => each.length) && LAST_TALK.test(text)) {
    const last = life.people.find((person) => person.name === name)?.last;
    if (last) return answered(russian ? `Последнее сообщение с ${ru.personRu(name, 2)}: ${dayRu(last)}.` : `The last message between ${name} and me was on ${when(last)}.`, 'data', [], rest);
  }

  if (name && !q.names.some((each) => each.length) && LAST_SEEN.test(text)) {
    const last = life.people.find((person) => person.name === name)?.last;
    if (last) return answered(russian ? `В моих данных нет нашей последней встречи с ${ru.personRu(name, 2)}. Последнее сообщение: ${dayRu(last)}.` : `My data doesn't say when I last saw ${name}. We last wrote on ${when(last)}.`, 'data', [], rest);
  }

  // ---------- someone who died, or didn't ----------
  const lost = caught(russian ? DIED_RU : DIED, text);
  if (lost && tools.people < 2) {
    const goneName = name && marks.gone.has(name) ? name : [...marks.gone.keys()].find((one) => casefold(one) === casefold(lost.replace(/^my\s+/i, ''))) ?? null;
    if (goneName) {
      if (!russian) return answered(marks.gone.get(goneName) as string, 'mine');
      const said_ = goneWhen(life.mine, goneName);
      const who = capital(ru.personRu(goneName, 1));
      const month = said_ ? /^(\p{L}+) (\d{4})$/u.exec(said_) : null;
      const dated = month && MONTH_NAMES.includes(month[1]) ? `${ru.MONTHS[MONTH_NAMES.indexOf(month[1])]} ${month[2]}` : said_ ? ru.date(said_) : null;
      return answered(`${who} больше нет.${dated ? ` ${dated !== said_ ? capital(dated) : `Мои слова: ${said_}`}.` : ''}`, 'mine');
    }
    const evidence = (name ? tools.naming(own) : own.filter((entry) => namesIt(entry.text, lost))).findLast((entry) => DEATH.test(entry.text));
    if (evidence) return answered(tools.phrase(evidence, russian), 'mine', [], []);
    const last = name ? life.people.find((person) => person.name === name)?.last : null;
    if (russian) {
      const who = name ? ru.personRu(name, 1) : null;
      return unknown(`${who ? `Здесь нигде не сказано, что ${who} больше нет.` : 'Здесь нигде об этом не сказано.'}${last ? ` Последнее сообщение: ${dayRu(last)}.` : ''}`);
    }
    const who = name ? name.split(' ')[0] : plainName(lost);
    return unknown(`Nothing here says that ${who} died.${last ? ` Our last message is from ${when(last)}.` : ''}`);
  }

  // ---------- how old someone is ----------
  const old = caught(OLD, text);
  if (old && tools.people < 2) {
    const gone = name ? (marks.gone.get(name) ?? null) : null;
    const who = name ? name.split(' ')[0] : plainName(old);
    const about = name ? tools.naming(own) : own.filter((entry) => namesIt(entry.text, old));
    const is = name ? said(life.mine, mineKey.personIs(name)) : null;
    const year = is ? BORN_YEAR.exec(is) : null;
    if (year) {
      const born = year[1] ?? year[2];
      const turns = Number(life.today.slice(0, 4)) - Number(born);
      if (gone) return answered(russian ? `Год рождения: ${born}. ${capital(ru.personRu(name as string, 1))} больше нет.` : `${who} was born in ${born}. ${gone}`, 'mine');
      return answered(russian ? `Год рождения: ${born}, в этом году исполняется ${many(turns, 'год', 'года', 'лет')}.` : `${who} was born in ${born}, so ${who} turns ${turns} in ${life.today.slice(0, 4)}.`, 'mine');
    }
    const turned = about.findLast((entry) => TURNED.test(entry.text));
    if (turned) {
      const age = (TURNED.exec(turned.text) as RegExpExecArray).slice(1).find(Boolean) as string;
      const more = [turned];
      if (russian) return answered(`${capital(dayRu(turned.day))} исполнилось ${many(Number(age), 'год', 'года', 'лет')}.${gone && name ? ` ${capital(ru.personRu(name, 1))} больше нет.` : ''}`, 'mine', more);
      return answered(`${who} turned ${age} ${turned.day.length === 10 ? 'on' : 'in'} ${when(turned.day)}.${gone ? ` ${gone}` : ''}`, 'mine', more);
    }
    const near = about.slice(-3).reverse();
    return unknown(russian ? (name ? `Возраст ${ru.personRu(name, 1)} здесь не записан.` : 'Возраст здесь не записан.') : `Nothing here says how old ${who} is.`, near);
  }

  // ---------- when, how or where I met someone ----------
  const met = MET.exec(text);
  if (met && name) {
    // a note's title says whom I met; what comes under it may name anyone who was there
    const titled = new Map(tools.naming(own).filter((entry) => MEETING.test(entry.text)).map((entry) => [{ ...entry, text: entry.kind === 'my note' ? entry.text.split(': ')[0] : entry.text }, entry]));
    const [title] = tools.naming([...titled.keys()]).filter((entry) => MEETING.test(entry.text));
    const line = title ? titled.get(title) : undefined;
    if (line) return answered(tools.phrase(line, russian), 'mine', [], rest.filter((entry) => entry !== line));
    const first = life.people.find((person) => person.name === name)?.first;
    const near = tools.naming(own).slice(0, 3);
    if (russian) return unknown(`О знакомстве здесь ничего не записано.${first ? ` Первое сообщение: ${dayRu(first)}.` : ''}`, near);
    return unknown(`Nothing here says ${(met[1] ?? 'when').toLowerCase()} I met ${name.split(' ')[0]}.${first ? ` Our first message is from ${when(first)}.` : ''}`, near);
  }

  // ---------- counts ----------
  if (HOMES.test(text)) {
    const runs = homeRuns(life.homes ?? new Map());
    const places = [...new Set(runs.map((run) => run.place))];
    if (!places.length) return unknown(russian ? 'Мои дома здесь не записаны.' : 'Nothing here says where I lived.');
    const since = runs.map((run) => run.from).sort()[0];
    const n = places.length;
    const say = russian ? `С ${ru.OF_MONTHS[Number(since.slice(5, 7)) - 1]} ${since.slice(0, 4)}, откуда начинаются мои данные: ${many(n, 'место', 'места', 'мест')}, ${joinedRu(places)}.`
      : `${n === 1 ? 'One home' : `${n} homes`} since ${when(since)}, where my data starts: ${joined(places)}.`;
    return answered(say, 'counted', rest.filter((entry) => entry.kind === 'home'));
  }
  const titles = titlesAsked(q, text, life, russian, rest);
  if (titles) return titles;

  if (DECIDE.test(text) && !WHOM.test(text)) return unknown(russian ? 'Это решать мне. Здесь об этом ничего нет.' : 'That one is mine to decide. Nothing here answers it.', rest);
  return null;
}

/** Whether a line has a name as I typed it in the question, with the same capital letter. */
function namesIt(text: string, typed: string): boolean {
  const word = typed.replace(/^(?:my|the)\s+/i, '');
  const at = text.toLowerCase().indexOf(word.toLowerCase());
  return at >= 0 && !/[\p{L}\p{N}]/u.test(text[at - 1] ?? '') && !/[\p{L}\p{N}]/u.test(text[at + word.length] ?? '');
}

// ---------- what I may have forgotten ----------

const TELLS = new Set(['my note', 'diary', 'my line', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'Keep note', 'comment']);
const FORGET_YEARS = 1; // a line this old, before the end of my data, may be forgotten

/** One line of my own from well before now that I may have forgotten: another each day. Never about someone who has
 * died or that I keep out of Today, never from a time I handle with care, never one with hard words. */
export function forgotten(life: LeadLife, marks: Marks, own: Entry[]): Entry | null {
  const told = own.filter((entry) => TELLS.has(entry.kind) && entry.day.length === 10 && entry.day <= life.today);
  const end = told.length ? told[told.length - 1].day : '';
  const before = `${Number(end.slice(0, 4)) - FORGET_YEARS}${end.slice(4)}`;
  const away = [...marks.gone.keys(), ...marks.quiet].map((name) => name.split(' ')[0].toLowerCase());
  const some = told.filter((entry) => {
    if (entry.day > before || marks.care.has(entry.day.slice(0, 4)) || marks.care.has(entry.day.slice(0, 7))) return false;
    if (hurts(entry.text) || entry.text.split(/\s+/).length < 3) return false;
    const low = entry.text.toLowerCase();
    return !away.some((name) => low.includes(name));
  });
  if (!some.length) return null;
  const small = some.filter((entry) => entry.kind !== 'my note'); // what I gave a title I remember better
  if (small.length >= 5) some.splice(0, some.length, ...small);
  const day = Math.floor(Date.parse(`${life.today}T00:00:00Z`) / 86400000);
  return some[(day * 7) % some.length];
}

// ---------- books and shows, with a date and without ----------

const COUNT = re(`${B}how\\s+many${E}|${B}сколько${E}`);
const WHAT = re(`^\\s*(?:what|which)${E}|^\\s*(?:list|show)${E}|^\\s*(?:что|какие)${E}`);
const FILLER = new Set('netflix нетфликс series total far list read finished finish смотрел смотрела посмотрел посмотрела прочитал прочитала читал читала всего сериалов сериалы сериал фильмов книг книги'.split(' '));

/** "How many books have I read", "what have I watched", "what did I watch on Netflix": one total, with how many have no
 * date, instead of two numbers that disagree. */
function titlesAsked(q: Asking, text: string, life: LeadLife, russian: boolean, rest: Entry[]): Reply | null {
  const kind = q.kinds.has('watched') ? 'watched' : q.kinds.has('book read') ? 'book read' : null;
  if (!kind || !life.titles || q.names.some((each) => each.length) || q.places.some(Boolean)) return null;
  if ([...q.kinds].some((one) => one !== kind) || !(COUNT.test(text) || WHAT.test(text))) return null;
  if (q.typed.some((word) => !FILLER.has(word))) return null;
  const { times, vague } = timesIn(text, life.today);
  if (vague || times.length > 1) return null;
  const shows = kind === 'watched';
  const time = times[0] ?? null;
  const monthOf = (day: string) => Number(day.slice(0, 4)) * 12 + (day.length >= 7 ? Number(day.slice(5, 7)) - 1 : 0);
  const inside = (day: string) => !time || (day.length >= 7 ? monthOf(day) >= time[1] && monthOf(day) <= time[2] : monthOf(day) >= time[1] && monthOf(day) + 11 <= time[2]);
  const dated = life.titles.dated.filter((one) => one.shows === shows && inside(one.day));
  const names = new Map(dated.map((one) => [casefold(one.title), one]));
  const undated = time ? [] : life.titles.undated.filter((one) => one.shows === shows && !names.has(casefold(one.title)));
  const total = names.size + undated.length;
  const lines = rest.filter((entry) => entry.kind === kind && inside(entry.day)).slice(0, 3);
  const during = time ? (russian ? ` ${ru.during(time[1], time[2])}` : ` in ${time[0]}`) : '';
  if (/netflix|нетфликс/iu.test(text)) {
    return unknown(russian ? 'Здесь не записано, где я это смотрю.' : 'My data doesn’t say which shows I watched there.', rest.filter((entry) => entry.kind === kind));
  }
  if (!total) return unknown(russian ? `Здесь нет ни одн${shows ? 'ого сериала' : 'ой книги'}${during}.` : `Nothing here says what I ${shows ? 'watched' : 'read'}${during}.`);
  const latest = [...names.values()].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  const none = undated.length;
  if (russian) {
    const noun = shows ? many(total, 'сериал', 'сериала', 'сериалов') : many(total, 'книга', 'книги', 'книг');
    const last = latest.length ? ` Из тех, что с датой, последн${shows ? 'ий' : 'яя'}: ${latest[0].title}.` : '';
    return { ...(answered(`${capital(during ? `${during.trim()} ` : '')}${noun}${none ? `, из них без даты: ${none}` : ''}.${last}`, 'counted', lines, rest.filter((entry) => !lines.includes(entry))) as Extract<Reply, { kind: 'answer' }>), titles: true };
  }
  const noun = `${total} ${shows ? 'show' : 'book'}${total === 1 ? '' : 's'}`;
  const some = none ? (none === total ? (total === 1 ? ', with no date' : ', all with no date') : `, ${none} of them with no date`) : '';
  const last = latest.length ? ` The latest was ${latest[0].title}, in ${when(latest[0].day.slice(0, 7))}.` : '';
  const say = time ? `In ${time[0]} I ${shows ? 'watched' : 'read'} ${total <= 3 ? joined(latest.map((one) => one.title)) : noun}.` : `I ${shows ? 'watched' : 'read'} ${noun}${some}.${last}`;
  return { ...(answered(say, 'counted', lines, rest.filter((entry) => !lines.includes(entry))) as Extract<Reply, { kind: 'answer' }>), titles: true };
}

/** The books and shows of my life for `titlesAsked`, once per life: each with its day, and the ones with no date. */
export type Titles = { dated: { shows: boolean; title: string; day: string }[]; undated: { shows: boolean; title: string }[] };
export function titlesOf(files: Pick<import('./readers.ts').FileLife, 'watched' | 'books' | 'undatedShows' | 'undatedBooks'>, mine: LeadLife['mine']): Titles {
  const dated: Titles['dated'] = [];
  for (const [month, shows] of files.watched) for (const title of shows.keys()) dated.push({ shows: true, title, day: month });
  for (const books of files.books.values()) for (const [day, title] of books) dated.push({ shows: false, title, day });
  const undated: Titles['undated'] = undatedItems(files, mine).map((item) => ({ shows: item.kind === 'show', title: item.title }));
  const left = new Set(undated.map((one) => `${one.shows} ${one.title}`));
  for (const item of undatedItems(files)) {
    const kept = said(mine, mineKey.when(item.kind, item.title));
    if (kept && !left.has(`${item.kind === 'show'} ${item.title}`)) dated.push({ shows: item.kind === 'show', title: item.title, day: kept.split(/[|/]/)[0].trim() });
  }
  return { dated, undated };
}
