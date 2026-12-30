// Whether a line is near enough to a question to stand under "I'm not sure. These come closest". One word in common isn't enough by itself:
// "why is our boat so slow" has nothing to do with a slow day at the shop, nor "why did the window break" with a car that broke down. A page of
// such lines is worse than "I don't know yet". But people ask in other words than they wrote: "why did my hat disappear" and "left my hat on the
// train" share one word, and that line is the answer.
//
// So the words of the question are weighed by what they do in it. The thing it is about has to be in the line. What was done with it may be said
// in another way, and is missed less. How something is, a color or a size, is never enough alone, nor is a word of every day (work, home, money),
// nor who wrote the message. That is how a "why" is held, where useless lines were the rule. Under any other question only a line with nothing
// of it but a color, a size or a word of every day goes: held as strictly there, a true line was lost for every two useless ones.
//
// In English and Russian. Phone-only.

import { WHY, words as stemsOf, type Entry, type Marks } from './ask.ts';
import { asWords, HOW_MUCH, isNamed, PASTS } from './closest.ts';
import type { LeadLife } from './lead.ts';
import { hasIt, linesOf, lookedFor, type Part } from './lookedfor.ts';
import { around, ASKING, passagesOf, timeAskedOf, toldOf } from './nearest.ts';
import { namesThem } from './relatives.ts';
import { rowIs, rowsOf } from './twotongues.ts';
import * as ru from './words.ts';

/** A thing, what is done, or how something is. */
export type Does = 'thing' | 'does' | 'how';
const WEIGHT: Record<Does, number> = { thing: 1, does: 0.4, how: 0.6 };
/** Somebody the question names, and what it is worth that they wrote the message, or that it is mine to them. */
const PERSON = 0.5;
const WROTE = 0.6;
/** "My friend", «начальница»: whoever that is, the line has the name. */
const ROLE = /^(?:friends?|boss|chef|manager|teacher|doctor|coach|neighbou?rs?|colleagues?|roommate|друг\p{L}{0,2}|друз\p{L}+|подруг\p{L}*|начальни\p{L}+|учител\p{L}+|врач\p{L}*|тренер\p{L}*|сосед\p{L}*|коллег\p{L}*)$/u;
/** The time it names, and one day of it: what is from that very day is what I asked for. */
const TIME = 0.5;
const THAT_DAY = 1;
const MONTH = /^(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|январ\p{L}+|феврал\p{L}+|март\p{L}?|апрел\p{L}+|ма[йяе]|июн\p{L}+|июл\p{L}+|август\p{L}?|сентябр\p{L}+|октябр\p{L}+|ноябр\p{L}+|декабр\p{L}+|summer|winter|spring|fall|autumn|лет(?:ом|о|а|ний|няя)|зим(?:ой|а|ы|у)|весн(?:ой|а|ы|у)|осен(?:ью|ь|и))$/u;
/** A word of every day: it is in the lines of any week. */
const EVERYDAY = 0.3;
/** What a "why" is about: "why is it slow", "why does it smell". The thing alone has nothing of that. */
const ASKED_FOR = 1.3;
/** "Overnight", "which buyer": said in the question, and seldom in the line. */
const ASIDE = 0.4;
/** How much of the question a line has to have. */
const ENOUGH = 0.42;
/** And to have the messages after it shown as well: what was done has to be in the line, too, or two of what I name. "Sat by the piano" is no
 * beginning of why it was sold. */
const REALLY = 0.75;
const WITH_TWO = 0.6;
/** The most a question can ask of one line. */
const LONG = 2.6;
/** The very word for what was done says more by being there than it takes away by being told in another way. */
const DONE = 0.8;
/** From where on it is the word itself, or the same in the other language, and not only one of its kind. */
const ITSELF = 0.75;
const OF_ITS_KIND = 0.5;
/** What the next messages have, under a "why". */
const IN_THE_TALK = 0.5;

const EVERY_DAY = new Set(`work job home house day money time night morning evening week month year life people place world side way bit lot part
работа работе работу работы работой дом дома доме домой деньги денег деньгам утро утром вечер вечером ночь ночью неделя жизнь люди людей место мир час часов минут`.split(/\s+/).flatMap((word) => stemsOf(word)));
/** "Blood type", "shoe size": these say what is asked about the thing, and are no thing themselves. */
const SAYS_WHAT = new Set('type kind sort number size name shape brand make model тип вид номер размер сорт марка модель'.split(' ').flatMap((word) => stemsOf(word)));
/** "Learn to drive", «начала бегать»: the next word is what was done. */
const BEGINS = /^(?:learn\p{L}*|taught|start\p{L}*|beg[aiu]n\p{L}*|stop\p{L}*|quit|tr(?:y|ied)|want\p{L}*|decide\p{L}*|(?:на)?учил\p{L}*|нач(?:ал|ин)\p{L}*|перестал\p{L}*|бросил\p{L}*|решил\p{L}*|хотел\p{L}*|пробовал\p{L}*)$/u;
/** "Why does he", «почему он не ест»: of how it always is, and not of one day. */
const ALWAYS = /^(?:(?:so|and|but|а|и|ну) )*(?:why|how come) (?:do|does|don'?t|doesn'?t|is|are|isn'?t|aren'?t)(?!\p{L})/u;
const OF_NOW = /(?:[аеиуя]ет|[иа]ют|уют|ит|ят|ат|ут|[аеиуя]ю|лю|жу|чу|[иуюея]тся|юсь)$/u;
/** How something is, for the words that the table of both languages doesn't have. */
const HOW = new Set(`worst wrong right left curly straight broad narrow pale tall short long big small huge tiny little large wide thick thin deep high low young old early late slow quick quiet loud empty full clean dirty sharp blunt tight loose rough smooth
strange weird funny angry sad glad proud lonely tired sick ill well upset mad nervous afraid scared worried jealous shy rude kind mean cruel lazy strict favorite favourite main own only alone same similar married single pregnant blind deaf lame bald
blue green red yellow black white brown grey gray pink purple blond dark light bright warm cold hot cool cheap costly dear rich poor third fourth fifth sixth seventh eighth tenth national local public private`.split(/\s+/));
/** What I feel is told in as many ways as what I do. */
const FEELS = /^(?:funny|angry|sad|glad|proud|lonely|tired|upset|mad|nervous|afraid|scared|worried|jealous|shy|happy|hurt|stressed|bored|excited|ashamed|груст\p{L}*|зл(?:ой|ая|ые|юсь|илась|ился)|счастлив\p{L}*|расстро\p{L}*|обижен\p{L}*|рад\p{L}?|страшно)$/u;
const SAYS_WHEN = /^(?:overnight|together|alone|suddenly|abroad|upstairs|downstairs|online|вместе|вдвоем|одни|дистанционно)$|^(?!family|july|italy|reply|supply|belly|jelly|bully|lily|emily|molly|sally|holly|billy|kelly)[a-z]{3,}ly$/u;
/** What is done, for the words that the table doesn't have. */
const DOES = new Set(`smell smile laugh love hate hurt paint cancel skip cry stop quit start learn teach marry park carry change wait live talk walk move ask answer wash fix lose lend borrow owe cost pay hide steal choose leave stay spell appear disappear
want need use sit stand lie look watch listen hear touch cut open close turn pull push drop pick try fail pass miss join visit travel cook bake eat drink feed play dance swim climb jump fall decide agree refuse promise forgive believe trust worry matter`.split(/\s+/));
const PAST_OF = new Set([...PASTS].flat());
/** «Кого», «после»: these ask or join, and are no thing; "first" and "last" say which of them, and the line itself seldom does. */
/** "After the quarrel, when did we …": that only says when. */
const WHEN = /^(?:after|before|since|until|после|до|перед)$/u;
const JOINS = /^(?:first|last|latest|next|previous|перв\p{L}+|последн\p{L}+|следующ\p{L}+|прошл\p{L}+|ког[оа]|кому|кем|ком|чего|чему|чем|чём|после|перед|около|возле|вместо|через|между|уже|ещё|еще|тогда|потом|сейчас)$/u;
/** «Мне нужен», «можно ли»: said round what is asked for. */
const NEEDS = /^(?:нуж(?:ен|на|но|ны)|надо|долж(?:ен|на|но|ны)|можно|нельзя|пора)$/u;
const COUNTS = /^(?:один|одна|одно|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|двадцать|тридцать|сорок|сто|тысяч\p{L}*)$/u;
/** What one learned, another taught; what was put on for a party is called a costume. */
const OTHER_SIDE: [RegExp, RegExp][] = [
  [/^(?:learn\p{L}*|(?:на)?учил\p{L}*)$/u, /(?<!\p{L})(?:taught|teach\p{L}*|(?:на)?учил[аи]? меня|показал[аи]? как)(?!\p{L})/iu],
  [/^(?:borrow\p{L}*|lent|lend)$/u, /(?<!\p{L})(?:borrow\p{L}*|lent|lend|owe\p{L}*)(?!\p{L})/iu],
  [/^(?:dress(?:ed)?|наряд\p{L}*)$/u, /(?<!\p{L})(?:costumes?|wore|outfit|костюм\p{L}*)(?!\p{L})/iu],
];
const HELPS = /^(?:did|do|does|didn'?t|don'?t|doesn'?t|can|could|will|would|should)$/u;
const WHOSE = /^(?:my|our|his|her|their|your|the|a|an|this|that|\p{L}+'s)$/u;
const PRONOUN = /^(?:i|we|you|he|she|it|they|me|him|her|us|them)$/u;
const BETWEEN = /^(?:ever|never|always|really|just|still|all|not|even|also)$/u;

/** What an English word is by where it stands: after "did my hat" comes what it did. */
function byPlace(words: string[], at: number): Does {
  const before = words[at - 1] ?? '';
  if (/^(?:who|what)$/u.test(before) && at > 0) return HELPS.test(words[at + 1] ?? '') || /^(?:is|are|was|were|has|have|had)$/u.test(words[at + 1] ?? '') ? 'thing' : 'does'; // "what tool does she use"
  let from = at - 1;
  while (from >= 0 && BETWEEN.test(words[from])) from--;
  if (PRONOUN.test(words[from] ?? '') && HELPS.test(words[from - 1] ?? '')) return 'does';
  // "did my old hat disappear", "does bread smell", "did Hugo quit"
  let start = from - 1;
  while (start >= 0 && HOW.has(words[start])) start--;
  if (WHOSE.test(words[start] ?? '')) start--;
  return from > 0 && !WHOSE.test(words[from]) && start < from && HELPS.test(words[start] ?? '') ? 'does' : 'thing';
}
const OF_THINGS = /(?:[аея]ни|ти|ви|ци)е$|рий$/u;
const SAYS_HOW = /(?:ый|ий|ая|яя|ое|ее|ые|ие|ого|его|ому|ему|ую|юю|ых|их|ыми|ими)$/u;
const SAYS_DOES = /(?:ш[её]?л[аои]?|[аеиоуыя]л(?:а|о|и|ась|ось|ись|ся)?|ть|ться|тись|[аеуюя]ет|[аеиуюя]ю|ит|ют|ут|ят|ишь|ешь|[иуюея]тся|[ауюя]юсь|лю|жу|чу|шу|щу)$/u;
/** What a word of a question does in it. */
export function whatItDoes(words: string[], at: number): Does {
  const word = words[at];
  const plain = word.replace(/'s$/u, '');
  if (word !== plain) return 'thing';
  const rows = rowsOf(word);
  if (ru.isCyrillic(word)) {
    if (FEELS.test(word) || NEEDS.test(word)) return 'does';
    if (COUNTS.test(word)) return 'how';
    const is = rows.length ? rowIs(rows, word) : null;
    if (is) return is;
    if (word.length > 4 && SAYS_HOW.test(word) && !OF_THINGS.test(word)) return 'how';
    return word.length > 3 && SAYS_DOES.test(word) ? 'does' : 'thing';
  }
  if (SAYS_WHEN.test(word) && !HOW.has(word)) return 'does';
  const owned = WHOSE.test(words[at - 1] ?? '') || HOW.has(words[at - 1] ?? '');
  if (FEELS.test(word)) return 'does';
  if (HOW.has(word) || /(?:[^\W_]{3}(?:ful|ous|less|ive|able|ish))$/u.test(word)) return 'how';
  const is = rows.length ? rowIs(rows, word) : null;
  if (is === 'how') return 'how';
  if (!owned && (is === 'does' || PAST_OF.has(word) || DOES.has(word) || /[a-z]{3}(?:ed|ing)$/u.test(word))) return 'does';
  return is ?? (owned ? 'thing' : byPlace(words, at));
}

type Weighed = { part: Part; does: Does; weight: number; everyday: boolean; /** a line can stand on this one word */ key: boolean };
/** What of a question a line is held against, once for a question. */
export type Asked = { weighed: Weighed[]; near: (entry: Entry) => boolean; /** near enough that how its talk goes on is worth showing, under a "why" */ talk: (entry: Entry) => boolean; /** how much of it a line has, for the tests and the tools */ share: (entry: Entry) => number };

let kept: { question: string; found: Entry[]; marks: Marks; its: Asked } | null = null;
export function nearEnough(question: string, life: LeadLife, marks: Marks): Asked {
  if (kept && kept.question === question && kept.found === life.found && kept.marks === marks) return kept.its;
  const { q, whos, parts } = lookedFor(asWords(question), life, marks, question);
  const words = q.split(' ');
  const at = new Map(words.flatMap((word, n) => stemsOf(word).slice(0, 1).map((stem): [string, number] => [stem, n])));
  const total = life.found.length || 1;
  const most = Math.log(1 + total);
  const asksWho = /^(?:(?:so|and|but|а|и|ну) )*(?:who|what|whom|кто|что|кого|чего|кому|чем|за что|что за)(?!\p{L})/u.test(q);
  const why = WHY.test(question);
  const inTime = timeAskedOf(question, life.today);
  const said = (stem: string): string => words[at.get(stem) ?? -1] ?? '';
  /** "in April": from that time, or the line says April itself */
  const months = inTime ? words.filter((word) => MONTH.test(word)).flatMap((word) => stemsOf(word)) : [];
  const weighed = parts.filter(({ stem, worth }) => !(inTime && MONTH.test(said(stem))) && !ASKING.has(stem) && worth >= 0.5 && stem !== '@where' && !JOINS.test(said(stem))).map((one): Weighed => {
    const part = one.name && !new RegExp(`(?<!\\p{L})${one.stem.slice(0, 1).toUpperCase()}${one.stem.slice(1, 3)}`, 'u').test(question) ? { ...one, name: null } : one; // «замок», typed small, is a lock
    const n = at.get(part.stem);
    const does = part.place || part.number || n === undefined ? 'thing' : whatItDoes(words, n);
    let has = 0;
    for (const how of linesOf(part, life.found).values()) if (how >= 0.8) has += 1;
    // what a third of my lines have says little; what none has is asked for all the same
    const rare = has ? Math.max(0.35, Math.log(1 + total / has) / most) : 1;
    const everyday = EVERY_DAY.has(part.stem);
    const word = n === undefined ? '' : words[n];
    const aside = (n !== undefined && /^(?:what|which|как(?:ой|ая|ое|ие|ую|ого|их|им))$/u.test(words[n - 1] ?? '')) || (n !== undefined && WHEN.test(words[n - 1] ?? ''));
    // "why is it slow" asks for that very thing
    const role = ROLE.test(word);
    const property = why && !COSTS.test(word) && (does === 'how' || (does === 'does' && !FEELS.test(word) && (ru.isCyrillic(word) ? OF_NOW.test(word) : ALWAYS.test(q))));
    return { part, does, everyday, weight: everyday ? EVERYDAY : role ? PERSON : property ? ASKED_FOR : (aside ? ASIDE : WEIGHT[does]) * rare, key: does === 'thing' && !everyday && !aside && !role && !SAYS_WHAT.has(part.stem) };
  });
  // "who recommended it", «что слепила Вера»: the thing is what is asked for, and what was done says which
  const of = ({ part }: Weighed): string => said(part.stem);
  const done = weighed.filter((one) => one.does === 'does' && !COSTS.test(of(one)) && !FEELS.test(of(one)) && !SAYS_WHEN.test(of(one)) && !NEEDS.test(of(one)));
  const first = done.find((one) => !BEGINS.test(of(one))) ?? done[0] ?? (asksWho ? weighed.find((one) => one.does === 'does' && FEELS.test(of(one))) : undefined); // "who scared me"
  if (first && (asksWho || !weighed.some(({ key }) => key))) [first.weight, first.key] = [1, true];
  // nothing but "my boss": then the line is found by that
  if (!weighed.some(({ key }) => key)) for (const one of weighed) if (ROLE.test(of(one))) one.key = true;
  // "blood type", "shoe size": the last word says what it is
  if (!ru.isCyrillic(q)) weighed.forEach((one, i) => { const next = weighed[i + 1]; if (one.does === 'thing' && next?.does === 'thing' && !one.part.name && (at.get(next.part.stem) ?? -1) === (at.get(one.part.stem) ?? -3) + 1) one.weight /= 2; });
  const named = whos.filter(isNamed).slice(0, 3);
  const day = inTime && words.some((word, n) => MONTH.test(word) && [words[n - 1], words[n + 1]].some((one) => /^\d{1,2}(?:st|nd|rd|th|го)?$/u.test(one ?? ''))) ? THAT_DAY : TIME;
  // "how many stairs", "what color": a line without a number or a color says nothing of it
  const value = HOW_MUCH.test(q) && !HOW_OFTEN.test(q) ? A_NUMBER : COLOR.test(q) ? A_COLOR : null;
  const inAll = weighed.reduce((sum, { weight }) => sum + weight, 0) + named.length * PERSON + (inTime ? day : 0) + (value ? 1 : 0);
  const need = Math.min(inAll, LONG); // "I get mixed up, did Vera fly there in June or was it the year before": nobody writes all of that in one line
  const held = (entry: Entry): { its: number[]; text: string } => {
    const told = toldOf(entry);
    const text = told ? `${told.words} ${told.mine}` : entry.text;
    const stems = stemsOf(text);
    const whole = weighed.map(({ part }) => hasIt(part, text, stems));
    if (stems.length <= 30 || whole.filter(Boolean).length + named.length < 2) return { its: whole, text };
    // a day of a diary has a word of everything, and a long message names half the family: what is asked stands together
    let best = { its: whole.map(() => 0), text: '' };
    let sum = -1;
    for (const one of passagesOf(entry, text)) {
      const its = weighed.map(({ part }, i) => (whole[i] ? hasIt(part, one.text, one.stems) : 0));
      const now = its.reduce((all, how, i) => all + how * weighed[i].weight, 0) + named.filter((who) => namesThem(who, one.text)).length * PERSON;
      if (now > sum) { sum = now; best = { its, text: one.text }; }
    }
    return best;
  };
  const read = (entry: Entry): { share: number; anchor: boolean; signs: number; some: boolean; /** "why is the river green", and nothing of green */ lacks: boolean } => {
    const told = toldOf(entry);
    const { its, text } = held(entry);
    const called = told ? stemsOf(`${told.by ?? ''} ${told.to ?? ''}`) : [];
    const spoken = why && told ? around(entry, life.found, 0, 3).after.map((one) => { const its_ = toldOf(one); return its_ ? `${its_.words} ${its_.mine}` : one.text; }) : [];
    // a word that neither my life nor the table of both languages has can't be seen in a line of the other language, so it isn't asked of it
    const other = ru.isCyrillic(q) !== ru.isCyrillic(text);
    const unseen = weighed.map(({ part, everyday }) => other && !everyday && !part.name && !part.number && !part.place && !part.rows.length);
    const asked = !unseen.some(Boolean) ? need : inAll - weighed.reduce((sum, { weight }, i) => sum + (unseen[i] ? weight : 0), 0);
    let have = 0;
    let more = 0;
    let signs = 0;
    let anchor = false;
    let some = !weighed.some(({ does, everyday }) => does !== 'how' && !everyday); // anything of it at all but a color or a word of every day
    let lacks = false;
    let notOnlyHow = false; // how something is, is never enough: "slow" is the boat, the day and the internet
    weighed.forEach(({ part, does, weight, key, everyday }, i) => {
      let how = its[i];
      if (does === 'thing' && !how && called.length && hasIt({ ...part, name: null }, '', called) >= ITSELF) how = WROTE;
      // what something cost is told by a sum, and a number by its digits
      const word = said(part.stem);
      if (how < ITSELF && ((COSTS.test(word) && /\d{2}/u.test(text)) || (/^(?:number|phone|номер|телефон)$/u.test(word) && /\d{4}/u.test(text)) || OTHER_SIDE.some(([of, is]) => of.test(word) && is.test(text)))) how = ITSELF;
      if (how >= OF_ITS_KIND && does !== 'how' && !everyday) some = true;
      if (how >= OF_ITS_KIND && does !== 'how') { notOnlyHow = true; signs += does === 'thing' ? 1 : 0.9; } // what was done, in a message of the one I ask about, is no sign yet
      if (how >= ITSELF && does === 'does' && !everyday && unseen.some(Boolean)) anchor = true; // «продала фургон», and the line has "sold the van"
      if (how >= (weighed.length === 1 ? OF_ITS_KIND : ITSELF) && key) anchor = true; // "my landlord", and the line has a landlady
      if (how < OF_ITS_KIND && spoken.length) how = Math.max(0, ...spoken.map((one) => hasIt(part, one, stemsOf(one)))) >= ITSELF ? IN_THE_TALK : how;
      if (why && how < OF_ITS_KIND && !unseen[i] && A_COLOR.test(word)) lacks = true;
      const extra = does === 'does' && how >= ITSELF && !everyday && weight < DONE && its[i] >= ITSELF && !FEELS.test(word) ? (DONE - WEIGHT.does) * (weight / WEIGHT.does) : 0;
      more += extra;
      have += weight * (how >= ITSELF ? 1 : how) + extra;
    });
    for (const who of named) {
      const is = namesThem(who, text) ? 1 : told && who.name && (told.by === who.name || told.to === who.name) ? WROTE : 0;
      if (is && !weighed.length) anchor = true; // nothing else is asked
      if (is) { signs += is; some = true; }
      have += PERSON * is;
    }
    if (inTime && (inTime(entry.day) || (months.length && stemsOf(text).some((stem) => months.includes(stem))))) { have += day; signs += 1; notOnlyHow = some = true; }
    if (value?.test(text)) have += 1;
    if (day === THAT_DAY && inTime?.(entry.day)) anchor = true; // "what did I eat on May 9, 2021": what I wrote that day is as near as it gets
    return { share: asked > 0 ? Math.min(1, have / (asked + more)) : need ? 0 : 1, anchor: anchor || signs >= 1.55 || (notOnlyHow && have / (asked + more) >= ITSELF), signs, some, lacks };
  };
  const share = (entry: Entry): number => { const its = read(entry); return its.anchor ? its.share : 0; };
  // "why do I own a ladder": a line that only has the ladder is no talk about it
  const onlyThing = weighed.length === 1 && weighed[0].does === 'thing' && !named.length && !inTime;
  const its: Asked = {
    weighed,
    share,
    talk: (entry) => { const its = read(entry); return !need || (!onlyThing && its.anchor && (its.share >= REALLY || (its.share >= WITH_TWO && its.signs > 1.8))); },
    // a "why" is told by little that stands alone. Anything else may be said in one word of mine, so there only what has nothing of it goes
    near: (entry) => !need || (share(entry) >= ENOUGH && !(why && read(entry).lacks)) || (!why && read(entry).some),
  };
  kept = { question, found: life.found, marks, its };
  return its;
}
/** Counted from many lines, and told by none of them. */
const HOW_OFTEN = /(?<!\p{L})(?:how (?:many times|often|long)|сколько раз|как (?:часто|долго))(?!\p{L})/u;
const A_NUMBER = /\d|(?<!\p{L})(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\p{L}+teen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|grand|half|dozen|один|одна|одну|дв[ае]|двух|три|тр[её]х|четыр\p{L}+|пят[ьи]|шест[ьи]|сем[ьи]|вос[е]?м[ьи]|девят[ьи]|десят\p{L}+|\p{L}+надцат\p{L}+|двадцат\p{L}+|тридцат\p{L}+|сорока?|пят\p{L}*десят|шестьдесят|семьдесят|восемьдесят|девяност\p{L}+|сто|двести|триста|тысяч\p{L}*|полов\p{L}+|пол\p{L}*тора)(?!\p{L})/iu;
const COLOR = /(?<!\p{L})(?:what|which) colou?r(?!\p{L})|как\p{L}+ цвет/u;
const A_COLOR = /(?<!\p{L})(?:colou?r|blue|green|red|yellow|black|white|brown|gr[ea]y|pink|purple|orange|gold|silver|beige|navy|(?:цвет|голуб|син|зел[её]н|красн|ж[её]лт|черн|чёрн|бел(?=[ыоау])|коричнев|сер(?=[ыоау])|розов|фиолет|оранж|золот|серебр|беж|бордов|рыж|горчичн)\p{L}*)(?!\p{L})/iu;
const COSTS = /^(?:costs?|price|pay|paid|expensive|cheap|стоил\p{L}*|стоит|дорог\p{L}*|дешев\p{L}*|заплатил\p{L}*)$/u;
