// Whether an answer says what was asked. Many rules answer, and each knows its own words: "did Danny ever send me the 600" was told by how
// many messages Danny and I wrote, for the rule heard "send me" and nothing of the 600. So what was found is held against the question once
// more: a word of it that is in neither the answer nor its lines wasn't heard; a line that asks the same question is no answer to it, but
// the next message may be one; "I can't find the ring" doesn't say where I found it, and a list of what I want to do doesn't say I did.
// What doesn't hold gives way to the nearest line that does, and without one to "nothing says so" with the nearest lines under it.
//
// In English and Russian. Phone-only.

import { words as stemsOf, type Entry, type Marks } from './ask.ts';
import { MONTH_NAMES } from './dates.ts';
import { A_MONTH, alike, asWords, DOING, EMPTY, FINDS, HOW_MUCH, isNamed, LEFT_WORK, lineSaid, linesOfThings, NOT_DONE, OF_A_TIME, ofAnother, ofNoLine, onlyOfMe, PAST, saysIt, whomIn, type Thing } from './closest.ts';
import { sameName, placeAsked } from './again.ts';
import { apartIn, bringsUp, onlyAFigureOf, sentenceWith, type Asks } from './apart.ts';
import { kinOf } from './kin.ts';
import { quotesAside } from './aside.ts';
import { dayAsked } from './theday.ts';
import { clip, fromOf, OWN, phrase, quoted, type LeadLife, type Reply } from './lead.ts';
import { hasIt, LIKE, linesOf, lookedFor, type Part } from './lookedfor.ts';
import { otherTongue, saysIt as sayIt } from './twotongues.ts';
import { A_NAMED_PLACE, A_PLACE, around, ASKING, headOf, keptOut, nearest, passagesOf, timeAskedOf, toldOf, type Near } from './nearest.ts';
import { A_VERDICT, opinionOf } from './opinion.ts';
import { ofAnotherOne, onlySounds, sameLand } from './sounds.ts';
import { didNot, iGaveIt, neverGot, toOthers } from './didnot.ts';
import { begunByAnother, doneByAnother, ofAnother as howAnotherIs } from './whodid.ts';
import { namesThem, type Who } from './relatives.ts';
import { partWith } from './theirlines.ts';
import { ofAnotherTime } from './timeasked.ts';
import { dayIn, plainly } from './whowhat.ts';
import { firstOf } from './names.ts';
import { anotherDid, knowing, type Knows } from './whosedeed.ts';
import * as ru from './words.ts';

type Answered = Extract<Reply, { kind: 'answer' }>;
type Asked = { q: string; today: string; /** the year I turned fourteen, when the question is about my childhood */ kid: string | null; things: Wanted[]; others: Who[]; /** a name in the question that nobody here was found by: «Веру» */ lost: string[]; hidden: (entry: Entry) => boolean; knows: Knows };
/** A thing that is asked for, and what the search looks for it by (lookedfor.ts): a line is held against the question in the same words it was found by. */
type Wanted = Thing & { part?: Part };
/** "What did Priya find": enough to look for, and too little to tell a line by. */
const LAST_RESORTS = new Set('find like liked gone died left call want name say made make нашел хочет зовут'.split(' ').flatMap((one) => stemsOf(one)));
const AS_A_CHILD = /(?<!\p{L})(?:as a (?:little )?(?:kid|child|girl|boy)|when i was (?:a (?:little )?(?:kid|child|girl|boy)|little|small)|in my childhood|в детстве|когда я был[аи]? (?:маленьк\p{L}+|реб[её]нком))(?!\p{L})/u;
const OF_CHILDHOOD = /(?<!\p{L})(?:as a (?:\p{L}+ )?(?:kid|child|girl|boy)|when i was (?:an? )?(?:\p{L}+ )?(?:kid|child|girl|boy|little|small|young|\d{1,2}|in school|at school)|childhood|my (?:grandma|grandmother)['’]s|kindergarten|elementary|(?:в|из|моего|моё|мое) детств\p{L}*|реб[её]нком|маленьк(?:ая|ой|им) (?:я|был)|я был[аи]? маленьк|в садике|в детском саду|в школе|в \d{1,2} лет)(?!\p{L})/iu;
const OF_A_CHILD = new Set(['a child kid girl boy little small childhood', 'детстве маленькая маленькой маленьким маленький ребенком'].flatMap((one) => stemsOf(one)));
const A_WEEKDAY = /^(?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|new|year'?s?|eve|christmas|easter|halloween|thanksgiving|нов\p{L}{2,3}|год\p{L}{0,2}|рождеств\p{L}+|пасх\p{L}+)$/u;
/** «Как я обычно мирюсь с Верой»: a line of it needn't say "usually", when it has her. */
const OF_HABIT = new Set('обычно всегда часто usually always often'.split(' ').flatMap((one) => stemsOf(one)));
/** One question is read up to eight times on its way through the rules: once is enough. */
let read: { question: string; found: Entry[]; people: LeadLife['people']; today: string; marks: Marks; asked: Asked }[] = [];
export function askedIn(question: string, life: LeadLife, marks: Marks): Asked {
  const had = read.find((one) => one.question === question && one.found === life.found && one.people === life.people && one.today === life.today && one.marks === marks);
  if (had) return had.asked;
  const asked = readQuestion(question, life, marks);
  read = [{ question, found: life.found, people: life.people, today: life.today, marks, asked }, ...read].slice(0, 4);
  return asked;
}
function readQuestion(question: string, life: LeadLife, marks: Marks): Asked {
  const q = asWords(question);
  const words = q.split(' ');
  const whos = whomIn(words, life, marks);
  const others = whos.filter(isNamed);
  // each thing with what the search knows of it, for its word in the other language
  const { parts, rules } = lookedFor(q, life, marks, question);
  const things: Wanted[] = rules.map(({ thing, part }) => (part < 0 ? thing : { ...thing, part: parts[part] }));
  // «др» and "ny": two letters the rules leave out, and the search doesn't; not the name of somebody
  const names = new Set(whos.flatMap(({ from, to }) => words.slice(from, to + 1)).flatMap((word) => [word, ...stemsOf(word)]));
  parts.forEach((part, i) => { if (part.worth === 1 && !part.number && !LAST_RESORTS.has(part.stem) && !part.stem.startsWith('@') && !names.has(part.stem) && !rules.some((one) => one.part === i)) things.push({ ...part, part }); });
  const lost = (question.match(/(?<=\p{L},? )\p{Lu}\p{Ll}{2,}/gu) ?? []).map((word) => word.toLowerCase().replace(/ё/gu, 'е')).filter((word) => words.includes(word) && !names.has(word) && !A_MONTH.test(word) && !A_WEEKDAY.test(word) && !EMPTY.has(word) && !stemsOf(word).some((stem) => names.has(stem) || things.some((thing) => thing.stem === stem || thing.stem.startsWith(stem) || stem.startsWith(thing.stem))));
  const asKid = AS_A_CHILD.test(q);
  const kid = asKid ? (life.me?.born ? String(Number(life.me.born) + 14) : '0000') : null;
  return { q, today: life.today, kid, things: things.filter(({ stem }) => !(asKid && OF_A_CHILD.has(stem)) && !(others.length > 0 && OF_HABIT.has(stem))), others, lost, hidden: keptOut(question, life, marks, new Set(others.map(({ name }) => name))), knows: knowing(life) };
}
/** What is asked, as apart.ts holds it against a line: once for a question. */
const ASKS_OF = new WeakMap<Asked, Asks>();
export function asksOf(asked: Asked): Asks {
  let its = ASKS_OF.get(asked);
  if (!its) ASKS_OF.set(asked, (its = { q: asked.q, others: asked.others, knows: asked.knows, things: asked.things.map((thing) => ({ light: ASKING.has(thing.stem) || LIGHT.has(thing.stem), has: (text) => isIn(thing, text, stemsOf(text)) })) }));
  return its;
}
/** Whether a text has a name in any of its cases (its beginning, and up to three letters more) or in the other alphabet. */
const saysName = (word: string, text: string): boolean => new RegExp(`(?<!\\p{L})${word.slice(0, Math.max(2, word.length - (ru.isCyrillic(word) ? 1 : 0)))}\\p{L}{0,3}(?!\\p{L})`, 'iu').test(text.replace(/ё/gu, 'е')) || (text.match(/\p{Lu}\p{Ll}+/gu) ?? []).some((name) => sameName(name, word));
/** Whether a line has the words of the question, and not together, of somebody else, or as a turn of speech (apart.ts). */
const elsewhere = (asked: Asked, entry: Entry): boolean => asked.lost.some((word) => !saysName(word, entry.text)) || onlyAFigureOf(asksOf(asked), entry.text) || apartIn(asksOf(asked), entry, entry.kind === 'chat' ? '' : headOf(entry.text)) !== null || anotherDid(asksOf(asked), entry);
/** Whether what was found in other words than I asked in is a line where somebody else did it: the other words may have left out who, or what was done. */
export function toldOfAnother(question: string, reply: Reply, life: LeadLife, marks: Marks): boolean {
  const its = reply.kind === 'answer' && !isMade(reply) ? lineOf(reply, life) : undefined;
  return !!its && anotherDid(asksOf(askedIn(question, life, marks)), its);
}
/** What isn't shown as near either: a turn of speech, and what is nobody's business and has only a part of the question. */
const unfit = (question: string, asked: Asked, entry: Entry): boolean => onlyAFigureOf(asksOf(asked), entry.text) || (bringsUp(question, entry.text) && elsewhere(asked, entry));
const OF_COLOR = /^(?:colou?r|цвет)$/u;
const A_COLOR = /(?<!\p{L})(?:red|orange|yellow|green|blue|navy|teal|purple|pink|brown|beige|black|white|gr[ae]y|gold(?:en)?|silver|красн|оранж|ж[её]лт|зел[её]н|голуб|син(?:ий|яя|ее|ие)|фиолет|розов|коричнев|беж|ч[её]рн|бел(?:ый|ая|ое|ые)|сер(?:ый|ая|ое|ые)|золот|серебр)/iu;
/** "First day at the bookshop": I worked there. */
const A_DAY_AT = /(?<!\p{L})(?:first|last) day (?:at|in)|(?<!\p{L})started (?:at|as)|начал\p{L}* работ\p{L}*|(?:перв|последн)\p{L}+ день (?:в|на)/iu;
/** The towns and countries of one word, by each of their names in both languages: a word of "San Remo" is no town. */
let towns: Map<string, number> | undefined;
const townOf = (stem: string): number | undefined => (towns ??= new Map(ru.PLACES.flatMap(([russian, english], i) => [...russian, ...english].filter((name) => /^\p{L}{4,}$/u.test(name)).flatMap((name) => stemsOf(name).map((one): [string, number] => [one, i]))))).get(stem);
/** Whether a word of a line is the very word that is asked for in the other language. The search may take the beginning of a word for it, or
 * one that sounds like it, for it only shows; what is told needs the very word in the text. */
function sameWord({ part }: Wanted, stem: string, text: string): boolean {
  if (!part || part.number || ru.isCyrillic(stem) === part.russian) return false;
  const town = townOf(part.stem);
  if (town !== undefined && town === townOf(stem)) return true;
  return otherTongue(part.rows, stem, part.russian) && sayIt(part.rows, text, part.russian);
}
const SAME_WORD = 0.8;
/** How much a word of a line is the thing that is asked for: the word itself, also in the other language, or less for another word for it. */
const likeIt = (thing: Wanted, stem: string, text: string): number => { const how = alike(thing.stem, thing.root, thing.groups, stem); return how < SAME_WORD && sameWord(thing, stem, text) ? SAME_WORD : how; };
export const isIn = (thing: Wanted, text: string, stems: string[], least = 0): boolean => (!least && thing.groups.some((group) => group.includes('job')) && A_DAY_AT.test(text)) || (!least && thing.groups.some((group) => group.includes('cost')) && A_SUM.test(text)) || (!least && OF_COLOR.test(thing.stem) && A_COLOR.test(text)) || (thing.number ? new RegExp(`(?<!\\d)${thing.number}(?!\\d)`, 'u').test(text) : stems.some((stem) => likeIt(thing, stem, text) > least || (!least && stem.length > 5 && thing.stem.length > 5 && stem.slice(0, 5) === thing.stem.slice(0, 5))));

/** A line as it is, with or without how old it is before it (wholeasked.ts: withAge). */
const RAW = /^(?:The last I have about it is \d+ years old\. |Последнее об этом здесь написано \d+ \p{L}+ назад\. )?(?:(?:On|In) [^.:]{3,110}: |(?:(?:\d{1,2} )?\p{L}+ )?(?:19|20)\d\d(?: года)?, [^«.]{1,70}: «)/u;
/** Of an age and a day that is worked out: said in other words than asked. */
const OF_AGES = new Set('dating возраст следующ числ календар стоит всю сам полност talk less text old age birthday исполнил понедельник воскресен'.split(' '));
/** The things a question asks for that neither the answer nor its first line says. */
export function unheard(question: string, reply: Answered, life: LeadLife, marks: Marks, whole = ''): Thing[] {
  const { things } = askedIn(question, life, marks);
  // whose chat it is: the whole name, where the card has only the first
  const names = CARD.test(reply.say) ? life.people.filter(({ name }) => reply.say.startsWith(firstOf(name))).map(({ name }) => name).join(' ') : '';
  const said = `${names} ${reply.say} ${whole} ${reply.full ?? ''} ${reply.lines.slice(0, 1).map(({ text, kind }) => `${kind} ${text}`).join(' ')}`.replace(/(?<=\d),(?=\d{3})/gu, '');
  const stems = stemsOf(said);
  return things.filter((thing) => !ASKING.has(thing.stem) && !isIn(thing, said, stems));
}
/** Whether what is asked by «в каком» or "which" is only another thing's word: «в каком районе мы живем» and «пусть живет там». */
function crowded(asked: Asked, said: string): Thing[] {
  const { things, q } = asked;
  const named = WHICH.exec(q)?.[1];
  const focus = named ? stemsOf(named)[0] : undefined;
  if (!focus || things.length < 2) return [];
  const stems = stemsOf(said);
  const used = new Set<string>();
  const same = (thing: Wanted) => stems.some((stem) => alike(thing.stem, thing.root, [], stem) >= 0.8);
  return [...things].sort((a, b) => Number(same(b)) - Number(same(a))).filter((thing) => {
    if (thing.number || ASKING.has(thing.stem)) return false;
    const its = stems.filter((stem) => likeIt(thing, stem, said) > 0);
    const free = its.find((stem) => stem === thing.stem && !used.has(stem)) ?? its.find((stem) => !used.has(stem));
    if (free) used.add(free);
    return thing.stem === focus && !!its.length && !free;
  });
}

// ---------- a line against the question ----------

/** "When I was seven" and «когда мы переехали» tell of a time, unless they end with a question. */
const OPENS = /^(?:(?:ma|mom|mami|hey|ok|so|and|babe|мам|пап|слушай|а|и|ну) ){0,3}(?:where|when(?! (?:i|it|we|he|she|they|the|my|you)(?!\p{L}))|what|whats|who|why|how|which|где|когда(?! (?:я|мы|он|она|они|оно|мне|у)(?!\p{L}))|что|кто|как|какой|какая|какое|какие|какого|сколько|куда|почему|зачем|за что|из[- ]за чего|(?:did|have|has|are|is|do|does|can|could|will) (?:you|u|he|she|they|we))(?!\p{L})/iu;
/** "Wifi password pls, can't find it" asks for it, without a sign of a question. */
const ASKS_FOR = /(?<!\p{L})(?:pls|plz|please|remind me|(?:can'?t|cannot|can not) find|(?:don'?t|do not) (?:know|remember)|no idea|напомни\p{L}*|скинь\p{L}*|пришли\p{L}*|подскажи\p{L}*|не (?:могу найти|помню|знаю)|понятия не имею)(?!\p{L})/iu;
const ASKS = { test: (text: string): boolean => /\?\s*$/u.test(text) || OPENS.test(text) || (text.split(/\s+/u).length < 10 && ASKS_FOR.test(text)) };
/** "Can't find", «не могу найти»: said of what is asked for as done. */
const NOT_YET = /(?<!\p{L})(?:can'?t|cant|cannot|couldn'?t|couldnt|didn'?t|didnt|haven'?t|havent|not|never|не|нигде)(?: \p{L}+){0,2} (?:find|found|see|наш[её]?л\p{L}*|найти|вижу)(?!\p{L})|(?<!\p{L})(?:lost|loosing|losing|потерял\p{L}*)(?!\p{L})/iu;
const ASKS_FOUND = /(?<!\p{L})(?:f(?:ind|ound)|where (?:was|were) (?:my|the)|нашел|нашла|нашли|нашелся|нашлась|нашлось|нашлись)(?!\p{L})/u;
/** A list of what is to be, not of what is: goals, questions for the doctor, names to choose from. */
const TO_BE = /^(?:(?:19|20)\d\d )?(?:my )?(?:(?:19|20)\d\d )?(?:goals?|resolutions?|to ?do|things to|ideas?|wish ?list|bucket list|names for|questions|gift ideas|plans?|a (?:wish|worry) of mine|цели|планы?|список|спросить|вопросы|идеи|хочу|мечты)(?!\p{L})/iu;
export const A_SUM = /[$€£₽]\s?\d|\d\s?(?:[$€£₽]|k(?!\p{L})|dollars|bucks|euros?|pounds|grand|бакс|руб|лар|тыс|евро|долл)|(?<![\d:.])\d{2,6}(?!\d|[:.]\d)|(?<!\p{L})(?:free|hundred|thousand|бесплатно|тысяч\p{L}*|сто|двести|триста|пятьсот)(?!\p{L})/iu;
/** A link comes with the title of the page, "Oak Shelf, 47.2 inch": there only what has a currency is a price. */
const OF_CURRENCY = /[$€£₽]\s?\d|\d\s?(?:[$€£₽]|k(?!\p{L})|dollars|bucks|euros?|pounds|grand|бакс|руб|лар|тыс|евро|долл)/iu;
/** Every sum of money in a text. */
const A_SUM_ALL = /[$€£₽]\s?\d[\d,.]*|\d[\d,. ]*(?:[$€£₽]|k(?!\p{L})|dollars|bucks|euros?|pounds|grand|бакс\p{L}*|руб\p{L}*|лар\p{L}*|тыс\p{L}*|евро|долл\p{L}*)/giu;
/** "What's the code for the gate": the line has the code itself, "gate is 4410 now", and not that word. */
export const OF_A_CODE = /^(?:code?|pin|combo|код|пинкод)$|^(?:passcod|passwor|combin|парол)/u;
export const ASKS_CODE = /(?<!\p{L})(?:codes?|pin|passcodes?|passwords?|combo|combination|numbers? (?:for|to|of) (?:the |my |our )?(?:\p{L}+ )?(?:safe|lock|locker|gate|door|alarm|suitcase)|парол\p{L}|код\p{L}?|пин-?код\p{L}?)(?!\p{L})/u;
export const A_CODE = /(?<![\p{L}\d$€£₽.,:+/-])(?!(?:19|20)\d\d(?!\d))[#*]?\d{4,8}[#*]?(?![\p{L}\d]|[.,:/-]\d)|(?<![\p{L}\d@/.])(?=\p{L}*\d)(?=\d*\p{L})(?!\d+(?:st|nd|rd|th|am|pm|k|kg|km|cm|mm|m|h|x|s|g|lb|lbs|oz|ml|l|min|й|я|го|е|х|р|кг|км|см|м|ч)(?![\p{L}\d]))[\p{L}\d_!-]{6,}|(?<!\d)\d{1,2}(?:[ ,-]+(?:then |and |потом )?\d{1,2}){2}(?!\d)/u;
const A_NUMBER = /\d|(?<!\p{L})(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|half|hundred|once|twice|один|одна|одно|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|\p{L}+надцать|двадцать|тридцать|сорок|пол\p{L}*|сто|раз)(?!\p{L})/iu;
const ASKS_SUM = /(?<!\p{L})(?:how much (?:is|was|are|were|did|do|does|money|have i saved|has)|сколько (?:стоил|стоит|заплат|плат|долж|денег|зараб|получа))/u;
const A_PRICE = /[$€£₽]|\d\s?k(?!\p{L})|(?<!\p{L})(?:dollars?|bucks|euros?|pounds?|grand|pa(?:y|id|ying)|cost\p{L}*|price\p{L}*|for|sold|bought|spen[dt]\p{L}*|charg\p{L}*|ow(?:e|es|ed)|rent|want\p{L}*|ask(?:ing|ed)?|free|sav(?:e|ed|ings)|made|make|earn\p{L}*|salary|sent|send|venmo\p{L}*|zelle\p{L}*|total|deposit|bill|fee|лар|руб\p{L}*|тыс\p{L}*|евро|долл\p{L}*|сто(?:ит|ил|ила|ило|или|ят)|заплат\p{L}*|плат\p{L}+|отдал\p{L}*|куп\p{L}+|за|цен\p{L}+|прода\p{L}+|вышло|обош\p{L}+|взял\p{L}*|бакс\p{L}*|бесплатн\p{L}+|накоп\p{L}+|долж\p{L}+|долг\p{L}*|зарплат\p{L}*|перев\p{L}+|скин\p{L}+|аренд\p{L}+)(?!\p{L})/iu;
const OF_A_PRICE = /(?<!\p{L})(?:how much (?:is|was|are|were)|costs?|стои(?:т|л\p{L}?)|почем)(?!\p{L})/u;
const ASKS_VALUE = /^(?:what(?:['’]?s| is| was)?|какой|какая|какое|какие) (?:\p{L}+ ){0,3}(?:a1c|weight|blood pressure|blood sugar|cholesterol|height|temperature|dose|dosage|давление|вес|рост|сахар|холестерин|температура|доза)(?!\p{L})/u;
const HOW_HIGH = /(?<!\p{L})(?:high|low|normal|fine|good|высок\p{L}*|низк\p{L}*|норм\p{L}*)(?!\p{L})/iu;
const BLOOD_TYPE = /(?<!\p{L})(?:blood (?:type|group)|групп\p{L}+ крови)(?!\p{L})/u;
const A_BLOOD_TYPE = /(?<!\p{L})(?:ab|[abo0ав])(?:[-−–](?![\p{L}\d ])|\s?(?:\+|\(?rh|pos(?!t)|neg|плюс|минус|положит|отриц))|(?:перв|втор|трет|четв[её]рт)\p{L}*(?: группа)?[ ,]+(?:положит|отриц|плюс|минус|группа)|(?:перв|втор|трет|четв[её]рт)\p{L}* группа|(?<!\p{L})(?:I{1,3}|IV|[1-4])\s?(?:\(?rh|[+]|[-−–](?![\p{L}\d]))/iu;
/** What happened to me alone, and when or where: no name in it, and no "we". */
const ME_ALONE = /^(?:when|where|how|why|когда|где|как|почему) (?:did|was|have) i (?!(?:tell|told|say|said|write|wrote|ask|asked|get|send|sent|meet|see)(?!\p{L}))|^(?:когда|где|как|почему) я (?!(?:сказал|писал|написал|спросил|встретил|видел)\p{L}*)/u;
const OF_YOU = /(?<!\p{L})(?:you|you'?re|u|ur|your|ты|тебе|тебя|вы|вам)(?!\p{L})/iu;
const OF_ME = /(?<!\p{L})(?:i|i'?m|we|we'?re|my|our|me|us|я|мы|мне|меня|нам|нас|мо[йяею]|наш(?![её]?л)\p{L}*)(?!\p{L})/iu;
const OFFERS = /(?<!\p{L})(?:(?:could|can|should|shall|wanna|want to|gonna|will|would) (?:we|you|u|i)|(?:we|you|u|i) (?:could|should|wanna|want to)|let'?s|давай\p{L}*|поехали|поедем|пойд[её]м|пошли|хочешь|хотите)(?!\p{L})/iu;
const ASKS_HOUR = /(?<!\p{L})(?:what time|во сколько(?! лет)|в котором часу|который час)(?!\p{L})/u;
const AN_HOUR = /\d{1,2}[:.]\d\d|\d ?(?:am|pm)(?!\p{L})|(?<!\p{L})(?:at|by|в|к) (?:\d{1,2}(?!\d)|noon|midnight|полдень|полночь|час|два|три|четыре|пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать)(?!\p{L})/iu;
/** "Who was there for me when Abue died": the event is known, the rest of the question isn't. */
const WHEN_IT_WAS = /^(?!when|когда)(.+?) (?:when|the day|after|когда|в день|после того как) (?!was |were |did |is |are )(.+)$/u;
const OF_DEATH = /^(?:I wrote on .{5,20} that .{2,60} passed away|\p{L}.{0,60} passed away|Моё сообщение о том, что|.{2,60} (?:больше нет|умер))/u;
const SAYS = /(?<!\p{L})(?:what (?:did|does|has|had) .+ (?:say|said|tell|told|write|wrote|answer\p{L}*|reply|text)|что (?:\p{L}+ ){0,3}(?:сказал\p{L}*|ответил\p{L}*|написал\p{L}*|говорит|говорил\p{L}*))(?!\p{L})/u;
/** A card about somebody: how much we wrote and since when. */
const CARD = /^(?:.{1,60} and I have written [\d,]+ messages|The last message between|Yes, .{1,60} and I wrote (?:at least )?[\d,]+ messages|.{1,60}: мы написали друг другу|Мы с .{1,60} написали друг другу)/u;
export const isCard = (say: string): boolean => CARD.test(say);
const OF_WRITING = /(?<!\p{L})(?:wr[io]te|written|writing|text\p{L}*|messag\p{L}*|talk\p{L}*|chat(?!gpt)\p{L}*|contact|touch|speak|spoke|hear|heard|repl(?:y|ied)|вестей|слыш\p{L}*|sms|смс|пис\p{L}*|переписыва\p{L}*|переписк\p{L}*|сообщен\p{L}*|общал\p{L}*|общаемся|разговар\p{L}*|говорил\p{L}*)(?!\p{L})/u;

const tellsOf = (entry: Entry): { theirs: string; mine: string; last: string } => {
  const told = toldOf(entry);
  return told ? { theirs: told.words, mine: told.mine, last: told.mine || told.words } : { theirs: '', mine: entry.text, last: entry.text };
};
/** The word right after "which" and «какой»: what the answer has to name. */
const WHICH = /(?<!\p{L})(?:which|what|how much|в как(?:ом|ой)|как(?:ой|ая|ое|ие|ого|ую|их))\s+(\p{L}{3,})/u;

/** Asked who did or what was, not when. */
const HAS_BEEN = /^(?:кто|куда|что) (?:\p{L}+ ){0,3}\p{L}{2,}(?:л|ла|ли|лся|лась|лись)(?!\p{L})|^(?:who|where) (?:came|visited|went|did)(?!\p{L})/u;
const MOVED_OUT = /(?<!\p{L})mov(?:e|ed|ing) (?:out|away)(?!\p{L})/u;
const MOVED_IN = /(?<!\p{L})mov(?:e|ed|ing) (?:in|into)(?!\p{L})/u;
const REPAID = /(?<!\p{L})(?:(?:pay|paid|give|gave) (?:me |him |her |them |it |us )?back|вернул\p{L}*|отдал\p{L}*)(?!\p{L})/u;
const LENDS = /(?<!\p{L})(?:(?:can|could) (?:u|you|i) (?:lend|borrow)|i(?:'ll| will)? pay (?:u|you) back|дай в долг|займи|одолжи)(?!\p{L})/iu;
/** "First grade", «второй класс»: which one of them, by its number. */
const WHICH_ONE: [RegExp, number][] = [[/^(?:first|1st|перв)/u, 1], [/^(?:second|2nd|втор)/u, 2], [/^(?:third|3rd|трет)/u, 3], [/^(?:fourth|4th|четв[её]рт)/u, 4], [/^(?:fifth|5th|пят(?:ый|ого|ом|ая|ой|ую|ое))/u, 5]];
const numbered = (text: string): { n: number; of: string }[] => [...plainly(text).matchAll(/(?<!\p{L})(first|second|third|fourth|fifth|[1-5](?:st|nd|rd|th)|перв\p{L}+|втор\p{L}+|трет\p{L}+|четв[её]рт\p{L}+|пят(?:ый|ого|ом|ая|ой|ую|ое)) (?=(\p{L}{4,}))/gu)].flatMap(([, word, of]) => { const its = WHICH_ONE.find(([is]) => is.test(word)); return its && !EMPTY.has(of) ? [{ n: its[1], of: stemsOf(of)[0] ?? of }] : []; });
/** "My first time on skis", «когда я впервые…»: a line that says it was the first is the one, where any other is just another time. */
const ASKS_FIRST = /(?<!\p{L})(?:first|впервые|перв\p{L}+)(?!\p{L})/u;
/** "My first job" is one job, where "when did we first meet" is any line about it. */
const ASKS_THE_FIRST = /(?<!\p{L})(?:(?:my|the|our|very) first (?!time)|перв(?:ый|ая|ое|ую|ой|ого|ом) (?!раз(?!\p{L})))\p{L}/u;
const SAYS_FIRST = /(?<!\p{L})(?:first|1st|впервые|перв\p{L}+|(?:never|ни разу|никогда)(?= .*(?:before|раньше|прежде|до этого)))(?!\p{L})/iu;
/** Asked for and not got yet: "I applied for the night shift" isn't the day I got it. */
const TRIED_FOR = /(?<!\p{L})(?:appl(?:y|ied|ying) (?:for|to)|interview\p{L}* (?:for|with|at)|подал\p{L}* (?:заявк\p{L}|документ\p{L}+|на)|откликнул\p{L}+|собеседован\p{L}+)(?!\p{L})/iu;
/** "When did Lev start first grade" and a line of the second one. */
export function otherNumber(question: string, text: string): boolean {
  const which = numbered(plainly(question))[0];
  if (!which) return false;
  const its = numbered(text).filter(({ of }) => of === which.of);
  return its.length > 0 && !its.some(({ n }) => n === which.n);
}
/** "b7", "d4", "a320": a letter or two with a number are a name of their own. */
const codesIn = (text: string): string[] => text.split(' ').filter((word) => /^[a-zа-я]{1,2}\d{1,4}$/u.test(word));
/** Why a line doesn't say what was asked, or null when it may. `after`: what was said next is counted too. */
/** "What was my thesis about", «о чём моя диссертация». */
const OF_WHAT = /^what (?:is|was|are|were) .+ about$|^о ч[её]м (?!я |мы )/u;
const IN_HOSPITAL_I = /(?<!\p{L})(?:(?:i|me) .*(?:hospital|icu)|(?:я|меня) .*(?:больниц|реанимаци|стационар))/iu;
/** «Марта в реанимации» in my diary is said of Marta, whoever she is. */
const ANOTHER_IN = /^\P{L}*(?!(?:Я|Мы|Опять|Снова|Уже|Теперь|Сегодня|Вчера|Завтра|День|Ночь|Сутки|Неделю|Месяц|Пока|Еще|Ещё|Один|Одна|Лег|Сам|Сама|Трет\p{L}+|\p{L}+ (?:день|ночь|сутки|недел\p{L}|раз|месяц))(?!\p{L}))\p{Lu}\p{Ll}*(?<!ый|ой|ая|ое|ые|л|ла|ли|лась|лся|лись|у|ю|м) (?:\p{L}+ )?в (?:больниц\p{L}+|реанимаци\p{L}+|стационар\p{L}*)/u;
/** Whether the first sentence of a line about a hospital has somebody else there. */
export const anotherIn = (text: string): boolean => ANOTHER_IN.test(text.split(/(?<=[.!?:])\s+/u).find((one) => /(?<!\p{L})(?:больниц|реанимаци|стационар)/iu.test(one)) ?? '');
const GAVE_ME_WHAT = /(?<!\p{L})what did (\p{L}+) (?:give|get|buy|send|bring) me(?!\p{L})|(?<!\p{L})что мне (?:по)?дарил\p{L}* (\p{L}+)|(?<!\p{L})что (?:по)?дарил\p{L}* мне (\p{L}+)/u;
export const GAVE_ME = /(?<!\p{L})(\p{Lu}\p{Ll}+)(?: \([^)]{1,40}\))? (?:gave|got|bought|sent|brought) (?:me|us)(?!\p{L})/gu;
const HOW_MANY_MINE = /^(?:(?:so|and|а|и) )?(?:how many (?:\p{L}+ )??(\p{L}{3,}) do i (?:have|own)|сколько (?:у меня (\p{L}{3,})|(\p{L}{3,}) у меня))$/u;
const SOME_NUMBER = String.raw`(?<!\p{L})(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|dozens?|both|another|first|second|third|my|од(?:ин|на|но|ной)|дв(?:а|е|ух|умя)|три|тр[её]х|четыр\p{L}+|пят\p{L}|шест\p{L}|сем\p{L}|восем\p{L}|девят\p{L}|десят\p{L}|втор\p{L}+|перв\p{L}+|трет\p{L}+|мо(?:й|я|и|их|ей|им))`;
const LEFT_IT = /(?<!\p{L})(?:leave|left|move (?:out of|away from)|moved (?:out of|away from)|уехал\p{L}*(?: \p{L}+)? из|переехал\p{L}* из) (\p{L}[\p{L} -]+)$/u;
const LEFT_FOR = /(?<!\p{L})(?:leave|left|leaving|уехал\p{L}* из|уезжаю из) (\p{Lu}\p{L}+(?: \p{Lu}\p{L}+)?)(?: for|[^.:!?]{0,40}? and (?:came|went|flew|moved|returned|got) (?:back |home )*to| в) (\p{Lu}\p{L}+(?: \p{Lu}\p{L}+)?)/u;
const I_DID_RU = /^(?:что|кого|где|когда|сколько|чем) я (?:\p{L}+ )?(\p{L}{3,}л[аи]?)(?!\p{L})/u;
const MY_BIRTHDAY = /(?<!\p{L})(?:my birthday|(?:мо[йе]\p{L}*|ко мне на) (?:день рождения|дне рождения|др))(?!\p{L})/u;
const OF_ANOTHER_ONES = /(?<!\p{L})(?!(?:Today|Tomorrow)['’]s)\p{Lu}\p{L}+['’]s (?:birthday|b-?day)(?!\p{L})/u;
/** Whether one of the things stands only in the address of a page. */
function inLinkOnly(things: Wanted[], text: string): boolean {
  if (!text.includes('://')) return false;
  const own = text.replace(/\S+:\/\/\S+/gu, ' ');
  const [all, its] = [stemsOf(text), stemsOf(own)];
  return things.some((thing) => !ASKING.has(thing.stem) && isIn(thing, text, all) && !isIn(thing, own, its));
}
/** The same of an answer another rule found. */
export const onlyInLink = (question: string, reply: Reply, life: LeadLife, marks: Marks): boolean => reply.kind === 'answer' && reply.say.includes('://') && inLinkOnly(askedIn(question, life, marks).things, reply.say);
const CHANGED_MY_LIFE = /(?<!\p{L})(?:chang\p{L}+ my life|(?:изменил|перевернул|поменял)\p{L}* (?:мою )?жизнь)(?!\p{L})/u;
const CHANGED_A_LIFE = /(?<!\p{L})(?:chang\p{L}+ (?:my |your |our |a |his |her |people['’]s )?li(?:fe|ves)|life[- ]changing|(?:изменил|перевернул|поменял|меня)\p{L}* (?:\p{L}+ )?жизн\p{L}+|жизнь (?:\p{L}+ )?(?:изменил|перевернул)\p{L}*)(?!\p{L})/iu;
/** "Hugo's mom" is no mom of mine. */
const OF_THEIRS = /(?<!\p{L})\p{Lu}\p{L}+['’]s (?:mom|mum|mother|dad|father|parents|sister|brother|wife|husband|son|daughter|grandma|grandpa)(?!\p{L})/u;
const WHO_TAUGHT = /^(?:who (?:first )?taught (?:me|us)|кто (?:меня |нас )?(?:на|об)?учил[аи]? (?:меня |нас )?)/u;
const HAS_TAUGHT = /(?<!\p{L})(?:taught|teach(?:es|ing|er)?|showed me|научил[аи]?|учил[аи]? (?:меня|нас)|(?:меня|нас) (?:\p{L}+ )?учил[аи]?|учител\p{L}+|преподава\p{L}+|показал[аи]? мне)(?!\p{L})/iu;
const WAS_I = /(?<!\p{L})(?:was|were|am|did) i (?:get |feel |so |most |really )*(angry|mad|sad|scared|jealous|proud|sick|lonely|tired|upset|embarrassed|ashamed|afraid)(?!\p{L})/u;
const WHO_ME = /^(?:кто (?:меня|мне|нас|нам)(?!\p{L})|who .+ (?:me|us)(?!\p{L}))/u;
const DID_YOU = /(?<!\p{L})(?:ты|вы|you|he|she|they|он|она|они)(?!\p{L})/iu;
const TO_MYSELF = /(?<!\p{L})(?:меня|мне|нас|нам|мной|me|us)(?!\p{L})/iu;
const WHAT_BOUGHT = /^(?:what (?:did|have) (?:i|we) (?:buy|bought|purchase\p{L}*)|что (?:я |мы )?(?:купил|накупил|покупал)[аи]?)(?!\p{L})/u;
const BOUGHT_IT = /(?<!\p{L})(?:bought|purchased|купил[аи]?|накупил[аи]?|покупал[аи]?)(?!\p{L})(?: (?:it|them|that|его|её|ее|их|это))?([^.!?\n]*)/giu;
const WHO_LIVED = /^(?:who (?:did|do) (?:i|we) (?:live|share)|with whom (?:did|do) (?:i|we) live|с кем (?:я |мы )?(?:жил|живу|жив[её]м|снимал))/u;
const A_HOUSEHOLD = /(?<!\p{L})(?:with|together|alone|roommates?|housemates?|flatmates?|moved in|с|со|вместе|одна|один|сосед\p{L}*|съехал\p{L}*)(?!\p{L})/iu;
const HAS_SAID = /["“«„]|(?<!\p{L})(?:said|says?|saying|told|tells?|telling|asked|asks|wrote|writes|texted|answered|replied|called|calls|warned|promised|admitted|thinks?|thought|believes?|advised|suggested|сказал\p{L}*|говор\p{L}+|ответил\p{L}*|пис(?:ал|ала|али|ет)|написал\p{L}*|спросил\p{L}*|пообещал\p{L}*|обещал\p{L}*|считает|думает|посоветовал\p{L}*|предупредил\p{L}*|назвал\p{L}*)(?!\p{L})/iu;
const ONLY_ASKED = /^(?:i |we |я |мы )?(?:asked|wondered|was wondering|looked into|researched|considered|thought about|спросил\p{L}*|узнавал\p{L}*|думал\p{L}*)(?!\p{L})/iu;
/** Whether a line of mine has somebody else do what I ask about ("Leo bought a boat"). */
const doneBy = ({ q, things }: Asked, text: string): boolean => doneByAnother(q, text, (verb, word) => { const stem = stemsOf(verb)[0]; const thing = things.find((one) => one.stem === stem); return !!thing && !/\d/u.test(word) && isIn(thing, word, stemsOf(word)); });
const byAnother = (asked: Asked, entry: Entry): boolean => entry.kind !== 'chat' && doneBy(asked, entry.text);
const someoneCalled = (first: string, life: LeadLife): boolean => life.people.some(({ name, group }) => !group && sameName(firstOf(name), first));
/** What I say in a line, and in a chat only where they don't say it of me already ("so you bought a boat!"). */
function myWordsOf(things: Wanted[], entry: Entry): string {
  const told = toldOf(entry);
  if (!told) return entry.text;
  return told.by === null ? told.words : saysIt(told.words, things) && OF_YOU.test(told.words) && !ASKS.test(told.words) ? '' : told.mine;
}
/** "Am I pregnant" and "my sister is pregnant". */
function howTheyAre({ q, things, others }: Asked, entry: Entry, life: LeadLife): boolean {
  if (others.length) return false;
  const parts = partsAbout(things, myWordsOf(things, entry));
  return parts.length > 0 && parts.every((part) => howAnotherIs(q, part, (first) => someoneCalled(first, life)));
}
/** Whether what I say there was only thought of, or is the other way round (didnot.ts). */
function notDone({ q, things }: Asked, entry: Entry): boolean {
  const text = myWordsOf(things, entry);
  return didNot(q, text, partsAbout(things, text).map((part) => {
    // up to the first word that is asked for, from where the sentence begins: «Приснилось, что я ...»
    const from = Math.max(0, text.indexOf(part));
    const words = part.split(/\s+/u);
    const at = words.findIndex((one) => things.some((thing) => isIn(thing, one, stemsOf(one))));
    return [part, `${/[^.!?\n;:]*$/u.exec(text.slice(Math.max(0, from - 200), from))?.[0] ?? ''} ${words.slice(0, Math.max(0, at)).join(' ')}`];
  }));
}
/** «Дана купила лодку» begins with a capital as any sentence does: somebody I write with, in either alphabet. And «сестра купила» in a chat. */
function byThem(asked: Asked, entry: Entry, life: LeadLife): boolean {
  const text = myWordsOf(asked.things, entry);
  if (entry.kind === 'chat' && doneBy(asked, text)) return true;
  if (asked.others.length || !/(?<!\p{L})я(?!\p{L})/u.test(asked.q)) return false;
  const firsts = partsAbout(asked.things, text).map((part) => /^\s*(\p{Lu}\p{Ll}+) (?:\p{L}+(?:л|ла|лся|лась)|хочет)(?!\p{L})(?!.*(?<!\p{L})(?:я|мы|мне|нам|мо[йяеию]|наш[аеиу]?)(?!\p{L}))/isu.exec(part)?.[1]);
  return firsts.length > 0 && firsts.every((first) => !!first && someoneCalled(first, life));
}
/** Whether they write of what was done to them, where I ask what they did to me. */
function doneToThem({ q, things, others }: Asked, entry: Entry): boolean {
  const told = toldOf(entry);
  if (REPAID.test(q) || !told?.words || !told.by || others.length !== 1 || others[0].name !== told.by || (told.mine && saysIt(told.mine, things))) return false;
  return toOthers(q, partsAbout(things, told.words).map((part) => { const words = part.trim().split(/\s+/u); const at = Math.max(0, words.findIndex((one) => things.some((thing) => isIn(thing, one, stemsOf(one))))); return { from: words.slice(at).join(' '), before: words[at - 1] ?? '' }; }));
}
function slips(asked: Asked, entry: Entry, after = ''): 'asks' | 'both ask' | 'not yet' | 'to be' | 'number' | 'other way' | 'not theirs' | null {
  const { q, things, others } = asked;
  const { theirs, mine, last } = tellsOf(entry);
  const text = `${theirs} ${mine} ${after}`;
  if (onlySounds(q, `${text} ${entry.kind === 'chat' ? '' : entry.text}`, entry.day, asked.today)) return 'other way';
  // a long post of mine that ends by asking its readers has told something first
  if (!after && ASKS.test(last) && (entry.kind === 'chat' || last.split(' ').length < 25)) {
    const of = [theirs, mine].filter((one) => one && one !== last).join(' ');
    const named = WHICH.exec(q)?.[1];
    const focus = named ? things.find(({ stem }) => stemsOf(named)[0] === stem) : undefined;
    const ofs = stemsOf(of);
    const lasts = stemsOf(last);
    const same = /^(?:за что|из за чего|почему|зачем|why|where|где|куда)(?!\p{L})/u.exec(q)?.[0];
    if (!of || !things.some((one) => isIn(one, of, ofs)) || (focus && isIn(focus, last, lasts, 0.7) && !isIn(focus, of, ofs, 0.7)) || (same && plainly(last).startsWith(same))) if (things.some((one) => isIn(one, last, lasts)) || (same && plainly(last).startsWith(same))) return 'asks';
  }
  // "did you take your pill?" and "which one"
  if (!after && theirs && mine && ASKS.test(theirs) && (OPENS.test(mine) || (ASKS.test(mine) && mine.split(' ').length < 3))) return 'both ask';
  if (ASKS_FOUND.test(q) && NOT_YET.test(text)) return 'not yet';
  // "when did i open it" and "i havent opened it"
  if (!after && PAST.test(q) && !NOT_SO.test(q)) for (const [, word] of (mine || theirs).matchAll(NOT_DID)) if (things.some((one) => !ASKING.has(one.stem) && isIn(one, word, stemsOf(word), 0.7))) return 'not yet';
  if ((MOVED_OUT.test(q) && MOVED_IN.test(text)) || (MOVED_IN.test(q) && MOVED_OUT.test(text)) || (REPAID.test(q) && LENDS.test(text)) || (/(?<!\p{L})(?:borrow|lend|lent)/u.test(q) && LENDS.test(theirs) && /^(?:no|nope|нет)(?!\p{L})/iu.test(mine))) return 'other way';
  // "why did I leave Oslo" and "I decided to leave Bergen for Oslo"
  const from = LEFT_IT.exec(q)?.[1];
  if (from && !after) { const [, there, to] = LEFT_FOR.exec(entry.text) ?? []; const place = to ? placeAsked(from) : null; if (place?.is(to) && !place.is(there)) return 'other way'; }
  // "what did Leo give me" and "Priya gave me a teapot, and Leo carried it up the stairs"
  const giver = GAVE_ME_WHAT.exec(q)?.slice(1).find(Boolean);
  if (giver) { const gives = [...entry.text.matchAll(GAVE_ME)].map(([, who]) => who); if (gives.length && !gives.some((who) => sameName(who, giver) || kinOf(who) !== null || /^(?:He|She|They|Он|Она|Они)$/u.test(who))) return 'other way'; }
  // "how many bikes do I have" is told by a number or by mine, and not by somebody's plan
  const many = HOW_MANY_MINE.exec(q)?.slice(1).find(Boolean);
  if (many && !new RegExp(`${SOME_NUMBER}(?: \\p{L}+){0,2} ${many.slice(0, Math.max(3, many.length - 2))}`, 'iu').test(entry.text)) return 'other way';
  // "when did I get my tattoo" and "a tattooed man"
  if (/(?<!\p{L})(?:tattoos?|тату(?:ировк\p{L}+)?)(?!\p{L})/u.test(q) && !/(?<!\p{L})(?:tattoos?|tatts?|inked|тату|татуировк\p{L}+|набил\p{L}*)(?!\p{L})/iu.test(entry.text)) return 'other way';
  // "when was I in the hospital" and «Марта в реанимации»
  if (IN_HOSPITAL_I.test(q) && anotherIn(entry.text)) return 'other way';
  // "when was my second driving test" and "failed the first driving test"
  const which = numbered(q)[0];
  if (which && otherNumber(q, text)) return 'other way';
  // "how much is my rent" and "her rent is 1400"
  if (ofAnotherOne(q, text, mine, theirs)) return 'not theirs';
  // "the b7 permit" and "the D4 permit"
  const code = codesIn(q)[0];
  if (code) { const its = codesIn(plainly(text)); if (its.length && !its.includes(code)) return 'other way'; }
  // "when did I start the course" and "finished the course"
  if (/(?<!\p{L})(?:start(?:ed)?|begin|began|начал\p{L}*)(?!\p{L})/u.test(q) && !/(?<!\p{L})(?:start|beg[aiu]n|нач[аи]|сначала)/iu.test(text) && /(?<!\p{L})(?:finish\p{L}*|ended|досмотрел\p{L}*|дочитал\p{L}*|закончил\p{L}*|доделал\p{L}*)(?!\p{L})/iu.test(text)) return 'other way';
  // «кто приезжал» told by «хочу приехать»
  if (HAS_BEEN.test(q)) {
    const part = things.length && theirs && things.every((one) => isIn(one, theirs, stemsOf(theirs))) ? theirs : mine || theirs;
    if (q.startsWith('кто ') && ru.isCyrillic(part) && !/\p{L}{2,}(?:л|ла|ли|лся|лась|лись)(?!\p{L})/u.test(part)) return 'to be'; // «приезжай греться»
    if (NOT_DONE.test(part) && things.some((one) => isIn(one, part, stemsOf(part)))) return 'to be';
  }
  // "when did I quit" and "Marcus was trying to quit"
  if (!after && byAnother(asked, entry)) return 'not theirs';
  if (!after && notDone(asked, entry)) return 'to be';
  if (!after && iGaveIt(q, partsAbout(things, myWordsOf(things, entry)))) return 'other way';
  if (!after && entry.kind !== 'chat') {
    // what somebody said is told by a note with a word for saying, or by their own words
    if ((SAYS.test(q) || /(?<!\p{L})did (?:i|we) (?:tell|say)(?!\p{L})|(?<!\p{L})я (?:сказал|рассказал)[аи]?(?!\p{L})/u.test(q)) && others.length > 0 && !HAS_SAID.test(entry.text)) return 'not theirs';
    // somebody's job, home or pet isn't told by a line about mine that only names them
    const [, whose, thing] = /(\p{L}+)'s (job|work|salary|boss|school|apartment|house|car|dog|cat|birthday|wedding)(?!\p{L})/u.exec(q) ?? [];
    if (whose && others.length > 0 && new RegExp(`(?<!\\p{L})(?:my|i got (?:a|the|my)) (?:\\p{L}+ ){0,2}${thing}(?!\\p{L})`, 'iu').test(entry.text) && !new RegExp(`(?<!\\p{L})(?:(?!that|it|he|she|let|what|there)\\p{L}+['’]s|his|her|their) (?:\\p{L}+ ){0,2}${thing}(?!\\p{L})`, 'iu').test(entry.text)) return 'not theirs';
  }
  // «что я …ла» isn't told by a verb in the plural with no «мы»: others did it
  const iDid = !after ? I_DID_RU.exec(q)?.[1] : undefined;
  if (iDid) {
    const [stem] = stemsOf(iDid);
    const did = [...(mine || theirs).matchAll(/(?<!\p{L})\p{L}{3,}л(?:а|и|ся|ась|ись)?(?!\p{L})/giu)].filter(([word]) => stemsOf(word)[0] === stem);
    if (did.length && did.every(([word]) => /ли(?:сь)?$/iu.test(word)) && !/(?<!\p{L})(?:мы|наш(?![её]?л)\p{L}*|нами)(?!\p{L})/iu.test(mine || theirs)) return 'not theirs';
  }
  // «готовил» is cooking, «готовился» getting ready
  if (!after && /(?<!\p{L})готовил[аи]?(?!\p{L})/u.test(q) && /(?<!\p{L})готовил(?:ся|ась|ись)/iu.test(text) && !/(?<!\p{L})(?:при|на)?готов(?:ил[аи]?|лю|ит|им|ят|ить|ка)(?!\p{L})/iu.test(text)) return 'other way';
  // who taught me isn't told by somebody's learning
  if (!after && WHO_TAUGHT.test(q) && !HAS_TAUGHT.test(text)) return 'other way';
  // how I felt isn't told by somebody the word only describes: "an angry goose"
  const felt = WAS_I.exec(q)?.[1];
  if (felt && !after) { const said = [...text.matchAll(new RegExp(`(\\p{L}+['’]?s?) ${felt}(?!\\p{L})(?= \\p{L})`, 'giu'))]; if (said.length && said.every(([, before]) => /^(?:an?|the|his|her|their|your|some|two|very|one|\p{L}+['’]s)$/iu.test(before)) && !new RegExp(`(?<!\\p{L})(?:i|i'm|me) (?:\\p{L}+ ){0,3}${felt}(?!\\p{L})`, 'iu').test(text)) return 'not theirs'; }
  // whom I asked "who … me" of: what somebody else did for a third one isn't it
  const wrote = toldOf(entry);
  if (!after && WHO_ME.test(q) && wrote?.mine && !wrote.words) { const parts = partsAbout(things, wrote.mine); if (parts.length && parts.every((part) => DID_YOU.test(part) && !TO_MYSELF.test(part))) return 'other way'; }
  // of my childhood: a line of that time, or one that looks back at it
  if (asked.kid && !after && entry.day.slice(0, 4) > asked.kid && !OF_CHILDHOOD.test(text)) return 'other way';
  // a word that stands only in the address of a page was said by nobody
  if (inLinkOnly(things, text)) return 'other way';
  // the place asked about is no city that only sounds like a verb
  if (/(?<!\p{L})(?:lose|lost)(?!\p{L})/u.test(q) && !/(?<!\p{L})(?:lose|losing|lost|misplaced|потер\p{L}+)(?!\p{L})/iu.test(text) && /(?<!\p{L})los (?=\p{L})/iu.test(text)) return 'other way';
  if (CHANGED_MY_LIFE.test(q) && !CHANGED_A_LIFE.test(text)) return 'other way';
  // «Mom and I» isn't told by somebody's mom
  if (!after && others.some(({ kin, name }) => !!kin || (!!name && kinOf(name) !== null)) && others.length === 1 && !others[0].of && !/(?<!\p{L})\p{L}{2,}['’]?s (?:mom|mum|mother|dad|father|parents|sister|brother|wife|husband|son|daughter|grandma|grandpa)(?!\p{L})/u.test(q) && entry.kind !== 'chat' && OF_THEIRS.test(entry.text) && !namesThem(others[0], entry.text.replace(new RegExp(OF_THEIRS.source, 'giu'), ' '))) return 'not theirs';
  // what I bought has to be named
  if (!after && WHAT_BOUGHT.test(q)) { const bought = [...text.matchAll(BOUGHT_IT)]; if (bought.length && bought.every(([, then]) => !/\p{L}{2}/u.test(then))) return 'other way'; }
  // whom I lived with: somebody has to be in it, and not the town alone
  if (!after && WHO_LIVED.test(q) && !A_HOUSEHOLD.test(text)) return 'other way';
  // a line about somebody else's birthday isn't about mine
  if (!after && entry.kind !== 'chat' && MY_BIRTHDAY.test(q) && OF_ANOTHER_ONES.test(entry.text) && !/(?<!\p{L})(?:my|мо[йе]\p{L}*) /iu.test(entry.text)) return 'not theirs';
  // having asked about a thing isn't having done it
  if (!after && ASKS_WHEN.test(q) && PAST.test(q) && !/(?<!\p{L})(?:ask|спр[ао]с|узнав)/u.test(q) && ONLY_ASKED.test(headOf(entry.text)) && entry.kind !== 'chat') return 'to be';
  // "what did the doctor say" and the hour of the visit; «когда родился сын» and «у брата Дениса родился сын»
  if (SAYS.test(q) && entry.kind === 'calendar') return 'not theirs';
  if (/(?<!\p{L})роди(?:л|вш)/u.test(q) && !/(?<!\p{L})у (?!меня|нас)\p{L}/u.test(q) && /(?<!\p{L})у (?!(?:меня|нас)(?!\p{L}))\p{L}+(?: \p{L}+){0,2} родил/iu.test(text)) return 'other way';
  // "what pill do i take" and "are you taking your pill": no word of which one
  const kind = /^(?:what|which|как(?:ой|ая|ое|ие|ую))\s+(\p{L}{3,}) (?!is |was |are |were |did .+ say)/u.exec(q)?.[1];
  if (kind && !/^(?:time|day|date|year|month|happen\p{L}*|kind|did|does|was|has|have|are|the|время|день|год|числ\p{L}*)$/u.test(kind)) {
    const its = [...text.matchAll(new RegExp(`(\\p{L}+)?[ ]?(?<!\\p{L})${kind.slice(0, Math.max(3, kind.length - 1))}\\p{L}{0,3}(?!\\p{L})(?=(.{0,4}))`, 'giu'))];
    if (its.length && its.every(([, before, then]) => /^(?:your|the|a|an|my|his|her|our|this|that|any|it|твою?|мою?|эту?|свою?)$/iu.test(before ?? '') && !/^(?: is| was|:| =| -|, )/iu.test(then)) && !/\d|["“«]|(?<=\p{Ll} )\p{Lu}\p{Ll}/u.test(text)) return 'number';
  }
  // "what did Priya say": what I wrote to her isn't it
  const by = toldOf(entry);
  if (by && !after && SAYS.test(q) && !/(?<!\p{L})(?:did i|have i|я (?:\p{L}+ )?(?:сказал|написал|ответил))/u.test(q) && others.length > 0 && by.by !== others[0].name && by.to === others[0].name) return 'not theirs';
  const head = entry.kind === 'chat' ? '' : headOf(entry.text);
  if (head && TO_BE.test(head) && !TO_BE.test(q) && !things.some((one) => isIn(one, head, stemsOf(head), 0.7) && /^(?:goal|resolut|цел|план|plan|idea)/u.test(one.stem)) && !/(?<!\p{L})(?:want|goal|plan|idea|ask|names?|should|wish\p{L}*|dream\p{L}*|hop(?:e|ing)|worr\p{L}+|afraid|хо(?:чу|тел\p{L}*)|план\p{L}*|цел\p{L}*|спросить|назвать)(?!\p{L})/u.test(q)) return 'to be';
  // "how much were my hearing aids" and "threw a 244 with them in"; "what's my a1c" and the day of the check
  if (ASKS_SUM.test(q) && !A_PRICE.test(text) && !/(?:how far|в долг)/u.test(q)) return 'number';
  if (ASKS_VALUE.test(q) && !A_NUMBER.test(text) && !HOW_HIGH.test(text)) return 'number';
  // a blood type is a letter or a number, and a line without one doesn't tell it
  if (BLOOD_TYPE.test(q) && !A_BLOOD_TYPE.test(text)) return 'number';
  // «какая у меня группа крови» and «у Омара вторая группа крови»
  if (BLOOD_TYPE.test(q) && /(?<!\p{L})(?:у меня|моя)(?!\p{L})/u.test(q) && /(?<!\p{L})у (?!(?:меня|нас|врача)(?!\p{L}))\p{L}{2}/iu.test(text) && !/(?<!\p{L})(?:у меня|моя)(?!\p{L})/iu.test(text)) return 'not theirs';
  // "when did I sprain my ankle" and Hugo's "I sprained my ankle"
  if (!after && ME_ALONE.test(q) && !others.length && by?.by && things.length) {
    const its = theirs.split(/[.!?]+/u).filter((part) => things.some((one) => isIn(one, part, stemsOf(part))));
    if (its.length && its.every((part) => OF_ME.test(part) && !OF_YOU.test(part)) && !things.some((one) => isIn(one, mine, stemsOf(mine)))) return 'not theirs';
  }
  // "when did Kelsey buy the house" and her "you're buying a house??"; "when did I go there" and "could we go again?"
  const doer = /(?<!\p{L})did (\p{L}+) /u.exec(q)?.[1];
  if (doer && theirs && by && !REPAID.test(q) && others.some(({ name, first }) => (name === by.by || !!first && !!by.by?.startsWith(first)) && plainly(name || first || '').startsWith(doer))) {
    const its = theirs.split(/[.!?]+/u).filter((part) => things.some((one) => isIn(one, part, stemsOf(part))));
    if (its.length && its.every((part) => OF_YOU.test(part) && !OF_ME.test(part))) return 'other way';
  }
  if (PAST.test(q) && theirs && OFFERS.test(theirs) && !REPAID.test(q) && things.some((one) => isIn(one, theirs, stemsOf(theirs))) && !things.some((one) => isIn(one, mine, stemsOf(mine)))) return 'to be';
  // "how many pots did I make" and "did the pot survive?" "one of two": a number of something else
  if (/^(?:how many|сколько)(?!\p{L})/u.test(q) && !ASKS_SPAN.test(q) && !after && theirs && mine && !A_NUMBER.test(theirs) && !/(?<!\p{L})(?:how many|сколько)(?!\p{L})/iu.test(theirs) && things.some((one) => isIn(one, theirs, stemsOf(theirs))) && !things.some((one) => isIn(one, mine, stemsOf(mine)))) return 'number';
  if (ASKS_HOUR.test(q) ? !AN_HOUR.test(text) && !entry.time : ASKS_SUM.test(q) ? !A_SUM.test(text) : HOW_MUCH.test(q) && !/how (?:far|big|tall|long)/u.test(q) && !A_NUMBER.test(text) && !AN_ORDINAL.test(text)) return 'number';
  return null;
}
/** The next thing said to it: by them after my question, by anybody else in a group. */
type Next = { /** who said it, null for me */ by: string | null; words: string; /** what I answered to it */ mine: string; entry: Entry };
function answerTo(entry: Entry, life: LeadLife, hidden: (entry: Entry) => boolean): Next | null {
  const told = toldOf(entry);
  if (!told) return null;
  for (const next of around(entry, life.found, 0, 3).after) {
    const its = toldOf(next);
    if (!its?.by || !its.words.trim() || !/\p{L}{2}|\d/u.test(its.words) || hidden(next)) continue;
    if (told.group && its.by === told.by && !told.mine) continue;
    if (ASKS.test(its.words)) return null;
    return { by: its.by, words: its.words, mine: its.mine, entry: next };
  }
  return null;
}
/** What came right after a line, from anybody, where the line itself lacks what is asked for: "I can't find my compass", and the next day
 * "it was in the bread box"; "the inspector is HERE" has no score, and two messages on it says "we passed. 94". A number is only passed on to be
 * checked (weigh doesn't tell by it), and a price never: "the kayak came!" and then "40 dollars" may be of anything. */
function saidAfter(asked: Asked, slip: ReturnType<typeof slips>, entry: Entry, life: LeadLife): Next | null {
  if (!toldOf(entry) || (slip !== 'not yet' && slip !== 'number')) return null;
  for (const next of around(entry, life.found, 0, 3).after) {
    const its = toldOf(next);
    if (!its || asked.hidden(next)) continue;
    const said = `${its.words} ${its.mine}`;
    if (slip === 'not yet' ? !HAS_FOUND.test(said) || ASKS.test(its.mine || its.words) : ASKS_SUM.test(asked.q) || OF_A_PRICE.test(asked.q) || !A_NUMBER.test(said) || slips(asked, entry, said)) continue;
    return { by: its.by ?? null, words: its.words, mine: its.mine, entry: next };
  }
  return null;
}
/** Why a line can't be told, and what was said next when that tells it. */
function heldWith(asked: Asked, entry: Entry, life: LeadLife): { slip: ReturnType<typeof slips>; next: Next | null; /** too little to tell it by */ passed?: true } {
  const slip = slips(asked, entry);
  if (slip === 'asks' || slip === 'not theirs') { const next = answerTo(entry, life, asked.hidden); return next ? { slip: slips(asked, entry, next.words), next } : { slip, next }; }
  const next = saidAfter(asked, slip, entry, life);
  return next ? { slip: null, next, ...(slip === 'number' ? { passed: true as const } : {}) } : { slip, next };
}
/** A line with the answer that came after it. */
function withNext(entry: Entry, { by, words, mine }: Pick<Next, 'by' | 'words' | 'mine'>, russian: boolean): string {
  const [theirs, own] = [words, mine].map((one) => (one ? quoted(one.length > 160 ? `${one.slice(0, 160)}…` : one, russian) : ''));
  if (russian) return `${phrase(entry, true)}.${by && theirs ? ` Потом ${by}: ${theirs}${own ? `, мой ответ: ${own}` : ''}` : ` Потом мои слова: ${own}`}`;
  return `${phrase(entry, false)}${by && theirs ? ` Then ${by} wrote: ${theirs}${own ? ` I answered: ${own}` : ''}` : ` Then I wrote: ${own}`}`;
}

/** «Что было», "how was I", "I can't remember when": asks for nothing by itself. */
const OF_THEN = new Set([...DOING].flatMap((word) => stemsOf(word)).concat('happen felt feel mood was rememb cant take took хож ход нового new met meet between listen'.split(' ')));
/** Only an age, or how many days it has been. */
const AN_AGE = /Столько прошло со знакомства|^(?:(?:\d{1,2} \p{L}+ (?:19|20)\d\d )?(?:\p{L}+ )?исполнил\p{L}* \d)/u;
const HOW_NOW = /^(?:Как сейчас дела у|.{1,60}: как сейчас дела|I can’t know how)/u;
const HOW_IS = /^(?:\p{L}+,? )?(?:как|how(?:'s| is| r| are)?)(?!\p{L})/iu;
const monthsBefore = (day: string, than: string): number => (Number(than.slice(0, 4)) - Number(day.slice(0, 4))) * 12 + Number(than.slice(5, 7)) - Number(day.slice(5, 7));
/** Asked of today, or for the last time. */
const NOW = /^(?:who|what|which|where) (?:is|are)(?!.*(?<!\p{L})(?:did|was|were|first|when|next|want)(?!\p{L}))|(?<!\p{L})(?:now|last|latest|current\p{L}*|сейчас|щас|теперь|последн\p{L}+)(?!\p{L})/u;
/** Said as not so. */
const NOT_SO = /(?<!\p{L})(?:didn'?t|did not|haven'?t|hasn'?t|wasn'?t|weren'?t|never|nearly|almost|не|никогда|чуть)(?!\p{L})/iu;
const NOT_DID = /(?<!\p{L})(?:didn'?t|did not|haven'?t|hasn'?t|never|не)(?: (?:yet|even|ever|really|ещ[её]|даже))? (\p{L}+)/giu;
const FROM_LINES = new Set(['chats', 'note', 'mine', 'post', 'diary', 'calendar']);

/** Asked for one thing that one line can say. */
const ONE_FACT = /^(?:(?:so|and|but|ok|hey|а|и|ну|блин|слушай) )*(?:when|who|whose|what|whats|where|which|why|how come|how long ago|did|how do (?:i|you|we) (?:make|cook|bake|get|use)|how (?:much|many|long|far|big|small|tall|high|heavy|deep|wide)|когда|кто|кого|кому|чей|чья|чье|чью|что|чего|где|куда|откуда|как\p{L}{2,3}|как|почему|за что|из за чего|чем|на|в|во|с|от|у|сколько|почем)(?!\p{L})/u;
/** Asked for what no one line says: how often, what most, whether to. */
const NO_ONE = /(?<!\p{L})(?:how (?:many|often|far|long(?! ago)|well)|best|better|worst|worse|most|least|should|would|well|new|(?:do|am|did) i (?:want|like|love|hate|still|keep)|next|what (?:do|did) (?:i|we) (?:need|have|want) to|what (?:did|do) (?:i|we) do(?! (?:with|to|about))|следующ\p{L}+|что я делал\p{L}*|ли|сколько раз|как часто|как долго|лучш\p{L}+|худш\p{L}+|лучше|хуже|больше всего|чаще|реже|стоит|new|новое)(?!\p{L})/u;
/** A line cut where one thing said ends and the next begins. */
export const clausesOf = (text: string): string[] => text.split(/[.!?…;)\n]+|,(?!\d)| (?:but|and|so|но|и|а|так что) /u).filter((one) => /\p{L}|\d/u.test(one));
/** The parts of a line that have most of what is asked: "its a cracked tile in the hall" of a message that goes on about the whole week. */
function partsAbout(things: Wanted[], text: string): string[] {
  const parts = clausesOf(text).map((part) => ({ part, has: things.filter((one) => isIn(one, part, stemsOf(part))).length }));
  const most = Math.max(0, ...parts.map(({ has }) => has));
  return most ? parts.filter(({ has }) => has === most).map(({ part }) => part) : [];
}
/** Words that go with a thing and needn't be said: «сколько кругов проплывает Лёва», "when did we officially open". */
const LIGHT = new Set([...'after before until since while during see saw seen take taking took taken use used using officially official exactly actually together usually always ever own current whole total have having come came do doing done went go going said say talk told tell spend spent been happened happen big whole real really finally ended feel felt feeling land landed become became need needed needs bring brought say no'.split(' '),
  ...'принимаю принимал принимать пью пить пил пила ходит ходил ходила хожу ездил ездила делал делала официально точно именно полностью вместе учится учился учусь длился длилась длилось длится шел шла прошло прошел бывает чувствует чувствовал дату дата число номер брал брала взял взяла давал стало стал плохо хорошо получил получила получал говорит сказала сказал ставили ставил сделали болел болела чего этим самый самая чей чья чью чьи раньше люблю любила мой наш пошла пошел встали встал перед после пока всего весь'.split(' ')].flatMap((word) => stemsOf(word)));
const A_REASON = /(?<!\p{L})(?:because|named after|in honou?r|thanks to|по аналогии|в честь|благодаря|cause|cuz|coz|so that|that'?s why|due to|потому|поэтому|из-за|чтобы|так как)(?!\p{L})/iu;
const ASKS_WHY = /^(?:why|how come|почему|зачем|отчего|от чего|за что|из за чего)(?!\p{L})|(?<!\p{L})(?:почему|зачем|из за чего)(?!\p{L})/u;
const ASKS_WHO = /^(?:who|кто|кого|кому|с кем)(?!\p{L})|(?<!\p{L})(?:кто|кому|with who|who)(?!\p{L})(?! (?:is|are|was|were|живет|живут))/u;
const ASKS_WHERE = /^(?:where|где|куда|откуда)(?!\p{L})|(?<!\p{L})(?:где|куда|откуда)(?!\p{L})/u;
const ASKS_WHEN = /^(?:when|когда|what (?:day|date|year|month))(?!\p{L})|(?<!\p{L})(?:when|когда)$/u;
const ASKS_WHAT = /^(?:what|which|whats|how|что|чем|чего|чему|как\p{L}{0,3}|на что|о чем|про что)(?!\p{L})/u;
/** How many words a line has besides those of the question: "it broke again" says nothing of why. `other`: another word for it is no more. */
function moreIn(asked: Asked, text: string, other = false): number {
  const { things } = asked;
  return new Set(text.toLowerCase().match(/[\p{L}\d]{2,}/gu)?.filter((word) => !EMPTY.has(word.replace(/ё/gu, 'е'))).flatMap((word) => (/^\d+(?:st|nd|rd|th)?$/u.test(word) ? [] : stemsOf(word))).filter((stem) => !(other && /^(?:turn|celebrat|исполнил|отмет|отмеч|праздн)/u.test(stem)) && !things.some((one) => alike(one.stem, one.root, other ? one.groups : [], stem) >= (other ? 0.55 : 0.8))) ?? []).size;
}
const ASKS_SPAN = /(?<!\p{L})(?:how long (?!is |was |are |were )|how many (?:years|months|weeks|days|hours|minutes)|сколько (?:\p{L}+ ){0,2}(?:лет|времени|месяцев|недель|дней|часов|минут)|сколько (?:\p{L}+ ){0,4}(?:прожил|прорабо|жил|рабо|вместе|женат|замужем|дли)\p{L}*|как долго)(?!\p{L})/u;
/** "How was Oslo", «как прошла ярмарка»: asks what I thought of it. */
const HOW_WAS = /^(?:(?:so|and|а|и|ну) )?(?:how (?:was|were)(?! i(?!\p{L}))|what did i think (?:of|about)|did i like|как (?:был\p{L}?|прош[её]?л\p{L}?|съездил\p{L}?|сходил\p{L}?)|(?:мне )?понравил\p{L}+)(?!\p{L})/u;
/** "Three years", «полгода», "since 2021". */
export const A_SPAN = /(?:\d|(?<!\p{L})(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|twenty|half an?|couple(?: of)?|several|один|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|двадцать|пару|несколько|\p{L}+надцать|почти|целый|целую)) ?(?:and a half |с половиной )?(?:years?|yrs?|months?|weeks?|days?|hours?|hrs?|minutes?|mins?|лет|год\p{L}{0,2}|месяц\p{L}*|недел\p{L}+|дн\p{L}+|день|сут\p{L}+|час\p{L}*|мин\p{L}*)(?!\p{L})|(?<!\p{L})(?:полгода|полтора \p{L}+|since|(?:с|с самого) (?:19|20)\d\d|год|неделю|месяц)(?!\p{L})/iu;
const ASKS_NAME = /(?<!\p{L})(?:what(?:'?s| is| was| were|re)? (?:the |my |his |her |our |their )?(?:\p{L}+(?:'s)? ){0,3}(?:names?|called)|как (?:\p{L}+ ){0,2}(?:зовут|звали|называл\p{L}+|называет\p{L}+))(?!\p{L})/u;
const A_CALL = /(?<!\p{L})(?:called|named|names?|зовут|звали|назыв\p{L}+|назвал\p{L}*|имя|кличк\p{L}|по имени)(?!\p{L})/iu;
/** A name of its own: a capital in the middle of what is said, and no month or day of the week. */
const A_NAME = /(?<=[\p{L}\p{N},:–-] ["“«']?)(?!(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Mon|Tue|Wed|Thu|Fri|Sat|Sun|Январ|Феврал|Март|Апрел|Май|Мая|Июн|Июл|Август|Сентябр|Октябр|Ноябр|Декабр)(?:\p{Ll}*day)?\p{Ll}*(?!\p{L}))\p{Lu}[\p{Ll}'’]\p{L}*/gu;
/** The names in a text that the question doesn't have. */
const namesIn = (text: string, q: string): string[] => [...text.matchAll(A_NAME)].map(([word]) => word).filter((word) => !EMPTY.has(plainly(word)) && !q.includes(plainly(word).slice(0, 5)));
/** "Which harbor", «в каком кафе»: what has a name of its own. */
const OF_A_NAME = /(?<!\p{L})(?:which|what|как(?:ой|ая|ое|ом|ую|ого)) (?:\p{L}+ )?(stations?|streets?|hotels?|cafes?|restaurants?|bars?|clubs?|clinics?|schools?|universit(?:y|ies)|compan(?:y|ies)|airports?|airlines?|stores?|shops?|cit(?:y|ies)|towns?|countr(?:y|ies)|neighborhoods?|bands?|станци\p{L}|улиц\p{L}|отел\p{L}|гостиниц\p{L}|кафе|ресторан\p{L}?|бар\p{L}?|клуб\p{L}?|клиник\p{L}|школ\p{L}|университет\p{L}?|компани\p{L}|аэропорт\p{L}?|магазин\p{L}?|город\p{L}?|стран\p{L}|район\p{L}?)(?!\p{L})/u;
/** "Our hotel", «отеля»: what is never called as somebody is. */
const A_PLACE_NAMED = new RegExp(`(?<!\\p{L})${OF_A_NAME.source.slice(OF_A_NAME.source.indexOf('(stations'))}`, 'u');
/** The numbers of a list, hours and years count nothing: "2. Slept badly. 3. Went to the shop in 2024 at 10:30". */
export const countsOf = (text: string): string => text.replace(/(?:\d+|\p{L}+) (?:hours?|minutes?|час\p{L}{0,2}|минут\p{L}?) (?:from|away|apart|drive|by|on foot|от|до|езды|пешком|ходьбы)(?!\p{L})/giu, ' ').replace(/(?:^|(?<=[\s–•-]))\d{1,2}[.)](?=\s)/gu, ' ').replace(/\d{1,2}:\d\d|(?<!\d)(?:19|20)\d\d(?!\d)|\d+(?:st|nd|rd|th)(?!\p{L})|(?:january|february|march|april|may|june|july|august|september|october|november|december) \d{1,2}(?!\d)|\d{1,2} (?:января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)|https?:\S+/giu, ' ');
/** Where, when, who, why or how much, by the word that asks; nothing for a yes or a no, and for "what", which may be any of them. */
const ASKED_FOR: [string, RegExp][] = [['where', /(?<!\p{L})(?:where|где|куда|откуда)(?!\p{L})/iu], ['when', /(?<!\p{L})(?:when|когда)(?!\p{L})/iu], ['who', /(?<!\p{L})(?:who|кто|кого|кому)(?!\p{L})/iu], ['why', /(?<!\p{L})(?:why|почему|зачем)(?!\p{L})/iu], ['much', /(?<!\p{L})(?:how (?:much|many)|сколько)(?!\p{L})/iu]];
const askedFor = (text: string): string | undefined => ASKED_FOR.find(([, is]) => is.test(text))?.[0];
const COUNTED_BY = /^how many .+ (?:did|had|have) (?:i|we) (\p{L}{3,})|^сколько .+ (?:я|мы) (\p{L}{3,})/u;
/** The feasts that fall on the same day every year: a message of February 14 needn't say Valentine's. */
const FEASTS: [RegExp, string[]][] = [[/^(?:valentin|валентин)/u, ['02-14']], [/^(?:halloween|хеллоуин|хэллоуин)/u, ['10-31']], [/^(?:christma|xma|рождеств)/u, ['12-24', '12-25']]];
const onThatDay = (thing: Thing, day: string): boolean => FEASTS.some(([is, days]) => is.test(thing.stem) && days.includes(day.slice(5)));
const DEFINES = /^(?:а )?(?:что такое |what(?:'?s| is| are) (?:an? )?)(\p{L}{3,})$/u;
const NAMED_PLACES = new RegExp(A_NAMED_PLACE.source, 'gu');
/** "How big is the tent": told by a measure, and not by any number of the line ("tent 14 is ours"). */
const HOW_BIG = /(?<!\p{L})(?:how (?:big|small|tall|high|heavy|deep|wide|large)|какой (?:высоты|ширины|глубины|длины|площади)|насколько (?:больш|высок|тяж|широк|глубок)\p{L}+)(?!\p{L})/u;
const A_MEASURE = /\d ?(?:["”′″]|['’](?!s)|m²|м²|%)|\d(?:[\d.,]*)[ -]?(?:x|×|х|by|на) ?\d|(?:\d|(?<!\p{L})(?:one|two|three|four|five|six|seven|eight|nine|ten|twenty|half an?|один|одна|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|пол))[ -]?(?:cm|mm|m|km|in|inch(?:es)?|ft|foot|feet|sq|square|acres?|lbs?|pounds?|kg|kilos?|oz|ounces?|g|gb|tb|tons?|gallons?|lit(?:er|re)s?|met(?:er|re)s?|yards?|miles?|people|rooms?|bedrooms?|floors?|stor(?:y|ies)|см|мм|м|км|метр\p{L}*|сантиметр\p{L}*|кв|квадрат\p{L}*|соток|сотк\p{L}|гектар\p{L}*|кг|кило\p{L}*|г|грамм\p{L}*|тонн\p{L}?|литр\p{L}*|л|гб|человек|комнат\p{L}?|этаж\p{L}*)(?!\p{L})|(?<!\p{L})(?:(?:the )?size of|as (?:big|tall|small) as|размером с|ростом с)(?!\p{L})/iu;
/** «какого размера», «какого роста»: a number. */
const OF_A_SIZE = /(?<!\p{L})(?:как(?:ого|ом|ую) (?:размер|рост|вес|возраст|сумм|цен)\p{L}*)(?!\p{L})/u;
/** "What is my shoe size" and "my shoe size is 38", "Shoe size: 38". */
const OF_MINE = /^(?:what(?:'?s| is| was) (?:my|our)|как(?:ой|ая|ое|ие) (?:у меня|мо[йяеи]))(?!\p{L})/u;
const MY_WORD = /^(?:my|our|мо[йяеи]|наш[аеи]?|меня|нас)$/u;
const IN_IT = /^(?:my|our|the|is|was|are|у|меня|нас|мо[йяеи]|наш[аеи]?|это)$/u;
const IS_THIS = /^\P{L}*((?:\p{L}+ ){0,4}\p{L}+)(?: is| was|:| =| -)? (?:(?:[№#] ?)?\d[\p{L}\d.,/-]{0,12}|(?:ab|[abo])\s?(?:[+−–-]|pos\p{L}*|neg\p{L}*)|(?:перв|втор|трет|четв[её]рт)\p{L}*(?: \p{L}+)?)\P{L}*$/iu;
/** What in a line fits the kind of answer that is asked for: 1 it has a sum, a person, a reason; -1 it should have one; 0 can't be told. */
function kindOf(asked: Asked, text: string, entry: Entry, life: LeadLife, marks: Marks): number {
  const { q, things, others } = asked;
  // the town that is asked about is no name that answers, in whichever alphabet the line has it
  const asIs = (word: string): boolean => things.some((one) => isIn(one, word, stemsOf(word)));
  // "soup at a cafe with Omar" doesn't say what the cafe is called
  const ofAPlace = A_PLACE_NAMED.test(q);
  const names = (part: string): string[] => namesIn(part, q).filter((word) => !asIs(word) && !(ofAPlace && whomIn([plainly(word)], life, marks).some((who) => !who.me)));
  // what is said of the thing itself, in a line that says much else
  const near = (is: RegExp): boolean => { const counted = countsOf(text); return is.test(counted) && (text.length < 160 || partsAbout(things, counted).some((part) => is.test(part))); };
  if (ASKS_SUM.test(q) || /^(?:how much|сколько)(?!\p{L}).*(?:cost|pay|paid|price|make|earn|стоил|стоит|плат|зараб|получа)/u.test(q)) return (/https?:/u.test(text) ? OF_CURRENCY : A_SUM).test(countsOf(text)) && (text.length < 160 || clausesOf(text).some((part) => A_SUM.test(countsOf(part)) && A_PRICE.test(part))) ? 1 : -1;
  if (ASKS_CODE.test(q)) return A_CODE.test(text) ? 1 : -0.5;
  if (ASKS_HOUR.test(q)) return AN_HOUR.test(text) || entry.time ? 1 : -1;
  if (ASKS_SPAN.test(q)) return near(A_SPAN) ? 1 : A_SPAN.test(countsOf(text)) ? 0 : -1;
  if (/^(?:how many|сколько)(?!\p{L})/u.test(q) && partsAbout(things, text).some((part) => AN_ORDINAL.test(part))) return 1; // "glued my 19th puzzle"
  if (/(?<!\p{L})(?:how many|сколько)(?!\p{L})/u.test(q) && !A_NUMBER.test(countsOf(text).replace(A_SUM_ALL, ' '))) return -1; // "260 euros for the windows" isn't how many
  if (HOW_BIG.test(q)) return near(A_MEASURE) ? 1 : -1;
  // a number is needed, and doesn't yet say that it is the size: "a bill the size of my rent, 90 euros" has one too
  if (OF_A_SIZE.test(q)) return near(A_NUMBER) ? 0 : -1;
  if (HOW_MUCH.test(q) || ASKS_VALUE.test(q)) return near(A_NUMBER) || (ASKS_VALUE.test(q) && HOW_HIGH.test(text)) ? 1 : -1;
  if (ASKS_NAME.test(q)) {
    const its = [...text.matchAll(/[\p{L}'’]+/gu)].map(([word]) => word);
    const at = its.flatMap((word, i) => (asIs(word) ? [i] : []));
    const new_ = new Set(names(text));
    const name = its.some((word, i) => new_.has(word) && at.some((n) => Math.abs(n - i) < 3));
    return A_CALL.test(text) || name ? 0.25 : /\p{Lu}\p{Ll}/u.test(entry.kind === 'comment' ? text.replace(/^[^:]*:/u, '') : text) ? -1 : 0; // "meet our otto": who writes no capitals has none for a name
  }
  const named = OF_A_NAME.exec(q)?.[1];
  if (named && /\p{Lu}\p{Ll}/u.test(text)) { const thing: Thing[] = things.filter(({ stem }) => stemsOf(named)[0] === stem); const parts = partsAbout(thing.length ? thing : things, text); return (parts.length ? parts : [text]).some((part) => names(part).length || /["“«]/u.test(part)) ? 0.25 : -1; }
  if (ASKS_WHY.test(q)) { const more = moreIn(asked, text); return A_REASON.test(text) ? 1 : more > 7 ? -0.25 : more > 2 ? -0.6 : -0.9; } // a reason, and somebody, can be told without a sign of it
  if (ASKS_WHO.test(q)) {
    if (/(?<![\p{L}\d])@[\w.]{3,}/u.test(text)) return 0.5; // "a gift from @leo.k"
    const told = toldOf(entry);
    if (told?.to && !told.group && /(?<!\p{L})(?:with|с кем)(?!\p{L})/u.test(q) && /(?<!\p{L})(?:we|us|our|мы|нас|нам|нами|наш(?![её]?л)\p{L}*)(?!\p{L})/iu.test(told.mine)) return 0.5; // "that's us in Oslo", written to somebody
    const other = !!told?.by && !others.some(({ name }) => name === told.by);
    if (told?.by && ((!told.group && /(?<!\p{L})(?:you|ты|тебе|тебя|вы|вам)(?!\p{L})/iu.test(told.words)) || (other && /(?<!\p{L})(?:i|i'?m|my|я|мы|у (?:меня|нас)|мо[йяеи])(?!\p{L})/iu.test(told.words)))) return 0.5;
    if (/(?<!\p{L})(?:Mr|Mrs|Ms|Dr)\.? \p{Lu}/u.test(text)) return 1;
    if ([...text.matchAll(A_ROLE)].some(([word]) => !things.some((one) => isIn(one, word, stemsOf(word))))) return 0.5;
    return whomIn(plainly(text).split(' ').slice(0, 60), life, marks).some((who) => !who.me && !others.some((one) => one.name === who.name && one.first === who.first)) ? 0.5 : names(text.replace(/(?<!\p{L})(?:in|at|from|near|в|во|на|из) \p{Lu}\p{L}*/gu, ' ')).length ? 0.25 : -0.9; // "they picked Harold for it"
  }
  if (/^(?:whose|чей|чья|чье|чью|чьи)(?!\p{L})/u.test(q)) return /(?<!\p{L})\p{Lu}\p{L}+['’]s(?!\p{L})/u.test(text) || names(text).length ? 0.5 : -0.5; // "whose party was it"
  if (ASKS_WHERE.test(q)) return [...text.matchAll(NAMED_PLACES)].some(([one]) => !asIs(one.split(' ').pop() as string)) ? 0.5 : A_PLACE.test(text) ? 0.25 : -0.5;
  if (HOW_WAS.test(q)) return near(A_VERDICT) ? 0.5 : A_VERDICT.test(text) ? 0 : -0.5;
  if (ASKS_WHEN.test(q)) return 0;
  const defined = DEFINES.exec(q)?.[1];
  if (defined) return clausesOf(text.replace(/^Facebook: /u, '')).some((part) => new RegExp(`^\\P{L}*${defined}\\P{L}*(?:[–\\u2014-]|это|is|are)(?!\\p{L})`, 'iu').test(part)) ? 1 : 0; // «борек – слоеный пирог»
  if (/(?:what happened|что (?:\p{L}+ )?(?:случилось|произошло|было))/u.test(q)) return moreIn(asked, text, true) < 2 ? -1 : 0;
  // "my shoe size is 38" has no word more, and says it
  if (OF_MINE.test(q) && IS_THIS.exec(text)?.[1].split(' ').every((word) => q.split(' ').includes(plainly(word)) || /^(?:my|our|the|у|меня|мо[йяеи])$/iu.test(word))) return 0.5;
  if (OF_MINE.test(q) && moreIn(asked, text) === 1) {
    const words = plainly(text).split(' ');
    const at = words.findIndex((word) => !q.split(' ').includes(word) && !IN_IT.test(word));
    if (at > 1 && words.slice(0, at).some((word) => MY_WORD.test(word)) && things.every((one) => isIn(one, words.slice(0, at).join(' '), stemsOf(words.slice(0, at).join(' '))))) return 0.25;
  }
  return ASKS_WHAT.test(q) && moreIn(asked, text) < 2 ? -1 : 0;
}
/** Somebody who is told without a name: "the new coach", «сосед с дачи». */
const A_ROLE = /(?<!\p{L})(?:teacher|professor|doctor|nurse|boss|manager|neighbou?r|landlord|landlady|driver|colleague|coworker|roommate|classmate|coach|преподавател\p{L}*|учител\p{L}*|врач\p{L}*|доктор\p{L}*|начальни\p{L}+|сосед\p{L}*|хозя\p{L}+|водител\p{L}+|коллег\p{L}*|однокласс\p{L}+|тренер\p{L}*)(?!\p{L})/giu;
const AN_ORDINAL = /(?<!\p{L})(?:my|the|уже|моя|мой|мое|мою) (?:\d+(?:st|nd|rd|th|-?(?:й|я|ю|ая|ый|ую|ое))|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|\p{L}+teenth|twentieth|четв[её]рт\p{L}+|пят(?:ый|ая|ую|ое)|шест(?:ой|ая|ую|ое)|седьм\p{L}+|восьм(?:ой|ая|ую|ое)|девят(?:ый|ая|ую|ое)|десят(?:ый|ая|ую|ое)|\p{L}+надцат(?:ый|ая|ую|ое)|двадцат(?:ый|ая|ую|ое))(?!\p{L})/iu;
/** "Why didn't we sail", «почему Лёва не пришёл»: a thing that was not done. */
const ASKS_NOT = /(?<!\p{L})(?:didn'?t|did not|doesn'?t|don'?t|won'?t|isn'?t|wasn'?t|couldn'?t|can'?t|never|не)(?!\p{L})/u;
const SAYS_NOT = /(?<!\p{L})(?:\p{L}+n'?t|not|no|never|without|stopped|refus\p{L}+|missed|cancel\p{L}*|quit|не|нет|ни|без|никогда|нельзя|отказ\p{L}+|отмен\p{L}+|перестал\p{L}*|опозда\p{L}+)(?!\p{L})/iu;
const ASKS_IN = /\?/u;
const HEDGES = /(?<!\p{L})(?:or (?:smth|sth|something|whatever)|maybe|probably|perhaps|i guess|might|наверн\p{L}+|может|вдруг|кажется|похоже|что ли)(?!\p{L})/iu;
/** One word in common is little in a long life, where thousands of lines have any word: 0 for ten thousand lines, 0.75 for seventy thousand. */
const byChance = (life: LeadLife): number => Math.max(0, Math.min(0.75, Math.log10((life.found.length || 1) / 10000) * 0.9));
/** How well a line has each thing that is asked for: 1 or a little less for the word itself, half for another word for it. */
function hasOf({ things }: Asked, entry: Entry): number[] {
  const told = toldOf(entry);
  // "Done from my list: " is what the app puts before a line, and no word of it
  const text = told ? `${told.words} ${told.mine}` : entry.text.replace(/^(?:On|Done from) my list: /u, '');
  const stems = stemsOf(text);
  return things.map((thing) => {
    if (thing.number) return Number(new RegExp(`(?<!\\d)${thing.number}(?!\\d)`, 'u').test(text));
    // what the search alone takes for it is as much as another word for it
    return stems.reduce((best, stem) => Math.max(best, likeIt(thing, stem, text)), thing.part && hasIt(thing.part, text, stems) >= 0.5 ? 0.55 : 0);
  });
}
type Weighed = { /** how sure: from 1 on it is told */ sure: number; /** why it can't be told, or null */ no: 'ahead' | 'kind' | 'time' | 'missing' | 'small' | 'slip' | 'not mine' | 'not done' | 'crowded' | 'not named' | 'apart' | null; /** how much of what was asked it has, by the weight of each word */ share: number; next: Next | null; /** below 0: it has no sum, name, reason or whatever is asked for; 1: it has */ kind: number; /** all of it is there in its own words, and whom it is about is named */ whole: boolean; /** what of it the line doesn't have */ missing?: string[] };
/** How much a line says of what was asked, and whether anything speaks against telling it as the answer. */
/** «спасибо, котик»: the one I write to is called so, and no cat is told of. */
const A_CAT = /^(?:cat|kit|кот|кош|кис)/u;
const AS_CALLED = /((?<!\p{L})(?:спасибо|привет|пока|да|нет|ок|ладно|люблю|целую|доброе утро|спокойной ночи)),? (?:мой |моя )?(?:кот(?:ик|я|е|ище)?|кис(?:а|я|уля))(?!\p{L})/giu;
function weigh(question: string, asked: Asked, near: Near[], its: Near & { /** a rule told it: it has each thing as the rules read it */ told?: true }, life: LeadLife, marks: Marks, instead: boolean, left: Set<Near> = new Set()): Weighed {
  const { q, things, others } = asked;
  const { entry, score } = its;
  const has = its.told ? its.has : hasOf(asked, entry);
  const out: Weighed = { sure: 0, no: null, share: 1, next: null, kind: 0, whole: false };
  const not = (no: Weighed['no']): Weighed => ({ ...out, no });
  const mineOnly = !others.length && onlyOfMe(q);
  const then = timeAskedOf(question, life.today);
  const only = things.every(({ stem }) => ASKING.has(stem) || LIGHT.has(stem)); // «когда болело меньше всего»: nothing else is asked for
  const matter = things.map(({ stem }) => (ASKING.has(stem) ? 0 : LIGHT.has(stem) && !(only && /^бол/u.test(stem)) ? 0.2 : 1));
  if (entry.day > life.today && PAST.test(q)) return not('ahead');
  if (entry.kind === 'searches' || entry.kind === 'trip') return not('kind');
  const told = toldOf(entry);
  const text = told ? `${told.words} ${told.mine}` : entry.text;
  if (then && !then(entry.day)) return not('time');
  const uncalled = things.some((thing, i) => has[i] && A_CAT.test(thing.stem)) ? text.replace(AS_CALLED, '$1 ') : text;
  if (uncalled !== text && things.some((thing, i) => has[i] && A_CAT.test(thing.stem) && !isIn(thing, uncalled, stemsOf(uncalled)))) return not('small');
  // "who won the race" and "there was a race": one word of the line isn't both
  const stems = stemsOf(text);
  const twice = things.map((thing, i) => has[i] > 0 && has[i] < 0.8 && things.some((other, n) => n !== i && has[n] >= 0.8 && other.groups.some((group) => thing.groups.includes(group))) && stems.filter((stem) => alike(thing.stem, thing.root, thing.groups, stem) > 0).every((stem) => things.some((other, n) => n !== i && alike(other.stem, other.root, [], stem) >= 0.8)));
  // "how many puzzles had I finished by May" and "glued my 19th puzzle"
  const counted = stemsOf(COUNTED_BY.exec(q)?.slice(1).find(Boolean) ?? '')[0];
  const missing = things.filter((thing, i) => (!has[i] || twice[i]) && matter[i] === 1 && !(OF_COLOR.test(thing.stem) && A_COLOR.test(text)) && !onThatDay(thing, entry.day) && !(thing.stem === counted && partsAbout(things, text).some((part) => AN_ORDINAL.test(part))) && !((OF_A_CODE.test(thing.stem) || (/^(?:number|номер)/u.test(thing.stem) && ASKS_CODE.test(q))) && A_CODE.test(text)));
  const weights = weightsOf(things, life.found, stems);
  const full = weights.reduce((sum, one, i) => sum + one * matter[i], 0) || 1;
  out.share = weights.reduce((sum, one, i) => sum + (has[i] ? one * matter[i] : 0), 0) / full;
  const light = has.some((how, i) => !how && matter[i] < 1);
  const strong = Math.max(0, ...has.map((how, i) => (matter[i] === 1 ? how : 0)));
  const every = has.every((how, i) => how >= 0.8 || matter[i] < 1);
  if (strong < 0.55) return not('small');
  // one word alone, and the line has it in the other language: «карта» is a card, a map and a bank card
  const foreign = things.every((thing, i) => matter[i] < 1 || (!thing.number && !stems.some((stem) => alike(thing.stem, thing.root, thing.groups, stem) > 0)));
  if (foreign && things.length + others.length < 2) return not('small');
  const { slip, next: after, passed } = heldWith(asked, entry, life);
  out.next = after;
  if (slip || passed) return not('slip');
  if (!its.told && elsewhere(asked, entry)) return not('apart');
  // how sure: all of it in its own words is enough; a word for it, only the thing without what is done, or one word alone needs more
  let sure = strong >= 0.8 ? 1 : 0;
  const alone = things.length + others.length < 2 && !FINDS.test(plainly(question)) && !sameLand(question, text) ? (instead ? byChance(life) : 1) : 0;
  sure -= alone;
  if (light) sure -= 0.25;
  if (!every) sure -= 0.25;
  const head = told ? '' : headOf(entry.text);
  // a day of a diary has a word of everything: only what stands together is said of one thing
  let of = text;
  const passages = text.length > 220 ? passagesOf(entry, text) : [];
  if (passages.length > 1) {
    const has_ = (part: string): number => { const stems = stemsOf(part); return things.reduce((sum, thing, i) => sum + (matter[i] !== 1 || !has[i] || !isIn(thing, part, stems) ? 0 : isIn(thing, part, stems, 0.7) ? 1 : 0.75), 0) + others.filter((who) => namesThem(who, part)).length; };
    const all = has_(text);
    const best = passages.map((part) => ({ text: `${head ? `${head}: ` : ''}${part.text}`, n: has_(`${head} ${part.text}`) })).sort((a, b) => b.n - a.n)[0];
    if (best.n < all) sure -= 1;
    of = best.text;
  }
  // a note that is about it as a whole says it anywhere
  const whole = !!head && things.every((thing, i) => matter[i] < 1 || isIn(thing, head, stemsOf(head)));
  const kind = kindOf(asked, out.next ? `${of} ${out.next.words} ${out.next.mine}` : whole ? text : of, entry, life, marks);
  sure += kind;
  // "what is a coracle": the word alone is all there is to ask, and the line says "a coracle is …"
  if (alone && kind === 1 && DEFINES.test(q)) sure += alone;
  // "where was my compass": looked for in one message, and found in the next
  if (alone && after && ASKS_FOUND.test(q) && NOT_YET.test(text)) sure += alone;
  out.kind = kind;
  // "when did I get my snow boots" and "where are your snow boots?": what is answered there is where they are
  if (told?.mine && ASKS.test(told.words) && !things.some((one) => isIn(one, told.mine, stemsOf(told.mine)))) {
    const theirs = askedFor(told.words.split(/(?<=[.!?])\s+/u).filter((one) => /\?$/u.test(one)).pop() ?? told.words);
    const mine = askedFor(q);
    if (theirs && mine && theirs !== mine) sure -= 1;
  }
  // one word of a long question may be missing where the line has the very hour, span or code that is asked for; a sum is in too many lines
  const exact = kind === 1 && things.length > 2 && missing.length === 1 && out.share >= 0.6 && (ASKS_CODE.test(q) || ASKS_HOUR.test(q) || ASKS_SPAN.test(q));
  if (missing.length && !exact) out.missing = missing.map(({ stem }) => stem);
  // "why didn't Omar come to the fair" and the day he did
  if (ASKS_NOT.test(q) && !partsAbout(things, of).some((part) => SAYS_NOT.test(part)) && !(told?.mine && ASKS_IN.test(told.words) && SAYS_NOT.test(clausesOf(told.mine).slice(0, 3).join(' ')))) { if (things.length > 1 && clausesOf(of).some((part) => things.every((thing, i) => matter[i] < 1 || isIn(thing, part, stemsOf(part))))) return not('not done'); sure -= 1; }
  if (head && things.every((thing, i) => matter[i] < 1 || isIn(thing, head, stemsOf(head), 0.7))) sure += 1;
  // of thousands of messages some have the other language's words for it by chance, where a note of mine is about it: those are shown, not told
  else if (told && kind <= 0 && things.every((thing, i) => matter[i] < 1 || !stems.some((stem) => alike(thing.stem, thing.root, [], stem) >= 0.8))) sure -= 0.5;
  // nothing else is as near, and it is a rare thing to say
  const n = near.indexOf(its);
  const second = near.find((other, i) => i !== n && !other.talk.includes(entry));
  // the ones before it that can't be told don't count against it
  const over = n > 0 && near.slice(0, n).every((one) => left.has(one));
  const ahead = over ? 0 : score - (n === 0 ? second?.score ?? 0 : near[0]?.score ?? 0);
  if (n === 0 && ahead > 3) sure += 0.5; else if (ahead < -0.3) sure -= 0.25;
  const rare = Math.max(0, ...weights.map((w, i) => (has[i] >= 0.8 && matter[i] === 1 ? w : 0)));
  // by how much its words together are rarer than chance would have them in a life of so many lines
  const together = weights.reduce((sum, w, i) => sum + (has[i] >= 0.8 && matter[i] === 1 ? w : 0), 0) + others.filter((who) => namesThem(who, text)).length * 3 - Math.log(life.found.length || 1);
  if (rare >= Math.log(1 + life.found.length / 5) || together > 1) sure += 0.5; else if (together < -3) sure -= byChance(life) / 3;
  out.sure = sure;
  // "how many windows did we get" and "they didn't bring eight"
  if (HOW_MUCH.test(q) && !ASKS_NOT.test(q) && partsAbout(things, of).every((part) => SAYS_NOT.test(part))) out.sure -= 1;
  // asked about me: my own words, or theirs with an answer of mine to them; done and not wished for, and not what somebody else did
  // "when did we go to Reno": anybody of a group may say it
  if (mineOnly && !(told?.group && /(?<!\p{L})(?:we|us|our|мы|нас|нам|наш(?![её]?л)\p{L}*)(?!\p{L})/u.test(q)) && (told ? !!told.words && !told.mine : ofAnother(entry.text, life, marks) && !things.some((one) => isIn(one, text.split(' ')[0], stemsOf(text.split(' ')[0]))))) return not('not mine'); // "landlord is now Mr Lee" is said of my own
  if (mineOnly && told && !told.group && !saysIt(told.mine, things) && !/(?<!\p{L})(?:you|your|ты|теб\p{L}|тво\p{L}+|вам|вас|ваш\p{L}*)(?!\p{L})/iu.test(partsAbout(things, told.words).join(' ') || told.words) && !ASKS.test(told.words)) return not('not mine');
  // what a thing cost is told as well by a line that only wants it: "dreaming of that kayak, but 900 euros"
  if (PAST.test(q) && !NOT_SO.test(q) && !ASKS_WHY.test(q) && !(kind === 1 && OF_A_PRICE.test(q)) && !/^(?:when|what|where|who) (?:do|does|will|am|is|are)(?!\p{L})/u.test(q)) {
    const parts = partsAbout(things, told ? (told.mine && (saysIt(told.mine, things) || !told.words) ? told.mine : told.words) : entry.text);
    if (parts.length && parts.every((part) => NOT_DONE.test(part) || NOT_SO.test(part))) return not('not done');
  }
  // "the car got towed or something"
  if (partsAbout(things, of).every((part) => HEDGES.test(part))) out.sure -= 0.5;
  if (ASKS_FIRST.test(q)) {
    // "my first teacher": the first one of them, and not a teacher and the first lesson
    const one = ASKS_THE_FIRST.test(q);
    out.sure += partsAbout(things, of).some((part) => { const words = part.split(/\s+/u); return one ? words.some((word, i) => SAYS_FIRST.test(word) && words.slice(i + 1, i + 4).some((next) => things.some((thing) => isIn(thing, next, stemsOf(next))))) : SAYS_FIRST.test(part); }) ? 0.25 : one ? -1 : -0.5;
  }
  if (PAST.test(q) && TRIED_FOR.test(of) && !TRIED_FOR.test(q) && !/(?<!\p{L})(?:appl|interview|собесед|заявк|отклик)/u.test(q)) out.sure -= 1;
  if (ASKS_GOT.test(q)) out.sure += HAS_GOT.test(of) ? 0.25 : -0.5;
  // "when did i find it" and a line that only has the thing
  if (ASKS_FOUND.test(q) && !HAS_FOUND.test(after ? `${text} ${after.words} ${after.mine}` : text)) out.sure -= 1;
  if (crowded(asked, text).length) return not('crowded');
  const by = told?.by;
  const unnamed = others.filter((who) => !namesThem(who, text) && !(!!who.kin && !who.name && plainly(text).split(' ').includes(who.said)) && !(who.name ? by === who.name || (!told?.group && told?.to === who.name) : !!who.first && !!by && sameName(firstOf(by), who.first)));
  if (unnamed.length) {
    // "THE FLUTE TURNED UP", and a line before it "Omar's flute is gone": the same thing, whose it is was said once
    const thing = things.filter((_, i) => has[i] >= 0.8 && matter[i] === 1).sort((a, b) => weights[things.indexOf(b)] - weights[things.indexOf(a)])[0];
    const whose = thing && others.length < 2 && weights[things.indexOf(thing)] >= Math.log(1 + life.found.length / 5) && near.some(({ entry: other }) => other !== entry && namesThem(unnamed[0], other.text) && isIn(thing, other.text, stemsOf(other.text), 0.7));
    if (!whose) return not('not named');
    out.sure -= 0.5;
  }
  out.whole = every && !unnamed.length;
  return out.missing ? not('missing') : out;
}
/** "Who is my landlord now": a line of mine may name the new one. */
const WHO_IS_IT_NOW = /^(?:who(?: is|s|'s)? (?:my|our) .+ (?:now|these days)|кто (?:сейчас|теперь|щас) (?:мой|моя|наш|наша) .+|кто (?:мой|моя|наш|наша) .+ (?:сейчас|теперь|щас))$/u;
/** "When did I get the cat" isn't told by its shots. */
const ASKS_GOT = /^(?:when|where) did (?:i|we) (?:first )?get (?!to |back|home|married|engaged|divorced|together|into|out|in |up|sick|better|so |rid|over|hired|fired)/u;
const HAS_GOT = /(?<!\p{L})(?:g[eo]t|gotten|getting|bought|picked (?:\p{L}+ ){0,3}up|adopted|arrived|came|new|delivered|received|gave me|installed|fitt(?:ed|ing)|issued|rescued|home)(?!\p{L})/iu;
type Fits = { said: Answered; sure: number; whole: boolean };
/** The first of the nearest lines that can be told as the answer. `instead`: of a line some rule had found. */
function fits(question: string, asked: Asked, near: Near[], life: LeadLife, marks: Marks, but: Entry | null, russian: boolean, instead = false): Fits | null {
  const { q, things } = asked;
  if (!things.length || !(FINDS.test(plainly(question)) || ONE_FACT.test(q) || ASKED_LATE.test(q) || (instead && HOW_WAS.test(q))) || (ofNoLine(question, q, life.today) && !(instead && WHO_IS_IT_NOW.test(q))) || (!instead && /^did(?!\p{L})/u.test(q))) return null;
  // "how many books", "the best film": only where the line itself says how many, or which was best
  const no_one = NO_ONE.exec(q)?.[0];
  const counts = !!no_one && /^(?:how (?:many|long|far)|сколько)/u.test(no_one) && !/(?:how many times|сколько раз)/u.test(q);
  if (no_one && !counts && !things.some(({ stem }) => stemsOf(no_one).includes(stem))) return null;
  const left = new Set<Near>();
  for (const one of near.slice(0, 6)) {
    if (one.entry === but) continue;
    const { sure, no, next, whole, kind } = weigh(question, asked, near, one, life, marks, instead, left);
    if (no) left.add(one);
    if (no || sure < SURE + byChance(life) * 0.3 || (counts && kind < 1) || (no_one && !counts && !whole)) continue;
    const said = { kind: 'answer', from: fromOf(one.entry), say: next ? withNext(one.entry, next, russian) : phrase(one.entry, russian), lines: near.filter(({ entry }) => entry !== one.entry && entry !== next?.entry).slice(0, 3).map(({ entry }) => entry), rest: [], sure: true } as Answered;
    if (!quotesAside(question, said, life)) return { said, sure, whole };
  }
  return null;
}
/** A line some rule told, as the nearest ones are: how well it has each thing, and where it stands among them. */
function nearOf(asked: Asked, near: Near[], entry: Entry): Near & { told?: true } {
  const its = near.find((one) => one.entry === entry);
  if (its) return its;
  const told = toldOf(entry);
  const text = told ? `${told.words} ${told.mine}` : entry.text;
  const stems = stemsOf(text);
  const has = hasOf(asked, entry).map((how, i) => (isIn(asked.things[i], text, stems, 0.7) ? 1 : Math.max(how, isIn(asked.things[i], text, stems) ? 0.55 : 0)));
  return { entry, score: near.find(({ talk, again }) => talk.includes(entry) || again.includes(entry))?.score ?? 0, has, talk: [entry], again: [], told: true };
}
const fitting = (...its: Parameters<typeof fits>): Answered | null => fits(...its)?.said ?? null;
const LAST_TIME = /^(?:(?:so|and|а|и|ну) )?(?:when (?:was|were|did|have) (?:i|we) last|when was (?:the|my|our) last (?:time|visit|appointment|call|check)|когда (?:(?:я|мы) )?(?:в )?последний раз|когда был (?:мой |наш )?последний (?:раз|визит|при[её]м))(?!\p{L})/u;
/** Said of what is over, or goes on right now. */
const JUST_NOW = /(?<!\p{L})(?:spent|was|were|went|came|just|back from|finished|been|был\p{L}*|ходил\p{L}*|сходил\p{L}*|вернул\p{L}*|только что|провел\p{L}*|провёл)(?!\p{L})/iu;
/** Said of a day that comes. */
const STILL_TO_COME = /(?<!\p{L})(?:tomorrow|tonight|next (?:week|month|\p{Lu}\p{L}+day)|will|i'?ll|gonna|going to|have to|need to|should|want to|завтра|послезавтра|на следующей|пойду|поеду|буд[уе]\p{L}*|надо|нужно|собира\p{L}+|запис\p{L}+)(?!\p{L})/iu;
const HAS_FOUND = /(?<!\p{L})(?:f(?:ind|ound)|turned up|was in|were in|нашел|нашёл|нашла|нашли|наш[её]лся|нашлась|нашлось|нашлись|обнаружил\p{L}*)(?!\p{L})/iu;
/** From here on a line is told as the answer. */
const SURE = 1;
/** "Omar and I opened the stall when", «крышу когда чинили»: the word that asks stands anywhere. */
const ASKED_LATE = /(?<!\p{L})(?:when|where|who|когда|где|куда|кто|сколько|почему|зачем)$|(?<!\p{L})(?:когда|где|куда|откуда|кто|кого|кому|сколько|почему|зачем|за что)(?!\p{L})/u;
/** How much each thing asked for says: by how few lines have it. */
function weightsOf(things: Wanted[], found: Entry[], stems?: string[]): number[] {
  const total = found.length || 1;
  return things.map((thing) => {
    // a word my lines have in the other language only is as rare as it is there
    const own = !thing.part || (stems ? stems.some((stem) => alike(thing.stem, thing.root, thing.groups, stem) > 0) : linesOfThings([thing], found)[0].size > 0);
    const lines = own ? linesOfThings([thing], found)[0] : linesOf(thing.part as Part, found);
    let same = 0;
    for (const how of lines.values()) if (how >= LIKE.tongue) same += 1; // the search counts the other language's word a little less
    return Math.min(9, Math.log(1 + total / (same || lines.size || 1)));
  });
}

const OTHER_TIME = /^(?:Nothing here from [^.]+ says so|За [^.]+ здесь об этом ничего нет)\. /u;
/** The line a reply quotes, by any day it says: "Nothing here from 2024 says so. On Mar 2, 2021 I wrote: ...". */
export function lineOf(reply: Answered, life: LeadLife): Entry | undefined {
  if (!FROM_LINES.has(reply.from) && reply.from !== 'trips' && reply.from !== 'data') return undefined;
  const at = Math.max(0, reply.say.search(/(?<!\p{L})(?:On|In) (?:\p{Lu}\p{Ll}{2,8} )?\d{1,4}(?:, \d{4})?(?:, [^,:]{2,20} ago)?,? |(?:(?:\d{1,2} )?\p{Ll}+ )?(?:19|20)\d\d(?: года)?, /u));
  const months = /^In (\p{Lu}\p{Ll}{2})\p{Ll}* (\d{4})|^(?:In )?(\d{4})/u.exec(reply.say.slice(at));
  // "On Sep 24 Tom wrote: ... I answered on Sep 25": it stands on the second day
  const later = [...reply.say.matchAll(/I answered on (.{8,14}\d{4}): |мой ответ (\d.{5,18}\d{4})/gu)].map(([, en, own]) => dayIn(en ?? own));
  const month = months?.[1] ? `${months[2]}-${String(MONTH_NAMES.findIndex((name) => name.startsWith(months[1])) + 1).padStart(2, '0')}` : months?.[3];
  const days = [...new Set([reply.day, dayIn(reply.say.slice(at)), dayIn(reply.say), ...later, month])].filter((day): day is string => !!day);
  for (const day of days) { const its = lineSaid(reply.say, day, life.found); if (its) return its; }
  // a quote from the middle of a long line: "I wrote: “…The certificate was approved on Monday…”"
  const piece = /(?:: |[“«])…\s*([^…”»]{20,})/u.exec(reply.say)?.[1].split(' ').slice(0, 6).join(' ').replace(/[.!?,]+$/u, '');
  return piece && piece.includes(' ') ? days.reduce<Entry | undefined>((found, day) => found ?? life.found.find((entry) => entry.day === day && entry.text.includes(piece)), undefined) : undefined;
}
const OF_MONEY = /^(?:how much|сколько|what).*(?<!\p{L})(?:cost|pay|paid|price|make|making|made|earn\p{L}*|salary|wage|стоил\p{L}?|стоит|плат\p{L}+|зараб\p{L}+|получа\p{L}+|зарплат\p{L}*)(?!\p{L})|^how much (?:was|were) (?:the|my|that|our) /u;
const OF_AN_EVENING = /(?<!\p{L})(?:eve|new year'?s?(?! resol)|christmas|birthday|новый год|нового года|рождеств\p{L}|день рождения|др)(?!\p{L})/u;
const TO_SEE = /(?<!\p{L})(?:to (?:see|visit|get|meet|celebrate|swim|ski)|for (?:an?|my|the|her|his|our) |посмотреть|увидеть|навестить|ради|на (?:концерт|свадьбу|день|конференцию))(?!\p{L})/iu;
/** An answer that quotes no line, and is of something else than was asked: how long I worked there where my pay was asked, the shows of the
 * whole month where one evening was, an old trip where the hour of a flight was. */
/** An answer that a rule made and is sure of, a count, a home, a job, a page of the app, and no line quoted as it stands. */
export const isMade = (reply: Reply): boolean => reply.kind === 'answer' && reply.sure === true && (reply.ruled || !RAW.test(reply.say)) && !CARD.test(reply.say) && !/^(?:The first message between|Первое сообщение|The first I wrote about it|Первое, что я об этом|The only line of mine about it|Единственн)/u.test(reply.say);
function ofElse({ q }: Asked, { say, from }: Answered): boolean {
  if (ASKS_HOUR.test(q) && from === 'trips' && !AN_HOUR.test(say)) return true;
  if (OF_MONEY.test(q) && (from === 'counted' || from === 'chats') && !clausesOf(say).some((part) => A_SUM.test(countsOf(part)) && A_PRICE.test(part))) return true;
  if (from === 'counted' && OF_AN_EVENING.test(q) && /(?:I watched|(?<!\p{L})(?:сериал|фильм|шоу))/u.test(say)) return true;
  if (/^(?:My name is|Меня зовут) /u.test(say) && /(?<!\p{L})(?:before|раньше|прежн\p{L}+|до того)(?!\p{L})/u.test(q)) return true;
  return false;
}
function amiss(asked: Asked, reply: Answered, question: string, life: LeadLife, marks: Marks): boolean {
  const { q, things } = asked;
  const { say, from } = reply;
  if (ofElse(asked, reply)) return true;
  if (/^(?:The first message between|Переписка \(|Первое сообщение)/u.test(say) && !OF_WRITING.test(q) && !/(?<!\p{L})(?:together|вместе|know|known|знаю|знаем|знаком\p{L}*)(?!\p{L})/u.test(q) && things.some(({ stem }) => !ASKING.has(stem))) return true;
  if (from === 'trips' && ASKS_WHY.test(q) && !A_REASON.test(say) && !TO_SEE.test(say)) return true;
  const missed = (): Thing[] => unheard(question, reply, life, marks);
  if (from === 'app' && PAST.test(q) && onlyOfMe(q) && things.length > 1 && missed().length > 0) return true;
  return ['mine', 'data'].includes(from) && things.length > 2 && missed().length === things.length;
}
/** Asks for all there is of it, or for what I wrote on a day: any line of it will do. */
const OF_ALL_OF_IT = /^(?:what (?:do|did) i know (?:about|of) |что я знаю (?:о|об|обо|про) )/u;
const MY_WORDS_THEN = /^(?:what did i (?:write|note|post)|что я (?:писал|написал|записал)\p{L}?)(?!\p{L})/u;
const A_COMPANY = /(?<!\p{L})(?:family|everyone|everybody|all of (?:us|them)|friends|cousins|people|семья|семьей|все (?:был|приш|приех|прид|собра|наши|свои|вместе)\p{L}*|(?:был|приш|приех|прид|собра)\p{L}* все|друзья|гости)(?!\p{L})/iu; // «я все оплачу» is no company
/** The one day a question names, when it names one. */
const oneDay = (question: string, today: string): string | null => { const days = dayAsked(question, today)?.groups.flat() ?? []; return days.length === 1 && days[0].length === 10 ? days[0] : null; };
/** Somebody the question doesn't name already. */
const someoneIn = (text: string, question: string, life: LeadLife, marks: Marks): boolean => { const known = whomIn(asWords(question).split(' '), life, marks); return A_COMPANY.test(text) || whomIn(asWords(text).split(' ').slice(0, 60), life, marks).some((who) => !who.me && isNamed(who) && !known.some((one) => one.name === who.name && one.first === who.first && one.kin === who.kin)); };
const fromOwn = (reply: Answered): boolean => ['note', 'mine', 'post', 'diary'].includes(reply.from);
const isPlan = (entry: Entry): boolean => {
  const told = toldOf(entry);
  const says = told?.mine ?? entry.text;
  return STILL_TO_COME.test(`${told?.words ?? ''} ${says}`) && !JUST_NOW.test(says);
};
/** "When was I last at the dentist": the newest line that says it, and not the one that says the most. Null when the one told is the newest. */
export function newest(question: string, reply: Reply, life: LeadLife, marks: Marks): Answered | null {
  if (!LAST_TIME.test(plainly(question)) || reply.kind !== 'answer' || isMade(reply)) return null;
  const its = lineOf(reply, life);
  const asked = askedIn(question, life, marks);
  if (!its || !asked.things.length) return null;
  const near = nearest(question, life, marks, 60);
  // a visit that was only planned may be told by an older line that says it happened
  const since = isPlan(its) ? '' : its.day;
  const newer = near.filter(({ entry }) => entry !== its && entry.day > since && entry.day.length === 10 && entry.day <= life.today && hasOf(asked, entry).every((how) => how >= 0.8)).sort((a, b) => (a.entry.day < b.entry.day ? 1 : -1));
  for (const one of newer.slice(0, 12)) {
    const told = toldOf(one.entry);
    const says = told?.mine ?? one.entry.text;
    const { no, next, kind } = weigh(question, asked, near, one, life, marks, true);
    // "a whole morning at the vet, and we still have to wait" did happen, and a note whose title says it is about it, however long it goes on
    const title = says.includes(': ') ? says.split(': ')[0] : null;
    if (!asked.others.every((who) => namesThem(who, title ?? says))) continue;
    const fine = !no || (no === 'not done' && JUST_NOW.test(says)) || (no === 'small' && !!title && saysIt(title, asked.things));
    if (!fine || next || kind < 0 || !saysIt(says, asked.things) || isPlan(one.entry)) continue;
    const said = { kind: 'answer', from: fromOf(one.entry), say: phrase(one.entry, ru.isCyrillic(question)), lines: [its, ...reply.lines.filter((line) => line !== one.entry && line !== its)].slice(0, 3), rest: [], sure: true } as Answered;
    if (!quotesAside(question, said, life)) return said;
  }
  return null;
}
const PLAIN_NOTHING = /^(?:Nothing here says so(?: outright)?\.|Здесь об этом ничего не сказано\.|Прямо об этом здесь не сказано\.)$/u;
/** A rule that says nothing here says so has its reason: it was somebody else's illness, a goal and no savings. Its word stands, and where it
 * shows no line the nearest ones are shown under it. */
function withNearest(question: string, reply: Extract<Reply, { kind: 'unknown' }>, life: LeadLife, marks: Marks): Reply {
  const near = reply.rest.length ? [] : nearest(question, life, marks, 4);
  return near.length ? { ...reply, rest: near.map(({ entry }) => entry) } : reply;
}
const FOR_A_LINK = /(?<!\p{L})(?:links?|urls?|websites?|sites?|pages?|videos?|songs?|tracks?|articles?|reels?|sen[dt]|share[ds]?|ссылк\p{L}*|сайт\p{L}*|видео|песн\p{L}*|трек\p{L}*|стать\p{L}*|присыл\p{L}*|прислал\p{L}*|скинул\p{L}*|кинул\p{L}*|отправ\p{L}*)(?!\p{L})/u;
/** "How long have I had the boat". */
const HOW_LONG_HAD = /^how long (?:have|had) (?:i|we) (?:had|owned)(?!\p{L})|^(?:сколько|как давно|как долго|когда)(?!\p{L}).*(?<!\p{L})у (?:меня|нас)(?!\p{L})/u;
/** An answer that is one line as it stands, with its day before it. */
const TELLS_ONE = /^(?:I have no date ahead for it here\. |Впереди такой даты здесь нет\. )?(?:(?:On|In) (?:\p{Lu}\p{Ll}{2} )?[\d, ]{4,}.{0,60}(?:: |“)|(?:The only line of mine|The first I wrote|The last I wrote|Единственная запись|Первая запись|Последняя запись)|(?:\d{1,2} )?\p{Ll}+ \d{4}.{0,60}«)/u;
/** The last look at an answer, whichever rule found it: a message that is nothing but links says nothing, and a message that neither names the
 * one who is asked about nor is written by or to them is about somebody else. */
export function lastLook(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply {
  if (reply.kind === 'unknown' && !reply.settled && PLAIN_NOTHING.test(reply.why)) return withNearest(question, reply, life, marks);
  const mine = reply.kind === 'answer' && (fromOwn(reply) || reply.from === 'chats') && TELLS_ONE.test(reply.say) ? lineOf(reply, life) : undefined;
  const asked = mine && askedIn(question, life, marks);
  const isOut = (entry: Entry): boolean => !!asked && ((reply.kind === 'answer' && !reply.ruled && elsewhere(asked, entry)) || byAnother(asked, entry) || notDone(asked, entry) || byThem(asked, entry, life) || howTheyAre(asked, entry, life) || doneToThem(asked, entry) || iGaveIt(asked.q, partsAbout(asked.things, myWordsOf(asked.things, entry))) || (entry.kind !== 'chat' && (begunByAnother(question, entry.text, (first) => someoneCalled(first, life)) || (HOW_LONG_HAD.test(asked.q) && neverGot(entry.text)))));
  if (mine && asked && isOut(mine)) {
    // "My sister bought a boat" for when I did
    const russian = ru.isCyrillic(question);
    const near = nearest(question, life, marks, 25).filter(({ entry }) => !isOut(entry));
    return fitting(question, asked, near, life, marks, mine, russian, true) ?? { kind: 'unknown', why: russian ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: [...near.slice(0, 1).map(({ entry }) => entry), ...(unfit(question, asked, mine) ? [] : [mine]), ...near.slice(1, 3).map(({ entry }) => entry)], sure: true };
  }
  if (reply.kind !== 'answer' || reply.from !== 'chats' || isMade(reply)) return reply;
  const russian = ru.isCyrillic(question);
  const none = (lines: Entry[]): Reply => ({ kind: 'unknown', why: russian ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: lines.slice(0, 4), sure: true });
  const { q, others } = askedIn(question, life, marks);
  if (reply.say.includes('://') && !FOR_A_LINK.test(q)) {
    const quoted = [...reply.say.matchAll(/[“«]([^”»]*)(?:[”»]|$)/gu)].map(([, words]) => words.replace(/\S+:\/\/\S+/gu, ' '));
    if (quoted.length && quoted.every((words) => !/\p{L}{2}/u.test(words))) return none(reply.lines);
  }
  // what the two of us did is told to a friend, and names nobody
  if (/(?<!\p{L})(?:i|we|me|us|my|our|я|мы|мне|меня|мной|нас|нам|нами|мо[йяеию]\p{L}*|наш(?![её]?л)\p{L}*)(?!\p{L})/u.test(q)) return reply;
  const [who, more] = others;
  const its = who?.name && !more ? lineOf(reply, life) : undefined;
  const told = its ? toldOf(its) : null;
  if (!who || !its || !told || told.group) return reply;
  return told.by === who.name || told.to === who.name || namesThem(who, `${its.text} ${reply.say}`) ? reply : none([its, ...reply.lines.filter((line) => line !== its)]);
}
/** An answer as it was found, or what holds better. */
export function held(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply {
  // "ladder": a word to look for, and no question
  if (reply.kind !== 'answer' || plainly(question).split(' ').length < 2 || OF_ALL_OF_IT.test(plainly(question))) return reply;
  const russian = ru.isCyrillic(question);
  const asked = askedIn(question, life, marks);
  const { q, things } = asked;
  // "Nothing here from May 2022 says so", and a line from another year that has only a part of what was asked, or gives no reason
  const none = OTHER_TIME.exec(reply.say)?.[0];
  if (none && reply.otherTime) {
    const missing = unheard(question, { ...reply, say: reply.say.slice(none.length), lines: [] }, life, marks).filter(({ stem, number }) => !number && !OF_A_TIME.test(stem));
    // who, where and how much is asked of that time alone
    const [line] = reply.lines;
    // nor is a line that says it didn't happen told as something of another year
    const saying = line ? partsAbout(things, line.text) : [];
    const amissThen = line && (slips(asked, line) || (saying.length > 0 && saying.every((part) => /(?<!\p{L})(?:not|never|didn['’]t|wasn['’]t|не|ни)(?!\p{L})/iu.test(part))));
    if (amissThen || missing.length || /^(?:why|how(?! (?:was|were|did))|who|whom|whose|with whom|where|почему|зачем|отчего|кто|кого|кому|чей|чья|чь[иё]|с кем|где|куда|сколько)(?!\p{L})/u.test(q)) return { kind: 'unknown', why: none.trim(), rest: reply.lines.slice(0, 3), sure: true };
    return reply;
  }
  const wrong = (): Reply => {
    const near = nearest(question, life, marks, 8);
    const other = fitting(question, asked, near, life, marks, its ?? null, russian, true);
    if (other) return other;
    // my own line that was found first may still be the one, so it stays among the closest
    const mine = its && fromOwn(reply) && !unfit(question, asked, its) && !near.slice(0, 4).some(({ entry }) => entry === its) ? [its] : [];
    return { kind: 'unknown', why: russian ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: near.length ? [...near.slice(0, 1).map(({ entry }) => entry), ...mine, ...near.slice(1, 4).map(({ entry }) => entry)].slice(0, 4) : reply.lines.slice(0, 3), sure: true };
  };
  const day = reply.day ?? dayIn(reply.say);
  const its = FROM_LINES.has(reply.from) && (RAW.test(reply.say) || reply.otherTime) ? lineOf(reply, life) : undefined;
  // a card about somebody where more was asked than who they are
  if (CARD.test(reply.say) && !OF_WRITING.test(q) && (/^(?:where|how much|why|куда|почему)(?!\p{L})/u.test(q) || (things.some((thing) => !ASKING.has(thing.stem)) && unheard(question, reply, life, marks).length))) {
    // "who is Paul Sommer", whose chat is called Paul: only the last name isn't here, and the card is his
    const words = q.split(' ');
    const named = /^(?:who|кто)(?!\p{L})/u.test(q) && asked.others.some(({ to }) => to === words.length - 2 && things.length === 1 && stemsOf(words[to + 1])[0] === things[0].stem);
    return named ? fitting(question, asked, nearest(question, life, marks, 8), life, marks, null, russian, true) ?? reply : wrong();
  }
  // "who is my landlord now" told by the last one's chat, where a line of mine names the next
  if (CARD.test(reply.say) && things.length && /(?<!\p{L})(?:now|current\p{L}*|сейчас|щас|теперь)(?!\p{L})/u.test(q)) {
    const last = asked.others.length ? undefined : fitting(question, asked, nearest(question, life, marks, 8), life, marks, null, russian, true);
    if (last && fromOwn(last)) return last;
  }
  // only the day somebody died, where who was there or what was said was asked
  const event = OF_DEATH.test(reply.say) ? WHEN_IT_WAS.exec(q) : null;
  if (event || (OF_DEATH.test(reply.say) && ASKS_HOUR.test(q))) {
    const lines = day ? life.found.filter((entry) => entry.day === day && entry.kind === 'chat' && !asked.hidden(entry)) : [];
    const theirs = SAYS.test(q) ? lines.filter((entry) => { const told = toldOf(entry); return !!told?.words && asked.others.some(({ name, first }) => told.by === name || (!name && !!first && !!told.by?.startsWith(first))); }) : [];
    if (theirs.length) return { kind: 'answer', from: 'chats', say: phrase(theirs[0], russian), lines: theirs.slice(1, 4), rest: [], sure: true } as Answered;
    if (lines.length) return { kind: 'unknown', why: russian ? 'Прямо об этом здесь не сказано. Вот сообщения того дня.' : 'Nothing here says so outright. These are the messages of that day.', rest: lines.slice(0, 4), sure: true };
  }
  // «сколько лет было сестре на свадьбе» told by her age, and nothing of the wedding
  if (!its && (reply.from === 'mine' || reply.from === 'counted') && AN_AGE.test(reply.say) && unheard(question, reply, life, marks).some(({ stem, groups }) => groups.length > 0 && !OF_AGES.has(stem))) return wrong();
  if (HOW_NOW.test(reply.say) && asked.others.length) {
    // what came back when I asked how they are says more than the last line with their name
    const [who] = asked.others;
    const since = its?.day ?? day ?? '';
    for (let i = life.found.length - 1; i >= 0; i--) {
      const entry = life.found[i];
      if (entry.kind !== 'chat' || entry.day > life.today) continue;
      if (monthsBefore(entry.day, since) > 3) break;
      const told = toldOf(entry);
      if (!told?.mine || !HOW_IS.test(told.mine) || !namesThem(who, told.mine)) continue;
      const next = answerTo(entry, life, asked.hidden);
      const at = reply.say.search(russian ? /Самое новое/u : /The newest I have/u);
      if (next && at > 0) return { ...reply, say: `${reply.say.slice(0, at)}${russian ? 'Самое новое об этом' : 'The newest I have about that'}: ${withNext(entry, next, russian)}`, lines: [next.entry, ...reply.lines].slice(0, 3) };
      break;
    }
    return reply;
  }
  // "where did I spend my anniversary" told by the town I slept in, where a note of mine names the lake
  if (!its && reply.from === 'data' && day && things.length > 0 && ASKS_WHERE.test(q)) {
    const one = fits(question, asked, nearest(question, life, marks, 8).filter(({ entry }) => OWN.has(entry.kind) && entry.day.length === 10 && Math.abs(Date.parse(entry.day) - Date.parse(day)) < 4 * 864e5), life, marks, null, russian, true);
    if (one?.whole && A_NAMED_PLACE.test(one.said.say)) return one.said;
  }
  // what was counted and is sure stays, unless it is of something else altogether
  if (isMade(reply)) return !its && ofElse(asked, reply) ? wrong() : reply;
  if (reply.sure && reply.from === 'calendar') {
    const got = ASKS_GOT.test(q) && !HAS_GOT.test(reply.say) ? fits(question, asked, nearest(question, life, marks, 8), life, marks, null, russian, true) : null;
    return got?.whole ? got.said : reply;
  }
  // "how was Oslo" told by where I was and for how long, where a line of mine says what I thought of it
  if (!its && reply.from === 'trips' && HOW_WAS.test(q) && !A_VERDICT.test(reply.say)) {
    const opinion = nearest(question, life, marks, 8).filter(({ entry }) => entry.kind !== 'trip' && A_VERDICT.test(entry.text));
    const one = opinion.length ? fits(question, asked, opinion, life, marks, null, russian, true) : null;
    if (one?.whole) return one.said;
  }
  if (!its) {
    if (amiss(asked, reply, question, life, marks)) return wrong();
    // "what did I sell at the market stall" told by when I left it, where a line of mine has all of it
    if (things.length > 1 && reply.from !== 'counted' && !CARD.test(reply.say)) {
      const said = stemsOf(reply.say);
      const one = things.some((thing) => !isIn(thing, reply.say, said)) ? fits(question, asked, nearest(question, life, marks, 8), life, marks, null, russian, true) : null;
      if (one?.whole && one.sure >= SURE + (reply.from === 'data' ? 0.5 : 1)) return one.said;
    }
    return reply;
  }
  // "did I go to a party on March 14" told by the line of that very day, "where did I work in 2021" by the job I had then
  if (its.day === oneDay(question, life.today) && (reply.sure || fromOwn(reply)) && (MY_WORDS_THEN.test(q) || /^(?:did|was|were) /u.test(q))) return reply;
  if (reply.sure && /^(?:where did i work|где я работал\p{L}?)(?!\p{L})/u.test(q)) return reply;
  // "last week at the studio. I want to lead projects of my own": that is why I left it
  if (LEFT_WORK.test(q) && ASKS_WHY.test(q) && fromOwn(reply) && /(?<!\p{L})(?:i want(?:ed)? to|lets me|хочу|хотел\p{L}?)(?!\p{L})/iu.test(its.text)) return { ...reply, sure: true };
  // "when did I want to sell the bike" and "want to sell the bike"
  if (fromOwn(reply) && /(?<!\p{L})(?:want(?:ed)?|хотел\p{L}?)(?!\p{L})/u.test(q) && /(?<!\p{L})(?:want(?:ed)?|хо(?:чу|тел\p{L}?))(?!\p{L})/iu.test(its.text) && !unheard(question, reply, life, marks).length) return reply;
  const slip = slips(asked, its, / (?:answered|wrote): “[^”]+”$|(?:Ответ|Потом)[^«]*«[^»]+»$/u.test(reply.say) && toldOf(its)?.mine && !toldOf(its)?.words ? reply.say : '');
  if (slip === 'asks' || slip === 'not theirs') {
    const next = answerTo(its, life, asked.hidden);
    if (next && !slips(asked, its, next.words)) return { ...reply, say: withNext(its, next, russian), lines: reply.lines.filter((line) => line !== next.entry), sure: true };
  }
  // "i cant find my keys", and it was found in the next message
  const found = slip === 'not yet' ? saidAfter(asked, slip, its, life) : null;
  if (found) return { ...reply, say: withNext(its, found, russian), lines: reply.lines.filter((line) => line !== found.entry), sure: true };
  if (slip || (RAW.test(reply.say) && elsewhere(asked, its))) return wrong();
  // who was there: "the whole family came", and the calendar only has the day
  if (reply.sure && ASKS_WHO.test(q) && A_COMPANY.test(its.text)) return reply;
  if (crowded(asked, reply.say).length) return wrong();
  // a line in my other language is told by its meaning, a time by what is written from it, and leaving a job by its last week
  const other = ru.isCyrillic(q) !== ru.isCyrillic(reply.say.replace(/^[^«“:]*[«“:]/u, '')) || LEFT_WORK.test(q) || OF_WRITING.test(q);
  // a line that some rule found by one of the words, where others stand nearer to the question, or it says too little of it
  const near = things.length && (!reply.sure || reply.say === phrase(its, russian)) ? nearest(question, life, marks, 25) : [];
  let holdsWell = false;
  if (near.length) {
    const told = weigh(question, asked, near, nearOf(asked, near, its), life, marks, true);
    const at = near.findIndex(({ entry, talk, again }) => entry === its || talk.includes(its) || again.includes(its));
    const behind = near[0].score - (at < 0 ? 0 : near[at].score);
    const nearer = at === 0 ? null : fits(question, asked, near, life, marks, its, russian, true);
    if (reply.sure) {
      if (nearer?.whole && nearer.sure > 1 && behind > 0.6) return nearer.said;
      if (told.no === null && told.sure < 0.8 && ASKS_THE_FIRST.test(q) && !partsAbout(things, its.text).some((part) => SAYS_FIRST.test(part))) return wrong();
      if (told.no === 'time' || (told.kind === -1 && (HOW_MUCH.test(q) || ASKS_SPAN.test(q) || OF_MONEY.test(q) || ASKS_VALUE.test(q)))) return wrong();
    } else {
      // the day in my calendar is the day it was, and a line before it only speaks of it
      const planned = reply.from === 'calendar' && ASKS_WHEN.test(q) && !told.no && told.sure >= SURE;
      if (nearer && !planned && (told.no || nearer.sure - told.sure > 0.3 || (nearer.sure >= told.sure && behind > 0.6))) return nearer.said;
      // a post in my other language isn't among the nearest ones, though it may say every word that was asked
      const inOther = other && at < 0 && OF_WHAT.test(q) && fromOwn(reply) && !unheard(question, reply, life, marks, its.text).length;
      if (at !== 0 && !inOther && (at < 0 || behind > 2.5)) return wrong();
      // "how much was the canoe" and no sum, "what is it called" and no name
      if (told.kind <= -1) return wrong();
      if ((!other || told.kind < 0) && (told.no === 'missing' ? told.share < 0.55 || told.kind < byChance(life) / 3 : !!told.no || told.sure < byChance(life) * 0.74)) return wrong();
      holdsWell = !told.no && told.whole && told.sure >= SURE + byChance(life) * 0.3;
    }
  }
  if (reply.sure) return reply;
  if (!other && !holdsWell && unheard(question, reply, life, marks, its.text).some(({ stem }) => !OF_THEN.has(stem) && (!OF_A_TIME.test(stem) || (asked.others.length > 0 && things.length === 1)))) return wrong();
  if (!things.length && !asked.others.length && !OF_A_TIME.test(q) && !q.split(' ').some((word) => DOING.has(word) || /^(?:recently|lately|недавно|последнее)$/u.test(word))) return wrong();
  // «последнее давление», "who is pregnant": as it is now, where a newer line has as much of it
  if (NOW.test(q)) {
    const near = nearest(question, life, marks, 12);
    const [first] = near;
    const newer = first && near.filter(({ entry, score }) => entry.day > its.day && score >= first.score * 0.8).sort((a, b) => (a.entry.day < b.entry.day ? 1 : -1)).map(({ entry }) => entry);
    if (newer?.length) { const one = fitting(question, asked, near.filter(({ entry }) => newer.includes(entry)).sort((a, b) => (a.entry.day < b.entry.day ? 1 : -1)), life, marks, its, russian, true); if (one) return one; }
  }
  return reply;
}

/** The words of a long text that answer: where most of what is asked stands together, and near it the sum, the place or the reason that is
 * asked for. It begins with a sentence, and says a little more than the words that were found: the answer is often just after them.
 * `late`: it begins with the sentence that has them, not as far before it as there is room for. */
function pieceOf(asked: Asked, text: string, most: number, weights: number[], head = '', late = false): string {
  // "Moving day: ...": the title says what it is about, and after it comes the part that answers
  if (head && text.startsWith(head) && head.split(/\s+/u).length < 15) {
    const its = stemsOf(head);
    const rest = text.slice(head.length).replace(/^[:.]? */u, '');
    return `${head}: ${pieceOf(asked, rest, Math.max(16, most - head.split(/\s+/u).length), weights.map((one, i) => (isIn(asked.things[i], head, its) ? one * 0.2 : one)), '', late)}`;
  }
  const words = text.trim().split(/\s+/u);
  if (words.length <= most + (most > 20 ? 4 : 0)) return text.trim();
  const { q, things } = asked;
  const has = words.map((word) => { const stems = stemsOf(word); return things.map((thing) => (isIn(thing, word, stems) ? 1 : 0)); });
  // where a sentence, or a line of a list, begins
  const begins = words.map((word, i) => i === 0 || /[.!?…:;)]$/u.test(words[i - 1]) || /^[–•-]$/u.test(word));
  const fit = ASKS_SUM.test(q) ? (/https?:/u.test(text) ? OF_CURRENCY : A_SUM) : ASKS_HOUR.test(q) ? AN_HOUR : HOW_MUCH.test(q) || ASKS_VALUE.test(q) ? A_NUMBER : ASKS_WHY.test(q) ? A_REASON : ASKS_WHERE.test(q) ? A_PLACE : HOW_WAS.test(q) || opinionOf(q) ? A_VERDICT : ASKS_WHO.test(q) ? /(?<=\p{Ll},? )\p{Lu}\p{Ll}+/u : null;
  const scale = Math.max(1, ...weights);
  let best = { from: 0, value: -1 };
  for (let from = 0; from < words.length; from++) {
    if (!begins[from] && !(has[from].some(Boolean) && !begins.slice(Math.max(0, from - most + 8), from).some(Boolean))) continue;
    const until = Math.min(words.length, from + most);
    let value = 0;
    things.forEach((thing, i) => {
      let first = -1;
      for (let n = from; n < until; n++) if (has[n][i]) { first = n; break; }
      // the word has room after it for what is said of it
      if (first >= 0) value += (weights[i] / scale) * (ASKING.has(thing.stem) ? 0.6 : 1) * (first < until - 3 || until === words.length ? 1 : 0.6);
    });
    if (value && fit?.test(words.slice(from, until).join(' '))) value += 0.5;
    if (value > best.value + (late && begins[from] ? -0.01 : 0.01)) best = { from, value };
  }
  if (best.value <= 0) return clip(text, most);
  let until = Math.min(words.length, best.from + most);
  // to the end of the sentence, when that is near
  for (let n = until; n <= Math.min(words.length, until + 6); n++) if (n === words.length || /[.!?…)]$/u.test(words[n - 1])) { until = n; break; }
  // the price stands far from what was bought, after a link and the title that came with it
  const far = fit && ASKS_SUM.test(q) && !fit.test(words.slice(best.from, until).join(' ')) ? words.findIndex((_, i) => i >= until && fit.test(words.slice(i, i + 2).join(' '))) : -1;
  return `${best.from > 0 ? '…' : ''}${words.slice(best.from, until).join(' ')}${until < words.length ? '…' : ''}${far < 0 ? '' : ` ${words.slice(Math.max(until, far - 3), far + 3).join(' ')}${far + 3 < words.length ? '…' : ''}`}`;
}
/** The one sentence that answers, where the part that would be told goes on about something else: when it was, where, how much. "What", "who" and
 * "why" may be told by the sentence after it: only a day of a diary, which goes from one matter to the next, is cut to those two. */
function shorter(asked: Asked, its: Entry, text: string, piece: string): string | null {
  const { q } = asked;
  if (piece.split(/\s+/u).length < 20 || HOW_WAS.test(q) || opinionOf(q)) return null;
  const fit = ASKS_SUM.test(q) ? A_SUM : ASKS_HOUR.test(q) ? AN_HOUR : HOW_MUCH.test(q) || ASKS_VALUE.test(q) ? A_NUMBER : ASKS_WHERE.test(q) ? A_PLACE : ASKS_WHEN.test(q) ? /\p{L}/u : null;
  if (!fit && (its.kind !== 'diary' || ASKS_WHY.test(q))) return null;
  const head = its.kind === 'chat' ? '' : headOf(text);
  const own = head ? text.slice(text.indexOf(head) + head.length).replace(/^[:.]? */u, '') : text;
  const one = sentenceWith(asksOf(asked), own, (part) => piece.includes(part) && (!fit || fit.test(part)), head, !fit);
  if (!one || one.split(/\s+/u).length < 5 || one.length >= piece.length) return null;
  return `${head && piece.startsWith(head) ? `${head}: ` : ''}${own.trim().startsWith(one) ? '' : '…'}${one}${own.trim().endsWith(one) ? '' : '…'}`;
}
const A_PRESENT = /(?<!\p{L})(?:g[ia]ven?|gifts?|presents?|bought|brought|got|подар\p{L}+|дар\p{L}+|купил\p{L}*|прив[её]з\p{L}*)(?!\p{L})/iu;
/** The other ways the rules say that they found nothing. */
const NOTHING_OF_IT = /^(?:Nothing (?:here (?:from .{3,30} )?says (?:what|who|where|which|why)|(?:I|\p{Lu}.*) wrote to .+ says that)|О таком подарке здесь ничего нет|О подарке .+ здесь ничего не написано|Здесь не сказано, кто мо|Когда это было, здесь не сказано|Пока не записано, кто |I haven't said who )/u;
/** How many words of a line are quoted: of a message with its answer, of one alone, and of a note or a post. Any fewer, and the answer is
 * cut off: "the tree star is in the garage rafters in the…". */
const QUOTE = { both: 26, one: 40, own: 45 };
/** A long message is cut to its first words. The part of it that has what was asked is told instead. */
export function shownWhere(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply {
  // "Nothing here says what I read in May", where the nearest line does say it
  if (reply.kind === 'unknown' && !reply.settled && NOTHING_OF_IT.test(reply.why)) { const said = orNearest(question, reply, life, marks); return said.kind === 'answer' && (!/says who |не сказано, кто/u.test(reply.why) || !/(?<!\p{L})(?:will|придет|придёт|придут|будет)(?!\p{L})/u.test(question.toLowerCase()) && someoneIn(said.say.replace(/^[^:]+: /u, ''), question, life, marks)) && (!/(?<!\p{L})(?:gave|got)(?!\p{L})|подар/u.test(reply.why) || A_PRESENT.test(said.say)) ? shownWhere(question, said, life, marks) : reply; }
  if (reply.kind !== 'answer' || !reply.say.includes('…')) return reply;
  const its = lineOf(reply, life);
  if (!its) return reply;
  const asked = askedIn(question, life, marks);
  if (!asked.things.length) return reply;
  const weights = weightsOf(asked.things, life.found);
  const told = toldOf(its);
  let say = reply.say;
  for (const [text, cuts, most] of told ? [[told.words, [10, 18], told.mine ? QUOTE.both : QUOTE.one], [told.mine, [10, 18], told.words ? QUOTE.both : QUOTE.one]] as const : [[its.text, [18, 10], QUOTE.own]] as const) {
    const short = cuts.map((n) => clip(text, n)).find((one) => one.endsWith('…') && one !== text.trim() && say.includes(one));
    if (short) say = say.replace(short, () => { const piece = pieceOf(asked, text, most, weights, told ? '' : headOf(text)); return shorter(asked, its, text, piece) ?? piece; });
  }
  // another part of the line may have what isn't brought up unasked
  return say === reply.say || (quotesAside(question, { ...reply, say }, life) && !quotesAside(question, reply, life)) ? reply : { ...reply, say };
}

/** How many words of a near line are shown: what four short rows on a phone hold. */
const NEAR_WORDS = { both: 13, one: 26 };
/** The closest lines as the page shows them: of a long one the part that has what was asked, for it shows four rows of each. */
export function nearParts(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply {
  if (reply.kind !== 'unknown' || !reply.rest.length) return reply;
  const asked = askedIn(question, life, marks);
  if (!asked.things.length) return reply;
  const weights = weightsOf(asked.things, life.found);
  // health, drugs, sex and debts aren't shown under a question that has nothing of them, unless the line has half of what is asked, more than one thing, and together
  const matter = asked.things.filter(({ stem }) => !ASKING.has(stem) && !LIGHT.has(stem));
  const fit = reply.rest.filter((entry) => { if (!bringsUp(question, entry.text)) return true; const stems = stemsOf(entry.text); const asks = matter.length + asked.others.length; const has = matter.filter((thing) => isIn(thing, entry.text, stems)).length + asked.others.filter((who) => namesThem(who, entry.text)).length; return (has === asks || (has > 1 && has * 2 >= asks)) && !elsewhere(asked, entry); });
  const rest = fit.map((entry, i) => {
    const told = toldOf(entry);
    if (i > 7 || entry.moods || entry.text.split(/\s+/u).length <= NEAR_WORDS.one + 4) return entry;
    let { text } = entry;
    for (const words of told ? [told.words, told.mine] : [text]) if (words) text = text.replace(words, () => pieceOf(asked, words, told?.words && told.mine ? NEAR_WORDS.both : NEAR_WORDS.one, weights, told ? '' : headOf(words), true));
    // the part has to have whom the question names (theirlines.ts)
    text = partWith(question, entry.text, text, NEAR_WORDS.one, life, marks) ?? text;
    if (text === entry.text) return entry;
    const part = { ...entry, text };
    WHOLE.set(part, entry);
    return part;
  });
  return { ...reply, rest };
}
const WHOLE = new WeakMap<Entry, Entry>();
/** The line of my life that a shown part is of; any other line is itself. */
export const wholeOf = (line: Entry): Entry => WHOLE.get(line) ?? line;

/** When nothing says so: the nearest line that does say it, or the lines nearest to it. `instead`: a line was found and left out again. */
export function orNearest(question: string, reply: Extract<Reply, { kind: 'unknown' }>, life: LeadLife, marks: Marks, instead = false): Reply {
  if (reply.settled) return reply;
  const russian = ru.isCyrillic(question);
  const near = nearest(question, life, marks, 8);
  if (!near.length) {
    // nothing has a word of what was asked for: a line with only "put" in it isn't close
    const { things, others } = askedIn(question, life, marks);
    const matter = things.filter(({ stem }) => !ASKING.has(stem));
    if (!matter.length || others.length) return reply;
    const rest = reply.rest.filter(({ text }) => { const stems = stemsOf(text); return matter.some((thing) => isIn(thing, text, stems)); });
    return rest.length === reply.rest.length ? reply : { ...reply, rest };
  }
  const asked = askedIn(question, life, marks);
  // a line about somebody that was left out once isn't replaced by another that only has their name
  const said = instead && asked.others.length ? null : fitting(question, asked, near, life, marks, null, russian, instead);
  if (said) return said;
  const [first, ...more] = near.map(({ entry }) => entry);
  return { ...reply, rest: [...new Set([first, ...reply.rest.slice(0, 1), ...more])].slice(0, 4) };
}

/** A line somebody else chose (choose.ts), quoted with what was said next when it only asks; null when it says something else than asked. */
export function holdsLine(question: string, entry: Entry, near: Entry[], life: LeadLife, marks: Marks, russian: boolean): Answered | null {
  const asked = askedIn(question, life, marks);
  const { slip, next } = heldWith(asked, entry, life);
  if (slip || ofAnotherTime(question, entry, life.today)) return null;
  const said = { kind: 'answer', from: fromOf(entry), say: next ? withNext(entry, next, russian) : phrase(entry, russian), lines: near.filter((one) => one !== entry && one !== next?.entry).slice(0, 3), rest: [], sure: true, chosen: true } as Answered;
  return quotesAside(question, said, life) ? null : said;
}
