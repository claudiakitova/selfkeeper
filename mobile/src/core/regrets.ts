// "What do I regret?", "my regrets for 2026", «О чём я жалею в этом году?»: my own words about a choice of mine. A word
// search told the opposite as one, comfort for a friend, and any line with "mistake" in it.
//
// A sentence counts, and not a word: "I regret", "I wish I had gone", "I shouldn't have", "it was a mistake to", "was a bad idea", «жалею, что»,
// «зря я», «не надо было», «плохая была идея». Its opposite is none, nor what is said to somebody in their trouble, a shop's "you won't regret
// it", or what others say of themselves. Notes, diary and posts come before comments and chats. Nobody who passed away is brought up here, and
// nothing from a time I handle with care.
//
// In English and Russian. Phone-only.

import { linesWith, wordsIn, type Entry } from './ask.ts';
import { careOf } from './chapters.ts';
import { timeOf } from './closest.ts';
import { MONTH_NAMES } from './dates.ts';
import { isDark } from './gentle.ts';
import { hushed } from './hushed.ts';
import { toldIn } from './kinlines.ts';
import { OWN, type LeadLife } from './lead.ts';
import { START } from './plan.ts';
import { HEAVY, mayMention, namesGone } from './thisday.ts';
import { tellsOfDeath } from './whose.ts';
import * as ru from './words.ts';

// ---------- how it is asked ----------

const VERY = '(?:(?:really|most|still|now|ever) )*';
const ASKED = [
  `what (?:do|did|have) i ${VERY}regret(?:ted)?(?: (?:the )?most| in (?:my )?life| so far)*`, `(?:what(?: (?:are|is|were|was)|'s|'re) |list |show (?:me )?|tell me (?:about )?)?(?:all )?my (?:(?:biggest|greatest|worst|main|only) )?regrets?(?: in life)?`,
  `what(?: (?:are|is|were|was)|'s|'re) my (?:(?:biggest|greatest|worst|main) )?mistakes?(?: in life)?`, `(?:(?:do|did) i have )?any regrets`, 'regrets', 'do i have regrets', `(?:do|did) i ${VERY}regret (?:anything|something)`, `(?:is there )?(?:anything|something|things|what) i ${VERY}regret(?:ted)?`,
];
const VERY_RU = '(?:(?:больше всего|сильнее всего|сейчас|теперь|обычно|до сих пор) )*';
const REGRETTED = '(?:жалею|сожалею|(?:по|со)?жалел[аи]?)';
const ASKED_RU = [
  `(?:(?:есть ли )?(?:то|что то|что нибудь) )?о чем (?:я )?${VERY_RU}(?:я )?${REGRETTED}(?: я)?(?: (?:больше|сильнее) всего| в жизни)*`, `${REGRETTED} ли я о чем (?:то|нибудь|либо)`, `как(?:ая|ой) (?:у меня |моя )?(?:(?:самая )?(?:большая|главная) )?ошибка`,
  `(?:(?:какие|каковы|покажи|перечисли|есть ли) )?(?:у меня (?:есть )?|мои )?(?:(?:самые )?(?:главные|большие) )?сожаления`, `какие (?:у меня |мои )?(?:(?:самые )?(?:главные|большие) )?ошибки`,
];
const TIME_WORD = `(?:in|for|of|from|during|about|since|over|the|this|last|year|month|spring|summer|autumn|fall|winter|${MONTH_NAMES.join('|').toLowerCase()}|в|во|за|с|этом|этот|эту|этой|прошл\\p{L}+|год\\p{L}{0,2}|месяц\\p{L}{0,2}|летом|лето|осенью|осень|зимой|зиму|весной|весну|${[...ru.IN_MONTHS, ...ru.OF_MONTHS, ...ru.MONTHS].join('|').toLowerCase()}|\\d{4})`;
const asks = [ASKED, ASKED_RU].map((all) => new RegExp(`${START}(?<early>(?:${TIME_WORD} )+)?(?:${all.join('|')})(?<time>(?: ${TIME_WORD})+)?$`, 'u'));

/** Whether a question asks for my regrets, and of which days; null when it asks something else, or names a time nothing here understands. */
export function regretsAsked(said: string, today: string): { when: ((day: string) => boolean) | null } | null {
  const found = asks[+ru.isCyrillic(said)].exec(said);
  if (!found) return null;
  const time = `${found.groups?.early ?? ''}${found.groups?.time ?? ''}`.trim();
  if (!time) return { when: null };
  const month = /(?<!\p{L})(?:this month|этом месяце|этот месяц)(?!\p{L})/u.test(time) ? today.slice(0, 7) : /(?<!\p{L})(?:last month|прошл\p{L}+ месяц\p{L}?)(?!\p{L})/u.test(time) ? new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 2, 1)).toISOString().slice(0, 7) : null;
  const plainly = time.replace(/(?<!\p{L})(?:прошл|эт)\p{L}+ год\p{L}*/u, (one) => (one.startsWith('э') ? 'этом году' : 'прошлом году'));
  const when = month ? (day: string) => day.startsWith(month) : timeOf(plainly, today);
  return when && { when };
}

// ---------- what a regret is ----------

const S = '(?<!\\p{L})';
const E = '(?!\\p{L})';
const BAD = 'bad|terrible|stupid|dumb|awful|horrible|poor|foolish';
const BAD_RU = 'плох|ужасн|дурацк|глуп|неудачн|дурн';
/** "Gone", "sold", "asked": what was done, and not "I wish I had a boat". */
const DONE = `(?:(?:just|never|also|really|at least|even|only|actually|ever|not|\\p{L}+ly) )*(?!(?:\\p{L}*bed|seed|speed|weed|naked|indeed)${E})(?:\\p{L}{2,}ed|been|gone|known|done|said|told|bought|taken|kept|left|met|come|seen|written|spent|learnt|begun|brought|thought|found|got|gotten|given|had|held|heard|let|lost|made|paid|put|read|run|sent|sat|slept|sold|spoken|stood|stuck|swum|sung|taught|understood|worn|won|chosen|driven|eaten|felt|flown|forgiven|grown|ridden|shown|quit|set|built|caught|drawn|fallen|fought|hidden|laid|lent|meant|woken|gave|went|took)${E}`;
const BE = '(?:was|were|been)';
/** Said in so many words: these count in a chat too. */
const PLAINLY = [
  `${S}i(?:'ve| have)?(?: (?:really|still|so|deeply|do|kinda|kind of|always|now|also|often|sometimes|already|sort of|honestly))* regret(?:ted)?(?! (?:to (?:inform|say|tell|announce|hear|advise|report)|nothing|none|no|not a|your?|that (?:you|he|she|they|it)|(?:his|her|their|the) loss|for (?:you|your))${E})${E}`,
  `${S}(?:my|one of my) (?:biggest|greatest|only|one|main|worst|deepest|big) (?:regrets?|mistakes?)${E}`, `${S}one of my regrets${E}`,
  `${S}wish(?: that)? i(?:'d| had) ${DONE}`, `${S}wish(?: that)? i (?:hadn't|had not|(?:could|would) have ${DONE}|could've ${DONE})${E}`, `${S}if only i(?:'d| had| hadn't| had not|'d not) ${DONE}`,
  `${S}i should(?:n't| not|nt)(?: have|'ve|ve|a) (?!to${E})${DONE}`,
];
/** The same about a thing: whose choice it was the sentence has to leave to me. */
const OF_A_THING = [
  `${S}(?:${BE}|made|making) (?:such )?(?:an? |the )(?:\\p{L}+ )?mistake (?:to|of|by|when)${E}`, `(?<!there )${S}${BE} (?:such )?an? (?:\\p{L}+ )?mistake(?! (?:in|on|with|at|by|from|for)${E})${E}`, `${S}${BE} (?:(?:such|really|just|definitely|clearly|honestly) )*an? (?:\\p{L}+ )?(?:${BAD}) idea${E}`,
];
const NOT = `(?<!${S}(?:не|ни) )(?<!${S}(?:не|ни) \\p{L}{1,12} )`;
const WHAT = '(?=,? (?:что|о|об|обо|лишь|только|теперь|сейчас|до сих пор|очень|страшно|ужасно)(?!\\p{L})| ?(?:[.!…):]|$))';
/** «Зря я переживала», «зря злилась на кондуктора»: a worry or a grudge for nothing is no choice. */
const NEEDLESS = '(?!(?:\\p{L}+ ){0,3}(?:греши|дума|подума|боя|испуг|пережива|волнова|беспоко|нервнич|сомнева|руга|обвин|подозр|надея|жда|зна|гна|наезж|наговар|жалова|ворч|паник|расстр|зли|обиде|обижа|плака|рассчит|извин))';
const PLAINLY_RU = [
  `${NOT}(?<!${S}(?:тебя|его|ее|их|вас|всех|себя) )${S}жалею${WHAT}(?!,? что (?:ты|вы|он|она|они|оно|у (?:тебя|вас|него|нее|них))${E})`, `${NOT}${S}сожалею,? (?:что (?:я|мы)${E}|о (?:том,? что (?:я|мы)|сво\\p{L}+)${E})`, `(?:^|${S}(?:и|но|а|я|мы|очень|уже|потом|сразу|теперь|даже|сильно|так|много раз|сто раз) )пожалел[аи]?${WHAT}`,
  `(?<!${S}не )${S}зря (?:же )?(?:я|мы) ${NEEDLESS}(?:\\p{L}+ ){0,3}?\\p{L}+(?:л|ла|ли|лся|лась|лись)${E}`, `${S}(?:я|мы) (?:\\p{L}+ ){0,2}(?<!${S}не )зря ${NEEDLESS}(?:\\p{L}+ ){0,2}?\\p{L}+(?:л|ла|ли|лся|лась|лись)${E}`,
  `${S}мо(?:я|ей|и) (?:сам\\p{L}+ )?(?:главн|больш|единственн|худш)\\p{L}+ (?:ошибк|сожалени)\\p{L}+`, `${S}сам\\p{L}+ (?:главн|больш)\\p{L}+ (?:моя )?ошибк\\p{L}+`,
];
const OF_A_THING_RU = [
  `(?<!${S}(?:мне|нам|уже|больше|даже|никому|никуда|ничего|нигде) )${S}не (?:(?:надо|нужно)(?: (?:мне|нам|же|вообще|тогда))* было|стоило|следовало)(?: (?:мне|нам|же|вообще|тогда|и|даже|так))* (?!(?:\\p{L}+ ){0,2}(?:беспоко|волнова|утружд|извин|благодар))(?:\\p{L}+ )?\\p{L}+(?:ть|ти|чь|ться|тись)${E}`,
  `(?<!${S}не )(?:был[аои]?|оказал\\p{L}+|это) (?:это )?(?:(?:моей|большой|огромной|страшной|главной|чудовищной) )?ошибкой${E}`, `${S}это была (?:\\p{L}+ )?ошибка(?! (?:в|во|на|при)${E})${E}`, `${S}(?:я )?(?:совершил|сделал)[аи]? (?:\\p{L}+ )?ошибку(?=,? (?:что|когда)${E}|[.!…]|$)`,
  `${S}был[аои]? (?:это )?(?:\\p{L}+ )?(?:${BAD_RU})(?:ая|ой) иде\\p{L}+`, `${S}(?:${BAD_RU})ая (?:это )?была иде\\p{L}+`, `${S}иде\\p{L}+ был[аои]? (?:\\p{L}+ )?(?:${BAD_RU})\\p{L}+`,
];
/** "I should have asked", a pity that I didn't: told when nothing says it more plainly, and only of what I wrote for myself. To a friend it is manners. */
const FOR_MYSELF = [`${S}i should(?: have|'ve|ve|a) (?!(?:it|the|a|an)${E})${DONE}(?! by${E})`, `${NOT}${S}(?:жаль|жалко),? что (?:я|мы) (?!(?:\\p{L}+ )?(?:могу|смо))(?:\\p{L}+ ){0,3}?\\p{L}+(?:л|ла|ли|лся|лась|лись)${E}`, `${S}лучше бы (?:я|мы) (?!не (?:рожд|родил|жил))`];
const oneOf = (all: string[]) => new RegExp(`(?:${all.join('|')})`, 'iu');
const [SAYS, THING, MYSELF] = [oneOf([...PLAINLY, ...PLAINLY_RU]), oneOf([...OF_A_THING, ...OF_A_THING_RU]), oneOf(FOR_MYSELF)];
/** Somebody else's choice: "his move was a bad idea", «тебе не надо было ехать». */
const OTHERS = /(?<!\p{L})(?:you|your|he|his|she|her|they|their|ты|тебе|тебя|тво\p{L}+|он|его|ему|она|ее|ей|они|их|им|вы|вам|вас|ваш\p{L}*)(?!\p{L})/iu;
const MINE = /(?<!\p{L})(?:i|i'm|i've|i'd|me|my|we|our|us|я|мне|меня|мной|мо[йяеию]\p{L}{0,2}|мы|нам|нас|наш(?![её]?л)\p{L}*)(?!\p{L})/iu;
const IF = /(?<!\p{L})(?:would (?:be|have been)|will be|if i|joking|kidding|jk|lyrics|если|шучу|шутка)(?!\p{L})/iu;
const SORRY = /(?<!\p{L})(?:sorry|condolences?|apolog\p{L}+|прости(?:те)?|извини(?:те)?|соболезну\p{L}+|сочувству\p{L}+)(?!\p{L})/iu;
/** "My answer to “What do I regret?”: selling the piano". */
const ANSWER = /^(?:My answer to|Мой ответ на(?: вопрос)?) [“«"](.+?)[”»"]:\s*(.+)$/isu;
const NOTHING = /^\W*(?:no(?:thing|ne|pe)?|never|ничего|нет|ни о ч[её]м|никогда)(?!\p{L})/iu;

/** The sentence of my words that says I regret something, or null. `toSomebody`: said in a chat or a comment, where only plain words of mine count. */
export function regretIn(text: string, toSomebody = false, softly = false): string | null {
  const answer = toSomebody ? null : ANSWER.exec(text);
  if (answer) return regretsAsked(plain(answer[1]).toLowerCase().replace(/[?!.,]/gu, '').trim(), '2000-01-01') && !NOTHING.test(answer[2]) ? text : null;
  for (const whole of text.match(/[^.!?…\n\u2002]+[.!?…]*/gu) ?? []) {
    // what is in quotes somebody else said, or it is what something is called
    const one = plain(whole).replace(/[“«"][^”»"]*[”»"]/gu, ' ').trim();
    if (/\?\s*$/u.test(one) || (toSomebody && SORRY.test(plain(text)))) continue;
    if (softly) { if (MYSELF.test(one) && !IF.test(one)) return whole.trim(); continue; }
    // «очень жалею», to somebody in trouble, is pity
    if (SAYS.test(toSomebody ? one.replace(/жалею(?!,? (?:что|о|об|обо)(?!\p{L}))/giu, ' ') : one)) return whole.trim();
    if (IF.test(one)) continue;
    const thing = THING.exec(one);
    if (thing && (!OTHERS.test(one) || MINE.test(one)) && !OTHERS.test(one.slice(0, thing.index)) && !(toSomebody && /^не /iu.test(thing[0]) && !MINE.test(one))) return whole.trim();
  }
  return null;
}
const plain = (text: string) => text.replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').replace(/Ё/gu, 'Е');

// ---------- my lines ----------

/** Somebody I came too late for, though no word says that they passed away. */
const TOO_LATE = /(?<!\p{L})(?:(?:не|уже не) застал\p{L}*|покойн\p{L}+|светл\p{L}+ памят\p{L}+|(?:my|our) late (?!night|r)\p{L}+|never (?:got to )?(?:meet|met|know|knew) (?:him|her)|(?:say|said) (?:a |my |our )?goodbye|(?:while|when) (?:he|she) was (?:still )?(?:here|alive|with us)|попроща\p{L}+|(?:пока|когда) (?:он|она) был[аи]? жив\p{L}*)(?!\p{L})/iu;
/** Nothing about somebody who passed away, a time in care, or something that isn't told unasked (hushed.ts, gentle.ts). */
const mayBeTold = ({ day, text }: Entry, { mine, over }: LeadLife): boolean =>
  !HEAVY.test(text) && !TOO_LATE.test(text) && !tellsOfDeath(text) && !hushed(text) && !careOf(mine, day) && mayMention(mine, text) && !namesGone(mine, text) && !over?.(day, text) && !isDark(text);
const LONG = 300;
/** A long page is shown by the sentence that says it. */
const shown = (entry: Entry, sentence: string): Entry => (entry.text.length > LONG ? { ...entry, text: `${entry.text.trimStart().startsWith(sentence) ? '' : '…'}${sentence}` } : entry);
const newest = (a: Entry, b: Entry) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0);
/** The words a regret in a chat has one of, by how they begin in the index of words. */
const WORDS = /^(?:regret|wish|shouldn|mistak|idea|жал$|сожал|пожал|зря|над$|нужн|стоил|следова|ошибк|ид$|иде)/u;
/** The same in the text itself, a cheap look before a sentence is read. */
const HINT = /regret|wish|should|mistake|idea|if only|жал|зря|(?:надо|нужно)(?: \p{L}+)? было|не (?:стоило|следовало)|ошибк|иде|лучше бы/iu;

/** My own lines that say I regret something, the latest first: what I wrote for myself, and beside it what I wrote to others. */
export function regrets(life: LeadLife, when: ((day: string) => boolean) | null): { own: Entry[]; toOthers: Entry[] } {
  const on = ({ day, text }: Entry) => day.length === 10 && day <= life.today && (!when || when(day)) && HINT.test(text);
  const mine = life.found.filter((entry) => OWN.has(entry.kind) && on(entry));
  const saying = (entries: Entry[], toSomebody: boolean, softly = false) => entries.flatMap((entry) => { const said = regretIn(entry.text, toSomebody, softly); return said && mayBeTold(entry, life) ? [shown(entry, said)] : []; });
  const forMyself = mine.filter(({ kind }) => kind !== 'comment');
  let own = saying(forMyself, false);
  const toOthers = saying(mine.filter(({ kind }) => kind === 'comment'), true);
  if (own.length < 3) {
    const stems = [...wordsIn(life.found, true)].filter((word) => WORDS.test(word));
    for (const entry of stems.length ? linesWith(life.found, stems, true) : []) {
      const told = on(entry) ? toldIn(entry.text) : null;
      if (!told?.mine || !regretIn(told.mine, true) || !mayBeTold(entry, life)) continue;
      const whom = told.group ?? told.to ?? told.by;
      toOthers.push({ ...entry, text: whom ? `Me to ${whom}: “${told.mine}”` : entry.text });
    }
  }
  if (!own.length && !toOthers.length) own = saying(forMyself, false, true);
  const seen = new Set<string>();
  const each = (entries: Entry[]) => entries.sort(newest).filter(({ text }) => !seen.has(text) && !!seen.add(text));
  return { own: each(own), toOthers: each(toOthers) };
}
