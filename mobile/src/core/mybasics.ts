// What anybody would ask about themselves first: "Do I want kids?", "Do I believe in God?",
// "Who was my first love?", "What was my worst job?", "What was the first country I went to?". A line that only shares a word with the question
// answered them: a quote from a film for the kids. And the languages I learn (mytongues.ts tells them).
//
// In English and Russian. Phone-only.

import { careHidden, type Entry, type Marks } from './ask.ts';
import { asWords, linesOfThings, thingsIn, whomIn } from './closest.ts';
import { fromThere } from './everydaylists.ts';
import { asSaid, OWN, partsOf } from './iwrote.ts';
import { dateOf, fromOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { headOf } from './nearest.ts';
import { everyJob } from './workedat.ts';
import * as ru from './words.ts';

const nothing = (why: string, rest: Entry[] = []): Reply => ({ kind: 'unknown', why, rest, sure: true, settled: true });
const told = (say: string, from: 'chats' | 'mine' | 'work' | 'trips' | 'note' | 'data', lines: Entry[]): Reply => ({ kind: 'answer', from, say, lines: lines.slice(0, 3), rest: lines.slice(3, 8), sure: true, ruled: true });
const newestFirst = (a: Entry, b: Entry) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0);
const joined = (each: string[], russian: boolean) => (each.length > 1 ? `${each.slice(0, -1).join(', ')} ${russian ? 'и' : 'and'} ${each[each.length - 1]}` : each[0]);

// ---------- the languages ----------

const NAMES: [RegExp, string, string][] = ([
  ['english|англи[йи]ск\\p{L}+', 'English', 'английский'], ['russian|русск(?:ий|ого|ом|ому)', 'Russian', 'русский'], ['ukrainian|украинск(?:ий|ого|ом)', 'Ukrainian', 'украинский'], ['spanish|испанск(?:ий|ого|ом)', 'Spanish', 'испанский'],
  ['french|французск(?:ий|ого|ом)', 'French', 'французский'], ['german|немецк(?:ий|ого|ом)', 'German', 'немецкий'], ['italian|итальянск(?:ий|ого|ом)', 'Italian', 'итальянский'], ['portuguese|португальск(?:ий|ого|ом)', 'Portuguese', 'португальский'],
  ['turkish|турецк(?:ий|ого|ом)', 'Turkish', 'турецкий'], ['polish|польск(?:ий|ого|ом)', 'Polish', 'польский'], ['georgian|грузинск(?:ий|ого|ом)', 'Georgian', 'грузинский'], ['armenian|армянск(?:ий|ого|ом)', 'Armenian', 'армянский'], ['hebrew|иврит\\p{L}*', 'Hebrew', 'иврит'],
  ['arabic|арабск(?:ий|ого|ом)', 'Arabic', 'арабский'], ['chinese|mandarin|китайск(?:ий|ого|ом)', 'Chinese', 'китайский'], ['japanese|японск(?:ий|ого|ом)', 'Japanese', 'японский'], ['korean|корейск(?:ий|ого|ом)', 'Korean', 'корейский'], ['latin|латын\\p{L}+', 'Latin', 'латынь'],
] as const).map(([is, en, inRussian]) => [new RegExp(`(?<!\\p{L})(?:${is})(?!\\p{L})(?! (?:food|restaurant|movie|film|coffee|tea|visa|lira|residen|citizen|embassy|consulate|кофе|чай|ресторан|фильм))`, 'iu'), en, inRussian]);
const LEARNS = /(?<!\p{L})(?:i(?:'m| am| was|'ve been)? (?:\p{L}+ ){0,2}?(?:learn(?:ing|ed|t)?|study(?:ing)?|studied|speak|spoke|practic(?:e|ed|ing)|started|took)|(?:my|a|an) (?:\p{L}+ )?(?:lessons?|class|course|teacher|tutor)|(?:вы|по)?уч(?:у|ил|ила|усь)|занимаюсь|занимал\p{L}+|говорю (?:на|по)|урок\p{L}*|курс\p{L}*|занятия)(?!\p{L})/iu;

/** What I learn or learned besides the languages I write in (`known`), the most written about first, with the newest line of each. */
export function learnedTongues(life: LeadLife, known: readonly string[], hide: ((entry: Entry) => boolean) | null | undefined): { en: string; inRussian: string; line: Entry }[] {
  const by = new Map<string, Entry[]>();
  for (const entry of life.found) {
    if (!OWN.has(entry.kind) || entry.day > life.today || hide?.(entry)) continue;
    for (const part of partsOf(entry.text)) {
      if (!LEARNS.test(part)) continue;
      for (const [is, en] of NAMES) if (is.test(part) && !known.includes(en)) by.set(en, [...(by.get(en) ?? []), entry]);
    }
  }
  const inRussian = new Map(NAMES.map(([, en, name]) => [en, name]));
  return [...by].filter(([, lines]) => lines.length > 1 || headOf(lines[0].text)).sort((a, b) => b[1].length - a[1].length).slice(0, 4)
    .map(([en, lines]) => ({ en, inRussian: inRussian.get(en) ?? en, line: [...lines].sort(newestFirst)[0] }));
}

// ---------- children, God ----------

/** What I think of a thing one is for or against: asked, and said in a line of mine. */
const STANDS: { asks: RegExp; says: RegExp; none: string; noneRu: string }[] = [
  {
    asks: /^(?:do i (?:really |still )?want (?:to have )?(?:kids|children|a child|a baby)|did i (?:ever )?want (?:to have )?(?:kids|children|a child|a baby)|хочу ли я (?:детей|ребенка|завести детей)|я хочу (?:детей|ребенка)|хотел[аи]? ли я (?:детей|ребенка))$/iu,
    says: /(?<!\p{L})(?:want(?:ed|ing)?|desire|wish(?:ed)? for|ready for|not having|don't want|never wanted)(?: \p{L}+){0,3} (?:kids|children|a child|a baby)(?!\p{L})|(?<!\p{L})(?:childfree|child-free)|(?<!\p{L})(?:захотел|хочу|хотел|хочется|хотелось)\p{L}*(?: \p{L}+){0,2} (?:детей|ребенка|ребёнка|родить)(?!\p{L})|чайлдфри/iu,
    none: 'Nothing here says whether I want kids.', noneRu: 'Здесь не сказано, хочу ли я детей.',
  },
  {
    asks: /^(?:do i believe in god|am i (?:religious|a believer|an atheist)|did i believe in god|верю ли я в бога|я верю в бога|верующ\p{L}+ ли я|я (?:верующ|атеист)\p{L}*)$/iu,
    says: /(?<!\p{L})i(?:'m| am| was| have (?:always )?been| became)(?: \p{L}+){0,3} (?:atheist|agnostic|religious|believer)(?!\p{L})|(?<!\p{L})i (?:[\p{L}']+ ){0,2}believed? in god(?!\p{L})|(?<!\p{L})(?:не )?верю в бога(?!\p{L})|(?<!\p{L})я (?:\p{L}+ ){0,3}(?:атеист|агностик|верующ|неверующ)\p{L}*/iu,
    none: 'Nothing here says whether I believe in God.', noneRu: 'Здесь не сказано, верю ли я в Бога.',
  },
];

function whereIStand(q: string, life: LeadLife, hide: ((entry: Entry) => boolean) | null | undefined): Reply | null {
  const one = STANDS.find(({ asks }) => asks.test(q));
  if (!one) return null;
  const russian = ru.isCyrillic(q);
  const says = (part: string) => one.says.test(part) && !/\?\s*$/u.test(part) && !/(?<!\p{L})(?:she|he|they|you|она|он|они|ты|вы)(?!\p{L})/iu.test(part.slice(0, one.says.exec(part)?.index ?? 0));
  const its = life.found.filter((entry) => OWN.has(entry.kind) && entry.day <= life.today && !hide?.(entry) && partsOf(entry.text).some(says)).sort(newestFirst);
  if (!its.length) return nothing(russian ? one.noneRu : one.none);
  return told(fromThere(its[0], says, one.says, russian), fromOf(its[0]) === 'note' ? 'note' : 'mine', its);
}

// ---------- the first one ----------

const FIRST = /^(?:who was my (?:very )?first (?<a>love|crush|boyfriend|girlfriend|husband|wife|boss|teacher|friend|best friend|roommate)|when was my (?:very )?first (?<b>love|crush|boyfriend|girlfriend)|кто был[аи]? мо(?:й|я|ей|им) перв(?:ый|ая|ой|ым) (?<c>любов\p{L}+|пар(?:ень|нем)|мужчин\p{L}+|муж(?:ем)?|девушк\p{L}+|жен\p{L}+|начальник\p{L}*|учител\p{L}+|друг(?:ом)?|подруг\p{L}+)|кто (?:моя первая любовь|мой первый парень))$/iu;
const FIRST_IS: [RegExp, string][] = [
  [/^(?:love|crush|любов)/iu, 'first (?:true |real |great )?(?:love|crush)|fell in love for the first time|перв(?:ая|ой|ую) (?:\\p{L}+ )?любов\\p{L}+|впервые влюбил\\p{L}*'], [/^(?:boyfriend|пар(?:ень|н))|мужчин/iu, 'first (?:\\p{L}+ )?boyfriend|перв(?:ый|ого|ым) (?:\\p{L}+ )?(?:парень|парня|парнем|мужчин\\p{L}+|бойфренд\\p{L}*)'],
  [/^(?:girlfriend|девушк)/iu, 'first (?:\\p{L}+ )?girlfriend|перв(?:ая|ой|ую) (?:\\p{L}+ )?девушк\\p{L}+'], [/^(?:husband|муж)/iu, 'first (?:husband|marriage)|перв(?:ый|ого|ым) муж\\p{L}*|ex-husband|бывш\\p{L}+ муж\\p{L}*'], [/^(?:wife|жен)/iu, 'first (?:wife|marriage)|перв(?:ая|ой|ую) жен\\p{L}+|ex-wife'],
  [/^(?:boss|начальник)/iu, 'first boss|перв(?:ый|ого|ым|ая) начальни\\p{L}+'], [/^(?:teacher|учител)/iu, 'first teacher|перв(?:ый|ая|ой|ую) учител\\p{L}+'], [/^(?:best friend|friend|друг|подруг)/iu, 'first (?:best )?friend|перв(?:ый|ая) (?:друг|подруг\\p{L}+)'], [/^roommate/iu, 'first roommate'],
];

function theFirst(q: string, life: LeadLife, hide: ((entry: Entry) => boolean) | null | undefined): Reply | null {
  const asked = FIRST.exec(q);
  if (!asked) return null;
  const russian = ru.isCyrillic(q);
  const whom = asked.groups?.a ?? asked.groups?.b ?? asked.groups?.c ?? (/любовь/iu.test(q) ? 'любовь' : 'парень');
  const is = FIRST_IS.find(([one]) => one.test(whom))?.[1];
  if (!is) return null;
  const re = new RegExp(`(?<!\\p{L})(?:my |the |мо\\p{L}+ )?(?:${is})(?!\\p{L})`, 'iu');
  const says = (part: string) => re.test(part) && !/(?<!\p{L})(?:his|her|their|его|ее|её|их) first|\?\s*$/iu.test(part);
  const its = life.found.filter((entry) => OWN.has(entry.kind) && entry.day <= life.today && !hide?.(entry) && partsOf(entry.text).some(says)).sort((a, b) => Number(says(headOf(b.text))) - Number(says(headOf(a.text))) || newestFirst(b, a));
  if (!its.length) return nothing(russian ? 'Здесь об этом ничего не сказано.' : `Nothing here says who my first ${whom.toLowerCase()} was.`);
  return told(fromThere(its[0], says, re, russian), fromOf(its[0]) === 'note' ? 'note' : 'mine', its);
}

// ---------- the worst job ----------

const WHICH_JOB = /^(?:what (?:was|is) my (?<a>best|worst|favou?rite|least favou?rite) job|which job (?:was|is) (?:my |the )?(?<b>best|worst|favou?rite)|which job did i (?:like|love|hate) (?:the )?most|какая (?:у меня )?(?:была )?(?:моя )?(?:сам\p{L}+ )?(?:лучш|худш|плох|любим)\p{L}+ (?:была )?работа(?: у меня)?(?: была)?)$/iu;

function whichJob(q: string, life: LeadLife, hide: ((entry: Entry) => boolean) | null | undefined): Reply | null {
  if (!WHICH_JOB.test(q)) return null;
  const russian = ru.isCyrillic(q);
  const jobs = everyJob(life.found.filter((entry) => entry.kind === 'LinkedIn' && entry.day <= life.today && !hide?.(entry)));
  if (jobs.length < 2) return null;
  const firms = [...new Set(jobs.map(({ at }) => at))].reverse();
  const some = firms.length > 6 ? `${firms.slice(0, 6).join(', ')}${russian ? ` и ещё ${firms.length - 6}` : ` and ${firms.length - 6} more`}` : joined(firms, russian);
  return nothing(russian ? `Какая из них такая, могу сказать только я. Мои работы здесь: ${some}.` : `Which one it was, only I can say. My jobs here: ${some}.`, [...jobs].reverse().map(({ line }) => line).slice(0, 5));
}

// ---------- the first time abroad ----------

const FIRST_ABROAD = /^(?:what (?:was|is) the first (?:foreign )?country (?:that )?i (?:ever )?(?:visited|went to|was in|traveled to|saw)|when (?:was the first time i went|did i first (?:go|travel)|was i first) abroad|what was my first (?:trip abroad|foreign country)|(?:какая|в какой) (?:была )?(?:моя )?перв(?:ая|ой) (?:страна|стране|заграничная поездка)(?:,? (?:где|в которой|в которую|куда) я (?:был|побывал|поехал|съездил)\p{L}?)?|когда я (?:впервые|в первый раз) (?:был|поехал|съездил|выехал|оказал)\p{L}* за (?:границ\p{L}+|рубеж\p{L}*))$/iu;

function firstAbroad(q: string, life: LeadLife): Reply | null {
  if (!FIRST_ABROAD.test(q) || life.countries?.().changed) return null; // my own list of countries knows it better (countries.ts)
  const russian = ru.isCyrillic(q);
  const homes = [...(life.homes ?? [])].sort(([a], [b]) => (a < b ? -1 : 1));
  const trips = [...(life.trips ?? [])].filter(({ start }) => start <= life.today).sort((a, b) => (a.start < b.start ? -1 : 1));
  if (!trips.length) return null;
  const homeAt = (day: string): string | null => { const [, town] = homes.filter(([month]) => month <= day.slice(0, 7)).pop() ?? homes[0] ?? []; return town ? life.countryOf?.(town) ?? null : null; };
  const first = trips.find(({ start, countries }) => { const home = homeAt(start); return !!home && countries.length > 0 && countries.some((one) => one !== home); });
  if (!first) return null;
  const land = first.countries.filter((one) => one !== homeAt(first.start));
  const towns = first.places.filter((town) => land.includes(life.countryOf?.(town) ?? '')).slice(0, 3);
  const where = land.map((one) => (russian ? ru.placeRu(one) : one));
  const at = towns.length ? ` (${towns.map((town) => (russian ? ru.placeRu(town) : town)).join(', ')})` : '';
  const month = dateOf(first.start.slice(0, 7), russian);
  return told(russian ? `Моя первая поездка за границу здесь: ${joined(where, true)}${at}, ${month}.` : `My first trip abroad here: ${joined(where, false)}${at}, in ${month}.`, 'trips', life.found.filter((entry) => entry.kind === 'trip' && entry.day === first.start));
}

// ---------- why I didn't, what I thought of it: when no other rule found it ----------

const WHY_NOT = /^(?:why (?:didn't|did not|couldn't|could not|haven't|have not|never did) (?:i|we)|why did (?:i|we) not|how come (?:i|we) (?:didn't|never)) (?:ever |finally )?(?:make it to|get to|go to|come to|travel to|fly to|end up (?:in|at)|see|visit|take|buy|get|rent|finish|watch|read|try|join|keep|like|stay in|move to|go) (?<what>.+)$|^почему (?:я|мы) (?:так и )?не (?:поехал|пошл|пошел|попал|доехал|дошл|купил|взял|снял|досмотрел|дочитал|стал|осталась|остал|сходил|съездил)\p{L}* (?:в |на |до |к )?(?<ru>.+)$/iu;
const DID_NOT = /(?<!\p{L})(?:didn't|did not|couldn't|could not|never (?:got|went|made)|gave up|cancel(?:l?ed)?|decided against|changed my mind|(?<!\p{L})не (?:\p{L}+ )?(?:поехал|пошл|пошел|попал|доехал|дошл|купил|взял|снял|досмотрел|дочитал|стал|смог|вышл|получил|сходил|съездил)\p{L}*|отменил\p{L}*|передумал\p{L}*)(?!\p{L})/iu;
const spelled = (question: string) => question.replace(/(?<!\p{L})(did|could|have|was|were|do|does)nt(?!\p{L})/giu, "$1n't");

export function whyNot(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = spelled(asSaid(question));
  const asked = WHY_NOT.exec(q)?.groups;
  const what = asked?.what ?? asked?.ru;
  if (!what) return null;
  const words = asWords(what).split(' ');
  if (words.length > 6) return null;
  const whos = whomIn(words, life, marks);
  const { things } = thingsIn(words.join(' '), words, whos);
  if (!things.length || things.length > 4) return null;
  const at = linesOfThings(things, life.found);
  const hide = careHidden(marks, question, life.today);
  const its = life.found.filter((entry) => OWN.has(entry.kind) && entry.day <= life.today && at.every((one) => (one.get(entry) ?? 0) >= 0.8) && !hide?.(entry) && partsOf(entry.text).some((part) => DID_NOT.test(part)))
    .sort((a, b) => Number(b.kind === 'my note') - Number(a.kind === 'my note') || newestFirst(a, b));
  if (!its.length) return null;
  const russian = ru.isCyrillic(q);
  // the sentence that says I didn't, and the one after it, which often says why
  const parts = partsOf(its[0].text);
  const i = parts.findIndex((part) => DID_NOT.test(part));
  const said = [parts[i], /(?<!\p{L})(?:because|since|as|so|потому|из-за|так как)(?!\p{L})/iu.test(parts[i]) ? '' : parts[i + 1] ?? ''].filter(Boolean).join(' ').replace(/[;:,]+$/u, '');
  const day = dateOf(its[0].day, russian);
  const some = said.split(/\s+/u).length > 45 ? `${said.split(/\s+/u).slice(0, 45).join(' ')}…` : said;
  return told(russian ? `${day}, мои слова: «${some.replace(/[.]+$/u, '')}».` : `${its[0].day.length === 10 ? 'On' : 'In'} ${day} I wrote: ${some}`, fromOf(its[0]) === 'note' ? 'note' : 'mine', its);
}

const THOUGHT = /^(?:what did i think (?:of|about)|did i (?:like|enjoy|love)|how did i (?:like|find)|was i impressed (?:by|with)) (?:the (?:movie|film|book|show|series|play) )?(?<what>.+)$|^(?:как мне|понравил(?:ся|ась|ось|ись) ли мне|мне понравил(?:ся|ась|ось|ись)|что я (?:думаю|подумал[аи]?|понял[аи]?) (?:о|об|про|в)|какое (?:у меня )?(?:было )?впечатление от) (?:(?:фильм|книг|сериал|спектакл|кин)\p{L}* )?(?<ru>.+)$/iu;
const TRIED = /(?<!\p{L})(?:watched|saw|seen|read|finished|tried|listened|(?:по|до|от)?смотрел[аи]?|(?:про|до)?читал[аи]?|дочитал[аи]?|прочел|прочла|попробовал[аи]?|послушал[аи]?|посмотрела)(?!\p{L})/iu;

export function whatIThought(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  const asked = THOUGHT.exec(q)?.groups;
  const what = (asked?.what ?? asked?.ru)?.replace(/^(?:the|a|an) /iu, '');
  if (!what || what.split(' ').length > 4) return null;
  const russian = ru.isCyrillic(q);
  // a title may be in either alphabet: "Paddington" and «Паддингтона»
  const names = what.split(' ').filter((word) => word.length > 3).map((word) => ru.typedName(word));
  if (!names.length || whomIn(asWords(what).split(' '), life, marks).length) return null;
  const has = (part: string) => { const words = part.match(/\p{Lu}[\p{L}'-]{3,}/gu) ?? []; return names.every((one) => words.some((word) => ru.nameHasTyped(word, one))); };
  const hide = careHidden(marks, question, life.today);
  const its = life.found.filter((entry) => OWN.has(entry.kind) && entry.day <= life.today && !hide?.(entry) && TRIED.test(entry.text) && partsOf(entry.text).some((part) => TRIED.test(part) && has(part))).sort(newestFirst);
  if (!its.length) return null;
  const is = (part: string) => TRIED.test(part) && has(part);
  const parts = partsOf(its[0].text);
  const i = parts.findIndex(is);
  // what I thought comes right after it
  const said = parts.slice(i, i + 3).join(' ').split(/\s+/u);
  return told(phrase({ ...its[0], text: said.join(' ') }, russian), 'mine', its);
}

/** All of it, asked before the search. */
export function myBasics(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  const hide = careHidden(marks, question, life.today);
  return whyNot(question, life, marks) ?? whereIStand(q, life, hide) ?? theFirst(q, life, hide) ?? whichJob(q, life, hide) ?? firstAbroad(q, life);
}
