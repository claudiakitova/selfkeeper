// The line that answers in other words. «На чем играет мой сын» has no word of «мам, я сыграл первую песню на гитаре», and "did Leo pay me
// back" none of "sent you the 400". When every rule has said that nothing here says so, the question is taken as a few things: who it names,
// in any form of the name or by what they are to me, and what is asked of them, by the root of each word and by the words people use for the
// same. A line that has all of it is quoted. One that has a part of it is shown under "I don't know yet", and is not called an answer.
//
// In English and Russian. Phone-only.

import { careHidden, inWordOrder, linesWith, wordsIn, words as stemsOf, wordsOnce, type Entry, type Marks } from './ask.ts';
import { MONTH_NAMES } from './dates.ts';
import { asksAhead } from './future.ts';
import { sameName } from './again.ts';
import { apartIn, bringsUp, onlyAFigureOf, type Asks } from './apart.ts';
import { toldIn } from './kinlines.ts';
import { firstOf } from './names.ts';
import { fromOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { namesThem, whosIn, type Who } from './relatives.ts';
import { dayAsked } from './theday.ts';
import { BEEN_THERE, dayIn, plainly } from './whowhat.ts';
import { onlyAFigure, quotesAside } from './aside.ts';
import { MORE_GROUPS } from './moregroups.ts';
import { anotherDid, knowing } from './whosedeed.ts';
import { mayBeLike, vocabularyOf } from './vocabulary.ts';
import * as ru from './words.ts';

// ---------- the same word, and the same thing ----------

/** Words people use for one thing. A word is one of a group when it begins like one of its words; "=" before it: only that very word. */
export const GROUPS: string[][] = `
работ професс должн устрои трудо ваканс job =work =works hired position employ profession
ссор поссор руга поруг конфликт сканд fight fought argu quarrel =fought
помири мирил извини прости makeup reconcil apolog =sorry
стоил стоит цен плат заплат рубл лар дол тысяч =тыс cost price paid =pay =pays payment dollar bucks =usd =fee charge
подар дар сюрприз gift =gave =give =given present surprise bought
занял одолж долг верн lend =lent borrow owe =debt =repaid venmo =zelle paypal
расста развод развел разош разъех =брак =брака =marriage divorc breakup =broke split dump =ex
свадьб замуж жен невест жених расписал поженил =брак =брака =брак wedding marri marry engag propos fianc bride groom
родил рожд роды девочк мальчик младен born birth =baby newborn =girl =boy deliver
беремен pregnan expect =due trimester
переех переезд съех въех =жив =живет =живу =живем =живут =жил =жит прожив квартир адрес район этаж moved =move =moving =live =lived lease apartment =flat address neighborhood
гитар пианин скрипк барабан флейт труб виолончел укулел аккордеон саксофон guitar piano violin drum flute trumpet cello ukulele saxophone keyboard
играл сыграл играет игр =play =plays played practic
турнир соревн матч чемпион медал побед выигр кубок tourn match game medal champion =won =win trophy race
мест втор перв трет серебр золот бронз =second =first =third silver gold bronze place
школ класс гимназ лице урок school grade class =kindergarten
оценк пятерк четверк тройк двойк десятк экзамен балл =grades exam score =gpa =test
боле забол ковид корон температур грипп простуд кашл больниц =sick =ill =flu fever =cold cough =strep covid corona hospital
больниц скор реаним операц выписа палат =лежал hospital surgery =er =icu ambulance clinic admitted
здоров самочувств чувству кардиолог выписал таблет диагноз мигрен health =feeling recover diagnos doctor =dr =better =med =meds
праздник рождеств =елк новог holiday christmas thanksgiving easter =eve
врач доктор диагноз анализ doctor =dr diagnos results specialist
сердц инфаркт стент кардиолог heart cardiolog stent
кур сигарет вейп smok cigaret vape
бои боял страшн испуг пуга afraid scared fear terrif =scares
слом перелом гипс трав сломан =break =broke broken fractur =cast sprain
потер пропал =lost =lose =losing missing misplac
наш обнаруж =found find
ест еда кушат каш суп диет =eat =eats food diet
лета лете прилет вылет рейс самолет =fly flying =flew flight plane
приех приезж езд поезд прилет =гост =гости =увиж =увид =came =come visit arriv =drove =guest =guests
умер сконч погиб смерт похорон =die died death funeral =passed
плак реве слез плач =cry cried tears sobb
волос стриж подстриг покрас hair haircut
таблет лекарств доз тирокс триптан эутирокс ибупрофен нурофен парацетамол антибиотик levothyrox ibuprofen antibiotic metformin insulin =pill pills medicat =meds =mg dose prescri
вес похуд =кг weigh pounds =lbs
машин авто =car honda toyota ford truck
начал запис поступ пош =start started began =begin join enrol first
увол ушл бросил последн quit resign =left fired laid
глаз зрени катаракт =eye =eyes cataract vision
кольц =ring necklace earring bracelet серьг цеп украш jewel
обещ договор promis agreed
ответ сказ reply answer told =said
пел поет поёт песн =sing sang song
учит преподав препода ученик teach taught student tutor
праздн отмет отмеч торт party celebrat cake
кошк =кот котен =cat kitten
собак щен =dog puppy
аллерг allerg
зарплат зараб получк оклад salary wage =hourly =paid =earn
парол =код password =code wifi =pin
встреч =date dating girlfriend boyfriend =gf =bf seeing
давлен pressure
сахар инсулин sugar insulin =a1c
зуб стоматолог =tooth teeth dentist
сон спал =sleep slept insomnia
доклад сочинен презентац essay report presentation
сериал фильм кино =show movie film
книг роман =book novel
рецепт готов испек recipe cook bake baked
трениров спортзал зал =gym workout exerc fitness =trainer
бег пробеж марафон =run running =ran marathon =5k =10k
налог tax =irs refund
сосед neighbor roommate
тет племян aunt niece nephew
${MORE_GROUPS.join('\n')}
`.trim().split('\n').map((line) => line.trim().split(/\s+/)).filter((group) => group.length > 1);

/** English words whose past has another root. */
export const PASTS = new Map(`sold sell|bought buy|broke break|broken break|ate eat|eaten eat|ran run|drove drive|driven drive|flew fly|flown fly|swam swim|sang sing|sung sing|slept sleep|felt feel|kept keep|lost lose|found find|won win|paid pay|spent spend|sent send|caught catch|chose choose|chosen choose|grew grow|grown grow|threw throw|thrown throw|wore wear|worn wear|built build|fell fall|fallen fall|forgot forget|forgotten forget|stole steal|stolen steal|taught teach|thought think|brought bring|rode ride|ridden ride|drank drink|drunk drink|woke wake|wrote write|written write|spoke speak|spoken speak|gave give|given give|took take|taken take|met meet|left leave|quit quit|began begin|begun begin|froze freeze|hid hide|hidden hide|dreamt dream|learnt learn|lent lend|tore tear|torn tear|heard hear|held hold|blew blow|blown blow|drew draw|drawn draw|shook shake|shaken shake|stood stand|sank sink|sunk sink|bitten bite|married marri`.split('|').map((pair) => pair.split(' ') as [string, string]));
/** The same by what is kept of a word: "lose" is "los", and "chose" is "chos". */
const BASES = new Map([...PASTS].flatMap(([past, base]) => [past, base].flatMap((word) => stemsOf(word).slice(0, 1).filter((stem) => stem !== word && stem.length > 2 && !PASTS.has(stem)).map((stem): [string, string] => [stem, base]))));
/** A word without what its forms add: «помирились» and «мирились», «прилетал» and «летел». */
const ROOTS = new Map<string, string>();
export function rootOf(word: string): string {
  let root = ROOTS.get(word);
  if (root === undefined) {
    root = word.replace(/ё/gu, 'е');
    if (/^(?:cookie|cooky|cooki)s?$/u.test(root)) root = 'cookie'; // no cooking
    else if (/^жив(?:ой|ая|ы|ые|ую|от\p{L}{0,3})$/u.test(root)) root = root.startsWith('живот') ? 'живот' : 'живой'; // alive is not where I live
    else if (ru.isCyrillic(root)) {
      const cut = root.replace(/^(?:пере|про|при|раз|рас|вы|по|за|на|от|об|до|под)(?=\p{L}{4})/u, '').replace(/^(?:с|у)(?=[бвгджзклмнпрстфхцчшщ]\p{L}{4})/u, '');
      // «приехал» is no «переехал», «завести» no «перевести»: what moves keeps where to
      const moves = /^(?:ех|ед|езж|езд|лет|ход|ше|шл|вез|воз|нес|нос|вест|вел|вед|вод)/u.test(cut) && cut !== root ? root.slice(0, root.length - cut.length) : '';
      root = moves + cut.replace(/(?:ива|ыва|ева|ова|и|а|е|я|о|у|ы)?(?:л|т|м|ш|в|н|нн|й)$/u, '') || cut;
      if (root.length < 3) root = cut;
    } else {
      root = PASTS.get(root) ?? BASES.get(root) ?? root;
      const cut = root.replace(/(?<=\p{L}{3})(?:ing|ed|er|es|e|s|y|i)$/u, '');
      root = cut.replace(/(?<=\p{L}{2})([bdfgkmnptvz])\1$/u, '$1'); // "stopped" is "stop", and "marry" isn't "Mar"
    }
    if (ROOTS.size > 200000) ROOTS.clear();
    ROOTS.set(word, root);
  }
  return root;
}
/** The roots of a life's words, ahead of a question, with stops (readahead.ts). */
export function* readRoots(found: Entry[]): Generator<void, void> {
  let n = 0;
  for (const chats of [false, true]) for (const word of wordsIn(found, chats)) { rootOf(word); if (++n % 500 === 0) yield; }
}
/** A group as it is compared: whole words, and how the others begin. Made once: each word of a long life is held against it. */
const MADE = new Map<string[], { whole: Set<string>; starts: string[] }>();
export function inGroup(stem: string, group: string[]): boolean {
  let made = MADE.get(group);
  if (!made) {
    const whole = group.filter((one) => one[0] === '=').map((one) => one.slice(1));
    const starts = group.filter((one) => one[0] !== '=');
    // "dose" is kept as "dos", which doesn't begin like it
    MADE.set(group, (made = { whole: new Set([...whole, ...[...whole, ...starts].flatMap((one) => stemsOf(one).slice(0, 1)).filter((one) => one.length > 2)]), starts }));
  }
  if (made.whole.has(stem)) return true;
  for (const one of made.starts) if (stem.startsWith(one)) return true;
  return false;
}
/** Whether a word is in any of these groups. A life has sixty thousand words, and each is held against them: only those that begin
 * with the same letter are looked at. */
const ANY = new WeakMap<string[][], Map<string, { whole: Set<string>; starts: string[] }>>();
/** What the words of these groups are, by their first letter. */
export function byLetter(groups: string[][]): Map<string, { whole: Set<string>; starts: string[] }> {
  let by = ANY.get(groups);
  if (!by) {
    ANY.set(groups, (by = new Map()));
    const at = (letter: string) => { let its = by!.get(letter); if (!its) by!.set(letter, (its = { whole: new Set(), starts: [] })); return its; };
    for (const group of groups) {
      inGroup('', group);
      const made = MADE.get(group)!;
      for (const one of made.whole) at(one[0]).whole.add(one);
      for (const one of made.starts) at(one[0]).starts.push(one);
    }
  }
  return by;
}
function inAny(stem: string, groups: string[][]): boolean {
  if (!groups.length || !stem) return false;
  const its = byLetter(groups).get(stem[0]);
  return !!its && (its.whole.has(stem) || its.starts.some((one) => stem.startsWith(one)));
}

/** What a word and the one made of it end with. */
const OF_ADJECTIVES = /^(?:[ое]?к|[ое]?чн|[ое]ч|ск|ц)?$/u;
/** How much a word of a line is the word asked for: 1 the same, less for the same root, less again for another word for it, 0 for none. */
export function alike(asked: string, root: string, groups: string[][], stem: string): number {
  if (stem === asked) return 1;
  if (NOTHING.has(stem)) return inAny(stem, groups) ? 0.55 : 0; // «можно» is no «поможет», "first day" is a start
  const its = rootOf(stem);
  // four letters with another one after each are two words: «пальто» and «пальма»
  // three letters are the root of many: «завести» and «весы», «домна» and «домой», unless both are something that was done
  if (its === root && root.length > 2 && !(root.length === 4 && ru.isCyrillic(root) && stem.length === 5 && asked.length === 5 && stem.startsWith(root) && asked.startsWith(root) && stem[4] !== asked[4] && !(/[лтшвн]/u.test(stem[4]) && /[лтшвн]/u.test(asked[4]))) && (root.length > 3 || !ru.isCyrillic(root) || (stem.length > 3 && asked.length > 3 && /[лтшв]$/u.test(stem) && /[лтшв]$/u.test(asked)))) return 0.85;
  let same = 0;
  const least = Math.min(stem.length, asked.length);
  while (same < least && stem[same] === asked[same]) same++;
  if (least > 4 && same >= least - 1 && same > 4 && Math.abs(stem.length - asked.length) <= 3) return 0.8; // "thanks" is no Thanksgiving
  // «на прогулке» and «прогулочный катер»
  if (same > 4 && OF_ADJECTIVES.test(stem.slice(same)) && OF_ADJECTIVES.test(asked.slice(same)) && ru.isCyrillic(asked)) return 0.8;
  return inAny(stem, groups) ? 0.55 : 0;
}

// ---------- what a question asks for ----------

/** Words that ask, or say nothing of what is asked. */
export const EMPTY = new Set(`whats what's who whom which whose when where why how did does do is are was were am be been being will would can could should have has had get gets got getting go goes going gone
went i me my mine we us our you your he she it they him her them his hers its their theirs a an the and or but so if then than that this these those there here to of in on at for from with by about as up down out off over into
not no yes any some all much many more most ever never again still yet just really last latest first time times day days week weeks month months year years old long far often recently lately ago today yesterday tomorrow now
thing things something anything someone anyone people person tell show find remember know think say said make made making happen happened happening kind name called want wanted like s re ve ll d t m im ive did didnt dont wasnt isnt didn don wasn isn couldn wouldn shouldn doesn aren weren hasn haven hadn couldnt wouldnt doesnt havent
а и но или да нет не ни же ли бы то это этот эта эти тот та те такой так там тут здесь вот еще уже опять снова теперь сейчас потом тогда когда где куда откуда кто что чем кем как какой какая какое какие какого какую каком каких почему зачем сколько почем чей чья чье чью чьи такое такая такие такую впервые
я мы ты вы он она оно они мне меня мной нас нам нами тебе тебя вам вас ему его ей ее им их ним ней них мой моя мое мои моего моей моему моим моих мою наш наша наше наши нашего нашей свой своя свое свои своего
в во на с со у к ко о об обо по за из от до для про при без через над под между чтобы если который которая которые которого
был была было были буду будет будем стал стала стало стали есть мог могла можно надо нужно хочу хотел хотела сделал сделала делал делала делали сказал сказала говорил говорила знаю помню помнишь вспомни скажи покажи найди
раз раза день дня дней дни неделя недели месяц месяца месяцев месяце быстро скоро год года году лет время часто давно недавно последний последняя последнее последние первый первая первое потом вообще вроде может быть ничего что-то кто-то всегда никогда сам сама самый самая самое сильно очень хоть занял случилось произошло
life good bad nice fine great next new old big little
жизнь жизни хорошо плохо хороший плохой хорошая плохая хорошее плохое следующий следующая следующее следующей новый новая большой маленький`.split(/\s+/));
const NOTHING = new Set([...EMPTY].flatMap((word) => stemsOf(word)));
/** Asked for a number: a line with one in it says more. */
export const HOW_MUCH = /(?<!\p{L})(?:how (?:much|many|long|tall|big|heavy|far|old)|what (?:score|price|time|percent|number|size|dose)|сколько|какая цена|какой (?:размер|рост|вес|счет)|во сколько|почем)(?!\p{L})/u;
/** What a number itself answers: "how many steps", «сколько весила». */
const MEASURED = /^(?:вес|рост$|размер|weigh|height|size)/u;
/** «на восьмилетие», "his 8th birthday". */
const NUMBERS: Record<string, number> = { одно: 1, двух: 2, трех: 3, четырех: 4, пяти: 5, шести: 6, семи: 7, восьми: 8, девяти: 9, десяти: 10, одиннадцати: 11, двенадцати: 12, тринадцати: 13, четырнадцати: 14, пятнадцати: 15, шестнадцати: 16, семнадцати: 17, восемнадцати: 18, двадцати: 20, тридцати: 30, сорока: 40, пятидесяти: 50, шестидесяти: 60, семидесяти: 70, восьмидесяти: 80, девяноста: 90 };

export type Thing = { stem: string; root: string; groups: string[][]; number: string | null };
const NOT_LINES = new Set(['person', 'messages', 'photos', 'music', 'watched', 'steps', 'sleep', 'location history', 'time', 'mood', 'period', 'AI chat', 'home']);

const SHORT_YEAR = /(?<!\p{L})(?:(?:летом|осенью|зимой|весной|январе|феврале|марте|апреле|мае|июне|июле|августе|сентябре|октябре|ноябре|декабре)|(?:in|since|by|of) (?:january|february|march|april|may|june|july|august|september|october|november|december|summer|winter|spring|fall|autumn)|в|in) (?:of )?'?([01]\d|2\d)(?= год\p{L}*|$)/u;
/** The time a question names, as the beginning of a day, or null. */
export function timeOf(q: string, today: string): ((day: string) => boolean) | null {
  const short = SHORT_YEAR.exec(q)?.[1]; // «весной 19», "in june 19"
  const year = /(?<!\d)(19\d\d|20\d\d)(?!\d)/u.exec(q)?.[1] ?? (short && Number(short) <= Number(today.slice(2, 4)) ? `20${short}` : null) ?? (/прошл\p{L}+ году|last year/u.test(q) ? String(Number(today.slice(0, 4)) - 1) : /эт\p{L}+ году|this year/u.test(q) ? today.slice(0, 4) : null);
  const seasons: [RegExp, string[]][] = [[/(?<!\p{L})(?:летом|лета|лето|summer)(?!\p{L})/u, ['06', '07', '08']], [/(?<!\p{L})(?:осенью|осени|осень|autumn|(?:in|last|this) (?:the )?fall)(?!\p{L})/u, ['09', '10', '11']], [/(?<!\p{L})(?:зимой|зимы|зима|winter)(?!\p{L})/u, ['12', '01', '02']], [/(?<!\p{L})(?:весной|весны|весна|spring)(?!\p{L})/u, ['03', '04', '05']]];
  const season = seasons.find(([is]) => is.test(q))?.[1] ?? null;
  const at = q.split(' ').map((word) => { const n = Math.max(ru.IN_MONTHS.map((one) => one.toLowerCase()).indexOf(word), ru.OF_MONTHS.indexOf(word), word === 'may' ? -1 : MONTH_NAMES.findIndex((name) => name.toLowerCase() === word)); return n; }).find((n) => n >= 0);
  const months = season ?? (at !== undefined ? [String(at + 1).padStart(2, '0')] : null);
  if (!year && !months) return null;
  return (day) => (!year || day.startsWith(year)) && (!months || months.includes(day.slice(5, 7)));
}

/** Why, how often, what is best, whether I do it: a line with the words is near, and no answer. */
export const NO_ONE_LINE = /^(?:can|could|do|does|am|will|who (?:is|am)|remind|tell|show|кто (?:так\p{L}+|я)|напомни|расскажи|покажи)(?!\p{L})|(?<!\p{L})(?:why|how (?:many|often|come|far|long)|как долго|сколько (?:лет|времени|дней|месяцев|недель)|do (?:i|we)|did (?:i|we) (?:keep|still|let)|should|would|best|better|worst|worse|most|least|right|ли|почему|зачем|сколько раз|как часто|правильно|лучш\p{L}+|худш\p{L}+|лучше|хуже|больше всего|чаще|реже|стоит)(?!\p{L})/u;
/** Who is what to me has its own rule, and a page to say it on. */
const WHO_IS_MY = /^(?:(?:а )?кто (?:у меня )?мо\p{L}{1,3}|мо\p{L}{1,3} \p{L}+ кто|who(?:'s| is|s| was) my)(?!\p{L})/u;
/** "When did I start my diary?" is about what is in here, and not about a class I started. */
const OF_THE_DATA = /(?<!\p{L})(?:my (?:diary|calendar|chats|messages|photos|notes|data)|diary|(?:дневник|календар|заметк|чат|переписк|сообщени|фотографи)\p{L}*)(?!\p{L})/u;
/** Asked for something that was. */
export const PAST = /(?<!\p{L})(?:did|was|were|had|have i|when|когда|\p{L}{2,}(?:л|ла|ли|лся|лась|лись))(?!\p{L})/u;
/** Wanted, planned or feared: it isn't what happened. */
export const NOT_DONE = /(?<!\p{L})(?:want(?:ed)? to|wanna|need to|have to|should|would|wish|hope|gonna|going to|plan(?:ning)? to|will|if (?:i|we)|хочу|хочется|хотел\p{L}*|надо|нужно|пора|буду|будем|собираюсь|планирую|мечтаю|если|бы)(?!\p{L})/iu;
/** "Leo quit smoking": a note of mine that begins with somebody else. */
export function ofAnother(text: string, life: LeadLife, marks: Marks): boolean {
  if (/(?<!\p{L})(?:i|me|my|we|us|our|я|мне|меня|мой|мы|нам|нас)(?!\p{L})/iu.test(text)) return false;
  const [first] = whosIn(plainly(text).split(' ').slice(0, 2), life, marks);
  return !!first && !first.me && first.from === 0 && (!first.at.size || first.at.has(0));
}
/** "What was that restaurant called?": a line about a restaurant isn't its name. */
const ASKS_NAME = /(?<!\p{L})(?:called|names?|named|называ\p{L}+|зовут|звали|имя|название)(?!\p{L})/u;
/** "Did I move to Paris?" is about me, though somebody here is called Paris. */
const OF_ME = /(?<!\p{L})(?:i|me|my|mine|we|us|our|я|мне|меня|мной|мы|нас|нам|мо(?:й|я|е|и|его|ей|ем|ему|им|их|ю))(?!\p{L})/u;
/** The lines a word is in and how well, for the questions asked last: one question looks more than once. */
const FOUND = new WeakMap<Entry[], Map<string, Map<Entry, number>>>();
export type Closest = { lines: Entry[]; whole: boolean; /** every line that has all of the question */ all: Set<Entry>; /** the ones that have it in its own words */ same: Set<Entry>; /** what is asked, for apart.ts */ asks: Asks };

/** A word of every day that was taken for somebody: in a long life «Первый» begins many a post, "city" stands in "Kansas City", and a chat
 * with a tour guide in Verona doesn't make the town a friend. Such a word is asked for like any other. Worked out once for each word. */
const ORDINARY = new WeakMap<Entry[], Map<string, boolean>>();
const IN_A_PLACE = /(?<!\p{L})(?:in|to|from|at|near|around|leave|leaving|left|в|во|на|из|до|по) $/iu;
function isOrdinary(who: Who, life: LeadLife): boolean {
  const long = life.found.length > 20000; // here somebody's name would stand in the middle of a sentence at least once
  if (who.me || who.kin || who.of || (who.entry && !long)) return false;
  const word = who.said.replace(/'s$/u, '');
  let known = ORDINARY.get(life.found);
  if (!known) ORDINARY.set(life.found, (known = new Map()));
  const key = `${word}|${who.name ?? ''}`;
  const had = known.get(key);
  if (had !== undefined) return had;
  const lines = [false, true].flatMap((chats) => linesWith(life.found, stemsOf(who.name && who.first ? `${word} ${who.first}` : word), chats));
  const written = who.name ? life.people.find(({ name }) => name === who.name)?.messages ?? 0 : 0;
  let small = 0;
  let names = 0;
  let places = 0;
  const forms = [...new Set([word, who.name && who.first ? who.first.toLowerCase() : word])].map((one) => one.replace(/[^\p{L}]/gu, '').replace(/[её]/gu, '[её]')).filter(Boolean); // «розой» may be a flower, and «Роза» isn't
  const its = new RegExp(`(?<!\\p{L})(?:${forms.join('|')})(?!\\p{L})`, 'giu');
  for (const { text } of lines.slice(-300)) for (const one of text.matchAll(its)) {
    const before = text.slice(Math.max(0, one.index - 12), one.index);
    if (!/^\p{Lu}/u.test(one[0])) small += 1; else if (/[\p{L}\d,&] ?$/u.test(before)) names += 1;
    if (IN_A_PLACE.test(before)) places += 1;
  }
  const said = small + names;
  // somebody I write with stays who they are, unless the word is said much more often than we wrote
  const out = who.name ? (EMPTY.has(word) && !lines.length) || (lines.length > written * 3 + 10 && (small > names || places * 5 > said)) : (long && !names) || (said > (long ? 3 : 20) && (small > names || places * 5 > said)) || (EMPTY.has(word) && small >= names);
  known.set(key, out);
  return out;
}
export const A_MONTH = /^(?:january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|autumn|fall|winter|январ\p{L}|феврал\p{L}|марта?|апрел\p{L}|ма[йя]|июн\p{L}|июл\p{L}|августа?|сентябр\p{L}|октябр\p{L}|ноябр\p{L}|декабр\p{L}|зим\p{L}{1,2}|весн\p{L}{1,2}|лет[оа]м?|осень\p{L}?)$/u;
/** Whom a question names, without the words that only look like names. */
export const whomIn = (words: string[], life: LeadLife, marks: Marks): Who[] => whosIn(words, life, marks).filter((who) => {
  const before = words[who.from - 1] ?? '';
  if (who.kin === 'child' && /^(?:an?|был\p{L}?)$/u.test(before)) return false; // "as a kid"
  if (!who.me && !who.name && !who.kin && !who.of && !who.entry && /^(?:the|an?|my|our|this|that|мо[йяюеи]|мое\p{L}{1,2}|наш(?![её]?л)\p{L}*|эт\p{L}{1,2})$/u.test(before) && !ROLE.test(who.said)) return false; // "my shoulder" is nobody
  if (!who.name && A_MONTH.test(who.said) && /^(?:in|by|since|until|till|before|after|during|last|this|next|of|end|early|late|в|с|до|к|за|по)$/u.test(before)) return false; // "by october 2019"
  return !isOrdinary(who, life);
});

/** Whether it is a person who is named, and not a word taken for a name: «на каком этаже», "my landlord". */
export const isNamed = (who: Who): boolean => !who.me && (!!who.name || !!who.kin || !(ROLE.test(who.said) || GROUPS.some((group) => inGroup(stemsOf(who.said)[0] ?? who.said, group))));
/** What somebody is to me, where nobody here is called so. */
const ROLE = /^(?:my )?(?:landlord|landlady|boss|chef|manager|teacher|doctor|dentist|therapist|lawyer|coach|neighbor|roommate|хозя\p{L}+|начальни\p{L}+|учител\p{L}+|врач\p{L}*|тренер\p{L}*|сосед\p{L}*)$/u;
/** What a question asks without a word for it: "what does Marcus do" asks for his job, «на что мы живем» for mine. The word stands for its group;
 * the words of the question that are the asking itself are left out. */
const MEANT: [RegExp, string][] = [
  [/(?<!\p{L})(?:what (?:do|does|did) (?:my )?\p{L}+(?: \p{L}+)? do(?: (?:for (?:a living|work)|now))?$|for a living|чем (?:сейчас )?занимается|чем \p{L}+ (?:сейчас )?занимается|кем (?:\p{L}+ ){0,2}(?:работает|был|была)|на что (?:мы |я )?жив\p{L}*|по профессии)/u, 'job'],
  [/(?<!\p{L})(?:how much (?:money )?(?:do|did|was|am|were|will|have) i (?:make|making|made|earn\p{L}*|get paid|paid)|my (?:pay|salary|wage)|сколько (?:(?:я|денег) )*(?:получа|зарабатыва|заработал)\p{L}*)/u, 'salary'],
  [/(?<!\p{L})(?:how long (?:have|has|were) .+ (?:with|together|dating)|anniversary|first date|dating|сколько (?:мы|лет мы) вместе|годовщин\p{L}*)/u, 'dating'],
  [/(?<!\p{L})(?:br(?:eak|oke|oken) up|breakup)(?!\p{L})/u, 'breakup'],
  [/(?<!\p{L})(?:(?:pay|paid|give|gave) (?:me |him |her |them |it |us )?back|owes?)(?!\p{L})/u, 'repaid'],
  [/(?<!\p{L})(?:train(?:ing)? for)(?!\p{L})/u, 'marathon'],
  [/(?<!\p{L})(?:how (?:is|was) (?:my )?\p{L}+(?: \p{L}+)?(?: (?:doing|feeling|now|these days))?$|чувствует(?: себя)?|как (?:там |у |сейчас )?(?:дела |здоровье )?\p{L}+(?: (?:сейчас|после .+))?$|жив(?:а|ы)?$)/u, 'health'],
  [/(?<!\p{L})(?:be(?:come|came)? an? (?:aunt|uncle|grandma)|стал\p{L}* (?:тетей|дядей|бабушкой))/u, 'pregnant'],
];
/** What a question asks for, without who it names and when. */
export function thingsIn(q: string, words: string[], whos: Who[]): { things: Thing[]; short: boolean } {
  const russian = ru.isCyrillic(q);
  const about = (n: number) => whos.some((who) => isNamed(who) && n >= who.from && n <= who.to);
  const things: Thing[] = [];
  let short = false;
  const asks = new Set<string>();
  // «в начале 2021», "at the end of May": when it was, and nothing that began
  for (const [its] of q.matchAll(/(?<!\p{L})(?:(?:в|к|под|с|до) (?:самом )?(?:начал\p{L}|конц\p{L}|середин\p{L})|(?:at|in|by|since) the (?:beginning|start|end|middle)|(?:early|late|mid) in)(?= (?:of )?(?:\p{L}+ )?(?:19|20)\d\d| (?:of )?(?:лета|осени|зимы|весны|года|summer|winter|spring|fall|the year)(?!\p{L}))/gu)) for (const one of its.split(' ')) asks.add(one);
  const put = (word: string) => { if (!things.some(({ stem }) => stem === word)) things.push({ stem: word, root: rootOf(word), groups: GROUPS.filter((group) => inGroup(word, group)), number: null }); };
  for (const [is, word] of MEANT) { const its = is.exec(q)?.[0]; if (its) { for (const one of its.split(' ')) if (!/^(?:инфаркт|после)/u.test(one)) asks.add(one); put(word); } }
  // «my landlord», whom nobody here is called: the word itself is looked for
  for (const who of whos) if (!who.me && !isNamed(who)) for (const word of who.said.split(' ')) if (word.length > 2 && !EMPTY.has(word)) { put(stemsOf(word)[0] ?? word); asks.add(word); }
  for (const [n, word] of words.entries()) {
    if (asks.has(word) || about(n) || EMPTY.has(word) || EMPTY.has(word.replace(/'(?:s|re|ve|ll|d|t|m)$/u, ''))) continue;
    if (/^(?:19|20)\d\d$/u.test(word) || (/^\d\d$/u.test(word) && SHORT_YEAR.exec(q)?.[1] === word)) continue;
    if (/^(?:занял\p{L}*|took|take|got|finish\p{L}*)$/u.test(word) && /(?<!\p{L})(?:место|place)(?!\p{L})/u.test(q)) continue; // «какое место занял»
    const years = /^(\p{L}+)лети[еяюи]\p{L}?$/u.exec(word)?.[1];
    const number = years && NUMBERS[years] ? String(NUMBERS[years]) : /^\d{1,4}$/u.test(word) ? word : null;
    const [stem] = number ? [number] : stemsOf(word);
    if (stem && stem.length < 3 && !number) short = true; // «Ира»: a word too short to look for is still asked for
    if (!stem || (stem.length < 3 && !number) || things.some((one) => one.stem === stem)) continue;
    if (ru.IN_MONTHS.some((one) => one.toLowerCase() === word) || ru.OF_MONTHS.includes(word) || /^(?:лет|осен|зим|весн)(?:ом|ой|ью|а|о|ы|у|и|ь)$/u.test(word) || /^(?:summer|winter|spring|autumn|fall)$/u.test(word) || (word !== 'may' && word !== 'march' && MONTH_NAMES.some((name) => name.toLowerCase() === word))) continue;
    things.push({ stem, root: number ? number : rootOf(stem), groups: number ? [] : GROUPS.filter((group) => inGroup(stem, group) || (rootOf(stem) !== stem && ru.isCyrillic(stem) && inGroup(rootOf(stem), group))), number });
  }
  // «на чем играет»: on what is an instrument
  if (/(?<!\p{L})(?:на чем играет|что (?:\p{L}+ )?играет|(?:what|which) instrument|what does .+ play)(?!\p{L})/u.test(q)) things.push({ stem: russian ? 'гитар' : 'guitar', root: 'гитар', groups: [GROUPS.find((group) => group.includes('гитар')) as string[]], number: null });
  // "yes about April", and nothing else: then the month is what is asked
  if (!things.length) for (const word of words) if (word !== 'may' && word !== 'march' && MONTH_NAMES.some((name) => name.toLowerCase() === word)) put(stemsOf(word)[0] ?? word);
  return { things, short };
}
/** The lines each of them is in, and how well, by the words of the index. */
export function linesOfThings(things: Thing[], found: Entry[]): Map<Entry, number>[] {
  return things.map((thing) => {
    const key = `${thing.stem}|${thing.root}|${thing.groups.length}`;
    let known = FOUND.get(found);
    if (!known || known.size > 60) FOUND.set(found, (known = new Map()));
    const had = known.get(key);
    if (had) return had;
    const lines = new Map<Entry, number>();
    known.set(key, lines);
    for (const chats of [false, true]) {
      const by = new Map<number, string[]>();
      if (!thing.number) for (const stem of inWordOrder(found, chats, mayBeLike(thing.stem, thing.root, thing.groups, vocabularyOf(found)))) { const how = alike(thing.stem, thing.root, thing.groups, stem); if (how) { const had_ = by.get(how); if (had_) had_.push(stem); else by.set(how, [stem]); } }
      for (const [how, stems] of by) for (const entry of linesWith(found, stems, chats)) if ((lines.get(entry) ?? 0) < how) lines.set(entry, how);
    }
    return lines;
  });
}

/** A question as its lines are looked for: working out is no work of mine. */
/** "Find the message about the crayon": what is looked for is the crayon. */
export const FINDS = /^(?:(?:please|can you|could you) )?(?:find|show|look for|search for|найди|покажи|поищи|найти) (?:me )?(?:the |that |my )?(?:message|text|note|post|line|entry|сообщени\p{L}+|смс|заметк\p{L}+|пост|запись)(?!\p{L})(?: (?:about|where|with|that says|про|о|об|где)(?!\p{L}))?\s*/u;
export const asWords = (question: string): string => { const q = plainly(question).replace(/(?<!\p{L})work(?:ed|ing)? out(?!\p{L})/gu, 'workout'); return q.replace(FINDS, '') || q; };
/** Asked of the days to come, of what is in here, or of who somebody is to me: no line of the past answers those. */
export const ofNoLine = (question: string, q: string, today: string): boolean =>
  q.split(' ').length > 16 || BEEN_THERE.test(q) || WHO_IS_MY.test(q) || OF_THE_DATA.test(q) || /(?<!\p{L})(?:coming up|upcoming|впереди|предстоит)(?!\p{L})/u.test(q) || asksAhead(question.toLowerCase(), null, today);
/** Asked about me and nobody else. */
export const onlyOfMe = (q: string): boolean => (ru.isCyrillic(q) ? /(?<!\p{L})(?:я|мне|меня|мы|нас|нам|мой|моя|мое|мои|моего|моей)(?!\p{L})/u : /(?<!\p{L})(?:i|me|my|we|our|us)(?!\p{L})/u).test(q);

/** The lines nearest to what a question asks, the best first, and whether the first has all of it. */
let kept: { question: string; found: Entry[]; people: LeadLife['people']; today: string; marks: Marks; its: Closest | null }[] = [];
export function closest(question: string, life: LeadLife, marks: Marks): Closest | null {
  // two rules ask for them on the way of one question
  const had = kept.find((one) => one.question === question && one.found === life.found && one.people === life.people && one.today === life.today && one.marks === marks);
  if (had) return had.its;
  const its = closestOf(question, life, marks);
  kept = [{ question, found: life.found, people: life.people, today: life.today, marks, its }, ...kept].slice(0, 4);
  return its;
}
function closestOf(question: string, life: LeadLife, marks: Marks): Closest | null {
  const q = asWords(question);
  const words = q.split(' ');
  if (ofNoLine(question, q, life.today)) return null;
  const whos = whomIn(words, life, marks);
  const others = whos.filter(isNamed).slice(0, 3);
  const { things, short } = thingsIn(q, words, whos);
  if (!things.length) return null;

  // the lines each thing is in, by the words of the index
  const total = life.found.length || 1;
  const at = linesOfThings(things, life.found);
  // how much a word says: by how few lines have it, or another form of it
  const weight = at.map((lines) => { const same = [...lines.values()].filter((how) => how >= 0.8).length; return Math.min(8, Math.log(1 + total / (same || lines.size || 1))); });
  const measured = things.map(({ stem }) => MEASURED.test(stem));
  const number = HOW_MUCH.test(q);
  const single = !short && !NO_ONE_LINE.test(q) && (others.length > 0 || !ASKS_NAME.test(q)) && (words.length > 2 || !!others.length);
  const all = new Set<Entry>();
  at.forEach((lines, i) => { if (lines.size < Math.max(8, total * 0.08) || things.length === 1) for (const entry of lines.keys()) all.add(entry); else void weight[i]; });
  if (!all.size) return null;

  const hide = careHidden(marks, question, life.today);
  const days = /(?<!\p{L})(?:now|currently|сейчас|today|сегодня)(?!\p{L})/u.test(q) ? [] : dayAsked(question, life.today)?.groups.flat() ?? []; // "last month", "on Friday"
  const inTime = timeOf(q, life.today) ?? (days.length ? (day: string) => days.some((one) => day.startsWith(one)) : null);
  const mineOnly = !others.length && onlyOfMe(q);
  const asked = new Set(others.map(({ name }) => name));
  const scored: { entry: Entry; score: number; whole: boolean; same: boolean; named: boolean; part: number }[] = [];
  const full = weight.reduce((sum, one) => sum + one, 0);
  // the same words come up in line after line: each is held against what is asked once
  const known = things.map(() => new Map<string, number>());
  const like = (i: number, stem: string): number => {
    let how = known[i].get(stem);
    if (how === undefined) known[i].set(stem, (how = alike(things[i].stem, things[i].root, things[i].groups, stem)));
    return how;
  };
  for (const entry of all) {
    if (entry.day > life.today || NOT_LINES.has(entry.kind) || hide?.(entry)) continue;
    const told = entry.kind === 'chat' ? toldIn(entry.text) : null;
    const by = told?.by ?? null;
    const them = told?.group ? by : by ?? told?.to ?? null;
    if (them && (marks.quiet.has(them) || (marks.gone.has(them) && !asked.has(them)))) continue;
    if (inTime && !inTime(entry.day)) continue;
    const text = told ? `${told.words} ${told.mine}` : entry.text;
    const digits = /\d/u.test(text);
    const stems = wordsOnce(text); // the index has the name of the chat and the kind of the line too
    let score = 0;
    let missing = 0;
    let strong = 0;
    for (const [i, lines] of at.entries()) {
      const how = things[i].number ? (new RegExp(`(?<!\\d)${things[i].number}(?!\\d)`, 'u').test(text) ? 1 : 0) : (lines.has(entry) ? Math.max(0, ...stems.map((stem) => like(i, stem))) : 0) || (measured[i] && digits ? 0.55 : 0);
      if (!how) missing += 1;
      if (how >= 0.8) strong += 1;
      score += how * weight[i];
    }
    if (!score) continue;
    // who it is about: a line of theirs, to them, or one that names them
    let unnamed = 0;
    for (const who of others) {
      const theirs = !!told && (who.name ? (by === who.name || told.to === who.name) && !told.group : !!who.first && by !== null && sameName(firstOf(by), who.first));
      // "what does Kate do for a living" isn't told by my own "I inspect ladders for a living" to her
      const says = !theirs || !told || namesThem(who, told.mine) || /(?<!\p{L})(?:you|your|ты|тебя|тебе|тобой|тво\p{L}+|вы|вас|вам)(?!\p{L})/iu.test(told.mine) || !told.words || saysIt(told.words, things);
      if ((theirs && says) || namesThem(who, text)) score += 2; else unnamed += 1;
    }
    score -= unnamed * 2;
    // asked about me: my own words, and not a friend's about themselves
    const own = !told || told.mine !== '' || (others.length === 1 && by !== null && by === others[0].name && !OF_ME.test(q)); // of Marcus, what Marcus wrote counts
    const mineSays = !mineOnly || !told || saysIt(told.mine, things);
    if (!mineSays) score -= 2;
    if (number && digits) score += 1.2;
    if (entry.kind === 'searches') score -= 2.5;
    if (entry.kind === 'trip') score += 1;
    if (/\?\s*$/u.test(told ? told.mine || told.words : entry.text) && !(told?.mine && told.words)) score -= 1;
    const part = score / (full + others.length * 2);
    scored.push({ entry, score, part, same: strong === things.length, named: unnamed === 0, whole: single && missing === 0 && unnamed === 0 && mineSays && own && strong > 0 && entry.kind !== 'searches' && (!number || digits || measured.every((one) => !one))
      // the slowest of all comes last: whether it has happened, and whether it is somebody else's
      && !(PAST.test(q) && NOT_DONE.test(told ? told.mine || told.words : entry.text)) && !(mineOnly && !told && ofAnother(entry.text, life, marks)) });
  }
  if (!scored.length) return null;
  const oldest = /(?<!\p{L})(?:first|перв\p{L}+|впервые)(?!\p{L})/u.test(q);
  scored.sort((a, b) => Number(b.whole) - Number(a.whole) || (Math.abs(b.score - a.score) > 0.75 ? b.score - a.score : a.entry.day < b.entry.day ? (oldest ? -1 : 1) : a.entry.day > b.entry.day ? (oldest ? 1 : -1) : b.score - a.score));
  const [best] = scored;
  if (!best.whole && best.part < 0.42) return null;
  // one word that many lines have says nothing by itself
  // (asked about somebody only what is said by them or of them counts, and a figure of speech never does)
  const theirs = others.length ? new Set(scored.filter(({ named }) => named).map(({ entry }) => entry)) : null;
  // (counted only for a line that has all of it: nothing else asks how many there are)
  const fewest = (): number => Math.min(...at.flatMap((lines) => {
    const every = [...lines].filter(([entry]) => !theirs || theirs.has(entry));
    const figures = number ? every.filter(([{ text }]) => /\d/u.test(text)) : [];
    const some = figures.length ? figures : every; // "how much is my rent" isn't lost to the rent of an umbrella
    const n = some.filter(([{ text }, how]) => how >= 0.8 && !onlyAFigure(text)).length || some.length;
    return n ? [n] : [];
  }));
  const asks: Asks = { q, others, knows: knowing(life), things: things.map((thing) => ({ light: false, has: (text) => saysIt(text, [thing]) })) };
  return { asks, all: new Set(scored.filter(({ whole }) => whole).map(({ entry }) => entry)), same: new Set(scored.filter(({ whole, same }) => whole && same).map(({ entry }) => entry)), whole: best.whole && fewest() <= (things.length > 1 || others.length > 0 ? Math.max(4, total / 19) : Math.max(2, total / 147)), lines: scored.filter(({ whole, part }) => whole === best.whole && part > best.part * 0.7).slice(0, 6).map(({ entry }) => entry) };
}
export function saysIt(mine: string, things: Thing[]): boolean {
  const stems = wordsOnce(mine);
  const has = things.filter((thing) => (thing.number ? new RegExp(`(?<!\\d)${thing.number}(?!\\d)`, 'u').test(mine) : stems.some((stem) => alike(thing.stem, thing.root, thing.groups, stem) > 0))).length;
  return has >= Math.ceil(things.length / 2);
}

/** Whether a line has every word, and says something else with them. */
const elsewhere = ({ asks }: Closest, entry: Entry): boolean => onlyAFigureOf(asks, entry.text) || apartIn(asks, entry, entry.kind === 'chat' ? '' : /^\s*([^:\n]{2,60}):\s/u.exec(entry.text)?.[1]) !== null;
/** What is said when no rule had an answer: the line that has all of it, or the nearest ones and that they are only near. */
export function byClosest(question: string, reply: Extract<Reply, { kind: 'unknown' }>, life: LeadLife, marks: Marks): Reply | null {
  if (reply.settled) return null; // a rule looked at every line there is about it
  const found = closest(question, life, marks);
  if (!found) return null;
  const russian = ru.isCyrillic(question);
  if (found.whole) {
    // a figure of speech stands back for the next line that has all of it
    const all = [...found.all].slice(0, 12);
    const apart = new Set(all.filter((line) => elsewhere(found, line) || anotherDid(found.asks, line)));
    // what isn't told may still stand under the answer, when it is no turn of speech and nobody's private matter
    const shown = all.filter((line) => !apart.has(line) || !(onlyAFigureOf(found.asks, line.text) || bringsUp(question, line.text)));
    for (const line of all) {
      if (apart.has(line)) continue;
      const n = shown.indexOf(line);
      const said: Reply = { kind: 'answer', from: fromOf(line), say: phrase(line, russian), lines: shown.slice(n + 1, n + 4), rest: [], sure: true } as Reply;
      if (!quotesAside(question, said, life)) return said;
    }
  }
  return { ...reply, rest: found.lines };
}

/** Who somebody is, when it was, what they said and how much it is have rules of their own. */
const ONE_RULE = /^(?:who|when|what (?:did|have|do|am)|how|where (?:do|does) .+ live|кто|когда|сколько|что (?:сказал|говорил|писал)|как(?:ой|ая|ое) (?:у \p{L}+ )?класс)(?!\p{L})|(?<!\p{L})(?:жив[уе]\p{L}{0,2}|работа\p{L}*)(?!\p{L})/u;
/** What was, and when: any day of it may be meant. */
const OF_THEN = /(?<!\p{L})(?:когда|when|have|перв\p{L}+|first|был|была|было|были|did|was|were|had|last|прошл\p{L}+|последн\p{L}+|ago|назад|\d{4})(?!\p{L})/u;
/** A line told as the answer that has only a part of the question, or an old one of what is asked as it is now: the line that has all of it, the newest. */
export function secondLine(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply | null {
  if (reply.kind !== 'answer' || !['chats', 'note', 'mine', 'post', 'diary', 'calendar'].includes(reply.from)) return null;
  const day = dayIn(reply.say);
  if (!day || day.length !== 10) return null;
  const its = lineSaid(reply.say, day, life.found);
  if (!its) return null;
  const found = closest(question, life, marks);
  if (!found?.whole || found.lines[0] === its) return null;
  const [first, ...rest] = found.lines;
  if (elsewhere(found, first)) return null;
  const q = plainly(question);
  if (/[.»] (?:Значит|So)/u.test(reply.say) || !found.same.has(first)) return null;
  const now = !OF_THEN.test(q) && found.same.has(its) && first.day > its.day && /\d/u.test(first.text) && /\d/u.test(its.text);
  if (!now && (found.all.has(its) || reply.from === 'calendar' || ONE_RULE.test(q) || dayAsked(question, life.today))) return null;
  const said: Reply = { ...reply, from: fromOf(first), say: phrase(first, ru.isCyrillic(question)), lines: rest.slice(0, 3), rest: [], sure: true } as Reply;
  return quotesAside(question, said, life) ? null : said;
}
const beginsWith = (text: string): string => text.replace(/[.!?…]+$/u, '').split(' ').slice(0, 6).join(' ');
/** Whether what is told is this line. "ok", "?" and «да» say it only in their quotes and with my answer to them: "yes" is in "Omar Reyes" too. */
export const saidIn = (say: string, entry: Entry): boolean => {
  const told = entry.kind === 'chat' ? toldIn(entry.text) : null;
  if (told?.words && told.mine && told.words.length < 6) return (say.includes(`“${told.words}”`) || say.includes(`«${told.words}»`)) && (say.includes(beginsWith(told.mine)) || !/I answered|мой ответ/u.test(say));
  const text = told ? told.words || told.mine : entry.text;
  return text.length > 2 && say.includes(beginsWith(text));
};
/** The line of a day that is told. Two chats of one day may begin with "good morning": then it is the one with my answer in it too. */
export function lineSaid(say: string, day: string, found: Entry[]): Entry | undefined {
  let first: { entry: Entry; words: string } | undefined;
  for (const entry of found) {
    if (entry.day !== day) continue;
    const told = entry.kind === 'chat' ? toldIn(entry.text) : null;
    if ((first && beginsWith(told?.words ?? '') !== first.words) || !saidIn(say, entry)) continue;
    if (!told?.mine || say.includes(beginsWith(told.mine))) return entry;
    first ??= { entry, words: beginsWith(told.words) };
  }
  return first?.entry;
}

/** "Who do I hate?" told by a friend's "I hate Mondays": a question about me and a line where only somebody else says it, and not of me. */
export function onlyTheirs(question: string, reply: Reply, life: LeadLife, marks: Marks): Entry | null {
  if (reply.kind !== 'answer' || reply.from !== 'chats') return null;
  const q = plainly(question);
  if (!/(?<!\p{L})(?:я|i)(?!\p{L})/u.test(q) || /(?<!\p{L})(?:мне|меня|мной|me|say|said|tell|told|сказал\p{L}*|писал\p{L}*|говорил\p{L}*)(?!\p{L})/u.test(q) || whosIn(q.split(' '), life, marks).some(({ me }) => !me)) return null;
  const day = dayIn(reply.say);
  const its = day ? life.found.find((entry) => entry.day === day && entry.kind === 'chat' && saidIn(reply.say, entry)) : undefined;
  const told = its && toldIn(its.text);
  if (!its || !told || !told.words || /\?\s*$/u.test(told.words) || /(?<!\p{L})(?:you|your|youre|u|ur|ты|тебя|тебе|тобой|тво\p{L}+|вы|вас|вам|ваш\p{L}*|we|our|us|мы|наш(?![её]?л)\p{L}*|нас|нам)(?!\p{L})/iu.test(told.words)) return null;
  const asked = q.split(' ').filter((word) => !EMPTY.has(word)).flatMap((word) => stemsOf(word));
  const mine = stemsOf(told.mine);
  return asked.length && !asked.some((stem) => mine.some((one) => alike(stem, rootOf(stem), GROUPS.filter((group) => inGroup(stem, group)), one) > 0)) ? its : null;
}

/** "Why am I sad in winter?" told by "the worst week for umbrellas", «какая поездка была следующей» by "next year I'll answer in time": no word
 * that is asked about stands in the line of mine, only one near it. */
export function hardlyAbout(question: string, reply: Reply, life: LeadLife, marks: Marks): Entry | null {
  if (reply.kind !== 'answer' || reply.sure || !['mine', 'post', 'diary', 'note'].includes(reply.from)) return null;
  const q = plainly(question);
  const day = reply.day ?? dayIn(reply.say);
  const its = day ? life.found.find((entry) => entry.day === day && entry.kind !== 'chat' && saidIn(reply.say, entry)) : undefined;
  // a time is told by what is written from it, leaving a job by its last week (aside.ts), and a line in my other language by its meaning (ask.ts)
  if (!its || LEFT_WORK.test(q) || ru.isCyrillic(q) !== ru.isCyrillic(its.text)) return null;
  const why = /^(?:why|почему|зачем|отчего) /u.test(q);
  const whos = whomIn(q.split(' '), life, marks).filter(({ me, name, kin }) => !me && (name || kin));
  const asked = q.split(' ').filter((word, n) => !whos.some(({ from, to }) => n >= from && n <= to) && !EMPTY.has(word) && (why || !OF_A_TIME.test(word)) && (!DOING.has(word) || (/^(?:start|begin|end)/u.test(word) && /(?<!\p{L})(?:did|have|do) i (?:start|begin|end)/u.test(q)))).map((word) => stemsOf(word)).filter((stems) => stems.length > 0);
  if (!asked.length && (whos.length || OF_A_TIME.test(q))) return reply.otherTime && !whos.length ? its : null; // "What did I do in 2021?": any line from then
  const said = stemsOf(its.text);
  const strong = asked.map((stems) => Math.max(0, ...stems.flatMap((stem) => said.map((one) => alike(stem, rootOf(stem), GROUPS.filter((group) => inGroup(stem, group)), one)))));
  return (asked.length ? strong.every((n) => n < 0.8) && strong.filter((n) => n > 0).length < Math.min(2, asked.length) : HOW_IT_WAS.test(q)) ? its : null;
}
/** "How much is the rent?" told by "I rented a cello", "how much was the cello" by its new string: a price has a number in it, or says that there is none. The line, which is
 * only near then. */
export function noPrice(question: string, reply: Reply, life: LeadLife): Entry | null {
  if (reply.kind !== 'answer' || !['chats', 'mine', 'post', 'diary', 'note', 'calendar'].includes(reply.from) || !ASKS_PRICE.test(plainly(question))) return null;
  const day = reply.day ?? dayIn(reply.say);
  const its = day ? lineSaid(reply.say, day, life.found) : undefined;
  return its && !/\d/u.test(its.text) && !A_PRICE.test(its.text) ? its : null;
}
/** "Where do my parents live?" told by my own homes: whether a reply is about me where only somebody else is asked about. */
export function onlyMyHome(question: string, reply: Reply): boolean {
  const q = plainly(question);
  return reply.kind === 'answer' && (reply.from === 'counted' || reply.from === 'data') && THEIR_HOME.test(q) && !/(?<!\p{L})(?:i|we|me|us|our|я|мы|нам|нас|меня|наш(?![её]?л)\p{L}*)(?!\p{L})/u.test(q) && MY_HOME.test(reply.say);
}
const THEIR_HOME = /^(?:(?:so|and|but|ok|okay|а|и|ну) )*(?:(?:where|(?:what|which|in what|in which) (?:city|town|country|place|state|neighborhood|part of \p{L}+)) (?:do|does|did|is|are|was|were) .+ (?:live|living|stay|staying|based|reside)(?!\p{L})|(?:где|в как(?:ом|ой) (?:городе|стране|районе|месте)) (?:.+ )?(?:жив[еу]т|жил[аи]?|проживал?[аи]?\p{L}*)(?!\p{L}))/u;
const MY_HOME = /^(?:(?:From|In|Since|Until|As of) .{0,90}?,? I (?:have )?lived? in |I (?:have )?lived? in |(?:С|В|До|На) .{0,60} (?:мой дом был|я жив[уе]|я жил[аи]?) |Мой дом |Я жив)/u;
/** "When did my friends visit?" told by a trip of mine, "where did Anna go on vacation" by our last message, "did Anna go to Japan" by my packing list with her name in it:
 * where somebody else went is told by a line that says they went. True when nothing here is about that, or the line that is only near. */
export function onlyMyTrip(question: string, reply: Reply, life: LeadLife, marks: Marks, /** whom the question names, also in the other alphabet */ person: string | null): Entry | true | null {
  const q = plainly(question);
  const theirs = reply.kind === 'answer' ? (THEY_WENT.exec(q) ?? THEY_WENT_RU.exec(q))?.[1].trim() : undefined;
  if (reply.kind !== 'answer' || !theirs || /(?<!\p{L})(?:i|we|us|you|it|this|that|there|я|мы|мной|нами|ты|это)(?!\p{L})/u.test(theirs)) return null;
  // «когда был отпуск», "when did the package come": a person has to be named
  const who = whomIn(theirs.split(' '), life, marks).find(({ me, name, kin }) => !me && (name || kin));
  const first = !who && person ? person.split(' ')[0] : null;
  if (!who && !first && !SEVERAL.test(theirs)) return null;
  const about = (text: string) => (who ? namesThem(who, text) : first ? text.includes(first) : SEVERAL.test(plainly(text)));
  if (reply.from === 'trips' || /^(?:Trip to|My last trip|I was in|Поездка)/u.test(reply.say)) return reply.lines.some(({ text }) => about(text)) ? null : true;
  if (/^(?:The last message between|Последнее сообщение между)/u.test(reply.say)) return true;
  if (!['note', 'post', 'diary', 'mine'].includes(reply.from)) return null;
  const day = reply.day ?? dayIn(reply.say);
  const its = day ? lineSaid(reply.say, day, life.found) : undefined;
  if (!its || (about(its.text) && /(?<!\p{L})(?:in|at|в|на) \p{Lu}/u.test(its.text))) return null; // «Аня в Тбилиси»
  return !WENT.test(its.text.replace(/day trips?/giu, '')) ? its : null;
}
const SEVERAL = /(?<!\p{L})(?:(?:friends|parents|grandparents|kids|children|siblings|cousins|neighbors|relatives|family|in laws)|(?:друзья|подруги|родители|дети|соседи|родственники|родные))(?!\p{L})/u;
const THEY_WENT = /^(?:(?:so|and|but|ok|okay) )*(?:(?:when|where|how often|how many times|what year|which year) )?(?:did|does|do|has|have) (.+?) (?:(?:last|ever|once|just|also|all|both) )*(?:visit(?:ed)?|come|came|go|gone|been|travel(?:l?ed)?|fly|flown)(?!\p{L})/u;
const THEY_WENT_RU = /^(?:(?:а|и|ну) )*(?:(?:когда|куда|где|как часто|сколько раз) )?((?:\p{L}+ ){1,3})(?:(?:последний раз|уже|когда нибудь) )*(?:приезжал[аи]?|приехал[аи]?|приходил[аи]?|ездил[аи]?|съездил[аи]?|летал[аи]?|был[аи]?|побывал[аи]?|гостил[аи]?)(?!\p{L})/u;
const WENT = /(?<!\p{L})(?:went|going|goes|gone|flew|fl(?:ies|ying)|landed|arriv\p{L}+|moved|visit\p{L}*|(?:is|are|was|were|'s) in|back from|left for|off to|trip|drove|travel\p{L}*|came|come|coming|stay\p{L}*|here|поеха\p{L}+|уеха\p{L}+|улет\p{L}+|прилет\p{L}+|приех\p{L}+|приезж\p{L}+|езд\p{L}+|был[аи]? в|гост\p{L}+|вернул\p{L}+|верну\p{L}+)(?!\p{L})/iu;
/** "What's my address?" told by "the address of the old house": an address has a number in it. The line, which is only near then. */
export function noAddress(question: string, reply: Reply, life: LeadLife): Entry | null {
  if (reply.kind !== 'answer' || !['chats', 'mine', 'post', 'diary', 'note', 'calendar'].includes(reply.from) || !ASKS_ADDRESS.test(plainly(question))) return null;
  const day = reply.day ?? dayIn(reply.say);
  const its = day ? lineSaid(reply.say, day, life.found) : undefined;
  return its && !/\d/u.test(its.text) ? its : null;
}
const ASKS_ADDRESS = /^(?:(?:what is|what's|whats|what was) )?(?:my|our) (?:\p{L}+ )?address$|^(?:какой (?:у (?:меня|нас) |мой |наш )(?:\p{L}+ )?адрес|(?:мой|наш) (?:\p{L}+ )?адрес)$/u;
/** "Who is coming tomorrow?" told by the book "Tomorrow and Tomorrow and Tomorrow": who comes, calls or is there is no title. */
export function onlyATitle(question: string, reply: Reply, life: LeadLife): Entry | null {
  if (reply.kind !== 'answer' || reply.from !== 'data' || reply.sure || !WHO_COMES.test(plainly(question))) return null;
  return life.found.find((entry) => (entry.kind === 'book read' || entry.kind === 'watched') && reply.say.includes(entry.text)) ?? null;
}
const WHO_COMES = /^(?:(?:so|and|but|ok|okay|а|и|ну) )*(?:who(?:'s| is| all is|s| will| was| did| do| does)? (?!.*(?:wrote|author|written|direct|star|play|read|book|movie|show|watch))|кто (?!.*(?:написал|автор|режисс|снял|играл|читал|книг|фильм|сериал)))/u;
const ASKS_PRICE = /^(?:(?:so|and|but|ok|okay|а|и|ну) )*(?:how much (?:is|was|are|were) (?!i |we |he |she |they |you |it$)(?:(?:my|our|the|a|an|this|that|his|her|their) )?\p{L}+(?: \p{L}+){0,5}$|how much (?:does|do|did|will|would) .+ cost|how much (?:do|did|am|have|has) (?:i|we) (?:already |ever )?(?:pay|paying|paid|owed?|earn(?:ed)?|make|made|saved?|spent|spend)(?!\p{L})(?! (?:time|of my time))|what (?:does|did) .+ cost|what(?:'s| is|s) (?:the|my|our) (?:rent|price|salary|cost)|сколько (?:я |мы )?(?:стоит|стоил\p{L}*|стоят|плачу|платим|платил\p{L}*|заплатил\p{L}*|зарабатыва\p{L}+)|почем )/u;
const A_PRICE = /(?<!\p{L})(?:free|nothing|hundred|thousand|grand|million|bucks|dollars?|euros?|pounds?|бесплатно|даром|сто|двести|триста|пятьсот|тысяч\p{L}*|миллион\p{L}*|рубл\p{L}*|долларов|евро)(?!\p{L})|[$€£₽]/iu;
export const LEFT_WORK = /(?<!\p{L})(?:write|wrote|written|writing|diary|что (?:я )?(?:\p{L}+ )?писал\p{L}*|дневник\p{L}*|quit|quitting|leave|left|leaving|resign\p{L}*|chang(?:e|ed|ing) (?:my )?(?:jobs?|work)|уволил\p{L}*|уш(?:ла|ел|ли)|сменил\p{L}*|бросил\p{L}*)(?!\p{L})/u;
/** "How was 2021", «чем я занималась», "what was I up to": asks for nothing but what was then. */
export const DOING = new Set(`look looked ask tell happy happier happiest sad mood moods feeling настроение настроения счастлива счастлив грустно up doing went going was were like happening half late early mid middle beginning start end part whole ago last past happens занималась занимался занимались происходило творилось делала делал делали делаю
начале конце середине половине one two three four five six seven eight nine ten couple few notes note posts post photos entries lines anything everything заметки посты фото записи один два две три четыре пять
прошлом прошлого прошлой прошлое прошлую позапрошлом тому каким какой какая какое провела провел прошел прошла прошло прошли там тогда`.split(/\s+/u));
export const OF_A_TIME = /\d|(?<!\p{L})(?:jan\p{L}*|feb\p{L}*|march|april|may|june|july|aug\p{L}*|sep\p{L}*|oct\p{L}*|nov\p{L}*|dec\p{L}*|spring|summer|fall|autumn|winter|year|month|week|weekend|yesterday|today|before|after|since|until|ago|январ\p{L}+|феврал\p{L}+|март\p{L}*|апрел\p{L}+|ма[йяе]|июн\p{L}+|июл\p{L}+|август\p{L}*|сентябр\p{L}+|октябр\p{L}+|ноябр\p{L}+|декабр\p{L}+|весн\p{L}+|лет(?:о|ом|а|у)|осен\p{L}+|зим\p{L}+|год\p{L}*|месяц\p{L}*|недел\p{L}+|вчера|сегодня|назад|после|до|с тех пор)(?!\p{L})/u;
/** «Когда мне было хорошо?»: not "good news: there is bread". */
const HOW_IT_WAS = /(?<!\p{L})(?:мне (?:бы(?:ло|вало) )?(?:очень |так )?(?:хорошо|плохо)|i (?:feel|felt|am|was) (?:so |very |really )?(?:good|bad))(?!\p{L})/u;

/** What a clause is about, without the words that say nothing. */
export const contentOf = (text: string): string[] => plainly(text).split(' ').filter((word) => !EMPTY.has(word)).map((word) => stemsOf(word)[0]).filter((stem) => !!stem);
/** The lines that may have one word of a question in their own words, by the index. */
export function linesLike(stem: string, found: Entry[]): Entry[] {
  const root = rootOf(stem);
  return [false, true].flatMap((chats) => linesWith(found, [...wordsIn(found, chats)].filter((one) => alike(stem, root, [], one) >= 0.8), chats));
}
/** How many of these a line has, in its own words. */
export function strongIn(content: string[], text: string): number {
  const said = stemsOf(text);
  return content.filter((stem) => said.some((one) => alike(stem, rootOf(stem), [], one) >= 0.8)).length;
}
