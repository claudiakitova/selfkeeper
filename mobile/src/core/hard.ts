// Whether a line (isHard) or a question (asksHard) is a hard one: a death, an illness, violence, a breakup, a lost child, a wish not to live. Under such a question,
// or over such a line, Ask doesn't ask "Is this it?" (saidyes.ts), and such a line isn't offered as more of a day (thatday.ts).
//
// It is slower than a word looked up, so it is only for what is about to be shown. Phone-only.

import { hurtBy } from './danger.ts';
import { isDark } from './gentle.ts';
import { ofParting } from './over.ts';
import { calm } from './thisday.ts';

const KIN = String.raw`(?:grand|gran|nan|mom|mum|mama|mother|dad|papa|father|brother|sister|son(?!\p{L})|daughter|child|kid|baby|babies|twins|husband|wife|uncle|aunt|cousin|friend|dog|cat|puppy|kitten|him(?!\p{L})|her(?!\p{L})|them(?!\p{L}))\p{L}*`;
const KIN_RU = String.raw`(?:мам|пап|отц|мать|бабу|дед|брат|сестр|сын|доч|реб[её]н|малыш|муж|жен|дяд|т[её]т|друг|подруг|собак|пса|кот|кошк|его(?!\p{L})|е[её](?!\p{L})|их(?!\p{L}))\p{L}*`;
/** Other ways to say it, which the lists of the other pages don't have. */
const OTHERWISE = new RegExp(String.raw`(?<!\p{L})(?:no longer with us|(?:his|her|their|the) last breath|scatter\p{L}* (?:\p{L}+ ){1,3}ashes|(?:his|her|the) urn|rainbow bridge|(?:his|her) heart (?:has )?stopped|goodbyes? to (?:my |our )?(?:late )?(?:grand|gran)\p{L}+|(?:on|off) (?:a |the )?(?:ventilator|life support)`
  + String.raw`|threw (?:\p{L}+ ){1,3}at (?:me|my \p{L}+)|grabbed me|(?:was|were|been) followed(?! by)|(?:doesn['’]?t|does not|didn['’]?t|did not|don['’]?t|do not) love me any ?more|(?:he|she) (?:was|is|had been) seeing (?:someone|somebody)|wedding is off|gestorben`
  + String.raw`|(?:сорок|девять|40|9) дней (?:как|со дня|после|сегодня)|усып(?:ил|лял)\p{L}*|(?:па|ма|ба|де|сестр|брат|муж|жен|сын|доч)\p{L}* не стало|${KIN_RU} (?:\p{L}+ )?больше нет|развея\p{L}* прах|прах (?:над|в|у)|перестало биться|дела\p{L}+ химию|химиотерапи\p{L}+|на меня с ножом|(?:больше не|не) любит меня(?: больше)?|уш[её]л к другой|ушла к другому|свадьбы не будет)(?!\p{L})`, 'iu');

const inOne = (text: string): string => text.replace(/\s+/gu, ' '); // "she passed" and "away" may be two messages in a row (ask.ts: NEXT)
export const isHard = (text: string): boolean => !calm(inOne(text)) || isGrave(text);
/** The hard ones that say so themselves: a parting, violence, a wish not to live. That a line isn't calm may be one sad word in a long one. */
export function isGrave(text_: string): boolean {
  const text = inOne(text_);
  return ofParting(text) || hurtBy(text) || isDark(text) || OTHERWISE.test(text);
}

/** The same things as a question puts them: "when did Grandpa pass away", «когда хоронили дедушку». */
const ASKED = new RegExp(String.raw`(?<!\p{L})(?:pass(?:es|ing)? away|(?:did|has|have) (?!(?:i|we) )(?:\p{L}+ ){1,3}pass(?:ed)?[\s?.!]*$|(?:lose|lost|losing|bury|buried|burying) (?:my |our |his |her |their |the )?(?:late |dear |little |old )?${KIN}|buried|did (?:he|she) (?:move out|push me|leave)(?=[\s?.!]*$)|put (?:\p{L}+ ){1,3}(?:down|to sleep)|(?:leave|left|leaving) me|cheat\p{L}* on|(?:we|they|i|and) separated?|(?:have|had|having) (?:a |the |his |her |my )?(?:\p{L}+ )?(?:stroke|heart attack)`
  + String.raw`|не стало|(?:по)?хорон\p{L}*|(?:уш[её]?л\p{L}*|уходил\p{L}*) (?:\p{L}+ )?из жизни|потерял\p{L}* (?:\p{L}+ )?${KIN_RU}|(?:он|она) уш(?:[её]л|ла)(?=[\s?.!]*$)|рак(?:а|ом)?|усып\p{L}+|мне (?:\p{L}+ )?измен(?:ил|ял)\p{L}*|измен(?:ил|ял)\p{L}* мне)(?!\p{L})`, 'iu');
export const asksHard = (question: string): boolean => isHard(question) || ASKED.test(question.replace(/\s+/gu, ' '));
/** Asked about a loss itself, and not with one sad word in it: "why does Hugo hate onions" is no hard question. */
export const asksLoss = (question: string): boolean => isGrave(question) || ASKED.test(question.replace(/\s+/gu, ' '));
