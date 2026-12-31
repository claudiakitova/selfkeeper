// What the nearest lines (nearest.ts) are looked for by. A question is read whole here: no word that says what is asked may get lost on the
// way. The rules that answer (closest.ts) take less: a word of two letters («др», "ny"), a town that is called like a friend, a cat nobody
// writes to, a number and a day are nothing they search by, and "what did Hugo find" had nothing left to look for but his name. Each part
// is then looked for in every form and in both languages at once (twotongues.ts), by the word index.
//
// Phone-only.

import { linesWith, words as stemsOf, type Entry, type Marks } from './ask.ts';
import { placeAsked } from './again.ts';
import { alike, byLetter, EMPTY, GROUPS, inGroup, isNamed, rootOf, thingsIn, whomIn, type Thing } from './closest.ts';
import type { LeadLife } from './lead.ts';
import { readNamed } from './nameslip.ts';
import { firstOf } from './names.ts';
import { cases } from './pets.ts';
import type { Who } from './relatives.ts';
import { formsNear, isShortWord, otherTongue, readTable, rowsOf, saysIt, soundOf, stemsIn } from './twotongues.ts';
import { inTheirOrder, mayBeHeard, mayBeLike, more, readSounds, readVocabulary, vocabularyOf, whole } from './vocabulary.ts';
import * as ru from './words.ts';

export type Part = Thing & {
  /** its rows in the table of both languages */
  rows: ReturnType<typeof rowsOf>;
  russian: boolean;
  /** every name of a place, in both languages: «Новый Орлеан» is both words together, and no other word is it */
  place: string[][] | null;
  /** a name, as it is written: "Mark" is no "marks" */
  name: RegExp | null;
  /** 1, and less for a word that says little */
  worth: number;
  /** its consonants, when no table has it, and what a word that sounds the same is worth */
  sound: string | null;
  heard: number;
  /** what was meant, when no line has what was typed; and what tells it without the word: "architect" of a job */
  meant: Set<string> | null;
  known: Map<string, number>;
};

/** Words that say how, how much or when, and stand in any line: they are heard, and never decide. */
const FAINT = new Set(`
раньше почти кроме один одна одно одну одного одной чего хотя всего больше меньше уже подряд числа число сначала вместо каждый каждая каждое каждую обычно иногда
вдруг просто именно например примерно около совсем другой другая другое другие прошлый прошлая прошлое прошлом прошлой также тоже зато пока чуть столько весь вся
опять однажды наконец вместе
through around keep keeps kept cant cannot since because cause one ones own each every another other else instead besides except before after almost already usually sometimes
suddenly really actually exactly exact maybe probably anymore during while until till whole both either neither together off per such same via without within behind
come came coming comes`.trim().split(/\s+/));
/** Words the rules leave out, which are all there is in "what did Hugo find" or «где Вера». */
const LAST_RESORT = new Map(`find:find found:find finds:find like:like likes:like liked:like gone:died left:left called:call calls:call want:want wants:want wanted:want name:name saying:say made:made makes:made making:made
нашла:нашел нашел:нашел найти:нашел хочет:хочет хотела:хочет хотел:хочет зовут:зовут`.split(/\s+/).map((one) => one.split(':') as [string, string]));
/** A question word typed in a hurry is nothing to look for. */
const SLIP = /^(?:whn|wen|wehn|wat|wht|wut|whta|wher|were|whre|hw|hwo|whos|wich|whch|dd|ddi|kagda|когд|кагда|када|кода|чо|че|шо|скока|скок)$/u;
/** «Что нового у Веры» asks for nothing that is called new. */
const WHATS_NEW = /(?<!\p{L})(?:что|чего) (?:там )?нового(?!\p{L})/u;
/** Two letters, or a name for it, that stand for a word every line may write out. */
const SHORT: [RegExp, string][] = [
  [/(?<!\p{L})(?:др|днюх\p{L})(?!\p{L})/gu, 'рождения'], [/(?<!\p{L})нг(?!\p{L})/gu, 'новогодний'], [/(?<!\p{L})(?:hbd|b-?day|birth day)(?!\p{L})/gu, 'birthday'],
  [/(?<!\p{L})(?:new york(?: city)?|nyc|нью ?йорк)(?=\p{L}{0,2}(?!\p{L}))/gu, 'york'], [/(?<!\p{L})united states(?!\p{L})/gu, 'usa'], [/(?<!\p{L})united kingdom(?!\p{L})/gu, 'britain'], [/(?<!\p{L})(?:t shirt|tee shirt)(?!\p{L})/gu, 'tshirt'],
];
/** Asked how old somebody is: told by a birthday. */
const HOW_OLD = /(?<!\p{L})(?:how old|what age|whats? .{1,20} age|сколько (?:\p{L}+ )?(?:лет|годиков|исполн\p{L}+|стукн\p{L}+)(?! (?:я|мы|назад|как))|какой возраст|возраст)(?!\p{L})/u;
/** «сколько лет длился ремонт», "how old is the milk" has no birthday. */
const NO_AGE = /(?<!\p{L})(?:длил\p{L}+|прошл\p{L}+|работа\p{L}+|вместе|жив[уеё]\p{L}*|женат\p{L}*|замуж\p{L}*|встреча\p{L}+|дружим|знаком\p{L}*)(?!\p{L})/u;
const APP = /^(?:telegram|instagram|whatsapp|facebook|messenger|twitter|tiktok|viber|youtube|linkedin|tinder|netflix|spotify|(?:телеграм|инстаграм|ватсап|вотсап|фейсбук|твиттер|тикток|вайбер|ютуб)\p{L}{0,2}|инст\p{L}|телег\p{L})$/u;
const TO_A_PLACE = /^(?:in|to|from|at|near|around|в|во|на|из|до|по|с|со|через|under)$/u;
/** Fewer messages than these with somebody called like a town, and the town is meant; in a long life, somebody I hardly wrote with may be a shop or a bot. */
const A_FRIEND = 60;
const HARDLY = 20;

const ASKS_JOB = /^(?:(?:so|and|а|и|ну) )*(?:what (?:do|does|did|is|was|kind)|whats?|who(?:'?s| is)?|кем|чем|кто|какая|\p{L}+ (?:кем|чем|кто)|профессия)(?!\p{L})/u;
const ASKS_WHERE = /(?<!\p{L})(?:where (?:does|do|is|are|did) .*(?:live|living|from|now|move|stay)|where(?:'s| is) \p{L}+(?: (?:now|these days|living))?$|(?:где|куда) .*(?:жив\p{L}*|сейчас|щас|теперь|переехал\p{L}?|уехал\p{L}?)|откуда)(?!\p{L})/u;
let trade: Set<string> | undefined;
/** What people are by their work, in both languages. */
const trades = (): Set<string> => (trade ??= new Set(stemsOf(`engineer architect nurse teacher professor doctor surgeon dentist pharmacist psychologist lawyer accountant designer developer programmer analyst driver chef cook baker barista waiter waitress
bartender hairdresser barber plumber electrician carpenter mechanic builder manager director journalist editor writer photographer musician singer artist actor actress dancer scientist physicist chemist biologist economist translator
salesman realtor farmer firefighter policeman officer soldier pilot captain sailor consultant recruiter secretary librarian janitor veterinarian coach trainer student retired
инженер архитектор медсестра учитель учительница преподаватель профессор врач хирург стоматолог фармацевт психолог юрист адвокат бухгалтер дизайнер разработчик программист аналитик водитель повар пекарь бариста официант официантка
бармен парикмахер сантехник электрик плотник механик строитель менеджер директор журналист редактор писатель фотограф музыкант певец певица художник художница актер актриса ученый физик химик биолог экономист переводчик
продавец риелтор фермер пожарный полицейский офицер солдат военный летчик пилот капитан моряк консультант рекрутер секретарь библиотекарь уборщица ветеринар тренер студент студентка пенсионер пенсионерка`)));
let town: string[][] | undefined;
/** The countries and towns everybody knows, of one word and no other meaning. */
const towns = (): string[][] => (town ??= [...new Set(ru.PLACES.flatMap(([russian, english]) => [...russian, ...english]).filter((name) => /^\p{L}{4,}$/u.test(name)).flatMap((name) => stemsOf(name)))].map((stem) => [stem]));
const plainName = (name: string): string => name.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
/** Every way to write the places a question names, each as its words together. A name that is a word too («Чита») is only what was typed. */
const waysOf = (known: string[]): string[][] => ru.PLACES.filter(([, english]) => known.includes(english[0])).flatMap(([russian, english]) => [...english, ...russian.filter((name) => !name.endsWith('*')), ...russian.filter((name) => /[бвгджзклмнпрстфх]$/u.test(name)).map((name) => `${name}е`)]).map((name) => stemsOf(plainName(name))).filter((way) => way.length > 0);

/** Whom a question names, without a town, a firm, an app, or a word that only stands with a capital letter in my lines. */
function people(everybody: Who[], words: string[], life: LeadLife, marks: Marks, places: Set<string>): Who[] {
  const wrote = (one: string): number => life.people.find(({ name }) => name === one)?.messages ?? 0;
  return everybody.flatMap((who): Who[] => {
    if (who.me || who.kin || who.of || !isNamed(who)) return [who];
    const word = who.said.replace(/'s$/u, '');
    // «у Веры», and my chat with her is called "Vera"
    const name = who.name ?? life.people.find((one) => !one.group && !marks.quiet.has(one.name) && ru.isCyrillic(one.name) !== ru.isCyrillic(word) && [who.first ?? word, word].some((said) => ru.sameName(firstOf(one.name), said)))?.name;
    if (!name || APP.test(word) || (wrote(name) < HARDLY && life.found.length > 20000)) return []; // looked for as a word
    if (stemsOf(word).some((stem) => places.has(stem)) && (wrote(name) < A_FRIEND || TO_A_PLACE.test(words[who.from - 1] ?? ''))) return [];
    return [who.name ? who : { ...who, name, first: firstOf(name) }];
  });
}

const SUFFIX = /^(?:e?ment|t?ion|ation|e[rd]|or|ing|al|ness|ly|it|iv|anc|enc|abl|ful)$/u;

/** The day of a month: "october 8", «8 октября», "the 8th of may", «8 числа». Its number is no number of anything. */
const A_DAY = /(?<!\p{L})(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec) (?:the )?\d{1,2}(?:st|nd|rd|th)?(?!\d)|(?<!\d)\d{1,2}(?:st|nd|rd|th)?(?: of)? (?:january|february|march|april|may|june|july|august|september|october|november|december)(?!\p{L})|(?<!\d)\d{1,2}(?:-?го)? (?:январ|феврал|март|апрел|ма|июн|июл|август|сентябр|октябр|ноябр|декабр|числ)[а-я]{1,2}(?!\p{L})|(?<!\p{L})(?:on the|the) \d{1,2}(?:st|nd|rd|th)(?!\p{L})/gu;
const A_TIME_NAME = /^(?:january|february|march|april|may|june|july|august|september|october|november|december|(?:mon|tues|wednes|thurs|fri|satur|sun)day|christmas|easter|thanksgiving|halloween|new|year|рождество|пасха)/u;
/** A name as it is written: "Mark" and "Mark's", «Веры» and «Вере». One that is a word too («Роза»), or that I write with a word's endings
 * ("marked"), needs its capital letter: "I mark every jar" is nobody. */
function asWritten(word: string, russian: boolean, found: Entry[]): RegExp {
  const isWord = rowsOf(word).length > 0 || (!russian && new RegExp(`(?<!\\p{L})${word}(?:s|ed|ing)(?!\\p{L})`, 'u').test([false, true].flatMap((chats) => linesWith(found, stemsOf(word), chats)).slice(0, 400).map(({ text }) => text).join('\n')));
  const first = isWord ? word[0].toUpperCase() : `[${word[0]}${word[0].toUpperCase()}]`;
  const rest = russian ? `(?:${[...new Set([word, ...cases(word)])].map((one) => one.slice(1).replace(/е/gu, '[её]')).join('|')})` : `${word.slice(1)}(?:['’]s)?`;
  return new RegExp(`(?<!\\p{L})${first}${rest}(?!\\p{L})`, 'u');
}

/** Whether my lines have the word as it is typed: then one that only sounds like it in the other alphabet may be another. */
const isSaid = (thing: Thing, found: Entry[]): boolean => {
  const { roots, starts } = vocabularyOf(found);
  return [...(roots.get(thing.root) ?? []), ...(starts.get(thing.stem.slice(0, 3)) ?? [])].some((word) => alike(thing.stem, thing.root, [], word) >= 0.8);
};

/** Everything a question can be looked for by: whom it names, and each word that says something. */
export function lookedFor(said: string, life: LeadLife, marks: Marks, asked = ''): { q: string; whos: Who[]; /** the names in it, whether or not they are looked for as somebody */ named: (string | undefined)[]; parts: Part[]; age: boolean; /** what the rules take from the same question (holds.ts), and which part each of them is, -1 for none */ rules: { thing: Thing; part: number }[] } {
  const q = SHORT.reduce((text, [is, word]) => text.replace(is, word), said);
  const words = q.split(' ');
  const { stems: places, known } = placeAsked(q);
  const everybody = whomIn(words, life, marks);
  const whos = people(everybody, words, life, marks, places);
  const asWord = new Set(everybody.filter((who) => isNamed(who) && !whos.some(({ from }) => from === who.from)).map(({ from }) => from));
  const dates = new Set([...q.matchAll(A_DAY)].flatMap(([its]) => its.match(/\d+/gu) ?? []));
  // a word with a capital letter in the middle of a question is a name
  const capital = new Set([...asked.matchAll(/(?<=[\p{Ll}\d,] )\p{Lu}\p{Ll}+/gu)].map(([word]) => low(word)).filter((word) => !EMPTY.has(word) && !A_TIME_NAME.test(word)));
  const things = thingsIn(q, words, whos).things.filter(({ stem, number }) => !SLIP.test(stem) && !(number && dates.has(number)) && !(stem === 'нов' && WHATS_NEW.test(q)));
  const taken = (n: number) => whos.some((who) => isNamed(who) && n >= who.from && n <= who.to);
  const put = (stem: string): void => { if (stem && !things.some((one) => one.stem === stem)) things.push({ stem, root: rootOf(stem), groups: GROUPS.filter((group) => inGroup(stem, group)), number: null }); };
  words.forEach((word, n) => {
    if (taken(n)) return;
    if ((word.length < 4 && isShortWord(word) && !EMPTY.has(word)) || asWord.has(n)) put(stemsOf(word.replace(/'s$/u, ''))[0] ?? word);
    // the rules read an anniversary as "dating", which loses the word itself
    if (/^(?:годовщин\p{L}*|anniversar\p{L}+)$/u.test(word)) put(stemsOf(word)[0]);
  });
  // somebody of my family whom I write no chat with: «бабушка», "my uncle"
  const kin = whos.filter((who) => who.kin && !who.name && !who.first).map((who) => stemsOf(who.said.replace(/'s$/u, ''))[0] ?? '');
  const alone = !things.length;
  for (const one of kin) put(one);
  const age = HOW_OLD.test(q) && !NO_AGE.test(q);
  const born = ru.isCyrillic(q) ? 'рожден' : stemsOf('birthday')[0];
  if (age) put(born);
  if (!things.length) words.forEach((word, n) => { const its = LAST_RESORT.get(word); if (its && !taken(n)) put(stemsOf(its)[0] ?? ''); });
  const typed = new Map(words.flatMap((word) => stemsOf(word).slice(0, 1).map((stem): [string, string] => [stem, word])));
  const names = new Set(everybody.filter((who) => asWord.has(who.from)).map((who) => who.said.replace(/'s$/u, '')));
  const parts = things.map((thing): Part => {
    const russian = ru.isCyrillic(thing.stem);
    const word = typed.get(thing.stem) ?? thing.stem;
    const own = known.length > 1 ? placeAsked(word) : { known, stems: places }; // "from Rome to Paris"
    const place = !thing.number && places.has(thing.stem) ? waysOf(own.known.length ? own.known : known) : null;
    const isName = !place && !thing.number && (names.has(word) || capital.has(word));
    const rows = thing.number || isName ? [] : rowsOf(word);
    const sound = !thing.number && !rows.length && !place && word.length > 4 ? soundOf(word) : null;
    return {
      ...thing, ...(isName ? { groups: [] } : {}), rows, russian, place, name: isName ? asWritten(word, russian, life.found) : null, known: new Map(), meant: null,
      worth: FAINT.has(word) ? 0.25 : !alone && kin.includes(thing.stem) ? 0.5 : age && thing.stem === born ? 0.6 : 1,
      sound: sound && sound.length > 2 ? sound : null, heard: sound && isSaid(thing, life.found) ? 0.5 : LIKE.sound,
    };
  });
  // "what does Hugo do", «где сейчас Вера»: told by a line that names a trade, or a town
  const somebody = whos.some((who) => isNamed(who));
  if (somebody && ASKS_JOB.test(q)) for (const part of parts) if (/^(?:job|work|professi|работ|професс)/u.test(part.stem)) part.meant = trades();
  if (somebody && ASKS_WHERE.test(q) && !places.size) parts.push({ stem: '@where', root: '@where', groups: [], number: null, rows: [], russian: ru.isCyrillic(q), place: towns(), name: null, worth: 1, sound: null, heard: 0, meant: null, known: new Map() });
  // a town of two words is one place, and is counted once
  const once = parts.filter((part, i) => !part.place || known.length > 1 || !parts.some((other, n) => n < i && other.place));
  for (const part of once) if (!part.number && !part.place && !part.meant && !part.name && !part.rows.length && !part.groups.length && part.worth === 1) { const its = slipOf(typed.get(part.stem) ?? part.stem, part.stem, linesOf(part, life.found).size, life.found); if (its) { part.rows = its.rows; part.meant = its.meant; } part.known.clear(); }
  const typedWords = said.split(' ');
  const rules = thingsIn(said, typedWords, whomIn(typedWords, life, marks)).things.map((thing) => ({ thing, part: once.findIndex((part) => part.stem === thing.stem) }));
  return { q, whos, named: everybody.map(({ name }) => name), parts: once, age, rules };
}

/** How much a word of a line is this part of the question: 1 the very word, a little less for the same in the other language. */
export function howLike(part: Part, stem: string): number {
  let how = part.known.get(stem);
  if (how === undefined) part.known.set(stem, (how = alikeIn(part, stem)));
  return how;
}
function alikeIn(part: Part, stem: string): number {
  const how = alike(part.stem, part.root, part.groups, stem);
  if (how >= 0.8) return how;
  if (part.meant?.has(stem) || otherTongue(part.rows, stem, part.russian)) return LIKE.tongue;
  if (!part.russian && !part.name && stem.length !== part.stem.length) {
    const [short, long] = stem.length < part.stem.length ? [stem, part.stem] : [part.stem, stem];
    if (short.length > 4 && long.startsWith(short) && SUFFIX.test(long.slice(short.length))) return 0.8; // "retire" and "retirement"
  }
  if (part.sound && how < part.heard && soundsLike(part, stem)) return part.heard;
  return how;
}
/** How much a text has of a part of the question. `stems`: its words as the index keeps them. */
export function hasIt(part: Part, text: string, stems: readonly string[]): number {
  if (part.number) return new RegExp(`(?<!\\d)${part.number}(?!\\d)`, 'u').test(text) ? 1 : 0;
  if (part.place) return part.place.some((way) => way.every((stem) => stems.includes(stem))) ? (stems.includes(part.stem) ? 1 : LIKE.tongue) : 0;
  let best = 0;
  let says: boolean | undefined;
  for (const stem of stems) {
    const how = howLike(part, stem);
    if (how <= best) continue;
    // the index keeps two words as one where only the text tells them apart
    if (how === LIKE.tongue && !part.meant?.has(stem) && !(says ??= saysIt(part.rows, text, part.russian))) continue;
    if (part.name && how >= 0.8 && !part.name.test(text)) continue;
    best = how;
  }
  return best;
}
/** Which of the parts a word may be at all, by how it begins, by its root and by the rows of the table: a long message has forty parts, a word of a
 * line is one of them or none, and each word of fifteen hundred lines is held against them. `other`: parts that a word of the other alphabet may
 * be by its sound. `any`: parts that have to be asked about every word. */
type May = { begins: Map<string, number[]>; roots: Map<string, number[]>; same: Map<string, number[]>; letters: Map<string, number[]>; other: { russian: number[]; english: number[] }; any: number[]; alone: number[]; known: Map<string, number[] | null> };
const MAY = new WeakMap<Part[], May>();
function mayOf(parts: Part[]): May {
  let may = MAY.get(parts);
  if (may) return may;
  MAY.set(parts, (may = { begins: new Map(), roots: new Map(), same: new Map(), letters: new Map(), other: { russian: [], english: [] }, any: [], alone: [], known: new Map() }));
  for (const [i, part] of parts.entries()) {
    if (part.number || part.place) { may.alone.push(i); continue; }
    if (part.meant) { may.any.push(i); continue; }
    more(may.same, part.stem, i);
    more(may.roots, part.root, i);
    if (part.stem.length > 4) more(may.begins, part.stem.slice(0, 5), i);
    for (const letter of byLetter(part.groups).keys()) more(may.letters, letter, i);
    for (const stem of stemsIn(part.rows)) more(may.same, stem, i);
    if (part.sound) may.other[part.russian ? 'english' : 'russian'].push(i);
  }
  return may;
}
/** The parts a word is, each with how much: [part, how, part, how]. Null for none, as for most words. */
function partsIn(parts: Part[], may: May, stem: string): number[] | null {
  let its: number[] | null = null;
  const seen = new Set<number>(may.any);
  for (const some of [may.same.get(stem), may.roots.get(rootOf(stem)), stem.length > 4 ? may.begins.get(stem.slice(0, 5)) : undefined, may.letters.get(stem[0]), may.other[ru.isCyrillic(stem) ? 'russian' : 'english']]) some?.forEach((i) => seen.add(i));
  seen.forEach((i) => { const how = howLike(parts[i], stem); if (how) (its ??= []).push(i, how); });
  may.known.set(stem, its);
  return its;
}
/** hasIt for all the parts of a question at once: each word of the text is looked up once, and not once for every part. */
export function hasThem(parts: Part[], text: string, stems: readonly string[]): number[] {
  const may = mayOf(parts);
  const best = new Array<number>(parts.length).fill(0);
  let says: Map<number, boolean> | null = null;
  for (let n = 0; n < stems.length; n++) {
    let its = may.known.get(stems[n]);
    if (its === undefined) its = partsIn(parts, may, stems[n]);
    if (its) for (let k = 0; k < its.length; k += 2) {
      const i = its[k];
      const how = its[k + 1];
      if (how <= best[i]) continue;
      const part = parts[i];
      if (how === LIKE.tongue && !part.meant?.has(stems[n])) {
        let is = says?.get(i);
        if (is === undefined) (says ??= new Map()).set(i, (is = saysIt(part.rows, text, part.russian)));
        if (!is) continue;
      }
      if (part.name && how >= 0.8 && !part.name.test(text)) continue;
      best[i] = how;
    }
  }
  for (const i of may.alone) best[i] = hasIt(parts[i], text, stems);
  return best;
}
/** What a word in the other language or alphabet is worth, and from where on a word counts as the same. */
export const LIKE = { tongue: 0.78, sound: 0.78 };
export const SAME = 0.6;

const SOUNDS = new Map<string, string>();
const VOWEL = /^[aeiouyаеёиоуыэюя]/u;
/** Whether a word in the other alphabet is the same by its sound. */
function soundsLike(part: Part, stem: string): boolean {
  if (stem.length < 4 || Math.abs(stem.length - part.stem.length) > 4 || ru.isCyrillic(stem) === part.russian || VOWEL.test(stem) !== VOWEL.test(part.stem)) return false;
  let its = SOUNDS.get(stem);
  if (its === undefined) { if (SOUNDS.size > 100000) SOUNDS.clear(); SOUNDS.set(stem, (its = soundOf(stem))); }
  const sound = part.sound as string;
  if (its !== sound && !(sound.length > 3 && its.length > 3 && (its.startsWith(sound) || sound.startsWith(its)) && Math.abs(its.length - sound.length) < 2)) return false;
  const [a, b] = [part.stem, stem].map((word) => (ru.isCyrillic(word) ? ru.latin(word) : ru.plain(word)));
  // three consonants are the bones of many words: the vowels between them have to be the same too
  if (sound.length < 4 && vowelsOf(a) !== vowelsOf(b)) return false;
  return apart(a, b, 3) <= Math.max(1, Math.floor(Math.min(a.length, b.length) / 4));
}
const vowelsOf = (word: string): string => word.replace(/[^aeiouy]/gu, '').replace(/[eiy]+/gu, 'i').replace(/o/gu, 'a').replace(/(.)\1+/gu, '$1');
/** How many letters two words are apart, up to `most`. */
function apart(a: string, b: string, most: number): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let k = 1; k <= b.length; k++) next[k] = Math.min(row[k] + 1, next[k - 1] + 1, row[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
    if (Math.min(...next) > most) return most + 1;
    row = next;
  }
  return row[b.length];
}
const low = (word: string): string => word.toLowerCase().replace(/ё/gu, 'е');
/** "mv", "tb": no English word begins so, and a vowel was left out. */
const NO_BEGINNING = /^(?!bl|br|ch|cl|cr|dr|fl|fr|gh|gl|gn|gr|kn|ph|pl|pr|ps|sc|sh|sk|sl|sm|sn|sp|sq|st|sw|th|tr|ts|tw|wh|wr)[b-df-hj-np-tv-xz]{2}/u;
/** "mve" is in "move", and "kpi" is not in "keep". */
const inOrder = (word: string, whole: string): boolean => { let at = 0; for (const letter of whole) if (letter === word[at]) at++; return at === word.length; };
/** "postr", "tabl": no English word ends so either. */
const NO_ENDING = /[bcdfgkpstvz][rl]$/u;
/** Short words of their own that are another with one of two letters lost: a diner is no dinner. */
const OF_ITS_OWN = /^(?:super|diner|coma|later|holy|liter|mater|fury|moped|taped|bony|biter|cater|cuter|ruder|tiler|filer|bared|barely|bated|caned|cony|hoper|loper|pined|tater|wary|сума|бала)$/u;
const once_ = (word: string): string => word.replace(/(\p{L})\1/gu, '$1');
/** Vowels people write for one another: in English any, in Russian the ones that sound the same without the stress. */
const SAME_VOWEL = (a: string, b: string): boolean => (/[aeiouy]/u.test(a) && /[aeiouy]/u.test(b)) || ['оа', 'ао', 'еи', 'ие', 'яе', 'ея', 'яи', 'ия', 'эе', 'еэ'].includes(a + b);
/** Whether one word is the other with a slip of the finger: two letters changed places, a letter written once or twice, a vowel for a vowel or a
 * vowel left out inside a long word. Never the first letter, never the last, and no consonant for another or none: «банан» is no «баран», «контакт» no «контракт». */
function isSlip(typed: string, stem: string, whole: number): boolean {
  if (typed[0] !== stem[0] || typed === stem) return false;
  if (typed.length === stem.length) {
    const at = [...typed].flatMap((letter, i) => (letter === stem[i] ? [] : [i]));
    if (at.length === 2 && at[1] === at[0] + 1 && at[0] > 0 && whole > 5 && stem.length > 3) return typed[at[0]] === stem[at[1]] && typed[at[1]] === stem[at[0]];
    return at.length === 1 && whole > 7 && at[0] > 2 && at[0] < typed.length - 1 && SAME_VOWEL(typed[at[0]], stem[at[0]]);
  }
  if (Math.abs(typed.length - stem.length) !== 1) return false;
  // in a short word only one of two consonants gets lost: "celo"; "step" is no "steep"
  if (once_(typed) === once_(stem)) return whole > 5 || (whole > 3 && whole === typed.length && typed.length < stem.length && !/([aeiouyаеиоуыэюя])\1/u.test(stem) && !OF_ITS_OWN.test(typed));
  const [short, long] = typed.length < stem.length ? [typed, stem] : [stem, typed];
  if (whole > 3 && short === typed && NO_ENDING.test(typed)) return inOrder(typed, stem) && typed.replace(/[aeiou]/gu, '') === stem.replace(/[aeiou]/gu, '');
  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;
  return whole > 7 && short === typed && short.length > 5 && i > 1 && i < short.length - 1 && /[aeiouyаеиоуыэюя]/u.test(long[i]) && short.slice(i) === long.slice(i + 1);
}
/** A word that is no word, and that no line has, is a slip of one that my lines have, or that the table of both languages has: "accordian" of
 * "accordion", "mve" of "move", «виолнчель» of «виолончель». A real word I never wrote is nothing here, and not its neighbor: an answer about
 * butter to a question about a battery is worse than none. */
function slipOf(word: string, stem: string, has: number, found: Entry[]): (Pick<Part, 'rows' | 'meant'> & { /** as the table has it */ form?: string }) | null {
  // three lines may have the same slip: "appartment"
  if (word.length < 3 || has > 3 || (has && once_(word) === word) || ru.isReal(word) || rowsOf(word).length) return null;
  const russian = ru.isCyrillic(word);
  // «поднял» is no «понял», and «виолнчели» only ends as a verb does: such a one is held against the things of the table alone
  const past = ru.looksLikePast(word);
  const { all, starts } = vocabularyOf(found);
  const short = !russian && word.length < 5 && NO_BEGINNING.test(word);
  if (!short && word.length < 4) return null;
  const its = past ? [] : short
    ? all.filter((one) => one[0] === word[0] && one.length > 2 && one.length <= word.length + 1 && one.replace(/[aeiou]/gu, '') === word.replace(/[aeiou]/gu, '') && /^.[aeiou]/u.test(one) && inOrder(word, one))
    : (starts.get(stem.slice(0, 3)) ?? []).concat(all.filter((one) => one[0] === stem[0] && one.slice(0, 3) !== stem.slice(0, 3))).filter((one) => ru.isCyrillic(one) === russian && !EMPTY.has(one) && isSlip(stem, one, word.length));
  // of several words the one said most
  const said = its.map((one): [string, number] => [one, linesWith(found, [one], false).length + linesWith(found, [one], true).length]).sort((a, b) => b[1] - a[1]);
  if (said.length && said[0][1] > has * 20) return { rows: rowsOf(said[0][0]), meant: new Set([said[0][0]]) };
  const form = has || short ? undefined : formsNear(word, past).find((one) => isSlip(word, one, word.length));
  return form ? { rows: rowsOf(form), meant: new Set(stemsOf(form)), form } : null;
}

/** The question with such slips written right, or null when it has none: what found nothing is asked once more (asked.ts). */
export function writtenRight(question: string, life: LeadLife): string | null {
  const names = new Set(life.people.flatMap(({ name }) => low(name).split(' ')));
  const said = question.replace(/(?<![\p{L}'’])\p{L}{3,}(?![\p{L}'’])/gu, (typed, at: number) => {
    const word = low(typed);
    if (EMPTY.has(word) || SLIP.test(word) || names.has(word) || (at > 0 && typed[0] !== typed[0].toLowerCase())) return typed;
    const stem = stemsOf(word)[0];
    const its = stem ? slipOf(word, stem, [false, true].reduce((n, chats) => n + linesWith(life.found, [stem], chats).length, 0), life.found) : null;
    if (!its) return typed;
    if (its.form) return its.form;
    // my own spelling of it, from a line that has it
    const [is] = [...(its.meant ?? [])];
    const written = [false, true].flatMap((chats) => linesWith(life.found, [is], chats).slice(0, 40)).flatMap(({ text }) => low(text).match(/\p{L}+/gu) ?? []).filter((one) => stemsOf(one)[0] === is);
    return written.find((one) => isSlip(word, one, word.length)) ?? written[0] ?? typed;
  });
  return said === question ? null : said;
}

// ---------- the lines each part is in ----------

const NUMBERS = new WeakMap<Entry[], Map<string, Entry[]>>();
function* readNumbers(found: Entry[]): Generator<void, Map<string, Entry[]>> {
  const its = new Map<string, Entry[]>();
  for (const [n, entry] of found.entries()) { if (/\d/.test(entry.text)) for (const one of new Set(entry.text.match(/(?<!\d)\d{1,4}(?!\d)/g))) more(its, one, entry); if (n % 200 === 199) yield; }
  NUMBERS.set(found, its);
  return its;
}
/** The lines with a number, once for a life: the word index has none. */
export const numbersIn = (found: Entry[]): Map<string, Entry[]> => NUMBERS.get(found) ?? whole(readNumbers(found));
/** Both ahead of a question, with stops (readahead.ts), and whom my own lines name (nameslip.ts). */
export function* readLookedFor(found: Entry[]): Generator<void, void> {
  yield* readVocabulary(found);
  yield* readSounds(found);
  yield* readNumbers(found);
  yield* readNamed(found);
  readTable();
}
/** The words that may be a part: they begin like it or like a word of its groups, have its root, or say it in the other language. */
function mayBe(part: Part, found: Entry[]): Iterable<string> {
  const { starts, roots } = vocabularyOf(found);
  // by its sound it may be a word of the other alphabet
  if (part.sound) return inTheirOrder(new Set([...mayBeLike(part.stem, part.root, part.groups, vocabularyOf(found)), ...stemsIn(part.rows), ...(part.meant ?? []), ...mayBeHeard(part.sound, found)]), found);
  const out = new Set<string>([...(roots.get(part.root) ?? []), ...stemsIn(part.rows), ...(part.meant ?? [])]);
  const begin = new Set([part.stem, ...part.groups.flat().map((one) => one.replace(/^=/u, ''))].map((one) => one.slice(0, 3)));
  for (const one of begin) for (const word of starts.get(one) ?? []) out.add(word);
  return out;
}
const LINES = new WeakMap<Entry[], Map<string, Map<Entry, number>>>();
/** How many lines are read for whether they have the very word: what more lines have says little anyway. */
const MOST_READ = 1500;
/** The lines a part is in, and how well. */
export function linesOf(part: Part, found: Entry[]): Map<Entry, number> {
  const key = `${part.stem}|${part.number}|${part.groups.length}|${!!part.name}|${part.rows.length}|${part.heard}|${part.meant ? [...part.meant].join() : ''}|${part.place ? part.place.slice(0, 6).join() : ''}`;
  let known = LINES.get(found);
  if (!known || known.size > 60) LINES.set(found, (known = new Map()));
  const had = known.get(key);
  if (had) return had;
  const lines = new Map<Entry, number>();
  known.set(key, lines);
  if (part.number) { for (const entry of numbersIn(found).get(part.number) ?? []) lines.set(entry, 1); return lines; }
  if (part.place) {
    for (const way of part.place) for (const chats of [false, true]) {
      let its = linesWith(found, [way[0]], chats);
      for (const stem of way.slice(1)) { const more_ = new Set(linesWith(found, [stem], chats)); its = its.filter((entry) => more_.has(entry)); }
      const how = way.includes(part.stem) ? 1 : LIKE.tongue;
      for (const entry of its) if ((lines.get(entry) ?? 0) < how) lines.set(entry, how);
    }
    return lines;
  }
  const by = new Map<number, string[]>();
  for (const stem of mayBe(part, found)) { const how = howLike(part, stem); if (how) { const same = by.get(how); if (same) same.push(stem); else by.set(how, [stem]); } }
  for (const [how, stems] of by) {
    const some = [false, true].flatMap((chats) => linesWith(found, stems, chats));
    const unsure = some.length < MOST_READ && ((how === LIKE.tongue && !part.meant) || (part.name && how >= 0.8));
    for (const entry of some) if ((lines.get(entry) ?? 0) < how && (!unsure || (part.name ? part.name.test(entry.text) : saysIt(part.rows, entry.text, part.russian)))) lines.set(entry, how);
  }
  return lines;
}
