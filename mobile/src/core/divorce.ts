// "When did I get divorced?", "how long since my divorce", «когда я развелась»: told by the first line in which I say it, and never by
// what somebody else wrote about theirs, nor by a line that only has the word in it. When I never said it, nothing here says so. The
// years since are not counted: the day is enough.
//
// In English and Russian. Phone-only.

import { tidy } from './again.ts';
import { careHidden, type Marks } from './ask.ts';
import { OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { mineIn } from './whose.ts';
import { isCyrillic } from './words.ts';

const ASKED = /^(?:so |and )?(?:(?:when|what (?:day|year)|which year|in what year)(?: exactly)? (?:did (?:i|we) (?:get )?divorced?|(?:was|did) (?:i|we) (?:get )?divorced|(?:was|is) (?:my|our|the) divorce(?: final(?:ized)?)?)|how (?:long|many (?:years|months|weeks|days))(?: (?:has it been|is it|it's been|it has been))? (?:since (?:(?:my|our|the) divorce|(?:i|we) (?:got |were )?divorced)|ago (?:did (?:i|we) (?:get )?divorced?|was (?:my|our|the) divorce)|have (?:i|we) been divorced))$/u;
const ASKED_RU = /^(?:а |и )?(?:когда|в каком году|как давно|давно ли|сколько(?: (?:лет|месяцев|дней|времени))?)(?: (?:уже|назад|прошло))* (?:(?:с|со дня|после|с момента) (?:моего |нашего )?развода|(?:с тех пор,? как )?(?:я |мы )?(?:развелась|развелся|развелись|в разводе)|(?:был )?(?:мой |наш )?развод|нас развели)$/u;
const SAID = /(?<![\p{L}'’])(?:i|we)(?:['’](?:m|re)|\s+(?:am|are|were|was|got))?\s+(?:(?:officially|finally|now|just|legally|got|are|am|been)\s+)*divorced(?!\p{L})|divorce\s+(?:is|was|went|got|became|came)\s+(?:finally\s+|officially\s+)?(?:final|finalized|through|official|done|granted)|signed\s+the\s+divorce/iu;
const SAID_RU = /(?<!\p{L})(?:нас\s+(?:сегодня\s+|вчера\s+|официально\s+|наконец\s+)*развели|(?:вс[её],?\s+)?развели(?=[.,!…]|$)|(?:я|мы)\s+(?:сегодня\s+|вчера\s+|официально\s+|наконец\s+|уже\s+)*развел(?:ась|ся|ись)|развод\s+(?:оформлен|оформили|состоялся|получен)|получила?\s+(?:свидетельство\s+о\s+)?развод)(?!\p{L})(?!\s+(?:на|как)(?!\p{L}))/iu;
const NOT_SAID = /(?<!\p{L})(?:if|when|before|until|unless|almost|not|never|dream\p{L}*|если|когда|чуть|почти|не|никогда|приснил\p{L}*|пока)(?!\p{L})/iu;

export function aboutDivorce(question: string, life: LeadLife, marks: Marks): Reply | null {
  const russian = isCyrillic(question);
  if (!(russian ? ASKED_RU : ASKED).test(tidy(question))) return null;
  const hide = careHidden(marks, question, life.today);
  const says = (text: string) => text.split(/(?<=[.!?…])\s+|\n+/u).some((one) => (SAID.test(one) || SAID_RU.test(one)) && !NOT_SAID.test(one));
  const lines = life.found.filter((entry) => entry.day.length === 10 && entry.day <= life.today && (entry.kind === 'chat' ? says(mineIn(entry.text) ?? '') : OWN.has(entry.kind) && says(entry.text)) && !hide?.(entry)).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  if (!lines.length) return { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true };
  const [first, ...rest] = lines;
  return { kind: 'answer', say: phrase(first, russian), from: first.kind === 'chat' ? 'chats' : 'mine', lines: rest.slice(0, 2), rest: rest.slice(2), sure: true };
}
