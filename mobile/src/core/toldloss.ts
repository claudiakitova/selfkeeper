// A death that is told, and not asked: "Grandpa died, how can this be", «Веры больше нет, не верю». Nobody who says it wants a line of theirs
// read back, or to hear that nothing here says so: it is held (asked.ts), whatever else the sentence has. The words of a question stand in both,
// so what is said out of helplessness is taken out first: "why him", «за что», "what now". What still asks then is a question,
// "I forgot when Grandpa died", and is told as any other. So is what I want done here, "take him out of the birthdays".
//
// Danger is read before this (danger.ts), and a reply that already helps or holds stays as it is. In English and Russian. Phone-only.

import { isFirstName } from './farewell.ts';
import { closeOne, kinOf } from './kin.ts';
import * as ru from './words.ts';

const L = '\\p{L}';
const N = `${L}[${L}'-]*`;
const alone = (words: string) => `(?<![${L}'])(?:${words})(?!${L})`;
const MINE = `(?:(?:my|our|his|her|their|the|мо${L}{1,3}|наш(?![её]?л)${L}{0,3}) )?`;

// ---------- who died ----------

const LATELY = '(?:(?:has|had|have|just|suddenly|finally|also|really|already|now|вчера|сегодня|ночью|утром|внезапно|недавно|вдруг|тоже|правда|только что) )*';
const PASSED = `passed(?= ?[.,!?;:]|$| (?:last|this|on|yesterday|today|tonight|early|peacefully|quietly|and|but)(?!${L}))`;
const GONE = `died|dies|passed (?:away|on(?! (?:the|a|my|to)))|(?:is|was|are) (?:dead|no longer with us|not with us any ?more|gone(?! (?:to|for|out|home|away|on|with|by|from|missing|back|bad|wrong|crazy|viral|shopping|until|till)(?!${L})))|(?:could|can|had to|has to) (?:just |really |ever )?die|умер(?:ла|ли)?|скончал(?:ся|ась)|погиб(?:ла|ли)?|уш[её]л из жизни|ушла из жизни|не стало|(?:больше|уже) нет|(?:мог|могла|должен был|должна была) (?:так )?(?:умереть|погибнуть|уйти)`;
/** The two words before it: "grandpa arvid died", «моей Веры больше нет», "he's gone". */
const AFTER_THEM = new RegExp(`(?:(?<![${L}'])(${N}) )?(?<![${L}'])(${L}[${L}-]*)(?: ${LATELY}|(?='s ))(?:${GONE}|'s (?:just )?(?:dead|gone(?! (?:to|for|out|home|away|on|with|by|from|missing|back|bad|wrong|crazy|viral|shopping|until|till)(?!${L}))|no longer with us)|(${PASSED}))(?!${L})`, 'giu');
/** «Умерла бабушка Вера», «как могла Вера умереть», "why did Grandpa have to die", "after Grandpa's death", «после смерти Веры». */
const BEFORE_THEM = new RegExp(`(?<![${L}'])(?:умер(?:ла)?|скончал(?:ся|ась)|погиб(?:ла)?|не стало|больше нет|нет больше|мог(?:ла)?(?= (?:${N} ){1,2}(?:умереть|погибнуть|уйти))|did(?= (?:${N} ){1,3}(?:have to |just )*die)|(?:after|since)(?= (?:${N} ){0,2}${N}'s? (?:death|passing|funeral))|(?:after|since) (?:losing|i lost|we lost)|(?:после|со дня|из-за|с) (?:смерти|ухода|потери|похорон)) (?:у меня )?${MINE}(${N})(?: (${N}))?`, 'giu');

/** Anybody one mourns; a phone and a battery die too, and an exam is passed. */
const SOMEBODY = new RegExp(`^(?:he|she|him|her|they|friend|neighbou?r|teacher|colleague|roommate|baby|cat|dog|puppy|kitten|parrot|hamster|rabbit|horse|он|она|его|е[её]|их|друг${L}*|подруг${L}*|сосед${L}*|учител${L}*|кошк${L}|кота?|собак${L}|п[её]с|пса|щен${L}+|кот[её]н${L}+|хомяк${L}*|попуга${L}+|реб[её]н${L}+|малыш${L}*)$`, 'iu');
const A_THING = /^(?:phone|iphone|battery|laptop|computer|server|printer|engine|charger|car|bike|watch|camera|tablet|tv|wifi|internet|site|app|chat|project|plants?|flowers?|link|it|this|that|everything|nothing|who|телефон|айфон|ноутбук|компьютер|сервер|принтер|мотор|двигатель|зарядка|батарея|машина|интернет|сайт|чат|проект|цветок|цветы|растение|надежда|любовь|это|вс[её]|ничего|кто|что)$/iu;
/** What my life knows of a name: somebody my lines say is gone, or somebody I know. */
type Knows = (name: string) => 'lost' | 'known' | null;
/** «Лиды», «Лиде» too: «Лиды больше нет». */
const aName = (word: string): boolean => isFirstName(word) || (/[ыие]$/u.test(word) && ['а', 'я'].some((end) => isFirstName(word.slice(0, -1) + end)));
function someoneIn(text: string, knows: Knows): boolean {
  const named = (word: string | undefined) => !!word && (kinOf(word) !== null || closeOne(word) !== null || aName(word));
  // «Нина» is on no list of names, for it has no short form: with "died" any word is a name that isn't an everyday one. "The money is gone" is of nobody
  const aWord = (word: string) => word.length > 2 && !ru.COMMON.has(word) && !ru.ORDINARY.has(word) && !ru.looksLikePast(word);
  const person = (one: string | undefined, two: string | undefined, died: boolean) => {
    const [before, last] = [one, two].map((word) => word?.replace(/'s?$/u, ''));
    return !A_THING.test(last ?? '') && ((!!last && (SOMEBODY.test(last) || named(last) || knows(last) !== null || (died && aWord(last)))) || (!!before && !one?.includes("'") && (kinOf(before) !== null || aName(before)) && !ru.COMMON.has(last ?? '')));
  };
  const isGone = (all: string) => /gone|нет(?!\p{L})|with us/u.test(all);
  for (const [all, one, two, passed] of text.matchAll(AFTER_THEM)) {
    if (passed ? knows(two) === 'lost' || /^Grand(?:ma|pa)$/u.test(kinOf(two) ?? kinOf(one ?? '') ?? '') : person(one, two, !isGone(all))) return true;
  }
  return [...text.matchAll(BEFORE_THEM)].some(([all, one, two]) => person(undefined, one, !isGone(all)) || (!!two && person(one, two, !isGone(all))));
}

// ---------- told or asked ----------

/** It didn't happen, or not here; and what I want the app to do or to find. */
const NOT_SO = new RegExp(alone(`(?:almost|nearly|never|didn't|did not) (?:${N} )?(?:die|died|passed)|dream${L}*|nightmares?|films?|movies?|book|novel|show|series|if|чуть(?: было)? не|едва не|не (?:умер|погиб)(?:ла)?|если|приснил${L}*|снил${L}*|сон|фильм${L}*|книг${L}*|сериал${L}*`), 'iu');
const FOR_THE_APP = new RegExp(alone(`add|save|mark|note|write (?:it |this |that )?down|remove|delete|hide|take (?:him|her|them|it) (?:out|off)|show|find|search|list|open|read|birthdays?|tell me|remind|remember|forgot|forget|want to (?:know|see|read)|wonder|запиши|записать|добав${L}+|отмет${L}+|сохран${L}+|удал${L}+|уб(?:ери|рать)|спрят${L}+|спрячь|скр(?:ой|ыть)|покаж${L}+|найд${L}+|найти|откр${L}+|прочита${L}+|расскаж${L}+|напомни${L}*|помню|забыл${L}*|хочу (?:узнать|знать|вспомнить|увидеть)|интересно|рождени${L}+`), 'iu');

/** "Why did it have to be him", «почему Вера умерла так рано»: nobody can answer it, and the whole sentence is one. */
const WAILS = new RegExp([
  `why (?:did|does|do|would|must) .{2,40}? (?:have to|had to) (?:die|go|leave)`, `why did .{2,40}? die (?:so|this|that) (?:soon|early|young|suddenly)`, `how (?:could|can) .{2,40}? (?:die|be dead|be gone)`, `how .{2,40}? (?:could|can) (?:just |even |really )?(?:die|be dead|be gone)`,
  `почему (?:именно|так рано|так внезапно|так быстро)`, `почему .{2,40}? так (?:рано|внезапно|быстро|скоро)`, `как (?:же )?(?:${N} ){0,2}(?:мог|могла)(?: ${N}){0,2} (?:умереть|погибнуть|уйти)`,
].map(alone).join('|'), 'iu');
const NOT_KNOWN = "(?:do(?:n't| not)|dont|can(?:'t|not)|cant|couldn't|will never|never)(?: (?:even|really|still|just|fully))* (?:know|understand|see|get|think|imagine|believe|accept|grasp)";
const GOES_ON = '(?:live|go on|keep going|carry on|move on|cope|get (?:through|over|past)|deal|handle|tell|explain|survive|accept|manage|bear|breathe|sleep|eat|stop|be)';
const NOW = '(?: (?:now|then|next|without (?:him|her|them)|anymore|any more|today))*';
/** "Not sure when Grandpa died" asks as much as "when did he". */
const DONT_KNOW_WHEN = new RegExp(alone(`(?:${NOT_KNOWN}|not sure|не (?:знаю|понимаю|уверен${L}*)),? (?:when|who|where|which|what (?:day|date|year|month|time)|how (?:old|long|many)|whether|когда|кто|где|как(?:ого|ой|ая|ое|ом)|в как(?:ом|ой)|сколько|от чего)`), 'iu');
/** Said out of helplessness, with the words of a question. */
const HELPLESS = [
  `what (?:do|should|can|will|could|am|are) (?:i|we) (?:(?:even|ever|supposed|going|to|gonna|now) )*do${NOW}`, `(?:so |and )*(?:what|now) (?:now|what|then|next)(?= ?[?!.,]|$)`, `what a(?= )`,
  `${NOT_KNOWN}(?:,? (?:what (?:to|i|we)(?: (?:should|can|could|will|am|are|to))*(?: do| say| think| feel)?${NOW}|how (?:to|i|we|this|that|it)(?: (?:can|could|will|would|should|to|be|happen|happened|possible))*|why))?`,
  `how (?:do|can|am|will|should|could|are|would) (?:i|we) (?:(?:even|ever|just|supposed|going|to|gonna|possibly|now) )*${GOES_ON}(?!${L})`, `how to ${GOES_ON}(?!${L})`,
  `how (?:can|could|is|was) (?:this|that|it|life)(?: (?:even|just|really|possibly|have|be|so))*(?: (?:be|happen|happened|happening|true|real|possible|fair|unfair|cruel))?`,
  `why (?:him|her|them|us|me|now|this|today)(?= ?[?!.,]|$)`, `why (?:is|did|does) (?:this|it|life)(?: (?:have to|had to|always|so))*(?: (?:happen|happened|be|unfair|cruel))?`, `why(?= ?[?!.,]|$)`,
  `(?:(?:ну|и|но|а) )*(?:как же так|как так|за что|зачем|почему)(?: (?:мне|нам|ей|ему|им|это|вс[её]|так|он|она|они|мы|я))*(?= ?[?!.,]|$)`, `как же так`, `как так(?!${L})`,
  `как (?:же )?(?:это|такое)(?: (?:вообще|же|только|могло|может|быть|случиться|произойти|возможно|случилось|вышло|пережить|принять|понять))+`,
  `(?:(?:и|а|ну|но) )*что (?:(?:мне|нам|же|теперь|дальше|тут) )*(?:теперь|дальше|делать|будет)(?: (?:теперь|дальше|делать|мне|нам|без (?:него|не[её]|них)))*`,
  `(?:(?:и|а|ну|но) )*как (?:(?:мне|нам|же|теперь|дальше|это|с этим|без (?:него|не[её]|них|${N})|и|тут) )*(?:жить|быть|пережить|справиться|сказать|объяснить|смириться|принять|спать|дышать|привыкнуть|дальше|теперь)`,
  `(?:(?:не (?:знаю|понимаю|могу (?:понять|поверить|принять|смириться|осознать))|не вер(?:ю|ится)|в голове не укладывается)(?:,? (?:что|как|почему|зачем|за что|чем)(?!${L}))?)`,
].map((one) => new RegExp(alone(one), 'giu'));
/** «Больно, что Веры больше нет»: a "that", and nothing is asked. */
const THAT = new RegExp(`(?<=${L},? )что(?= (?:${N} ){1,3}(?:больше нет|уже нет|не стало|умер|скончал|погиб|ушла из|уш[её]л из|мертв))|(?<=${L},? )что(?= (?:больше нет|не стало|умер|скончал|погиб))`, 'giu');

/** "I was at work when Grandpa died": the time of it, beside what is told or asked. */
const TIMES = [
  new RegExp(`(?<!${L})(?:(?:ever |right |just |soon |shortly )?(?:when|since|after|until|before|once|now that)|(?:on )?the (?:day|night|week|month|year|morning)|когда|после того,? как|с тех пор,? как|как только|в (?:тот )?день,? когда) (?:${N} ){1,4}?${LATELY}(?:${GONE}|passed)(?!${L})`, 'iu'),
  new RegExp(`(?<!${L})(?:(?:когда|после того,? как|с тех пор,? как|как только) (?:умер(?:ла)?|скончал(?:ся|ась)|погиб(?:ла)?|не стало)|(?:после|со дня|с) (?:смерти|ухода|потери|похорон)|(?:after|since) (?:losing|i lost|we lost)) (?:у меня )?${MINE}${N}`, 'iu'),
  new RegExp(`(?<!${L})(?:after|since) (?:${N} ){0,2}${N}'s? (?:death|passing|funeral)(?!${L})`, 'iu'),
];
const PAIN = new RegExp(alone(`пла[кч]${L}*|рыда${L}*|реву|больно|груст${L}*|плохо|тяжел?к?о|пусто|тихо|одинок${L}*|один|одна|страшно|невыносим${L}*|скуча${L}*|тоск${L}*|не (?:сплю|спал${L}*|могу|хочу|живу|было рядом|успел${L}*|попрощал${L}*)|жал${L}+|вин[аюу]${L}*|виноват${L}*|хуже|ненавижу`), 'iu');
/** "I was at work", «меня не было рядом», and not "my mood" or "photos". */
const SAID_OF_IT = new RegExp(`^[ ,.!]*(?:(?:and|but|so|yet|still|even|now|today|honestly|because|cause|и|а|но|так|очень|сегодня|до сих пор|вс[её] ещ[её]) )*(?:(?:i|we)(?!${L})(?!.*${alone('wrote|write|posted|sent|texted|took|saved|photographed')})|(?:it|its|that|this|everything|nothing|nobody|no one|he|she|they|life|nights?|mornings?|мне|нам|меня|нас|вс[её]|никто|ничего|жизнь|дома?)(?!${L})|(?:the|my|our) ${N} (?:is|was|are|were|has|feels?|won't|hasn't|isn't)(?!${L}))`, 'iu');
/** Only a thing of that time, to look for: "the day Grandpa died", «фото». */
const LOOKS_FOR = new RegExp(`^[ ,.]*(?:(?:the|my|our|мо${L}{1,2}) )?(?:day|date|year|month|week|night|time|photos?|pictures?|videos?|messages?|texts|notes?|posts?|diary|moods?|день|год|месяц|дата|врем${L}+|фото${L}*|видео|сообщени${L}*|запис${L}*|заметк${L}*|пост${L}*|дневник${L}*|настроени${L}*)(?!${L})`, 'iu');
const ASKS = new RegExp(`${alone(`when|what|which|who|whom|whose|where|why|how|когда|кто|кого|кому|что|чем|чего|где|куда|откуда|почему|зачем|отчего|как|как(?:ого|ой|ая|ое|ие|ом|ую|им)|сколько|давно|ли|чей|чья`)}|(?:^|[.,;!?])[ ]*(?:(?:and|but|so) )?(?:is|was|are|were|has|have|had|did|does|do|can|could|will|would|should)(?!${L})`, 'iu');

/** Whether a sentence tells that somebody died and asks nothing. */
export function tellsALoss(typed: string, knows: Knows = () => null): boolean {
  const text = typed.toLowerCase().replace(/[’‘`]/gu, "'").replace(/\s+/gu, ' ').trim();
  if (text.length > 300 || NOT_SO.test(text) || FOR_THE_APP.test(text) || DONT_KNOW_WHEN.test(text) || !someoneIn(text, knows)) return false;
  if (WAILS.test(text)) return true;
  let left = text.replace(THAT, ' ');
  let helpless = false;
  for (const one of HELPLESS) left = left.replace(one, () => { helpless = true; return ' , '; });
  left = left.replace(/\s+/gu, ' ').trim();
  for (const time of TIMES) {
    const its = time.exec(left);
    if (!its) continue;
    const main = `${left.slice(0, its.index)} ${left.slice(its.index + its[0].length)}`.replace(/\s+/gu, ' ').trim();
    if (!SAID_OF_IT.test(main) && !PAIN.test(main)) return false;
    left = main;
    break;
  }
  return !LOOKS_FOR.test(left) && !ASKS.test(left) && (helpless || !text.includes('?'));
}
