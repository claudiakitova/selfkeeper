// "When did I last lose my keys?": the newest line of mine that says I did it, and nobody else. "When did I lose my keys?" is told by
// the first such line, and then the last one belongs to it: "And again on May 2, 2026." Only a line that begins with me doing it counts
// ("Lost my keys again", "I lost my keys"), so "Leo lost his keys", "I want to sell the car" and "Nearly lost my keys" tell nothing.
//
// Phone only, so there is no Python twin.

import { words } from './ask.ts';
import { PAST } from './inshort.ts';
import { BEGINS, NOT_DONE } from './mydoing.ts';

/** Whom I last saw or wrote to and where I last went have answers of their own (answers.ts, known.ts): the chats and the trips know more
 * than a note. */
const ELSEWHERE = /^(?:see|saw|meet|met|talk\p{L}*|speak|spoke|write|wrote|text\p{L}*|call\p{L}*|messag\p{L}*|hear|heard|go|went|been|be|was|visit\p{L}*|travel\p{L}*|fly|flew|live\p{L}*|work\p{L}*|say|said|tell|told|have|had|do|did|feel|felt)$/iu;
/** ... but "the dentist" and "a doctor" are neither somebody I write to nor a trip. */
const GOING = new Map<string, string>(Object.entries({ go: '(?:went|was|been)', went: '(?:went|was|been)', was: '(?:went|was|been)', see: '(?:saw|went|was|been)', saw: '(?:saw|went|was|been)', visit: 'visited', visited: 'visited' }));
const A_PLACE = /^(?:(?:to|at) )?(?:the|an?) \p{Ll}/u;
const LAST = /^(?:(?:so|and|ok|okay) )*when (?:did i last (?<now>.+)|was the last time (?:that )?i (?<then>.+)|did i (?<end>.+?) (?:last|the last time)|(?<was>was) i last (?<there>.+))$/iu;
/** "When was I last sick?" */
const SICK = /^(?:sick|ill)$/iu;
/** "When did I last not sleep?", "When couldn't I sleep?" */
const NOT = /^(?:(?:so|and|ok|okay) )*when (?:did|could|couldn't|didn't) i (?:last )?(?<not>not (?:able to )?)?(?<verb>[a-z]+)(?<rest>.*)$/iu;
const PARTICIPLE = new Map<string, string>(Object.entries({
  eaten: 'ate', run: 'run', taken: 'took', gotten: 'got', forgotten: 'forgot', woken: 'woke', begun: 'began', broken: 'broke', driven: 'drove', worn: 'wore', grown: 'grew', drunk: 'drank', sung: 'sang', ridden: 'rode', chosen: 'chose', stolen: 'stole',
  frozen: 'froze', given: 'gave', thrown: 'threw', drawn: 'drew', swum: 'swam', shaken: 'shook', torn: 'tore', bitten: 'bit', hidden: 'hid', rung: 'rang', been: 'was', gone: 'went', seen: 'saw',
}));
const PLAIN = /^(?:(?:so|and|ok|okay) )*when did i (?<now>.+)$/iu;
/** «Когда я последний раз теряла ключи?»: asked with "was losing", written down as "lost". */
const LAST_RU = /^(?:(?:а|и|ну) )*когда (?:я )?(?:в )?последний раз (?:я )?(?<now>.+)$/iu;
const DONE_RU: [RegExp, string][] = [
  [/^(?:по)?терял[аи]?$/iu, 'потерял'], [/^(?:с)?ломал[аи]?$/iu, 'сломал'], [/^(?:покупал|купил)[аи]?$/iu, 'купил'], [/^прода(?:вал|л)[аи]?$/iu, 'продал'], [/^(?:за)?платил[аи]?$/iu, 'заплатил'],
  [/^(?:съ)?ел[аи]?$/iu, '(?:съ|по)?ел'], [/^забы(?:ва)?л[аи]?$/iu, 'забыл'], [/^(?:при)?готовил[аи]?$/iu, '(?:при)?готовил'], [/^(?:с)?делал[аи]?$/iu, 'сделал'], [/^(?:под|по)?стриг(?:ся|лась)$/iu, '(?:под|по)стриг(?:ся|лась)'],
  [/^(?:по)?менял[аи]?$/iu, 'поменял'], [/^(?:по)?чинил[аи]?$/iu, 'починил'], [/^(?:за)?болел[аи]?$/iu, '(?:за)?болел'], [/^плавал[аи]?$/iu, 'плавал'], [/^(?:про)?бе(?:г|ж)ал[аи]?$/iu, '(?:про|по|с)?бе(?:г|ж)ал'], [/^(?:по)?ссорил(?:ась|ся|ись)$/iu, 'поссорил(?:ась|ся|ись)'], [/^(?:по)?сажал[аи]?$|^посадил[аи]?$/iu, 'посадил'], [/^плакал[аи]?$/iu, 'плакал'],
];
const GOING_RU = /^(?:был|ходил|сходил|попал)[аи]?$/iu;
/** What a note says for verbs that don't take "-ed"; those of `PAST` besides. */
const IRREGULAR: Record<string, string> = {
  eat: 'ate', run: 'ran', take: 'took', get: 'got', buy: 'bought', make: 'made', forget: 'forgot', wake: 'woke', leave: 'left', begin: 'began', come: 'came', keep: 'kept', hold: 'held', hide: 'hid', lend: 'lent', bring: 'brought', bite: 'bit', bleed: 'bled',
  blow: 'blew', dig: 'dug', dream: 'dreamt?(?:ed)?', feed: 'fed', forgive: 'forgave', hang: 'hung', lead: 'led', light: 'lit', ring: 'rang', shake: 'shook', shoot: 'shot', stand: 'stood', sweep: 'swept', swear: 'swore', tear: 'tore', win: 'won', beat: 'beat', sit: 'sat', burn: 'burnt?(?:ed)?', learn: 'learnt?(?:ed)?',
};
/** "Leo and I ran 10k", "Me and Mom ate sushi", «Мы с Лео ели суши»: mine too. */
const WE = '(?:(?:\\p{L}+\\s+){1,3}(?:and|и)\\s+(?:i|я)\\s+|(?:me|i|я)\\s+(?:and|и)\\s+\\p{L}+\\s+|с\\s+\\p{L}+\\s+)?';
const AGAIN = '(?:(?:again|once more|once again|снова|опять)[\\s,:]+)*';
const ILL = new RegExp(`${BEGINS}${WE}${AGAIN}(?:(?:was|am|got|been|fell|feeling|home)\\s+)*(?:sick|ill)(?!\\p{L}| of| and tired)`, 'iu');
const SMALL = new Set('my the a an our some any myself again once more another time today yesterday just finally so i we to of for at in on with and мой моя мои мою свой свою свои я мы снова опять ещё еще раз сегодня вчера и в на'.split(' '));

type Line = { day: string; text: string };
export type Doing = { last: boolean; /** what a line of mine begins with when I did it */ did: RegExp; /** what I did it to */ what: string[]; /** I ask when I didn't: "When did I last not sleep?" */ not?: true; /** it may stand anywhere in the line */ whole?: true };

const past = (verb: string): string => {
  const low = verb.toLowerCase();
  const known = [PAST, IRREGULAR].find((table) => Object.hasOwn(table, low))?.[low];
  if (known) return known;
  if (Object.values(PAST).includes(low) || Object.values(IRREGULAR).includes(low) || /(?:[^e]ed|ied)$/u.test(low)) return low;
  if (/(?:cut|put|hurt|hit|read|let|set|shut)$/u.test(low)) return low;
  if (/e$/u.test(low)) return `${low}d`;
  if (/[^aeiou]y$/u.test(low)) return `${low.slice(0, -1)}ied`;
  return `${low}${/^[^aeiou]*[aeiou][^aeiouwxy]$/u.test(low) ? `${low.at(-1)}?` : ''}ed`;
};
const contents = (text: string): string[] => words(text.split(/[^\p{L}\p{N}'’-]+/u).filter((word) => word && !SMALL.has(word.toLowerCase())).join(' '));

const cleaned = (question: string) => question.trim().replace(/[\s?!.…]+$/u, '').replace(/’/gu, "'").replace(/\s+/gu, ' ');
/** The thing done, from "lose my keys", "went to the dentist", "eaten sushi". */
function doingIn(asked: string, last: boolean): Doing | null {
  const [said, ...rest] = /^break up(?: |$)/iu.test(asked) ? ['break up', ...asked.split(' ').slice(2)] : asked.split(' ');
  const verb = PARTICIPLE.get(said.toLowerCase()) ?? said;
  const going = last && A_PLACE.test(rest.join(' ')) ? GOING.get(verb.toLowerCase()) : undefined;
  if ((ELSEWHERE.test(verb) && !going) || !/^[a-z ]+$/iu.test(verb)) return null;
  // "Dentist, one filling" and "Mom took me to the dentist" say that I was there too
  const there = going && /^(?:(?:to|at) )?(?:the|an?) ([\p{L} ]+)$/u.exec(rest.join(' '))?.[1];
  if (there) return { last, whole: true, did: new RegExp(`${BEGINS}${WE}${AGAIN}${going}(?!\\p{L})|^[^\\p{L}]*(?:the )?${there}(?=\\s*(?:$|[,.:;!]))|(?<!\\p{L})(?:took|drove|brought|dragged|walked) (?:me|us)(?!\\p{L})`, 'iu'), what: contents(there) };
  return { last, did: new RegExp(`${BEGINS}${WE}${AGAIN}${going ?? past(verb)}(?!\\p{L})`, 'iu'), what: contents(rest.join(' ')) };
}
function doingRu(asked: string): Doing | null {
  // «не спала», «не могла уснуть»
  if (/^не (?:спал[аи]?|мог(?:ла|ли)? (?:уснуть|заснуть|спать))$/iu.test(asked)) return { last: true, not: true, did: new RegExp(`${BEGINS}${AGAIN}(?:не спал[аи]?|не мог(?:ла|ли)? (?:уснуть|заснуть|спать)|бессонн\\p{L}+)(?!\\p{L})`, 'iu'), what: [] };
  const [verb, ...rest] = asked.split(' ');
  // «была у врача», «ходила на рынок»; who it was and which town are told by the chats and the trips
  const did = GOING_RU.test(verb) && /^(?:у|к|ко|на|в|во) \p{Ll}/u.test(rest.join(' ')) ? '(?:был|ходил|сходил|попал)' : DONE_RU.find(([asks]) => asks.test(verb))?.[1];
  return did ? { last: true, did: new RegExp(`${BEGINS}${WE}${AGAIN}${did}[аи]?(?!\\p{L})`, 'iu'), what: contents(rest.join(' ')) } : null;
}

/** What of mine a question asks the day of, or null: "lose my keys", with whether it asks for the last time. */
export function doingAsked(question: string): Doing | null {
  const said = cleaned(question);
  const russian = LAST_RU.exec(said)?.groups?.now;
  if (russian) return doingRu(russian);
  const not = NOT.exec(said)?.groups;
  if (not && (not.not || /n't/iu.test(said))) {
    const verb = not.verb.toLowerCase();
    return { last: true, not: true, did: new RegExp(`${BEGINS}(?:(?:did|could|can|have|had|was|do)(?: not|n['’]?t)|cannot|barely|hardly|no|not|never)\\s+(?:\\p{L}+\\s+){0,2}?(?:${verb}|${past(verb)})(?!\\p{L})`, 'iu'), what: contents(not.rest) };
  }
  const last = LAST.exec(said)?.groups;
  if (last?.there && SICK.test(last.there)) return { last: true, did: ILL, what: [] };
  const asked = last?.now ?? last?.then ?? last?.end ?? (last?.there ? `was ${last.there}` : PLAIN.exec(said)?.groups?.now);
  if (!asked || (!last && /(?<!\p{L})(?:first|last|ever)(?!\p{L})/iu.test(asked))) return null;
  return doingIn(asked, !!last);
}

/** The time a question ends with: "this year", "in 2024", "last summer". */
const A_TIME = /(?:,? (?:in|during|since))? (?:(?:this|last|the last|the past) (?:year|month|summer|winter|spring|fall|autumn)|(?:in|during) (?:\p{L}+ )?(?:19|20)\d\d)$|,? (?:в|за) (?:(?:этом|прошлом|этот|прошлый) (?:году|год|месяце|месяц)|(?:19|20)\d\d(?: году?)?)$|,? (?:этим|прошлым) летом$/iu;
const HOW_MANY = /^(?:(?:so|and|ok|okay) )*how (?:many times|often) (?:did|have|do|was|am) i (?:ever |already )?(?<now>.+)$/iu;
const HOW_MANY_RU = /^(?:(?:а|и|ну) )*(?:сколько раз|как часто) (?:я )?(?:уже )?(?<now>.+)$/iu;
/** "How many times did I eat sushi?", «Сколько раз я была у врача в 2026 году?»: what is counted. */
export function timesAsked(question: string): Doing | null {
  const said = cleaned(question).replace(A_TIME, '');
  const russian = HOW_MANY_RU.exec(said)?.groups?.now;
  if (russian) return doingRu(russian);
  const now = HOW_MANY.exec(said)?.groups?.now;
  if (now && /^(?:be |been |get |gotten |got |was )?(?:sick|ill)$/iu.test(now)) return { last: true, did: ILL, what: [] };
  return now ? doingIn(now, true) : null;
}
const ABOUT_IT_RU = /^(?:(?:а|и|ну) )*(?:(?<who>с кем)|(?<where>где)|что|как\p{L}*|за сколько|сколько|почему)(?: \p{L}+)? я (?<now>.+)$/iu;
const ABOUT_IT = /^(?:(?:so|and|ok|okay) )*(?:(?<who>who|whom)|(?<where>where)|what|which|how|why)(?: \p{L}+)? did i (?<now>.+)$/iu;
/** "Where did I eat sushi?", "Who did I eat sushi with?": the thing done, and what its line should have in it. */
export function aboutDoing(question: string): (Doing & { has: RegExp | null }) | null {
  const russian = ABOUT_IT_RU.exec(cleaned(question).replace(A_TIME, ''))?.groups;
  const did = russian && !/последн|перв/iu.test(russian.now) ? doingRu(russian.now) : null;
  if (russian && did) return { ...did, has: russian.who ? /(?<!\p{L})со?(?!\p{L})/iu : russian.where ? /(?<!\p{L})(?:в|на|у|возле)(?!\p{L})/iu : null };
  const asked = ABOUT_IT.exec(cleaned(question).replace(A_TIME, ''))?.groups;
  const doing = asked && !/(?<!\p{L})(?:first|last)(?!\p{L})/iu.test(asked.now) ? doingIn(asked.now, true) : null;
  return doing && { ...doing, has: asked?.who ? /(?<!\p{L})with(?!\p{L})/iu : asked?.where ? /(?<!\p{L})(?:at|in|on|near|by)(?!\p{L})/iu : null };
}
const STILL = /^(?:(?:so|and) )*(?:am|do|are|have) (?:i|we) still (?:(?:have|own|got) )?(?<en>.+)$|^(?:а |и )?(?:(?:я |мы )?(?:(?:вс[её] )?ещ[её]|до сих пор) (?:я |мы )?(?<ru>\p{L}+ .+)|у (?:меня|нас) (?:(?:вс[её] )?ещ[её]|до сих пор) есть (?<has>.+))$/iu;
/** "Am I still learning Portuguese?": the newest line with all of it, since "Stopped learning Portuguese" came after "Started". */
export function stillLine<L extends Line>(question: string, lines: L[], today: string): L | null {
  const asked = STILL.exec(cleaned(question))?.groups;
  // «учу португальский» and «бросила учить португальский»: by what it is
  const what = asked ? contents(asked.en ?? asked.has ?? asked.ru.split(' ').slice(1).join(' ')) : [];
  if (!what.length) return null;
  return lines.reduce<L | null>((best, line) => (line.day.length === 10 && line.day <= today && (!best || line.day > best.day) && what.every((stem) => words(line.text).includes(stem)) ? line : best), null);
}
const HAVE = /^(?:(?:so|and) )*do (?:i|we) (?:have|own) (?:(?:a|an|the|my|our|any) )?(?<now>.+)$|^(?:а |и )?у (?:меня|нас) есть (?<ru>.+)$/iu;
/** "Do I have a cat?", "Do I still have the cello?" */
export const asksHave = (question: string): boolean => HAVE.test(cleaned(question)) || STILL.test(cleaned(question));
const ENDED = /(?<!\p{L})(?:sold|gave (?:up|away|back|it)|given (?:up|away|back)|returned|lost|broke|threw|cancel\p{L}*|ended|quit|stopped|left)(?!\p{L})|(?<!\p{L})(?:продал|отдал|вернул|потерял|сломал|выбросил|бросил|отказал|ушл|уш[её]л|отменил)\p{L}*/iu;
/** "Do I have a cello?" after "Bought a cello" and "Sold the cello": the line that ended it, when nothing newer is about it. */
export function endedLine<L extends Line>(question: string, lines: L[], today: string): L | null {
  const asked = HAVE.exec(cleaned(question))?.groups;
  const newest = asked ? stillLine(asked.ru ? `у меня ещё есть ${asked.ru}` : `am I still ${asked.now}`, lines, today) : null;
  return newest && ENDED.test(newest.text) && !undone(newest.text) ? newest : null;
}
const FIRST_OF = /^when (?:was|were) (?:the|my|our) (first \p{L}+(?: \p{L}+)?)$|^когда (?:был[аои]?|появил\p{L}+) (?:мо\p{L}+ |наш(?![её]?л)\p{L}+ )?(перв\p{L}+ \p{L}+)$/iu;
/** "When were the first tomatoes?": the line that has just these words, "First tomatoes", and not the day they were planted.
 * `may`: whether a line may be told, asked of the few that have the words (a long life has thousands of lines). */
export function firstOfAll<L extends Line>(question: string, lines: L[], may: (line: L) => boolean): L | null {
  const words_ = FIRST_OF.exec(cleaned(question))?.slice(1).find(Boolean);
  if (!words_) return null;
  const has = new RegExp(`(?<!\\p{L})${words_}(?!\\p{L})`, 'iu');
  return lines.filter(({ day, text }) => day.length === 10 && has.test(text) && !undone(text)).filter(may).sort((a, b) => (a.day < b.day ? -1 : 1))[0] ?? null;
}
const EVER = /^(?:(?:so|and) )*(?:did|have) i ever (?<en>.+)$|^(?:а |и )?(?:я )?когда-(?:нибудь|либо) (?:я )?(?<ru>.+)$/iu;
/** "Have I ever broken my arm?", «Я когда-нибудь ломала руку?» */
export function everAsked(question: string): Doing | null {
  const asked = EVER.exec(cleaned(question))?.groups;
  return asked ? (asked.ru ? doingRu(asked.ru) : doingIn(asked.en, true)) : null;
}
const YES_NO = /^(?:(?:so|and|ok|okay) )*(?:did|have) i (?:ever |already )?(?<now>.+)$/iu;
/** "Did I run this year?" */
export function didAsked(question: string): Doing | null {
  const now = YES_NO.exec(cleaned(question).replace(A_TIME, ''))?.groups?.now;
  return now ? doingIn(now, true) : null;
}
/** Whether a line says that it wasn't done: "Didn't eat sushi, sold out". */
export const undone = (text: string): boolean => NOT_DONE.test(text.split(/(?<=[.!?…:])\s/u)[0]);

/** The lines of mine that say I did it, the newest first. `only`: nothing else is in them, so it is the same thing once more ("Bought the
 * car a new battery" isn't the day I bought the car again). */
export function doneLines<L extends Line>(asked: Doing, lines: L[], today: string, only = false): L[] {
  const extra = only ? new Set(asked.what) : null;
  return lines
    .filter(({ day, text }) => {
      if (day.length !== 10 || day > today) return false;
      return text.split(/(?<=[.!?…:])\s+/u).some((part) => {
        const found = asked.did.exec(part);
        if (!found || (!asked.not && NOT_DONE.test(part))) return false;
        const has = contents(asked.whole ? part : part.slice(found[0].length));
        return asked.what.every((stem) => has.includes(stem)) && (!extra || has.every((stem) => extra.has(stem)));
      });
    })
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
}
