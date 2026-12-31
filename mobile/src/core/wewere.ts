// Whether a line of mine says that we were together that day: "Lunch with Anna at the harbor", "Saw Anna", «Была у Ани». For "When did I
// last see Anna?": my chats never saw us meet, but a line of mine may have. A call, a dream of her and a fight on the phone are no meeting.
//
// Phone only, so there is no Python twin.

import { placeAsked, quote, sameName, tellable, tidy } from './again.ts';
import { careHidden, monthNumber, timesIn, words, type Entry, type Marks } from './ask.ts';
import { when } from './dates.ts';
import { kinOf } from './kin.ts';
import { kindsOf } from './kinds.ts';
import type { LeadLife, Reply } from './lead.ts';
import { undone } from './oncemore.ts';
import { dayAsked } from './theday.ts';
import * as ru from './words.ts';

const TOGETHER = '(?:lunch|dinner|breakfast|brunch|coffee|tea|drinks?|beers?|wine|walk\\p{L}*|cinema|movies?|theat(?:er|re)|picnic|hik\\p{L}+|trip|part(?:y|ies)|concert|museum|gym|ran|run|skat\\p{L}+|ski\\p{L}*|sw[aiu]m\\p{L}*|ate|cooked|went|met|was|spent|evening|afternoon|weekend|day|beach|christmas|birthday|easter|thanksgiving|shopping|danc\\p{L}+)';
const TOGETHER_RU = '(?:обед\\p{L}*|пообед\\p{L}*|ужин\\p{L}*|поужин\\p{L}*|завтрак\\p{L}*|кофе|чай|гуля\\p{L}*|погуля\\p{L}*|прогулк\\p{L}*|кино|театр\\p{L}*|концерт\\p{L}*|встре[тч]\\p{L}*|видел(?:ись|ась|ся)|ездил\\p{L}*|ходил\\p{L}*|был[аи]?|катал\\p{L}*|вечер\\p{L}*|день|выходные|ел[аи]?|праздновал\\p{L}*)';
const APART = /(?<!\p{L})(?:call\p{L}*|phone\p{L}*|zoom\p{L}*|video|text(?:ed|ing)|messag\p{L}+|chat\p{L}*|email\p{L}*|dream\p{L}*|dreamt|funeral|grave|tomorrow|next|will|going to|звон\p{L}*|созвон\p{L}*|переписыв\p{L}*|приснил\p{L}*|снил\p{L}*|похорон\p{L}*|завтра|буд\p{L}+)(?!\p{L})/iu;

/** sameName for one person, asked of every word with a capital letter in my lines: once for each. */
let theirs: { name: string; words: Map<string, boolean> } = { name: '', words: new Map() };
function isTheirs(name: string, word: string): boolean {
  if (theirs.name !== name || theirs.words.size > 20000) theirs = { name, words: new Map() };
  let is = theirs.words.get(word);
  if (is === undefined) theirs.words.set(word, (is = sameName(name, word)));
  return is;
}
/** Whether this line has us together. `name` is as my chats have it. */
export function wereTogether(text: string, name: string): boolean {
  const kin = kinOf(name.split(' ')[0]);
  return text.split(/(?<=[.!?…;])\s+/u).some((part) => {
    // «была у мамы», "tea with mom": family is written small too
    const called = [...new Set([...part.matchAll(/(?<!\p{L})\p{L}[\p{L}-]+/gu)].map(([word]) => word).filter((word) => (/^\p{Lu}/u.test(word) && isTheirs(name, word)) || (kin !== null && kinOf(word) === kin)))];
    if (!called.length || APART.test(part) || undone(part)) return false;
    const them = `(?:${called.map((word) => word.replace(/[^\p{L}-]/gu, '')).join('|')})`;
    // "Krakow with Grandpa", «Краков с дедушкой»: a town, and who was there with me
    const there = new RegExp(`^\\W*(\\p{Lu}[\\p{L}'’-]+(?: \\p{Lu}[\\p{L}'’-]+)?) (?:with (?:my )?|со? )${them}(?:\\W*$|:)`, 'u').exec(part)?.[1];
    if (there && placeAsked(there).known.length > 0) return true;
    return new RegExp([
      `(?<!\\p{L})${TOGETHER}(?!\\p{L})[^.!?]{0,40}(?<!\\p{L})with (?:my )?(?:\\p{L}+(?:, (?:and )?| and )){0,3}${them}(?!['’\\p{L}])`, `^\\W*(?:(?:i|we|finally|just|today|yesterday) )*(?:met|saw|visited|hugged)(?: up with)? (?:my )?${them}(?!['’\\p{L}])`,
      `(?<!\\p{L})at ${them}['’]s(?!\\p{L})`, `^\\W*${them} (?:\\p{L}+ )?(?:came|visited|(?:stopped|dropped) (?:by|in|over|round)|stayed)(?!\\p{L})`, `^\\W*${them} (?:\\p{L}+ )?(?:flew|drove|rode|travell?ed|took (?:a|the) \\p{L}+) (?:\\p{L}+ ){0,4}to (?:see|visit|stay with|meet) (?:me|us)(?!\\p{L})`,
      `(?<!\\p{L})(?:went|flew|drove|came|day|days|weekend|trip) [^.!?]{0,40}(?<!\\p{L})to (?:see|visit) (?:my )?${them}(?!['’\\p{L}])`, `^\\W*(?:${them} and (?:i|me)|(?:i|me) and ${them}) (?!broke|split|fought|argued)\\p{L}`,
      `(?<!\\p{L})${TOGETHER_RU}(?!\\p{L})[^.!?]{0,40}(?<!\\p{L})со? ${them}(?!\\p{L})`, `^\\W*(?:(?:я|мы|наконец|сегодня|вчера) )*(?:(?:у|по)?видел[аи]?|навестил[аи]?|встретил[аи]?|обнял[аи]?) ${them}(?!\\p{L})`, `(?<!\\p{L})(?:был[аи]?|в гостях|вечер|ночевал[аи]?) у ${them}(?!\\p{L})`,
      `^\\W*${them} (?:прилетал|прилетел|приезжал|приходил|заходил|заезжал|приехал|пришл|приш[её]л|был|гостил)\\p{L}*`, `^\\W*мы с ${them} (?!расстал|поссорил|разошл)\\p{L}`,
    ].join('|'), 'iu').test(part);
  });
}

const LINES = new WeakMap<Entry[], { name: string; kinds: ReadonlySet<string>; lines: Entry[] }>();
/** The lines of these kinds that have me together with somebody, in their order: a question asks it in each of its wordings, of the same one. */
export function linesTogether(found: Entry[], name: string, kinds: ReadonlySet<string>): Entry[] {
  const had = LINES.get(found);
  if (had && had.name === name && had.kinds === kinds) return had.lines;
  const lines = found.filter((entry) => kinds.has(entry.kind) && wereTogether(entry.text, name));
  LINES.set(found, { name, kinds, lines });
  return lines;
}

const WITH = /^(?:(?:what (?:did|have) (?:i|we) (?:ever )?(?:do|done)|where (?:did|have) (?:i|we) (?:ever )?(?:go|gone|been|travel(?:l?ed)?)|where (?:was i|were we)|(?:the )?(?:things|places) (?:i|we) (?:did|went(?: to)?|have done))(?: together)? with (?:my )?(?<who>.+?)|(?:what|where) (?:did|have) (?:me and (?<who2>.+?)|(?<who3>.+?) and (?:i|me)) (?:do|done|go|gone|been)(?: together)?)(?: (?:together|lately|recently|last|before))*$/u;
const WITH_RU = /^(?:(?:что|куда|где) (?:мы|я) (?:(?:раньше|вместе|когда нибудь) )*(?:делал[аи]?|ездил[аи]?|ходил[аи]?|был[аи]?|летал[аи]?) (?:вместе )?(?:с|со) (?<who>.+?)|(?:что|куда|где) мы (?:с|со) (?<who2>.+?) (?:делали|ездили|ходили|были|летали))(?: (?:вместе|в последний раз|последний раз))*$/u;
const OWN = kindsOf(['my note', 'my line', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'calendar']);

/** "What did I do with Grandpa?", "Where was I with Leo?", «Куда мы ездили с дедушкой?»: my own lines that have us together, the newest
 * first. What we wrote to each other is no answer to that. */
export function aboutTogether(question: string, life: LeadLife, marks: Marks, person: () => string | null): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const said = (russian ? WITH_RU : WITH).exec(q)?.groups;
  if (!said || !(said.who ?? said.who2 ?? said.who3)) return null;
  if (dayAsked(question, life.today)) return null; // somebody on one day is told by that day (theday.ts)
  const who = person();
  if (!who) return null;
  // "with Leo this year", «с дедом в Кракове»: what stands after the name is a time or a place, and only its lines count
  const kin = kinOf(who.split(' ')[0]);
  const rest = (said.who ?? said.who2 ?? said.who3).split(' ').filter((word) => !sameName(who, word) && !(kin !== null && kinOf(word) === kin)).join(' ');
  const { times, vague } = timesIn(q, life.today);
  const its = rest && !times.length ? words(rest) : [];
  if (vague || (rest && !times.length && !placeAsked(rest).known.length)) return null;
  const where = /^(?:where|где|куда)(?!\p{L})/u.test(q);
  const asked = (entry: Entry) => {
    const month = monthNumber(entry.day);
    if (times.length && !times.some(([, from, until]) => month >= from && month <= until)) return false;
    return (!its.length || its.every((stem) => words(entry.text).includes(stem)) || placeAsked(entry.text).known.some((place) => placeAsked(rest).known.includes(place))) && (!where || placeAsked(entry.text).known.length > 0);
  };
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const days = new Set<string>();
  const lines = linesTogether(life.found, who, OWN).filter((entry) => entry.day.length === 10 && entry.day <= life.today && asked(entry) && !hide?.(entry) && tellable(life, entry.text))
    .sort((a, b) => (a.day < b.day ? 1 : -1)).filter(({ day }) => !days.has(day) && days.add(day));
  if (!lines.length) return null;
  const some = lines.slice(0, 3);
  const say = russian
    ? `Из моих записей, где мы вместе: ${some.map((entry) => `${ru.date(when(entry.day))}, ${quote(entry.text, true).replace(/\.$/u, '')}`).join('; ')}.`
    : `From my own lines about the two of us: ${some.map((entry) => `${when(entry.day)}, ${quote(entry.text, false).replace(/\.(?=”$)/u, '')}`).join('; ')}.`;
  return { kind: 'answer', say, from: 'mine', lines: lines.slice(3, 6), rest: lines.slice(6), sure: true, person: who };
}
