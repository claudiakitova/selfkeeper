// What is over, by my own words, so that it never comes up by itself as if it weren't: someone who has died, or a pet
// ("Grandpa's funeral" in my calendar, "Rex died", «дедушка умер»), and what someone and I ended ("We broke up",
// "Divorced", "Leo moved out"). Without it Today would say "Grandpa turns 94", People "Write to Mom" and My 2027 "12 years
// since I got married" to someone who wrote the rest down and marked nothing. It only ever leaves something out. Nothing of it
// is said, kept or shown: a line can be read wrong. With a name in it, or about my family, more is left out rather than less. "She
// is gone. I held her hand." names nobody: then it is whoever of my family went silent around that day, and somebody else only as
// far as lostIn says.
//
// The lines are my notes, calendar, posts, diary and Keep, what I wrote in my chats, never what others wrote there, and what
// I wrote on the app's own pages: a dread ("Mom's funeral"), a wish, something on my list, the line about a day (mine.ts).
//
// This is the one place that knows what I lost. `withDied` puts a silent mark on everyone it means, which everything that
// brings people up asks for (same.ts: maybeGone); `over` answers about a name or a date; `diedLately` says whether there was a
// death in the last three months. My lines are read once for a life, and my words on the app's pages only when one of
// them changed.
//
// Phone-only.

import { addDays, pad } from './dates.ts';
import { lossesFor, lossesOf, mayBe, mayTell, type Loss } from './farewell.ts';
import { atOnce, eachOf } from './insteps.ts';
import { closeOne, isCloseWord, kinOf, kinWords, relationOf } from './kin.ts';
import type { Life, Note, Person } from './life.ts';
import { diedSo, partedSo, WAS_FOUND } from './lostwords.ts';
import { mineKey, said, type Mine } from './mine.ts';
import { alsoCalled, isGone, oldNames } from './people.ts';
import type { FileLife } from './readers.ts';
import { ofTheLiving, WISHES_ONE, type Alike } from './namesake.ts';
import { myMessages } from './said.ts';
import { maybeGoneKey } from './same.ts';
import { casefold } from './text.ts';
import { hurtSo, TURNED_TO, type Hurting, type Known as Knows } from './hurtwords.ts';
import { goneWhen } from './thisday.ts';
import { ofPerson, wordOf } from './names.ts';
import { anothers, CASES, deathIn, DROPS, formsOf, ofItsTitle, sinceThey, them, unasked, type Them } from './whose.ts';
import * as ru from './words.ts';

/** `fear`: I wrote it down as something I dread, which hasn't happened by itself. `post`: I wrote it for others to read, and that is
 * often a poem, a song or the news. */
type Line = { day: string; text: string; chat: boolean; fear?: boolean; post?: boolean };
/** A line that may tell of a death, by the sentences of it that do (`near`, in the `words` of them). What it says is only worked out when somebody
 * is asked about whose name is in it, and once: most of them are about the end of a film. `died`, `farewell` and `so` say that somebody died,
 * `hint` only when they went silent then ("Christmas without Mom"), `nobody` that it may be of someone it doesn't name,
 * `child` that one wasn't born. `open`: whether it can be `nobody` at all. */
type Death = Line & { near: string; may: string; words: Set<string>; open: boolean; died: (who: Them) => boolean; farewell: Names; so: Names; hint: Names; nobody: () => boolean; child: () => boolean };
type Names = (forms: Set<string>) => boolean;
/** A line about a parting. `names`: every name in it. `from`: whom it says I parted from, `maybe` who may be meant, each as a first
 * name and the word after it, `likely` whom, when we were that close ("Leo ended it"), `silent` with whom I only don't talk any more. `soft`: only the name in it says of whom. `nobody`: it names no one ("We broke up"). `out`: somebody moved out, which ends something only
 * when we lived together. */
type Named = [first: string, last: string | null];
type Parting = Line & { names: string[]; from: Named[]; maybe: Named[]; likely: Named[]; silent: Named[]; soft: boolean; nobody: boolean; out: boolean };
/** A line that says somebody hurt me (hurtwords.ts). */
type Hurt = Line & Hurting;
/** What some of my lines say: the deaths, by each word of such a line too, the partings, and who hurts me. */
type Said = { shorts: [short: string, fulls: string[]][] | null; hurts: Hurt[]; deaths: Death[]; byWord: Map<string, Death[]>; begin: Map<string, string[]>; like: Map<string, string[]>; asked: Map<string, Asked | null>; parted: Parting[] };
/** Someone as my lines may write them, and all the forms of it. */
type Asked = {
  who: Them;
  /** every word that may lead to a line about them, their last name too */
  forms: Set<string>;
  /** what names them by itself */
  first: Set<string>;
};
export type Over = {
  /** Whether a line of mine says that they died. `names` are all they go by, and `alive` the last day they surely were: with
   * a message of theirs long after that line, it was about somebody else. */
  died: (names: string[], alive?: string) => boolean;
  /** Whether what a line of mine from that day tells of ("Met Leo", "Got married") has ended since. */
  ended: (day: string, text: string) => boolean;
  /** The deaths my lines tell of in other words than "died" (farewell.ts). */
  losses: () => Loss[];
  /** Whether the birthday under this name, on that day of a year ("05-14"), is of somebody who has died, and not of a namesake who lives (namesake.ts). */
  bornGone: (who: string, alive?: string, on?: string) => boolean;
};

const fold = (word: string) => casefold(word).replace(/ё/gu, 'е');
const wordsOf = (text: string) => text.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) ?? [];

// ---------- someone who died ----------

/** The words a line about a death or a parting has, in small letters, and what it may tell of then: `d` that someone died, `f` a
 * farewell, `h` a hint, `n` a death with nobody named, `c` a child who wasn't born, `p` a parting, `o` other words for one, `s` a death and `w` a parting said without the word for it (lostwords.ts), `v` that somebody hurts me. The
 * last two are what stands right before the word or right after it, one of them at least, where the word alone is too common. */
type Sign = [words: string, kinds: string, before?: RegExp | null, after?: RegExp];
const THINGS = /flat|apartment|house|home|room|things|clothes|closet|papers|phone|account|number|pension/;
const ENDS = /^(?:[^a-zа-яё]|$)/;
const IN_MINE: Sign[] = [
  ['died|funeral|burial|buried|умер|сконча|погиб|похорон|поминк', 'dn'], ['memorial|смерт', 'd'], ['death', 'dn', null, ENDS], ['lost', 'dnc', null, ENDS], ['не стало', 'dn'],
  ['passed', 'dfn', null, /^(?:[^a-z ]|$| (?:away|on|last|this|in|at|yesterday|today|peacefully))/], ['dead|gone|goodbye|farewell|coffin', 'fno', null, ENDS], ['good bye|ashes|eulogy|obituar|cremat|headstone', 'fn'], ['grave|прах', 'fn', null, ENDS],
  ['wake', 'fn', null, /^(?![a-z]|[ -]up)/], ['heaven', 'fn', /in $/], ['peace', 'fn', /(?:in|at) $/], ['r.i.p|rip', 'f', null, ENDS], ['rest easy|rainbow|прощай|усыпи', 'f'], ['memory', 'f', null, /^ of/], ['let|letting', 'f', null, /^ (?!me |us |it |the )(?:[^ ]+ ){1,3}go(?![a-z])/],
  ['put|putting', 'f', null, /^ .*(?:to sleep|down)/], ['no longer', 'fnp', null, /^ (?:with us|together|breathing)/], ['no longer', 'h', null, /^ here(?![a-z])/], ['памят', 'f', /(?:светлая|вечная) $/, /^и /], ['царств', 'f', null, /^[а-яё]* небес/], ['больше нет|уже нет', 'fn'],
  ['breath|breathing', 'n', /(?:last|stopped|longer) $/], ['жизни', 'n', /из $/], ['дней', 'n', /(?:9|40|девять|сорок) $/],
  ['without', 'hn', /(?:christmas|birthday|new year(?:'s)?(?: eve)?|thanksgiving|easter|life|first [a-z]+) $/], ['without', 'h', /(?:years?|months) $/], ['без', 'hn', /(?:праздник|рождеств[а-яё]*|рождения|год|жизнь|перв[а-яё]+ [а-яё]+) $/],
  ['clear|empty|sort|cancel', 'h', THINGS, THINGS], ['miss|missing', 'h', null, /^ .*(?:so much|every day|forever)/], ['miscarr|stillb|heartbeat|losing|выкидыш|сердцебиени', 'c'], ['потерял', 'c', null, /реб|малыш/],
  ['divorc', 'po', null, /^(?!(?:e|ed|ing)? from (?:reality|sense|logic|facts?|time|sleep|coffee|sugar|work|the (?:world|grid|news|internet|kitchen)|my (?:phone|bed|desk|job|sofa|couch|laptop|diet|feelings|body|life)))/], ['dumped', 'po', null, /^(?! (?:the|my|all|some|a|an|it|out|water|trash|everything|this|that)(?![a-z]))/], ['broke|break', 'po', null, /up|off/], ['split', 'p', null, /^(?:ting)? (?:up|from|with)/], ['separat', 'p'], ['over', 'po', /(?:s|re|be|g[eo]t|(?:gett|be)ing) $/, /^ (?:between|with)/], ['called', 'po', null, /off/],
  ['расста|разош|расход|развод|развож|развел|развёл', 'p'], ['бросил', 'p', null, /^[аи]? меня/], ['ушел|ушёл|ушла', 'pn', null, /^ (?:от меня|из жизни)/], ['left', 'po', null, /^(?:[.,!;:\n]|$| me| for good| [a-zа-яё]+(?:[.,!;:\n]|$| for good))/],
  ['moved|moving', 'o', null, /^ (?:out|on from)/], ['move on from|walked out|leaving|leaves me|съехал|забыть', 'o'], ['ended|ending', 'o', null, /^ .*with/], ['done with|finished with|through with', 'o', null, /^ /],
];
/** What lostwords.ts knows, in my own lines and in what I wrote to a friend. Whole beginnings here, not one common word ("last", "over",
 * «нет») with a look around it: the phone would stop at each of those. */
const each = (firsts: string, thens: string) => firsts.split('|').flatMap((first) => thens.split('|').map((then) => `${first} ${then}`)).join('|');
const SAID_PLAINLY: Sign[] = [
  [each("didn't|did not|never", 'wake|woke|make it|survive|pull through'), 's'], [each('heart', 'just|has|had|finally|suddenly|simply'), 's', null, /^ .*(?:stopped|gave|failed)/], [each('heart', 'stopped|gave|failed'), 's'], ['body gave|slipped away|succumbed|perished|killed|murdered|drowned|overdosed|hanged|resuscitate|stopped breathing', 's'],
  [each('took|drew|breathed', 'his last|her last'), 's'], ['took his own life|took her own life|left this world', 's'], ['left us', 's', null, ENDS], ['lost', 's', null, /^ (?:his|her|the) .*(?:battle|fight)/], [each('went', 'peacefully|quietly|in h|to heaven|to be with'), 's'],
  ["angels|better place|brain dead|pronounced dead|among us", 's'], ['rest', 's', /to $/, /^ie/], ['no more', 's', /(?:is|.s) $/], ["with god|with jesus|with the lord", 's'], ['alive|with us', 's', /(?:n.t|not|longer|here) $/], ['save|revive', 's', /(?:n.t|not|to) $/],
  [each('cancer|covid|war|fire|flood|virus|disease|stroke|attack', 'took|has taken'), 's'], [each('closed', 'his eyes|her eyes'), 's'],
  ['сердц', 's', /(?:остановил|не выдерж|отказал|биться)[а-я]* $/, /^е .*(?:останов|не выдерж|отказ|перестал)/], [each('не', 'проснул|спас|откачал|довезли|удалось спас|смогли спас|успели спас|стало|выжил|пережил'), 's'], [each('спасти', 'не|уже не'), 's'], ['отмучил|упокоил|преставил|повесил|застрелил|покончил|в живых|на свете|на этом свете|насмерть|убили|убит|утонул|последний вздох|последний путь', 's'],
  ['ушел|ушёл|ушла', 's', null, /^[ .,!…].*(?:от нас|из жизни|навсегда|в мир|в лучший|на небеса|к богу|вслед|во сне|спокойно|мирно|легко|без |ей |ему |е[её] |его |царств|светлая|вечная|не )/], [each('отошла|отошёл|отошел', 'в'), 's'], ['покинул', 's', null, /^[аи]? (?:нас|этот)/], ['больше нет|уже нет|нами нет|нет больше', 's'],
  [each('перестал|перестала|перестали', 'дышать'), 's'], ['сгорел', 's', null, /^[аи]? от/], ['разбил', 's', null, /^(?:ся|ась|ись) в/], ['проиграл', 's', null, /рак/], [each('рак|болезнь|инсульт|инфаркт|ковид|война|вирус', 'забрал|унес'), 's'], ['потерял', 's', null, /^[аи]? [а-яё]/],
  // partings
  ['together|married|dating|living|seeing each', 'w', /(?:not|n.t|longer|been) $/], ['couple|item', 'w', /(?:not|n.t|longer|been) an? $/], ['my ex', 'w', null, /^(?![a-z])/], ['called it|parted ways|separate ways|walked out|broke it|broke things|someone else|somebody else|love me|loving me|want me|want to be with me|filed for', 'w'], [each('ended', 'it|things|our'), 'w', null, ENDS],
  [each('decided to', 'split|separate|part|divorce|get div|break|end'), 'w', /and i (?:[a-z]+ )?$/], ['over|history|through|finished|done'.split('|').flatMap((word) => ['.', ',', '!', ';', ':', '\n', ...each(' ', 'with|for good|today|yesterday|tonight|last|this|because').split('|').map((then) => then.slice(1))].map((then) => word + then)).join('|'), 'w', /(?:(?:i|we|it|that)(?: (?:are|is|was|were)|.s|.re|.m)|all|finally|now|officially|really|already|both) $/], ['done with me', 'w'],
  ['left|leaving', 'w', /(?:^|[^a-z])i(?:.ve|.m| have| am)? (?:[a-z]+ )?$/, /^ (?:for |me(?![a-z]))/], ['broke up with me', 'w'], [each('packed', 'his|her'), 'w'], [each('wants', 'a divorce|out|to break|to split|to separate|to end|to be|to just be|us to'), 'w'], ['kicked|threw', 'w', null, /^ .* out/],
  [each('не', 'вместе|пара|муж|живём|живем|встречаемся|любит'), 'w'], [each('больше не|уже не', 'меня'), 'w'], ['разбежал|разъехал|покончено|разлюбил|бывш', 'w'], [each('решили', 'разой|расст|разъех|развес|разбеж|пожить'), 'w'], ['кончено|закончено|закончилось|кончилось', 'w', /вс[её] (?:[а-яё-]+ )?$/], ['бросил|выгнал', 'w'], ['ушел|ушёл|ушла|ухожу|уходит', 'w', /от меня (?:[а-яё-]+ )?$/, /^(?:[.!…]|$| (?:от |к друг|из семьи|насовсем|навсегда))/],
  ['порвал', 'w', null, /^[аи]? со? /], ['собрал', 'w', null, /^[аи]? .*(?:вещи|чемодан)/], ['съехал', 'w', null, /^а?(?![а-яё])/], ['на развод', 'w'], [each('встретил|встретила|нашел|нашёл|нашла', 'друг|себе друг'), 'w'], [each('хочет|предложил|предложила', 'развод|развест|расст|разой|остаться друз'), 'w'],
  ['ran away|escaped', 'w', null, /^ from/], ['fled', 'w'], ['coming back', 'w', /(?:not|never|n.t) $/], ['сбежал|убежал', 'w', null, /^[аи]? от /], ['вернется|вернётся', 'w', /не $/],
  ['orphan|сирот|осирот|left without|both gone|both dead|no mom|no mum|no dad|no mother|no father', 's'], ["don't have|do not have", 's', null, /^ .*any ?more/], ['machines|life support|ventilator|respirator|отключил', 's'], [each('остались|осталась|остался|теперь', 'без'), 's'],
  ['no more', 'w', /and i are $/], ['thing of the past', 'w'], ['end of', 'w', null, / and me(?![a-z])|^ me and /], ["that's it", 'w', /and i[.,:]* $/], ['another woman|another man|another girl|another guy', 'w'],
  [each('took|got|moved|collected|picked up|came for|came to get|came to collect', 'his|her|all his|all her'), 'w', null, /^ (?:things|stuff|clothes|bags|belongings)/], ['asked|told', 'w', null, /^ .* to (?:leave|move out|get out|pack)/],
  ['все|всё'.split('|').flatMap((word) => ['.', '!', '…', '\n', ', конец', ' конец', ', хватит', ', точка'].map((then) => word + then)).join('|'), 'w', /(?:^|[^а-яё])со? [a-zа-яё-]+(?:,| [-–—])? $/], ['забрал|вывез', 'w', null, /^[аи]? .*(?:вещи|одежду|чемодан|и уш|, уш)/], ['попросил|велел', 'w', null, /^[аи]? .*(?:уйти|съехать|вещи)/], ['выставил', 'w'],
  [each('теперь|живет|живёт|спит', 'с другой|с другим'), 'w'], ['talk|speak|touch', 'w', /(?:n.t|not|longer|stopped)(?: really)?(?: on| in)? $/], ['общ|разговар', 'w', /(?:не|перестал[аи]?)(?: со мной)? $/],
];
/** Whoever hurts me. "A bit" is everywhere, so what follows it is in the word itself. */
const HURTS: Sign[] = [
  ['hit|beat|kick|push|shov|grab|drag|slam|attack|burned|burnt|burns|smack|backhand|headbutt|knocked|held|smashed|banged|bashed|whip|belted', 'v', null, /^[a-z]* (?:.{0,12} )?(?:me|by|my)(?![a-z])/], ['bit me|bit my|bites me|bites my', 'v', null, ENDS], ['locked|locks', 'v', null, /^ me/], ['chok|strangl|slap|punch|rape|raping|stab|assault|abuse|molest|pinned|spat', 'v'], ['kill|hurt', 'v', null, /^s? me(?![a-z])/],
  ['threw|throws', 'v', null, /^ (?:me|my|.{1,30} (?:at|on) me)(?![a-z])/], ['throat|wrist|knife|threaten|black eye|bloody nose|bloody lip|find me|hurting me|twisted my|twists my', 'v'], ['neck', 'v', /my $/], ['forced', 'v', null, /^ (?:himself|herself|me)(?![a-z])/],
  ['broke my|breaks my', 'v', null, /^ (?:[a-z]+ )?(?:wrist|arm|nose|jaw|rib|finger|hand|leg|tooth|teeth|collarbone|cheekbone|skull|bone)/], ['raised|raises', 'v', null, /^ (?:his|her|a|the) (?:hand|fist)/], ['let me|lets me', 'v', /(?:n.t|never) $/], ['gun|razor', 'v', null, /^ (?:to|at|on|against) (?:me|my)(?![a-z])/],
  ['afraid|scared|terrified|frightened', 'v', null, /^ of /], ['restraining|protective order|protection order|shelter', 'v'], ['reported', 'v', null, /^ .*police/],
  ['fist|hands on|hand on|cigarette|cigarettes', 'v', null, /^s? ?(?:[a-z]+ ){0,3}m[ey](?![a-z])/],
  ['прижег|прижёг|прижига|впечатал|хлестал|выпорол|порол|ремнем|ремнём', 'v'], ['врезал|вмазал|влепил|двинул|заехал|съездил|зарядил', 'v', /мне (?:[а-яё]+ )?$/], ['врезал|вмазал|влепил|двинул|заехал|съездил|зарядил', 'v', null, /^а? мне(?![а-яё])/], ['затуш|потуш|тушил|тушит', 'v', null, /^[а-яё]* .*(?:меня|мне|мо[а-яё]{1,2})(?![а-яё])/], ['затуш|потуш|тушил|тушит', 'v', /(?:меня|мне|мо[а-яё]{1,2} [а-яё]+) $/], ['повалил|прижал|швырнул|приложил', 'v', null, /^а? меня/], ['повалил|прижал|швырнул|приложил', 'v', /меня (?:[а-яё]+ )?$/],
  ['ударил|бьет|бьёт|бьют|избил|избива|побил|душил|душит|придушил|изнасил|насилу|запер|запира|пнул|пинает|пинал|толкнул|угрожа|убить|убьет|убьёт|пощечин|пощёчин|оплеух|боюсь|боялась|убежищ|приюте|кризисном', 'v'], ['бил|била|били|таскает|таскал|страшно с|страшно рядом|заявление на|запрет на', 'v'], ['схватил', 'v', null, /^а? .*за /], ['выпускает|отпускает', 'v', /не (?:меня )?$/], ['поднял|поднимает', 'v', null, /^а? .*руку/],
  ['в меня', 'v', /(?:кинул|швырн|запустил|бросил|броса|кида|швыря)[а-яё]*(?: [а-яё]+){0,2} $/], ['взаперти|замахн|замахив|вывернул|выкрутил|выкручив|заломил|приставил|ножом|плюнул|фингал|пихнул|найдет меня|найдёт меня|меня найд', 'v'], ['силой', 'v', /меня (?:[а-яё]+ )?$/], ['сломал|разбил|выбил', 'v', /мне $/, /^а? (?:мне|меня)(?![а-яё])/],
  ['распуска', 'v', /руки $/, /^[а-я]+ руки/], ['синяк', 'v', /(?:мне|поставил[аи]?) $/],
];
/** In a chat only what can't be said of a game or a phone lightly. */
const IN_CHATS: Sign[] = [
  ['gone|dead', 's', null, /^(?:[.,!…\n]|$| forever| from us)/], ['ashes|coffin|eulogy|obituary', 's'],
  ['lost', 'd', /(?:i|we|just|have|.ve) $/],
  ['died|funeral|buried|burial|умер|сконча|погиб|похорон', 'd'], ['passed', 'd', null, /^ (?:away|(?:this|last) |yesterday|today|tonight|peacefully|suddenly|in (?:his|her|their) sleep|(?:on )?(?:mon|tues|wednes|thurs|fri|satur|sun)day)/], ['не стало', 'd'], ['broke|break|split', 'p', null, /up/], ['divorc|separat|расста|разош|расход|развод|развож|развел|развёл', 'p'],
  ['left|dumped', 'p', null, /^ me/], ['бросил', 'p', null, /^[аи]? меня/], ['ушел|ушёл|ушла', 'p', null, /^ от меня/],
];
const ALL = 'dfhncposwv';

/** One expression that finds all of these words where a word begins, each common beginning in it once: a phone reads twenty years
 * of diary days while the app opens, and looking for one word after another takes it many times as long. */
type Kinds = Map<string, (readonly [length: number, sign: Sign])[]>;
function finder(signs: Sign[]): { find: RegExp; kinds: Kinds } {
  const own = new Map<string, Sign[]>();
  for (const sign of signs) for (const word of sign[0].split('|')) own.set(word, [...(own.get(word) ?? []), sign]);
  // the longest is found, and what a shorter one of them tells is true of it too: "broke" of "broke up"
  const nth = new Map([...own.keys()].map((word, n) => [word, n]));
  const kinds: Kinds = new Map([...own.keys()].map((word) => {
    const begins: string[] = [];
    for (let i = 1; i <= word.length; i++) if (own.has(word.slice(0, i))) begins.push(word.slice(0, i));
    begins.sort((a, b) => (nth.get(a) as number) - (nth.get(b) as number));
    return [word, begins.flatMap((one) => (own.get(one) as Sign[]).map((sign) => [one.length, sign] as const))];
  }));
  const branch = (words: string[], from: number): string => {
    const by = new Map<string, string[]>();
    for (const word of words) if (word.length > from) by.set(word[from], [...(by.get(word[from]) ?? []), word]);
    // letters after which the same follows are one class: the shorter it all is, the faster
    const after = new Map<string, string>();
    for (const [letter, some] of by) {
      const rest = branch(some, from + 1);
      after.set(rest, (after.get(rest) ?? '') + (letter === "'" ? "'’" : letter));
    }
    const ways = [...after].map(([rest, some]) => `${some.length > 1 ? `[${some}]` : some === '.' ? '\\.' : some}${rest}`);
    const ends = words.some((word) => word.length === from);
    return !ways.length ? '' : ways.length === 1 && !ends ? ways[0] : `(?:${ways.join('|')})${ends ? '?' : ''}`;
  };
  // by the first letter in four parts, so that a word with another one is passed over sooner
  const words = [...kinds.keys()];
  const letters = [...new Set(words.map(([letter]) => letter))].sort();
  const parts = [0, 1, 2, 3].map((n) => letters.slice(Math.ceil((letters.length * n) / 4), Math.ceil((letters.length * (n + 1)) / 4)));
  const ways = parts.filter((some) => some.length).map((some) => `(?=[${some.join('')}])${branch(words.filter(([letter]) => some.includes(letter)), 0)}`);
  return { find: new RegExp(`[^a-zа-яё](?:${ways.join('|')})`, 'g'), kinds };
}
// «Её не спасли», "He didn't wake up" in my own lines may be of someone it doesn't name
const MINE_SIGNS = finder([...HURTS, ...IN_MINE, ...SAID_PLAINLY.map(([words, kinds, ...around]): Sign => [words, kinds === 's' ? 'sn' : kinds, ...around])]);
const CHAT_SIGNS = finder([...HURTS, ...IN_CHATS, ...SAID_PLAINLY]);

const LONG = 200; // letters: a longer text is read only around the words that were found
/** The sentence around a place in a text, with the one after it, and the one before it for "Grandpa. Rest in peace." */
function sentences(text: string, at: number): [number, number] {
  const ends = (i: number) => text[i] === '\n' || (/[.!?…;]/.test(text[i]) && (i + 1 >= text.length || /\s/.test(text[i + 1])));
  let from = at;
  for (let left = 2; from > 0; from -= 1) if (ends(from - 1) && (left -= 1) === 0) break;
  let until = at;
  for (let left = 2; until < text.length; until += 1) if (ends(until) && (left -= 1) === 0) break;
  return [from, Math.min(until + 1, text.length)];
}

/** Which of my texts have one of the signs in them, with what they may tell of and the sentences it stands in. */
type Found = { i: number; near: string; may: string };
const TEXTS = 200; // read at once, when it goes in steps
function signed(texts: string[], { find, kinds }: ReturnType<typeof finder>): Found[] {
  const written = `\n${texts.join('\n')}\n`;
  let all = written.toLowerCase();
  let low = texts; // only how long each is
  if (all.length !== written.length) {
    low = texts.map((text) => text.toLowerCase()); // «İ» is longer in small letters
    all = `\n${low.join('\n')}\n`;
  }
  const out: Found[] = [];
  let [i, starts, near] = [0, 1, [] as [number, number][]];
  const close = () => {
    const last = out[out.length - 1];
    if (near.length) last.near = near.map(([from, until]) => texts[last.i].slice(from, until)).join('\n');
    near = [];
  };
  find.lastIndex = 0;
  for (let hit = find.exec(all); hit; hit = find.exec(all)) {
    const at = hit.index + 1;
    const word = hit[0].slice(1);
    const space = word.indexOf(' ');
    if (space > 0) find.lastIndex = at + space; // "loving me" is in "loving memory"
    while (starts + low[i].length < at) starts += low[i++].length + 1;
    let tells = '';
    let left: string | null = null;
    for (const [length, [, kind, before, after]] of kinds.get(word) ?? kinds.get(word.replace('’', "'")) ?? []) {
      if ((!before && !after) || before?.test((left ??= all.slice(Math.max(starts, at - 28), at))) || after?.test(all.slice(at + length, Math.min(starts + low[i].length, at + length + 48)))) tells += kind;
    }
    if (!tells) continue;
    if (out[out.length - 1]?.i !== i) {
      close();
      out.push({ i, near: texts[i], may: tells });
    } else out[out.length - 1].may += tells;
    if (low[i].length <= LONG) continue;
    const [from, to] = sentences(texts[i], at - starts);
    const had = near[near.length - 1];
    if (had && from <= had[1]) had[1] = Math.max(had[1], to);
    else near.push([from, to]);
  }
  close();
  return out;
}

/** The same for all of my texts, so many at a time: no sign goes over the end of a line. */
function* signedSteps(texts: string[], signs: ReturnType<typeof finder>): Generator<void, Found[]> {
  const out: Found[] = [];
  for (let from = 0; from < texts.length; from += TEXTS) {
    for (const one of signed(texts.slice(from, from + TEXTS), signs)) out.push({ ...one, i: one.i + from });
    yield;
  }
  return out;
}

/** Words of leaving someone for good, with "@" where their name was. */
const FAREWELL = new RegExp(
  [
    '(?:good ?bye|farewell|rest in peace|rest easy|r\\.?i\\.?p\\.?)[,!.]? (?:to )?(?:(?:my|our|dear|sweet|beloved|old|little) )*@(?! at the )', '@[,!.]? (?:rest in peace|rest easy|r\\.?i\\.?p)(?!\\p{L})',
    'in (?:loving )?memory of (?:(?:my|our|dear|beloved) )*@', '(?:put|putting) @ (?:to sleep|down)', '(?:let|letting) @ go(?=[.,!]|$)', '@ (?:has |just |is )*(?:crossed|over) the rainbow bridge',
    '@ (?:is|was) (?:no longer with us|in heaven|put (?:to sleep|down))', '@ (?:has )?passed(?: on)?(?=[.,!]|$| (?:last|this|on|in|yesterday|today))',
    "@(?:'s| is| has)? (?:just |now |finally |really )*(?:gone(?=[.,!;:]|$| now| forever| too soon)|dead(?!\\p{L}| (?:tired|right|wrong|serious|set|on|to me|asleep|drunk|silent|inside)))", "@'?s? (?:ashes|eulogy|obituary|cremation|wake(?![ -]?up)|grave|headstone|coffin)(?!\\p{L})", '(?:ashes|eulogy|obituary) (?:of|for) (?:my )?@', 'прах @',
    'прощай,? @', '(?:светлая|вечная) память,? @', '(?<!\\p{L})памяти @', 'царств\\p{L}+ небесн\\p{L}+,? @', '@ больше нет(?=[.,!]|$)', 'больше нет @', '(?:усыпил[аи]?|усыпить) @', '@ (?:пришлось )?усыпи',
  ].join('|'),
  'u',
);
/** Words that are said of a journey too, or of a move: "Christmas without Mom", "Clearing out Dad's flat", "Cancel Mom's phone". */
const HINT = new RegExp(
  [
    "(?:christmas|birthday|new year(?:'s)?(?: eve)?|thanksgiving|easter|life|first \\p{L}+|years?|months) without (?:my )?@", '@ is no longer here(?=[.,!]|$)', "(?:(?:clear|clearing|cleared|empty|emptying|sort|sorting) (?:out |through )?(?:my )?@'?s?|@'?s?) (?:\\p{L}+ )?(?:flat|apartment|house|home|room|things|clothes|closet|papers) (?:to |is |are )?(?:clear|empt|sort|pack)|(?:clear|clearing|cleared|empty|emptying|sort|sorting) (?:out |through )?(?:my )?@'?s? (?:\\p{L}+ )?(?:flat|apartment|house|home|room|things|clothes|closet|papers)",
    "cancel(?:ing|led)? (?:my )?@'?s? (?:\\p{L}+ )?(?:phone|account|number|pension)", '(?:miss|missing) (?:my )?@ (?:so much|every day|forever)', '@ back(?=[.,!]|$)', '(?:see|hug|talk to|hear) (?:my )?@ (?:one more time|once more|again)',
    '(?:праздник|рождеств\\p{L}*|день рождения|новый год|перв\\p{L}+ \\p{L}+|жизнь) без @',
  ].join('|'),
  'u',
);
/** What each of them has besides the name. */
const A_FAREWELL = /gone|dead|ashes|eulogy|obituar|cremat|wake|grave|headstone|coffin|прах|good ?bye|farewell|rest in peace|rest easy|r\.?i\.?p|memory of|to sleep|down|let(?:ting)? \S+ go|rainbow bridge|no longer with us|in heaven|passed|прощай|памят|царств|больше нет|усыпи/iu;
const A_HINT = /without|no longer|clear|empt|sort|cancel|miss| back| again| more|без /iu;
function farewellIn(text: string, low: Set<string>, words: RegExp, first: RegExp): Names {
  if (!first.test(text)) return NO;
  let parts: string[] | null = null;
  let folded: string[] = [];
  const answers = new Map<string, boolean>(); // by the words of it that are their name: everyone called Anna asks the same
  return (forms) => {
    let key = '';
    for (const form of forms) if (low.has(form)) key += `${form} `;
    if (!key) return false;
    let is = answers.get(key);
    if (is === undefined) {
      if (!parts) {
        [parts, folded] = inParts(awayNow(unasked(text)));
      }
      answers.set(key, (is = words.test(folded.map((part, i) => (i % 2 && forms.has(part) && isName(parts as string[], i) ? '@' : part)).join(''))));
    }
    return is;
  };
}
const NO = () => false;
/** Whether a word that is written like their name is one there: with a capital, or a family word, or in small letters when it is no word of
 * every day; and not somebody else's. */
const isName = (parts: string[], i: number): boolean => (/^\p{Lu}/u.test(parts[i]) || kinOf(parts[i]) !== null || !everyday(fold(parts[i]))) && !anothers(parts, i);
/** A text in parts, its words at the odd places: as it stands, and folded. */
function inParts(text: string): [parts: string[], folded: string[]] {
  const cut = (one: string) => one.split(/([\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*)/u);
  const [parts, folded] = [cut(text), cut(fold(text))];
  return [parts, folded.length === parts.length ? folded : parts.map(fold)];
}
/** "Mom is gone, back on Sunday", "He is gone. He left for Rome till Friday": away, and nothing worse. */
const A_DAY_OR_SO = '(?:\\d|(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|tonight|noon|evening|next|the \\p{L}+|(?:two|three|four|five|six|a|an) (?:hours?|days?|weeks?|months?))';
const AWAY = new RegExp(`(?<!\\p{L})(?:back (?:(?:on|in|at|by) )?${A_DAY_OR_SO}|back (?:soon|later|home)|(?:left|leaves|off|flew|flying|went|gone) (?:for|to) [^.!?\\n]{1,40}(?:till|until|back|for (?:the|a|two|three) ))(?!\\p{L})`, 'iu');
const NO_AWAY = /(?<!\p{L})(?:died|dead|funeral|buried|burial|ashes|grave|coffin|heaven|passed|hospital|hospice|never|forever|for good|last time)(?!\p{L})/iu;
/** What I do myself says nothing of them: "Mom is gone. I'm back on Sunday". */
const I_DO = /(?<!\p{L})(?:i|we)(?:['’]\p{L}+)?\s[^.!?\n]*/giu;
const awayNow = (text: string): string => (/gone/i.test(text) && AWAY.test(text.replace(I_DO, ' ')) && !NO_AWAY.test(text) ? text.replace(/(?<!\p{L})gone(?!\p{L})/giu, 'away') : text);
/** «Мамино», «папиной»: what is theirs. */
const OWNED = /^(\p{L}{2,})ин(?:о|а|ы|у|ой|ого|ым|ых|е)?$/u;
/** The same for what is said without the word for it (lostwords.ts): "@" for their name there, "%" for «мамин». */
function soIn(text: string, low: Set<string>): Names {
  const owned = [...low].flatMap((word) => { const stem = OWNED.exec(word)?.[1]; return stem ? [[word, `${stem}а`, `${stem}я`]] : []; });
  const answers = new Map<string, boolean>();
  let parts: string[] | null = null;
  let folded: string[] = [];
  return (forms) => {
    const them = new Map<string, string>();
    for (const form of forms) if (low.has(form)) them.set(form, '@');
    for (const [word, one, other] of owned) if (!them.has(word) && (forms.has(one) || forms.has(other))) them.set(word, '%');
    if (!them.size) return false;
    const key = [...them.keys()].join(' ');
    let is = answers.get(key);
    if (is === undefined) {
      if (!parts) [parts, folded] = inParts(unasked(text));
      answers.set(key, (is = diedSo(folded.map((part, i) => { const theirs = i % 2 ? them.get(part) : undefined; return theirs && (theirs === '%' || isName(parts as string[], i)) ? theirs : part; }).join(''))));
    }
    return is;
  };
}
/** She, he, they. */
const SOMEONE = /(?<!\p{L})(?:he|she|him|her|они?|она|е[её]|его|ней|нем)(?!\p{L})/gu;

/** A death with nobody named, as people write it: "She is gone. I held her hand.", "The funeral is on Tuesday", «Её больше нет». */
const NOBODY = new RegExp(
  `(?<!\\p{L})(?:${[
    "(?:he|she|they)(?:'s| is| are| has| have| was)? (?:just |now |finally |really |already |been |peacefully )*(?:gone(?=[.,!;:]|$| now| forever| from us| too soon)|dead|died|passed(?: away| on)?(?=[.,!;:]|$| (?:away|last|this|on|in|at|yesterday|today|peacefully))|no longer with us|at peace|in heaven)",
    '(?:lost|buried|(?:said|say|saying) goodbye to|goodbye to) (?:him|her|them)(?=[.,!;:]|$| (?:today|yesterday|last|this|on|at)(?!\\p{L}))', '(?:(?:his|her|their|the) )?(?:funeral|burial|cremation|eulogy|obituary)', '(?:his|her|their|the) (?:wake(?![ -]up)|ashes|grave|headstone|coffin|last breath)',
    'time of death', "i(?:'m| am| became)(?: now| officially)? an orphan(?! (?:until|till|for|this)(?!\\p{L}))", '(?:я|мы)(?: теперь| кругл\\p{L}+)* сирот[аы](?! (?:до|на)(?!\\p{L}))', 'осиротел[аи]?', "(?:stopped|no longer) breathing", "(?:his|her) heart (?:has )?stopped", "(?:christmas|birthday|new year(?:'s)?(?: eve)?|thanksgiving|easter|life|first \\p{L}+) without (?:him|her|them)",
    '(?:его|ее) (?:больше|уже) нет', '(?:его|ее) не стало', 'не стало (?:его|ее)', '(?:он|она) (?:\\p{L}+ )?(?:умер(?:ла)?|скончал(?:ся|ась)|погиб(?:ла)?|ушла? из жизни)', 'похорон(?:ы|ах|или|ила?|ить)', 'поминк\\p{L}+', '(?:девять|9|сорок|40) дней(?! назад)', 'прах',
    '(?:праздник|рождество|день рождения|новый год|перв\\p{L}+ \\p{L}+|жизнь) без (?:него|нее)',
  ].join('|')})(?!\\p{L})`,
  'u',
);
/** A child who wasn't born. Nobody in my chats is meant, and it is a death all the same. */
const A_CHILD = /(?<!\p{L})(?:(?:lost|losing) (?:the|our|my|a) (?:baby|pregnancy)|miscarr\p{L}*|stillb\p{L}+|no heartbeat|выкидыш\p{L}*|нет сердцебиения|потерял[аи]? (?:ребенка|малыша))(?!\p{L})/u;
/** Made up, dreamed or on a screen. */
const NOT_REAL = /(?<!\p{L})(?:dream\p{L}*|nightmares?|films?|movies?|book|novel|episode|season|series|character|game|приснил\p{L}*|снил\p{L}*|сон|фильм\p{L}*|сериал\p{L}*|книг\p{L}*|серия|игр[аеы])(?!\p{L})/u;

// ---------- what someone and I ended ----------

/** «Расстались», «разошлись», and not at the metro, for tonight or at two in the morning. */
const WE_PARTED = "расстались(?! (?:у (?:метро|входа|подъезда|дома|вокзала|школы)|на (?:перрон|угл|станци|остановк|вокзал)|до (?:завтра|вечера|утра|встречи)|в (?:\\d|метро|аэропорту|полночь)|около|поздно|рано))|разошлись(?! (?:во мнен|в (?:\\d|час|два|три|четыре|пять|шесть|семь|восемь|девять|десять|одиннадцать|полночь|сч)|по (?:дом|комнат|палат|номер|мест)|около|за ?полночь|поздно|рано|к (?:\\d|полуноч)|у метро|на (?:перрон|угл|станци)))|расходимся(?! (?:по|в|к)(?!\\p{L}))";
const PART = `(?:(?:broke|break|breaking|broken|split|splitting) up|break-?up|split (?:from|with)|(?:separated|separating)(?! (?:the|my|eggs|laundry|whites|colou?rs|trash)(?!\\p{L}))|separation|divorc\\p{L}*(?! from (?:reality|sense|logic|facts?|time|sleep|coffee|sugar|work|the (?:world|grid|news|internet|kitchen)|my (?:phone|bed|desk|job|sofa|couch|laptop|diet|feelings|body|life)))|left me(?! (?:the|a|an|his|her|their|some|two|three|\\d+) (?!(?:days?|nights?|mornings?|evenings?|weeks?|weekends?|months?|years?|summer|winter|spring|fall|autumn|christmas|minute|moment)(?!\\p{L})|(?:same|very|few|couple of|first|next|last) (?:days?|nights?|mornings?|evenings?|weeks?|weekends?|months?|years?|summer|winter|spring|fall|autumn|minute|moment)(?!\\p{L})|\\p{L}+ (?:days?|weeks?|months?|years?|ago|before|after)(?!\\p{L})))|dumped me|(?:we're|we are|it's|it is) over|over between us|called off (?:the|our) (?:wedding|engagement)|(?:not|aren't) together any ?more|called it quits(?! (?:for|on|at|after|with))|no longer together|больше не вместе|не вместе больше|(?:он|она) меня бросил[аи]?|расста(?:лся|лась|ться|юсь|[её]мся|вани\\p{L}*)|${WE_PARTED}|развод\\p{L}*|развожусь|разв[её]л(?:ись|ся|ась)|бросил[аи]? меня|уш(?:[её]л|ла) от меня)(?!\\p{L})`;
const PARTED = new RegExp(`(?=[abcdilnoswбнору])(?<!\\p{L})${PART}`, 'u'); // the letters they begin with, first: it is faster on a phone
const MINE = /(?<!\p{L})(?:i|i'm|i've|we|we're|we've|me|my|us|our|я|мы|меня|мне|нас|нам|мой|мо[её]го|моем|наш(?![её]?л)\p{L}*)(?!\p{L})/u;
/** Whether a line tells of a parting, anyone's: "Tom left me", "Anna got divorced". */
export const ofParting = (text: string): boolean => PARTED.test(text.toLowerCase().replace(/[’‘]/gu, "'"));
/** "Divorced", "Broke up with Tom", «Расстались»: the line itself begins with it. */
const BARE = new RegExp(`^[^\\p{L}]*(?:(?:officially|finally|just|the|a|today|and|so|got|getting|снова|наконец|все|всё) )*${PART}`, 'u');
/** Somebody else's: "her divorce", "Anna's breakup", "my parents are getting divorced". */
const THEIRS = new RegExp(`(?<!\\p{L})(?:(?:his|her|their|your|его|е[её]|их|твой|твоего|\\p{L}+['’]s) (?:\\p{L}+ )?|(?:my|our|мо[йяи]|наши?) (?!(?:husband|wife|boyfriend|girlfriend|partner|ex|муж|жена|парень|девушка|${PART}))\\p{L}+ (?:\\p{L}+ ){0,3})${PART}`, 'u');
/** "Kate told me that she and Tom broke up". */
const A_PAIR = new RegExp(`(?<!\\p{L})(?:(?!(?:i|me|my) )\\p{L}+ and (?!(?:i|me|we|he|she|they|then|so|now|just|finally)(?!\\p{L}))\\p{L}+|(?:он|она|они) со? \\p{L}+)(?:'(?:ve|re|s)| (?:have|has|had|are|were|is|was|just|finally|both|now|really|наконец|вчера|сегодня|уже|тоже))* ${PART}`, 'u');
/** "Broke up the old shelf". */
const A_THING = /(?<!\p{L})(?:broke|break|breaking|split|splitting) up (?:the|a|an|some|those|these)(?!\p{L})/u;
/** In a chat only in so many words. */
const TOLD = /(?<!\p{L})(?:(?:we|i)(?:'re| are| aren't| have| just| really| finally)* (?:not |no longer )?(?:together any ?more|called it quits)|мы (?:\p{L}+ )?(?:не вместе|больше не (?:вместе|пара))|(?:we|i|he|she)(?:'ve|'re|'m|'s| have| has| are| just| finally| officially| both| had| got)* (?:broke|broken|split|breaking) up(?! (?:the|a|an|some|those|these|into)(?!\p{L}))|and i (?:just |finally |have |are )*(?:broke|broken|split|breaking) up(?! (?:the|a|an|some|those|these|into)(?!\p{L}))|and i (?:(?:are|have|just|finally|now|got|getting|both) )*(?:a )?(?:divorced?|divorcing|separated|separating)|i'?m (?:getting )?divorced|(?:i'm|we're|i am|we are) getting a divorce|we(?:'re| are) (?:getting )?(?:divorced|divorcing|separated)|(?:my|our) (?:divorce|break-?up|separation)|left me(?! (?:a|an|the|some|two|three|\d+|with|on|in|at|to|alone)(?!\p{L}))|dumped me|я (?:\p{L}+ )?(?:развожусь|разв[её]л\p{L}+|рассталась|расстался)|(?:мой|наш) развод|бросил[аи]? меня|уш(?:[её]л|ла) от меня)(?!\p{L})/u;
/** «Чуть не расстались», "we almost broke up", «развелись бы». */
const NOT_QUITE = /(?<!\p{L})(?:(?:чуть|едва|почти)(?: было)? не|не (?:расстались|развелись|разошлись)|(?:расстались|развелись|разошлись) бы|бы (?:\p{L}+ )?(?:расстались|развелись|разошлись)|(?:almost|nearly) (?:broke|split|divorced|separated|got divorced)|(?:didn't|did not) (?:break|split))(?!\p{L})/u;
/** «Мы с Лео вчера расстались». */
const WE_DID = new RegExp(`(?<!\\p{L})мы (?:(?!не |чуть |почти |бы |если )[\\p{L}-]+ ){0,4}(?:${WE_PARTED}|развелись|разводимся)(?!\\p{L})`, 'u');
const toldIn = (low: string): boolean => (TOLD.test(low) || WE_DID.test(low)) && !NOT_QUITE.test(low);

/** A line of someone and me: how we met, moved in, married. */
const OF_LOVE = /(?<!\p{L})(?:met|married|engaged|engagement|together|moved in|wedding|(?:first|1st) (?:date|kiss)|our|we|anniversary|познакомил\p{L}*|встретил\p{L}*|замуж|женил\p{L}*|поженил\p{L}*|расписал\p{L}*|свадьб\p{L}*|съехал\p{L}*|годовщин\p{L}*|вместе|мы|наш(?![её]?л)\p{L}*)(?!\p{L})/iu;
/** The look before it, on small letters. */
const SAYS_LOVE = /met|marri|engag|together|moved in|wedding|date|kiss|our|we|anniversary|познаком|встрет|замуж|женил|расписал|свадьб|съехал|годовщин|вместе|мы|наш/;
/** The one it is with. */
const WITH = /(?:[Mm]oved in with|[Mm]arried|[Ee]ngaged to|[Tt]ogether with|(?:date|kiss|wedding|anniversary) with|[Сс]ъехал\p{L}* с|замуж за|[Жж]енил\p{L}* на|[Пп]омолвлен\p{L}* с|[Сс]вадьб\p{L}* с) (\p{Lu}\p{L}+)(?: (\p{Lu}\p{L}+))?/u;
const NOT_NAMES = /^(?:i|january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|christmas|new|year|easter)$/iu;

const kins = new Map<string, string | null>(); // the family word a word is: the same small words are in every line
function kinIn(word: string): string | null {
  let kin = kins.get(word);
  if (kin === undefined) {
    if (kins.size > 5000) kins.clear();
    kins.set(word, (kin = kinOf(word)));
  }
  return kin;
}
/** Everyone a line of mine names: with a name, or a family word as "Grandpa". */
export const whoIn = (text: string): string[] => [...namesIn(text), ...wordsOf(text).flatMap((word) => kinIn(word) ?? [])];
/** The same for the name a line begins with: "Rex learned to swim". */
const allIn = (text: string): string[] => [...new Set(whoIn(`… ${text.replace(/[.!?:\n]+/gu, ',')}`))];

/** Whether a word begins a sentence, also in quotes. */
function begins(text: string, at: number): boolean {
  let i = at - 1;
  if (i >= 0 && '"“«('.includes(text[i])) i -= 1;
  if (i < 0 || text[i] === '\n') return true;
  if (!/\s/.test(text[i])) return false;
  while (i >= 0 && /\s/.test(text[i])) i -= 1;
  return i >= 0 && '.!?:'.includes(text[i]);
}
/** The names in a line: words with a capital letter that don't begin a sentence, or that "and I" follows. */
function namesIn(text: string): string[] {
  const out: string[] = [];
  for (const found of text.matchAll(/(?<!\p{L})(\p{Lu}\p{L}+)(\s+(?:and|&)\s+I(?!\p{L}))?/gu)) {
    if ((!begins(text, found.index) || found[2]) && !NOT_NAMES.test(found[1]) && !kinIn(found[1])) out.push(fold(found[1]));
  }
  return out;
}
const russian = new Map<string, string>(); // a name in Russian letters: the same few are compared again and again
function inRussian(name: string): string {
  let out = russian.get(name);
  if (out === undefined) russian.set(name, (out = ru.isCyrillic(name) ? name : fold(ru.cyrillic(name))));
  return out;
}
/** «Оля» and «Олей»: too short to tell by their beginning alone. */
const shortCase = (name: string, other: string): boolean => /^\p{L}{2}[ая]$/u.test(name) && other.startsWith(name.slice(0, 2)) && /^(?:[аяуюеиы]|[ое]ю|[ое]й)$/.test(other.slice(2));
/** Whether two names are the same, in either alphabet and in any case of Russian: "Tom" and «Томом». */
const alike = (a: string, b: string): boolean => {
  if (a === b) return true;
  if (!ru.isCyrillic(a) && !ru.isCyrillic(b)) return false;
  const [x, y] = [inRussian(a), inRussian(b)];
  if (shortCase(x, y) || shortCase(y, x)) return true;
  return Math.min(x.length, y.length) > 2 && (x.startsWith(y.slice(0, Math.max(3, y.length - 1))) || y.startsWith(x.slice(0, Math.max(3, x.length - 1))));
};
const share = (a: string[], b: string[]) => a.some((one) => b.some((other) => alike(one, other)));

// whom I parted from, by where the name stands: "Leo and I broke up", "Broke up with Leo Hart", «Мы с Лёшей расстались»
const NAME = "(\\p{L}[\\p{L}-]+)(?: (\\p{Lu}[\\p{L}-]+))?";
const BETWEEN = "(?:'(?:ve|re|s|d)|[ ,]+|have|has|had|are|were|is|was|just|finally|officially|both|now|really|decided to|наконец|вчера|сегодня|окончательно|уже)*";
const PART_ANY = new RegExp(`(?<!\\p{L})${PART}`, 'giu');
const AND_I = new RegExp(`(?:(?<!\\p{L})(\\p{Lu}[\\p{L}-]+) )?(?<!\\p{L})(\\p{L}[\\p{L}-]+) (?:and|&) (?:I|i|me)(?!\\p{L})${BETWEEN}$`, 'u');
const I_AND = new RegExp(`(?<!\\p{L})(?:(?:[Mm]e|I|i) and|(?:[Мм]ы|[Яя]) (?:со?|и)) ${NAME}${BETWEEN}$`, 'u');
const RIGHT_BEFORE = new RegExp(`(?<!\\p{L})${NAME}${BETWEEN}$`, 'u');
const WITH_AFTER = new RegExp(`^(?: up| off| things)?,? (?:with|from|between me and|со?|от) ${NAME}`, 'u');
const BY_THEM = /^(?:left me|dumped me|бросил|уш)/iu; // what the one named before it did
/** Other ways to say it, with the name right after. */
const SAID_SO = /(?<!\p{L})(?:[Dd]ivorc(?:ed|ing)|[Dd]umped|(?:[Bb]roke|[Bb]reaking) (?:it|things) off with|[Ee]nd(?:ed|ing) (?:it|things) with|[Cc]alled (?:it|things) off with|(?:[Oo]ver|[Ff]inished|[Dd]one|[Tt]hrough) with|[Ll]eaving|(?:[Gg]et|[Gg]etting|[Gg]ot|[Bb]e|[Bb]eing) over|(?:[Mm]ove|[Mm]oving|[Mm]oved) on from|[Зз]абыть) (\p{Lu}[\p{L}-]+)(?: (\p{Lu}[\p{L}-]+))?(?!['’]s)(?=[.,!;:]|$| (?:for good|today|yesterday|last|this|is|was|has))/gu;
const LEFT = /(?<!\p{L})(\p{Lu}[\p{L}-]+)(?: (\p{Lu}[\p{L}-]+))? (?:has |had |is |just |finally )*(?:left(?=[.,!;:]|$| for good)|leaving me|leaves me|walked out|is gone(?=[.,!;:]|$))|(?<!\p{L})[Ll]eft (\p{Lu}[\p{L}-]+)(?=[.,!;:]|$| for good)/gu;
const MOVED_OUT = /(?<!\p{L})(?:(\p{Lu}[\p{L}-]+)(?: (\p{Lu}[\p{L}-]+))?|[Mm]y (?:husband|wife|boyfriend|girlfriend|partner|fianc[eé]e?)|[Мм]о[йя] (?:муж|жена|парень|девушка)|[Hh]e|[Ss]he|[Оо]на?)(?:'s| has| had| is| just| finally| наконец| вчера| сегодня)* (?:moved out|moving out|съехала?(?!\p{L})(?! с))/gu;
const A_PRONOUN = /^(?:he|she|they|we|you|it|him|her|his|their|my|our|the|this|that|and|then|when|so|no|today|yesterday|он|она|они|мы|ты|вы|его|ее|их|мой|моя|моего|моей|наш|наша|это|вчера|сегодня|потом|когда|нет)$/iu;
const AND_US = /(?:and|&|и) $/u;

/** Whether a sentence tells that someone and I parted. */
function ofUs(sentence: string): boolean {
  const low = sentence.toLowerCase();
  return PARTED.test(low) && !NOT_QUITE.test(low) && !THEIRS.test(low) && !A_PAIR.test(low) && !A_THING.test(low) && (MINE.test(low) || BARE.test(low));
}

/** `ours`: the sentences of it that tell of a parting of mine; `may`: what else it may say, in other words. */
function partingIn(line: Line, near: string, ours: string[], may: string): Parting | null {
  const from: Named[] = [];
  const maybe: Named[] = [];
  const likely: Named[] = [];
  const silent: Named[] = [];
  let [out, named] = [false, false];
  const put = (to: Named[], first: string | undefined, last?: string) => {
    if (!first || NOT_NAMES.test(first) || A_PRONOUN.test(fold(first))) return;
    to.push([fold(first), last ? fold(last) : null]);
    if (to === from && /^\p{Lu}/u.test(first)) named = true;
  };
  for (const text of ours) for (const found of text.matchAll(PART_ANY)) {
    const before = text.slice(0, found.index);
    const after = WITH_AFTER.exec(text.slice(found.index + found[0].length)) ?? (/(?:from|with)$/iu.test(found[0]) ? new RegExp(`^ ${NAME}`, 'u').exec(text.slice(found.index + found[0].length)) : null);
    const and = AND_I.exec(before);
    const me = I_AND.exec(before);
    if (after) put(from, after[1], after[2]);
    if (and) {
      if (and[1]) put(from, and[1], and[2]);
      put(from, and[2]);
    }
    if (me) put(from, me[1], me[2]);
    const by = BY_THEM.test(found[0]) ? RIGHT_BEFORE.exec(before) : null;
    if (by) put(from, by[1], by[2]);
  }
  if (may.includes('w')) {
    const said = partedSo(near);
    for (const [first, last] of said.sure) put(from, first, last);
    for (const [first, last] of said.likely) put(likely, first, last);
    if (!line.post) for (const [first, last] of said.silent) put(silent, first, last);
    if (!line.chat) for (const [first, last] of said.maybe) put(maybe, first, last);
  }
  if (!line.chat && may.includes('o')) {
    // each only where its words are: they are slow in a long text
    if (/ivorc|umped|with|leaving|over|on from|забыть/i.test(near)) for (const [, first, last] of near.matchAll(SAID_SO)) put(from, first, last);
    if (/left|lea[a-z]+ me|walked out|is gone/i.test(near)) for (const [, first, last, whom] of near.matchAll(LEFT)) put(maybe, first ?? whom, last);
    if (/mov(?:ed|ing) out|съехал/i.test(near)) for (const found of near.matchAll(MOVED_OUT)) {
      if (AND_US.test(near.slice(0, found.index))) continue; // "Mom and Dad moved out"
      out = true;
      put(from, found[1], found[2]);
    }
  }
  if (!ours.length && !from.length && !maybe.length && !likely.length && !silent.length && !out) return null;
  const names = namesIn(ours.join(' '));
  if (line.post) maybe.length = 0;
  else for (const one of names) if (!from.some((named) => named.includes(one))) maybe.push([one, null]);
  return { ...line, names: ours.length ? names : from.map(([first]) => first), from, maybe, likely, silent, soft: !ours.length && !named && !out, nobody: !line.post && !named && !likely.length && (ours.length > 0 || out), out: out && !ours.length };
}

/** The last day of a time known by its month or year, and its first. */
const endOf = (day: string) => (day.length === 10 ? day : day.length === 7 ? `${day}-28` : `${day.slice(0, 4)}-12-31`);
const startOf = (day: string) => (day.length === 10 ? day : day.length === 7 ? `${day}-01` : `${day.slice(0, 4)}-01-01`);
const SOON = 30; // days: a last message can come in after the line, from their phone or as mine to them

// ---------- reading my lines ----------

type One = { death: Death | null; parting: Parting | null; hurt: Hurt | null };
/** One line. `near`: the sentences of it that tell of a loss; `may`: what they may tell of. */
function readOne(line: Line, knows: Knows, near = line.text, may = ALL): One {
  const { chat, fear, post } = line;
  const text = sinceThey(near.replace(/[’‘]/gu, "'"));
  let death: Death | null = null;
  // "Mom's death", on the page for what I dread, is a fear; "Mom's funeral" isn't
  if (/[dfhncs]/.test(may) && !(fear && /(?<!\p{L})(?:death|dying|dies?|смерт\p{L}*|умр[её]т)(?!\p{L})/iu.test(text))) {
    const plain = awayNow(unasked(text));
    const low = fold(plain);
    const mine = !chat && !post; // what I wrote for myself
    const words = new Set(wordsOf(plain === text ? low : fold(text)));
    let [died, farewell, so, hint] = [null, null, null, null] as [((who: Them) => boolean) | null, Names | null, Names | null, Names | null];
    let [nobody, child] = [null, null] as (boolean | null)[];
    const answers = new Map<string, boolean>();
    death = {
      ...line, near: text, may, words, open: mine && may.includes('n'),
      died(who) {
        if (!may.includes('d') || (/(?<!\p{L})(?:lost|потерял)/iu.test(text) && WAS_FOUND.test(text))) return false;
        // whoever has the same first name and none of their other names in it asks the same
        let key = `${who.full}`;
        for (const some of [who.nom, who.last]) for (const word of some) if (words.has(word)) key += ` ${word}`;
        let is = answers.get(key);
        if (is === undefined) answers.set(key, (is = (died ??= deathIn(text.replace(AT_THEIRS, '$1 кого-то')) ?? NO)(who)));
        return is;
      },
      farewell: (forms) => !chat && may.includes('f') && (farewell ??= farewellIn(text, words, FAREWELL, A_FAREWELL))(forms),
      so: (forms) => may.includes('s') && (so ??= soIn(text, words))(forms),
      hint: (forms) => mine && may.includes('h') && (hint ??= farewellIn(text, words, HINT, A_HINT))(forms),
      nobody: () => (nobody ??= mine && may.includes('n') && (NOBODY.test(low) || (may.includes('s') && diedSo(low.replace(SOMEONE, '@')))) && !NOT_REAL.test(fold(line.text))),
      child: () => (child ??= mine && may.includes('c') && A_CHILD.test(low)),
    };
  }
  const by = may.includes('v') ? hurtSo(text, knows) : null;
  const hurt = by && { ...line, ...by };
  const told = /[pow]/.test(may) && (!chat || toldIn(text.toLowerCase()));
  if (!told && !may.includes('w')) return { death, parting: null, hurt };
  const here = awayNow(text);
  return { death, hurt, parting: partingIn(line, here, !told ? [] : chat ? [here] : here.split(/(?<=[.!?;])\s+|\n+/u).filter(ofUs), may) };
}
/** «У Кати не стало мамы», «У Лео умер дед»: Катя and Лео are alive. */
const AT_THEIRS = /(?<!\p{L})([Уу]) (?!меня|нас)\p{L}+(?= (?:\p{L}+ )?(?:не стало|умер|погиб|сконча))/gu;
/** Whether a line on the app's pages does tell of a death: each letter typed there makes another line. */
/* a name may be its first word, and the first word of any line has a capital letter */
const isDeath = ({ near, nobody, child }: Death): boolean => nobody() || child() || [0, 1].some((from) => diedSo(near.replace(/[\p{L}\p{N}-]+/gu, (word, at: number) => (kinIn(word) || (at >= from && /^\p{Lu}/u.test(word)) ? '@' : OWNED.test(fold(word)) ? '%' : fold(word))))) || deathIn(near) !== null || A_FAREWELL.test(near) || A_HINT.test(near);

function together(ones: Iterable<One>): Said {
  const out: Said = { shorts: null, hurts: [], deaths: [], byWord: new Map(), begin: new Map(), like: new Map(), asked: new Map(), parted: [] };
  for (const { death, parting, hurt } of ones) {
    if (hurt) out.hurts.push(hurt);
    if (parting) out.parted.push(parting);
    if (!death) continue;
    out.deaths.push(death);
    for (const word of death.words) {
      const list = out.byWord.get(word);
      if (list) list.push(death);
      else out.byWord.set(word, [death]);
    }
    if (!death.may.includes('s')) continue;
    for (const word of death.words) {
      const stem = OWNED.exec(word)?.[1]; // «мамино» is found by «мама»
      if (stem) for (const whose of [`${stem}а`, `${stem}я`]) if (!death.words.has(whose)) out.byWord.set(whose, [...(out.byWord.get(whose) ?? []), death]);
    }
  }
  // the Russian words of those lines by how they begin: a name has other endings there, or stands in the other alphabet
  for (const word of out.byWord.keys()) {
    if (!(word.charCodeAt(0) > 0x3ff)) continue;
    const list = out.begin.get(word.slice(0, 2));
    if (list) list.push(word);
    else out.begin.set(word.slice(0, 2), [word]);
  }
  return out;
}

/** What a name may end in, in any case: «Игорь», «Игоря», «Игорем». */
const ENDING = /^ь?(?:[аяуюыиеоэйь]|[оеё][мйю]|ею|ою|ью|и[яюией]|ией|ями?|ами?|ах|ях)?$/u;
/** The words of those lines that may be this name. */
function like(said: Said, name: string): string[] {
  const { byWord, begin } = said;
  const low = fold(name);
  const known = said.like.get(low);
  if (known) return known;
  const same = byWord.has(low) ? [low] : [];
  if (begin.size) {
    const there = inRussian(low);
    const stems = [there.slice(0, Math.max(2, there.length - 1)), DROPS.get(there)].filter((stem) => stem !== undefined);
    // the endings come after the name, or in place of its last vowel: «Романа», «Нины»
    const whole = /[аяуюыиеоэйь]$/u.test(there) ? [] : [there];
    for (const stem of new Set([...(whole.length ? stems.slice(1) : stems), ...whole])) for (const word of begin.get(stem.slice(0, 2)) ?? []) if (word !== low && word.startsWith(stem) && ENDING.test(word.slice(stem.length)) && !same.includes(word)) same.push(word);
  }
  said.like.set(low, same);
  return same;
}

/** Short Russian names that those lines have, with what they are short for: «Аня умерла» is of Anna Berg. */
const SHORTS = ru.NAMES_TEXT.trim().split('\n').flatMap((line): [string, string[]][] => {
  const [shorts, fulls] = line.split('=').map((side) => side.split(',').map((name) => name.trim()));
  return fulls ? shorts.filter((name) => !name.endsWith('*') && ru.isCyrillic(name)).map((name) => [name, fulls.map((full) => full.replace('*', ''))]) : [];
});
const keys = new Map<string, ru.NameKeys>(); // what is compared of a name, made once
const keysOf = (name: string): ru.NameKeys => {
  let out = keys.get(name);
  if (!out) keys.set(name, (out = ru.nameKeys(name)));
  return out;
};
const shortOf = (said: Said, name: string): string[] => (said.shorts ??= SHORTS.filter(([short]) => like(said, short).length)).filter(([, fulls]) => fulls.some((full) => ru.isCyrillic(full) && ru.keysMatch(keysOf(full), keysOf(name)))).map(([short]) => short);

/** Words of every day, which name nobody when they stand in small letters, whoever has such a name: "my", "hope", «вера», «роман». */
const SMALL_WORD = new Set(
  `my our the an so no ok me al de la dear best big little old new hope faith grace joy will may june april august rose lily daisy ivy iris violet olive summer autumn ace christian guy dick don grant ivy rai dawn sky star sunny art mark frank rich bill jack pat rob dean chase hunter max angel king prince love honey baby sweetheart darling sun moon rain storm river forest stone berry cherry ginger pepper basil brown black white green gray grey gold silver wood bush field hill lake ford church bell bird fox wolf bear lion crystal amber ruby pearl jewel destiny melody harmony chance miles penny nick sue drew ray gene earl duke major cat dog
мой моя мое мои наш наша рай рая раю свет света свету светом светы мила милы вера веры вере веру верой надежда надежды надежде надежду надеждой любовь любви любовью слава славы славе славу славой роман романа роману романом романе лев льва льву львом роза розы розе розу розой марта мая май майя лилия лилии лада злата мир мира миру миром том тома тому томом дан дана дано рад рада марк марка марки марку муза музы лето лета лес лед лёд леса юг`.split(/\s+/),
);
const everyday = (word: string): boolean => !isCloseWord(word) && (SMALL_WORD.has(word) || ru.COMMON.has(word) || ru.ORDINARY.has(word) || ru.looksLikePast(word));

const A_TITLE = /^(?:aunt|uncle|cousin|mr|ms|dr|т[её]т|дяд|кузен|кузин)/iu;
/** Whoever goes by these names, as my lines write them; null when none of those lines has a word like it. */
function askedFor(said: Said, given: string[]): Asked | null {
  const names = given.map(ofPerson).filter(Boolean);
  if (!said.byWord.size) return null;
  // most people are a first name and a last one: everyone called Anna is worked out once, and only their last names differ
  const [first = '', ...rest] = names.length === 1 ? wordsOf(names[0]) : [];
  if (rest.length && first.length > 1 && wordOf(names[0]) === first && kinIn(first) === null && !A_TITLE.test(first)) {
    const known = askedFor(said, [first]);
    return known && { ...known, who: { ...known.who, last: new Set(rest.filter((word) => word.length > 1).flatMap((word) => like(said, word))), full: true } };
  }
  const id = names.join('\n');
  const known = said.asked.get(id);
  if (known !== undefined) return known;
  let asked: Asked | null = null;
  const words = names.map(wordOf);
  const short = words.filter((word) => kinIn(word) === null && !ru.isCyrillic(word)).flatMap((word) => shortOf(said, word));
  if (words.some((word) => kinIn(word) !== null) || names.some((name) => wordsOf(name).some((word) => like(said, word).length)) || short.length) {
    const who = them([...names, ...short]);
    // without a capital letter, or in the other alphabet with an ending of its own («Игоря» for Igor)
    for (const form of words.filter((word) => kinOf(word) === null && !ru.isCyrillic(word)).flatMap((word) => like(said, word))) for (const one of CASES) who[one].add(form);
    const first = new Set(CASES.flatMap((one) => [...who[one]]));
    who.small = new Set([...who.small, ...first].filter((form) => who.kin.has(form) || !everyday(form)));
    asked = { who, forms: new Set(formsOf(who)), first };
  }
  said.asked.set(id, asked);
  return asked;
}
const says = (death: Death, { who, first }: Asked): boolean => death.died(who) || death.farewell(first) || death.so(first);

/** Every line that says they died, by any of these names, and those that only may (`hint`). */
function deathsOf(said: Said, names: string[]): { sure: Death[]; hints: Death[] } | null {
  const asked = askedFor(said, names);
  if (!asked) return null;
  const about = [...new Set([...asked.forms].flatMap((form) => said.byWord.get(form) ?? []))];
  const sure = about.filter((death) => says(death, asked));
  return { sure, hints: about.filter((death) => !sure.includes(death) && death.hint(asked.first)) };
}

/** Whether it names who died. */
const named = new WeakMap<Death, boolean>();
function hasName(said: Said, death: Death): boolean {
  let is = named.get(death);
  if (is === undefined) {
    named.set(death, (is = allIn(death.near).some((name) => {
      const asked = A_PRONOUN.test(name) ? null : askedFor(said, [name]);
      return asked !== null && says(death, asked);
    })));
  }
  return is;
}

// ---------- my words on the app's pages ----------

const A_DAY = /^\d{4}(?:-\d\d(?:-\d\d)?)?$/;
/** What I wrote down on the app's own pages, each with the day I wrote it. What has no day of its own is left out. */
function pageLines(mine: Mine): Line[] {
  const out: Line[] = [];
  const add = (day: string | undefined, text: string, fear = false) => {
    if (day && A_DAY.test(day) && text.trim()) out.push({ day, text, chat: false, ...(fear ? { fear } : {}) });
  };
  for (const key of Object.keys(mine)) {
    const page = /^(dread|wish|chore|story|toself|day|chapter):(.+?)(?::(text|line|step|name))?$/su.exec(key);
    if (!page) continue;
    const [, kind, id, part] = page;
    if (kind === 'day') add(id, mine[key]);
    else if (!part) continue;
    else if (kind === 'chapter') add(`${id.slice(0, 4)}-12-31`, mine[key]);
    else add((part === 'line' && mine[`${kind}:${id}:day`]) || mine[`${kind}:${id}:on`], mine[key], kind === 'dread' && part === 'text');
  }
  return out;
}

// ---------- all of it ----------

/** Lines of two people: when we got together, and with whom. */
type Loves = { all: { day: string; title: string; names: string[] }[]; partners: Named[] };
const TOGETHER = /(?<!\p{L})(?:together|moved in|living with|married|engaged|engagement|wedding|anniversary|замуж|женил\p{L}*|поженил\p{L}*|расписал\p{L}*|свадьб\p{L}*|съехал\p{L}* с|годовщин\p{L}*|вместе)(?!\p{L})/iu;
const LIVED = /(?<!\p{L})(?:moved in|living (?:with|together)|married|съехал\p{L}*|замуж|женил\p{L}*|живем вместе)(?!\p{L})/iu;

/** `words`: what I wrote on the app's pages, and `ones` each line of it as it was read; `sad`, the lines that tell of a loss, and `dayOf`,
 * all I wrote on a day. */
type Had = { knows: Knows; said: object | null; dayOf: (day: string) => string[]; lines: Line[]; own: Said; loves: () => Loves; others: Others; over: Over; words: string; ones: Map<string, One>; sad: string; typed: Said; both: Over; marks: { of: string; out: Mine } | null };
const had = new WeakMap<Life, Had>();
const NOTES = 20; // lines read at once, when it goes in steps: the long ones among them take longest
const NOTHING: Said = { shorts: [], hurts: [], deaths: [], byWord: new Map(), begin: new Map(), like: new Map(), asked: new Map(), parted: [] };

function lovesOf(notes: readonly Note[]): Loves {
  const loves: Loves = { all: [], partners: [] };
  for (const { date, title } of notes) {
    if (!SAYS_LOVE.test(title.toLowerCase()) || !OF_LOVE.test(title)) continue;
    loves.all.push({ day: date, title, names: namesIn(title) });
    const [, first, last] = WITH.exec(title) ?? [];
    if (first && !kinOf(first)) loves.partners.push([fold(first), last ? fold(last) : null]);
  }
  return loves;
}

/** Whether a word in my lines is the name of somebody I know, or of my family; a child or a cat isn't meant. */
function knowsIn(life: Life): Knows {
  let firsts: Map<string, string[]> | null = null; // by how they begin
  const answers = new Map<string, boolean>();
  const read = (word: string): boolean => {
    if (kinIn(word) !== null) return !A_CHILD_OF_MINE.test(word);
    if (!firsts) {
      firsts = new Map();
      for (const name of new Set(life.people.flatMap((one) => (one.group ? [] : [fold(wordsOf(ofPerson(one.name))[0] ?? '')])))) {
        const begin = inRussian(name).slice(0, 2);
        if (name.length > 1) firsts.set(begin, [...(firsts.get(begin) ?? []), name]);
      }
    }
    const low = fold(word);
    const some = firsts.get(inRussian(low).slice(0, 2)) ?? [];
    return /^\p{Lu}/u.test(word) ? some.some((one) => alike(one, low)) : some.includes(low) && !everyday(low);
  };
  return (word) => {
    let is = answers.get(word);
    if (is === undefined) answers.set(word, (is = read(word)));
    return is;
  };
}

const OF_MY_FAMILY = /^(?:Mom|Dad|Grandma|Grandpa|Sister|Brother|Aunt|Uncle)$/u;
const TELLS_OF_DEATH = /(?<!\p{L})(?:died|passed|funeral|умер(?:ла|ли)?|скончал(?:ся|ась)|погиб(?:ла)?|не стало|похорон\p{L}*)(?!\p{L})/iu;
/** What my family wrote to me about a death, as if I had written it: "Mija, grandma passed this morning" from Mom, which I only answered with
 * "coming home". "My mom died" from her is not my mom, and is left out. */
function* familyTells(files: Pick<FileLife, 'replies' | 'said'>): Generator<void, (readonly [day: string, person: string, theirs: string, text: string])[]> {
  const family = new Map<string, boolean>();
  const isFamily = (name: string) => { let is = family.get(name); if (is === undefined) family.set(name, (is = OF_MY_FAMILY.test(kinOf(/^\p{L}+/u.exec(name)?.[0] ?? '') ?? '') || /(?<!\p{L})(?:сестр[аё]\p{L}*|брат\p{L}*|sister|brother|sis|bro)$/iu.test(name))); return is; };
  const tells = (text: string) => TELLS_OF_DEATH.test(text) && !/(?<!\p{L})(?:my|мо\p{L}{1,3})(?!\p{L})/iu.test(text);
  const line = (day: string, person: string, text: string) => [day, person, '', text.replace(/(?<!\p{L})(?:your|тво\p{L}{1,3}) /giu, '')] as const;
  // whose it is first: that is known after one message, and the words are looked for in each
  const answered = yield* eachOf(files.replies, TEXTS, ([day, person, text, , wrote]) => (isFamily(person) && tells(text) ? [line(wrote || day, person, text)] : []));
  const alone = yield* eachOf(files.said, TEXTS, ([day, chat, by, text]) => (by && by === chat && isFamily(chat) && tells(text) ? [line(day, chat, text)] : []));
  return [...answered, ...alone];
}

/** What was read of a life before, with the messages of these files. */
const readBefore = (life: Life, files: Pick<FileLife, 'replies' | 'said'> | null): Had | null => {
  const known = had.get(life);
  return known && (!files || known.said === files.replies) ? known : null;
};
/** My lines, read once for a life. `files` has my messages. */
const readLife = (life: Life, files: Pick<FileLife, 'replies' | 'said'> | null): Had => readBefore(life, files) ?? atOnce(readSteps(life, files));
/** The same ahead of a question, with stops (readahead.ts). */
export function* readOver(life: Life, files: Pick<FileLife, 'replies' | 'said'> | null): Generator<void, void> {
  if (!readBefore(life, files)) yield* readSteps(life, files);
}
function* readSteps(life: Life, files: Pick<FileLife, 'replies' | 'said'> | null): Generator<void, Had> {
  const notes: Note[] = [...life.years.flatMap((year) => year.yearNotes), ...[...life.months.values()].flatMap((month) => month.notes)];
  const knows = knowsIn(life);
  const lines: Line[] = yield* eachOf(notes, NOTES, ({ date, title, note }) => [{ day: date, text: note ? ofItsTitle(`${title}. ${note}`, knows) : title, chat: false }]);
  for (const month of life.months.values()) {
    for (const [day, text] of [...month.calendar, ...month.diary, ...month.kept]) lines.push({ day, text, chat: false });
    for (const [day, , text] of month.posts) lines.push({ day, text, chat: false, post: true });
  }
  const chats = files ? [...myMessages(files), ...(yield* familyTells(files))] : [];
  yield;
  const chat = (i: number): Line => ({ day: chats[i][0], text: chats[i][3], chat: true });
  const ones: One[] = [];
  for (const [texts, signs, of] of [[lines.map(({ text }) => text), MINE_SIGNS, (i: number) => lines[i]], [chats.map(([, , , text]) => text), CHAT_SIGNS, chat]] as const) {
    for (const one of yield* eachOf(yield* signedSteps(texts, signs), NOTES, ({ i, near, may }) => { const line = of(i); return A_DAY.test(line.day) ? [readOne(line, knows, near, may)] : []; })) ones.push(one);
  }
  const own = together(ones);
  yield;
  let read: Loves | null = null; // only when something is over: most of my notes tell of other things
  const loves = () => (read ??= lovesOf(notes));
  // an announcement, years, «мамы больше нет»: read when somebody is first asked about
  let lost: Loss[] | null = null;
  const losses = () => (lost ??= lossesOf(lines, chats.filter((one) => mayTell(one[3])).map((one) => ({ day: one[0], text: one[3], chat: true })), (names) => life.people.reduce((last, one) => (!one.group && one.last > last && mayBe(wordsOf(one.name), names) ? one.last : last), '')));
  let wished: { day: string; to: string }[] | null = null;
  const others: Others = { losses, people: life.people, wishes: () => (wished ??= (files ? myMessages(files) : []).filter(([, , , text]) => WISHES_ONE.test(text)).map(([day, to]) => ({ day, to }))) };
  const over = overOf([own], loves, others);
  const dayOf = (day: string) => [...lines.filter((line) => line.day === day).map(({ text }) => text), ...chats.filter((one) => one[0] === day).map((one) => one[3])];
  const before = readBefore(life, files); // a question may have read it while this stood still
  if (before) return before;
  const now: Had = { knows, said: files?.replies ?? null, dayOf, lines, own, loves, others, over, words: '', ones: new Map(), sad: '', typed: NOTHING, both: over, marks: null };
  had.set(life, now);
  return now;
}

/** The same with what I wrote on the app's pages: a line is read again only when it changed, and all is put together again only
 * when one that tells of a loss did. `mine` changes with every letter I type anywhere. */
function readBoth(life: Life, files: Pick<FileLife, 'replies' | 'said'> | null, mine: Mine): Had {
  const now = readLife(life, files);
  const lines = pageLines(mine);
  const keys = lines.map(({ day, text, fear }) => `${day}${fear ? '!' : ' '}${text}`);
  const words = keys.join('\n');
  if (words === now.words) return now;
  now.words = words;
  now.ones = new Map(lines.map((line, i) => [keys[i], now.ones.get(keys[i]) ?? readOne(line, now.knows)]));
  const sad = [...now.ones].filter(([, { death, parting, hurt }]) => (death && isDeath(death)) || parting || hurt);
  const of = sad.map(([key]) => key).join('\n');
  if (of !== now.sad) {
    now.sad = of;
    now.typed = together(sad.map(([, one]) => one));
    now.both = sad.length ? overOf([now.own, now.typed], now.loves, now.others) : now.over;
  }
  return now;
}

/** Whether somebody moved out of a home we had together: a note says that we moved in, with them or with nobody named. */
const livedTogether = (end: Parting, loves: () => Loves): boolean =>
  loves().all.some(({ day, title, names }) => day <= end.day && LIVED.test(title) && (!names.length || !end.from.length || share(names, end.from.map(([first]) => first))));

/** What a death is held against: the losses told in other words, whom I know, and whom I wished well. */
type Others = Pick<Over, 'losses'> & Omit<Alike, 'told'>;
function overOf(said: Said[], loves: () => Loves, { losses, people, wishes }: Others): Over {
  const parted = said.flatMap((one) => one.parted).filter((end) => (end.out ? livedTogether(end, loves) : end.from.length > 0 || end.likely.length > 0 || end.names.length > 0 || PARTED.test(end.text.toLowerCase())));
  const answers = new Map<string, boolean>();
  const over: Over = {
    losses,
    bornGone(who, alive = '', on = '') {
      if (!over.died([who], alive)) return false;
      const told = [...said.flatMap((one) => deathsOf(one, [who])?.sure ?? []), ...lossesFor(losses(), who).flatMap(({ lines }) => lines)];
      return !ofTheLiving(who, on, { people, told, wishes });
    },
    died(names, alive = '') {
      const key = `${names.join('\n')}\n${alive}`;
      let is = answers.get(key);
      if (is === undefined) {
        is = said.some((one) => deathsOf(one, names)?.sure.some((line) => addDays(endOf(line.day), SOON) >= endOf(alive || '0001-01-01')))
          || names.some((name) => lossesFor(losses(), name, alive && endOf(alive)).length > 0);
        answers.set(key, is);
      }
      return is;
    },
    ended(day, text) {
      if (!parted.length) return false;
      const names = namesIn(text);
      const love = OF_LOVE.test(text) && !wordsOf(text).some((word) => kinOf(word));
      return parted.some((end) => {
        if (end.day < day) return false;
        const same = share(names, end.names) || (!end.chat && share(names, end.from.map(([first]) => first))) || (share(names, end.likely.map(([first]) => first)) && loves().all.some((one) => TOGETHER.test(one.title) && share(names, one.names)));
        if (!same && (end.soft || (end.likely.length && !end.names.length && !end.from.length))) return false;
        // someone it names stays when the end was with another one; who isn't named may be anybody
        if (names.length && !same && (end.names.length || !love || (end.chat && !share(names, loves().partners.map(([first]) => first))))) return false;
        if (!names.length && !love) return false;
        return !loves().all.some((later) => later.day > end.day && (names.length ? share(names, later.names) : false));
      });
    },
  };
  return over;
}

/** What my lines say is over; worked out once for a life. `files` has my messages; with `mine` it knows what I wrote on the
 * app's pages too, as when "Mom's funeral" stands only among what I dreaded. */
export const over = (life: Life, files: Pick<FileLife, 'replies' | 'said'> | null = null, mine: Mine | null = null): Over => (mine ? readBoth(life, files, mine).both : readLife(life, files).over);

// ---------- who isn't brought up any more ----------

const PARTNER = /^(?:(?:my|our|мо[йяюе]\p{L}*|the) )?(?:(?:dear|beloved|lovely|любим\p{L}+) )?(?:husband|hubby|wife|boyfriend|bf|girlfriend|gf|partner|fianc[eé]e?|муж|жена|парень|девушка|партн[её]р|жених|невеста)(?!\p{L}|['’-])(?! of)/iu;
const LATE = /^(?:(?:my|our|мо[йяюе]\p{L}*) )?(?:late (?!night|shift)\p{L}|покойн)|(?<!\p{L})(?:died|passed away|умер(?:ла)?|не стало)(?!\p{L})/iu;
const WHOSE = /(?<!\p{L})(?:whose|чей|чья|у котор\p{L}+)(?!\p{L})/iu;

const FAMILY_BEFORE = 365; // days: a last message this long before "She is gone" may be hers
const OTHERS_BEFORE = 90;
const AFTER = 14; // days: mine to their phone, or theirs that came late
const APART_BEFORE = 180;
const APART_AFTER = 60; // days: what is still written after a parting
const DAILY_BEFORE = 45;
const A_YEAR = 365;
const SEEN = 10; // days before my chats end: a silence shorter than this is none, with family
const SEEN_OTHERS = 60; // and with a friend, whom I may write to once a month
const CLOSE = 4; // months of the six before a day in which we wrote
const DAILY = 30; // messages in each of three months
const FIT = 2; // more people than this fit a line without a name: then it says nothing of any of them
const GUESSED = 3; // more than this of all such lines together, over a whole life, and none is believed
const SAME_NAME = 3; // a line about Anna when I know ten of them

/** Someone in my chats as my lines may mean them. `called`: each of their names, in its words. */
type Known = { person: Person; words: string; kin: string | null; names: string[]; called: string[][]; partner: boolean };

/** Whether someone went silent around the day of a line while my chats with others went on. `quiet`: the last day a message can be from
 * for a silence of theirs. A line known only by its month or year tells of someone whose last message is in it. */
function silentAround({ day }: Line, before: number, after: number, quiet: string): (one: Known) => boolean {
  const exact = day.length === 10;
  const from = exact ? addDays(day, -before) : startOf(day);
  if (from > quiet) return NO;
  const last = exact ? addDays(day, after) : endOf(day);
  const until = last < quiet ? last : quiet;
  return ({ person }) => person.last >= from && person.last <= until;
}
/** Whether nobody can tell yet: my chats end around that day, and theirs with them. */
function maySilent({ day }: Line, end: string, quiet: string): (one: Known) => boolean {
  if (day.length < 10 || day < quiet || day > addDays(end, SOON)) return NO;
  const last = addDays(day, 2);
  return ({ person }) => person.last > quiet && person.last <= last;
}

const SHE = new Set(['Mom', 'Grandma', 'Sister']);
const HE = new Set(['Dad', 'Grandpa', 'Brother']);
/** Whether a line that says only "she" or only "he" can't be about this one of my family. */
function notThem(line: string, kin: string | null): boolean {
  if (!kin) return false;
  const [she, he] = [/(?<!\p{L})(?:she|her|она|е[её]|не[её])(?!\p{L})/iu.test(line), /(?<!\p{L})(?:he|his|him|он|его|него)(?!\p{L})/iu.test(line)];
  return she !== he && (she ? HE : SHE).has(kin);
}

/** "Mom and I went to the funeral", "Funeral. Mom cried all day", "The funeral of Mom's friend": alive on that day, and nothing of it is hers.
 * Only what one can't do any more: "Mom said no flowers" and "Mom is at peace" tell nothing of the kind. */
const FUNERAL = '(?:funeral|burial|memorial|wake|cemetery|похорон\\p{L}*|поминк\\p{L}*|кладбищ\\p{L}*)';
const present = new Map<string, RegExp>();
function wasThere(text: string, kin: string | null): boolean {
  if (!kin) return false;
  let is = present.get(kin);
  if (!is) {
    const forms = kinWords(kin).join('|');
    const one = `(?:my |мо\\p{L}+ )?(?:${forms})(?![\\p{L}'’-])`;
    const to = `(?:to|at|for) (?:the |a |his |her )?${FUNERAL}`;
    const we = `(?:\\p{L}+ )?(?:(?:went|drove|flew|came|go|are going|walked)(?: \\p{L}+){0,2} ${to}|(?:were|are) (?:${to}|there(?! for)|late|in tears|(?:both )?crying)|cried(?! (?:over|about|when|every))|sat (?:in|at|next|together)|stood (?:in|at|by|next|together))`;
    present.set(kin, (is = new RegExp(`(?<!\\p{L})(?:${[
      `${FUNERAL}(?: service)?(?: today| yesterday)? (?:with|с|со) ${one}`, `${one} and (?:i|\\p{L}+) ${we}`, `(?:i|we|\\p{L}+) and ${one} ${we}`,
      `${one} (?:\\p{L}+ )?(?:cried(?! (?:over|about|when|every))|cries|(?:is|was) (?:crying|in tears|there(?! for)|${to})|drove (?:us|me|\\p{L}+) (?:there|home|${to})|called (?:about|from|after) (?:the |his |her )?${FUNERAL}|(?:sang|spoke|read|played|fainted|came|went)(?: \\p{L}+){0,3} ${to})`,
      `${FUNERAL} (?:of|for) (?:my )?(?:${forms})['’]s (?!body)\\p{L}`, `(?:мы )?с ${one} (?:\\p{L}+ )?(?:плакали|стояли|(?:был[аи]?|ездил\\p{L}*|ходил\\p{L}*|поехал\\p{L}*|приехал\\p{L}*) (?:на|с) ${FUNERAL})`, `${one} (?:\\p{L}+ )?(?:плакала?|плачет|рыдала?|(?:был[а]?|приехала?|пришла|пришел|поехала?) (?:на|с) ${FUNERAL})`,
    ].join('|')})`, 'iu')));
  }
  return is.test(text.replace(/ё/gu, 'е'));
}

/** How many messages we wrote in a month, by name; each month put together when it is first asked about. */
const talks = new WeakMap<Life, Map<string, Map<string, number>>>();
function talkIn(life: Life, month: string, name: string): number {
  let months = talks.get(life);
  if (!months) talks.set(life, (months = new Map()));
  let talk = months.get(month);
  if (!talk) months.set(month, (talk = new Map(life.months.get(month)?.talk)));
  return talk.get(name) ?? 0;
}
/** The `n` months that end with the one a day is in. */
function monthsBefore(day: string, n: number): string[] {
  const last = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
  return Array.from({ length: n }, (_, i) => `${Math.floor((last - i) / 12)}-${pad(((last - i) % 12) + 1)}`);
}
/** Whether we both write, not only a shop or a group's bot to me. */
const bothWays = ({ messages, mine }: Person): boolean => mine >= messages * 0.1 && mine <= messages * 0.9;
/** Whether we were close when it happened: we wrote in most of the six months before that day. */
const wereClose = (life: Life, person: Person, day: string): boolean => bothWays(person) && monthsBefore(day, 6).filter((month) => talkIn(life, month, person.name) > 1).length >= CLOSE;
/** Whether we wrote about every day until we stopped. */
const wroteDaily = (life: Life, person: Person, day: string): boolean => bothWays(person) && monthsBefore(person.last < day ? person.last : day, 4).slice(1).every((month) => talkIn(life, month, person.name) >= DAILY);

/** Whether we still write, more than a year after a day: then what was over is something else by now, and they come up like others. */
function writeStill(life: Life, person: Person, day: string, end: string): boolean {
  if (person.last < addDays(end, -3 * SOON)) return false;
  const from = addDays(endOf(day), A_YEAR).slice(0, 7);
  let months = 0;
  for (const month of life.months.keys()) if (month >= from && talkIn(life, month, person.name)) months += 1;
  return months >= 6;
}

/** My child, or a cat: they hit and bite, and it is nothing of the kind. */
const A_CHILD_OF_MINE = /(?<!\p{L})(?:son|daughter|child|kid|baby|toddler|nephew|niece|grandson|granddaughter|cat|dog|puppy|kitten|pet|сын\p{L}*|доч\p{L}*|реб[её]нок|малыш\p{L}*|племянни\p{L}*|внук|внучка|кот|кошка|кот[её]нок|собака|п[её]с|щенок)(?!\p{L})/iu;
const MY_CHILD = /(?:^|\P{L})(?:my|our|мо[йяегою]+|наш(?![её]?л)\p{L}*) (?:\p{L}+ )?(?:son|daughter|baby|kid|cat|dog|puppy|kitten|сын\p{L}*|доч\p{L}*|кот\p{L}*|кошк\p{L}*|собак\p{L}*|пес) $/u;
const BORN = /^ (?:was born|is born|родил(?:ся|ась))/u;
const inSmall = new WeakMap<Line[], { all: string; child: Map<string, boolean> }>();
/** Whether one of my lines calls them my child or my cat, or tells that they were born. Only where their name stands is anything read. */
function childIn(lines: Line[], first: string): boolean {
  if (first.length < 2) return false;
  let had = inSmall.get(lines);
  if (!had) inSmall.set(lines, (had = { all: `\n${lines.map(({ text }) => text).join('\n').toLowerCase().split('ё').join('е')}\n`, child: new Map() }));
  const { all, child } = had;
  let is = child.get(first);
  if (is === undefined) {
    is = false;
    for (let at = all.indexOf(first); at >= 0 && !is; at = all.indexOf(first, at + first.length)) {
      const before = all.slice(Math.max(0, at - 40), at);
      is = MY_CHILD.test(before) || (/\P{L}$/u.test(before) && BORN.test(all.slice(at + first.length, at + first.length + 12)));
    }
    child.set(first, is);
  }
  return is;
}
/** Names that end like a woman's and are a man's. */
const HIS_NAME = /^(?:nikita|ilya|ilia|luca|luka|joshua|sasha|misha|grisha|kolya|vanya|petya|dima|pasha|yura|gena|kostya|tolya|vova|zhenya|seryozha|serezha|alyosha|lyosha|lesha|styopa|fedya|vasya|vitya|borya|slava|ezra|никита|илья|лука|саша|миша|гриша|коля|ваня|петя|дима|паша|юра|гена|костя|толя|вова|женя|сережа|алеша|леша|лева|степа|федя|вася|витя|боря|слава|фома)$/u;
/** Who may be the "he" of a line: named in it, or in another one of that day. `alone`: only the line itself is read, and whom I turned to is
 * left out; in the others they are one more person it may be. */
function whoDoes(text: string, unnamed: 'he' | 'she', alone: boolean): string[] {
  return [...text.matchAll(/(?<!\p{L})\p{L}[\p{L}-]+/gu)].flatMap(({ 0: word, index }) => {
    if (NOT_NAMES.test(word) || A_PRONOUN.test(fold(word)) || (kinIn(word) === null && !/^\p{Lu}/u.test(word))) return [];
    if (TURNED_TO.test(text.slice(Math.max(0, index - 14), index))) return alone ? [] : [word];
    const low = fold(word);
    return kinIn(word) === null && unnamed === 'he' && /[aая]$/u.test(low) && !HIS_NAME.test(low) ? [] : [word];
  });
}

/** Tells whether a mark or a line says who died in the year before a day: then "Christmas without him" is about that one. */
function whoDied(life: Life, mine: Mine, all: Said[]): (day: string) => boolean {
  const marked: string[] = [];
  for (const key in mine) {
    const name = /^person:(.*):gone$/su.exec(key)?.[1];
    if (name && said(mine, key)) marked.push(goneWhen(mine[key]) ?? life.people.find((person) => person.name === name)?.last ?? '');
  }
  return (day) => {
    const [from, until] = [addDays(startOf(day), -A_YEAR), addDays(endOf(day), SOON)];
    const near = (one: string) => one !== '' && startOf(one) <= until && endOf(one) >= from;
    return marked.some(near) || all.some((lines) => lines.deaths.some((one) => near(one.day) && hasName(lines, one)));
  };
}
/** "Anna's husband", "her son", «У Ани умер муж»: somebody else's. */
const A_THEIRS = /(?<!\p{L})(?:(?:her|his|their|your|\p{L}+['’]s|first|former|previous|ex) (?:\p{L}+ )?(?:husband|hubby|wife|boyfriend|girlfriend|partner|fianc|son|daughter|cousin|nephew|niece|best friend)|(?:[Уу] (?!меня|нас)\p{L}+|[Ее][её]|[Ее]го|[Ии]х|[Пп]ерв\p{L}+|[Бб]ывш\p{L}+) (?:\p{L}+ ){0,3}(?:муж|жен|сын|доч|партн|жених|невест|племянн|друг|подруг))/iu;
/** Whether a "no" of mine still holds for a line of that day: it was about what I had written until then. A bare "yes" is from before the day
 * was kept with it. */
const holds = (no: string | null, day: string): boolean => no !== null && (!A_DAY.test(no) || day === '' || startOf(day) <= no);
/** Together again, by a later note with their name: "Moved in with Tom", "Tom and I are back together". */
const again = (line: Line, called: string[][], loves: () => Loves): boolean => loves().all.some(({ day, title, names }) => day > line.day && TOGETHER.test(title) && share(names, called.map(([first]) => first)));

/**
 * Whom my lines say I lost: 'died'; or 'over', when we parted or it isn't sure.
 *
 * A line with a name marks the one it means. One without ("She is gone. I held her hand.") is believed of my family for whoever went
 * silent then, and of the one I said is my partner. Of others it is only believed when I wrote it for myself, on a known day, when
 * we were close until then, and when no more than two people fit; and when all such lines of my life together would take more than
 * three people away, none of them does. Without these limits twenty years of poems and old sorrows left a page with nobody on it. A
 * name too many I can answer with "They passed away"; that a friend is missing from a page I would never notice.
 */
function lostIn(life: Life, mine: Mine, { own, typed, loves, dayOf, lines: written }: Had, hurting: Set<string>, noted: Map<string, string>): Map<string, 'died' | 'over'> {
  const out = new Map<string, 'died' | 'over'>();
  // no chats: nobody to bring up, but for those I added by hand, and they have no last day to go by
  const end = life.people.reduce((day, { last, group }) => (!group && last > day ? last : day), life.people.some(({ group }) => !group) ? '2000-01-01' : '');
  if (!end) return out;
  const [quiet, longQuiet] = [addDays(end, -SEEN), addDays(end, -SEEN_OTHERS)];
  const all = [own, typed];
  const parted = all.flatMap((lines) => lines.parted);
  const hurts = all.flatMap((lines) => lines.hurts);
  const known: Known[] = life.people.filter(({ group }) => !group).map((person) => {
    const words = said(mine, mineKey.personIs(person.name)) ?? '';
    // every name they ever had here: one I changed or joined still stands in my lines
    const names = [...new Set([person.name, ...alsoCalled(mine, person.name), ...oldNames(mine, person, life.people)].map(ofPerson))].filter(Boolean);
    const kin = (words ? relationOf(words)?.kin : null) ?? names.map((name) => kinOf(wordOf(name))).find((one) => one !== null) ?? null;
    return { person, words, kin, names, called: names.map((one) => wordsOf(one).map(fold)).filter((one) => one.length), partner: PARTNER.test(words) };
  });
  const byFirst = new Map<string, Known[]>();
  if (parted.length || hurts.length) for (const one of known) for (const first of new Set(one.called.map(([word]) => word))) byFirst.set(first, [...(byFirst.get(first) ?? []), one]);
  const firsts = new Map<string, Known[]>();
  /** Everyone with this first name, in either alphabet. */
  const named = (first: string): Known[] => {
    let some = firsts.get(first);
    if (!some) firsts.set(first, (some = [...new Set([...byFirst].filter(([other]) => alike(first, other)).flatMap(([, them]) => them))]));
    return some;
  };
  /** Those a line may mean by a name: the words after the first one must fit when both have them. */
  const called = ([first, second]: Named): Known[] => named(first).filter((one) => one.called.some(([word, ...rest]) => alike(first, word) && (!second || !rest.length || rest.some((other) => alike(second, other)))));
  if (parted.length || hurts.length) for (const name of loves().partners) {
    const [most] = called(name).sort((a, b) => b.person.messages - a.person.messages); // "Moved in with Leo", and I know four
    if (most) most.partner = true;
  }
  // "Leo didn't die" ends that alone: whoever hurt me, or whom I parted from, stays out. "My late husband" in my own words for them holds
  const lives = ({ person, words }: Known, day: string) => holds(said(mine, mineKey.personNotDied(person.name)), day) && !(LATE.test(words) && !WHOSE.test(words));
  /** `day`: of the line it is by. `sure`: it says that they died, by name or as my husband, and then only "Leo didn't die" ends it. */
  const mark = (one: Known, as: 'died' | 'over', day: string, sure = false) => {
    const { name } = one.person;
    if (out.get(name) !== 'died' && (sure || !holds(said(mine, mineKey.personMayComeUp(name)), day)) && !((as === 'died' || sure) && lives(one, day))) out.set(name, as);
  };
  /** The day I wrote a line that says they died, the first one, for their page to ask with; `role` when it called them only "my husband" or "Dad". */
  const wrote = ({ person }: Known, { day }: Death, role = '') => {
    if (holds(said(mine, mineKey.personNotDied(person.name)), day)) return;
    const had = noted.get(person.name);
    if (!had || day < had.split('|')[0]) noted.set(person.name, `${day}|${role}`);
  };
  /** We wrote most then, or last. */
  const nearest = (some: Known[], day: string) => [...some].sort((a, b) => Number(wereClose(life, b.person, day)) - Number(wereClose(life, a.person, day)) || (a.person.last < b.person.last ? 1 : a.person.last > b.person.last ? -1 : b.person.messages - a.person.messages));
  /** Whom a first name alone means, of several who have it: the one I was close to then, or wrote with in that year, and of those the one I wrote
   * with the most. */
  const likeliest = (some: Known[], day: string) => {
    const near = ({ person }: Known) => (wereClose(life, person, day) ? 2 : person.last >= addDays(day, -365) ? 1 : 0);
    return [...some].sort((a, b) => near(b) - near(a) || b.person.messages - a.person.messages || (a.person.name < b.person.name ? -1 : 1));
  };

  // a line with their name about a death
  const sure = new Map<Death, Known[]>();
  const hints = new Map<Death, Known[]>();
  const byRole = new Map<Death, Set<Known>>(); // "Dad died": the line has only what they are to me, not their name
  const put = (to: Map<Death, Known[]>, death: Death, one: Known) => to.set(death, [...(to.get(death) ?? []), one]);
  for (const one of known) {
    const { words, kin, names } = one;
    if (words && LATE.test(words) && !WHOSE.test(words)) mark(one, 'died', '');
    for (const lines of all) {
      const found = deathsOf(lines, kin ? [...names, kin] : names);
      const named = kin && found?.sure.length ? deathsOf(lines, names)?.sure ?? [] : null;
      for (const death of found?.sure ?? []) {
        put(sure, death, one);
        if (named && !named.includes(death)) byRole.set(death, (byRole.get(death) ?? new Set()).add(one));
      }
      for (const death of found?.hints ?? []) put(hints, death, one);
    }
  }
  // "My husband died": whoever I call that on their page, or, when I call nobody that, the one I moved in with or married, if I didn't say
  // who they are
  const roles = new Map<string, { forms: string[]; some: Known[]; as: 'died' | 'over' }>();
  for (const one of known) {
    const close = one.words ? closeOne(one.words) : null;
    if (close) roles.set(close.role, { forms: close.forms, some: [...(roles.get(close.role)?.some ?? []), one], as: 'died' });
  }
  const [mostly] = known.filter((one) => !one.words && loves().partners.some(([first, last]) => one.called.some(([word, ...rest]) => alike(first, word) && (!last || !rest.length || rest.some((other) => alike(last, other)))))).sort((a, b) => b.person.messages - a.person.messages);
  if (mostly) for (const words of ['husband', 'wife', 'boyfriend', 'girlfriend', 'partner', 'fiance']) {
    const close = closeOne(words);
    if (close && !roles.has(close.role)) roles.set(close.role, { forms: close.forms, some: [mostly], as: 'over' });
  }
  for (const lines of all) for (const [role, { forms, some, as }] of roles) for (const death of deathsOf(lines, forms)?.sure ?? []) {
    if (death.post || A_THEIRS.test(death.near) || (role === 'best friend' && !/best friend|лучш/iu.test(death.near))) continue;
    for (const one of some) if (one.person.last <= addDays(endOf(death.day), SOON)) {
      mark(one, as, death.day, true);
      wrote(one, death, role);
    }
  }
  for (const [death, some] of sure) {
    const until = addDays(endOf(death.day), SOON);
    const silent = some.filter(({ person }) => person.last <= until); // who wrote long after that line is another one
    const [ours, others] = [silent.filter(({ kin }) => kin), likeliest(silent.filter(({ kin }) => !kin), endOf(death.day))];
    // once I said which Anna it was, the line is hers, unless I was close to another one then and not to her
    const gone = others.filter(({ person }) => isGone(mine, person.name));
    const hers = gone.length > 0 && (gone.some(({ person }) => wereClose(life, person, endOf(death.day))) || !wereClose(life, others[0].person, endOf(death.day)));
    const meant = hers ? gone : others.slice(0, SAME_NAME);
    for (const one of [...ours, ...meant]) mark(one, 'died', death.day, true);
    // all of them are left in peace, and only the likeliest one's page asks
    for (const one of [...ours, ...meant.filter((one) => !lives(one, death.day)).slice(0, 1)]) wrote(one, death, byRole.get(death)?.has(one) ? (one.kin ?? '').toLowerCase() : '');
  }
  for (const [death, some] of hints) {
    for (const one of some.filter(({ kin }) => kin).filter(silentAround(death, FAMILY_BEFORE, AFTER, quiet))) mark(one, 'died', death.day);
    if (death.day.length < 10) continue;
    const others = some.filter(({ kin }) => !kin).filter(silentAround(death, OTHERS_BEFORE, AFTER, longQuiet));
    for (const one of nearest(others.filter(({ person }) => wereClose(life, person, death.day)), death.day).slice(0, 1)) mark(one, 'died', death.day);
  }

  // a line about a parting: of all with that name the one it most likely means
  const guesses = new Map<Known, string>(); // with the day of the last line it is by
  const guess = (one: Known, day: string) => guesses.set(one, day > (guesses.get(one) ?? '') ? day : (guesses.get(one) as string));
  for (const line of parted) {
    const [day, soon] = [endOf(line.day), addDays(endOf(line.day), SOON)];
    const before = (one: Known) => one.person.first <= soon; // not whom I met after it
    const around = silentAround(line, APART_BEFORE, APART_AFTER, longQuiet);
    const close = (one: Known) => one.partner || wereClose(life, one.person, one.person.last < day ? one.person.last : day);
    const over = (one: Known) => !again(line, one.called, loves) && !writeStill(life, one.person, line.day, end);
    const meant = (name: Named): Known[] => {
      const some = called(name).filter(before);
      const rank = (one: Known) => Number(one.partner) * 4 + Number(around(one)) * 2 + Number(close(one));
      const [best] = nearest(some, day).sort((a, b) => rank(b) - rank(a));
      if (!best) return [];
      // "Leo" beside "Leo Hart" may be the same one in another app
      const twin = best.called[0].length > 1 ? some.find((one) => one !== best && one.called.every((words) => words.length === 1)) : undefined;
      return twin ? [best, twin] : [best];
    };
    for (const one of new Set(line.from.flatMap(meant))) {
      // "Leo moved out" ends something only when it was our home: a son or a neighbor moves out too
      if ((line.post ? one.partner || (around(one) && close(one)) : !line.out || around(one) || one.partner || livedTogether(line, loves)) && over(one)) mark(one, 'over', line.day);
    }
    for (const one of new Set(line.likely.flatMap(meant))) if ((one.partner || (around(one) && close(one))) && over(one)) mark(one, 'over', line.day);
    for (const one of new Set(line.maybe.flatMap(meant))) if (around(one) && close(one)) mark(one, 'over', line.day);
    // a quarrel: not a word since, and it is forgotten when one of us writes again
    for (const one of new Set(line.silent.flatMap(meant))) if (one.person.last <= addDays(day, 2) && one.person.last >= addDays(day, -APART_BEFORE) && close(one)) mark(one, 'over', line.day);
    if (!line.nobody || (line.out && !livedTogether(line, loves))) continue;
    const partners = known.filter((one) => one.partner && before(one));
    for (const one of partners) if (over(one)) mark(one, 'over', line.day);
    if (partners.length || line.out || line.chat || line.day.length < 10) continue;
    const daily = known.filter(silentAround(line, DAILY_BEFORE, APART_AFTER, longQuiet)).filter((one) => !one.kin && wroteDaily(life, one.person, line.day));
    if (daily.length === 1) guess(daily[0], line.day);
  }

  // whoever hurts me, also when we write on: somebody who is hit writes too
  for (const line of hurts) {
    const soon = addDays(endOf(line.day), SOON);
    const grown = (one: Known) => one.person.first <= soon && !A_CHILD_OF_MINE.test(one.words) && !childIn(written, one.called[0]?.[0] ?? '');
    const best = (some: Known[]) => nearest(some.filter(grown), endOf(line.day)).sort((a, b) => Number(b.partner) - Number(a.partner))[0];
    const whom = (first: string, last: string | null) => {
      const kin = kinIn(first);
      const some = kin ? known.filter((one) => one.kin === kin) : called([fold(first), last ? fold(last) : null]);
      const one = best(some);
      // "Leo" beside "Leo Hart" may be the same one in another app
      return one ? [one, ...some.filter((other) => other !== one && grown(other) && one.called[0].length > 1 && other.called.every((words) => words.length === 1))] : [];
    };
    let found = line.names.flatMap(([first, last]) => { const them = whom(first, last); return them.length || !last ? them : whom(last, null); }); // "Drunk Leo"
    if (!found.length && line.partner) found = known.filter((one) => one.partner && grown(one));
    if (!found.length && line.unnamed && !line.post && !line.names.length) {
      for (const texts of [[line.text], line.day.length === 10 ? [line.text, ...dayOf(line.day)] : []]) {
        const names = [...new Set(texts.flatMap((text) => whoDoes(text, line.unnamed as 'he' | 'she', texts.length === 1)))];
        const some = new Set(names.flatMap((name) => whom(name, null)).filter((one) => !one.kin || (line.unnamed === 'he' ? HE : SHE).has(one.kin)));
        const turnedTo = texts.length > 1 && !texts.some((text) => whoDoes(text, line.unnamed as 'he' | 'she', true).some((name) => whom(name, null).some((one) => some.has(one))));
        const firsts = new Set([...some].map(({ person }) => fold(wordsOf(person.name)[0] ?? '')));
        if (firsts.size > 1) break;
        if (firsts.size && !turnedTo) {
          found = [...some];
          break;
        }
      }
    }
    for (const one of found) {
      mark(one, 'over', line.day);
      if (!holds(said(mine, mineKey.personMayComeUp(one.person.name)), line.day)) hurting.add(one.person.name);
    }
  }

  // a line about a death that names nobody; whether it does is only looked at when somebody went silent then
  const told = whoDied(life, mine, all);
  const family = known.filter(({ kin }) => kin);
  for (const lines of all) for (const death of lines.deaths) {
    if (!death.open) continue;
    const exact = death.day.length === 10;
    // of my family also when nobody can tell yet
    const [silent, may] = [silentAround(death, FAMILY_BEFORE, AFTER, quiet), maySilent(death, end, quiet)];
    const mine = family.filter((one) => silent(one) || may(one));
    const fit = exact ? known.filter(silentAround(death, OTHERS_BEFORE, AFTER, longQuiet)).filter((one) => !one.kin && wereClose(life, one.person, death.day)) : [];
    if ((!mine.length && !fit.length) || !death.nobody() || hasName(lines, death)) continue;
    const another = told(death.day);
    const near = silentAround(death, OTHERS_BEFORE, AFTER, quiet);
    const ours = mine.filter((one) => !notThem(death.near, one.kin) && !wasThere(death.text, one.kin));
    for (const one of ours) if (!another || near(one)) mark(one, 'died', death.day);
    if (!another && !ours.some(near) && fit.length <= FIT) for (const one of fit) guess(one, death.day);
  }
  const more = [...guesses].filter(([{ person }]) => !out.has(person.name));
  if (more.length <= GUESSED) for (const [one, day] of more) mark(one, 'over', day);
  return out;
}

/** My words with a silent mark (same.ts: maybeGone) on everyone in my chats whom my lines say I lost: they died, by any name they
 * go by, or we parted, or they went silent around the day of a line that names nobody ("She is gone. I held her hand."). So they are
 * kept out of what comes up by itself. Nothing of it is kept, and it is gone when the line is. The same object when there is no one. */
export function withDied(mine: Mine, life: Life, files: Pick<FileLife, 'replies' | 'said'> | null = null): Mine {
  const now = readBoth(life, files, mine);
  let of = now.sad;
  for (const key in mine) if (key.startsWith('person:') && /:(?:is|names|may-come-up|not-died|gone)$/u.test(key)) of += `\n${key} ${mine[key]}`;
  if (now.marks?.of !== of) {
    const out: Mine = {};
    if (now.own.deaths.length || now.own.parted.length || now.typed.deaths.length || now.typed.parted.length || now.own.hurts.length || now.typed.hurts.length || / (?:late|died|passed)|покойн|умер|не стало/iu.test(of)) {
      const hurting = new Set<string>();
      const noted = new Map<string, string>();
      for (const [name, lost] of lostIn(life, mine, now, hurting, noted)) out[maybeGoneKey(name)] = lost;
      for (const [name, line] of noted) if (out[maybeGoneKey(name)]) out[`${NOTED}${name}`] = line;
      for (const name of hurting) out[`${HURTS_ME}${name}`] = 'yes';
    }
    now.marks = { of, out };
  }
  const { out } = now.marks;
  return Object.keys(out).length ? { ...mine, ...out } : mine;
}

const HURTS_ME = 'hurtsme:'; // never kept, as the other marks of withDied
/** Whether a line of mine says that they hurt me (hurtwords.ts). withDied keeps them out as somebody I parted from; besides, nobody offers them
 * to me as somebody to turn to, also when I chose them as mine. It ends when the line is gone, or when I let them come up again. */
export const hurtsMe = (mine: Mine, name: string): boolean => said(mine, `${HURTS_ME}${name}`) !== null;

/** Whether a line of mine of this year ("2026") says that somebody hurt me, with a name or without one: 'written' for myself, or only told in
 * a 'chat', where a game or a joke sounds the same. */
export function hurtIn(life: Life, files: Pick<FileLife, 'replies' | 'said'> | null, mine: Mine, year: string): 'written' | 'chat' | null {
  const { own, typed } = readBoth(life, files, mine);
  const known = (first: string) => kinIn(first) !== null || life.people.some(({ name, group }) => !group && alike(fold(wordsOf(name)[0] ?? ''), fold(first)));
  const some = [...own.hurts, ...typed.hurts].filter((line) => line.day.startsWith(year) && !(line.names.length && line.names.every(([first]) => A_CHILD_OF_MINE.test(first))) && (line.sure || line.partner || line.unnamed !== null || line.names.some(([first]) => known(first))));
  return !some.length ? null : some.some(({ chat }) => !chat) ? 'written' : 'chat';
}

/** What withDied marked them with: 'died', by a line of mine, or 'over', when we parted or it isn't sure; null for neither. */
export const lostBy = (mine: Mine, name: string): 'died' | 'over' | null => {
  const words = said(mine, maybeGoneKey(name));
  return words === 'died' || words === 'over' ? words : null;
};

const NOTED = 'wrotegone:'; // never kept, as the other marks of withDied
/** The day I wrote that they died, and what I called them there when it wasn't by name ("my husband"); null when no line of mine says it, or I
 * said on their page that it isn't so. */
export function wroteTheyDied(mine: Mine, name: string): { day: string; role: string | null } | null {
  const [day, role] = said(mine, `${NOTED}${name}`)?.split('|') ?? [];
  return day ? { day, role: role || null } : null;
}

/** Whom a line of mine from that day means when it says that somebody died ("Dad died", and my dad is Michael), so that I can be asked right
 * after I wrote it. Null for a group, for someone I marked already or answered about, and when no line of that day says it. */
export const meantBy = (people: readonly Person[], mine: Mine, day: string): Person | null =>
  people.find(({ name, group }) => !group && !isGone(mine, name) && lostBy(mine, name) !== null && wroteTheyDied(mine, name)?.day === day) ?? null;

// ---------- was there a death lately ----------

const LATELY = 92; // days

/**
 * Whether a mark or a line of mine tells of a death in the last three months: someone I marked, with when it was in my words or,
 * without it, when our last message is as near; "Grandpa's funeral" in my calendar, "She is gone" in a note, "Mom's funeral"
 * among what I dreaded, «умер дедушка» in what I wrote to someone. A pet counts, and a child who wasn't born. One too many
 * only makes the app quieter for a while.
 */
export function diedLately({ life, files, mine, today }: { life: Life | null; files: Pick<FileLife, 'replies' | 'said'>; mine: Mine; today: string }): boolean {
  const from = addDays(today, -LATELY);
  const near = (day: string) => endOf(day) >= from && startOf(day) <= addDays(today, SOON);
  for (const key in mine) {
    const name = /^person:(.*):gone$/su.exec(key)?.[1];
    if (!name || !said(mine, key)) continue;
    const day = goneWhen(mine[key]);
    if (day ? near(day) : (life?.people.find((person) => person.name === name)?.last ?? '') >= from) return true;
  }
  const { own, typed } = life ? readBoth(life, files, mine) : { own: NOTHING, typed: together(pageLines(mine).map((line) => readOne(line, () => false))) };
  const mineToo = (word: string) => !!kinOf(word) || !!life?.people.some(({ name, group }) => !group && alike(fold(wordsOf(name)[0] ?? ''), fold(word)));
  return [own, typed].some((lines) => lines.deaths.some((death) => {
    if (!near(death.day)) return false;
    if (death.nobody() || death.child()) return true;
    if (death.post) return false; // a poem, a singer, the news
    if (!death.chat) return hasName(lines, death);
    // in a chat, where phones and singers die too, only of family or someone I write with
    return wordsOf(death.near).filter(mineToo).some((word) => deathsOf(lines, [kinOf(word) ?? word])?.sure.includes(death));
  }));
}
