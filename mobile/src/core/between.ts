// One family of questions Ask has rules of its own for (families.ts): love and closeness: how and when I met somebody, a first date, how
// long we are together, moving in, fights and making up, a breakup, a divorce, gifts, trips the two of us took, what they call me.
//
// Nobody writes "we met on". The first messages of a chat say it: "hey, it's Owen, from the pottery class". A fight is told to a friend
// and not to the one it was with, its reason is in the next message, and making up comes days later with no name in it. So a question is
// read as something that happens between two people (HAPPENS), the lines that tell of it are found by the word index, and each is held to
// three things: that it happened (not "we nearly broke up"), that it happened to me (not "Kate and Tom broke up"), and with whom.
//
// In English and Russian. Phone-only.

import { placeAsked, sameName, trips } from './again.ts';
import { linesWith, words as stemsOf, type Entry, type Marks } from './ask.ts';
import { asWords, EMPTY, isNamed } from './closest.ts';
import { addDays, dayNumber } from './dates.ts';
import type { FromLines } from './families.ts';
import { asksAhead } from './future.ts';
import { voiceOf } from './greeting.ts';
import { kinOf } from './kin.ts';
import { atOnce, eachOf, inStepsBy } from './insteps.ts';
import { mayEndWith } from './lastword.ts';
import { clip, dateOf, fromOf, OWN, phrase, quoted, type LeadLife, type Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { around, keptOut, timeAskedOf, toldOf } from './nearest.ts';
import { cases } from './pets.ts';
import { low, namesThem, saidOf, whosIn, type Who } from './relatives.ts';
import { talkOf } from './saying.ts';
import { full, howLong } from './since.ts';
import * as ru from './words.ts';

// ---------- the question ----------

type What = 'met' | 'date' | 'together' | 'in' | 'out' | 'fight' | 'peace' | 'parting' | 'divorce' | 'wedding' | 'engaged' | 'gift' | 'went' | 'called' | 'opened';
type How = 'when' | 'where' | 'how' | 'why' | 'long' | 'many' | 'who' | 'what';
type Asked = { what: What; how: How; who: Who | null; first: boolean; russian: boolean; q: string };

const whole = (list: string) => new RegExp(`(?<!\\p{L})(?:${list})(?!\\p{L})`, 'u');
/** What a question is about, the first that fits: "made up after the fight" is about making up, and "how long were we together before the
 * breakup" about being together. */
const ABOUT: [What, RegExp][] = [
  ['opened', whole('first (?:thing|words?|message|text)(?: that)?(?: (?:ever|\\p{L}+))? (?:\\p{L}+ )?(?:said|say|wrote|write|texted|text|sent|send) (?:to )?(?:me|us)|first (?:thing|message|text|words?) (?:\\p{L}+ )?(?:ever )?(?:from|sent me|said to me|wrote (?:to )?me|texted me)|(?:перв\\p{L}+ (?:\\p{L}+ )?(?:написал\\p{L}*|сказал\\p{L}*)|(?:написал\\p{L}*|сказал\\p{L}*) (?:мне )?(?:\\p{L}+ )?перв\\p{L}+|перв\\p{L}+ (?:сообщени\\p{L}+|слов\\p{L}+) (?:мне )?от)')],
  ['gift', whole("(?:what|which) .*(?:give|gave|gift\\p{L}*|presents?|buy|bought|get me|got me|get from|got from)|(?:что|чего|чё|че|чем) .*(?:дарил|подарил)\\p{L}*|подар(?:ок|ки|ков)")],
  ['peace', whole('ma(?:ke|de|king) (?:it )?up|ma(?:ke|de) peace|patch(?:ed)? (?:it |things )?up|reconcil\\p{L}+|(?:get|got) back together|back on (?:speaking|good) terms|start(?:ed)? talking again|forg(?:ive|ave|iven)|помир\\p{L}+|примир\\p{L}+|прости(?:л|ла|ли)')],
  ['fight', whole('fights?|fought|fighting|argu(?:e|ed|ing|ments?)|fall(?:ing)? out|fell out|mad at|angry (?:at|with)|not (?:talking|speaking|talk|speak)|stop(?:ped)? (?:talking|speaking)|(?:по|раз|рас|пере)?руга\\p{L}+|(?:по|рас)?ссор\\p{L}*|(?:по)?сра(?:лись|лась|лся)|злил\\p{L}+|обижал\\p{L}+|обиделась|обиделся|не разговаривал\\p{L}*')],
  ['divorce', whole('divorc\\p{L}*|развод\\p{L}*|развел(?:ись|ась|ся|и)|разведен\\p{L}*')],
  ['engaged', whole('engage\\p{L}*|propos\\p{L}+|предложени[ея] руки|(?:сделал\\p{L}*|делал\\p{L}*) (?:мне |\\p{L}+ )?предложени[ея]|предложени[ея] (?:мне )?(?:сделал\\p{L}*|делал\\p{L}*)|помолв\\p{L}*|обручил\\p{L}*')],
  ['wedding', whole('wedding|marri\\p{L}+|marry|брак\\p{L}*|свадьб\\p{L}+|поженил\\p{L}+|женил(?:ись|ся|ась)|расписал\\p{L}+|(?:вы(?:шла|ходила) )?замуж\\p{L}*|женаты')],
  ['date', whole('(?:first|1st) (?:ever )?dates?|(?:first|1st) (?:went|go|going) out|(?:go|went) out (?:for )?the first time|перв\\p{L}+ (?:\\p{L}+ ){0,2}свидани\\p{L}+|свидани\\p{L}+ (?:\\p{L}+ ){0,2}перв\\p{L}+|впервые (?:\\p{L}+ ){0,3}свидани\\p{L}+|свидани\\p{L}+ (?:\\p{L}+ ){0,2}впервые')],
  ['in', whole('mov(?:e|ed|ing) in(?:to)?|(?:live|living|lived) together|съехал(?:ись|ась|ся)|съезжал(?:ись|ась|ся)|(?:начали|стали) жить')],
  ['went', whole('where .*(?:go|went|gone|travel\\p{L}*|been)|куда .*(?:ездил|летал|ходил|поехал|съездил|путешествовал)\\p{L}*|(?:ездил|летал|ходил|съездил)\\p{L}* .*куда')],
  ['together', whole('together|anniversary|dat(?:e|ed|ing)|(?:be|been|being|was|were|am|is) with|seeing|going (?:out|steady)|a couple|(?:a |our |the |my )relationship|boyfriend and girlfriend|вместе|годовщин\\p{L}+|встречаться|встречаемся|встречались|встречалась|встречался|отношени\\p{L}+|парой')],
  ['parting', whole('br(?:eak|oke|oken|eaking) (?:it )?(?:up|off)|breakup|split(?: up)?|dump(?:ed)?|end(?:ed)? (?:it|things)|(?:leave|left) me|уш(?:ел|ла) от меня|от меня уш(?:ел|ла)|separat(?:e|ed)|part(?:ed)? ways|расстал\\p{L}+|расстав\\p{L}+|разошлись|разошелся|разошлась|бросил\\p{L}*|разрыв\\p{L}*')],
  ['met', whole('met|meet|introduc\\p{L}+|got to know|get to know|know each other|(?:по)?знаком\\p{L}+')],
  ['out', whole('mov(?:e|ed|ing) out|съехал[аи]?|съезжал\\p{L}*|разъехал\\p{L}+|забрал\\p{L}* (?:\\p{L}+ )?вещи|выехал[аи]?')],
  ['in', whole('mov(?:e|ed|ing) in(?:to)?|mov(?:e|ed|ing)|liv(?:e|ed|ing)|съехал(?:ись|ась|ся)|съезжал(?:ись|ась|ся)|жить|жили|жила|жил|живем|переехал\\p{L}*')],
  ['gift', whole('give|gives|gave|given|get|got|gotten|bought|buy|gift\\p{L}*|presents?|(?:по)?дар(?:ил|ила|или|ит|ить|ю|им|ят)|подар(?:ок|ки|ков|ка|ками)|купил\\p{L}*|принес\\p{L}*')],
  ['called', whole('call|calls|called|nicknames?|pet names?|(?:на)?зыва(?:ет|ют|л|ла|ли|ем|ю|ешь)|прозвищ\\p{L}+|обращал\\p{L}+|обращает\\p{L}+')],
  ['went', whole('went|go|gone|been|travel\\p{L}*|trips?|vacation\\p{L}*|holidays?|ездил\\p{L}*|езжу|ездим|летал\\p{L}*|путешеств\\p{L}+|поездк\\p{L}+|отдыхал\\p{L}*|были|была|был|поехал\\p{L}*')],
];
/** «съехались» is moving in together, and «съехал» moving out: the same word but for its end. */
const TOGETHER_IN = whole('(?:mov(?:e|ed|ing) in|(?:live|living|lived) (?:together|with)|съехал(?:ись|ась|ся)|съезжал(?:ись|ась|ся)|жить вместе|жил[аи]? (?:вместе|с(?:о)?)|переехал\\p{L}* (?:вместе|ко мне|к|друг к другу)|съезд)');

/** Words a question of this kind may have besides what happened, whom with and when: they ask, or say how. A question with any other word
 * is about something more than that, and isn't answered by these rules: "when did Leo and I fight about the piano". */
const LITTLE = new Set(stemsOf(`although though even хотя хотел хотела решила решил exactly date day year month week time long many much first second last ever officially official finally really actually again back with each other one another person people start started starting begin began
get got getting become became been being since ago know find tell remember remind show happen happened happening reason cause big biggest huge bad worst story whole come came over about before after between together relationship love life history let lets
wanna want guess ask asked asks asking say said court take took make made makes give gave thing things stuff place places anything something everything kind only just still now then today both much often usually always decide decided decision
ласково нежно мило который которая каком какой какая какие какое каких число числа день дня году год года месяц месяце месяца неделю времени время раз раза разы первый первая первое первые первую первом последний последняя последнее последние последний_раз впервые
официально точно снова опять быстро долго давно прошло длился длилась длится продлился шел шла суде суд между друг друга друг_другом другом собой вообще началось началась начали стали сильно сильнее причина причине причины поводу повода история истории
всегда обычно часто чаще наши наша наш наше нашей нашего нашу отношения отношениях любовь вместе ссоры ссоре ссора ссору чем чего кого кто кем расскажи напомни скажи помнишь знаешь знаю случилось произошло было была были вдвоем двоем где куда какого
дарил дарила подарил подарила подарки подарок подарков подарить дарить решили решил решила получилось именно вобще один одна два две три четыре пять подряд сколько почему зачем когда как чё че чо`));
const HOLIDAYS = whole('christmas|xmas|birthday|bday|valentine\\p{L}*|anniversary|new year\\p{L}*|hanukkah|easter|graduation|wedding|др|день рождени\\p{L}+|дня рождени\\p{L}+|рождеств\\p{L}+|нов\\p{L}+ год\\p{L}*|нг|годовщин\\p{L}+|(?:14|четырнадцатое) фев\\p{L}*|(?:8|восьмое) марта|свадьб\\p{L}+|именин\\p{L}+');

/** Not about what was between us: what somebody said or thinks of it, what may come, and a meeting set for today. */
const NOT_MINE = whole("say|says|saying|tell|told|think|thinks|thought|dream\\p{L}*|movie|film|book|song|should|would|will|gonna|if|can|could|going to|говорил\\p{L}*|рассказывал\\p{L}*|думал\\p{L}*|думает|снил\\p{L}+|фильм\\p{L}*|книг\\p{L}*|песн\\p{L}+|буд\\p{L}+|если|ли|мо(?:жем|гу|жно)|хочу|хочет");
const MINE_EN = /(?<!\p{L})(?:i|we|me|us|our|ours|my)(?!\p{L})/u;
const MINE_RU = /(?<!\p{L})(?:я|мы|меня|мне|мной|мною|нас|нам|нами|наш(?!л|[её]л)\p{L}*|мо(?:й|я|е|и|его|ей|их|ему|им|ю))(?!\p{L})/u;
/** «когда поругались с Егором», «где познакомились»: a Russian question leaves "we" out. */
const NO_ONE_ELSE_RU = /(?<!\p{L})\p{L}+(?:л|ла|ли|лся|лась|лись)(?!\p{L})/u;

function howOf(q: string, what: What): How {
  if (whole('how many times|how often|сколько раз|как часто').test(q)) return 'many';
  if (whole('how (?:long|soon|fast|quickly|many)|сколько|как (?:долго|быстро|давно|скоро)|(?:за|через) (?:сколько|какое время)|на какой день').test(q)) return 'long';
  if (whole('why|what for|how come|reason|cause|because of what|(?:what|who).*(?:about|over)|(?:about|over) (?:what|who)|из за (?:чего|кого|какой|какого|чего то)|почему|за что|зачем|о чем|про что|причин\\p{L}*|повод\\p{L}*').test(q)) return 'why';
  if (whole('when|what (?:day|date|year|month|time)|which (?:day|year|month)|что за (?:день|число)|когда|(?:какого|какое) (?:числа|число)|в каком (?:году|месяце)|в какой (?:день|день недели)|date of').test(q)) return 'when';
  if (whole('where|where at|где|куда|откуда|в каком (?:городе|месте)|в каких (?:городах|местах|странах)').test(q)) return 'where';
  if (/^(?:so |and |а |и )?(?:who|whom|кто|кого|кому|с кем)(?!\p{L})/u.test(q) || whole('с кем|with who|with whom').test(q)) return 'who';
  if (whole('how did|how was|how we|how i|how do|как').test(q) && what !== 'called') return 'how';
  return what === 'gift' || what === 'called' ? 'what' : /anniversary|годовщин/u.test(q) ? 'when' : 'what';
}

/** Words of these questions, by their consonants alone: hurried typing drops or mixes up the vowels ("whn did we mvoe", "annivarsary"). */
const BY_BONES = new Map('when where move moved moving broke fight fought together anniversary married divorced apartment познакомились познакомились поссорились поругались помирились расстались съехались разъехались годовщина свидание'.split(' ').map((word) => [bones(word), word]));
function bones(word: string): string { return word.slice(0, 1) + word.slice(1).replace(/[aeiouyаеиоуыэюяъь]/gu, ''); }
const spelled = (q: string): string => q.split(' ').map((word) => { const right = word.length > 2 && !ru.isReal(word) ? BY_BONES.get(bones(word)) : undefined; return right && Math.abs(right.length - word.length) <= 2 ? right : word; }).join(' ');

function asked(question: string, life: LeadLife, marks: Marks): Asked | null {
  const q = spelled(asWords(question).replace(/(?<!\p{L})made it up(?!\p{L})/gu, 'made up').replace(/(?<!\p{L})(how|when|where|why|what)'d (?=\p{L})/gu, '$1 did '));
  if (q.length > 120) return null;
  // "how old was I when I met him" asks for an age, and "who did I meet that day" for a name
  if (/^(?:where|где) (?:did |do |have )?(?:we|мы) (?:live|жил)/u.test(q)) return null; // the town is told by my homes
  if (/(?<!\p{L})(?:how old|лет было|было лет|во сколько лет)(?!\p{L})|^(?:who|whom|кого|с кем) (?:did i|i|я) /u.test(q)) return null;
  const russian = ru.isCyrillic(q);
  const what = ABOUT.find(([, is]) => is.test(q))?.[0];
  if (!what) return null;
  const words = q.split(' ');
  const mine = (russian ? MINE_RU : MINE_EN).test(q) || what === 'engaged' || (what === 'fight' && /(?<!\p{L})(?:ссор\p{L}*|fight|argument) (?:с|со|with|w) /u.test(q));
  if (!mine && !(russian && (NO_ONE_ELSE_RU.test(q) || /(?<!\p{L})подарк/u.test(q))) && !((what === 'date' || what === 'out' || what === 'in' || what === 'gift') && words.length > 1)) return null;
  if (NOT_MINE.test(q) || asksAhead(question.toLowerCase(), null, life.today)) return null;
  const others = whosIn(words, life, marks).filter((one) => isNamed(one) && !PLAIN.has(one.said) && (!!one.name || !!one.kin || !stemsOf(one.said).some((stem) => LITTLE.has(stem) || OF_TIME.has(stem))) && !(one.from === one.to && !one.kin && !one.name && ABOUT.some(([, is]) => is.test(one.said))));
  // «варежки» in «что я дарила Глебу, кроме варежек»: beside somebody I know, a word my lines only have as a name counts with "and" before it
  for (const one of [...others]) if (!one.name && !one.kin && others.some((other) => other.name || other.kin) && !/^(?:and|with|w|и|с|со|или|or)$/u.test(words[one.from - 1] ?? '') && !question.includes(upper(one.said))) others.splice(others.indexOf(one), 1);
  if (others.length > 1) return null; // "when did Ann and Ben and I" and "when did my sister meet Leo" are not about two of us
  const [who = null] = others;
  if (!mine && !who && !russian) return null;
  // "when did my sister get married": it's hers, unless I stand beside her in it
  const beside = russian ? /(?<!\p{L})(?:мы|нас|нам|нами|мной|мне|меня|наш(?!л|[её]л)\p{L}*|я)(?!\p{L})|(?<!\p{L})(?:с|со|из за|от|для|у)(?!\p{L})|(?<!\p{L})подарк|ли(?:сь)?(?!\p{L})/u.test(q) : MINE_EN.test(words.filter((_, i) => !who || i < who.from || i > who.to).join(' ').replace(/(?<!\p{L})my(?!\p{L})/gu, (my) => (/my (?:birthday|bday|wedding|anniversary|graduation|place)/u.test(q) ? my : '')));
  if (who && !beside && what !== 'out' && what !== 'gift' && what !== 'date' && what !== 'engaged') return null;
  // any other word asks for something more
  const its = new Set(stemsOf(q.match(new RegExp(ABOUT.find(([one]) => one === what)?.[1].source ?? '', 'gu'))?.join(' ') ?? ''));
  const time = timeAskedOf(question, life.today) !== null;
  const left = words.filter((word, i) => (!who || i < who.from || i > who.to) && !EMPTY.has(word) && !/^\d+$/u.test(word) && !(russian && word.length < 3));
  const more = stemsOf(left.join(' ')).filter((stem) => !LITTLE.has(stem) && !its.has(stem) && !ALL_ITS.has(stem) && !(time && OF_TIME.has(stem)));
  // "how did I meet Priti in Porto": the place only says which Priti; a gift's day and a trip's place are read further on
  const how = howOf(q, what);
  const placed = what === 'met' && new RegExp(`(?<!\\p{L})(?:in|at|on|в|на) ${left.at(-1) ?? ''}$`, 'u').test(q) && more.length === 1;
  if (more.length && !(what === 'gift' && HOLIDAYS.test(q)) && what !== 'went' && !placed && !(how === 'why' && /anniversary|годовщин/u.test(q))) return null;
  return { what: what === 'out' && TOGETHER_IN.test(q) ? 'in' : what, how, who, first: whole('first|1st|впервые|перв\\p{L}+').test(q) && what !== 'date', russian, q };
}
/** Stems of the words of all these events, and of the time of year: neither asks for something more. */
const ALL_ITS = new Set(stemsOf(`fight fights fought fighting argue argued argument making made make peace patched reconcile reconciled together speaking talking terms forgive forgave divorce divorced divorcing engaged engagement propose proposed proposal wedding married marry marriage
date dates dated dating anniversary seeing going steady couple relationship break broke broken breaking breakup split dump dumped end ended leave left separate separated parted ways met meet meeting introduce introduced know known moved move moving live lived living boyfriend girlfriend
помирились помирилась помирился помириться мириться поругались поругалась поругался ругались ругаться ссора ссоры ссоре ссорились поссорились злилась злился обиделась обиделся разговаривали развод развода разводе развелись развелась развелся разведены
предложение помолвка помолвки брак брака браке свадьба свадьбы поженились женился расписались замуж свидание свидания годовщина годовщины встречаться встречались встречаемся отношения расстались расстались расставание разошлись бросил бросила разрыв
познакомились познакомилась познакомился знакомство знакомы знакомства съехались съехался съехалась съехал съехала разъехались вещи жить жили живем переехали переехала переехал знаем`));
/** Small words that a chat or a channel may be called by too ("And then she says"): in a question they are only words. */
const PLAIN = new Set('and or the with without from for at in on to of by did do does was were has had have my our me us we i it is are not no so but how when where why what who which that this these those и а но на в во с со у к по за из от до не ни же ли бы что как где кто когда нам нас нами мной мне меня мы я ты вы он она они его ее их все всё это так'.split(' '));
const OF_TIME = new Set(stemsOf('january february march april may june july august september october november december spring summer fall autumn winter weekend monday tuesday wednesday thursday friday saturday sunday yesterday last this past early late январе феврале марте апреле мае июне июле августе сентябре октябре ноябре декабре весной летом осенью зимой прошлом этом позапрошлом начале конце выходные вчера'));

// ---------- the lines that tell of it ----------

/** One sentence of a line, in small letters with its commas as words of their own. */
type Clause = { entry: Entry; /** who says it: null for me */ by: string | null; /** the one it is said to, when it's a chat of two */ to: string | null; text: string; words: string[]; /** which word of `text` each is */ at: number[]; low: string; asks: boolean; whole: string };
/** `mine`: my own sentence says it of me. `named`: whom it names beside me, as the line has it. */
type Telling = { entry: Entry; clause: Clause; at: number; end: number; /** the one it names, as written */ named: string | null; /** told with "we", "me and": of two people whoever they are */ two: boolean };

const BARE = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}']+$/gu;
const ONLY_LETTERS = /^\p{L}+$/u;
const SENTENCE = /[^.!?…\n;]+[.!?…\n;)]*/gu;
function clausesOf(entry: Entry): Clause[] {
  const told = toldOf(entry);
  const sides: { by: string | null; to: string | null; text: string }[] = told ? [
    { by: told.by, to: null, text: told.by === null ? '' : told.words },
    { by: null, to: told.group ? null : told.by ?? told.to, text: told.mine || (told.by === null ? told.words : '') },
  ] : [{ by: null, to: null, text: entry.text }];
  return sides.filter(({ text }) => !!text).flatMap(({ by, to, text }) => (text.match(SENTENCE) ?? []).map((part) => {
    const words: string[] = [];
    const at: number[] = [];
    low(part.trim()).split(/\s+/u).forEach((raw, i) => {
      if (ONLY_LETTERS.test(raw)) { words.push(raw); at.push(i); return; }
      const word = raw.replace(BARE, '').replace(/(?<=\p{L}{2})-(?:то|таки|ка)$/u, '');
      if (word) { words.push(word); at.push(i); }
      if (/[,:)]$|^[-\u2013\u2014]+$/u.test(raw)) { words.push(','); at.push(i); }
    });
    return { entry, by, to, text: part.trim(), words, at, low: words.join(' '), asks: /\?/u.test(part), whole: text };
  }));
}

const ALSO = '(?:(?:finally|just|officially|actually|already|both|kinda|totally|really|all|then|also|once|recently|basically|again|definitely|kind of|sort of|had|have|got|were|are|was|am|did|so|last night|yesterday|today|tonight|this morning|,) )*';
const OPENS = "(?:(?:and|but|so|then|yeah|yes|yep|omg|ok|okay|well|also|update|guess what|lol|ugh|btw|today|yesterday|last night|,) )*";
/** Me, or me and one more: "me and Leo", "Leo and I". `pair` is the one beside me. */
const I = `(?:(?<![\\p{L}'])(?:(?:me|i) (?:and|n|&) (?:my )?(?<pair>\\p{L}+)|(?:my )?(?<pair2>\\p{L}+) (?:and|n|&) (?:i|me|myself)|i|we|i've|we've|we'd|i'd|we're|i'm|im|weve|ive) ${ALSO}|^${OPENS}${ALSO})`;
const WITH = "(?: ,)?(?: (?:again|today|yesterday|last night|tonight|finally|a lot|bad|badly|so bad|hard))*(?: (?:with|w|w/|from)(?: my)? (?<obj>\\p{L}+(?:'s)?))?";
/** The verb alone: a quick look at a sentence before it's asked who did it. */
const VERB_OF = new WeakMap<RegExp, RegExp>();
const seen_ = (verb: string, all: RegExp): RegExp => { VERB_OF.set(all, new RegExp(`(?:${verb})(?!\\p{L})`, 'u')); return all; };
const en = (verb: string) => seen_(verb, new RegExp(`${I}(?:${verb})(?!\\p{L})${WITH}`, 'u'));
/** "Leo moved out", "he left me": told of them by their name, or by "he" when the lines around name them. */
const they = (verb: string) => seen_(verb, new RegExp(`(?<![\\p{L}'])(?<they>\\p{L}+) ${ALSO}(?:${verb})(?!\\p{L})`, 'u'));
const RU_WITH = '(?:(?: \\p{L}+)? (?:с|со) (?:(?:мо\\p{L}{1,3}|наш(?!л|[её]л)\\p{L}*|сво\\p{L}+|этим|этой) )?(?<obj>\\p{L}+))?';
const rus = (verb: string) => seen_(verb, new RegExp(`(?<!\\p{L})(?:(?:с|со) (?:мо\\p{L}{1,3} )?(?<pair>\\p{L}+) (?:\\p{L}+ ){0,3}?)?(?<verb>${verb})(?!\\p{L})${RU_WITH}`, 'u'));
const theyRu = (verb: string) => seen_(verb, new RegExp(`(?<!\\p{L})(?<they>\\p{L}+) (?:(?:мне|меня|вчера|сегодня|уже|наконец|вчера|снова|опять|все|таки|окончательно|от|сам|сама) )*(?:${verb})(?!\\p{L})`, 'u'));

type Event = { /** forms of its words, for the index */ forms: string; own: RegExp[]; /** «мы поругались», told with no word for who: held to its subject */ ru: RegExp[]; they: RegExp[]; /** the same words about something else */ not?: RegExp; /** also a fact when they say it to me */ theirs?: RegExp };
const NOT_UP = "(?! (?:my|his|her|your|our|their|a|an|the|for|some|that|this|of|stories|names|songs|words|excuses|by|most|all|half))";
const HAPPENS: Partial<Record<What, Event>> = {
  met: {
    forms: 'met introduced matched познакомились познакомилась познакомился познакомил познакомила познакомили знакомству',
    own: [en('(?:first )?met(?! (?:up|again|with|for|the|my|his|her|their|our|deadlines?))(?: (?:a|this|some|the) (?<some>guy|girl|man|woman|boy|person|lady|dude)| (?<obj2>someone|somebody|\\p{L}+))?'), en('(?:were |was |got )?introduced'), en('matched')],
    ru: [rus('познакомил(?:ись|ась|ся)|познакомил[аи]? (?:меня|нас)')], they: [they('introduced (?:us|me)|set us up')],
    not: /познаком\p{L}+ (?:\p{L}+ )?с (?:морем|творчеств\p{L}+|культур\p{L}+|город\p{L}+)|(?:in|with) person at last/u,
  },
  together: {
    forms: 'dating anniversary seeing couple together official girlfriend boyfriend встречаться встречаемся вместе годовщина годовщиной годовщину пара',
    own: [en("started (?:dating|seeing(?! (?:a|my|the) (?:psych|ther|doc|shrink|new ther))|going out)|got together(?! (?:for|in|at|on|to))|became (?:a couple|official)|(?:officially )?(?:dating|a couple(?! of)|official)|(?:been )?seeing (?:someone|somebody|a (?:guy|girl|man|woman))|(?:have|got) a (?:boyfriend|girlfriend)")],
    ru: [rus('(?:начали|стали|начала|начал|стала) встречаться|(?:мы )?теперь (?:официально )?вместе|(?:мы )?официально вместе|(?:мы )?(?:теперь )?пара')], they: [they("asked me to be (?:his|her|their) (?:girlfriend|boyfriend|partner)")],
    not: /встреча\p{L}+ (?:раз|редко|иногда|часто|по|в|на)|вместе (?:с|на|в|по|\p{L}+(?:ли|ть|ем|им))(?!\p{L})/u,
  },
  in: {
    forms: 'moved moving move lived living live apartment съехались съехаться переехал переехала переехали жить живем вместе',
    own: [en("moved in(?:to (?:our|his|her|their|my|the|a|an) (?:\\p{L}+ ){0,3}(?:place|apartment|flat|house|home|condo|studio))?(?: together)?(?! (?:to|there|the|a|for)(?!\\p{L}))|moved in together|(?:live|living|lived) together|moved into (?<obj2>\\p{L}+)'s (?:place|apartment|flat|house)|got (?:our|a|an) (?:own |first )?(?:place|apartment|flat|house) together")],
    ru: [rus('съехались|(?:стали|начали|теперь|уже) жить вместе|живем вместе|переехал(?:а|и)? (?:к нему|к ней|к (?<to>\\p{L}+)|вместе)')],
    they: [they('moved in(?: with me)?(?! (?:to|there|the|a|for)(?!\\p{L}))|moved into my place'), theyRu('переехал[аи]? ко мне|съехал(?:ся|ась) со мной')],
    not: /переехал\p{L}* к (?:родител\p{L}+|мам\p{L}+|пап\p{L}+)|moved in with my (?:parents|mom|dad|folks|sister|brother)/u,
    theirs: /(?<!\p{L})moved in(?:to (?:my|our) (?:place|apartment|flat|house))?(?!\p{L})|(?<!\p{L})(?:ты|вещи) (?:\p{L}+ )?(?:переехал|съехал)\p{L}*/u,
  },
  out: {
    forms: 'moved stuff keys things съехал съехала съехали разъехались вещи выехал выехала ушел ушла',
    own: [en('moved out')], ru: [rus('разъехались|съехал[аи]? (?:от|из)')],
    they: [they('moved out|(?:took|came for|picked up|came to get|got) (?:all )?(?:his|her|their|the rest of his|the rest of her) (?:stuff|things|boxes)'), theyRu('съехал[аи]?|выехал[аи]?|забрал[аи]? (?:свои |все |последние |остальные )?вещи|ушл?[её]?л?а? из дома|разъехались')],
    not: /съехал\p{L}* (?:с|на|по|в) (?!квартир|нашей|нашего|съемн)/u,
    theirs: /(?<!\p{L})(?:keys? (?:is|are) (?:on|under|in|with|at)|left (?:the|my|your) keys?|ключи (?:на|под|в|у|оставил\p{L}*)|оставил\p{L}* ключи|забрал\p{L}* (?:свои |все )?вещи)(?!\p{L})/u,
  },
  fight: {
    forms: 'fight fights fought fighting argued argument arguing row speaking talking поругались поругалась поругался поссорились поссорилась поссорился ругались ругалась ссора ссоре ссоримся ссорились посрались посралась посрался разругались разругалась рассорились рассорилась разговариваем повздорили поцапались поскандалили злюсь злилась обиделась обиделся',
    own: [en("(?:had|got in|got into|getting into|get into|having|in the middle of|in) (?:a |an |another |our |this |the |some |such a |one |yet another )?(?:(?:big|huge|bad|stupid|massive|terrible|awful|little|small|first|real|nasty|dumb|silly|horrible|major|ugly|worst|screaming|shouting|proper|tiny|loud) ){0,3}(?:fight|fights|argument|arguments|falling out|blowup|blow up)|(?:had|got into) (?:a |an |another )(?:(?:big|huge|bad|terrible|awful|proper|little) )?row|fought(?! (?:for|cancer|traffic|the|to|through|off|like|back|it|with (?:my|the|a) (?!husband|wife|boy|girl|sister|brother|mom|dad|son|daughter)))|argued|arguing|fell out|fighting(?! (?:for|to|the|against|cancer|off|back|with (?:my|the)))|not (?:talking|speaking)(?: to each other)?|(?:aren't|arent|weren't) (?:talking|speaking)"), new RegExp(`^${OPENS}(?:(?:big|huge|bad|stupid|another|a|had|first) ){0,3}(?:fight|argument)(?: last night| today| yesterday)? (?:with|w) (?:my )?(?<obj>\\p{L}+)`, 'u')],
    ru: [rus('(?:по|раз|рас|пере)?(?:ругал|ссорил)(?:ись|ась|ся)|(?:по|разо)?срал(?:ись|ась|ся)|повздорил\\p{L}*|поцапал(?:ись|ась|ся)|поскандалил\\p{L}*|(?:ругаемся|ссоримся)|(?:мы )?(?:в|большая|сильная|страшная) ссор[аеу]|не разговариваем')], they: [],
    not: /руга(?:л|ем)\p{L}* (?:на|матом)|food fight|fight (?:for|club|night)/u,
  },
  peace: {
    forms: 'made up peace patched back reconciled talking forgave fine okay good помирились помирилась помирился помириться примирились простила простил',
    own: [en(`made up${NOT_UP}|made it up|made peace|patched (?:it|things) up|(?:good|ok|okay|fine|talking|friends) (?:now|again)|talked it (?:out|over)|worked (?:it|things) out|(?:got )?back together|reconciled|sorted (?:it|things) out|hugged it out|forgave (?:him|her|(?<obj2>\\p{L}+))`)],
    ru: [rus('помирил(?:ись|ась|ся)|примирил(?:ись|ась|ся)|(?:снова|опять|уже) разговариваем')], they: [],
    not: /made up (?:my|your|his|her) mind/u,
  },
  parting: {
    forms: 'broke broken split breakup ended dumped left over done separated parted couple together пара вместе расстались рассталась расстался расставание разошлись бросил бросила бросили порвала порвал ушла ушел',
    own: [en("broke up|broken up|split up|split(?! (?:the|a|it|my|our|in|between|this))|called it (?:off|quits)|ended (?:it|things)(?! (?:up|by|early))|parted ways|(?<!got )separated|broke it off|dumped (?:him|her|(?<obj2>\\p{L}+))"), /(?<!\p{L})we(?:'re| are) (?:done|over|through)(?: for good)?(?= ,|$)|(?<!\p{L})(?:me|i) and (?<pair>\p{L}+) are (?:done|over|through)(?= ,|$)/u, /(?<!\p{L})we(?:'re| are| were) (?:no longer|not) (?:a couple|together)(?: anymore| any more)?(?!\p{L})/u],
    ru: [rus('расстал(?:ись|ась|ся)|разошлись|порвал[аи]?|бросил[аи]? (?:его|ее)|ушл[аи] от (?:него|нее)|ушел от (?:него|нее)'), /(?<!\p{L})мы (?:больше|уже) не (?:вместе|пара|встречаемся)(?!\p{L})/u],
    they: [they('broke up with me|dumped me|left me(?= (?:for|last|yesterday|today|after|because|again|this|two|three|in (?:january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|fall|autumn|winter))(?!\\p{L})| ,|$)|ended it|ended things|broke it off'), theyRu('(?<=меня )бросил[аи]?(?! (?:в|на|одн\\p{L}+))|бросил[аи]? меня(?! (?:в|на|одн\\p{L}+))|уш(?:ел|ла) (?:от меня|навсегда)|расстал(?:ся|ась) со мной')],
    not: /расстал\p{L}* (?:\p{L}+ )?с (?:деньг\p{L}+|вещ\p{L}+|иде\p{L}+|мечт\p{L}+|иллюзи\p{L}+|машин\p{L}+|кварт\p{L}+)|разошлись (?:\p{L}+ )?(?:в|по|около|поздно|рано|довольн\p{L}+|спать|во|к|далеко)|broke up (?:the|a|into)|бросил\p{L}* (?:курить|пить|рабо\p{L}+|уч\p{L}+|универ\p{L}*|институт\p{L}*|все|вс[её]|трубку|писать|в|на|ее на|его на|читать|монет\p{L}+)|over (?:at|in|on|to|the)/u,
  },
  divorce: {
    forms: 'divorced divorce развели развелись развелась развелся развод разведена разведен',
    own: [en('divorced|signed (?:the |our )?divorce(?: papers)?'), /(?<!\p{L})(?:(?:the|our|my) )?divorce (?:is |was |got |came |went )?(?:finally |officially )?(?:final|finalized|finalised|through|done|official|granted|over)(?!\p{L})/u],
    ru: [rus('развел(?:ись|ась|ся)|нас (?:\\p{L}+ )?(?:\\p{L}+ )?развели|развели|развод (?:оформлен|оформили|состоялся|получен)|получил[аи]? (?:свидетельство о )?развод\\p{L}*|(?:уже|официально) разведен\\p{L}*')], they: [],
    not: /развели (?:на|огонь|костер|меня на|руками|по|бардак|кошек|\p{L}+ на)|развел\p{L}* (?:огонь|костер|руками)/u,
  },
  wedding: {
    forms: 'married eloped knot поженились расписались обвенчались замуж женился свадьбу',
    own: [en('(?:got |just )?married(?! (?:to|for))|married(?= to)|eloped|tied the knot|said i do|married (?:him|her|(?<obj2>\\p{L}+))')],
    ru: [rus('поженились|расписались|обвенчались|вышла замуж|женился|сыграли свадьбу')], they: [],
    not: /расписал\p{L}* (?:в|за|на|стен|потолок)|not married/u,
  },
  engaged: {
    forms: 'engaged proposed marry ring предложение помолвлены обручились замуж',
    own: [en("(?:got )?engaged(?! (?:in|with))|proposed(?: to (?:him|her|(?<obj2>\\p{L}+)))?(?! (?:a|an|that|the|some|new|we|to))")],
    ru: [rus('обручил(?:ись|ась|ся)|помолвлены|сделал[аи]? (?:ей|ему) предложение')],
    they: [they('proposed(?: to me)?(?! (?:a|an|that|the|some|new|we|to))|popped the question|asked me to marry (?:him|her)'), theyRu('сделал[аи]? (?:мне )?предложение(?! \\p{L}+ться)|позвал[аи]? (?:меня )?замуж')],
  },
};

/** Said of what didn't happen: "if we broke up", «мы чуть не расстались», «хочу помириться». */
const UNREAL = whole("nearly|almost|never|not|didn't|didnt|don't|dont|won't|if|would|wouldn't|might|may|should|gonna|will|until|wish|pretend|imagine|dream\\p{L}*|чуть|едва|почти|не|если|бы|б|никогда|хочу|хочет|хотел\\p{L}*|надо|нужно|чтобы|буд\\p{L}+|приснил\\p{L}*|снил\\p{L}+|вдруг|как будто|словно|можно сказать|во сне|in (?:my|a) dream");
/** Words that may stand before a Russian verb said of me with no "I" in it: «вчера вечером опять поругались». */
const FREE_RU = new Set(`вчера сегодня опять снова сильно вечером утром ночью днем наконец то в итоге потом уже еще ужасно жутко страшно и а но ну вс все вот тоже даже окончательно официально давно недавно только что же так как-то раз два три слегка капитально прям прямо реально тут там да ой блин короче кстати сначала после поэтому сразу тогда теперь конечно кажется вроде наверное мам мама пап ань оль привет на неделе выходных прошлой прошлых этой днях просто перед новым годом нового года с утра до ночи слезами из-за за по телефону дома ура слава богу позавчера понедельник вторник среду четверг пятницу субботу воскресенье январе феврале марте апреле мае июне июле августе сентябре октябре ноябре декабре мы я`.split(' '));
const NOT_WHO = new Set(`him her them it he she they we i me my his their our your you everyone everybody people someone somebody nobody who each other this that these those the a an and but so because over about all both now again today yesterday tonight last first one two three no not yes ok lol work
ним ней ними нами вами собой друг кем кто он она они мы я ты вы все всеми этим этой тем той одним одной утра вечера ума и а но же уже опять снова`.split(/\s+/));

const count_ = (text: string) => (text ? text.split(' ').length : 0);
function tells(clause: Clause, event: Event, russian: boolean): Telling | null {
  if (clause.asks) return null;
  const direct = clause.by !== null && event.theirs?.exec(clause.low);
  if (direct && !event.not?.test(clause.low)) { const at = count_(clause.low.slice(0, direct.index).trim()); return { entry: clause.entry, clause, at, end: at + count_(direct[0]) - 1, named: null, two: true }; }
  for (const [kind, list] of [['own', russian ? event.ru : event.own], ['they', event.they]] as const) {
    if (clause.by !== null) continue; // what a friend writes of "we" is about them and somebody else
    for (const pattern of list) {
      const found = VERB_OF.get(pattern)?.test(clause.low) === false ? null : pattern.exec(clause.low);
      if (!found) continue;
      if (event.not?.test(clause.low)) return null;
      const its = found.groups ?? {};
      const at = count_(clause.low.slice(0, found.index).trim());
      const end = at + count_(found[0].trim()) - 1;
      const before = clause.words.slice(0, at);
      const comma = before.lastIndexOf(',');
      if (UNREAL.test(before.slice(Math.max(comma + 1, at - 4)).join(' ')) || UNREAL.test(found[0].replace(/not (?=talking|speaking|a couple|together)|не (?=разговарива|вместе|пара|встречаемся)/gu, '')) || /^ бы(?!\p{L})/u.test(clause.low.slice(found.index + found[0].length))) continue;
      // only supposed, however far before the verb it says so
      if (russian && before.slice(comma + 1).some((word) => word === 'б' || word === 'бы')) continue;
      const named = [its.pair, its.pair2, its.obj, its.obj2, its.to, kind === 'they' ? its.they : undefined].map((one) => one?.replace(/'s$/u, '')).find((one) => one && !NOT_WHO.has(one)) ?? null;
      let two = /(?<!\p{L})(?:we|us|we're|we've|нас|мы)(?!\p{L})/u.test(found[0]) || !!its.pair || !!its.pair2;
      if (kind === 'own' && russian) {
        const part = before.slice(comma + 1);
        const us = part.lastIndexOf('мы') >= 0 || part.lastIndexOf('я') >= 0;
        const other = part.some((word) => /^(?:он|она|они|кто|который|которая)$/u.test(word));
        if (other || (!us && !part.every((word) => FREE_RU.has(word) || /^\d/u.test(word) || word === its.pair))) continue;
        if (!us && comma >= 0 && /(?<!\p{L})(?:он|она|они|сказал\p{L}*|говорит|пишет|рассказ\p{L}+)(?!\p{L})/u.test(before.join(' '))) continue;
        two ||= part.includes('мы') || /(?:лись|ли)$/u.test(its.verb ?? '');
      }
      if (kind === 'they' && !named && !/^(?:he|she|they|он|она|они)$/u.test(its.they ?? '')) continue;
      return { entry: clause.entry, clause, at, end, named, two };
    }
  }
  return null;
}

/** Every line that tells of such a thing about me, the oldest first, once for a life. */
const tellingsOf = inStepsBy(function* (life: LeadLife, what: What): Generator<void, Telling[]> {
  const event = HAPPENS[what] as Event;
  const stems = new Set(stemsOf(event.forms));
  const some = [false, true].flatMap((chats) => linesWith(life.found, stems, chats)).filter((entry) => (entry.kind === 'chat' || (OWN.has(entry.kind) && entry.kind !== 'comment')) && entry.day.length >= 7 && entry.day <= life.today);
  yield;
  const all = yield* eachOf(some, 10, (entry): Telling[] => {
    for (const clause of clausesOf(entry)) { const one = tells(clause, event, ru.isCyrillic(clause.text)); if (one) return [one]; }
    return [];
  });
  return all.sort((a, b) => (a.entry.day < b.entry.day ? -1 : a.entry.day > b.entry.day ? 1 : 0));
});
const tellings = (what: What, life: LeadLife): Telling[] => tellingsOf(life, what);

// ---------- whom it is with ----------

const SPOUSE = /^(?:муж|мужа|мужу|мужем|жена|жены|жене|жену|женой|husband|wife|hubby|spouse|fianc\p{L}+)$/u;
const SWEETHEART = /^(?:boyfriend|bf|girlfriend|gf|partner|парень|парня|парню|парнем|девушк\p{L}+|бойфренд\p{L}*)$/u;
/** Somebody my lines tell of as mine: since when, whether we married, and the day it ended. */
type Partner = { who: Who; /** every way my lines name them: "Damir", «Дамир», «Дамик» */ all: Who[]; from: string; wed: string | null; to: string | null };
const PARTNERS = new WeakMap<Entry[], Partner[]>();
const keyOf = (who: Who) => low(who.first ?? who.name ?? who.said);
/** The other names of the one asked about, found among my partners. */
const ALSO_CALLED = new WeakMap<Who, Who[]>();
const SCREAMS = /(?<!\p{L})(\p{L})\1+(?!\p{L})/giu; // «ааааа» passes for any name with an "a" in it
/** "Met Daniel's sister Eva": the name only says whose sister she is. */
const OF_THEIRS = /(?<!\p{L})\p{L}+['’]s (?=(?:mom|mum|mother|dad|father|parents|sister|brother|wife|husband|girlfriend|boyfriend|friends?|son|daughter|kids?|cousin|aunt|uncle|family)(?!\p{L}))/giu;
const names = (who: Who, whole_: string): boolean => {
  const text = whole_.replace(OF_THEIRS, ' ');
  const by = (some: string) => namesThem(who, some) || (ALSO_CALLED.get(who) ?? []).some((one) => namesThem(one, some));
  return by(text) && by(text.replace(SCREAMS, ' '));
};
/** Whether two names are one person's: the same name, or a pet name nobody writes to me under («Дамик» for Damir): it begins alike. */
const sameOne = (a: Who, b: Who): boolean => {
  if (a.name && b.name) return a.name === b.name;
  const [x, y] = [keyOf(a), keyOf(b)];
  if (namesThem(a, y) || namesThem(b, x)) return true;
  const [i, j] = [ru.latin(x), ru.latin(y)];
  return i.length > 3 && j.length > 3 && i.slice(0, 3) === j.slice(0, 3) && ru.isCyrillic(x) !== ru.isCyrillic(y);
};
/** What is written between two who are together: "happy 2 years to us", "like a date", «давай съедемся». */
const LOVERS = whole("as a date|like a date|our first date|our anniversary|happy (?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten) (?:years?|months?) to us|be my (?:girl|boy)friend|marry me|asking me to move in|move in with me|наш(?!л|[её]л)\\p{L}+ годовщин\\p{L}+|наше первое свидание|выходи за меня|замуж за меня");
const MAYBE_LOVERS = whole("our (?:second )?date|happy anniversary|move in together|съехаться|съедемся|с годовщиной|(?:на|наше) свидание");
const LOVERS_FORMS = new Set(stemsOf('date anniversary years year months girlfriend boyfriend marry move together съехаться съедемся годовщина годовщиной свидание выходи замуж'));

const ASKED_ME = /(?<!\p{L})(\p{L}+) (?:just |finally |мне |меня )*(?:asked me to (?:move in|marry|be (?:his|her))|wants (?:us|me) to move in|предложил[аи]? (?:мне )?(?:съехаться|жить вместе|встречаться|пожениться)|позвал[аи]? (?:меня )?(?:замуж|жить вместе|жить к себе))(?!\p{L})/u;

/** "A year since Leo and I broke up": told of another day. */
const LONG_AGO = /(?<!\p{L})(?:years?|months?) (?:since|ago)|(?<!\p{L})(?:год|лет|года|месяц\p{L}*) (?:как|с тех пор|назад)(?!\p{L})/u;
function partners(life: LeadLife, marks: Marks): Partner[] {
  const had = PARTNERS.get(life.found);
  if (had) return had;
  const all: Partner[] = [];
  PARTNERS.set(life.found, all); // the rules below ask for them while they are being found
  atOnce(partnersIn(life, marks, all));
  return all;
}
/** The same ahead of a question, with stops: between them nobody sees a list that isn't finished. */
function* partnersAhead(life: LeadLife, marks: Marks): Generator<void, void> {
  const all: Partner[] = [];
  const steps = partnersIn(life, marks, all);
  while (!PARTNERS.has(life.found)) {
    PARTNERS.set(life.found, all);
    if (steps.next().done) return;
    PARTNERS.delete(life.found);
    yield;
  }
}
function* partnersIn(life: LeadLife, marks: Marks, all: Partner[]): Generator<void, void> {
  const mine = life.me?.name ? low(firstOf(life.me.name)) : null;
  const contacts = contactForms(life);
  const seen = (word: string, day: string, /** where it stands: a word nobody writes to me under has a capital there */ text = ''): Partner | null => {
    if (text && !contacts.has(low(word)) && !text.includes(upper(low(word)))) return null;
    const [who] = whosIn([low(word)], life, marks);
    if (!who || who.me || who.kin || PLAIN.has(low(word)) || FREE_RU.has(low(word)) || !(who.first ?? who.name) || kinOf(firstOf(who.name ?? who.first ?? '')) || (mine !== null && (keyOf(who) === mine || sameName(mine, keyOf(who))))) return null;
    let its = all.find((one) => one.all.some((other) => sameOne(other, who)));
    if (!its) all.push((its = { who, all: [], from: day, wed: null, to: null }));
    if (!its.all.some((other) => keyOf(other) === keyOf(who))) its.all.push(who);
    if (!its.who.name && who.name) its.who = who;
    if (day < its.from) its.from = day;
    return its;
  };
  for (const what of ['together', 'in', 'engaged', 'wedding'] as const) for (const { entry, clause, named } of tellings(what, life)) {
    yield;
    const name = named ?? /(?:(?:his|her|their) name(?:'s| is)|зовут) (\p{L}+)/u.exec(low(clause.whole))?.[1];
    const its = name && name !== 'someone' && name !== 'somebody' ? seen(name, entry.day, entry.text) : null;
    if (its && what === 'wedding' && (!its.wed || entry.day < its.wed)) its.wed = entry.day;
  }
  // "Leo moved out" ends it only when Leo is gone from my chats too: he may have moved to another flat
  const stillWrites = (word: string, day: string): boolean => { const [who] = whosIn([low(word)], life, marks); return !!who?.name && life.people.some(({ name, last }) => name === who.name && last.length === 10 && day.length === 10 && last > addDays(day, 90)); };
  const hints = new Map<string, string[]>();
  let n = 0;
  for (const entry of linesWith(life.found, LOVERS_FORMS, true)) {
    if (++n % 20 === 0) yield;
    const told = toldOf(entry);
    const name = told && !told.group ? told.by ?? told.to : null;
    if (!name || !told || entry.day > life.today) continue;
    const text = `${low(told.words)} . ${low(told.mine)}`;
    const word = firstOf(name).split(/\s+/)[0];
    if (!word) continue;
    if (LOVERS.test(text)) seen(word, entry.day);
    else if (MAYBE_LOVERS.test(text)) hints.set(word, [...(hints.get(word) ?? []), entry.day]);
  }
  // a note of mine: "I met Leo ... our anniversary is March 3"
  for (const entry of linesWith(life.found, LOVERS_FORMS)) {
    if (++n % 20 === 0) yield;
    if (!OWN.has(entry.kind) || entry.kind === 'comment' || entry.day > life.today || !/(?<!\p{L})(?:our (?:anniversary|first date)|наш(?!л|[её]л)\p{L}+ годовщин\p{L}+|наше первое свидание)(?!\p{L})/u.test(low(entry.text))) continue;
    const some = new Set(peopleIn(entry.text, life, marks).filter((one) => !one.me && !one.kin).map(keyOf));
    if (some.size === 1) seen([...some][0], entry.day);
  }
  // one "our date" may be a meeting at work
  for (const [word, days] of hints) if (new Set(days).size > 1) seen(word, days[0]);
  // "Leo asked me to move in", «Глеб предложил съехаться», told to a friend
  for (const entry of [false, true].flatMap((chats) => linesWith(life.found, stemsOf('asked offered wants предложил предложила позвал позвала зовет'), chats))) {
    if (++n % 10 === 0) yield;
    if ((entry.kind !== 'chat' && !OWN.has(entry.kind)) || entry.kind === 'comment' || entry.day > life.today) continue;
    for (const clause of clausesOf(entry)) { const name = clause.by === null && !clause.asks ? ASKED_ME.exec(clause.low)?.[1] : undefined; if (name) seen(name, entry.day, entry.text); }
  }
  for (const what of ['parting', 'divorce', 'out'] as const) for (const { entry, named, clause } of tellings(what, life)) {
    yield;
    const its = named && !LONG_AGO.test(clause.low) && !(what === 'out' && stillWrites(named, entry.day)) ? seen(named, entry.day, entry.text) : null;
    if (its && (!its.to || entry.day > its.to)) its.to = entry.day;
  }
  // "Leo came by with soup, we are not together anymore": it names him in the same sentence
  for (const one of tellings('parting', life)) if (!one.named && one.two && !LONG_AGO.test(one.clause.low)) for (const its of all) if (one.entry.day > its.from && (!its.to || one.entry.day > its.to) && (ofWhom(one, its.who, life, marks) ?? 0) >= 2.5) its.to = one.entry.day;
  // "we're divorced", which names nobody, and in the spring before it "Leo came for his things": he still writes to me about our son
  for (const { entry, named } of tellings('divorce', life)) {
    if (named || all.some((one) => one.to !== null && Math.abs(dayNumber(one.to.padEnd(10, '-01')) - dayNumber(entry.day.padEnd(10, '-01'))) < 1100)) continue;
    const left = tellings('out', life).filter((one) => one.named !== null && one.entry.day <= entry.day && dayNumber(entry.day.padEnd(10, '-01')) - dayNumber(one.entry.day.padEnd(10, '-01')) < 1100);
    const its = new Set(left.map((one) => low(one.named as string))).size === 1 ? seen(left[0].named as string, left[0].entry.day) : null;
    if (its) its.to = entry.day;
  }
  // the pet names I use of them when we fight and make up
  for (const what of ['fight', 'peace', 'met'] as const) for (const { named, entry } of tellings(what, life)) {
    yield;
    const [who] = named && (contacts.has(low(named)) || entry.text.includes(upper(low(named)))) ? whosIn([named], life, marks) : [];
    if (!who || who.me || who.kin) continue;
    const its = all.find((one) => one.all.some((other) => sameOne(other, who)));
    if (its && !its.all.some((other) => keyOf(other) === keyOf(who))) its.all.push(who);
  }
  // "we broke up", and made up a week after or moved in together in the summer: it went on
  for (const its of all) {
    yield;
    const to = its.to;
    if (!to) continue;
    const later = (what: What, days: number) => tellings(what, life).some((one) => one.entry.day > to && dayNumber(one.entry.day.padEnd(10, '-01')) - dayNumber(to.padEnd(10, '-01')) <= days && (one.named ? its.all.some((other) => namesThem(other, one.named as string)) : one.two && what === 'peace' && (ofWhom(one, its.who, life, marks) ?? 0) >= 1));
    if (later('wedding', 40000) || later('in', 40000) || later('peace', 60)) its.to = null;
  }
}
const partnerOf = (who: Who, life: LeadLife, marks: Marks): Partner | null => partners(life, marks).find(({ all }) => all.includes(who) || all.some((one) => sameOne(one, who))) ?? null;

/** The one a question means that names nobody ("our first date"), or names them by what they are to me («с мужем»). */
function meant(a: Asked, life: LeadLife, marks: Marks): Who | null {
  const who = whomOf(a, life, marks);
  const its = who && partnerOf(who, life, marks);
  if (!who || !its) return who;
  // «мы с Дамиком»: the chat is under Damir
  const one = who.name || !its.who.name ? { ...who } : { ...its.who, said: who.said, at: who.at };
  ALSO_CALLED.set(one, [who, ...its.all]);
  return one;
}
/** Those I write with, when there are any: a name without a chat may be a word read as one. */
const known = (some: Partner[]): Partner[] => { const by = some.filter(({ who }) => !!who.name); return by.length ? by : some; };
function whomOf(a: Asked, life: LeadLife, marks: Marks): Who | null {
  if (a.who && (a.who.first || a.who.name)) return a.who;
  const all = partners(life, marks).filter(({ who }) => ![...marks.quiet].some((name) => name === who.name || namesThem(who, name))); // somebody I keep out isn't told of unasked
  if (a.who) {
    if (!SPOUSE.test(a.who.said)) return a.who;
    const wed = known(all.filter((one) => one.wed));
    const now = wed.filter((one) => !one.to);
    const its = now.length === 1 ? now[0] : wed.length === 1 ? wed[0] : null;
    return its ? { ...a.who, ...its.who, kin: a.who.kin, said: a.who.said } : a.who;
  }
  // "when did we get married": the one my lines say I married
  const wed = a.what === 'wedding' && a.how !== 'long' ? known(all.filter((one) => one.wed !== null)) : [];
  if (wed.length === 1) return wed[0].who;
  const ended = a.what === 'parting' || a.what === 'divorce' || a.what === 'out' || (a.how === 'long' && /(?<!\p{L})(?:did|were|was|брак|длился|длилась)(?!\p{L})/u.test(a.q));
  const some = known(all.filter((one) => (ended ? !!one.to : !one.to)));
  return some.length === 1 ? some[0].who : !some.length && all.length === 1 ? all[0].who : null;
}

/** The first names I write with, in every form, for a quick look: asking of each word of a long day who it is takes seconds. */
const CONTACTS = new WeakMap<Entry[], Set<string>>();
function contactForms(life: LeadLife): Set<string> {
  let its = CONTACTS.get(life.found);
  if (!its) {
    its = new Set();
    for (const { name, group } of life.people) {
      const first = low(firstOf(name)).split(' ')[0];
      if (group || first.length < 2 || PLAIN.has(first)) continue;
      its.add(first);
      const russian = ru.isCyrillic(first) ? first : /^[a-z]{3,}$/u.test(first) ? low(ru.cyrillic(first)) : ''; // Damir is «Дамиром» in my Russian lines
      if (russian) for (const one of [russian, ...cases(russian)]) its.add(low(one));
    }
    CONTACTS.set(life.found, its);
  }
  return its;
}
/** Whom a sentence of mine names: somebody I write with, one of my family, or a word with a capital that isn't its first. */
function peopleIn(text: string, life: LeadLife, marks: Marks): Who[] {
  const contacts = contactForms(life);
  const some = [...text.matchAll(/\p{L}[\p{L}']*/gu)].filter(([word], i) => { const small = low(word); return !PLAIN.has(small) && (contacts.has(small) || kinOf(small) !== null || (/^\p{Lu}\p{Ll}/u.test(word) && (i > 0 || (!FREE_RU.has(small) && !ru.isReal(small))))); });
  return some.length > 40 ? [] : whosIn(some.map(([word]) => low(word)), life, marks).filter((one) => isNamed(one) && !PLAIN.has(one.said));
}

/** How surely a line is about somebody: 3 names them in it, 2 in the same message, 1.5 is said to them, 1 has them named around it, 0 names
 * nobody. Null when it is about another. */
function ofWhom({ entry, clause, named, two }: Telling, who: Who, life: LeadLife, marks: Marks): number | null {
  if (named) {
    if (new RegExp(`(?<!\\p{L})${named}['’]s \\p{L}`, 'iu').test(clause.text)) return null; // "met Daniel's sister"
    if (names(who, named)) return 3;
    const its = SPOUSE.test(named) || SWEETHEART.test(named) ? partnerOf(who, life, marks) : null;
    return its && its.from <= addDays(entry.day.length === 10 ? entry.day : `${entry.day}-01`, 400) && (!its.to || its.to >= entry.day) && (!SPOUSE.test(named) || !!its.wed) ? 3 : null;
  }
  if (clause.by !== null) return isTheirs(who, clause.by) ? 3 : null;
  // "we made up", said to a friend, is about somebody else, unless it's "I'm glad we made up"
  if (clause.to !== null && isTheirs(who, clause.to)) {
    const its = partnerOf(who, life, marks);
    const lone = !!its && partners(life, marks).every((one) => one === its || one.from > entry.day || (one.to !== null && one.to < entry.day));
    // "we made up. he's horrified": told to them of a third
    const third = /(?<!\p{L})(?:he|she|him|he's|she's|он|она|его|ему|ей|ним|ней|нее|него)(?!\p{L})/u.test(low(clause.whole));
    return two && (/(?<!\p{L})(?:you|glad|happy|met|тобой|рад\p{L}?|познаком\p{L}+)(?!\p{L})/u.test(clause.low) || (lone && !third)) ? 1.5 : null;
  }
  const only = (text: string): boolean | null => { const some = peopleIn(text, life, marks); return some.length ? some.every((one) => names(who, one.said)) : names(who, text) ? true : null; };
  if (names(who, clause.text)) return only(clause.text) === false ? null : 2.5;
  // a day of a diary names many: "Kate came by. We talked. We made up": the one named nearest is meant
  if (names(who, clause.whole)) {
    const parts = clause.whole.match(SENTENCE) ?? [];
    const here = Math.max(0, parts.findIndex((part) => part.trim() === clause.text));
    for (const step of [-1, 1, -2, 2, -3]) {
      const part = parts[here + step];
      if (part === undefined) continue;
      const its = only(part);
      if (its !== null) return its ? 2 : null;
    }
    // the title of a note says whom all of it is about
    return OWN.has(entry.kind) && only(/^([^:\n]{3,90}):\s/u.exec(clause.whole)?.[1] ?? '') === true ? 2 : null;
  }
  const { before, after } = around(entry, life.found, 6, 8);
  if ([...before, ...after].some((one) => { const told = toldOf(one); return names(who, told ? `${told.words} ${told.mine}` : one.text); })) return 1;
  return 0;
}
const isTheirs = (who: Who, chat: string): boolean => (who.name ? chat === who.name : false) || (!!who.first && sameName(firstOf(chat), who.first)) || (!who.first && !!who.kin && kinOf(firstOf(chat)) !== null && kinOf(firstOf(chat)) === kinOf(who.said));

type Chat = { name: string; first: string; last: string };
/** Their chats with me, the oldest first. The same person often has two, by the full name on Instagram and by the first one on the phone,
 * and we met in the one that began first; two that began far apart may be two people. */
function chatsOf(who: Who, life: LeadLife): Chat[] {
  const had = CHATS.get(who);
  if (had?.found === life.found) return had.chats;
  const chats = chatsFound(who, life);
  CHATS.set(who, { found: life.found, chats });
  return chats;
}
const CHATS = new WeakMap<Who, { found: Entry[]; chats: Chat[] }>();
function chatsFound(who: Who, life: LeadLife): Chat[] {
  // from the first message that is here
  const all = life.people.filter(({ name, group }) => !group && isTheirs(who, name)).map((one): Chat => ({ name: one.name, last: one.last, first: between([one], life, one.first, life.today)[0]?.day ?? one.first }));
  const main = all.find(({ name }) => name === who.name) ?? all[0];
  if (!main) return [];
  const surname = (name: string) => name.trim().split(/\s+/).slice(1).join(' ');
  const near = (day: string) => Math.abs(dayNumber(day) - dayNumber(main.first)) <= 60;
  return all.filter((one) => one === main || (one.first.length === 10 && main.first.length === 10 && near(one.first) && !(surname(one.name) && surname(main.name) && ru.isCyrillic(one.name) === ru.isCyrillic(main.name) && low(one.name) !== low(main.name))))
    .sort((a, b) => (a.first < b.first ? -1 : 1));
}
/** Every message between us two in these chats from one day to another, in their order. */
function between(chats: Chat[], life: LeadLife, from: string, to: string): Entry[] {
  const names = new Set(chats.map(({ name }) => name));
  const stems = new Set(chats.flatMap(({ name }) => stemsOf(name)));
  return linesWith(life.found, stems, true).filter((entry) => { if (entry.day < from || entry.day > to) return false; const told = toldOf(entry); return !!told && !told.group && names.has(told.by ?? told.to ?? ''); });
}

/** Their messages with one of these words, by the index: a chat may have thirty thousand. */
function inChats(chats: Chat[], life: LeadLife, forms: string): Entry[] {
  const names_ = new Set(chats.map(({ name }) => name));
  return linesWith(life.found, new Set(stemsOf(forms)), true).filter((entry) => entry.day <= life.today && [...names_].some((name) => entry.text.startsWith(name, entry.text.startsWith('Me to ') ? 6 : 0)) && names_.has(toldOf(entry)?.group ? '' : toldOf(entry)?.by ?? toldOf(entry)?.to ?? ''));
}

// ---------- the answer ----------

type Told = { say: string; lines: Entry[]; sure?: false; /** counted from many lines, so one line found before it doesn't stand in its way */ counted?: boolean };
const upper = (text: string) => text.replace(/^\p{L}/u, (letter) => letter.toUpperCase());
const sideOf = (entry: Entry, mine: boolean): string => { const told = toldOf(entry); return !told ? (mine ? entry.text : '') : mine ? told.mine || (told.by === null ? told.words : '') : told.by === null ? '' : told.words; };

/** A line as a sentence, cut to the part that tells: a diary's day is long, and "we made up" stands in the middle of it. */
function tell(entry: Entry, russian: boolean, told?: { clause: Clause; at: number; end: number }, /** what comes after the sentence belongs to it */ on = false): string {
  if (!told) return phrase(entry, russian);
  const { clause } = told;
  const its = toldOf(entry);
  let most = its?.by && its.mine ? on ? 16 : 10 : 18;
  const words = clause.whole.trim().split(/\s+/u);
  if (words.length <= most) return phrase(entry, russian);
  const opens = clause.whole.trim().slice(0, Math.max(0, clause.whole.trim().indexOf(clause.text))).split(/\s+/u).filter(Boolean).length;
  const at = opens + (clause.at[told.at] ?? 0);
  const end = opens + (clause.at[told.end] ?? 0);
  const from = end - opens < most - 2 ? opens : Math.max(0, at - (on ? 3 : 5));
  if (!on) {
    const its = opens + clause.text.split(/\s+/u).length - from;
    most = Math.max(5, Math.min(most, its));
    // three words are too few, and five may stop in the middle of what comes next: "I met Hugo; together we…"
    if (its < 5) { const ends = words.slice(from + most - 1, from + most + 8).findIndex((word) => /[.,;:!?)]$/u.test(word)); if (ends > 0) most += ends; }
  }
  const part = `${from ? '…' : ''}${words.slice(from, from + most).join(' ').replace(/(?<=.)[,;:]$/u, from + most < words.length ? '' : '$&')}${from + most < words.length ? '…' : ''}`;
  return phrase({ ...entry, text: entry.text.replace(clause.whole, () => part) }, russian);
}
/** The day it happened: "we had a fight last night" was the day before. */
const dayOf = ({ entry, clause }: Telling): string => (entry.day.length === 10 && /(?<!\p{L})(?:last night|yesterday|вчера)(?!\p{L})/u.test(clause.low) ? addDays(entry.day, -1) : entry.day);

const short = (who: Who, russian: boolean, at = 0) => saidOf(who, at, russian);
const unknown = (why: string, rest: Entry[] = []): FromLines => ({ reply: { kind: 'unknown', why, rest: rest.slice(0, 4), sure: true, settled: true } as Reply, uses: [] });

// ----- how we met

/** "It's Owen from the pottery class", "Rita gave me your number", «это Глеб, мы вчера познакомились»: how a first message says who writes. */
const INTRO = whole("(?:it's|its|it is|this is|i'm|im|i am|my name is|my name's|names) (?:the )?(?:\\p{L}+ ){1,4}(?:, )?(?:the |we |who |that )?(?:from|met|at|sat|talked|spoke)|(?:the|that) (?:\\p{L}+ )?(?:guy|girl|one|man|woman|lady|person|dude) (?:from|at|who|with|you met)|(?:gave me|got|have|found) your (?:number|contact|email|insta\\p{L}*|profile)|(?:you|u) (?:said|told me|asked me) to (?:text|call|write|message)|(?:nice|great|good|lovely|fun|glad) (?:to meet|meeting|to have met) (?:you|u)|we (?:just )?(?:met|matched)|(?:are you|r u|you're|youre|you are) the (?:one|guy|girl|woman|man|person)|remember me|(?:from|at) (?:last night|the party|yesterday)|(?:дал|дала|дали|взял|взяла|нашел|нашла) (?:мне )?(?:ваш|твой) \\p{L}+|(?:ваш|твой) (?:телефон|номер|контакт) (?:мне )?(?:дал\\p{L}*)|(?:приятно|рад|рада|рады) (?:был\\p{L}* )?(?:познакомиться|знакомству|познакомится)|мы (?:\\p{L}+ )?(?:познакомились|виделись|встретились|встречались|пересеклись)|(?:вы|ты) (?:та|тот)(?: сам\\p{L}+)?|меня зовут|(?:это|я) \\p{L}+(?: ,)?(?: (?:с|со|из|от|мы|который|которая)|$)|нас (?:выбрал|познакомил|свел)\\p{L}*|(?:выбрал|предложил|посоветовал|порекомендовал)\\p{L}* (?:мне )?(?:тебя|вас)|(?:matched|paired|introduced) (?:us|me with you)|(?:recommended|suggested) you");
/** "I joined that choir and met you there", said to them years on. */
const MET_YOU = whole("met (?:you|u)(?! (?:up|at|in the|there at|later|tomorrow|tonight|soon))|встретил[аи]? (?:там )?(?:тебя|вас)|познакомил(?:ась|ся|ись) с (?:тобой|вами)");
const HAS_PLACE = /(?<!\p{L})(?:from|at|on|in|through|by|с|со|из|от|на|в|у|через) (?!you(?!\p{L})|me(?!\p{L})|the way|вами|тобой|меня|тебя)\p{L}/u;
const YEARS_ON = whole("first met|years? ago|years since|the day we met|when we met|how we met|night we met|since we met|лет назад|год назад|года назад|когда мы познакомились|как мы познакомились");

function howMet(a: Asked, who: Who, life: LeadLife, marks: Marks, open: (entry: Entry) => boolean): Told | null {
  const { russian } = a;
  const chats = chatsOf(who, life);
  const first = chats[0]?.first ?? null;
  const off = (day: string) => (first && day.length === 10 && first.length === 10 ? dayNumber(day) - dayNumber(first) : null);
  const all = tellings('met', life).filter(({ entry }) => open(entry));
  // "I met Owen", in a note of any day, or at the time; "Owen and I met in Porto" ten years on is a day like others
  const told = all.filter((one) => { const how = ofWhom(one, who, life, marks); const far = off(one.entry.day); return how !== null && how >= 2 && (far === null || far <= 60 || YEARS_ON.test(one.clause.low) || (one.entry.kind !== 'chat' && !one.two)); })
    .sort((x, y) => Number(off(y.entry.day) !== null) - Number(off(x.entry.day) !== null) || (x.entry.day < y.entry.day ? -1 : 1))[0];
  const toThem = told ? undefined : linesWith(life.found, stemsOf('met встретила встретил познакомилась познакомился'), true).flatMap((entry) => (entry.day <= life.today && open(entry) ? clausesOf(entry) : [])).find((clause) => clause.by === null && clause.to !== null && isTheirs(who, clause.to) && !clause.asks && MET_YOU.test(clause.low) && !UNREAL.test(clause.low) && clause.words.length > 4);
  // "so I met this girl at the library", to a friend, the day before our first message
  const someone = all.find((one) => { const far = off(one.entry.day); return !one.two && far !== null && far >= -5 && far <= 5 && /(?<!\p{L})(?:met|познакомил\p{L}+)(?: \p{L}+)? (?:a|this|some|someone|somebody|с одн\p{L}+|с парнем|с девушкой|с мужчиной)(?!\p{L})/u.test(one.clause.low); });
  const opening = first === null || first.length !== 10 ? [] : between(chats, life, first, addDays(first, 14)).filter(open).slice(0, 10);
  const saysWho = (entry: Entry): boolean => [false, true].some((mine) => clausesOf(entry).some((clause) => (clause.by === null) === mine && INTRO.test(clause.low) && (!/^(?:это|я) /u.test(INTRO.exec(clause.low)?.[0] ?? '') || (!mine && names(who, clause.text)))));
  const intro = opening.find(saysWho);
  const lines = [...(told ? [told.entry] : []), ...(intro ? [intro] : []), ...(toThem ? [toThem.entry] : []), ...(!told && someone ? [someone.entry] : [])].slice(0, 2);
  if (!lines.length || (a.how === 'where' && !lines.some((entry) => HAS_PLACE.test(low(`${sideOf(entry, false)} ${sideOf(entry, true)}`))))) return null;
  const say = lines.map((entry) => (entry === told?.entry ? longer(told, russian, a.how === 'when' ? 18 : 45) : entry === someone?.entry ? tell(entry, russian, someone) : entry === toThem?.entry ? tell(entry, russian, { clause: toThem, at: count_(toThem.low.slice(0, toThem.low.search(MET_YOU)).trim()), end: 40 }) : phrase(entry, russian))).join(russian ? '. ' : ' ');
  if (told || !intro) return { say, lines };
  return { say: russian ? `Это видно по первым сообщениям. ${say}` : `Our first messages tell it. ${say}`, lines };
}
/** How something came to be is told in more words than a day is: a note of mine is quoted at some length. */
function longer(told: Telling, russian: boolean, most: number): string {
  const { entry, clause } = told;
  // a day typed with no stops: from a few words before it
  const skip = told.at > 9 ? (clause.at[told.at] ?? 0) - 4 : 0;
  const opens = clause.text.split(/\s+/u).slice(0, skip).join(' ').length;
  const at = Math.max(0, clause.whole.indexOf(clause.text)) + (skip > 0 ? opens + 1 : 0);
  const text = clause.whole.slice(at);
  if (!OWN.has(entry.kind) || text.split(/\s+/u).length <= 18 || most <= 18) return tell(entry, russian, told);
  const day = dateOf(entry.day, russian);
  return russian ? `${day}, мои слова: ${quoted(`${at ? '…' : ''}${clip(text, most)}`, true)}` : `${entry.day.length === 10 ? 'On' : 'In'} ${day} I wrote: ${at ? '…' : ''}${clip(text, most)}`;
}

// ----- the first date

const INVITES = whole("(?:(?:do|would|will) you |you )?(?:want|wanna|like|love|care|free|down) (?:to )?(?:\\p{L}+ ){0,3}(?:dinner|drinks?|coffee|lunch|brunch|movies?|walk|tacos|pizza|date|beer|wine|ice cream|concert|museum|show|out|bite|something)|(?:can|could|may|let) (?:i|me) (?:take|buy|invite|cook) you|(?:let's|lets|how about|we should) (?:\\p{L}+ ){0,2}(?:dinner|drinks?|coffee|lunch|movie|walk|date|beer|ice cream|out)|(?:as|like) a date|on a date|(?:пойдем|пойдемте|пошли|давай|давайте|может|можно|хочешь|хотите|хотела|приглашаю|пригласить|сходим|зову) (?:\\p{L}+ ){0,4}(?:погуля\\p{L}+|кофе|кино|ужин\\p{L}*|поужина\\p{L}+|свидани\\p{L}+|прогул\\p{L}+|бар|вин\\p{L}+|театр|музе\\p{L}+|концерт|парк|ресторан|встретиться)|(?:приглашаю|пригласить) (?:вас|тебя)");
const AFTER = whole("(?:had|having) (?:so much |a lot of |such )?(?:fun|a (?:\\p{L}+ )?(?:great|good|lovely|nice|wonderful|amazing|perfect|really \\p{L}+) (?:time|night|evening|day|walk))|best \\p{L}+ of my life|that was (?:so |really |very )?(?:fun|nice|great|lovely|amazing|perfect|the best)|(?:tonight|last night|today|yesterday) was (?:so |really |very )?(?:fun|nice|great|lovely|perfect|amazing|good)|thanks? (?:you )?for (?:tonight|dinner|last night|today|coffee|the \\p{L}+)|(?:get|got|made it) home(?: safe| ok)?|спасибо за (?:\\p{L}+ )?(?:вечер|ужин|прогулку|сегодня|вчера|кофе|компанию|день|свидание)|(?:хорош|чудесн|отличн|прекрасн|классн|замечательн)\\p{L}+ (?:\\p{L}+ )?(?:вечер|прогулк\\p{L}+|день|свидани\\p{L}+|погуляли)|(?:как )?(?:доехал|добрал|дошл|дошел)\\p{L}*|было (?:очень |так )?(?:здорово|классно|хорошо|круто|прекрасно|замечательно|весело)");
const WENT_OUT = whole('(?:was|were|been|went|walked|dinner|lunch|coffee|drinks|movie|date) (?:\\p{L}+ ){0,4}(?:with|w)|(?:гулял\\p{L}*|ходил\\p{L}*|ужинал\\p{L}*|были|сидел\\p{L}*|свидани\\p{L}+) (?:\\p{L}+ ){0,3}(?:с|со)');

type Dated = Told & { day: string };
function firstDate(a: Asked, who: Who, life: LeadLife, marks: Marks, open: (entry: Entry) => boolean): Dated | null {
  const { russian } = a;
  // "our first date was at the aquarium"
  const said = [false, true].flatMap((chats) => linesWith(life.found, stemsOf('date dates свидание свидании свидания'), chats)).filter((entry) => (entry.kind === 'chat' || OWN.has(entry.kind)) && entry.day <= life.today && open(entry)).find((entry) => clausesOf(entry).some((clause) => /(?<!\p{L})(?:(?:our|my|the) (?:very )?first date(?!\p{L})|first date (?:with|w) |перв\p{L}+ (?:нашего |нашем |наше )?свидани\p{L}+)/u.test(clause.low) && !/idea|if |should|next|other people/u.test(clause.low) && !clause.asks && ((clause.to !== null && isTheirs(who, clause.to)) || (clause.by !== null && isTheirs(who, clause.by)) || (clause.by === null && names(who, clause.whole)))));
  const chats = chatsOf(who, life);
  const first = chats[0]?.first;
  const worked = !first || first.length !== 10 ? null : (() => {
    const lines = between(chats, life, first, addDays(first, 45)).slice(0, 120).filter(open);
    const one = (entry: Entry) => [false, true].some((mine) => INVITES.test(low(sideOf(entry, mine)).replace(/[^\p{L}\p{N}' ]+/gu, ' ')));
    const invites = lines.filter(one);
    const invite = invites.find((entry) => /(?<!\p{L})date(?!\p{L})|свидани/u.test(low(entry.text))) ?? invites[0];
    if (!invite) return null;
    const until = addDays(invite.day, 14);
    const its = linesWith(life.found, new Set(chats.flatMap(({ name }) => stemsOf(firstOf(name))).concat(who.first ? stemsOf(who.first) : []))).filter((entry) => entry.kind === 'calendar' && entry.day >= invite.day && entry.day <= until && names(who, entry.text) && open(entry));
    const told = [...linesAt(life, invite.day, until)].filter((entry) => entry !== invite && open(entry) && entry.kind === 'chat' && !!toldOf(entry)?.mine === true && names(who, sideOf(entry, true)) && WENT_OUT.test(low(sideOf(entry, true))));
    const after = lines.find((entry) => entry.day > invite.day && entry.day <= until && AFTER.test(low(`${sideOf(entry, false)} ${sideOf(entry, true)}`).replace(/[^\p{L}\p{N}' ]+/gu, ' ')));
    const day = its[0]?.day ?? told[0]?.day ?? after?.day;
    if (!day) return null;
    const proof = after && Math.abs(dayNumber(after.day) - dayNumber(day)) <= 1 ? after : its[0]?.day === day ? its[0] : told[0];
    return { day, lines: [invite, proof] };
  })();
  if (said) return { say: phrase(said, russian), lines: [said, ...(worked?.lines ?? [])], day: worked?.day ?? said.day };
  if (!worked) return null;
  const say = worked.lines.map((entry) => phrase(entry, russian)).join(russian ? '. ' : ' ');
  return { ...worked, say: russian ? `Первым свиданием это нигде не названо, но похоже на ${full(worked.day, true)}. ${say}` : `No line calls it our first date, but it looks like ${full(worked.day, false)}. ${say}` };
}
/** The lines of a stretch of days, by the first and the last: they are kept in the order of their days. */
function linesAt(life: LeadLife, from: string, to: string): Entry[] {
  const { found } = life;
  let [a, b] = [0, found.length];
  while (a < b) { const mid = (a + b) >> 1; if (found[mid].day < from) a = mid + 1; else b = mid; }
  const out: Entry[] = [];
  for (let i = a; i < found.length && found[i].day <= to; i++) out.push(found[i]);
  return out;
}

// ----- how long we are together

const NUMBERS: Record<string, number> = { one: 1, a: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, один: 1, два: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10, одиннадцать: 11, двенадцать: 12 };
const NUMBER = `(?<n>\\d{1,2}|${Object.keys(NUMBERS).join('|')})`;
const TOGETHER_FOR = [
  new RegExp(`(?<!\\p{L})happy ${NUMBER}(?:st|nd|rd|th)? ?(?<unit>years?|yrs?|months?)?(?: anniversary| to us| together| baby| babe| my love)(?!\\p{L})`, 'u'),
  new RegExp(`(?<!\\p{L})${NUMBER} (?<unit>years?|yrs?|months?) (?:together|of us|with (?:you|(?<obj>\\p{L}+))|today with (?<obj2>\\p{L}+))(?!\\p{L})`, 'u'),
  new RegExp(`(?<!\\p{L})(?:нам |уже )?${NUMBER} (?<unit>год|года|лет|месяц\\p{L}*) (?:вместе|как мы вместе|нам|с (?<obj>\\p{L}+))(?!\\p{L})`, 'u'),
];
const MONTH_DAY = new RegExp(`(?<!\\p{L})(?<m>january|february|march|april|may|june|july|august|september|october|november|december)(?: the)? (?<d>\\d{1,2})(?:st|nd|rd|th)?(?![\\d\\p{L}])|(?<![\\d\\p{L}])(?<d2>\\d{1,2})(?:-?го)? (?<m2>${ru.OF_MONTHS.map(low).join('|')})(?!\\p{L})`, 'u');
/** "Our anniversary is March 3": its day in the year that lies nearest to when we met or first went out. */
function saidDay(who: Who, life: LeadLife, open: (entry: Entry) => boolean, near: string | undefined): Start | null {
  const said = ofAnniversary(who, life, open);
  const its = said && (names(who, said.whole) || (said.to !== null && isTheirs(who, said.to))) ? MONTH_DAY.exec(said.low)?.groups : undefined;
  if (!said || !its || !near || near.length !== 10) return null;
  const month = its.m ? EN_MONTHS.indexOf(its.m) : ru.OF_MONTHS.map(low).indexOf(its.m2 ?? '');
  const end = `-${String(month + 1).padStart(2, '0')}-${(its.d ?? its.d2 ?? '').padStart(2, '0')}`;
  const day = [-1, 0, 1].map((n) => `${Number(near.slice(0, 4)) + n}${end}`).sort((x, y) => Math.abs(dayNumber(x) - dayNumber(near)) - Math.abs(dayNumber(y) - dayNumber(near)))[0];
  return Math.abs(dayNumber(day) - dayNumber(near)) <= 60 ? { day, lines: [said.entry], how: 'counted' } : null;
}
const EN_MONTHS = 'january february march april may june july august september october november december'.split(' ');
type Start = { day: string; lines: Entry[]; how: 'counted' | 'told' | 'date' | 'met' | 'least'; /** by "we've been together for five years", told to a friend on any day */ rough?: true };
/** From which day we are together: by "happy 2 years to us", by "we started dating", by the first date, or at least since "I'm seeing someone". */
function startOf(a: Asked, who: Who, life: LeadLife, marks: Marks, open: (entry: Entry) => boolean): Start | null {
  const marked = [false, true].flatMap((chats) => linesWith(life.found, stemsOf('years year months month лет года год месяц месяца месяцев'), chats)).flatMap((entry) => {
    if ((entry.kind !== 'chat' && !OWN.has(entry.kind)) || entry.day.length !== 10 || entry.day > life.today || !open(entry)) return [];
    for (const clause of clausesOf(entry)) for (const is of TOGETHER_FOR) {
      const its = is.exec(clause.low)?.groups;
      if (!its || clause.asks || UNREAL.test(clause.low)) continue;
      const other = its.obj ?? its.obj2;
      const theirs = other ? names(who, other) : clause.to !== null ? isTheirs(who, clause.to) : clause.by !== null ? isTheirs(who, clause.by) : names(who, clause.whole);
      const n = Number(its.n) || NUMBERS[its.n];
      if (!theirs || !n) continue;
      const months = /^(?:month|месяц)/u.test(its.unit ?? '') ? n : n * 12;
      const at = Number(entry.day.slice(0, 4)) * 12 + Number(entry.day.slice(5, 7)) - 1 - months;
      return [{ entry, day: `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, '0')}-${entry.day.slice(8)}`, to: !other && (clause.to !== null || clause.by !== null) }];
    }
    return [];
  });
  const date = firstDate(a, who, life, marks, open);
  // a day long after the first line that tells of us two is no beginning
  const its = partnerOf(who, life, marks);
  const early = (day: string) => !its || day.length !== 10 || its.from.length !== 10 || dayNumber(day) - dayNumber(its.from) <= 60;
  // said to each other on the day itself, before a note that rounds it
  const greeting = marked.filter(({ to }) => to)[0];
  if (greeting) return { day: greeting.day, lines: [greeting.entry, ...(date && Math.abs(dayNumber(date.day) - dayNumber(greeting.day)) <= 3 ? date.lines : [])], how: 'counted' };
  const began = tellings('together', life).filter((one) => open(one.entry) && early(one.entry.day) && (ofWhom(one, who, life, marks) ?? 0) >= 1.5);
  const told = began.find(({ clause, at, end }) => /start|got together|became|asked me|начал|стал|теперь/u.test(clause.words.slice(at, end + 1).join(' ')));
  if (told) return { day: dayOf(told), lines: [told.entry], how: 'told' };
  const meeting = its ? tellings('met', life).find((one) => one.entry.day.length === 10 && open(one.entry) && !YEARS_ON.test(one.clause.low) && one.named !== null && names(who, one.named) && !one.two) : undefined;
  const itsDay = saidDay(who, life, open, date?.day ?? meeting?.entry.day);
  if (itsDay) return itsDay;
  if (date) return { day: date.day, lines: date.lines, how: 'date' };
  // "I met Damir", of one who became mine
  const met = meeting;
  if (met && !(marked[0] && Math.abs(dayNumber(marked[0].day) - dayNumber(met.entry.day)) > 60)) return { day: met.entry.day, lines: [met.entry], how: 'met' };
  if (marked[0]) return { day: marked[0].day, lines: [marked[0].entry], how: 'counted', rough: true };
  return began[0] ? { day: began[0].entry.day, lines: [began[0].entry], how: 'least' } : null;
}
/** The tellings of the last breakup, the first of them first: it is told again for months, and it's another one only when we made up between. */
function lastEnd(ends: Telling[], who: Who | null, life: LeadLife, marks: Marks): Telling[] {
  const made = tellings('peace', life).filter((one) => who !== null && (ofWhom(one, who, life, marks) ?? 0) >= 1.5).map(({ entry }) => entry.day);
  let from = ends.length - 1;
  while (from > 0 && dayNumber(ends[from].entry.day.padEnd(10, '-01')) - dayNumber(ends[from - 1].entry.day.padEnd(10, '-01')) <= 300 && !made.some((day) => day >= ends[from - 1].entry.day && day <= ends[from].entry.day)) from -= 1;
  return ends.slice(Math.max(0, from));
}
/** The last day we were together, by the line that says it ended. */
function endOf(who: Who, life: LeadLife, marks: Marks, open: (entry: Entry) => boolean, from: string): Telling | null {
  const ends = [...tellings('divorce', life), ...tellings('parting', life)].filter((one) => one.entry.day > from && !LONG_AGO.test(one.clause.low) && open(one.entry) && (ofWhom(one, who, life, marks) ?? 0) >= 1.5).sort((x, y) => (x.entry.day < y.entry.day ? -1 : 1));
  return partnerOf(who, life, marks)?.to ? lastEnd(ends, who, life, marks)[0] ?? null : null;
}
/** "Our anniversary is in June", «отмечаем годовщину 3 июня»: said of the day itself, in my own words. */
const OF_ANNIVERSARY = whole("our (?:\\p{L}+ )?anniversary(?:'s)? (?:is|was|on|falls)|(?:celebrate|mark|celebrated) (?:our|the) (?:\\p{L}+ )?anniversary|(?:отмеча\\p{L}+|отмети\\p{L}+|празд\\p{L}+) (?:\\p{L}+ ){0,2}годовщин\\p{L}+|(?:день|дата) (?:нашей )?годовщин\\p{L}+|годовщин\\p{L}+ (?:у нас|наша) (?:\\d|в|\\p{L}+ числа)|наша годовщина (?:\\d|это|в)");
function ofAnniversary(who: Who, life: LeadLife, open: (entry: Entry) => boolean): Clause | null {
  const all = [false, true].flatMap((some) => linesWith(life.found, stemsOf('anniversary годовщина годовщину годовщины годовщиной'), some)).filter((entry) => (entry.kind === 'chat' || OWN.has(entry.kind)) && entry.day <= life.today && open(entry))
    .flatMap((entry) => clausesOf(entry).filter((clause) => clause.by === null && !clause.asks && OF_ANNIVERSARY.test(clause.low) && /(?<!\p{L})(?:we|our|мы|наш(?!л|[её]л)\p{L}*|у нас)(?!\p{L})/u.test(clause.low)));
  return all.find((clause) => names(who, clause.whole) || (clause.to !== null && isTheirs(who, clause.to))) ?? all.at(-1) ?? null;
}
/** "Why is our anniversary on a Tuesday": my words with a reason in them, about our anniversary. */
function whyAnniversary(life: LeadLife, open: (entry: Entry) => boolean): Clause[] {
  const all = [false, true].flatMap((some) => linesWith(life.found, stemsOf('anniversary годовщина годовщину годовщины годовщиной'), some)).filter((entry) => (entry.kind === 'chat' || OWN.has(entry.kind)) && entry.day <= life.today && open(entry));
  return all.flatMap(clausesOf).filter((clause) => clause.by === null && !clause.asks && /(?<!\p{L})(?:because|потому что|так что|поэтому)(?!\p{L})/u.test(clause.low) && /(?<!\p{L})(?:we|our|мы|наш(?!л|[её]л)\p{L}*|у нас)(?!\p{L})/u.test(clause.low))
    .sort((x, y) => Number(/because|потому что/u.test(y.low)) - Number(/because|потому что/u.test(x.low)));
}
/** Whether two days lie near each other in any year: talk of an anniversary in March is about the one we have in March. */
const sameSeason = (a: string, b: string): boolean => { if (a.length !== 10 || b.length !== 10) return false; const off = Math.abs(dayNumber(`2024${a.slice(4)}`) - dayNumber(`2024${b.slice(4)}`)); return Math.min(off, 366 - off) <= 5; };
function together(a: Asked, who: Who, life: LeadLife, marks: Marks, open: (entry: Entry) => boolean): Told | null {
  const { russian } = a;
  if (/anniversary|годовщин/u.test(a.q) && (a.how === 'when' || a.how === 'why' || a.how === 'how')) {
    const day = ofAnniversary(who, life, open);
    const start = startOf(a, who, life, marks, open);
    // one great love at a time: with two of them the line has to name the one asked about, or be of the days it is on
    const its = (one: Clause) => names(who, one.whole) || (one.to !== null && isTheirs(who, one.to)) || partners(life, marks).filter(({ from, to }) => from <= one.entry.day && (!to || to > one.entry.day)).length === 1 || (start !== null && start.how !== 'least' && !start.rough && sameSeason(start.day, one.entry.day));
    const said = [...(a.how === 'why' ? whyAnniversary(life, open) : []), ...(day ? [day] : [])].find(its);
    if (said) {
      const at = Math.max(0, said.low.search(a.how === 'why' ? /(?<!\p{L})(?:because|потому что|так что|поэтому)(?!\p{L})/u : OF_ANNIVERSARY));
      const told: Telling = { entry: said.entry, clause: said, at: count_(said.low.slice(0, at).trim()), end: 40, named: null, two: true };
      return { say: a.how === 'why' && said.entry.kind === 'chat' ? tell(said.entry, russian, told, true) : longer(told, russian, 45), lines: [said.entry] };
    }
    if (a.how !== 'when') return null;
  }
  const start = startOf(a, who, life, marks, open);
  if (!start || start.day.length !== 10) return null;
  const lines = start.lines.slice(0, 3);
  const quote = (some: Entry[]) => some.map((entry) => phrase(entry, russian)).join(russian ? '. ' : ' ');
  const yearly = /anniversary|годовщин/u.test(a.q);
  const day = yearly && start.how !== 'least' ? (russian ? `${Number(start.day.slice(8))} ${ru.OF_MONTHS[Number(start.day.slice(5, 7)) - 1]}` : full(start.day, false).replace(/, \d{4}$/u, '')) : full(start.day, russian);
  if (a.how === 'long') {
    const end = endOf(who, life, marks, open, start.day);
    const to = end ? dayOf(end) : life.today;
    if (dayNumber(to) - dayNumber(start.day) < 1) return null;
    const long = howLong(start.day, to, null, russian);
    const least = start.how === 'least' ? (russian ? 'не меньше чем ' : 'at least ') : '';
    const span = russian ? `${upper(`${least}${long}`)}, с ${full(start.day, true, true)}${end ? ` по ${full(to, true)}` : ''}.` : `${upper(`${least}${long}`)}, ${end ? `from ${full(start.day, false)} to ${full(to, false)}` : `since ${full(start.day, false)}`}.`;
    const why = start.how === 'met' ? (russian ? ' Считая со дня знакомства.' : ' That counts from the day we met.') : start.how === 'date' ? (russian ? ' Считая с первого свидания.' : ' That counts from what looks like our first date.') : '';
    return { say: `${span}${why} ${quote(lines.slice(0, end ? 1 : 2))}${end ? `${russian ? '. ' : ' '}${tell(end.entry, russian, end)}` : ''}`, lines: [...lines.slice(0, end ? 1 : 2), ...(end ? [end.entry] : [])] };
  }
  // "how did we start dating"
  if (a.how === 'how' && start.how !== 'told') {
    // my own note of how we met, then what looks like the first date, then the first messages
    const met = howMet(a, who, life, marks, open);
    return met && OWN.has(met.lines[0].kind) ? met : firstDate(a, who, life, marks, open) ?? met;
  }
  if (a.how !== 'when' && a.how !== 'what') return start.how === 'told' ? { say: quote(lines), lines } : null;
  if (start.rough || (yearly && start.how === 'least')) return null;
  const say = yearly ? start.how === 'met' ? (russian ? `Годовщина нигде не названа. День знакомства: ${full(start.day, true)}.` : `No line names an anniversary. We met on ${full(start.day, false)}.`) : (start.how === 'date' ? (russian ? `Годовщина нигде не названа. Первое свидание, похоже, было ${full(start.day, true)}.` : `No line names an anniversary. Our first date looks like ${full(start.day, false)}.`) : russian ? `${day}.` : `${day}.`)
    : start.how === 'least' ? (russian ? `Не позже чем ${full(start.day, true)}.` : `By ${full(start.day, false)} at the latest.`) : start.how === 'told' ? '' : russian ? `${upper(day)}.` : `On ${day}.`;
  return { say: `${say} ${quote(lines)}`.trim(), lines };
}

// ----- moving in and out, fights and making up, a breakup, a divorce, a wedding

const ASKS_TO_MOVE = whole("(?:move|moving) in(?: with (?:me|you|him|her|\\p{L}+)| together)?|(?:one|a) (?:apartment|place|flat|house) instead of two|(?:get|find|rent) (?:a|one|our own) (?:place|apartment|flat|house) together|live together|съехаться|съедемся|съезжаться|жить вместе|переезжай\\p{L}* ко мне|переехать ко мне");
const MOVING_DAY = whole('move ?-?in|moving (?:in|day)|move day|переезд\\p{L}*|переезжаем|новоселье');
type Tools = { a: Asked; who: Who | null; life: LeadLife; marks: Marks; open: (entry: Entry) => boolean; inTime: ((day: string) => boolean) | null };

/** The tellings of one thing about the one asked of, or about whoever is my only one when nobody is named. */
function about(what: What, { who, life, marks, open, inTime }: Tools): Telling[] {
  const all = tellings(what, life).filter((one) => open(one.entry) && (!inTime || inTime(one.entry.day)));
  if (who) {
    const its = partnerOf(who, life, marks);
    const again = what === 'fight' || what === 'peace';
    const wait = what === 'divorce' ? 2200 : 45;
    const alone = (day: string) => !!its && partners(life, marks).every((one) => one === its || (one.to !== null && one.to < day) || one.from > day) && its.from <= day && (!its.to || dayNumber(its.to.padEnd(10, '-01').slice(0, 10)) + wait >= dayNumber(day.padEnd(10, '-01').slice(0, 10)));
    // while I'm with somebody, a fight told with no name in it is with them, and not with Mom
    const taken = (day: string) => again && !its && partners(life, marks).some((one) => one.from <= day && (!one.to || one.to >= day));
    const sure = all.map((one) => ({ one, how: ofWhom(one, who, life, marks) })).filter(({ one, how }) => how !== null && !(how < 2.5 && how !== 1.5 && taken(one.entry.day)) && (how >= 1.5 || (how === 1 && (again || alone(one.entry.day))) || (one.two && one.clause.to !== who.name && alone(one.entry.day))) && (what !== 'in' || one.two || !!one.named || one.clause.by !== null));
    // what happens once is told best where it names them; a fight comes again
    const best = Math.max(0, ...sure.map(({ how }) => how ?? 0));
    return sure.filter(({ how }) => again || best < 2 || (how ?? 0) >= 2).map(({ one }) => one);
  }
  // nobody named in the question: only when the lines are all of one and the same
  const names = new Set(all.map(({ named }) => named).filter((name) => name !== null && !SPOUSE.test(name)).map((name) => low(firstOf(name as string)).slice(0, 4)));
  return names.size > 1 ? [] : all;
}
const quotes = (tells_: Telling[], russian: boolean): string => tells_.map((one) => tell(one.entry, russian, one)).join(russian ? '. ' : ' ');
const told_ = (some: Telling[], russian: boolean): Told => ({ say: quotes(some, russian), lines: some.map(({ entry }) => entry) });

const REASONS = /(?<!\p{L})(?:because|cheaper|easier|closer|makes? sense|made sense|проще|дешевле|удобнее|ближе|потому что|прикинул\p{L}*)(?!\p{L})/gu;
/** Why we moved in: what I told somebody of living together in the months before it, with a reason in it. */
function whyIn(moved: Telling, who: Who, { a, life, marks, open }: Tools): Told | null {
  if (moved.entry.day.length !== 10) return null;
  const [from, to] = [addDays(moved.entry.day, -150), addDays(moved.entry.day, 45)];
  const all = [false, true].flatMap((some) => linesWith(life.found, stemsOf('live living move moving together жить съехаться съезжаться переехать переезжать вместе'), some)).filter((entry) => entry.day >= from && entry.day <= to && open(entry) && (entry.kind === 'chat' || OWN.has(entry.kind)))
    .flatMap((entry) => clausesOf(entry).filter((clause) => clause.by === null && !clause.asks && /(?<!\p{L})(?:live|living|move|moving|moved|жить|съе\p{L}+|перее\p{L}+)(?!\p{L})/u.test(low(clause.whole))).map((clause) => ({ clause, why: [...clause.low.matchAll(REASONS)] })))
    .filter(({ clause, why }) => {
      if (!why.length) return false;
      const how = ofWhom({ entry: clause.entry, clause, at: 0, end: 0, named: null, two: true }, who, life, marks);
      // "he has a garden, and it's closer to work": in the weeks before we moved in, "him" is enough
      return (how ?? 0) >= 1 || (how === 0 && why.length > 1 && /(?<!\p{L})(?:he|him|she|her|together|он|ему|ним|нему|она|ей|ней|вместе)(?!\p{L})/u.test(low(clause.entry.text)));
    })
    .sort((x, y) => y.why.length - x.why.length);
  const [best] = all;
  if (!best) return null;
  const at = count_(best.clause.low.slice(0, best.why[0].index).trim());
  return { say: tell(best.clause.entry, a.russian, { clause: best.clause, at, end: Math.max(at, 14) }, true), lines: [best.clause.entry, moved.entry] };
}
function movedIn(t: Tools): Told | FromLines | null {
  const { a, who, life, open, inTime } = t;
  const all = about('in', t);
  if (a.how === 'why') return who && all[0] ? whyIn(all[0], who, t) : null;
  const pick = a.how === 'where' ? all.find(({ clause }) => HAS_PLACE.test(clause.low) || /(?<!\p{L})(?:place|apartment|flat|house|квартир\p{L}+|дом\p{L}*)(?!\p{L})/u.test(clause.low)) : all[0];
  if (pick) return told_([pick], a.russian);
  if (!who || a.how === 'where' || a.how === 'who') return null;
  // "shall we live together", and "moving day" in the calendar two months later
  const chats = chatsOf(who, life);
  const theirs = new Set(chats.map(({ name }) => name));
  const asks = [false, true].flatMap((some) => linesWith(life.found, stemsOf('move moving apartment place live together съехаться съедемся съезжаться жить переезжай переехать'), some)).filter((entry) => {
    if (!open(entry) || entry.day > life.today || (entry.kind !== 'chat' && !OWN.has(entry.kind))) return false;
    const told = toldOf(entry);
    if (told && !told.group && theirs.has(told.by ?? told.to ?? '')) return ASKS_TO_MOVE.test(low(entry.text));
    return clausesOf(entry).some((clause) => clause.by === null && names(who, clause.text) && ASKS_TO_MOVE.test(clause.low) && /(?<!\p{L})(?:asked|wants|offered|предложил\p{L}*|позвал\p{L}*|зовет|хочет)(?!\p{L})/u.test(clause.low));
  });
  const moving = linesWith(life.found, stemsOf('move moving переезд переезжаем новоселье')).filter((entry) => entry.kind === 'calendar' && open(entry) && entry.day <= life.today && MOVING_DAY.test(low(entry.text)) && (!inTime || inTime(entry.day)));
  for (const day of moving) {
    const ask = asks.filter((entry) => entry.day <= day.day && dayNumber(day.day) - dayNumber(entry.day) <= 200).at(-1);
    if (ask) return { say: `${phrase(day, a.russian)}${a.russian ? '. ' : /[.!?]$/u.test(phrase(day, false)) ? ' ' : '. '}${phrase(ask, a.russian)}`, lines: [day, ask] };
  }
  const last = asks.at(-1);
  if (!last || a.how !== 'when') return null;
  return { ...unknown(a.russian ? `О том, что мы съехались, здесь ничего нет. ${phrase(last, true)}` : `Nothing here says we moved in together. ${phrase(last, false)}`, []), uses: [last] };
}

const HIS_THINGS = whole("keys? (?:is|are) (?:on|under|in|with|at)|left (?:the|my|your) keys?|(?:my|the rest of my) (?:stuff|things|boxes)|ключи|(?:мои|свои) вещи|забрал\\p{L}* вещи");
function movedOut(t: Tools): Told | null {
  const { a, who, life, open } = t;
  const all = about('out', t);
  if (all.length) {
    // told on the day itself before what is said of it later
    const first = all[0];
    const more = all.find((one) => one !== first && one.entry.day.length === 10 && first.entry.day.length === 10 && dayNumber(one.entry.day) - dayNumber(first.entry.day) <= 7 && one.clause.low !== first.clause.low);
    return told_(more ? [first, more] : [first], a.russian);
  }
  // after a breakup: "my keys are in the mailbox"
  if (!who || a.how === 'why') return null;
  const [end] = about('parting', { ...t, inTime: null }).slice(-1);
  if (!end || end.entry.day.length !== 10) return null;
  const left = between(chatsOf(who, life), life, end.entry.day, addDays(end.entry.day, 90)).filter((entry) => open(entry) && HIS_THINGS.test(low(sideOf(entry, false))));
  return left.length ? { say: `${phrase(left[0], a.russian)}${a.russian ? '. ' : ' '}${tell(end.entry, a.russian, end)}`, lines: [left[0], end.entry] } : null;
}

const ASKS_WHY = whole("why|what happened|whats? (?:wrong|up)|about what|over what|what about|what did (?:he|she|they|you)(?: do)?|what is it|what now|что (?:случилось|опять|произошло|стряслось|на этот раз|он|она)|из.за (?:чего|кого)|почему|о чем|за что|что так");
const BECAUSE = whole("because|cause|cuz|coz|over|about|since|bc|из.за|потому что|потому|за то|так как|по поводу|насчет");
/** "I don't want to talk about it" gives no reason. */
const NOT_TOLD = whole("(?:talk|think|talking|thinking|ask|say) (?:\\p{L}+ )?about (?:it|this|that)|about (?:it|this|that|an hour|a week|a month|a year|time)|over it|don't want|dont wanna|don't wanna|dont want|не хочу|не спрашивай|потом расскажу|расскажу|давай потом");
/** What it was about: in the same message, or in what I answer to "what happened". */
function reasonOf(one: Telling, who: Who | null, life: LeadLife, open: (entry: Entry) => boolean): { self: true } | { self: false; line: Entry } | null {
  const { entry, clause, end } = one;
  const after = clause.words.slice(end + 1);
  const reason = (words: string) => BECAUSE.test(words) && !NOT_TOLD.test(words);
  if (reason(after.join(' ')) || /(?<!\p{L})(?:из.за|за то что|because of)(?!\p{L})/u.test(clause.words.slice(0, one.at).join(' '))) return { self: true };
  const { before, after: next } = around(entry, life.found, 4, 8);
  const talk = [...before, ...next].filter((line) => line !== entry && open(line));
  for (let i = 0; i < talk.length; i++) {
    const told = toldOf(talk[i]);
    if (!told || told.group) continue;
    if (told.words && told.by !== null && ASKS_WHY.test(low(told.words).replace(/[^\p{L}' ]+/gu, ' '))) {
      if (told.mine) { if (told.mine.split(/\s+/u).length >= 2) return { self: false, line: talk[i] }; continue; }
      const answer = talk.slice(i + 1).find((line) => sideOf(line, true).split(/\s+/u).length >= 2);
      if (answer) return { self: false, line: answer };
    }
  }
  if (OWN.has(entry.kind) && (/^[^:\n]{3,90}:\s+(?:\S+\s+){4}/u.exec(clause.whole)?.[0].includes(clause.words[one.at]) ?? false)) return { self: true };
  // "we had a big fight last night. she sold the piano"
  const rest = clause.whole.slice(clause.whole.indexOf(clause.text) + clause.text.length).trim();
  if (rest.split(/\s+/u).length >= 3 && !/\?/u.test(rest) && !NOT_TOLD.test(low(rest)) && (BECAUSE.test(low(rest)) || (who !== null && names(who, rest.split(/[.!?]/u)[0])) || /^(?:he|she|they|it|his|her|он|она|мы|we|его|ее|\p{L}+(?:л|ла|лся|лась))(?!\p{L})/u.test(low(rest)))) return { self: true };
  const mine = next.filter(open).slice(0, 4).find((line) => { const text = sideOf(line, true); return text.split(/\s+/u).length >= 4 && !/\?/u.test(text) && !NOT_TOLD.test(low(text)) && (/(?<!\p{L})(?:he|she|they|his|her|he's|she's|он|она|его|ее)(?!\p{L})/u.test(low(text)) || (who !== null && names(who, text))); });
  return mine ? { self: false, line: mine } : null;
}
/** The telling from its own words on, with what is said after it: the reason often is the next sentence. */
const withReason = (one: Telling, why: { self: true } | { self: false; line: Entry }, russian: boolean): Told => (why.self ? { say: OWN.has(one.entry.kind) ? longer(one, russian, 40) : tell(one.entry, russian, one, true), lines: [one.entry] } : { say: `${tell(one.entry, russian, one)}${russian ? '. ' : ' '}${phrase(why.line, russian)}`, lines: [one.entry, why.line] });
/** Stretches of days that tell of the same: a fight is told to three friends. */
function apart(all: Telling[], days: number): Telling[][] {
  const out: Telling[][] = [];
  for (const one of all) { const last = out.at(-1)?.at(-1); if (last && last.entry.day.length === 10 && one.entry.day.length === 10 && dayNumber(one.entry.day) - dayNumber(last.entry.day) <= days) out.at(-1)?.push(one); else out.push([one]); }
  return out;
}

const SORRY = whole("sorry|apologi\\p{L}+|my fault|forgive me|i was wrong|an idiot|can we talk|miss you|прости\\p{L}*|извини\\p{L}*|был неправ|была неправа|дурак|дура|давай поговорим|давай мириться|мир|скучаю");
/** The day a fight was made up: a telling with no name in it belongs to the fight told before it to the same friend. */
function madeUpAfter(fight: Telling, t: Tools): Telling | null {
  const { who, life, marks, open } = t;
  if (fight.entry.day.length !== 10) return null;
  const until = addDays(fight.entry.day, 60);
  return tellings('peace', life).find((one) => {
    if (one.entry.day < fight.entry.day || one.entry.day > until || !open(one.entry)) return false;
    const how = who ? ofWhom(one, who, life, marks) : 0;
    // «Поругались» in my diary, and «Помирились» two days after with no name
    if (how === 0 && one.entry.kind === fight.entry.kind && fight.entry.kind !== 'chat' && one.entry.day <= addDays(fight.entry.day, 7) && !one.named) return true;
    return one.entry === fight.entry || (how !== null && (how >= 1 || (one.clause.to !== null && one.clause.to === fight.clause.to)));
  }) ?? null;
}
function fought(t: Tools): Told | null {
  const { a, who, life, open } = t;
  const all = about('fight', t);
  if (!all.length) return null;
  const fights = apart(all, 3);
  const { russian } = a;
  if (a.how === 'many') {
    const some = fights.slice(-2).map(([one]) => one);
    const n = fights.length;
    const lead = russian ? `Здесь рассказано о ${n === 1 ? 'одной ссоре' : `${n} ссорах`}, сколько их было на самом деле, отсюда не видно.` : `My lines tell of ${n === 1 ? 'one fight' : `${n} fights`}. There may have been more.`;
    return { say: `${lead} ${quotes(some, russian)}`, lines: some.map(({ entry }) => entry) };
  }
  const order = a.first ? fights : [...fights].reverse();
  if (a.how === 'long') return lasted(order, t);
  if (a.how === 'why' || a.how === 'what') {
    for (const [i, some] of order.entries()) {
      if (i > 0 && t.inTime) break;
      for (const one of some) { const why = reasonOf(one, who, life, open); if (why) return withReason(one, why, russian); }
    }
    return a.how === 'why' ? null : told_([order[0][0]], russian);
  }
  if (a.how === 'where' || a.how === 'who') return null;
  return told_([order[0][0]], russian);
}
/** «4 дня: ...»: from the day of the fight to the day we made up. */
function lasted(fights: Telling[][], t: Tools): Told | null {
  const { russian } = t.a;
  for (const [fight] of fights) {
    const peace = madeUpAfter(fight, t);
    if (!peace) continue;
    const days = dayNumber(dayOf(peace)) - dayNumber(dayOf(fight));
    if (days < 0) continue;
    const n = days === 0 ? (russian ? 'Помирились в тот же день' : 'We made up the same day') : russian ? `${days} ${ru.plural(days, 'день', 'дня', 'дней')}` : `${days} day${days === 1 ? '' : 's'}`;
    const same = peace.entry === fight.entry;
    return { say: `${n}. ${quotes(same ? [fight] : [fight, peace], russian)}`, lines: same ? [fight.entry] : [fight.entry, peace.entry] };
  }
  return null;
}
function madeUp(t: Tools): Told | null {
  const { a, who, life, open } = t;
  const fights = apart(about('fight', { ...t, inTime: null }), 3);
  const order = a.first ? fights : [...fights].reverse();
  if (a.how === 'long') return lasted(order, t);
  const linked = order.map(([fight]) => madeUpAfter(fight, t)).filter((one): one is Telling => one !== null && (!t.inTime || t.inTime(one.entry.day)));
  const own = about('peace', t).filter((one) => !linked.includes(one));
  const all = [...linked, ...own].sort((x, y) => (x.entry.day < y.entry.day ? 1 : -1));
  const one = a.first ? all.at(-1) : all[0];
  // a newer fight, after which nothing says so: then what they wrote next
  const last = order[0]?.[0];
  if (last && who && !a.first && !t.inTime && last.entry.day.length === 10 && (!one || one.entry.day < last.entry.day)) {
    // in the first days, or the first thing said after a silence
    const after = between(chatsOf(who, life), life, dayOf(last), addDays(last.entry.day, 30)).filter((entry, i) => i < 3 || entry.day <= addDays(last.entry.day, 2)).filter((entry) => open(entry) && (SORRY.test(low(sideOf(entry, false))) || SORRY.test(low(sideOf(entry, true)))));
    const said = after.find((entry) => entry.day >= last.entry.day) ?? after[0];
    if (said) return { say: `${russian_(a, 'Прямо о том, что мы помирились, не сказано. После ссоры было так:', 'No line says we made up in so many words. This came after the fight:')} ${phrase(said, a.russian)}`, lines: [said, last.entry] };
  }
  return one ? told_([one], a.russian) : null;
}
const russian_ = (a: Asked, inRussian: string, inEnglish: string) => (a.russian ? inRussian : inEnglish);

const ENDING = whole("can't|cant|cannot|anymore|any more|tired of|done|it's over|its over|over between|sorry|not working|isn't working|break up|leaving|goodbye|не могу|больше|устал\\p{L}*|хватит|прости|конец|все кончено|расста\\p{L}+|ухожу|прощай");
function parted(t: Tools): Told | null {
  const { a, who, life, open } = t;
  const { russian } = a;
  const all = about('parting', t);
  if (!all.length) return null;
  const ends = all.filter(({ clause }) => !LONG_AGO.test(clause.low));
  const its = a.first ? ends.slice(0, 1) : lastEnd(ends, who, life, t.marks);
  if (!its.length) return a.how === 'when' ? told_([all[0]], russian) : null;
  if (a.how === 'long') return null;
  if (a.how === 'where' || a.how === 'many') return null;
  if (a.how === 'why' || a.how === 'who' || a.how === 'how') {
    if (a.how === 'why') for (const one of its) { const why = reasonOf(one, who, life, open); if (why) return withReason(one, why, russian); }
    // what was written to each other in those days
    if (!who || its[0].entry.day.length !== 10) return null;
    const day = dayOf(its[0]);
    const said = between(chatsOf(who, life), life, addDays(day, -3), addDays(day, 3)).filter((entry) => open(entry) && ENDING.test(low(`${sideOf(entry, false)} ${sideOf(entry, true)}`)));
    const line = said.find((entry) => ENDING.test(low(sideOf(entry, true)))) ?? said[0];
    return line ? { say: `${russian_(a, a.how === 'why' ? 'Прямо причина не названа. Вот что было написано тогда:' : 'Вот что было написано тогда:', a.how === 'why' ? 'No line gives the reason in so many words. This was written then:' : 'This was written then:')} ${phrase(line, russian)}`, lines: [line, its[0].entry] } : null;
  }
  return told_([its[0]], russian);
}

const LASTED = /(?<!\p{L})(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|half an?|an?|один|одна|две|два|три|четыре|пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать|пятнадцать|двадцать|полчаса|тридцать|сорок)?(?: |^)(?:minutes?|mins?|hours?|минут\p{L}*|час\p{L}*|полчаса)(?!\p{L})/u;
const FOR_YEARS = /(?<!\p{L})(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|один|одна|два|три|четыре|пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать|пятнадцать|двадцать) (?:years?|год|года|лет)(?!\p{L})/u;
function divorced(t: Tools): Told | null {
  const { a, life, open } = t;
  const all = about('divorce', t).filter(({ entry }) => entry.day.length === 10);
  const [first] = all;
  if (!first) return null;
  if (a.how === 'when' || a.how === 'what' || a.how === 'how') return told_([first], a.russian);
  if (a.how === 'why') { for (const one of all) { const why = reasonOf(one, t.who, life, open); if (why) return withReason(one, why, a.russian); } return null; }
  if (a.how !== 'long') return null;
  const near = linesAt(life, addDays(first.entry.day, -3), addDays(first.entry.day, 7)).filter((entry) => open(entry) && (entry.kind === 'chat' || OWN.has(entry.kind)) && about('divorce', t).some((one) => one.entry === entry));
  const line = near.find((entry) => LASTED.test(low(sideOf(entry, true))));
  return line ? { say: phrase(line, a.russian), lines: [line] } : null;
}
/** How long we were married: said on the day of the divorce («нас развели, а прожили два года»), or from the wedding to it. */
function married(t: Tools): Told | null {
  const { a } = t;
  const weddings = about('wedding', { ...t, inTime: null });
  if (a.how !== 'long') return (a.how === 'when' || a.how === 'what') && weddings[0] && (t.inTime === null || t.inTime(weddings[0].entry.day)) ? told_([weddings[0]], a.russian) : null;
  const ends = about('divorce', t).filter(({ entry }) => entry.day.length === 10);
  if (!ends.length) {
    const [wed] = weddings;
    if (!t.who || !wed || wed.entry.day.length !== 10 || !wed.named || (partnerOf(t.who, t.life, t.marks)?.to && !/(?<!\p{L})(?:уже|have|are|женаты|замужем|в браке)(?!\p{L})/u.test(a.q))) return null;
    return { say: a.russian ? `${upper(howLong(dayOf(wed), t.life.today, null, true))}, с ${full(dayOf(wed), true, true)}. ${quotes([wed], true)}` : `${upper(howLong(dayOf(wed), t.life.today, null, false))}, since ${full(dayOf(wed), false)}. ${quotes([wed], false)}`, lines: [wed.entry] };
  }
  const said = ends.find(({ entry, clause }) => clause.by === null && FOR_YEARS.test(low(sideOf(entry, true))));
  if (said) return told_([said], a.russian);
  const from = weddings.find(({ entry }) => entry.day.length === 10 && entry.day < ends[0].entry.day);
  if (!from) return null;
  const long = howLong(dayOf(from), dayOf(ends[0]), null, a.russian);
  return { say: `${upper(long)}. ${quotes([from, ends[0]], a.russian)}`, lines: [from.entry, ends[0].entry] };
}

// ----- gifts

const GAVE_ME = /(?<![\p{L}'])(?<they>\p{L}+) (?:(?:just|also|even|finally|once|actually|and \p{L}+) )*(?:gave|got|bought|brought|gifted|knitted|surprised) me (?<it>.+)/u;
const GAVE_THEM = /(?<![\p{L}'])(?:i|we|^)(?: (?:just|also|even|finally|once|actually))* ?(?:gave|got|bought|gifted|knitted|made) (?<to>\p{L}+) (?<it>.+)/u;
/** "Gave me a look", "got me thinking", "gave me your number": nothing to unwrap. */
const NO_GIFT = /^(?:(?:a|an|the|some|my|his|her|your|their|this|that|such a|so much|one|two|the biggest|a big|a bad|a good) )*(?:\p{L}+ )?(?:look|ride|lift|hug|hugs|kiss|call|headache|shit|crap|number|time|heads|break|chance|advice|ideas?|lecture|permission|space|side|life|hope|strength|goosebumps|chills|anxiety|thinking|creeps|covid|sick|cold|through|into|out|to|drunk|lost|directions|smile|wave|feedback|up|off|back|in|on|over|good|wrong|fired|hired|started|going|laughing|crying|job|interview|raise|answer|reason|trouble|address|keys?|credit|contact|info|grief|attitude|benefit|courage|energy|confidence|updates?|water|food|money|cash|instructions|excuse|speech|compliment|silent|run|hell|stomach|panic|pass)(?!\p{L})/u;
const GAVE_RU = /(?<!\p{L})(?<verb>(?:по)?дарил[аи]?|(?:сделал|вручил|докупил|выбрал)[аи]?(?= (?:\p{L}+ ){0,3}подар)|принес(?:ла|ли)?|купил[аи]?|привез(?:ла|ли)?)(?: (?<it>.+)|$)/u;
const NICE_THING = /(?<!\p{L})(?:цвет(?:ы|ок|очк\p{L}+)|роз\p{L}+|ромашк\p{L}+|тюльпан\p{L}*|пион\p{L}*|букет\p{L}*|торт\p{L}*|конфет\p{L}*|шоколад\p{L}*|подар\p{L}+|кольц\p{L}+|серьг\p{L}*|сережк\p{L}+|браслет\p{L}*|духи|игрушк\p{L}+)(?!\p{L})/u;
const GIVING = whole("look (?:in|under|behind|inside|on)|open (?:it|the|your|this)|unwrap|surprise|got you|bought you|(?:present|gift)s?|something for you|загляни|открой|сюрприз\\p{L}*|подар\\p{L}+|(?:купил|принес|привез)\\p{L}* тебе|это тебе");
const THANKS = whole("too much|you shouldn't have|shouldnt have|(?:love|loved) (?:it|them|this)|how did you (?:hide|know|get|find|even)|for me|(?:thank you|thanks)(?: so much)? for the (?:gift|present|flowers|\\p{L}+)|omg|oh my god|спасибо за (?:подар\\p{L}+|цвет\\p{L}+|букет\\p{L}*|\\p{L}+)|с ума сош\\p{L}+|какая красота|обалдеть|какие красивые|не надо было|ничего себе");
/** A quick look before a line is read word by word: "got" is in every third message. */
const TO_ME = /(?:gave|got|bought|brought|gifted|knitted|surprised) me |gift|present|подар|дарил|принес|принёс|купил|прив[её]з/iu;
const TO_THEM = /gift|present|подар|дарил|принес|принёс|купил|прив[её]з|(?:I|we) (?:\p{L}+ )?(?:gave|got|bought|made|gifted|knitted) /iu;
const FROM_THEM = /(?<!\p{L})(?:gift|present|подар(?:ок|ки)) (?:from|от) (?:my |мо\p{L}+ )?(?<they>\p{L}+)/u;
const FEAST: [RegExp, (day: string) => boolean, RegExp][] = [
  [whole('christmas|xmas|рождеств\\p{L}+|нов\\p{L}+ год\\p{L}*|нг|new year\\p{L}*'), (day) => /-(?:12-(?:[12]\d|3[01])|01-0\d)$/u.test(day), whole('christmas|xmas|new year\\p{L}*|рождеств\\p{L}+|нов\\p{L}+ год\\p{L}*|нг')],
  [whole('valentine\\p{L}*|(?:14|четырнадцат\\p{L}+) фев\\p{L}*|валентин\\p{L}*|дсв'), (day) => /-02-1[2-7]$/u.test(day), whole('valentine\\p{L}*|валентин\\p{L}*|дсв')],
  // the day of it isn't known here, so only a line that says the word
  [whole('anniversary|годовщин\\p{L}+'), () => false, whole('anniversary|годовщин\\p{L}+')],
  [whole('(?:8|восьм\\p{L}+) март\\p{L}*'), (day) => /-03-(?:0[6-9]|1[01])$/u.test(day), whole('(?:8|восьм\\p{L}+) март\\p{L}*')],
];
const HAPPY_BIRTHDAY = whole("happy (?:\\p{L}+ )?(?:birthday|bday)|с (?:днем|днём) рождени\\p{L}+|с др");
const BIRTHDAY = whole('birthday|bday|др|день рождени\\p{L}+|дня рождени\\p{L}+|днюх\\p{L}+');
const LIST = whole('gifts?|presents?|подар\\p{L}+');

const NTH: [RegExp, number][] = ([['first|1st|перв\\p{L}+', 1], ['second|2nd|втор\\p{L}+', 2], ['third|3rd|трет\\p{L}+', 3], ['fourth|4th|четверт\\p{L}+', 4], ['fifth|5th|пят\\p{L}+', 5], ['tenth|10th|десят\\p{L}+', 10]] as const).map(([is, n]) => [whole(is), n]);
/** Whether the question is of what I was given, or of what I gave. */
function whichWay({ q, russian }: Asked, who: Who): { toMe: boolean; fromMe: boolean } {
  const toMe = russian ? /(?<!\p{L})(?:мне|меня)(?!\p{L})/u.test(q) && !who.at.has(2) || (/(?<!\p{L})от(?!\p{L})/u.test(q)) || (!/(?<!\p{L})я(?!\p{L})/u.test(q) && who.at.has(0) && !who.at.has(2)) : /(?<!\p{L})me(?!\p{L})/u.test(q) || /(?<!\p{L})from(?!\p{L})/u.test(q);
  const fromMe = !toMe && (russian ? who.at.has(2) || /(?<!\p{L})(?:я|для)(?!\p{L})/u.test(q) : /(?<!\p{L})(?:i|we)(?!\p{L})/u.test(q));
  return { toMe, fromMe };
}
/** "What did I give Leo for Christmas", «что дарил мне Глеб»: by a list of mine, by "she got me", and by "open the box" on my birthday. */
function gifts(t: Tools): Told | null {
  const { a, who, life, marks, open, inTime } = t;
  if (!who || !['what', 'when', 'how', 'long'].includes(a.how)) return null;
  const { q, russian } = a;
  const { toMe, fromMe } = whichWay(a, who);
  if (!toMe && !fromMe) return null;
  const feast = FEAST.find(([is]) => is.test(q));
  const birthday = !feast && BIRTHDAY.test(q);
  if (!feast && !birthday && HOLIDAYS.test(q)) return null; // a graduation, whose day isn't known here
  const chats = chatsOf(who, life);
  const greeted = birthday ? inChats(chats, life, 'birthday bday рождения рождением др').filter((entry) => HAPPY_BIRTHDAY.test(low(sideOf(entry, fromMe)))).map(({ day }) => day) : [];
  const born = birthday ? life.birthday?.(toMe ? 'me' : who.name ?? who.first ?? '') ?? null : null; // "06-03"
  /** Whether a day lies so near to a birthday of theirs, or of mine when it's a gift to me. */
  const nearBirthday = (day: string, before: number, after: number): boolean => day.length === 10 && [...greeted, ...(born ? [-1, 0, 1].map((n) => `${Number(day.slice(0, 4)) + n}-${born}`) : [])].some((one) => one.length === 10 && dayNumber(one) - dayNumber(day) <= before && dayNumber(day) - dayNumber(one) <= after);
  // "our fifth anniversary" is the one five years after it began
  const nth = feast && /anniversary|годовщин/u.test(q) ? NTH.find(([is]) => is.test(q))?.[1] : undefined;
  const began = nth ? partnerOf(who, life, marks) && startOf({ ...a, how: 'when' }, who, life, marks, open)?.day : undefined;
  if (nth && !began) return null;
  const year = (day: string) => (nth ? day.slice(0, 4) === String(Number((began as string).slice(0, 4)) + nth) : !inTime || inTime(day) || (!!feast && inTime(`${day.slice(0, 4)}-12-25`)) || (!!feast && /-01-0\d$/u.test(day) && inTime(`${Number(day.slice(0, 4)) - 1}-12-25`)));
  const fits = (entry: Entry, text: string) => year(entry.day) && (feast ? feast[1](entry.day) || feast[2].test(low(text)) : birthday ? BIRTHDAY.test(low(text)) || nearBirthday(entry.day, 2, 2) : true);
  const out: { entry: Entry; say: string }[] = [];
  // "christmas gifts: leo: skates, mom: a scarf"
  if (fromMe) for (const entry of linesWith(life.found, stemsOf('gift gifts present presents подарки подарок подарков'))) {
    const head = /^([^:\n]{3,60}):\s/u.exec(entry.text)?.[1];
    if (!OWN.has(entry.kind) || !head || !LIST.test(low(head)) || !open(entry) || entry.day > life.today || !(fits(entry, low(head)) || (feast?.[1]('2024-12-25') && /-1[12]-/u.test(entry.day) && year(entry.day)))) continue;
    const pair = entry.text.slice(head.length + 1).split(/[,;\n]+/u).find((part) => { const [name, thing] = part.split(/:| [-\u2013\u2014] /u); return !!thing?.trim() && name.trim().split(/\s+/u).length <= 3 && names(who, name); });
    if (pair) out.push({ entry, say: phrase({ ...entry, text: `${head}: ${pair.trim()}` }, russian) });
  }
  const lines = [false, true].flatMap((some) => linesWith(life.found, stemsOf('gave got bought brought gifted knitted surprised made gift present подарил подарила подарили дарил дарила подарок подарки подарков принес принесла купил купила купили привез привезла'), some));
  for (const entry of lines) {
    if ((entry.kind !== 'chat' && (!OWN.has(entry.kind) || entry.kind === 'comment')) || entry.day > life.today || !(toMe ? TO_ME : TO_THEM).test(entry.text) || !fits(entry, entry.text) || !names(who, entry.text) || !open(entry)) continue;
    for (const clause of clausesOf(entry)) {
      if (clause.by !== null || clause.asks || !fits(entry, clause.low)) continue;
      const isRu = ru.isCyrillic(clause.text);
      const from = toMe ? FROM_THEM.exec(clause.low) : null;
      if (from && names(who, from.groups?.they ?? '')) { const at = count_(clause.low.slice(0, from.index).trim()); out.push({ entry, say: tell(entry, russian, { clause, at, end: at + 2 }, clause.words.length < 9) }); break; }
      const found = (isRu ? GAVE_RU : toMe ? GAVE_ME : GAVE_THEM).exec(clause.low);
      const its = found?.groups;
      if (!found || !its) continue;
      const before = clause.low.slice(0, found.index).split(',').at(-1)?.trim().split(' ') ?? [];
      if (UNREAL.test(before.join(' ')) || UNREAL.test((its.it ?? '').split(' ').slice(0, 2).join(' '))) continue;
      const rest = (its.it ?? '').split(' ');
      let ok = false;
      if (!isRu) ok = !NO_GIFT.test(its.it) && names(who, toMe ? its.they : its.to);
      else {
        const near = [...before.slice(-4), ...rest.slice(0, 2)];
        const nice = /дарил/u.test(its.verb) || NICE_THING.test(its.it ?? '');
        const other = near.some((word) => !names(who, word) && !/^(?:мне|нам|я|мы)$/u.test(word) && whosIn([word], life, marks).some((one) => !one.me && isNamed(one) && one.at.has(2)));
        const dative = near.some((word) => names(who, word) && whosIn([word], life, marks).some(({ at }) => at.has(2) && !at.has(0)));
        const giver = before.slice(-4).some((word) => names(who, word) && whosIn([word], life, marks).some(({ at }) => at.has(0) || !at.size));
        // «у Глеба день рождения, мама подарила ему телефон»: no present of mine
        const theirs = toMe && !/(?<!\p{L})(?:мне|нам)(?!\p{L})/u.test(clause.low) && (near.some((word) => /^(?:ему|ей|им|себе)$/u.test(word)) || peopleIn(clause.text, life, marks).some((one) => !names(who, one.said)));
        ok = nice && !other && !theirs && (toMe ? giver && !dative : dative && !giver);
      }
      if (!ok) continue;
      const at = count_(clause.low.slice(0, found.index).trim());
      // "Leo gave me a present": what it was comes in the next sentence
      const unnamed = /(?<!\p{L})подар(?:ок|ки|ков)(?!\p{L})/u.test(its.it ?? '') && !/[:\u2013\u2014-]\s*(?!(?:на|в|за|и|но|от|for|on|in|and|from)(?!\p{L}))\p{L}/u.test(clause.text);
      out.push({ entry, say: tell(entry, russian, { clause, at, end: at + 2 }, unnamed) });
      break;
    }
  }
  // "happy birthday, open the box" and "a telescope?? how did you know"
  if (out.length < 2 && chats.length) for (const entry of inChats(chats, life, 'look open unwrap surprise bought gift gifts present something загляни открой сюрприз подарок подарки купил купила принес принесла привез привезла')) {
    const told = toldOf(entry);
    if (!told?.mine || !told.words || !open(entry) || !fits(entry, low(entry.text))) continue;
    const [giver, taker] = toMe ? [told.words, told.mine] : [told.mine, told.words];
    if (GIVING.test(low(giver)) && THANKS.test(low(taker)) && !out.some((one) => one.entry === entry)) out.push({ entry, say: phrase(entry, russian) });
  }
  if (!out.length) return null;
  const some = [...new Map(out.map((one) => [one.entry, one])).values()].sort((x, y) => (x.entry.day < y.entry.day ? 1 : -1)).slice(0, feast || birthday ? 2 : 3);
  return { say: some.map(({ say }) => say).join(russian ? '. ' : ' '), lines: some.map(({ entry }) => entry) };
}

// ----- where the two of us went

/** Whether my own words put us there together: "with Leo", "Leo and I", «мы с Глебом в Казани». */
const beside = (who: Who, low_: string): boolean => [...low_.matchAll(/(?<!\p{L})(?:with|w|w\/|с|со) (?:my |мо\p{L}+ )?(\p{L}+)|(\p{L}+) and (?:i|me)(?!\p{L})|(?:me|i) and (\p{L}+)/gu)].some(([, x, y, z]) => names(who, x ?? y ?? z ?? '')) && !/(?<!\p{L})(?:говорил|болтал|созвон|переписыв|поруга|ссор|talk|call|chat|text)\p{L}*/u.test(low_);
function went(t: Tools): Told | null {
  const { a, who, life, open, inTime } = t;
  if (!who || a.how === 'when' || a.how === 'long' || a.how === 'many' || a.how === 'why' || a.how === 'who') return null;
  const { russian } = a;
  if (a.how !== 'where' && !/(?<!\p{L})(?:trips?|поездк\p{L}+|путешеств\p{L}+)(?!\p{L})/u.test(a.q)) return null;
  const out: { day: string; lines: Entry[]; say: string }[] = [];
  const bare = (text: string) => low(text).replace(/[,.!?:;()]/gu, ' ').replace(/\s+/gu, ' ');
  for (const trip of trips(life)) {
    if ((inTime && !inTime(trip.start)) || !open(trip.entry)) continue;
    if (beside(who, bare(trip.title))) { out.push({ day: trip.start, lines: [trip.entry], say: phrase(trip.entry, russian) }); continue; }
    const there = (text: string) => { const asked_ = placeAsked(text); return trip.places.some(asked_.is); };
    const near = linesAt(life, addDays(trip.start, -3), addDays(trip.end, 2));
    const proof = near.find((entry) => open(entry) && (entry.kind === 'calendar' ? entry.day >= addDays(trip.start, -1) && entry.day <= trip.end && beside(who, bare(entry.text)) : (entry.kind === 'chat' || (OWN.has(entry.kind) && entry.kind !== 'comment')) && clausesOf(entry).some((clause) => clause.by === null && !UNREAL.test(clause.low)
      && (clause.to !== null && isTheirs(who, clause.to) ? /(?<!\p{L})(?:coming|going|come|go) with you(?!\p{L})/u.test(clause.low) && there(entry.text) : beside(who, clause.low) && there(clause.text)))));
    if (proof) out.push({ day: trip.start, lines: [trip.entry, proof], say: `${phrase(trip.entry, russian).replace(/\.?$/u, '.')} ${phrase(proof, russian)}` });
  }
  // with no trip of it in the photos: "in Porto with Leo", «мы с Глебом в Казани», and a park across town when there is nothing farther
  const mine = [false, true].flatMap((some) => linesWith(life.found, formsIn(who), some)).filter((entry) => entry.day <= life.today && (!inTime || inTime(entry.day)) && open(entry) && (entry.kind === 'chat' || entry.kind === 'calendar' || (OWN.has(entry.kind) && entry.kind !== 'comment')));
  const near: typeof out = [];
  for (const entry of mine) {
    const day = entry.day.padEnd(10, '-01').slice(0, 10);
    if (out.some((one) => day >= addDays(one.day, -3) && day <= addDays(one.day, 12))) continue;
    const clause = clausesOf(entry).find((one) => one.by === null && !one.asks && !UNREAL.test(one.low) && beside(who, one.low) && PLACE.test(one.low));
    if (!clause) continue;
    const to = PLACE.exec(clause.low)?.[0].split(' ').slice(-2).join(' ') ?? '';
    (placeAsked(to).known.length ? out : near).push({ day: entry.day, lines: [entry], say: tell(entry, russian, { clause, at: Math.max(0, clause.words.findIndex((word) => names(who, word)) - 3), end: 40 }) });
  }
  if (!out.length) out.push(...near);
  if (!out.length) return null;
  out.sort((x, y) => (x.day < y.day ? 1 : -1));
  const some = out.slice(0, 3);
  return { say: some.map(({ say }) => say).join(russian ? '. ' : ' '), lines: some.flatMap(({ lines }) => lines).slice(0, 5) };
}
/** Somewhere to be, not "at a loss" and «в шоке»: a verb of going or being there, and a place after it. */
const PLACE = /(?<!\p{L})(?:went|drove|flew|going|trip|hiked|weekend|vacation|days) (?:\p{L}+ ){0,2}(?:to|in|at|around|through|on) (?:the )?\p{L}{3,}|(?<!\p{L})(?:ездил|летал|ходил|гулял|съездил|поехал|приехал|отдыхал)\p{L}* (?:\p{L}+ ){0,3}(?:в|на|по) \p{L}{3,}|(?<!\p{L})мы с(?:о)? \p{L}+ (?:сейчас |уже |были )?(?:в|на) (?!связи|шоке|курсе|работе|разводе|ссоре)\p{L}{3,}|(?<!\p{L})мы (?:сейчас |уже |были )?(?:в|на) (?!связи|шоке|курсе|работе|разводе|ссоре)\p{L}{3,}/u;
/** The index keeps every form of a name apart («Глебу», «Глебом»): all of them, in both alphabets, and those of a pet name. */
function formsIn(who: Who): Set<string> {
  const out = new Set<string>();
  for (const one of [who, ...(ALSO_CALLED.get(who) ?? [])]) {
    const first = low(one.first ?? (one.name ? firstOf(one.name) : one.said));
    for (const name of new Set([first, ru.isCyrillic(first) ? ru.latin(first) : ru.cyrillic(first)])) for (const form of [name, ...(ru.isCyrillic(name) ? cases(name) : [])]) for (const stem of stemsOf(low(form))) out.add(stem);
  }
  return out;
}

// ----- what they call me

const SWEET = "my love|my dear|my darling|my heart|my girl|my boy|my friend|love|baby|babe|babes|honey|hon|sweetheart|sweetie|sweet pea|darling|dear|dearest|sunshine|princess|queen|king|beautiful|handsome|gorgeous|bestie|buddy|kiddo|sis|sister|bro|brother|chef|boss|mija|mijo|hermana|hermano|mi (?:amor|vida|ni[nñ][ao]|reina|rey|cielo|coraz[oó]n|hij[ao]|\\p{L}+)|солнышко|солнце|солнце мое|зайка|зая|заяц|зайчик|зайчонок|котик|котенок|кот|киса|рыбка|милая|милый|любимая|любимый|родная|родной|дорогая|дорогой|красавица|красотка|детка|малыш|малышка|малая|дочка|доченька|доча|сынок|сынуля|принцесса|подруга|подружка|дружище|братан|братишка|сестренка|систер|радость моя|душа моя|лапа|лапочка|мася|пупсик";
const SWEET_WORDS = [...new Set(SWEET.replace(/\\p\{L\}\+|\[[^\]]+\]|[()|]/gu, ' ').split(/\s+/).filter((word) => word.length > 2))].join(' ');
const HAILS = "hi|hey|hello|yo|morning|good morning|good night|goodnight|night|gn|happy birthday|happy valentine'?s?|merry christmas|happy new year|thanks|thank you|love you|love you too|miss you|you|buenos dias|buenas noches|feliz cumplea[nñ]os|feliz navidad|feliz a[nñ]o|happy valentines|ok|okay|yes|no|good luck today|good luck|привет|доброе утро|добрый (?:день|вечер)|спокойной ночи|доброй ночи|с днем рождения|спасибо|люблю тебя|пока|да|нет|ну|моя|мой";
const CALLED = new RegExp(`(?:^|, |(?<!\\p{L})(?:${HAILS}) )(?<it>${SWEET})(?= ?$| ,)`, 'u');
/** "I miss you my love", with no comma: those that begin with "my", as nobody else is called so to their face. */
const MY_SWEET = new RegExp(`(?<!\\p{L})(?:is|are|was|am|be|and|for|to|with|of|about|not|это|и|за|для|с|про|о|не)? ?(?<it>${SWEET.split('|').filter((one) => /^my /u.test(one) || / мо[яей]$/u.test(one)).join('|')})(?= ?$| ,)`, 'u');
const ALL_SWEET = new RegExp(`^(?:${SWEET})$`, 'u');
function mySweet(text: string): string | undefined {
  const its = MY_SWEET.exec(text);
  return its && its[0].trim() === its.groups?.it ? its.groups.it : undefined;
}
function besideGreetings(chats: Chat[], mine: boolean, who: Who, life: LeadLife): { call: string; as: string; n: number }[] {
  const lines = talkOf(life.found)[mine ? 'mine' : 'by'];
  return chats.flatMap(({ name }) => voiceOf(life.found, [name], mine, mine ? who.first ?? firstOf(name) : firstOf(life.me?.name ?? ''), () => lines.get(name) ?? []).calls);
}
function calls(t: Tools): Told | null {
  const { a, who, life, open } = t;
  if (!who || (a.how !== 'what' && a.how !== 'how')) return null;
  const { q, russian } = a;
  const both = /each other|друг друга/u.test(q);
  const theirs = russian ? /(?<!\p{L})меня(?!\p{L})|ко мне/u.test(q) || both : /(?<!\p{L})(?:me|us)(?!\p{L})/u.test(q) || both;
  if (!theirs && !(russian ? /(?<!\p{L})я(?!\p{L})/u : /(?<!\p{L})i(?!\p{L})/u).test(q)) return null;
  const my = life.me?.name ? low(firstOf(life.me.name)) : '';
  // "Nor" for Nora: the beginnings of my name
  const mine = [3, 4, 5, 6].filter((n) => n < my.length).map((n) => my.slice(0, n));
  const by = new Map<string, Entry[]>();
  const chats = chatsOf(who, life);
  // the names that stand beside a greeting again and again, and are in no list (greeting.ts)
  const own = new Map<string, string>();
  for (const side of both ? [true, false] : [!theirs]) for (const { call, as, n } of besideGreetings(chats, side, who, life)) if (n > 2 && low(as) !== low(who.first ?? '') && !who.said.split(' ').includes(low(as)) && !ALL_SWEET.test(low(as))) own.set(call, low(as));
  const ownCalled = own.size ? new RegExp(`(?:^|(?<!\\p{L})(?:${HAILS}) |, |\\p{L} )(?<it>${[...own.keys()].sort((x, y) => y.length - x.length).map((name) => name.replace(/\p{L}/gu, '$&+')).join('|')})(?= ?$| ,)`, 'u') : null;
  const once = (name: string) => name.replace(/(\p{L})\1+/gu, '$1');
  const may = mayEndWith([...SWEET_WORDS.split(' '), ...own.keys()], ['mi', ...(theirs ? mine : [])]);
  for (const entry of inChats(chats, life, `${SWEET_WORDS} ${mine.join(' ')} ${[...own.values()].join(' ')}`)) {
    if (!may(entry.text)) continue;
    for (const clause of clausesOf(entry)) {
      if ((clause.by !== null) !== theirs && !both) continue;
      const its = ownCalled?.exec(clause.low)?.groups?.it;
      const it = (its && own.get(once(its))) ?? CALLED.exec(clause.low)?.groups?.it ?? mySweet(clause.low) ?? (theirs && clause.by !== null ? clause.words.find((word) => mine.includes(word)) : undefined);
      // whether it may be told is asked last: that reads the whole message once more, and few have a name in them
      if (!it || !open(entry)) continue;
      const had = by.get(it);
      if (had) had.push(entry); else by.set(it, [entry]);
    }
  }
  const often = [...by].sort((x, y) => y[1].length - x[1].length);
  // one "dear" beside a name of every day is chance: "that ring is dear". So are a few of a word that is in no list
  const most = often[0]?.[1].length ?? 0;
  const names_ = new Set(own.values());
  const all = often.filter(([name, lines], i) => i === 0 || lines.length > (names_.has(name) ? 0.02 * most : !theirs && most > 9 ? 1 : 0)).slice(0, 3);
  if (!all.length) return null;
  const names = all.map(([name, lines]) => `${quoted(name, russian)}${lines.length > 1 ? ` (${russian ? `${lines.length} ${ru.plural(lines.length, 'раз', 'раза', 'раз')}` : `${lines.length} times`})` : ''}`);
  const last = all[0][1].at(-1) as Entry;
  const lead = russian ? `${short(who, true)}, в сообщениях: ${names.join(', ')}.` : theirs ? `In our messages ${upper(short(who, false))} calls me ${names.join(', ')}.` : `In our messages I call ${short(who, false)} ${names.join(', ')}.`;
  return { say: `${lead} ${phrase(last, russian)}`, lines: [last, ...all.slice(1).map(([, lines]) => lines[lines.length - 1])], counted: !theirs && all[0][1].length > 2 };
}

/** "The first thing she ever said to me": the first message of the chat that began first, when she has two. */
function opened(t: Tools): Told | null {
  const { a, who, life, open } = t;
  if (!who) return null;
  const chats = chatsOf(who, life);
  if (chats.length < 2 || !who.name || chats[0].name === who.name) return null; // one chat is known to the rules before these
  const line = between(chats.slice(0, 1), life, chats[0].first, addDays(chats[0].first, 60)).find((entry) => open(entry) && !!sideOf(entry, false));
  return line ? { say: phrase(line, a.russian), lines: [line] } : null;
}

// ---------- the family ----------

/** The sentence an answer quotes. */
const quoteOf = (say: string): string => low(/[\u201c\u00ab]([^\u201d\u00bb]{6,})/u.exec(say)?.[1] ?? '').replace(/^…|…$/gu, '').trim();
const TO_ANOTHER = /(?<!\p{L})(?:по)?дарил\p{L}* (?:ей|ему|им)(?!\p{L})|(?<!\p{L})(?:ей|ему|им) (?:\p{L}+ )?(?:по)?дарил|(?<!\p{L})(?:gave|got|bought) (?:him|her|them)(?!\p{L})/u;
/** The line an answer quotes: it often stands only in what is said, and the lines beside it are others. */
function quotedIn(found: Reply & { kind: 'answer' }, some: Entry[]): Entry | null {
  const said = quoteOf(found.say);
  return (said ? [...found.lines, ...some].find((entry) => low(entry.text).includes(said)) : undefined) ?? found.lines[0] ?? null;
}
/** Told in so few ways that a line these rules don't take for one only shares a word: "made up my mind". */
const STRICT = new Set<What>(['fight', 'peace', 'parting', 'divorce', 'wedding', 'engaged']);
const PARENTS = new Set(['mom', 'dad', 'son', 'daughter', 'child', 'sister', 'brother', 'grandma', 'grandpa', 'granddaughter', 'grandson', 'niece', 'nephew', 'aunt', 'uncle']);
export function byBetween(question: string, found: Reply, life: LeadLife, marks: Marks): FromLines | null {
  const a = asked(question, life, marks);
  if (!a) return null;
  const { what, russian } = a;
  const who = meant(a, life, marks);
  // "where did I go alone": nobody is named, and it isn't about the one I'm with
  if (!a.who && (what === 'gift' || what === 'went' || what === 'called')) return null;
  // "when did I move out" names nobody: a home of mine, and nothing between two people
  if (!a.who && (what === 'in' || what === 'out') && !/(?<!\p{L})(?:we|us|together|мы|нами|вместе|съехал(?:ись|ась|ся)|разъехал\p{L}+)(?!\p{L})/u.test(asWords(question))) return null;
  if (!who && (what === 'fight' || what === 'peace' || what === 'met' || what === 'opened' || what === 'date' || what === 'together')) return null;
  const family = !!who?.kin && PARENTS.has(who.kin);
  if (family && ['met', 'date', 'together', 'parting', 'wedding', 'divorce', 'engaged'].includes(what)) return null;
  const hidden = keptOut(question, life, marks, new Set(who ? [who.name] : []));
  const open = (entry: Entry) => !hidden(entry);
  const t: Tools = { a, who, life, marks, open, inTime: timeAskedOf(question, life.today) };
  const told = ((): Told | FromLines | null => {
    switch (what) {
      case 'met': return who && a.how !== 'why' && a.how !== 'long' && a.how !== 'many' ? howMet(a, who, life, marks, open) : null;
      case 'date': return who && a.how !== 'why' && a.how !== 'long' ? firstDate(a, who, life, marks, open) : null;
      case 'together': return who ? together(a, who, life, marks, open) : null;
      case 'in': return movedIn(t);
      case 'out': return movedOut(t);
      case 'fight': return fought(t);
      case 'peace': return madeUp(t);
      case 'parting': return parted(t);
      case 'divorce': return divorced(t);
      case 'wedding': return married(t);
      case 'engaged': return a.how === 'long' ? null : (() => { const [one] = about('engaged', t); return one ? told_([one], russian) : null; })();
      case 'gift': return gifts(t);
      case 'went': return went(t);
      case 'called': return calls(t);
      case 'opened': return opened(t);
    }
  })();
  const event = HAPPENS[what];
  const already = found.kind === 'answer' ? quotedIn(found, event ? tellings(what, life).map(({ entry }) => entry) : []) : null;
  // he asked, and nothing says we did
  if (told && 'reply' in told) return found.kind === 'answer' && found.sure && !(already && told.uses.includes(already)) ? null : told;
  // «Глеб подарил ей самокат», when I ask what he gave me
  const elsewhere = what === 'gift' && !!who && found.kind === 'answer' && whichWay(a, who).toMe && TO_ANOTHER.test(quoteOf(found.say)) && !/(?<!\p{L})(?:мне|нам|me|us)(?!\p{L})/u.test(quoteOf(found.say));
  if (told && !elsewhere && !told.counted) {
    // the rules before these had it already
    if (found.kind === 'answer' && ((already && told.lines.length === 1 && told.lines[0] === already && !(what === 'together' && a.how === 'long')) || (found.sure && (event ? tellings(what, life).some(({ entry }) => entry === already || found.lines.includes(entry)) : already?.kind !== 'person' && what !== 'opened')))) return null;
  }
  if (told) {
    return { reply: { kind: 'answer', say: told.say, from: fromOf(told.lines[0]), lines: told.lines.slice(0, 3), rest: [], sure: true }, uses: told.lines };
  }
  if (what === 'met' && who && ['when', 'where', 'how'].includes(a.how) && !(found.kind === 'answer' && already && open(already) && tellings('met', life).some(({ entry }) => entry === already))) {
    const [first] = chatsOf(who, life);
    if (!first || first.first.length !== 10) return null;
    const since = russian ? ` Первое сообщение: ${full(first.first, true)}.` : ` Our first message here is from ${full(first.first, false)}.`;
    return unknown(russian ? `О знакомстве здесь ничего не записано.${since}` : `Nothing here says ${a.how} I met ${short(who, false)}.${since}`, between([first], life, first.first, addDays(first.first, 14)).filter(open).slice(0, 3));
  }
  // «как я называю Глеба»: a day of a diary with his name in it says nothing of what I call him
  if (what === 'called' && who && (a.how === 'what' || a.how === 'how') && found.kind === 'answer' && (quoteOf(found.say) || (found.from === 'chats' && !/(?<!\p{L})(?:me|меня|ко мне)(?!\p{L})/u.test(a.q))) && !/(?<!\p{L})(?:(?:на|об|про)?з[ыо]?ва\p{L}+|зов[её]\p{L}*|прозвищ\p{L}+|call(?:s|ed|ing)?|nicknames?|names?)(?!\p{L})/u.test(quoteOf(found.say))) return unknown(russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.');
  // a line that only shares a word with the question is no answer: «рассталась с мыслью о ремонте», "a lunch break"
  // "the city gave Leo his license" is no present of mine, and neither is a line that only shares a number with the question
  if (what === 'gift' && who && a.how === 'what' && found.kind === 'answer') {
    const doubt = !found.sure || /^Nothing here from|здесь об этом ничего нет\. /u.test(found.say);
    const quote = quoteOf(found.say);
    const { fromMe } = whichWay(a, who);
    const could = ru.isCyrillic(quote) ? /дарил|подар|купил|прин[её]с|прив[её]з|вручил/u.test(quote) : /(?<!\p{L})(?:gifts?|presents?)(?!\p{L})/u.test(quote) || (fromMe ? GAVE_THEM : GAVE_ME).test(quote);
    const theirs = already && !toldOf(already)?.group && isTheirs(who, toldOf(already)?.by ?? toldOf(already)?.to ?? '');
    if (quote && (elsewhere || (!could && !GIVING.test(quote) && !THANKS.test(quote)) || (doubt && !names(who, quote) && !theirs))) return unknown(russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.');
  }
  // nothing says we fought: a line about a fight with somebody else isn't offered in its place
  if (found.kind === 'unknown' && who && ['fight', 'peace', 'parting'].includes(what)) return unknown(russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', found.rest.filter((entry) => names(who, entry.text)));
  if (found.kind !== 'answer' || !event) return null;
  // «Зоя поругалась с начальником» is no fight of ours, and "we had a fight, me and my brother" in Zoe's words none of mine
  if (found.sure && who && ['fight', 'peace', 'parting'].includes(what)) {
    const its = new Set(stemsOf(event.forms));
    const text = quoteOf(found.say);
    const theirs = !/(?:мои слова|I (?:wrote|answered|said))[^\u201c\u00ab]*[\u201c\u00ab]/u.test(found.say);
    const ours = theirs ? /(?<!\p{L})(?:you|тобой|ты)(?!\p{L})/u.test(text) : MINE_EN.test(text) || MINE_RU.test(text);
    return text && !(ours && stemsOf(text).some((stem) => its.has(stem))) ? unknown(russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.') : null;
  }
  if (found.sure) return null;
  if (STRICT.has(what)) return unknown(russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', already ? [already] : []);
  if (!already) return null;
  const forms = new Set(stemsOf(event.forms));
  // «ходила встречаться с подругами», in a day that has his name too
  const its = (what !== 'together' || tellings(what, life).some(({ entry }) => entry === already)) && stemsOf(already.text).some((stem) => forms.has(stem)) && (!who || names(who, already.text) || (toldOf(already) !== null && isTheirs(who, toldOf(already)?.by ?? toldOf(already)?.to ?? '')));
  return its ? null : unknown(russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', [already]);
}

/** What the rules above look through, one kind of event at a time, read while the page is open (readahead.ts). */
export function* readUs(life: LeadLife, marks: Marks): Generator<void, void> {
  for (const what of Object.keys(HAPPENS) as What[]) yield* tellingsOf.ahead(life, what);
  yield* partnersAhead(life, marks);
}
