// The last look at a line that is about to be told: it has the words of the question, and does it say anything to it? "Did you take your drops" doesn't
// tell what the drops are for, "my nephew paints houses" not what he's called, "I sold the canoe" not for how much, and an entry "contest" in my
// calendar not whom I went with. What is still to come is no answer to "since when". Such a line is only shown among the closest.
//
// In English and Russian. Phone-only.

import { words as stemsOf, type Entry, type Marks } from './ask.ts';
import { contentOf } from './closest.ts';
import { isFirstName } from './farewell.ts';
import { askedIn, A_SUM, isIn, lineOf } from './holds.ts';
import { clip, type LeadLife, type Reply } from './lead.ts';
import { ASKING, nearest, toldOf } from './nearest.ts';
import { A_PAST, writtenOf } from './newestword.ts';
import { dayAhead } from './whenahead.ts';
import { plainly } from './whowhat.ts';
import * as ru from './words.ts';

const word = (source: string, flags = 'iu') => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, flags);
const START = '^(?:(?:so|and|but|ok|hey|а|и|ну) )*';

/** "Since when", «с какого времени». */
const SINCE = word(String.raw`since when|how long (?:have|has|ago)|when did|с как(?:ого|их) (?:времени|числа|года|дня|месяца|пор)|как давно|давно ли`);
/** "What did she sell it for", "my rent now": a sum. */
const FOR_HOW_MUCH = [
  // … only with a word of selling or paying: "for" at the end alone may ask for a reason or an occasion
  /(?<!\p{L})what (?:\p{L}+ ){1,5}(?:sold|sell|sells|paid|pay|pays|bought|buy) (?:\p{L}+ ){0,5}for$|(?<!\p{L})how much (?:\p{L}+ ){1,5}(?:sold|sell|sells|paid|pay|pays|bought|buy|got|get) (?:\p{L}+ ){0,5}for(?!\p{L})/u,
  word(String.raw`за сколько|почем|(?:по|за) какую (?:цену|сумму)`),
  new RegExp(`${START}(?:(?:what|whats|what's|how much) (?:is |s )?)?(?:my|our|the) (?:\\p{L}+ )?(?:rent|salary|wages?|mortgage|tuition)(?: (?:now|these days|this year|again|currently|right now))*$`, 'u'),
  new RegExp(`${START}(?:(?:какая|какой|сколько) )?(?:у меня |у нас )?(?:сейчас |теперь )?(?:моя |мой |наша )?(?:аренда|квартплата|зарплата|оклад|ипотека)(?: (?:сейчас|теперь|у меня|моя))*$`, 'u'),
];
/** "What's his name", «как зовут». Not "the name of the street", which a line may have without a word for it. */
const ASKS_NAME = word(String.raw`what(?:'?s| is| was| are|s)? (?:(?:\p{L}|')+ ){0,4}(?:name|names|called)|(?:his|her|their|its) name|как (?:\p{L}+ ){0,3}(?:зовут|звали)|(?:зовут|звали) (?:\p{L}+ ){0,3}как|(?:имя|кличка)`);
const HAS_NAME = word(String.raw`named?|names|called|calls?|meet|this is|зовут|звали|назвал\p{L}*|имя|кличк\p{L}+|знакомься|познакомься|это`);
const A_NAME = /(?<=[\p{Ll}\d,;:«“"(-]\s?)\p{Lu}\p{Ll}+/gu;
/** "Why", "what are they for", «от чего». */
const ASKS_WHY = new RegExp(`${START}(?:why|how come|what for|почему|зачем|отчего|от чего|для чего|из за чего)(?!\\p{L})|${START}what(?:'?s| is| are|s)? .+ for$|(?<!\\p{L})(?:why|почему|зачем|от чего|для чего)$`, 'u');
const BECAUSE = word(String.raw`because|cause|cuz|coz|bc|since|due to|so that|for (?:my|his|her|the|your|ur)|allerg\p{L}+|потому|поэтому|из-за|из за|от|чтобы|чтоб|так как|аллерг\p{L}+`);
/** What or whom, and neither when, where nor how much. */
const ASKS_WHAT = new RegExp(`${START}(?:what(?! (?:time|day|date|year|month))|who|whom|which|with (?:who|whom|what)|что|чего|чем|с (?:чем|кем)|о (?:чем|ком)|кто|кого|кому|какой|какая|какое|какие)(?!\\p{L})`, 'u');
/** … but what somebody wrote or asked may well be a question. */
const ASKS_OF_ASKING = word(String.raw`ask(?:ed|ing|s)?|questions?|wr[io]te|writes|writing|written|sa(?:y|ys|id|ying)|sent|send|text(?:s|ed)?|messages?|letters?|words|tell|told|спр[ао]\p{L}+|вопрос\p{L}*|писа\p{L}+|напис\p{L}+|пиш\p{L}+|сказа\p{L}+|говор\p{L}+|сообщ\p{L}+|слов\p{L}*|письм\p{L}+|переписк\p{L}+|присла\p{L}+`);
const ASKS_WHEN = word('when|whens|what (?:day|time|date)|когда|какого числа|во сколько|did|was|were|has|have');
/** A message that asks, with or without its sign. */
const IS_ASKING = /\?[\s)\p{Extended_Pictographic}]*$|^(?:(?:hey|so|and|but|ok|mom|dad|babe|мам|пап|а|и|ну|слушай) )*(?:did|do|does|have|has|are|is|can|could|will|would|what|whats|when|where|who|why|how|что|где|когда|кто|кому|кого|как|сколько|почему|зачем|какой|какая|ты|вы)(?!\p{L})(?! (?:a|an|the|not) )/iu;
/** "The first time": the first one there is. */
const ASKS_FIRST = word(String.raw`first (?:time|ever)|впервые|(?:в )?перв(?:ый|ого) раз`);
const SAYS_FIRST = word(String.raw`first|1st|never (?:\p{L}+ )*before|впервые|перв\p{L}+|никогда (?:\p{L}+ )*(?:раньше|не)`);
/** "What am I doing on New Year's Day": what is ahead, and not what I did the last time. */
const DOING_THEN = word(String.raw`(?:am i|are we|i'm|im|we're) (?:doing|going|working|up to|eating|having|free|busy)|(?:my|our|any) plans?|что (?:я|мы) дела(?:ю|ем)|(?:что|куда) (?:у )?(?:меня|нас|я|мы)|какие планы|планы`);
/** … that day of other years. */
const WAS_THEN = word('did|was|were|had|been|happened|(?:с|на|по)?дела(?:л|ла|ли)|был\\p{L}*|usually|always|every|обычно|всегда|кажд\\p{L}+');

const partsOf = (entry: Entry): string[] => { const told = toldOf(entry); return told ? [told.words, told.mine].filter(Boolean) : [entry.text]; };
const nothingSo = (question: string, rest: Entry[]): Reply => ({ kind: 'unknown', why: ru.isCyrillic(question) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: rest.slice(0, 4), sure: true });

/** The answer as it is, or that nothing says so, with its line among the closest. */
export function enoughSaid(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply {
  if (reply.kind !== 'answer' && reply.kind !== 'unknown') return reply;
  const q = plainly(question);
  const { today } = life;
  // what I have on a day to come: what was written of it lately, and not that day of another year
  const then = DOING_THEN.test(q) && !WAS_THEN.test(q) && !A_PAST.test(q) ? dayAhead(q, today) : null;
  if (then && (reply.kind === 'unknown' ? !reply.rest.some(({ day }) => day === then) : !(reply.plan && reply.plan >= today) && !reply.lines.some(({ day }) => day >= today) && !/^(?:guess|app)$/u.test(reply.from))) {
    const plan = life.found.find((entry) => entry.day === then && entry.kind === 'calendar');
    const said = plan ? null : writtenOf(then, question, life, marks);
    if (said) return said;
    if (reply.kind === 'answer' && !plan && !/^(?:calendar|mine)$/u.test(reply.from)) return nothingSo(question, []);
  }
  if (reply.kind !== 'answer' || !/^(?:chats|post|diary|note|mine|calendar|data)$/u.test(reply.from)) return reply;
  // what is still to come hasn't begun
  if (SINCE.test(q) && reply.from === 'calendar' && life.found.some((entry) => entry.kind === 'calendar' && entry.day > today && reply.say.includes(clip(entry.text, 60)))) return nothingSo(question, nearest(question, life, marks, 4).map(({ entry }) => entry).filter(({ day }) => day <= today));
  const quoted = lineOf(reply, life) ?? (reply.plan ? life.found.find((entry) => entry.day === reply.plan && entry.kind === 'calendar' && reply.say.includes(entry.text.slice(0, 40))) : undefined);
  if (!quoted) return reply;
  const near = (): Entry[] => { const rest = nearest(question, life, marks, 6).map(({ entry }) => entry).filter((entry) => entry !== quoted); return quoted.day > today ? rest : [quoted, ...rest]; };
  if (SINCE.test(q) && quoted.day > today) return nothingSo(question, near());
  const parts = partsOf(quoted);
  const text = parts.join(' ');
  const said = `${text} ${reply.say.replace(/^[^“«:]*[“«:]/u, ' ')}`;
  if (FOR_HOW_MUCH.some((one) => one.test(q)) && !A_SUM.test(said.replace(/(?<!\p{L})(?:19|20)\d\d(?!\d)/gu, ' '))) return nothingSo(question, near());
  const has = (one: string) => q.includes(one.toLowerCase().slice(0, 4));
  // "baby otto is asleep": the word I asked with, and a name after it, however it's typed
  const called = (text.match(/\p{L}+(?= \p{L}{3,} (?:is|was|has|came|and|says)(?!\p{L}))/gu) ?? []).some((one) => one.length > 2 && has(one) && !/^(?:the|and|that|this|what|name)$/iu.test(one));
  const first = (text.match(/\p{L}{3,}/gu) ?? []).some((one) => isFirstName(one) && !has(one) && one.toLowerCase() !== life.me?.name?.split(' ')[0].toLowerCase());
  if (ASKS_NAME.test(q) && quoted.kind === 'chat' && !called && !first && !HAS_NAME.test(said) && !(text.match(A_NAME) ?? []).some((name) => !has(name))) return nothingSo(question, near());
  // a message that only asks, and got a question back or none: "how much salt" "for whom?"
  const quotes = [...reply.say.matchAll(/[“«]([^”»]+)[”»]/gu)].map(([, one]) => one.trim());
  const asks = (part: string) => IS_ASKING.test(part) || /^(?:u|you|ты|вы) \p{L}+/iu.test(part);
  if (quoted.kind === 'chat' && quotes.length && quotes.every(asks) && !BECAUSE.test(text) && !ASKS_OF_ASKING.test(q) && (ASKS_WHY.test(q) || quotes.length > 1 || ASKS_WHAT.test(q)) && !ASKS_WHEN.test(q)
    && !/^(?:The last message|Последнее сообщение)|последнее сообщение/u.test(reply.say) && askedIn(question, life, marks).things.some((thing) => !ASKING.has(thing.stem) && isIn(thing, text, stemsOf(text)))) return nothingSo(question, near());
  // an entry "contest" and "whom did I go to the contest with": nothing in it that I didn't ask with
  if (quoted.kind === 'calendar' && ASKS_WHAT.test(q) && quoted.day <= today) {
    const { things, others } = askedIn(question, life, marks);
    const more = contentOf(quoted.text).filter((stem) => !things.some((thing) => isIn(thing, stem, [stem])) && !stemsOf(q).includes(stem) && !others.some(({ said: name }) => stemsOf(name).includes(stem)));
    if (things.length && !more.length) return nothingSo(question, near());
  }
  // the first time isn't told by a later one
  if (ASKS_FIRST.test(q) && quoted.day.length === 10 && !SAYS_FIRST.test(text)) {
    const things = askedIn(question, life, marks).things.filter(({ stem }) => !ASKING.has(stem) && !/^(?:first|time|перв|раз|впервые)/u.test(stem));
    const older = things.length ? nearest(question, life, marks, 25).map(({ entry }) => entry).filter((entry) => entry.day < quoted.day && things.every((thing) => isIn(thing, entry.text, stemsOf(entry.text)))).sort((a, b) => (a.day < b.day ? -1 : 1)) : [];
    if (older.length) return nothingSo(question, [older[0], quoted, ...older.slice(1)]);
  }
  return reply;
}
