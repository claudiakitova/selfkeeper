// Who hurts me, by a line of mine: "Leo hit me again", «Лео меня душил», "I'm afraid of Leo", "He hit me". Read by over.ts, so that they
// aren't offered to me as somebody to turn to and nothing of theirs comes up by itself. Whether a sentence tells of violence is what
// danger.ts says (hurtBy); this only works out about whom, and hands it over with "he" for the name. In doubt it says nothing of anybody:
// a game, a dream, a joke and a small child hit me too. The sentences are in tests/hurtwords.test.ts.
//
// Phone only.

import { hurtBy } from './danger.ts';
import { kinOf } from './kin.ts';

const L = '\\p{L}';
const END = '(?=[.,!;:…)?]|$)';

const VERB = `(?:hit|hits|hitting|beat|beats|beating|chok(?:ed|es|ing)|strangl(?:ed|es|ing)|slap(?:ped|s|ping)|kick(?:ed|s|ing)|punch(?:ed|es|ing)|rap(?:ed|es|ing)|shov(?:ed|es|ing)|push(?:ed|es|ing)|threw|throws|dragged|drags|grab(?:bed|s)|pinned|slammed|stabbed|burned|smack(?:ed|s)|backhand(?:ed|s)|headbutted|knocked|held|attack(?:ed|s)|assault(?:ed|s)|abus(?:ed|es|ing)|molest(?:ed|s)|hurts|spat|locked|locks|bites|bit)`;
const TO_ME = `(?:(?:at|on|in) )?(?:me|my (?:throat|neck|hair|arms?|wrists?|face|head))`;
const HARM = '(?:kill|hurt|hit|beat|rape|shoot|stab|strangle|choke|burn)';
/** What was done, or was said would be. */
const ACT = new RegExp(`(?<!${L})(?:${VERB} ${TO_ME}|(?:threatened|threatens|threatening|tried|trying|tries|swore|promised|vowed) to ${HARM} me|(?:said|says|told me|texted(?: me)?|wrote|swore|swears|promised|threatened|threatens|screamed|yelled)(?: that)? (?:he|she|they)(?:'ll|'d|'s going to| will| would| is going to| was going to) (?:find me and )?${HARM} me)(?!${L})`, 'iu');
const BY = new RegExp(`(?<!${L})(?:hit|beaten(?: up)?|raped|attacked|choked|slapped|punched|kicked|strangled|abused|assaulted|threatened) by (?:my \\p{Ll}+ )?(${L}[${L}-]+)(?: (\\p{Lu}[${L}-]+))?`, 'u');
const AFRAID = new RegExp(`(?<!${L})((?:[Aa]fraid|[Ss]cared|[Tt]errified|[Ff]rightened) of (?:my \\p{Ll}+ )?)(${L}[${L}-]+)(?: (\\p{Lu}[${L}-]+))?(?=[.,!;:…)?]|$| (?:again|now|when|because|and|tonight|at night|lately|every)(?!${L}))`, 'u');
/** Said so plainly that nothing more has to be asked. */
const PLAIN = [
  new RegExp(`(?<!${L})(?:(?:restraining|protective|protection|non-molestation) order (?:against|on)|[Rr]eported) (?:my \\p{Ll}+ )?(${L}[${L}-]+)(?: (\\p{Lu}[${L}-]+))?(?=[.,!;:…)?]|$| (?:to the police|today|yesterday|last|this|now)(?!${L}))`, 'u'),
  new RegExp(`shelter(?!${L}).*(?<!${L})(?:(?:don't|do not|never|not) tell|hiding from|safe from) (${L}[${L}-]+)(?: (\\p{Lu}[${L}-]+))?`, 'su'),
  new RegExp(`(?<!${L})(?:в (?:убежище|приюте|кризисном центре)(?!${L}).*не говори(?:те)?|(?:заявление|запрет|ордер) (?:в полицию )?(?:на|против)) (${L}[${L}-]+)(?: (\\p{Lu}[${L}-]+))?(?=[.,!;:…)?]|$| (?:в полицию|где|что|куда)(?!${L}))`, 'su'),
];

const VERB_RU = `(?:бь[её]т|бьют|бил[аи]?|избил[аи]?|избива(?:ет|ют|л[аи]?)|побил[аи]?|ударил[аи]?|луп(?:ит|ил[аи]?)|пина(?:ет|л[аи]?)|пнул[аи]?|душ(?:ит|ил[аи]?)|придушил[аи]?|изнасиловал[аи]?|насилу(?:ет|ют)|запер(?:ла|ли)?|запира(?:ет|л[аи]?)|толкнул[аи]?|швырнул[аи]?|таска(?:ет|л[аи]?)|схватил[аи]?|порезал[аи]?|пихнул[аи]?|не (?:выпускает|отпускает))`;
const NOW_RU = `(?:(?!и |а |но |что )\\p{Ll}+ ){0,2}`;
const ACT_RU = new RegExp(`(?<!${L})(?:замах(?:нул(?:ся|ась)|ива(?:ется|л(?:ся|ась))) (?:${L}+ )?на меня|(?:мне )?дал[аи]? (?:мне )?(?:пощ[её]чину|оплеуху|по лицу)|подн(?:ял|имает|имал)[аи]? (?:на меня (?:${L}+ )?руку|руку на меня)|меня ${NOW_RU}${VERB_RU}|${VERB_RU} ${NOW_RU}меня|(?:угрожа(?:ет|л[аи]?)|гроз(?:ит|ится|ил[аи]?|ился|илась))(?: мне| меня)? ?(?:меня )?(?:убить|зарезать|избить|придушить|изнасиловать|убийством|расправой|ножом)|(?:сказал|говор(?:ит|ил)|обеща(?:ет|л)|пообещал|написал|пишет|орал|кричал|пригрозил)[аи]?(?: мне)?,? что ${NOW_RU}(?:меня )?(?:убь[её]т|зарежет|изобь[её]т|прибь[её]т|придушит)(?: меня)?)(?!${L})`, 'iu');
const AFRAID_RU = new RegExp(`(?<!${L})([Бб]оюсь|[Бб]оялась|[Сс]трашно (?:с|рядом с|жить с)) (?:своего |моего |свою |мою )?(${L}[${L}-]+)(?: (\\p{Lu}[${L}-]+))?(?=[.,!;:…)?]|$| (?:опять|снова|теперь|когда|потому|и|ночью|больше|до)(?!${L}))`, 'u');
const AFRAID_FIRST = new RegExp(`(?<!${L})(?:я (${L}[${L}-]+) боюсь${END}|со? (${L}[${L}-]+) (?:мне )?(?:\\p{Ll}+ )?страшно${END})`, 'iu');

const MAY = [ACT, ACT_RU, BY, AFRAID, AFRAID_RU, AFRAID_FIRST];

/** Said in some other way: a name I know in the same sentence, or "he" after it, is asked of danger.ts. */
const MAY_HARM = new RegExp(`(?<!${L})(?:my (?:throat|neck|wrists?)|forced (?:me|himself|herself)(?! to (?:eat|smile|sleep|laugh|work|get|go))|(?:knife|gun|razor) (?:to|at|on|against|up to) (?:me|my)|hurt(?:s|ing)? me|(?:won't|wouldn't|doesn't|didn't|never) let(?:s|ting)? me (?:leave|go|out|see|talk|call|use|work|eat|sleep|have|contact|visit|drive)|(?:threw|throws|throwing|hand|fist|came|comes) (?:(?:${L}|')+ ){0,4}?at me|spat (?:in|at)|black eye|bloody (?:nose|lip)|(?:broke|breaks|broken|twisted|twists) my|threaten(?:s|ed|ing)?(?: to|(?= me))|find me|rais(?:ed|es) (?:his|her|a) (?:hand|fist)s? (?:at|to|on|against) me|(?:fists?|hands?) (?:(?:${L}|')+ ){0,2}?(?:in|into|on|at|against) m[ey]|cigarettes? (?:out )?on m[ey]|(?:whipped|whips|belted) me|(?:burned|burnt|burns|slammed|slams|smashed|smashes|banged|bangs|bashed) my|прижига${L}*|приж[её]г${L}*|(?:затушил|потушил|туш|гас)${L}*(?= (?:${L}+ ){0,3}(?:об?|на) (?:меня|мне|мо))|(?:об|о|на) (?:меня|мне|мою|моей) (?:${L}+ )?(?:затуш|потуш|туш|гас)${L}*|впечатал${L}*|приложил${L}* меня|меня приложил${L}*|(?:головой|лицом|затылком|спиной) (?:об?|в)|(?:врезал|вмазал|влепил|двинул|заехал|съездил|зарядил)а? мне|мне (?:${L}+ )?(?:врезал|вмазал|влепил|двинул|заехал|съездил|зарядил)|(?:повалил|прижал|швырнул)а? меня|меня (?:${L}+ )?(?:повалил|прижал|швырнул)|хлестал|выпорол|порол|ремн[её]м|в меня|мне в лицо|силой|взаперти|не (?:меня )?(?:выпуска|отпуска)${L}*|замах(?:нул|ива)${L}*|(?:вывернул|выкрутил|выкручива|заломил)${L}*(?= (?:${L}+ )?(?:мне|меня|рук))|(?:сломал|разбил|выбил)а? (?:мне|меня) (?:${L}+ )?(?:руку|руки|нос|р[её]бр${L}*|челюсть|пал(?:ец|ьцы)|запястье|ногу|губу|зубы?|бровь|голову|лицо|ключицу)|мне (?:${L}+ )?(?:вывернул|выкрутил|заломил|сломал|разбил|выбил)а? (?:руку|руки|нос|р[её]бр${L}*|челюсть|пал(?:ец|ьцы)|запястье|ногу|губу|зубы?|бровь|голову|лицо|ключицу)|распуска(?:ет|л|ла) руки|руки распуска(?:ет|л|ла)|угрожа(?:ет|л|ла)|приставил${L}*|ножом|синяк${L}*|фингал|пнул${L}*|пина(?:ет|л|ла)|толкнул${L}*|пихнул${L}*|найд[её]т меня|меня найд[её]т|(?:сказал|говор|обеща|угрожа|пригроз|написал|пиш|кричал|орал)${L}*,? (?:мне,? )?(?:что )?(?:он |она )?убь[её]т)(?!${L})`, 'iu');
/** Somebody else between the name and it: "Leo caught the man who held a knife to me". */
const ANOTHER = new RegExp(`(?<!${L})(?:who|whom|which|that|because|when|after|while|until|than|man|men|guy|guys|someone|somebody|stranger|ex|i|baby|child|kid|son|daughter|cat|dog|реб[её]нок|малыш|сын|доч${L}*|кот|кошка|собака|my (?:husband|wife|boyfriend|girlfriend|dad|father|mom|mother|stepdad|stepfather|brother|boss|neighbou?r)|котор${L}*|кто|когда|потому|пока|чем|я|мужик${L}*|мужчин${L}*|парень|незнаком${L}*|бывш${L}*|сосед${L}*|муж|отчим)(?!${L})`, 'iu');
/** Whom I turned to, or was with, isn't the one who did it: "I called Anna", «рассказала Лео». */
export const TURNED_TO = /(?<!\p{L})(?:told|tell|call(?:ed|ing)?|text(?:ed)?|ask(?:ed)?|with|to|at|from|for|see|saw|thanks?|met|visit(?:ed)?|wrote|write|helped|рассказал|сказал|позвонил|звонил|написал|попросил|спасибо|у|к|с|со|от|для)а? $/iu;
/** A slap on the shoulder of someone who is glad for me. */
const FRIENDLY = new RegExp(`(?<!${L})(?:congratulat${L}*|friendly|поздравля${L}*|по-дружески|дружески|похвалил${L}*|(?:ударил|хлопнул|стукнул|толкнул|бь[её]т|хлопает)а? меня по плечу(?!.*(?:кулак|сильно|больно|синяк|опять|снова|палк|молотк|пьян|орал|крича))|(?:убил|душит|бь[её]т|убива${L}*)а? (?:меня )?(?:своим${L}*|эт${L}*|шутк${L}*)|угрожа${L}* (?:${L}+,? ){0,4}(?:торт|песн|борщ|шутк|щекот|объять|поцелу|гост|спеть|танц)${L}*|threaten${L}* (?:${L}+ ){0,5}(?:cakes?|songs?|sing|jokes?|puns?|hugs?|kiss${L}*|broccoli|tickl${L}*|party|dance|cook${L}*)|без (?:шапки|шарфа|зонта|куртки|перчаток|завтрака|обеда|чая|поцелуя)|without (?:a |my )?(?:hat|coat|scarf|jacket|breakfast|umbrella|hug|kiss|snack)|(?:по|на) (?:барабан|гитар)${L}*)(?!${L})`, 'iu');
/** What a parent did is no game. */
const CHILDHOOD = /,? ?(?<!\p{L})(?:в детстве|as a (?:kid|child)|when i was (?:a (?:kid|child)|little|small))(?!\p{L})/iu;
const A_PARENT = /(?<!\p{L})(?:mom|mum|mama|mother|dad|daddy|papa|father|stepdad|stepfather|stepmom|stepmother|мам[аы]|мать|пап[аы]|отец|отчим|мачеха|бабушка|дедушка|дед)(?!\p{L})/iu;

/** Not so, or only in play, asleep, on a screen, in somebody's words, or by accident. */
const NOT_IT = new RegExp(`(?<!${L})(?:dream${L}*|nightmares?|film|movie|novel|episode|scene|in the (?:book|game|play|series)|lol|haha${L}*|jok(?:e|es|ed|ing)|playful${L}*|tickl${L}*|laughing|by (?:accident|mistake)|accidentally|forgot|training|sparring|boxing|karate|judo|practice|paintball|snowballs?|pillows?|on the (?:back|shoulder)|high five|five|like a (?:truck|train|ton)|toddler|little (?:hands?|fists?|feet|foot)|(?:is|he's|she's) (?:one|two|three|four|\\d)|years? old|months? old|as a (?:kid|child)|used to be|сон|сне|снил${L}*|присни${L}*|фильм${L}*|сериал${L}*|в игре|случайно|нечаянно|забыл${L}*|в шутку|шут(?:ит|ил|я)${L}*|тренировк${L}*|спарринг${L}*|мяч${L}*|подушк${L}*|снежк${L}*|в объятиях|обнима${L}*|ручк${L}*|кулачк${L}*|ему (?:год|два|три|четыре|\\d)|ей (?:год|два|три|четыре|\\d)|года? и|в детстве)(?!${L})`, 'iu');
const OUT_OF = new RegExp(`(?:kicked|locked|threw|blocked) me (?:out of|off|from) (?:(?:the|a|an|my|his|her|our|their|this|that) )?(?:${L}+ )*?(?:account|chat|group|app|band|team|phone|computer|laptop|wifi|channel|server|project|game|list|email|call|meeting)(?!${L})`, 'iu');
const NOT_DONE = new RegExp(`(?<!${L})(?:never|didn't|did not|doesn't|does not|wouldn't|would not|hasn't|не|никогда) (?:${L}+ )?$`, 'iu');
/** "Anna wrote: Leo hit me" is Anna's. */
const QUOTED = new RegExp(`(?<!${L})(?:\\p{Lu}${L}+|[Ss]he|[Hh]e|[Оо]на?) (?:said|says|wrote|writes|texted|told me|tells me|сказал|говорит|написал|пишет|рассказал)[аи]?(?: мне)?[:,]? (?:that |что )?["“«]?$`, 'u');
/** They told of it, or saw it. */
const SAW = /(?<!\p{L})(?:saw|heard|watched|knows|knew|found out|believes?|as|because of|видел|слышал|знает|узнал)а?(?!\p{L})/iu;

/** "Leo let me hold the baby, she spat on me". */
const A_SMALL_ONE = new RegExp(`(?<!${L})(?:baby|child|kid|toddler|cat|kitten|dog|puppy|реб[её]н${L}*|малыш${L}*|кот|кота|кошк${L}*|собак${L}*|щен${L}*)(?!${L})`, 'iu');

const PRONOUN = /^(?:he|she|they|он|она|они)$/iu;
const PASSED_OVER = /^(?:has|had|have|been|being|just|is|was|then|again|once|always|often|sometimes|even|nearly|almost|also|really|still|keeps|kept|started|got|gets|now|today|yesterday|suddenly|actually|and|опять|снова|вчера|сегодня|сильно|часто|иногда|постоянно|все|всё|время|потом|тоже|уже|и|чуть|регулярно|просто|вдруг)$/iu;
const NOBODYS = /^(?:i|we|you|it|me|my|the|this|that|when|then|today|yesterday|last|so|and|but|after|я|мы|ты|вы|вчера|сегодня|потом|когда|а|но|и|он|она|они|he|she|they|him|her|them|его|ее|её|их|как|за|за|что)$/iu;
const PARTNER = /^(?:husband|hubby|wife|boyfriend|bf|girlfriend|gf|partner|fianc[eé]e?|ex|муж|жена|парень|девушка|партн[её]р|жених|бывший|бывшая|сожитель)$/iu;

/** Whom a line says it of. `names`: each a first name and the word after it. `partner`: my husband, my ex. `unnamed`: only "he". `sure`: that
 * somebody hurt me, whoever the names are of; else only when one of them is somebody I know. */
export type Hurting = { names: [first: string, last: string | null][]; partner: boolean; unnamed: 'he' | 'she' | null; sure: boolean };

/** The one a sentence says did it, with where in it they stand. */
/** Whether a word is the name of somebody I know. */
export type Known = (word: string) => boolean;
type Doer = { from: number; to: number; first: string; last: string | null } | 'nobody' | 'other';
const WORDS = /[\p{L}][\p{L}'-]*/gu;
const isCapital = (word: string) => /^\p{Lu}/u.test(word);

function doerIn(sentence: string, at: number, until: number, russian: boolean, known: Known): Doer {
  const words = [...sentence.slice(0, at).matchAll(WORDS)].map((found) => ({ word: found[0], at: found.index }));
  const person = (i: number): Doer => {
    const { word, at: from } = words[i];
    const before = words[i - 1];
    // "Leo Hart hit me": the word before it with a capital letter is the first name
    if (isCapital(word) && before && isCapital(before.word) && before.at + before.word.length + 1 === from && !NOBODYS.test(before.word) && !PASSED_OVER.test(before.word) && !kinOf(before.word)) return { from: before.at, to: from + word.length, first: before.word, last: word };
    return { from, to: from + word.length, first: word, last: null };
  };
  let i = words.length - 1;
  let near = true; // right before what was done, with only small words in between
  for (let left = 10; i >= 0 && left > 0; i -= 1, left -= 1) {
    const { word } = words[i];
    if (near && /^(?:and|и)$/iu.test(word)) near = false;
    if (PASSED_OVER.test(word)) continue;
    if (PRONOUN.test(word)) {
      const named = words.slice(0, i).findLastIndex((one) => !NOBODYS.test(one.word) && (isCapital(one.word) || kinOf(one.word) !== null));
      if (named < 0) return 'nobody';
      const between = sentence.slice(words[named].at, words[i].at);
      return SAW.test(between) || A_SMALL_ONE.test(between) ? 'other' : person(named);
    }
    if (kinOf(word) !== null || PARTNER.test(word) || (isCapital(word) && !NOBODYS.test(word))) return person(i);
    if (near && !russian) return NOBODYS.test(word) ? 'nobody' : person(i); // "leo hit me", "the ball hit me": who it is, is asked later
    if (near) return /^(?:меня|мне)$/iu.test(word) ? 'nobody' : person(i);
  }
  if (russian) {
    const after = /^ (?:(?:опять|снова|вчера|сегодня|ночью|мой|моя) )*(\p{L}[\p{L}-]+)(?: (\p{Lu}[\p{L}-]+))?/u.exec(sentence.slice(until));
    if (after && !NOBODYS.test(after[1]) && (isCapital(after[1]) || kinOf(after[1]) !== null || PARTNER.test(after[1]))) return { from: until + after.index + after[0].indexOf(after[1]), to: until + after[0].length, first: after[1], last: after[2] ?? null };
    // «меня ударил мужик»; «меня ударил вчера» says of nobody who
    const next = /^ (\p{Ll}+)/u.exec(sentence.slice(until))?.[1];
    if (next && known(next)) {
      const from = until + 1;
      return { from, to: from + next.length, first: next, last: null };
    }
    if (next && !PASSED_OVER.test(next) && !/^(?:в|на|при|по|за|когда|кулаком|кулаками|ногой|ногами|ремнем|рукой|ладонью|так|прямо|дома|ночью|утром|вечером|до|об|с|из|раз|два|три|несколько|и|а|потому|что|если)$/u.test(next)) return 'other';
  }
  return 'nobody';
}

/** The name a sentence with MAY_HARM in it is about, and the sentence with "he" for it. */
function askedOf(sentence: string, harm: RegExpExecArray, known: Known): { first: string; last: string | null; said: string } | null {
  const [from, to] = [harm.index, harm.index + harm[0].length];
  const words = [...sentence.matchAll(WORDS)].map(({ 0: word, index: at }) => ({ word: word.replace(/'s$/u, ''), of: word.endsWith("'s"), at, until: at + word.length }));
  const russian = /[а-яё]/iu.test(harm[0]);
  for (let i = words.length - 1; i >= 0; i -= 1) {
    let { word, of, at, until } = words[i];
    const next = words[i + 1];
    if (at >= from && (!russian || at < to || /[.,;:!?)-]|(?<!\p{L})(?:и|а|но|что)(?!\p{L})/iu.test(sentence.slice(to, at)) || at - to > 24)) continue;
    const partner = PARTNER.test(word);
    if (NOBODYS.test(word) || (!partner && !known(word))) continue;
    const before = sentence.slice(0, at).replace(partner ? /^$/u : /(?<!\p{L})(?:my|our|мо[йяе]|наш\p{L}?) $/iu, '');
    // "with Leo's hands on my throat" is of the hands
    if ((!of && TURNED_TO.test(before.slice(-14))) || QUOTED.test(before) || SAW.test(before.slice(-14))) continue;
    if (at < from && ANOTHER.test(sentence.slice(until, from))) return null;
    if (partner) return { first: word, last: null, said: sentence };
    let last: string | null = null;
    if (next && !of && isCapital(next.word) && next.at === until + 1 && !known(next.word)) [last, of, until] = [next.word, next.of, next.until];
    const he = !russian ? (of ? 'his' : /(?<!\p{L})(?:by|of|on|against|hit) $/iu.test(before) ? 'him' : 'he') : 'он';
    return { first: word, last, said: `${before}${he}${sentence.slice(until)}` };
  }
  return null;
}
const HE = /(?<!\p{L})(?:he|he's|he'll|he'd|his|он|его)(?!\p{L})/iu;
const SHE = /(?<!\p{L})(?:she|she's|she'll|she'd|her|она|е[её])(?!\p{L})/iu;

/** What a line of mine says of whoever hurt me; null when it says nothing of the kind. */
export function hurtSo(text: string, known: Known = () => false): Hurting | null {
  const out: Hurting = { names: [], partner: false, unnamed: null, sure: false };
  let any = false;
  const put = (first: string, last: string | null | undefined) => {
    any = true;
    if (PARTNER.test(first)) out.partner = true;
    else out.names.push([first, last ?? null]);
  };
  const line = text.replace(/[’‘]/gu, "'");
  for (const words of PLAIN) {
    const found = words.exec(line);
    if (found && !NOBODYS.test(found[1])) put(found[1], found[2]);
    if (found) out.sure = true;
  }
  // most lines with one of the words tell of nothing done to me: the rest is slow on a phone, and only for those that may
  const sentences = line.split(/(?<=[.!?;…])\s+|\n+/u).map((sentence) => (CHILDHOOD.test(sentence) && A_PARENT.test(sentence) ? sentence.replace(CHILDHOOD, '') : sentence));
  let named: boolean | null = null; // whether somebody I know stands anywhere in it
  if (!sentences.some((sentence) => MAY.some((words) => words.test(sentence)) || MAY_HARM.test(sentence))) return any ? out : null;
  let asleep = false;
  for (const sentence of sentences) {
    const dreamed = asleep;
    asleep = /(?<!\p{L})(?:dreamt|dreamed|dream|nightmare|приснил\p{L}*|снил\p{L}*|сон)(?!\p{L})/iu.test(sentence);
    const may = MAY.some((words) => words.test(sentence));
    const harm = MAY_HARM.exec(sentence);
    if (dreamed || (!may && !harm) || NOT_IT.test(sentence) || OUT_OF.test(sentence) || FRIENDLY.test(sentence)) continue;
    const other = () => {
      if (!harm || NOT_DONE.test(sentence.slice(0, harm.index))) return;
      const one = askedOf(sentence, harm, known);
      if (one) {
        if (hurtBy(one.said)) put(one.first, one.last);
        return;
      }
      const [he, she] = [HE.test(sentence), SHE.test(sentence)];
      if (he === she || !(named ??= (line.match(WORDS) ?? []).some((word) => known(word.replace(/'s$/u, '')))) || !hurtBy(sentence)) return;
      any = out.sure = true;
      out.unnamed ??= she ? 'she' : 'he';
    };
    if (!may) {
      other();
      continue;
    }
    const plain = (said: string) => hurtBy(said) || (said.includes(',') && hurtBy(said.slice(0, said.indexOf(',', Math.max(0, said.search(/(?<!\p{L})(?:he|он)(?!\p{L})/u))) >>> 0)));
    const told = (from: number, to: number, he: string) => plain(`${sentence.slice(0, from)}${he}${sentence.slice(to)}`.replace(/(?:мне )?дал([аи]?) (?:мне )?(?:пощ[её]чину|оплеуху|по лицу)/iu, 'ударил$1 меня'));
    if (hurtBy(sentence)) out.sure = true;
    const act = ACT.exec(sentence) ?? ACT_RU.exec(sentence);
    if (act) {
      const russian = /[а-яё]/iu.test(act[0]);
      const before = sentence.slice(0, act.index);
      if (NOT_DONE.test(before)) continue;
      const doer = doerIn(sentence, act.index, act.index + act[0].length, russian, known);
      if (doer === 'nobody') {
        if (!out.sure && !hurtBy(`${russian ? 'он' : 'he'} ${sentence.slice(act.index)}`)) continue;
        any = out.sure = true;
        out.unnamed ??= /(?<!\p{L})(?:she|она)(?!\p{L})/iu.test(before) ? 'she' : 'he';
      } else if (doer === 'other') any ||= out.sure;
      else if (!isCapital(doer.first) && doer.from > act.index && known(doer.first) && told(doer.from, doer.to, 'он')) put(doer.first, null);
      else if (!QUOTED.test(sentence.slice(0, doer.from)) && told(doer.from, doer.to, russian ? 'он' : 'he')) put(doer.first, doer.last);
      continue;
    }
    const by = BY.exec(sentence);
    if (by && !NOT_DONE.test(sentence.slice(0, by.index)) && !NOBODYS.test(by[1]) && /(?<!\p{L})(?:i|i'm|i've|me)(?!\p{L})/iu.test(sentence)) {
      if (hurtBy(`${sentence.slice(0, by.index)}${by[0].replace(/ by .*$/iu, ' by him')}`)) put(by[1], by[2]);
      continue;
    }
    const [en, ru, first] = [AFRAID.exec(sentence), AFRAID_RU.exec(sentence), AFRAID_FIRST.exec(sentence)];
    if (en && !NOBODYS.test(en[2]) && (isCapital(en[2]) || !en[3]) && /(?<!\p{L})(?:i|i'm|i've|me|still|so)(?!\p{L})/iu.test(sentence.slice(0, en.index)) && !NOT_DONE.test(sentence.slice(0, en.index)) && hurtBy('I am afraid of him')) put(en[2], en[3]);
    else if (ru && !NOBODYS.test(ru[2]) && (isCapital(ru[2]) || !ru[3]) && !/(?<!\p{L})не $/iu.test(sentence.slice(0, ru.index))) put(ru[2], ru[3]);
    else if (first && !NOBODYS.test(first[1] ?? first[2])) put(first[1] ?? first[2], null);
    else if ((en || ru) && out.sure) {
      any = true;
      out.unnamed ??= 'he';
    } else if (!en && !ru && !first) other();
  }
  return any ? out : null;
}
