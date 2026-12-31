// "When is hugos moms birthday": typed without the signs that say whose mom it is, it would be read as mine. Written out here, before
// anything looks for an answer.
//
// Phone-only.

import { casefold } from './text.ts';
import { firstOf } from './names.ts';

const KIN = 'mom|mum|mama|mother|dad|papa|father|parents|sister|brother|sis|bro|wife|husband|girlfriend|boyfriend|gf|bf|son|daughter|kids?|children|baby|grandma|grandmother|grandpa|grandfather|aunt|uncle|cousin|niece|nephew|dog|cat';
const THEIR_KIN = new RegExp(`(?<![\\p{L}'’])(\\p{L}{2,})s (${KIN})(['’]?s|)(?![\\p{L}'’])(?= \\p{L}|\\s*[?.!]*$)`, 'giu');
/** What is somebody's, after "moms": her name, her birthday. */
const HERS = /^ (?:\p{L}+ )?(?:names?|birthdays?|bdays?|house|place|phone|number|address|job|work|car|age|surgery|funeral|wedding|visa|flight|doctor|health|first|last|new|old|favou?rite)(?!\p{L})/iu;

export function whoseKin(question: string, people: readonly { name: string; group?: boolean }[]): string {
  if (!/s (?:\p{L}+)/iu.test(question)) return question;
  let firsts: Set<string> | undefined;
  return question.replace(THEIR_KIN, (all, who: string, kin: string, s: string, at: number) => {
    firsts ??= new Set(people.filter(({ group }) => !group).map(({ name }) => casefold(firstOf(name))));
    // "chris mom" and "james dad": the s is the name's own
    if (!firsts.has(casefold(who)) || firsts.has(casefold(`${who}s`))) return all;
    const after = question.slice(at + all.length);
    return `${who}'s ${kin}${s && (s.length > 1 || HERS.test(after)) ? "'s" : s}`;
  });
}
