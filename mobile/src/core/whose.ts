// Whom a line of my life is about, so a line that only has a name and a word is never read as the answer: "Nana's
// funeral: Dad read the poem." doesn't say that Dad died, "Mia turned 5: Daniel baked the cake" isn't Daniel's age, "Met
// Daniel's sister Eva" isn't how I met Daniel, "I want a cat" isn't a cat, and Daniel's job in Berlin isn't my trip.
// Each reads one line in its pieces (clauses) and looks at the words right beside the verb. When it can't tell, it says
// no: "I don't know yet" is better than a wrong answer. Phone-only, as core/known.ts and core/lead.ts are.

import type { Entry } from './ask.ts';
import { kinOf } from './kin.ts';
import { kindsOf } from './kinds.ts';
import { ofPerson } from './names.ts';
import { casefold } from './text.ts';
import * as ru from './words.ts';

const fold = (word: string) => casefold(word).replace(/ё/gu, 'е');
const isCapital = (word: string) => /^\p{Lu}/u.test(word);

type Case = 'nom' | 'gen' | 'dat' | 'acc' | 'ins';
export const CASES: readonly Case[] = ['nom', 'gen', 'dat', 'acc', 'ins'];

/** One person as a line may name them: their first name and the other names I call them, in each Russian case; their
 * other names; the family words among them, which may be somebody else's ("Leo's dad"). */
export type Them = Record<Case, Set<string>> & { last: Set<string>; kin: Set<string>; small: Set<string>; full: boolean };

/** Names whose Russian cases drop a vowel: Павел, Павла. */
export const DROPS = new Map([['павел', 'павл'], ['лев', 'льв'], ['отец', 'отц']]);

/** The Russian cases of one name or family word, every way they may be written; a name in Latin letters stays as it is. */
function casesOf(word: string): Record<Case, string[]> {
  const end = word.slice(-1);
  const base = word.slice(0, -1);
  if (!ru.isCyrillic(word)) return { nom: [word], gen: [word], dat: [word], acc: [word], ins: [word] };
  if (word === 'мать') return { nom: [word], gen: ['матери'], dat: ['матери'], acc: [word], ins: ['матерью'] };
  if (end === 'а') return { nom: [word], gen: [`${base}ы`, `${base}и`], dat: [`${base}е`], acc: [`${base}у`], ins: [`${base}ой`, `${base}ей`] };
  if (end === 'я') return { nom: [word], gen: [`${base}и`], dat: [`${base}е`, `${base}и`], acc: [`${base}ю`], ins: [`${base}ей`] };
  if (end === 'й') return { nom: [word], gen: [`${base}я`], dat: [`${base}ю`], acc: [`${base}я`], ins: [`${base}ем`] };
  if (end === 'ь') return { nom: [word], gen: [`${base}я`, `${base}и`], dat: [`${base}ю`, `${base}и`], acc: [`${base}я`, word], ins: [`${base}ем`, `${base}ью`] };
  if (/[бвгджзклмнпрстфхцчшщ]$/u.test(word)) {
    const stem = DROPS.get(word) ?? word;
    return { nom: [word], gen: [`${stem}а`], dat: [`${stem}у`], acc: [`${stem}а`], ins: [`${stem}ом`, `${stem}ем`] };
  }
  return { nom: [word], gen: [word], dat: [word], acc: [word], ins: [word] };
}

const KIN: Record<string, string[]> = {
  Mom: 'mom mother mum mommy mama mamma mami mamá мама мать мамочка мамуля'.split(' '),
  Dad: 'dad father daddy papa papi papá папа отец папочка папуля'.split(' '),
  Grandma: 'grandma grandmother granny gran nana babushka abuela abuelita abue oma nonna бабушка бабуля баба'.split(' '),
  Grandpa: 'grandpa grandfather granddad grandad gramps dedushka abuelo abuelito opa nonno дедушка дед дедуля'.split(' '),
  Sister: 'sister hermana сестра'.split(' '),
  Brother: 'brother hermano брат'.split(' '),
};

/** One person's names, ready to look for in a line. `names` are the names they go by, the one in my chats first;
 * `alone`: nobody else in my chats has the same family word, so "Grandma" may be how I write about Nana. `asked` is
 * the case a name typed in the question is in, when nobody in my chats has it («сколько лет Лене»). */
export function them(names: string[], alone = true, asked?: Case): Them {
  const key = `${alone} ${asked} ${names.join('\n')}`;
  let made = MADE.get(key);
  if (!made) {
    if (MADE.size > 2000) MADE.clear();
    MADE.set(key, (made = makeThem(names, alone, asked)));
  }
  return made;
}
/** One question looks for the same person in many ways. */
const MADE = new Map<string, Them>();
function makeThem(names: string[], alone: boolean, asked?: Case): Them {
  const out: Them = { nom: new Set(), gen: new Set(), dat: new Set(), acc: new Set(), ins: new Set(), last: new Set(), kin: new Set(), small: new Set(), full: false };
  const add = (word: string, kin: boolean) => {
    const cases = casesOf(word);
    for (const one of CASES) for (const form of cases[one]) {
      out[one].add(form);
      if (kin) out.kin.add(form);
    }
  };
  for (const name of names.map(ofPerson)) {
    const words = (name.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) ?? []).filter((word) => [...word].length > 1);
    if (!words.length) continue;
    // "aunt Salma", «дядя Коля»: the name is the word after the title
    const at = words.length > 1 && (TITLES.has(fold(words[0])) || (kinOf(words[0]) && isCapital(words[1]))) ? 1 : 0;
    const first = fold(words[at]);
    const kin = at === 0 ? kinOf(words[0]) : null;
    if (kin) for (const word of alone ? [...(KIN[kin] ?? []), first] : [first]) add(word, true);
    else {
      add(first, false);
      if (!ru.isCyrillic(first)) add(fold(ru.cyrillic(first)), false);
      if (asked) out[asked].add(first);
    }
    if (!isCapital(words[at])) for (const one of CASES) for (const form of out[one]) out.small.add(form);
    for (const word of words.slice(at + 1)) {
      const low = fold(word);
      for (const one of [low, ...(ru.isCyrillic(low) ? [] : [fold(ru.cyrillic(low))])]) for (const forms of Object.values(casesOf(one))) for (const form of forms) out.last.add(form);
    }
    if (words.length > at + 1) out.full = true;
  }
  for (const word of out.kin) out.small.add(word);
  return out;
}

const TITLES = new Set('aunt auntie uncle cousin mr mrs ms dr тетя тети тете тетю тетей дядя дяди дяде дядю дядей кузен кузина'.split(' '));

type Token = { w: string; raw: string; own: boolean; end: string };

/** A line in its pieces: sentences, and what a colon, a semicolon or a line parts. */
const pieces = (text: string) => text.split(/(?<=[.!?…;:])\s+|\n+|\s+[–—-]\s+|[()“”«»]/u).filter((one) => one.trim());

function tokens(clause: string): Token[] {
  const out: Token[] = [];
  for (const found of clause.matchAll(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)) {
    const own = /['’]s$/u.test(found[0]);
    const raw = own ? found[0].slice(0, -2) : found[0];
    out.push({ w: fold(raw), raw, own, end: clause[found.index + found[0].length] ?? '' });
  }
  return out;
}

const OTHERS = new Set('his her their your whose the a an another someone somebody every його его ее их твой твоя твоего твоей твою ваш ваша вашего вашей чей чья чужой чужая один одна'.split(' '));
const TIME_WORDS = /^(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|today|yesterday|now)$/u;

/** Whether a family word is somebody else's, by what stands before it and after it: "Anna's grandpa", "her mom", "the mom", «мамы Лены». For
 * the parts of a text whose words stand at the odd places. */
export function anothers(parts: string[], i: number): boolean {
  if (kinOf(parts[i]) === null) return false;
  const [before, after] = [fold(parts[i - 2] ?? ''), parts[i + 2] ?? ''];
  if ((before === 's' && /['’]$/u.test(parts[i - 3] ?? '')) || (/^['’]\s/u.test(parts[i - 1] ?? '') && before.endsWith('s')) || OTHERS.has(before)) return true;
  return ru.isCyrillic(parts[i]) && ((parts[i + 1] === ' ' && isCapital(after) && ru.isCyrillic(after)) || parts.some((word, n) => n + 2 < i && n % 2 === 1 && fold(word) === 'у' && !/^(?:меня|нас|мо\p{L}+|наш(?![её]?л)\p{L}+)$/iu.test(parts[n + 2])));
}

/** "Mom died? No, she is fine": what is asked and answered with no isn't so. */
export const unasked = (text: string): string => (text.includes('?') ? text.replace(/[^.!?\n]*\?\s*(?=(?:no|nope|not true|thank god|нет|неправда)(?!\p{L}))/giu, '') : text);

/** "I miss Leo since he died": the name before it says who. */
export const sinceThey = (text: string): string => (!/he\s+(?:died|passed)/.test(text) ? text : text.replace(/(?<![\p{L}'’-])(\p{Lu}\p{L}+)((?:\s+\p{Ll}+){0,4}?\s+(?:since|after|when|before|because|until)\s+)(?:he|she)(?=\s+(?:died|passed\s+away)(?!\p{L}))/gu, '$1$2$1'));

const NAME_ALONE = /^\s*((?:(?:my|мой|моя)\s+)?(\p{L}[\p{L}'’-]+)(?:\s+\p{Lu}[\p{L}'’-]+){0,2})[.:]\s+(\S[\s\S]*)$/iu;
const ON_A_SCREEN = /(?<!\p{L})(?:dream\p{L}*|nightmares?|films?|movies?|books?|novel|episode|season|series|character|game|chapter|снил\p{L}*|приснил\p{L}*|сон|фильм\p{L}*|сериал\p{L}*|книг\p{L}*|игр[аеы])(?!\p{L})/iu;
/** A note called only by a name, with "He died this morning." or «Умерла сегодня утром» under it: the same said of the one in its title, up to
 * the sentence that names somebody else. `known`: whether the title is the name of anybody. */
export function ofItsTitle(text: string, known: (word: string) => boolean): string {
  const [, title, first, under] = NAME_ALONE.exec(text) ?? [];
  if (!title || !(isCapital(first) || kinOf(first)) || !known(first) || ON_A_SCREEN.test(under)) return text;
  const name = title.split(/\s+/u).slice(-1)[0] === first ? first : title.replace(/^(?:my|мой|моя)\s+/iu, '');
  let another = false;
  const told = under.split(/(?<=[.!?…\n])\s+|\n+/u).map((one) => {
    if (another) return one;
    const said = one
      .replace(/^(?:He|She|Он|Она)(?=['’\s])/iu, name)
      .replace(/^(?:died|passed|gone|умер(?:ла)?|скончал(?:ся|ась)|погиб(?:ла)?|уш(?:[её]л|ла)|похоронил[аи]?)(?!\p{L})/iu, (word) => `${name} ${word.toLowerCase()}`)
      .replace(/^(не стало|похоронили|похороны)(?=[\s.,!]|$)/iu, (words) => `${words} ${casesOf(fold(first)).gen[0].replace(/^./u, (letter) => letter.toUpperCase())}`);
    another = said === one && [...one.matchAll(/(?<!^)(?<![\p{L}'’-])\p{L}[\p{L}-]+/gu)].some(([word]) => (isCapital(word) && word.length > 1 && fold(word) !== fold(first)) || (kinOf(word) !== null && fold(word) !== fold(first)));
    return said;
  });
  return `${title}. ${told.join(' ')}`;
}

/** Names that are words too: in small letters they are read as a name only after "my brother" or "uncle". */
const A_WORD_TOO = new Set(`will may mark art bill rose joy hope grace faith dawn eve june april august summer autumn holly ivy lily daisy ruby amber pearl olive sky chase drew grant hunter
rich frank pat sue rob guy buddy angel baby sunny sandy penny gene max miles dean dale glen heath lane reed stone van don jack jean nick wade cliff brook star lucky shadow smoky pepper ginger honey sugar cookie coco bear tiger
summer winter tech phone car battery plant plants cat dog вера надежда любовь роза лилия марта роман слава мир мила лев май светлана снежана звезда`.split(/\s+/));
const A = /^(?:the|a|an|my|our|his|her|their|your|this|that|these|those|some|every|no|any|одна|один|эта|этот|моя|мой|твоя|твой)$/u;
/** Whether the word at `i` may be a name typed in small letters: "ray passed this morning", "uncle ray died", in a line written so. */
function smallName(t: Token[], i: number): boolean {
  const { w } = t[i];
  if (w.length < 3 || !t.every(({ raw }, n) => n === 0 || !isCapital(raw) || /^(?:I|I['’]\p{L}+|Я)$/u.test(raw))) return false;
  const before = t[i - 1]?.w ?? '';
  return TITLES.has(before) || kinOf(before) !== null || (!A_WORD_TOO.has(w) && !A.test(before));
}

/** Whether the word at `i` names them, in this case, and it's them and not somebody else's ("Leo's dad", «папа Лены»). */
function isThem(t: Token[], i: number, kase: Case, who: Them): boolean {
  const one = t[i];
  if (!one) return false;
  const next = t[i + 1];
  // "my brother Ray died": the name stands between
  const kin = t[i - 1];
  if (who.kin.size && kin && !who[kase].has(one.w) && who.kin.has(kin.w) && who[kase].has(kin.w) && !kin.own && !one.own && kin.end === ' ' && !ru.isCyrillic(one.w) && !LITTLE.has(one.w) && !/ly$/u.test(one.w) && (isCapital(one.raw) || smallName(t, i))) return isThem(t.slice(0, i), i - 1, kase, who);
  if (!who[kase].has(one.w) || !(isCapital(one.raw) || who.small.has(one.w) || smallName(t, i))) {
    return who.last.has(one.w) && i > 0 && CASES.some((each) => who[each].has(t[i - 1].w));
  }
  if (who.kin.has(one.w)) {
    const before = t[i - 1];
    if (before && (before.own || OTHERS.has(before.w))) return false;
    if (next && !one.end.match(/[,.!?]/u) && (next.w === 'of' || (ru.isCyrillic(one.w) && isCapital(next.raw) && !who.last.has(next.w)))) return false;
    if (ru.isCyrillic(one.w) && t.some((each, n) => each.w === 'у' && t[n + 1] && !/^(?:меня|нас)$/u.test(t[n + 1].w))) return false;
    return true;
  }
  // another person with the same first name
  return !(who.full && next && one.end === ' ' && !one.own && isCapital(next.raw) && !who.last.has(next.w) && !TIME_WORDS.test(next.w) && !/^\p{Lu}+$/u.test(next.raw));
}

const LITTLE = new Set(`has had have just suddenly sadly peacefully finally also both actually already recently who
вчера сегодня внезапно неожиданно ночью утром вечером тихо уже недавно тоже скоропостижно`.split(/\s+/));
/** The word before `at` that a verb there is about, over the small words between. */
function subject(t: Token[], at: number): number {
  let i = at - 1;
  while (i >= 0 && LITTLE.has(t[i].w)) i--;
  return i;
}
/** The word after `at` that names whom, over "my" and a title: «умер мой дядя Коля». */
function object(t: Token[], at: number): number {
  let i = at + 1;
  while (i < t.length && (/^(?:my|our|dear|the|poor|old|мой|моя|мое|моего|моей|мою|моим|наш|наша|нашего|нашей|нашу|нашим|любимый|любимая|любимого|любимой)$/u.test(t[i].w) || LITTLE.has(t[i].w) || (TITLES.has(t[i].w) && t[i + 1] && isCapital(t[i + 1].raw)))) i++;
  return i;
}

// ---------- someone died ----------

const UNREAL = /(?<![\p{L}])(?:if|dream\p{L}*|nightmares?|afraid|fear(?:ed|s)?|scared|imagin\p{L}*|almost|nearly|would|could|wish\p{L}*|game|movie|film|episode|season|character|novel|если|снил\p{L}*|приснил\p{L}*|сон|сне|кошмар\p{L}*|боюсь|боял\p{L}*|чуть|едва|бы|фильм\p{L}*|сериал\p{L}*|игр[аеы]|роман\p{L}*)(?![\p{L}])/iu;
const JOKED = /died\s+(?:of\s+)?(?:laugh\p{L}*|boredom|embarrassment|cringe|shame|inside|(?:just\s+)?a\s+(?:little|bit)(?!\s+(?:after|before|past|earlier|later|over|less))|for\s+a\s+(?:second|moment|minute)|(?:her|his|my|their|the)\s+(?:\p{L}+\s+)?hair)|умер(?:ла|ли)?\s+(?:со|от|с)\s+(?:смех\p{L}*|скуки|стыда|голода)/iu;
/** A word a line about a death has: the cheap look before reading a line in pieces. */
const DEATHS = ['died', 'passed', 'death', 'funeral', 'memorial', 'burial', 'lost ', 'buried', 'умер', 'скончал', 'погиб', 'похорон', 'не стало', 'смерть', 'поминк'];
/** The same words whole, for finding such lines by Ask's index (ask.ts: linesWith). */
export const DEATH_WORDS = 'died passed death funeral memorial burial passing lost buried умер умерла умерли скончался скончалась погиб погибла погибли похороны похорон похоронах похоронили похоронил похоронила стало смерть смерти поминки поминках гибель'.split(' ');
export const MEETING_WORDS = 'met meet introduced познакомился познакомилась познакомились познакомил познакомила познакомили знакомство знакомства встретил встретила встретили'.split(' ');
/** Every form of their names, for the same. */
export const formsOf = (who: Them): string[] => [...new Set([...CASES.flatMap((one) => [...who[one]]), ...who.last])];
const AFTER_LOST = /^(?:today|yesterday|to|last|this|on|in|too|when|after|at|and|so)$/u;

/** Whether a line says that they died: "Dad died", "Dad's funeral", "we lost Dad", «папа умер», «похороны дяди Коли». */
export const saysDied = (text: string, who: Them): boolean => tellsOfDeath(text) && (deathIn(ofItsTitle(text, () => true))?.(who) ?? false);
/** Whether a text has a word for it at all: a long life has a hundred thousand lines without one. */
export const tellsOfDeath = (text: string): boolean => { const low = text.toLowerCase(); return DEATHS.some((word) => low.includes(word)); };

/** The lines that have a word for it, kept with the life: many questions about somebody ask it first. */
export function linesOfDeath(found: Entry[]): Entry[] {
  let its = OF_DEATH.get(found);
  if (!its) OF_DEATH.set(found, (its = found.filter(({ text }) => tellsOfDeath(text))));
  return its;
}
const OF_DEATH = new WeakMap<Entry[], Entry[]>();
/** The same ahead of a question, with stops (readahead.ts). */
export function* readDeaths(found: Entry[]): Generator<void, void> {
  const its: Entry[] = [];
  for (let i = 0; i < found.length && !OF_DEATH.has(found); i++) {
    if (tellsOfDeath(found[i].text)) its.push(found[i]);
    if (i % 200 === 199) yield;
  }
  if (!OF_DEATH.has(found)) OF_DEATH.set(found, its);
}

/** A line with the name after a family word left out: "Grandma Rosa died" says that Grandma died, when I ask of no other. The name stays
 * after somebody else's ("Leo's grandma Rosa") and when it isn't one ("Grandma Died"). */
export function withoutTheName(text: string, who: Them): string {
  return text.replace(/(?<![\p{L}'’])(\p{L}+)\s+(\p{Lu}\p{Ll}+)(?=(?:['’]s)?(?:[\s,.!?:;]|$))/gu, (all, kin: string, name: string) =>
    CASES.some((one) => who[one].has(fold(kin))) && !DEATHS.some((word) => word.startsWith(name.toLowerCase())) && !TIME_WORDS.test(name.toLowerCase()) ? kin : all);
}

/** The day a line of mine gives for their birth: "Oskar was born", «Оскар родился», "Our son Oskar was born". */
export function saysBorn(text: string, who: Them): boolean {
  if (!/(?<!\p{L})(?:born|родил(?:ся|ась))(?!\p{L})/iu.test(text)) return false;
  return pieces(text).some((clause) => {
    if (UNREAL.test(clause)) return false;
    const t = tokens(clause);
    return t.some((one, i) => (one.w === 'born' ? /^(?:was|is|got)$/u.test(t[i - 1]?.w ?? '') && !t[i - 2]?.own && isThem(t, i - 2, 'nom', who)
      : /^родил(?:ся|ась)$/u.test(one.w) && ((!!t[i - 1] && isThem(t, i - 1, 'nom', who)) || (!!t[i + 1] && isThem(t, i + 1, 'nom', who)))));
  });
}

/** "Ray passed this morning" without "away", and not "Leo passed his exam today". */
const passedSo = (t: Token[], i: number): boolean => /^(?:(?:this|last) (?:morning|afternoon|evening|night|week|weekend|month|year|spring|summer|fall|autumn|winter|\p{L}+day)|yesterday|today|tonight|peacefully|suddenly|in (?:his|her|their) sleep|(?:on )?(?:mon|tues|wednes|thurs|fri|satur|sun)day)(?!\p{L})/u.test(t.slice(i + 1, i + 4).map(({ w }) => w).join(' '))
  && !OF_AN_EXAM(t);
/** "My grandmother passed. I'm flying home": nothing after it, of a parent or a grandparent. */
const passedAlone = (t: Token[], i: number): boolean => i === t.length - 1 && /^(?:Mom|Dad|Grandma|Grandpa|Aunt|Uncle)$/u.test(kinOf(t[subject(t, i)]?.w ?? '') ?? '') && !OF_AN_EXAM(t);
const OF_AN_EXAM = (t: Token[]): boolean => t.some(({ w }) => /^(?:exams?|tests?|class(?:es)?|courses?|driv\p{L}*|licen[cs]e|bar|finals?|grades?|quiz|proud|congrat\p{L}*|yay|woo\p{L}*|bill|law|inspection|audit|cert\p{L}*)$/u.test(w));

/** "Leo, my love, died today": what stands beside the name. A pet of that name is another one. */
const BESIDE = /(?<=\p{Lu}\p{L}+),\s*(?:my|our|мо\p{L}{1,3}|наш(?![её]?л)\p{L}*)\s(?![^,.!?\n]*(?:cat|dog|puppy|kitten|hamster|parrot|rabbit|horse|(?<!mom|dad|mother|father)['’]s|кот|кош|пёс|п[её]с|собак|хомяк|попуга))[^,.!?\n]{1,30},/gu;
/** The same for a line that is asked about many people: it is taken apart once. Null when it tells of no death. */
export function deathIn(text: string): ((who: Them) => boolean) | null {
  const low = text.toLowerCase();
  if (!DEATHS.some((word) => low.includes(word))) return null;
  const plain = unasked(sinceThey(text));
  const beside = plain.replace(BESIDE, '');
  const clauses = [...pieces(plain), ...(beside === plain ? [] : pieces(beside))].filter((clause) => !UNREAL.test(clause.replace(/(?<!\p{L})Роман(?=\s+(?:\p{Ll}+\s+)?(?:умер|погиб|скончался)(?!\p{L}))/gu, '')) && !JOKED.test(clause)).map(tokens);
  if (!clauses.length) return null;
  return (who) => clauses.some((t) => {
    return t.some((one, i) => {
      if (one.w === 'died' || (one.w === 'passed' && (t[i + 1]?.w === 'away' || passedSo(t, i) || passedAlone(t, i)))) {
        const at = subject(t, i);
        return at >= 0 && !t[at].own && (isThem(t, at, 'nom', who) || (/^(?:and|,)$/u.test(t[at - 1]?.w ?? '') && isThem(t, at - 2, 'nom', who)));
      }
      if (/^(?:death|funeral|memorial|burial|passing)$/u.test(one.w)) {
        if (i > 0 && t[i - 1].own && isThem(t, i - 1, 'nom', who)) return true;
        // "rays funeral", typed without the apostrophe
        const theirs = !t[i - 1]?.own ? /^(.{2,})s$/u.exec(t[i - 1]?.w ?? '')?.[1] : undefined;
        if (theirs && !who.nom.has(t[i - 1].w)) {
          const as = [...t.slice(0, i - 1), { ...t[i - 1], w: theirs, raw: t[i - 1].raw.slice(0, -1), own: true }, ...t.slice(i)];
          if (isThem(as, i - 1, 'nom', who)) return true;
        }
        // "funeral abue 10am", "abue funeral": a line of my calendar
        if (one.w === 'funeral' && ((i === 0 && who.kin.has(t[1]?.w ?? '') && !t[1].own && (!t[2] || /^(?:\d.*|at|in|on|today|tomorrow|mass|service)$/u.test(t[2].w))) || (i === 1 && !t[0].own && who.kin.has(t[0].w) && (!t[2] || /^(?:\d.*|at|in|on|today|tomorrow|mass|service)$/u.test(t[2].w))))) return true;
        const at = /^(?:of|for)$/u.test(t[i + 1]?.w ?? '') ? object(t, i + 1) : -1;
        return at > 0 && Boolean(t[at]) && !t[at].own && isThem(t, at, 'nom', who);
      }
      if (one.w === 'lost' || one.w === 'buried') {
        const at = object(t, i);
        if (!t[at] || t[at].own || !(isThem(t, at, 'nom', who))) return false;
        let next = at + 1;
        while (t[next] && who.last.has(t[next].w)) next++;
        const then = t[next];
        // "lost Dad in the market" is not a death
        return !then || /[.,!]/u.test(t[next - 1].end) || (AFTER_LOST.test(then.w) && !(/^(?:in|at)$/u.test(then.w) && !/^\d{4}$/u.test(t[next + 1]?.w ?? '') && !/^\p{Lu}/u.test(t[next + 1]?.raw ?? '')));
      }
      if (/^(?:умер(?:ла|ли)?|скончал(?:ась|ся)|погиб(?:ла|ли)?)$/u.test(one.w)) {
        const before = subject(t, i);
        return isThem(t, before, 'nom', who) || (!/[.,!;]/u.test(one.end) && isThem(t, object(t, i), 'nom', who)); // «сосед умер, папа расстроен»
      }
      if (one.w === 'стало' && t[i - 1]?.w === 'не') return isThem(t, object(t, i), 'gen', who) || isThem(t, subject(t, i - 1), 'gen', who);
      if (/^(?:похорон(?:ы|ах|ам|)|смерт[ьи]|поминки|поминках|гибель)$/u.test(one.w)) return isThem(t, object(t, i), 'gen', who);
      if (/^похоронил(?:а|и)?$/u.test(one.w)) return isThem(t, object(t, i), 'acc', who) || isThem(t, subject(t, i), 'acc', who);
      return false;
    });
  });
}

/** Whether a line of my chats says that they died: my own words in it, or theirs about a person by name or about
 * someone of mine ("Your aunt Salma died"). "My dad died" from a friend is not about my dad. */
export function chatSaysDied(text: string, who: Them): boolean {
  const low = text.toLowerCase();
  if (!DEATHS.some((word) => low.includes(word))) return false;
  // what I wrote first: "Me to Anna: “Grandma died”"
  const wrote = MINE_FIRST.exec(text);
  if (wrote) return saysDied(wrote[1], who);
  const chat = CHAT.exec(text);
  if (!chat) return false;
  if (saysDied(chat[3], who)) return true;
  if (!who.kin.size) return saysDied(chat[2], who);
  // "Grandma passed this morning" from Mom is my grandma, and "my mom died" from her isn't my mom
  if (OF_MY_FAMILY.test(kinOf(/^\p{L}+/u.exec(chat[1])?.[0] ?? '') ?? '') && !/(?<!\p{L})(?:my|мо\p{L}{1,3})(?!\p{L})/iu.test(chat[2]) && saysDied(chat[2], who)) return true;
  const mine = chat[2].replace(/(?<![\p{L}])(?:your|твой|твоя|твоего|твоей|твою)\s+(?=\p{L})/giu, '');
  return mine !== chat[2] && saysDied(mine, who);
}
const OF_MY_FAMILY = /^(?:Mom|Dad|Grandma|Grandpa|Sister|Brother|Aunt|Uncle)$/u;
/** What I wrote in a line of my chats, or null. */
export const mineIn = (text: string): string | null => MINE_FIRST.exec(text)?.[1] ?? CHAT.exec(text)?.[3] ?? null;
const CHAT = /^(.+?): “(.*)” Me: “(.*)”$/su;
const MINE_FIRST = /^Me (?:to|in) [^“”]+?: “(.*)”$/su;

// ---------- how old someone was ----------

const AGE = /^(\d{1,3})(?:th|st|nd|rd|-?летие|-?летия|-?летию)?$/u;

/** How old a line says they were: "Dad turned 60", "Dad is 71 and runs", "Mom's 60th birthday", «маме исполнилось 60». */
export function ageSaid(text: string, who: Them): { age: string; turned: boolean } | null {
  if (!/\d/u.test(text)) return null;
  for (const clause of pieces(text)) {
    if (!/\d/u.test(clause) || UNREAL.test(clause)) continue;
    const t = tokens(clause);
    for (let i = 0; i < t.length; i++) {
      const age = AGE.exec(t[i].w)?.[1];
      if (!age || Number(age) > 120 || Number(age) < 1) continue;
      const [one, two, three] = [t[i - 1], t[i - 2], t[i + 1]];
      if (one && /^(?:turned|turns|turning)$/u.test(one.w) && !/^(?:pages?|degrees|corners?|heads|times|keys?)$/u.test(three?.w ?? '')) {
        const at = subject(t, one.w === 'turning' && two && /^(?:is|was)$/u.test(two.w) ? i - 2 : i - 1);
        if (at >= 0 && !t[at].own && isThem(t, at, 'nom', who)) return { age, turned: true };
      }
      if (one && one.w === 'is' && (!three || /^(?:years|and|now|today|already|but)$/u.test(three.w) || /[.,!]/u.test(t[i].end)) && isThem(t, i - 2, 'nom', who) && !t[i - 2].own) return { age, turned: false };
      if (/(?:th|st|nd|rd)$/u.test(t[i].w)) {
        if (three && /^(?:birthday|bday)$/u.test(three.w)) {
          if (one?.own && isThem(t, i - 1, 'nom', who)) return { age, turned: true };
          let at = i + 2;
          while (t[at] && /^(?:to|my|our|dear)$/u.test(t[at].w)) at++;
          if (t[at] && !t[at].own && /happy/iu.test(clause) && isThem(t, at, 'nom', who)) return { age, turned: true };
        }
      }
      if (/лети[еяю]$/u.test(t[i].w) && isThem(t, object(t, i), 'gen', who)) return { age, turned: true };
      if (/исполнил/iu.test(clause) && t.some((_, n) => n !== i && isThem(t, n, 'dat', who))) return { age, turned: true };
      // «тиме 6», «Тиме 8!»: a name and a number are all there is in the message or the sentence
      if (i === 1 && t[0].w !== 'мне' && Number(age) > 2 && (t[1].end === '' || /[,.!)]/u.test(t[1].end)) && !/[+:%]/u.test(clause) && isThem(t, 0, 'dat', who) && !(t[2] && /^\d/u.test(t[2].raw)) && (!who.kin.has(t[0].w) || Number(age) > 17)) return { age, turned: /!/u.test(t[1].end) };
      if (three && /^(?:лет|год|года)$/u.test(three.w) && (isThem(t, i - 1, 'dat', who) || (/^(?:уже|сейчас|сегодня|всего)$/u.test(one?.w ?? '') && isThem(t, i - 2, 'dat', who)))) return { age, turned: false };
    }
  }
  return null;
}

// ---------- how I met someone ----------

/** Words for seeing someone once more, not for the first time. */
const AGAIN = /(?<![\p{L}])(?:again|met\s+up|for\s+(?:a\s+)?(?:coffee|lunch|dinner|drinks?|brunch|breakfast|walk|beer)|снова|опять)(?![\p{L}])/iu;

/** Whether a line says that I met them: "Met Leo", "Leo and I met", «познакомился с Леной», and not "Met Leo's sister". */
export function saysMet(text: string, who: Them): boolean {
  if (!/(?<![\p{L}])(?:met|meet|introduced|познакомил|знакомств|встретил)/iu.test(text)) return false;
  return pieces(text).some((clause) => {
    if (AGAIN.test(clause) || UNREAL.test(clause)) return false;
    const t = tokens(clause);
    return t.some((one, i) => {
      if (one.w === 'met' || (one.w === 'introduced' && /^(?:me|us)$/u.test(t[i + 1]?.w ?? ''))) {
        const before = t[i - 1]?.w === 'first' ? i - 2 : i - 1;
        // "Leo and I met", "how Leo and I met"
        if (/^(?:i|we)$/u.test(t[before]?.w ?? '') && t[before - 1]?.w === 'and' && isThem(t, before - 2, 'nom', who)) return true;
        if (one.w === 'met' && t[before] && !/^(?:i|we|and|finally|just|when|how|where|day|i’ve|i've)$/u.test(t[before].w)) return false;
        for (let at = one.w === 'met' ? i + 1 : i + 3; at < t.length; at++) {
          if (/^(?:at|in|on|for|through|with|from|when|while|because|after|before|by|who|near|during|today)$/u.test(t[at].w)) return false;
          if (t[at].own) {
            // "Daniel's sister Eva": what is his, up to its own name
            at++;
            while (t[at] && !isCapital(t[at].raw) && t[at].w !== 'and') at++;
            if (!t[at]) return false;
            if (t[at].w === 'and') continue;
          }
          if (!t[at].own && isThem(t, at, 'nom', who)) return true;
          if (/[.!?;]/u.test(t[at].end)) return false;
        }
        return false;
      }
      // «Встретила Илью», and not «встретила Илью с работы»
      if (/^встретил[аи]?$/u.test(one.w)) return !/(?<!\p{L})(?:с работы|из|после|в аэропорту|на вокзале|случайно)(?!\p{L})/iu.test(clause) && isThem(t, object(t, i), 'acc', who);
      if (one.w === 'с' || one.w === 'со') return /познакомил|знакомств/iu.test(clause) && isThem(t, object(t, i), 'ins', who);
      return false;
    });
  });
}

// ---------- what I have, where I was, what I watched ----------

const WISH = /(?<![\p{L}])(?:want(?:s|ed)?|wish(?:es|ed)?|would\s+(?:like|love)|i['’]?d\s+(?:like|love)|dream(?:s|ed|ing)?\s+(?:of|about)|hop(?:e|es|ing)\s+to|plan(?:s|ning)?\s+to|going\s+to|gonna|someday|one\s+day|never|not|\p{L}+n['’]t|if|should|could|might|almost|need|wonder(?:ing)?|thinking\s+(?:of|about)|хо(?:чу|чет|чется|тел\p{L}*|тим|тят)|мечта\p{L}*|хорошо\s+бы|если|бы|собира(?:юсь|емся)|планиру\p{L}*|никогда|не|нет|когда-?нибудь)(?![\p{L}])/iu;
const ME = /(?<![\p{L}])(?:i|i['’]\p{L}+|we|we['’]\p{L}+|me|us|my|our|я|мы|меня|нас|мне|нам|мой|моя|мое|моё|мои|моего|моей|наш(?![её]?л)\p{L}*)(?![\p{L}])/iu;
const SOMEONE = /(?<![\p{L}])(?:he|she|they|his|her|their|он|она|они|его|её|ее|их)(?![\p{L}])/iu;

/** Whether a clause is about somebody else: it has "he" or a name of someone I know before the words asked about, and nothing about me. */
function isOthers(clause: string, at: number, names: Set<string>): boolean {
  if (ME.test(clause)) return false;
  const t = tokens(clause.slice(0, at));
  return SOMEONE.test(clause.slice(0, at)) || t.some((one, i) => (names.has(one.w) ? isCapital(one.raw) : Boolean(kinOf(one.w))) && !/^(?:with|and|for|to|с|со|и|к|для)$/u.test(t[i - 1]?.w ?? ''));
}

export type Asked = 'have' | 'been' | 'watch' | 'who' | 'feel';

const HAVE = /^\s*(?:so\s+)?(?:do|did)\s+i\s+(?:still\s+|already\s+|ever\s+|even\s+)?(?:have|own)\s+(?!to\b)|^\s*have\s+i\s+(?:ever\s+)?(?:got|had|owned)\s|(?:есть|был[аио]?)\s+ли\s+у\s+меня|^\s*(?:а\s+)?у\s+меня\s+(?:есть|был[аио]?)\s.*\?|(?<![\p{L}])my\s+[\p{L}’']+(?:\s+[\p{L}’']+)?\s+(?:called|names?)(?![\p{L}])|(?<![\p{L}])name\s+of\s+my\s|как\s+(?:зовут|звали|называется)\s+мо/iu;
const BEEN = /^\s*(?:have\s+i\s+(?:ever\s+|already\s+)?(?:been|gone|travell?ed|flown|visited|lived)|did\s+i\s+(?:ever\s+)?(?:go|travel|fly|visit|live)|was\s+i\s+(?:ever\s+)?(?:in|at|to)|when\s+(?:was\s+i\s+(?:last\s+)?(?:in|at)|did\s+i\s+(?:last\s+)?(?:go|travel|fly|visit)))(?![\p{L}])|(?<![\p{L}])(?:был[аи]?|ездил[аи]?|летал[аи]?|бывал[аи]?)\s+ли\s+(?:я|мы)|(?<![\p{L}])ли\s+я\s+(?:был|езд|лет)|^\s*(?:а\s+)?(?:когда\s+)?(?:я|мы)\s+(?:когда-?\p{L}+\s+)?(?:был[аи]?|ездил[аи]?|летал[аи]?|бывал[аи]?)\s+(?:в|во|на)\s/iu;
const WATCH = /^\s*(?:did|have|when\s+did)\s+i\s+(?:ever\s+|last\s+|already\s+)?(?:watch(?:ed)?|read)(?![\p{L}])|(?:смотрел|посмотрел|читал|прочитал)[аи]?\s+ли\s+я|^\s*(?:а\s+)?я\s+(?:смотрел|посмотрел|читал|прочитал)/iu;
const WHO = /^\s*(?:and\s+|so\s+)?who(?:m)?\s+(?!(?:is|was|are|were|am)\s)|^\s*(?:а\s+)?(?:кто|кого|кому|с\s+кем)\s/iu;
const FEEL = /(?<![\p{L}])(?:how\s+did\s+i\s+feel|how\s+was\s+i\s+feeling|was\s+i\s+(?:happy|sad)|как\s+я\s+себя\s+чувствовал|что\s+я\s+чувствовал)/iu;

/** What a question wants to know of me, when a line with its words may be about something else; null for any other. */
export function askedOfMe(question: string): Asked | null {
  if (HAVE.test(question)) return 'have';
  if (BEEN.test(question)) return 'been';
  if (WATCH.test(question)) return 'watch';
  if (FEEL.test(question)) return 'feel';
  if (WHO.test(question)) return 'who';
  return null;
}

const GOT = /(?<![\p{L}])(?:have|has|had|having|got|adopted|bought|own|owned|brought|named|called|keep|with|есть|купил\p{L}*|завел\p{L}*|завёл|взял\p{L}*|подарили|назвал\p{L}*|зовут|появил\p{L}*|жив[её]т)(?![\p{L}])/iu;
const MINE = /(?<![\p{L}])(?:my|our|mine|мой|моя|мое|моё|мои|моего|моей|мою|моему|моим|наш(?![её]?л)\p{L}*|у\s+(?:меня|нас))(?![\p{L}])/iu;
const WATCHED = /(?<![\p{L}])(?:watch|saw|seen|read|reading|finish|смотр|посмотр|досмотр|прочит|прочел|прочёл|чита)/iu;
const BY_ME = kindsOf(['my note', 'Keep note', 'diary', 'my line', 'my words', 'my answer', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'comment']);
/** Titles and searches have a place's name without me in it. */
const NOT_THERE = new Set(['book read', 'watched', 'music', 'searches', 'AI chat', 'chat']);

/** "Surgery on my knee" for "did I have knee surgery": another word of the question right after "my". "A cat on my street"
 * is not my cat. */
function mineToo(clause: string, at: (clause: string) => number): boolean {
  for (const { index, 0: word } of clause.matchAll(/(?<![\p{L}])(?:my|мой|моя|моё|мое|моего|моей|мою|моём|моем)\s+/giu)) if (at(clause.slice(index + word.length)) === 0) return true;
  return false;
}

/**
 * Whether a line can answer such a question at all. `at` finds where a piece of the line has a word asked about (-1 for
 * none); `names` are the first names of the people I know, in small letters.
 */
export function canSay(asked: Asked, entry: Pick<Entry, 'kind' | 'text'>, at: (clause: string) => number, names: Set<string>): boolean {
  const chat = entry.kind === 'chat' ? CHAT.exec(entry.text) : null;
  const own = BY_ME.has(entry.kind);
  if (asked === 'feel') return own || entry.kind === 'mood';
  if (asked === 'watch') return own ? WATCHED.test(entry.text) : chat ? WATCHED.test(chat[3]) : entry.kind === 'watched' || entry.kind === 'book read' || entry.kind === 'calendar';
  if (asked === 'who') {
    const someone = (clause: string): boolean => {
      const said = tokens(clause);
      const found = at(clause);
      return said.some((one, i) => {
        if (kinOf(one.w) !== null) return true;
        if (!isCapital(one.raw) || [...one.raw].length < 2) return false;
        if (names.has(one.w) || (i > 0 && !/[.!?:]/u.test(said[i - 1].end))) return true;
        return i === 0 && found > 0 && clause.slice(0, found).trim() === one.raw && !/^(?:it|this|that|there|это|он|она|они|he|she|they)$/u.test(one.w); // "Kolya died"
      });
    };
    const parts = pieces(chat ? `${chat[2]}\n${chat[3]}` : entry.text);
    if (parts.some((clause) => at(clause) >= 0 && someone(clause))) return true;
    // the name may stand beside it ("Dinner by the river. Leo told stories"), but not when that piece has its own "it":
    // "Grandpa's old radio: It died" is nobody's death
    return parts.some((clause) => at(clause) >= 0 && !/^\s*(?:it|this|that|это|он|она|оно)(?![\p{L}])/iu.test(clause)) && parts.some(someone);
  }
  if (!own && !chat) return !NOT_THERE.has(entry.kind);
  // in a chat only what I wrote is about me
  return pieces(chat ? chat[3] : entry.text).some((clause) => {
    const found = at(clause);
    if (found < 0 || WISH.test(clause)) return false;
    // "At Anna's birthday party" in a line of mine is where I was, whosever party it is
    if (asked === 'been') return (own && /^\s*(?:at|на)\s/iu.test(clause)) || (!isOthers(clause, found, names) && (!chat || ME.test(clause)));
    const before = clause.slice(0, found);
    if (/['’]s\s+(?:[\p{L}-]+\s+)?$/u.test(before) && !/(?:one|it|that|there|here)['’]s\s/iu.test(before)) return false; // Leo's cat
    if (mineToo(clause, at)) return true;
    return MINE.test(before) || (GOT.test(before) && !isOthers(clause, found, names)) || (/^\s*,?\s*(?:called|named)\s/iu.test(clause.slice(found).replace(/^[\p{L}-]+/u, '')) && !isOthers(clause, found, names));
  });
}
