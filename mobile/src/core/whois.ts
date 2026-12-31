// Who somebody is to me when I never said it on their page: "Who is Leo?" from a line of my own like "my husband Leo", "Leo is my husband"
// or "Leo and I got married", «мой муж Лео», «Мы с Лео поженились». Without it the answer was how much we wrote, and the phone's AI made a
// story of whatever lines had the name in them.
//
// Only what the words say plainly. "My friend's husband Leo", "my mother-in-law Anna", "I wish Leo was my brother" are nobody's word for it,
// and a list ("my sister, Leo and Dad") isn't read at all. Nothing of someone I parted from, or of an old love. In English and Russian.
// Phone-only.

import { sameName } from './again.ts';
import type { Entry } from './ask.ts';
import { MONTH_NAMES, when } from './dates.ts';
import { atOnce } from './insteps.ts';
import { kinOf } from './kin.ts';
import type { LeadLife } from './lead.ts';
import { lostBy } from './over.ts';
import * as ru from './words.ts';

/** `love`: true while we are together; `then`: true of the time I wrote it; the rest stays. */
type Role = { role: string; en: string; ru?: string; mine: string; as?: 'love' | 'then' };
const KIN_RU: Record<string, string> = { Mom: 'моя мама', Dad: 'мой папа', Grandma: 'моя бабушка', Grandpa: 'мой дедушка', Sister: 'моя сестра', Brother: 'мой брат' };
const ROLES: Role[] = [
  { role: 'husband', en: 'husband|hubby', ru: 'муж(?:а|у|ем|е)?', mine: 'мой муж', as: 'love' }, { role: 'wife', en: 'wife|wifey', ru: 'жен(?:а|ы|е|у|ой)', mine: 'моя жена', as: 'love' },
  { role: 'boyfriend', en: 'boyfriend|bf', ru: 'пар(?:ень|ня|ню|нем|не)', mine: 'мой парень', as: 'love' }, { role: 'girlfriend', en: 'girlfriend|gf', ru: 'девушк(?:а|и|е|у|ой)', mine: 'моя девушка', as: 'love' },
  { role: 'partner', en: 'partner', mine: 'мой партнёр', as: 'love' }, { role: 'fiancé', en: 'fianc[eé]', ru: 'жених(?:а|у|ом|е)?', mine: 'мой жених', as: 'love' }, { role: 'fiancée', en: 'fianc[eé]e', ru: 'невест(?:а|ы|е|у|ой)', mine: 'моя невеста', as: 'love' },
  { role: 'son', en: 'son', ru: 'сын(?:а|у|ом|е|ок|очек)?', mine: 'мой сын' }, { role: 'daughter', en: 'daughter', ru: 'доч(?:ь|ери|ерью|ка|ки|ке|ку|кой)', mine: 'моя дочь' },
  { role: 'aunt', en: 'aunt|auntie', ru: 'тет(?:я|и|е|ю|ей|ушк\\p{L}+)', mine: 'моя тётя' }, { role: 'uncle', en: 'uncle', ru: 'дяд(?:я|и|е|ю|ей|юшк\\p{L}+)', mine: 'мой дядя' },
  { role: 'cousin', en: 'cousin', mine: 'моя родня' }, { role: 'nephew', en: 'nephew', ru: 'племянник(?:а|у|ом|е)?', mine: 'мой племянник' }, { role: 'niece', en: 'niece', ru: 'племянниц(?:а|ы|е|у|ей)', mine: 'моя племянница' },
  { role: 'best friend', en: 'best friend|bff|bestie', ru: 'лучш\\p{L}+ (?:друг|подруг)\\p{L}*', mine: 'из лучших друзей' }, { role: 'friend', en: 'friend|buddy', ru: 'друг(?:а|у|ом|е)?|подруг(?:а|и|е|у|ой)', mine: 'из моих друзей' },
  { role: 'boss', en: 'boss|manager', ru: 'начальни(?:к|ц)\\p{L}*', mine: 'с моей работы', as: 'then' }, { role: 'colleague', en: 'colleague|coworker|co-worker', ru: 'коллег(?:а|и|е|у|ой)', mine: 'с моей работы', as: 'then' },
  { role: 'roommate', en: 'roommate|flatmate|housemate', mine: 'из соседей по квартире', as: 'then' }, { role: 'neighbor', en: 'neighbou?r', ru: 'сосед(?:а|у|ом|е|к\\p{L}+)?', mine: 'из моих соседей', as: 'then' },
  { role: 'classmate', en: 'classmate', ru: 'однокласс\\p{L}+|однокурс\\p{L}+', mine: 'из моей учёбы', as: 'then' }, { role: 'teacher', en: 'teacher|professor', ru: 'учител\\p{L}+|преподавател\\p{L}+', mine: 'из моих учителей', as: 'then' },
];
const whole = ROLES.map((one) => ({ ...one, is: new RegExp(`^(?:${one.en}${one.ru ? `|${one.ru}` : ''})$`, 'iu') }));
/** What a word after "my" calls somebody: a role above or a family word. */
export function called(word: string): { role: string; mine: string; as?: Role['as'] } | null {
  const plain = word.replace(/ё/gu, 'е');
  const found = whole.find(({ is }) => is.test(plain));
  if (found) return found;
  const kin = kinOf(plain);
  return kin && KIN_RU[kin] ? { role: ru.isCyrillic(word) ? kin.toLowerCase() : word.toLowerCase(), mine: KIN_RU[kin] } : null;
}

const NAME = "(\\p{Lu}[\\p{L}-]+)(?: (\\p{Lu}[\\p{L}-]+))?";
export const DEAR = '(?:(?:dear|beloved|lovely|wonderful|sweet|older|elder|younger|big|little|twin|oldest|youngest|дорог\\p{L}+|любим\\p{L}+|родн\\p{L}+|старш\\p{L}+|младш\\p{L}+) )*';
// «свой» is no word of mine: «Аня пришла со своим мужем» has Anya's husband
export const MY = "(?:[Mm]y|MY|[Мм]о(?:й|я|его|ему|им|ей|ю|ём|ем))";
const WORD = '((?:best|лучш\\p{L}+) \\p{L}+|[\\p{L}]+(?:-worker)?)';
/** "my husband Leo", «моя сестра Аня» */
const MINE_FIRST = new RegExp(`(?<![\\p{L}'’-])${MY} ${DEAR}${WORD} ${NAME}`, 'gu');
/** "Leo is my husband", «Лео мой муж», "Leo (my husband)". Side by side only in Russian and at the start: "I told Anna my mom is sick" is no word
 * for Anna. "Leo is my sister Anna's husband" ends in somebody else. */
const NAME_FIRST = new RegExp(`(?:(?<![\\p{L}'’-])${NAME}(?: is (?:(?:now|officially) )?| \\(| ?[—–] ?(?:это )?| это )|(?<=^|[.!?\\n] ?)${NAME} (?=[Мм]о))${MY} ${DEAR}${WORD}(?![\\p{L}'’-])(?! in[ -]law| \\p{Lu})`, 'gu');
/** "Leo and I got married", "I married Leo", «Мы с Лео поженились», «Я вышла замуж за Лео» */
const ONE = `${NAME}(?![\\p{L}'’-]| \\p{Lu}|,? (?:and|и) \\p{Lu})`; // "I married Leo's brother" and "Married Leo and Anna today" have no husband of mine
const WED = [
  new RegExp(`(?<![\\p{L}'’-])${NAME} and I (?:(?:finally|officially|just|also) )?(?:got )?married(?!\\p{L})`, 'gu'),
  new RegExp(`(?:^|(?<=[.!:;] ))(?:I (?:(?:finally|officially|just) )?)?(?:[Gg]ot )?[Mm]arried (?:to )?${ONE}`, 'gu'),
  new RegExp(`(?<!\\p{L})[Мм]ы с(?:о)? ${NAME} (?:(?:наконец|официально) )?(?:поженились|расписались)`, 'gu'),
  new RegExp(`(?:^|(?<=[.!:;] ))(?:Я )?(?:[Вв]ышла замуж за|[Жж]енился на) ${ONE}`, 'gu'),
];
/** A sentence that doesn't say it is so, or not of that day. */
const UNSURE = /(?<!\p{L})(?:if|wish|like|as though|dream(?:ed|t|s)?|imagin\p{L}+|pretend\p{L}*|not|never|\p{L}+n['’]t|joke\p{L}*|jok(?:ed|ing)|says?|thinks?|thought|almost|was|used to|если|будто|словно|как|сон|сн\p{L}{3,}|не|чуть|почти|был|была|раньше)(?!\p{L})|\?/iu;
const ANOTHER_DAY = /(?<!\p{L})(?:ago|anniversary|before|after|since|when|until|will|would|going|should|want\p{L}*|years?|this|last|next|назад|годовщин\p{L}*|когда|до|после|лет|год\p{L}*|будем|хо\p{L}+|скоро|потом|the day|that day|remember\p{L}*|officiant|officiat\p{L}*|день,? когда|помн\p{L}+|(?:in|on|в) (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|январ|феврал|март|апрел|ма[йяе]|июн|июл|август|сентябр|октябр|ноябр|декабр)\p{L}*)(?!\p{L})|\d{2}/iu;
/** A post that looks back: whatever it tells isn't of its own day. */
const LOOKS_BACK = /throwback|(?<!\p{L})(?:tbt|flashback|on this day|in this day|memories|воспоминани\p{L}+|в этот день)(?!\p{L})/iu;
/** My line that a marriage or a love of mine is over, whoever it was. "Anna's divorce" is hers. */
const IT_ENDED = /(?<!\p{L})(?:(?:my|our|the) (?:\p{L}+ )?(?:divorce|separation|breakup|break-up)|(?<!(?:'s|s'|his|her|their|your) (?:\p{L}+ )?)divorce (?:papers|is|was|went|got|finali[sz]ed)|I(?:'m| am|'ve| have)? (?:\p{L}+ )?(?:divorced|separated)|(?:we|We)(?:'re| are|'ve| have)? (?:\p{L}+ )?(?:divorced|divorcing|separated|separating|split up|broke up|broken up|getting (?:a )?divorced?)|my ex(?:[- ](?:husband|wife|boyfriend|girlfriend|partner))?|(?:мы|я) (?:\p{L}+ )?(?:развел\p{L}+|в разводе|разводимся|развожусь|расстал\p{L}+|разошлись)|(?:мой|наш|нашего|моего|после) развод\p{L}*|мо\p{L}+ бывш\p{L}+)(?!\p{L})/iu;
/** "My husband" with no name to it. Months of these after "we broke up" say that the marriage goes on, and that such a line may be about
 * somebody else: then only a divorce ends it, or a line that says it of my husband. */
const MY_SPOUSE = /(?<!\p{L})(?:(?:my|my dear|with my) (?:husband|wife|hubby)|мо(?:й|его|ему|им|[её]м) муж\p{L}{0,2}|с мужем|мо(?:я|ей|ю) жен\p{L}{1,2}|с женой)(?!\p{L})/iu;
const STILL_MARRIED = 3;
const OF_A_MARRIAGE = /divorc|развод|разв[её]л|husband|wife|marriage|(?<!\p{L})(?:муж|жен|брак)/iu;
/** Words that only start a sentence with a capital letter, or stand where a name would. */
const NO_NAME = /^(?:The|This|That|And|But|Then|She|He|We|You|They|It|My|Our|Today|Yesterday|Now|So|Who|What|When|И|А|Но|Это|Мой|Моя|Он|Она|Мы|Вы|Ты|Сегодня|Теперь|Только|Опять|Снова|Наш|Наша|Вот|Как|Так|Если|Когда|Потом|Уже|Ещё|Еще)$/u;

type Said = { first: string; last: string | null; entry: Entry; called: ReturnType<typeof called>; wed: boolean };
type Kept = { said: Said[]; /** a wedding of ours told of another day, "five years since Leo and I got married" */ weddings: { first: string; last: string | null }[]; /** the last day a line of mine says a love is over */ ended: string; /** the same of a marriage */ divorced: string };
const KEPT = new WeakMap<Entry[], Kept>();
/** Somebody else's words in my line: "Anna wrote “my husband Leo is late”". */
const inQuotes = (text: string, at: number) => /[“«][^”»]*$/u.test(text.slice(0, at)) || (text.slice(0, at).split('"').length % 2 === 0 && text.includes('"', at));
const sentenceAt = (text: string, at: number, end: number) => {
  const from = Math.max(...['.', '!', '?', '\n', ';'].map((one) => text.lastIndexOf(one, at - 1))) + 1;
  const until = /[.!?\n;]/u.exec(text.slice(end));
  return text.slice(from, until ? end + until.index + 1 : undefined);
};

/** Every line of mine that says who a name is to me, read once for a life. */
const saidIn = (found: Entry[], own: ReadonlySet<string>): Kept => {
  let its = KEPT.get(found);
  if (!its) KEPT.set(found, (its = atOnce(saidSteps(found, own))));
  return its;
};
/** The same ahead of a question, with stops (readahead.ts). */
export function* readRoles(found: Entry[], own: ReadonlySet<string>): Generator<void, void> {
  if (KEPT.has(found)) return;
  const its = yield* saidSteps(found, own);
  KEPT.set(found, its);
}
function* saidSteps(found: Entry[], own: ReadonlySet<string>): Generator<void, Kept> {
  const kept: Said[] = [];
  const weddings: Kept['weddings'] = [];
  let ended = '';
  let divorced = '';
  let goesOn = false;
  const since = new Set<string>(); // the months in which I said "my husband" after that
  let n = 0;
  for (const entry of found) {
    if (!own.has(entry.kind)) continue;
    if (++n % 50 === 0) yield;
    const { text } = entry;
    const add = (match: RegExpMatchArray, first: string, last: string | undefined, role: ReturnType<typeof called>, wed: boolean, plainly = false) => {
      if (NO_NAME.test(first) || (!role && !wed) || inQuotes(text, match.index!)) return;
      const sentence = plainly ? '' : sentenceAt(text, match.index!, match.index! + match[0].length); // "my husband Leo didn't come" says it whatever follows
      if (wed && !UNSURE.test(sentence.replace(match[0], ' '))) weddings.push({ first, last: last && !NO_NAME.test(last) ? last : null });
      if (UNSURE.test(sentence.replace(match[0], ' ')) || (wed && (ANOTHER_DAY.test(sentence) || LOOKS_BACK.test(text)))) return;
      kept.push({ first, last: last && !NO_NAME.test(last) ? last : null, entry, called: role, wed });
    };
    if (/my |мо[йяеию]|сво[йяеию]/iu.test(text)) {
      for (const match of text.matchAll(MINE_FIRST)) add(match, match[2], match[3], called(match[1]), false, true);
      for (const match of text.matchAll(NAME_FIRST)) add(match, match[1] ?? match[3], match[2] ?? match[4], called(match[5]), false);
    }
    if (entry.day > ended && /divorc|separat|split|br[eo]a?k|(?<!\p{L})ex(?!\p{L})|разв[её]л|развод|развож|расст|разош|бывш/iu.test(text)) {
      const said = text.replace(/ё/gu, 'е').replace(/’/gu, "'");
      const end = IT_ENDED.exec(said);
      if (end) ended = entry.day;
      if (end && (!goesOn || OF_A_MARRIAGE.test(sentenceAt(said, end.index, end.index + end[0].length)))) { divorced = entry.day; since.clear(); }
    }
    if (divorced && entry.day > divorced && /husband|hubby|wife|муж|жен/iu.test(text)) {
      const its = MY_SPOUSE.exec(text);
      if (its && !inQuotes(text, its.index) && !UNSURE.test(sentenceAt(text, its.index, its.index + its[0].length))) since.add(entry.day.slice(0, 7));
      if (since.size >= STILL_MARRIED) [divorced, goesOn] = ['', true];
    }
    if (/married|поженил|расписал|замуж|женился/iu.test(text)) for (const pattern of WED) for (const match of text.matchAll(pattern)) add(match, match[1], match[2], null, true);
  }
  return { said: kept, weddings, ended, divorced };
}

/** Whether a name can be somebody's at all, by a first letter: thousands of names are asked, and a whole look at each takes long. */
const likely = (name: string, word: string): boolean => ru.isCyrillic(name) !== ru.isCyrillic(word) || name.toLowerCase().split(/[^\p{L}\p{N}]+/u).some((part) => part[0] === word[0].toLowerCase());
const MUCH_MORE = 10; // times the messages of anyone else with that first name: then the first name alone is theirs
const FRESH = 550; // days: what I called an old love, or a boss, is said as of now only this long
const daysBetween = (from: string, to: string) => (Date.parse(to.slice(0, 10).padEnd(10, '-01').slice(0, 10)) - Date.parse(from.length === 10 ? from : from.length === 7 ? `${from}-01` : `${from}-01-01`)) / 86_400_000;

/** Every word my own lines have for `name`, old loves and weddings of another day too: what they were to me shuts out what a chat makes of them
 * (oneplace.ts). Nothing when that first name is another's as well. */
export function spokenRoles(life: LeadLife, name: string, own: ReadonlySet<string>): { role: string | null; wed: boolean }[] {
  const { said, weddings } = saidIn(life.found, own);
  const parts = name.split(/\s+/u);
  const them = life.people.find((one) => one.name === name && !one.group);
  let mostly: boolean | undefined;
  const is = ({ first, last }: { first: string; last: string | null }) => {
    if (last !== null && parts.length > 1) return (likely(parts[0], first) && sameName(parts[0], first) && sameName(parts.at(-1) as string, last)) || (sameName(name, first) && sameName(parts[0], last));
    return likely(parts[0], first) && sameName(parts[0], first) && (mostly ??= life.people.every((one) => one.group || one.name === name || !likely(one.name, parts[0]) || !sameName(one.name, parts[0]) || one.messages * MUCH_MORE <= (them?.messages ?? 0)));
  };
  return [...said.filter(is).map(({ called: role, wed }) => ({ role: role?.role ?? null, wed })), ...weddings.filter(is).map(() => ({ role: null, wed: true }))];
}

export type WhoTheyAre = { say: string; role: string | null; lines: Entry[]; /** a note has our wedding */ wed?: boolean };

/** Who `name` is to me by my own lines, as a sentence, with the lines that say so; null when none does. */
export function whoByMyWords(life: LeadLife, name: string, own: ReadonlySet<string>, russian: boolean, gone: boolean, hide?: ((entry: Entry) => boolean) | null): WhoTheyAre | null {
  const them = life.people.find((one) => one.name === name && !one.group);
  if (!them || (!gone && lostBy(life.mine, name) !== null)) return null;
  const parts = name.split(/\s+/u);
  const { said, ended, divorced } = saidIn(life.found, own);
  // "my brother James" isn't Tom James; with a last name either may come first
  const named = said.filter(({ first, last }) => (likely(parts[0], first) && sameName(parts[0], first)) || (last !== null && likely(parts[0], last) && sameName(name, first) && sameName(parts[0], last)));
  if (!named.length || life.parted?.(name)) return null; // nearly everybody: the rest looks at all the people, or a whole chat, for each of them
  const others = life.people.filter((one) => !one.group && one.name !== name && likely(one.name, parts[0]) && sameName(one.name, parts[0]));
  const mostly = others.every((one) => one.messages * MUCH_MORE <= them.messages);
  // "my mom Anna" while Mom writes to me as "Mom": that Anna is another one
  const taken = (role: string) => { const kin = kinOf(role); return kin !== null && kinOf(name) === null && life.people.some((one) => !one.group && one.name !== name && kinOf(one.name) === kin); };
  const about = named.filter(({ last, entry, called: is, wed }) => {
    if (hide?.(entry) || (is && taken(is.role)) || (wed || is?.role === 'husband' || is?.role === 'wife' ? entry.day <= divorced : is?.as === 'love' && entry.day <= ended)) return false;
    return last ? (parts.length > 1 ? sameName(name, last) : others.length === 0 || mostly) : mostly;
  });
  if (!about.length) return null;
  // a newer line calls somebody else my husband: one I write with, or call that more than once. "My husband Bertrand" may stand in a story I kept
  const spouses = said.filter(({ called: is }) => is && /^(?:husband|wife)$/u.test(is.role));
  const real = (first: string) => spouses.filter((other) => sameName(first, other.first)).length > 1 || life.people.some((one) => !one.group && likely(one.name, first) && sameName(one.name, first));
  const another = (one: Said) => spouses.some((other) => other.entry.day > one.entry.day && !sameName(parts[0], other.first) && real(other.first));
  const newest = life.people.reduce((had, { last }) => (last > had ? last : had), '');
  const fresh = (day: string) => daysBetween(day, newest || life.today) <= FRESH;
  const byDay = [...about].sort((a, b) => (a.entry.day < b.entry.day ? 1 : -1));
  const wed = byDay.find((one) => one.wed) ?? null;
  // the latest word for them, and one that says more than "friend" before it
  const words = byDay.filter((one) => one.called && (one.called.as !== 'love' || gone || fresh(them.last)));
  const spouse = words.find((one) => /^(?:husband|wife)$/u.test(one.called!.role) && !another(one));
  const word = spouse ?? words.find((one) => !/^(?:(?:best )?friend|husband|wife)$/u.test(one.called!.role) && !(one.called!.as === 'love' && (wed || !fresh(one.entry.day)))) ?? words.find((one) => /^(?:best )?friend$/u.test(one.called!.role)) ?? null;
  const together = wed && (gone || fresh(them.last)) && !another(wed) ? wed : null;
  if (!word && !together) return null;
  const parted: string[] = [];
  const day = (entry: Entry) => entry.day;
  if (word) {
    const { role, mine, as } = word.called!;
    const then = as === 'then' && !fresh(day(word.entry));
    const at = day(word.entry);
    const month = at.length >= 7 ? `${MONTH_NAMES[Number(at.slice(5, 7)) - 1]} ${at.slice(0, 4)}` : at;
    if (russian) parted.push(`${name}: ${mine}${then ? ` (${ru.date(when(at.slice(0, 7)))})` : ''}.`);
    else parted.push(then ? `In ${month} I called ${name} my ${role}.` : `${name} ${gone ? 'was' : 'is'} my ${role}.`);
  }
  if (together) {
    const at = day(together.entry);
    const on = at.length === 10 ? `on ${when(at)}` : `in ${when(at)}`;
    if (russian) parted.push(word ? `Мы поженились ${ru.date(when(at))}.` : `${ru.declines(name) ? `Мы с ${ru.personRu(name, 2)}` : `${name}: мы`} поженились ${ru.date(when(at))}.`);
    else parted.push(`${word ? 'We' : `${name} and I`} got married ${on}.`);
  }
  return { say: parted.join(' '), role: word?.called?.role ?? null, wed: together !== null, lines: [...new Set([word?.entry, together?.entry].filter((one): one is Entry => !!one))] };
}

/** "Who is my husband?" when nobody's page says it: the one my own lines call that; null when they name nobody, or more than one. */
export function whoIsMy(role: string, life: LeadLife, own: ReadonlySet<string>, hide?: ((entry: Entry) => boolean) | null): string | null {
  const names = new Set<string>();
  // "Leo and I got married" says it as well as "my husband Leo"
  if (role === 'husband' || role === 'wife') {
    const wed = [...new Set(saidIn(life.found, own).said.filter(({ wed: is }) => is).map(({ first }) => first))];
    for (const { name, group } of wed.length ? life.people : []) if (!group && wed.some((first) => likely(name, first) && sameName(name, first)) && whoByMyWords(life, name, own, false, false, hide)?.wed) names.add(name);
    if (names.size === 1) return [...names][0];
    names.clear();
  }
  // the lines of that word first, then the people: thousands of names against every line is slow on a phone
  const firsts = [...new Set(saidIn(life.found, own).said.filter(({ called: is }) => is?.role === role).flatMap(({ first, last }) => (last ? [first, last] : [first])))];
  if (!firsts.length) return null;
  for (const { name, group } of life.people) if (!group && firsts.some((first) => likely(name, first) && sameName(name, first)) && whoByMyWords(life, name, own, false, false, hide)?.role === role) names.add(name);
  return names.size === 1 ? [...names][0] : null;
}
