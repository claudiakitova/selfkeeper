// What I thought of something: "how was Lisbon", "did I like the play", "what do I think of open offices", «как мне последняя книга Агаты Кристи».
// Any line with the thing in it is not the answer: it is the one where I say how it was, in my own words, beside the thing itself. What
// others thought of it, and what I only hoped for, is left out. Where I never said how it was, nothing is told here.
//
// In English and Russian. Phone-only.

import { words as stemsOf, type Entry, type Marks } from './ask.ts';
import { alike, asWords, isNamed, linesOfThings, thingsIn, whomIn, type Thing } from './closest.ts';
import type { FromLines } from './families.ts';
import { fromOf, OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { ASKING, headOf, timeAskedOf, toldOf } from './nearest.ts';
import { namesThem } from './relatives.ts';
import { plainly } from './whowhat.ts';
import * as ru from './words.ts';

const LEAD = '^(?:(?:so|and|but|ok|okay|well|а|и|ну|так|но) )*';
/** Each with what is asked about in the first brackets. */
const ASKED: RegExp[] = [
  new RegExp(`${LEAD}how (?:was|were) (?!i(?!\\p{L}))(.+)$`, 'u'),
  new RegExp(`${LEAD}how (?:did|do) i (?:like|enjoy|find) (.+)$`, 'u'),
  new RegExp(`${LEAD}(?:did|do|have) i (?:really |even |ever |actually )*(?:liked?|loved?|enjoy(?:ed)?|hated?) (.+)$`, 'u'),
  new RegExp(`${LEAD}what (?:did|do) i (?:really |actually )?think (?:of|about) (.+)$`, 'u'),
  new RegExp(`${LEAD}what(?:'?s| is| was| were) my (?:opinion|impression|verdict|take|review|thoughts)s? (?:of|on|about) (.+)$`, 'u'),
  new RegExp(`${LEAD}was (.+?) (?:any |even |really )?(?:good|worth it|fun|nice|bad|boring|scary)$`, 'u'),
  // «как мне доехать» asks how it is done
  new RegExp(`${LEAD}как (?:мне|нам) (?!\\p{L}+(?:ть|ти|ться|чь)(?!\\p{L}))(?:(?:показал\\p{L}+|понравил\\p{L}+|заш[её]?л\\p{L}?) )?(.+)$`, 'u'),
  new RegExp(`${LEAD}как (?:был[аои]?|прош[её]?л[аои]?|съездил[аи]?|сходил[аи]?|слетал[аи]?|показал[аои]?с[ья]|понравил[аои]?с[ья])(?: (?:мне|нам|мы|я))? (.+)$`, 'u'),
  new RegExp(`${LEAD}(?:(?:мне|нам) )?(?:не )?(?:понравил[аои]?с[ья]|нравится|нравятся|заш[её]?л[аои]?)(?: ли)?(?: (?:мне|нам))? (.+)$`, 'u'),
  new RegExp(`${LEAD}что (?:я )?(?:думаю|думала?) (?:я )?(?:о|об|обо|про|насч[её]т) (.+)$`, 'u'),
  new RegExp(`${LEAD}(?:какое|какие) (?:у меня |мо[её] |мои )?(?:мнение|впечатлени[ея])(?: у меня)? (?:о|об|обо|про|от) (.+)$`, 'u'),
];
/** A stretch of time, or me: other rules tell how a week went or how I slept. */
const OF_DAYS = /^(?:my |the |our |this |last |мой |моя |мои |наш |эт\p{L}+ |прошл\p{L}+ )*(?:days?|weeks?|weekends?|months?|years?|nights?|sleep|mood|mornings?|evenings?|life|health|summer|winter|spring|autumn|fall|дела|день|дни|недел\p{L}+|выходные|месяц|год|ночь|сон|настроение|утро|вечер|жизнь|здоровье|лето|зима|весна|осень)(?!\p{L})|(?<!\p{L})(?:did(?:n't)? i (?:do|feel)|supposed|called|зовут|звали|называ\p{L}+)(?!\p{L})/u;

/** "How was the trip" may be told by what happened there, and "did I like it" only by a word of mine that says so. */
const ONLY_HOW = /^(?:(?:so|and|but|ok|okay|well|а|и|ну|так|но) )*(?:how (?:was|were)|как (?:был|прош|съездил|сходил|слетал))/u;
/** What a question asks my opinion of, or null: "the play" of "did I like the play". */
export function opinionOf(question: string): string | null {
  const q = plainly(question);
  for (const one of ASKED) { const its = one.exec(q)?.[1]; if (its) return OF_DAYS.test(its) || its.split(' ').length > 9 ? null : its; }
  return null;
}

/** Says how something was: loud words count anywhere near it, quiet ones only right beside it. */
const LOUD = /(?<!\p{L})(?:(?:love|adore)[ds]?(?! (?:you|u|ya)(?!\p{L}))|liked|enjoyed|prefer(?:red)?|hate[ds]?|disappoint\p{L}*|beautiful\p{L}*|amaz\p{L}+|awesome|awful\p{L}*|terribl\p{L}|terrific|horribl\p{L}|horrid|great|gorgeous|boring|bored|dull|ugly|delicious|suck(?:s|ed)|fun|perfect\p{L}*|wonderful\p{L}*|magical|magnificent|stunning|brilliant|fantastic|excellent|incredible|exhaust\p{L}+|disgust\p{L}*|walked out|fell asleep|(?:not )?worth (?:it|every)|meh|so-so|overrated|underrated|abomination|atrocious|nightmare|masterpiece|trash|garbage|rubbish|dreadful|cozy|charming|lovely|unforgettable|понрав(?:ил|л)\p{L}+|нрав(?:ится|ятся|ил\p{L}+)|предпоч\p{L}+|(?:по)?любл\p{L}+(?! тебя)|люби(?:м\p{L}*|ла?|ли)|влюби\p{L}+|обожа\p{L}+|ненави\p{L}+|прекрасн\p{L}*|красив\p{L}*|красот\p{L}+|ужас\p{L}*|отличн\p{L}*|классн\p{L}*|крут\p{L}{1,3}|скучн\p{L}*|скук\p{L}|нудн\p{L}*|разочаров\p{L}*|вкусн\p{L}*|невкусн\p{L}*|чудесн\p{L}*|волшебн\p{L}*|вос(?:торг|хи)\p{L}*|кошмар\p{L}*|здорово|шикарн\p{L}*|великолепн\p{L}*|потряса\p{L}+|офиг\p{L}+|оху\p{L}+|пиздат\p{L}*|заеб[аи]\p{L}+|кайф\p{L}*|фигн\p{L}+|хуйн\p{L}+|говн\p{L}+|дерьм\p{L}+|отврат\p{L}*|мерзк\p{L}*|уютн\p{L}*|на (?:двоечку|троечку|четв[её]рочку|пят[её]рочку|отлично)|так себе|не заш(?:[её]л|л[аои])|заш(?:[её]л|л[аои]) на ура|бесит|шедевр\p{L}*|идеальн\p{L}*|незабыва\p{L}+|пошл(?:ость|ятин|ый|ая|ой|ое|ым)\p{L}*|не досмотрел\p{L}*|полфильма|уснул\p{L}? на|душевн\p{L}*|впечатл\p{L}+)(?!\p{L})/iu;
const QUIET = /(?<!\p{L})(?:good|nice|cool|bad|okay|ok|fine|pretty|cute|interesting|weird|strange|dirty|clean|tasty|sweet|scary|funny|sad|expensive|crowded|noisy|quiet|hard|easy|stupid|silly|хорош\p{L}*|плох\p{L}*|норм(?:ально|альн\p{L}+)?|интересн\p{L}*|мил(?:о|ый|ая|ое|ые)|странн\p{L}*|грязн\p{L}*|чист\p{L}{1,2}|прикольн\p{L}*|забавн\p{L}*|смешн\p{L}*|страшн\p{L}*|грустн\p{L}*|дорого|тяжел\p{L}*|тяжко|легко|глуп\p{L}*|тупо\p{L}*|супер|топ|приятн\p{L}*)(?!\p{L})/iu;
/** "The best guide I know" says it of the guide: the thing comes right after it, or is it. */
const MOST = /(?<!\p{L})(?:favou?rite|best|worst|лучш(?:ий|ая|ее|ие|его|ей|их)|худш\p{L}+)(?!\p{L})/iu;
const IS_THE_BEST = /^(?:is|was|are|were|это|был\p{L}?|–|-)? ?(?:still |by far )?(?:the |my |our |сам\p{L}+ |мо\p{L} )?(?:favou?rite|best|worst|лучш\p{L}+|худш\p{L}+|любим\p{L}+)(?!\p{L})/iu;
export const A_VERDICT = new RegExp(`${LOUD.source}|${QUIET.source}|${MOST.source}`, 'iu');
/** Somebody else liked it: "Mom loved it", «маме понравилось». */
const OTHERS_DID = /(?<!\p{L})(?:he|she|they|you|u|mom|mum|mama|dad|papa|everyone|everybody|nobody|people|kids?|husband|wife|boyfriend|girlfriend|\p{Lu}\p{Ll}+) (?:(?:really|also|all|just|always|totally|did ?n[o']?t|does ?n[o']?t|do ?n[o']?t|never) )*(?:lik|lov|hat|enjoy|ador)\p{L}*|(?<!\p{L})(?:тебе|вам|ему|ей|им|всем|маме|папе|мужу|жене|детям|ребенку|людям|кому-то) (?:(?:очень|тоже|совсем|так|вс[её]|не) )*(?:понрав|нрав|заш)\p{L}*|(?<!\p{L})(?:понравил|нрав)\p{L}+ (?:ему|ей|им|маме|папе|мужу|тебе|вам)(?!\p{L})/u;
/** Nothing yet: "I hope it's fun", «точно понравится». */
const HOPED = /(?<!\p{L})(?:want(?:ed)? to|wanna|hop(?:e|ed|ing)|gonna|going to|plan(?:ning)? to|will be|would be|if (?:i|we|it)|хочу|хочется|хотел\p{L}*|наде(?:юсь|емся|ялась)|собира\p{L}+|будет|если)(?!\p{L})/iu;
/** Mine in so many words. */
const I_DID = /(?<!\p{L})(?:i (?:(?:really|just|so|absolutely|did ?n[o']?t|do ?n[o']?t) )*(?:lov|lik|hat|enjoy|ador)\p{L}*|(?:мне|нам) (?:(?:очень|не|так|вс[её]|совсем|сильно) )*(?:понрав|нрав|зашл?)\p{L}*|(?:понравил|зашл)\p{L}+ (?:мне|нам))(?!\p{L})/iu;
/** A word that only says what kind of thing it is: "the Christie book" is found by Christie. */
const A_KIND = /^(?:book|novel|film|movi|show|serie?|episod|restaurant|cafe|hotel|trip|visit|concert|exhibit|game|cit[iy]|town|countr|food|dinner|song|album|play|place|книг|книж|роман|фильм|кин|сериал|сери|ресторан|каф|отел|гостиниц|поездк|концерт|выставк|спектакл|игр|город|стран|песн|альбом|еда|ужин|мест|last|latest|new|first|последн|новый|нов|перв)/u;
const OF_LATE = /(?<!\p{L})(?:last|latest|new|now|these days|последн\p{L}+|нов\p{L}{2,3}|сейчас|теперь)(?!\p{L})/u;
/** How far apart the thing and what is said of it may stand, in words: loud ones, quiet ones and the thing after "the best". */
const [FAR, BY, NEXT] = [12, 5, 4];

/** "Boooring", «ужааас»: said long. */
const shorter = (text: string): string => text.replace(/(\p{L})\1{2,}/gu, '$1');

/** "how was the play", typed without its sign. */
const HOW_IS_IT = /(?<!\p{L})(?:how (?:was|were|is|did)|did (?:you|u) (?:like|enjoy)|what did (?:you|u) think|ну как|как (?:тебе|вам|прош|съездил|сходил|был)|понравил\p{L}+)(?!\p{L})/iu;

type Told = { entry: Entry; worth: number };
/** How plainly a text of mine says how the thing was: 0 when it doesn't. */
function verdictIn(text: string, isIt: (word: string) => boolean, asked: boolean): number {
  const parts = text.split(/(?<=[.!?…)])\s+|\n+/u).filter((part) => /\p{L}/u.test(part));
  const has = parts.map((part) => part.split(/\s+/u).some(isIt));
  // "How was the play?" and my "boring": the thing stands in what they asked
  if (asked && !has.some(Boolean)) { const first = parts[0] ?? ''; return OTHERS_DID.test(first) ? 0 : LOUD.test(first) ? 2.6 : QUIET.test(first) ? 2.1 : 0; }
  let best = 0;
  parts.forEach((part, i) => {
    if (!has[i]) return;
    const words = part.split(/\s+/u);
    const at = words.findIndex(isIt);
    const within = (n: number): string => words.slice(Math.max(0, at - n), at + n + 1).join(' ');
    const near = within(FAR);
    let worth = OTHERS_DID.test(near) ? 0 : LOUD.test(near) ? 3 : MOST.test(words.slice(Math.max(0, at - NEXT), at).join(' ')) || IS_THE_BEST.test(words.slice(at + 1, at + 5).join(' ')) ? 2.8 : QUIET.test(within(BY)) ? 2.2 : 0;
    // "We got to Riga. I loved it": the next one says it, when it isn't about something else that it names itself
    const next = parts[i + 1];
    if (!worth && next && !OTHERS_DID.test(next)) worth = LOUD.test(next) ? 2.1 : QUIET.test(next) && next.split(/\s+/u).length < 8 ? 1.6 : 0;
    if (!worth && LOUD.test(part) && !OTHERS_DID.test(part)) worth = 1.6;
    if (worth && I_DID.test(near)) worth += 0.4; else if (worth && HOPED.test(near)) worth -= 2;
    if (worth && /\?\s*$/u.test(part)) worth -= 1;
    if (worth > best) best = worth;
  });
  return best;
}
/** From here on a line says it. */
const SAYS = 2;

export function byOpinion(question: string, found: Reply, life: LeadLife, marks: Marks): FromLines | null {
  const of = opinionOf(question);
  if (!of) return null;
  const words = asWords(of).split(' ');
  const whos = whomIn(words, life, marks);
  const others = whos.filter(isNamed);
  // "how was the dentist" is of the visit, also when a chat of mine is called so
  const things_ = (whos_: typeof whos): Thing[] => thingsIn(asWords(of), words, whos_).things.filter(({ stem }) => !ASKING.has(stem));
  let all = things_(whos);
  const visit = !all.length && others.length > 0 && /^(?:the|a|an|my) /u.test(of) && !others.some(({ kin }) => kin);
  if (visit) all = things_([]);
  const exact = all.filter(({ stem }) => !A_KIND.test(stem));
  const things = exact.length ? exact : all;
  // "what do I think of Anna": not for a line to say
  if (!things.length || things.length > 4) return null;
  const at = linesOfThings(things, life.found);
  const known = new Map<string, boolean>();
  const isIt = (word: string): boolean => {
    let is = known.get(word);
    if (is === undefined) known.set(word, (is = stemsOf(word).some((stem) => things.some((thing: Thing) => (thing.number ? word.includes(thing.number) : alike(thing.stem, thing.root, thing.groups, stem) >= 0.55)))));
    return is;
  };
  const then = timeAskedOf(question, life.today);
  const late = OF_LATE.test(plainly(question));
  const [oldest, now] = [Number(life.found[0]?.day.slice(0, 4) ?? 0), Number(life.today.slice(0, 4))];
  const told: Told[] = [];
  for (const [entry, how] of at[0]) {
    const its = [how, ...at.slice(1).map((lines) => lines.get(entry) ?? 0)];
    if (its.some((one) => one < 0.55) || entry.day > life.today || (then && !then(entry.day))) continue;
    const chat = entry.kind === 'chat' ? toldOf(entry) : null;
    if (entry.kind === 'chat' ? !chat?.mine : !OWN.has(entry.kind)) continue;
    if (!visit && others.some((who) => !namesThem(who, entry.text) && !(chat && who.name && (chat.by === who.name || chat.to === who.name)))) continue;
    const text = shorter(chat ? chat.mine : entry.text);
    if (!A_VERDICT.test(text)) continue;
    const head = chat ? '' : headOf(text);
    let worth = verdictIn(head ? text.slice(head.length + 1) : text, isIt, !!chat && !!chat.words && (/\?/u.test(chat.words) || HOW_IS_IT.test(chat.words)) && chat.words.split(/\s+/u).some(isIt));
    if (head && head.split(/\s+/u).some(isIt)) { if (OTHERS_DID.test(head) || ((HOPED.test(text) || OTHERS_DID.test(text)) && !I_DID.test(text))) worth = 0; else worth = Math.max(worth, LOUD.test(head) ? 3 : 0, LOUD.test(text) ? (text.split(/\s+/u).length < 25 ? 2.8 : text.split(/\s+/u).length < 60 ? 2 : 0) : 0) + 0.4; }
    if (!worth) continue;
    // a word for it says less than its own
    worth += (Math.min(...its) - 1) * 1.2 + ((Number(entry.day.slice(0, 4)) - oldest) / Math.max(1, now - oldest)) * (late ? 1 : 0.3) - (text.length > 700 ? 0.4 : 0);
    if (worth >= SAYS) told.push({ entry, worth });
  }
  const how = ONLY_HOW.test(plainly(question));
  if (!told.length) {
    // a line with the thing in it and no word of how it was is only near
    if (how || found.kind !== 'answer' || !/[“«]|I wrote|мои слова/u.test(found.say) || !['chats', 'note', 'post', 'diary', 'mine', 'data', 'calendar'].includes(found.from)) return null;
    return { reply: { kind: 'unknown', why: ru.isCyrillic(question) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: found.lines }, uses: [] };
  }
  told.sort((a, b) => b.worth - a.worth || (a.entry.day < b.entry.day ? 1 : -1));
  // the last book of an author is the one I wrote of last
  if (late) { const best = told[0].worth; const newest = told.filter(({ worth }) => worth > best - 0.9).sort((a, b) => (a.entry.day < b.entry.day ? 1 : -1))[0]; told.splice(told.indexOf(newest), 1); told.unshift(newest); }
  const [{ entry, worth }] = told;
  // what a trip or a birthday was like is told by a rule already, and only a loud word of mine says more
  if (how && found.kind === 'answer' && found.sure && worth < 3) return null;
  // what was found already says it as well
  if (found.kind === 'answer' && !late && verdictIn(shorter(found.say), isIt, false) > worth - 1.2) return null;
  const more = told.slice(1, 4).map((one) => one.entry);
  return { reply: { kind: 'answer', from: fromOf(entry), say: phrase(entry, ru.isCyrillic(question)), lines: more, rest: [], sure: true }, uses: [entry] };
}
