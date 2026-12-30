// Whether two spellings can be one first name: "Felicia" in a question and «с Фелицией» in my diary, "Charlotte" and «Шарлотта», "Lena" and
// «Елена». Letter for letter (words.ts: latin) finds only the names that are written so. Here a Latin name is read by its sounds, each letter
// or two by every Russian spelling it has (c before an i is с, ц or ч), and the Russian word is held against that without its case ending. The
// few names that Russian says in its own way stand in a table. Nothing is guessed from a likeness: Anna is no Ханна, Lena no Алина, Mark no
// Мария, and a vowel counts as much as a consonant.
//
// In English and Russian, and from one to the other both ways. Phone-only.

import { MORE_NAMES } from './allnames.ts';
import { linesWith, words as stemsOf, wordsIn, type Entry } from './ask.ts';
import * as ru from './words.ts';

/** The names Russian has its own way with. After ">": the same name by tradition, which counts only when my lines have nothing nearer. */
const TOLD = `
Alice, Alyce = Элис, Алиса
Ann, Anne, Anna = Анна, Энн
Eve, Eva = Ева, Ив
Rose, Rosa = Роза, Роуз
Sean, Shaun, Shawn = Шон
Hugo, Ugo = Хьюго, Гуго, Уго
Helen, Helene, Elena, Helena = Элен, Хелен, Хелена, Елена
Hector, Ektor = Гектор, Эктор
Henri, Henry = Анри, Генри
Jose = Хосе
Jorge = Хорхе
Rene, Renee = Рене
Chloe = Хлоя, Клоэ
Diana = Диана, Дайана
Brian, Bryan = Брайан, Брайен
Ryan = Райан
Joan = Джоан, Жоан
Jean = Жан, Джин
Jeanne, Joanne = Жанна, Джоанна
Geoffrey, Jeffrey = Джеффри
Catherine, Katherine, Kathryn, Katharine = Кэтрин, Катрин, Катерина, Екатерина
Margaret, Margarita, Marguerite = Маргарет, Маргарита
Elizabeth, Elisabeth = Элизабет, Елизавета
Michael = Майкл, Михаэль > Михаил
George = Джордж > Георгий, Георг
Julia, Giulia, Yulia = Юлия, Джулия
Julie = Джули, Жюли > Юлия
Eugene = Юджин, Эжен > Евгений
Eugenia = Евгения, Юджиния
Andrew = Эндрю > Андрей
Paul = Пол, Пауль, Поль > Павел
Nicholas, Nicolas = Николас, Николя > Николай
Theodore = Теодор > Фёдор
Matthew = Мэттью > Матвей
Gregory = Грегори > Григорий
Natalie = Натали > Наталья, Наталия
Mary = Мэри > Мария
Sophie = Софи > София, Софья
Kate = Кейт > Катя
Basil = Бэзил > Василий
Joseph = Джозеф, Йозеф, Жозеф > Иосиф
Jacob = Джейкоб, Якоб > Яков
Eliza, Elise = Элиза, Элиз
Yves = Ив
Jacques = Жак
Ellen = Эллен
Zoe = Зоя, Зои
Sofia, Sophia, Sofya = София, Софья
Phoebe = Фиби
Naomi = Наоми
William = Уильям, Вильям
`;
/** Two names the sounds alone would join. */
const APART = new Set(['gary гарри', 'gari гарри', 'garry гэри', 'harry гэри', 'alan элен', 'allen элен', 'erin ирин', 'jan жан', 'denise денис', 'louise луис']);
/** Women's names that are a man's in another case, letter for letter: «Карла» is taken for Carla, and not for Karl. */
const HERS = new Set('карла эрика петра даниэла даниела габриэла михаэла паула роберта симона ника мика дениза луиза романа бруна анна яна жанна ханна'.split(' '));

// ---------- by the sounds ----------

type Rule = { at: string; as: string[]; /** the letter before it and the letters after it, "#" for an end */ before: RegExp | null; after: RegExp | null; /** only in a name that doesn't end in "a" and so may be read in the English way */ english: boolean; /** … and has one syllable */ short: boolean };
/** Each spelling with the Russian ones it may have, "-" for none. "[y]_x": only after y; "x_[y]": only before it; "~" in the English way, "~1" in a name of one syllable. */
const SOUNDS = `
shch щ | sch ш,сх | tch ч | ch ч,ш,к,х | cz ч | ck к | cqu к | cc_[^eiy] к | cc_[eiy] ч,кс | sz ш | sh ш | zh ж | kh х | ph ф | th т,ф | ts ц | tz ц | dzh дж | dj дж
c_[eiy] с,ц,ч | c_[^eiyh] к | ci_[aou] ч,ш | ce_[aou] ч,ш | sc_[ei] ш | ç с,ч | gn н,гн | gh г,- | gu_[ei] г,гв | gl_[i] л
g_[eiy] г,дж,ж,х | g_[^eiy] г | gi_[aou] дж | ğ г,- | ge_[aou] дж,ж | dg_[e] дж
[aeiouy]_h_[^aeiouy] - | h_[^a] х,г | h_[a] х | ha га,ха,хэ | [tr]_h -
b б | d д | f ф | k к | l л | m м | n н | p п | r р | t т | v в | v_[#] в,ф | w в,у | wh у,в | wa уо,ва,уэ | qu кв,к | q к | x кс | x_[eiy] з,кс | [#]_x_[aeiou] кс,х,з | z з,ц,с | s с | [aeiouylrnm]_s_[aeiouylrnm] з
j дж,ж,х | ja я,джа,жа,ха | je е,дже,же,хе | jo йо,ио,е,джо,жо,хо | ju ю,джу,жу,ху,жю | [bdfklmnprstvz]_jo е,о | [aeiou]_j й | j_[#] й
yu ю | ya я | [aeou]_ya йя | jü ю | jö е,йо | ye е,э | yo е,йо,ио | iya ия,я | iye ие | iyu ию | ia я,иа,ия | ie и,ие,е,иэ | ie_[#] и,ия | io ио,е,йо | iu ю,иу | ii ий,ии | iy ий | yi и,ый | yy ый | ija ия,я
a а | ~a э | ~1a_[bcdfgklmnpqrstvz][^e] е | [jh]_~a_[bcdfgklmnpqrstvz][^e] е | ~a_[bcdfgklmnpstvz][eiy] ей | ~a_[c][h][e] ей | ae э,е,аэ,ае | ai ей,ай,эй | ay ей,ай,эй | au о,ау,оу | aw о | aa а
e е,э | e_[#] - | ~e_[#] е,э | é е,э | ~e_[tvkn][eah] и | [bcdfgklmnpqrstvzh]_e_[lnr] - | ee и | ea и,е,еа,ея,эа,ия | ei ей,ай,и,эй | ey ей,и,эй | eu е,о,эу,ев | ew ю,ев | eo ео,о | es_[#] с,з,ес | er_[#] р,ер | ene_[#] ин,ен,ена,ина | ine_[#] ин,ина,айн | elle_[#] ел,ела,эл,эла | ele_[#] ел,ела | lle_[#] л,ла | nne_[#] н,на | sse_[#] с,са | tte_[#] т,та | ise_[#] из,иза | ice_[#] ис,иса,иче | ane_[#] ан,ана,ейн
i и | i_[#] и,ий | ~i_[bcdfgklmnpstvzr][eoyi] ай | [aeou]_i й | i_[aeou] й
o о | ~o_[bdfgklmnpstvz][e] оу | oa оа,о,оу | oe ое,оэ,оя,ои,о | oo у | ou у,ау,о,оу,ю | ow оу,ау,о | oy ой | oi ой,уа | ö е,о,э | ø е,о,э
u у,ю | ~u_[bcdfgklmnpstvz][bcdfghklmnpstvz#] а | ur ер,ур | ue ю,уэ,уе,у | ui уи,и,у | ü ю,у
y и,ы | y_[#] и,ий,ый,й | ~y_[bcdfgklmnpstvzr][e] ай | [aeou]_y й
ä э,е,а | å о,а | ñ н | ı ы,и | ş ш | š ш | č ч | ž ж | ł л
`;
const rules = new Map<string, Rule[]>();
for (const one of SOUNDS.split(/ \| |\n/u).map((row) => row.trim()).filter(Boolean)) {
  const [head, as] = one.split(' ');
  const parts = head.split('_');
  const before = parts[0].startsWith('[') ? parts.shift() : undefined;
  const [english, at] = [/^~1?/u.exec(parts[0])?.[0] ?? '', parts[0].replace(/^~1?/u, '')];
  const rule: Rule = { at, as: as.split(',').map((said) => (said === '-' ? '' : said)), before: before ? new RegExp(before, 'u') : null, after: parts[1] ? new RegExp(`^${parts[1]}`, 'u') : null, english: !!english, short: english === '~1' };
  const had = rules.get(at[0]);
  if (had) had.push(rule); else rules.set(at[0], [rule]);
}

/** "Jane", "Kate", "Mike": one syllable and a silent e. */
const SILENT_E = /^#[^aeiouy]*[aeiy][^aeiouy]e#$/u;
/** A Latin name made ready: its letters between two "#". `long`: where the vowel before a silent e stands, -1 for none. */
type Latin = { word: string; english: boolean; short: boolean; long: number };
const latins = new Map<string, Latin>();
function latinOf(name: string): Latin {
  let its = latins.get(name);
  if (its) return its;
  if (latins.size > 5000) latins.clear();
  const kept = name.toLowerCase().normalize('NFC').replace(/[^\p{L}]+/gu, '').replace(/[^a-zçğéöøüäåñışščžł]/gu, (letter) => ru.plain(letter));
  const syllables = kept.replace(/e$/u, '').match(/[aeiouyéöøüäåı]+/gu)?.length ?? 0;
  const word = `#${kept}#`;
  // the vowel of "Jane" and "Mike" is never read as it is written
  latins.set(name, (its = { word, english: !kept.endsWith('a'), short: syllables === 1, long: SILENT_E.test(word) ? word.length - 4 : -1 }));
  return its;
}
/** A Russian word by its sounds: no soft sign, a doubled letter once. */
const russianOf = (word: string): string => word.toLowerCase().replace(/ё/gu, 'е').replace(/[ії]/gu, 'и').replace(/є/gu, 'е').replace(/ґ/gu, 'г').replace(/ў/gu, 'у').replace(/[^а-я]|[ьъ]/gu, '').replace(/(.)\1+/gu, '$1');

const NO_CONSONANT = /^[aeiouyéöøüäåıh#]*$/u;
/** Whether a Latin name can be read as this Russian word. `open`: one of them may be a stem, for the index keeps words without their ends. */
function reads({ word, english, short, long }: Latin, russian: string, open = false): boolean {
  if (russian.length > 30) return false;
  const dead = new Set<number>();
  const from = (i: number, k: number): boolean => {
    if (i === word.length - 1) return k === russian.length || (open && /^[аеиоуыэюяй]{1,3}$/u.test(russian.slice(k)));
    if (open && k === russian.length && NO_CONSONANT.test(word.slice(i))) return true;
    const here = i * 32 + k;
    if (dead.has(here)) return false;
    for (const rule of rules.get(word[i]) ?? []) {
      if ((rule.english && !english) || (rule.short && !short) || !word.startsWith(rule.at, i)) continue;
      const next = i + rule.at.length;
      if (i <= long && next > long && !rule.english) continue;
      if ((rule.before && !rule.before.test(word[i - 1])) || (rule.after && !rule.after.test(word.slice(next)))) continue;
      for (const as of rule.as) if (russian.startsWith(as, k) && from(next, k + as.length)) return true;
    }
    // a doubled consonant is read once
    if (word[i] === word[i + 1] && !NO_CONSONANT.test(word[i]) && from(i + 1, k)) return true;
    dead.add(here);
    return false;
  };
  return from(1, 0);
}

/** What a Russian word may be a case of: «Фелицией» of «Фелиция», «Марка» of «Марк», «Хьюго» of itself. */
const ENDS: [RegExp, string[]][] = [
  [/ией$/u, ['ия']], [/и[ию]$/u, ['ия', 'ий']], [/ием$/u, ['ий']], [/ие$/u, ['ий', 'ия']], [/[ое][йю]$/u, ['а', 'я']], [/[ое]м$/u, ['', 'й', 'о']],
  [/а$/u, ['']], [/я$/u, ['', 'й']], [/у$/u, ['а', '']], [/ю$/u, ['я', '', 'й']], [/е$/u, ['а', 'я', '', 'й']], [/ы$/u, ['а']], [/(?<=[гкхжчшщ])и$/u, ['а']], [/(?<![гкхжчшщ])и$/u, ['я']],
];
function firsts(word: string): string[] {
  const out = new Set([word]);
  if (HERS.has(word)) return [word];
  for (const [end, all] of ENDS) if (end.test(word)) { const stem = word.replace(end, ''); if (stem.length > 1) for (const one of all) if (one !== 'й' || /[аеиоуыэюя]$/u.test(stem)) out.add(stem + one); }
  // «Артём» is a name as it stands, and no case of "Art"
  return shortsOf(word).size ? [...out].filter((one) => one === word || shortsOf(one).size > 0) : [...out];
}
/** `whole`: the Russian name is in its first form already. */
function bySound(latin: string, russian: string, whole = false): boolean {
  const its = latinOf(latin);
  if (its.word.length < 4) return false;
  return (whole ? [russian] : firsts(russian)).some((one) => one.length > 1 && !APART.has(`${its.word.slice(1, -1)} ${one}`) && !APART.has(`${its.word.slice(1, -1)} ${russianOf(one)}`) && !(its.long > 0 && /[аеэ]$/u.test(one)) && reads(its, russianOf(one)));
}

// ---------- by the table, and by the short names ----------

/** As the tables are compared: without the soft sign, which one spelling has and another hasn't. */
const fold = (word: string): string => ru.fold(word).replace(/ь/gu, '');
type Row = { near: Set<string>; far: Set<string> };
let table: Map<string, Row[]> | null = null;
/** The rows of the names Russian has its own way with, by each name in them. */
function rowsWith(name: string): Row[] {
  if (!table) {
    table = new Map();
    for (const line of TOLD.trim().split('\n')) {
      const [near, far] = line.replace(' = ', ', ').split(' > ').map((side) => new Set(side.split(', ').map(fold)));
      const row = { near, far: far ?? new Set<string>() };
      for (const one of [...row.near, ...row.far]) table.set(one, [...(table.get(one) ?? []), row]);
    }
  }
  return table.get(name) ?? [];
}
let shorts: Map<string, Set<string>> | null = null;
/** The short names of a name, and the names it is short for: «Лена» and «Елена», "Kate" and "Katherine". One step only. */
function shortsOf(name: string): Set<string> {
  if (!shorts) {
    const all = new Map<string, Set<string>>();
    const add = (one: string, other: string) => { const had = all.get(one); if (had) had.add(other); else all.set(one, new Set([other])); };
    for (const [some, fulls] of [...ru.NAMES, ...ru.table(MORE_NAMES)]) for (const short of some) for (const full of fulls) {
      if (ru.isFamily(full)) continue; // «мама» is no first name
      const [a, b] = [short, full].map((one) => fold(one.replace(/\*$/u, '')));
      add(a, b);
      add(b, a);
    }
    shorts = all;
  }
  return shorts.get(name) ?? new Set();
}
let told: string[] | null = null;
/** The Russian names of the tables. */
function russianNames(): string[] {
  if (!told) { shortsOf(''); told = [...(shorts as Map<string, Set<string>>).keys()].filter(ru.isCyrillic); }
  return told;
}

/** Every name a word may stand for: itself in its first form, its short names, and what the table has for it; `far` by tradition only. */
type Ways = { near: Set<string>; far: Set<string>; /** the letters a Russian word that is one of them may begin with, null when it can't be said */ begins: Set<string> | null };
const WAYS = new Map<string, Ways>();
function waysOf(name: string): Ways {
  let ways = WAYS.get(name);
  if (ways) return ways;
  if (WAYS.size > 500) WAYS.clear();
  const russian = ru.isCyrillic(name);
  const [near, far] = [new Set(russian ? firsts(name) : [name]), new Set<string>()];
  for (const base of [...near]) {
    for (const row of rowsWith(base)) { const mine = row.near.has(base); for (const one of row.near) (mine ? near : far).add(one); for (const one of row.far) (mine ? far : near).add(one); }
    for (const one of shortsOf(base)) near.add(one);
  }
  // "Lena" stands in the table of short names as «Лена»
  if (!russian) for (const base of russianNames().filter((one) => near.has(one) || bySound(name, one, true))) for (const one of [base, ...shortsOf(base)]) near.add(one);
  for (const one of near) far.delete(one);
  WAYS.set(name, (ways = { near, far, begins: beginsOf([...near, ...far]) }));
  return ways;
}

/** Of most words of a life the first letter says that they are no such name. */
function beginsOf(names: string[]): Ways['begins'] {
  const out = new Set<string>();
  for (const name of names) {
    if (ru.isCyrillic(name)) { out.add(keyRu(name)[0] ?? ''); continue; }
    const { word } = latinOf(name);
    for (const { at, as } of rules.get(word[1]) ?? []) if (word.startsWith(at, 1)) for (const one of as) { if (!one) return null; out.add(keyRu(one)[0] ?? ''); }
  }
  return out;
}

/** «Фелисия» and «Фелиция»: one foreign name written in two ways in Russian. */
const keyRu = (word: string): string => russianOf(word).replace(/э/gu, 'е').replace(/[цч](?=и[яюей])/gu, 'с').replace(/(?<=[лсх])ю/gu, 'у');
function alikeRu(a: string, b: string): boolean {
  const key = keyRu(a);
  return key.length > 4 && firsts(russianOf(b)).some((one) => keyRu(one) === key);
}
const KNOWN = new Map<string, 0 | 1 | 2>();
/** How near two spellings are to being one name: 2 by its letters, its sounds or its short form, 1 only by tradition ("George" and «Георгий»), 0 not at all. */
export function oneName(one: string, other: string): 0 | 1 | 2 {
  const key = `${one} ${other}`;
  let had = KNOWN.get(key);
  if (had === undefined) {
    if (KNOWN.size > 30000) KNOWN.clear();
    KNOWN.set(key, (had = compared(fold(one.replace(/['’]s?$/u, '')), fold(other.replace(/['’]s?$/u, '')))));
  }
  return had;
}
function compared(a: string, b: string): 0 | 1 | 2 {
  if (a === b) return 2;
  if (Math.min(a.length, b.length) < 2) return 0;
  const { near, far, begins } = waysOf(a);
  const russian = ru.isCyrillic(b);
  if (russian && begins && !begins.has(keyRu(b)[0] ?? '')) return 0;
  const its = russian ? firsts(b) : [b];
  const isIt = (name: string): boolean => (ru.isCyrillic(name) === russian ? its.includes(name) || (russian && alikeRu(name, b)) : russian ? bySound(name, b) : bySound(b, name, true));
  return [...near].some(isIt) ? 2 : [...far].some(isIt) ? 1 : 0;
}

/** Whether a word is the name itself, by letters or sounds, and not by a short form or the table: «поля» is a word, though Polina may be «Поля». */
export function isItself(name: string, word: string): boolean {
  const [a, b] = [name, word].map((one) => ru.fold(one.replace(/['’]s?$/u, '')));
  const [ofA, ofB] = [a, b].map(ru.isCyrillic);
  if (ofA && ofB) { const his = firsts(a); return firsts(b).some((one) => his.includes(one)); }
  return ofA ? bySound(b, a) : ofB ? bySound(a, b) : a === b;
}
const IN_TABLES = new Map<string, boolean>();
/** Whether a word is a first name one of the tables has, in either alphabet and any case. */
export function isKnownName(word: string): boolean {
  const its = fold(word.replace(/['’]s?$/u, ''));
  let had = IN_TABLES.get(its);
  if (had === undefined) {
    if (IN_TABLES.size > 5000) IN_TABLES.clear();
    IN_TABLES.set(its, (had = inTables(its)));
  }
  return had;
}
function inTables(its: string): boolean {
  if (ru.isCyrillic(its)) return firsts(its).some((one) => shortsOf(one).size > 0 || rowsWith(one).length > 0);
  return shortsOf(its).size > 0 || rowsWith(its).length > 0 || russianNames().some((one) => bySound(its, one, true));
}

// ---------- in my lines ----------

const A_NAME = /(?<!\p{L})\p{Lu}\p{Ll}+(?!\p{L})/gu;
/** Whether a text names somebody called so. Only a word with a capital letter is a name. */
export const saysName = (text: string, name: string, least: 1 | 2 = 2): boolean => (text.match(A_NAME) ?? []).some((word) => oneName(name, word) >= least && !ru.SMALL.has(word.toLowerCase()));

export type Spelled = { /** the words of the index that are this name */ stems: Set<string>; /** 1 when my lines have it by tradition only */ least: 1 | 2 };
const SPELLED = new WeakMap<Entry[], Map<string, Spelled>>();
const LETTERS = new WeakMap<Entry[], Map<string, string[]>>();
/** The words of my lines by their first letter, once for a life. */
function byLetter(found: Entry[]): Map<string, string[]> {
  let its = LETTERS.get(found);
  if (!its) {
    LETTERS.set(found, (its = new Map()));
    for (const word of new Set([...wordsIn(found, false), ...wordsIn(found, true)])) { const had = its.get(word[0]); if (had) had.push(word); else its.set(word[0], [word]); }
  }
  return its;
}
/** How my lines write a name, in either alphabet. */
export function spelledIn(found: Entry[], name: string): Spelled {
  let had = SPELLED.get(found);
  if (!had) SPELLED.set(found, (had = new Map()));
  const key = fold(name.replace(/['’]s?$/u, ''));
  let its = had.get(key);
  if (its) return its;
  const { near, far } = waysOf(key);
  its = { stems: new Set(), least: 2 };
  for (const [names, least] of [[near, 2], [far, 1]] as const) {
    const stems = new Set([...names].flatMap((one) => stemsLike(one, found)));
    // the index has words without their ends: whether one is the name is read in the lines
    const some = [...stems].filter((stem) => [false, true].some((chats) => linesWith(found, [stem], chats).slice(0, 60).some(({ text }) => saysName(text, key, least))));
    if (some.length) { its = { stems: new Set(some), least }; break; }
  }
  had.set(key, its);
  return its;
}
/** The words of the index that may be a name, whichever alphabet they are in. */
function stemsLike(name: string, found: Entry[]): string[] {
  const words = byLetter(found);
  const has = (stem: string): boolean => linesWith(found, [stem]).length > 0 || linesWith(found, [stem], true).length > 0;
  const out = stemsOf(name).filter(has);
  if (ru.isCyrillic(name)) {
    const russian = russianOf(name).replace(/(?<=..)[аеоуыиюя]+$/u, '');
    for (const [letter, all] of rules) {
      if (!all.some((rule) => rule.as.some((as) => as !== '' && russian.startsWith(as)))) continue;
      for (const word of words.get(letter) ?? []) if (word.length > 1 && Math.abs(word.length - russian.length) < 4 && reads(latinOf(word), russian, true)) out.push(word);
    }
    // the same foreign name in its other Russian spelling
    const begin = keyRu(russian).slice(0, 3);
    if (russian.length > 3) for (const word of words.get(name[0]) ?? []) if (Math.abs(word.length - russian.length) < 3 && keyRu(word).slice(0, 3) === begin) out.push(word);
  } else {
    const latin = latinOf(name);
    const letters = new Set((rules.get(latin.word[1]) ?? []).filter(({ at }) => latin.word.startsWith(at, 1)).flatMap(({ as }) => as.map((one) => one[0] ?? '')).filter(Boolean));
    for (const letter of letters) for (const word of words.get(letter) ?? []) if (word.length > 1 && word.length <= name.length + 3 && reads(latin, russianOf(word), true)) out.push(word);
  }
  return out;
}
