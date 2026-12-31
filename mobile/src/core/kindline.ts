// Which line stands under "I wrote Leo “love you” 16 times" (self.ts). It was the last one with such words in it, whatever else it said: a "thanks a lot" in
// the middle of a quarrel, a "love you, but you never listen". Only a line that says it and means it stands there now: no reproach, no irony, nothing
// taken back, and from a day without a quarrel where there is one. Where no line is good enough none stands there, and the count is told alone.
//
// In English and Russian. Phone-only.

import { hurts, takesBack } from './gentle.ts';
import { isHard } from './hard.ts';
import type { Pair } from './twin.ts';

const L = '\\p{L}';
const oneOf = (words: string[]) => new RegExp(`(?<!${L})(?:${words.join('|')})(?!${L})`, 'iu');
/** What is held against somebody, or said in anger. */
const REPROACH = oneOf([
  'you (?:never(?! stop)|always (?:say|do|forget|leave|make me|act|blame|complain|ignore)|only (?:ever )?(?:write|call|text|come|care|think|want|need)|promised|lied|forgot|ignored?|don[\'’]?t (?:even |ever |really )?(?:care|listen|answer|call|write|text|get it|understand))',
  '(?:why|how) (?:do|did|don[\'’]?t|didn[\'’]?t|can|could|would|are|were|aren[\'’]?t) you(?! (?:so (?:sweet|cute|good|kind|beautiful|amazing)|ask))', 'how dare you', 'as (?:if|always|usual) you', 'as if', 'what(?:[\'’]s| is) wrong with you', '(?:so |very |really |still )*(?:angry|mad|furious|upset|pissed(?: off)?|disappointed|annoyed)(?! about (?:work|it all))', 'annoying',
  '(?:sick|tired|fed up) (?:of|with) (?:you|this|it|your|fighting|arguing)', 'your (?:problem|turn to apologi[sz]e)', 'not fair', 'unfair', 'selfish', 'whatever', 'yeah,? (?:right|sure)', 'oh,? (?:great|sure|really)', 'wow', 'thanks (?:for (?:nothing|ruining|asking|noticing)|a lot|btw|anyway)', 'thx a lot', '(?:perfect|great|lovely|nice|good) (?:way to )?start (?:to|of|my)', 'wtf', 'fuck(?:ing)? (?:you|off|this)', 'screw you', 'leave me alone', 'stop (?:it|this|that|doing|calling|texting)', 'enough(?= ?[.!]|$)', 'seriously', 'i told you', 'fight(?:ing)? with (?:me|you)',
  'ты (?:никогда|вечно|только (?:и|когда|о)|обещал\\p{L}?|забыл\\p{L}? (?:про|обо|о)|опять|снова|даже не|меня не (?:слышишь|слушаешь|слышал\\p{L}?|понимаешь)|не (?:слышишь|слушаешь|понимаешь|отвечаешь|звонишь|пишешь))', '(?:а|но|и) ты(?= (?:\\p{L}+ ){0,2}(?:только|никогда|не)(?!\\p{L}))', '(?:почему|зачем|как) ты (?:\\p{L}+ )?(?:не|мог\\p{L}*|опять|так|всегда|вечно)', 'сколько можно', 'как всегда', 'злюсь', 'злая', 'злой', 'зла', 'зол', 'сержусь', 'бесишь', 'бесит', 'достал\\p{L}?', 'надоел\\p{L}*', 'обид\\p{L}+', 'обиж\\p{L}+', 'сам\\p{L}? виноват\\p{L}?',
  '(?:ну|вот|большое|огромное)? ?спасибо,? (?:блин|конечно|большое,? (?:что|за то)|удружил\\p{L}?|и на том)', '(?:ну|вот) спасибо', 'ага,? (?:конечно|щас)', 'да,? конечно', 'как будто', 'хватит', 'отвали', 'отстань', 'иди ты', 'пош[её]л ты', 'пошла ты', 'сказал\\p{L}? же', 'я же (?:говорил|просил)\\p{L}?', 'эгоист\\p{L}*', 'нечестно',
]);
const SCORN = /[🙄😒😤😠😡🤬👿😑]|\?!|!\?/u;
/** "I don't love you", «не люблю тебя»: said the other way round, and counted by nobody. */
const TURNED = oneOf(["(?:don[\'’]?t|dont|not|never|no longer|didn[\'’]?t|didnt|can[\'’]?t|won[\'’]?t) (?:\\p{L}+ ){0,2}(?:love|luv|miss(?:ed)?) (?:you|u|ya)(?! enough)", '(?:не|никогда не|больше не) (?:\\p{L}+ )?(?:люблю|скучаю|скучал\\p{L}?)', 'разлюбил\\p{L}?']);
const UNLESS_ASKED = /(?<!\p{L})(?:doubt|forget|believe|think|say|tell|imagine|know|wait|сомнева\p{L}+|забы\p{L}+|дума\p{L}+)(?!\p{L})/iu;

/** Whether a message has the kind words and doesn't turn them around: "I don't love you" has them too. */
export const saysKind = (text: string, says: RegExp): boolean => says.test(text) && !(TURNED.test(text) && !UNLESS_ASKED.test(text));
/** Whether a message holds something against somebody. */
export const reproaches = (text: string): boolean => REPROACH.test(text.replace(/[’‘]/gu, "'").replace(/\s+/gu, ' ')) || SCORN.test(text);

/** How many of the newest are read: past them there is no good one. */
const LOOKED = 200;
/** The newest of these messages, the oldest first, that says it and means it; of a day without a quarrel first. `all`: every message of that chat's side. */
export function kindLine(from: Pair[], all: Pair[], says: RegExp): Pair | null {
  let other: Pair | null = null;
  const quarrels = new Map<string, boolean>();
  for (const pair of from.slice(-LOOKED).reverse()) {
    const text = pair.said;
    if (!saysKind(text, says) || hurts(text) || takesBack(text) || reproaches(text) || isHard(text)) continue;
    let quarrel = quarrels.get(pair.day);
    if (quarrel === undefined) quarrels.set(pair.day, (quarrel = all.some((one) => one.day === pair.day && one.person === pair.person && (reproaches(one.said) || takesBack(one.said)))));
    if (!quarrel) return pair;
    other ??= pair;
  }
  return other;
}
