// Whether a line of mine says that we were together that day: "Lunch with Anna at the harbor", "Saw Anna", «Была у Ани». For "When did I
// last see Anna?": my chats never saw us meet, but a line of mine may have. A call, a dream of her and a fight on the phone are no meeting.
//
// Phone only, so there is no Python twin.

import { sameName } from './again.ts';
import { kinOf } from './kin.ts';
import { undone } from './oncemore.ts';

const TOGETHER = '(?:lunch|dinner|breakfast|brunch|coffee|tea|drinks?|beers?|wine|walk\\p{L}*|cinema|movies?|theat(?:er|re)|picnic|hik\\p{L}+|trip|part(?:y|ies)|concert|museum|gym|ran|run|skat\\p{L}+|ski\\p{L}*|sw[aiu]m\\p{L}*|ate|cooked|went|met|was|spent|evening|afternoon|weekend|day|beach|christmas|birthday|easter|thanksgiving|shopping|danc\\p{L}+)';
const TOGETHER_RU = '(?:обед\\p{L}*|пообед\\p{L}*|ужин\\p{L}*|поужин\\p{L}*|завтрак\\p{L}*|кофе|чай|гуля\\p{L}*|погуля\\p{L}*|прогулк\\p{L}*|кино|театр\\p{L}*|концерт\\p{L}*|встре[тч]\\p{L}*|видел(?:ись|ась|ся)|ездил\\p{L}*|ходил\\p{L}*|был[аи]?|катал\\p{L}*|вечер\\p{L}*|день|выходные|ел[аи]?|праздновал\\p{L}*)';
const APART = /(?<!\p{L})(?:call\p{L}*|phone\p{L}*|zoom\p{L}*|video|text(?:ed|ing)|messag\p{L}+|chat\p{L}*|email\p{L}*|dream\p{L}*|dreamt|funeral|grave|tomorrow|next|will|going to|звон\p{L}*|созвон\p{L}*|переписыв\p{L}*|приснил\p{L}*|снил\p{L}*|похорон\p{L}*|завтра|буд\p{L}+)(?!\p{L})/iu;

/** Whether this line has us together. `name` is as my chats have it. */
export function wereTogether(text: string, name: string): boolean {
  const kin = kinOf(name.split(' ')[0]);
  return text.split(/(?<=[.!?…;])\s+/u).some((part) => {
    // «была у мамы», "tea with mom": family is written small too
    const called = [...new Set([...part.matchAll(/(?<!\p{L})\p{L}[\p{L}-]+/gu)].map(([word]) => word).filter((word) => (/^\p{Lu}/u.test(word) && sameName(name, word)) || (kin !== null && kinOf(word) === kin)))];
    if (!called.length || APART.test(part) || undone(part)) return false;
    const them = `(?:${called.map((word) => word.replace(/[^\p{L}-]/gu, '')).join('|')})`;
    return new RegExp([
      `(?<!\\p{L})${TOGETHER}(?!\\p{L})[^.!?]{0,40}(?<!\\p{L})with (?:my )?(?:\\p{L}+(?:, (?:and )?| and )){0,3}${them}(?!['’\\p{L}])`, `^\\W*(?:(?:i|we|finally|just|today|yesterday) )*(?:met|saw|visited|hugged)(?: up with)? (?:my )?${them}(?!['’\\p{L}])`,
      `(?<!\\p{L})at ${them}['’]s(?!\\p{L})`, `^\\W*${them} (?:\\p{L}+ )?(?:came|visited|stopped|dropped|stayed)(?!\\p{L})`, `^\\W*(?:${them} and (?:i|me)|(?:i|me) and ${them}) (?!broke|split|fought|argued)\\p{L}`,
      `(?<!\\p{L})${TOGETHER_RU}(?!\\p{L})[^.!?]{0,40}(?<!\\p{L})со? ${them}(?!\\p{L})`, `^\\W*(?:(?:я|мы|наконец|сегодня|вчера) )*(?:(?:у|по)?видел[аи]?|навестил[аи]?|встретил[аи]?|обнял[аи]?) ${them}(?!\\p{L})`, `(?<!\\p{L})(?:был[аи]?|в гостях|вечер|ночевал[аи]?) у ${them}(?!\\p{L})`,
      `^\\W*${them} (?:приезжал|приходил|заходил|заезжал|приехал|пришл|приш[её]л|был|гостил)\\p{L}*`, `^\\W*мы с ${them} (?!расстал|поссорил|разошл)\\p{L}`,
    ].join('|'), 'iu').test(part);
  });
}
