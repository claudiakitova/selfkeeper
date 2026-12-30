// What somebody told me and I must not be shown as a hint for a present, or as what they like: whom they are in love with, how ill they are,
// what they owe, a quarrel. "I think I like someone" has the words of a wish in it, and was written to me in trust. A hint speaks of a thing,
// a wish to have it, a hobby or a size.
//
// Phone-only.

import { isFirstName } from './farewell.ts';
import { hushedIn } from './hushed.ts';
import { kinOf } from './kin.ts';

/** What somebody told me and nobody gives as a present: whom they love, how they are, what they owe, a quarrel. */
const LOVES = "(?:i(?:'m| am)? (?:\\p{L}+ ){0,2}?(?:love|like|adore|miss|into|in love with|obsessed with|have a crush on)|(?:люблю|обожаю|мне (?:очень )?нравится|влюби(?:лся|лась|лись) в|скучаю по))";
const SOMEBODY = new RegExp(`(?<!\\p{L})(?:${LOVES} (?:my |a |the |this |some |мо\\p{L}+ |один |одн\\p{L}+ |этого |эту )?(?:someone|somebody|boys?|girls?|guys?|man|woman|person|him|her|them|you|boss|teacher|crush|ex|кого-то|мальчика?|девочк\\p{L}|парн\\p{L}+|девушк\\p{L}|мужчин\\p{L}|женщин\\p{L}|его|е[её]|тебя)|in love|a crush|влюбил\\p{L}*|влюблен\\p{L}*|влюблён\\p{L}*)(?!\\p{L})`, 'iu');
const HOW_THEY_ARE = /(?<!\p{L})(?:doctors?|surger\p{L}+|operation|medications?|meds|pills?|prescription|therap\p{L}+|diagnos\p{L}+|pregnan\p{L}+|my (?:body|weight)|lose weight|panic|anxiety|depress\p{L}*|test results|врач\p{L}*|операци\p{L}+|лекарств\p{L}*|таблет\p{L}*|анализ\p{L}*|приступ\p{L}*|болит|больниц\p{L}*|беремен\p{L}*|похуде\p{L}+|психолог\p{L}*|психотерап\p{L}*|money(?! (?:for|clip|box))|cash|loans?|debts?|rent|the bank|salary|a (?:new )?job|деньги(?! на)|денег(?! на)|кредит\p{L}*|долг(?:а|и|ов)?|зарплат\p{L}*|аренд\p{L}*|divorce\p{L}*|break ?up|broke up|apolog\p{L}+|to be (?:alone|left alone|single)|развод\p{L}*|развест\p{L}*|расста\p{L}+|ссор\p{L}*|извинени\p{L}+)(?!\p{L})/iu;
/** "I love Theo from choir" and not "I love Taylor Swift": a first name with nothing of a name after it. */
const A_NAME = new RegExp(`(?<!\\p{L})${LOVES} (\\p{L}+)(?=[.,!?;)]|$| (?:from|so|and|but|at|in|too|more|very|a|he|she|из|с|со|и|но|а|очень|так)(?!\\p{L}))`, 'giu');
/** Whether words of theirs tell a secret, and not what they like. */
export function aSecret(words: string): boolean {
  const text = words.replace(/[’‘]/gu, "'");
  return SOMEBODY.test(text) || HOW_THEY_ARE.test(text) || hushedIn(text).size > 0 || [...text.matchAll(A_NAME)].some(([, word]) => isFirstName(word));
}
/** Whether they help nobody to choose a present: a secret, or "I love my mom". */
export const noHint = (words: string): boolean => aSecret(words) || [...words.matchAll(A_NAME)].some(([, word]) => kinOf(word) !== null) || TO_FAMILY.test(words);
const TO_FAMILY = new RegExp(`(?<!\\p{L})${LOVES} (?:my|our|мо\\p{L}+|сво\\p{L}+) (?:mom|mum|dad|sister|brother|parents|family|husband|wife|boyfriend|girlfriend|маму|папу|сестру|брата|семью|мужа|жену|парня|девушку)(?!\\p{L})`, 'iu');
