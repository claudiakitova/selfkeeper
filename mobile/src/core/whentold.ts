// "When did Leo break his arm?" when I wrote it to Mom that day, «когда Оля вышла замуж» when I wrote it to Anya: the search looks among
// what Leo wrote and what names him in full, and what I told somebody else in small letters, "leo broke his arm", stays unread. Here a
// question about somebody's day is told by the line in which I say it, or in which they say it of themselves, when that line has every
// word of the question, in any form of the verb. A plan is none, nor a memory years later.
//
// In English and Russian. Phone-only.

import { sameName, tidy } from './again.ts';
import { daySaid } from './answers.ts';
import { careHidden, linesWith, stem, words, type Entry, type Marks } from './ask.ts';
import { addDays } from './dates.ts';
import { kinOf } from './kin.ts';
import { linesOf, toldIn } from './kinlines.ts';
import { OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { NOT_DONE } from './mydoing.ts';
import { firstOf } from './names.ts';
import { isPetOf } from './pets.ts';
import { AHEAD } from './thread.ts';
import { chatSaysDied, linesOfDeath, saysDied, them } from './whose.ts';
import * as ru from './words.ts';

const WHEN = /^(?:when|what (?:day|date|month|year)|(?:in|on) what (?:day|month|year)|which (?:day|month|year))(?: exactly)? (?:did|was|were|has|had) (.+)$/u;
const WHEN_RU = /^(?:когда|в каком (?:году|месяце)|какого числа|в какой день)(?: именно)? (.+)$/u;

/** One form for each verb whose past is another word. */
const VERBS = new Map(`break broke broken|buy bought|get got gotten|leave left|come came|go went gone|sell sold|lose lost|win won|fall fell fallen|tell told|give gave given|meet met|see saw seen|write wrote written|begin began begun|send sent|find found|sing sang sung|swim swam|ride rode|drive drove|fly flew flown|run ran|eat ate|sleep slept|feel felt|make made|take took taken|pay paid|catch caught|teach taught|bring brought|build built|steal stole stolen|grow grew|throw threw|speak spoke|wear wore|hold held|keep kept|say said|think thought|stand stood|understand understood|become became|marry married|die died passed
приехал приезжал приехала приезжала приехали приезжали|прилетел прилетал прилетела прилетала прилетели прилетали|уехал уезжал уехала уезжала уехали уезжали|переехал переезжал переехала переезжала переехали переезжали|улетел улетал улетела улетала|пришел приходил пришла приходила пришли приходили|ушел уходил ушла уходила|купил покупал купила покупала купили покупали|сломал ломал сломала ломала|родился рождался родилась|начал начинал начала начинала|закончил заканчивал закончила заканчивала окончил окончила|поступил поступал поступила поступала|заболел болел заболела болела|упал падал упала падала|вернулся возвращался вернулась возвращалась|продал продавал продала продавала|бросил бросал бросила бросала|вышла выходила`.split(/[|\n]/u).flatMap((line): [string, string][] => { const all = line.split(' '); return all.map((one) => [one, all[0]]); }));
const fold = (word: string) => word.toLowerCase().replace(/ё/gu, 'е').replace(/[’‘]/gu, "'");
/** The words of a text, each in one form: "broke" and "breaks" are "break". */
const forms = (text: string): Set<string> => new Set((fold(text).match(/[\p{L}\p{N}']+/gu) ?? []).flatMap((word) => { const base = VERBS.get(word); return base ? [stem(base)] : words(word); }));

/** What the same event is called in a calendar: "Dale retirement party" is the day Dale retired. */
const EVENTS: [asks: RegExp, says: RegExp][] = [
  [/(?<!\p{L})(?:get|got|gotten) married|(?<!\p{L})(?:marry|married|wed)(?!\p{L})|замуж|женил|поженил|расписал/u, /(?<!\p{L})(?:wedding|married|свадьб\p{L}+|роспись|бракосочетани\p{L}+)(?!\p{L})/iu],
  [/(?<!\p{L})retired?(?!\p{L})|на пенсию/u, /(?<!\p{L})(?:retirement|retires|на пенсию|пенси\p{L}+)(?!\p{L})/iu],
  [/(?<!\p{L})graduated?(?!\p{L})|(?:за|о)кончил|выпустил/u, /(?<!\p{L})(?:graduation|commencement|graduates|выпускн\p{L}+|вручение диплом\p{L}+)(?!\p{L})/iu],
];
const NOT_IT = /(?<!\p{L})(?:gift|present|dress|shower|rehearsal|invitation|rsvp|save the date|anniversary|suit|cake|planning|подарок|платье|годовщин\p{L}+|приглашени\p{L}+|репетици\p{L}+)(?!\p{L})/iu;

const SMALL = new Set("i me my he she they it we his her their its him them the a an this that to at in on of for with from by up out off down and or get got be been being is am are first last time latest ever finally again actually really exactly then day я мы мой моя мое мои мне меня он она они его ее их ему ей свой свою свое свои себе себя в во на с со к ко у о об по за из от до и а же ли бы первый последний раз впервые уже вообще был была было были это тот та".split(' '));
const MEMORY = /(?<!\p{L})(?:remember\p{L}*|years? ago|months? ago|weeks? ago|last (?:year|month|summer|winter)|when|помн\p{L}+|назад|в прошлом|прошлым|когда)(?!\p{L})/iu;
const OF_ME = /(?<!\p{L})(?:i|i'm|i've|me|my|we|я|меня|мне|мы|нас|мой|моя|мо[её]|мою)(?!\p{L})/iu;
const TURN = 45; // days: what is told within them is one event

export function whenITold(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply | null {
  if (reply.kind === 'unknown' ? reply.settled : reply.kind !== 'answer' || reply.sure || !['chats', 'post', 'mine', 'note', 'diary'].includes(reply.from)) return null;
  const russian = ru.isCyrillic(question);
  const asked = (russian ? WHEN_RU : WHEN).exec(tidy(question))?.[1];
  if (!asked || (russian && !/\p{L}(?:л|ла|ли|ло|лся|лась|лись|лось)(?!\p{L})|умер(?!\p{L})/u.test(asked))) return null;
  const typed = (fold(asked).match(/[\p{L}\p{N}']+/gu) ?? []).map((word) => word.replace(/'s$/u, ''));
  // whose day it is: one of my family, or somebody I write with
  const kinWord = typed.find((word) => kinOf(word) !== null);
  const kin = kinWord ? kinOf(kinWord) : null;
  const known = life.people.filter(({ name, group }) => !group && !marks.quiet.has(name));
  const named = typed.map((word) => ({ word, who: word.length > 2 ? known.filter(({ name }) => sameName(firstOf(name), word) || isPetOf(firstOf(name), word)) : [] })).find(({ who }) => who.length > 0);
  if (!named && !kin) return null;
  const who = named?.who ?? [];
  const nameWord = named?.word ?? kinWord;
  const its = [...forms(typed.filter((word) => word !== nameWord && !SMALL.has(word)).join(' '))];
  // "When did Leo call?" is asked of the calls, and one common word is no event
  if (!its.length || /^(?:call|text|write|say|tell|text|messag|звон|пис|сказ|говор|born|die|род|умер)/u.test(its[0]) || /(?<!\p{L})(?:last|first|последн\p{L}+|перв\p{L}+|впервые) /u.test(tidy(question)) && its.length < 2) return null;
  const hide = careHidden(marks, question, life.today);
  const known_ = new Map<string, boolean>(); // each word is looked at once, and not in each line it is in
  const isThem = (word: string): boolean => { let is = known_.get(word); if (is === undefined) known_.set(word, (is = isOne(word))); return is; };
  const isOne = (word: string) => who.some(({ name }) => word.length > 2 && (sameName(firstOf(name), word) || isPetOf(firstOf(name), word)));
  const has = (text: string) => { const all = forms(text); return its.every((one) => all.has(one)); };
  const says = (text: string) => has(text) && !NOT_DONE.test(text) && !AHEAD.test(text) && !MEMORY.test(text);
  const names = (text: string) => (text.match(/\p{L}+/gu) ?? []).some((word) => isThem(word));
  // the lines that have the first of its words, in any form of it, by the index: the rest are not read
  const stems = [its[0], ...[...VERBS].filter(([, base]) => stem(base) === its[0]).flatMap(([word]) => words(word))];
  const maybe = kin && !named ? null : new Set([false, true].flatMap((chats) => linesWith(life.found, stems, chats)));
  const lines = (maybe ? life.found.filter((entry) => maybe.has(entry)) : linesOf(kin!, life, hide))
    .filter((entry) => {
      if (entry.day.length !== 10 || entry.day > life.today || hide?.(entry)) return false;
      if (entry.kind === 'calendar') return !(kin && !named) && says(entry.text) && names(entry.text);
      if (entry.kind !== 'chat') return OWN.has(entry.kind) && says(entry.text) && ((kin && !named) || names(entry.text));
      const told = toldIn(entry.text);
      if (!told) return false;
      if (kin && !named) return says(told.words) || says(told.mine);
      if (says(told.mine) && names(told.mine)) return true;
      // "I broke my arm", from them
      return told.by !== null && !told.group && who.some(({ name }) => name === told.by) && OF_ME.test(told.words) && says(told.words);
    })
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  if (!lines.length) {
    const event = EVENTS.find(([asks]) => asks.test(fold(asked)));
    const on = event && !(kin && !named) ? life.found.filter(({ kind, day, text }) => kind === 'calendar' && day.length === 10 && day <= life.today && event[1].test(text) && !NOT_IT.test(text) && names(text)).sort((a, b) => (a.day < b.day ? -1 : 1))[0] : undefined;
    return on && !hide?.(on) ? { kind: 'answer', say: phrase(on, russian), from: 'calendar', lines: [], rest: [], sure: true } : null;
  }
  const first = /(?<!\p{L})(?:first|перв\p{L}+|впервые)(?!\p{L})/u.test(tidy(question));
  // of several times the latest, and of what is told about it the first line
  const last = lines[lines.length - 1].day;
  let at = first ? 0 : lines.length - 1;
  while (!first && at > 0 && lines[at - 1].day >= addDays(lines[at].day, -TURN)) at -= 1;
  const line = lines[at];
  const more = lines.filter((entry: Entry) => entry !== line && entry.day <= last);
  return { kind: 'answer', say: phrase(line, russian), from: line.kind === 'chat' ? 'chats' : line.kind === 'calendar' ? 'calendar' : 'mine', lines: more.slice(0, 3), rest: more.slice(3), sure: true };
}

const NO_BIRTHDAY = /^(?:(.+?)['’]s birthday isn['’]t in my data|Дня рождения (.+) нет в моих данных|(.+): дня рождения нет в моих данных)/u;
const BIRTHDAY = /(?<!\p{L})(?:birthday|b-?day|день рождения|дня рождения|др)(?!\p{L})/iu;
/** "Owen birthday" in my calendar, when Owen has no chat of his own: everybody else's the search knows by their chat. */
export function birthdayInCalendar(question: string, reply: Reply, life: LeadLife): Reply | null {
  if (reply.kind !== 'unknown') return null;
  const found = NO_BIRTHDAY.exec(reply.why);
  const name = found?.slice(1).find(Boolean);
  if (!name || name.includes(' ') || kinOf(name)) return null;
  const russian = ru.isCyrillic(question);
  const lines = life.found.filter(({ kind, day, text }) => {
    if (kind !== 'calendar' || day.length !== 10 || !BIRTHDAY.test(text)) return false;
    const rest = (text.replace(BIRTHDAY, ' ').match(/\p{L}+/gu) ?? []).filter((word) => word !== 's');
    return rest.length === 1 && /^\p{Lu}/u.test(rest[0]) && (sameName(rest[0].replace(/s$/u, ''), name.replace(/s$/u, '')) || isPetOf(name, rest[0]));
  });
  const days = new Set(lines.map(({ day }) => day.slice(5)));
  if (days.size !== 1) return null; // a party on the Saturday after is not the day
  if (linesOfDeath(life.found).some((entry) => (entry.kind === 'chat' ? chatSaysDied(entry.text, them([name])) : OWN.has(entry.kind) && saysDied(entry.text, them([name]))))) return null;
  const [first] = lines;
  const [month, day] = [Number(first.day.slice(5, 7)), Number(first.day.slice(8, 10))];
  const who = name.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
  return { kind: 'answer', sure: true, from: 'calendar', say: russian ? `${who}: день рождения ${daySaid(month, day, true)}, это из моего календаря.` : `${who}'s birthday is on ${daySaid(month, day)}, from my calendar.`, lines: lines.slice(0, 3), rest: [] };
}
